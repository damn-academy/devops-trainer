// Signing in to the server lab from a lesson: the company's SSO in a popup
// when the lab has OIDC, otherwise (or as well) an invitation code.

import { clear, h } from '../../core/dom';
import { bi, t } from '../../core/i18n';
import { connectServerLab, oidcSignIn, serverLabConfig, setLabToken, type ServerLab } from './client';

const L = {
  sso: bi('Войти через учётную запись компании', 'Sign in with your company account'),
  ssoWhy: bi('Чтобы запустить машины на сервере компании, войдите в лабораторию.', 'To run machines on the company’s server, sign in to the lab.'),
  code: bi('Или вставьте код из приглашения в лабораторию, который вам прислал администратор курса.', 'Or paste the code from your lab invitation, which the course administrator sent you.'),
  codeOnly: bi('Вставьте код из приглашения в лабораторию, который вам прислал администратор курса.', 'Paste the code from your lab invitation, which the course administrator sent you.'),
  signIn: bi('Войти', 'Sign in'),
};

/** The lab with a token it accepts; asks the learner to sign in in `status` until there is one. */
export async function signInServerLab(status: HTMLElement): Promise<ServerLab> {
  for (;;) {
    const c = await connectServerLab();
    if (!('error' in c)) return c.lab;
    if (c.error !== 'token') throw new Error(c.error === 'none' ? 'this site has no server lab' : c.error);
    const cfg = (await serverLabConfig())!;
    await new Promise<void>((resolve) => {
      clear(status);
      const err = h('p.small.err');
      if (cfg.auth === 'oidc') {
        const sso = h('button.btn.primary.small', { type: 'button' }, t(L.sso));
        sso.addEventListener('click', () => {
          err.textContent = '';
          oidcSignIn(cfg).then(resolve, (e: Error) => (err.textContent = e.message));
        });
        status.append(h('p.small', {}, t(L.ssoWhy)), h('div.kx-row', {}, sso));
      }
      const input = h('input.sl-token', { type: 'password', autocomplete: 'off', 'aria-label': t(L.codeOnly) }) as HTMLInputElement;
      const ok = h('button.btn.ghost.small', { type: 'button' }, t(L.signIn));
      ok.addEventListener('click', () => {
        if (!input.value.trim()) return;
        setLabToken(input.value);
        resolve();
      });
      status.append(h('p.small', {}, t(cfg.auth === 'oidc' ? L.code : L.codeOnly)), h('div.kx-row', {}, input, ok), err);
    });
    clear(status);
  }
}
