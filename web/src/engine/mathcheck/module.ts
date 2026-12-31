// mathcheck: formulas and checking of mathematical answers, shared by the
// mathematics course (csmath) and every course that needs a formula or a
// mathematical answer. It registers the lesson widgets `mathcheck` (a task
// with an answer field) and `formula` (a displayed formula); the quiz item
// kind `math` uses the same checker. KaTeX, MathLive and Algebrite load
// only when a widget or an item needs them. Hidden demo lesson:
// blocks/mathcheck-demo.

import { defineModule } from '../../core/define';
import { lazyWidget } from '../v86/lazy';

export default defineModule({
  widgets: [
    lazyWidget('mathcheck', async () => (await import('./widget')).mountMathcheck as never),
    lazyWidget('formula', async () => (await import('./widget')).mountFormula as never),
  ],
});
