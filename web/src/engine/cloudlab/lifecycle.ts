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
    now: bi("Оператор создал случайный пароль и положил его в объект Secret orders-db-app, а затем создал сервисы orders-db-rw и orders-db-ro, через которые к базе будут подключаться приложения.", 'The operator generated a random password and put it into the orders-db-app Secret, then created the orders-db-rw and orders-db-ro Services that apps will connect through.'),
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
  howtoText: bi("Модель берёт данные из кластера каждые две секунды. В верхнем ряду появляются объекты, которые создаёт оператор: ваш Cluster, Secret с паролем, сервисы и по одному экземпляру базы на узел. Корона отмечает основной экземпляр, серым показан экземпляр на выключенном узле. Ниже перечислены шаги жизни базы: тот, что идёт сейчас, подсвечен и описан полным предложением, выполненные отмечены галочкой.", 'The model reads the cluster every two seconds. The top row shows the objects the operator creates as they appear: your Cluster, the Secret with the password, the Services and one database instance per node. A crown marks the primary; an instance on a powered-off node is grey. Below are the steps of the database’s life: the one happening now is highlighted and described in a full sentence, and finished ones have a tick.'),
  empty: bi("Объекта Cluster пока нет: модель оживёт после kubectl apply -f db.yaml.", 'There is no Cluster yet: the model comes alive after kubectl apply -f db.yaml.'),
  primary: bi("основной", 'primary'),
  replica: bi("реплика", 'replica'),
  starting: bi("запускается", 'starting'),
  down: bi("узел выключен", 'node off'),
  objects: bi("Объекты оператора", 'The operator’s objects'),
  steps: bi("Жизнь базы", 'The life of the database'),
};

export function lifecycle(): WorkshopWidget {
  return {
    widget(ctx) {
      const objects = h('div.ws-lc-objects', { 'aria-label': t(UI.objects) });
      const steps = h('ol.ws-lc-steps', { 'aria-label': t(UI.steps) });
      const now = h('p.ws-lc-now', { 'aria-live': 'polite' }, t(UI.empty));
      const box = h('figure.ws-lifecycle', { 'data-widget': 'lifecycle' },
        h('figcaption.ws-an-title', {}, t(UI.title)),
        h('div.howto.ws-howto', {}, h('p.howto-tag', {}, t(UI.howto)), h('p', {}, t(UI.howtoText))),
        objects, now, steps);
      const draw = (f: StepFacts) => {
        clear(objects);
        const c = db(f);
        const thing = (icon: string, label: string, on: boolean, extra?: string) => h('span.ws-lc-obj', { 'data-on': on ? '1' : '0' }, h('span.ws-lc-icon', { 'aria-hidden': 'true' }, icon), h('span', {}, label), extra ? h('small', {}, extra) : null);
        objects.append(
          thing('▣', `Cluster ${DB_CLUSTER}`, !!c, c ? `${c.ready}/${c.instances ?? 3}` : undefined),
          thing('🔑', `Secret ${DB_CLUSTER}-app`, (C(f).appSecrets ?? []).includes(`${DB_CLUSTER}-app`)),
          thing('⇄', `Service ${DB_CLUSTER}-rw`, (C(f).appServices ?? []).includes(`${DB_CLUSTER}-rw`), c?.primary ? `→ ${c.primary}` : undefined),
          thing('⇉', `Service ${DB_CLUSTER}-ro`, (C(f).appServices ?? []).includes(`${DB_CLUSTER}-ro`)),
        );
        const failed: string[] = C(f).failedNodes ?? [];
        for (const p of instances(f).sort((a, b) => a.name.localeCompare(b.name))) {
          const isPrimary = p.labels?.['cnpg.io/instanceRole'] === 'primary' || p.name === c?.primary;
          const off = failed.includes(p.node);
          const role = off ? UI.down : p.phase !== 'Running' ? UI.starting : isPrimary ? UI.primary : UI.replica;
          objects.append(h('span.ws-lc-db', { 'data-primary': isPrimary ? '1' : undefined, 'data-off': off ? '1' : undefined },
            h('span.ws-lc-icon', { 'aria-hidden': 'true' }, isPrimary ? '♛' : '◎'), h('b', {}, p.name), h('small', {}, `${p.node || '—'} · ${t(role)}`)));
        }
        clear(steps);
        let current: Stage | null = null;
        for (const s of LIFECYCLE) {
          const st = s.state(f);
          if (st === 'now' && !current) current = s;
          steps.append(h('li', { 'data-state': st, 'aria-current': current === s ? 'step' : undefined }, h('span.ws-lc-tick', { 'aria-hidden': 'true' }, st === 'done' ? '✓' : st === 'now' ? '●' : ''), t(s.title)));
        }
        now.textContent = c ? t((current ?? LIFECYCLE[4]).now) : t(UI.empty);
      };
      ctx.subscribe((f) => draw(f as StepFacts));
      return box;
    },
  };
}
