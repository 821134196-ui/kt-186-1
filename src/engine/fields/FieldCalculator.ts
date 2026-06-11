import { FieldStorage } from './FieldStorage';

export class FieldCalculator {
  static computeDerivedQuantities(field: FieldStorage): void {
    field.computeSpeed();
    field.computePressureFromDensity();
    field.computeVorticity();
  }

  static computeTotalMass(field: FieldStorage, mask?: Uint8Array): number {
    let totalMass = 0;
    const { density, size } = field;

    if (mask) {
      for (let i = 0; i < size; i++) {
        if (!mask[i]) {
          totalMass += density[i];
        }
      }
    } else {
      for (let i = 0; i < size; i++) {
        totalMass += density[i];
      }
    }

    return totalMass;
  }

  static computeAverageSpeed(field: FieldStorage, mask?: Uint8Array): number {
    let totalSpeed = 0;
    let count = 0;
    const { speed, size } = field;

    if (mask) {
      for (let i = 0; i < size; i++) {
        if (!mask[i]) {
          totalSpeed += speed[i];
          count++;
        }
      }
    } else {
      for (let i = 0; i < size; i++) {
        totalSpeed += speed[i];
        count++;
      }
    }

    return count > 0 ? totalSpeed / count : 0;
  }

  static computeMaxSpeed(field: FieldStorage, mask?: Uint8Array): number {
    let maxSpeed = 0;
    const { speed, size } = field;

    if (mask) {
      for (let i = 0; i < size; i++) {
        if (!mask[i] && speed[i] > maxSpeed) {
          maxSpeed = speed[i];
        }
      }
    } else {
      for (let i = 0; i < size; i++) {
        if (speed[i] > maxSpeed) {
          maxSpeed = speed[i];
        }
      }
    }

    return maxSpeed;
  }

  static computeMassFlowRate(
    field: FieldStorage,
    location: 'left' | 'right' | 'top' | 'bottom'
  ): number {
    const { nx, ny, density, velocityU, velocityV } = field;
    let massFlow = 0;

    if (location === 'left' || location === 'right') {
      const x = location === 'left' ? 0 : nx - 1;
      for (let y = 0; y < ny; y++) {
        const idx = y * nx + x;
        massFlow += density[idx] * velocityU[idx];
      }
    } else {
      const y = location === 'bottom' ? 0 : ny - 1;
      for (let x = 0; x < nx; x++) {
        const idx = y * nx + x;
        massFlow += density[idx] * velocityV[idx];
      }
    }

    return massFlow;
  }
}
