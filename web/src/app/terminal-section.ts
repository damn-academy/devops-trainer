import { lessonGoalSources } from '../engine/terminal/goal-sources';
import { registerFeedbackSnapshot } from '../engine/feedback/data';
import { snapshotForFeedback } from '../engine/terminal/feedback';
// A lab: terminal on a simulated machine with goals checked by state after
// every command (09 §2.5). Hints follow the documentation ladder: DL1–2 full
// command chips and a page fragment as H3, DL3 only the page link and the
// command name, DL4 nothing but "where have you looked?".

import { evaluateCheck } from '../core/check';
import { clear, h, icon, toast } from '../core/dom';
import { bi, fmt, t, UI, type Bi } from '../core/i18n';
import { renderInline } from '../core/markdown';
import { store } from '../core/store';
import type { BlockId, DocStep, Facts, HintLevel, Level, Mounted, Task, TerminalSetup } from '../core/types';
import { refLabel, sourceOf } from '../engine/docs/corpus';
import { effectiveStep, hintPolicy, shouldRecord } from '../engine/docs/ladder';
import { docChip, docFragment, openDoc } from '../engine/docs/viewer';
import { createSimMachine, type SimMachine } from '../engine/terminal/shell';
import { mountTerminal, type TerminalHandle } from '../engine/terminal/widget';
import { attachTermResize } from '../engine/terminal/resize';
import { prose } from './common';
import { externalButton } from '../engine/ai/external-panel';
import { askBox } from './mentor';
import { attachReal, ENGINE_L, taskOnSim, taskRunsOn, enginePref, isReal, loadEnginePref, offersReal, onEnginePref, realCapability, realFacts, needsReach, setEnginePref, taskOnReal, type K8sEngine, type RealCluster } from './real-engine';
import type { ClusterStatus } from '../engine/kube-wasm/tab-cluster';
import type { ServerClusterStatus } from '../engine/serverlab/cluster';
import { serverLabConfig } from '../engine/serverlab/client';
import type { K8sSetup } from '../engine/kube-lite/state';
import { withRealNodeNames } from '../engine/kube-lite/real-facts';

export interface LabOptions {
  /** Storage key of this lab: lesson id + section id. */
  key: string;
  setup: TerminalSetup;
  tasks: Task[];
  intro?: Bi;
  level: Level;
  block?: BlockId;
  lessonId?: string;
  /** Position of the lesson in its block, for the ladder schedule. */
  index: number;
  count: number;
  /** Exam mode: DL5, no hints, no mentor. */
  exam?: boolean;
  lessonStep?: DocStep;
  /** Show how the terminal's goals are checked (default); an exam shows it above its first terminal only. */
  guide?: boolean;
  /** Keep goals hidden until checked (placement). */
  quietGoals?: boolean;
  onAllDone?(): void;
  onTaskPass?(task: Task): void;
  /** After every check of an unpassed task: the reason its check names for the current state, if any. */
  onTaskCheck?(task: Task, say: Bi | undefined): void;
  /** A terminal on the real cluster in the tab without the engine switch (the lesson's free practice). */
  freeReal?: boolean;
}

/** True when some of the element is inside the viewport. */
function onScreen(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < (window.innerHeight || document.documentElement.clientHeight) && r.height > 0;
}

const TL = {
  sim: bi('в симуляторе', 'in the simulator'),
  passed: bi('Готово', 'Done'),
  nextHint: bi('Подсказка', 'Hint'),
  noHints: bi('На этой ступени подсказок нет: ищите в документации.', 'No hints on this step: look it up in the documentation.'),
  page: bi('Страница', 'Page'),
  step: bi('Документация', 'Documentation'),
  resetDone: bi('Машина возвращена к началу экрана', 'The machine is back at the start of this screen'),
  resetHome: bi('Машина возвращена к началу упражнения, вы снова в домашнем каталоге.', 'The machine is back at the start of the exercise, and you are in your home directory again.'),
  resetStart: bi('Машина возвращена к началу упражнения.', 'The machine is back at the start of the exercise.'),
  loading: bi('Запускаю машину…', 'Starting the machine…'),
  chips: bi('Команда', 'Command'),
  sample: bi('Вывод настоящего кластера на эти команды:', 'What a real cluster printed for these commands:'),
  readOnly: bi('Симулятор не может проверить ни одну цель этого шага, поэтому под целями записан вывод настоящего кластера на те же команды. Прочитайте его, а сами команды выполните на настоящем кластере, когда он будет под рукой.', 'The simulator cannot check any goal of this step, so the goals show what a real cluster printed for the same commands. Read it, and run the commands yourself on a real cluster when you have one at hand.'),
  readNext: bi('Прочитал, дальше', 'Read it, next'),
  redo: bi('Как выполнить это задание ещё раз', 'How to do this task again'),
  resetKept: bi('Машина вернулась к началу этого упражнения. Задания с галочкой остаются засчитанными, но всё, что вы сделали для них на машине, отменено. Если следующее задание опирается на их результат, выполните их снова: под каждым таким заданием открыт блок «Как выполнить это задание ещё раз».', 'The machine is back at the start of this exercise. Tasks with a tick stay counted, but everything you did for them on the machine is undone. If the next task builds on their result, do them again: under each such task the block “How to do this task again” is open.'),
};

/** The sign-in box of the terminal that last asked for the cluster on the company's server. */
let serverSignInHost: HTMLElement | undefined;

export function mountLab(root: HTMLElement, o: LabOptions): Mounted {
  let machine: SimMachine | null = null;
  let term: TerminalHandle | null = null;
  let startSnap: unknown = null;
  let startFacts: Facts | undefined;
  const mountedAt = new Date().toISOString();
  const taskKey = (task: Task) => `${o.key}/${task.id}`;
  const passed = new Set(o.tasks.filter((x) => store.state.tasks[taskKey(x)]).map((x) => x.id));
  const hintsOpened = new Map<string, number>();
  let disposed = false;
  const sourceKey = typeof o.setup.ext?.goalSource === 'string' ? o.setup.ext.goalSource : undefined;
  let unregisterSource: (() => void) | undefined;
  let unsubscribeSource: (() => void) | undefined;
  // The Kubernetes engine of this terminal: the simulator, the real cluster
  // in the tab, or the real cluster on the company's server (real-engine.ts).
  const realOffered = realCapability().ok && (!!o.freeReal || (!o.quietGoals && !sourceKey && offersReal(o.tasks, o.setup.ext?.k8s)));
  // The server's engine is known once the site's server-lab.json is read.
  const serverWanted = !o.freeReal && !o.quietGoals && !sourceKey && offersReal(o.tasks, o.setup.ext?.k8s, 'server');
  let serverOffered = false;
  const offered = (e: K8sEngine) => e === 'sim' || (e === 'real' && (realOffered || !!o.freeReal)) || (e === 'server' && serverOffered);
  let engine: K8sEngine = o.freeReal ? 'real' : offered(enginePref()) ? enginePref() : 'sim';
  let cluster: RealCluster | undefined;
  let clusterEngine: K8sEngine | undefined;
  let unsubscribeCluster: (() => void) | undefined;
  let acquiring = false;
  let generation = 0;
  const onReal = () => isReal(engine);
  // On the real cluster the simulator's worker-N are kuberoot-00000N (real-facts.ts).
  const promptOf = (task: Task): Bi => (onReal() ? { ru: withRealNodeNames(task.prompt.ru), en: withRealNodeNames(task.prompt.en) } : task.prompt);
  const probeReach = needsReach(o.tasks);

  const goals = h('ol.lab-goals');
  // Why number 1 is lit and 2 is not: tasks run in order, the caption says which one is now.
  const progress = h('p.small.muted.lab-progress', { 'aria-live': 'polite' });
  const termBox = h('div.lab-term-box');
  const status = h('div.lab-status', { 'aria-live': 'polite' });
  const readBox = h('div.lab-read', { hidden: true });
  // After "Reset machine" the ticks of done tasks stay, but their effect on the machine is gone.
  const resetNote = h('p.small.lab-reset-note', { hidden: true });
  let afterReset = false;
  let readAck = false;
  const expandBtn = h('button.btn.ghost.small', { type: 'button', 'aria-pressed': 'false' }, t(bi('Расширить терминал', 'Expand terminal')));
  const resetBtn = h('button.btn.ghost.small', { type: 'button' }, icon('repeat'), t(UI.reset));
  // On a phone the expanded terminal covers the goals: a folded copy of them stays above it.
  const goalsMiniTitle = h('summary');
  const goalsMiniList = h('ol.lab-goals-mini-list');
  // A single goal is short: show it at once instead of behind a tap.
  const goalsMini = h('details.lab-goals-mini', { open: o.tasks.length === 1 }, goalsMiniTitle, goalsMiniList);
  const simBtn = h('button.lab-engine-btn', { type: 'button', 'aria-pressed': 'true' }, t(ENGINE_L.sim));
  const realBtn = h('button.lab-engine-btn', { type: 'button', 'aria-pressed': 'false' }, t(ENGINE_L.real));
  const serverBtn = h('button.lab-engine-btn', { type: 'button', 'aria-pressed': 'false' }, t(ENGINE_L.server));
  const nodeLine = h('p.small.muted.lab-node', { 'aria-live': 'polite', hidden: true });
  const engineSlot = h('span.lab-engine-slot');
  function engineBar(): HTMLElement {
    if (o.freeReal) return h('span.lab-env', {}, icon('term'), t(ENGINE_L.real));
    if (!realOffered && !serverOffered) return h('span.lab-env', {}, icon('term'), t(TL.sim));
    return h('div.lab-engine', { role: 'group', 'aria-label': t(ENGINE_L.choose) }, icon('term'), simBtn, realOffered ? realBtn : null, serverOffered ? serverBtn : null);
  }
  simBtn.addEventListener('click', () => setEnginePref('sim'));
  realBtn.addEventListener('click', () => setEnginePref('real'));
  serverBtn.addEventListener('click', () => setEnginePref('server'));
  const showEngine = () => {
    simBtn.setAttribute('aria-pressed', String(engine === 'sim'));
    realBtn.setAttribute('aria-pressed', String(engine === 'real'));
    serverBtn.setAttribute('aria-pressed', String(engine === 'server'));
    el.dataset.engine = engine;
    nodeLine.hidden = !onReal();
  };
  const el = h(
    'div.lab',
    { 'data-exam': o.exam ? 'true' : undefined },
    h('div.lab-left', {}, o.intro ? prose(o.intro) : null, o.guide === false ? null : prose(sourceKey ? bi('Выполняйте цели в связанном терминале этого урока. Проверка получает состояние той машины после каждой команды и отмечает выполненные цели.', 'Complete the goals in the linked terminal in this lesson. Its machine state is checked after each command, and completed goals are marked.') : o.exam
      ? bi('Выполняйте цели в терминале этой задачи: наберите команду и нажмите Enter. После каждой команды тренажёр проверяет состояние машины и отмечает выполненные цели.', 'Complete the goals in this task’s terminal: type a command and press Enter. After every command the trainer checks the machine state and marks completed goals.')
      : bi('Выполняйте цели в терминале этого упражнения. Наберите команду и нажмите Enter. После каждой команды тренажёр проверяет состояние машины и отмечает выполненные цели. Когда все цели выполнены, появится «Все цели выполнены».', 'Complete the goals in this exercise’s terminal. Type a command and press Enter. After every command the trainer checks the machine state and marks completed goals. When all goals pass, “All goals are done” appears.'), 'task-guide'), o.tasks.length ? h('h4.lab-h', {}, t(UI.goals)) : null, o.tasks.length ? progress : null, resetNote, goals, readBox, status),
    h('div.lab-right', {}, h('div.lab-bar', {}, engineSlot, expandBtn, resetBtn), goalsMini, nodeLine, termBox),
  );
  engineSlot.append(engineBar());
  clear(root);
  root.append(el);
  const detachResize = attachTermResize(termBox);

  el.dataset.feedbackLab = o.key;
  const unregisterFeedback = registerFeedbackSnapshot(el, async () => ({
    key: o.key, level: o.level,
    ...(machine ? await snapshotForFeedback(machine, startSnap) : { unavailable: 'Machine is starting' }),
    goals: o.tasks.map(task => ({ id: task.id, prompt: t(task.prompt), check: task.check,
      result: !sourceKey && machine ? evaluateCheck(task.check, machine.factsSync(), startFacts) : null })),
  }));

  const stepFor = (task: Task): DocStep => {
    const source = task.docRef ? sourceOf(task.docRef) : 'man';
    const stored = store.state.docLadder[source];
    const base = { level: o.level, block: o.block ?? '', index: o.index, count: o.count, stored, exam: o.exam, lessonStep: o.lessonStep };
    // The schedule moves the learner's step for the source; a task's own docStep (forcing) applies to that task only.
    const scheduled = effectiveStep(base);
    if (!o.exam && o.block && scheduled < 5 && shouldRecord(scheduled, stored, o.block)) store.record({ kind: 'doc.step', source, step: scheduled, block: o.block });
    return effectiveStep({ ...base, override: task.docStep });
  };

  const renderGoalsMini = (current: Task | undefined) => {
    goalsMiniTitle.textContent = current
      ? o.tasks.length === 1
        ? t(bi('Цель задания', 'Task goal'))
        : t(fmt(bi('Цели: сейчас задание {i} из {n}', 'Goals: now task {i} of {n}'), { i: String(o.tasks.indexOf(current) + 1), n: String(o.tasks.length) }))
      : o.tasks.length === 1 ? t(bi('Цель выполнена', 'Goal done')) : t(bi('Цели: все выполнены', 'Goals: all done'));
    clear(goalsMiniList);
    for (const [i, task] of o.tasks.entries()) {
      const done = passed.has(task.id);
      goalsMiniList.append(h('li', { class: done ? 'done' : task === current ? 'current' : undefined },
        h('span.goal-mark', { 'aria-hidden': 'true' }, done ? '✓' : String(i + 1)),
        prose(promptOf(task), 'goal-text'),
        done ? h('span.sr-only', {}, t(TL.passed)) : null));
    }
  };

  const renderRead = () => {
    clear(readBox);
    const unreadable = !o.exam && o.tasks.length > 0 && !o.tasks.some((x) => passed.has(x.id) || taskRunsOn(x, engine));
    readBox.hidden = !unreadable;
    if (!unreadable) return;
    readBox.append(prose(TL.readOnly));
    if (readAck) return;
    readBox.append(h('button.btn.small', {
      type: 'button',
      onclick: () => {
        readAck = true;
        renderRead();
        status.append(h('p.lab-ok', {}, h('span.st-icon.ok', { 'aria-hidden': 'true' }, '✓'), t(bi('Шаг прочитан.', 'The step is read.'))));
        o.onAllDone?.();
      },
    }, t(TL.readNext)));
  };

  const renderGoals = () => {
    renderRead();
    clear(goals);
    // A task this engine cannot check is passed over: the next one is current.
    const current = o.tasks.find((x) => !passed.has(x.id) && taskRunsOn(x, engine)) ?? o.tasks.find((x) => !passed.has(x.id));
    const idx = current ? o.tasks.indexOf(current) + 1 : o.tasks.length;
    // With one task there is no order to tell.
    progress.hidden = o.tasks.length === 1 && !!current;
    progress.textContent = current
      ? t(fmt(bi('Выполняются по очереди сверху вниз: сейчас задание {i} из {n}.', 'They run in order, top to bottom: now task {i} of {n}.'), { i: String(idx), n: String(o.tasks.length) }))
      : t(bi('Все задания выполнены.', 'All tasks are done.'));
    renderGoalsMini(current);
    for (const [i, task] of o.tasks.entries()) {
      const done = passed.has(task.id);
      const step = stepFor(task);
      const pol = hintPolicy(step);
      const li = h('li.goal', { class: [done ? 'done' : '', task === current ? 'current' : ''].filter(Boolean).join(' '), 'data-task': task.id, 'data-doc-step': step });
      li.append(h('span.goal-mark', { 'aria-hidden': 'true' }, done ? '✓' : String(i + 1)), h('div.goal-body', {}, prose(promptOf(task), 'goal-text')));
      const body = li.querySelector('.goal-body')!;
      if (done) {
        body.append(h('span.sr-only', {}, t(TL.passed)));
        // A done task keeps its way to redo it: after a reset of the machine the next task may need its result again.
        const how = o.exam ? undefined : (task.hints?.H4 ?? task.hints?.H3 ?? task.hints?.H2 ?? task.hints?.H1);
        if (how || (task.chips && !o.exam)) {
          const chips = task.chips && !o.exam ? (onReal() ? withRealNodeNames(task.chips) : task.chips) : undefined;
          body.append(h('details.goal-redo.small', { open: afterReset }, h('summary', {}, t(TL.redo)), how ? prose(how) : null,
            chips ? h('div.chips', { 'aria-label': t(TL.chips) }, h('button.chip.cmd', { type: 'button', onclick: () => term?.type(chips) }, chips)) : null));
        }
        goals.append(li);
        continue;
      }
      if (!onReal() && !sourceKey) {
        const r = taskOnSim(task);
        if (!r.runs) body.append(h('p.goal-engine.small', { 'data-real': 'real-only' }, h('strong', {}, t(ENGINE_L.realOnly)), '. ', t(r.why!)));
        const sample = !r.runs && !o.exam && task.real && 'sample' in task.real ? task.real.sample : undefined;
        if (sample) body.append(h('p.goal-sample-h.small', {}, t(TL.sample)), h('pre.goal-sample', { 'data-task': task.id }, sample));
      }
      if (onReal()) {
        const r = taskOnReal(task, engine);
        if (!r.runs) body.append(h('p.goal-engine.small', { 'data-real': 'sim-only' }, h('strong', {}, t(ENGINE_L.simOnly)), '. ', t(r.why!)));
        else if (r.missing) body.append(h('p.goal-engine.small', { 'data-real': 'images' }, h('strong', {}, t(ENGINE_L.needsImages)), '. ', t(bi(`Заданию нужны образы ${r.missing.join(', ')}, а узлу этой вкладки их взять негде: в его наборе образов их нет. Поды останутся в ImagePullBackOff, поэтому задание лучше выполнить в симуляторе.`, `The task needs ${r.missing.join(', ')}, and the node of this tab has nowhere to get them: they are not in its image set. Its pods would stay in ImagePullBackOff, so do the task in the simulator.`))));
      }
      const meta = h('div.goal-meta');
      if (task.docRef && pol.docref) meta.append(docChip({ ...task.docRef, gloss: task.docRef.gloss ?? task.hints?.H3 ?? task.hints?.H2 }));
      if (task.docRef && step === 3) meta.append(h('button.docref', { type: 'button', onclick: () => openDoc({ page: task.docRef!.page, url: task.docRef!.url }, { mode: 'page', via: 'docref' }) }, icon('doc'), h('span', {}, `${t(TL.page)}: ${refLabel({ page: task.docRef.page, url: task.docRef.url })}`)));
      body.append(meta);
      if (task.chips && pol.chips !== 'none' && !o.exam) {
        const chips = onReal() ? withRealNodeNames(task.chips) : task.chips;
        const words = pol.chips === 'name' ? [chips.split(/\s+/)[0]] : [chips];
        body.append(
          h(
            'div.chips',
            { 'aria-label': t(TL.chips) },
            ...words.map((w) => h('button.chip.cmd', { type: 'button', onclick: () => term?.type(pol.chips === 'name' ? w + ' ' : chips) }, w)),
          ),
        );
      }
      if (task === current && !o.exam) body.append(hintsFor(task, step));
      goals.append(li);
    }
  };

  const hintsFor = (task: Task, step: DocStep): HTMLElement => {
    const pol = hintPolicy(step);
    const box = h('div.hints');
    const shown = hintsOpened.get(task.id) ?? 0;
    const available = pol.allowed.filter((hl) => task.hints?.[hl] || (hl === 'H3' && task.docRef && pol.h3 !== 'text'));
    const renderHint = (hl: HintLevel) => {
      if (hl === 'H3' && task.docRef && pol.h3 === 'fragment') {
        const fragment = docFragment({ ...task.docRef, gloss: task.docRef.gloss ?? task.hints?.H2 });
        return h('div', {}, ...(fragment ? [fragment] : []), ...(task.hints?.H3 ? [prose(task.hints.H3)] : []));
      }
      if (hl === 'H3' && task.docRef && pol.h3 === 'link')
        return h('p', {}, t(bi('Ответ — на этой странице: ', 'The answer is on this page: ')), docChip({ page: task.docRef.page, url: task.docRef.url, label: refLabel({ page: task.docRef.page, url: task.docRef.url }) }));
      return prose(task.hints![hl]!);
    };
    available.slice(0, shown).forEach((hl, i) => box.append(h('div.hint', {}, h('span.hint-tag', {}, t(bi(`Подсказка ${i + 1} из ${available.length}`, `Hint ${i + 1} of ${available.length}`))), renderHint(hl))));
    if (shown < available.length) {
      const next = available[shown];
      box.append(
        h(
          'button.btn.ghost.small',
          {
            type: 'button',
            onclick: () => {
              hintsOpened.set(task.id, shown + 1);
              store.record({ kind: 'hint.open', task: taskKey(task), hint: next });
              renderGoals();
            },
          },
          icon('eye'),
          t(bi(`Подсказка ${shown + 1} из ${available.length}`, `Hint ${shown + 1} of ${available.length}`)),
        ),
      );
    }
    if (!available.length && step >= 4) {
      box.append(h('p.muted.small', {}, t(TL.noHints)));
      if (task.docRef) box.append(docChip({ ...task.docRef, gloss: task.docRef.gloss ?? task.hints?.H3 ?? task.hints?.H2 }));
    }
    if (shown >= available.length && available.length > 0) box.append(externalButton({ lessonId: o.lessonId, level: o.level, task: t(task.prompt) }));
    if (pol.mentor !== 'off') box.append(askBox({ mode: pol.mentor === 'docs' ? 'docs' : 'practice', level: o.level, lessonId: o.lessonId, task: { id: taskKey(task), prompt: t(task.prompt), solutionTokens: task.solutionTokens, docRef: task.docRef } }));
    return box;
  };

  const docOpenedFor = (task: Task) => {
    const page = task.docRef?.page ?? task.docRef?.url;
    return !!page && store.state.docTrail.some((d) => d.page === page && d.at >= mountedAt);
  };

  // A goal the current engine cannot check (realOnly in the simulator,
  // simOnly on the real cluster) does not hold the step back outside an exam:
  // the step is done when every goal this engine can check has passed.
  // A step none of whose goals this engine can check would never close that
  // way: outside an exam it shows the recorded output under its goals and
  // closes when the learner presses "Read it, next".
  const stepDone = () => o.tasks.length > 0 && o.tasks.every((x) => passed.has(x.id) || (!o.exam && !taskRunsOn(x, engine))) && (readAck || o.tasks.some((x) => passed.has(x.id) || taskRunsOn(x, engine)));

  const check = async (attempted = false) => {
    if (!machine) return;
    const source = sourceKey && o.lessonId ? lessonGoalSources.get(o.lessonId, sourceKey) : undefined;
    if (sourceKey && !source) return;
    const gen = generation;
    let facts: Facts;
    try {
      facts = await (source ? source.facts() : onReal() && cluster ? realFacts(machine, cluster, { reach: probeReach }) : machine.facts());
    } catch (e) {
      if (onReal()) { status.replaceChildren(h('p.lab-fail', {}, String(e))); return; }
      throw e;
    }
    if (disposed || gen !== generation) return;
    const initial = source?.initial ?? startFacts;
    let changed = false;
    const failures: { task: Task; say: string }[] = [];
    for (const task of o.tasks) {
      if (passed.has(task.id)) continue;
      if (!taskRunsOn(task, engine)) continue;
      const r = evaluateCheck(task.check, facts, initial);
      if (r.pass) {
        passed.add(task.id);
        changed = true;
        const step = stepFor(task);
        const hl = hintsOpened.get(task.id) ?? 0;
        store.record({ kind: 'task.pass', task: taskKey(task), lesson: o.lessonId, hintLevel: hl, docStep: step, docOpened: docOpenedFor(task), concepts: task.concepts ?? [], source: task.docRef ? sourceOf(task.docRef) : undefined });
        o.onTaskPass?.(task);
      } else {
        o.onTaskCheck?.(task, r.say);
        if (r.say) failures.push({ task, say: t(r.say) });
      }
    }
    clear(status);
    if (attempted && !o.exam) for (const failure of failures) status.append(h('p.lab-fail', { 'data-task': failure.task.id }, h('strong', {}, t(failure.task.prompt)), ' ', h('span', {}, ...renderInline(failure.say))));
    const pending = o.tasks.find(task => !passed.has(task.id) && (o.exam || taskRunsOn(task, engine)));
    if (attempted || !pending) el.dataset.feedbackFailed = String(!!pending);
    if (pending && attempted && !o.exam) status.append(externalButton({ lessonId: o.lessonId, level: o.level, task: t(pending.prompt) }));
    if (changed) {
      renderGoals();
      if (stepDone()) {
        status.append(h('p.lab-ok', {}, h('span.st-icon.ok', { 'aria-hidden': 'true' }, '✓'), t(bi('Все цели выполнены.', 'All goals are done.'))));
        o.onAllDone?.();
      }
    }
  };

  const teardown = () => {
    unregisterSource?.();
    unregisterSource = undefined;
    term?.dispose();
    machine?.dispose();
    term = null;
    machine = null;
    clear(termBox);
  };

  const mountTerm = async (fresh: SimMachine, real: boolean) => {
    machine = fresh;
    if (o.lessonId) unregisterSource = lessonGoalSources.register(o.lessonId, o.key, { facts: () => (real && cluster ? realFacts(fresh, cluster, { reach: probeReach }) : fresh.facts()), initial: startFacts! });
    clear(termBox);
    term = await mountTerminal(termBox, {
      machine: fresh,
      rows: 14,
      onCommand: () => {
        if (!real) void fresh.snapshot().then((sn) => store.saveSnapshot(o.key, sn));
        void check(true);
        if (o.lessonId) lessonGoalSources.changed(o.lessonId, o.key);
      },
      onDoc: (ref) => openDoc(ref, { mode: 'page', via: 'terminal', keepFocus: true }),
    });
    // A blinking cursor in the box that just appeared answers "where do I type?" before it is asked.
    // Keep hands off when the learner has deliberately focused something else on the page.
    // The page must not jump to the terminal: the jump carried the learner past
    // the lesson text above it, which then never counted as read (learner
    // report, 10.12.2026). A terminal off the screen does not take the keyboard
    // at all, so keys do not go into a box the learner cannot see.
    if ((!document.activeElement || document.activeElement === document.body) && onScreen(termBox)) term.focus({ preventScroll: true });
    if (stepDone()) o.onAllDone?.();
    void check();
  };

  // ── the real cluster: in the tab or on the company's server ──
  const onServer = () => engine === 'server';
  const panel = (...children: (Node | string | null)[]) => {
    clear(termBox);
    termBox.append(h('div.lab-real-panel', {}, ...children));
  };
  const backBtn = () => (o.freeReal ? null : h('button.btn.ghost.small', { type: 'button', onclick: () => setEnginePref('sim') }, t(ENGINE_L.back)));
  const MARK_L: Record<string, Bi> = {
    'checkpoint loaded': bi('узел загружен из снимка', 'the node is loaded from its snapshot'),
    'apiserver ready': bi('API-сервер отвечает', 'the API server answers'),
    'emulator started': bi('эмулятор узла запущен', 'the node emulator runs'),
    'fresh heartbeat': bi('узел подключился к кластеру', 'the node has joined the cluster'),
  };
  const marksText = (m: Record<string, number>) => Object.entries(m).filter(([k]) => k in MARK_L).map(([k, v]) => `${t(MARK_L[k])} (${Math.round(v / 1000)} ${t(bi('с', 's'))})`).join(', ');
  const take = async () => {
    if (!cluster || acquiring) return;
    acquiring = true;
    const gen = ++generation;
    teardown();
    // On the server the lab may first ask the learner to sign in, below the message.
    panel(h('p.muted.small', {}, t(cluster.status.phase === 'ready' ? ENGINE_L.preparing : onServer() ? ENGINE_L.serverStarting : ENGINE_L.starting)), onServer() ? signIn : null);
    if (onServer()) serverSignInHost = signIn;
    try {
      await cluster.acquire(o.key, (o.setup.ext?.k8s ?? {}) as K8sSetup, o.setup.files, o.setup.user);
      if (gen !== generation || disposed || !onReal()) return;
      const fresh = await createSimMachine(o.setup);
      attachReal(fresh, cluster);
      // The server's space also gives the exercise its forge, pipeline runner and Argo CD.
      if (cluster.kind === 'server') await cluster.provide(fresh, o.setup);
      startSnap = null;
      startFacts = await realFacts(fresh, cluster, { reach: probeReach });
      if (gen !== generation || disposed || !onReal()) { fresh.dispose(); return; }
      await mountTerm(fresh, true);
    } catch (e) {
      panel(h('p.lab-fail', {}, t(onServer() ? ENGINE_L.serverFailed : ENGINE_L.failed), ' ', String(e)), backBtn());
    } finally {
      acquiring = false;
    }
  };
  // Where the server lab asks the learner to sign in, when it has to.
  const signIn = h('div.lab-signin');
  const onClusterStatus = (s: ClusterStatus | ServerClusterStatus) => {
    const progress = 'progress' in s && s.progress ? s.progress : marksText(s.marks);
    nodeLine.textContent = s.phase === 'ready' ? `${t(s.nodeUp ? ENGINE_L.nodeUp : ENGINE_L.nodeWait)}. ${marksText(s.marks)}` : progress;
    if (!onReal() || acquiring) return;
    if (s.phase === 'starting') panel(h('p.muted.small', {}, t(onServer() ? ENGINE_L.serverStarting : ENGINE_L.starting), ' ', progress), onServer() ? signIn : null);
    else if (s.phase === 'failed') panel(h('p.lab-fail', {}, t(onServer() ? ENGINE_L.serverFailed : ENGINE_L.failed), ' ', s.error ?? ''), onServer() ? h('div.kx-row', {}, h('button.btn.primary.small', { type: 'button', onclick: () => void cluster?.start().catch(() => undefined) }, t(ENGINE_L.serverStart)), backBtn()) : backBtn());
    else if (s.phase === 'idle' && onServer()) {
      panel(prose(ENGINE_L.serverCost), h('div.kx-row', {}, h('button.btn.primary.small', { type: 'button', onclick: () => void take() }, t(ENGINE_L.serverStart)), backBtn()));
    } else if (s.phase === 'idle') {
      const cap = realCapability();
      const workers = ((o.setup.ext?.k8s ?? {}) as K8sSetup).workers ?? 1;
      panel(prose(ENGINE_L.cost), workers > 1 ? prose(ENGINE_L.workers(workers)) : null, cap.warn ? prose(cap.warn) : null, h('div.kx-row', {}, h('button.btn.primary.small', { type: 'button', onclick: () => void take() }, t(ENGINE_L.start)), backBtn()));
    } else if (s.owner !== o.key) {
      teardown();
      panel(prose(ENGINE_L.busy), h('div.kx-row', {}, h('button.btn.primary.small', { type: 'button', onclick: () => void take() }, t(ENGINE_L.take)), backBtn()));
    } else if (!machine) void take();
  };
  const startReal = async () => {
    if (!cluster || clusterEngine !== engine) {
      unsubscribeCluster?.();
      clusterEngine = engine;
      if (engine === 'server') {
        const [{ serverCluster }, { signInServerLab }] = await Promise.all([import('../engine/serverlab/cluster'), import('../engine/serverlab/signin')]);
        // The page's one server cluster signs in where the terminal that started it shows its panel.
        // An exercise that needs several worker nodes gets a cluster of that many.
        cluster = serverCluster(() => signInServerLab(serverSignInHost ?? signIn), Math.max(1, ((o.setup.ext?.k8s ?? {}) as K8sSetup).workers ?? 1));
        serverSignInHost = signIn;
      } else cluster = (await import('../engine/kube-wasm/tab-cluster')).tabCluster();
      unsubscribeCluster = cluster.subscribe(onClusterStatus);
    } else onClusterStatus(cluster.status);
  };

  const start = async () => {
    const gen = ++generation;
    teardown();
    showEngine();
    renderGoals();
    if (onReal()) return startReal();
    termBox.append(h('p.muted.small', {}, t(TL.loading)));
    const fresh = await createSimMachine(o.setup);
    startSnap = await fresh.snapshot();
    startFacts = await fresh.facts();
    const saved = await store.loadSnapshot<unknown>(o.key);
    if (saved) {
      try {
        await fresh.restore(saved);
        if (o.exam) termBox.before(h('p.exam-resumed', { role: 'status' }, t(bi('Состояние машины восстановлено из сохранённой попытки.', 'The machine state has been restored from a saved attempt.'))));
      } catch {
        await fresh.restore(startSnap);
      }
    }
    if (disposed || gen !== generation) { fresh.dispose(); return; }
    await mountTerm(fresh, false);
  };

  expandBtn.addEventListener('click', () => {
    const expanded = el.classList.toggle('lab-expanded');
    expandBtn.setAttribute('aria-pressed', String(expanded));
    expandBtn.textContent = t(expanded ? bi('Вернуть обычный размер', 'Restore size') : bi('Расширить терминал', 'Expand terminal'));
    // On a phone the expanded terminal covers the screen: the page under it must not scroll.
    document.documentElement.classList.toggle('lab-fullscreen', expanded && window.matchMedia?.('(max-width: 600px)').matches);
  });

  resetBtn.addEventListener('click', async () => {
    if (onReal()) {
      if (machine && window.confirm(t(bi('Вернуть настоящий кластер к началу этого упражнения? Всё, что вы в нём создали, будет удалено.', 'Return the real cluster to the start of this exercise? Everything you created in it will be deleted.')))) await take();
      return;
    }
    if (!machine || !startSnap) return;
    if (!window.confirm(t(bi('Вернуть машину к исходному состоянию? Изменения файлов и настроек будут потеряны.', 'Restore the initial machine state? File and configuration changes will be lost.')))) return;
    await machine.restore(startSnap);
    store.saveSnapshot(o.key, startSnap, 0);
    // Say so in the terminal too: the prompt alone does not show that the shell is back home.
    const after = machine.factsSync();
    const atHome = !!after.vars.HOME && after.cwd === after.vars.HOME;
    term?.reset(t(atHome ? TL.resetHome : TL.resetStart));
    afterReset = passed.size > 0;
    resetNote.textContent = t(TL.resetKept);
    resetNote.hidden = !afterReset;
    renderGoals();
    void check();
    if (o.lessonId) lessonGoalSources.changed(o.lessonId, o.key);
    toast(t(TL.resetDone));
  });

  if (sourceKey && o.lessonId) unsubscribeSource = lessonGoalSources.subscribe(o.lessonId, sourceKey, () => { void check(); });
  const follow = (e: K8sEngine) => {
    const next = offered(e) ? e : 'sim';
    if (next !== engine) { engine = next; void start(); }
  };
  const unsubscribeEngine = (realOffered || serverWanted) && !o.freeReal ? onEnginePref(follow) : undefined;
  if (realOffered && !o.freeReal) void loadEnginePref().then(follow);
  if (serverWanted) {
    void serverLabConfig().then(async (cfg) => {
      if (!cfg || disposed) return;
      serverOffered = true;
      engineSlot.replaceChildren(engineBar());
      showEngine();
      follow(await loadEnginePref());
    });
  }
  renderGoals();
  void start();

  return {
    dispose() {
      unregisterFeedback();
      unregisterSource?.();
      unsubscribeSource?.();
      unsubscribeEngine?.();
      unsubscribeCluster?.();
      disposed = true;
      detachResize();
      if (el.classList.contains('lab-expanded')) document.documentElement.classList.remove('lab-fullscreen');
      term?.dispose();
      machine?.dispose();
    },
    describe: () => {
      const current = o.tasks.find((x) => !passed.has(x.id));
      return `${t(bi('Лаборатория', 'Lab'))}: ${passed.size}/${o.tasks.length}${current ? ` — ${t(current.prompt)}` : ''}`;
    },
  };
}
