import { D2Q9_VELOCITIES, D2Q9_OPPOSITE } from '../types';
import { D2Q9Lattice } from '../D2Q9Lattice';
import { FieldStorage } from '../fields/FieldStorage';
import { BoundaryConditionBase } from './BoundaryHandler';
import { WallCondition } from '../types';

export class WallBoundary extends BoundaryConditionBase {
  type = 'wall' as const;
  location: 'top' | 'bottom' | 'left' | 'right';
  condition: WallCondition;

  constructor(
    location: 'top' | 'bottom' | 'left' | 'right',
    condition: WallCondition = 'noslip'
  ) {
    super();
    this.location = location;
    this.condition = condition;
  }

  setCondition(condition: WallCondition): void {
    this.condition = condition;
  }

  apply(lattice: D2Q9Lattice, _field: FieldStorage): void {
    if (this.condition === 'noslip') {
      this.applyNoSlip(lattice);
    } else {
      this.applySlip(lattice);
    }
  }

  private applyNoSlip(lattice: D2Q9Lattice): void {
    const { nx, ny, f, fNew } = lattice;

    if (this.location === 'bottom') {
      for (let x = 0; x < nx; x++) {
        const baseIdx = x * 9;
        for (let k = 1; k < 9; k++) {
          if (D2Q9_VELOCITIES[k][1] < 0) {
            f[baseIdx + k] = fNew[baseIdx + D2Q9_OPPOSITE[k]];
          }
        }
      }
    } else if (this.location === 'top') {
      for (let x = 0; x < nx; x++) {
        const baseIdx = ((ny - 1) * nx + x) * 9;
        for (let k = 1; k < 9; k++) {
          if (D2Q9_VELOCITIES[k][1] > 0) {
            f[baseIdx + k] = fNew[baseIdx + D2Q9_OPPOSITE[k]];
          }
        }
      }
    } else if (this.location === 'left') {
      for (let y = 0; y < ny; y++) {
        const baseIdx = (y * nx) * 9;
        for (let k = 1; k < 9; k++) {
          if (D2Q9_VELOCITIES[k][0] < 0) {
            f[baseIdx + k] = fNew[baseIdx + D2Q9_OPPOSITE[k]];
          }
        }
      }
    } else if (this.location === 'right') {
      for (let y = 0; y < ny; y++) {
        const baseIdx = (y * nx + nx - 1) * 9;
        for (let k = 1; k < 9; k++) {
          if (D2Q9_VELOCITIES[k][0] > 0) {
            f[baseIdx + k] = fNew[baseIdx + D2Q9_OPPOSITE[k]];
          }
        }
      }
    }
  }

  private applySlip(lattice: D2Q9Lattice): void {
    const { nx, ny, f } = lattice;

    if (this.location === 'bottom') {
      for (let x = 0; x < nx; x++) {
        const baseIdx = x * 9;
        const srcBase = nx * 9 + baseIdx;
        for (let k = 1; k < 9; k++) {
          if (D2Q9_VELOCITIES[k][1] < 0) {
            const reflectK = this.reflectHorizontal(k);
            f[baseIdx + k] = f[srcBase + reflectK];
          }
        }
      }
    } else if (this.location === 'top') {
      for (let x = 0; x < nx; x++) {
        const baseIdx = ((ny - 1) * nx + x) * 9;
        const srcBase = ((ny - 2) * nx + x) * 9;
        for (let k = 1; k < 9; k++) {
          if (D2Q9_VELOCITIES[k][1] > 0) {
            const reflectK = this.reflectHorizontal(k);
            f[baseIdx + k] = f[srcBase + reflectK];
          }
        }
      }
    } else if (this.location === 'left') {
      for (let y = 0; y < ny; y++) {
        const baseIdx = (y * nx) * 9;
        const srcBase = (y * nx + 1) * 9;
        for (let k = 1; k < 9; k++) {
          if (D2Q9_VELOCITIES[k][0] < 0) {
            const reflectK = this.reflectVertical(k);
            f[baseIdx + k] = f[srcBase + reflectK];
          }
        }
      }
    } else if (this.location === 'right') {
      for (let y = 0; y < ny; y++) {
        const baseIdx = (y * nx + nx - 1) * 9;
        const srcBase = (y * nx + nx - 2) * 9;
        for (let k = 1; k < 9; k++) {
          if (D2Q9_VELOCITIES[k][0] > 0) {
            const reflectK = this.reflectVertical(k);
            f[baseIdx + k] = f[srcBase + reflectK];
          }
        }
      }
    }
  }

  private reflectHorizontal(k: number): number {
    const map: Record<number, number> = { 2: 4, 4: 2, 5: 8, 6: 7, 7: 6, 8: 5 };
    return map[k] ?? k;
  }

  private reflectVertical(k: number): number {
    const map: Record<number, number> = { 1: 3, 3: 1, 5: 6, 6: 5, 7: 8, 8: 7 };
    return map[k] ?? k;
  }
}
