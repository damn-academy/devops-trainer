// The «Start from a clean platform» button of the lab card and the stage
// bar. It asked with window.confirm, which some browsers and automation
// dismiss without showing it, and then the button looked dead (personas C1,
// 17.12.2026). The question is now part of the page: a click shows it next
// to the button with two buttons of its own, and the answer «delete» shows
// what happens until the page reloads.

import { h } from '../../core/dom';
import { bi, t } from '../../core/i18n';

export const RESET_TEXT = {
  reset: bi('Начать с чистой платформы', 'Start from a clean platform'), // ru-review
  question: bi(
    'Удалить все заказы, данные и файлы платформы и запустить её заново? Отметки о пройденных уроках останутся.', // ru-review
    'Delete every order, all data and files of the platform and start it again? Your completed lessons stay completed.',
  ),
  yes: bi('Удалить и начать заново', 'Delete and start again'), // ru-review
  no: bi('Отмена', 'Cancel'),
  working: bi('Платформа очищается, страница перезагрузится и запустит чистую платформу.', 'Clearing the platform: the page will reload and start a clean one.'), // ru-review
};

/**
 * The reset button with its in-page confirmation. `reset` deletes the saved
 * platform and reloads the page; a failure is shown with `failed` before it.
 */
export function resetButton(reset: () => Promise<void>, failed: string, small = true, text: typeof RESET_TEXT = RESET_TEXT): HTMLElement {
  const RT = text;
  const box = h('span.ckl-reset-box');
  const btn = h(`button.btn${small ? '.small' : ''}.ckl-reset`, { type: 'button', 'aria-expanded': 'false' }, t(RT.reset)) as HTMLButtonElement;
  const status = h('span.small.ckl-reset-status', { role: 'status', 'aria-live': 'polite' });
  const yes = h('button.btn.small.danger.ckl-reset-yes', { type: 'button' }, t(RT.yes)) as HTMLButtonElement;
  const no = h('button.btn.small.ckl-reset-no', { type: 'button' }, t(RT.no)) as HTMLButtonElement;
  const ask = h('span.ckl-reset-ask', { role: 'alertdialog', 'aria-label': t(RT.reset), hidden: true }, h('span.small', {}, t(RT.question)), yes, no);
  const close = () => { ask.hidden = true; btn.hidden = false; btn.setAttribute('aria-expanded', 'false'); btn.focus(); };
  btn.addEventListener('click', () => {
    status.textContent = '';
    ask.hidden = false;
    btn.hidden = true;
    btn.setAttribute('aria-expanded', 'true');
    no.focus();
  });
  no.addEventListener('click', close);
  ask.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  yes.addEventListener('click', () => {
    yes.disabled = no.disabled = true;
    status.textContent = t(RT.working);
    // The platform reset reloads the page; a reset that keeps the page (a ticket started again) gets its buttons back.
    void reset().then(() => {
      if (text === RESET_TEXT) return;
      yes.disabled = no.disabled = false;
      ask.hidden = true;
      btn.hidden = false;
      btn.setAttribute('aria-expanded', 'false');
    }, (e) => {
      yes.disabled = no.disabled = false;
      close();
      status.textContent = `${failed} ${String(e)}`;
      status.classList.add('err');
    });
  });
  box.append(btn, ask, status);
  return box;
}
