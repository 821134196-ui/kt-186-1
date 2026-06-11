import { D2Q9Lattice } from '../D2Q9Lattice';
import { FieldStorage } from '../fields/FieldStorage';
import { BoundaryType } from '../types';

export interface BoundaryCondition {
  type: BoundaryType;
  apply(lattice: D2Q9Lattice, field: FieldStorage): void;
}

export abstract class BoundaryConditionBase implements BoundaryCondition {
  abstract type: BoundaryType;
  abstract apply(lattice: D2Q9Lattice, field: FieldStorage): void;
}

type BoundaryLocation = 'left' | 'right' | 'top' | 'bottom';

export class BoundaryHandler {
  private boundaries: Map<BoundaryLocation, BoundaryCondition> = new Map();
  private obstacleBoundary: BoundaryCondition | null = null;

  setBoundary(location: BoundaryLocation, boundary: BoundaryCondition): void {
    this.boundaries.set(location, boundary);
  }

  setObstacleBoundary(boundary: BoundaryCondition): void {
    this.obstacleBoundary = boundary;
  }

  getBoundary(location: BoundaryLocation): BoundaryCondition | undefined {
    return this.boundaries.get(location);
  }

  removeBoundary(location: BoundaryLocation): void {
    this.boundaries.delete(location);
  }

  applyAll(lattice: D2Q9Lattice, field: FieldStorage): void {
    this.boundaries.forEach((boundary) => {
      boundary.apply(lattice, field);
    });

    if (this.obstacleBoundary) {
      this.applyObstacleBoundaries(lattice, field);
    }
  }

  private applyObstacleBoundaries(lattice: D2Q9Lattice, field: FieldStorage): void {
    if (!this.obstacleBoundary) return;
    this.obstacleBoundary.apply(lattice, field);
  }

  clear(): void {
    this.boundaries.clear();
    this.obstacleBoundary = null;
  }
}
