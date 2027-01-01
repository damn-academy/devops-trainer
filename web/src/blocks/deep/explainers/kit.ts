// The living-model kit of the deep course. Each explainer of module 1 is a
// small machine with its own mechanics (sheets of overlayfs, a memory jar, a
// CPU tape, an envelope on a wire, a relay of programs), so it draws its own
// SVG. The kit gives every scene the same frame around it: knobs grouped by
// the part of the system they change, "Break it" switches that name the real
// fault, "What will happen?" questions resolved from the recomputed run, a
// sticky step bar with a full-sentence caption, a stop banner with the real
// tool message, cards for every element, keyboard access, a phone layout and
// reduced motion.
//
// A scene is pure logic plus a drawing: `run(params, broken)` returns frames,
// and `draw` paints one frame. Tests call `run` directly.
//
// A living scene returns `objects` instead of `draw`: keyed things with
// state, which the shared engine (src/engine/scene) moves from frame to frame
// with motions that mean what happened, runs on a model clock and lets the
// learner drag (always duplicated by a button or a knob).

import { clear, calm, h, s } from '../../../core/dom';
import { bi, lang, onLangChange, t, type Bi } from '../../../core/i18n';
import type { ExplainerCtx, ExplainerReg, Mounted } from '../../../core/types';
import { Stage, undoubled, type Obj } from '../../../engine/scene';
import { renderInline, typeset } from '../../../core/markdown';

/** A knob value in the page language, without float noise. */
const localNum = (n: number): string => (Number.isFinite(n) ? n.toLocaleString(lang() === 'ru' ? 'ru-RU' : 'en-US', { maximumFractionDigits: 6, useGrouping: false }) : String(n));

export type Val = number | boolean | string;
export type Params = Record<string, Val>;

export interface Card {
  title: Bi | string;
  what: Bi;
  who: Bi;
  /** Commands that show this element on a real machine. */
  see?: string;
  /** The label of the `who` line when it is not "who creates it" (an overview names the lesson instead). */
  whoLabel?: Bi;
}

export interface Knob {
  id: string;
  label: Bi;
  kind: 'toggle' | 'choice' | 'range';
  default: Val;
  options?: { id: string; label: Bi }[];
  min?: number;
  max?: number;
  step?: number;
  unit?: Bi;
  group?: Bi;
  /** State that only actions change (not drawn as a control). */
  hidden?: boolean;
  /** Drawn only when true (a knob that matters in one part of a model). */
  when?(p: Params): boolean;
  /** How a range shows its value (`37` as `1.37`); without it the value is shown with the decimal mark of the page language. */
  format?(v: number): string;
}

export interface Brk {
  id: string;
  label: Bi;
  /** Shown only when this holds, like a knob's `when`. */
  when?: (p: Params) => boolean;
}

/** An action button: it changes the parameters and jumps to the frames it adds. */
export interface Act {
  id: string;
  label: Bi;
  apply(p: Params): Params;
  /** A shortcut: instead of changing the parameters, jump to this frame of the current run
   * (a frame id, or a function of the frames and the current index that returns the index). */
  goto?: string | ((frames: Frame<any>[], index: number) => number);
  /** Hidden when false. */
  when?(p: Params): boolean;
}

export type Change =
  | { kind: 'param'; id: string; value: Val }
  | { kind: 'break'; id: string; on: boolean }
  | { kind: 'action'; id: string }
  | { kind: 'frame'; id: string };

export interface Ask {
  id: string;
  prompt: Bi;
  options: { id: string; text: Bi }[];
  /** Ask before this change is applied, or before this frame is shown; `broken` holds the breaks on before the change. */
  trigger(c: Change, p: Params, broken?: ReadonlySet<string>): boolean;
  /** Reads the run after the change and names the right option. */
  resolve(frames: Frame<any>[], p: Params): string;
  why: Bi;
}

export interface Frame<S> {
  id: string;
  caption: Bi;
  /** The element that acts in this frame (highlighted). */
  focus?: string;
  state: S;
  /** The run stopped here, as the real system would. */
  stop?: { tool: string; note: Bi };
}

export interface View {
  narrow: boolean;
  /** The current parameters. */
  p: Params;
  /** True when this frame was reached by one step forward: moving things animate. */
  animate: boolean;
  focus?: string;
}

export interface Scene<S> {
  id: string;
  title: Bi;
  summary: Bi;
  /** A title of its own for the parameters a lesson mounts the scene with (one part of a scene shown in two lessons). */
  titleFor?: (p: Params) => Bi | undefined;
  /** The same for the summary. */
  summaryFor?: (p: Params) => Bi | undefined;
  legend?: { cls: string; text: Bi }[];
  knobs: Knob[];
  breaks?: Brk[];
  breakTitle?: Bi;
  /** The heading over the stop of a break, where "Stopped" does not fit (a language slip, not a failing system). */
  stopTitle?: Bi;
  actions?: Act[];
  asks?: Ask[];
  cards: Record<string, Card>;
  size(narrow: boolean): { w: number; h: number };
  run(p: Params, broken: Set<string>): Frame<S>[];
  /** Paints one frame from scratch (the older scenes). */
  draw?(g: SVGGElement, f: Frame<S>, v: View): void;
  /** A living scene: the keyed objects of a frame; the engine moves them between frames. */
  objects?(f: Frame<S>, v: View): Obj[];
  /** Model seconds at the end of a frame: drives the clock readout and the background processes. */
  time?(f: Frame<S>): number;
  /** The clock readout for a model time («t = 40 s», a date). */
  timeLabel?(t: number): string;
  /** The card the clock opens. */
  clockCard?: string;
  /** Where the clock readout sits (its centre), when the top right corner is taken. */
  clockAt?(size: { w: number; h: number }): [number, number];
  /** Model seconds per screen second when a frame covers no model time. */
  idleRate?: number;
  /** Knob values the current frame shows (a story that moves the quantity a knob controls). */
  knobsFor?(f: Frame<S>, p: Params): Params;
  /** A tap on element `id` of the drawing (or on the part of it marked `data-tap`): the control it stands for (as in
   * `drop`), true when the scene has worked the model itself through `api` (one lamp of a row flipped), or null to open
   * its card. A learner who taps a drawn lamp expects it to light up, not an explanation (csintro persona round, 01.01.2027). */
  tap?(id: string, p: Params, api?: SceneApi, f?: Frame<S>): string | true | null;
  /** A drag of `key` ended on `target`: the control it stands for, `act:<id>` or `knob:<id>=<value>`. */
  drop?(key: string, target: string, p: Params): string | null;
  /** Extra HTML under the drawing: counters, tcpdump, command output. */
  below?(f: Frame<S>, p: Params, api: SceneApi, all: Frame<S>[], index: number): HTMLElement | null;
  /** Extra buttons inside a card (overlay: actions on a file). */
  cardExtra?(id: string, f: Frame<S>, p: Params, api: SceneApi): HTMLElement | null;
  /** One sentence: what changed and why. */
  delta?(prev: Frame<S>[], next: Frame<S>[], c: Change, p0: Params, p1: Params): Bi | null;
  /** Where to go after a knob, a break or an action changes the run: the index of the frame that shows its effect
   * (default: the same frame for a knob, the stop for a break, the first new frame for an action; undefined keeps the default). */
  jump?(c: Change, frames: Frame<S>[], p: Params): number | undefined;
  /** Breaks exclude each other: they are drawn as radio buttons, with this label for "none". */
  exclusiveBreaks?: Bi;
  /** Breaks stay locked until the learner has reached the frame with this id (the model is built). */
  breaksAfter?: string;
  /** The line under locked breaks. */
  breaksLocked?: Bi;
  /** The line shown when the walkthrough is complete: what to try next in this scene. */
  done?: Bi;
  /** The completion line built from the outcome of the current run: a run that stopped must not read as a success.
   * Without it, a run with a stop frame gets the kit's line about the stop and any other run gets `done`. */
  doneFor?(frames: Frame<S>[], p: Params): { ok: boolean; text: Bi } | null;
  /** The element card opens right under the drawing, above the outputs. */
  cardUnderStage?: boolean;
  /** On a phone: knobs fold into one line above the drawing, and only the step buttons stick to the top. */
  compactPhone?: boolean;
  /** On a phone the folded knobs start open: the text above the drawing sends the learner to one of them. */
  controlsOpen?: boolean;
  /** On a phone: the drawing keeps its natural size and scrolls sideways (a drawn scene that does not fold). */
  scrollOnPhone?: boolean;
  /**
   * The model opens playing (project rule of 31.12.2026: show first, then act): once it comes into
   * view, the run plays once to its last frame. It does not play in calm mode or with reduced motion,
   * nor after a step was restored on reload, and it stops as soon as the learner touches any control.
   */
  autoplay?: boolean;
  /**
   * The first touch is guided: the control with this `data-dx-key` (`fwd`, `play`, `act-<id>`,
   * `brk-<id>`, `knob-<id>`) gets a pulsing outline and a short label until it is first pressed.
   * A function picks the control from the parameters a lesson mounts the scene with.
   */
  firstTouch?: string | ((p: Params) => string | undefined);
  /** The label of the first-touch mark; «Нажмите сюда» by default. */
  firstTouchLabel?: Bi;
}

export interface SceneApi {
  change(c: Change, patch?: Params): void;
  rerender(): void;
}

export const L = {
  step: bi('Шаг', 'Step'),
  of: bi('из', 'of'),
  play: bi('Проиграть', 'Play'),
  pause: bi('Пауза', 'Pause'),
  back: bi('Шаг назад', 'Step back'),
  fwd: bi('Шаг вперёд', 'Step forward'),
  first: bi('В начало', 'To the start'),
  knobs: bi('Параметры', 'Parameters'),
  breakIt: bi('Сломать', 'Break it'),
  changed: bi('Что изменилось', 'What changed'),
  predict: bi('Что будет?', 'What will happen?'),
  youSaid: bi('Вы предположили', 'You predicted'),
  happened: bi('Вышло', 'What happened'),
  right: bi('Совпало', 'Right'),
  wrong: bi('Не совпало', 'Not quite'),
  skip: bi('Пропустить прогноз', 'Skip prediction'),
  answerBelow: bi('Сначала ответьте на вопрос под этой панелью', 'Answer the question under this bar first'),
  cardWho: bi('Кто создаёт', 'Who creates it'),
  cardSee: bi('Как посмотреть', 'How to look at it'),
  close: bi('Закрыть карточку', 'Close the card'),
  stoppedAt: bi('Остановилось', 'Stopped'),
  legend: bi('Как читать схему', 'How to read the diagram'),
  hint: bi('Нажмите на любой элемент схемы, и появится карточка с его объяснением.', 'Tap or click any element of the diagram to open a card that explains it.'),
  hintTap: bi('Нажмите на элемент схемы: переключатели на ней срабатывают от нажатия, а остальные элементы открывают карточку с объяснением.', 'Tap an element of the diagram: the switches on it work when tapped, and the other elements open a card that explains them.'),
  wide: bi('Схема шире экрана: листайте её вбок. Она открывается на том месте, где идёт текущий шаг.', 'The diagram is wider than the screen: swipe it sideways. It opens at the place of the current step.'),
  done: bi('Вы прошли все шаги. Измените настройку схемы, чтобы посмотреть другой прогон.', 'You have gone through all the steps. Change a setting of the diagram to watch another run.'),
  /** The completion line of a run that stopped: the scene's own `done` may describe the run that went through. */
  doneStopped: (step: number): Bi => bi(
    `Просмотр завершён, но этот прогон закончился не так, как задумано: что пошло не так, объясняет шаг ${step}. Выключите поломку или верните параметры, чтобы увидеть прогон без сбоя.`,
    `Walkthrough complete, but this run did not end as intended: step ${step} explains what went wrong. Turn the break off or restore the parameters to see a run without the failure.`,
  ),
  capMore: bi('Показать подпись целиком', 'Show the whole caption'),
  capLess: bi('Свернуть подпись', 'Fold the caption'),
  actions: bi('Действия', 'Actions'),
  controls: bi('Ручки и переключатели', 'Knobs and switches'),
  touch: bi('Нажмите сюда', 'Press here'),
};

/** Visibility steps the autoplay observer reports at: a tall host never reaches half its own height in view. */
const SEEN_STEPS = [0, 0.1, 0.2, 0.3, 0.4, 0.5];
/**
 * A model counts as seen when half of it is in view, or when it covers half the viewport: a host
 * taller than twice the screen (a square drawing on a phone) never shows half of itself
 * (review of track B, 31.12.2026).
 */
export const halfSeen = (e: Pick<IntersectionObserverEntry, 'isIntersecting' | 'intersectionRatio' | 'intersectionRect' | 'rootBounds'>): boolean => {
  if (!e.isIntersecting) return false;
  if (e.intersectionRatio >= 0.5) return true;
  const view = e.rootBounds?.height ?? (typeof window !== 'undefined' ? window.innerHeight : 0);
  return view > 0 && e.intersectionRect.height >= view / 2;
};

/** How long a caption stays on screen while playing: about 45 ms per character, 3–14 s. */
export function readMs(text: string): number {
  return Math.min(14000, Math.max(3000, 45 * text.length));
}

// ── SVG helpers ───────────────────────────────────────────────────────────

export type Pt = [number, number];

/** A clickable, focusable element that opens the card `id`. */
export function el(id: string, scene: Scene<any>, cls: string, ...children: (SVGElement | null | false)[]): SVGGElement {
  const card = scene.cards[id];
  const g = s('g', { class: `dx-el ${cls}`, 'data-card': id, tabindex: 0, role: 'button', 'aria-label': card ? t(card.title) : id }) as SVGGElement;
  for (const c of children) if (c) g.append(c);
  return g;
}

export function rect(x: number, y: number, w: number, hgt: number, cls = '', r = 6): SVGElement {
  return s('rect', { x, y, width: w, height: hgt, rx: r, class: cls });
}

/** Text with optional wrapping at `max` characters per line. */
export function text(x: number, y: number, str: string, cls = '', max = 0, anchor: 'start' | 'middle' | 'end' = 'start', lh = 14): SVGElement {
  const node = s('text', { x, y, class: cls, 'text-anchor': anchor });
  const lines = max ? wrap(str, max) : str.split('\n');
  lines.forEach((line, i) => node.append(s('tspan', { x, dy: i === 0 ? 0 : lh }, line)));
  return node;
}

export function wrap(str: string, max: number): string[] {
  const out: string[] = [];
  for (const para of str.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      if (line && (line + ' ' + word).length > max) {
        out.push(line);
        line = word;
      } else line = line ? `${line} ${word}` : word;
    }
    out.push(line);
  }
  return out;
}

export function line(a: Pt, b: Pt, cls = ''): SVGElement {
  return s('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: cls });
}

export function path(d: string, cls = ''): SVGElement {
  return s('path', { d, class: cls });
}

/** A thing that moves from `from` to `to` when the frame animates; otherwise it simply stands at `to`. */
export function mover(from: Pt | undefined, to: Pt, v: View, ...children: SVGElement[]): SVGGElement {
  const g = s('g', { class: 'dx-mv' }) as SVGGElement;
  const f = from && v.animate ? from : to;
  g.setAttribute('style', `--fx:${f[0]}px;--fy:${f[1]}px;--tx:${to[0]}px;--ty:${to[1]}px`);
  g.setAttribute('transform', `translate(${to[0]} ${to[1]})`);
  for (const c of children) g.append(c);
  return g;
}

/** The point `d` short of `to` on the way from `from`: an envelope stops there, beside its target instead of on top of its labels. */
export function shortOf(from: Pt | undefined, to: Pt, d: number): Pt {
  if (!from) return to;
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  return len <= d ? to : [to[0] - (dx / len) * d, to[1] - (dy / len) * d];
}

/** A labelled letter-envelope: the thing handed over between two places. */
export function envelope(lines: string[], cls = '', w = 132): SVGGElement {
  const hgt = 12 + lines.length * 13;
  const g = s('g', { class: `dx-env ${cls}` }) as SVGGElement;
  g.append(rect(-w / 2, -hgt / 2, w, hgt, 'dx-env-body', 3));
  g.append(path(`M${-w / 2} ${-hgt / 2} L0 ${-hgt / 2 + 9} L${w / 2} ${-hgt / 2}`, 'dx-env-flap'));
  lines.forEach((l, i) => g.append(text(0, -hgt / 2 + 20 + i * 13, l, 'dx-mono dx-small', 0, 'middle')));
  return g;
}

/** `code` and **bold** inside card texts; the text around them goes through the site's typographer,
 *  like lesson text (review round 23.12.2026, КОР-3/2: straight apostrophes stayed in captions). */
export function inline(str: string): (Node | string)[] {
  const out: (Node | string)[] = [];
  const re = /`([^`]+)`|\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(str))) {
    if (m.index > last) out.push(typeset(str.slice(last, m.index)));
    out.push(m[1] !== undefined ? h('code', {}, m[1]) : h('strong', {}, m[2]));
    last = m.index + m[0].length;
  }
  if (last < str.length) out.push(typeset(str.slice(last)));
  return out;
}

// ── Mount ─────────────────────────────────────────────────────────────────

interface Pending {
  ask: Ask;
  apply(): void;
  /** The change the prediction waits on: the controls show it as already made. */
  change?: Change;
}

/** One id per page load: a step kept in sessionStorage is restored only after a reload, never on a second mount in the same page. */
const PAGE_LOAD = Math.random().toString(36).slice(2);

export function mountScene<S>(scene: Scene<S>, root: HTMLElement, ctx: ExplainerCtx): Mounted {
  const p: Params = Object.fromEntries(scene.knobs.map((k) => [k.id, k.default]));
  for (const [k, v] of Object.entries(ctx.params ?? {})) p[k] = v;
  const broken = new Set<string>();
  let frames = scene.run(p, broken);
  let index = 0;
  let animate = false;
  let playing: ReturnType<typeof setTimeout> | null = null;
  let card: string | null = null;
  let deltaText: Bi | null = null;
  let pending: Pending | null = null;
  /** A prediction stopped «Проиграть»: once it is answered or skipped, the run goes on by itself (review round of module 6, 24.12.2026). */
  let resume = false;
  let verdict: { ask: Ask; choice: string; right: string } | null = null;
  const asked = new Set<string>();
  const seen = new Set<number>([0]);
  /**
   * The steps seen of each run (parameters and breaks): the model counts once every step of any
   * one run was shown. Counting only the run with the default parameters left a learner who had
   * tried the knobs first and then pressed «Проиграть» without the credit (persona Igor, round of
   * module 9, 25.12.2026).
   */
  const runKey = () => JSON.stringify([Object.entries(p).sort(([x], [y]) => x.localeCompare(y)), [...broken].sort()]);
  const firstRun = runKey();
  const runs = new Map<string, Set<number>>([[firstRun, new Set([0])]]);
  const runSeen = () => runs.get(runKey()) ?? runs.set(runKey(), new Set()).get(runKey())!;
  /**
   * Where the learner was in the first run, kept so a reload goes on from that step (round of module 9).
   * Only a reload restores it: a model mounted again in the same page load (another lesson with the
   * same model, a test) starts from step 1, as before.
   */
  const stepKey = `dx.step.${scene.id}.${JSON.stringify(ctx.params ?? {})}`;
  const keptStep = (() => { try { return JSON.parse(sessionStorage.getItem(stepKey) ?? 'null') as { index: number; seen: number[]; load?: string } | null; } catch { return null; } })();
  const restored = !!keptStep && keptStep.load !== PAGE_LOAD && keptStep.index > 0 && keptStep.index < frames.length;
  if (restored) {
    index = keptStep!.index;
    for (const i of keptStep!.seen) if (i < frames.length) { seen.add(i); runs.get(firstRun)!.add(i); }
  }
  // A run seen to the end before the reload was counted then; it is not counted a second time.
  let complete = restored && frames.every((_, i) => runs.get(firstRun)!.has(i));
  let narrow = false;
  let breaksOpen = !scene.breaksAfter;
  let foldOpen = !!scene.controlsOpen;
  /** On a phone the sticky caption folds to a few lines; the learner opens it for the current step. */
  let capOpen = false;
  let capStep = -1;
  /** The first-touch mark waits until its control is pressed once. */
  const touchKey = typeof scene.firstTouch === 'function' ? scene.firstTouch({ ...p }) : scene.firstTouch;
  let touchDone = !touchKey;
  /** Autoplay runs at most once and gives way to any touch of the learner. */
  let autoplayed = !scene.autoplay;
  let autoplaying = false;

  const title = scene.titleFor?.(p) ?? scene.title;
  // The control a drag stands for: the same action or knob a keyboard user presses.
  const control = (alt: string): { label: string; run(): void } | null => {
    const [kind, rest] = [alt.slice(0, alt.indexOf(':')), alt.slice(alt.indexOf(':') + 1)];
    if (kind === 'act') {
      const a = scene.actions?.find((x) => x.id === rest);
      if (!a || (a.when && !a.when(p))) return null;
      return { label: t(a.label), run: () => act(a) };
    }
    if (kind === 'knob') {
      // `knob:ax=2;ay=1`: a drag that sets two knobs at once (a point on a plane); the first is the change, the rest come with it.
      const parts = rest.split(';').map((x) => x.split('='));
      const valueOf = (k: Knob, raw: string | undefined): Val => (raw === undefined ? p[k.id] : k.kind === 'range' ? Number(raw) : k.kind === 'toggle' ? raw === 'true' : raw);
      const [id, raw] = parts[0];
      const k = scene.knobs.find((x) => x.id === id && !x.hidden);
      if (!k) return null;
      const patch: Params = {};
      for (const [pid, praw] of parts.slice(1)) {
        const pk = scene.knobs.find((x) => x.id === pid && !x.hidden);
        if (pk) patch[pid] = valueOf(pk, praw);
      }
      return { label: t(k.label), run: () => api.change({ kind: 'param', id, value: valueOf(k, raw) }, parts.length > 1 ? patch : undefined) };
    }
    return null;
  };
  const stage = scene.objects ? new Stage({
    cardLabel: (id) => { const c = scene.cards[id]; return c ? t(c.title) : id; },
    // A tap on a living scene works the model as it does on a drawn one (`tap`), and opens the card otherwise.
    onPick: (id, mark) => {
      const alt = pending || !scene.tap ? null : scene.tap(mark ?? id, { ...p }, api, frames[index]);
      if (alt === true) return;
      const c = typeof alt === 'string' ? control(alt) : null;
      if (c) c.run(); else openCard(id);
    },
    onDrop: (key, target) => { if (pending) return; const alt = scene.drop?.(key, target, { ...p }); if (alt) control(alt)?.run(); },
    altLabel: (alt) => control(alt)?.label,
    timeLabel: scene.timeLabel,
    clockCard: scene.clockCard,
    clockAt: scene.clockAt,
    idleRate: scene.idleRate,
  }) : null;
  let shownTime: number | undefined;
  let shownFrame = '';
  let changes = 0;
  const wrapEl = h('section.dx', { 'aria-label': t(title), tabindex: 0, 'data-dx-key': 'root' });
  root.append(wrapEl);
  // The sticky step bar must not hide what the keyboard focuses below it: the page scrolls the
  // focused object out from under the bar (review round 23.12.2026, ДОС-4/1).
  // Only keyboard focus scrolls. A mouse or touch press focuses its control on pointerdown, and
  // scrolling the page then moved the control from under the pointer before pointerup, so the
  // click never reached it: answers to a prediction, «Пропустить прогноз» and the break switches
  // did nothing, and the scene stayed locked on the question (persona round 24.12.2026).
  let pressing = false;
  wrapEl.addEventListener('pointerdown', () => { pressing = true; }, true);
  const released = () => { setTimeout(() => { pressing = false; }, 0); };
  wrapEl.addEventListener('pointerup', released, true);
  wrapEl.addEventListener('pointercancel', released, true);
  // On a phone the focus of a tap arrives with the synthetic mousedown, after pointerup has
  // already cleared `pressing`, and the old test «above the bar's bottom» held for every control
  // placed above the bar in the page: the page jumped between the tap and its click, and the
  // first tap on a prediction answer was lost (re-check round 24.12.2026, Н-1). So the browser's
  // own keyboard-focus test decides, and only while the bar is stuck to the top of the window.
  const keyboardFocus = (el: Element): boolean => {
    try { return el.matches(':focus-visible'); } catch { return !pressing; }
  };
  wrapEl.addEventListener('focusin', (e) => {
    if (pressing) return;
    const bar = wrapEl.querySelector('.dx-bar');
    const el = e.target as Element;
    if (!bar || bar.contains(el) || el === wrapEl || typeof el.getBoundingClientRect !== 'function') return;
    if (!keyboardFocus(el)) return;
    const b = bar.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    // The bar covers something only while it is stuck to the top of the window.
    const stuckAt = parseFloat(getComputedStyle(bar).top) || 0;
    const stuck = Math.abs(b.top - stuckAt) < 2;
    if (b.height && stuck && r.top < b.bottom + 4) window.scrollBy({ top: r.top - b.bottom - 12 });
  });

  const markSeen = () => {
    seen.add(index);
    const run = runSeen();
    run.add(index);
    if (runKey() === firstRun) { try { sessionStorage.setItem(stepKey, JSON.stringify({ index, seen: [...run], load: PAGE_LOAD })); } catch { /* storage may be off */ } }
    ctx.record({ kind: 'explainer.step', explainer: scene.id, step: index, total: frames.length });
    checkComplete();
  };
  /** The model counts once every step of one run was shown. */
  const checkComplete = () => {
    if (!complete && frames.every((_, i) => runSeen().has(i))) {
      complete = true;
      ctx.record({ kind: 'explainer.done', explainer: scene.id });
      ctx.onComplete();
    }
  };

  const stopPlay = () => {
    if (playing) clearTimeout(playing);
    playing = null;
  };

  const go = (i: number, anim = false, byPlay = false) => {
    const next = Math.max(0, Math.min(frames.length - 1, i));
    const f = frames[next];
    if (next === index + 1) {
      const ask = scene.asks?.find((a) => !asked.has(a.id) && a.trigger({ kind: 'frame', id: f.id }, p, broken));
      // Autoplay only shows: it stops before a step with a prediction, and the learner's own step asks it.
      if (ask && autoplaying) {
        autoplaying = false;
        stopPlay();
        render();
        return;
      }
      if (ask) {
        resume = playing !== null;
        stopPlay();
        asked.add(ask.id);
        pending = { ask, apply: () => go(next, true) };
        render();
        return;
      }
    }
    animate = anim && next === index + 1 && !calm();
    // The answer to a prediction stays for the step it predicted and folds away on the next one.
    if (next !== index) verdict = null;
    index = next;
    markSeen();
    render();
    // A step of «Проиграть» leaves the page where the learner scrolled it; a step they pressed brings the drawing back.
    if (!byPlay) revealDrawing();
  };

  /** `extra`: more time on the current step, for the answer to a prediction under it. */
  const schedule = (extra = 0) => {
    stopPlay();
    if (index >= frames.length - 1) return render();
    playing = setTimeout(() => {
      go(index + 1, true, true);
      if (index < frames.length - 1 && !pending && playing) schedule();
      else {
        playing = null;
        autoplaying = false;
        render();
      }
    }, readMs(t(frames[index].caption)) + extra);
    render();
  };
  /** After a prediction that stopped the run: go on, leaving time to read the verdict. */
  const resumeAfterAsk = (why?: Bi) => {
    if (!resume) return;
    resume = false;
    schedule(why ? readMs(t(why)) : 0);
  };

  /**
   * On a phone the bar sticks to the top of the window and covers the top of the
   * drawing while the page is scrolled (review rounds of modules 4 and 6): stuck,
   * it folds its caption to three lines, and a step moves the page so the top of the
   * drawing is just under it.
   */
  const stuckBar = (): HTMLElement | null => {
    const bar = wrapEl.querySelector<HTMLElement>('.dx-bar');
    if (!bar || !narrow) return null;
    const at = parseFloat(getComputedStyle(bar).top) || 0;
    return Math.abs(bar.getBoundingClientRect().top - at) < 2 ? bar : null;
  };
  const markStuck = () => {
    const bar = wrapEl.querySelector<HTMLElement>('.dx-bar');
    if (bar) bar.classList.toggle('dx-stuck', stuckBar() !== null);
  };
  const revealDrawing = () => {
    const bar = stuckBar();
    const drawing = wrapEl.querySelector<HTMLElement>('.dx-stage, .stage, svg.dx-svg');
    if (!bar || !drawing) return;
    const b = bar.getBoundingClientRect().bottom, d = drawing.getBoundingClientRect().top;
    if (d < b - 1) window.scrollBy({ top: d - b - 8 });
  };
  const onScroll = () => markStuck();
  window.addEventListener('scroll', onScroll, { passive: true });

  const applyChange = (c: Change, patch?: Params) => {
    const before = frames;
    const p0 = { ...p };
    if (patch) Object.assign(p, patch);
    if (c.kind === 'param') p[c.id] = c.value;
    if (c.kind === 'break' && c.on && scene.exclusiveBreaks) broken.clear();
    if (c.kind === 'break') (c.on ? broken.add(c.id) : broken.delete(c.id));
    frames = scene.run(p, broken);
    deltaText = scene.delta?.(before, frames, c, p0, p) ?? null;
    if (c.kind === 'action') {
      // Jump to the first frame the action added.
      let k = 0;
      while (k < before.length && k < frames.length && before[k].id === frames[k].id) k++;
      index = Math.min(k, frames.length - 1);
      animate = false;
    } else if (c.kind === 'break' && c.on) {
      const stop = frames.findIndex((f) => f.stop);
      index = stop >= 0 ? stop : Math.min(index, frames.length - 1);
      animate = false;
    } else {
      const same = frames.findIndex((f) => f.id === before[index]?.id);
      index = same >= 0 ? same : Math.min(index, frames.length - 1);
      animate = false;
    }
    const to = c.kind === 'param' || c.kind === 'break' || c.kind === 'action' ? scene.jump?.(c, frames, p) : undefined;
    if (to !== undefined && to >= 0) index = Math.min(to, frames.length - 1);
    // A living scene moves its things into the new state: the stage compares what it shows with the new frame.
    if (stage) {
      animate = !calm();
      changes++;
    }
    seen.add(index);
    runSeen().add(index);
    // A run of one step is shown whole as soon as a change lands on it: a model of one frame
    // (the lamps of module 2) counted only after «Проиграть», which did nothing at «Шаг 1 из 1»
    // (persona round of 31.12.2026).
    checkComplete();
  };

  const api: SceneApi = {
    change(c, patch) {
      stopPlay();
      card = null;
      verdict = null;
      const ask = scene.asks?.find((a) => !asked.has(a.id) && a.trigger(c, { ...p, ...(patch ?? {}) }, broken));
      if (ask) {
        asked.add(ask.id);
        // While a prediction about a new exclusive break is open, the drawing shows the healthy
        // system, not the previous break (review round 23.12.2026, СХЕ-3/6).
        if (c.kind === 'break' && c.on && scene.exclusiveBreaks && broken.size) {
          broken.clear();
          frames = scene.run(p, broken);
          index = Math.min(index, frames.length - 1);
          deltaText = null;
        }
        pending = { ask, apply: () => { applyChange(c, patch); render(); }, change: c };
        render();
        // A question asked by a control under the drawing appears above it: on a phone it was off
        // the screen, so the page brings it into view (persona round of 31.12.2026).
        const askEl = wrapEl.querySelector<HTMLElement>('.dx-ask');
        if (askEl && typeof askEl.getBoundingClientRect === 'function') {
          const r = askEl.getBoundingClientRect();
          if (r.top < 0 || r.bottom > window.innerHeight) askEl.scrollIntoView?.({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
        }
        return;
      }
      applyChange(c, patch);
      render();
    },
    rerender: () => render(),
  };

  // An action either changes the parameters (and the run) or, as a shortcut, jumps to a frame of the run.
  const act = (a: Act) => {
    if (!a.goto) return api.change({ kind: 'action', id: a.id }, a.apply({ ...p }));
    const target = typeof a.goto === 'string' ? frames.findIndex((f) => f.id === a.goto) : a.goto(frames, index);
    if (target < 0) return;
    stopPlay();
    card = null;
    verdict = null;
    deltaText = null;
    animate = !!stage && !calm();
    index = Math.max(0, Math.min(frames.length - 1, target));
    ctx.record({ kind: 'x.explainer.action', explainer: scene.id, action: a.id });
    markSeen();
    render();
  };

  const answer = (choice: string) => {
    if (!pending) return;
    const { ask, apply } = pending;
    pending = null;
    apply();
    const right = ask.resolve(frames, p);
    verdict = { ask, choice, right };
    ctx.record({ kind: 'explainer.predict', explainer: scene.id, about: ask.id, choice, correct: choice === right });
    render();
    resumeAfterAsk(ask.why);
  };

  // A story may move a knob's quantity itself (versions on the ladder): the control shows the value of the frame.
  const shownParams = (): Params => {
    const c = pending?.change;
    return { ...p, ...(scene.knobsFor?.(frames[index], p) ?? {}), ...(c?.kind === 'param' ? { [c.id]: c.value } : {}) };
  };
  /** Breaks as the controls show them: with the one a prediction waits on. */
  const shownBroken = (): Set<string> => {
    const c = pending?.change;
    const out = new Set(c?.kind === 'break' && c.on && scene.exclusiveBreaks ? [] : broken);
    if (c?.kind === 'break') (c.on ? out.add(c.id) : out.delete(c.id));
    return out;
  };
  const knobEl = (k: Knob): HTMLElement => {
    const el = knobBody(k);
    // Only the knob a first-touch mark points at gets a key: other scenes render as before.
    if (touchKey === `knob-${k.id}`) el.setAttribute('data-dx-key', `knob-${k.id}`);
    return el;
  };
  const knobBody = (k: Knob): HTMLElement => {
    const p = shownParams();
    const id = `${scene.id}-${k.id}`;
    if (k.kind === 'toggle') {
      return h('label.dx-knob.dx-toggle', {},
        h('input', { type: 'checkbox', id, checked: !!p[k.id], disabled: !!pending, onchange: (e: Event) => api.change({ kind: 'param', id: k.id, value: (e.target as HTMLInputElement).checked }) }),
        h('span', {}, ...inline(t(k.label))));
    }
    if (k.kind === 'choice') {
      return h('fieldset.dx-knob.dx-choice', {},
        h('legend', {}, ...inline(t(k.label))),
        h('div.segmented', { role: 'radiogroup' },
          ...(k.options ?? []).map((o) => h('label', {},
            h('input', { type: 'radio', name: id, value: o.id, checked: p[k.id] === o.id, disabled: !!pending, onchange: () => api.change({ kind: 'param', id: k.id, value: o.id }) }),
            h('span', {}, ...inline(t(o.label)))))));
    }
    // Without a format of its own a range shows its value by the page language: 0,45 in Russian, 0.45 in English.
    const show = (v: Val) => `${k.format ? k.format(Number(v)) : localNum(Number(v))}${k.unit ? ' ' + t(k.unit) : ''}`;
    // The label names the slider through for/id, and the value sits outside it: an output inside
    // the label took the label for itself, and the slider had no name (review round 23.12.2026, ДОС-9/1).
    const out = h('output.dx-knob-val', { for: id }, show(p[k.id]));
    return h('div.dx-knob.dx-range', {},
      h('span.dx-knob-label', {}, h('label', { for: id }, ...inline(t(k.label))), ' ', out),
      h('input', { type: 'range', id, disabled: !!pending, min: k.min ?? 0, max: k.max ?? 100, step: k.step ?? 1, value: String(p[k.id]),
        'aria-valuetext': show(p[k.id]),
        oninput: (e: Event) => { out.textContent = show((e.target as HTMLInputElement).value); },
        onchange: (e: Event) => api.change({ kind: 'param', id: k.id, value: Number((e.target as HTMLInputElement).value) }) }));
  };

  const openCard = (id: string) => {
    card = card === id ? null : id;
    ctx.record({ kind: 'x.explainer.card', explainer: scene.id, card: id });
    render();
    if (card) (wrapEl.querySelector('.dx-card') as HTMLElement | null)?.focus();
  };

  const cardEl = () => {
    if (!card || !scene.cards[card]) return;
    const c = scene.cards[card];
    const extra = scene.cardExtra?.(card, frames[index], p, api);
    wrapEl.append(h('div.dx-card', { tabindex: -1, role: 'region', 'aria-label': t(c.title) },
      h('div.dx-card-head', {}, h('h3', {}, t(c.title)), h('button.btn.ghost.small', { type: 'button', 'aria-label': t(L.close), onclick: () => { card = null; render(); } }, '✕')),
      h('p', {}, ...inline(t(c.what))),
      h('p', {}, h('strong', {}, `${t(c.whoLabel ?? L.cardWho)}. `), ...inline(t(c.who))),
      c.see ? h('p', {}, h('strong', {}, `${t(L.cardSee)}: `), h('code', {}, c.see)) : null,
      extra));
  };

  const render = () => {
    const keep = (document.activeElement as HTMLElement | null)?.dataset?.dxKey;
    // The redraw empties the explainer for a moment; holding its height and the page scroll keeps the canvas where the learner is looking.
    const scrollY = window.scrollY;
    if (wrapEl.offsetHeight) wrapEl.style.minHeight = `${wrapEl.offsetHeight}px`;
    clear(wrapEl);
    wrapEl.classList.toggle('dx-narrow', narrow);
    const f = frames[index];
    // Level 2: a diagram often follows the lesson title directly, and a level 3 heading skipped a level (accessibility review C2, ДОС-9/2).
    wrapEl.append(h('header.dx-head', {}, h('h2', {}, t(title)), h('p.dx-summary', {}, ...renderInline(t(scene.summaryFor?.(p) ?? scene.summary)))));

    // Knobs, grouped by the part of the system they change.
    const groups = new Map<string, HTMLElement[]>();
    // While a prediction waits on a change, the controls already show the parameters it will apply.
    const sp = shownParams();
    for (const k of scene.knobs.filter((x) => !x.hidden && (!x.when || x.when(sp)))) {
      const g = t(k.group ?? L.knobs);
      groups.set(g, [...(groups.get(g) ?? []), knobEl(k)]);
    }
    const panel = h('div.dx-knobs');
    for (const [g, els] of groups) panel.append(h('div.dx-group', {}, h('p.dx-group-title', {}, g), ...els));
    const acts = (scene.actions ?? []).filter((a) => !a.when || a.when(p));
    if (acts.length) panel.append(h('div.dx-group', {}, h('p.dx-group-title', {}, t(L.actions)),
      ...acts.map((a) => h('button.btn.small', { type: 'button', 'data-dx-key': `act-${a.id}`, disabled: !!pending, title: pending ? t(L.answerBelow) : undefined, onclick: () => act(a) }, t(a.label)))));
    const brks = (scene.breaks ?? []).filter((b) => !b.when || b.when(p));
    if (scene.breaksAfter && !breaksOpen) {
      const at = frames.findIndex((x) => x.id === scene.breaksAfter);
      if (at >= 0 && [...seen].some((i) => i >= at)) breaksOpen = true;
    }
    const shown = shownBroken();
    const locked = !breaksOpen || !!pending;
    const brkName = `${scene.id}-brk`;
    if (brks.length) panel.append(h('div.dx-group.dx-breaks', {}, h('p.dx-group-title', {}, t(scene.breakTitle ?? L.breakIt)),
      scene.exclusiveBreaks
        ? h('label.dx-knob.dx-toggle', {},
          h('input', { type: 'radio', name: brkName, checked: !brks.some((b) => shown.has(b.id)), disabled: locked, 'data-dx-key': 'brk-none',
            onchange: () => { const on = brks.find((b) => broken.has(b.id)); if (on) api.change({ kind: 'break', id: on.id, on: false }); } }),
          h('span', {}, t(scene.exclusiveBreaks)))
        : null,
      ...brks.map((b) => h('label.dx-knob.dx-toggle', {},
        scene.exclusiveBreaks
          ? h('input', { type: 'radio', name: brkName, checked: shown.has(b.id), disabled: locked, 'data-dx-key': `brk-${b.id}`, onchange: () => api.change({ kind: 'break', id: b.id, on: true }) })
          : h('input', { type: 'checkbox', checked: shown.has(b.id), disabled: locked, 'data-dx-key': `brk-${b.id}`, onchange: (e: Event) => api.change({ kind: 'break', id: b.id, on: (e.target as HTMLInputElement).checked }) }),
        h('span', {}, ...inline(t(b.label))))),
      !breaksOpen && scene.breaksLocked ? h('p.dx-lock', {}, t(scene.breaksLocked)) : null));
    // On a phone the drawing comes first and the controls follow it; a compact scene folds them into one line above the drawing.
    const compact = narrow && !!scene.compactPhone;
    if (!narrow) wrapEl.append(panel);
    else if (compact && panel.childElementCount) {
      const fold = h('details.dx-fold', { open: foldOpen }, h('summary', {}, t(L.controls)), panel);
      fold.addEventListener('toggle', () => { foldOpen = (fold as HTMLDetailsElement).open; });
      wrapEl.append(fold);
    }

    // The line about the last change is hidden while a prediction is open: it describes the run before the question and would read as a hint.
    if (deltaText && !pending) wrapEl.append(h('p.dx-delta', { role: 'status' }, h('strong', {}, `${t(L.changed)}. `), ...inline(t(deltaText))));

    // Step bar: sticky above the drawing, with the caption of the frame.
    // «Шаг назад» and «Шаг вперёд» carry their words next to the arrow, so a text that names the button
    // finds it on screen (persona round of 31.12.2026); a narrow screen keeps the arrows only.
    const btn = (label: Bi, icon: string, on: () => void, dis: boolean, key: string, worded = false) =>
      h('button.btn.small', { type: 'button', 'aria-label': t(label), title: t(label), disabled: dis || !!pending, 'data-dx-key': key, onclick: on },
        worded && key === 'fwd' ? h('span.dx-btn-word', {}, `${t(label)} `) : null, icon, worded && key === 'back' ? h('span.dx-btn-word', {}, ` ${t(label)}`) : null);
    // On a phone the caption sticks with the buttons, folded to a few lines, so the learner sees the caption and the change on the drawing together.
    if (capStep !== index) { capStep = index; capOpen = false; }
    const capText = t(f.caption);
    // Any scene folds a long caption on a phone: the sticky bar with a whole caption took a third of
    // the screen (review round 23.12.2026, ДОС-5/1).
    const foldable = narrow && capText.length > 150;
    const caption = h(`p.dx-caption${foldable && !capOpen ? '.dx-caption-fold' : ''}${capOpen ? '.dx-caption-open' : ''}`, { 'aria-live': 'polite', id: `${scene.id}-cap` }, ...inline(capText));
    const capBtn = foldable
      ? h('button.btn.ghost.small.dx-cap-more', { type: 'button', 'aria-expanded': String(capOpen), 'aria-controls': `${scene.id}-cap`, 'data-dx-key': 'cap-more', onclick: () => { capOpen = !capOpen; render(); } }, t(capOpen ? L.capLess : L.capMore))
      : null;
    // A run of one step has nothing to step through or play: the bar keeps only its caption.
    const single = frames.length === 1 && !(stage?.hasTime && scene.time);
    const bar = h(`div.dx-bar${compact ? '.dx-bar-compact' : ''}${single ? '.dx-bar-single' : ''}`, {},
      single ? null : h('div.dx-bar-btns', {},
        btn(L.first, '⏮', () => { stopPlay(); go(0); }, index === 0, 'first'),
        btn(L.back, '◀', () => { stopPlay(); go(index - 1); }, index === 0, 'back', !narrow),
        h('button.btn.small.primary', { type: 'button', disabled: !!pending, title: pending ? t(L.answerBelow) : undefined, 'data-dx-key': 'play', onclick: () => (playing ? (stopPlay(), render()) : (index >= frames.length - 1 ? (go(0), schedule()) : schedule())) }, t(playing ? L.pause : L.play)),
        btn(L.fwd, '▶', () => { stopPlay(); go(index + 1, true); }, index >= frames.length - 1, 'fwd', !narrow),
        stage?.hasTime && scene.time ? (stage.relabel(), stage.controls) : null,
        h('span.dx-count', {}, `${t(L.step)} ${index + 1} ${t(L.of)} ${frames.length}`)),
      caption, capBtn);
    wrapEl.append(bar);

    // The prediction and its answer come right under the step bar: above it they were scrolled away
    // under the stuck bar, and the run stopped with grey buttons and nothing on screen to say why
    // (persona Natalya, round of module 8, 25.12.2026).
    if (pending) {
      const a = pending.ask;
      wrapEl.append(h('div.dx-ask', { role: 'group', 'aria-label': t(L.predict) },
        h('p.dx-ask-title', {}, t(L.predict)),
        h('p', {}, ...inline(t(a.prompt))),
        h('div.dx-ask-opts', {}, ...a.options.map((o) => h('button.btn.option', { type: 'button', 'data-dx-key': `ask-${o.id}`, onclick: (e: MouseEvent) => {
          // The prediction opens under the pointer of a learner pressing «Шаг вперёд» again and again: a press that
          // continues that series (the browser counts it as the second click in a row) is not an answer (teen persona, module 11, 01.01.2027).
          if (e.detail > 1) return;
          answer(o.id);
        } }, ...inline(t(o.text))))),
        h('button.btn.ghost.small', { type: 'button', onclick: () => { const ap = pending!.apply; pending = null; ap(); render(); resumeAfterAsk(); } }, t(L.skip))));
    } else if (verdict) {
      const { ask, choice, right } = verdict;
      const said = ask.options.find((o) => o.id === choice);
      const was = ask.options.find((o) => o.id === right);
      wrapEl.append(h(`div.dx-ask.dx-verdict.${choice === right ? 'ok' : 'err'}`, { role: 'status' },
        h('p.dx-ask-title', {}, t(choice === right ? L.right : L.wrong)),
        h('p', {}, h('strong', {}, `${t(L.youSaid)}: `), ...inline(t(said?.text))),
        h('p', {}, h('strong', {}, `${t(L.happened)}: `), ...inline(t(was?.text))),
        h('p', {}, ...inline(t(ask.why)))));
    }



    // The drawing.
    const size = scene.size(narrow);
    if (stage && scene.objects) {
      // The stage joins the page first, so its motions and clock run on a connected drawing.
      wrapEl.append(stage.el);
      const objs = scene.objects(f, { narrow, animate, focus: f.focus, p });
      const tNow = scene.time?.(f);
      const fresh = shownFrame !== `${index}|${f.id}|${changes}`;
      const move = animate && fresh;
      stage.show(objs, {
        size, animate: move, t: tNow, tPrev: move && tNow !== undefined ? shownTime : tNow,
        focus: f.focus, picked: card, label: t(f.caption).replace(/`/g, ''), sig: `${t(bi('ru', 'en'))}|${narrow}|${index}|${f.id}`,
      });
      if (fresh) shownTime = tNow;
      shownFrame = `${index}|${f.id}|${changes}`;
    }
    const svg = s('svg', { viewBox: `0 0 ${size.w} ${size.h}`, class: `dx-svg${animate ? '' : ' dx-still'}`, role: 'group', 'aria-label': t(f.caption).replace(/`/g, '') }) as SVGSVGElement;
    const g = s('g') as SVGGElement;
    svg.append(g);
    if (!stage) scene.draw?.(g, f, { narrow, animate, focus: f.focus, p });
    for (const node of stage ? [] : Array.from(g.querySelectorAll<SVGGElement>('[data-card]'))) {
      const id = node.getAttribute('data-card')!;
      if (id === f.focus) node.classList.add('dx-focus');
      if (id === card) node.classList.add('dx-picked');
      node.setAttribute('data-dx-key', `el-${id}`);
      // A tap works the model when the scene says which control the element stands for; the mark `data-tap` under
      // the pointer names a part of a larger element (one lamp of the row). While a prediction is open the model waits
      // for the answer: a change made then would be undone by the answer.
      const press = (e?: Event) => {
        const mark = (e?.target as Element | null)?.closest?.('[data-tap]')?.getAttribute('data-tap') ?? id;
        const alt = pending ? null : scene.tap?.(mark, { ...p }, api, f);
        if (alt === true) return;
        const c = typeof alt === 'string' ? control(alt) : null;
        if (c) c.run(); else openCard(id);
      };
      node.addEventListener('click', (e) => { e.stopPropagation(); press(e); });
      node.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(); } });
    }
    // The drawing scrolls sideways only when shrinking it would make its text too small: on a 390 px
    // phone a 390-unit layout still reads, on a 320 px one it fell under 8 px (ДОС-5/1).
    const room = wrapEl.clientWidth;
    const scroll = narrow && !!scene.scrollOnPhone && (!room || room < size.w * 0.85);
    if (scroll) svg.setAttribute('style', `width:${size.w}px;max-width:none`);
    if (stage) {
      stage.el.classList.toggle('dx-scroll', scroll);
      if (scroll) stage.svg.setAttribute('style', `width:${size.w}px;max-width:none`);
      else stage.svg.removeAttribute('style');
    }
    if (scroll) wrapEl.append(h('p.dx-hint.dx-wide', {}, t(L.wide)));
    if (!stage) {
      const box = h(`div.dx-stage${scroll ? '.dx-scroll' : ''}`, {}, svg);
      wrapEl.append(box);
      // A drawing wider than the phone opened at its left edge, and the element the step was about
      // could be off screen (review round 29.12.2026, ДОС-5/1): the drawing scrolls to the focus of the frame.
      const at = scroll && f.focus ? g.querySelector<SVGGraphicsElement>(`[data-card="${f.focus.replace(/"/g, '')}"]`) : null;
      if (at && typeof at.getBBox === 'function') {
        const bb = at.getBBox();
        // A focus wider than the screen opens at its start: centred, it cut the start of the bar labels
        // of «Квоты родителя, клиента и заказа» (personas p32 Нино and p33 Аушра, 31.12.2026).
        box.scrollLeft = Math.max(0, Math.min(bb.x + bb.width / 2 - box.clientWidth / 2, bb.x - 8));
      }
    }
    wrapEl.append(h('p.dx-hint', {}, t(scene.tap ? L.hintTap : L.hint)));
    if (scene.cardUnderStage) cardEl();

    if (f.stop) wrapEl.append(h('div.dx-stop', { role: 'status' }, h('p.dx-ask-title', {}, t(scene.stopTitle ?? L.stoppedAt)), h('pre.dx-tool', {}, f.stop.tool), h('p', {}, ...inline(t(f.stop.note)))));

    const below = scene.below?.(f, p, api, frames, index);
    if (below) wrapEl.append(below);

    if (!scene.cardUnderStage) cardEl();

    if (narrow && !compact) wrapEl.append(panel);
    if (scene.legend?.length) wrapEl.append(h('details.dx-legend', { open: true }, h('summary', {}, t(L.legend)),
      h('ul', {}, ...scene.legend.map((l) => h('li', {}, h(`span.dx-sw.${l.cls}`, { 'aria-hidden': 'true' }), t(l.text))))));
    if (complete) {
      const stopAt = frames.findIndex((x) => x.stop);
      const outcome = scene.doneFor?.(frames, p)
        ?? (stopAt >= 0 ? { ok: false, text: L.doneStopped(stopAt + 1) } : { ok: true, text: scene.done ?? L.done });
      // Only on the last step: going back to step 2 under «Просмотр завершён» read as a run that is over (round of module 9).
      if (index === frames.length - 1) wrapEl.append(h(`p.task-completion.${outcome.ok ? 'lab-ok' : 'lab-fail'}`, { role: 'status' }, ...inline(t(outcome.text))));
    }

    if (!touchDone) markTouch();
    if (keep) (wrapEl.querySelector(`[data-dx-key="${keep}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
    wrapEl.style.minHeight = '';
    if (Math.abs(window.scrollY - scrollY) > 1) window.scrollTo({ top: scrollY });
    markStuck();
    revealAsk();
  };

  /**
   * The first-touch mark: a pulsing outline on the control and a label in the flow right after it,
   * so it never covers another control; the caption's live region announces it.
   */
  const markTouch = () => {
    const el = wrapEl.querySelector<HTMLElement>(`[data-dx-key="${touchKey!.replace(/"/g, '')}"]`);
    if (!el || pending) return;
    el.classList.add('dx-touch');
    const label = t(scene.firstTouchLabel ?? L.touch);
    el.insertAdjacentElement('afterend', h('span.dx-touch-label', { 'aria-hidden': 'true' }, label));
    wrapEl.querySelector('.dx-caption')?.append(h('span.sr-only', {}, ` ${label}: ${el.getAttribute('aria-label') || el.textContent?.trim() || ''}`));
  };
  const touched = (e: Event) => {
    const target = e.target as Element | null;
    if (!target?.closest?.('button, input, select, summary, label, [data-card]')) return;
    // Any touch of a control stops the autoplay; the Play button keeps its own meaning (pause).
    if (autoplaying && !target.closest('[data-dx-key="play"]')) { autoplaying = false; stopPlay(); }
    if (target.closest('[data-dx-key="play"]')) autoplaying = false;
    autoplayed = true;
    if (!touchDone && target.closest(`[data-dx-key="${touchKey!.replace(/"/g, '')}"]`)) touchDone = true;
  };
  if (touchKey || scene.autoplay) {
    wrapEl.addEventListener('pointerdown', touched, true);
    wrapEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') touched(e); }, true);
    // A range or a radio may change without a pointer (arrow keys).
    wrapEl.addEventListener('change', touched, true);
  }
  /** Autoplay: once the model is half in view, the run plays once, unless motion is calmed. */
  const startAutoplay = () => {
    if (autoplayed || restored || calm() || pending || index !== 0 || frames.length < 2) { autoplayed = true; return; }
    autoplayed = true;
    autoplaying = true;
    schedule();
  };
  const io = scene.autoplay && typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver((es) => { if (es.some(halfSeen)) { startAutoplay(); io?.disconnect(); } }, { threshold: SEEN_STEPS })
    : null;

  /** A new prediction is brought into view: under the bar when the bar is stuck, inside the window when it is below. */
  let askShown: string | null = null;
  const revealAsk = () => {
    const box = wrapEl.querySelector<HTMLElement>('.dx-ask:not(.dx-verdict)');
    const id = pending?.ask.id ?? null;
    if (!box || !id || askShown === id) { if (!id) askShown = null; return; }
    askShown = id;
    const bar = wrapEl.querySelector<HTMLElement>('.dx-bar');
    const at = parseFloat(bar ? getComputedStyle(bar).top : '0') || 0;
    const stuck = bar && Math.abs(bar.getBoundingClientRect().top - at) < 2;
    // The bar's sticky offset is the height of the site header, which also covers the page top.
    const top = stuck ? bar!.getBoundingClientRect().bottom + 8 : at + 8;
    const r = box.getBoundingClientRect();
    if (r.top < top) window.scrollBy({ top: r.top - top });
    else if (r.bottom > window.innerHeight - 8) window.scrollBy({ top: Math.min(r.top - top, r.bottom - window.innerHeight + 8) });
  };

  // Presenter keys: arrows and space step, Home goes to step 1. Inputs keep their own keys.
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && card) {
      // The focus goes back to the object whose card closed (review round 23.12.2026, ДОС-9/3).
      const was = card;
      card = null;
      render();
      wrapEl.querySelector<HTMLElement>(`[data-card="${was.replace(/"/g, '')}"]`)?.focus({ preventScroll: true });
      return;
    }
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || e.altKey || e.ctrlKey || e.metaKey || pending) return;
    const onEl = (e.target as Element | null)?.closest?.('[data-card], button');
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && !onEl)) { e.preventDefault(); stopPlay(); go(index + 1, true); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); stopPlay(); go(index - 1); }
    else if (e.key === 'Home') { e.preventDefault(); stopPlay(); go(0); }
    else if (e.key === 'End') { e.preventDefault(); stopPlay(); go(frames.length - 1); }
  };
  wrapEl.addEventListener('keydown', onKey);
  const ro = typeof ResizeObserver !== 'undefined'
    ? new ResizeObserver(() => {
      const n = wrapEl.clientWidth > 0 && wrapEl.clientWidth < 620;
      if (n !== narrow) { narrow = n; render(); }
    })
    : null;
  ro?.observe(wrapEl);
  io?.observe(wrapEl);
  narrow = wrapEl.clientWidth > 0 && wrapEl.clientWidth < 620;
  const off = onLangChange(() => render());
  ctx.record({ kind: 'explainer.step', explainer: scene.id, step: 0, total: frames.length });
  render();
  return {
    dispose() {
      stopPlay();
      io?.disconnect();
      window.removeEventListener('scroll', onScroll);
      off();
      ro?.disconnect();
      stage?.dispose();
      wrapEl.remove();
    },
    describe: () => `${t(title)}. ${t(frames[index].caption)}`,
  };
}

/** Draggable objects of a frame whose duplicating button or knob is missing (for tests). */
export function dragWithoutControl<S>(scene: Scene<S>, f: Frame<S>, p: Params, narrow = false): string[] {
  if (!scene.objects) return [];
  return undoubled(scene.objects(f, { narrow, animate: false, focus: f.focus, p }), (alt) => {
    const i = alt.indexOf(':');
    const kind = alt.slice(0, i), rest = alt.slice(i + 1);
    if (kind === 'act') return !!scene.actions?.some((a) => a.id === rest);
    if (kind === 'knob') return scene.knobs.some((k) => k.id === rest.split('=')[0] && !k.hidden);
    return false;
  });
}

export function register<S>(scene: Scene<S>, concepts?: string[]): ExplainerReg {
  return { id: scene.id, title: scene.title, block: 'deep', summary: scene.summary, concepts, mount: (el, ctx) => mountScene(scene, el, ctx) };
}

/** Helpers for scenes: plain-text outputs and Russian numbers. */
export const nf = (n: number, digits = 0) => n.toLocaleString('ru-RU', { maximumFractionDigits: digits }).replace(/ /g, ' ');
export const nfe = (n: number, digits = 0) => n.toLocaleString('en-US', { maximumFractionDigits: digits });
export function num(n: number, digits = 0): Bi {
  return { ru: nf(n, digits), en: nfe(n, digits) };
}
