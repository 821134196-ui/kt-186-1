import { D2Q9_VELOCITIES, D2Q9_WEIGHTS, D2Q9_OPPOSITE, SOUND_SPEED_SQUARED } from './types';
import { FieldStorage } from './fields/FieldStorage';

export class D2Q9Lattice {
  nx: number;
  ny: number;
  size: number;
  numDirections: number = 9;

  f: Float64Array;
  fNew: Float64Array;
  mask: Uint8Array;

  constructor(nx: number, ny: number) {
    this.nx = nx;
    this.ny = ny;
    this.size = nx * ny;

    this.f = new Float64Array(this.size * 9);
    this.fNew = new Float64Array(this.size * 9);
    this.mask = new Uint8Array(this.size);
  }

  getIndex(x: number, y: number): number {
    return y * this.nx + x;
  }

  getFIndex(x: number, y: number, k: number): number {
    return (y * this.nx + x) * 9 + k;
  }

  initialize(initialDensity: number, initialU: number, initialV: number): void {
    const uSq = initialU * initialU + initialV * initialV;
    for (let y = 0; y < this.ny; y++) {
      for (let x = 0; x < this.nx; x++) {
        const idx = this.getIndex(x, y);
        const baseIdx = idx * 9;
        for (let k = 0; k < 9; k++) {
          const ck = D2Q9_VELOCITIES[k];
          const cu = ck[0] * initialU + ck[1] * initialV;
          this.f[baseIdx + k] = initialDensity * D2Q9_WEIGHTS[k] * (
            1 + cu / SOUND_SPEED_SQUARED +
            (cu * cu) / (2 * SOUND_SPEED_SQUARED * SOUND_SPEED_SQUARED) -
            uSq / (2 * SOUND_SPEED_SQUARED)
          );
        }
      }
    }
    this.fNew.set(this.f);
    this.mask.fill(0);
  }

  equilibrium(density: number, u: number, v: number, k: number): number {
    const ck = D2Q9_VELOCITIES[k];
    const cu = ck[0] * u + ck[1] * v;
    const uSq = u * u + v * v;
    return density * D2Q9_WEIGHTS[k] * (
      1 + cu / SOUND_SPEED_SQUARED +
      (cu * cu) / (2 * SOUND_SPEED_SQUARED * SOUND_SPEED_SQUARED) -
      uSq / (2 * SOUND_SPEED_SQUARED)
    );
  }

  computeMacroscopic(field: FieldStorage): void {
    const { nx, ny } = this;
    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const idx = y * nx + x;
        const baseIdx = idx * 9;

        let rho = 0;
        let ux = 0;
        let uy = 0;

        for (let k = 0; k < 9; k++) {
          const fk = this.f[baseIdx + k];
          rho += fk;
          ux += D2Q9_VELOCITIES[k][0] * fk;
          uy += D2Q9_VELOCITIES[k][1] * fk;
        }

        field.density[idx] = rho;
        field.velocityU[idx] = ux / rho;
        field.velocityV[idx] = uy / rho;
      }
    }
  }

  collision(relaxationTime: number, field: FieldStorage): void {
    const tau = relaxationTime;
    const invTau = 1 / tau;
    const { nx, ny } = this;

    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        if (this.mask[y * nx + x]) continue;

        const idx = y * nx + x;
        const baseIdx = idx * 9;
        const rho = field.density[idx];
        const u = field.velocityU[idx];
        const v = field.velocityV[idx];
        const uSq = u * u + v * v;

        for (let k = 0; k < 9; k++) {
          const ck = D2Q9_VELOCITIES[k];
          const cu = ck[0] * u + ck[1] * v;
          const feq = rho * D2Q9_WEIGHTS[k] * (
            1 + cu / SOUND_SPEED_SQUARED +
            (cu * cu) / (2 * SOUND_SPEED_SQUARED * SOUND_SPEED_SQUARED) -
            uSq / (2 * SOUND_SPEED_SQUARED)
          );
          this.fNew[baseIdx + k] = this.f[baseIdx + k] * (1 - invTau) + feq * invTau;
        }
      }
    }
  }

  stream(): void {
    const { nx, ny } = this;
    this.f.set(this.fNew);

    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const idx = y * nx + x;
        const baseIdx = idx * 9;

        for (let k = 1; k < 9; k++) {
          const ck = D2Q9_VELOCITIES[k];
          const xNew = x + ck[0];
          const yNew = y + ck[1];

          if (xNew >= 0 && xNew < nx && yNew >= 0 && yNew < ny) {
            const newIdx = yNew * nx + xNew;
            this.f[newIdx * 9 + k] = this.fNew[baseIdx + k];
          }
        }
      }
    }
  }

  streamOptimized(): void {
    const { nx, ny } = this;
    const temp = this.f;
    this.f = this.fNew;
    this.fNew = temp;

    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        if (this.mask[y * nx + x]) continue;
        const baseIdx = (y * nx + x) * 9;

        for (let k = 1; k < 9; k++) {
          const cx = D2Q9_VELOCITIES[k][0];
          const cy = D2Q9_VELOCITIES[k][1];
          const xSrc = x - cx;
          const ySrc = y - cy;

          if (xSrc >= 0 && xSrc < nx && ySrc >= 0 && ySrc < ny) {
            const srcIdx = (ySrc * nx + xSrc) * 9;
            this.f[baseIdx + k] = this.fNew[srcIdx + k];
          }
        }
      }
    }
  }

  bounceBackAt(x: number, y: number): void {
    const baseIdx = this.getFIndex(x, y, 0);
    for (let k = 1; k < 9; k++) {
      const opposite = D2Q9_OPPOSITE[k];
      this.f[baseIdx + k] = this.fNew[baseIdx + opposite];
    }
  }

  isInside(x: number, y: number): boolean {
    return x >= 0 && x < this.nx && y >= 0 && y < this.ny;
  }

  isFluid(x: number, y: number): boolean {
    return this.isInside(x, y) && !this.mask[this.getIndex(x, y)];
  }

  setObstacle(x: number, y: number, isObstacle: boolean = true): void {
    if (this.isInside(x, y)) {
      this.mask[this.getIndex(x, y)] = isObstacle ? 1 : 0;
    }
  }

  clearObstacles(): void {
    this.mask.fill(0);
  }
}
