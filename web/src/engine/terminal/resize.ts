// The height of a lesson terminal. Fourteen rows were fine on a laptop and
// far too few on a large monitor, where a learner running `flow` scrolled the
// terminal back screen after screen. On wide screens the box now takes about
// half of the window, and a handle under it changes the height by mouse,
// touch or keyboard; the browser remembers the choice for every terminal of
// the course. Phones keep the old box and their full-screen mode.

import { bi, t } from '../../core/i18n';

/** The smallest box, as before: about fourteen rows. */
export const TERM_MIN = 260;
/** The default box never grows past this, however tall the window. */
export const TERM_DEFAULT_MAX = 900;
/** Share of the window the default box takes. */
export const TERM_DEFAULT_SHARE = 0.55;
/** Share of the window the learner may drag the box to. */
export const TERM_MAX_SHARE = 0.9;
export const TERM_STEP = 40;
export const TERM_PAGE = 160;
export const TERM_HEIGHT_KEY = 'dt.term-height';
const WIDE = '(min-width: 601px)';

export function maxTermHeight(viewport: number): number {
  return Math.max(TERM_MIN, Math.round(viewport * TERM_MAX_SHARE));
}

export function defaultTermHeight(viewport: number): number {
  return Math.min(Math.max(TERM_MIN, Math.round(viewport * TERM_DEFAULT_SHARE)), TERM_DEFAULT_MAX, maxTermHeight(viewport));
}

export function clampTermHeight(px: number, viewport: number): number {
  if (!Number.isFinite(px)) return defaultTermHeight(viewport);
  return Math.min(Math.max(TERM_MIN, Math.round(px)), maxTermHeight(viewport));
}

/** The height after a key press on the handle, or null when the key does not resize. */
export function keyTermHeight(current: number, key: string, viewport: number): number | null {
  const by: Record<string, number> = { ArrowDown: TERM_STEP, ArrowUp: -TERM_STEP, PageDown: TERM_PAGE, PageUp: -TERM_PAGE };
  if (key in by) return clampTermHeight(current + by[key], viewport);
  if (key === 'Home') return TERM_MIN;
  if (key === 'End') return maxTermHeight(viewport);
  return null;
}

/** The saved height, or null when the learner never moved the handle. */
export function savedTermHeight(storage: Pick<Storage, 'getItem'> | undefined): number | null {
  try {
    const v = Number(storage?.getItem(TERM_HEIGHT_KEY));
    return v > 0 ? v : null;
  } catch {
    return null;
  }
}

export function saveTermHeight(storage: Pick<Storage, 'setItem' | 'removeItem'> | undefined, px: number | null): void {
  try {
    if (px === null) storage?.removeItem(TERM_HEIGHT_KEY);
    else storage?.setItem(TERM_HEIGHT_KEY, String(Math.round(px)));
  } catch {
    /* storage may be off: the height then lasts until the page closes */
  }
}

const LABEL = bi('Высота терминала', 'Terminal height');
const TITLE = bi(
  'Потяните, чтобы изменить высоту терминала. Клавиши со стрелками вверх и вниз тоже меняют её, а двойной щелчок возвращает исходную высоту.',
  'Drag to change the height of the terminal. The Up and Down arrow keys change it too, and a double click restores the default height.',
);

const storage = (): Storage | undefined => {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
};

/**
 * Sizes `box` to the window on wide screens and puts a resize handle right
 * after it. The terminal inside refits itself through its ResizeObserver.
 * Returns the cleanup.
 */
export function attachTermResize(box: HTMLElement): () => void {
  const handle = document.createElement('div');
  handle.className = 'term-resize';
  handle.tabIndex = 0;
  handle.setAttribute('role', 'separator');
  handle.setAttribute('aria-orientation', 'horizontal');
  handle.setAttribute('aria-label', t(LABEL));
  handle.title = t(TITLE);
  box.after(handle);

  const wide = window.matchMedia?.(WIDE);
  const viewport = () => window.innerHeight;
  let height = 0;
  const apply = (px: number) => {
    height = clampTermHeight(px, viewport());
    box.style.setProperty('--term-h', `${height}px`);
    handle.setAttribute('aria-valuemin', String(TERM_MIN));
    handle.setAttribute('aria-valuemax', String(maxTermHeight(viewport())));
    handle.setAttribute('aria-valuenow', String(height));
  };
  const sync = () => {
    const on = wide ? wide.matches : true;
    box.classList.toggle('term-sized', on);
    handle.hidden = !on;
    if (on) apply(savedTermHeight(storage()) ?? defaultTermHeight(viewport()));
    else box.style.removeProperty('--term-h');
  };

  let drag: { y: number; from: number; id: number } | null = null;
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    drag = { y: e.clientY, from: height, id: e.pointerId };
    handle.setPointerCapture?.(e.pointerId);
    handle.classList.add('dragging');
  };
  const onMove = (e: PointerEvent) => {
    if (drag && e.pointerId === drag.id) apply(drag.from + e.clientY - drag.y);
  };
  const onUp = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    handle.classList.remove('dragging');
    saveTermHeight(storage(), height);
  };
  const onKey = (e: KeyboardEvent) => {
    const next = keyTermHeight(height, e.key, viewport());
    if (next === null) return;
    e.preventDefault();
    apply(next);
    saveTermHeight(storage(), height);
  };
  const onReset = () => {
    saveTermHeight(storage(), null);
    apply(defaultTermHeight(viewport()));
  };

  handle.addEventListener('pointerdown', onDown);
  handle.addEventListener('pointermove', onMove);
  handle.addEventListener('pointerup', onUp);
  handle.addEventListener('pointercancel', onUp);
  handle.addEventListener('keydown', onKey);
  handle.addEventListener('dblclick', onReset);
  wide?.addEventListener?.('change', sync);
  window.addEventListener('resize', sync);
  sync();
  return () => {
    wide?.removeEventListener?.('change', sync);
    window.removeEventListener('resize', sync);
    handle.remove();
    box.classList.remove('term-sized');
    box.style.removeProperty('--term-h');
  };
}
