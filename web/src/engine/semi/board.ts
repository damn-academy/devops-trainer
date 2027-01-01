// The breadboard model of the widget «Цепь» (semi.breadboard), without DOM:
// a grid of points, the parts placed between two points, the circuit the
// solver sees, value parsing and formatting, the solve of a board (DC, or a
// transient when the board holds a capacitor) and its facts. The widget
// (breadboard.ts) draws this model; tests call it directly.
//
// Every point of the grid is a node of the circuit, and a wire is a part
// like any other (a tiny resistor), so the learner can tap a wire to see
// its current and tap a point to see its voltage.

import { bi, type Bi } from '../../core/i18n';
import { crossing, runTransient, solve, type Circuit, type LedColor, type Part, type PartKind, type Solution } from './circuit';
import { semiFacts, type ChargeFact, type SemiState } from './facts';
import type { Facts } from '../../core/types';

export type BoardKind = Exclude<PartKind, never>;

export interface BoardPart {
  id: string;
  kind: BoardKind;
  from: string;
  to: string;
  value?: number;
  closed?: boolean;
  color?: LedColor;
  /** A part of the task itself (the battery, the gate input): it cannot be removed, and its value is locked unless `editable`. */
  fixed?: boolean;
  editable?: boolean;
  burnt?: boolean;
}

export interface BoardPin {
  /** The name goals read: semi.nodes[label=out]. */
  name: string;
  label: Bi;
}

export interface BoardLayout {
  cols: number;
  rows: number;
  /** The reference point, 0 V (usually the minus of the battery). */
  ground: string;
  pins?: Record<string, BoardPin>;
}

export interface TransientSpec {
  /** The time the run covers, ns. */
  windowNs: number;
  steps?: number;
}

export const ROW_NAMES = 'ABCDEFGH';
export const pointId = (row: number, col: number): string => `${ROW_NAMES[row]}${col + 1}`;
export function pointPos(id: string): { row: number; col: number } | null {
  const m = /^([A-H])(\d{1,2})$/.exec(id);
  return m ? { row: ROW_NAMES.indexOf(m[1]), col: Number(m[2]) - 1 } : null;
}
export function allPoints(l: BoardLayout): string[] {
  const out: string[] = [];
  for (let r = 0; r < l.rows; r++) for (let c = 0; c < l.cols; c++) out.push(pointId(r, c));
  return out;
}

export const KIND_NAMES: Record<BoardKind, Bi> = {
  source: bi('Батарея', 'Battery'),
  resistor: bi('Резистор', 'Resistor'),
  wire: bi('Провод', 'Wire'),
  switch: bi('Переключатель', 'Switch'),
  capacitor: bi('Конденсатор', 'Capacitor'),
  diode: bi('Диод', 'Diode'),
  led: bi('Светодиод', 'LED'),
  ammeter: bi('Амперметр', 'Ammeter'),
  voltmeter: bi('Вольтметр', 'Voltmeter'),
};

/** The unit of a part's value and its default. */
export const KIND_UNIT: Partial<Record<BoardKind, { unit: Bi; def: number }>> = {
  source: { unit: bi('В', 'V'), def: 3.3 },
  resistor: { unit: bi('Ом', 'Ω'), def: 1000 },
  capacitor: { unit: bi('Ф', 'F'), def: 1e-12 },
};

const PREFIX: [number, Bi][] = [
  [1e6, bi('М', 'M')],
  [1e3, bi('к', 'k')],
  [1, bi('', '')],
  [1e-3, bi('м', 'm')],
  [1e-6, bi('мк', 'µ')],
  [1e-9, bi('н', 'n')],
  [1e-12, bi('п', 'p')],
  [1e-15, bi('ф', 'f')],
];

/** A number in the page's notation: a decimal comma in Russian, three significant digits. */
export function num(x: number, lang: 'ru' | 'en', digits = 3): string {
  if (!Number.isFinite(x)) return '—';
  const s = Number(x.toPrecision(digits)).toString();
  return lang === 'ru' ? s.replace('.', ',') : s;
}

/** A value with an SI prefix: 2200 Ω → «2,2 кОм» / "2.2 kΩ". */
export function si(x: number, unit: Bi, lang: 'ru' | 'en', digits = 3): string {
  if (!Number.isFinite(x)) return '—';
  const a = Math.abs(x);
  if (a < 1e-15) return `0 ${unit[lang]}`;
  const [k, p] = PREFIX.find(([k]) => a >= k * 0.9995) ?? PREFIX[PREFIX.length - 1];
  return `${num(x / k, lang, digits)} ${p[lang]}${unit[lang]}`;
}

const MULT: Record<string, number> = {
  f: 1e-15, 'ф': 1e-15, p: 1e-12, 'п': 1e-12, n: 1e-9, 'н': 1e-9, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6, 'мк': 1e-6,
  m: 1e-3, 'м': 1e-3, k: 1e3, K: 1e3, 'к': 1e3, 'К': 1e3, M: 1e6, 'М': 1e6, g: 1e9, G: 1e9, 'г': 1e9, 'Г': 1e9,
};

/**
 * A value the learner typed: «2,2к», "2.2k", «1,5 кОм», "470", «1 пФ», "10n", "2k2".
 * A comma or a point is the decimal mark; a lowercase m or м is milli and a capital M or М is mega.
 * Returns null when the text is not a number.
 */
export function parseValue(text: string): number | null {
  let s = text.trim().replace(/\s+/g, '').replace(/(ohms?|Ohms?|Ом|ом|Ω|Ф|F|В|V)$/, '');
  const inner = /^(\d+)([a-zA-Zа-яА-ЯµμΩ]+)(\d+)$/.exec(s); // 2k2 → 2.2k
  if (inner && MULT[inner[2]] !== undefined) s = `${inner[1]}.${inner[3]}${inner[2]}`;
  const m = /^([+-]?\d*[.,]?\d+(?:[eE][+-]?\d+)?)(мк|[fфpпnнuµμmмkKкКMМgGгГ])?$/.exec(s);
  if (!m) return null;
  const v = Number(m[1].replace(',', '.'));
  if (!Number.isFinite(v)) return null;
  return v * (m[2] ? MULT[m[2]] : 1);
}

/** The circuit the solver sees: every point is a node. */
export function toCircuit(parts: BoardPart[], layout: BoardLayout): Circuit {
  const cp: Part[] = parts.map((p) => ({
    id: p.id,
    kind: p.kind,
    a: p.from,
    b: p.to,
    ...(p.value !== undefined ? { value: p.value } : KIND_UNIT[p.kind] ? { value: KIND_UNIT[p.kind]!.def } : {}),
    ...(p.kind === 'switch' ? { closed: !!p.closed } : {}),
    ...(p.color ? { color: p.color } : {}),
    ...(p.burnt ? { burnt: true } : {}),
  }));
  return { parts: cp, ground: layout.ground };
}

export interface BoardRun {
  circuit: Circuit;
  /** The state shown: the DC solution, or the end of the transient window. */
  s: Solution;
  /** A transient: sample times (s) and the voltages of the named pins. */
  wave?: { t: number[]; v: Record<string, number[]> };
  charge: ChargeFact[];
  /** LEDs whose current went past the limit in this solve. */
  overLeds: string[];
}

/** Solves a board: a DC operating point, or a transient over `tr.windowNs` when it holds a capacitor. */
export function runBoard(parts: BoardPart[], layout: BoardLayout, tr?: TransientSpec): BoardRun {
  const circuit = toCircuit(parts, layout);
  const pins = Object.entries(layout.pins ?? {});
  const hasCap = circuit.parts.some((p) => p.kind === 'capacitor');
  if (!hasCap || !tr) {
    const s = solve(circuit);
    return { circuit, s, charge: [], overLeds: Object.entries(s.light).filter(([, l]) => l.over).map(([id]) => id) };
  }
  const steps = tr.steps ?? 400;
  const watch = pins.map(([pt]) => pt).filter((pt) => circuit.parts.some((p) => p.a === pt || p.b === pt));
  const { t, v, last } = runTransient(circuit, tr.windowNs * 1e-9, steps, watch);
  const supply = Math.max(0, ...circuit.parts.filter((p) => p.kind === 'source').map((p) => Math.abs(p.value ?? 0)));
  // The final voltage is the steady state (capacitors fully charged), not the end of the window,
  // so τ comes out right even when the window is shorter than five time constants.
  const steady = solve(circuit);
  const charge: ChargeFact[] = watch.map((pt) => {
    const curve = v[pt];
    const v0 = curve[0], final = steady.converged ? steady.v[pt] : curve[curve.length - 1];
    const moved = Math.abs(final - v0) > 1e-3;
    const tau = moved ? crossing(t, curve, v0 + 0.632 * (final - v0)) : null;
    const half = supply > 0 ? crossing(t, curve, supply / 2) : null;
    return { node: pt, label: layout.pins![pt].name, final, tauNs: tau === null ? null : tau * 1e9, halfNs: half === null ? null : half * 1e9 };
  });
  return { circuit, s: last, wave: { t, v }, charge, overLeds: Object.entries(last.light).filter(([, l]) => l.over).map(([id]) => id) };
}

export function boardFacts(machine: string, id: string, run: BoardRun, layout: BoardLayout): Facts {
  const labels: Record<string, string> = {};
  for (const [pt, pin] of Object.entries(layout.pins ?? {})) labels[pt] = pin.name;
  const st: SemiState = { circuit: id, c: run.circuit, s: run.s, labels, charge: run.charge };
  return semiFacts(machine, st);
}

/** The parts joined at a point, with the current each brings into it (positive: flows in). */
export function currentsAt(parts: BoardPart[], s: Solution, point: string): { id: string; kind: BoardKind; into: number }[] {
  const out: { id: string; kind: BoardKind; into: number }[] = [];
  for (const p of parts) {
    if (p.kind === 'voltmeter') continue;
    const i = s.i[p.id] ?? 0;
    if (p.to === point) out.push({ id: p.id, kind: p.kind, into: i });
    else if (p.from === point) out.push({ id: p.id, kind: p.kind, into: -i });
  }
  return out;
}

/** A fresh part id of a kind: r1, r2, w1… */
export function nextId(parts: BoardPart[], kind: BoardKind): string {
  const pre = { source: 'bat', resistor: 'r', wire: 'w', switch: 'sw', capacitor: 'c', diode: 'd', led: 'led', ammeter: 'am', voltmeter: 'vm' }[kind];
  let k = 1;
  while (parts.some((p) => p.id === `${pre}${k}`)) k++;
  return `${pre}${k}`;
}

/** A short name of a part for the learner: «R1», «провод w2». */
export function partName(p: BoardPart, lang: 'ru' | 'en'): string {
  const m = /^([a-z]+)(\d+)$/.exec(p.id);
  const letter = { source: lang === 'ru' ? 'Б' : 'B', resistor: 'R', capacitor: 'C', switch: 'S', diode: 'D', led: lang === 'ru' ? 'СД' : 'LED', ammeter: 'A', voltmeter: 'V', wire: '' }[p.kind];
  if (p.kind === 'wire') return `${KIND_NAMES.wire[lang].toLowerCase()} ${m ? m[2] : p.id}`;
  return `${letter}${m ? m[2] : ''}`;
}
