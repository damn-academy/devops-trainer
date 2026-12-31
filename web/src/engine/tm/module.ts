// tm: Turing machines, finite automata, the universal machine and the busy
// beaver (csintro modules 1, 14 and 15). Registers the lesson widget `tm`;
// everything loads when a widget mounts. Hidden demo lesson: blocks/tm-demo.

import { defineModule } from '../../core/define';
import { lazyWidget } from '../v86/lazy';

export default defineModule({
  widgets: [lazyWidget('tm', async () => (await import('./widget')).mountTm as never)],
});
