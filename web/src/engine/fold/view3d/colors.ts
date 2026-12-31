// Paper colour tokens (`paper.red`) to RGB for the 3D stage. The notation
// renderer keeps the authoritative table for diagrams; the stage needs plain
// numbers and falls back to a hex value or a neutral paper tone.

const TABLE: Record<string, string> = {
  white: '#f6f3ea',
  ivory: '#f3ead2',
  cream: '#efe4c6',
  red: '#cf3b3b',
  crimson: '#b8243a',
  scarlet: '#d8402c',
  pink: '#e98aa8',
  rose: '#e46a8c',
  orange: '#e8873a',
  yellow: '#efc94a',
  gold: '#c9a23c',
  lime: '#9cc24a',
  green: '#3f9a5a',
  emerald: '#1f8a6a',
  teal: '#2b8c8c',
  sky: '#6db3e0',
  blue: '#3569c4',
  navy: '#283f7a',
  indigo: '#4b3f9c',
  purple: '#7d4aa8',
  violet: '#9a6ad0',
  brown: '#8a5a3a',
  kraft: '#b98f5e',
  darkgreen: '#1e5a32',
  'dark-green': '#1e5a32',
  'light-green': '#8fd18a',
  skyblue: '#8fc3e8',
  copper: '#b06a3b',
  ochre: '#c98f2a',
  grey: '#9a9a9a',
  gray: '#9a9a9a',
  silver: '#c4c7cc',
  black: '#2a2a2e',
  'dark-grey': '#4a4a50',
};

export type RGB = [number, number, number];

export function hexToRgb(hex: string): RGB | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.replace(/./g, (c) => c + c);
  const n = parseInt(h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** RGB in [0, 1] of a paper token, a hex colour, or the neutral paper tone. */
export function paperRgb(token: string | undefined): RGB {
  if (!token) return hexToRgb(TABLE.white)!;
  const direct = hexToRgb(token);
  if (direct) return direct;
  const key = token.replace(/^paper\./, '').toLowerCase();
  return hexToRgb(TABLE[key] ?? TABLE[key.split(/[-_.]/)[0]] ?? TABLE.white)!;
}

export const INK: RGB = [0.16, 0.17, 0.2];
export const CREASE: RGB = [0.55, 0.55, 0.58];
export const VALLEY: RGB = [0.16, 0.42, 0.85];
export const MOUNTAIN: RGB = [0.84, 0.24, 0.24];
export const UNASSIGNED: RGB = [0.5, 0.36, 0.7];
export const HIGHLIGHT: RGB = [1, 0.62, 0.05];

export const css = (c: RGB, a = 1): string => `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`;
