// The learner's view of rvlab as a platform widget, `rvlab.view`. The code
// (the view, the engine and the assembler) loads on first use, so a page
// that does not show the machine does not download it.

import { lazyWidget } from '../../v86/lazy';

export const rvlabViewWidget = lazyWidget('rvlab.view', async () => (await import('./view')).mountRvlabView as never);

export type { RvlabViewProps, MemForm } from './view';
export type { RvlabTaskProps, RvlabExamProps } from './task';
export type { FnTask, FnCase, PrintKind } from './lib';
