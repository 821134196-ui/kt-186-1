import { FieldStorage } from '../engine/fields/FieldStorage';

export interface PoiseuilleResult {
  yPositions: number[];
  simulatedVelocity: number[];
  analyticalVelocity: number[];
  l2Error: number;
  maxError: number;
  maxVelocity: number;
}

export class PoiseuilleValidator {
  static validate(
    field: FieldStorage,
    channelHeight: number,
    inletVelocity: number
  ): PoiseuilleResult {
    const { nx, ny, velocityU } = field;

    const yPositions: number[] = [];
    const simulatedVelocity: number[] = [];
    const analyticalVelocity: number[] = [];

    const halfH = channelHeight / 2;
    const centerY = ny / 2;
    const sampleX = Math.floor(nx * 0.8);

    let maxVel = 0;
    for (let y = 0; y < ny; y++) {
      const idx = y * nx + sampleX;
      const u = velocityU[idx];
      if (u > maxVel) maxVel = u;
    }

    let l2Error = 0;
    let maxError = 0;
    let count = 0;

    const Umax = 1.5 * inletVelocity;

    for (let y = 1; y < ny - 1; y++) {
      const yNorm = (y - centerY) / halfH;
      const idx = y * nx + sampleX;
      const uSim = velocityU[idx];

      const uAnalytical = Umax * (1 - yNorm * yNorm);

      yPositions.push(yNorm);
      simulatedVelocity.push(uSim);
      analyticalVelocity.push(uAnalytical);

      const err = Math.abs(uSim - uAnalytical);
      l2Error += err * err;
      if (err > maxError) maxError = err;
      count++;
    }

    l2Error = Math.sqrt(l2Error / count) / Umax;
    maxError = maxError / Umax;

    return {
      yPositions,
      simulatedVelocity,
      analyticalVelocity,
      l2Error,
      maxError,
      maxVelocity: maxVel,
    };
  }

  static generateAnalyticalProfile(
    ny: number,
    channelHeight: number,
    inletVelocity: number
  ): { y: number[]; u: number[] } {
    const y: number[] = [];
    const u: number[] = [];
    const halfH = channelHeight / 2;
    const centerY = ny / 2;
    const Umax = 1.5 * inletVelocity;

    for (let yi = 0; yi < ny; yi++) {
      const yNorm = (yi - centerY) / halfH;
      y.push(yNorm);
      u.push(Umax * (1 - yNorm * yNorm));
    }

    return { y, u };
  }
}
