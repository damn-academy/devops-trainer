// Structural Verilog of a circuit file (plan §9.1, «вывод структурного
// Verilog»; module 9). Every chip of the file that the main chip uses
// becomes a module, the used chips first and the main chip last; every wire
// group (net) becomes a `wire`, or keeps the name of the chip port it
// touches; every gate becomes an instance of a Verilog gate primitive
// (`and g1 (y, a, b);`), a chip part becomes an instance of its module with
// named ports, and the few parts Verilog has no primitive for (multiplexer,
// decoder, bus splitter and merger, constant, flip-flop, memory) become a
// continuous assignment or an `always` block. The text is deterministic: the
// same circuit always gives the same lines, and `lines` says which chip,
// port, net or part each line came from, so the editor can highlight a line
// when the learner selects a gate and the other way round.
//
// The syntax follows IEEE Std 1364-2005 (Verilog HDL). Indicators (LED, lamp,
// displays, the monitor) and the learner's switches are not hardware of the
// chip; they appear as comments.

import { partPorts } from './flatten';
import type { PortSpec } from './primitives';
import type { ChipDef, CircuitFile, Part } from './types';
import type { Library } from './chip';

export interface VerilogLine {
  text: string;
  chip: string;
  /** The part the line describes (an instance, an assignment), by its id inside `chip`. */
  part?: string;
  /** The port of the chip the line declares. */
  port?: string;
  /** The net the line declares. */
  net?: string;
}

export interface Verilog {
  text: string;
  lines: VerilogLine[];
  /** Module name of each chip id. */
  modules: Record<string, string>;
}

const KEYWORDS = new Set(('always and assign automatic begin buf bufif0 bufif1 case casex casez cell cmos config deassign default defparam design disable edge else end endcase endconfig endfunction endgenerate endmodule endprimitive endspecify endtable endtask event for force forever fork function generate genvar highz0 highz1 if ifnone incdir include initial inout input instance integer join large liblist library localparam macromodule medium module nand negedge nmos nor noshowcancelled not notif0 notif1 or output parameter pmos posedge primitive pull0 pull1 pulldown pullup pulsestyle_ondetect pulsestyle_onevent rcmos real realtime reg release repeat rnmos rpmos rtran rtranif0 rtranif1 scalared showcancelled signed small specify specparam strong0 strong1 supply0 supply1 table task time tran tranif0 tranif1 tri tri0 tri1 triand trior trireg unsigned use uwire vectored wait wand weak0 weak1 while wire wor xnor xor').split(' '));

/** A legal Verilog identifier for a name of the engine: other characters become `_`, a keyword gets a `_` at the end. */
export function ident(name: string): string {
  let s = name.replace(/[^A-Za-z0-9_$]/g, '_');
  if (!/^[A-Za-z_]/.test(s)) s = `n_${s}`;
  if (KEYWORDS.has(s)) s = `${s}_`;
  return s;
}

const range = (w: number) => (w > 1 ? `[${w - 1}:0] ` : '');
const lit = (w: number, v: number) => `${w}'d${v >>> 0}`;

/** Chips used by `id`, each after the chips it uses, `id` last. */
function chipOrder(file: CircuitFile, id: string, out: string[] = [], stack: string[] = []): string[] {
  if (out.includes(id) || stack.includes(id)) return out;
  const def = file.chips.find((c) => c.id === id);
  if (def) for (const p of def.parts) if (p.type.startsWith('chip:')) chipOrder(file, p.type.slice(5), out, [...stack, id]);
  out.push(id);
  return out;
}

interface NetGroup { eps: string[]; width: number; name: string }

/** The nets of one chip: groups of endpoints joined by wires, each with a Verilog name. */
function netsOf(file: CircuitFile, def: ChipDef, taken: Set<string>, lib?: Library): { of: Map<string, NetGroup>; list: NetGroup[]; ports: Map<string, PortSpec[]> } {
  const parent = new Map<string, string>();
  const width = new Map<string, number>();
  const find = (x: string): string => { let r = x; while (parent.get(r) !== r) r = parent.get(r)!; parent.set(x, r); return r; };
  const node = (x: string, w: number) => { if (!parent.has(x)) { parent.set(x, x); width.set(x, w); } };
  for (const p of [...def.inputs, ...def.outputs]) node(p.name, p.width ?? 1);
  const ports = new Map<string, PortSpec[]>();
  for (const p of def.parts) {
    let ps: PortSpec[] = [];
    try { ps = partPorts(file, p, { library: lib }); } catch { ps = []; }
    ports.set(p.id, ps);
    for (const s of ps) node(`${p.id}.${s.name}`, s.width);
  }
  for (const [a, b] of def.wires) { if (parent.has(a) && parent.has(b)) parent.set(find(b), find(a)); }
  const groups = new Map<string, NetGroup>();
  // Endpoints in a fixed order: ports, then parts in their order, pins in their order.
  const order = [...def.inputs, ...def.outputs].map((p) => p.name).concat(def.parts.flatMap((p) => (ports.get(p.id) ?? []).map((s) => `${p.id}.${s.name}`)));
  for (const e of order) {
    const r = find(e);
    const g = groups.get(r) ?? { eps: [], width: width.get(e) ?? 1, name: '' };
    g.eps.push(e);
    groups.set(r, g);
  }
  const portNames = new Set([...def.inputs, ...def.outputs].map((p) => p.name));
  const outPin = (e: string) => { const [pid, pin] = e.split('.'); return (ports.get(pid) ?? []).find((s) => s.name === pin)?.dir === 'out'; };
  for (const g of groups.values()) {
    // An input port names its net; an output port joined to it gets an assignment below.
    const port = g.eps.find((e) => def.inputs.some((p) => p.name === e)) ?? g.eps.find((e) => portNames.has(e));
    if (port) { g.name = ident(port); continue; }
    const base = ident(g.eps.find(outPin) ?? g.eps[0]);
    let n = base;
    for (let i = 2; taken.has(n); i++) n = `${base}_${i}`;
    taken.add(n);
    g.name = n;
  }
  const of = new Map<string, NetGroup>();
  for (const g of groups.values()) for (const e of g.eps) of.set(e, g);
  return { of, list: [...groups.values()], ports };
}

const GATES = new Set(['and', 'or', 'nand', 'nor', 'xor', 'xnor', 'not', 'buf']);
const OPS: Record<string, [string, boolean]> = { and: ['&', false], or: ['|', false], xor: ['^', false], nand: ['&', true], nor: ['|', true], xnor: ['^', true] };
const SHOWN = new Set(['led', 'lamp', 'seg7', 'hex', 'vga', 'switch', 'button', 'clock']);

/** Structural Verilog of `file`: a module per chip that the main chip uses. */
export function toVerilog(file: CircuitFile, opts: { library?: Library; main?: string } = {}): Verilog {
  const main = opts.main ?? file.main;
  const lines: VerilogLine[] = [];
  const modules: Record<string, string> = {};
  const ids = chipOrder(file, main);
  for (const id of ids) modules[id] = ident(id);
  for (const id of ids) {
    const def = file.chips.find((c) => c.id === id);
    const mod = modules[id];
    const L = (text: string, extra: Omit<VerilogLine, 'text' | 'chip'> = {}) => lines.push({ text, chip: id, ...extra });
    if (lines.length) L('');
    if (!def) { L(`// ${mod}: a chip of the course library, described by its model`); continue; }
    const taken = new Set<string>([...def.inputs, ...def.outputs].map((p) => ident(p.name)).concat(def.parts.map((p) => ident(p.id))));
    const { of, list, ports } = netsOf(file, def, taken, opts.library);
    const net = (e: string) => of.get(e)?.name ?? ident(e);
    L(`module ${mod} (`);
    const decl = [...def.inputs.map((p) => ['input ', p] as const), ...def.outputs.map((p) => ['output', p] as const)];
    decl.forEach(([dir, p], i) => L(`  ${dir} ${range(p.width ?? 1)}${ident(p.name)}${i < decl.length - 1 ? ',' : ''}`, { port: p.name }));
    L(');');
    const portNames = new Set([...def.inputs, ...def.outputs].map((p) => p.name));
    for (const g of list) {
      if (g.eps.some((e) => portNames.has(e))) continue;
      L(`  wire ${range(g.width)}${g.name};`, { net: g.name });
    }
    // A port joined straight to another port needs an assignment.
    for (const g of list) {
      const ps = g.eps.filter((e) => portNames.has(e));
      for (const o of ps.filter((e) => def.outputs.some((p) => p.name === e))) if (ident(o) !== g.name) L(`  assign ${ident(o)} = ${g.name};`, { port: o });
    }
    for (const p of def.parts) partLines(p, ports.get(p.id) ?? [], net, modules, L);
    L('endmodule');
  }
  return { text: lines.map((l) => l.text).join('\n'), lines, modules };
}

function partLines(p: Part, ps: PortSpec[], net: (e: string) => string, modules: Record<string, string>, L: (text: string, extra?: Omit<VerilogLine, 'text' | 'chip'>) => void) {
  const id = ident(p.id);
  const pin = (name: string) => net(`${p.id}.${name}`);
  const ins = ps.filter((s) => s.dir === 'in').map((s) => s.name);
  const w = ps.find((s) => s.dir === 'out')?.width ?? ps[0]?.width ?? 1;
  const P = { part: p.id };
  if (GATES.has(p.type)) {
    if (w === 1) { L(`  ${p.type} ${id} (${[pin('y'), ...ins.map(pin)].join(', ')});`, P); return; }
    if (p.type === 'not') { L(`  assign ${pin('y')} = ~${pin('a')};`, P); return; }
    if (p.type === 'buf') { L(`  assign ${pin('y')} = ${pin('a')};`, P); return; }
    const [op, neg] = OPS[p.type];
    const e = ins.map(pin).join(` ${op} `);
    L(`  assign ${pin('y')} = ${neg ? `~(${e})` : e};`, P);
    return;
  }
  if (p.type.startsWith('chip:')) {
    const mod = modules[p.type.slice(5)] ?? ident(p.type.slice(5));
    L(`  ${mod} ${id} (${ps.map((s) => `.${ident(s.name)}(${pin(s.name)})`).join(', ')});`, P);
    return;
  }
  switch (p.type) {
    case 'tri':
      if (w === 1) L(`  bufif1 ${id} (${pin('y')}, ${pin('a')}, ${pin('en')});`, P);
      else L(`  assign ${pin('y')} = ${pin('en')} ? ${pin('a')} : ${w}'bz;`, P);
      return;
    case 'mux': {
      const sw = ps.find((s) => s.name === 's')!.width;
      const d = ins.filter((n) => n.startsWith('d'));
      if (sw === 1) L(`  assign ${pin('y')} = ${pin('s')} ? ${pin('d1')} : ${pin('d0')};`, P);
      else L(`  assign ${pin('y')} = ${d.slice(0, -1).map((n, k) => `${pin('s')} == ${lit(sw, k)} ? ${pin(n)} : `).join('')}${pin(d[d.length - 1])};`, P);
      return;
    }
    case 'decoder': {
      const outs = ps.filter((s) => s.dir === 'out').map((s) => pin(s.name));
      const en = ins.includes('en');
      L(`  assign {${[...outs].reverse().join(', ')}} = ${en ? `${pin('en')} ? ` : ''}${outs.length}'b1 << ${pin('s')}${en ? ` : ${outs.length}'b0` : ''};`, P);
      return;
    }
    case 'split': {
      const outs = ps.filter((s) => s.dir === 'out').map((s) => pin(s.name));
      L(`  assign {${[...outs].reverse().join(', ')}} = ${pin('a')};`, P);
      return;
    }
    case 'merge':
      L(`  assign ${pin('y')} = {${[...ins].reverse().map(pin).join(', ')}};`, P);
      return;
    case 'const':
      L(`  assign ${pin('y')} = ${lit(w, Number(p.params?.value ?? 0))};`, P);
      return;
    case 'dff': case 'dlatch': {
      const r = `${id}_q`;
      L(`  reg ${range(w)}${r};`, P);
      const en = ins.includes('en') ? `if (${pin('en')}) ` : '';
      if (p.type === 'dff') L(`  always @(posedge ${pin('clk')}) ${ins.includes('rst') ? `if (${pin('rst')}) ${r} <= ${lit(w, 0)}; else ` : ''}${en}${r} <= ${pin('d')};`, P);
      else L(`  always @* if (${pin('e')}) ${r} = ${pin('d')};`, P);
      L(`  assign ${pin('q')} = ${r};`, P);
      return;
    }
    case 'rom': case 'ram': {
      const aw = ps.find((s) => s.name === 'a')!.width;
      const out = p.type === 'rom' ? 'd' : 'dout';
      L(`  reg ${range(w)}${id}_mem [0:${(1 << aw) - 1}];`, P);
      if (p.type === 'ram') L(`  always @(posedge ${pin('clk')}) if (${pin('we')}) ${id}_mem[${pin('a')}] <= ${pin('din')};`, P);
      L(`  assign ${pin(out)} = ${id}_mem[${pin('a')}];`, P);
      return;
    }
    case 'nmos': case 'pmos':
      L(`  ${p.type} ${id} (${pin('b')}, ${pin('a')}, ${pin('g')});`, P);
      return;
    case 'power': L(`  assign ${pin('y')} = 1'b1;`, P); return;
    case 'ground': L(`  assign ${pin('y')} = 1'b0;`, P); return;
    case 'pullup': L(`  pullup ${id} (${pin('y')});`, P); return;
    default:
      if (SHOWN.has(p.type)) L(`  // ${p.type} ${id}: ${ps.map((s) => `${s.name} = ${pin(s.name)}`).join(', ')}`, P);
      else L(`  // ${p.type} ${id}: not described in structural Verilog`, P);
  }
}

/** The line indexes that describe part `part` of chip `chip` (for the highlight). */
export function linesOfPart(v: Verilog, chip: string, part: string): number[] {
  return v.lines.flatMap((l, i) => (l.chip === chip && l.part === part ? [i] : []));
}
