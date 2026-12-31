// fold.design: the design tools of the fold engine (package P10). The
// engine's module.ts registers `designWidget`; the code loads on first use.

import { lazyWidget } from '../../v86/lazy';

export const designWidget = lazyWidget('fold.design', async () => (await import('./widget')).mountDesign);

export type { DesignProps, DesignTask, DesignMode, PresetId, Tree, CreasePattern, FoldFile } from './types';
export { designExamTask, designInTab, designFact, DESIGN_MACHINE } from './exam';
