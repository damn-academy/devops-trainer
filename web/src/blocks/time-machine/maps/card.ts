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
  // Where focus was before the card opened, so that closing it returns the learner to the same row or bar.
  let opener: HTMLElement | SVGElement | null = null;
  const close = () => {
    if (key === undefined) return;
    key = undefined;
    el.hidden = true;
    onClose();
    const back = opener;
    opener = null;
    if (back && back.isConnected) back.focus({ preventScroll: true });
  };
  const closeBtn = h('button.tmm-card-close', { type: 'button', 'aria-label': t(bi('Закрыть карточку', 'Close the card')), onclick: close }, icon('close'));
  const el = h('aside.tmm-card', { role: 'dialog', 'aria-labelledby': id, hidden: true },
    h('div.tmm-card-head', {}, h('div', {}, kickerEl, heading), closeBtn),
    body);
  const onKey = (e: KeyboardEvent) => {
    if (key === undefined) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'Tab' && el.contains(document.activeElement)) {
      // Keep Tab inside the open card, as in a dialog.
      const items = [...el.querySelectorAll<HTMLElement>('a[href], button, [tabindex="-1"]')].filter((x) => !x.hidden);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };
  document.addEventListener('keydown', onKey);
  return {
    el,
    open(k, title, children, kicker) {
      const active = document.activeElement as HTMLElement | SVGElement | null;
      if (active && active !== document.body && !el.contains(active)) opener = active;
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
