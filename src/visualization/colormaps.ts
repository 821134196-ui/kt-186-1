export interface Colormap {
  name: string;
  colors: [number, number, number][];
}

const interpolateColor = (
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): [number, number, number] => {
  return [
    c1[0] + (c2[0] - c1[0]) * t,
    c1[1] + (c2[1] - c1[1]) * t,
    c1[2] + (c2[2] - c1[2]) * t,
  ];
};

export const colormaps: Record<string, Colormap> = {
  viridis: {
    name: 'viridis',
    colors: [
      [68, 1, 84],
      [72, 40, 120],
      [62, 74, 137],
      [49, 104, 142],
      [38, 130, 142],
      [31, 158, 137],
      [53, 183, 121],
      [109, 205, 89],
      [180, 222, 44],
      [253, 231, 37],
    ],
  },

  plasma: {
    name: 'plasma',
    colors: [
      [13, 8, 135],
      [75, 3, 161],
      [127, 0, 166],
      [168, 23, 153],
      [203, 59, 127],
      [229, 97, 98],
      [248, 139, 71],
      [253, 185, 50],
      [240, 235, 72],
    ],
  },

  rainbow: {
    name: 'rainbow',
    colors: [
      [0, 0, 255],
      [0, 255, 255],
      [0, 255, 0],
      [255, 255, 0],
      [255, 0, 0],
    ],
  },

  coolwarm: {
    name: 'coolwarm',
    colors: [
      [0, 51, 204],
      [102, 179, 255],
      [240, 240, 240],
      [255, 153, 102],
      [204, 0, 0],
    ],
  },

  ocean: {
    name: 'ocean',
    colors: [
      [0, 0, 100],
      [0, 50, 150],
      [0, 100, 200],
      [0, 150, 220],
      [100, 200, 240],
      [200, 230, 250],
    ],
  },

  fire: {
    name: 'fire',
    colors: [
      [0, 0, 0],
      [128, 0, 0],
      [255, 64, 0],
      [255, 192, 0],
      [255, 255, 128],
      [255, 255, 255],
    ],
  },

  grayscale: {
    name: 'grayscale',
    colors: [
      [0, 0, 0],
      [128, 128, 128],
      [255, 255, 255],
    ],
  },
};

export function getColormap(name: string): Colormap {
  return colormaps[name] || colormaps.viridis;
}

export function sampleColormap(
  value: number,
  minVal: number,
  maxVal: number,
  colormap: Colormap
): [number, number, number] {
  if (maxVal === minVal) {
    return colormap.colors[0];
  }

  const t = Math.max(0, Math.min(1, (value - minVal) / (maxVal - minVal)));
  const n = colormap.colors.length - 1;
  const idx = t * n;
  const i = Math.floor(idx);
  const f = idx - i;

  if (i >= n) {
    return colormap.colors[n];
  }

  return interpolateColor(colormap.colors[i], colormap.colors[i + 1], f);
}

export function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);

  let r = 0, g = 0, b = 0;
  switch (i % 6) {
    case 0: r = v; g = t; b = p; break;
    case 1: r = q; g = v; b = p; break;
    case 2: r = p; g = v; b = t; break;
    case 3: r = p; g = q; b = v; break;
    case 4: r = t; g = p; b = v; break;
    case 5: r = v; g = p; b = q; break;
  }

  return [r * 255, g * 255, b * 255];
}

export function velocityToColor(
  u: number,
  v: number,
  maxSpeed: number
): [number, number, number] {
  const speed = Math.sqrt(u * u + v * v);
  if (maxSpeed === 0 || speed === 0) {
    return [30, 30, 40];
  }

  const angle = Math.atan2(v, u);
  const hue = (angle + Math.PI) / (2 * Math.PI);
  const sat = Math.min(1, speed / maxSpeed);
  const val = 0.7 + 0.3 * sat;

  return hsvToRgb(hue, sat, val);
}
