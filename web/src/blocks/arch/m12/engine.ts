// The logic engine for the living models of module 12, loaded with the model
// itself when a lesson mounts it, so the course chunk does not carry the
// simulator (the pattern of m06/formula.ts and m08/engine.ts, with the cycle
// simulator that runs Krokha-8).

import { h } from '../../../core/dom';
import type { Bi } from '../../../core/i18n';
import type { ExplainerReg, Mounted } from '../../../core/types';
import { mountScene, type Scene } from '../../deep/explainers/kit';
import type { Engine12 } from './machine';

/** A scene that computes with the engine, registered as an explainer: the engine is imported on mount. */
export function engineScene(meta: { id: string; title: Bi; summary: Bi; concepts?: string[] }, load: () => Promise<(eng: Engine12) => Scene<any>>): ExplainerReg {
  return {
    id: meta.id,
    title: meta.title,
    block: 'arch',
    summary: meta.summary,
    ...(meta.concepts ? { concepts: meta.concepts } : {}),
    mount(el, ctx): Mounted {
      let inner: Mounted | undefined;
      let gone = false;
      void Promise.all([import('../../../engine/logic/flatten'), import('../../../engine/logic/cycle'), load()]).then(([fl, cy, make]) => {
        if (!gone) inner = mountScene(make({ flatten: fl.flatten, CycleSim: cy.CycleSim }), el, ctx);
      }, (e: Error) => {
        // A failed chunk load is shown in place rather than left as an unhandled rejection (and is dropped once the page is gone).
        if (!gone && typeof document !== 'undefined') el.append(h('p.err', {}, e.message));
      });
      return { dispose() { gone = true; inner?.dispose(); }, describe: () => inner?.describe?.() ?? '' };
    },
  };
}
