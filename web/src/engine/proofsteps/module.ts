// proofsteps: proofs built from steps (csmath, COURSE-PLAN §11.2). Registers the
// lesson widget `proofsteps`; everything loads when a widget mounts. Hidden
// demo lesson: blocks/proofsteps-demo.

import { defineModule } from '../../core/define';
import { lazyWidget } from '../v86/lazy';

export default defineModule({
  widgets: [lazyWidget('proofsteps', async () => (await import('./widget')).mountProofsteps as never)],
});
