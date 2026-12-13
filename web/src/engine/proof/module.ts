// proof: the proofreader's trainers on the shared text engines (textkit,
// textmark, refcompare). Widgets:
//   proof.page  — proofreading on screen, optional timer   { text?, texts?, timed?, count?, density?, mix?, rules? }
//   proof.punct — punctuation placement                    { text?, texts?, rules?, keepEnds? }
//   proof.typo  — typography against typograf or the text's own set { text?, texts?, paragraphs? }
//   proof.layout — layout defects on a page proof          { page? }
//   proof.marks — proofreading marks with a margin column  { text?, texts?, count?, mix?, rules?, timed? }
//   lab:proof   — the sample page #/lab/proof with all three
// The code and the sample texts load only when one of them mounts.

import { defineModule } from '../../core/define';
import { lazyWidget } from '../v86/lazy';

export default defineModule({
  widgets: [
    lazyWidget('proof.page', async () => (await import('./page')).mountProofPage),
    lazyWidget('proof.punct', async () => (await import('./punct')).mountPunct),
    lazyWidget('proof.typo', async () => (await import('./typo')).mountTypo),
    lazyWidget('proof.layout', async () => (await import('./layout')).mountLayout),
    lazyWidget('proof.marks', async () => (await import('./marks')).mountMarks),
    lazyWidget('lab:proof', async () => (await import('./lab')).mountProofLab),
  ],
});
