import { FieldStorage } from '../engine/fields/FieldStorage';
import { D2Q9Lattice } from '../engine/D2Q9Lattice';

export interface Particle {
  x: number;
  y: number;
  age: number;
  maxAge: number;
}

export class ParticleTracker {
  particles: Particle[] = [];
  maxParticles: number = 2000;
  emissionRate: number = 10;
  maxAge: number = 500;
  tailLength: number = 50;

  private trailHistory: { x: number; y: number }[][] = [];
  private emitPositions: { x: number; y: number }[] = [];

  constructor(maxParticles: number = 2000) {
    this.maxParticles = maxParticles;
    this.initializeEmissionPoints();
  }

  private initializeEmissionPoints(): void {
    this.emitPositions = [
      { x: 0, y: 0.25 },
      { x: 0, y: 0.5 },
      { x: 0, y: 0.75 },
    ];
  }

  setEmissionLine(
    location: 'left' | 'top' | 'bottom',
    count: number = 10
  ): void {
    this.emitPositions = [];
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      if (location === 'left') {
        this.emitPositions.push({ x: 0, y: t });
      } else if (location === 'top') {
        this.emitPositions.push({ x: t, y: 1 });
      } else {
        this.emitPositions.push({ x: t, y: 0 });
      }
    }
  }

  reset(): void {
    this.particles = [];
    this.trailHistory = [];
  }

  update(
    field: FieldStorage,
    lattice: D2Q9Lattice,
    dt: number = 1
  ): void {
    const { nx, ny } = field;
    const mask = lattice.mask;

    this.emitParticles(nx, ny);
    this.advectParticles(field, mask, nx, ny, dt);
    this.removeOldParticles();
    this.updateTrails();
  }

  private emitParticles(nx: number, ny: number): void {
    if (this.particles.length >= this.maxParticles) return;

    for (const pos of this.emitPositions) {
      if (this.particles.length >= this.maxParticles) break;

      const px = pos.x * (nx - 1);
      const py = pos.y * (ny - 1);

      const jitterX = (Math.random() - 0.5) * 2;
      const jitterY = (Math.random() - 0.5) * 2;

      this.particles.push({
        x: px + jitterX,
        y: py + jitterY,
        age: 0,
        maxAge: this.maxAge * (0.5 + Math.random() * 0.5),
      });

      this.trailHistory.push([]);
    }
  }

  private advectParticles(
    field: FieldStorage,
    mask: Uint8Array,
    nx: number,
    ny: number,
    dt: number
  ): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];

      const u = this.interpolateVelocity(field, mask, nx, ny, p.x, p.y, 'u');
      const v = this.interpolateVelocity(field, mask, nx, ny, p.x, p.y, 'v');

      p.x += u * dt;
      p.y += v * dt;
      p.age += dt;
    }
  }

  private interpolateVelocity(
    field: FieldStorage,
    mask: Uint8Array,
    nx: number,
    ny: number,
    x: number,
    y: number,
    component: 'u' | 'v'
  ): number {
    if (x < 0 || x >= nx - 1 || y < 0 || y >= ny - 1) return 0;

    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const x1 = x0 + 1;
    const y1 = y0 + 1;

    const fx = x - x0;
    const fy = y - y0;

    const idx00 = y0 * nx + x0;
    const idx10 = y0 * nx + x1;
    const idx01 = y1 * nx + x0;
    const idx11 = y1 * nx + x1;

    const arr = component === 'u' ? field.velocityU : field.velocityV;

    const v00 = mask[idx00] ? 0 : arr[idx00];
    const v10 = mask[idx10] ? 0 : arr[idx10];
    const v01 = mask[idx01] ? 0 : arr[idx01];
    const v11 = mask[idx11] ? 0 : arr[idx11];

    const v0 = v00 * (1 - fx) + v10 * fx;
    const v1 = v01 * (1 - fx) + v11 * fx;

    return v0 * (1 - fy) + v1 * fy;
  }

  private removeOldParticles(): void {
    const toRemove: number[] = [];
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (p.age >= p.maxAge) {
        toRemove.push(i);
      }
    }
    for (const idx of toRemove) {
      this.particles.splice(idx, 1);
      this.trailHistory.splice(idx, 1);
    }
  }

  private updateTrails(): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const trail = this.trailHistory[i];

      trail.push({ x: p.x, y: p.y });
      if (trail.length > this.tailLength) {
        trail.shift();
      }
    }
  }

  render(
    ctx: CanvasRenderingContext2D,
    field: FieldStorage,
    scale: number,
    offsetX: number,
    offsetY: number
  ): void {
    const { ny } = field;

    ctx.save();

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const trail = this.trailHistory[i];

      if (trail.length < 2) continue;

      const alpha = 1 - p.age / p.maxAge;

      for (let j = 1; j < trail.length; j++) {
        const tRatio = j / trail.length;
        const segAlpha = alpha * tRatio * 0.8;

        const p0 = trail[j - 1];
        const p1 = trail[j];

        const x0 = offsetX + p0.x * scale;
        const y0 = offsetY + (ny - 1 - p0.y) * scale;
        const x1 = offsetX + p1.x * scale;
        const y1 = offsetY + (ny - 1 - p1.y) * scale;

        ctx.strokeStyle = `rgba(255, 255, 255, ${segAlpha})`;
        ctx.lineWidth = 1.5 * tRatio + 0.5;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  getParticleCount(): number {
    return this.particles.length;
  }
}
