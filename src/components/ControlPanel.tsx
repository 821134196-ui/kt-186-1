import { useState } from 'react';
import { ChevronDown, ChevronRight, Circle, Square, Plus, Trash2, GripVertical } from 'lucide-react';
import { useParameterStore, useSimulationStore, useVisualizationStore } from '../store';
import { presets, getCategories } from '../io/presets';
import { BoundaryType, Obstacle, ObstacleType } from '../engine/types';

interface ControlPanelProps {
  simulator: any;
  onReset: () => void;
}

function Section({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-slate-700">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-slate-800/50 transition-colors"
      >
        <span className="text-sm font-medium text-slate-200">{title}</span>
        {open ? <ChevronDown size={14} className="text-slate-400" /> : <ChevronRight size={14} className="text-slate-400" />}
      </button>
      {open && <div className="px-3 pb-3">{children}</div>}
    </div>
  );
}

function SliderRow({
  label,
  value,
  onChange,
  min,
  max,
  step,
  unit,
  disabled,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  unit?: string;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-slate-400">{label}</span>
        <span className="text-cyan-400 font-mono">
          {value.toFixed(step < 1 ? 3 : 0)}
          {unit && <span className="text-slate-500 ml-1">{unit}</span>}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        disabled={disabled}
        className="w-full h-1.5 accent-cyan-500 disabled:opacity-40"
      />
    </div>
  );
}

export function ControlPanel({ simulator, onReset }: ControlPanelProps) {
  const { params, setParams, boundaries, setBoundaries, obstacles, addObstacle, removeObstacle, selectedObstacleId, loadPreset } =
    useParameterStore();
  const { isRunning } = useSimulationStore();
  const { cellScale, setCellScale, colormap, setColormap, arrowStride, setArrowStride } =
    useVisualizationStore();

  const categories = getCategories();

  const handleReynoldsChange = (Re: number) => {
    setParams({ reynolds: Re });
    if (simulator) {
      simulator.setReynolds(Re);
    }
  };

  const handleInletVelocityChange = (v: number) => {
    setParams({ inletVelocity: v });
    if (simulator) {
      simulator.setInletVelocity(v);
    }
  };

  const handleTauChange = (tau: number) => {
    setParams({ relaxationTime: tau });
    if (simulator) {
      simulator.setRelaxationTime(tau);
    }
  };

  const handleAddObstacle = (type: ObstacleType) => {
    const newObs: Obstacle = {
      id: `obs-${Date.now()}`,
      type,
      position: { x: params.nx / 2, y: params.ny / 2 },
      size: type === 'circle' ? { radius: 12 } : { width: 30, height: 30 },
      rotation: 0,
      boundaryType: 'bounceback',
    };
    addObstacle(newObs);
    if (simulator) {
      simulator.addObstacle(newObs);
    }
  };

  const handleRemoveObstacle = (id: string) => {
    removeObstacle(id);
    if (simulator) {
      simulator.removeObstacle(id);
    }
  };

  const handlePresetLoad = (presetId: string) => {
    const preset = presets.find((p) => p.id === presetId);
    if (!preset) return;

    loadPreset({
      params: preset.params,
      boundaries: preset.boundaries,
      obstacles: preset.obstacles,
    });

    if (simulator) {
      simulator.resize(preset.params.nx, preset.params.ny);
      simulator.setBoundaryConfig(preset.boundaries);
      simulator.obstacles = preset.obstacles;
      simulator.setRelaxationTime(preset.params.relaxationTime);
      simulator.setInletVelocity(preset.params.inletVelocity);
      onReset();
    }
  };

  const handleBoundaryTypeChange = (location: 'left' | 'right' | 'top' | 'bottom', type: BoundaryType) => {
    const newBoundaries = boundaries.map((b) =>
      b.location === location ? { ...b, type } : b
    );
    setBoundaries(newBoundaries);
    if (simulator) {
      simulator.setBoundaryConfig(newBoundaries);
    }
  };

  return (
    <div className="w-72 bg-slate-900 border-r border-slate-700 overflow-y-auto flex-shrink-0">
      <div className="py-2">
        <Section title="算例库">
          <div className="space-y-2">
            {categories.map((cat) => (
              <div key={cat}>
                <div className="text-xs text-slate-500 mb-1 px-1">{cat}</div>
                <div className="space-y-1">
                  {presets
                    .filter((p) => p.category === cat)
                    .map((preset) => (
                      <button
                        key={preset.id}
                        onClick={() => handlePresetLoad(preset.id)}
                        className="w-full text-left px-2 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 rounded text-slate-300 transition-colors"
                      >
                        {preset.name}
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section title="仿真参数">
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="text-xs text-slate-400 block mb-1">网格 X</label>
                <input
                  type="number"
                  value={params.nx}
                  onChange={(e) => setParams({ nx: parseInt(e.target.value) || 100 })}
                  disabled={isRunning}
                  className="w-full bg-slate-800 text-slate-200 text-sm rounded px-2 py-1 border border-slate-600 focus:outline-none focus:border-cyan-500 disabled:opacity-50"
                />
              </div>
              <div className="flex-1">
                <label className="text-xs text-slate-400 block mb-1">网格 Y</label>
                <input
                  type="number"
                  value={params.ny}
                  onChange={(e) => setParams({ ny: parseInt(e.target.value) || 100 })}
                  disabled={isRunning}
                  className="w-full bg-slate-800 text-slate-200 text-sm rounded px-2 py-1 border border-slate-600 focus:outline-none focus:border-cyan-500 disabled:opacity-50"
                />
              </div>
            </div>

            <SliderRow
              label="雷诺数 Re"
              value={params.reynolds}
              onChange={handleReynoldsChange}
              min={1}
              max={1000}
              step={1}
            />

            <SliderRow
              label="入口速度"
              value={params.inletVelocity}
              onChange={handleInletVelocityChange}
              min={0.001}
              max={0.3}
              step={0.005}
            />

            <SliderRow
              label="松弛时间 τ"
              value={params.relaxationTime}
              onChange={handleTauChange}
              min={0.51}
              max={2}
              step={0.01}
            />
          </div>
        </Section>

        <Section title="边界条件">
          <div className="space-y-2">
            {['left', 'right', 'top', 'bottom'].map((loc) => {
              const boundary = boundaries.find((b) => b.location === loc);
              const labels: Record<string, string> = { left: '左侧', right: '右侧', top: '顶部', bottom: '底部' };
              return (
                <div key={loc} className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 w-12">{labels[loc]}</span>
                  <select
                    value={boundary?.type || 'wall'}
                    onChange={(e) =>
                      handleBoundaryTypeChange(loc as any, e.target.value as BoundaryType)
                    }
                    disabled={isRunning}
                    className="flex-1 bg-slate-800 text-slate-200 text-xs rounded px-2 py-1 border border-slate-600 focus:outline-none focus:border-cyan-500 disabled:opacity-50"
                  >
                    <option value="inflow">入流</option>
                    <option value="outflow">出流</option>
                    <option value="wall">壁面</option>
                    <option value="bounceback">反弹</option>
                    <option value="periodic">周期</option>
                  </select>
                </div>
              );
            })}
          </div>
        </Section>

        <Section title="障碍物">
          <div className="flex gap-2 mb-3">
            <button
              onClick={() => handleAddObstacle('circle')}
              disabled={isRunning}
              className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-slate-300 transition-colors disabled:opacity-50"
            >
              <Circle size={12} />
              圆形
            </button>
            <button
              onClick={() => handleAddObstacle('rectangle')}
              disabled={isRunning}
              className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-slate-300 transition-colors disabled:opacity-50"
            >
              <Square size={12} />
              矩形
            </button>
          </div>

          <div className="space-y-1 max-h-40 overflow-y-auto">
            {obstacles.map((obs, idx) => (
              <div
                key={obs.id}
                className={`flex items-center gap-2 px-2 py-1.5 rounded text-xs ${
                  selectedObstacleId === obs.id
                    ? 'bg-cyan-900/30 border border-cyan-600'
                    : 'bg-slate-800 hover:bg-slate-700'
                }`}
              >
                <GripVertical size={12} className="text-slate-500 cursor-grab" />
                <span className="text-slate-300 flex-1">
                  {obs.type === 'circle' ? '圆形' : '矩形'} #{idx + 1}
                </span>
                <button
                  onClick={() => handleRemoveObstacle(obs.id)}
                  disabled={isRunning}
                  className="p-0.5 hover:bg-red-900/50 text-slate-500 hover:text-red-400 rounded disabled:opacity-50"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
            {obstacles.length === 0 && (
              <div className="text-center text-xs text-slate-500 py-3">
                暂无障碍物，点击上方添加
              </div>
            )}
          </div>
        </Section>

        <Section title="可视化设置">
          <div className="space-y-3">
            <div className="space-y-1">
              <span className="text-xs text-slate-400">色卡</span>
              <select
                value={colormap}
                onChange={(e) => setColormap(e.target.value)}
                className="w-full bg-slate-800 text-slate-200 text-xs rounded px-2 py-1 border border-slate-600 focus:outline-none focus:border-cyan-500"
              >
                <option value="viridis">Viridis</option>
                <option value="plasma">Plasma</option>
                <option value="rainbow">Rainbow</option>
                <option value="coolwarm">Coolwarm</option>
                <option value="ocean">Ocean</option>
                <option value="fire">Fire</option>
                <option value="grayscale">灰度</option>
              </select>
            </div>

            <SliderRow
              label="显示缩放"
              value={cellScale}
              onChange={setCellScale}
              min={1}
              max={8}
              step={1}
              unit="x"
            />

            <SliderRow
              label="箭头密度"
              value={arrowStride}
              onChange={setArrowStride}
              min={5}
              max={40}
              step={1}
            />
          </div>
        </Section>
      </div>
    </div>
  );
}
