// code: the shared code runner of the computer science line (DECISIONS:
// one runner for csintro, algo, paradigms, compilers, cryptosec, csmath and
// aiml). It registers the lesson widget `code` (widget.ts) and the exam
// widget `code.exam` with an editor per exam task (exam-widget.ts); the editor,
// the worker and the interpreters load only when a widget mounts, and
// Pyodide downloads only when a Python task opens. The hidden demo lesson
// with a task of every check type lives in blocks/code-demo.

import { defineModule } from '../../core/define';
import { lazyWidget } from '../v86/lazy';

export default defineModule({
  widgets: [
    lazyWidget('code', async () => (await import('./widget')).mountCode as never),
    lazyWidget('code.exam', async () => (await import('./exam-widget')).mountCodeExam as never),
  ],
});
