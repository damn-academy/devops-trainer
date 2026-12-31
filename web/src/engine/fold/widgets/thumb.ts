// fold.thumb: the folded result of a model as a small drawing, for catalogue
// cards and the model page. Props: { model, alternative?, size?, rotatable? }.
// With `rotatable` the drawing can be turned over by a click to show the back.
// A model with a 3D ending (final.shaping) shows that ending instead: the pose is
// solved in the solver's worker and drawn once by the stage's renderer, and the
// picture is kept for the rest of the visit; the flat drawing stands in meanwhile.

import { h } from '../../../core/dom';
import { bi, t } from '../../../core/i18n';
import type { WidgetReg } from '../../../core/types';
import { fromBehind, renderFinal, renderState } from '../notation/render';
import { loadTimeline, mountAsync, paperOf, svgBox } from './selfcheck';
import type { Timeline } from '../types';

interface ThumbProps {
  model: string;
  alternative?: string;
  size?: number;
  rotatable?: boolean;
}

const L = {
  turn: bi('Показать другую сторону', 'Show the other side'),
};

const shapedPictures = new Map<string, Promise<string | null>>();

/** The picture of a model's 3D ending, or null when it has none or it cannot be drawn here. */
export function shapedPicture(tl: Timeline, key: string): Promise<string | null> {
  const shaping = tl.model.final?.shaping;
  if (!shaping?.length) return Promise.resolve(null);
  let p = shapedPictures.get(key);
  if (!p) {
    p = Promise.all([import('../solver/client'), import('../solver/player'), import('../view3d/snapshot'), import('../view3d/support')])
      .then(async ([client, player, snap, support]) => {
        const pose = await client.shapeAsync(tl.final, shaping);
        const v = tl.model.final?.view;
        const view = { yaw: v?.yaw ?? 25, pitch: v?.pitch ?? 35 };
        return snap.snapshot(player.shapedFrame(pose), support.paintOf(tl.model), view);
      })
      .catch(() => null);
    shapedPictures.set(key, p);
  }
  return p;
}

function pictureBox(url: string, title: string): HTMLElement {
  return h('div', { class: 'fold-thumb fold-thumb-3d' }, h('img', { src: url, alt: title, style: 'display:block;width:100%;height:100%;object-fit:contain' }));
}

export const thumbWidget: WidgetReg = {
  id: 'fold.thumb',
  mount(el, props) {
    const p = props as ThumbProps;
    return mountAsync(el, async (root) => {
      const tl = await loadTimeline(p.model, p.alternative);
      const size = p.size ?? 220;
      const front = renderFinal(tl, { size, title: t(tl.model.title) });
      let gone = false;
      if (tl.model.final?.shaping?.length) {
        // The flat drawing first, then the 3D ending once it is drawn.
        root.replaceChildren(svgBox(front, 'fold-thumb'));
        void shapedPicture(tl, `${p.model}/${p.alternative ?? ''}`).then((url) => {
          if (url && !gone) root.replaceChildren(pictureBox(url, t(tl.model.title)));
        });
        return () => {
          gone = true;
        };
      }
      if (!p.rotatable) {
        root.replaceChildren(svgBox(front, 'fold-thumb'));
        return;
      }
      const back = renderState(fromBehind(tl.final), { ...paperOf(tl), size, title: t(tl.model.title) });
      let showBack = false;
      const box = svgBox(front, 'fold-thumb');
      const btn = h('button', { type: 'button', class: 'btn' }, t(L.turn));
      btn.addEventListener('click', () => {
        showBack = !showBack;
        box.innerHTML = showBack ? back : front;
      });
      root.replaceChildren(box, btn);
    });
  },
};
