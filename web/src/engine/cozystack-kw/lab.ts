// The lab widget of the Cozystack courses (`cozystack.lab`): a card in the
// lesson with the lab's title, intro and a Start button; Start opens a
// full-screen workspace with the lab's steps on the left (the workshop shell,
// engine/workshop) and the Cozystack stage on the right (stage.ts). "Back to
// the lesson" hides the workspace without stopping anything; the platform
// lives on for the next lesson's lab. When every goal is reached, the lesson
// section is marked done (ctx.complete) once.
//
// On a narrow screen the card explains that the lab needs a computer and
// shows the recorded output of the real platform for the lab's key command.
// In exam mode the widget shows the stage alone and reports the facts to the
// exam page every few seconds as the machine `cozystack`.

import { clear, h } from '../../core/dom';
import { bi, t } from '../../core/i18n';
import type { Mounted, WidgetCtx } from '../../core/types';
import type { CozyLab } from './lab-types';
import './stage.css';

const L = {
  reset: bi('Начать с чистой платформы', 'Start from a clean platform'), // ru-review
  confirmReset: bi('Удалить заказы и данные платформы?', 'Delete the platform orders and data?'), // ru-review
  resetFailed: bi('Не удалось очистить платформу.', 'Could not clear the platform.'), // ru-review
  start: bi('Запустить лабораторную', 'Start the lab'),
  open: bi('Открыть лабораторную', 'Open the lab'),
  back: bi('Вернуться к уроку', 'Back to the lesson'),
  note: bi(
    'Платформа сохраняется в браузере каждую минуту и после лабораторной. После перезагрузки откроется последнее сохранённое состояние. Для работы нужен компьютер.', // ru-review
    'The platform is saved in your browser every minute and after each lab. Reloading opens the last saved state. Use a computer for the lab.',
  ),
  narrow: bi(
    'Лабораторной нужен компьютер с широким экраном. Ниже показан вывод настоящей платформы Cozystack.', // ru-review
    'The lab needs a computer with a wide screen. The output below comes from the real Cozystack platform.',
  ),
  done: bi('Все цели лабораторной достигнуты, раздел пройден.', 'Every goal of the lab is reached, the section is complete.'),
  goalsNote: bi('Цели отмечаются сами, когда платформа приходит в нужное состояние. Щёлкните по цели, чтобы увидеть подсказку.', 'Goals tick by themselves once the platform reaches the state they describe. Click a goal for a hint.'),
  typeLabel: bi('Набрать в терминале', 'Type it into the terminal'),
  unknown: bi('Такой лабораторной в курсе нет', 'This course has no such lab'),
  examTitle: bi('Платформа экзамена', 'The exam platform'),
};

const NARROW = 700;

export function mountCozyLab(el: HTMLElement, props: { lab: string; mode?: 'lesson' | 'exam' }, ctx: WidgetCtx, labs: Record<string, CozyLab>): Mounted {
  clear(el);
  const lab = labs[props.lab];
  if (!lab) {
    el.append(h('p.err', {}, `${t(L.unknown)}: ${props.lab}`));
    return { dispose() {} };
  }
  if (props.mode === 'exam' || ctx.exam) return mountExam(el, lab, ctx);

  const card = h('section.ckl-card', { 'aria-label': t(lab.title) });
  const doneLine = h('p.ckl-done', { role: 'status', hidden: true }, t(L.done));
  el.append(card);
  let overlay: HTMLElement | null = null;
  let workshop: Mounted | null = null;
  let completed = false;
  const onComplete = () => {
    if (completed) return;
    completed = true;
    doneLine.hidden = false;
    ctx.complete();
  };

  const renderCard = () => {
    clear(card);
    card.append(h('h3', {}, t(lab.title)), h('p', {}, t(lab.intro)));
    if (window.innerWidth < NARROW) {
      card.append(h('p.small', {}, t(L.narrow)));
      if (lab.sample) card.append(h('pre.ckl-sample', {}, h('code', {}, `$ ${lab.sample.command}\n${lab.sample.output}`)));
    } else {
      const btn = h('button.btn.primary', { type: 'button' }, t(overlay ? L.open : L.start)) as HTMLButtonElement;
      btn.addEventListener('click', open);
      const reset = h('button.btn.small', { type: 'button' }, t(L.reset)) as HTMLButtonElement;
      reset.addEventListener('click', () => {
        if (!window.confirm(t(L.confirmReset))) return;
        reset.disabled = true;
        // Available even when a corrupt checkpoint prevented WASM from booting.
        void Promise.all([import('./stage'), import('./state/checkpoint')]).then(([{ resetPlatform }, { platformScope }]) => resetPlatform(platformScope(lab, false))).catch((e) => {
          reset.disabled = false;
          card.append(h('p.err', { role: 'alert' }, `${t(L.resetFailed)} ${String(e)}`));
        });
      });
      card.append(btn, reset, h('p.small.muted', {}, t(L.note)));
    }
    card.append(doneLine);
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && overlay && !overlay.hidden && !(e.target as HTMLElement)?.closest?.('.xterm, iframe')) close();
  };
  const close = () => {
    if (!overlay) return;
    overlay.hidden = true;
    document.body.classList.remove('ckl-open');
    renderCard();
  };

  async function open() {
    if (overlay) {
      overlay.hidden = false;
      document.body.classList.add('ckl-open');
      return;
    }
    const [{ mountWorkshop }, { cozyStage }] = await Promise.all([import('../workshop/shell'), import('./stage')]);
    const back = h('button.btn.small.ckl-back', { type: 'button' }, `← ${t(L.back)}`);
    back.addEventListener('click', close);
    const body = h('div.ckl-body');
    overlay = h('div.ckl-overlay', { role: 'dialog', 'aria-modal': 'true', 'aria-label': t(lab.title) }, h('div.ckl-top', {}, back, h('b', {}, t(lab.title))), body);
    document.body.append(overlay);
    document.body.classList.add('ckl-open');
    document.addEventListener('keydown', onKey);
    workshop = mountWorkshop(body, {
      landing: { title: lab.title, intro: lab.intro, note: L.note, start: L.start },
      parts: lab.parts,
      stage: () => cozyStage({ lab, onComplete }),
      typeLabel: L.typeLabel,
      goalsNote: L.goalsNote,
      partKey: `ckl-part:${lab.id}`,
      debugGlobal: '__cozyLab',
      autostart: true,
      describe: `Cozystack lab ${lab.id}`,
    });
  }

  renderCard();
  const onResize = () => { if (!overlay || overlay.hidden) renderCard(); };
  let rt = 0;
  const resize = () => { clearTimeout(rt); rt = window.setTimeout(onResize, 200); };
  window.addEventListener('resize', resize);

  return {
    dispose() {
      window.removeEventListener('resize', resize);
      document.removeEventListener('keydown', onKey);
      workshop?.dispose();
      overlay?.remove();
      document.body.classList.remove('ckl-open');
    },
    describe: () => `${t(lab.title)}. ${t(lab.intro)}${completed ? ` ${t(L.done)}` : ''}`,
  };
}

function mountExam(el: HTMLElement, lab: CozyLab, ctx: WidgetCtx): Mounted {
  const box = h('div.ckl-exam', { 'aria-label': t(L.examTitle) });
  const status = h('p.small.ckl-status', { role: 'status', 'aria-live': 'polite' });
  box.append(status);
  el.append(box);
  let disposed = false;
  let stage: import('../workshop/types').Stage<import('./lab-types').CozyStepFacts> | null = null;
  let timer = 0;
  void (async () => {
    const { cozyStage, examFacts } = await import('./stage');
    stage = cozyStage({ lab, exam: true, onFacts: (f) => ctx.reportFacts?.({ cozystack: examFacts(f) }) });
    try {
      await stage.boot((s) => { status.textContent = s; });
    } catch (e) {
      status.textContent = String((e as Error)?.message ?? e);
      status.classList.add('err');
      return;
    }
    if (disposed) return stage.dispose();
    clear(box);
    box.append(stage.mount());
    await stage.attached();
    // The stage refreshes its facts every 3 s; ask for a round now and then as well.
    timer = window.setInterval(() => void stage?.facts(new Map()), 5000);
  })();
  return {
    dispose() {
      disposed = true;
      clearInterval(timer);
      stage?.dispose();
    },
    describe: () => t(L.examTitle),
  };
}
