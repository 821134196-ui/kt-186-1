import { useState, useEffect } from 'react';
import { Activity, Gauge, Droplets, Zap, AlertTriangle, CheckCircle } from 'lucide-react';
import { useSimulationStore, useParameterStore } from '../store';
import { SimulationStats } from '../engine/types';

interface InfoPanelProps {
  stats: SimulationStats;
  massError: number;
}

function StatCard({
  label,
  value,
  unit,
  icon: Icon,
  color = 'cyan',
}: {
  label: string;
  value: string | number;
  unit?: string;
  icon: React.ElementType;
  color?: 'cyan' | 'green' | 'amber' | 'red' | 'slate';
}) {
  const colorClasses = {
    cyan: 'text-cyan-400 bg-cyan-900/20 border-cyan-800/50',
    green: 'text-emerald-400 bg-emerald-900/20 border-emerald-800/50',
    amber: 'text-amber-400 bg-amber-900/20 border-amber-800/50',
    red: 'text-red-400 bg-red-900/20 border-red-800/50',
    slate: 'text-slate-400 bg-slate-800/50 border-slate-700/50',
  };

  return (
    <div className={`p-3 rounded-lg border ${colorClasses[color]}`}>
      <div className="flex items-center gap-2 mb-1">
        <Icon size={14} />
        <span className="text-xs text-slate-400">{label}</span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-lg font-mono font-semibold">{value}</span>
        {unit && <span className="text-xs text-slate-500">{unit}</span>}
      </div>
    </div>
  );
}

export function InfoPanel({ stats, massError }: InfoPanelProps) {
  const { isRunning } = useSimulationStore();
  const { params } = useParameterStore();
  const [fps, setFps] = useState(0);
  const [stepsPerSec, setStepsPerSec] = useState(0);
  const [lastStep, setLastStep] = useState(0);
  const [lastTime, setLastTime] = useState(Date.now());

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const dt = (now - lastTime) / 1000;
      const dStep = stats.step - lastStep;

      if (dt > 0) {
        setStepsPerSec(dStep / dt);
      }

      setLastStep(stats.step);
      setLastTime(now);
    }, 500);

    return () => clearInterval(interval);
  }, [isRunning, stats.step, lastStep, lastTime]);

  const getMassStatus = () => {
    if (massError < 0.001) return { color: 'green' as const, text: '优秀' };
    if (massError < 0.01) return { color: 'cyan' as const, text: '良好' };
    if (massError < 0.05) return { color: 'amber' as const, text: '一般' };
    return { color: 'red' as const, text: '警告' };
  };

  const massStatus = getMassStatus();

  return (
    <div className="w-72 bg-slate-900 border-l border-slate-700 overflow-y-auto flex-shrink-0">
      <div className="p-3 space-y-4">
        <div>
          <h3 className="text-sm font-medium text-slate-200 mb-3">实时监测</h3>
          <div className="grid grid-cols-2 gap-2">
            <StatCard
              label="当前步"
              value={stats.step.toLocaleString()}
              icon={Activity}
              color="cyan"
            />
            <StatCard
              label="运行时间"
              value={stats.time}
              unit="步"
              icon={Zap}
              color="slate"
            />
            <StatCard
              label="仿真速度"
              value={stepsPerSec.toFixed(0)}
              unit="步/秒"
              icon={Gauge}
              color="cyan"
            />
            <StatCard
              label="最大速度"
              value={stats.maxVelocity.toFixed(4)}
              icon={Droplets}
              color="amber"
            />
          </div>
        </div>

        <div>
          <h3 className="text-sm font-medium text-slate-200 mb-3">质量守恒</h3>
          <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-400">相对误差</span>
              <div className="flex items-center gap-1.5">
                {massStatus.color === 'green' ? (
                  <CheckCircle size={12} className="text-emerald-400" />
                ) : massStatus.color === 'red' ? (
                  <AlertTriangle size={12} className="text-red-400" />
                ) : null}
                <span className={`text-xs font-medium text-${massStatus.color}-400`}>
                  {massStatus.text}
                </span>
              </div>
            </div>
            <div className="text-2xl font-mono font-bold text-slate-200 mb-2">
              {(massError * 100).toFixed(4)}<span className="text-sm text-slate-500">%</span>
            </div>
            <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  massStatus.color === 'green'
                    ? 'bg-emerald-500'
                    : massStatus.color === 'cyan'
                    ? 'bg-cyan-500'
                    : massStatus.color === 'amber'
                    ? 'bg-amber-500'
                    : 'bg-red-500'
                }`}
                style={{ width: `${Math.min(100, massError * 1000)}%` }}
              />
            </div>
          </div>

          <div className="mt-2 space-y-1 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>总质量</span>
              <span className="font-mono text-slate-300">{stats.totalMass.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>平均速度</span>
              <span className="font-mono text-slate-300">{stats.avgVelocity.toFixed(4)}</span>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-medium text-slate-200 mb-3">网格信息</h3>
          <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">网格尺寸</span>
              <span className="font-mono text-slate-300">
                {params.nx} × {params.ny}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">格点数</span>
              <span className="font-mono text-slate-300">
                {(params.nx * params.ny).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">松弛时间</span>
              <span className="font-mono text-cyan-400">
                τ = {params.relaxationTime.toFixed(3)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">雷诺数</span>
              <span className="font-mono text-amber-400">
                Re = {params.reynolds}
              </span>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-medium text-slate-200 mb-3">D2Q9 模型</h3>
          <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
            <div className="text-xs text-slate-400 space-y-1">
              <p>离散速度数：9</p>
              <p>声速平方：c_s² = 1/3</p>
              <p>平衡分布：BGK 模型</p>
              <p>边界条件：Zou-He + 反弹</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
