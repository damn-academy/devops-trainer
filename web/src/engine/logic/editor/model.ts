// The editor's model of a circuit: the geometry of parts and pins, editing
// operations with undo, the nets the wires make, the list of ports a pin may
// be joined to, and the text form of a circuit (ДОС-6: the circuit can be
// understood without the picture). Pure functions and a small class, no DOM,
// so the tests run them directly.

import { bi, fmt, t, type Bi } from '../../../core/i18n';
import { mapLibrary } from '../chip';
import { partPorts } from '../flatten';
import { partTitle, PRIMS, type PortSpec } from '../primitives';
import type { ChipDef, CircuitFile, Part, PortDecl, Wire } from '../types';

export const GRID = 10;
const snap = (v: number) => Math.round(v / GRID) * GRID;

/** How the editor draws relay circuits (module 1): 'keys' shows nMOS as relay keys, power as a battery, input ports as push buttons. */
export type Look = 'gates' | 'keys';

export interface Pin {
  /** `part.pin` or the name of a port of the chip. */
  ep: string;
  part?: string;
  name: string;
  width: number;
  dir: 'in' | 'out' | 'io';
  x: number;
  y: number;
  /** Which side the wire leaves from. */
  side: 'l' | 'r' | 't' | 'b';
}

export interface Box { x: number; y: number; w: number; h: number }

const LIB = mapLibrary([]);

/** Ports of a part, or none when the part cannot be elaborated (an unknown chip). */
export function portsOf(file: CircuitFile, p: Part): PortSpec[] {
  try {
    return partPorts(file, p, { library: LIB });
  } catch {
    return [];
  }
}

/** The size of a part on the canvas. */
export function partBox(file: CircuitFile, p: Part, look: Look = 'gates'): Box {
  const ports = portsOf(file, p);
  const ins = ports.filter((q) => q.dir === 'in').length;
  const outs = ports.filter((q) => q.dir === 'out').length;
  const x = p.x ?? 0;
  const y = p.y ?? 0;
  const tall = (n: number) => Math.max(40, n * 20 + 10);
  switch (p.type) {
    case 'switch': case 'button': case 'clock': case 'const': return { x, y, w: 50, h: 30 };
    case 'led': case 'lamp': return { x, y, w: 40, h: 40 };
    case 'hex': return { x, y, w: 40, h: 56 };
    case 'seg7': return { x, y, w: 60, h: 180 };
    case 'power': return { x, y, w: look === 'keys' ? 40 : 30, h: look === 'keys' ? 50 : 30 };
    case 'ground': case 'pullup': return { x, y, w: 30, h: 30 };
    case 'nmos': case 'pmos': return { x, y, w: look === 'keys' ? 70 : 50, h: 50 };
    case 'split': case 'merge': return { x, y, w: 20, h: tall(Math.max(ins, outs)) };
    case 'vga': return { x, y, w: 90, h: 80 };
    case 'not': case 'buf': return { x, y, w: 50, h: 40 };
    default: return { x, y, w: PRIMS[p.type]?.family === 'gate' ? 60 : 90, h: tall(Math.max(ins, outs)) };
  }
}

/** Where the chip's own ports stand: inputs in a column on the left, outputs on the right. */
export function portSpots(def: ChipDef, width: number): { ins: { x: number; y: number }[]; outs: { x: number; y: number }[] } {
  const col = (n: number, x: number) => Array.from({ length: n }, (_, i) => ({ x, y: 50 + i * 70 }));
  return { ins: col(def.inputs.length, 30), outs: col(def.outputs.length, width - 34) };
}

const w = (p: PortDecl) => p.width ?? 1;

/** Every pin of the circuit with its position. */
export function pins(file: CircuitFile, def: ChipDef, width: number, look: Look = 'gates'): Pin[] {
  const out: Pin[] = [];
  const spots = portSpots(def, width);
  def.inputs.forEach((p, i) => out.push({ ep: p.name, name: p.name, width: w(p), dir: 'out', x: spots.ins[i].x + 26, y: spots.ins[i].y, side: 'r' }));
  def.outputs.forEach((p, i) => out.push({ ep: p.name, name: p.name, width: w(p), dir: 'in', x: spots.outs[i].x - 26, y: spots.outs[i].y, side: 'l' }));
  for (const p of def.parts) {
    const b = partBox(file, p, look);
    const ports = portsOf(file, p);
    if (p.type === 'nmos' || p.type === 'pmos') {
      out.push({ ep: `${p.id}.g`, part: p.id, name: 'g', width: 1, dir: 'in', x: b.x + b.w / 2, y: b.y, side: 't' });
      out.push({ ep: `${p.id}.a`, part: p.id, name: 'a', width: 1, dir: 'io', x: b.x, y: b.y + b.h - 15, side: 'l' });
      out.push({ ep: `${p.id}.b`, part: p.id, name: 'b', width: 1, dir: 'io', x: b.x + b.w, y: b.y + b.h - 15, side: 'r' });
      continue;
    }
    if (p.type === 'ground') { out.push({ ep: `${p.id}.y`, part: p.id, name: 'y', width: 1, dir: 'io', x: b.x + b.w / 2, y: b.y, side: 't' }); continue; }
    const ins = ports.filter((q) => q.dir !== 'out');
    const outs = ports.filter((q) => q.dir === 'out');
    // Sources whose single pin is io (power, pull-up) put it on the right, like outputs.
    const right = p.type === 'power' || p.type === 'pullup' ? ins : outs;
    const left = p.type === 'power' || p.type === 'pullup' ? [] : ins;
    const place = (list: PortSpec[], x: number, side: 'l' | 'r') => list.forEach((q, i) => {
      const y = list.length === 1 ? b.y + b.h / 2 : b.y + 15 + i * ((b.h - 30) / Math.max(1, list.length - 1));
      out.push({ ep: `${p.id}.${q.name}`, part: p.id, name: q.name, width: q.width, dir: q.dir, x, y: snap(y * 2) / 2, side });
    });
    place(left, b.x, 'l');
    place(right, b.x + b.w, 'r');
  }
  return out;
}

/** The nets the wires make: every endpoint mapped to a net index, and the endpoints of each net. */
export function nets(def: ChipDef, allPins: Pin[]): { of: Map<string, number>; members: string[][] } {
  const parent = new Map<string, string>();
  const find = (a: string): string => { let r = a; while (parent.get(r) !== r) r = parent.get(r)!; parent.set(a, r); return r; };
  for (const p of allPins) parent.set(p.ep, p.ep);
  for (const [a, b] of def.wires) {
    if (!parent.has(a)) parent.set(a, a);
    if (!parent.has(b)) parent.set(b, b);
    parent.set(find(a), find(b));
  }
  const idx = new Map<string, number>();
  const members: string[][] = [];
  const of = new Map<string, number>();
  for (const ep of parent.keys()) {
    const r = find(ep);
    if (!idx.has(r)) { idx.set(r, members.length); members.push([]); }
    of.set(ep, idx.get(r)!);
    members[idx.get(r)!].push(ep);
  }
  return { of, members };
}

/** An orthogonal route from pin a to pin b: out of each pin on its side, then across. */
export function route(a: Pin, b: Pin): [number, number][] {
  const ax = a.x; const ay = a.y; const bx = b.x; const by = b.y;
  const out = (p: Pin, d = 12): [number, number] => (p.side === 'l' ? [p.x - d, p.y] : p.side === 'r' ? [p.x + d, p.y] : p.side === 't' ? [p.x, p.y - d] : [p.x, p.y + d]);
  const [a1x, a1y] = out(a);
  const [b1x, b1y] = out(b);
  if (a.side === 't' || b.side === 't') {
    const yMid = Math.min(a1y, b1y);
    return [[ax, ay], [a1x, a1y], [a1x, yMid], [b1x, yMid], [b1x, b1y], [bx, by]];
  }
  const mx = snap((a1x + b1x) / 2);
  return [[ax, ay], [a1x, a1y], [mx, a1y], [mx, b1y], [b1x, b1y], [bx, by]].filter((p, i, arr) => i === 0 || p[0] !== arr[i - 1][0] || p[1] !== arr[i - 1][1]) as [number, number][];
}

// ── editing ──

export interface EditResult { ok: boolean; message: Bi }

const ok = (message: Bi): EditResult => ({ ok: true, message });
const no = (message: Bi): EditResult => ({ ok: false, message });

/** The learner's name for a part: «вентиль И g1», «ключ k1», «кнопка A». */
export function partName(p: Part, look: Look = 'gates'): Bi {
  if (look === 'keys') {
    if (p.type === 'nmos') return bi(`ключ ${p.id}`, `key ${p.id}`);
    if (p.type === 'power') return bi(`батарея ${p.id}`, `battery ${p.id}`);
  }
  return partTitle(p.type, p.label ?? p.id);
}

export const epName = (_file: CircuitFile, def: ChipDef, ep: string, look: Look = 'gates'): Bi => {
  const dot = ep.indexOf('.');
  if (dot < 0) return def.inputs.some((p) => p.name === ep) ? bi(`вход ${ep}`, `input ${ep}`) : bi(`выход ${ep}`, `output ${ep}`);
  const part = def.parts.find((p) => p.id === ep.slice(0, dot));
  const pn = part ? partName(part, look) : bi(ep.slice(0, dot), ep.slice(0, dot));
  const pin = ep.slice(dot + 1);
  return bi(`вывод ${pin} (${pn.ru})`, `pin ${pin} of ${pn.en}`);
};

/** The editor's working copy of one chip of a circuit file, with undo. */
export class EditModel {
  private undoStack: string[] = [];
  private redoStack: string[] = [];
  constructor(public file: CircuitFile, public look: Look = 'gates', public width = 640) {}

  get def(): ChipDef {
    return this.file.chips.find((c) => c.id === this.file.main)!;
  }

  private snapshot() {
    this.undoStack.push(JSON.stringify(this.file));
    if (this.undoStack.length > 100) this.undoStack.shift();
    this.redoStack = [];
  }

  undo(): boolean {
    const s = this.undoStack.pop();
    if (!s) return false;
    this.redoStack.push(JSON.stringify(this.file));
    this.file = JSON.parse(s);
    return true;
  }

  redo(): boolean {
    const s = this.redoStack.pop();
    if (!s) return false;
    this.undoStack.push(JSON.stringify(this.file));
    this.file = JSON.parse(s);
    return true;
  }

  pins(): Pin[] {
    return pins(this.file, this.def, this.width, this.look);
  }

  /** A fresh id for a part of this type: g1, g2… for gates, k1… for keys. */
  freshId(type: string): string {
    const prefix = type === 'nmos' && this.look === 'keys' ? 'k' : type === 'nmos' || type === 'pmos' ? 't' : PRIMS[type]?.family === 'gate' ? 'g' : type === 'lamp' || type === 'led' ? 'l' : type === 'dff' || type === 'dlatch' ? 'r' : type.startsWith('chip:') ? 'u' : type.slice(0, 3);
    for (let k = 1; ; k++) if (!this.def.parts.some((p) => p.id === `${prefix}${k}`)) return `${prefix}${k}`;
  }

  /** A free spot for a new part: the first grid cell of the middle area that no part covers. */
  freeSpot(type: string): { x: number; y: number } {
    const probe: Part = { id: '_', type };
    const b = partBox(this.file, probe, this.look);
    const taken = this.def.parts.map((p) => partBox(this.file, p, this.look));
    for (let y = 40; y < 2000; y += 20) {
      for (let x = 110; x + b.w < this.width - 110; x += 20) {
        if (!taken.some((r) => x < r.x + r.w + 30 && x + b.w + 30 > r.x && y < r.y + r.h + 30 && y + b.h + 30 > r.y)) return { x, y };
      }
    }
    return { x: 120, y: 40 };
  }

  add(type: string, at?: { x: number; y: number }, extra: Partial<Part> = {}): Part {
    this.snapshot();
    const spot = at ?? this.freeSpot(type);
    const p: Part = { id: this.freshId(type), type, x: snap(spot.x), y: snap(spot.y), ...extra };
    this.def.parts.push(p);
    return p;
  }

  move(id: string, x: number, y: number, record = true) {
    const p = this.def.parts.find((q) => q.id === id);
    if (!p) return;
    if (record) this.snapshot();
    p.x = Math.max(0, snap(x));
    p.y = Math.max(0, snap(y));
  }

  /** Parts marked `params.fixed` (the battery and lamp of a task) cannot be removed. */
  remove(id: string): EditResult {
    const p = this.def.parts.find((q) => q.id === id);
    if (!p) return no(bi('Такого элемента нет.', 'There is no such part.'));
    if (p.params?.fixed) return no(fmt(bi('Элемент {p} входит в условие задания, и удалить его нельзя.', 'Part {p} belongs to the task and cannot be removed.'), { p: t(partName(p, this.look)) }));
    this.snapshot();
    this.def.parts = this.def.parts.filter((q) => q !== p);
    this.def.wires = this.def.wires.filter(([a, b]) => !a.startsWith(`${id}.`) && !b.startsWith(`${id}.`));
    return ok(fmt(bi('Элемент {p} удалён вместе с его проводами.', 'Part {p} was removed with its wires.'), { p: t(partName(p, this.look)) }));
  }

  /** The pins `from` may be joined to: same width, not on the same net already, not two outputs. */
  candidates(from: string): Pin[] {
    const all = this.pins();
    const a = all.find((p) => p.ep === from);
    if (!a) return [];
    const { of } = nets(this.def, all);
    return all.filter((b) => b.ep !== from && b.width === a.width && of.get(b.ep) !== of.get(a.ep) && !(a.dir === 'out' && b.dir === 'out'));
  }

  connect(a: string, b: string): EditResult {
    const all = this.pins();
    const pa = all.find((p) => p.ep === a);
    const pb = all.find((p) => p.ep === b);
    const an = t(epName(this.file, this.def, a, this.look));
    const bn = t(epName(this.file, this.def, b, this.look));
    if (!pa || !pb) return no(bi('Один из выводов не найден.', 'One of the pins was not found.'));
    if (pa.width !== pb.width) {
      return no(fmt(bi('{a} передаёт {wa} бит, а {b} принимает {wb}: провод соединяет только выводы одной ширины, а шину меняют разветвитель и сборщик.', '{a} carries {wa} bits, but {b} takes {wb}: a wire joins only pins of the same width, and a splitter or a merger changes a bus.'), { a: an, b: bn, wa: pa.width, wb: pb.width }));
    }
    if (pa.dir === 'out' && pb.dir === 'out') {
      return no(fmt(bi('{a} и {b} — оба выходы: если соединить их проводом, они будут спорить о значении.', '{a} and {b} are both outputs: wired together, they would fight over the value.'), { a: an, b: bn }));
    }
    const { of } = nets(this.def, all);
    if (of.get(a) === of.get(b)) return no(fmt(bi('{a} и {b} уже соединены.', '{a} and {b} are already connected.'), { a: an, b: bn }));
    this.snapshot();
    this.def.wires.push([a, b]);
    return ok(fmt(bi('Провод соединил {a} и {b}.', 'A wire now joins {a} and {b}.'), { a: an, b: bn }));
  }

  disconnect(i: number): EditResult {
    const wr = this.def.wires[i];
    if (!wr) return no(bi('Такого провода нет.', 'There is no such wire.'));
    this.snapshot();
    this.def.wires.splice(i, 1);
    return ok(fmt(bi('Провод между {a} и {b} удалён.', 'The wire between {a} and {b} was removed.'), { a: t(epName(this.file, this.def, wr[0], this.look)), b: t(epName(this.file, this.def, wr[1], this.look)) }));
  }

  setParam(id: string, patch: Partial<Part>) {
    const p = this.def.parts.find((q) => q.id === id);
    if (!p) return;
    this.snapshot();
    Object.assign(p, patch);
    // Wires to pins that no longer exist (fewer inputs) go away.
    const eps = new Set(this.pins().map((x) => x.ep));
    this.def.wires = this.def.wires.filter(([a, b]) => eps.has(a) && eps.has(b));
  }
}

/** The text form of the circuit: parts with their pins, then every connection, then the values. */
export function describe(file: CircuitFile, look: Look, values?: (ep: string) => string | undefined): string {
  const def = file.chips.find((c) => c.id === file.main)!;
  const L: string[] = [];
  const ins = def.inputs.map((p) => `${p.name}${(p.width ?? 1) > 1 ? ` (${p.width} бит)` : ''}`).join(', ');
  const outs = def.outputs.map((p) => `${p.name}${(p.width ?? 1) > 1 ? ` (${p.width} бит)` : ''}`).join(', ');
  L.push(t(fmt(bi('Схема «{c}». Входы: {i}. Выходы: {o}.', 'Circuit “{c}”. Inputs: {i}. Outputs: {o}.'), { c: def.name ? t(def.name) : def.id, i: ins || '—', o: outs || '—' })));
  if (!def.parts.length) L.push(t(bi('Элементов пока нет.', 'There are no parts yet.')));
  for (const p of def.parts) {
    const ps = portsOf(file, p);
    L.push(t(fmt(bi('{n}: выводы {p}.', '{n}: pins {p}.'), { n: t(partName(p, look)), p: ps.map((q) => `${q.name}${q.width > 1 ? `/${q.width}` : ''}`).join(', ') })));
  }
  const all = pins(file, def, 640, look);
  const { members } = nets(def, all);
  const joined = members.filter((m) => m.length > 1);
  if (joined.length) L.push(t(bi('Соединения:', 'Connections:')));
  for (const m of joined) {
    const v = values?.(m[0]);
    L.push(`— ${m.join(' — ')}${v !== undefined ? t(fmt(bi(' (значение {v})', ' (value {v})'), { v })) : ''}`);
  }
  const loose = all.filter((p) => p.dir !== 'out' && members.find((m) => m.includes(p.ep))!.length === 1);
  if (loose.length) L.push(t(fmt(bi('Ни к чему не подключены: {l}.', 'Not connected to anything: {l}.'), { l: loose.map((p) => p.ep).join(', ') })));
  return L.join('\n');
}

/** A circuit file with the ports of a spec and no parts: where a learner starts building. */
export function startFor(id: string, inputs: PortDecl[], outputs: PortDecl[], name?: Bi): CircuitFile {
  return { schema: 'arch.circuit/v1', main: id, chips: [{ id, ...(name ? { name } : {}), inputs: inputs.map((p) => ({ ...p })), outputs: outputs.map((p) => ({ ...p })), parts: [], wires: [] as Wire[] }] };
}

/**
 * Places the parts that have no position (the engine's preset circuits are
 * written without coordinates): a column per level of the signal's way from
 * the inputs, parts of one column stacked, so the picture reads left to right.
 */
export function autoLayout(file: CircuitFile, look: Look = 'gates', width = 640): CircuitFile {
  const f = structuredClone(file);
  const def = f.chips.find((c) => c.id === f.main)!;
  if (def.parts.every((p) => p.x !== undefined && p.y !== undefined)) return f;
  const all = pins(f, def, width, look);
  const { of } = nets(def, all);
  const driverOf = new Map<number, string | null>();
  for (const p of all) if (p.dir === 'out') driverOf.set(of.get(p.ep)!, p.part ?? null);
  const level = new Map<string, number>();
  for (let pass = 0; pass < def.parts.length + 1; pass++) {
    for (const p of def.parts) {
      let lv = 1;
      for (const q of all) {
        if (q.part !== p.id || q.dir === 'out') continue;
        const d = driverOf.get(of.get(q.ep)!);
        if (d && d !== p.id) lv = Math.max(lv, (level.get(d) ?? 1) + 1);
      }
      level.set(p.id, Math.min(lv, 12));
    }
  }
  const cols = new Map<number, Part[]>();
  for (const p of def.parts) { const lv = level.get(p.id)!; cols.set(lv, [...(cols.get(lv) ?? []), p]); }
  const maxLv = Math.max(1, ...cols.keys());
  const step = Math.min(130, (width - 240) / maxLv);
  for (const [lv, list] of cols) {
    let y = 30;
    for (const p of list) {
      if (p.x === undefined || p.y === undefined) { p.x = snap(90 + (lv - 1) * step); p.y = snap(y); }
      y += partBox(f, p, look).h + 40;
    }
  }
  return f;
}

/** The area the ports and parts cover, for a viewBox without empty margins. */
export function extent(file: CircuitFile, look: Look, width: number): { x: number; y: number; w: number; h: number } {
  const def = file.chips.find((c) => c.id === file.main)!;
  let x0 = 0; let y0 = Infinity; let x1 = width; let y1 = 0;
  const spots = portSpots(def, width);
  for (const s of [...spots.ins, ...spots.outs]) { y0 = Math.min(y0, s.y - 30); y1 = Math.max(y1, s.y + 40); }
  for (const p of def.parts) { const b = partBox(file, p, look); y0 = Math.min(y0, b.y - 24); y1 = Math.max(y1, b.y + b.h + 30); x0 = Math.min(x0, b.x - 10); x1 = Math.max(x1, b.x + b.w + 20); }
  if (!Number.isFinite(y0)) y0 = 0;
  return { x: x0, y: Math.max(0, Math.min(y0, 20)), w: x1 - x0, h: Math.max(140, y1 - Math.max(0, Math.min(y0, 20))) };
}
