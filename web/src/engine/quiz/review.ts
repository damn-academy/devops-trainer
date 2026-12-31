// Reference answers in completed assessment reports; never shown during a task.
import { h } from '../../core/dom';
import { bi, t } from '../../core/i18n';
import { renderInline, renderMd } from '../../core/markdown';
import type { QuizItem, QText } from '../../core/types';
import { instantiate } from './params';

export function referenceAnswer(source: QuizItem, given?: unknown): HTMLElement {
  const item = instantiate(source);
  const root = h('div.assessment-reference');
  const add = (text: QText) => root.append(h('p', {}, ...renderInline(t(text))));
  // The learner's own wrong choice comes first, with why it does not fit: the right answer alone does not say what was wrong.
  if ((item.kind === 'mcq' || item.kind === 'predict-output') && typeof given === 'string') {
    const mine = (item.options ?? []).find((o) => o.id === given && !o.correct);
    if (mine) {
      root.append(h('strong', {}, t(bi('Ваш ответ', 'Your answer'))));
      add(mine.text);
      if (mine.why) root.append(renderMd(t(mine.why)));
    }
  }
  root.append(h('strong', {}, t(bi('Правильный ответ', 'Reference answer'))));
  switch (item.kind) {
    case 'mcq': case 'multi': case 'predict-output':
      for (const option of item.options ?? []) if (option.correct) { add(option.text); if (option.why) root.append(renderMd(t(option.why))); }
      break;
    case 'order': item.steps.forEach((step, i) => add(`${i + 1}. ${t(step.text)}`)); break;
    case 'match': item.pairs.forEach(pair => { add(`${t(pair.left)} → ${t(pair.right)}`); if (pair.why) root.append(renderMd(t(pair.why))); }); break;
    case 'fill-command': for (const answer of item.answers ?? []) root.append(h('pre', {}, answer)); break;
    case 'bugfind': item.bug.forEach(line => { add(`${line}. ${t(item.code).split('\n')[line - 1]}`); if (item.why[line]) root.append(renderMd(t(item.why[line]))); }); break;
    case 'label': item.diagram.slots.forEach((slot, i) => { const label = item.labels.find(l => l.id === slot.answer); if (label) add(`${i + 1}. ${t(label.text)}`); }); break;
    // A fixed math item shows its reference; a generated one depends on the variant, and its prompt already holds the numbers.
    case 'math': if (item.spec && 'value' in item.spec) { const v = item.spec.value; root.append(h('pre', {}, typeof v === 'string' ? v : Array.isArray(v) ? v.map((x) => (Array.isArray(x) ? `[${x.join(', ')}]` : x)).join(', ') : '')); } break;
  }
  if (item.explain) root.append(renderMd(t(item.explain)));
  return root;
}
