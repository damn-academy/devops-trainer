// The exam page's part for exams on the learner's own machines (00 §6.6):
// what to order, the addresses, the scripts to read and run, the collector
// command for each machine and a box for the printed block. Every pasted
// block re-judges all real tasks; a goal that once held stays counted, as a
// passed task in the simulator does.

import { clear, copyText, downloadFile, h, toast } from '../../core/dom';
import { bi, t, type Bi } from '../../core/i18n';
import { renderInline } from '../../core/markdown';
import type { Exam, RealLab, RealTask } from '../../core/types';
import collectorText from './trainer-check-host.sh?raw';
import { collectorCommand, decodeHostBlob, heredoc, hostFacts, hostProblems, judgePaste, judgeReal, type MachinesFacts } from './facts';
import { detectLab, LAB_VM_ADDR, mayProbeLab, vmForMachine, type LabStatus } from '../../engine/locallab/client';
import { dtlabSession } from '../../engine/locallab/provider';
import { serverExamSection } from './server';
import './real.css';

export const COLLECTOR_NAME = 'trainer-check-host.sh';
export const COLLECTOR_TEXT: string = collectorText;

const L = {
  machines: bi('Ваши машины', 'Your machines'),
  order: bi('Что заказать', 'What to order'),
  addresses: bi('Адреса машин — те, по которым они видят друг друга. Они подставятся в команды ниже.', 'The machines’ addresses — the ones they use to reach each other. They are filled into the commands below.'),
  prepare: bi('Подготовка: прочитайте и запустите', 'Preparation: read and run'),
  collector: bi('Проверка: скрипт только читает', 'The check: the script only reads'),
  collectorNote: bi('Положите скрипт на каждую машину, прочитайте его целиком и запускайте после каждого шага. Он ничего не меняет, а к сети обращается только по адресам из команды. Блок, который он напечатает, вставьте в поле этой машины.', 'Put the script on every machine, read all of it and run it after every step. It changes nothing and reaches the network only at the addresses in the command. Paste the block it prints into the box of that machine.'),
  read: bi('Прочитать', 'Read it'),
  copy: bi('Копировать как команду', 'Copy as a command'),
  download: bi('Скачать', 'Download'),
  copied: bi('Скопировано', 'Copied'),
  notCopied: bi('Не получилось скопировать', 'Could not copy'),
  paste: bi('Блок от машины', 'The block from the machine'),
  verify: bi('Проверить', 'Verify'),
  bad: bi('Блок не читается: ', 'The block cannot be read: '),
  foreign: bi('Блок не от этой машины: ', 'The block is not from this machine: '),
  taken: bi('Факты сняты', 'Facts taken'),
  none: bi('Фактов с машины пока нет.', 'No facts from the machine yet.'),
  waiting: bi('ждём факты с', 'waiting for facts from'),
  stOk: bi('выполнено', 'done'),
  stErr: bi('не выполнено', 'not done'),
  stWait: bi('ждёт фактов', 'waiting for facts'),
  heldOf: bi('Целей выполнено: {n} из {m}', 'Goals done: {n} of {m}'),
  whereOwn: bi('Выполняется на машине {m}, в её терминале.', 'Done on the machine {m}, in its terminal.'),
  whereTab: bi('Выполняется на машине {m}, в терминале выше на этой странице.', 'Done on the machine {m}, in the terminal above on this page.'),
  whereOwnMany: bi('Выполняется на машинах {m}, в их терминалах.', 'Done on the machines {m}, in their terminals.'),
  whereTabMany: bi('Выполняется на машинах {m}, в терминалах выше на этой странице.', 'Done on the machines {m}, in the terminals above on this page.'),
  toMachines: bi('К машинам', 'To the machines'),
  checks: bi('Что проверим', 'What will be checked'),
  howTitle: bi('Как сдаются эти задания', 'How these tasks are taken'),
  howOwn: [
    bi('Выполняйте задания в терминале своей машины: в лаборатории dtlab или заказанной в облаке. Адреса и команды — в разделе «Ваши машины».', 'Do the tasks in the terminal of your own machine, in the dtlab lab or ordered in a cloud. Addresses and commands are in “Your machines”.'),
    bi('После каждого шага снимайте факты: кнопкой «Забрать из dtlab» или запустив проверочный скрипт и вставив его блок в поле машины.', 'After each step take the facts: with “Take from dtlab”, or run the check script and paste its block into the machine’s box.'),
    bi('Пункты в карточках отмечаются сами. Точка у пункта означает, что данные с машины ещё не пришли. Когда закончите, нажмите «Сдать практику» внизу страницы.', 'The items on the cards tick themselves. A dot next to an item means the machine’s data has not arrived yet. When you are done, press “Submit the practical part” at the bottom of the page.'),
  ],
  howTab: [
    bi('Запустите машины выше и выполняйте задания в их терминалах на этой странице.', 'Start the machines above and do the tasks in their terminals on this page.'),
    bi('Пункты в карточках отмечаются сами, как только машина придёт в нужное состояние. Когда закончите, нажмите «Сдать практику» внизу страницы.', 'The items on the cards tick themselves as soon as a machine reaches the required state. When you are done, press “Submit the practical part” at the bottom of the page.'),
  ],
  privacy: bi('Блок разбирается здесь, в браузере, и никуда не уходит.', 'The block is decoded here, in the browser, and goes nowhere.'),
  code: bi('Одноразовый код этой попытки', 'The one-time code of this attempt'),
  fromLab: bi('Забрать из dtlab', 'Take from dtlab'),
  fromLabBusy: bi('Снимаем факты с машины', 'Taking facts from the machine'),
  fromLabFail: bi('dtlab не смог снять факты: ', 'dtlab could not take the facts: '),
  connect: bi('Подключить лабораторию dtlab', 'Connect the dtlab lab'),
  connectNote: bi('Если dtlab запущен на этом компьютере, браузер спросит разрешение на доступ к устройствам в локальной сети: разрешите его, и у машин появится кнопка «Забрать из dtlab».', 'If dtlab runs on this computer, the browser asks for permission to access devices on the local network: allow it, and the machines get a “Take from dtlab” button.'),
  connectNone: bi('Лаборатория не ответила. Проверьте, что выполнена команда `dtlab up`, и что доступ к локальной сети разрешён в настройках сайта.', 'The lab did not answer. Check that `dtlab up` has run and that local network access is allowed in the site settings.'),
  fromLabFound: bi('Найдена лаборатория dtlab: факты с её машин можно забрать кнопкой у каждой машины, без копирования блока.', 'A dtlab lab is running: take the facts from its machines with the button by each machine, without copying the block.'),
  inLab: bi('Если работаете в лаборатории dtlab', 'If you work in the dtlab lab'),
  labUp: bi('Запустите на своём компьютере машины, которые нужны этому экзамену: `{cmd}`.', 'Start the machines this exam needs on your computer: `{cmd}`.'),
  labRedo: bi('Если лаборатория уже создана с другим набором машин, `dtlab up` откажется её менять. Тогда сначала выполните `dtlab destroy` и подтвердите удаление ответом `y`: эта команда удалит прежние машины вместе с их дисками.', 'If the lab already exists with another set of machines, `dtlab up` refuses to change it. Then run `dtlab destroy` first and confirm with `y`: it deletes the old machines with their disks.'),
  labVm: bi('`{m}` — это машина лаборатории `{vm}` с адресом `{ip}`. Терминал на ней открывает команда `dtlab ssh {vm}`.', '`{m}` is the lab machine `{vm}` at `{ip}`. The command `dtlab ssh {vm}` opens a terminal on it.'),
  local: bi('Машины не обязательно заказывать в облаке: локальная лаборатория dtlab бесплатно запускает виртуальные машины курса на вашем компьютере, а команда `dtlab facts` снимает с них блок для поля экзамена. Как её поставить, рассказано на странице [«Лаборатория на своём компьютере»](#/local-lab).', 'The machines do not have to be ordered in a cloud: the local lab dtlab runs the course’s virtual machines on your computer for free, and the `dtlab facts` command takes the block for the exam’s box from them. How to install it is told on the page [“A lab on your own computer”](#/local-lab).'),
};

function store(key: string): { get(k: string): string; set(k: string, v: string): void } {
  return {
    get(k) {
      try {
        return localStorage.getItem(`dt.real.${key}.${k}`) ?? '';
      } catch {
        return '';
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(`dt.real.${key}.${k}`, v);
      } catch {
        /* private mode: the page still works, it just forgets on reload */
      }
    },
  };
}

function newNonce(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => 'bcdfghjkmnpqrstvwxz23456789'[b % 27]).join('');
}

function codeBox(text: () => string): { el: HTMLElement; refresh(): void } {
  const pre = h('pre.rl-pre');
  const refresh = () => (pre.textContent = text());
  refresh();
  const el = h('div.rl-code', {}, pre, h('button.btn.ghost.small', { type: 'button', onclick: async () => toast(t((await copyText(text())) ? L.copied : L.notCopied)) }, t(bi('Копировать', 'Copy'))));
  return { el, refresh };
}

function scriptBlock(name: string, on: string, note: Bi | null, text: string): HTMLElement {
  return h(
    'div.rl-script',
    {},
    h('p', {}, h('code', {}, name), on ? h('span.muted', {}, ` — ${on}`) : null, note ? h('span', {}, '. ', ...renderInline(t(note))) : null),
    h(
      'div.row',
      {},
      h('button.btn.small', { type: 'button', onclick: async () => toast(t((await copyText(heredoc(name, text))) ? L.copied : L.notCopied)) }, t(L.copy)),
      h('button.btn.ghost.small', { type: 'button', onclick: () => downloadFile(name, text, 'text/x-shellscript') }, t(L.download)),
    ),
    h('details.rl-read', {}, h('summary', {}, t(L.read)), h('pre.rl-pre.rl-long', {}, text)),
  );
}

export interface RealLabView {
  el: HTMLElement;
  facts(): MachinesFacts;
  dispose(): void;
}

/** The machines panel of an exam. `onChange` runs after every accepted block. */
export function mountRealLab(exam: Exam & { real: RealLab }, key: string, onChange: (m: MachinesFacts) => void): RealLabView {
  const lab = exam.real;
  const st = store(`${exam.id}.${key}`);
  let nonce = st.get('nonce');
  if (!nonce) {
    nonce = newNonce();
    st.set('nonce', nonce);
  }
  const addresses: Record<string, string> = {};
  for (const m of lab.machines) addresses[m.id] = store(exam.id).get(`addr.${m.id}`);
  const machines: MachinesFacts = {};
  const boxes: { refresh(): void }[] = [];
  // A running dtlab answers on 127.0.0.1:7788; then every machine gets a
  // one-click button next to the paste box. Without a lab nothing changes.
  const labButtons: { vm(status: LabStatus): void }[] = [];
  const labNote = h('p.small.rl-local', { hidden: true }, t(L.fromLabFound));
  const connectNote = h('p.small.muted', { hidden: true }, t(L.connectNote));
  const connect = h('button.btn.ghost.small', { type: 'button', hidden: true }, t(L.connect)) as HTMLButtonElement;
  const addrInputs = h(
    'div.rl-addrs',
    {},
    ...lab.machines.map((m) => {
      const input = h('input.rl-addr', { type: 'text', value: addresses[m.id], placeholder: '10.0.0.11', spellcheck: 'false', 'aria-label': `${m.id}` }) as HTMLInputElement;
      input.addEventListener('input', () => {
        addresses[m.id] = input.value.trim();
        store(exam.id).set(`addr.${m.id}`, addresses[m.id]);
        boxes.forEach((b) => b.refresh());
      });
      return h('label.rl-addr-row', {}, h('strong', {}, m.id), h('span.muted.small', {}, t(m.role)), input);
    }),
  );
  /** Puts a block into a machine's box and judges it, for providers that collect themselves. */
  const takers = new Map<string, (block: string) => Promise<void>>();
  const perMachine = lab.machines.map((m) => {
    const box = codeBox(() => collectorCommand(m, { nonce, track: lab.track, addresses, collector: lab.collector?.name }));
    boxes.push(box);
    const paste = h('textarea.rl-paste', { spellcheck: 'false', rows: 4, 'aria-label': `${t(L.paste)} ${m.id}`, placeholder: '-----BEGIN TRAINER FACTS-----' }) as HTMLTextAreaElement;
    const status = h('p.small.muted.rl-status', { 'aria-live': 'polite' }, t(L.none));
    const verify = async () => {
      let facts;
      try {
        facts = hostFacts(await decodeHostBlob(paste.value));
      } catch (e) {
        status.textContent = t(L.bad) + (e as Error).message;
        status.className = 'small rl-status err';
        return;
      }
      const problems = hostProblems(facts, { nonce, machine: m.id, track: lab.track });
      if (problems.length) {
        status.textContent = t(L.foreign) + problems.map((p) => t(p)).join('; ');
        status.className = 'small rl-status err';
        return;
      }
      machines[m.id] = facts;
      status.textContent = `${t(L.taken)}: ${facts.hostname}, ${new Date(facts.env.at).toLocaleTimeString()}`;
      status.className = 'small rl-status ok';
      paste.value = '';
      onChange(machines);
    };
    const fromLab = h('button.btn.small', { type: 'button', hidden: true }, t(L.fromLab)) as HTMLButtonElement;
    labButtons.push({
      vm(labStatus) {
        const vm = vmForMachine(m.id, labStatus, m.dtlab);
        if (!vm) return;
        fromLab.hidden = false;
        fromLab.textContent = `${t(L.fromLab)}: ${vm}`;
        fromLab.onclick = async () => {
          fromLab.disabled = true;
          status.textContent = `${t(L.fromLabBusy)} ${vm}…`;
          status.className = 'small muted rl-status';
          const ips = Object.fromEntries(labStatus.vms.map((v) => [v.name, v.ip]));
          const byId = Object.fromEntries(lab.machines.map((x) => [x.id, x.dtlab]));
          const fill = (a: string) => a.replace(/\{([a-z0-9-]+)\}/gi, (_, id: string) => addresses[id]?.trim() || ips[vmForMachine(id, labStatus, byId[id]) ?? ''] || `${id.toUpperCase()}_ADDR`);
          try {
            paste.value = await dtlabSession(labStatus, byId).machine(m.id).collect!({ nonce, machine: m.id, track: lab.track, script: lab.collector?.name ?? COLLECTOR_NAME, args: m.collect.map(fill) });
            await verify();
          } catch (e) {
            status.textContent = t(L.fromLabFail) + (e as Error).message;
            status.className = 'small rl-status err';
          } finally {
            fromLab.disabled = false;
          }
        };
      },
    });
    takers.set(m.id, async (block) => {
      paste.value = block;
      await verify();
    });
    return h('section.rl-machine', {}, h('h3', {}, m.id, ' ', h('span.muted.small', {}, t(m.role))), box.el, paste, h('div.row', {}, h('button.btn.primary.small', { type: 'button', onclick: () => void verify() }, t(L.verify)), fromLab, h('span.small.muted', {}, t(L.privacy))), status);
  });
  // Which lab VM plays which exam machine, and how to get into it: without
  // this a learner in dtlab looks for an `app-01` the lab does not have.
  const inLab = !exam.inTab && lab.dtlabUp
    ? h(
        'div.rl-inlab',
        {},
        h('h3', {}, t(L.inLab)),
        h('p.small', {}, ...renderInline(t(L.labUp).replace('{cmd}', lab.dtlabUp)), ...(lab.dtlabNote ? [' ', ...renderInline(t(lab.dtlabNote))] : []), ' ', ...renderInline(t(L.labRedo))),
        h('ul.small', {}, ...lab.machines.filter((m) => m.dtlab).map((m) => h('li', {}, ...renderInline(t(L.labVm).replaceAll('{m}', m.id).replaceAll('{vm}', m.dtlab ?? '').replace('{ip}', LAB_VM_ADDR[m.dtlab ?? ''] ?? ''))))),
      )
    : null;
  // One machine has nobody to reach: its address box would only puzzle.
  const many = lab.machines.length > 1;
  const el = h(
    'section.rl-lab',
    {},
    h('h2', {}, t(L.machines)),
    h('details.rl-order', { open: true }, h('summary', {}, t(L.order)), h('p', {}, ...renderInline(t(lab.order))), h('p.small.rl-local', {}, ...renderInline(t(L.local))), inLab, labNote, connect, connectNote),
    many ? h('p.small', {}, t(L.addresses)) : null,
    many ? addrInputs : null,
    lab.prepare?.length ? h('div', {}, h('h3', {}, t(L.prepare)), ...lab.prepare.map((s) => scriptBlock(s.name, s.on, s.note, s.text))) : null,
    h('h3', {}, t(L.collector)),
    h('p.small', {}, t(L.collectorNote), ' ', t(L.code), ': ', h('code', {}, nonce), '.'),
    scriptBlock(lab.collector?.name ?? COLLECTOR_NAME, '', null, lab.collector?.text ?? COLLECTOR_TEXT),
    ...perMachine,
  );
  void serverExamSection({ exam, key, nonce, collector: { name: lab.collector?.name ?? COLLECTOR_NAME, text: lab.collector?.text ?? COLLECTOR_TEXT }, take: (m, b) => takers.get(m)?.(b) ?? Promise.resolve() }).then((sec) => {
    if (sec && !exam.inTab) el.querySelector('.rl-order')?.after(sec);
  });
  let alive = true;
  // Exams whose machines run in this tab have nothing to take from a lab.
  const found = (labStatus: LabStatus | null) => {
    if (!alive || !labStatus) return false;
    labNote.hidden = false;
    connect.hidden = connectNote.hidden = true;
    labButtons.forEach((b) => b.vm(labStatus));
    return true;
  };
  if (!exam.inTab) {
    void mayProbeLab().then((may) => {
      if (!alive) return;
      if (may) return void detectLab().then(found);
      // A hosted copy: the probe makes the browser ask for local network
      // access, so it waits for the learner's click instead of greeting
      // every visitor with a permission prompt.
      connect.hidden = connectNote.hidden = false;
      connect.onclick = async () => {
        connect.disabled = true;
        if (!found(await detectLab(undefined, 60000))) {
          connectNote.textContent = '';
          connectNote.append(...renderInline(t(L.connectNone)));
        }
        connect.disabled = false;
      };
    });
  }
  return { el, facts: () => machines, dispose() { alive = false; } };
}

/** The three steps of a real-machine exam, shown once above its tasks. */
export function realHowTo(where: 'own' | 'tab', steps?: Bi[]): HTMLElement {
  return h('section.rl-how', {}, h('h3', {}, t(L.howTitle)), h('ol', {}, ...(steps ?? (where === 'tab' ? L.howTab : L.howOwn)).map((b) => h('li', {}, ...renderInline(t(b))))));
}

/** The state of one goal of a real task when the attempt ended: the result page names what did not hold and why. */
export interface RealGoalNote { id: string; held: boolean; waiting?: boolean; say?: Bi }

export interface RealCardView {
  el: HTMLElement;
  update(m: MachinesFacts): void;
}

/** One real task: its goals with their state; `onScore` gets the best share of goals held so far. */
export function mountRealCard(task: RealTask, opts: { feedback: boolean; onScore: (s: number) => void; onGoals?: (notes: RealGoalNote[]) => void; where?: 'own' | 'tab'; machines?: () => HTMLElement | null; howAbove?: boolean }): RealCardView {
  const list = h('ul.rl-goals');
  // The state of each goal is said in words, not only by the colour of its dot, and a change of
  // the count is announced (review round 23.12.2026, ДОС-2/1).
  const tally = h('p.sr-only.rl-tally', { role: 'status', 'aria-live': 'polite' });
  // Say where the task is done and how its result reaches the page: without
  // this a learner sees goals "waiting for facts" and nothing to press.
  const on = [...new Set((task.goals ?? []).map((g) => g.on).filter((m): m is string => !!m))];
  const where = on.length
    ? h(
        'p.small.rl-where',
        {},
        ...renderInline(t(opts.where === 'tab' ? (on.length > 1 ? L.whereTabMany : L.whereTab) : on.length > 1 ? L.whereOwnMany : L.whereOwn).replace('{m}', on.map((m) => `\`${m}\``).join(', '))),
        opts.machines ? ' ' : null,
        opts.machines ? h('button.btn.ghost.small', { type: 'button', onclick: () => opts.machines?.()?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, '↑ ', t(L.toMachines)) : null,
      )
    : null;
  const held = new Set<string>();
  let best = 0;
  const report = (score: number) => {
    if (score > best) {
      best = score;
      opts.onScore(best);
    }
  };
  const update = (m: MachinesFacts) => {
    if (!task.goals) return;
    const r = judgeReal(task, m);
    for (const g of r.goals) if (g.result?.pass) held.add(g.goal.id);
    clear(list);
    for (const g of r.goals) {
      const ok = held.has(g.goal.id);
      const say = !ok && opts.feedback && g.result?.say ? t(g.result.say) : '';
      list.append(h('li', { class: ok ? 'ok' : g.waiting ? 'wait' : 'err' }, h('span.st-icon', { 'aria-hidden': 'true' }, ok ? '✓' : g.waiting ? '·' : '⨯'), h('span.sr-only', {}, `${t(ok ? L.stOk : g.waiting ? L.stWait : L.stErr)}: `), h('span.rl-goal', {}, ...renderInline(t(g.goal.label)), g.waiting && g.goal.on ? h('span.muted.small', {}, ` (${t(L.waiting)} ${g.goal.on})`) : null, say ? h('span.why', {}, ...renderInline(say)) : null)));
    }
    const line = t(L.heldOf).replace('{n}', String(held.size)).replace('{m}', String(r.goals.length));
    if (tally.textContent !== line) tally.textContent = line;
    report(r.goals.length ? held.size / r.goals.length : 0);
    // The say is copied: a check may build it for the facts it has just seen.
    opts.onGoals?.(r.goals.map((g) => {
      const say = !held.has(g.goal.id) && g.result?.say ? { ru: g.result.say.ru, en: g.result.say.en } : undefined;
      return { id: g.goal.id, held: held.has(g.goal.id), ...(g.waiting ? { waiting: true } : {}), ...(say ? { say } : {}) };
    }));
  };
  let pasteEl: HTMLElement | null = null;
  if (task.paste) {
    const area = h('textarea.rl-paste', { spellcheck: 'false', rows: 5, 'aria-label': t(task.paste.label) }) as HTMLTextAreaElement;
    const st = h('p.small.rl-status', { 'aria-live': 'polite' });
    const check = () => {
      const ok = judgePaste(task, area.value);
      st.textContent = ok ? '✓' : '⨯';
      st.className = `small rl-status ${ok ? 'ok' : 'err'}`;
      if (ok) report(1);
    };
    pasteEl = h('div.rl-paste-task', {}, h('label.small', {}, t(task.paste.label)), area, h('button.btn.small', { type: 'button', onclick: check }, t(L.verify)), st);
  }
  // A paste task takes a command's output, not the facts of a machine. The
  // goals of the other cards are explained once, in "How these tasks are
  // taken" above them (howAbove), or on each card where there is no such block.
  const paste = task.paste && !task.goals?.length;
  const guide = paste || !opts.howAbove ? h('p.task-guide', {}, t(paste
    ? bi('Выполните команду, о которой сказано в задании, скопируйте всё, что она напечатала, вставьте в поле ниже и нажмите «Проверить».', 'Run the command the task names, copy everything it printed, paste it into the box below and press “Verify”.')
    : opts.where === 'tab'
    ? bi('Запустите машины в разделе выше и выполните задание в их терминалах. Проверка получает состояние машин автоматически.', 'Start the machines above and complete the task in their terminals. Machine states are collected automatically.')
    : bi('После выполнения задания запустите проверочный скрипт из раздела «Ваши машины», вставьте полученный блок в поле своей машины и нажмите «Проверить». Можно также нажать «Забрать из dtlab». Точка у пункта означает, что данные ещё не пришли.', 'After completing the task, run the check script from “Your machines”, paste the resulting block into your machine’s field and press “Verify”. You can also press “Take from dtlab”. A dot next to an item means the data has not arrived yet.'))) : null;
  const el = h('div.rl-card', {}, where, guide, task.goals?.length ? h('p.small.rl-checks', {}, t(L.checks)) : null, list, tally, pasteEl);
  if (task.goals) update({});
  return { el, update };
}
