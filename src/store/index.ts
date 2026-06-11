import { create } from 'zustand';
import {
  SimulationParams,
  SimulationStats,
  BoundaryConfig,
  Obstacle,
  VisualizationMode,
} from '../engine/types';

interface SimulationState {
  isRunning: boolean;
  isPaused: boolean;
  step: number;
  time: number;
  speedMultiplier: number;
  stats: SimulationStats;

  start: () => void;
  pause: () => void;
  toggle: () => void;
  reset: () => void;
  stepOnce: () => void;
  setSpeedMultiplier: (speed: number) => void;
  setStats: (stats: SimulationStats) => void;
  setStep: (step: number) => void;
}

const initialStats: SimulationStats = {
  step: 0,
  time: 0,
  fps: 0,
  stepsPerSecond: 0,
  totalMass: 0,
  massError: 0,
  avgVelocity: 0,
  maxVelocity: 0,
};

export const useSimulationStore = create<SimulationState>((set) => ({
  isRunning: false,
  isPaused: true,
  step: 0,
  time: 0,
  speedMultiplier: 1,
  stats: initialStats,

  start: () => set({ isRunning: true, isPaused: false }),
  pause: () => set({ isRunning: false, isPaused: true }),
  toggle: () => set((state) => ({ isRunning: !state.isRunning, isPaused: state.isRunning })),
  reset: () => set({ isRunning: false, isPaused: true, step: 0, time: 0, stats: initialStats }),
  stepOnce: () => set((state) => ({ step: state.step + 1, time: state.time + 1 })),
  setSpeedMultiplier: (speed) => set({ speedMultiplier: speed }),
  setStats: (stats) => set({ stats, step: stats.step, time: stats.time }),
  setStep: (step) => set({ step, time: step }),
}));

interface ParameterState {
  params: SimulationParams;
  boundaries: BoundaryConfig[];
  obstacles: Obstacle[];
  selectedObstacleId: string | null;

  setParams: (params: Partial<SimulationParams>) => void;
  setBoundaries: (boundaries: BoundaryConfig[]) => void;
  setObstacles: (obstacles: Obstacle[]) => void;
  addObstacle: (obstacle: Obstacle) => void;
  removeObstacle: (id: string) => void;
  updateObstacle: (obstacle: Obstacle) => void;
  selectObstacle: (id: string | null) => void;
  loadPreset: (preset: { params: SimulationParams; boundaries: BoundaryConfig[]; obstacles: Obstacle[] }) => void;
}

const defaultParams: SimulationParams = {
  nx: 400,
  ny: 100,
  relaxationTime: 0.8,
  inletVelocity: 0.1,
  reynolds: 100,
  initialDensity: 1.0,
};

const defaultBoundaries: BoundaryConfig[] = [
  { location: 'left', type: 'inflow', params: { velocity: { u: 0.1, v: 0 } } },
  { location: 'right', type: 'outflow' },
  { location: 'top', type: 'wall', params: { wallCondition: 'noslip' } },
  { location: 'bottom', type: 'wall', params: { wallCondition: 'noslip' } },
];

const defaultObstacles: Obstacle[] = [
  {
    id: 'cylinder-1',
    type: 'circle',
    position: { x: 100, y: 50 },
    size: { radius: 15 },
    rotation: 0,
    boundaryType: 'bounceback',
  },
];

export const useParameterStore = create<ParameterState>((set) => ({
  params: defaultParams,
  boundaries: defaultBoundaries,
  obstacles: defaultObstacles,
  selectedObstacleId: null,

  setParams: (params) =>
    set((state) => ({ params: { ...state.params, ...params } })),

  setBoundaries: (boundaries) => set({ boundaries }),

  setObstacles: (obstacles) => set({ obstacles }),

  addObstacle: (obstacle) =>
    set((state) => ({ obstacles: [...state.obstacles, obstacle] })),

  removeObstacle: (id) =>
    set((state) => ({
      obstacles: state.obstacles.filter((o) => o.id !== id),
      selectedObstacleId: state.selectedObstacleId === id ? null : state.selectedObstacleId,
    })),

  updateObstacle: (obstacle) =>
    set((state) => ({
      obstacles: state.obstacles.map((o) =>
        o.id === obstacle.id ? obstacle : o
      ),
    })),

  selectObstacle: (id) => set({ selectedObstacleId: id }),

  loadPreset: (preset) =>
    set({
      params: preset.params,
      boundaries: preset.boundaries,
      obstacles: preset.obstacles,
      selectedObstacleId: null,
    }),
}));

interface VisualizationState {
  mode: VisualizationMode;
  showVelocityArrows: boolean;
  arrowStride: number;
  cellScale: number;
  colormap: string;
  showParticles: boolean;
  particleCount: number;

  setMode: (mode: VisualizationMode) => void;
  setShowVelocityArrows: (show: boolean) => void;
  setArrowStride: (stride: number) => void;
  setCellScale: (scale: number) => void;
  setColormap: (colormap: string) => void;
  setShowParticles: (show: boolean) => void;
  setParticleCount: (count: number) => void;
}

export const useVisualizationStore = create<VisualizationState>((set) => ({
  mode: 'velocity',
  showVelocityArrows: false,
  arrowStride: 15,
  cellScale: 3,
  colormap: 'viridis',
  showParticles: false,
  particleCount: 2000,

  setMode: (mode) => set({ mode }),
  setShowVelocityArrows: (show) => set({ showVelocityArrows: show }),
  setArrowStride: (stride) => set({ arrowStride: stride }),
  setCellScale: (scale) => set({ cellScale: scale }),
  setColormap: (colormap) => set({ colormap }),
  setShowParticles: (show) => set({ showParticles: show }),
  setParticleCount: (count) => set({ particleCount: count }),
}));
