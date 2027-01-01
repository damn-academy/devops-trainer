// The widgets of module 12: the microprogram editor of Krokha-8 and its
// exam variant. Their code and the logic engine load on first mount.

import type { WidgetReg } from '../../../core/types';
import { lazyWidget } from '../../../engine/v86/lazy';

export const M12_WIDGETS: WidgetReg[] = [
  lazyWidget('arch.m12.mc', async () => (await import('./widget')).mountMc as never),
  lazyWidget('arch.m12.exam', async () => (await import('./widget')).mountMcExam as never),
];
