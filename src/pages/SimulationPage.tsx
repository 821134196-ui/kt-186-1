import { useEffect, useRef, useState, useCallback } from 'react';
import { SimulationCanvas } from '../components/SimulationCanvas';
import { ControlPanel } from '../components/ControlPanel';
import { Toolbar } from '../components/Toolbar';
import { InfoPanel } from '../components/InfoPanel';
import { StatusBar } from '../components/StatusBar';
import { LBMSimulator } from '../engine/LBMSimulator';
import { ParticleTracker } from '../visualization/ParticleTracker';
import { MassConservation } from '../validation/MassConservation';
import {
  useSimulationStore,
  useParameterStore,
  useVisualizationStore,
} from '../store';
import { Obstacle, SimulationStats } from '../engine/types';

export function SimulationPage() {
  const simulatorRef = useRef<LBMSimulator | null>(null);
  const particleTrackerRef = useRef<ParticleTracker | null>(null);
  const massConservationRef = useRef<MassConservation | null>(null);
  const animationRef = useRef<number>(0);
  const lastStepCountRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number>(0);
  const stepsPerSecondRef = useRef<number>(0);

  const [stats, setStats] = useState<SimulationStats>({
    step: 0,
    time: 0,
    fps: 0,
    stepsPerSecond: 0,
    totalMass: 0,
    massError: 0,
    avgVelocity: 0,
    maxVelocity: 0,
  });
  const [massError, setMassError] = useState(0);

  const { isRunning, speedMultiplier, setStats: setSimStats, reset: resetSim } =
    useSimulationStore();
  const { params, boundaries, obstacles, updateObstacle, setObstacles } =
    useParameterStore();
  const { showParticles, particleCount } = useVisualizationStore();

  const isDraggingRef = useRef(false);

  useEffect(() => {
    const simulator = new LBMSimulator(params);
    simulator.setBoundaryConfig(boundaries);
    simulator.obstacles = obstacles;
    simulator.initialize();
    simulatorRef.current = simulator;

    const particleTracker = new ParticleTracker(particleCount);
    particleTracker.setEmissionLine('left', 10);
    particleTrackerRef.current = particleTracker;

    const massConservation = new MassConservation();
    massConservationRef.current = massConservation;

    const initialStats = simulator.getStats();
    setStats(initialStats);
    setSimStats(initialStats);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  const resetSimulation = useCallback(() => {
    if (simulatorRef.current) {
      const simulator = new LBMSimulator(params);
      simulator.setBoundaryConfig(boundaries);
      simulator.obstacles = obstacles;
      simulator.initialize();
      simulatorRef.current = simulator;

      if (particleTrackerRef.current) {
        particleTrackerRef.current.reset();
      }

      if (massConservationRef.current) {
        massConservationRef.current.reset();
      }

      const initialStats = simulator.getStats();
      setStats(initialStats);
      setSimStats(initialStats);
      resetSim();
    }
  }, [params, boundaries, obstacles, resetSim, setSimStats]);

  useEffect(() => {
    if (!simulatorRef.current) return;

    const animate = (timestamp: number) => {
      const simulator = simulatorRef.current;
      if (!simulator) return;

      if (isRunning) {
        const stepsToRun = Math.max(1, Math.floor(speedMultiplier * 1));

        for (let i = 0; i < stepsToRun; i++) {
          simulator.stepSimulation();

          if (particleTrackerRef.current && showParticles) {
            particleTrackerRef.current.update(
              simulator.field,
              simulator.lattice,
              1
            );
          }
        }

        if (simulator.step % 10 === 0) {
          const currentStats = simulator.getStats();

          let mErr = currentStats.massError;
          if (massConservationRef.current) {
            const mcResult = massConservationRef.current.check(
              simulator.field,
              simulator.lattice.mask
            );
            mErr = mcResult.relativeError;
            setMassError(mErr);
          }

          const newStats = { ...currentStats, massError: mErr };
          setStats(newStats);
          setSimStats(newStats);

          if (lastFrameTimeRef.current > 0) {
            const dt = (timestamp - lastFrameTimeRef.current) / 1000;
            const dStep = simulator.step - lastStepCountRef.current;
            if (dt > 0) {
              stepsPerSecondRef.current = dStep / dt;
            }
          }
          lastStepCountRef.current = simulator.step;
          lastFrameTimeRef.current = timestamp;
        }
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isRunning, speedMultiplier, showParticles, setSimStats]);

  useEffect(() => {
    if (particleTrackerRef.current) {
      particleTrackerRef.current.maxParticles = particleCount;
    }
  }, [particleCount]);

  const handleObstacleDragStart = useCallback(
    (_obstacle: Obstacle) => {
      isDraggingRef.current = true;
    },
    []
  );

  const handleObstacleDrag = useCallback(
    (obstacle: Obstacle) => {
      if (!simulatorRef.current) return;

      const sim = simulatorRef.current;
      const nx = sim.params.nx;
      const ny = sim.params.ny;

      let x = Math.max(5, Math.min(nx - 5, obstacle.position.x));
      let y = Math.max(5, Math.min(ny - 5, obstacle.position.y));

      const updated = { ...obstacle, position: { x, y } };
      updateObstacle(updated);
    },
    [updateObstacle]
  );

  const handleObstacleDragEnd = useCallback(() => {
    isDraggingRef.current = false;
    if (simulatorRef.current) {
      const currentObstacles = [...obstacles];
      simulatorRef.current.obstacles = currentObstacles;
    }
  }, [obstacles]);

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-200 overflow-hidden">
      <Toolbar
        simulator={simulatorRef.current}
        particleTracker={particleTrackerRef.current}
      />

      <div className="flex flex-1 overflow-hidden">
        <ControlPanel
          simulator={simulatorRef.current}
          onReset={resetSimulation}
        />

        <div className="flex-1 relative">
          <SimulationCanvas
            simulator={simulatorRef.current}
            particleTracker={particleTrackerRef.current}
            onObstacleDragStart={handleObstacleDragStart}
            onObstacleDrag={handleObstacleDrag}
            onObstacleDragEnd={handleObstacleDragEnd}
          />
        </div>

        <InfoPanel stats={stats} massError={massError} />
      </div>

      <StatusBar />
    </div>
  );
}
