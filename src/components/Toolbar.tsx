import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Download,
  Upload,
  Settings,
  Zap,
} from 'lucide-react';
import { useSimulationStore, useParameterStore, useVisualizationStore } from '../store';
import { ConfigIO } from '../io/ConfigIO';
import { DataExporter } from '../io/DataExporter';
import { VisualizationMode } from '../engine/types';

interface ToolbarProps {
  simulator: any;
  particleTracker: any;
}

const visualizationModes: { value: VisualizationMode; label: string }[] = [
  { value: 'velocity', label: '速度场' },
  { value: 'vorticity', label: '涡量场' },
  { value: 'pressure', label: '压力场' },
  { value: 'density', label: '密度场' },
  { value: 'particles', label: '粒子追踪' },
];

export function Toolbar({ simulator, particleTracker }: ToolbarProps) {
  const { isRunning, toggle, reset, stepOnce, speedMultiplier, setSpeedMultiplier, setStep } =
    useSimulationStore();
  const { params, boundaries, obstacles, loadPreset, setParams, setBoundaries, setObstacles } =
    useParameterStore();
  const { mode, setMode, showVelocityArrows, setShowVelocityArrows, showParticles, setShowParticles } =
    useVisualizationStore();

  const handleReset = () => {
    if (simulator) {
      simulator.reset();
      reset();
      if (particleTracker) particleTracker.reset();
    }
  };

  const handleStep = () => {
    if (simulator) {
      simulator.stepSimulation();
      stepOnce();
      const stats = simulator.getStats();
      setStep(stats.step);
    }
  };

  const handleExportVTK = () => {
    if (simulator) {
      DataExporter.exportVTK(simulator.field, simulator.lattice);
    }
  };

  const handleExportCSV = () => {
    if (simulator) {
      DataExporter.exportCSV(simulator.field, simulator.lattice);
    }
  };

  const handleExportConfig = () => {
    ConfigIO.downloadYaml(params, boundaries, obstacles);
  };

  const handleImportConfig = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const config = await ConfigIO.loadFromFile(file);
      loadPreset(config);
      if (simulator) {
        simulator.obstacles = config.obstacles;
        simulator.setBoundaryConfig(config.boundaries);
        simulator.setRelaxationTime(config.params.relaxationTime);
        simulator.setInletVelocity(config.params.inletVelocity);
        simulator.reset();
        reset();
      }
    } catch (err) {
      console.error('Failed to load config:', err);
    }
    e.target.value = '';
  };

  return (
    <div className="h-14 bg-slate-900 border-b border-slate-700 flex items-center px-4 gap-2">
      <div className="flex items-center gap-1 pr-3 border-r border-slate-700">
        <button
          onClick={toggle}
          className="p-2 rounded-md hover:bg-slate-700 text-cyan-400 transition-colors"
          title={isRunning ? '暂停' : '开始'}
        >
          {isRunning ? <Pause size={18} /> : <Play size={18} />}
        </button>

        <button
          onClick={handleStep}
          disabled={isRunning}
          className="p-2 rounded-md hover:bg-slate-700 text-slate-300 transition-colors disabled:opacity-40"
          title="单步执行"
        >
          <SkipForward size={18} />
        </button>

        <button
          onClick={handleReset}
          className="p-2 rounded-md hover:bg-slate-700 text-slate-300 transition-colors"
          title="重置"
        >
          <RotateCcw size={18} />
        </button>
      </div>

      <div className="flex items-center gap-2 px-3 border-r border-slate-700">
        <Zap size={14} className="text-amber-400" />
        <input
          type="range"
          min="0.25"
          max="8"
          step="0.25"
          value={speedMultiplier}
          onChange={(e) => setSpeedMultiplier(parseFloat(e.target.value))}
          className="w-24 h-1 accent-cyan-500"
        />
        <span className="text-xs text-slate-400 w-10 font-mono">{speedMultiplier.toFixed(1)}x</span>
      </div>

      <div className="flex items-center gap-1 px-3 border-r border-slate-700">
        <select
          value={mode}
          onChange={(e) => setMode(e.target.value as VisualizationMode)}
          className="bg-slate-800 text-slate-200 text-sm rounded-md px-2 py-1.5 border border-slate-600 focus:outline-none focus:border-cyan-500"
        >
          {visualizationModes.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>

        <button
          onClick={() => setShowVelocityArrows(!showVelocityArrows)}
          className={`p-1.5 rounded-md transition-colors text-sm ${
            showVelocityArrows
              ? 'bg-cyan-600 text-white'
              : 'hover:bg-slate-700 text-slate-400'
          }`}
          title="速度箭头"
        >
          ➤
        </button>

        <button
          onClick={() => setShowParticles(!showParticles)}
          className={`p-1.5 rounded-md transition-colors text-sm ${
            showParticles
              ? 'bg-cyan-600 text-white'
              : 'hover:bg-slate-700 text-slate-400'
          }`}
          title="粒子追踪"
        >
          • • •
        </button>
      </div>

      <div className="flex items-center gap-1 ml-auto">
        <div className="relative group">
          <button
            className="p-2 rounded-md hover:bg-slate-700 text-slate-300 transition-colors flex items-center gap-1"
            title="导出"
          >
            <Download size={16} />
            <span className="text-xs">导出</span>
          </button>
          <div className="absolute right-0 top-full mt-1 bg-slate-800 border border-slate-600 rounded-md py-1 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 min-w-[120px]">
            <button
              onClick={handleExportVTK}
              className="w-full text-left px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-700"
            >
              导出 VTK
            </button>
            <button
              onClick={handleExportCSV}
              className="w-full text-left px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-700"
            >
              导出 CSV
            </button>
            <button
              onClick={handleExportConfig}
              className="w-full text-left px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-700"
            >
              导出配置
            </button>
          </div>
        </div>

        <label className="p-2 rounded-md hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer flex items-center gap-1">
          <Upload size={16} />
          <span className="text-xs">导入</span>
          <input
            type="file"
            accept=".yaml,.yml"
            onChange={handleImportConfig}
            className="hidden"
          />
        </label>

        <button
          className="p-2 rounded-md hover:bg-slate-700 text-slate-300 transition-colors"
          title="设置"
        >
          <Settings size={16} />
        </button>
      </div>
    </div>
  );
}
