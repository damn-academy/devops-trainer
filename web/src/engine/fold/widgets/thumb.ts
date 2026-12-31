// fold.thumb: the folded result of a model as a small drawing, for catalogue
// cards and the model page. Props: { model, alternative?, size?, rotatable? }.
// With `rotatable` the drawing can be turned over by a click to show the back.

import { h } from '../../../core/dom';
import { bi, t } from '../../../core/i18n';
import type { WidgetReg } from '../../../core/types';
import { fromBehind, renderFinal, renderState } from '../notation/render';
import { loadTimeline, mountAsync, paperOf, svgBox } from './selfcheck';

interface ThumbProps {
  model: string;
  alternative?: string;
  size?: number;
  rotatable?: boolean;
}

const L = {
  turn: bi('Показать другую сторону', 'Show the other side'),
};

export const thumbWidget: WidgetReg = {
  id: 'fold.thumb',
  mount(el, props) {
    const p = props as ThumbProps;
    return mountAsync(el, async (root) => {
      const tl = await loadTimeline(p.model, p.alternative);
      const size = p.size ?? 220;
      const front = renderFinal(tl, { size, title: t(tl.model.title) });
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
