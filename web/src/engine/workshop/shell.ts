// The workshop shell: the landing with Start, then the workspace with the
// parts on the left and the stage on the right. The shell runs the parts:
// the part list, the minutes of each part, goals that tick from the stage's
// facts (and move to the next part once a part is complete), hints, prose
// whose commands can be clicked, and the recap. The stage (types.ts) is
// everything else, so a new workshop needs only a new stage and new parts.

import { isChunkLoadError } from '../../core/chunk-load';
import { clear, h } from '../../core/dom';
import { bi, t } from '../../core/i18n';
import type { Mounted } from '../../core/types';
import { ROLE_LABEL, type Token } from './anatomy';
import { isWidget, type Block, type GoalFacts, type Stage, type Text, type WorkshopDef } from './types';
import './workshop.css';
import { currentQuery } from '../../core/router';

const UI = {
  steps: bi("Шаги", 'Steps'),
  parts: bi("Части", 'Parts'),
  minutes: bi('{m}\u00a0мин', '{m} min'),
  next: bi("Дальше:", 'Next:'),
  goalsReached: bi("Достигнуто целей", 'Goals reached'),
  of: bi("из", 'of'),
  didNotStart: bi('Лабораторная не запустилась:', 'The lab did not start:'),
  learn: bi("Что вы узнаете", 'What you will learn'),
  plan: bi("Как устроено занятие", 'How the session goes'),
  close: bi("Закрыть", 'Close'),
  intro: bi("Введение", 'Introduction'),
  showAnswer: bi("Показать команду целиком", 'Show the whole command'),
  partsOf: bi("Из чего состоит команда", 'What the command is made of'),
  goalReached: bi('цель достигнута', 'goal reached'),
  goalOpen: bi('цель ещё не достигнута', 'goal not reached yet'),
  partReached: bi('все цели достигнуты', 'every goal reached'),
  partDone: bi('Все цели этой части достигнуты. Когда будете готовы, переходите к следующей части.', 'Every goal of this part is reached. When you are ready, go on to the next part.'),
};

export function mountWorkshop<F extends GoalFacts>(root: HTMLElement, def: WorkshopDef<F>): Mounted {
  clear(root);
  let disposed = false;
  let stopAll = () => {};
  const start = h('button.btn.primary.cl-start', { type: 'button' }, t(def.landing.start)) as HTMLButtonElement;
  const note = h('p.small.muted', {}, t(def.landing.note));
  const status = h('p.small.cl-status', { role: 'status', 'aria-live': 'polite' });
  const learn = def.landing.learn?.length
    ? h('section.cl-learn', {}, h('h2', {}, t(def.landing.learnTitle ?? UI.learn)), h('ul', {}, ...def.landing.learn.map((x) => h('li', {}, inlineCode(t(x))))))
    : null;
  // A queue does not tell its parts in advance: they arrive one at a time.
  const plan = def.queue ? null : h('section.cl-plan', {}, h('h2', {}, t(def.landing.planTitle ?? UI.plan)),
    h('ol', {}, ...def.parts.map((p) => h('li', {}, h('span.cl-plan-min', {}, t(UI.minutes).replace('{m}', p.minutes)), ' ', t(p.title)))));
  const landing = h('div.cl-landing', {},
    h('h1', {}, t(def.landing.title)),
    h('p', {}, inlineCode(t(def.landing.intro))),
    start, status, note, learn, plan);
  root.append(h('div.cl', {}, landing));
  start.addEventListener('click', () => {
    start.disabled = true;
    void boot().catch((e) => {
      landing.querySelectorAll('.cl-failed').forEach((x) => x.remove());
      landing.append(h('div.cl-failed', {}, h('p.err', {}, `${t(UI.didNotStart)} ${String((e as Error)?.message ?? e)}`), ...(def.failed?.(e) ?? [])));
      // A part of the site that no longer exists after a deploy: say so and offer the reload (app/network-notice.ts).
      if (isChunkLoadError(e)) void import('../../app/network-notice').then((m) => m.noticeForChunk(e)).catch(() => {});
      start.disabled = false;
    });
  });
  if (def.autostart || /[?&]autostart=1/.test(currentQuery())) start.click();

  async function boot() {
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
    // What each unreached goal misses (WorkshopGoal.why) and where the open steps show it.
    const whyNow = new Map<string, string>();
    const whyEls = new Map<string, HTMLElement>();
    // The intro, when there is one, is page 0 and has no number; the parts keep theirs.
    const intro = def.intro ? { id: '_intro', title: def.intro.title, minutes: '', body: def.intro.body, goals: [], isIntro: true } : null;
    const parts = def.parts.map((p) => ({ ...p, isIntro: false }));
    const pages = intro ? [intro, ...parts] : parts;
    const offset = intro ? 1 : 0;
    let current = 0;
    let last: F | null = null;
    // A queue (def.queue): the parts that have arrived, in order; without a queue, all of them.
    const queued = !!def.queue && typeof stage.arrived === 'function';
    const arrivedParts = () => {
      if (!queued) return parts.length;
      let n = 0;
      while (n < parts.length && stage.arrived!(n)) n++;
      return n;
    };
    let shown = arrivedParts();
    const visible = () => offset + shown;
    const typeCmd = (cmd: string) => stage.type(cmd);
    // Live widgets hear the facts after every check, until the part is drawn again.
    let listeners: ((f: unknown) => void)[] = [];
    // checkNow: a right answer in a field ticked its goal only at the next round of checks, up to several
    // seconds later, and the learner took the answer for rejected (persona p35 Рафаэль, 31.12.2026).
    let checkNow = () => {};
    const ctx = { type: typeCmd, typeLabel: t(def.typeLabel), subscribe: (fn: (f: unknown) => void) => { listeners.push(fn); if (last) fn(last); }, checkNow: () => checkNow() };
    const pop = commandPopover(def, typeCmd);
    const text = (s: string) => prose(s, stage, t(def.typeLabel), def.labCommands, pop);
    const block = (b: Block): HTMLElement => (isWidget(b) ? b.widget(ctx) : text(t(b)));
    // A file the learner printed opens here, above the part, until closed.
    let drawerFile: string | null = null;
    stage.onFileShown?.((name) => {
      if (!def.files?.[name]) return;
      drawerFile = name;
      render();
      // Scroll only the parts column: scrollIntoView would move the page and hide the drawer's header.
      const d = steps.querySelector('.cl-drawer');
      if (d) steps.scrollTop += d.getBoundingClientRect().top - steps.getBoundingClientRect().top - 48;
    });
    // A mouse click on «Дальше» or a part number gives the keyboard back to where the learner
    // works: the redrawn panel dropped the focused button, and the next keys went to the page
    // (persona round 24.12.2026). A keyboard press keeps the focus in the panel, on the new title.
    const open = (i: number, e?: MouseEvent) => {
      current = i;
      sessionStorage.setItem(def.partKey, String(i));
      render();
      steps.scrollTop = 0;
      // Where the steps stand above the stage (a phone or a narrow window) the terminal is far
      // below: focusing it hid the new part's title above the screen and, on a phone, opened the
      // on-screen keyboard. There the tap shows the title instead (re-check round 24.12.2026, Н-4).
      const stacked = typeof matchMedia === 'function' && matchMedia('(max-width: 1100px)').matches;
      const title = steps.querySelector('.cl-part-title') as HTMLElement | null;
      if (e && e.detail > 0 && !stacked) stage.focus?.();
      else if (e) {
        title?.focus({ preventScroll: true });
        if (stacked) title?.scrollIntoView?.({ block: 'nearest' });
      }
    };
    const queueNav = () => {
      const q = def.queue!;
      const list = h('ol.cl-queue-list');
      pages.slice(0, visible()).forEach((p, i) => {
        const all = p.goals.length > 0 && p.goals.every((g) => done.has(g.id));
        const b = h('button.cl-queue-item', { type: 'button', 'data-sk': `part:${i}`, 'aria-current': i === current ? 'step' : undefined, 'data-done': all ? '1' : undefined },
          h('span.cl-queue-num', {}, p.isIntro ? '0' : String(i - offset + 1)), h('span.cl-queue-title', {}, inlineCode(t(p.title))), h('span.cl-queue-state', {}, p.isIntro ? '' : t(all ? q.closed : q.open))) as HTMLButtonElement;
        b.addEventListener('click', (e) => open(i, e));
        list.append(h('li', {}, b));
      });
      const rest = parts.length - shown;
      const lastDone = shown === 0 || parts[shown - 1].goals.every((g) => done.has(g.id));
      const note = rest > 0 ? h('p.small.muted.cl-queue-note', { role: 'status' }, lastDone ? t(q.waiting) : t(q.left).replace('{n}', String(rest))) : null;
      return h('nav.cl-queue', { 'aria-label': t(q.title) }, h('b.cl-queue-head', {}, t(q.title)), list, note);
    };
    // Hints the learner opened and answers they revealed stay so when the panel is drawn again.
    const openHints = new Set<string>();
    const revealed = new Set<string>();
    const render = () => {
      // The panel is drawn anew when a goal is reached or a ticket arrives: the element in focus
      // keeps the focus (by its data-sk key, or else by its place among the panel's controls), and
      // the column keeps its scroll (accessibility review C2, 30.12.2026, ДОС-1/2).
      const focusable = 'button, input, select, textarea, a[href], [tabindex]';
      const fe = document.activeElement as HTMLElement | null;
      const inside = !!fe && fe !== steps && steps.contains(fe);
      const key = inside ? (fe!.closest<HTMLElement>('[data-sk]')?.dataset.sk ?? null) : null;
      const index = inside ? [...steps.querySelectorAll(focusable)].indexOf(fe!) : -1;
      const scroll = steps.scrollTop;
      listeners = [];
      pop.hide();
      clear(steps);
      draw();
      steps.scrollTop = scroll;
      if (!inside) return;
      const back = (key ? steps.querySelector<HTMLElement>(`[data-sk="${CSS.escape(key)}"]`) : null)
        ?? (index >= 0 && !key ? steps.querySelectorAll<HTMLElement>(focusable)[index] : null)
        ?? steps.querySelector<HTMLElement>('.cl-part-title');
      back?.focus({ preventScroll: true });
    };
    const draw = () => {
      if (queued) {
        steps.append(queueNav());
        if (visible() === 0) return;
        if (current >= visible()) current = visible() - 1;
      } else steps.append(h('nav.cl-parts', { 'aria-label': t(UI.parts) }, ...pages.map((p, i) => {
        const all = p.goals.length > 0 && p.goals.every((g) => done.has(g.id));
        const b = h('button.cl-part-tab', { type: 'button', 'data-sk': `part:${i}`, 'aria-current': i === current ? 'step' : undefined, 'data-done': all ? '1' : undefined, title: t(p.title), 'aria-label': `${p.isIntro ? '0' : String(i - offset + 1)}. ${t(p.title)}${all ? `, ${t(UI.partReached)}` : ''}` }, p.isIntro ? '0' : String(i - offset + 1)) as HTMLButtonElement;
        b.addEventListener('click', (e) => open(i, e));
        return b;
      })));
      const file = drawerFile && def.files?.[drawerFile];
      if (file) {
        const close = h('button.btn.small.ghost.cl-drawer-close', { type: 'button', 'data-sk': 'drawer-close', 'aria-label': t(UI.close), title: t(UI.close) }, '×') as HTMLButtonElement;
        close.addEventListener('click', () => { drawerFile = null; render(); stage.focus?.(); });
        steps.append(h('section.cl-drawer', { 'aria-label': t(file.title) }, h('div.cl-drawer-head', {}, h('b', {}, t(file.title)), close), file.widget.widget(ctx)));
      }
      const p = pages[current];
      steps.append(h('h2.cl-part-title', { tabindex: -1 }, inlineCode(p.isIntro ? t(p.title) : `${current - offset + 1}. ${t(p.title)}`)));
      if (!p.isIntro) steps.append(h('p.small.muted', {}, t(UI.minutes).replace('{m}', p.minutes)));
      for (const b of p.body) steps.append(block(b));
      if (p.isIntro) {
        // nothing to check: the intro only leads to part 1
      } else if (p.goals.length) {
        const ul = h('ul.cl-goals');
        for (const g of p.goals) {
          const whyEl = h('p.cl-why', { hidden: !whyNow.get(g.id) || done.has(g.id) }, whyNow.get(g.id) ?? '');
          whyEls.set(g.id, whyEl);
          const hintOpen = openHints.has(g.id);
          const hint = h('div.cl-hint', { hidden: !hintOpen }, text(t(g.hint)));
          if (g.answer) {
            // A command the learner builds alone: the parts first, the whole command only on a second request.
            const answer = text(t(g.answer));
            answer.classList.add('cl-answer');
            answer.hidden = !revealed.has(g.id);
            if (revealed.has(g.id)) hint.append(answer);
            else {
              const reveal = h('button.btn.small.ghost.cl-reveal', { type: 'button', 'data-sk': `reveal:${g.id}` }, t(g.answerLabel ?? UI.showAnswer)) as HTMLButtonElement;
              reveal.addEventListener('click', () => { answer.hidden = false; revealed.add(g.id); reveal.remove(); });
              hint.append(reveal, answer);
            }
          }
          // The tick is hidden from screen readers, so the state is said in words (ДОС-2/1, C2).
          const btn = h('button.cl-goal', { type: 'button', 'data-sk': `goal:${g.id}`, 'aria-expanded': String(hintOpen) }, h('span.cl-tick', { 'aria-hidden': 'true' }, done.has(g.id) ? '✓' : ''), h('span', {}, inlineCode(t(g.text))), h('span.sr-only', {}, ` — ${t(done.has(g.id) ? UI.goalReached : UI.goalOpen)}`)) as HTMLButtonElement;
          btn.addEventListener('click', () => {
            hint.hidden = !hint.hidden;
            btn.setAttribute('aria-expanded', String(!hint.hidden));
            if (hint.hidden) openHints.delete(g.id); else openHints.add(g.id);
          });
          ul.append(h('li', { 'data-done': done.has(g.id) ? '1' : undefined }, btn, whyEl, hint));
        }
        steps.append(h('p.small.muted', {}, t(def.goalsNote)), ul);
      } else steps.append(recapBox(def, done));
      if (current < visible() - 1) {
        // A complete part stays open, so the learner still sees the answers to its
        // questions («Верно» and the explanation); the way on is the highlighted button.
        const complete = p.goals.length > 0 && p.goals.every((g) => done.has(g.id));
        if (complete) steps.append(h('p.small.cl-part-done', { role: 'status' }, t(UI.partDone)));
        const next = h(complete ? 'button.btn.small.primary.cl-next' : 'button.btn.small.cl-next', { type: 'button', 'data-sk': 'next' }, `${t(UI.next)} ${t(pages[current + 1].title)}`) as HTMLButtonElement;
        next.addEventListener('click', (e) => open(current + 1, e));
        steps.append(next);
      }
    };
    render();

    let positioned = false;
    const check = async () => {
      const previousCount = done.size;
      const f = await stage.facts(done);
      // Before this round's checks: only the goals the stage restored decide where a reload opens.
      let moved = false;
      // New arrivals of a queue: the list grows. A learner on the last ticket, already closed, is taken to
      // the one that has just arrived; one who went back to an earlier ticket stays there.
      const nowShown = arrivedParts();
      if (nowShown !== shown) {
        const onLast = current === visible() - 1 && (pages[current]?.goals ?? []).every((g) => done.has(g.id));
        shown = nowShown;
        if (onLast && positioned) current = visible() - 1;
        moved = true;
      }
      if (!positioned) {
        // After a reload the stage brings back the reached goals: open the part
        // the learner was on in this tab, or else the first part with goals
        // left, not part 1 (interactives review of C1, 17.12.2026).
        positioned = true;
        const stored = Number(sessionStorage.getItem(def.partKey) ?? NaN);
        const left = pages.findIndex((p) => p.goals.length > 0 && !p.goals.every((g) => done.has(g.id)));
        const target0 = Number.isInteger(stored) && stored >= 0 && stored < pages.length ? stored : done.size === 0 ? current : left < 0 ? pages.length - 1 : left;
        // A queue opens no further than the last part that has arrived.
        const target = Math.max(0, Math.min(target0, visible() - 1));
        if (target !== current) { current = target; moved = true; }
      }
      last = f;
      for (const fn of listeners) {
        try {
          fn(f);
        } catch {
          /* a widget's drawing error must not stop the checks */
        }
      }
      let changed = moved || done.size !== previousCount;
      for (const part of def.parts.slice(0, shown)) for (const g of part.goals) {
        if (done.has(g.id)) continue;
        let ok = false;
        try {
          ok = g.check(f);
        } catch {
          ok = false;
        }
        if (!ok && g.why) {
          // What the attempt misses, updated in place on every round of checks.
          let why = '';
          try { why = t(g.why(f) ?? '').replace(/`([^`]+)`/g, '$1'); } catch { why = ''; }
          whyNow.set(g.id, why);
          const el = whyEls.get(g.id);
          if (el && el.textContent !== why) { el.textContent = why; el.hidden = !why; }
        }
        if (ok) {
          done.set(g.id, stage.clock());
          stage.announce(t(g.text).replace(/`([^`]+)`/g, '$1'));
          changed = true;
        }
      }
      if (changed) {
        // The part stays where the learner is, even when it is complete: moving on by
        // itself hid the answer to the part's last question (personas C1, 17.12.2026).
        render();
      }
    };
    let checking = false;
    let again = false;
    const runCheck = () => {
      if (checking) { again = true; return; }
      checking = true;
      void check().finally(() => {
        checking = false;
        if (again && !disposed) { again = false; runCheck(); }
      });
    };
    checkNow = runCheck;
    const stepsTimer = setInterval(() => { if (!checking) runCheck(); }, 2000);
    if (def.debugGlobal) (globalThis as Record<string, unknown>)[def.debugGlobal] = { done, facts: () => last, parts: def.parts, type: (c: string, run = true) => stage.type(c, run) };

    stopAll = () => {
      clearInterval(stepsTimer);
      pop.dispose();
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
function prose<F extends GoalFacts>(text: string, stage: Stage<F>, typeLabel: string, lab: WorkshopDef<F>['labCommands'], pop: Popover): HTMLElement {
  const inline = (line: string, into: HTMLElement): HTMLElement => {
    line.split(/(`[^`]+`)/).forEach((part) => {
      if (part.startsWith('`') && part.endsWith('`')) {
        const cmd = part.slice(1, -1);
        if (stage.isCommand(cmd)) {
          // A command of the lab itself (it simulates something) carries a badge and says what it stands for.
          const sim = lab?.commands[cmd.split(/\s+/)[0]];
          const b = sim
            ? h('button.cl-cmd.cl-cmd-lab', { type: 'button', title: `${t(sim)} ${typeLabel}.`, 'data-lab': '1' }, cmd, h('span.cl-lab-badge', { 'aria-hidden': 'true' }, t(lab!.badge)))
            : h('button.cl-cmd', { type: 'button', title: typeLabel }, cmd);
          pop.attach(b, cmd);
          into.append(b);
        } else into.append(codeSpan(cmd));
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

interface Popover {
  attach(button: HTMLElement, cmd: string): void;
  hide(): void;
  dispose(): void;
}

/**
 * The popover of a command in the text: every part of the command with what it
 * means. It opens when the pointer rests on the command or the command gets
 * focus; a click types the command. On a touch screen the first tap opens the
 * popover, and its button types the command.
 */
function commandPopover<F extends GoalFacts>(def: WorkshopDef<F>, typeCmd: (c: string) => void): Popover {
  const box = h('div.ws-pop', { role: 'tooltip', hidden: true });
  document.body.append(box);
  let owner: HTMLElement | null = null;
  let timer = 0;
  const clean = (cmd: string) => cmd.replace(/<[^>]+>/g, '');
  const hide = () => {
    clearTimeout(timer);
    box.hidden = true;
    owner?.removeAttribute('aria-describedby');
    owner = null;
  };
  const later = () => { clearTimeout(timer); timer = window.setTimeout(hide, 250); };
  box.id = `ws-pop-${Math.random().toString(36).slice(2, 8)}`;
  box.addEventListener('mouseenter', () => clearTimeout(timer));
  box.addEventListener('mouseleave', later);
  const show = (b: HTMLElement, cmd: string, tokens: Token[]) => {
    clearTimeout(timer);
    owner = b;
    clear(box);
    box.append(h('p.ws-pop-head', {}, t(UI.partsOf)),
      h('dl.ws-pop-parts', {}, ...tokens.flatMap((tk) => [
        h('dt', {}, h('code.ws-an-tok', { 'data-role': tk.role }, tk.text)),
        h('dd', {}, h('span.ws-an-role', { 'data-role': tk.role }, t(ROLE_LABEL[tk.role])), ' ', inlineCode(t(tk.note))),
      ])));
    const go = h('button.btn.small.ws-pop-type', { type: 'button' }, t(def.typeLabel)) as HTMLButtonElement;
    go.addEventListener('click', () => { typeCmd(clean(cmd)); hide(); });
    box.append(go);
    box.hidden = false;
    b.setAttribute('aria-describedby', box.id);
    const r = b.getBoundingClientRect();
    const w = Math.min(380, window.innerWidth - 16);
    box.style.width = `${w}px`;
    box.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - w - 8))}px`;
    const below = r.bottom + 6;
    const height = box.offsetHeight;
    box.style.top = `${below + height > window.innerHeight && r.top - height - 6 > 0 ? r.top - height - 6 : below}px`;
  };
  return {
    attach(b, cmd) {
      const tokens = def.explain?.(clean(cmd)) ?? null;
      // On a touch screen the first tap opens the popover (its button types the command);
      // the focus that the tap gives the button must not count as "already open".
      let touch = false;
      let openBefore = false;
      // After a click types the command, the popover stays away until the pointer leaves,
      // so it does not cover the terminal's buttons.
      let quiet = false;
      b.addEventListener('pointerdown', (e) => { touch = e.pointerType === 'touch'; openBefore = owner === b && !box.hidden; });
      b.addEventListener('click', () => {
        if (touch && tokens && !openBefore) { show(b, cmd, tokens); return; }
        quiet = true;
        hide();
        typeCmd(clean(cmd));
      });
      if (!tokens) return;
      // The popover says more than a tooltip would, so the native one would only get in the way.
      b.removeAttribute('title');
      b.addEventListener('mouseenter', () => { if (!quiet) timer = window.setTimeout(() => show(b, cmd, tokens), 350); });
      b.addEventListener('mouseleave', () => { quiet = false; later(); });
      b.addEventListener('focus', () => { if (!quiet && !touch) show(b, cmd, tokens); });
      b.addEventListener('blur', (e) => { if (!box.contains((e as FocusEvent).relatedTarget as Node)) later(); });
      b.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Escape') hide(); });
    },
    hide,
    dispose: () => { hide(); box.remove(); },
  };
}

/**
 * A `code` span: a short one (a name, a flag) never breaks at its hyphens; a
 * long command wraps inside the steps column instead of pushing it sideways
 * (personas C1, 17.12.2026: the Kafka producer line and the DELETE of
 * restore-orders ran past the column's edge).
 */
function codeSpan(code: string): HTMLElement {
  return h(code.length > 28 || /\s/.test(code) ? 'code.cl-code-long' : 'code', {}, code);
}

/** Text with `code` spans as <code>. */
function inlineCode(text: string): DocumentFragment {
  const f = document.createDocumentFragment();
  text.split(/(`[^`]+`)/).forEach((part) => f.append(part.startsWith('`') && part.endsWith('`') ? codeSpan(part.slice(1, -1)) : part));
  return f;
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
