// Presenter mode: the layer of a lesson page meant for whoever teaches it
// live — per-portion minutes, what the presenter shows, expected answers and
// what to skip — and the session plan pages. It is off for learners. The
// address turns it on and off (`?presenter=1` / `?presenter=0`, before or
// after the `#`), the toggle on a plan page and in the lesson header does
// the same, and the choice is kept in this browser.

import { h, icon } from '../core/dom';
import { bi, t, type Bi } from '../core/i18n';
import type { PresenterNote, Section } from '../core/types';
import { prose } from './common';

const KEY = 'presenter';

function fromAddress(): boolean | undefined {
  if (typeof location === 'undefined') return undefined;
  const q = [location.search.slice(1), location.hash.split('?')[1] ?? ''].join('&');
  const v = new URLSearchParams(q).get(KEY);
  if (v === null) return undefined;
  return v === '1' || v === 'true' || v === 'on';
}

export function presenterOn(): boolean {
  const asked = fromAddress();
  try {
    if (asked !== undefined) localStorage.setItem(KEY, asked ? '1' : '0');
    return localStorage.getItem(KEY) === '1';
  } catch {
    return !!asked;
  }
}

export function setPresenter(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    /* private mode: the address still works */
  }
  // Drop the address flag so it does not override the choice on reload.
  if (fromAddress() !== undefined) {
    const url = new URL(location.href);
    url.searchParams.delete(KEY);
    const [path, query] = url.hash.split('?');
    if (query) {
      const q = new URLSearchParams(query);
      q.delete(KEY);
      url.hash = q.toString() ? `${path}?${q}` : path;
    }
    history.replaceState(null, '', url.toString());
  }
}

export const PRESENTER_UI = {
  mode: bi('Режим ведущего', 'Presenter mode'),
  on: bi('Включить режим ведущего', 'Turn presenter mode on'),
  off: bi('Выключить режим ведущего', 'Turn presenter mode off'),
  forPresenter: bi('Для ведущего', 'For the presenter'),
  answer: bi('Ответ', 'Answer'),
  skip: bi('Если не хватает времени', 'If short of time'),
  min: bi('мин', 'min'),
  plan: bi('План занятия', 'Session plan'),
} satisfies Record<string, Bi>;

/** The toggle button: flips the mode and re-renders the page through `onChange`. */
export function presenterToggle(onChange: () => void): HTMLElement {
  const on = presenterOn();
  return h('button.btn.small.ghost.presenter-toggle', { type: 'button', 'aria-pressed': String(on), onclick: () => { setPresenter(!on); onChange(); } }, t(on ? PRESENTER_UI.off : PRESENTER_UI.on));
}

/** The presenter's aside above a portion, or null when the portion has nothing for the presenter. */
export function presenterAside(p: PresenterNote | undefined, detail = false): HTMLElement | null {
  if (!p || (!p.minutes && !p.note && !p.answer && !p.skip)) return null;
  const tag = [t(PRESENTER_UI.forPresenter), p.minutes ? `${p.minutes} ${t(PRESENTER_UI.min)}` : '', detail ? t(bi('в «Подробнее», можно пропустить', 'in “More detail”, can be skipped')) : ''].filter(Boolean).join(' · ');
  return h('aside.presenter-note', { 'aria-label': t(PRESENTER_UI.forPresenter) },
    h('p.presenter-tag', {}, icon('doc'), tag),
    p.note ? prose(p.note) : null,
    p.answer ? h('div.presenter-answer', {}, h('strong', {}, `${t(PRESENTER_UI.answer)}. `), prose(p.answer)) : null,
    p.skip ? h('div.presenter-skip', {}, h('strong', {}, `${t(PRESENTER_UI.skip)}. `), prose(p.skip)) : null,
  );
}

/** Minutes of a run of sections, from their presenter notes. */
export const minutesOf = (sections: Section[]): number => sections.reduce((n, s) => n + (s.presenter?.minutes ?? 0), 0);
