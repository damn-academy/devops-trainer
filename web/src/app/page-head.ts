// The parts of a page every page shares and that need nothing of the course:
// the Page type, the document title and description, the empty state. The
// standalone Kubernetes Time Machine (src/time-machine/) imports them from
// here, so its build does not pull in the course registry.

import { h, icon } from '../core/dom';
import { t, UI, type Bi } from '../core/i18n';

export interface Page {
  el: HTMLElement;
  title?: string;
  dispose?(): void;
}

// The site's name after every page title; the standalone Time Machine shows
// its pages without it.
let titleSuffix: (() => string) | null = () => t(UI.course);
export function setTitleSuffix(suffix: (() => string) | null): void {
  titleSuffix = suffix;
}

export function setTitle(...parts: string[]): void {
  document.title = [...parts.filter(Boolean), ...(titleSuffix ? [titleSuffix()] : [])].join(' · ');
}

/** Keep <meta name="description"> in sync with the open page for crawlers that render JS. */
export function setDescription(text: string): void {
  let el = document.querySelector<HTMLMetaElement>('head meta[name="description"]');
  if (!el) {
    el = document.createElement('meta');
    el.name = 'description';
    document.head.append(el);
  }
  el.content = text;
}

export function emptyState(title: Bi, body?: Bi, action?: { label: Bi; href: string }): HTMLElement {
  return h(
    'div.empty',
    {},
    h('h2', {}, t(title)),
    body ? h('p', {}, t(body)) : null,
    action ? h('a.btn.primary', { href: action.href }, t(action.label), icon('next')) : null,
  );
}
