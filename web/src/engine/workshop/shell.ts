// The workshop shell: the landing with Start, then the workspace with the
// parts on the left and the stage on the right. The shell runs the parts:
// the part list, the minutes of each part, goals that tick from the stage's
// facts (and move to the next part once a part is complete), hints, prose
// whose commands can be clicked, and the recap. The stage (types.ts) is
// everything else, so a new workshop needs only a new stage and new parts.

import { clear, h } from '../../core/dom';
import { bi, t } from '../../core/i18n';
import type { Mounted } from '../../core/types';
import type { GoalFacts, Stage, Text, WorkshopDef } from './types';
import './workshop.css';

const UI = {
  steps: bi("Шаги", 'Steps'),
  parts: bi("Части", 'Parts'),
  minutes: bi('{m}\u00a0мин', 'minutes {m}'),
  next: bi("Дальше:", 'Next:'),
  goalsReached: bi("Достигнуто целей", 'Goals reached'),
  of: bi("из", 'of'),
  didNotStart: bi("Лаборатория не запустилась:", 'The lab did not start:'),
};

export function mountWorkshop<F extends GoalFacts>(root: HTMLElement, def: WorkshopDef<F>): Mounted {
  clear(root);
  let disposed = false;
  let stopAll = () => {};
  const start = h('button.btn.primary.cl-start', { type: 'button' }, t(def.landing.start)) as HTMLButtonElement;
  const note = h('p.small.muted', {}, t(def.landing.note));
  const landing = h('div.cl-landing', {},
    h('h1', {}, t(def.landing.title)),
    h('p', {}, t(def.landing.intro)),
    start, note);
  root.append(h('div.cl', {}, landing));
  start.addEventListener('click', () => {
    start.disabled = true;
    void boot().catch((e) => {
      landing.append(h('p.err', {}, `${t(UI.didNotStart)} ${String((e as Error)?.message ?? e)}`));
      start.disabled = false;
    });
  });
  if (def.autostart || /[?&]autostart=1/.test(location.hash)) start.click();

  async function boot() {
    const status = h('p.small.cl-status', { role: 'status', 'aria-live': 'polite' });
    landing.append(status);
    const stage: Stage<F> = def.stage();
    stopAll = () => stage.dispose();
    await stage.boot((text) => { status.textContent = text; });
    if (disposed) return stage.dispose();

    const steps = h('aside.cl-steps', { 'aria-label': t(UI.steps) });
    clear(root);
    root.append(h('div.cl.cl-ws', {}, steps, stage.mount()));
    await stage.attached();
    if (disposed) return stage.dispose();

    // A persistent stage can hydrate previously reached goals in facts().
    const done = new Map<string, number>();
    const parts = def.parts;
    let current = 0;
    let last: F | null = null;
    const typeCmd = (cmd: string) => stage.type(cmd);
    const text = (s: string) => prose(s, stage, t(def.typeLabel), typeCmd);
    const open = (i: number) => {
      current = i;
      sessionStorage.setItem(def.partKey, String(i));
      render();
    };
    const render = () => {
      clear(steps);
      steps.append(h('nav.cl-parts', { 'aria-label': t(UI.parts) }, ...parts.map((p, i) => {
        const all = p.goals.length > 0 && p.goals.every((g) => done.has(g.id));
        const b = h('button.cl-part-tab', { type: 'button', 'aria-current': i === current ? 'step' : undefined, 'data-done': all ? '1' : undefined, title: t(p.title) }, String(i + 1)) as HTMLButtonElement;
        b.addEventListener('click', () => open(i));
        return b;
      })));
      const p = parts[current];
      steps.append(h('h2.cl-part-title', {}, `${current + 1}. ${t(p.title)}`), h('p.small.muted', {}, t(UI.minutes).replace('{m}', p.minutes)));
      for (const para of p.body) steps.append(text(t(para)));
      if (p.goals.length) {
        const ul = h('ul.cl-goals');
        for (const g of p.goals) {
          const hint = text(t(g.hint));
          hint.classList.add('cl-hint');
          hint.hidden = true;
          const btn = h('button.cl-goal', { type: 'button', 'aria-expanded': 'false' }, h('span.cl-tick', { 'aria-hidden': 'true' }, done.has(g.id) ? '✓' : ''), t(g.text)) as HTMLButtonElement;
          btn.addEventListener('click', () => { hint.hidden = !hint.hidden; btn.setAttribute('aria-expanded', String(!hint.hidden)); });
          ul.append(h('li', { 'data-done': done.has(g.id) ? '1' : undefined }, btn, hint));
        }
        steps.append(h('p.small.muted', {}, t(def.goalsNote)), ul);
      } else steps.append(recapBox(def, done));
      if (current < parts.length - 1) {
        const next = h('button.btn.small', { type: 'button' }, `${t(UI.next)} ${t(parts[current + 1].title)}`) as HTMLButtonElement;
        next.addEventListener('click', () => open(current + 1));
        steps.append(next);
      }
    };
    render();

    const check = async () => {
      const previousCount = done.size;
      const f = await stage.facts(done);
      last = f;
      let changed = done.size !== previousCount;
      for (const part of parts) for (const g of part.goals) {
        if (done.has(g.id)) continue;
        let ok = false;
        try {
          ok = g.check(f);
        } catch {
          ok = false;
        }
        if (ok) {
          done.set(g.id, stage.clock());
          stage.announce(t(g.text));
          changed = true;
        }
      }
      if (changed) {
        const p = parts[current];
        if (p.goals.length && p.goals.every((g) => done.has(g.id)) && current < parts.length - 1) {
          // Move on by itself once the part is complete.
          current++;
          sessionStorage.setItem(def.partKey, String(current));
        }
        render();
      }
    };
    let checking = false;
    const stepsTimer = setInterval(() => {
      if (checking) return;
      checking = true;
      void check().finally(() => { checking = false; });
    }, 2000);
    if (def.debugGlobal) (globalThis as Record<string, unknown>)[def.debugGlobal] = { done, facts: () => last, parts, type: (c: string, run = true) => stage.type(c, run) };

    stopAll = () => {
      clearInterval(stepsTimer);
      stage.dispose();
    };
    if (disposed) stopAll();
  }

  return {
    dispose() {
      disposed = true;
      stopAll();
    },
    describe: () => def.describe,
  };
}

/**
 * A paragraph of a part's text. `code` spans that the stage calls commands
 * become buttons that type the command. Lines that start with "- " become a
 * list, so each command can get its own explanation.
 */
function prose<F extends GoalFacts>(text: string, stage: Stage<F>, typeLabel: string, typeCmd: (c: string) => void): HTMLElement {
  const inline = (line: string, into: HTMLElement): HTMLElement => {
    line.split(/(`[^`]+`)/).forEach((part) => {
      if (part.startsWith('`') && part.endsWith('`')) {
        const cmd = part.slice(1, -1);
        if (stage.isCommand(cmd)) {
          const b = h('button.cl-cmd', { type: 'button', title: typeLabel }, cmd);
          b.addEventListener('click', () => typeCmd(cmd.replace(/<[^>]+>/g, '')));
          into.append(b);
        } else into.append(h('code', {}, cmd));
      } else into.append(part);
    });
    return into;
  };
  const lines = text.split('\n');
  if (lines.length === 1 && !text.startsWith('- ')) return inline(text, h('p.cl-prose'));
  const box = h('div.cl-prose');
  let list: HTMLElement | null = null;
  for (const line of lines) {
    if (line.startsWith('- ')) {
      if (!list) box.append((list = h('ul.cl-list')));
      list.append(inline(line.slice(2), h('li')));
    } else {
      list = null;
      if (line.trim()) box.append(inline(line, h('p')));
    }
  }
  return box;
}

function recapBox<F extends GoalFacts>(def: WorkshopDef<F>, done: Map<string, number>): HTMLElement {
  const total = def.parts.reduce((n, p) => n + p.goals.length, 0);
  const extra = def.recap?.(done) ?? { rows: [], lessons: [] };
  const rows: [Text, string][] = [[UI.goalsReached, `${done.size} ${t(UI.of)} ${total}`], ...extra.rows];
  const box = h('div.cl-recap');
  box.append(h('table', {}, h('tbody', {}, ...rows.map(([k, v]) => h('tr', {}, h('th', { scope: 'row' }, t(k)), h('td', {}, v))))));
  if (extra.lessons.length) box.append(h('ol.cl-lessons', {}, ...extra.lessons.map(([k, d]) => h('li', {}, h('b', {}, t(k)), h('br'), t(d)))));
  return box;
}

/** Seconds between two reached goals, for recap rows; null if either is missing. */
export function secondsBetween(done: Map<string, number>, a: string, b: string): string | null {
  const x = done.get(a);
  const y = done.get(b);
  return x && y && y >= x ? `${Math.round((y - x) / 1000)} s` : null;
}
