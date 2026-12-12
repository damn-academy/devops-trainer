// lang: the trainers of language courses. Widgets (props in README.md):
// `lang.rule` (a rule box under the level's instruction policy),
// `lang.dictation`, `lang.gaps`, `lang.shadowing`, `lang.vocab` (lexical
// SRS), `lang.phrasal` (phrasal verbs by particle), `lang.dialogue` (a
// situational drill ending in an AI role-play), `lang.write` (free writing
// graded by the learner's AI on a rubric) and the hidden page
// `#/lab/speech-bench`. Every widget's code loads on first mount.

import { defineModule } from '../../core/define';
import type { Mounted, WidgetCtx } from '../../core/types';
import { lazyWidget } from '../v86/lazy';

type Mount<P> = (el: HTMLElement, props: P, ctx: WidgetCtx) => Mounted;
const as = <P>(m: Mount<P>) => m as unknown as (el: HTMLElement, props: unknown, ctx: WidgetCtx) => Mounted;

export default defineModule({
  widgets: [
    lazyWidget('lang.rule', async () => as((await import('./rule')).mountRule)),
    lazyWidget('lang.dictation', async () => as((await import('./dictation')).mountDictation)),
    lazyWidget('lang.gaps', async () => as((await import('./gaps')).mountGaps)),
    lazyWidget('lang.shadowing', async () => as((await import('./shadowing')).mountShadowing)),
    lazyWidget('lang.vocab', async () => as((await import('./vocab')).mountVocab)),
    lazyWidget('lang.phrasal', async () => as((await import('./phrasal')).mountPhrasal)),
    lazyWidget('lang.dialogue', async () => as((await import('./dialogue')).mountDialogue)),
    lazyWidget('lang.write', async () => as((await import('./write')).mountWrite)),
    lazyWidget('lab:speech-bench', async () => (await import('./bench')).mountBench),
  ],
});
