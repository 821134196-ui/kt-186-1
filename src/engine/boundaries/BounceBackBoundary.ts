import { D2Q9_VELOCITIES, D2Q9_OPPOSITE } from '../types';
import { D2Q9Lattice } from '../D2Q9Lattice';
import { FieldStorage } from '../fields/FieldStorage';
import { BoundaryConditionBase } from './BoundaryHandler';

export class BounceBackBoundary extends BoundaryConditionBase {
  type = 'bounceback' as const;

  apply(lattice: D2Q9Lattice, _field: FieldStorage): void {
    const { nx, ny, mask, f, fNew } = lattice;

    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        if (!mask[y * nx + x]) continue;

        const baseIdx = (y * nx + x) * 9;

        for (let k = 1; k < 9; k++) {
          const opposite = D2Q9_OPPOSITE[k];
          f[baseIdx + k] = fNew[baseIdx + opposite];
        }
      }
    }
  }

  applyAtNode(lattice: D2Q9Lattice, x: number, y: number): void {
    const baseIdx = lattice.getFIndex(x, y, 0);
    for (let k = 1; k < 9; k++) {
      const opposite = D2Q9_OPPOSITE[k];
      lattice.f[baseIdx + k] = lattice.fNew[baseIdx + opposite];
    }
  }

  applyToEdges(lattice: D2Q9Lattice, edge: 'left' | 'right' | 'top' | 'bottom'): void {
    const { nx, ny, f, fNew } = lattice;

    if (edge === 'left') {
      for (let y = 0; y < ny; y++) {
        const baseIdx = (y * nx) * 9;
        for (let k = 1; k < 9; k++) {
          if (D2Q9_VELOCITIES[k][0] < 0) {
            f[baseIdx + k] = fNew[baseIdx + D2Q9_OPPOSITE[k]];
          }
        }
      }
    } else if (edge === 'right') {
      for (let y = 0; y < ny; y++) {
        const baseIdx = (y * nx + nx - 1) * 9;
        for (let k = 1; k < 9; k++) {
          if (D2Q9_VELOCITIES[k][0] > 0) {
            f[baseIdx + k] = fNew[baseIdx + D2Q9_OPPOSITE[k]];
          }
        }
      }
    } else if (edge === 'bottom') {
      for (let x = 0; x < nx; x++) {
        const baseIdx = x * 9;
        for (let k = 1; k < 9; k++) {
          if (D2Q9_VELOCITIES[k][1] < 0) {
            f[baseIdx + k] = fNew[baseIdx + D2Q9_OPPOSITE[k]];
          }
        }
      }
    } else if (edge === 'top') {
      for (let x = 0; x < nx; x++) {
        const baseIdx = ((ny - 1) * nx + x) * 9;
        for (let k = 1; k < 9; k++) {
          if (D2Q9_VELOCITIES[k][1] > 0) {
            f[baseIdx + k] = fNew[baseIdx + D2Q9_OPPOSITE[k]];
          }
        }
      }
    }
  }
}
