// lambda: the reducer of lambda terms (csintro module 16). Registers the
// lesson widget `lambda`; everything loads when a widget mounts. Hidden
// demo lesson: blocks/lambda-demo.

import { defineModule } from '../../core/define';
import { lazyWidget } from '../v86/lazy';

export default defineModule({
  widgets: [lazyWidget('lambda', async () => (await import('./widget')).mountLambda as never)],
});
