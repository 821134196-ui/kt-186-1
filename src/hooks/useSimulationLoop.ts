import { useRef, useEffect, useCallback } from 'react';
import { LBMSimulator } from '../engine/LBMSimulator';
import { MassConservation } from '../validation/MassConservation';
import { ParticleTracker } from '../visualization/ParticleTracker';

interface UseSimulationLoopOptions {
  simulator: LBMSimulator | null;
  particleTracker: ParticleTracker | null;
  massConservation: MassConservation | null;
  isRunning: boolean;
  speedMultiplier: number;
  onStep?: (stats: { step: number; massError: number; avgVelocity: number; maxVelocity: number }) => void;
  onRender?: () => void;
}

export function useSimulationLoop({
  simulator,
  particleTracker,
  massConservation,
  isRunning,
  speedMultiplier,
  onStep,
  onRender,
}: UseSimulationLoopOptions) {
  const frameRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const stepsPerFrameRef = useRef<number>(1);
  const stepCountRef = useRef<number>(0);

  const loop = useCallback((timestamp: number) => {
    if (!simulator) return;

    if (lastTimeRef.current === 0) {
      lastTimeRef.current = timestamp;
    }

    const deltaTime = timestamp - lastTimeRef.current;
    lastTimeRef.current = timestamp;

    if (isRunning) {
      const steps = Math.max(1, Math.floor(stepsPerFrameRef.current * speedMultiplier));

      for (let i = 0; i < steps; i++) {
        simulator.stepSimulation();
        stepCountRef.current++;

        if (particleTracker && simulator.field) {
          particleTracker.update(simulator.field, simulator.lattice, 1);
        }
      }

      if (onStep && stepCountRef.current % 10 === 0) {
        const stats = simulator.getStats();
        let massError = stats.massError;
        if (massConservation) {
          const mcResult = massConservation.check(simulator.field, simulator.lattice.mask);
          massError = mcResult.relativeError;
        }
        onStep({
          step: stats.step,
          massError,
          avgVelocity: stats.avgVelocity,
          maxVelocity: stats.maxVelocity,
        });
      }

      const targetFPS = 60;
      const targetFrameTime = 1000 / targetFPS;
      const stepsPerSecond = (steps / deltaTime) * 1000;

      if (deltaTime > 0) {
        const targetStepsPerFrame = (stepsPerSecond / targetFPS) * 0.5;
        stepsPerFrameRef.current = Math.max(1, Math.min(100, targetStepsPerFrame));
      }
    }

    if (onRender) {
      onRender();
    }

    frameRef.current = requestAnimationFrame(loop);
  }, [simulator, particleTracker, massConservation, isRunning, speedMultiplier, onStep, onRender]);

  useEffect(() => {
    if (simulator) {
      frameRef.current = requestAnimationFrame(loop);
    }

    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, [simulator, loop]);

  const stepOnce = useCallback(() => {
    if (!simulator) return;
    simulator.stepSimulation();
    stepCountRef.current++;

    if (particleTracker && simulator.field) {
      particleTracker.update(simulator.field, simulator.lattice, 1);
    }

    if (onStep) {
      const stats = simulator.getStats();
      onStep({
        step: stats.step,
        massError: stats.massError,
        avgVelocity: stats.avgVelocity,
        maxVelocity: stats.maxVelocity,
      });
    }
  }, [simulator, particleTracker, onStep]);

  return { stepOnce };
}
