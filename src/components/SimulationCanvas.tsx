import { useEffect, useRef, useCallback } from 'react';
import { FieldRenderer } from '../visualization/FieldRenderer';
import { ParticleTracker } from '../visualization/ParticleTracker';
import { LBMSimulator } from '../engine/LBMSimulator';
import { useVisualizationStore, useParameterStore } from '../store';
import { Obstacle } from '../engine/types';

interface SimulationCanvasProps {
  simulator: LBMSimulator | null;
  particleTracker: ParticleTracker | null;
  onObstacleDragStart?: (obstacle: Obstacle) => void;
  onObstacleDrag?: (obstacle: Obstacle) => void;
  onObstacleDragEnd?: () => void;
}

export function SimulationCanvas({
  simulator,
  particleTracker,
  onObstacleDragStart,
  onObstacleDrag,
  onObstacleDragEnd,
}: SimulationCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<FieldRenderer | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const { mode, cellScale, showVelocityArrows, arrowStride, colormap, showParticles } =
    useVisualizationStore();
  const { obstacles, selectedObstacleId, selectObstacle } = useParameterStore();

  const isDraggingRef = useRef(false);
  const dragObstacleRef = useRef<Obstacle | null>(null);
  const dragOffsetRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!canvasRef.current || !simulator) return;

    const renderer = new FieldRenderer(canvasRef.current);
    renderer.setColormap(colormap);
    rendererRef.current = renderer;

    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current) return;
      const { clientWidth, clientHeight } = containerRef.current;
      rendererRef.current.setSize(clientWidth, clientHeight);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [simulator, colormap]);

  useEffect(() => {
    if (!rendererRef.current) return;
    rendererRef.current.setColormap(colormap);
  }, [colormap]);

  const render = useCallback(() => {
    if (!simulator || !rendererRef.current) return;

    const scale = cellScale;
    const field = simulator.field;
    const lattice = simulator.lattice;

    rendererRef.current.render(field, lattice, mode, obstacles, scale);

    if (showVelocityArrows && mode !== 'particles') {
      rendererRef.current.renderVelocityArrows(field, lattice, arrowStride, scale);
    }

    if (showParticles && particleTracker) {
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) {
        const offset = rendererRef.current.getCanvasOffset(field, scale);
        particleTracker.render(ctx, field, scale, offset.x, offset.y);
      }
    }
  }, [simulator, mode, cellScale, showVelocityArrows, arrowStride, showParticles, particleTracker, obstacles]);

  useEffect(() => {
    if (!simulator) return;
    render();
  }, [simulator, render]);

  const screenToGrid = useCallback((clientX: number, clientY: number) => {
    if (!canvasRef.current || !simulator || !rendererRef.current) return null;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    return rendererRef.current.screenToGrid(x, y, simulator.field, cellScale);
  }, [simulator, cellScale]);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!simulator) return;

    const gridPos = screenToGrid(e.clientX, e.clientY);
    if (!gridPos) return;

    const obs = simulator.findObstacleAtPoint(gridPos.x, gridPos.y);
    if (obs) {
      isDraggingRef.current = true;
      dragObstacleRef.current = obs;
      selectObstacle(obs.id);
      dragOffsetRef.current = {
        x: gridPos.x - obs.position.x,
        y: gridPos.y - obs.position.y,
      };
      if (onObstacleDragStart) {
        onObstacleDragStart(obs);
      }
    } else {
      selectObstacle(null);
    }
  }, [simulator, screenToGrid, selectObstacle, onObstacleDragStart]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current || !dragObstacleRef.current || !simulator) return;

    const gridPos = screenToGrid(e.clientX, e.clientY);
    if (!gridPos) return;

    const obs = dragObstacleRef.current;
    const newObs: Obstacle = {
      ...obs,
      position: {
        x: gridPos.x - dragOffsetRef.current.x,
        y: gridPos.y - dragOffsetRef.current.y,
      },
    };

    if (onObstacleDrag) {
      onObstacleDrag(newObs);
    }
  }, [simulator, screenToGrid, onObstacleDrag]);

  const handleMouseUp = useCallback(() => {
    if (isDraggingRef.current && onObstacleDragEnd) {
      onObstacleDragEnd();
    }
    isDraggingRef.current = false;
    dragObstacleRef.current = null;
  }, [onObstacleDragEnd]);

  const handleMouseLeave = useCallback(() => {
    if (isDraggingRef.current && onObstacleDragEnd) {
      onObstacleDragEnd();
    }
    isDraggingRef.current = false;
    dragObstacleRef.current = null;
  }, [onObstacleDragEnd]);

  useEffect(() => {
    if (!simulator) return;
    let animationId: number;
    const animate = () => {
      render();
      animationId = requestAnimationFrame(animate);
    };
    animationId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationId);
  }, [simulator, render]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full bg-slate-950 overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 cursor-crosshair"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
      />
    </div>
  );
}
