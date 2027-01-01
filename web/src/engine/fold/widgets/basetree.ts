// fold.basetree: the living model «Дерево баз» (lesson origami.bases-idea).
// The square sits at the root; every base grows from the base it shares its
// first steps with, shown as a small turning 3D render. A click on a base
// opens its steps in the player and lists the catalogue models built on it.
//
// Props: { bases: string[] } (base ids such as 'origami.base.bird').

import { calm, h } from '../../../core/dom';
import { bi, lang, t } from '../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../core/types';
import { restFrame } from '../anim';
import { CATALOG_INDEX } from '../catalog-index.gen';
import { expandSteps, timeline } from '../seq';
import { initialState } from '../state';
import type { ModelDef, Timeline } from '../types';
import { Stage } from '../view3d/stage';
import { findModel, paintOf, stateSvg } from '../view3d/support';
import { mountPlayer } from './player';
import '../fold.css';

const T = {
  root: bi('Квадратный лист: с него начинается каждая база.', 'A square sheet: every base starts from it.'),
  fromSquare: (n: number) => bi(`растёт прямо из квадрата, шагов: ${n}`, `grows straight from the square, steps: ${n}`),
  fromBase: (name: string, shared: number, own: number) => bi(`растёт из базы «${name}»: ${shared} общих шагов и ${own} своих`, `grows from the ${name}: ${shared} shared steps and ${own} of its own`),
  models: bi('Модели на этой базе', 'Models built on this base'),
  none: bi('В каталоге пока нет моделей на этой базе.', 'The catalogue has no models on this base yet.'),
  open: bi('Показать шаги базы', 'Show the steps of the base'),
};

interface Node {
  model: ModelDef;
  tl: Timeline;
  keys: string[];
  parent: Node | null;
  shared: number;
}

const stepKey = (d: { def: { do: unknown } }) => JSON.stringify(d.def.do);

export function mountBaseTree(el: HTMLElement, raw: unknown, ctx: WidgetCtx): Mounted {
  const props = (raw ?? {}) as { bases?: string[] };
  const root = h('div', { class: 'fold-basetree' });
  el.append(root);
  const stages: Stage[] = [];
  let player: Mounted | null = null;
  let raf = 0;
  let disposed = false;
  let visible = true;
  const io =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver((es) => {
          visible = es.some((e) => e.isIntersecting);
        })
      : null;
  io?.observe(root);

  Promise.all((props.bases ?? []).map((id) => findModel({ model: id })))
    .then((models) => {
      if (disposed) return;
      const nodes: Node[] = models.map((m) => {
        const tl = timeline(m);
        return { model: m, tl, keys: expandSteps(m.steps).map(stepKey), parent: null, shared: 0 };
      });
      // Each base's parent: the other base whose whole sequence is the longest prefix of its own.
      for (const n of nodes) {
        for (const o of nodes) {
          if (o === n || o.keys.length >= n.keys.length || o.keys.length <= n.shared) continue;
          if (o.keys.every((k, i) => n.keys[i] === k)) {
            n.parent = o;
            n.shared = o.keys.length;
          }
        }
      }
      const square = initialState(models[0]?.paper ?? { shape: 'square', sizeCm: [15, 15], front: 'paper.crimson', back: 'paper.white' });
      const head = h('div', { class: 'fold-base-root' }, stateSvg(square, paintOf(models[0])), h('p', { class: 'small' }, t(T.root)));
      const grid = h('div', { class: 'fold-basetree-grid' });
      const detail = h('div', { class: 'fold-base-detail', 'aria-live': 'polite' });
      root.append(head, grid, detail);
      const cards: HTMLButtonElement[] = [];
      for (const n of nodes) {
        const stage = new Stage({ paint: paintOf(n.model), label: t(n.model.title) });
        stage.show(restFrame(n.tl.final));
        stage.frameOn([n.tl.final]);
        stages.push(stage);
        const branch = n.parent ? T.fromBase(t(n.parent.model.title), n.shared, n.keys.length - n.shared) : T.fromSquare(n.keys.length);
        const card = h('button', { type: 'button', class: 'fold-base-card', 'aria-expanded': 'false' }, stage.el, h('strong', {}, t(n.model.title)), h('p', { class: 'fold-base-branch' }, t(branch))) as HTMLButtonElement;
        card.addEventListener('click', () => open(n, card));
        cards.push(card);
        grid.append(card);
      }
      const open = (n: Node, card: HTMLButtonElement) => {
        cards.forEach((c) => c.setAttribute('aria-expanded', String(c === card)));
        player?.dispose();
        detail.replaceChildren(h('h4', {}, t(n.model.title)));
        const host = h('div');
        const list = h('ul', { class: 'fold-base-models' });
        detail.append(host, h('p', { class: 'small' }, t(T.models)), list);
        player = mountPlayer(host, { def: n.model, mode: 'build' }, ctx);
        // The catalogue cards say which listed models are built on the base; no model file is loaded for the list.
        const on = CATALOG_INDEX.filter((e) => e.bases.includes(n.model.id));
        if (!on.length) list.replaceWith(h('p', { class: 'small muted' }, t(T.none)));
        for (const e of on) list.append(h('li', {}, h('a', { class: 'btn small ghost', href: `/${lang()}/origami/model/${e.slug}` }, t(e.title))));
      };
      if (!calm()) {
        const spin = () => {
          if (visible) stages.forEach((s) => s.orbit(0.006, 0));
          raf = requestAnimationFrame(spin);
        };
        raf = requestAnimationFrame(spin);
      }
    })
    .catch((e: Error) => {
      if (!disposed) root.replaceChildren(h('p', { class: 'err' }, e.message));
    });

  return {
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      io?.disconnect();
      player?.dispose();
      stages.forEach((s) => s.dispose());
      root.remove();
    },
    describe: () => t(T.root),
  };
}

export const widget: WidgetReg = { id: 'fold.basetree', mount: mountBaseTree };
