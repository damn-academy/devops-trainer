// A synthetic learner for the transfer tests: the event log of someone who
// went through the first lessons of the DevOps route, with reviews, hints,
// repeated visits and telemetry, as the course records them.
import { registry } from './registry';
import { ROUTE } from './route';
import type { NewEvent, StoreEvent } from './types';

export const NOW = Date.parse('2026-11-29T12:00:00.000Z');

export /** A learner who went through the first `count` lessons of the DevOps route, with reviews, hints and telemetry; from 20 lessons on, also one followed report. */
function learner(count: number): string {
  let clock = NOW - 90 * 86_400_000;
  let seq = 0;
  let r = 7;
  const rnd = () => (r = (r * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
  const events: StoreEvent[] = [];
  const rec = (e: NewEvent) => {
    clock += 2000 + Math.floor(rnd() * 60_000);
    const id = `${clock.toString(36)}-${(seq++).toString(36)}-${Math.floor(rnd() * 2 ** 32).toString(16).padStart(8, '0')}`;
    events.push({ ...e, id, t: new Date(clock).toISOString() } as StoreEvent);
  };
  const blocks = ROUTE.map((b) => registry.blocks.get(b.id)).filter((b) => b !== undefined);
  const lessons = blocks.flatMap((b) => b.lessons.map((id) => registry.lessons.get(id)!)).filter(Boolean).slice(0, count);
  let done: string[] = [];
  lessons.forEach((l, n) => {
    if (n === 0 || l.block !== lessons[n - 1].block) rec({ kind: 'level.set', block: l.block, level: 'beginner', via: 'choice' });
    rec({ kind: 'lesson.open', lesson: l.id });
    for (const s of l.sections) {
      if (s.kind === 'explainer') {
        for (let step = 0; step < 6; step++) rec({ kind: 'explainer.step', explainer: s.explainer, step, total: 6 });
        rec({ kind: 'explainer.step', explainer: s.explainer, step: 2, total: 6 });
        rec({ kind: 'explainer.predict', explainer: s.explainer, about: 'next', choice: 'b', correct: rnd() > 0.3 });
        rec({ kind: 'explainer.done', explainer: s.explainer });
        rec({ kind: 'x.net.envelopes-layer', layer: 3 });
      } else if (s.kind === 'quiz') {
        for (const item of s.items) {
          const id = typeof item === 'string' ? item : item.id;
          const concepts = (typeof item === 'string' ? registry.quiz.get(item)?.concepts : item.concepts) ?? l.introduces;
          const correct = rnd() > 0.25;
          rec({ kind: 'quiz.answer', item: id, correct, score: correct ? 1 : 0, confidence: 2, first: true, concepts, context: 'lesson' });
          if (!correct) rec({ kind: 'quiz.answer', item: id, correct: true, score: 1, confidence: 2, first: false, concepts, context: 'lesson' });
        }
      } else if (s.kind === 'terminal') {
        rec({ kind: 'x.v86.boot', boot: 'snapshot', ms: 900, resumed: false });
        for (const task of s.tasks) {
          if (rnd() > 0.6) rec({ kind: 'hint.open', task: task.id, hint: 'H1' });
          rec({ kind: 'doc.open', page: 'man/ls.1', source: 'man', anchor: 'DESCRIPTION', via: 'terminal' });
          rec({ kind: 'task.pass', task: task.id, lesson: l.id, hintLevel: 0, docStep: 1, docOpened: true, concepts: l.introduces, source: 'man' });
        }
      }
      rec({ kind: 'section.done', lesson: l.id, section: s.id });
      if (rnd() > 0.8) rec({ kind: 'section.done', lesson: l.id, section: s.id });
    }
    rec({ kind: 'lesson.done', lesson: l.id, concepts: l.introduces });
    rec({ kind: 'lesson.open', lesson: l.id });
    done = [...done, ...l.introduces];
    if (n % 4 === 3) {
      rec({ kind: 'reminder.shown' });
      for (const c of done.slice(-8)) {
        rec({ kind: 'quiz.answer', item: `review.${c}`, correct: true, score: 1, confidence: 3, first: false, concepts: [c], context: 'review' });
        rec({ kind: 'x.review.grade', concept: c, item: `review.${c}`, format: 'mcq', rating: 3, correct: true, confidence: 3 });
      }
      rec({ kind: 'progress.export' });
    }
  });
  return JSON.stringify({ format: 'devops-trainer/progress@1', exportedAt: new Date(clock).toISOString(), events, feedback: count < 20 ? [] : [{ id: 'report-1234abcd', token: 'a'.repeat(64), type: 'report', message: 'Опечатка в третьем абзаце. '.repeat(30), context: { lesson: 'x' } }] }, null, 1);
}
