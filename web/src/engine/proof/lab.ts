// The sample page #/lab/proof: the three trainers on the sample texts, for
// trying them without a lesson.

import { h } from '../../core/dom';
import { t } from '../../core/i18n';
import type { Mounted, WidgetCtx } from '../../core/types';
import { mountProofPage } from './page';
import { mountPunct } from './punct';
import { L } from './strings';
import { mountTypo } from './typo';

export function mountProofLab(root: HTMLElement, _props: unknown, ctx: WidgetCtx): Mounted {
  const parts = [
    { title: L.labPage, mount: mountProofPage, props: {} },
    { title: L.labTimed, mount: mountProofPage, props: { timed: 300, text: 'chekhov-fat-thin-1' } },
    { title: L.labPunct, mount: mountPunct, props: {} },
    { title: L.labTypo, mount: mountTypo, props: { text: 'chekhov-fat-thin-1' } },
  ];
  root.append(h('h1', {}, t(L.labTitle)), h('p.lede', {}, t(L.labLede)));
  const mounted = parts.map((p) => {
    const el = h('section.pf-lab');
    root.append(h('h2', {}, t(p.title)), el);
    return p.mount(el, p.props, ctx);
  });
  return { dispose: () => mounted.forEach((m) => m.dispose()) };
}
