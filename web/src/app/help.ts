// The «?» button of the top bar: a link to the «Справка» page (#/about), which
// holds all the help of the platform (about.ts). It is named «Справка» / “Help”
// for screen readers and in its tooltip, and it is highlighted while the help
// page is open.

import { h } from '../core/dom';
import { bi, t } from '../core/i18n';
import { href, type Route } from '../core/router';

export const HELP_TITLE = bi('Справка', 'Help');
export const LOCAL_LAB_LINK = bi('Лаборатория на своём компьютере', 'A lab on your own computer');

/** The «?» link of the top bar. */
export function helpLink(current: Route): HTMLAnchorElement {
  return h(
    'a.icon-btn.tool-link.help-btn',
    { href: href({ name: 'about' }), title: t(HELP_TITLE), 'aria-label': t(HELP_TITLE), 'aria-current': current.name === 'about' ? 'page' : undefined },
    '?',
  ) as HTMLAnchorElement;
}
