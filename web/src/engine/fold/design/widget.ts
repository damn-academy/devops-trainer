// The widget fold.design: one living model per mode (see types.ts), a live
// goal in lessons and all design goals of an exam in mode `tasks`.

import { h } from '../../../core/dom';
import { bi, t } from '../../../core/i18n';
import type { Mounted, WidgetCtx } from '../../../core/types';
import { designFacts } from './exam';
import { cutMode } from './modes/cut';
import { colourMode, graftMode, gridMode } from './modes/grid';
import { packingMode, treeMode } from './modes/packing';
import { kirigamiMode, rigidMode, yoshimuraMode } from './modes/solid';
import { stepsMode } from './modes/steps';
import type { ModeApi, ModeCtx } from './modes/types';
import type { DesignFact, DesignMode, DesignProps, DesignTask } from './types';
import './design.css';

/** The mode a task is solved in. */
export function modeOfTask(task: DesignTask): DesignMode {
  switch (task.kind) {
    case 'tree': return 'tree';
    case 'pack': case 'find-overlap': case 'scale': return 'circles';
    case 'grid-pack': return 'grid';
    case 'graft': return 'graft';
    case 'cut': return 'cut';
    case 'rigid': return 'rigid';
  }
}

function mountMode(mode: DesignMode, c: ModeCtx): ModeApi {
  switch (mode) {
    case 'tree': return treeMode(c);
    case 'circles': case 'rivers': case 'molecule': return packingMode(c, mode);
    case 'grid': return gridMode(c);
    case 'graft': return graftMode(c);
    case 'colour': return colourMode(c);
    case 'cut': return cutMode(c);
    case 'rigid': return rigidMode(c);
    case 'yoshimura': return yoshimuraMode(c);
    case 'kirigami': return kirigamiMode(c);
    case 'steps': return stepsMode(c);
    default: return packingMode(c, 'circles');
  }
}

export function mountDesign(el: HTMLElement, raw: unknown, ctx: WidgetCtx): Mounted {
  const props = (raw ?? {}) as DesignProps;
  const root = h('div.fd');
  el.append(root);
  if (props.mode === 'tasks' || ctx.exam) return mountTasks(root, props, ctx);
  const body = h('div.fd-body');
  let done = false;
  const finish = () => { if (!done) { done = true; ctx.complete(); } };
  let goal: HTMLElement | null = null;
  if (props.task) {
    goal = h('div.fd-goal', {}, h('strong', {}, t(bi('Задание. ', 'Task. '))), t(props.task.prompt), h('span.fd-goal-state', {}, ''));
    root.append(goal);
  }
  root.append(body);
  const api = mountMode(props.mode, {
    host: body,
    props,
    task: props.task,
    report(r: DesignFact) {
      if (!goal) return;
      goal.classList.toggle('fd-goal-ok', r.pass);
      const s0 = goal.querySelector('.fd-goal-state');
      if (s0) s0.textContent = r.pass ? t(bi(' Выполнено.', ' Done.')) : '';
      if (r.pass) {
        ctx.record({ kind: 'x.design.goal', task: props.task!.id, lesson: ctx.lessonId, seen: r.seen });
        finish();
      }
    },
  });
  if (!props.task) root.addEventListener('pointerdown', finish, { once: true });
  return { dispose: () => api.dispose(), describe: () => api.describe() };
}

function mountTasks(root: HTMLElement, props: DesignProps, ctx: WidgetCtx): Mounted {
  const all = props.tasks ?? (props.task ? [props.task] : []);
  const drawn = ctx.examTasks?.length ? all.filter((x) => ctx.examTasks!.includes(x.id)) : all;
  const results: Record<string, DesignFact> = Object.fromEntries(drawn.map((x) => [x.id, { pass: false, score: 0 }]));
  const nav = h('div.fd-tabs', { role: 'tablist' });
  const body = h('div.fd-body');
  let api: ModeApi | null = null;
  let cur = 0;
  const push = () => ctx.reportFacts?.(designFacts(results));
  function open(i: number) {
    cur = i;
    api?.dispose();
    body.replaceChildren();
    nav.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-selected', String(k === i)));
    const task = drawn[i];
    if (!task) return;
    body.append(h('div.fd-goal', {}, h('strong', {}, t(bi(`Задание ${i + 1}. `, `Task ${i + 1}. `))), t(task.prompt)));
    const host = h('div');
    body.append(host);
    api = mountMode(modeOfTask(task), { host, props: { mode: modeOfTask(task), task }, task, report(r) { results[task.id] = r; push(); } });
  }
  drawn.forEach((_, i) => nav.append(h('button.btn.small', { type: 'button', role: 'tab', onclick: () => open(i) }, t(bi(`Задание ${i + 1}`, `Task ${i + 1}`)))));
  root.append(nav, body);
  push();
  open(0);
  return { dispose: () => api?.dispose(), describe: () => `design tasks: ${drawn.length}, open ${cur + 1}` };
}
