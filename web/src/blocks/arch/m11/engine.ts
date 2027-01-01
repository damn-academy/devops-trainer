// The logic engine for the living models of module 11, loaded with the
// model when a lesson mounts it, so the course chunk does not carry the
// simulators (the pattern of m08/engine.ts, with the cycle simulator for the
// processor and the event simulator for the delays).

import type { Bi } from '../../../core/i18n';
import type { ExplainerReg, Mounted } from '../../../core/types';
import type { CycleSim as CycleSimT } from '../../../engine/logic/cycle';
import type { EventSim as EventSimT } from '../../../engine/logic/event';
import type { flatten as flattenT } from '../../../engine/logic/flatten';
import { mountScene, type Scene } from '../../deep/explainers/kit';

export interface Engine11 {
  flatten: typeof flattenT;
  EventSim: typeof EventSimT;
  CycleSim: typeof CycleSimT;
}

/** A scene that computes with the engine, registered as an explainer: the engine is imported on mount. */
export function engineScene(meta: { id: string; title: Bi; summary: Bi; concepts?: string[] }, load: () => Promise<(eng: Engine11) => Scene<any>>): ExplainerReg {
  return {
    id: meta.id,
    title: meta.title,
    block: 'arch',
    summary: meta.summary,
    ...(meta.concepts ? { concepts: meta.concepts } : {}),
    mount(el, ctx): Mounted {
      let inner: Mounted | undefined;
      let gone = false;
      void Promise.all([import('../../../engine/logic/flatten'), import('../../../engine/logic/event'), import('../../../engine/logic/cycle'), load()]).then(([fl, ev, cy, make]) => {
        if (!gone) inner = mountScene(make({ flatten: fl.flatten, EventSim: ev.EventSim, CycleSim: cy.CycleSim }), el, ctx);
      });
      return { dispose() { gone = true; inner?.dispose(); }, describe: () => inner?.describe?.() ?? '' };
    },
  };
}
