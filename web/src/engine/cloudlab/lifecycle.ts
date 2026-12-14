// A live model of what the CloudNativePG operator does with the database, drawn
// from the cluster itself every two seconds. Top row: the objects the operator
// owns appear as they are created (the Cluster you sent, the Secret with the
// password, the read-write and read-only Services, and one instance per node
// with its role: the primary carries a crown, a replica copies it, an instance
// on a powered-off node is greyed). Below: the operator's lifecycle, where the
// step happening now is highlighted and described in a full sentence. Parts 2,
// 6 and 7 show the same model, so failover and restore read as later steps of
// the same life.

import { clear, h } from '../../core/dom';
import { bi, t, type Bi } from '../../core/i18n';
import type { WorkshopWidget } from '../workshop/types';
import { APP_NS, DB_CLUSTER } from './commands';
import type { StepFacts } from './steps';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

type State = 'wait' | 'now' | 'done';

interface Stage {
  id: string;
  title: Bi;
  /** Said when this step is the one happening now. */
  now: Bi;
  state(f: StepFacts): State;
}

const C = (f: StepFacts): Any => f.p.cluster ?? {};
const db = (f: StepFacts): Any => (C(f).clusters ?? []).find((c: Any) => c.ns === APP_NS && c.name === DB_CLUSTER);
const instances = (f: StepFacts): Any[] => (C(f).pods ?? []).filter((p: Any) => p.ns === APP_NS && p.labels?.['cnpg.io/podRole'] === 'instance' && !p.deleting);
const jobPods = (f: StepFacts, role: string): Any[] => (C(f).pods ?? []).filter((p: Any) => p.ns === APP_NS && p.labels?.['cnpg.io/jobRole'] === role);

export const LIFECYCLE: Stage[] = [
  {
    id: 'object',
    title: bi("Вы отправили объект Cluster", 'You sent the Cluster object'),
    now: bi("API-сервер сохранил ваш объект Cluster, и оператор, который следит за объектами этого вида, сразу его получил.", 'The API server stored your Cluster object, and the operator, which watches objects of this kind, picked it up at once.'),
    state: (f) => (db(f) ? 'done' : 'now'),
  },
  {
    id: 'access',
    title: bi("Оператор создал Secret и сервисы", 'The operator created the Secret and the Services'),
    now: bi("Оператор создал случайный пароль и положил его в объект Secret orders-db-app, а затем создал сервисы orders-db-rw, orders-db-ro и orders-db-r, через которые к базе будут подключаться приложения.", 'The operator generated a random password and put it into the orders-db-app Secret, then created the orders-db-rw, orders-db-ro and orders-db-r Services that apps will connect through.'),
    state: (f) => (!db(f) ? 'wait' : (C(f).appSecrets ?? []).includes(`${DB_CLUSTER}-app`) && (C(f).appServices ?? []).includes(`${DB_CLUSTER}-rw`) ? 'done' : 'now'),
  },
  {
    id: 'primary',
    title: bi("Задание initdb создаёт основной экземпляр", 'An initdb job creates the primary'),
    now: bi("Оператор запустил разовое задание initdb: оно создаёт пустую базу на диске первого экземпляра, и после него оператор запускает под orders-db-1, основной экземпляр.", 'The operator started a one-off initdb job: it creates an empty database on the first instance’s disk, and then the operator starts the orders-db-1 pod, the primary.'),
    state: (f) => {
      if (!db(f)) return 'wait';
      if (instances(f).some((p) => p.phase === 'Running')) return 'done';
      return jobPods(f, 'initdb').length || jobPods(f, 'full-recovery').length || (C(f).appServices ?? []).length ? 'now' : 'wait';
    },
  },
  {
    id: 'replicas',
    title: bi("Задания join клонируют реплики", 'join jobs clone the replicas'),
    now: bi("Для каждой реплики оператор запускает задание join, которое копирует данные основного экземпляра, а когда копирование закончится, запускает под самой реплики. Скедулер ставит реплики на другие узлы.", 'For each replica the operator starts a join job that copies the primary’s data, and once the copy is done, it starts the replica’s own pod. The scheduler puts replicas on other nodes.'),
    state: (f) => {
      const c = db(f);
      if (!c || !instances(f).some((p) => p.phase === 'Running')) return 'wait';
      return c.ready >= (c.instances ?? 3) || f.done.has('db-ready') ? 'done' : 'now';
    },
  },
  {
    id: 'healthy',
    title: bi("Кластер базы работает исправно", 'The database cluster is healthy'),
    now: bi("Все три экземпляра готовы: основной принимает запись, реплики непрерывно копируют его изменения, а оператор продолжает следить за каждым из них.", 'All three instances are ready: the primary takes writes, the replicas keep copying its changes, and the operator keeps watching each of them.'),
    state: (f) => {
      const c = db(f);
      if (!c) return 'wait';
      if (c.phase === 'Cluster in healthy state') return 'done';
      return c.ready >= (c.instances ?? 3) ? 'now' : 'wait';
    },
  },
  {
    id: 'failover',
    title: bi("Переключение на реплику (часть 6)", 'Failover to a replica (part 6)'),
    now: bi("Основной экземпляр перестал отвечать, и оператор повышает одну из реплик до основного, переводит на неё сервис orders-db-rw и записывает имя нового основного экземпляра в поле status.currentPrimary.", 'The primary stopped answering, so the operator promotes a replica, points orders-db-rw at it and records the new primary’s name in the status.currentPrimary field.'),
    state: (f) => (f.done.has('failover') ? 'done' : db(f)?.phase === 'Failing over' ? 'now' : 'wait'),
  },
  {
    id: 'backup',
    title: bi("Резервные копии (часть 7)", 'Backups (part 7)'),
    now: bi("Оператор непрерывно отправляет журнал изменений базы в объектное хранилище и по объекту Backup снимает полную копию.", 'The operator streams the database’s change log to object storage and takes a full copy when a Backup object asks for it.'),
    state: (f) => ((C(f).backups ?? []).some((b: Any) => b.phase === 'completed') || f.done.has('backup-done') ? 'done' : db(f)?.backup ? 'now' : 'wait'),
  },
  {
    id: 'restore',
    title: bi("Восстановление из копии (часть 7)", 'Restore from a backup (part 7)'),
    now: bi("Оператор создаёт базу не пустой, а из полной копии и проигрывает журнал изменений до момента targetTime.", 'The operator builds the database from the full copy instead of starting it empty and replays the change log up to targetTime.'),
    state: (f) => (f.done.has('restored') ? 'done' : db(f)?.recovery ? 'now' : 'wait'),
  },
];

const UI = {
  title: bi("Что делает оператор с базой: живая модель", 'What the operator does with the database: a live model'),
  howto: bi("Как читать модель", 'How to read the model'),
  howtoText: bi("Модель берёт данные из кластера каждые две секунды. В верхнем ряду появляются объекты, которые создаёт оператор: ваш Cluster, Secret с паролем, три сервиса и по одному экземпляру базы на узел. Под каждым сервисом написано, к каким экземплярам он сейчас ведёт. Корона отмечает основной экземпляр, а под репликой видна линия копирования, которая гаснет, когда реплика перестаёт получать изменения. Серым показан экземпляр на выключенном узле. Нажмите на любой объект или шаг, и под моделью появится объяснение с командой, которая покажет этот объект в кластере.", 'The model reads the cluster every two seconds. The top row shows the objects the operator creates as they appear: your Cluster, the Secret with the password, three Services and one database instance per node. Under each Service it says which instances it leads to now. A crown marks the primary, and under a replica a copy line shows that it receives the primary’s changes; the line goes out when it stops. An instance on a powered-off node is grey. Click any object or step, and an explanation appears below the model with a command that shows the object in the cluster.'),
  empty: bi("Объекта Cluster пока нет: модель оживёт после kubectl apply -f db.yaml.", 'There is no Cluster yet: the model comes alive after kubectl apply -f db.yaml.'),
  primary: bi("основной", 'primary'),
  replica: bi("реплика", 'replica'),
  starting: bi("запускается", 'starting'),
  down: bi("узел выключен", 'node off'),
  copies: bi("копирует с {p}", 'copies from {p}'),
  noCopy: bi("копирование остановлено", 'not copying'),
  nobody: bi("пока ни к кому", 'nowhere yet'),
  objects: bi("Объекты оператора", 'The operator’s objects'),
  steps: bi("Жизнь базы", 'The life of the database'),
  close: bi("Закрыть", 'Close'),
};

type Card = { text: Bi; cmd?: string };

const CARDS: Record<string, Card> = {
  cluster: { text: bi("Объект Cluster — это описание базы, которое вы отправили: сколько экземпляров, какой диск и куда сохранять копии. Оператор читает его и записывает в него же статус: сколько экземпляров готово и какой из них основной.", 'The Cluster object is the description of the database you sent: how many instances, which disk and where to keep backups. The operator reads it and writes its status into the same object: how many instances are ready and which one is the primary.'), cmd: `kubectl get cluster -n ${APP_NS}` },
  secret: { text: bi("Secret orders-db-app хранит имя пользователя, пароль и готовую строку подключения в ключе uri. Пароль придумал сам оператор, и приложение DuckEats берёт его отсюда, поэтому человеку не нужно его знать.", 'The orders-db-app Secret holds the user name, the password and a ready connection string under the key uri. The operator made the password up itself, and DuckEats reads it from here, so no person needs to know it.'), cmd: `kubectl get secret ${DB_CLUSTER}-app -n ${APP_NS}` },
  rw: { text: bi("Сервис orders-db-rw всегда ведёт к основному экземпляру, поэтому через него пишут. Когда основной экземпляр меняется, оператор переводит сервис на новый, и приложение продолжает писать по тому же имени.", 'The orders-db-rw Service always leads to the primary, so writes go through it. When the primary changes, the operator moves the Service to the new one, and the app keeps writing to the same name.'), cmd: `kubectl describe service ${DB_CLUSTER}-rw -n ${APP_NS}` },
  ro: { text: bi("Сервис orders-db-ro ведёт только к репликам. Через него читают отчёты и аналитику, чтобы не нагружать основной экземпляр.", 'The orders-db-ro Service leads only to the replicas. Reports and analytics read through it so as not to load the primary.'), cmd: `kubectl describe service ${DB_CLUSTER}-ro -n ${APP_NS}` },
  r: { text: bi("Сервис orders-db-r ведёт ко всем экземплярам сразу, к основному и к репликам. Он нужен приложению, которому всё равно, с какого экземпляра читать.", 'The orders-db-r Service leads to every instance, the primary and the replicas. It suits an app that does not mind which instance it reads from.'), cmd: `kubectl describe service ${DB_CLUSTER}-r -n ${APP_NS}` },
};

const DB_CARD = {
  primary: bi("Под {name} на узле {node} — основной экземпляр. Он принимает запись и отправляет журнал изменений репликам.", 'The {name} pod on {node} is the primary. It takes the writes and sends its change log to the replicas.'),
  replica: bi("Под {name} на узле {node} — реплика. Она получает журнал изменений с основного экземпляра {p} и применяет его у себя, поэтому отстаёт от него на доли секунды. Если основной экземпляр пропадёт, оператор сделает основной одну из реплик.", 'The {name} pod on {node} is a replica. It receives the change log from the primary {p} and applies it, so it is a fraction of a second behind. If the primary goes away, the operator makes one of the replicas the primary.'),
  starting: bi("Под {name} ещё запускается: сначала задание копирует на его диск данные, потом стартует сама база.", 'The {name} pod is still starting: a job first copies the data to its disk, then the database itself starts.'),
  down: bi("Узел {node} выключен, поэтому экземпляр {name} не отвечает. Его диск остался на узле, и когда узел вернётся, экземпляр догонит остальных по журналу изменений.", 'Node {node} is off, so the {name} instance does not answer. Its disk stayed on the node, and when the node comes back the instance catches up from the change log.'),
};

const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

export function lifecycle(): WorkshopWidget {
  return {
    widget(ctx) {
      const objects = h('div.ws-lc-objects', { 'aria-label': t(UI.objects) });
      const steps = h('ol.ws-lc-steps', { 'aria-label': t(UI.steps) });
      const now = h('p.ws-lc-now', { 'aria-live': 'polite' }, t(UI.empty));
      const card = h('div.ws-lc-card', { hidden: true, role: 'region' });
      const box = h('figure.ws-lifecycle', { 'data-widget': 'lifecycle' },
        h('figcaption.ws-an-title', {}, t(UI.title)),
        h('div.howto.ws-howto', {}, h('p.howto-tag', {}, t(UI.howto)), h('p', {}, t(UI.howtoText))),
        objects, now, steps, card);
      // The open explanation survives the redraw every two seconds.
      let selected: string | null = null;
      let last: StepFacts | null = null;
      const select = (id: string) => {
        selected = selected === id ? null : id;
        if (last) draw(last);
      };
      const button = (id: string, cls: string, attrs: Record<string, string | undefined>, ...kids: (Node | string | null)[]) => {
        const b = h(`button.${cls}`, { type: 'button', 'aria-pressed': selected === id ? 'true' : 'false', ...attrs }, ...kids) as HTMLButtonElement;
        b.addEventListener('click', () => select(id));
        return b;
      };
      const showCard = (c: Card | null) => {
        clear(card);
        card.hidden = !c;
        if (!c) return;
        const close = h('button.btn.small.ghost.ws-lc-close', { type: 'button', 'aria-label': t(UI.close), title: t(UI.close) }, '×') as HTMLButtonElement;
        close.addEventListener('click', () => select(selected ?? ''));
        card.append(close, h('p', {}, t(c.text)));
        if (c.cmd) {
          const cmd = c.cmd;
          const go = h('button.btn.small.ws-lc-type', { type: 'button' }, `${ctx.typeLabel}: `, h('code', {}, cmd)) as HTMLButtonElement;
          go.addEventListener('click', () => ctx.type(cmd));
          card.append(go);
        }
      };
      function draw(f: StepFacts) {
        last = f;
        clear(objects);
        const c = db(f);
        const svc: string[] = C(f).appServices ?? [];
        const failed: string[] = C(f).failedNodes ?? [];
        const pods = instances(f).sort((a, b) => a.name.localeCompare(b.name));
        const isPrimary = (p: Any) => p.labels?.['cnpg.io/instanceRole'] === 'primary' || p.name === c?.primary;
        const live = (p: Any) => p.phase === 'Running' && !failed.includes(p.node);
        const primaryName: string = c?.primary ?? pods.find(isPrimary)?.name ?? '';
        const to = (names: string[]) => (names.length ? `→ ${names.join(', ')}` : t(UI.nobody));
        const thing = (id: string, icon: string, label: string, on: boolean, extra?: string) =>
          button(id, 'ws-lc-obj', { 'data-on': on ? '1' : '0' }, h('span.ws-lc-icon', { 'aria-hidden': 'true' }, icon), h('span', {}, label), extra ? h('small', {}, extra) : null);
        const has = (name: string) => svc.includes(`${DB_CLUSTER}-${name}`);
        objects.append(
          thing('cluster', '▣', `Cluster ${DB_CLUSTER}`, !!c, c ? `${c.ready}/${c.instances ?? 3}` : undefined),
          thing('secret', '🔑', `Secret ${DB_CLUSTER}-app`, (C(f).appSecrets ?? []).includes(`${DB_CLUSTER}-app`)),
          thing('rw', '⇄', `Service ${DB_CLUSTER}-rw`, has('rw'), has('rw') ? to(pods.filter((p) => live(p) && isPrimary(p)).map((p) => p.name)) : undefined),
          thing('ro', '⇉', `Service ${DB_CLUSTER}-ro`, has('ro'), has('ro') ? to(pods.filter((p) => live(p) && !isPrimary(p)).map((p) => p.name)) : undefined),
          thing('r', '⇶', `Service ${DB_CLUSTER}-r`, has('r'), has('r') ? to(pods.filter(live).map((p) => p.name)) : undefined),
        );
        let cardNow: Card | null = selected && CARDS[selected] ? CARDS[selected] : null;
        for (const p of pods) {
          const prim = isPrimary(p);
          const off = failed.includes(p.node);
          const state = off ? 'down' : p.phase !== 'Running' ? 'starting' : prim ? 'primary' : 'replica';
          const role = UI[state];
          const copying = state === 'replica' && !!primaryName && pods.some((q) => q.name === primaryName && live(q));
          const id = `db:${p.name}`;
          objects.append(button(id, 'ws-lc-db', { 'data-primary': prim ? '1' : undefined, 'data-off': off ? '1' : undefined },
            h('span.ws-lc-icon', { 'aria-hidden': 'true' }, prim ? '♛' : '◎'), h('b', {}, p.name), h('small', {}, `${p.node || '—'} · ${t(role)}`),
            prim ? null : h('small.ws-lc-repl', { 'data-on': copying ? '1' : '0' }, copying ? `⟵ ${fill(t(UI.copies), { p: primaryName })}` : t(UI.noCopy))));
          if (selected === id) cardNow = { text: bi(fill(DB_CARD[state].ru, { name: p.name, node: p.node || '—', p: primaryName }), fill(DB_CARD[state].en, { name: p.name, node: p.node || '—', p: primaryName })), cmd: `kubectl describe pod ${p.name} -n ${APP_NS}` };
        }
        clear(steps);
        let current: Stage | null = null;
        for (const s of LIFECYCLE) {
          const st = s.state(f);
          if (st === 'now' && !current) current = s;
          const id = `step:${s.id}`;
          const li = h('li', { 'data-state': st, 'aria-current': current === s ? 'step' : undefined },
            button(id, 'ws-lc-step', {}, h('span.ws-lc-tick', { 'aria-hidden': 'true' }, st === 'done' ? '✓' : st === 'now' ? '●' : ''), t(s.title)));
          steps.append(li);
          if (selected === id) cardNow = { text: s.now };
        }
        now.textContent = c ? t((current ?? LIFECYCLE[4]).now) : t(UI.empty);
        showCard(cardNow);
      }
      ctx.subscribe((f) => draw(f as StepFacts));
      return box;
    },
  };
}
