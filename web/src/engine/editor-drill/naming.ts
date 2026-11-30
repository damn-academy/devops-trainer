// What the drill widget is called depends on the input the learner has. At a
// physical keyboard the drills build the habit of real key presses: the
// keyboard shortcut trainer. On a touch screen there are no such keys, so the
// same drills become a walkthrough of what each command does, with Esc, Ctrl,
// Meta and the arrows as on-screen buttons. Detected by input capability
// (a coarse pointer without hover, or the first touch), never by user agent.

import { bi, type Bi } from '../../core/i18n';

let touched = false;
const listeners = new Set<() => void>();

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (touched || (e as PointerEvent).pointerType !== 'touch') return;
      touched = true;
      for (const fn of [...listeners]) fn();
    },
    { capture: true, passive: true },
  );
}

/** The device has only touch input as far as the page can tell. */
export function touchOnly(): boolean {
  if (touched) return true;
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(pointer: coarse)').matches && window.matchMedia('(hover: none)').matches;
}

/** Call fn once the first touch shows a touch device that the media query did not; returns the unsubscribe function. */
export function onTouchInput(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const DRILL_NAME = {
  keys: bi('Тренажёр сочетаний клавиш Vim и Emacs', 'Vim and Emacs keyboard shortcut trainer'),
  touch: bi('Разбор команд Vim и Emacs', 'Vim and Emacs command walkthrough'),
};

/** The one sentence a touch device shows inside the drill's own text. */
export const TOUCH_HABIT = bi(
  'Привычку к сочетаниям клавиш вырабатывают за клавиатурой, поэтому на этом экране вы видите, что делает каждая команда, а Esc, Ctrl, Meta и стрелки нажимаете на экранных кнопках.',
  'The shortcut habit is built at a keyboard, so on this screen you see what each command does and press Esc, Ctrl, Meta and the arrows as on-screen buttons.',
);

export function drillName(touch = touchOnly()): Bi {
  return touch ? DRILL_NAME.touch : DRILL_NAME.keys;
}
