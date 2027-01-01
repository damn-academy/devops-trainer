// The MOSFET cross-section of the model «Поток электронов в транзисторе»,
// drawn from a solution of engine/semi/mosfet.ts: the layers of the device,
// the concentration map under the gate, the edge of the depletion region, the
// substrate carriers that retreat from the surface, the carriers of the
// source and drain, and the stream of channel carriers whose speed follows
// the density of the channel. Shared by the two parts of the model (lessons
// 4.1 and 4.2).

import { bi, lang, t } from '../../../../core/i18n';
import type { Obj } from '../../../../engine/scene';
import { Q } from '../../../../engine/semi/lattice';
import { MOSFET_N, MOSFET_P, solveMosfet, type MosfetSolution, type MosfetSpec } from '../../../../engine/semi/mosfet';
import type { FlowProps, GridProps } from './kinds';
import { num } from '../../m03/models/fmt';
import './kinds';

export interface Box { x: number; y: number; w: number; h: number }

const cache = new Map<string, MosfetSolution>();
/** The solution for a type and two voltages, computed once per value of the knobs. */
export function mos(type: 'n' | 'p', Vg: number, Vd: number): MosfetSolution {
  const key = `${type}:${Vg.toFixed(3)}:${Vd.toFixed(3)}`;
  let s = cache.get(key);
  if (!s) {
    s = solveMosfet(type === 'n' ? MOSFET_N : MOSFET_P, Vg, Vd, { nx: 40, ny: 22 });
    if (cache.size > 400) cache.clear();
    cache.set(key, s);
  }
  return s;
}

export const specOf = (type: 'n' | 'p'): MosfetSpec => (type === 'n' ? MOSFET_N : MOSFET_P);

/** Surface electrons (holes for a pMOS) at the source end, cm⁻³. */
export const surfaceDensity = (s: MosfetSolution): number => s.n[0];

/** Carriers per cm² of the channel, averaged along it. */
export const sheetDensity = (s: MosfetSolution): number => s.Qi.reduce((a, b) => a + b, 0) / s.Qi.length / Q;

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** The objects of the cross-section in box B. */
export function sectionObjs(sol: MosfetSolution, B: Box, o: { showDrain: boolean }): Obj[] {
  const lg = lang() as 'ru' | 'en';
  const n = sol.spec.type === 'n';
  const ck = (k: string) => (n ? k : `${k}-p`);
  const sdL = 0.2 * B.w, chX0 = B.x + sdL, chX1 = B.x + B.w - sdL;
  const gateH = 24, oxH = 9;
  const top = B.y + gateH + oxH;
  const subH = B.h - gateH - oxH;
  const depth = sol.y[sol.y.length - 1];
  const py = (y: number) => top + subH * Math.sqrt(clamp(y / depth, 0, 1));
  const nx = sol.x.length, ny = sol.y.length;
  const xs = Array.from({ length: nx + 1 }, (_, i) => chX0 + ((chX1 - chX0) * i) / nx);
  const ys = [...sol.y.map(py), top + subH];
  const a: number[] = [], b: number[] = [];
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      a.push(clamp((Math.log10(Math.max(1, sol.n[j * nx + i])) - 15) / 5, 0, 1) * 0.92);
      b.push(0.85 * clamp(1 - sol.p[j * nx + i] / sol.spec.N, 0, 1));
    }
  const V = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${num(Math.abs(v), 2, lg)} ${lg === 'ru' ? 'В' : 'V'}`;
  const grid: GridProps = { xs, ys, a, b, type: sol.spec.type };
  const objs: Obj[] = [
    { key: 'sub', kind: 'mos-part', x: B.x, y: top, w: B.w, h: subH, props: { k: n ? 'sub-p' : 'sub-n', lab: 'bottom' }, label: t(n ? bi('подложка p-типа', 'p-type substrate') : bi('подложка n-типа', 'n-type substrate')), card: ck('sub') },
    { key: 'grid', kind: 'mos-grid', x: 0, y: 0, w: 1, h: 1, props: grid as unknown as Record<string, unknown>, card: 'channel' },
    { key: 'src', kind: 'mos-part', x: B.x + 8, y: top, w: sdL - 2, h: subH * 0.32, props: { k: n ? 'nplus' : 'pplus' }, label: t(bi('исток', 'source')), sub: n ? 'n⁺' : 'p⁺', card: ck('source') },
    { key: 'drn', kind: 'mos-part', x: chX1 - 6, y: top, w: sdL - 2, h: subH * 0.32, props: { k: n ? 'nplus' : 'pplus' }, label: t(bi('сток', 'drain')), sub: n ? 'n⁺' : 'p⁺', card: ck('drain') },
    { key: 'ox', kind: 'mos-part', x: chX0 - 6, y: B.y + gateH, w: chX1 - chX0 + 12, h: oxH, props: { k: 'oxide' }, card: 'oxide' },
    { key: 'gate', kind: 'mos-part', x: chX0 - 6, y: B.y, w: chX1 - chX0 + 12, h: gateH, props: { k: 'gate', lab: 'in' }, state: Math.abs(sol.Vg) > 0.05 ? 'on' : undefined, label: `${t(bi('затвор', 'gate'))} ${V(sol.Vg)}`, card: 'gate' },
    { key: 'src-t', kind: 'text', x: B.x + 2, y: B.y + 2, w: sdL, h: 16, label: `0 ${lg === 'ru' ? 'В' : 'V'}`, props: { size: 'small' }, card: ck('source') },
  ];
  if (o.showDrain) objs.push({ key: 'drn-t', kind: 'text', x: chX1 + 8, y: B.y + 2, w: sdL, h: 16, label: V(sol.Vd), props: { size: 'small' }, card: ck('drain') });
  // The edge of the depletion region under the gate.
  const pts: [number, number][] = [];
  for (let i = 0; i < nx; i++) if (sol.depl[i] > 0) pts.push([xs[i] + (xs[1] - xs[0]) / 2, py(sol.depl[i])]);
  if (pts.length > 2) objs.push({ key: 'edge', kind: 'mos-edge', x: 0, y: 0, w: 1, h: 1, props: { pts }, label: t(bi('граница обеднённой области', 'edge of the depletion region')), card: 'depl' });
  // Substrate carriers: a fixed crowd, pushed below the edge where the gate has driven them away.
  const cols = 9, rows = 3;
  const subKind = n ? 'si-h' : 'si-e';
  for (let i = 0; i < cols; i++)
    for (let r = 0; r < rows; r++) {
      const fx = (i + 0.5 + (r % 2) * 0.35) / cols;
      const x = chX0 + (chX1 - chX0) * Math.min(0.97, fx);
      const col = Math.min(nx - 1, Math.floor(fx * nx));
      const d0 = depth * (0.08 + 0.3 * r) ** 2 * 1.3;
      const d = sol.depl[col] > 0 ? Math.max(d0, sol.depl[col] * (1.1 + 0.4 * r)) : d0;
      const y = Math.min(top + subH - 30, py(d));
      objs.push({ key: `sub-${i}-${r}`, kind: subKind, x: x - 6, y: y - 6, card: ck('subcar') });
    }
  // Carriers of the source and drain.
  for (const [side, x0] of [['s', B.x + 14], ['d', chX1 + 2]] as const)
    for (let k = 0; k < 6; k++) objs.push({ key: `sd-${side}-${k}`, kind: n ? 'si-e' : 'si-h', x: x0 + (k % 3) * (sdL / 4), y: top + 34 + Math.floor(k / 3) * 15, card: ck('sdcar') });
  // The stream in the channel.
  const sheet = sheetDensity(sol);
  const count = clamp(Math.round((Math.log10(Math.max(1, sheet)) - 9.5) * 4), 0, 22);
  if (count > 0) {
    const cum = [0];
    for (let i = 1; i < nx; i++) cum.push(cum[i - 1] + (sol.Qi[i - 1] + sol.Qi[i]) / 2);
    const tot = cum[nx - 1] || 1;
    const I = Math.abs(sol.Id);
    const dur = I < 1e-9 ? 0 : clamp(1.4 + 2.2 * Math.log10(2e-3 / I), 1.2, 14);
    const flow: FlowProps = { x0: chX0 - 4, x1: chX1 + 4, y: top + 4, n: count, spread: clamp(2 + 2 * Math.log10(Math.max(1, sheet / 1e11)), 2, 8), dur, kp: sol.x.map((x) => x / sol.spec.L), kt: cum.map((c) => c / tot), type: sol.spec.type };
    objs.push({ key: 'flow', kind: 'mos-flow', x: 0, y: 0, w: 1, h: 1, props: flow as unknown as Record<string, unknown>, card: ck('chcar') });
  }
  return objs;
}
