// `linux.lab` on the company's server (design/12-server-lab.md): the same
// machines, goals and probes, but each machine is a pod of the learner's
// space in the company's Kubernetes, reached through the server lab's
// gateway. The widget judges them with the same code as the tab's machines.

import { clear, h, icon, toast } from '../../../core/dom';
import { bi, fmt, t } from '../../../core/i18n';
import { prose } from '../../../app/common';
import type { Facts } from '../../../core/types';
import type { ConsoleHandle } from '../../../engine/v86/console';
import { connectServerLab, setLabToken, type ServerLabConfig } from '../../../engine/serverlab/client';
import { mountServerConsole } from '../../../engine/serverlab/console';
import { ServerMachine } from '../../../engine/serverlab/machine';
import { goalMachine, goalPredicates, type JudgedMachine, type RealLabProps } from './spec';

const T = {
  what: bi(
    'Машины можно запустить и на сервере компании: тогда каждая из них работает в отдельном контейнере вашего учебного пространства, браузер не тратит на них память, а пространство само удалится, если долго им не пользоваться.',
    'The machines can also run on the company’s server: each one then runs in a container of your own learning space, the browser spends no memory on them, and the space removes itself after a long idle time.',
  ),
  start: bi('Запустить на сервере компании', 'Run on the company’s server'),
  token: bi('Вставьте код из приглашения в лабораторию, который вам прислал администратор курса.', 'Paste the code from your lab invitation, which the course administrator sent you.'),
  tokenSave: bi('Войти', 'Sign in'),
  creating: bi('Сервер готовит пространство: {list}', 'The server is preparing the space: {list}'),
  setup: bi('Машина {m} выполняет команду подготовки {i} из {n}.', '{m} is running setup command {i} of {n}.'),
  ready: bi('На сервере работают машины {list}. Они находят друг друга по именам.', 'The server runs the machines {list}. They find each other by name.'),
  error: bi('Пространство на сервере не запустилось: ', 'The space on the server did not start: '),
  close: bi('Закрыть пространство', 'Close the space'),
  closed: bi('Пространство удалено вместе с машинами.', 'The space and its machines are removed.'),
};

/** The run choice for the offer card. */
export function serverOffer(cfg: ServerLabConfig, start: () => void): HTMLElement {
  const btn = h('button.btn.primary', { type: 'button' }, icon('play'), t(T.start));
  btn.addEventListener('click', start);
  return h('div.v86-offer-row.sl-offer', {}, prose(T.what, 'small'), btn, cfg.name ? h('span.small.muted', {}, cfg.name) : null);
}

export interface ServerStart {
  props: RealLabProps;
  key: string;
  exam: boolean;
  status: HTMLElement;
  boxes: Map<string, HTMLElement>;
  consoles: Map<string, ConsoleHandle>;
  startFacts: Map<string, Facts>;
  inputReady: () => boolean;
  isDisposed: () => boolean;
  onCommand: (ms: number) => void;
}

const marker = '/etc/dt/setup-done';

/** Asks for the invitation code in the status area; resolves once it is saved. */
function askToken(status: HTMLElement): Promise<void> {
  return new Promise((resolve) => {
    clear(status);
    const input = h('input.sl-token', { type: 'password', autocomplete: 'off', 'aria-label': t(T.token) }) as HTMLInputElement;
    const ok = h('button.btn.primary.small', { type: 'button' }, t(T.tokenSave));
    ok.addEventListener('click', () => {
      if (!input.value.trim()) return;
      setLabToken(input.value);
      clear(status);
      resolve();
    });
    status.append(prose(T.token, 'small'), h('div.kx-row', {}, input, ok));
  });
}

/** Creates (or resumes) the learner's space, prepares the machines and mounts their terminals. */
export async function startServerLab(o: ServerStart): Promise<{ judged: (name: string) => JudgedMachine } | null> {
  const phase = (text: string) => {
    clear(o.status);
    o.status.append(h('p.v86-phase', {}, h('span.v86-spinner', { 'aria-hidden': 'true' }), h('span', {}, text)));
  };
  try {
    let conn = await connectServerLab();
    while ('error' in conn && (conn.error === 'token' || /invitation/.test(conn.error))) {
      await askToken(o.status);
      conn = await connectServerLab();
    }
    if ('error' in conn) throw new Error(conn.error);
    const { lab } = conn;
    const names = o.props.machines.map((m) => m.name);
    phase(t(fmt(T.creating, { list: names.join(', ') })));
    const first = await lab.space(o.exam ? `${o.key}/exam-${Date.now()}` : o.key, 'linux', names);
    const space = await lab.ready(first.id, (s) => phase(t(fmt(T.creating, { list: s.machines.map((m) => `${m.name} ${m.ready ? '✓' : '…'}`).join(', ') }))));
    if (o.isDisposed()) return null;
    const machines = new Map(names.map((n) => [n, new ServerMachine(lab, space.id, n)]));
    for (const m of o.props.machines) {
      const sm = machines.get(m.name)!;
      sm.watchPredicates(o.props.tasks.filter((g) => goalMachine(o.props, g) === m.name).flatMap(goalPredicates));
      for (const g of o.props.tasks) if (goalMachine(o.props, g) === m.name) sm.watchPaths((o.props.watch?.[g.id] ?? []).filter((w) => w.startsWith('/')));
      sm.on((ev) => {
        if (ev.t === 'cmd.done') o.onCommand(o.exam ? 1500 : 250);
      });
    }
    // Setup runs once per space: a returning learner finds the machines as they left them.
    await Promise.all(
      o.props.machines.map(async (m) => {
        const sm = machines.get(m.name)!;
        const done = (await sm.exec(`test -e ${marker}`)).exit === 0;
        if (!done) {
          for (const [i, cmd] of (m.setup ?? []).entries()) {
            phase(t(fmt(T.setup, { m: m.name, i: i + 1, n: m.setup!.length })));
            await sm.exec(cmd);
          }
          await sm.exec(`touch ${marker}`);
        }
        o.startFacts.set(m.name, await sm.facts());
      }),
    );
    for (const m of o.props.machines) o.consoles.set(m.name, await mountServerConsole(o.boxes.get(m.name)!, machines.get(m.name)!, { rows: o.props.rows ?? 18, inputReady: o.inputReady }));
    clear(o.status);
    const closeBtn = h('button.btn.ghost.small', { type: 'button' }, icon('close'), t(T.close));
    closeBtn.addEventListener('click', async () => {
      closeBtn.setAttribute('disabled', '');
      await lab.remove(space.id).catch(() => undefined);
      for (const c of o.consoles.values()) c?.dispose();
      clear(o.status);
      o.status.append(prose(T.closed, 'small muted'));
      toast(t(T.closed));
    });
    const list = space.machines.map((m) => `${m.name}${m.ip ? ` ${m.ip}` : ''}`).join(', ');
    o.status.append(h('p.small.muted', {}, t(fmt(T.ready, { list }))), closeBtn);
    return { judged: (name) => machines.get(name)! };
  } catch (e) {
    clear(o.status);
    o.status.append(h('p.v86-phase', { 'data-phase': 'error' }, h('span.st-icon.err', { 'aria-hidden': 'true' }, '⨯'), h('span', {}, t(T.error) + (e as Error).message)));
    return null;
  }
}
