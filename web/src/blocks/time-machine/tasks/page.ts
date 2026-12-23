// Task pages of the Kubernetes Time Machine:
//   #/time-machine/task/<task>[/<version>]  the task at a version: a slider over
//       2014–2026 that snaps to the stops, the stop's explanation, commands and
//       manifests (lines changed since the previous stop marked), the goals
//       ticking by the facts of the sandbox of that version, and what the same
//       command did on the version before the stop;
//   #/time-machine/compare/<task>/<a>/<b>  the task in two versions, two
//       sandboxes side by side, each in its own iframe (a page holds one Go
//       runtime);
//   #/time-machine/frame/<task>/<version>[/before]  only the sandbox of a stop,
//       for those iframes; "before" runs the stop's failing command on the
//       earlier version and reports the output to the parent page.

import { clear, h } from '../../../core/dom';
import { bi, t, UI } from '../../../core/i18n';
import { href, navigate, routeMode, type Route } from '../../../core/router';
import { emptyState, setDescription, setTitle, type Page } from '../../../app/page-head';
import type { SandboxHandle, SandboxSession } from '../../../engine/time-machine/sandbox';
import { compareVersions, versionById, VERSIONS } from '../data/versions';
import { crumbs, TOOL_TITLE } from '../pages';
import { lineDiff } from './diff';
import { apiFacts, type Facts } from './facts';
import { evaluateGoals, fillPods, normalizeLine, type GoalResult } from './goals';
import { axisIndex, nearestStop, previousStop, stepStop, stopAt, taskById } from './index';
import { markSolved, solvedStops } from './solved';
import type { Goal, Task, TaskFile, TaskStop } from './types';
import './tasks.css';

const taskRoute = (task: string, version?: string): Route => ({ name: 'time-machine', view: 'task', task, version });
const frameSrc = (task: string, version: string, before = false) => {
  const to = href({ name: 'time-machine', view: before ? 'before' : 'frame', task, version });
  // With hash routes (the standalone Time Machine) the frame is this same page with another fragment.
  return routeMode() === 'hash' ? `${location.pathname}${location.search}${to}` : to;
};

const L = {
  version: bi('Версия Kubernetes', 'Kubernetes version'),
  stops: bi('Остановки — версии, где способ решения менялся', 'Stops: the versions where the way to solve it changed'),
  sameAs: (v: string, stop: string, next?: string) => bi(
    `В ${v} задача решается так же, как в ${stop}${next ? `: следующее изменение способа случилось в ${next}` : ''}. Ниже описан способ ${stop}, а песочница справа запускает ${v}.`,
    `In ${v} the task is solved the same way as in ${stop}${next ? `; the way changed next in ${next}` : ''}. Below is the ${stop} way, and the sandbox on the right runs ${v}.`),
  early: (v: string, first: string) => bi(
    `В ${v} эту задачу так ещё не решить: первый способ её решения появился в ${first}. Ниже описан этот способ, но в песочнице ${v} его цели не отметятся.`,
    `In ${v} the task cannot be solved this way yet: the earliest way to solve it appeared in ${first}. It is described below, but the goals cannot be met in the ${v} sandbox.`),
  commands: bi('Команды', 'Commands'),
  commandsHint: bi('Нажмите на команду, чтобы она появилась в терминале песочницы; Enter её запускает.', 'Click a command to paste it into the sandbox terminal; Enter runs it.'),
  isNew: bi('новое', 'new'),
  files: bi('Манифесты в каталоге ~', 'Manifests in ~'),
  noFiles: bi('На этой остановке манифест не нужен: всё делает одна команда.', 'This stop needs no manifest: one command does it all.'),
  diffNote: (prev: string) => bi(`Строки, изменившиеся с ${prev}, выделены.`, `Lines changed since ${prev} are highlighted.`),
  goals: bi('Цели', 'Goals'),
  goalMet: bi('Выполнено: ', 'Done: '),
  goalOpen: bi('Не выполнено: ', 'Not done: '),
  sliderValue: (v: string, year: string, stop?: string) => stop
    ? bi(`${v}, ${year} — способ из ${stop}`, `${v}, ${year}, the ${stop} way`)
    : bi(`${v}, ${year} — способа ещё нет`, `${v}, ${year}, no way yet`),
  goalsSolvedBefore: bi('Эту остановку вы уже решили в этом браузере. Песочница каждый раз начинается с пустого кластера, поэтому цели отметятся заново, если пройти её ещё раз.', 'You have already solved this stop in this browser. The sandbox starts from an empty cluster every time, so the goals tick again if you go through it once more.'),
  goalsNeedFlag: (f: string) => bi(`Цели этой остановки в песочнице не отметятся: API-сервер песочницы запущен без флага ${f}. Команды всё равно можно выполнить и увидеть ответ этой версии.`, `The goals of this stop cannot tick in the sandbox: its API server runs without the flag ${f}. You can still run the commands and see how this version answers.`),
  goalsIdle: bi('Цели отмечаются по фактам из кластера, когда песочница запущена.', 'Goals are checked off automatically from what the running cluster reports.'),
  goalsDone: (stop: string) => bi(`Все цели выполнены: задача решена способом ${stop}.`, `All goals are met: the task is solved the ${stop} way.`),
  easier: bi('Что стало проще', 'What became easier'),
  before: (v: string) => bi(`Что было до ${v}`, `What happened before ${v}`),
  runBefore: (v: string) => bi(`Запустить эту команду в ${v}`, `Run this command in ${v}`),
  ranBefore: (v: string) => bi(`Ответ настоящего Kubernetes ${v}:`, `What the real Kubernetes ${v} answered:`),
  docs: bi('Документация', 'Documentation'),
  compare: bi('Сравнить с другой версией', 'Compare with another version'),
  compareWith: (v: string) => bi(`Сравнить с ${v}`, `Compare with ${v}`),
  sandbox: (v: string) => bi(`Песочница Kubernetes ${v}`, `Kubernetes ${v} sandbox`),
  tasks: bi('Задачи', 'Tasks'),
  sameWay: (v: string, stop: string) => bi(`В ${v} задача решается так же, как в ${stop}; ниже описан способ ${stop}, а песочница запускает ${v}.`, `In ${v} the task is solved the same way as in ${stop}; below is the ${stop} way, and the sandbox runs ${v}.`),
  startSandbox: (v: string) => bi(`Запустить песочницу ${v}`, `Start the ${v} sandbox`),
  changes: (a: string, b: string) => bi(`Что менялось после ${a} до ${b} включительно`, `What changed after ${a}, up to and including ${b}`),
  steps: bi('Цели задачи и команды, которыми их достигают в каждой версии', 'The task’s goals and the commands that reach them in each version'),
  noStep: (v: string) => bi(`в ${v} такой цели нет`, `no such goal in ${v}`),
  goal: bi('Цель', 'Goal'),
  sameStop: (a: string, b: string, stop: string) => bi(`В ${a} и ${b} задача решается одинаково, способом ${stop}.`, `In ${a} and ${b} the task is solved the same way, the ${stop} way.`),
  frameTitle: (v: string) => bi(`Песочница задачи в Kubernetes ${v}`, `The task’s sandbox in Kubernetes ${v}`),
};

function notFound(): Page {
  return { el: emptyState(UI.notFound, undefined, { label: bi('К машине времени', 'Back to the Time Machine'), href: href({ name: 'time-machine' }) }) };
}

const asExamples = (files: TaskFile[]) => files.map((f) => ({ name: f.name, text: f.body, what: bi('манифест задачи', 'the task’s manifest') }));

/** Command chips; commands the previous stop did not have are marked new. */
function commandList(stop: TaskStop, prev: TaskStop | undefined, type: (cmd: string) => void): HTMLElement {
  const old = new Set(prev?.commands.map((c) => c.cmd) ?? []);
  return h('div.tm-task-block', {},
    h('h3', {}, t(L.commands)),
    h('p.tm-task-hint', {}, t(L.commandsHint)),
    h('ul.tm-cmds', {}, ...stop.commands.map((c) => h('li', {},
      h('button.tm-cmd', { type: 'button', 'data-cmd': c.cmd, 'data-goal': c.goal ?? null, onclick: () => type(c.cmd) }, h('code', {}, c.cmd.replace(/\{pod:([^}]*)\}/g, '<pod $1>'))),
      prev && !old.has(c.cmd) ? h('span.tm-new', {}, t(L.isNew)) : null,
      c.note ? ` ${t(c.note)}` : null))));
}

/** The stop's manifests, each diffed against the previous stop's file of the same name. */
function fileList(stop: TaskStop, prev: TaskStop | undefined): HTMLElement {
  if (!stop.files.length) return h('div.tm-task-block', {}, h('h3', {}, t(L.files)), h('p', {}, t(L.noFiles)));
  return h('div.tm-task-block', {},
    h('h3', {}, t(L.files)),
    prev ? h('p.tm-task-hint', {}, t(L.diffNote(prev.version))) : null,
    ...stop.files.map((f) => {
      const before = prev?.files.find((p) => p.name === f.name)?.body ?? (prev ? '' : f.body);
      const lines = lineDiff(before, f.body).filter((l) => l.op !== 'del');
      return h('figure.tm-file', {},
        h('figcaption', {}, `~/${f.name}`),
        h('pre.tm-diff', {}, ...lines.map((l) => h(`span.tm-line${l.op === 'add' && prev ? '.tm-add' : ''}`, { 'data-op': prev ? l.op : 'same' }, `${l.text}\n`))));
    }));
}

/** The goals with their state; update() takes one evaluation round. */
function goalList(goals: Goal[], stop: string, task?: string, flag?: string): { el: HTMLElement; update(r: Map<string, GoalResult>): void } {
  const items = new Map(goals.map((g) => [g.id, h('li.tm-goal', { 'data-goal': g.id, 'data-met': '0' }, h('span.tm-goal-mark', { 'aria-hidden': 'true' }), h('span.sr-only.tm-goal-state', {}, t(L.goalOpen)), h('span', {}, t(g.text)), h('span.tm-goal-seen'))]));
  const idle = () => t(flag ? L.goalsNeedFlag(flag) : task && solvedStops(task).includes(stop) ? L.goalsSolvedBefore : L.goalsIdle);
  const note = h('p.tm-task-hint', { role: 'status', 'aria-live': 'polite' }, idle());
  const list = h('ul.tm-goals', { 'data-done': '0', ...(flag ? { 'data-needs-flag': flag } : {}) }, ...items.values());
  return {
    el: h('div.tm-task-block', {}, h('h3', {}, t(L.goals)), list, note),
    update(r) {
      let all = true;
      for (const g of goals) {
        const res = r.get(g.id);
        const li = items.get(g.id)!;
        li.dataset.met = res?.met ? '1' : '0';
        li.querySelector('.tm-goal-state')!.textContent = t(res?.met ? L.goalMet : L.goalOpen);
        li.querySelector('.tm-goal-seen')!.textContent = res?.seen ? ` (${t(res.seen)})` : '';
        all &&= !!res?.met;
      }
      list.dataset.done = all ? '1' : '0';
      if (all && task) markSolved(task, stop);
      note.textContent = all ? t(L.goalsDone(stop)) : idle();
    },
  };
}

/** The facts of a ready sandbox: its API and its shell. */
function sessionFacts(s: SandboxSession): Facts {
  return apiFacts(s.http, s.apiVersion, async (line) => {
    const r = await s.shell.exec(line);
    return { code: r.code, out: r.out + r.err };
  });
}

/** Types a chip's command, with the {pod:...} placeholders filled from the cluster once it runs. */
function typeChip(handle: SandboxHandle, facts: Facts | undefined, cmd: string, box?: HTMLElement): void {
  // The terminal may be screens away (a phone, a long stop): bring it into view with the command in it.
  const show = () => {
    const term = box?.querySelector<HTMLElement>('.xterm') ?? box;
    if (!term) return;
    const r = term.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) term.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  if (!facts || !cmd.includes('{pod:')) { handle.type(cmd); show(); return; }
  void fillPods(cmd, facts).then((line) => handle.type(line), () => handle.type(cmd)).then(show);
}

/** Ticks the goals by the facts of a ready sandbox: objects every 2 s, commands after each command. */
function watchGoals(s: SandboxSession, facts: Facts, goals: Goal[], update: (r: Map<string, GoalResult>) => void): () => void {
  let last: Map<string, GoalResult> | undefined;
  const ran = new Set<string>();
  let busy = false;
  let stopped = false;
  const round = async (commands: boolean) => {
    if (busy || stopped) return;
    busy = true;
    try {
      last = await evaluateGoals(goals, facts, { commands, ran }, last);
      if (!stopped) update(last);
    } finally {
      busy = false;
    }
  };
  void round(true);
  const timer = setInterval(() => void round(false), 2000);
  s.onCommand((line) => { ran.add(normalizeLine(line)); setTimeout(() => void round(true), 300); });
  return () => { stopped = true; clearInterval(timer); };
}

/** The slider over the timeline 2014 to 2026 that moves only between the task's stops. */
function slider(task: Task, version: string, go: (v: string) => void): HTMLElement {
  const n = VERSIONS.length;
  const stopIdx = task.stops.map((s) => axisIndex(s.version));
  const pos = (i: number) => `${(i / (n - 1)) * 100}%`;
  const current = h('output.tm-slider-value', {}, version);
  const input = h('input.tm-slider-input', { type: 'range', min: '0', max: String(n - 1), step: '1', value: String(axisIndex(version)), 'aria-label': t(L.version) }) as HTMLInputElement;
  const label = (i: number) => {
    const v = VERSIONS[i];
    const at = stopAt(task, v.id);
    return t(L.sliderValue(v.id, v.date.slice(0, 4), at.early ? undefined : at.stop.version));
  };
  const show = (i: number) => {
    input.value = String(i);
    current.textContent = label(i);
    input.setAttribute('aria-valuetext', current.textContent);
  };
  show(Number(input.value));
  // Dragging lands only on stops; going there waits until the slider is released.
  input.addEventListener('input', () => show(nearestStop(Number(input.value), stopIdx)));
  // Arrow keys step from stop to stop; go there once the keys rest, so passing
  // through stops does not tear down a running sandbox at every step.
  let timer = 0;
  const goSoon = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => go(VERSIONS[Number(input.value)].id), 700);
  };
  input.addEventListener('keydown', (e) => {
    const i = Number(input.value);
    const sorted = [...stopIdx].sort((a, b) => a - b);
    const to = { ArrowRight: stepStop(i, stopIdx, 1), ArrowUp: stepStop(i, stopIdx, 1), PageUp: stepStop(i, stopIdx, 1),
      ArrowLeft: stepStop(i, stopIdx, -1), ArrowDown: stepStop(i, stopIdx, -1), PageDown: stepStop(i, stopIdx, -1),
      Home: sorted[0], End: sorted[sorted.length - 1] }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    if (to !== i) { show(to); goSoon(); }
  });
  input.addEventListener('change', () => {
    clearTimeout(timer);
    const i = nearestStop(Number(input.value), stopIdx);
    show(i);
    if (VERSIONS[i].id !== version) go(VERSIONS[i].id);
  });
  const years = [...new Set(VERSIONS.map((v) => v.date.slice(0, 4)))];
  // A stop closer than about a label's width to the previous one on the upper row goes to the lower row.
  const low: boolean[] = [];
  let lastTop = -Infinity;
  stopIdx.forEach((x, i) => {
    const p = (x / (n - 1)) * 100;
    low[i] = p - lastTop < 4.5;
    if (!low[i]) lastTop = p;
  });
  return h('section.tm-slider', {},
    h('div.tm-slider-head', {}, h('span', {}, t(L.version)), current),
    input,
    h('div.tm-axis', { 'aria-hidden': 'true' }, ...years.map((y) => h('span.tm-axis-year', { style: `left:${pos(VERSIONS.findIndex((v) => v.date.startsWith(y)))}` }, y))),
    h('nav.tm-stops', { 'aria-label': t(L.stops) },
      h('span.tm-stops-label', {}, t(L.stops)),
      ...task.stops.map((s, i) => h(`a.tm-stop${stopAt(task, version).stop === s ? '.tm-stop-on' : ''}${low[i] ? '.tm-stop-low' : ''}`, { href: href(taskRoute(task.id, s.version)), 'data-stop': s.version, style: `left:${pos(stopIdx[i])}` }, s.version))),
    // On a phone the stops sit too close on the axis to tap; there they are a wrapped row instead.
    h('nav.tm-stops-row', { 'aria-label': t(L.stops) },
      h('span.tm-stops-row-label', {}, t(L.stops)),
      ...task.stops.map((s) => h(`a.tm-stop-chip${stopAt(task, version).stop === s ? '.tm-stop-on' : ''}`, { href: href(taskRoute(task.id, s.version)) }, s.version))));
}

let focusSlider = false;

export function taskPage(id: string, version?: string): Page {
  const task = taskById(id);
  if (!task) return notFound();
  const v = versionById(version ?? task.stops[0].version);
  if (!v) return notFound();
  const at = stopAt(task, v.id);
  const stop = at.stop;
  const prev = previousStop(task, stop);
  const next = task.stops[at.index + 1];
  setTitle(`${t(task.title)} · ${v.id}`, t(TOOL_TITLE));
  setDescription(t(task.situation));

  let handle: SandboxHandle | undefined;
  const pending: string[] = [];
  let facts: Facts | undefined;
  const type = (cmd: string) => (handle ? typeChip(handle, facts, cmd, box) : pending.push(cmd));
  const goals = goalList(stop.goals, stop.version, at.early ? undefined : task.id, stop.needsFlag);
  const box = h('div.tm-sandbox-box');
  const others = task.stops.filter((s) => s !== stop);

  const fb = stop.failsBefore;
  const beforeBlock = fb ? (() => {
    const out = h('div.tm-before-out');
    const runBtn = h('button.btn', { type: 'button' }, t(L.runBefore(fb.version))) as HTMLButtonElement;
    runBtn.addEventListener('click', () => {
      runBtn.disabled = true;
      clear(out);
      out.append(h('iframe.tm-before-frame', { src: frameSrc(task.id, stop.version, true), title: t(L.frameTitle(fb.version)) }));
    });
    return h('section.tm-task-block.tm-before', { 'data-before': fb.version },
      h('h3', {}, t(L.before(stop.version))),
      h('p', {}, t(fb.explain)),
      h('pre.tm-before-cmd', {}, h('code', {}, `$ ${fb.cmd}`)),
      runBtn, out);
  })() : null;

  const onMessage = (e: MessageEvent) => {
    const d = e.data as { source?: string; kind?: string; task?: string; stop?: string; ran?: string; out?: string; matches?: boolean } | null;
    if (e.origin !== location.origin || d?.source !== 'tm-frame' || d.kind !== 'before' || d.task !== task.id || d.stop !== stop.version || !beforeBlock) return;
    const out = beforeBlock.querySelector('.tm-before-out')!;
    out.prepend(h('div.tm-before-result', { 'data-reproduced': d.matches ? '1' : '0' },
      h('p', {}, t(L.ranBefore(d.ran ?? ''))),
      h('pre', {}, d.out ?? '')));
  };
  window.addEventListener('message', onMessage);

  const el = h('div.tm-page.tm-task-page', { 'data-task': task.id, 'data-stop': stop.version },
    crumbs(t(task.title)),
    h('section.hero', {},
      h('p.kicker', {}, `${t(TOOL_TITLE)} · ${t(L.tasks)}`),
      h('h1', {}, t(task.title)),
      h('p.lede', {}, t(task.situation))),
    slider(task, v.id, (nv) => {
      focusSlider = true;
      navigate(taskRoute(task.id, nv));
    }),
    h('div.tm-task-grid', {},
      h('div.tm-task-main', {},
        h('h2', {}, `${stop.version}: ${t(stop.title)}`),
        at.early ? h('p.tm-task-note', {}, t(L.early(v.id, stop.version))) : !at.exact ? h('p.tm-task-note', {}, t(L.sameAs(v.id, stop.version, next?.version))) : null,
        h('p.tm-theory', {}, t(stop.explain)),
        prev ? h('div.tm-task-block', {}, h('h3', {}, t(L.easier)), h('p', {}, t(stop.easier))) : h('p', {}, t(stop.easier)),
        commandList(stop, prev, type),
        fileList(stop, prev),
        h('div.tm-task-block', {}, h('h3', {}, t(L.docs)),
          h('ul', {}, ...stop.docs.map((d) => h('li', {}, h('a', { href: d.url, rel: 'noopener', target: '_blank' }, t(d.label)))))),
        others.length ? h('nav.tm-task-block.tm-compare-links', {}, h('h3', {}, t(L.compare)),
          h('ul', {}, ...others.map((o) => h('li', {}, h('a', { href: href({ name: 'time-machine', view: 'compare', task: task.id, version: v.id, b: o.version }) }, t(L.compareWith(o.version))))))) : null),
      h('div.tm-task-side', {}, h('h2', {}, t(L.sandbox(v.id))), box, goals.el, beforeBlock)));

  if (focusSlider) {
    focusSlider = false;
    requestAnimationFrame(() => el.querySelector<HTMLInputElement>('.tm-slider-input')?.focus());
  }

  let disposed = false;
  let stopGoals = () => {};
  void import('../../../engine/time-machine/sandbox').then(({ mountSandbox }) => {
    if (disposed) return;
    clear(box);
    handle = mountSandbox(box, v.id, {
      files: asExamples(stop.files),
      howto: null,
      onReady: (s) => { facts = sessionFacts(s); stopGoals = watchGoals(s, facts, stop.goals, goals.update); },
    });
    for (const c of pending.splice(0)) handle.type(c);
  });
  return {
    el,
    dispose: () => {
      disposed = true;
      stopGoals();
      handle?.dispose();
      window.removeEventListener('message', onMessage);
    },
  };
}

/** Rows of the compare table: one per goal of the later stop, with the commands each stop runs for it. */
function stepRows(a: TaskStop, b: TaskStop): { text: Goal['text']; a: string[]; b: string[] }[] {
  const ids = [...new Set([...b.goals, ...a.goals].map((g) => g.id))];
  return ids.map((id) => ({
    text: (b.goals.find((g) => g.id === id) ?? a.goals.find((g) => g.id === id))!.text,
    a: a.commands.filter((c) => c.goal === id).map((c) => c.cmd),
    b: b.commands.filter((c) => c.goal === id).map((c) => c.cmd),
  })).filter((r) => r.a.length || r.b.length);
}

export function comparePage(id: string, x: string, y: string): Page {
  const task = taskById(id);
  if (!task || !versionById(x) || !versionById(y)) return notFound();
  // The older version always on the left, as on the axis.
  const [a, b] = compareVersions(x, y) <= 0 ? [x, y] : [y, x];
  setTitle(`${t(task.title)} · ${a} / ${b}`, t(TOOL_TITLE));
  const sa = stopAt(task, a).stop;
  const sb = stopAt(task, b).stop;
  const [lo, hi] = compareVersions(sa.version, sb.version) <= 0 ? [sa, sb] : [sb, sa];
  const between = task.stops.filter((s) => compareVersions(s.version, lo.version) > 0 && compareVersions(s.version, hi.version) <= 0);
  const cmdCell = (v: string, cmds: string[]) => h('td', { 'data-version': v }, ...(cmds.length ? cmds.map((c) => h('code', {}, c.replace(/\{pod:([^}]*)\}/g, '<pod $1>'))) : [h('span.tm-task-hint', {}, t(L.noStep(v)))]));
  const column = (v: string) => {
    const at = stopAt(task, v);
    const slot = h('div.tm-compare-slot');
    const start = h('button.btn', { type: 'button' }, t(L.startSandbox(v))) as HTMLButtonElement;
    start.addEventListener('click', () => {
      start.remove();
      slot.append(h('iframe.tm-compare-frame', { src: frameSrc(task.id, v), title: t(L.frameTitle(v)) }));
    });
    slot.append(start);
    return h('section.tm-compare-col', { 'data-version': v },
      h('h2', {}, `${v}: ${t(at.stop.title)}`),
      at.exact ? null : h('p.tm-task-note', {}, t(at.early ? L.early(v, at.stop.version) : L.sameWay(v, at.stop.version))),
      h('p', {}, t(at.stop.explain)),
      slot);
  };
  const rows = stepRows(sa, sb);
  const el = h('div.tm-page.tm-compare-page', {},
    crumbs(t(task.title)),
    h('section.hero', {},
      h('p.kicker', {}, `${t(TOOL_TITLE)} · ${t(L.tasks)}`),
      h('h1', {}, t(bi(`${task.title.ru}: ${a} и ${b}`, `${task.title.en}: ${a} and ${b}`))),
      h('p.lede', {}, t(task.situation)),
      h('p', {}, h('a', { href: href(taskRoute(task.id, a)) }, `← ${t(task.title)}, ${a}`))),
    sa === sb ? h('p.tm-task-note', {}, t(L.sameStop(a, b, sa.version))) : h('div.tm-compare-summary', {},
      h('section.tm-task-block', {},
        h('h3', {}, t(L.changes(lo.version, hi.version))),
        h('ol.tm-compare-stops', {}, ...between.map((s) => h('li', {},
          h('a', { href: href(taskRoute(task.id, s.version)) }, `${s.version}: ${t(s.title)}`),
          h('p', {}, t(s.easier)))))),
      rows.length ? h('section.tm-task-block', {},
        h('h3', {}, t(L.steps)),
        h('table.tm-compare-steps', {},
          h('thead', {}, h('tr', {}, h('th', {}, t(L.goal)), h('th', {}, a), h('th', {}, b))),
          h('tbody', {}, ...rows.map((r) => h('tr', {}, h('th', { scope: 'row' }, t(r.text)), cmdCell(a, r.a), cmdCell(b, r.b)))))) : null,
      fileList(sb, sa)),
    h('div.tm-compare-grid', {}, column(a), column(b)));
  return { el };
}

export function framePage(id: string, version: string, before: boolean): Page {
  const task = taskById(id);
  if (!task || !versionById(version)) return notFound();
  const stop = stopAt(task, version).stop;
  const fb = before ? stop.failsBefore : undefined;
  if (before && !fb) return notFound();
  const runVersion = fb ? fb.version : version;
  const files = fb ? fb.files ?? stop.files : stop.files;
  document.documentElement.classList.add('tm-frame');
  setTitle(t(L.frameTitle(runVersion)), t(TOOL_TITLE));
  let handle: SandboxHandle | undefined;
  let facts: Facts | undefined;
  const goals = fb ? null : goalList(stop.goals, stop.version, undefined, stop.needsFlag);
  const box = h('div.tm-sandbox-box');
  const el = h('div.tm-frame-page', { 'data-version': runVersion },
    fb ? null : commandList(stop, undefined, (cmd) => { if (handle) typeChip(handle, facts, cmd, box); }),
    box,
    goals?.el ?? null);
  let disposed = false;
  let stopGoals = () => {};
  void import('../../../engine/time-machine/sandbox').then(({ mountSandbox }) => {
    if (disposed) return;
    clear(box);
    handle = mountSandbox(box, runVersion, {
      autostart: true,
      files: asExamples(files),
      howto: null,
      onReady: (s) => {
        facts = sessionFacts(s);
        if (goals) stopGoals = watchGoals(s, facts, stop.goals, goals.update);
        if (!fb) return;
        s.onCommand((line, code) => {
          if (line !== fb.cmd) return;
          const out = s.shell.typed.at(-1)?.out ?? '';
          window.parent.postMessage({ source: 'tm-frame', kind: 'before', task: task.id, stop: stop.version, ran: runVersion, code, out, matches: new RegExp(fb.expect).test(out) }, location.origin);
        });
        s.type(fb.cmd, true);
      },
    });
  });
  return {
    el,
    dispose: () => {
      disposed = true;
      stopGoals();
      handle?.dispose();
      document.documentElement.classList.remove('tm-frame');
    },
  };
}
