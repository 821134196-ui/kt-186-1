import { useSimulationStore, useParameterStore, useVisualizationStore } from '../store';
import { Cpu, Grid, Eye, Palette } from 'lucide-react';

export function StatusBar() {
  const { isRunning, step, speedMultiplier } = useSimulationStore();
  const { params } = useParameterStore();
  const { mode, cellScale } = useVisualizationStore();

  const modeLabels: Record<string, string> = {
    velocity: '速度场',
    vorticity: '涡量场',
    pressure: '压力场',
    density: '密度场',
    particles: '粒子追踪',
  };

  return (
    <div className="h-7 bg-slate-950 border-t border-slate-800 flex items-center px-3 text-xs text-slate-500 gap-4">
      <div className="flex items-center gap-1.5">
        <div
          className={`w-2 h-2 rounded-full ${
            isRunning ? 'bg-emerald-500 animate-pulse' : 'bg-slate-600'
          }`}
        />
        <span>{isRunning ? '运行中' : '已暂停'}</span>
      </div>

      <div className="flex items-center gap-1.5">
        <Grid size={12} />
        <span>
          {params.nx} × {params.ny}
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <Cpu size={12} />
        <span>步 {step.toLocaleString()}</span>
      </div>

      <div className="flex items-center gap-1.5">
        <span>速度 {speedMultiplier.toFixed(1)}x</span>
      </div>

      <div className="flex-1" />

      <div className="flex items-center gap-1.5">
        <Eye size={12} />
        <span>{modeLabels[mode]}</span>
      </div>

      <div className="flex items-center gap-1.5">
        <Palette size={12} />
        <span>缩放 {cellScale}x</span>
      </div>
    </div>
  );
}
