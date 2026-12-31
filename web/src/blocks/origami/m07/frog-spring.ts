// Living model «Пружина лягушки» of the lesson origami.jumping. The frog's
// spring is the pleat under its back: a finger presses the frog's back, the
// pleat bends, and when the finger slides off, the bent paper straightens
// and throws the frog up. Two controls change the real model: the depth of
// the pleat (how far the spring can be pressed) and the paper. The model is
// qualitative: a stiffer and deeper spring pushes harder, a heavier frog
// rises less from the same push, and a spring that is too deep in soft paper
// buckles and gives nothing back. The lesson asks the learner to check the
// model with two sheets of real paper.

import { calm, h, s } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetReg } from '../../../core/types';

interface Paper { name: Bi; stiff: number; mass: number; buckleMm: number }
const PAPERS: Paper[] = [
  { name: bi('тонкая бумага для оригами (около 60\u00a0г/м²)', 'thin origami paper (about 60\u00a0g/m²)'), stiff: 0.5, mass: 0.75, buckleMm: 6 },
  { name: bi('офисная бумага (80\u00a0г/м²)', 'office paper (80\u00a0g/m²)'), stiff: 0.8, mass: 1, buckleMm: 9 },
  { name: bi('каталожная карточка (около 180\u00a0г/м²)', 'an index card (about 180\u00a0g/m²)'), stiff: 2.6, mass: 2.1, buckleMm: 16 },
  { name: bi('картон (около 300\u00a0г/м²)', 'cardboard (about 300\u00a0g/m²)'), stiff: 4.4, mass: 4.5, buckleMm: 22 },
];

const T = {
  title: bi('Пружина прыгающей лягушки', 'The spring of a jumping frog'),
  depth: bi('Глубина ступеньки-пружины под спиной лягушки', 'Depth of the pleat spring under the frog’s back'),
  paper: bi('Бумага, из которой сложена лягушка', 'The paper the frog is folded from'),
  jump: bi('Нажать и отпустить', 'Press and release'),
  mm: (v: number) => bi(`${v}\u00a0мм`, `${v}\u00a0mm`),
  height: bi('высота прыжка', 'height of the jump'),
  buckled: bi(
    'Пружина смялась и почти ничего не вернула. Мягкая бумага при такой глубине ступеньки не пружинит, а заламывается, и лягушка только качнулась на месте. Сделайте ступеньку мельче или возьмите бумагу плотнее.',
    'The spring crumpled and gave almost nothing back. At this pleat depth soft paper does not spring but kinks, and the frog only rocked in place. Make the pleat shallower or take stiffer paper.',
  ),
  low: bi(
    'Лягушка едва оторвалась от стола. Пружина слабая: бумага мягкая или ступенька мелкая, поэтому распрямляющиеся слои толкают лягушку слабо. Углубите ступеньку или возьмите бумагу плотнее.',
    'The frog barely left the table. The spring is weak: the paper is soft or the pleat is shallow, so the straightening layers push the frog only gently. Deepen the pleat or take stiffer paper.',
  ),
  good: bi(
    'Лягушка прыгнула высоко и вперёд. Плотная бумага в глубокой ступеньке распрямляется резко и толкает лягушку сильнее, чем её тянет вниз собственный вес.',
    'The frog jumped high and forward. Stiff paper in a deep pleat straightens sharply and pushes the frog harder than its own weight pulls it down.',
  ),
  heavy: bi(
    'Пружина сильная, но лягушка тяжёлая, и прыжок получился невысоким. Картон толкает мощно, но и весит много; каталожная карточка часто прыгает выше картона.',
    'The spring is strong, but the frog is heavy, and the jump came out low. Cardboard pushes hard but also weighs a lot; an index card often jumps higher than cardboard.',
  ),
};

/** Qualitative jump height in centimetres. */
export function jump(depthMm: number, paper: Paper): { cm: number; kind: 'buckled' | 'low' | 'good' | 'heavy' } {
  if (depthMm > paper.buckleMm) return { cm: 0.5, kind: 'buckled' };
  const energy = paper.stiff * depthMm * depthMm;
  const cm = Math.round((energy / paper.mass / 12) * 10) / 10;
  if (cm < 3) return { cm, kind: 'low' };
  if (paper.mass > 3 && cm < 14) return { cm, kind: 'heavy' };
  return { cm, kind: 'good' };
}

export const frogSpringWidget: WidgetReg = {
  id: 'origami.m07.frog-spring',
  mount(el, props, ctx): Mounted {
    const howto = (props as { howto?: Bi })?.howto;
    let depth = 8, pi = 1, raf = 0;
    const depthIn = h('input', { type: 'range', min: 2, max: 24, step: 1, value: depth, 'aria-label': t(T.depth) }) as HTMLInputElement;
    const depthOut = h('output');
    const sel = h('select', { 'aria-label': t(T.paper) }, ...PAPERS.map((p, i) => h('option', { value: i, selected: i === pi }, t(p.name)))) as HTMLSelectElement;
    const live = h('p.small', { 'aria-live': 'polite' });
    const W = 520, H = 220, G = 190;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', role: 'img', 'aria-label': t(T.title) });
    const arc = s('path', { fill: 'none', stroke: 'currentColor', 'stroke-dasharray': '5 4' });
    // The frog in side view: the body over a zig-zag spring whose fold count shows the pleat.
    const frog = s('g');
    const spring = s('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 2 });
    frog.append(spring, s('path', { d: 'M-22,-14 L18,-14 L26,-22 L30,-12 L22,-8 L-22,-8 Z', fill: '#58a55c', stroke: 'currentColor' }));
    const label = s('text', { x: 20, y: 20, 'font-size': 13, fill: 'currentColor' });
    svg.append(s('line', { x1: 0, y1: G, x2: W, y2: G, stroke: 'currentColor' }), arc, frog, label);
    const btn = h('button.btn', { type: 'button' }, t(T.jump));
    const springPath = (squeeze: number) => {
      const hgt = 4 + depth * 0.5 * (1 - squeeze);
      return `M-14,-8 L-4,${(-8 + hgt / 2).toFixed(1)} L-14,${(-8 + hgt).toFixed(1)} L6,${(-8 + hgt).toFixed(1)}`;
    };
    const show = (animate: boolean) => {
      const p = PAPERS[pi]; const r = jump(depth, p);
      const top = G - 30 - r.cm * 6, x1 = 60, x2 = 60 + Math.max(20, r.cm * 14);
      arc.setAttribute('d', `M${x1},${G - 12} Q${(x1 + x2) / 2},${top} ${x2},${G - 12}`);
      label.textContent = `${t(T.height)}: ≈ ${String(r.cm).replace('.', t(bi(',', '.')))} ${t(bi('см', 'cm'))}`;
      live.textContent = t(T[r.kind]);
      cancelAnimationFrame(raf);
      const at = (u: number) => {
        const x = x1 + (x2 - x1) * u; const y = (1 - u) * (1 - u) * (G - 12) + 2 * u * (1 - u) * top + u * u * (G - 12);
        frog.setAttribute('transform', `translate(${x.toFixed(1)} ${(y - (G - 12) + G - 4).toFixed(1)})`);
        spring.setAttribute('d', springPath(u === 0 ? 0.8 : 0));
      };
      if (!animate || calm()) { at(0); spring.setAttribute('d', springPath(0)); return; }
      const t0 = performance.now();
      const step = (now: number) => { const u = Math.min(1, (now - t0) / 1100); at(u); if (u < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    };
    const sync = () => { depth = +depthIn.value; pi = +sel.value; depthOut.textContent = t(T.mm(depth)); show(false); };
    depthIn.addEventListener('input', sync);
    sel.addEventListener('change', sync);
    btn.addEventListener('click', () => { show(true); ctx.complete(); });
    const root = h('div.origami-live', {}, howto ? h('div.howto', {}, t(howto)) : null, h('label', {}, t(T.depth), depthIn, depthOut), h('label', {}, t(T.paper), sel), btn, svg, live);
    el.append(root);
    sync();
    return {
      dispose() { cancelAnimationFrame(raf); root.remove(); },
      describe: () => `${t(T.title)}. ${t(T.depth)}: ${depthOut.textContent}. ${t(T.paper)}: ${t(PAPERS[pi].name)}. ${label.textContent}. ${live.textContent}`,
    };
  },
};
