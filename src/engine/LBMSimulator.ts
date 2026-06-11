import { D2Q9Lattice } from './D2Q9Lattice';
import { FieldStorage } from './fields/FieldStorage';
import { FieldCalculator } from './fields/FieldCalculator';
import { BoundaryHandler } from './boundaries/BoundaryHandler';
import { BounceBackBoundary } from './boundaries/BounceBackBoundary';
import { InflowBoundary } from './boundaries/InflowBoundary';
import { OutflowBoundary } from './boundaries/OutflowBoundary';
import { WallBoundary } from './boundaries/WallBoundary';
import {
  SimulationParams,
  SimulationStats,
  Obstacle,
  BoundaryConfig,
} from './types';

export class LBMSimulator {
  lattice: D2Q9Lattice;
  field: FieldStorage;
  boundaryHandler: BoundaryHandler;

  params: SimulationParams;
  step: number = 0;
  time: number = 0;
  initialMass: number = 0;

  private _obstacles: Obstacle[] = [];

  constructor(params: SimulationParams) {
    this.params = { ...params };
    this.lattice = new D2Q9Lattice(params.nx, params.ny);
    this.field = new FieldStorage(params.nx, params.ny);
    this.boundaryHandler = new BoundaryHandler();
  }

  initialize(): void {
    const { initialDensity, inletVelocity } = this.params;
    this.lattice.initialize(initialDensity, inletVelocity, 0);
    this.field.initialize(initialDensity, inletVelocity, 0);
    this.step = 0;
    this.time = 0;
    this.updateObstacleMask();
    this.initialMass = FieldCalculator.computeTotalMass(this.field, this.lattice.mask);
  }

  setBoundaryConfig(configs: BoundaryConfig[]): void {
    this.boundaryHandler.clear();

    for (const config of configs) {
      let boundary;
      switch (config.type) {
        case 'inflow':
          boundary = new InflowBoundary(
            config.location,
            config.params?.velocity?.u ?? 0.1,
            config.params?.velocity?.v ?? 0
          );
          break;
        case 'outflow':
          boundary = new OutflowBoundary(config.location);
          break;
        case 'wall':
          boundary = new WallBoundary(
            config.location,
            config.params?.wallCondition ?? 'noslip'
          );
          break;
        case 'bounceback':
          boundary = new BounceBackBoundary();
          (boundary as BounceBackBoundary).applyToEdges(this.lattice, config.location);
          break;
        default:
          continue;
      }
      this.boundaryHandler.setBoundary(config.location, boundary);
    }

    const obstacleBoundary = new BounceBackBoundary();
    this.boundaryHandler.setObstacleBoundary(obstacleBoundary);
  }

  get obstacles(): Obstacle[] {
    return [...this._obstacles];
  }

  set obstacles(obs: Obstacle[]) {
    this._obstacles = [...obs];
    this.updateObstacleMask();
  }

  addObstacle(obstacle: Obstacle): void {
    this._obstacles.push(obstacle);
    this.updateObstacleMask();
  }

  removeObstacle(id: string): void {
    this._obstacles = this._obstacles.filter((o) => o.id !== id);
    this.updateObstacleMask();
  }

  updateObstacle(obstacle: Obstacle): void {
    const idx = this._obstacles.findIndex((o) => o.id === obstacle.id);
    if (idx >= 0) {
      this._obstacles[idx] = obstacle;
      this.updateObstacleMask();
    }
  }

  private updateObstacleMask(): void {
    this.lattice.clearObstacles();

    for (const obs of this._obstacles) {
      this.drawObstacle(obs);
    }

    for (let y = 0; y < this.params.ny; y++) {
      for (let x = 0; x < this.params.nx; x++) {
        if (this.lattice.mask[y * this.params.nx + x]) {
          const baseIdx = (y * this.params.nx + x) * 9;
          for (let k = 0; k < 9; k++) {
            this.lattice.f[baseIdx + k] = 0;
            this.lattice.fNew[baseIdx + k] = 0;
          }
        }
      }
    }
  }

  private drawObstacle(obs: Obstacle): void {
    const { position, size, type } = obs;

    if (type === 'circle') {
      const r = size.radius ?? 10;
      const rSq = r * r;
      const minX = Math.max(0, Math.floor(position.x - r));
      const maxX = Math.min(this.params.nx - 1, Math.ceil(position.x + r));
      const minY = Math.max(0, Math.floor(position.y - r));
      const maxY = Math.min(this.params.ny - 1, Math.ceil(position.y + r));

      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const dx = x - position.x;
          const dy = y - position.y;
          if (dx * dx + dy * dy <= rSq) {
            this.lattice.setObstacle(x, y, true);
          }
        }
      }
    } else if (type === 'rectangle') {
      const w = size.width ?? 20;
      const h = size.height ?? 20;
      const x0 = position.x - w / 2;
      const x1 = position.x + w / 2;
      const y0 = position.y - h / 2;
      const y1 = position.y + h / 2;

      const minX = Math.max(0, Math.floor(x0));
      const maxX = Math.min(this.params.nx - 1, Math.floor(x1));
      const minY = Math.max(0, Math.floor(y0));
      const maxY = Math.min(this.params.ny - 1, Math.floor(y1));

      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          this.lattice.setObstacle(x, y, true);
        }
      }
    }
  }

  stepSimulation(): void {
    this.lattice.collision(this.params.relaxationTime, this.field);
    this.lattice.streamOptimized();
    this.boundaryHandler.applyAll(this.lattice, this.field);
    this.lattice.computeMacroscopic(this.field);
    FieldCalculator.computeDerivedQuantities(this.field);
    this.step++;
    this.time++;
  }

  runSteps(numSteps: number): void {
    for (let i = 0; i < numSteps; i++) {
      this.stepSimulation();
    }
  }

  getStats(): SimulationStats {
    const totalMass = FieldCalculator.computeTotalMass(this.field, this.lattice.mask);
    const avgVel = FieldCalculator.computeAverageSpeed(this.field, this.lattice.mask);
    const maxVel = FieldCalculator.computeMaxSpeed(this.field, this.lattice.mask);
    const massError = this.initialMass > 0
      ? Math.abs(totalMass - this.initialMass) / this.initialMass
      : 0;

    return {
      step: this.step,
      time: this.time,
      fps: 0,
      stepsPerSecond: 0,
      totalMass,
      massError,
      avgVelocity: avgVel,
      maxVelocity: maxVel,
    };
  }

  reset(): void {
    this.initialize();
  }

  resize(nx: number, ny: number): void {
    this.params.nx = nx;
    this.params.ny = ny;
    this.lattice = new D2Q9Lattice(nx, ny);
    this.field = new FieldStorage(nx, ny);
    this.initialize();
  }

  setRelaxationTime(tau: number): void {
    this.params.relaxationTime = tau;
  }

  setInletVelocity(u: number): void {
    this.params.inletVelocity = u;
    const leftBoundary = this.boundaryHandler.getBoundary('left');
    if (leftBoundary && leftBoundary.type === 'inflow') {
      (leftBoundary as InflowBoundary).setVelocity(u, 0);
    }
  }

  setReynolds(Re: number): void {
    const { inletVelocity, nx } = this.params;
    const nu = inletVelocity * nx / Re;
    const tau = nu * 3 + 0.5;
    this.params.reynolds = Re;
    this.setRelaxationTime(tau);
  }

  isPointInObstacle(x: number, y: number): boolean {
    if (x < 0 || x >= this.params.nx || y < 0 || y >= this.params.ny) {
      return false;
    }
    return this.lattice.mask[y * this.params.nx + x] === 1;
  }

  findObstacleAtPoint(x: number, y: number): Obstacle | null {
    for (let i = this._obstacles.length - 1; i >= 0; i--) {
      const obs = this._obstacles[i];
      if (this.isPointInObstacleShape(x, y, obs)) {
        return obs;
      }
    }
    return null;
  }

  private isPointInObstacleShape(x: number, y: number, obs: Obstacle): boolean {
    const dx = x - obs.position.x;
    const dy = y - obs.position.y;

    if (obs.type === 'circle') {
      const r = obs.size.radius ?? 10;
      return dx * dx + dy * dy <= r * r;
    } else if (obs.type === 'rectangle') {
      const w = (obs.size.width ?? 20) / 2;
      const h = (obs.size.height ?? 20) / 2;
      return Math.abs(dx) <= w && Math.abs(dy) <= h;
    }
    return false;
  }
}
