import { SimulationParams, BoundaryConfig, Obstacle } from '../engine/types';

export interface Preset {
  id: string;
  name: string;
  description: string;
  category: string;
  params: SimulationParams;
  boundaries: BoundaryConfig[];
  obstacles: Obstacle[];
}

export const presets: Preset[] = [
  {
    id: 'cylinder-flow',
    name: '圆柱绕流',
    description: '经典圆柱绕流算例，可观察到涡街脱落现象',
    category: '经典算例',
    params: {
      nx: 400,
      ny: 120,
      relaxationTime: 0.8,
      inletVelocity: 0.1,
      reynolds: 100,
      initialDensity: 1.0,
    },
    boundaries: [
      { location: 'left', type: 'inflow', params: { velocity: { u: 0.1, v: 0 } } },
      { location: 'right', type: 'outflow' },
      { location: 'top', type: 'wall', params: { wallCondition: 'noslip' } },
      { location: 'bottom', type: 'wall', params: { wallCondition: 'noslip' } },
    ],
    obstacles: [
      {
        id: 'cylinder-1',
        type: 'circle',
        position: { x: 80, y: 60 },
        size: { radius: 15 },
        rotation: 0,
        boundaryType: 'bounceback',
      },
    ],
  },
  {
    id: 'poiseuille-flow',
    name: 'Poiseuille 流',
    description: '二维槽道泊肃叶流动，用于验证程序正确性',
    category: '验证算例',
    params: {
      nx: 200,
      ny: 60,
      relaxationTime: 0.8,
      inletVelocity: 0.05,
      reynolds: 20,
      initialDensity: 1.0,
    },
    boundaries: [
      { location: 'left', type: 'inflow', params: { velocity: { u: 0.05, v: 0 } } },
      { location: 'right', type: 'outflow' },
      { location: 'top', type: 'wall', params: { wallCondition: 'noslip' } },
      { location: 'bottom', type: 'wall', params: { wallCondition: 'noslip' } },
    ],
    obstacles: [],
  },
  {
    id: 'backward-step',
    name: '后台阶流动',
    description: '后台阶流动，展示流动分离与再附着',
    category: '经典算例',
    params: {
      nx: 400,
      ny: 150,
      relaxationTime: 0.75,
      inletVelocity: 0.08,
      reynolds: 150,
      initialDensity: 1.0,
    },
    boundaries: [
      { location: 'left', type: 'inflow', params: { velocity: { u: 0.08, v: 0 } } },
      { location: 'right', type: 'outflow' },
      { location: 'top', type: 'wall', params: { wallCondition: 'noslip' } },
      { location: 'bottom', type: 'wall', params: { wallCondition: 'noslip' } },
    ],
    obstacles: [
      {
        id: 'step-1',
        type: 'rectangle',
        position: { x: 60, y: 30 },
        size: { width: 120, height: 60 },
        rotation: 0,
        boundaryType: 'bounceback',
      },
    ],
  },
  {
    id: 'lattice-cavity',
    name: '方腔驱动流',
    description: '顶盖驱动方腔流动，经典基准测试',
    category: '经典算例',
    params: {
      nx: 128,
      ny: 128,
      relaxationTime: 0.8,
      inletVelocity: 0.1,
      reynolds: 100,
      initialDensity: 1.0,
    },
    boundaries: [
      { location: 'left', type: 'wall', params: { wallCondition: 'noslip' } },
      { location: 'right', type: 'wall', params: { wallCondition: 'noslip' } },
      { location: 'bottom', type: 'wall', params: { wallCondition: 'noslip' } },
      { location: 'top', type: 'wall', params: { wallCondition: 'noslip' } },
    ],
    obstacles: [],
  },
  {
    id: 'twin-cylinder',
    name: '双圆柱绕流',
    description: '串列双圆柱绕流，观察涡街相互作用',
    category: '经典算例',
    params: {
      nx: 500,
      ny: 150,
      relaxationTime: 0.75,
      inletVelocity: 0.1,
      reynolds: 150,
      initialDensity: 1.0,
    },
    boundaries: [
      { location: 'left', type: 'inflow', params: { velocity: { u: 0.1, v: 0 } } },
      { location: 'right', type: 'outflow' },
      { location: 'top', type: 'wall', params: { wallCondition: 'noslip' } },
      { location: 'bottom', type: 'wall', params: { wallCondition: 'noslip' } },
    ],
    obstacles: [
      {
        id: 'cylinder-1',
        type: 'circle',
        position: { x: 100, y: 75 },
        size: { radius: 12 },
        rotation: 0,
        boundaryType: 'bounceback',
      },
      {
        id: 'cylinder-2',
        type: 'circle',
        position: { x: 180, y: 75 },
        size: { radius: 12 },
        rotation: 0,
        boundaryType: 'bounceback',
      },
    ],
  },
  {
    id: 'sudden-contraction',
    name: '突缩通道',
    description: '突然收缩的通道流动',
    category: '通道流动',
    params: {
      nx: 400,
      ny: 160,
      relaxationTime: 0.8,
      inletVelocity: 0.06,
      reynolds: 80,
      initialDensity: 1.0,
    },
    boundaries: [
      { location: 'left', type: 'inflow', params: { velocity: { u: 0.06, v: 0 } } },
      { location: 'right', type: 'outflow' },
      { location: 'top', type: 'wall', params: { wallCondition: 'noslip' } },
      { location: 'bottom', type: 'wall', params: { wallCondition: 'noslip' } },
    ],
    obstacles: [
      {
        id: 'contraction-top',
        type: 'rectangle',
        position: { x: 200, y: 140 },
        size: { width: 80, height: 40 },
        rotation: 0,
        boundaryType: 'bounceback',
      },
      {
        id: 'contraction-bottom',
        type: 'rectangle',
        position: { x: 200, y: 20 },
        size: { width: 80, height: 40 },
        rotation: 0,
        boundaryType: 'bounceback',
      },
    ],
  },
];

export function getPreset(id: string): Preset | undefined {
  return presets.find((p) => p.id === id);
}

export function getPresetsByCategory(category: string): Preset[] {
  return presets.filter((p) => p.category === category);
}

export function getCategories(): string[] {
  const cats = new Set(presets.map((p) => p.category));
  return Array.from(cats);
}
