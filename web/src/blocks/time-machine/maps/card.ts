// The card both maps open when the learner taps an element: a panel on the
// right on a wide screen and a bottom sheet on a phone (CSS decides). Escape
// and the close button close it; focus moves to its heading on open.

import { clear, h, icon, type Child } from '../../../core/dom';
import { bi, t } from '../../../core/i18n';

export interface CardHost {
  el: HTMLElement;
  open(key: string, title: string, body: Child[], kicker?: string): void;
  close(): void;
  /** Key of the open card, or undefined. */
  current(): string | undefined;
  dispose(): void;
}

let seq = 0;

export function makeCard(onClose: () => void): CardHost {
  const id = `tmm-card-${++seq}`;
  const heading = h('h3.tmm-card-title', { id, tabindex: '-1' });
  const kickerEl = h('p.tmm-card-kicker');
  const body = h('div.tmm-card-body');
  let key: string | undefined;
  const close = () => {
    if (key === undefined) return;
    key = undefined;
    el.hidden = true;
    onClose();
  };
  const closeBtn = h('button.tmm-card-close', { type: 'button', 'aria-label': t(bi('Закрыть карточку', 'Close the card')), onclick: close }, icon('close'));
  const el = h('aside.tmm-card', { role: 'dialog', 'aria-labelledby': id, hidden: true },
    h('div.tmm-card-head', {}, h('div', {}, kickerEl, heading), closeBtn),
    body);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && key !== undefined) close();
  };
  document.addEventListener('keydown', onKey);
  return {
    el,
    open(k, title, children, kicker) {
      key = k;
      heading.textContent = title;
      kickerEl.textContent = kicker ?? '';
      kickerEl.hidden = !kicker;
      clear(body);
      body.append(...children.filter((c): c is Node | string => c !== null && c !== undefined && c !== false).map((c) => (typeof c === 'number' ? String(c) : c)));
      el.hidden = false;
      body.scrollTop = 0;
      heading.focus({ preventScroll: true });
    },
    close,
    current: () => key,
    dispose() {
      document.removeEventListener('keydown', onKey);
    },
  };
}

/** A titled section inside a card. */
export function cardSection(title: string, ...children: Child[]): HTMLElement {
  return h('section.tmm-card-sec', {}, h('h4', {}, title), ...children);
}

export const ext = (href: string, text: string) => h('a', { href, rel: 'noopener', target: '_blank' }, text);

/** requestAnimationFrame where there is one (browsers), a timeout elsewhere (tests). */
export function nextFrame(fn: () => void): void {
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(fn);
  else setTimeout(fn, 0);
}
