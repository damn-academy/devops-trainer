// The real-stage check on the company's server (design/12-server-lab.md): a
// kuberoot space gives the learner a real one-node cluster (`kr-1`, booted by
// dtlab in a pod) and a `learner` machine with kubectl pointed at it. The
// terminal opens here, and "Take from the server" runs the same read-only
// trainer-check.sh on the learner machine, as dtlab does over SSH, and puts
// its block into the box for the usual verification.

import { clear, h, icon, toast } from '../../../core/dom';
import { bi, t } from '../../../core/i18n';
import { renderInline } from '../../../core/markdown';
import { signInServerLab } from '../../serverlab/signin';
import { mountServerConsole } from '../../serverlab/console';
import { ServerMachine } from '../../serverlab/machine';

const L = {
  title: bi('Кластер на сервере компании', 'A cluster on the company’s server'),
  what: bi(
    'Вместо своей машины можно взять настоящий узел kuberoot на сервере компании. Сервер создаст ваше учебное пространство с машиной `learner`, на которой уже настроен kubectl, и узлом `kr-1`. Первый запуск занимает две-три минуты, а пространство удалится само, если долго им не пользоваться.',
    'Instead of your own machine you can take a real kuberoot node on the company’s server. The server creates your learning space with the `learner` machine, where kubectl is already set up, and the node `kr-1`. The first start takes two or three minutes, and the space removes itself after a long idle time.',
  ),
  whatKubeadm: bi(
    'Вместо своих машин можно взять три машины Ubuntu на сервере компании: `cp-1`, `worker-1` и `worker-2` с адресами урока в сети 10.10.1.0/24. Кластер на них вы ставите сами по шагам урока, в терминалах ниже. Машины готовы через две-три минуты, а пространство удалится само, если долго им не пользоваться.',
    'Instead of machines of your own you can take three Ubuntu machines on the company’s server: `cp-1`, `worker-1` and `worker-2`, with the lesson’s addresses on 10.10.1.0/24. You install the cluster on them yourself, following the lesson, in the terminals below. The machines are ready in two or three minutes, and the space removes itself after a long idle time.',
  ),
  start: bi('Запустить кластер на сервере', 'Start a cluster on the server'),
  wait: bi('Сервер готовит пространство: ', 'The server is preparing the space: '),
  take: bi('Забрать с сервера', 'Take from the server'),
  taking: bi('Проверка кластера выполняется на сервере…', 'The cluster check runs on the server…'),
  close: bi('Закрыть пространство', 'Close the space'),
  closed: bi('Пространство удалено вместе с кластером.', 'The space and its cluster are removed.'),
  failed: bi('Не получилось: ', 'It did not work: '),
};

export interface ServerCheckOptions {
  key: string;
  track: string;
  nonce: string;
  scriptUrl: string;
  /** Puts the block into the paste box and verifies it. */
  verify(block: string): void;
}

/** The server section of the real-check widget. */
export function serverCheckSection(o: ServerCheckOptions): HTMLElement {
  const box = h('div.kx.sl-cluster');
  const status = h('div.small', { 'aria-live': 'polite' });
  const term = h('div.lab-term-box.v86-term.sl-term');
  const start = h('button.btn.primary.small', { type: 'button' }, icon('play'), t(L.start));
  box.append(h('h4.kx-h', {}, t(L.title)), h('p.task-guide', {}, ...renderInline(t(o.track === 'r3' ? L.whatKubeadm : L.what))), h('div.kx-row', {}, start), status);
  const say = (text: string, err = false) => {
    clear(status);
    status.append(h(err ? 'p.err' : 'p', {}, text));
  };
  start.addEventListener('click', async () => {
    start.setAttribute('disabled', '');
    try {
      const lab = await signInServerLab(status);
      say(t(L.wait) + '…');
      // r1: a ready kuberoot node; r3: three Ubuntu nodes the learner makes a kubeadm cluster of.
      const kubeadm = o.track === 'r3';
      const client = kubeadm ? 'cp-1' : 'learner';
      const sp = await lab.space(o.key, { id: `cluster.${o.track}`, machines: [], cluster: kubeadm ? { flavour: 'kubeadm', nodes: 3, client } : { flavour: 'kuberoot', nodes: 1, client } }, 'kubernetes');
      const t0 = Date.now();
      const ready = await lab.ready(sp.id, (s) => say(t(L.wait) + s.machines.map((m) => `${m.name} ${m.ready ? '✓' : '…'}`).join(', ') + ` · ${Math.round((Date.now() - t0) / 1000)} s`));
      start.remove();
      // A terminal per machine the learner works on: the kubectl machine, or every kubeadm node.
      const names = kubeadm ? ready.machines.map((m) => m.name) : [client];
      const tabs = h('div.kx-row');
      const consoles = new Map<string, Awaited<ReturnType<typeof mountServerConsole>>>();
      const show = async (name: string) => {
        if (!consoles.has(name)) {
          term.replaceChildren();
          for (const c of consoles.values()) c.dispose();
          consoles.clear();
          consoles.set(name, await mountServerConsole(term, new ServerMachine(lab, ready.id, name), { rows: 16 }));
        }
        for (const b of tabs.children) b.setAttribute('aria-selected', String((b as HTMLElement).dataset.m === name));
      };
      if (names.length > 1) for (const n of names) tabs.append(h('button.btn.ghost.small', { type: 'button', 'data-m': n, onclick: () => void show(n) }, n));
      box.append(tabs, term);
      await show(client);
      const take = h('button.btn.primary.small', { type: 'button' }, icon('download'), t(L.take));
      const close = h('button.btn.ghost.small', { type: 'button' }, icon('close'), t(L.close));
      take.addEventListener('click', async () => {
        take.setAttribute('disabled', '');
        say(t(L.taking));
        try {
          const script = await (await fetch(o.scriptUrl, { cache: 'no-store' })).text();
          // On a kubeadm node the check reads the cluster as root with its admin kubeconfig.
          const env = kubeadm ? 'KUBECONFIG=/etc/kubernetes/admin.conf ' : '';
          // The one-time code the check reads from the cluster, as the learner would put it there.
          await lab.exec(ready.id, client, `${env}kubectl create configmap trainer-proof -n default --from-literal=nonce=${o.nonce} --dry-run=client -o yaml | ${env}kubectl apply -f - >/dev/null`, '', 60);
          const r = await lab.exec(ready.id, client, `${env}bash -s -- --track ${o.track} --nonce ${o.nonce}`, script, 120);
          // The script prints a line of instructions before the block; the box takes the block alone.
          const block = /-----BEGIN TRAINER[^\n]*-----[\s\S]*?-----END TRAINER[^\n]*-----/.exec(r.out)?.[0];
          if (!block) throw new Error((r.err || r.out).trim().slice(-400) || `exit ${r.exit}`);
          clear(status);
          o.verify(block);
        } catch (e) {
          say(t(L.failed) + (e as Error).message, true);
        } finally {
          take.removeAttribute('disabled');
        }
      });
      close.addEventListener('click', async () => {
        close.setAttribute('disabled', '');
        await lab.remove(ready.id).catch(() => undefined);
        for (const c of consoles.values()) c.dispose();
        term.remove();
        say(t(L.closed));
        toast(t(L.closed));
      });
      clear(status);
      box.append(h('div.kx-row', {}, take, close));
    } catch (e) {
      say(t(L.failed) + (e as Error).message, true);
      start.removeAttribute('disabled');
    }
  });
  return box;
}
