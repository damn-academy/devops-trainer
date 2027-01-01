// Small helpers to write circuits in code (reference circuits, demos,
// tests): ports as `a` or `a:8`, wires as `from to` pairs.

import { CIRCUIT_SCHEMA, type ChipDef, type CircuitFile, type Part, type PortDecl, type Wire } from './types';

export function ports(list: string[]): PortDecl[] {
  return list.map((s) => {
    const [name, w] = s.split(':');
    return w ? { name, width: Number(w) } : { name };
  });
}

/** `chipDef('ha', ['a', 'b'], ['s', 'c'], parts, 'a x.a; b x.b; x.y s')`. */
export function chipDef(id: string, inputs: string[], outputs: string[], parts: Part[], wires: string | Wire[]): ChipDef {
  const ws: Wire[] = typeof wires === 'string'
    ? wires.split(/[;\n]/).map((x) => x.trim()).filter(Boolean).map((x) => { const [a, b] = x.split(/\s+/); return [a, b] as Wire; })
    : wires;
  return { id, inputs: ports(inputs), outputs: ports(outputs), parts, wires: ws };
}

export function circuit(main: string, ...chips: ChipDef[]): CircuitFile {
  return { schema: CIRCUIT_SCHEMA, main, chips };
}

/** A part: `part('g1', 'and', { inputs: 3 })`. */
export function part(id: string, type: string, extra: Omit<Part, 'id' | 'type'> = {}): Part {
  return { id, type, ...extra };
}
