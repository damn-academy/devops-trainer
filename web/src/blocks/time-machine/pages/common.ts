// Pieces the two map pages share: breadcrumbs, the howto panel and theory paragraphs.

import { h } from '../../../core/dom';
import { t, type Bi } from '../../../core/i18n';

import { startCrumb, TOOL_TITLE } from '../pages';

export { TOOL_TITLE };

export const crumbs = (here: Bi) => h('nav.crumbs', {},
  ...startCrumb(),
  h('a', { href: '#/time-machine' }, t(TOOL_TITLE)), ' › ', t(here));

/** The howto panel; on a phone it starts folded, so the map is not three screens down. */
export const howto = (title: Bi, ...paras: Bi[]) => {
  const phone = typeof window !== 'undefined' && !!window.matchMedia?.('(max-width: 700px)').matches;
  return h('details.howto.tmm-howto', { role: 'note', ...(phone ? {} : { open: true }) },
    h('summary.howto-tag', {}, t(title)), ...paras.map((p) => h('p', {}, t(p))));
};

export const theory = (...paras: Bi[]) => h('div.tmm-theory', {}, ...paras.map((p) => h('p', {}, t(p))));
