// machine: the teaching stored-program machine shared by the intro course
// (the toy computer, toycpu) and the architecture course (its profiles).
// It registers the lesson widget `machine`; the core, the profiles and the
// widget load only when a widget mounts. Hidden demo lesson: blocks/machine-demo.

import { defineModule } from '../../core/define';
import { lazyWidget } from '../v86/lazy';

export default defineModule({
  widgets: [lazyWidget('machine', async () => (await import('./widget')).mountMachine as never)],
});
