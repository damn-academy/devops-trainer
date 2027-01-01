// The widgets of module 10. Each one loads its code on first mount, so the
// course chunk carries only these registrations: the rvlab engine, the view
// and the task data arrive with the first task a learner opens.

import type { WidgetReg } from '../../../core/types';
import { lazyWidget } from '../../../engine/v86/lazy';

export const M10_WIDGETS: WidgetReg[] = [
  lazyWidget('arch.m10.program', async () => (await import('./program')).mountProgram as never),
  lazyWidget('arch.m10.exam', async () => (await import('./program')).mountProgramExam as never),
  lazyWidget('arch.m10.encode', async () => (await import('./encode')).mountEncode as never),
  lazyWidget('arch.m10.objdump', async () => (await import('./objdump')).mountObjdump as never),
];
