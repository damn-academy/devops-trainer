// The widget `deep.step`: one hands-on step of a theory lesson, on the
// lesson's one real machine. A lesson of the Kubernetes Deep Dive course is a
// run of short portions — a few paragraphs, then one to three commands — and
// the machine must keep its state from the first step to the last, so all the
// step sections of a lesson share one lab session (one emulator, one
// terminal). The terminal follows the reader: it sits in the step on screen,
// and a step that has not got it offers to bring it over.
//
// Goals are judged exactly as in `linux.lab` (reallab/spec.ts goalFacts +
// core/check.ts evaluateCheck) on the facts of the lab machines and the
// lab's probes; a passed goal shows the lead's explanation under it.
//
// Loaded on first mount only (index.ts wraps it in lazyWidget).

import { evaluateCheck } from '../../../core/check';
import { clear, h, icon, toast } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import { prose } from '../../../app/common';
import { store } from '../../../core/store';
import type { Facts, Mounted, WidgetCtx } from '../../../core/types';
import { shouldAutostart } from '../../../engine/v86/component';
import type { ConsoleHandle } from '../../../engine/v86/console';
import { browserProvider } from '../../../engine/lab/browser';
import type { LabSession } from '../../../engine/lab/provider';
import '../../../engine/v86/v86.css';
import '../../linux/reallab/reallab.css';
import './step.css';
import { goalFacts, goalPredicates, labSpecOf, probeOnly, type RealLabProps } from '../../linux/reallab/spec';
import type { DeepGoal } from '../lab';

export interface StepProps {
  /** The lesson's lab: the same object in every step of the lesson. */
  lab: RealLabProps & { id: string };
  /** Ids of the lab's goals this step shows, in order. */
  tasks: string[];
  intro?: Bi;
}

const T = {
  start: bi('Запустить машину урока', 'Start the lesson’s machine'),
  booting: bi('Машина урока загружается…', 'The lesson’s machine is booting…'),
  ready: bi('Машина урока готова. Этот терминал общий для всех заданий урока, и всё, что вы сделали в прошлых заданиях, на ней сохранилось.', 'The lesson’s machine is ready. This terminal is shared by all tasks of the lesson, and everything you did in the earlier tasks is still on it.'),
  elsewhere: bi('Терминал машины урока сейчас открыт в другом задании.', 'The lesson’s terminal is open in another task right now.'),
  bring: bi('Открыть терминал здесь', 'Open the terminal here'),
  failed: bi('Машина урока не запустилась.', 'The lesson’s machine did not start.'),
  check: bi('Проверить', 'Check'),
  reset: bi('Сбросить машину', 'Reset the machine'),
  resetDone: bi('Машина урока возвращена к началу.', 'The lesson’s machine is back at the start.'),
  hint: bi('Подсказка', 'Hint'),
  done: bi('Все цели этого задания выполнены.', 'Every goal of this task is done.'),
};

interface Step {
  slot: HTMLElement;
  claim(): void;
  /** The terminal arrived or left. */
  owner(mine: boolean): void;
  state(): void;
  check(): Promise<void>;
  /** The step still has a goal to pass. */
  open(): boolean;
  /** The step's element, to order the steps as the page shows them. */
  el: HTMLElement;
  visible: boolean;
}

/** One lab session per lesson and lab, shared by the steps mounted on the page. */
class Hub {
  session: LabSession | null = null;
  ready = false;
  starting: Promise<void> | null = null;
  error = '';
  term = h('div.lab-term-box.v86-term.ds-term');
  console: ConsoleHandle | null = null;
  steps = new Set<Step>();
  holder: Step | null = null;
  startFacts = new Map<string, Facts>();
  private checking = false;

  constructor(
    readonly key: string,
    readonly props: RealLabProps,
  ) {}

  get main(): string {
    return this.props.machines[0].name;
  }

  attach(s: Step): void {
    this.steps.add(s);
    if (!this.holder) this.give(s);
    else s.owner(false);
  }

  detach(s: Step): void {
    this.steps.delete(s);
    if (this.holder === s) {
      this.holder = null;
      const next = [...this.steps].find((x) => x.visible) ?? [...this.steps][0];
      if (next) this.give(next);
    }
    if (!this.steps.size) {
      HUBS.delete(this.key);
      const session = this.session;
      this.console?.dispose();
      if (session) void session.persist().catch(() => undefined).finally(() => session.dispose());
    }
  }

  give(s: Step): void {
    if (this.holder && this.holder !== s) this.holder.owner(false);
    this.holder = s;
    s.slot.append(this.term);
    s.owner(true);
    if (this.ready) this.console?.focus();
  }

  start(): Promise<void> {
    if (this.starting) return this.starting;
    this.starting = (async () => {
      this.steps.forEach((s) => s.state());
      try {
        const s = await browserProvider.start(labSpecOf(this.props, this.key), { key: this.key });
        this.session = s;
        for (const m of this.props.machines) {
          const lm = s.machine(m.name);
          const mine = this.props.tasks.filter((g) => (g.on ?? this.main) === m.name);
          lm.watchPredicates(mine.flatMap(goalPredicates));
          for (const g of mine) lm.watchPaths((this.props.watch?.[g.id] ?? []).filter((w) => w.startsWith('/')));
          if (lm.bootFrom === 'image') this.startFacts.set(m.name, await lm.facts());
        }
        const main = s.machine(this.main);
        main.on((ev) => {
          if (ev.t === 'cmd.done' || ev.t === 'machine.reboot') this.schedule(ev.t === 'machine.reboot' ? 3000 : 250);
        });
        this.console = await main.mountTerminal(this.term, { rows: this.props.rows ?? 16, inputReady: () => this.ready });
        this.ready = true;
      } catch (e) {
        this.error = (e as Error).message;
        this.starting = null;
      }
      this.steps.forEach((x) => x.state());
      if (this.ready) {
        this.console?.focus();
        this.schedule(0);
      }
    })();
    return this.starting;
  }

  private timer = 0;
  schedule(ms: number): void {
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.checkHolder(), ms);
  }

  /**
   * After a command one step is judged, because probes cost seconds in emulation: the step that holds
   * the terminal, or, once its goals are done, the first step on the page that still has a goal. A learner
   * who went on typing in the terminal of the step above passed nothing in the next step (report of 29.12.2026).
   */
  judged(): Step | null {
    if (!this.holder) return null;
    if (this.holder.open()) return this.holder;
    const order = [...this.steps].sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    return order.find((x) => x.open()) ?? null;
  }

  private async checkHolder(): Promise<void> {
    const step = this.judged();
    if (!this.ready || this.checking || !step) return;
    this.checking = true;
    try {
      await step.check();
    } finally {
      this.checking = false;
    }
  }

  async facts(name: string, pending: DeepGoal[]): Promise<Facts> {
    return goalFacts(this.props, name, this.session!.machine(name), pending);
  }
}

const HUBS = new Map<string, Hub>();

export function mountDeepStep(root: HTMLElement, raw: unknown, ctx?: WidgetCtx): Mounted {
  const props = raw as StepProps;
  const lessonKey = `${ctx?.lessonId ?? 'page'}/${props.lab.id}`;
  let hub = HUBS.get(lessonKey);
  if (!hub) HUBS.set(lessonKey, (hub = new Hub(lessonKey, props.lab)));
  const H = hub;
  const all = props.lab.tasks as DeepGoal[];
  const tasks = props.tasks.map((id) => all.find((g) => g.id === id)).filter((g): g is DeepGoal => !!g);
  const key = ctx?.lessonId ? `${ctx.lessonId}/${ctx.sectionId ?? 'step'}` : `page/${props.lab.id}`;
  const passed = new Set(tasks.filter((x) => store.state.tasks[`${key}/${x.id}`]).map((x) => x.id));
  const hintsShown = new Map<string, number>();
  let disposed = false;
  let completed = passed.size === tasks.length && tasks.length > 0;

  const goals = h('ol.lab-goals');
  const checkLine = h('div.lab-status', { 'aria-live': 'polite' });
  const status = h('div.v86-status', { 'aria-live': 'polite' });
  const slot = h('div.ds-slot');
  const checkBtn = h('button.btn.ghost.small', { type: 'button', disabled: true }, icon('check'), t(T.check));
  const resetBtn = h('button.btn.ghost.small', { type: 'button', disabled: true }, icon('repeat'), t(T.reset));
  const left = h('div.lab-left', {}, props.intro ? prose(props.intro) : null, goals, checkLine);
  const right = h('div.lab-right', {}, h('div.lab-bar', {}, h('span.rl-actions', {}, checkBtn, resetBtn)), slot, status);
  root.replaceChildren(h('div.lab.v86-lab.ds-step', {}, left, right));

  const renderGoals = () => {
    clear(goals);
    const current = tasks.find((x) => !passed.has(x.id));
    for (const task of tasks) {
      const done = passed.has(task.id);
      const li = h('li.goal', { class: [done ? 'done' : '', task === current ? 'current' : ''].filter(Boolean).join(' '), 'data-task': task.id });
      const body = h('div.goal-body', {}, prose(task.prompt, 'goal-text'));
      li.append(h('span.goal-mark', { 'aria-hidden': 'true' }, done ? '✓' : ''), body);
      if (done && task.explain) body.append(prose(task.explain, 'ds-explain'));
      if (!done && task.chips) body.append(h('div.chips', {}, h('button.chip.cmd', { type: 'button', onclick: () => (step.claim(), H.console?.type(task.chips!)) }, task.chips)));
      if (!done && task.docRef && ctx) {
        const label = task.docRef.label ?? task.docRef.page?.replace(/^man\//, '') ?? '';
        if (label) body.append(h('button.chip.doc', { type: 'button', onclick: () => ctx.openDoc(task.docRef!) }, icon('book'), label));
      }
      if (!done && task === current) {
        const levels = (['H1', 'H2', 'H3', 'H4', 'H5'] as const).filter((x) => task.hints?.[x]);
        const shown = hintsShown.get(task.id) ?? 0;
        const box = h('div.hints');
        levels.slice(0, shown).forEach((x) => box.append(h('div.hint', {}, h('span.hint-tag', {}, x), prose(task.hints![x]!))));
        if (shown < levels.length)
          box.append(
            h('button.btn.ghost.small', {
              type: 'button',
              onclick: () => {
                hintsShown.set(task.id, shown + 1);
                ctx?.record({ kind: 'hint.open', task: `${key}/${task.id}`, hint: levels[shown] });
                renderGoals();
              },
            }, icon('eye'), `${t(T.hint)} ${shown + 1}/${levels.length}`),
          );
        body.append(box);
      }
      goals.append(li);
    }
  };

  const say = (node: HTMLElement | null) => {
    clear(status);
    if (node) status.append(node);
  };

  const step: Step = {
    slot,
    el: root,
    visible: false,
    open: () => !disposed && tasks.some((x) => !passed.has(x.id)),
    claim: () => H.give(step),
    owner(mine) {
      if (disposed) return;
      slot.querySelector('.ds-away')?.remove();
      if (!mine) {
        slot.append(h('div.ds-away', {}, prose(T.elsewhere, 'small muted'), h('button.btn.ghost.small', { type: 'button', onclick: () => step.claim() }, icon('play'), t(T.bring))));
      }
    },
    state() {
      if (disposed) return;
      const busy = !!H.starting && !H.ready;
      checkBtn.toggleAttribute('disabled', !H.ready);
      resetBtn.toggleAttribute('disabled', !H.ready);
      if (H.ready) say(h('p.small.muted', {}, t(T.ready)));
      else if (busy) say(h('p.v86-phase', {}, h('span.v86-spinner', { 'aria-hidden': 'true' }), h('span', {}, t(T.booting))));
      else {
        const btn = h('button.btn.primary', { type: 'button', onclick: () => void H.start() }, icon('play'), t(T.start));
        say(h('div', {}, H.error ? h('p.small.err', {}, `${t(T.failed)} ${H.error}`) : null, btn));
      }
    },
    async check() {
      if (disposed || !H.ready) return;
      const open = tasks.filter((x) => !passed.has(x.id));
      const pending = open.filter((g, i) => i === 0 || probeOnly(H.props, g));
      if (!pending.length) return;
      const by = new Map<string, DeepGoal[]>();
      for (const g of pending) by.set(g.on ?? H.main, [...(by.get(g.on ?? H.main) ?? []), g]);
      let changed = false;
      let why: Bi | undefined;
      try {
        for (const [name, gs] of by) {
          const facts = await H.facts(name, gs);
          for (const g of gs) {
            const r = evaluateCheck(g.check, facts, H.startFacts.get(name));
            if (r.pass) {
              passed.add(g.id);
              changed = true;
              ctx?.record({ kind: 'task.pass', task: `${key}/${g.id}`, lesson: ctx.lessonId, hintLevel: hintsShown.get(g.id) ?? 0, docStep: g.docStep ?? 2, docOpened: false, concepts: g.concepts ?? [] });
            } else if (!why && r.say && g === pending[0]) why = r.say;
          }
        }
      } catch {
        return;
      }
      if (disposed) return;
      clear(checkLine);
      if (why) checkLine.append(h('p.lab-fail', {}, h('span.st-icon.warn', { 'aria-hidden': 'true' }, '!'), prose(why, 'ds-why')));
      if (changed) {
        renderGoals();
        void H.session?.persist();
        if (passed.size === tasks.length) {
          checkLine.append(h('p.lab-ok', {}, h('span.st-icon.ok', { 'aria-hidden': 'true' }, '✓'), t(T.done)));
          if (!completed) {
            completed = true;
            ctx?.complete();
          }
        }
        // A step finished in one go may have passed goals of the next steps on the page too.
        if (passed.size === tasks.length) H.schedule(0);
      }
    },
  };

  checkBtn.addEventListener('click', () => {
    step.claim();
    void step.check();
  });
  resetBtn.addEventListener('click', async () => {
    if (!H.session) return;
    resetBtn.setAttribute('disabled', '');
    const why = await H.session.reset();
    resetBtn.removeAttribute('disabled');
    toast(typeof why === 'string' ? why : t(T.resetDone));
  });

  // The terminal follows the reader: a step that comes into view takes it when its holder is off screen.
  const io =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver((entries) => {
          for (const e of entries) step.visible = e.isIntersecting;
          if (step.visible && H.holder !== step && !H.holder?.visible) step.claim();
        }, { threshold: 0.3 });
  io?.observe(root);

  renderGoals();
  H.attach(step);
  step.state();
  if (!H.starting && !H.error && shouldAutostart(props.lab.autostart)) void H.start();

  return {
    dispose() {
      disposed = true;
      io?.disconnect();
      H.detach(step);
    },
    describe: () => {
      const current = tasks.find((x) => !passed.has(x.id));
      return `deep.step ${props.lab.id}: ${H.ready ? 'ready' : 'idle'}, ${passed.size}/${tasks.length}${current ? ` — ${t(current.prompt)}` : ''}`;
    },
  };
}
