// The stage: one SVG that lives across frames. `show` places the objects of a
// frame, compares them with the previous frame by key and moves every change
// with Web Animations; background processes (pulse, spin, flip) run from the
// object's state at the model clock's rate. Reduced motion shows end states
// and lists the background processes as text instead. Objects with a card are
// focusable buttons; draggable objects name the button or knob that does the
// same, for the keyboard and screen readers.

import { calm, h, s } from '../../core/dom';
import { bi, t, type Bi } from '../../core/i18n';
import { ModelClock, cycleMs } from './clock';
import { KINDS } from './library';
import { DURATION, SEQ_MS, arc, detachPath, diff, makeWorld, place, type Kinds } from './motion';
import type { Change, MotionKind, Obj, Placed, Pt } from './types';

export const SL = {
  stopTime: bi('Остановить время', 'Stop time'),
  runTime: bi('Пустить время', 'Run time'),
  faster: bi('Быстрее', 'Faster'),
  speed: bi('Скорость времени', 'Speed of time'),
  modelTime: bi('Время в модели', 'Time in the model'),
  calm: bi('Движение выключено в настройках системы. Что происходит само:', 'Motion is turned off in the system settings. What goes on by itself:'),
  dragHint: bi('Можно перетащить мышью или пальцем; то же делает', 'Can be dragged with a mouse or a finger; the same is done by'),
};

/** What a tap names: the `data-tap` mark under the pointer, or the key of the tapped object. */
const markOf = (target: Element, g: Element): string | undefined =>
  target.closest?.('[data-tap]')?.getAttribute('data-tap') ?? g.closest?.('.sc-obj')?.getAttribute('data-key') ?? undefined;

export interface StageOptions {
  /** The label of a card, for the accessible name of an object. */
  cardLabel(id: string): string;
  /** An object was tapped: its card, and the key of the object (or the `data-tap` mark of the part under the pointer). */
  onPick(id: string, mark?: string): void;
  /** A draggable object was dropped on a target. */
  onDrop?(key: string, target: string): void;
  /** The name of the control that duplicates a drag (`act:…`, `knob:…`). */
  altLabel?(alt: string): string | undefined;
  /** Text of the clock readout for a model time; no clock when absent. */
  timeLabel?(t: number): string;
  /** Where the clock sits (scene coordinates of its centre); top right by default. */
  clockAt?(size: { w: number; h: number }): Pt;
  /** The card the clock opens. */
  clockCard?: string;
  reduced?(): boolean;
  kinds?: Kinds;
  now?(): number;
  idleRate?: number;
}

export interface ShowOptions {
  size: { w: number; h: number };
  /** True when the learner stepped forward by one: things move. */
  animate: boolean;
  /** Model time at the end of this frame and at the end of the previous one. */
  t?: number;
  tPrev?: number;
  focus?: string;
  picked?: string | null;
  /** The accessible description of the drawing (the caption). */
  label?: string;
  /** Extra identity of the frame (language, layout): a change rebuilds without motion. */
  sig?: string;
}

type Anim = Animation;

export class Stage {
  readonly el: HTMLElement;
  readonly svg: SVGSVGElement;
  readonly controls: HTMLElement;
  readonly clock: ModelClock;
  private layer: SVGGElement;
  private over: SVGGElement;
  private clockG: SVGGElement | null = null;
  private notes: HTMLElement;
  private placed = new Map<string, Placed>();
  private prevPlaced = new Map<string, Placed>();
  private nodes = new Map<string, SVGGElement>();
  private lastSig = '';
  private anims = new Set<Anim>();
  private bgAnims = new Set<Anim>();
  private raf = 0;
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private kinds: Kinds;
  private drag: { key: string; g: SVGGElement; start: Pt; moved: boolean; d: Pt } | null = null;
  private justDragged = false;
  private size = { w: 800, h: 400 };
  private pauseBtn: HTMLButtonElement;
  private speedBtn: HTMLButtonElement;

  constructor(private o: StageOptions) {
    this.kinds = o.kinds ?? KINDS;
    this.clock = new ModelClock(o.now, o.idleRate);
    this.svg = s('svg', { class: 'dx-svg sc-svg', role: 'group' }) as SVGSVGElement;
    this.layer = s('g', { class: 'sc-layer' }) as SVGGElement;
    this.over = s('g', { class: 'sc-over', 'aria-hidden': 'true' }) as SVGGElement;
    this.svg.append(this.layer, this.over);
    this.notes = h('ul.sc-calm', { hidden: true });
    this.el = h('div.dx-stage.sc-stage', {}, this.svg, this.notes);
    this.pauseBtn = h('button.btn.small.sc-time-btn', { type: 'button', 'data-dx-key': 'sc-pause', onclick: () => this.clock.pause(!this.clock.paused) }) as HTMLButtonElement;
    this.speedBtn = h('button.btn.small.sc-time-btn', { type: 'button', 'data-dx-key': 'sc-speed', onclick: () => this.clock.faster() }) as HTMLButtonElement;
    this.controls = h('span.sc-time', { role: 'group', 'aria-label': t(SL.modelTime) }, this.pauseBtn, this.speedBtn);
    this.clock.on(() => this.onClock());
    this.onClock();
    this.bindInput();
  }

  private reduced(): boolean {
    return this.o.reduced ? this.o.reduced() : calm();
  }

  get hasTime(): boolean {
    return !!this.o.timeLabel;
  }

  /** Show a frame. Calling it again with the same objects only updates focus and the picked card. */
  show(objs: Obj[], v: ShowOptions): void {
    const placed = place(objs, this.kinds);
    const sig = JSON.stringify([[...placed.values()], v.size, v.sig ?? '', v.t ?? null]);
    if (v.label) this.svg.setAttribute('aria-label', v.label);
    if (sig === this.lastSig) {
      this.mark(v);
      return;
    }
    const reduced = this.reduced();
    const animate = v.animate && !reduced && this.lastSig !== '' && sameSize(this.size, v.size);
    this.lastSig = sig;
    this.size = v.size;
    this.svg.setAttribute('viewBox', `0 0 ${v.size.w} ${v.size.h}`);
    if (v.t !== undefined) this.clock.start(v.tPrev ?? v.t, v.t, animate);
    const changes = animate ? diff(this.placed, placed, this.kinds) : [];
    this.prevPlaced = this.placed;
    this.placed = placed;
    this.stopMotion();
    const old = this.nodes;
    this.nodes = new Map();
    const world = makeWorld(placed);
    const oldMorph = new Map<string, Map<string, string>>();
    const oldCount = new Map<string, string>();
    for (const [k, node] of old) {
      const m = new Map<string, string>();
      node.querySelectorAll('[data-morph]').forEach((e) => m.set(e.getAttribute('data-morph')!, e.getAttribute('d') ?? ''));
      oldMorph.set(k, m);
      const c = node.querySelector('[data-count]');
      if (c) oldCount.set(k, c.getAttribute('data-count')!);
    }
    // Ghosts: objects that leave keep their old drawing for the motion.
    const ghosts: SVGGElement[] = [];
    const focusedKey = (document.activeElement as Element | null)?.closest?.('.sc-obj')?.getAttribute('data-key');
    for (const node of old.values()) node.remove();
    this.over.replaceChildren();
    for (const o of placed.values()) {
      if (o.state === 'removed') continue;
      const g = this.build(o, world);
      this.nodes.set(o.key, g);
      this.layer.append(g);
    }
    for (const c of changes) {
      const prevNode = old.get(c.key);
      const leaving = c.prev && (!c.next || c.next.state === 'removed');
      if (leaving && prevNode && c.motions.some((m) => m === 'fall' || m === 'leave' || m === 'flight')) {
        prevNode.classList.add('sc-ghost');
        prevNode.removeAttribute('tabindex');
        prevNode.removeAttribute('data-card');
        prevNode.setAttribute('aria-hidden', 'true');
        const pd = this.kinds[c.prev!.kind];
        if (pd?.strikeOnRemove) prevNode.querySelector('.sc-body')?.append(s('path', { d: `M4 ${c.prev!.h / 2}L${c.prev!.w - 4} ${c.prev!.h / 2 - 2}`, class: 'sc-strike' }));
        this.layer.append(prevNode);
        ghosts.push(prevNode);
      }
    }
    if (focusedKey) this.nodes.get(focusedKey)?.focus({ preventScroll: true });
    this.drawClock(v);
    this.mark(v);
    // Motions.
    for (const c of changes) this.move(c, ghosts.find((g) => g.getAttribute('data-key') === c.key), oldMorph.get(c.key), oldCount.get(c.key), world);
    for (const g of ghosts) {
      const done = setTimeout(() => g.remove(), DURATION.fall + 6 * SEQ_MS);
      this.timers.add(done);
    }
    // Background processes and the reduced-motion notes.
    this.background(placed, reduced);
    this.tickClock();
  }

  private mark(v: ShowOptions): void {
    for (const [k, g] of this.nodes) {
      const o = this.placedOf(k);
      g.classList.toggle('sc-focus', !!o?.card && o.card === v.focus);
      g.classList.toggle('sc-picked', !!o?.card && o.card === v.picked);
    }
    this.clockG?.classList.toggle('sc-focus', !!this.o.clockCard && this.o.clockCard === v.focus);
  }

  private placedOf(k: string): Placed | undefined {
    return this.placed.get(k);
  }

  private build(o: Placed, world: ReturnType<typeof makeWorld>): SVGGElement {
    const def = this.kinds[o.kind];
    const attrs: Record<string, string | number> = { class: `sc-obj sc-k-${o.kind}${o.cls ? ` ${o.cls}` : ''}`, 'data-key': o.key };
    if (!def?.absolute) attrs.transform = `translate(${r2(o.x)} ${r2(o.y)})`;
    if (o.card) {
      attrs['data-card'] = o.card;
      attrs.tabindex = 0;
      attrs.role = 'button';
      let name = this.o.cardLabel(o.card);
      if (o.label && !name.includes(o.label)) name = `${name}: ${o.label}`;
      if (o.drag) {
        const alt = this.o.altLabel?.(o.drag.alt);
        if (alt) name = `${name}. ${t(SL.dragHint)} «${alt}»`;
      }
      attrs['aria-label'] = name;
    }
    if (o.drag) attrs['data-drag'] = o.drag.alt;
    const g = s('g', attrs) as SVGGElement;
    const lean = s('g', { class: 'sc-lean' }) as SVGGElement;
    if (o.lean) lean.setAttribute('style', leanStyle(o.lean.deg, o.lean.pivot));
    const body = s('g', { class: 'sc-body' }) as SVGGElement;
    for (const c of def ? def.draw(o, world) : []) if (c) body.append(c);
    lean.append(body);
    g.append(lean);
    return g;
  }

  // ── motions ──────────────────────────────────────────────────────────────

  private play(el: Element, frames: Keyframe[], opts: KeyframeAnimationOptions, bg = false): Anim | null {
    const fn = (el as Element & { animate?: Element['animate'] }).animate;
    if (typeof fn !== 'function') return null;
    const a = fn.call(el, frames, { fill: 'both', ...opts });
    a.playbackRate = this.clock.speed;
    if (this.clock.paused) a.pause();
    (bg ? this.bgAnims : this.anims).add(a);
    if (!bg) a.onfinish = () => this.anims.delete(a);
    return a;
  }

  private stopMotion(): void {
    for (const a of this.anims) a.cancel();
    this.anims.clear();
    for (const a of this.bgAnims) a.cancel();
    this.bgAnims.clear();
    for (const tm of this.timers) clearTimeout(tm);
    this.timers.clear();
    // Ghosts of an interrupted motion go at once.
    this.layer.querySelectorAll('.sc-ghost').forEach((g) => g.remove());
  }

  private move(c: Change, ghost: SVGGElement | undefined, morph: Map<string, string> | undefined, count: string | undefined, world: ReturnType<typeof makeWorld>): void {
    const o = (c.next ?? c.prev)!;
    const node = ghost ?? this.nodes.get(c.key);
    if (!node) return;
    const body = node.querySelector<SVGGElement>('.sc-body');
    const lean = node.querySelector<SVGGElement>('.sc-lean');
    const delay = (o.seq ?? 0) * SEQ_MS;
    const def = this.kinds[o.kind];
    for (const m of c.motions) {
      const dur = m === 'drain' ? Math.max(DURATION.drain, this.clock.span) : DURATION[m];
      const opt = (easing: string, extra: KeyframeAnimationOptions = {}): KeyframeAnimationOptions => ({ duration: dur, delay, easing, ...extra });
      switch (m as MotionKind) {
        case 'flight': {
          if (!body) break;
          if (ghost && c.prev?.to) {
            const target = world.get(c.prev.to) ?? this.prevPlaced.get(c.prev.to);
            if (!target) break;
            const to: Pt = [target.x + target.w / 2 - (c.prev.x + c.prev.w / 2), target.y + target.h / 2 - (c.prev.y + c.prev.h / 2)];
            const pts = arc([0, 0], to);
            this.play(body, pts.map((p, i) => ({ transform: tr(p), opacity: i === pts.length - 1 ? 0 : 1 })), opt('cubic-bezier(.45,0,.35,1)'));
            break;
          }
          let from: Pt | null = null;
          if (c.prev && c.next) from = [c.prev.x - c.next.x, c.prev.y - c.next.y];
          else if (c.next?.from) {
            const src = this.prevPlaced.get(c.next.from) ?? world.get(c.next.from);
            if (src) from = [src.x + src.w / 2 - (c.next.x + c.next.w / 2), src.y + src.h / 2 - (c.next.y + c.next.h / 2)];
          }
          if (!from) break;
          const pts = def?.glide ? [from, [0, 0] as Pt] : arc(from, [0, 0]);
          this.play(body, pts.map((p, i) => ({ transform: tr(p), opacity: !c.prev && i === 0 ? 0.2 : 1 })), opt('cubic-bezier(.45,0,.35,1)'));
          break;
        }
        case 'detach': {
          if (!body) break;
          let from: Pt | null = null;
          if (c.prev && c.next) from = [c.prev.x - c.next.x, c.prev.y - c.next.y];
          else if (c.next?.from) {
            const src = this.prevPlaced.get(c.next.from) ?? world.get(c.next.from);
            if (src) from = [src.x - c.next.x, src.y - c.next.y];
          }
          if (!from) break;
          this.play(body, detachPath(from[0], from[1]).map((k) => ({ transform: tr(k.t), offset: k.offset })), opt('ease-in-out'));
          break;
        }
        case 'fall': {
          if (!lean) break;
          const p = c.prev!;
          const pivot: Pt = p.lean?.pivot ?? [p.w / 2, p.h];
          const deg = p.lean?.deg ?? 0;
          lean.setAttribute('style', leanStyle(deg, pivot));
          this.play(lean, [
            { transform: `rotate(${deg}deg)`, opacity: 1 },
            { transform: `translate(0px, 30px) rotate(${deg + 10}deg)`, opacity: 0.9, offset: 0.35 },
            { transform: `translate(0px, ${this.size.h}px) rotate(${deg + 32}deg)`, opacity: 0 },
          ], opt('cubic-bezier(.55,0,1,.45)'));
          break;
        }
        case 'leave':
          if (body) this.play(body, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.9)' }], opt('ease-in'));
          break;
        case 'layer':
          if (body) this.play(body, [{ opacity: 0, transform: 'translate(0px, -8px)' }, { opacity: 1, transform: 'translate(0px, 0px)' }], opt('ease-out'));
          break;
        case 'stamp':
          if (body) this.play(body, [{ opacity: 0, transform: 'scale(1.9)' }, { opacity: 1, transform: 'scale(0.96)', offset: 0.8 }, { opacity: 1, transform: 'scale(1)' }], opt('cubic-bezier(.5,0,1,.6)'));
          break;
        case 'shake':
          if (body) this.play(body, [0, -6, 6, -5, 5, -2, 0].map((x) => ({ transform: `translate(${x}px, 0px)` })), opt('ease-in-out'));
          break;
        case 'tilt': {
          if (!lean || !c.next) break;
          const from = c.prev?.lean?.deg ?? 0, to = c.next.lean?.deg ?? 0;
          const pivot = c.next.lean?.pivot ?? c.prev?.lean?.pivot ?? [c.next.w / 2, c.next.h];
          lean.setAttribute('style', leanStyle(to, pivot));
          this.play(lean, [{ transform: `rotate(${from}deg)` }, { transform: `rotate(${to + (to - from) * 0.25}deg)`, offset: 0.7 }, { transform: `rotate(${to}deg)` }], opt('cubic-bezier(.3,0,.4,1)'));
          break;
        }
        case 'rupture':
          node.querySelectorAll<SVGGElement>('.sc-rope-half').forEach((half) => {
            const [px, py] = (half.getAttribute('data-pivot') ?? '0 0').split(' ').map(Number);
            const sw = Number(half.getAttribute('data-swing') ?? 1);
            half.setAttribute('style', `transform-box: view-box; transform-origin: ${r2(px)}px ${r2(py)}px`);
            this.play(half, [{ transform: `rotate(${-sw * 24}deg)` }, { transform: `rotate(${sw * 9}deg)`, offset: 0.6 }, { transform: 'rotate(0deg)' }], opt('cubic-bezier(.2,.8,.3,1)'));
          });
          break;
        case 'flash': {
          const n = c.next!;
          const flash = s('rect', { x: n.x - 14, y: n.y - 14, width: n.w + 28, height: n.h + 28, rx: 10, class: 'sc-flash' });
          this.over.append(flash);
          this.play(flash, [{ opacity: 0 }, { opacity: 0.95, offset: 0.2 }, { opacity: 0 }], opt('ease-out'));
          break;
        }
        case 'pulse': {
          const halo = node.querySelector('.sc-halo');
          if (halo) this.play(halo, [{ opacity: 0.9, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.3)' }], opt('ease-out'));
          break;
        }
        case 'grow':
        case 'drain': {
          if (!c.prev && c.next && body) {
            body.style.transformOrigin = '50% 100%';
            this.play(body, [{ transform: 'scaleY(0.04)', opacity: 0.3 }, { transform: 'scaleY(1)', opacity: 1 }], opt('cubic-bezier(.2,.7,.3,1)'));
            break;
          }
          if (!c.prev || !c.next) break;
          const lvPrev = levelsOf(this.kinds, c.prev), lvNext = levelsOf(this.kinds, c.next);
          const easing = m === 'drain' ? 'linear' : 'cubic-bezier(.3,0,.3,1)';
          node.querySelectorAll<SVGElement>('[data-level]').forEach((el) => {
            const id = el.getAttribute('data-level')!;
            const a = lvPrev[id], b = lvNext[id];
            if (a === undefined || b === undefined || a === b) return;
            const ratio = Math.max(0.002, a) / Math.max(0.002, b);
            const axis = el.getAttribute('data-axis') === 'x' ? 'X' : 'Y';
            this.play(el, [{ transform: `scale${axis}(${ratio})` }, { transform: `scale${axis}(1)` }], opt(easing));
          });
          if (morph) node.querySelectorAll<SVGElement>('[data-morph]').forEach((el) => {
            const before = morph.get(el.getAttribute('data-morph')!);
            const after = el.getAttribute('d');
            if (before && after && before !== after && shape(before) === shape(after)) this.play(el, [{ d: `path("${before}")` }, { d: `path("${after}")` }] as Keyframe[], opt(easing));
          });
          const num = node.querySelector<SVGTextElement>('[data-count]');
          if (num && count !== undefined) this.countUp(num, Number(count), Number(num.getAttribute('data-count')), dur, delay);
          break;
        }
        default:
          break;
      }
    }
  }

  private countUp(el: SVGTextElement, from: number, to: number, dur: number, delay: number): void {
    if (typeof requestAnimationFrame === 'undefined' || from === to || !isFinite(from)) return;
    const suffix = el.getAttribute('data-suffix') ?? '';
    const t0 = performance.now() + delay;
    el.textContent = `${from}${suffix}`;
    const step = () => {
      const k = Math.min(1, Math.max(0, (performance.now() - t0) / dur));
      el.textContent = `${Math.round(from + (to - from) * k)}${suffix}`;
      if (k < 1 && el.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ── background processes ─────────────────────────────────────────────────

  private background(placed: Map<string, Placed>, reduced: boolean): void {
    const notes = new Map<string, Bi>();
    for (const o of placed.values()) {
      if (!o.bg || o.state === 'removed') continue;
      notes.set(t(o.bg.note), o.bg.note);
      if (reduced) continue;
      const node = this.nodes.get(o.key);
      if (!node) continue;
      const ms = cycleMs(o.bg.period, this.clock.rate);
      const phase = -((hash(o.key) % 997) / 997) * ms;
      if (o.bg.kind === 'pulse') {
        const halo = node.querySelector('.sc-pulse');
        if (halo) this.play(halo, [
          { opacity: 0, transform: 'scale(.7)' },
          { opacity: 0.95, transform: 'scale(1)', offset: 0.06 },
          { opacity: 0, transform: 'scale(1.35)', offset: 0.4 },
          { opacity: 0, transform: 'scale(1.35)' },
        ], { duration: ms, iterations: Infinity, delay: phase, fill: 'none' }, true);
      } else if (o.bg.kind === 'spin') {
        const sp = node.querySelector('.sc-spin');
        if (sp) this.play(sp, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: ms, iterations: Infinity, easing: 'linear', fill: 'none' }, true);
      } else if (o.bg.kind === 'flip') {
        const glass = node.querySelector('.sc-glass');
        const v = Math.max(0.3, Math.min(0.97, o.value ?? 0.9));
        const drop = 0.25;
        const top = node.querySelector('[data-level="top"]'), bot = node.querySelector('[data-level="bottom"]');
        // The flip is a short turn of fixed screen length at the renewal; between renewals the glass stands upright,
        // so a frame never rests on a glass lying on its side, whatever the model time of the step.
        const cycle = Math.max(ms, 1500);
        const turn = 1 - Math.min(0.3, 420 / cycle);
        const opts = { duration: cycle, iterations: Infinity, delay: phase, fill: 'none' as FillMode };
        if (glass) this.play(glass, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(0deg)', offset: turn }, { transform: 'rotate(180deg)' }], opts, true);
        if (top) this.play(top, [{ transform: 'scaleY(1)' }, { transform: `scaleY(${(v - drop) / v})`, offset: turn }, { transform: 'scaleY(1)' }], { ...opts, easing: 'linear' }, true);
        if (bot) this.play(bot, [{ transform: 'scaleY(1)' }, { transform: `scaleY(${(1 - v + drop) / Math.max(0.03, 1 - v)})`, offset: turn }, { transform: 'scaleY(1)' }], { ...opts, easing: 'linear' }, true);
      }
    }
    this.notes.hidden = !reduced || !notes.size;
    this.notes.replaceChildren(...(reduced && notes.size ? [h('li.sc-calm-title', {}, t(SL.calm)), ...[...notes.values()].map((n) => h('li', {}, t(n)))] : []));
  }

  // ── the clock ────────────────────────────────────────────────────────────

  private drawClock(v: ShowOptions): void {
    this.clockG?.remove();
    this.clockG = null;
    if (!this.o.timeLabel || v.t === undefined) return;
    const [cx, cy] = this.o.clockAt?.(v.size) ?? [v.size.w - 92, 18];
    const g = s('g', { class: 'sc-clock', transform: `translate(${cx} ${cy})` }) as SVGGElement;
    if (this.o.clockCard) {
      g.setAttribute('data-card', this.o.clockCard);
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', this.o.cardLabel(this.o.clockCard));
    }
    g.append(
      s('circle', { cx: 0, cy: 0, r: 10, class: 'sc-clock-face' }),
      s('path', { d: 'M0 0V-7', class: 'sc-clock-hand' }),
      s('text', { x: 16, y: 5, class: 'sc-t sc-t-mono sc-t-strong sc-clock-t', 'aria-live': 'off' }, this.o.timeLabel(this.clock.time())),
    );
    this.layer.append(g);
    this.clockG = g;
  }

  private tickClock(): void {
    if (typeof requestAnimationFrame === 'undefined') return this.paintClock();
    cancelAnimationFrame(this.raf);
    const loop = () => {
      this.paintClock();
      if (!this.clock.done()) this.raf = requestAnimationFrame(loop);
      else this.paintClock(); // the end of the span: the readout lands on the frame's time
    };
    loop();
  }

  private paintClock(): void {
    if (!this.clockG || !this.o.timeLabel) return;
    // The readout shows the frame's time at once, so it never lags the caption; the motions take the span.
    const tm = this.clock.to;
    const tx = this.clockG.querySelector('.sc-clock-t');
    if (tx) tx.textContent = this.o.timeLabel(tm);
    this.clockG.querySelector('.sc-clock-hand')?.setAttribute('transform', `rotate(${r2(((tm % 60) / 60) * 360)})`);
  }

  private onClock(): void {
    this.pauseBtn.textContent = this.clock.paused ? `▶ ${t(SL.runTime)}` : `⏸ ${t(SL.stopTime)}`;
    this.pauseBtn.setAttribute('aria-pressed', String(this.clock.paused));
    this.speedBtn.textContent = `${t(SL.faster)} ×${this.clock.speed}`;
    this.speedBtn.setAttribute('aria-label', `${t(SL.speed)}: ×${this.clock.speed}`);
    for (const a of [...this.anims, ...this.bgAnims]) {
      const anim: Animation = a;
      if (typeof anim.updatePlaybackRate === 'function') anim.updatePlaybackRate(this.clock.speed);
      else anim.playbackRate = this.clock.speed;
      if (this.clock.paused) a.pause();
      else if (a.playState === 'paused') a.play();
    }
    if (!this.clock.paused) this.tickClock();
  }

  /** Refresh the texts of the time buttons (after a language change). */
  relabel(): void {
    this.onClock();
    this.controls.setAttribute('aria-label', t(SL.modelTime));
  }

  // ── input: cards and dragging ────────────────────────────────────────────

  private bindInput(): void {
    this.svg.addEventListener('click', (e) => {
      if (this.justDragged) {
        this.justDragged = false;
        return;
      }
      const g = (e.target as Element).closest?.('[data-card]');
      if (g) {
        e.stopPropagation();
        this.o.onPick(g.getAttribute('data-card')!, markOf(e.target as Element, g));
      }
    });
    this.svg.addEventListener('keydown', (e) => {
      // Arrow keys move a draggable object to the next target in that direction (a point on a grid).
      const dir = ARROWS[e.key];
      if (dir && this.o.onDrop) {
        const g = (e.target as Element).closest?.('[data-drag]');
        const key = g?.getAttribute('data-key');
        const next = key ? stepTarget(this.placed.get(key), dir) : null;
        if (next && key) {
          e.preventDefault();
          e.stopPropagation();
          this.o.onDrop(key, next);
          return;
        }
      }
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const g = (e.target as Element).closest?.('[data-card]');
      if (g) {
        e.preventDefault();
        e.stopPropagation();
        this.o.onPick(g.getAttribute('data-card')!, markOf(e.target as Element, g));
      }
    });
    this.svg.addEventListener('pointerdown', (e) => {
      const g = (e.target as Element).closest?.('[data-drag]') as SVGGElement | null;
      if (!g || !this.o.onDrop) return;
      const key = g.getAttribute('data-key')!;
      this.drag = { key, g, start: this.toSvg(e), moved: false, d: [0, 0] };
      g.setPointerCapture?.(e.pointerId);
      this.showTargets(key);
    });
    this.svg.addEventListener('pointermove', (e) => {
      if (!this.drag) return;
      const o = this.placed.get(this.drag.key);
      const p = this.toSvg(e);
      let d: Pt = [p[0] - this.drag.start[0], p[1] - this.drag.start[1]];
      if (o?.drag?.axis === 'x') d = [d[0], 0];
      if (o?.drag?.axis === 'y') d = [0, d[1]];
      if (Math.hypot(d[0], d[1]) > 4) this.drag.moved = true;
      this.drag.d = d;
      const body = this.drag.g.querySelector<SVGGElement>('.sc-body');
      if (body && !o?.drag?.still) body.style.transform = `translate(${d[0]}px, ${d[1]}px)`;
      this.drag.g.classList.add('sc-dragging');
    });
    const end = () => {
      const d = this.drag;
      this.drag = null;
      this.over.querySelectorAll('.sc-target').forEach((x) => x.remove());
      if (!d) return;
      d.g.classList.remove('sc-dragging');
      const body = d.g.querySelector<SVGGElement>('.sc-body');
      if (!d.moved) {
        if (body) body.style.transform = '';
        return;
      }
      this.justDragged = true;
      setTimeout(() => (this.justDragged = false), 0);
      const hit = dropTarget(this.placed.get(d.key), d.d);
      if (hit) this.o.onDrop!(d.key, hit);
      else if (body) {
        const back = this.play(body, [{ transform: `translate(${d.d[0]}px, ${d.d[1]}px)` }, { transform: 'translate(0px, 0px)' }], { duration: 300, easing: 'ease-out', fill: 'none' });
        body.style.transform = '';
        void back;
      }
    };
    this.svg.addEventListener('pointerup', end);
    this.svg.addEventListener('pointercancel', end);
  }

  private showTargets(key: string): void {
    const o = this.placed.get(key);
    if (o?.drag?.quiet) return;
    for (const tg of o?.drag?.targets ?? []) {
      this.over.append(s('g', { class: 'sc-target' },
        s('circle', { cx: tg.x, cy: tg.y, r: tg.r ?? 22, class: 'sc-target-ring' }),
        tg.label ? s('text', { x: tg.x, y: tg.y - (tg.r ?? 22) - 6, class: 'sc-t sc-t-small', 'text-anchor': 'middle' }, t(tg.label)) : null));
    }
  }

  private toSvg(e: PointerEvent): Pt {
    const m = this.svg.getScreenCTM?.();
    if (!m || typeof DOMPoint === 'undefined') return [e.clientX, e.clientY];
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return [p.x, p.y];
  }

  dispose(): void {
    this.stopMotion();
    if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(this.raf);
    this.el.remove();
  }
}

const ARROWS: Record<string, Pt> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/**
 * The nearest target of a draggable object in a direction (screen axes): the
 * target must lie ahead of the object's centre and closer to the ray than ahead
 * along it, so an arrow key moves a point on a grid by one node.
 */
export function stepTarget(o: Placed | undefined, dir: Pt): string | null {
  if (!o?.drag) return null;
  const c: Pt = [o.x + o.w / 2, o.y + o.h / 2];
  let best: string | null = null;
  let bestScore = Infinity;
  for (const tg of o.drag.targets) {
    const v: Pt = [tg.x - c[0], tg.y - c[1]];
    const along = v[0] * dir[0] + v[1] * dir[1];
    const across = Math.abs(v[0] * dir[1] - v[1] * dir[0]);
    if (along < 1 || across > along) continue;
    const score = along + across * 4;
    if (score < bestScore) {
      bestScore = score;
      best = tg.id;
    }
  }
  return best;
}

/** Which target a drag of `o` by `d` lands on: the nearest within its radius from the object's centre. */
export function dropTarget(o: Placed | undefined, d: Pt): string | null {
  if (!o?.drag) return null;
  const c: Pt = [o.x + o.w / 2 + d[0], o.y + o.h / 2 + d[1]];
  let best: string | null = null, bestD = Infinity;
  for (const tg of o.drag.targets) {
    const dist = Math.hypot(tg.x - c[0], tg.y - c[1]);
    if (dist <= (tg.r ?? 44) && dist < bestD) { best = tg.id; bestD = dist; }
  }
  return best;
}

/** Every draggable object must name a control that does the same; returns the objects that do not. */
export function undoubled(objs: Obj[], has: (alt: string) => boolean): string[] {
  return objs.filter((o) => o.drag && !(o.card && has(o.drag.alt))).map((o) => o.key);
}

function levelsOf(kinds: Kinds, o: Placed): Record<string, number> {
  return kinds[o.kind]?.levels?.(o) ?? {};
}

const r2 = (n: number) => Math.round(n * 100) / 100;
const tr = (p: Pt) => `translate(${r2(p[0])}px, ${r2(p[1])}px)`;
const leanStyle = (deg: number, pivot: Pt) => `transform-box: view-box; transform-origin: ${r2(pivot[0])}px ${r2(pivot[1])}px; transform: rotate(${deg}deg)`;
const shape = (d: string) => d.replace(/-?[\d.]+(e-?\d+)?/g, '#');
const sameSize = (a: { w: number; h: number }, b: { w: number; h: number }) => a.w === b.w && a.h === b.h;
function hash(str: string): number {
  let x = 0;
  for (let i = 0; i < str.length; i++) x = (x * 31 + str.charCodeAt(i)) >>> 0;
  return x;
}
