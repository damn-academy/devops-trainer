// The bridge from the living models of module 10 to the rvlab engine. A model
// never imitates the processor: it assembles its program with the course
// assembler, runs it on the rvlab machine and draws what the machine did.
// The engine is loaded on first use (`lazyRvScene`), so the course chunk does
// not carry it until a model of this module opens.

import type { Bi } from '../../../core/i18n';
import type { ExplainerReg, Mounted } from '../../../core/types';
import { mountScene, type Scene } from '../../deep/explainers/kit';

export type RvEngine = Pick<typeof import('../../../engine/rvlab'), 'Machine' | 'assemble' | 'loadProgram' | 'disasm'>;

/** Loads the engine once for every model of the module. */
let loading: Promise<RvEngine> | undefined;
export const loadRv = (): Promise<RvEngine> => (loading ??= import('../../../engine/rvlab'));

/** An explainer whose scene is built once the engine is loaded. */
export function lazyRvScene(meta: { id: string; title: Bi; summary: Bi; concepts?: string[] }, make: (rv: RvEngine) => Scene<any>): ExplainerReg {
  return {
    id: meta.id,
    title: meta.title,
    block: 'arch',
    summary: meta.summary,
    ...(meta.concepts ? { concepts: meta.concepts } : {}),
    mount(el, ctx): Mounted {
      let inner: Mounted | undefined;
      let gone = false;
      void loadRv().then((rv) => {
        if (!gone) inner = mountScene(make(rv), el, ctx);
      }, (e: Error) => {
        // A failed chunk load is shown in place rather than left as an unhandled rejection (and is dropped once the page is gone).
        loading = undefined;
        if (!gone && typeof document !== 'undefined') el.append(Object.assign(document.createElement('p'), { className: 'err', textContent: e.message }));
      });
      return { dispose() { gone = true; inner?.dispose(); }, describe: () => inner?.describe?.() ?? '' };
    },
  };
}

/** A word as eight hex digits. */
export const hex8 = (v: number) => (v >>> 0).toString(16).padStart(8, '0');

/** The ABI names of the registers x0–x31 (psABI, riscv-cc.adoc). */
export const REG = ['zero', 'ra', 'sp', 'gp', 'tp', 't0', 't1', 't2', 's0', 's1', 'a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 't3', 't4', 't5', 't6'];
