export type BoundaryType = 'bounceback' | 'inflow' | 'outflow' | 'wall' | 'periodic';

export type WallCondition = 'noslip' | 'slip';

export type VisualizationMode = 'velocity' | 'vorticity' | 'pressure' | 'density' | 'particles';

export type ObstacleType = 'circle' | 'rectangle';

export interface Velocity {
  u: number;
  v: number;
}

export interface BoundaryConfig {
  location: 'left' | 'right' | 'top' | 'bottom';
  type: BoundaryType;
  params?: {
    velocity?: Velocity;
    density?: number;
    wallCondition?: WallCondition;
    slipLength?: number;
  };
}

export interface Obstacle {
  id: string;
  type: ObstacleType;
  position: { x: number; y: number };
  size: {
    width?: number;
    height?: number;
    radius?: number;
  };
  rotation: number;
  boundaryType: BoundaryType;
}

export interface SimulationParams {
  nx: number;
  ny: number;
  relaxationTime: number;
  inletVelocity: number;
  reynolds: number;
  initialDensity: number;
}

export interface SimulationStats {
  step: number;
  time: number;
  fps: number;
  stepsPerSecond: number;
  totalMass: number;
  massError: number;
  avgVelocity: number;
  maxVelocity: number;
}

export const D2Q9_VELOCITIES: number[][] = [
  [0, 0],
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
];

export const D2Q9_WEIGHTS: number[] = [
  4 / 9,
  1 / 9,
  1 / 9,
  1 / 9,
  1 / 9,
  1 / 36,
  1 / 36,
  1 / 36,
  1 / 36,
];

export const D2Q9_OPPOSITE: number[] = [0, 3, 4, 1, 2, 7, 8, 5, 6];

export const SOUND_SPEED_SQUARED = 1 / 3;
