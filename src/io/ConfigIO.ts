import yaml from 'js-yaml';
import { SimulationParams, BoundaryConfig, Obstacle } from '../engine/types';

export interface SimulationConfig {
  simulation: {
    grid: { nx: number; ny: number };
    reynolds: number;
    relaxationTime: number;
    inletVelocity: number;
    initialDensity: number;
  };
  boundaries: Record<string, BoundaryConfig>;
  obstacles: Obstacle[];
}

export class ConfigIO {
  static toYaml(
    params: SimulationParams,
    boundaries: BoundaryConfig[],
    obstacles: Obstacle[]
  ): string {
    const config: SimulationConfig = {
      simulation: {
        grid: { nx: params.nx, ny: params.ny },
        reynolds: params.reynolds,
        relaxationTime: params.relaxationTime,
        inletVelocity: params.inletVelocity,
        initialDensity: params.initialDensity,
      },
      boundaries: {},
      obstacles,
    };

    for (const b of boundaries) {
      config.boundaries[b.location] = b;
    }

    return yaml.dump(config, { indent: 2 });
  }

  static fromYaml(yamlStr: string): {
    params: SimulationParams;
    boundaries: BoundaryConfig[];
    obstacles: Obstacle[];
  } {
    const config = yaml.load(yamlStr) as SimulationConfig;

    const params: SimulationParams = {
      nx: config.simulation.grid.nx,
      ny: config.simulation.grid.ny,
      reynolds: config.simulation.reynolds,
      relaxationTime: config.simulation.relaxationTime,
      inletVelocity: config.simulation.inletVelocity,
      initialDensity: config.simulation.initialDensity ?? 1.0,
    };

    const boundaries: BoundaryConfig[] = Object.values(config.boundaries);

    const obstacles: Obstacle[] = config.obstacles || [];

    return { params, boundaries, obstacles };
  }

  static downloadYaml(
    params: SimulationParams,
    boundaries: BoundaryConfig[],
    obstacles: Obstacle[],
    filename: string = 'simulation-config.yaml'
  ): void {
    const yamlStr = this.toYaml(params, boundaries, obstacles);
    const blob = new Blob([yamlStr], { type: 'text/yaml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  static loadFromFile(file: File): Promise<{
    params: SimulationParams;
    boundaries: BoundaryConfig[];
    obstacles: Obstacle[];
  }> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = e.target?.result as string;
          const result = this.fromYaml(content);
          resolve(result);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = reject;
      reader.readAsText(file);
    });
  }
}
