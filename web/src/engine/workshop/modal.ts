// A lab window is a modal dialog: while it is open, everything under it is out of
// reach for the keyboard and screen readers. That is the lesson (#app) and the
// buttons other modules put straight into <body> («Сообщить о проблеме»,
// «Спросить наставника»), which the window covers but Tab still reached
// (accessibility review C2, 30.12.2026, ДОС-1/3). Popovers the lab itself puts
// into <body> (role="tooltip") and live regions stay reachable.

const MARK = 'data-modal-inert';

/** Makes every child of <body> except the window and its tooltips inert (on) or restores them (off). */
export function setModalInert(overlay: HTMLElement | null, on: boolean): void {
  if (typeof document === 'undefined' || !document.body) return;
  if (!on) {
    for (const el of document.body.querySelectorAll<HTMLElement>(`:scope > [${MARK}]`)) {
      el.inert = false;
      el.removeAttribute(MARK);
    }
    return;
  }
  for (const el of [...document.body.children] as HTMLElement[]) {
    if (el === overlay || (overlay && el.contains(overlay))) continue;
    // Tooltips of the lab and live regions (a notice that the site was updated) stay as they are.
    if (el.matches('[role="tooltip"], [role="status"], [role="alert"], [aria-live], script, style, template')) continue;
    if (el.inert) continue;
    el.inert = true;
    el.setAttribute(MARK, '');
  }
}
