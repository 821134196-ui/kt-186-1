import { D2Q9_VELOCITIES, D2Q9_WEIGHTS, D2Q9_OPPOSITE, SOUND_SPEED_SQUARED } from '../types';
import { D2Q9Lattice } from '../D2Q9Lattice';
import { FieldStorage } from '../fields/FieldStorage';
import { BoundaryConditionBase } from './BoundaryHandler';

export class InflowBoundary extends BoundaryConditionBase {
  type = 'inflow' as const;
  location: 'left' | 'right' | 'top' | 'bottom';
  velocityU: number;
  velocityV: number;

  constructor(
    location: 'left' | 'right' | 'top' | 'bottom',
    u: number = 0.1,
    v: number = 0
  ) {
    super();
    this.location = location;
    this.velocityU = u;
    this.velocityV = v;
  }

  setVelocity(u: number, v: number): void {
    this.velocityU = u;
    this.velocityV = v;
  }

  apply(lattice: D2Q9Lattice, field: FieldStorage): void {
    const { nx, ny, f, fNew } = lattice;
    const u0 = this.velocityU;
    const v0 = this.velocityV;

    if (this.location === 'left') {
      for (let y = 0; y < ny; y++) {
        const baseIdx = (y * nx) * 9;
        const fieldIdx = y * nx;

        const u = u0;
        const v = v0;

        const rho = this.computeDensity(f, fNew, baseIdx, u, v, 'left');

        field.density[fieldIdx] = rho;
        field.velocityU[fieldIdx] = u;
        field.velocityV[fieldIdx] = v;

        const uSq = u * u + v * v;
        for (let k = 0; k < 9; k++) {
          if (D2Q9_VELOCITIES[k][0] > 0) {
            const ck = D2Q9_VELOCITIES[k];
            const cu = ck[0] * u + ck[1] * v;
            const feq = rho * D2Q9_WEIGHTS[k] * (
              1 + cu / SOUND_SPEED_SQUARED +
              (cu * cu) / (2 * SOUND_SPEED_SQUARED * SOUND_SPEED_SQUARED) -
              uSq / (2 * SOUND_SPEED_SQUARED)
            );
            f[baseIdx + k] = feq;
          }
        }
      }
    } else if (this.location === 'right') {
      for (let y = 0; y < ny; y++) {
        const baseIdx = (y * nx + nx - 1) * 9;
        const fieldIdx = y * nx + nx - 1;

        const u = u0;
        const v = v0;

        const rho = this.computeDensity(f, fNew, baseIdx, u, v, 'right');

        field.density[fieldIdx] = rho;
        field.velocityU[fieldIdx] = u;
        field.velocityV[fieldIdx] = v;

        const uSq = u * u + v * v;
        for (let k = 0; k < 9; k++) {
          if (D2Q9_VELOCITIES[k][0] < 0) {
            const ck = D2Q9_VELOCITIES[k];
            const cu = ck[0] * u + ck[1] * v;
            const feq = rho * D2Q9_WEIGHTS[k] * (
              1 + cu / SOUND_SPEED_SQUARED +
              (cu * cu) / (2 * SOUND_SPEED_SQUARED * SOUND_SPEED_SQUARED) -
              uSq / (2 * SOUND_SPEED_SQUARED)
            );
            f[baseIdx + k] = feq;
          }
        }
      }
    } else if (this.location === 'bottom') {
      for (let x = 0; x < nx; x++) {
        const baseIdx = x * 9;
        const fieldIdx = x;

        const u = u0;
        const v = v0;

        const rho = this.computeDensityVertical(f, fNew, baseIdx, u, v, 'bottom');

        field.density[fieldIdx] = rho;
        field.velocityU[fieldIdx] = u;
        field.velocityV[fieldIdx] = v;

        const uSq = u * u + v * v;
        for (let k = 0; k < 9; k++) {
          if (D2Q9_VELOCITIES[k][1] > 0) {
            const ck = D2Q9_VELOCITIES[k];
            const cu = ck[0] * u + ck[1] * v;
            const feq = rho * D2Q9_WEIGHTS[k] * (
              1 + cu / SOUND_SPEED_SQUARED +
              (cu * cu) / (2 * SOUND_SPEED_SQUARED * SOUND_SPEED_SQUARED) -
              uSq / (2 * SOUND_SPEED_SQUARED)
            );
            f[baseIdx + k] = feq;
          }
        }
      }
    } else if (this.location === 'top') {
      for (let x = 0; x < nx; x++) {
        const baseIdx = ((ny - 1) * nx + x) * 9;
        const fieldIdx = (ny - 1) * nx + x;

        const u = u0;
        const v = v0;

        const rho = this.computeDensityVertical(f, fNew, baseIdx, u, v, 'top');

        field.density[fieldIdx] = rho;
        field.velocityU[fieldIdx] = u;
        field.velocityV[fieldIdx] = v;

        const uSq = u * u + v * v;
        for (let k = 0; k < 9; k++) {
          if (D2Q9_VELOCITIES[k][1] < 0) {
            const ck = D2Q9_VELOCITIES[k];
            const cu = ck[0] * u + ck[1] * v;
            const feq = rho * D2Q9_WEIGHTS[k] * (
              1 + cu / SOUND_SPEED_SQUARED +
              (cu * cu) / (2 * SOUND_SPEED_SQUARED * SOUND_SPEED_SQUARED) -
              uSq / (2 * SOUND_SPEED_SQUARED)
            );
            f[baseIdx + k] = feq;
          }
        }
      }
    }
  }

  private computeDensity(
    f: Float64Array,
    fNew: Float64Array,
    baseIdx: number,
    u: number,
    v: number,
    side: 'left' | 'right'
  ): number {
    let knownSum = 0;
    let knownFlux = 0;

    if (side === 'left') {
      for (let k = 0; k < 9; k++) {
        if (D2Q9_VELOCITIES[k][0] <= 0) {
          knownSum += f[baseIdx + k];
          knownFlux += D2Q9_VELOCITIES[k][0] * f[baseIdx + k];
        }
      }
    } else {
      for (let k = 0; k < 9; k++) {
        if (D2Q9_VELOCITIES[k][0] >= 0) {
          knownSum += f[baseIdx + k];
          knownFlux += D2Q9_VELOCITIES[k][0] * f[baseIdx + k];
        }
      }
    }

    const weightSumSide = side === 'left'
      ? D2Q9_WEIGHTS[1] + D2Q9_WEIGHTS[5] + D2Q9_WEIGHTS[8]
      : D2Q9_WEIGHTS[3] + D2Q9_WEIGHTS[6] + D2Q9_WEIGHTS[7];

    const rho = (knownSum + (u / SOUND_SPEED_SQUARED) * (-knownFlux + u * knownSum / 2)) /
      (1 + u / SOUND_SPEED_SQUARED * (weightSumSide * 2 - 1));

    return isFinite(rho) && rho > 0 ? rho : 1.0;
  }

  private computeDensityVertical(
    f: Float64Array,
    _fNew: Float64Array,
    baseIdx: number,
    u: number,
    v: number,
    side: 'bottom' | 'top'
  ): number {
    let knownSum = 0;

    if (side === 'bottom') {
      for (let k = 0; k < 9; k++) {
        if (D2Q9_VELOCITIES[k][1] <= 0) {
          knownSum += f[baseIdx + k];
        }
      }
    } else {
      for (let k = 0; k < 9; k++) {
        if (D2Q9_VELOCITIES[k][1] >= 0) {
          knownSum += f[baseIdx + k];
        }
      }
    }

    const rho = knownSum / (1 - v);
    return isFinite(rho) && rho > 0 ? rho : 1.0;
  }
}
