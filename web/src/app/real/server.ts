// A real-machine exam on the company's server (design/13-lab-contract.md):
// the exam's machines, as its spec says (Ubuntu), run in the learner's space —
// KubeVirt VMs on the lab's Kubernetes or the company's registered servers.
// The page puts the exam's scripts on them, opens their terminals here, and
// runs the same read-only collector on each machine into the exam's own
// box, which judges it exactly as a pasted block.

import { clear, h, icon, toast } from '../../core/dom';
import { bi, t } from '../../core/i18n';
import type { Exam, RealLab } from '../../core/types';
import { serverLabConfig } from '../../engine/serverlab/client';
import { mountServerConsole } from '../../engine/serverlab/console';
import { ServerMachine } from '../../engine/serverlab/machine';
import { signInServerLab } from '../../engine/serverlab/signin';
import { labSpecOfExam } from './spec';

const L = {
  title: bi('Машины на сервере компании', 'Machines on the company’s server'),
  what: bi(
    'Машины экзамена можно не заказывать: сервер компании создаст их в вашем учебном пространстве с теми же системами. Скрипты подготовки и проверки окажутся на машинах сами, терминалы откроются здесь, а кнопка у каждой машины снимет с неё факты в поле экзамена.',
    'You need not order the exam’s machines: the company’s server makes them in your learning space with the same systems. The setup and check scripts land on the machines by themselves, the terminals open here, and the button by each machine takes its facts into the exam’s box.',
  ),
  start: bi('Запустить машины на сервере', 'Start the machines on the server'),
  wait: bi('Сервер готовит машины: ', 'The server is preparing the machines: '),
  take: bi('Снять факты с {m}', 'Take the facts of {m}'),
  close: bi('Закрыть пространство', 'Close the space'),
  closed: bi('Пространство удалено. Для задания об уборке вставьте строку:', 'The space is removed. For the cleanup task paste this line:'),
  failed: bi('Не получилось: ', 'It did not work: '),
};

export interface ServerExamOptions {
  exam: Exam & { real: RealLab };
  key: string;
  nonce: string;
  collector: { name: string; text: string };
  /** Puts a machine's block into its box and verifies it. */
  take(machine: string, block: string): Promise<void>;
}

export async function serverExamSection(o: ServerExamOptions): Promise<HTMLElement | null> {
  if (!(await serverLabConfig())) return null;
  const lab = o.exam.real;
  const box = h('section.rl-server');
  const status = h('p.small', { 'aria-live': 'polite' });
  const start = h('button.btn.primary.small', { type: 'button' }, icon('play'), t(L.start));
  box.append(h('h3', {}, t(L.title)), h('p.small', {}, t(L.what)), start, status);
  start.addEventListener('click', async () => {
    start.setAttribute('disabled', '');
    try {
      const sl = await signInServerLab(status);
      status.textContent = t(L.wait) + '…';
      const first = await sl.space(o.key, labSpecOfExam(lab, o.exam.id), 'kubernetes');
      const t0 = Date.now();
      const sp = await sl.ready(first.id, (s) => (status.textContent = t(L.wait) + s.machines.map((m) => `${m.name} ${m.ready ? '✓' : '…'}`).join(', ') + ` · ${Math.round((Date.now() - t0) / 1000)} s`));
      // The exam's scripts, where the learner would have copied them: root's home.
      for (const s of [...(lab.prepare ?? []), { name: o.collector.name, on: '', text: o.collector.text }]) {
        for (const m of lab.machines) if (!s.on || s.on === m.id) await sl.exec(sp.id, m.id, `cat > /root/${s.name} && chmod 755 /root/${s.name}`, s.text);
      }
      start.remove();
      clear(status);
      const term = h('div.lab-term-box.v86-term');
      const tabs = h('div.row');
      let current: Awaited<ReturnType<typeof mountServerConsole>> | null = null;
      const show = async (name: string) => {
        current?.dispose();
        term.replaceChildren();
        current = await mountServerConsole(term, new ServerMachine(sl, sp.id, name), { rows: 18 });
      };
      const takes = h('div.row');
      for (const m of lab.machines) {
        tabs.append(h('button.btn.ghost.small', { type: 'button', onclick: () => void show(m.id) }, m.id));
        const b = h('button.btn.small', { type: 'button' }, icon('download'), t(L.take).replace('{m}', m.id));
        b.addEventListener('click', async () => {
          b.setAttribute('disabled', '');
          try {
            // Other machines' addresses in the collector's arguments: on the server their names resolve.
            const args = m.collect.map((a) => a.replace(/\{([a-z0-9-]+)\}/gi, (_, id: string) => id));
            const cmd = ['bash', '-s', '--', '--nonce', o.nonce, '--machine', m.id, '--track', lab.track, ...args.flatMap((a) => { const i = a.indexOf(' '); return i < 0 ? [a] : [a.slice(0, i), `'${a.slice(i + 1).replace(/'/g, `'\\''`)}'`]; })].join(' ');
            const r = await sl.exec(sp.id, m.id, cmd, o.collector.text, 180);
            const block = /-----BEGIN TRAINER[^\n]*-----[\s\S]*?-----END TRAINER[^\n]*-----/.exec(r.out)?.[0];
            if (!block) throw new Error((r.err || r.out).trim().slice(-300) || `exit ${r.exit}`);
            await o.take(m.id, block);
          } catch (e) {
            toast(t(L.failed) + (e as Error).message);
          } finally {
            b.removeAttribute('disabled');
          }
        });
        takes.append(b);
      }
      const close = h('button.btn.ghost.small', { type: 'button' }, icon('close'), t(L.close));
      close.addEventListener('click', async () => {
        close.setAttribute('disabled', '');
        await sl.remove(sp.id).catch(() => undefined);
        current?.dispose();
        term.remove();
        clear(status);
        status.append(t(L.closed), ' ', h('code', {}, `server lab: space ${sp.id} removed with its machines`));
      });
      box.append(tabs, term, takes, h('div.row', {}, close));
      await show(lab.machines[0].id);
    } catch (e) {
      status.textContent = t(L.failed) + (e as Error).message;
      start.removeAttribute('disabled');
    }
  });
  return box;
}
