// The run choices on the company's servers for `linux.lab`
// (design/13-lab-contract.md): one button per backend the server lab offers
// (its Kubernetes, the company's own registered servers). Starting goes
// through the same provider interface as the tab's machines.

import { h, icon } from '../../../core/dom';
import { bi, t } from '../../../core/i18n';
import { prose } from '../../../app/common';
import { connectServerLab, serverLabConfig, type ServerLabConfig } from '../../../engine/serverlab/client';

const T = {
  what: bi(
    'Машины можно запустить и на серверах компании: тогда они работают в вашем учебном пространстве, браузер не тратит на них память, а пространство само удалится, если долго им не пользоваться.',
    'The machines can also run on the company’s servers: they then run in your own learning space, the browser spends no memory on them, and the space removes itself after a long idle time.',
  ),
  kubernetes: bi('Запустить на сервере компании', 'Run on the company’s server'),
  byo: bi('Запустить на серверах компании (свои машины)', 'Run on the company’s own machines'),
};

/** The backends the lab offers; without a sign-in yet, the one the lab names first. */
export async function serverKinds(): Promise<('kubernetes' | 'byo')[]> {
  if (!(await serverLabConfig())) return [];
  const c = await connectServerLab();
  if ('error' in c) return ['kubernetes'];
  const me = await c.lab.whoami().catch(() => null);
  return me?.providers?.length ? me.providers : ['kubernetes'];
}

/** The run choice for the offer card. */
export function serverOffer(cfg: ServerLabConfig, kind: 'kubernetes' | 'byo', start: () => void): HTMLElement {
  const btn = h('button.btn.primary', { type: 'button' }, icon('play'), t(kind === 'byo' ? T.byo : T.kubernetes));
  btn.addEventListener('click', start);
  return h('div.v86-offer-row.sl-offer', {}, prose(T.what, 'small'), btn, cfg.name ? h('span.small.muted', {}, cfg.name) : null);
}
