// The framebuffer as RGBA pixels for a canvas: mode 1 is 64×64 white on black
// with bit 7 of each byte as the left pixel, mode 2 is 128×96 with one palette
// index per pixel (the low four bits).

import type { Machine } from './machine';

export function framebufferRGBA(m: Machine): { width: number; height: number; data: Uint8ClampedArray } | null {
  const mode = m.fbctl.mode;
  if (mode !== 1 && mode !== 2) return null;
  const width = mode === 1 ? 64 : 128;
  const height = mode === 1 ? 64 : 96;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const rgb = mode === 1 ? ((m.fb[y * 8 + (x >> 3)] >> (7 - (x & 7))) & 1 ? 0xffffff : 0) : m.fbctl.palette[m.fb[y * width + x] & 15];
      const o = (y * width + x) * 4;
      data[o] = rgb >> 16;
      data[o + 1] = (rgb >> 8) & 0xff;
      data[o + 2] = rgb & 0xff;
      data[o + 3] = 255;
    }
  return { width, height, data };
}
