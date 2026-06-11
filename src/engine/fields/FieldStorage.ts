import { SOUND_SPEED_SQUARED } from '../types';

export class FieldStorage {
  nx: number;
  ny: number;
  size: number;

  density: Float64Array;
  velocityU: Float64Array;
  velocityV: Float64Array;
  pressure: Float64Array;
  vorticity: Float64Array;
  speed: Float64Array;

  constructor(nx: number, ny: number) {
    this.nx = nx;
    this.ny = ny;
    this.size = nx * ny;

    this.density = new Float64Array(this.size);
    this.velocityU = new Float64Array(this.size);
    this.velocityV = new Float64Array(this.size);
    this.pressure = new Float64Array(this.size);
    this.vorticity = new Float64Array(this.size);
    this.speed = new Float64Array(this.size);
  }

  getIndex(x: number, y: number): number {
    return y * this.nx + x;
  }

  initialize(initialDensity: number, initialU: number, initialV: number): void {
    for (let i = 0; i < this.size; i++) {
      this.density[i] = initialDensity;
      this.velocityU[i] = initialU;
      this.velocityV[i] = initialV;
      this.pressure[i] = initialDensity * SOUND_SPEED_SQUARED;
      this.speed[i] = Math.sqrt(initialU * initialU + initialV * initialV);
    }
    this.vorticity.fill(0);
  }

  computePressureFromDensity(): void {
    for (let i = 0; i < this.size; i++) {
      this.pressure[i] = this.density[i] * SOUND_SPEED_SQUARED;
    }
  }

  computeSpeed(): void {
    for (let i = 0; i < this.size; i++) {
      const u = this.velocityU[i];
      const v = this.velocityV[i];
      this.speed[i] = Math.sqrt(u * u + v * v);
    }
  }

  computeVorticity(): void {
    const { nx, ny } = this;
    for (let y = 1; y < ny - 1; y++) {
      for (let x = 1; x < nx - 1; x++) {
        const idx = y * nx + x;
        const dv_dx = this.velocityV[idx + 1] - this.velocityV[idx - 1];
        const du_dy = this.velocityU[idx + nx] - this.velocityU[idx - nx];
        this.vorticity[idx] = (dv_dx - du_dy) * 0.5;
      }
    }
  }

  getDensityAt(x: number, y: number): number {
    return this.density[this.getIndex(x, y)];
  }

  getVelocityAt(x: number, y: number): { u: number; v: number } {
    const idx = this.getIndex(x, y);
    return { u: this.velocityU[idx], v: this.velocityV[idx] };
  }
}
