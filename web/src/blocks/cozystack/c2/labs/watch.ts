// A watch in a lab step: a line that appears when the platform no longer
// holds what a reached goal stated, and disappears when it holds again.
// Reached goals stay reached in every course (engine/workshop/types.ts
// WorkshopGoal.check), so a learner who undoes the result after the tick
// (gives a leaver access again, takes back the nodes of a capacity decision)
// is told so here, next to the step, after every round of goal checks
// (personas p34 Горан and p36 Ханна, 31.12.2026).

import { clear, h } from '../../../../core/dom';
import { t, type Bi } from '../../../../core/i18n';
import type { CozyStepFacts } from '../../../../engine/cozystack-kw/lab-types';
import type { WorkshopWidget } from '../../../../engine/workshop/types';

export type WatchWidget = WorkshopWidget & { watch: { key: string; test: (f: CozyStepFacts) => Bi | undefined } };

/** Text with `code` spans as nodes. */
const inline = (text: string): (string | HTMLElement)[] =>
  text.split(/(`[^`]+`)/).filter((part) => part !== '').map((part) => (part.startsWith('`') && part.endsWith('`') && part.length > 1 ? h('code', {}, part.slice(1, -1)) : part));

/** A warning shown while `test` returns a text for the facts of the last round of checks. */
export function watch(key: string, test: (f: CozyStepFacts) => Bi | undefined): WatchWidget {
  return {
    watch: { key, test },
    widget(ctx) {
      const note = h('p.ws-an-note.ws-watch', { role: 'status', 'aria-live': 'polite', 'data-watch': key });
      note.hidden = true;
      ctx.subscribe((f) => {
        const text = test(f as CozyStepFacts);
        clear(note);
        note.hidden = !text;
        if (text) note.append(...inline(t(text)));
      });
      return note;
    },
  };
}
