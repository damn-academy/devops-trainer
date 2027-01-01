// The logic engine as a platform module: it registers the circuit editor
// widgets (`logic.editor`, `logic.exam`), whose code loads on first use.

import { defineModule } from '../../core/define';
import { logicEditorWidget, logicExamWidget } from './editor';

export default defineModule({ widgets: [logicEditorWidget, logicExamWidget] });
