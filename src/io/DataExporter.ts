import { FieldStorage } from '../engine/fields/FieldStorage';
import { D2Q9Lattice } from '../engine/D2Q9Lattice';

export class DataExporter {
  static exportVTK(
    field: FieldStorage,
    lattice: D2Q9Lattice,
    filename: string = 'flow-field.vtk'
  ): void {
    const { nx, ny } = field;
    const lines: string[] = [];

    lines.push('# vtk DataFile Version 3.0');
    lines.push('LBM Flow Field');
    lines.push('ASCII');
    lines.push('DATASET STRUCTURED_POINTS');
    lines.push(`DIMENSIONS ${nx} ${ny} 1`);
    lines.push('ORIGIN 0 0 0');
    lines.push('SPACING 1 1 1');
    lines.push(`POINT_DATA ${nx * ny}`);

    lines.push('SCALARS density float 1');
    lines.push('LOOKUP_TABLE default');
    for (let i = 0; i < nx * ny; i++) {
      lines.push(field.density[i].toFixed(6));
    }

    lines.push('SCALARS pressure float 1');
    lines.push('LOOKUP_TABLE default');
    for (let i = 0; i < nx * ny; i++) {
      lines.push(field.pressure[i].toFixed(6));
    }

    lines.push('SCALARS vorticity float 1');
    lines.push('LOOKUP_TABLE default');
    for (let i = 0; i < nx * ny; i++) {
      lines.push(field.vorticity[i].toFixed(6));
    }

    lines.push('SCALARS speed float 1');
    lines.push('LOOKUP_TABLE default');
    for (let i = 0; i < nx * ny; i++) {
      lines.push(field.speed[i].toFixed(6));
    }

    lines.push('VECTORS velocity float');
    for (let i = 0; i < nx * ny; i++) {
      lines.push(`${field.velocityU[i].toFixed(6)} ${field.velocityV[i].toFixed(6)} 0.0`);
    }

    lines.push('SCALARS obstacle unsigned_char 1');
    lines.push('LOOKUP_TABLE default');
    for (let i = 0; i < nx * ny; i++) {
      lines.push(lattice.mask[i].toString());
    }

    const content = lines.join('\n');
    this.downloadTextFile(content, filename, 'text/plain');
  }

  static exportCSV(
    field: FieldStorage,
    _lattice: D2Q9Lattice,
    filename: string = 'flow-data.csv'
  ): void {
    const { nx, ny } = field;
    const lines: string[] = [];

    lines.push('x,y,density,velocity_u,velocity_v,pressure,vorticity,speed');

    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const idx = y * nx + x;
        lines.push([
          x,
          y,
          field.density[idx].toFixed(6),
          field.velocityU[idx].toFixed(6),
          field.velocityV[idx].toFixed(6),
          field.pressure[idx].toFixed(6),
          field.vorticity[idx].toFixed(6),
          field.speed[idx].toFixed(6),
        ].join(','));
      }
    }

    const content = lines.join('\n');
    this.downloadTextFile(content, filename, 'text/csv');
  }

  static exportLineProfile(
    field: FieldStorage,
    line: 'horizontal' | 'vertical',
    position: number,
    filename: string = 'line-profile.csv'
  ): void {
    const { nx, ny } = field;
    const lines: string[] = [];

    lines.push('position,density,velocity_u,velocity_v,pressure,vorticity,speed');

    if (line === 'horizontal') {
      const y = Math.floor(position * ny);
      for (let x = 0; x < nx; x++) {
        const idx = y * nx + x;
        lines.push([
          x,
          field.density[idx].toFixed(6),
          field.velocityU[idx].toFixed(6),
          field.velocityV[idx].toFixed(6),
          field.pressure[idx].toFixed(6),
          field.vorticity[idx].toFixed(6),
          field.speed[idx].toFixed(6),
        ].join(','));
      }
    } else {
      const x = Math.floor(position * nx);
      for (let y = 0; y < ny; y++) {
        const idx = y * nx + x;
        lines.push([
          y,
          field.density[idx].toFixed(6),
          field.velocityU[idx].toFixed(6),
          field.velocityV[idx].toFixed(6),
          field.pressure[idx].toFixed(6),
          field.vorticity[idx].toFixed(6),
          field.speed[idx].toFixed(6),
        ].join(','));
      }
    }

    const content = lines.join('\n');
    this.downloadTextFile(content, filename, 'text/csv');
  }

  static exportTimeSeries(
    data: { step: number; time: number; [key: string]: number }[],
    filename: string = 'time-series.csv'
  ): void {
    if (data.length === 0) return;

    const headers = Object.keys(data[0]);
    const lines: string[] = [];

    lines.push(headers.join(','));

    for (const row of data) {
      lines.push(headers.map((h) => row[h].toFixed(6)).join(','));
    }

    const content = lines.join('\n');
    this.downloadTextFile(content, filename, 'text/csv');
  }

  private static downloadTextFile(
    content: string,
    filename: string,
    mimeType: string
  ): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
