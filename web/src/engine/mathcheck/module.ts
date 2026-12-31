// mathcheck: formulas and checking of mathematical answers, shared by the
// mathematics course (csmath) and every course that needs a formula or a
// mathematical answer. It registers the lesson widgets `mathcheck` (a task
// with an answer field) and `formula` (a displayed formula); the quiz item
// kind `math` uses the same checker. KaTeX, MathLive and Algebrite load
// only when a widget or an item needs them. Hidden demo lesson:
// blocks/mathcheck-demo.

import { defineModule } from '../../core/define';
import type { Mounted, WidgetReg } from '../../core/types';
import { lazyWidget } from '../v86/lazy';
import { whenAttached } from './attached';

/** A lazy widget whose code starts loading once its element is on the page. */
function onPage(reg: WidgetReg): WidgetReg {
  return {
    id: reg.id,
    mount(el, props, ctx) {
      let inner: Mounted | null = null;
      const cancel = whenAttached(el, () => (inner = reg.mount(el, props, ctx)));
      return {
        dispose() {
          cancel();
          inner?.dispose();
        },
        describe: () => inner?.describe?.() ?? '',
      };
    },
  };
}

export default defineModule({
  widgets: [
    onPage(lazyWidget('mathcheck', async () => (await import('./widget')).mountMathcheck as never)),
    onPage(lazyWidget('formula', async () => (await import('./widget')).mountFormula as never)),
  ],
});
