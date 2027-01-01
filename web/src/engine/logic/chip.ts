// Behavioural models of chips and the course library. A model computes the
// outputs of a chip from its inputs and state on plain 32-bit words, without
// allocating, so a verified chip inside a processor costs one call per
// cycle. Inputs and outputs are in the order the model declares them (the
// clock input included); state is a word array of `state` words.

import type { Bi } from '../../core/i18n';
import type { ChipDef, PortDecl } from './types';

export interface ChipModel {
  inputs: PortDecl[];
  outputs: PortDecl[];
  /** The clock input of a sequential chip; `tick` runs on its rising edge. */
  clock?: string;
  /** Words of state, default 0. */
  state?: number;
  /**
   * Inputs with a combinational path to the outputs. Default: every input of
   * a combinational chip, none of a sequential one (outputs from state only).
   */
  through?: string[];
  /** Outputs from the inputs and the state. */
  comb(i: Uint32Array, o: Uint32Array, s: Uint32Array): void;
  /** On the rising edge of the clock: the new state from the inputs before the edge. */
  tick?(i: Uint32Array, s: Uint32Array): void;
  /** Initial state (default all zeros). */
  init?(s: Uint32Array): void;
}

/** A chip the engine knows: the learner's circuit, a behavioural model, or both. */
export interface LibEntry {
  id: string;
  name?: Bi;
  def?: ChipDef;
  model?: ChipModel;
  /** A chip of the course library: it has no circuit and is always behavioural. */
  builtin?: boolean;
}

export interface Library {
  get(id: string): LibEntry | undefined;
}

export function mapLibrary(entries: LibEntry[]): Library & { add(e: LibEntry): void; entries(): LibEntry[] } {
  const m = new Map(entries.map((e) => [e.id, e]));
  return { get: (id) => m.get(id), add: (e) => void m.set(e.id, e), entries: () => [...m.values()] };
}

export const EMPTY_LIBRARY: Library = { get: () => undefined };

export const portWidth = (p: PortDecl): number => Math.max(1, Math.min(32, p.width ?? 1));
