// The learner's library: verified chips and bit slices. A chip is verified
// when it passed its spec; the mark stores a hash of the chip's structure
// (and of every chip inside it), so any change to the chip or to a chip it
// uses removes the mark, and the chip runs from its gates again until it
// passes. Only a verified chip may run as its behavioural model.

import { hash32 } from '../code/rng';
import { portWidth, type ChipModel, type Library } from './chip';
import { findChip } from './flatten';
import { checkChip, type CheckOptions, type CheckResult, type ChipSpec } from './spec';
import { LogicError, type ChipDef, type CircuitFile, type Part, type PortDecl } from './types';
import { maskOf } from './values';
import { bi } from './sim';

/** A hash of the structure of a chip and of the chips it uses (positions and labels ignored). */
export function structuralHash(file: CircuitFile, id: string, lib?: Library, seen: string[] = []): string {
  if (seen.includes(id)) return 'loop';
  const found = findChip(file, id, lib);
  if (!found?.def) return found?.model || lib?.get(id)?.model ? `builtin:${id}` : `missing:${id}`;
  const d = found.def;
  const parts = [...d.parts].sort((a, b) => (a.id < b.id ? -1 : 1)).map((p) => {
    const base = { id: p.id, type: p.type, width: p.width ?? 1, inputs: p.inputs, delay: p.delay, params: p.params };
    return p.type.startsWith('chip:') ? { ...base, sub: structuralHash(file, p.type.slice(5), lib, [...seen, id]) } : base;
  });
  const wires = d.wires.map(([a, b]) => (a < b ? `${a}|${b}` : `${b}|${a}`)).sort();
  const text = JSON.stringify({ i: d.inputs.map((p) => [p.name, portWidth(p)]), o: d.outputs.map((p) => [p.name, portWidth(p)]), parts, wires });
  return hash32(text).toString(16).padStart(8, '0') + hash32(text + '#').toString(16).padStart(8, '0');
}

export function isVerified(file: CircuitFile, id: string, lib?: Library): boolean {
  const mark = file.verified?.[id];
  return !!mark && mark === structuralHash(file, id, lib);
}

/** Removes the marks of chips that changed since they passed; returns their ids. */
export function refreshMarks(file: CircuitFile, lib?: Library): string[] {
  const gone: string[] = [];
  for (const id of Object.keys(file.verified ?? {})) {
    if (!isVerified(file, id, lib)) { delete file.verified![id]; gone.push(id); }
  }
  return gone;
}

/**
 * Checks a chip against its spec and marks it verified if it passes. The
 * check itself runs the chip's own gates (chips inside it may run as models
 * if they are verified).
 */
export function promote(file: CircuitFile, id: string, spec: ChipSpec, specs: Map<string, ChipSpec>, opts: CheckOptions = {}): CheckResult {
  const r = checkChip(file, id, spec, { ...opts, behavioural: behaviouralResolver(file, specs, opts.library, id) });
  if (r.pass) file.verified = { ...(file.verified ?? {}), [id]: structuralHash(file, id, opts.library) };
  else if (file.verified?.[id]) delete file.verified[id];
  return r;
}

/**
 * The resolver `flatten` uses to run verified chips as their models.
 * `gates: true` is the «run my gates» switch: everything runs from gates.
 */
export function behaviouralResolver(file: CircuitFile, specs: Map<string, ChipSpec>, lib?: Library, except?: string, gates = false): (id: string) => ChipModel | undefined {
  if (gates) return () => undefined;
  return (id) => (id !== except && specs.has(id) && isVerified(file, id, lib) ? specs.get(id) : undefined);
}

/** Lane ports of a slice: those of the slice width that are neither carries nor shared. */
function lanes(ports: PortDecl[], s: NonNullable<ChipSpec['slice']>): PortDecl[] {
  return ports.filter((p) => p.name !== s.carryIn && p.name !== s.carryOut && !(s.shared ?? []).includes(p.name) && portWidth(p) === s.bits);
}

/**
 * Replicates a slice (1 or 4 bits with a declared carry) to `width` bits:
 * lane ports are split and merged, shared inputs go to every slice, the
 * carry ripples from slice 0 upwards, other outputs come from the top slice.
 * Returns the new chip and its own spec.
 */
export function replicate(id: string, spec: ChipSpec, width: number, newId = `${id}${width}`): { def: ChipDef; spec: ChipSpec } {
  const s = spec.slice;
  if (!s) throw new LogicError({ code: 'no-slice', message: bi(`Спецификация ${spec.id} не разрешает размножать микросхему.`, `Spec ${spec.id} does not allow replicating the chip.`) });
  if (width % s.bits !== 0 || width > 32 || (s.widths && !s.widths.includes(width))) {
    throw new LogicError({ code: 'slice-width', message: bi(`Микросхему ${id} нельзя размножить до ${width} бит.`, `Chip ${id} cannot be replicated to ${width} bits.`) });
  }
  const k = width / s.bits;
  const laneIn = lanes(spec.inputs, s);
  const laneOut = lanes(spec.outputs, s);
  const parts: Part[] = [];
  const wires: [string, string][] = [];
  const widen = (p: PortDecl): PortDecl => (laneIn.includes(p) || laneOut.includes(p) ? { name: p.name, width } : { name: p.name, width: portWidth(p) });
  for (let i = 0; i < k; i++) parts.push({ id: `s${i}`, type: `chip:${id}` });
  for (const p of laneIn) {
    parts.push({ id: `split_${p.name}`, type: 'split', params: { parts: Array(k).fill(s.bits) } });
    wires.push([p.name, `split_${p.name}.a`]);
    for (let i = 0; i < k; i++) wires.push([`split_${p.name}.y${i}`, `s${i}.${p.name}`]);
  }
  for (const p of laneOut) {
    parts.push({ id: `merge_${p.name}`, type: 'merge', params: { parts: Array(k).fill(s.bits) } });
    wires.push([`merge_${p.name}.y`, p.name]);
    for (let i = 0; i < k; i++) wires.push([`s${i}.${p.name}`, `merge_${p.name}.a${i}`]);
  }
  for (const name of s.shared ?? []) for (let i = 0; i < k; i++) wires.push([name, `s${i}.${name}`]);
  wires.push([s.carryIn, `s0.${s.carryIn}`]);
  for (let i = 1; i < k; i++) wires.push([`s${i - 1}.${s.carryOut}`, `s${i}.${s.carryIn}`]);
  wires.push([`s${k - 1}.${s.carryOut}`, s.carryOut]);
  for (const p of spec.outputs) if (!laneOut.includes(p) && p.name !== s.carryOut) wires.push([`s${k - 1}.${p.name}`, p.name]);
  const def: ChipDef = { id: newId, inputs: spec.inputs.map(widen), outputs: spec.outputs.map(widen), parts, wires };
  return { def, spec: replicateSpec(spec, width, newId) };
}

/** The spec of a replicated slice: the slice model chained `width / bits` times. */
export function replicateSpec(spec: ChipSpec, width: number, id = `${spec.id}${width}`): ChipSpec {
  const s = spec.slice!;
  const k = width / s.bits;
  const laneIn = lanes(spec.inputs, s);
  const laneOut = lanes(spec.outputs, s);
  const inIdx = spec.inputs.map((p) => p.name);
  const outIdx = spec.outputs.map((p) => p.name);
  const ci = inIdx.indexOf(s.carryIn);
  const co = outIdx.indexOf(s.carryOut);
  const nIn = spec.inputs.length;
  const nOut = spec.outputs.length;
  const si = new Uint32Array(nIn);
  const so = new Uint32Array(nOut);
  const st = new Uint32Array(1);
  const bm = maskOf(s.bits);
  const isLaneIn = Uint8Array.from(spec.inputs, (p) => (laneIn.includes(p) ? 1 : 0));
  const isLaneOut = Uint8Array.from(spec.outputs, (p) => (laneOut.includes(p) ? 1 : 0));
  const widen = (p: PortDecl): PortDecl => (laneIn.includes(p) || laneOut.includes(p) ? { name: p.name, width } : { ...p });
  const inner = spec.comb;
  return {
    id,
    name: spec.name,
    inputs: spec.inputs.map(widen),
    outputs: spec.outputs.map(widen),
    transistors: spec.transistors !== undefined ? spec.transistors * k : undefined,
    comb(i, o) {
      for (let n = 0; n < nOut; n++) o[n] = 0;
      let carry = i[ci];
      for (let j = 0; j < k; j++) {
        const sh = j * s.bits;
        for (let n = 0; n < nIn; n++) si[n] = isLaneIn[n] ? (i[n] >>> sh) & bm : i[n];
        si[ci] = carry;
        inner(si, so, st);
        for (let n = 0; n < nOut; n++) {
          if (isLaneOut[n]) o[n] = (o[n] | ((so[n] & bm) << sh)) >>> 0;
          else if (n !== co) o[n] = so[n];
        }
        carry = so[co];
      }
      o[co] = carry;
    },
    tests: { random: 128 },
    constraints: spec.constraints ? { noBusConflicts: spec.constraints.noBusConflicts } : undefined,
  };
}

// ── the learner's chip library ──
//
// A chip that passed a spec with `library` is kept as a small circuit file of
// its own: the chip renamed to its library name (`XOR`), every chip it uses,
// and the verified marks. A later editor merges these files into its circuit,
// so the learner's chip is a part like any other; its mark still holds only
// while its structure is the one that passed.

/** Ids of the chips a chip uses, directly or through other chips of the file. */
function usedChips(file: CircuitFile, id: string, seen = new Set<string>()): Set<string> {
  const def = file.chips.find((c) => c.id === id);
  for (const p of def?.parts ?? []) {
    if (!p.type.startsWith('chip:')) continue;
    const sub = p.type.slice(5);
    if (seen.has(sub)) continue;
    seen.add(sub);
    usedChips(file, sub, seen);
  }
  return seen;
}

/**
 * The library file of chip `id` of `file` that has just passed: the chip
 * renamed to `name` (and titled `label`), the chips it uses, and verified
 * marks for the chip and for those of its chips that were verified.
 */
export function libraryFile(file: CircuitFile, id: string, name: string, label?: ChipDef['name'], lib?: Library): CircuitFile {
  const main = file.chips.find((c) => c.id === id);
  if (!main) throw new LogicError({ code: 'no-chip', message: bi(`Микросхемы ${id} нет в файле.`, `Chip ${id} is not in the file.`) });
  const deps = [...usedChips(file, id)].filter((d) => d !== name).map((d) => file.chips.find((c) => c.id === d)).filter((c): c is ChipDef => !!c);
  const out: CircuitFile = { schema: file.schema, main: name, chips: [{ ...structuredClone(main), id: name, ...(label ? { name: label } : {}) }, ...structuredClone(deps)] };
  const verified: Record<string, string> = {};
  for (const d of deps) if (isVerified(file, d.id, lib)) verified[d.id] = file.verified![d.id];
  verified[name] = structuralHash(out, name, lib);
  out.verified = verified;
  return out;
}

/**
 * The circuit with the chips of the learner's library merged in: every chip
 * a library file holds, except the circuit's own main chip, with its verified
 * mark. A chip that is the main chip of its own library file wins over the
 * copy another file carries, so a rebuilt chip replaces the old one.
 */
export function mergeLibrary(file: CircuitFile, libs: CircuitFile[]): CircuitFile {
  const out = structuredClone(file);
  const own = new Map(libs.map((l) => [l.main, l]));
  const pick = new Map<string, { def: ChipDef; mark?: string }>();
  for (const l of libs) {
    for (const c of l.chips) {
      if (c.id === out.main) continue;
      const home = own.get(c.id);
      if (home && home !== l) continue;
      if (!home && pick.has(c.id)) continue;
      pick.set(c.id, { def: c, mark: l.verified?.[c.id] });
    }
  }
  for (const [id, { def, mark }] of pick) {
    out.chips = [...out.chips.filter((c) => c.id !== id), structuredClone(def)];
    if (mark) out.verified = { ...(out.verified ?? {}), [id]: mark };
  }
  refreshMarks(out);
  return out;
}

/** The library name of a slice replicated to `width` bits: `ALU1` → `ALU1x32`. */
export const replicaId = (chip: string, width: number): string => `${chip}x${width}`;

/** The specs a library slice answers to under its replica names (`library.replicate`). */
export function replicaSpecs(spec: ChipSpec): ChipSpec[] {
  const lib = spec.library;
  if (!lib?.replicate || !spec.slice) return [];
  return lib.replicate.map((w) => replicateSpec(spec, w, replicaId(lib.chip, w)));
}

/**
 * The library file of a verified slice replicated to `width` bits: the
 * replica chip on top of the slice's own library file (the slice and the
 * chips it uses, with their verified marks), marked verified itself, since
 * it is only wiring around the verified slice.
 */
export function replicaLibraryFile(slice: CircuitFile, spec: ChipSpec, width: number, lib?: Library): CircuitFile {
  const id = replicaId(slice.main, width);
  const { def } = replicate(slice.main, spec, width, id);
  const label = spec.library?.label ?? spec.name ?? bi(id, id);
  const n10 = width % 10, n100 = width % 100;
  const word = n10 === 1 && n100 !== 11 ? 'разряд' : n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14) ? 'разряда' : 'разрядов';
  const named: ChipDef = { ...def, name: bi(`${label.ru}, ${width} ${word}`, `${label.en}, ${width} bits`) };
  const out: CircuitFile = { schema: slice.schema, main: id, chips: [named, ...structuredClone(slice.chips)], verified: { ...(slice.verified ?? {}) } };
  out.verified![id] = structuralHash(out, id, lib);
  return out;
}
