// Keyboard navigation between the sections of a lesson, for a presenter who
// walks a class through a lesson portion by portion: `j` or `.` goes to the
// next section, `k` or `,` to the previous one. The section is scrolled to
// the top of the window and the address becomes #/lesson/<id>/<section>, so a
// reload or a shared link opens the same place. Keys typed into a field, a
// terminal, an explainer or a widget belong to them (they use arrows, Page Up
// and Page Down and letters of their own), so the page ignores them there.
// A closed «Подробнее» fold is one stop: the keys land on its heading and
// skip what is inside, so a presenter walks the main line and opens the fold
// only on purpose (Enter or a click on the heading); once open, its portions
// are stops like any other.

import { href } from '../core/router';

/** The direction a key moves in, or 0 when the key is not a navigation key. */
export function sectionStep(e: { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean }): 1 | -1 | 0 {
  if (e.ctrlKey || e.metaKey || e.altKey) return 0;
  if (e.key === 'j' || e.key === '.') return 1;
  if (e.key === 'k' || e.key === ',') return -1;
  return 0;
}

/** Where keys belong to the element itself rather than to the page. */
export const OWN_KEYS = [
  'input',
  'textarea',
  'select',
  '[contenteditable]:not([contenteditable="false"])',
  '.xterm',
  '.lsec[data-kind="terminal"]',
  '.lsec[data-kind="explainer"]',
  '.lsec[data-kind="widget"]',
  '.explainer',
].join(', ');

export function ownsKeys(target: { closest?: (sel: string) => unknown } | null): boolean {
  return !!target?.closest?.(OWN_KEYS);
}

/**
 * The index of the section to go to, from the tops of the sections relative
 * to the top of the window. A section counts as current once its top is at
 * or above the top of the window (with a few pixels of slack for rounding).
 */
export function targetSection(tops: number[], dir: 1 | -1, slack = 4): number {
  if (!tops.length) return -1;
  if (dir === 1) {
    const i = tops.findIndex((t) => t > slack);
    return i;
  }
  let i = -1;
  for (let n = 0; n < tops.length; n++) if (tops[n] < -slack) i = n;
  return i;
}

/** The stops of j/k: sections and «Подробнее» folds, without what a closed fold hides. */
export function navStops(root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>('section.lsec[id^="s-"], details.lsec-more')).filter((el) => !el.parentElement?.closest('details:not([open])'));
}

/** Listens on the document while the lesson page is open; returns the cleanup. */
export function installSectionKeys(root: HTMLElement, lessonId: string): () => void {
  const onKey = (e: KeyboardEvent) => {
    const dir = sectionStep(e);
    if (!dir || e.defaultPrevented || !root.isConnected) return;
    if (ownsKeys(e.target as Element | null) || ownsKeys(document.activeElement)) return;
    // A lab workspace or another modal window over the lesson keeps its keys: typed while its console
    // panel had no focus, they scrolled the lesson behind it (persona round 24.12.2026).
    if (document.querySelector('.ckl-overlay, [aria-modal="true"]')) return;
    const secs = navStops(root);
    const i = targetSection(secs.map((s) => s.getBoundingClientRect().top), dir);
    if (i < 0) return;
    e.preventDefault();
    secs[i].scrollIntoView({ block: 'start' });
    if (secs[i].tagName === 'DETAILS') {
      secs[i].querySelector<HTMLElement>('summary')?.focus({ preventScroll: true });
      return;
    }
    history.replaceState(null, '', href({ name: 'lesson', id: lessonId, section: secs[i].id.slice(2) }));
  };
  document.addEventListener('keydown', onKey);
  return () => document.removeEventListener('keydown', onKey);
}
