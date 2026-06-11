import { FieldStorage } from '../engine/fields/FieldStorage';
import { FieldCalculator } from '../engine/fields/FieldCalculator';

export interface MassConservationResult {
  totalMass: number;
  initialMass: number;
  massChange: number;
  relativeError: number;
  inflowRate: number;
  outflowRate: number;
  fluxDifference: number;
}

export class MassConservation {
  private initialMass: number = 0;
  private initialized: boolean = false;

  initialize(initialMass: number): void {
    this.initialMass = initialMass;
    this.initialized = true;
  }

  reset(): void {
    this.initialized = false;
    this.initialMass = 0;
  }

  check(field: FieldStorage, mask?: Uint8Array): MassConservationResult {
    if (!this.initialized) {
      this.initialMass = FieldCalculator.computeTotalMass(field, mask);
      this.initialized = true;
    }

    const totalMass = FieldCalculator.computeTotalMass(field, mask);
    const massChange = totalMass - this.initialMass;
    const relativeError = this.initialMass > 0
      ? Math.abs(massChange) / this.initialMass
      : 0;

    const inflowRate = FieldCalculator.computeMassFlowRate(field, 'left');
    const outflowRate = FieldCalculator.computeMassFlowRate(field, 'right');
    const fluxDifference = Math.abs(inflowRate + outflowRate);

    return {
      totalMass,
      initialMass: this.initialMass,
      massChange,
      relativeError,
      inflowRate,
      outflowRate,
      fluxDifference,
    };
  }

  checkFluxBalance(field: FieldStorage): {
    left: number;
    right: number;
    top: number;
    bottom: number;
    netFlux: number;
  } {
    const left = FieldCalculator.computeMassFlowRate(field, 'left');
    const right = FieldCalculator.computeMassFlowRate(field, 'right');
    const top = FieldCalculator.computeMassFlowRate(field, 'top');
    const bottom = FieldCalculator.computeMassFlowRate(field, 'bottom');

    const netFlux = left + right + top + bottom;

    return { left, right, top, bottom, netFlux };
  }
}
