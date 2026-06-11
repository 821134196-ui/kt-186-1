import { D2Q9_VELOCITIES } from '../types';
import { D2Q9Lattice } from '../D2Q9Lattice';
import { FieldStorage } from '../fields/FieldStorage';
import { BoundaryConditionBase } from './BoundaryHandler';

export class OutflowBoundary extends BoundaryConditionBase {
  type = 'outflow' as const;
  location: 'left' | 'right' | 'top' | 'bottom';

  constructor(location: 'left' | 'right' | 'top' | 'bottom') {
    super();
    this.location = location;
  }

  apply(lattice: D2Q9Lattice, field: FieldStorage): void {
    const { nx, ny, f } = lattice;

    if (this.location === 'right') {
      for (let y = 0; y < ny; y++) {
        const idxLast = y * nx + nx - 1;
        const idxPrev = y * nx + nx - 2;

        field.density[idxLast] = field.density[idxPrev];
        field.velocityU[idxLast] = field.velocityU[idxPrev];
        field.velocityV[idxLast] = field.velocityV[idxPrev];

        const baseLast = idxLast * 9;
        const basePrev = idxPrev * 9;

        for (let k = 0; k < 9; k++) {
          if (D2Q9_VELOCITIES[k][0] < 0) {
            f[baseLast + k] = f[basePrev + k];
          }
        }
      }
    } else if (this.location === 'left') {
      for (let y = 0; y < ny; y++) {
        const idxLast = y * nx;
        const idxPrev = y * nx + 1;

        field.density[idxLast] = field.density[idxPrev];
        field.velocityU[idxLast] = field.velocityU[idxPrev];
        field.velocityV[idxLast] = field.velocityV[idxPrev];

        const baseLast = idxLast * 9;
        const basePrev = idxPrev * 9;

        for (let k = 0; k < 9; k++) {
          if (D2Q9_VELOCITIES[k][0] > 0) {
            f[baseLast + k] = f[basePrev + k];
          }
        }
      }
    } else if (this.location === 'top') {
      for (let x = 0; x < nx; x++) {
        const idxLast = (ny - 1) * nx + x;
        const idxPrev = (ny - 2) * nx + x;

        field.density[idxLast] = field.density[idxPrev];
        field.velocityU[idxLast] = field.velocityU[idxPrev];
        field.velocityV[idxLast] = field.velocityV[idxPrev];

        const baseLast = idxLast * 9;
        const basePrev = idxPrev * 9;

        for (let k = 0; k < 9; k++) {
          if (D2Q9_VELOCITIES[k][1] < 0) {
            f[baseLast + k] = f[basePrev + k];
          }
        }
      }
    } else if (this.location === 'bottom') {
      for (let x = 0; x < nx; x++) {
        const idxLast = x;
        const idxPrev = nx + x;

        field.density[idxLast] = field.density[idxPrev];
        field.velocityU[idxLast] = field.velocityU[idxPrev];
        field.velocityV[idxLast] = field.velocityV[idxPrev];

        const baseLast = idxLast * 9;
        const basePrev = idxPrev * 9;

        for (let k = 0; k < 9; k++) {
          if (D2Q9_VELOCITIES[k][1] > 0) {
            f[baseLast + k] = f[basePrev + k];
          }
        }
      }
    }
  }
}
