// The logic engine for the living models of module 8, loaded with the model
// itself when a lesson mounts it, so the course chunk does not carry the simulators (the same
// pattern as m06/formula.ts, with the switch-level simulator added for the
// SRAM cell).

import { h } from '../../../core/dom';
import type { Bi } from '../../../core/i18n';
import type { ExplainerReg, Mounted } from '../../../core/types';
import type { EventSim as EventSimT } from '../../../engine/logic/event';
import type { flatten as flattenT } from '../../../engine/logic/flatten';
import type { SwitchSim as SwitchSimT } from '../../../engine/logic/switch';
import { mountScene, type Scene } from '../../deep/explainers/kit';

export interface Engine8 {
  flatten: typeof flattenT;
  EventSim: typeof EventSimT;
  SwitchSim: typeof SwitchSimT;
}

/** A scene that computes with the engine, registered as an explainer: the engine is imported on mount. */
export function engineScene(meta: { id: string; title: Bi; summary: Bi; concepts?: string[] }, load: () => Promise<(eng: Engine8) => Scene<any>>): ExplainerReg {
  return {
    id: meta.id,
    title: meta.title,
    block: 'arch',
    summary: meta.summary,
    ...(meta.concepts ? { concepts: meta.concepts } : {}),
    mount(el, ctx): Mounted {
      let inner: Mounted | undefined;
      let gone = false;
      void Promise.all([import('../../../engine/logic/flatten'), import('../../../engine/logic/event'), import('../../../engine/logic/switch'), load()]).then(([fl, ev, sw, make]) => {
        if (!gone) inner = mountScene(make({ flatten: fl.flatten, EventSim: ev.EventSim, SwitchSim: sw.SwitchSim }), el, ctx);
      }, (e: Error) => {
        // A failed chunk load is shown in place rather than left as an unhandled rejection (and is dropped once the page is gone).
        if (!gone && typeof document !== 'undefined') el.append(h('p.err', {}, e.message));
      });
      return { dispose() { gone = true; inner?.dispose(); }, describe: () => inner?.describe?.() ?? '' };
    },
  };
}
