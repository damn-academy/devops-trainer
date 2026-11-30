// Every Kubernetes practice terminal of the course: lesson terminals, the
// terminals of "find in the docs" sections and the exam tasks whose setup is
// a Kubernetes cluster. Used by the coverage test and the end-to-end sweep
// of both engines (web/scripts/k8s-sweep.mjs).

import type { Registry } from '../../core/registry';
import type { Task, TerminalSetup } from '../../core/types';

export interface K8sTerminal {
  /** lesson id or exam id */
  where: string;
  /** storage key of the terminal (lesson id/section id, exam id/task id) */
  key: string;
  kind: 'lesson' | 'docs' | 'exam';
  setup: TerminalSetup;
  tasks: Task[];
}

const isK8s = (s: TerminalSetup | undefined) => !!s?.ext && 'k8s' in s.ext;

export function k8sTerminals(registry: Registry): K8sTerminal[] {
  const out: K8sTerminal[] = [];
  for (const l of registry.lessons.values()) {
    for (const s of l.sections) {
      if (s.kind === 'terminal' && isK8s(s.setup)) out.push({ where: l.id, key: `${l.id}/${s.id}`, kind: 'lesson', setup: s.setup, tasks: s.tasks });
      else if (s.kind === 'docs' && s.terminal && isK8s(s.terminal.setup)) out.push({ where: l.id, key: `${l.id}/${s.id}`, kind: 'docs', setup: s.terminal.setup, tasks: [s.terminal.task] });
    }
  }
  for (const e of registry.exams.values()) {
    for (const x of e.tasks) {
      if (x.kind === 'task' && isK8s(x.setup)) out.push({ where: e.id, key: `${e.id}/${x.id}`, kind: 'exam', setup: x.setup, tasks: [x.task] });
    }
  }
  return out;
}
