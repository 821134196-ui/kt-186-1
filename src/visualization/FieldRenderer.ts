import { FieldStorage } from '../engine/fields/FieldStorage';
import { D2Q9Lattice } from '../engine/D2Q9Lattice';
import {
  sampleColormap,
  getColormap,
  velocityToColor,
  Colormap,
} from './colormaps';
import { Obstacle, VisualizationMode } from '../engine/types';

export class FieldRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private imageData: ImageData | null = null;

  private offscreenCanvas: HTMLCanvasElement;
  private offscreenCtx: CanvasRenderingContext2D;

  width: number = 0;
  height: number = 0;
  cellSize: number = 2;

  colormapName: string = 'viridis';
  private colormap: Colormap;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context not available');
    this.ctx = ctx;

    this.offscreenCanvas = document.createElement('canvas');
    const offCtx = this.offscreenCanvas.getContext('2d');
    if (!offCtx) throw new Error('Offscreen canvas context not available');
    this.offscreenCtx = offCtx;

    this.colormap = getColormap('viridis');
  }

  setSize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.canvas.width = width;
    this.canvas.height = height;
  }

  setColormap(name: string): void {
    this.colormapName = name;
    this.colormap = getColormap(name);
  }

  render(
    field: FieldStorage,
    lattice: D2Q9Lattice,
    mode: VisualizationMode,
    obstacles: Obstacle[],
    scale: number = 1
  ): void {
    const { nx, ny } = field;
    this.cellSize = scale;

    const renderWidth = Math.floor(nx * scale);
    const renderHeight = Math.floor(ny * scale);

    if (this.offscreenCanvas.width !== renderWidth ||
        this.offscreenCanvas.height !== renderHeight) {
      this.offscreenCanvas.width = renderWidth;
      this.offscreenCanvas.height = renderHeight;
    }

    this.offscreenCtx.clearRect(0, 0, renderWidth, renderHeight);

    switch (mode) {
      case 'velocity':
        this.renderVelocityField(field, lattice, scale);
        break;
      case 'vorticity':
        this.renderVorticityField(field, lattice, scale);
        break;
      case 'pressure':
        this.renderPressureField(field, lattice, scale);
        break;
      case 'density':
        this.renderDensityField(field, lattice, scale);
        break;
      case 'particles':
        this.renderVelocityField(field, lattice, scale);
        break;
    }

    this.renderObstacles(lattice, scale);

    this.ctx.imageSmoothingEnabled = false;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    const offsetX = (this.canvas.width - renderWidth) / 2;
    const offsetY = (this.canvas.height - renderHeight) / 2;
    this.ctx.drawImage(this.offscreenCanvas, offsetX, offsetY);
  }

  private renderVelocityField(
    field: FieldStorage,
    lattice: D2Q9Lattice,
    scale: number
  ): void {
    const { nx, ny, speed } = field;
    const { velocityU, velocityV, mask } = {
      velocityU: field.velocityU,
      velocityV: field.velocityV,
      mask: lattice.mask,
    };

    let maxSpeed = 0;
    for (let i = 0; i < nx * ny; i++) {
      if (!mask[i] && speed[i] > maxSpeed) maxSpeed = speed[i];
    }
    if (maxSpeed === 0) maxSpeed = 0.01;

    const imgW = Math.floor(nx * scale);
    const imgH = Math.floor(ny * scale);

    const imageData = this.offscreenCtx.createImageData(imgW, imgH);
    const data = imageData.data;

    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const idx = y * nx + x;
        const isObstacle = mask[idx] === 1;

        let r: number, g: number, b: number;
        if (isObstacle) {
          r = 40; g = 44; b = 52;
        } else {
          [r, g, b] = velocityToColor(velocityU[idx], velocityV[idx], maxSpeed);
        }

        const pxStart = Math.floor(x * scale);
        const pyStart = Math.floor((ny - 1 - y) * scale);
        const pxEnd = Math.min(imgW, pxStart + Math.ceil(scale));
        const pyEnd = Math.min(imgH, pyStart + Math.ceil(scale));

        for (let py = pyStart; py < pyEnd; py++) {
          for (let px = pxStart; px < pxEnd; px++) {
            const pIdx = (py * imgW + px) * 4;
            data[pIdx] = r;
            data[pIdx + 1] = g;
            data[pIdx + 2] = b;
            data[pIdx + 3] = 255;
          }
        }
      }
    }

    this.offscreenCtx.putImageData(imageData, 0, 0);
  }

  private renderVorticityField(
    field: FieldStorage,
    lattice: D2Q9Lattice,
    scale: number
  ): void {
    const { nx, ny, vorticity } = field;
    const mask = lattice.mask;

    let maxVort = 0;
    let minVort = 0;
    for (let i = 0; i < nx * ny; i++) {
      if (!mask[i]) {
        if (vorticity[i] > maxVort) maxVort = vorticity[i];
        if (vorticity[i] < minVort) minVort = vorticity[i];
      }
    }
    const absMax = Math.max(Math.abs(maxVort), Math.abs(minVort));
    let absMaxVal = absMax === 0 ? 0.001 : absMax;

    const imgW = Math.floor(nx * scale);
    const imgH = Math.floor(ny * scale);

    const imageData = this.offscreenCtx.createImageData(imgW, imgH);
    const data = imageData.data;

    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const idx = y * nx + x;
        const isObstacle = mask[idx] === 1;

        let r: number, g: number, b: number;
        if (isObstacle) {
          r = 40; g = 44; b = 52;
        } else {
          const v = vorticity[idx];
          if (v > 0) {
            const t = v / absMaxVal;
            r = 255;
            g = Math.floor(255 * (1 - t));
            b = Math.floor(255 * (1 - t));
          } else {
            const t = -v / absMaxVal;
            r = Math.floor(255 * (1 - t));
            g = Math.floor(255 * (1 - t));
            b = 255;
          }
        }

        const pxStart = Math.floor(x * scale);
        const pyStart = Math.floor((ny - 1 - y) * scale);
        const pxEnd = Math.min(imgW, pxStart + Math.ceil(scale));
        const pyEnd = Math.min(imgH, pyStart + Math.ceil(scale));

        for (let py = pyStart; py < pyEnd; py++) {
          for (let px = pxStart; px < pxEnd; px++) {
            const pIdx = (py * imgW + px) * 4;
            data[pIdx] = r;
            data[pIdx + 1] = g;
            data[pIdx + 2] = b;
            data[pIdx + 3] = 255;
          }
        }
      }
    }

    this.offscreenCtx.putImageData(imageData, 0, 0);
  }

  private renderPressureField(
    field: FieldStorage,
    lattice: D2Q9Lattice,
    scale: number
  ): void {
    const { nx, ny, pressure } = field;
    const mask = lattice.mask;

    let minP = Infinity;
    let maxP = -Infinity;
    for (let i = 0; i < nx * ny; i++) {
      if (!mask[i]) {
        if (pressure[i] > maxP) maxP = pressure[i];
        if (pressure[i] < minP) minP = pressure[i];
      }
    }

    const imgW = Math.floor(nx * scale);
    const imgH = Math.floor(ny * scale);

    const imageData = this.offscreenCtx.createImageData(imgW, imgH);
    const data = imageData.data;

    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const idx = y * nx + x;
        const isObstacle = mask[idx] === 1;

        let r: number, g: number, b: number;
        if (isObstacle) {
          r = 40; g = 44; b = 52;
        } else {
          [r, g, b] = sampleColormap(pressure[idx], minP, maxP, this.colormap);
        }

        const pxStart = Math.floor(x * scale);
        const pyStart = Math.floor((ny - 1 - y) * scale);
        const pxEnd = Math.min(imgW, pxStart + Math.ceil(scale));
        const pyEnd = Math.min(imgH, pyStart + Math.ceil(scale));

        for (let py = pyStart; py < pyEnd; py++) {
          for (let px = pxStart; px < pxEnd; px++) {
            const pIdx = (py * imgW + px) * 4;
            data[pIdx] = Math.floor(r);
            data[pIdx + 1] = Math.floor(g);
            data[pIdx + 2] = Math.floor(b);
            data[pIdx + 3] = 255;
          }
        }
      }
    }

    this.offscreenCtx.putImageData(imageData, 0, 0);
  }

  private renderDensityField(
    field: FieldStorage,
    lattice: D2Q9Lattice,
    scale: number
  ): void {
    const { nx, ny, density } = field;
    const mask = lattice.mask;

    let minRho = Infinity;
    let maxRho = -Infinity;
    for (let i = 0; i < nx * ny; i++) {
      if (!mask[i]) {
        if (density[i] > maxRho) maxRho = density[i];
        if (density[i] < minRho) minRho = density[i];
      }
    }

    const imgW = Math.floor(nx * scale);
    const imgH = Math.floor(ny * scale);

    const imageData = this.offscreenCtx.createImageData(imgW, imgH);
    const data = imageData.data;

    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const idx = y * nx + x;
        const isObstacle = mask[idx] === 1;

        let r: number, g: number, b: number;
        if (isObstacle) {
          r = 40; g = 44; b = 52;
        } else {
          [r, g, b] = sampleColormap(density[idx], minRho, maxRho, this.colormap);
        }

        const pxStart = Math.floor(x * scale);
        const pyStart = Math.floor((ny - 1 - y) * scale);
        const pxEnd = Math.min(imgW, pxStart + Math.ceil(scale));
        const pyEnd = Math.min(imgH, pyStart + Math.ceil(scale));

        for (let py = pyStart; py < pyEnd; py++) {
          for (let px = pxStart; px < pxEnd; px++) {
            const pIdx = (py * imgW + px) * 4;
            data[pIdx] = Math.floor(r);
            data[pIdx + 1] = Math.floor(g);
            data[pIdx + 2] = Math.floor(b);
            data[pIdx + 3] = 255;
          }
        }
      }
    }

    this.offscreenCtx.putImageData(imageData, 0, 0);
  }

  private renderObstacles(
    lattice: D2Q9Lattice,
    _scale: number
  ): void {
    // 障碍物已在各场渲染中处理
  }

  renderVelocityArrows(
    field: FieldStorage,
    lattice: D2Q9Lattice,
    stride: number = 10,
    scale: number = 2
  ): void {
    const { nx, ny, velocityU, velocityV, speed } = field;
    const mask = lattice.mask;

    let maxSpeed = 0;
    for (let i = 0; i < nx * ny; i++) {
      if (!mask[i] && speed[i] > maxSpeed) maxSpeed = speed[i];
    }
    if (maxSpeed === 0) return;

    const renderWidth = Math.floor(nx * scale);
    const offsetX = (this.canvas.width - renderWidth) / 2;
    const offsetY = (this.canvas.height - Math.floor(ny * scale)) / 2;

    this.ctx.save();
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    this.ctx.lineWidth = 1;

    for (let y = 0; y < ny; y += stride) {
      for (let x = 0; x < nx; x += stride) {
        const idx = y * nx + x;
        if (mask[idx]) continue;

        const u = velocityU[idx];
        const v = velocityV[idx];
        const sp = speed[idx] / maxSpeed;

        if (sp < 0.01) continue;

        const px = offsetX + x * scale + scale / 2;
        const py = offsetY + (ny - 1 - y) * scale + scale / 2;

        const arrowLen = sp * stride * scale * 0.8;
        const angle = Math.atan2(-v, u);

        const x2 = px + Math.cos(angle) * arrowLen;
        const y2 = py + Math.sin(angle) * arrowLen;

        this.ctx.beginPath();
        this.ctx.moveTo(px, py);
        this.ctx.lineTo(x2, y2);
        this.ctx.stroke();

        const headLen = arrowLen * 0.2;
        const headAngle = Math.PI / 6;
        this.ctx.beginPath();
        this.ctx.moveTo(x2, y2);
        this.ctx.lineTo(
          x2 - headLen * Math.cos(angle - headAngle),
          y2 - headLen * Math.sin(angle - headAngle)
        );
        this.ctx.moveTo(x2, y2);
        this.ctx.lineTo(
          x2 - headLen * Math.cos(angle + headAngle),
          y2 - headLen * Math.sin(angle + headAngle)
        );
        this.ctx.stroke();
      }
    }

    this.ctx.restore();
  }

  renderObstacleShapes(
    obstacles: Obstacle[],
    field: FieldStorage,
    scale: number = 2,
    selectedId?: string
  ): void {
    const { nx, ny } = field;
    const renderWidth = Math.floor(nx * scale);
    const offsetX = (this.canvas.width - renderWidth) / 2;
    const offsetY = (this.canvas.height - Math.floor(ny * scale)) / 2;

    for (const obs of obstacles) {
      const px = offsetX + obs.position.x * scale;
      const py = offsetY + (ny - 1 - obs.position.y) * scale;

      const isSelected = obs.id === selectedId;

      this.ctx.save();
      this.ctx.fillStyle = isSelected ? 'rgba(249, 115, 22, 0.3)' : 'rgba(100, 116, 139, 0.4)';
      this.ctx.strokeStyle = isSelected ? '#f97316' : '#64748b';
      this.ctx.lineWidth = isSelected ? 2 : 1;

      if (obs.type === 'circle') {
        const r = (obs.size.radius ?? 10) * scale;
        this.ctx.beginPath();
        this.ctx.arc(px, py, r, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.stroke();
      } else if (obs.type === 'rectangle') {
        const w = (obs.size.width ?? 20) * scale;
        const h = (obs.size.height ?? 20) * scale;
        this.ctx.fillRect(px - w / 2, py - h / 2, w, h);
        this.ctx.strokeRect(px - w / 2, py - h / 2, w, h);
      }

      this.ctx.restore();
    }
  }

  clear(): void {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  getCanvasOffset(field: FieldStorage, scale: number): { x: number; y: number } {
    const renderWidth = Math.floor(field.nx * scale);
    const renderHeight = Math.floor(field.ny * scale);
    return {
      x: (this.canvas.width - renderWidth) / 2,
      y: (this.canvas.height - renderHeight) / 2,
    };
  }

  screenToGrid(
    screenX: number,
    screenY: number,
    field: FieldStorage,
    scale: number
  ): { x: number; y: number } | null {
    const offset = this.getCanvasOffset(field, scale);
    const gx = (screenX - offset.x) / scale;
    const gy = field.ny - 1 - (screenY - offset.y) / scale;

    if (gx < 0 || gx >= field.nx || gy < 0 || gy >= field.ny) {
      return null;
    }
    return { x: gx, y: gy };
  }
}
