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
import { renderInline } from '../../core/markdown';
import type { Mounted, WidgetCtx } from '../../core/types';
import type { CozyLab } from './lab-types';
import { resetButton } from './reset-confirm';
import './stage.css';

const L = {
  resetFailed: bi('Не удалось очистить платформу.', 'Could not clear the platform.'), // ru-review
  start: bi('Запустить лабораторную', 'Start the lab'),
  open: bi('Открыть лабораторную', 'Open the lab'),
  back: bi('Вернуться к уроку', 'Back to the lesson'),
  note: bi(
    'Платформа сохраняется в браузере через пару секунд после каждой команды, которая её меняет, и после каждой достигнутой цели, а кроме того, раз в минуту. После перезагрузки откроется последнее сохранённое состояние.', // ru-review
    'The platform is saved in your browser a couple of seconds after every command that changes it and after every goal reached, and once a minute besides. Reloading opens the last saved state.',
  ),
  narrow: bi(
    'На телефоне лабораторная тоже запускается, но шаги, узлы платформы и терминал встают на экране друг под другом, а длинные команды придётся набирать на экранной клавиатуре, поэтому удобнее работать на компьютере.', // ru-review
    'The lab starts on a phone as well, but the steps, the platform’s nodes and the terminal stack one under another on the screen, and long commands have to be typed on the on-screen keyboard, so a computer is more comfortable.',
  ),
  sample: bi('Так выглядит вывод платформы в этой лабораторной:', 'This is what the platform prints in this lab:'),
  done: bi('Все цели лабораторной достигнуты, раздел пройден.', 'Every goal of the lab is reached, the section is complete.'),
  goalsNote: bi('Цели отмечаются сами, когда платформа приходит в нужное состояние. Щёлкните по цели, чтобы увидеть подсказку.', 'Goals tick by themselves once the platform reaches the state they describe. Click a goal for a hint.'),
  typeLabel: bi('Набрать в терминале', 'Type it into the terminal'),
  unknown: bi('Такой лабораторной в курсе нет', 'This course has no such lab'),
  examTitle: bi('Платформа экзамена', 'The exam platform'),
  queue: {
    title: bi('Очередь обращений', 'Ticket queue'),
    open: bi('открыто', 'open'),
    closed: bi('закрыто', 'closed'),
    waiting: bi('Следующее обращение поступит, как только платформа будет к нему готова.', 'The next ticket arrives as soon as the platform is ready for it.'),
    left: bi('Ещё обращений в очереди: {n}', 'Tickets still in the queue: {n}'),
  },
};

const NARROW = 700;

export function mountCozyLab(el: HTMLElement, props: { lab: string; mode?: 'lesson' | 'exam' }, ctx: WidgetCtx, labs: Record<string, CozyLab>): Mounted {
  clear(el);
  const lab = labs[props.lab];
  if (!lab) {
    el.append(h('p.err', {}, `${t(L.unknown)}: ${props.lab}`));
    return { dispose() {} };
  }
  if (props.mode === 'exam' || ctx.exam) return mountExam(el, ctx.examTasks ? drawnFiles(lab, ctx.examTasks) : lab, ctx);

  const card = h('section.ckl-card', { 'aria-label': t(lab.title) });
  const doneLine = h('p.ckl-done', { role: 'status', hidden: true }, t(L.done));
  el.append(card);
  let overlay: HTMLElement | null = null;
  let workshop: Mounted | null = null;
  let completed = false;
  let startBtn: HTMLButtonElement | null = null;
  // While the lab window is open, the lesson under it is out of reach for the keyboard and
  // screen readers, the focus goes into the window and, on closing, back to the button that
  // opened it (review round 23.12.2026, ДОС-1/2).
  const app = () => document.getElementById('app');
  const shut = (on: boolean) => { const a = app(); if (a && !a.contains(overlay)) a.inert = on; };
  const onComplete = () => {
    if (completed) return;
    completed = true;
    doneLine.hidden = false;
    ctx.complete();
  };

  const renderCard = () => {
    clear(card);
    card.append(h('h3', {}, t(lab.title)), h('p', {}, ...renderInline(t(lab.intro))));
    // On a phone the lab starts as well (the exam runs the same platform there); the note says
    // what is harder on a small screen, and the sample shows what the lab is about (persona report reviews/C1/15-olga).
    const narrow = window.innerWidth < NARROW;
    if (narrow) card.append(h('p.small.ckl-narrow', {}, t(L.narrow)));
    {
      const btn = h('button.btn.primary', { type: 'button' }, t(overlay ? L.open : L.start)) as HTMLButtonElement;
      startBtn = btn;
      btn.addEventListener('click', open);
      // Available even when a corrupt checkpoint prevented WASM from booting.
      const reset = resetButton(async () => {
        const [{ resetPlatform }, { platformScope }] = await Promise.all([import('./stage'), import('./state/checkpoint')]);
        await resetPlatform(platformScope(lab, false), lab.id);
      }, t(L.resetFailed));
      card.append(btn, reset, h('p.small.muted', {}, t(L.note)));
      if (narrow && lab.sample) card.append(h('p.small', {}, t(L.sample)), h('pre.ckl-sample', {}, h('code', {}, `$ ${lab.sample.command}\n${lab.sample.output}`)));
    }
    card.append(doneLine);
  };

  // The lab closes only by its own «back» button: Escape also closes the «Act as» list,
  // an editor's prompt or a popover, and a stray Escape must not drop the learner out of
  // the lab (personas C1, 17.12.2026).
  const close = () => {
    if (!overlay) return;
    overlay.hidden = true;
    document.body.classList.remove('ckl-open');
    shut(false);
    renderCard();
    startBtn?.focus();
  };

  async function open() {
    if (overlay) {
      overlay.hidden = false;
      document.body.classList.add('ckl-open');
      shut(true);
      overlay.querySelector<HTMLElement>('.ckl-back')?.focus();
      return;
    }
    const [{ mountWorkshop }, { cozyStage }] = await Promise.all([import('../workshop/shell'), import('./stage')]);
    const back = h('button.btn.small.ckl-back', { type: 'button' }, `← ${t(L.back)}`);
    back.addEventListener('click', close);
    const body = h('div.ckl-body');
    overlay = h('div.ckl-overlay', { role: 'dialog', 'aria-modal': 'true', 'aria-label': t(lab.title) }, h('div.ckl-top', {}, back, h('b', {}, t(lab.title))), body);
    document.body.append(overlay);
    document.body.classList.add('ckl-open');
    shut(true);
    back.focus();
    workshop = mountWorkshop(body, {
      landing: { title: lab.title, intro: lab.intro, note: L.note, start: L.start },
      parts: lab.parts,
      stage: () => cozyStage({ lab, onComplete }),
      typeLabel: L.typeLabel,
      goalsNote: L.goalsNote,
      partKey: `ckl-part:${lab.id}`,
      ...(lab.tickets?.length ? { queue: L.queue } : {}),
      debugGlobal: '__cozyLab',
      autostart: true,
      describe: `Cozystack lab ${lab.id}`,
    });
  }

  renderCard();
  // A reset asked from this lab reloaded the page: open the lab again, so that the clean
  // platform starts in front of the learner with its progress line (stage.ts resetPlatform).
  try {
    if (sessionStorage.getItem('ckl-reopen') === lab.id) { sessionStorage.removeItem('ckl-reopen'); void open(); }
  } catch { /* no session storage: the card waits for a click */ }
  const onResize = () => { if (!overlay || overlay.hidden) renderCard(); };
  let rt = 0;
  const resize = () => { clearTimeout(rt); rt = window.setTimeout(onResize, 200); };
  window.addEventListener('resize', resize);

  return {
    dispose() {
      window.removeEventListener('resize', resize);
      workshop?.dispose();
      overlay?.remove();
      if (overlay) shut(false);
      document.body.classList.remove('ckl-open');
    },
    describe: () => `${t(lab.title)}. ${t(lab.intro)}${completed ? ` ${t(L.done)}` : ''}`,
  };
}

/** The exam lab with only the files of the tasks this attempt drew (CozyLab.taskFiles). */
export function drawnFiles(lab: CozyLab, tasks: string[]): CozyLab {
  // An exam lab whose preparation depends on the drawn tasks (C2: the tickets, the stuck package) builds it here.
  if (lab.drawn) lab = { ...lab, ...lab.drawn(tasks) };
  if (!lab.taskFiles || !lab.files) return lab;
  const map = lab.taskFiles;
  return { ...lab, files: Object.fromEntries(Object.entries(lab.files).filter(([name]) => !map[name] || tasks.includes(map[name]))) };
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
