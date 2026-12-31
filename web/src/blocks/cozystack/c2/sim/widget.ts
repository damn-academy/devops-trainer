// The widget `cozystack.sim`: a simulator lab of course C2 in a lesson. The
// card names the lab and opens it full-screen in the project's lab shell
// (engine/workshop), the same window the platform labs open in
// (engine/cozystack-kw/lab.ts), with the lab's model as the stage. The model
// is small and loads nothing, so the lab runs on a phone as well. When every
// goal is reached, the lesson section is marked done once.

import { clear, h } from '../../../../core/dom';
import { bi, t } from '../../../../core/i18n';
import { renderInline } from '../../../../core/markdown';
import type { Mounted, WidgetCtx } from '../../../../core/types';
import { mountWorkshop } from '../../../../engine/workshop/shell';
import type { GoalFacts } from '../../../../engine/workshop/types';
import type { SimLab } from './types';
import '../../../../engine/cozystack-kw/stage.css';
import './sim.css';
import { setModalInert } from '../../../../engine/workshop/modal';

const L = {
  start: bi('Запустить лабораторную', 'Start the lab'),
  open: bi('Открыть лабораторную', 'Open the lab'),
  back: bi('Вернуться к уроку', 'Back to the lesson'),
  done: bi('Все цели лабораторной достигнуты, раздел пройден.', 'Every goal of the lab is reached, the section is complete.'),
  goalsNote: bi('Цели отмечаются сами, когда модель приходит в нужное состояние. Щёлкните по цели, чтобы увидеть подсказку.', 'Goals tick by themselves once the model reaches the state they describe. Click a goal for a hint.'),
  typeLabel: bi('Показать в модели', 'Show it in the model'),
  unknown: bi('Такой лабораторной в курсе нет', 'This course has no such lab'),
};

export function mountSimLab(el: HTMLElement, props: { lab: string }, ctx: WidgetCtx, labs: Record<string, SimLab<GoalFacts>>): Mounted {
  clear(el);
  const lab = labs[props.lab];
  if (!lab) {
    el.append(h('p.err', {}, `${t(L.unknown)}: ${props.lab}`));
    return { dispose() {} };
  }
  const card = h('section.ckl-card', { 'aria-label': t(lab.title) });
  const doneLine = h('p.ckl-done', { role: 'status', hidden: true }, t(L.done));
  el.append(card);
  let overlay: HTMLElement | null = null;
  let workshop: Mounted | null = null;
  let completed = false;
  let startBtn: HTMLButtonElement | null = null;
  const app = () => document.getElementById('app');
  // The buttons other modules put into <body> are covered by the window as well (ДОС-1/3, C2).
  const shut = (on: boolean) => { const a = app(); if (a && !a.contains(overlay)) a.inert = on; setModalInert(overlay, on); };
  const onComplete = () => {
    if (completed) return;
    completed = true;
    doneLine.hidden = false;
    ctx.complete();
  };

  const renderCard = () => {
    clear(card);
    const btn = h('button.btn.primary', { type: 'button' }, t(overlay ? L.open : L.start)) as HTMLButtonElement;
    startBtn = btn;
    btn.addEventListener('click', open);
    card.append(h('h2', {}, t(lab.title)), h('p', {}, ...renderInline(t(lab.intro))), btn, ...(lab.note && t(lab.note) ? [h('p.small.muted', {}, t(lab.note))] : []), doneLine);
  };

  const close = () => {
    if (!overlay) return;
    overlay.hidden = true;
    document.body.classList.remove('ckl-open');
    shut(false);
    renderCard();
    startBtn?.focus();
  };

  function open() {
    if (overlay) {
      overlay.hidden = false;
      document.body.classList.add('ckl-open');
      shut(true);
      overlay.querySelector<HTMLElement>('.ckl-back')?.focus();
      return;
    }
    const back = h('button.btn.small.ckl-back', { type: 'button' }, `← ${t(L.back)}`);
    back.addEventListener('click', close);
    const body = h('div.ckl-body.csim-body');
    overlay = h('div.ckl-overlay', { role: 'dialog', 'aria-modal': 'true', 'aria-label': t(lab.title) }, h('div.ckl-top', {}, back, h('b', {}, t(lab.title))), body);
    document.body.append(overlay);
    document.body.classList.add('ckl-open');
    shut(true);
    back.focus();
    workshop = mountWorkshop(body, {
      landing: { title: lab.title, intro: lab.intro, note: lab.note ?? bi('', ''), start: L.start },
      parts: lab.parts,
      stage: () => lab.stage(onComplete),
      typeLabel: L.typeLabel,
      goalsNote: L.goalsNote,
      partKey: `csim-part:${lab.id}`,
      debugGlobal: '__cozySim',
      autostart: true,
      describe: `Cozystack simulator lab ${lab.id}`,
    });
  }

  renderCard();
  return {
    dispose() {
      workshop?.dispose();
      overlay?.remove();
      document.body.classList.remove('ckl-open');
      shut(false);
    },
    describe: () => `Cozystack simulator lab ${lab.id}`,
  };
}
