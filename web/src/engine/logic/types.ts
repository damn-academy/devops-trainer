// The stored form of a circuit, `arch.circuit/v1`, and the shared types of the
// logic engine. A circuit file holds chips; a chip has named input and output
// ports with widths from 1 to 32 bits, parts (primitives of the engine, other
// chips of the file, chips of the course library) and wires between
// endpoints. An endpoint is `<part>.<port>` or the name of a port of the chip
// itself. Everything connected by wires is one net, and every endpoint of a
// net must have the same width: a bus changes width only through `split` and
// `merge` parts.

import type { Bi } from '../../core/i18n';

export const CIRCUIT_SCHEMA = 'arch.circuit/v1';

export interface PortDecl {
  name: string;
  /** 1–32 bits, default 1. */
  width?: number;
  /** Reversible mode: an input fed with a constant (an ancilla bit). */
  ancilla?: 0 | 1;
  /** Reversible mode: an output that carries no useful result. */
  garbage?: boolean;
}

export interface Part {
  id: string;
  /** A primitive kind (`and`, `dff`, `nmos`…) or `chip:<id>`. */
  type: string;
  /** Bus width of the part, default 1. */
  width?: number;
  /** Number of inputs of a gate (2–8), select bits of a mux or decoder. */
  inputs?: number;
  /** Delay in time units (event mode), default 1 or the lesson's default. */
  delay?: number;
  /** Kind-specific parameters (`value`, `parts`, `data`, `half`, `en`, `rst`…). */
  params?: Record<string, unknown>;
  /** Position and label for the editor; the engine ignores them. */
  x?: number;
  y?: number;
  label?: string;
}

export type Wire = [string, string];

export interface ChipDef {
  id: string;
  name?: Bi;
  inputs: PortDecl[];
  outputs: PortDecl[];
  parts: Part[];
  wires: Wire[];
}

export interface CircuitFile {
  schema: typeof CIRCUIT_SCHEMA;
  /** The chip that is simulated. */
  main: string;
  chips: ChipDef[];
  /** Verified marks: chip id → structural hash at the time the spec passed. */
  verified?: Record<string, string>;
}

/** The four values of one bit. */
export type Bit4 = 0 | 1 | 'X' | 'Z';

/**
 * A value of up to 32 bits as two masks: `d` has a 1 where the bit is
 * defined (then `v` is its value); where `d` is 0, `v` = 1 means X (unknown
 * or conflict) and `v` = 0 means Z (nobody drives the wire).
 */
export interface Val {
  v: number;
  d: number;
}

export type Mode = 'event' | 'cycle' | 'switch';

export interface EngineError {
  code: string;
  /** What happened, a full sentence for the learner. */
  message: Bi;
  /** Parts to highlight, by hierarchical path (`alu/add3/g1`). */
  parts?: string[];
  nets?: string[];
}

export class LogicError extends Error {
  constructor(public readonly info: EngineError) {
    super(info.message.en);
  }
}
