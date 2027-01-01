// The numeric kernel of «Литограф» (plan §6, module 5). A mask of lines and
// spaces with pitch P is imaged by the optics: the intensity on the resist is
// the mask's transmission convolved, sample by sample, with the point-spread
// function of a one-dimensional lens of numerical aperture NA at wavelength
// λ, sinc²(2·NA·x/λ) (incoherent imaging; its transfer function is a triangle
// that reaches zero at the spatial frequency 2·NA/λ). The resist is a
// threshold: it develops a pattern only if the image contrast is at least the
// contrast the process can still use. The lesson's k1 is that ability: a
// process with factor k1 resolves a grating whose image contrast is at least
// (4/π)·(1 − 0.25/k1), the contrast of a grating with half-pitch k1·λ/NA.
// So the printed/unprinted boundary of the convolution falls on the
// Rayleigh criterion CD = k1·λ/NA, and the tests check that it does.

export interface LithoIn {
  /** Wavelength, nm. */
  lambda: number;
  na: number;
  k1: number;
  /** Pitch of the mask grating (a line and a space), nm. */
  pitch: number;
}

/** The Rayleigh criterion: the smallest half-pitch (critical dimension) a process prints, nm. */
export const rayleighCD = (lambda: number, na: number, k1: number): number => (k1 * lambda) / na;
/** The smallest pitch that prints: two critical dimensions, a line and a space. */
export const minPitch = (lambda: number, na: number, k1: number): number => 2 * rayleighCD(lambda, na, k1);

/** The contrast a process of factor k1 still develops (valid for 0.25 ≤ k1 ≤ 0.75, where only the first harmonic passes at the limit). */
export const neededContrast = (k1: number): number => (4 / Math.PI) * (1 - 0.25 / k1);

const sinc = (u: number) => (Math.abs(u) < 1e-9 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u));

/** Mask transmission of a grating: the spaces (first half of each period) let light through, the chrome lines do not. */
export const maskAt = (x: number, pitch: number, duty = 0.5): number => {
  const f = ((x % pitch) + pitch) % pitch;
  return f < duty * pitch ? 1 : 0;
};

export interface Image {
  /** Positions of the samples over one period, nm. */
  xs: number[];
  /** Intensity at the samples, the open field is 1. */
  is: number[];
  contrast: number;
  mean: number;
}

/**
 * The aerial image over one period: the mask convolved with the point-spread function, numerically.
 * The mask repeats with its pitch, so the kernel (truncated at `reach` half-widths λ/(2·NA) on each
 * side and normalised to a sum of one) is first folded onto one period, and the convolution runs
 * over the samples of that period.
 */
export function aerialImage(lambda: number, na: number, pitch: number, o: { samples?: number; reach?: number; duty?: number } = {}): Image {
  const out = o.samples ?? 64;
  const w = lambda / (2 * na);
  const reach = (o.reach ?? 60) * w;
  const steps = Math.min(1024, Math.max(out, Math.ceil(pitch / (w / 16))));
  const dx = pitch / steps;
  const kn = Math.ceil(reach / dx);
  const folded = new Float64Array(steps);
  let sum = 0;
  for (let k = -kn; k <= kn; k++) {
    const v = sinc((k * dx) / w) ** 2;
    folded[((k % steps) + steps) % steps] += v;
    sum += v;
  }
  const mask = Array.from({ length: steps }, (_, i) => maskAt((i + 0.5) * dx, pitch, o.duty));
  const full: number[] = [];
  for (let i = 0; i < steps; i++) {
    let acc = 0;
    for (let j = 0; j < steps; j++) if (mask[j]) acc += folded[(((i - j) % steps) + steps) % steps];
    full.push(acc / sum);
  }
  const max = Math.max(...full), min = Math.min(...full);
  const stride = steps / out;
  const xs: number[] = [], is: number[] = [];
  for (let k = 0; k < out; k++) { const i = Math.floor(k * stride); xs.push((i + 0.5) * dx); is.push(full[i]); }
  return { xs, is, contrast: max + min > 0 ? (max - min) / (max + min) : 0, mean: full.reduce((a, b) => a + b, 0) / steps };
}

export interface LithoOut {
  cd: number;
  minPitch: number;
  image: Image;
  needed: number;
  printed: boolean;
  /** With double patterning: each of the two exposures images a grating of twice the pitch. */
  double: boolean;
}

/** Whether the resist develops the mask: the image contrast against the contrast the process needs. */
export function expose(p: LithoIn, double = false): LithoOut {
  const pitch = double ? 2 * p.pitch : p.pitch;
  const image = aerialImage(p.lambda, p.na, pitch);
  const needed = neededContrast(p.k1);
  return { cd: rayleighCD(p.lambda, p.na, p.k1), minPitch: minPitch(p.lambda, p.na, p.k1), image, needed, printed: image.contrast >= Math.max(needed - 0.01, 0.02), double };
}

/** The smallest pitch from a list that the process prints (by the convolution, not by the formula). */
export function smallestPrinted(p: Omit<LithoIn, 'pitch'>, pitches: number[], double = false): number | undefined {
  return [...pitches].sort((a, b) => a - b).find((pitch) => expose({ ...p, pitch }, double).printed);
}
