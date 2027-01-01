// Elaboration: a hierarchical circuit becomes a flat list of cells and nets.
// Sub-chips are expanded into their parts, except chips that run as
// behavioural models (verified chips and chips of the course library). Every
// endpoint joined by wires, directly or through the ports of sub-chips, is
// one net; widths are checked on every junction.

import type { Bi } from '../../core/i18n';
import { portWidth, type ChipModel, type Library } from './chip';
import { PRIMS, type PortSpec } from './primitives';
import { LogicError, type ChipDef, type CircuitFile, type Part } from './types';

export interface Cell {
  type: string;
  /** Hierarchical path of the part: `alu/add3/g1`. */
  path: string;
  part: Part;
  ports: PortSpec[];
  /** Net of each port, in the order of `ports`. */
  nets: number[];
  delay: number;
  model?: ChipModel;
}

export interface NetInfo {
  width: number;
  name: string;
}

export interface TopPort {
  name: string;
  width: number;
  net: number;
}

export interface Netlist {
  chip: string;
  nets: NetInfo[];
  cells: Cell[];
  inputs: TopPort[];
  outputs: TopPort[];
  /** Net of every endpoint: `g1.y`, `alu/add3/g1.a`, `alu/x` (a port of sub-chip alu). */
  where: Map<string, number>;
}

export interface FlattenOptions {
  library?: Library;
  /** The behavioural model to use for a chip instead of its circuit, if any. */
  behavioural?: (id: string) => ChipModel | undefined;
  /** Default delays by primitive kind (`{ xor: 2 }`). */
  delays?: Record<string, number>;
}

const fail = (code: string, ru: string, en: string, parts?: string[]): never => {
  throw new LogicError({ code, message: { ru, en }, parts });
};

export function findChip(file: CircuitFile, id: string, lib?: Library): { def?: ChipDef; model?: ChipModel; name?: Bi } | undefined {
  const def = file.chips.find((c) => c.id === id);
  if (def) return { def, name: def.name };
  const e = lib?.get(id);
  return e ? { def: e.def, model: e.builtin ? e.model : undefined, name: e.name } : undefined;
}

/** Ports of a part (primitive or chip), in a fixed order. */
export function partPorts(file: CircuitFile, part: Part, opts: FlattenOptions = {}): PortSpec[] {
  if (part.type.startsWith('chip:')) {
    const id = part.type.slice(5);
    const c = findChip(file, id, opts.library);
    const decl = c?.def ?? c?.model ?? opts.library?.get(id)?.model;
    if (!decl) fail('unknown-chip', `Микросхема ${id} не найдена ни среди ваших, ни в библиотеке курса.`, `Chip ${id} is not among your chips or in the course library.`, [part.id]);
    return [
      ...decl!.inputs.map((p) => ({ name: p.name, width: portWidth(p), dir: 'in' as const })),
      ...decl!.outputs.map((p) => ({ name: p.name, width: portWidth(p), dir: 'out' as const })),
    ];
  }
  const info = PRIMS[part.type];
  if (!info) fail('unknown-part', `Элемент ${part.id} имеет неизвестный тип ${part.type}.`, `Part ${part.id} has an unknown type ${part.type}.`, [part.id]);
  return info.ports(part);
}

class UF {
  parent: number[] = [];
  width: number[] = [];
  key: string[] = [];
  ids = new Map<string, number>();
  node(key: string, width: number): number {
    let i = this.ids.get(key);
    if (i === undefined) {
      i = this.parent.length;
      this.ids.set(key, i);
      this.parent.push(i);
      this.width.push(width);
      this.key.push(key);
    }
    return i;
  }
  find(i: number): number {
    while (this.parent[i] !== i) {
      this.parent[i] = this.parent[this.parent[i]];
      i = this.parent[i];
    }
    return i;
  }
  union(a: number, b: number) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra === rb) return;
    if (this.width[ra] !== this.width[rb]) {
      const ka = this.key[a];
      const kb = this.key[b];
      fail(
        'width',
        `Провод соединяет ${ka} шириной ${this.width[ra]} бит с ${kb} шириной ${this.width[rb]} бит. Ширины должны совпадать; чтобы взять часть шины, поставьте разветвитель.`,
        `A wire joins ${ka}, ${this.width[ra]} bits wide, with ${kb}, ${this.width[rb]} bits wide. The widths must match; use a bus splitter to take part of a bus.`,
        [ka.split('.')[0], kb.split('.')[0]],
      );
    }
    this.parent[rb] = ra;
  }
}

export function flatten(file: CircuitFile, opts: FlattenOptions = {}, chipId = file.main): Netlist {
  const uf = new UF();
  const pending: { type: string; path: string; part: Part; ports: PortSpec[]; keys: number[]; model?: ChipModel }[] = [];

  const expand = (def: ChipDef, prefix: string, stack: string[]) => {
    if (stack.includes(def.id)) fail('recursion', `Микросхема ${def.id} содержит саму себя.`, `Chip ${def.id} contains itself.`);
    for (const p of [...def.inputs, ...def.outputs]) uf.node(prefix + p.name, portWidth(p));
    const ports = new Map<string, PortSpec[]>();
    const seen = new Set<string>();
    for (const part of def.parts) {
      if (seen.has(part.id)) fail('dup-part', `В микросхеме ${def.id} два элемента с именем ${part.id}.`, `Chip ${def.id} has two parts named ${part.id}.`, [prefix + part.id]);
      seen.add(part.id);
      const ps = partPorts(file, part, opts);
      ports.set(part.id, ps);
      const keys = ps.map((s) => uf.node(`${prefix}${part.id}.${s.name}`, s.width));
      const path = prefix + part.id;
      if (part.type.startsWith('chip:')) {
        const id = part.type.slice(5);
        const found = findChip(file, id, opts.library);
        const model = opts.behavioural?.(id) ?? found?.model;
        if (model) {
          pending.push({ type: part.type, path, part, ports: ps, keys, model });
        } else if (found?.def) {
          expand(found.def, path + '/', [...stack, def.id]);
          ps.forEach((s, k) => uf.union(keys[k], uf.node(`${path}/${s.name}`, s.width)));
        } else {
          fail('no-circuit', `У микросхемы ${id} нет ни схемы, ни модели поведения.`, `Chip ${id} has neither a circuit nor a behavioural model.`, [path]);
        }
      } else {
        pending.push({ type: part.type, path, part, ports: ps, keys });
      }
    }
    const endpoint = (e: string): number => {
      const dot = e.indexOf('.');
      if (dot < 0) {
        const id = uf.ids.get(prefix + e);
        if (id === undefined || ![...def.inputs, ...def.outputs].some((p) => p.name === e)) {
          fail('bad-endpoint', `У микросхемы ${def.id} нет порта ${e}.`, `Chip ${def.id} has no port ${e}.`);
        }
        return id!;
      }
      const part = e.slice(0, dot);
      const port = e.slice(dot + 1);
      const ps = ports.get(part);
      if (!ps) fail('bad-endpoint', `Провод ведёт к элементу ${part}, которого нет в микросхеме ${def.id}.`, `A wire leads to part ${part}, which chip ${def.id} does not have.`);
      if (!ps!.some((s) => s.name === port)) {
        fail('bad-endpoint', `У элемента ${part} нет вывода ${port}; есть ${ps!.map((s) => s.name).join(', ')}.`, `Part ${part} has no pin ${port}; it has ${ps!.map((s) => s.name).join(', ')}.`, [prefix + part]);
      }
      return uf.ids.get(`${prefix}${part}.${port}`)!;
    };
    for (const [a, b] of def.wires) uf.union(endpoint(a), endpoint(b));
  };

  const top = findChip(file, chipId, opts.library);
  if (!top?.def) fail('no-main', `В файле нет микросхемы ${chipId}.`, `The file has no chip ${chipId}.`);
  expand(top!.def!, '', []);

  // Nets: one per root.
  const netOf = new Map<number, number>();
  const nets: NetInfo[] = [];
  const net = (node: number): number => {
    const r = uf.find(node);
    let id = netOf.get(r);
    if (id === undefined) {
      id = nets.length;
      netOf.set(r, id);
      nets.push({ width: uf.width[r], name: uf.key[node] });
    }
    return id;
  };
  const def = top!.def!;
  const inputs = def.inputs.map((p) => ({ name: p.name, width: portWidth(p), net: net(uf.ids.get(p.name)!) }));
  const outputs = def.outputs.map((p) => ({ name: p.name, width: portWidth(p), net: net(uf.ids.get(p.name)!) }));
  for (const p of [...inputs, ...outputs]) nets[p.net].name = p.name;
  const cells: Cell[] = pending.map((c) => {
    const info = PRIMS[c.type];
    const delay = c.part.delay ?? opts.delays?.[c.type] ?? info?.delay ?? 1;
    return { type: c.type, path: c.path, part: c.part, ports: c.ports, nets: c.keys.map(net), delay: Math.max(0, Math.floor(delay)), model: c.model };
  });
  const where = new Map<string, number>();
  for (const [k, i] of uf.ids) where.set(k, net(i));
  return { chip: chipId, nets, cells, inputs, outputs, where };
}
