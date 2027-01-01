// The circuit editor of the logic engine: the widgets `logic.editor` and
// `logic.exam`. The code loads on first use (the engine's module.ts
// registers these lazy entries).

import { lazyWidget } from '../../v86/lazy';

export const logicEditorWidget = lazyWidget('logic.editor', async () => (await import('./widget')).mountLogicEditor as never);
export const logicExamWidget = lazyWidget('logic.exam', async () => (await import('./widget')).mountLogicExam as never);

export type { LogicEditorProps, LogicExamProps, ViewId } from './widget';
