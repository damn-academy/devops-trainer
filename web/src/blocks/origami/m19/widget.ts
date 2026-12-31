// The widget `origami.project` of module 19: the idea form (lesson 1), the
// rubric (lesson 6) and the export for the catalogue (lesson 7). It keeps
// everything in the project record of project.ts; nothing leaves the browser
// unless the learner downloads the file.

import { h } from '../../../core/dom';
import { bi, lang, t } from '../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../core/types';
import { foldableScore, loadProject, parseParts, PROJECT_WIDGET, reviewRequest, RUBRIC, saveProject, type Score } from './project';

interface Props { view: 'idea' | 'rubric' | 'export' }

function ideaView(root: HTMLElement, ctx: WidgetCtx): void {
  const p = loadProject();
  const subject = h('input', { type: 'text', value: p.idea?.subject ?? '', 'aria-label': t(bi('Тема модели', 'Subject of the model')) }) as HTMLInputElement;
  const text = h('textarea', { rows: 4, 'aria-label': t(bi('Описание модели', 'Description of the model')) }) as HTMLTextAreaElement;
  text.value = p.idea?.text ?? '';
  const parts = h('textarea', { rows: 6, 'aria-label': t(bi('Части модели', 'Parts of the model')) }) as HTMLTextAreaElement;
  parts.value = (p.idea?.parts ?? []).map((x) => `${x.name} — ${String(x.length).replace('.', lang() === 'ru' ? ',' : '.')}`).join('\n');
  const state = h('p.op-state', { role: 'status' });
  const save = () => {
    const list = parseParts(parts.value);
    if (!subject.value.trim() || list.length < 2) {
      state.textContent = t(bi('Замысел пока не сохранён: назовите тему и перечислите хотя бы две части, каждую строкой «название — длина».', 'The idea is not saved yet: name the subject and list at least two parts, each as a line «name — length».'));
      return;
    }
    saveProject({ ...loadProject(), idea: { subject: subject.value.trim(), text: text.value.trim(), parts: list } });
    state.textContent = t(bi(`Замысел сохранён: у модели «${subject.value.trim()}» ${list.length} частей. В следующем уроке вы построите по ним дерево.`, `The idea is saved: the model “${subject.value.trim()}” has ${list.length} parts. In the next lesson you build a tree from them.`));
    ctx.record({ kind: 'x.origami.project', step: 'idea', parts: list.length });
    ctx.complete();
  };
  root.append(
    h('label', {}, t(bi('Тема', 'Subject')), subject),
    h('label', {}, t(bi('Какой будет модель', 'What the model will be like')), text),
    h('label', {}, t(bi('Части модели, по одной в строке: «название — длина»', 'Parts of the model, one per line: «name — length»')), parts),
    h('button.btn', { type: 'button', onclick: save }, t(bi('Сохранить замысел', 'Save the idea'))),
    state,
  );
}

function rubricView(root: HTMLElement, ctx: WidgetCtx): void {
  const p = loadProject();
  const scores = { ...(p.rubric ?? {}) };
  const auto = foldableScore(p.checks);
  scores.foldable = { score: auto, note: '' };
  const title = p.idea?.subject ?? t(bi('моя модель', 'my model'));
  const state = h('p.op-state', { role: 'status' });
  const persist = () => {
    saveProject({ ...loadProject(), rubric: scores });
    const done = RUBRIC.every((c) => scores[c.id] !== undefined);
    if (done) {
      const sum = RUBRIC.reduce((s, c) => s + (scores[c.id]?.score ?? 0), 0);
      state.textContent = t(bi(`Сумма оценок: ${sum} из 12. Оценки сохранены в проекте и на прохождение курса не влияют.`, `Total: ${sum} of 12. The scores are kept in the project and do not affect your progress in the course.`));
      ctx.record({ kind: 'x.origami.project', step: 'rubric', sum });
      ctx.complete();
    }
  };
  for (const c of RUBRIC) {
    const box = h('fieldset.op-criterion', {}, h('legend', {}, t(c.title)));
    c.anchors.forEach((a, i) => {
      const input = h('input', { type: 'radio', name: `op-${c.id}`, value: String(i), disabled: !!c.auto, checked: scores[c.id]?.score === i }) as HTMLInputElement;
      input.addEventListener('change', () => { scores[c.id] = { score: i as Score, note: scores[c.id]?.note ?? '' }; persist(); });
      box.append(h('label', {}, input, ` ${i}. `, t(a)));
    });
    if (c.auto) box.append(h('p.op-note', {}, t(bi('Эту оценку ставит движок по проверкам узора и шагов.', 'The engine gives this score from the checks of the pattern and the steps.'))));
    else {
      const note = h('textarea', { rows: 2, 'aria-label': t(bi('На чём основана оценка', 'What the score rests on')) }) as HTMLTextAreaElement;
      note.value = scores[c.id]?.note ?? '';
      note.addEventListener('change', () => { if (scores[c.id]) { scores[c.id] = { ...scores[c.id]!, note: note.value }; persist(); } });
      box.append(note);
    }
    if (c.id === 'readable') {
      box.append(h('button.btn.small', { type: 'button', onclick: () => { void navigator.clipboard?.writeText(reviewRequest(lang(), title)); state.textContent = t(bi('Просьба о разборе скопирована: отправьте её вместе с картинкой схемы.', 'The review request is copied: send it with a picture of the diagram.')); } }, t(bi('Скопировать просьбу о разборе', 'Copy the review request'))));
    }
    root.append(box);
  }
  root.append(state);
}

function exportView(root: HTMLElement, ctx: WidgetCtx): void {
  const state = h('p.op-state', { role: 'status' });
  const download = () => {
    const p = loadProject();
    if (!p.model) {
      state.textContent = t(bi('В проекте ещё нет шагов модели: сначала запишите их в четвёртом уроке.', 'The project has no model steps yet: write them in the fourth lesson first.'));
      return;
    }
    const blob = new Blob([JSON.stringify({ schema: 'origami.project/v1', ...p }, null, 2)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: 'origami-project.json' });
    a.click();
    URL.revokeObjectURL(a.href);
    state.textContent = t(bi('Файл origami-project.json сохранён. Приложите его к новой задаче на GitHub.', 'The file origami-project.json is saved. Attach it to a new issue on GitHub.'));
    ctx.record({ kind: 'x.origami.project', step: 'export' });
    ctx.complete();
  };
  root.append(h('button.btn', { type: 'button', onclick: download }, t(bi('Выгрузить модель', 'Export the model'))), state);
}

export function mountProject(el: HTMLElement, raw: unknown, ctx: WidgetCtx): Mounted {
  const props = (raw ?? { view: 'idea' }) as Props;
  const root = h('div.op-project');
  el.append(root);
  if (props.view === 'rubric') rubricView(root, ctx);
  else if (props.view === 'export') exportView(root, ctx);
  else ideaView(root, ctx);
  return { dispose: () => root.remove(), describe: () => `origami project: ${props.view}` };
}

export const projectWidget: WidgetReg = { id: PROJECT_WIDGET, mount: mountProject };
