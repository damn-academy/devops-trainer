// The bridge of module 9 to the logic engine. The living models never
// compute a circuit themselves: the Verilog text comes from the engine's
// `toVerilog`, the values on the wires from its event simulator, the tables
// of the FPGA from `mapToLuts` and their places from `place`. The engine is
// loaded when a model opens (`lazyM09Scene`), so the course chunk does not
// carry it.

import type { Bi } from '../../../core/i18n';
import type { ExplainerReg, Mounted } from '../../../core/types';
import { chipDef, circuit, part } from '../../../engine/logic/build';
import type { EventSim as EventSimT } from '../../../engine/logic/event';
import type { flatten as flattenT } from '../../../engine/logic/flatten';
import type * as Fpga from '../../../engine/logic/fpga';
import type { toVerilog as toVerilogT } from '../../../engine/logic/verilog';
import type { CircuitFile } from '../../../engine/logic/types';
import { mountScene, type Scene } from '../../deep/explainers/kit';

export interface M09Engine {
  flatten: typeof flattenT;
  EventSim: typeof EventSimT;
  toVerilog: typeof toVerilogT;
  mapToLuts: typeof Fpga.mapToLuts;
  place: typeof Fpga.place;
  moveLut: typeof Fpga.moveLut;
}

/** The full adder of the lessons: two XOR, two AND and one OR gate (the same circuit as the engine's reference). */
export const FA: CircuitFile = circuit('fa', chipDef('fa', ['a', 'b', 'cin'], ['s', 'cout'],
  [part('x1', 'xor'), part('x2', 'xor'), part('a1', 'and'), part('a2', 'and'), part('o1', 'or')],
  'a x1.a; b x1.b; x1.y x2.a; cin x2.b; x2.y s; a a1.a; b a1.b; x1.y a2.a; cin a2.b; a1.y o1.a; a2.y o1.b; o1.y cout'));

/** Two full adders in a row: a two-bit adder with a carry in (a1 a0 + b1 b0 + cin). */
export const ADD2C: CircuitFile = circuit('add2c',
  FA.chips[0],
  chipDef('add2c', ['a0', 'b0', 'a1', 'b1', 'cin'], ['s0', 's1', 'cout'],
    [part('fa0', 'chip:fa'), part('fa1', 'chip:fa')],
    'a0 fa0.a; b0 fa0.b; cin fa0.cin; fa0.s s0; fa0.cout fa1.cin; a1 fa1.a; b1 fa1.b; fa1.s s1; fa1.cout cout'));

/** Four full adders in a row: a four-bit ripple-carry adder. */
export const ADD4C: CircuitFile = circuit('add4c',
  FA.chips[0],
  chipDef('add4c', ['a0', 'b0', 'a1', 'b1', 'a2', 'b2', 'a3', 'b3', 'cin'], ['s0', 's1', 's2', 's3', 'cout'],
    [0, 1, 2, 3].map((k) => part(`fa${k}`, 'chip:fa')),
    [0, 1, 2, 3].map((k) => `a${k} fa${k}.a; b${k} fa${k}.b; fa${k}.s s${k}; ${k === 0 ? 'cin' : `fa${k - 1}.cout`} fa${k}.cin`).join('; ') + '; fa3.cout cout'));

/** A scene whose run needs the engine, registered as an explainer: the engine is imported when the model mounts. */
export function lazyM09Scene(meta: { id: string; title: Bi; summary: Bi; concepts?: string[] }, make: (eng: M09Engine) => Scene<any>): ExplainerReg {
  return {
    id: meta.id,
    title: meta.title,
    block: 'arch',
    summary: meta.summary,
    ...(meta.concepts ? { concepts: meta.concepts } : {}),
    mount(el, ctx): Mounted {
      let inner: Mounted | undefined;
      let gone = false;
      void Promise.all([import('../../../engine/logic/flatten'), import('../../../engine/logic/event'), import('../../../engine/logic/verilog'), import('../../../engine/logic/fpga')]).then(([fl, ev, vl, fp]) => {
        if (!gone) inner = mountScene(make({ flatten: fl.flatten, EventSim: ev.EventSim, toVerilog: vl.toVerilog, mapToLuts: fp.mapToLuts, place: fp.place, moveLut: fp.moveLut }), el, ctx);
      });
      return { dispose() { gone = true; inner?.dispose(); }, describe: () => inner?.describe?.() ?? '' };
    },
  };
}

/** Values of the named nets after setting the inputs and letting the circuit settle. */
export function settle(eng: M09Engine, file: CircuitFile, inputs: Record<string, number>, names: string[]): Record<string, number> {
  const sim = new eng.EventSim(eng.flatten(file));
  for (const [k, v] of Object.entries(inputs)) sim.set(k, v);
  sim.settle();
  return Object.fromEntries(names.map((n) => [n, sim.get(n).v & 1]));
}

/** `fmt` whose values may themselves be bilingual: each language gets its own text of a value. */
export function fmtBi(b: Bi, vars: Record<string, string | number | Bi>): Bi {
  const pick = (lang: 'ru' | 'en') => Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, typeof v === 'object' ? v[lang] : v]));
  const ru = pick('ru'), en = pick('en');
  const fill = (s: string, vs: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k) => (k in vs ? String(vs[k]) : m));
  return { ru: fill(b.ru, ru), en: fill(b.en, en) };
}
