// deep.work-queue — the work queue of a controller as a pigeonhole that
// merges. Changes of the Website fly from the API server as envelopes; the
// informer turns each into the key default/blog; the queue holds a key at
// most once, so a burst of changes made while the worker is busy gives one
// reconcile. A change of the owned Deployment brings the owner's key. A
// reconcile that fails puts the key back with a growing pause (the model
// stretches it to 1 s, 2 s, 4 s; client-go's rate limiter starts at 5 ms). A reconcile that writes status
// on every pass with a fresh value triggers itself without end.

import { s } from '../../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { el, envelope, mover, rect, text, line, type Frame, type Params, type Pt, type Scene } from '../../explainers/kit';

interface S {
  /** The envelope in flight: from the API server to the informer, or the key to the queue. */
  fly: { what: string; from: 'api' | 'inf' | 'queue' | 'worker'; to: 'inf' | 'queue' | 'worker' | 'api' } | null;
  queue: string[];
  /** A key waiting out its pause after an error. */
  retry: { key: string; sec: number } | null;
  working: boolean;
  edits: number;
  calls: number;
  writes: number;
  replicas: number;
  /** The Deployment's replicas. */
  have: number;
  error: boolean;
}

export interface QueueRun { calls: number; writes: number; edits: number; endless: boolean }

/** How many reconcile calls and writes a run makes: the numbers the lesson asks about. */
export function queueRun(p: Params, broken: Set<string>): QueueRun {
  const f = run(p, broken);
  const last = f[f.length - 1].state;
  return { calls: last.calls, writes: last.writes, edits: last.edits, endless: !!f[f.length - 1].stop && broken.has('noisy') };
}

function run(p: Params, broken: Set<string>): Frame<S>[] {
  const burst = Number(p.burst);
  const together = p.timing === 'together';
  const frames: Frame<S>[] = [];
  let st: S = { fly: null, queue: [], retry: null, working: false, edits: 0, calls: 0, writes: 0, replicas: 2, have: 2, error: false };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<S>, stop?: Frame<S>['stop']) => {
    st = { ...st, ...patch };
    frames.push({ id, caption, focus, state: st, stop });
  };
  const KEY = 'default/blog';
  push('start', bi(
    'Website blog просит две копии, и Deployment blog их держит. Очередь работ пуста, рабочий оператора свободен. Сейчас кто-то начнёт менять Website.',
    'Website blog asks for two replicas, and Deployment blog keeps them. The work queue is empty, the operator’s worker is free. Someone is about to start changing the Website.'),
  'queue', {});

  const edit = (i: number) => {
    push(`edit-${i}`, fmt(bi(
      'Правка {i}: в Website blog записали replicas: {r}. API-сервер рассылает подписчикам событие MODIFIED, и конверт летит к информеру оператора.',
      'Edit {i}: replicas: {r} was written into Website blog. The API server sends the MODIFIED event to its watchers, and the envelope flies to the operator’s informer.'), { i, r: 2 + i }),
    'informer', { fly: { what: 'MODIFIED', from: 'api', to: 'inf' }, edits: i, replicas: 2 + i });
    const dup = st.queue.includes(KEY);
    push(`key-${i}`, dup
      ? bi('Информер превращает событие в ключ default/blog, но этот ключ уже лежит в очереди. Очередь хранит ключ один раз, поэтому новая правка ничего не добавляет: её подберёт тот же вызов reconcile.', 'The informer turns the event into the key default/blog, but that key is already in the queue. The queue holds a key once, so the new edit adds nothing: the same reconcile call will pick it up.')
      : bi('Информер обновляет свой кеш и кладёт в очередь только ключ default/blog. Сведения о том, что изменилось, в ключ не попадают, потому что reconcile всё равно прочитает объект целиком.', 'The informer updates its cache and puts only the key default/blog into the queue. What exactly changed does not go into the key: reconcile will read the whole object anyway.'),
    'queue', { fly: { what: KEY, from: 'inf', to: 'queue' }, queue: dup ? st.queue : [...st.queue, KEY] });
  };

  const reconcile = (i: number): boolean => {
    push(`take-${i}`, fmt(bi(
      'Рабочий берёт ключ из очереди и вызывает reconcile. Тот читает Website из кеша, где уже лежит последняя правка с replicas {r}.',
      'The worker takes the key from the queue and calls reconcile. It reads the Website from the cache: the latest edit is already there, replicas: {r}.'), { r: st.replicas }),
    'worker', { fly: { what: KEY, from: 'queue', to: 'worker' }, queue: st.queue.filter((k) => k !== KEY), working: true, calls: st.calls + 1 });
    if (broken.has('fail') && st.calls <= 3) {
      const sec = 2 ** (st.calls - 1);
      push(`fail-${i}`, fmt(bi(
        'Reconcile вернул ошибку, потому что провайдер DNS не отвечает. Ключ возвращается в очередь не сразу, а через {s} с (в модели паузы растянуты), и с каждой новой ошибкой пауза удваивается, чтобы не перегружать сервис, у которого и так сбой.',
        'Reconcile returned an error: the DNS provider does not answer. The key goes back to the queue not at once but after {s} s (the model stretches the pauses), and every new error doubles the pause so as not to hammer a sick service.'), { s: sec }),
      'retry', { fly: null, working: false, error: true, retry: { key: KEY, sec } },
      st.calls === 3 ? { tool: `ERROR\tReconciler error\t{"controller": "website", "Website": {"name":"blog","namespace":"default"}, "error": "dns provider: connection refused"}`, note: bi('Так ошибку видно в журнале оператора на controller-runtime. Ключ не теряется: очередь будет повторять его с растущей паузой, пока reconcile не пройдёт. В controller-runtime первая пауза — пять миллисекунд, а до секунды она дорастает примерно за восемь ошибок подряд.', 'This is how the error shows in the log of a controller-runtime operator. The key is not lost: the queue repeats it with a growing pause until reconcile passes. In controller-runtime the first pause is five milliseconds, and it grows to a second after about eight errors in a row.') } : undefined);
      if (st.calls === 3) return false;
      push(`back-${i}`, fmt(bi('Пауза {s} с прошла, и ключ default/blog снова в очереди.', 'The {s} s pause is over, and the key default/blog is back in the queue.'), { s: sec }), 'queue', { retry: null, queue: [KEY] });
      return reconcile(i + 1);
    }
    const fix = st.have !== st.replicas;
    push(`fix-${i}`, fix
      ? fmt(bi('Reconcile сравнивает желаемое с тем, что есть: Deployment держит {h} копии, а нужно {r}. Он правит Deployment одной записью через API-сервер.', 'Reconcile compares the desired state with what exists: the Deployment keeps {h} replicas, and {r} are needed. It fixes the Deployment with one write through the API server.'), { h: st.have, r: st.replicas })
      : bi('Reconcile сравнивает желаемое с тем, что есть, и разницы не находит. Deployment он не трогает.', 'Reconcile compares the desired state with what exists and finds no difference. It leaves the Deployment alone.'),
    'worker', { fly: fix ? { what: 'update', from: 'worker', to: 'api' } : null, have: st.replicas, writes: st.writes + (fix ? 1 : 0), error: false });
    if (broken.has('noisy')) {
      push(`status-${i}`, bi(
        'Reconcile пишет в status время последней проверки, хотя ничего не изменилось. Это новая запись объекта Website, API-сервер рассылает о ней событие, и ключ default/blog снова попадает в очередь.',
        'Reconcile writes the time of the last check into status, although nothing changed. That is a new write of the Website, the API server sends an event about it, and the key default/blog lands in the queue again.'),
      'queue', { fly: { what: KEY, from: 'inf', to: 'queue' }, queue: [KEY], working: false, writes: st.writes + 1 });
      if (st.calls >= 3) {
        push('hot', bi(
          'Круг замкнулся, ведь каждый проход пишет status, а каждая запись будит оператора. Reconcile вызывается без конца, нагружает API-сервер и etcd, а в журнале оператора одна и та же строка.',
          'The loop is closed: every pass writes status, every write wakes the operator. Reconcile spins without end, loads the API server and etcd, and the operator’s log repeats one line.'),
        'worker', { fly: null }, { tool: 'controller_runtime_reconcile_total{controller="website",result="success"} 5812\n$ kubectl get website blog -o jsonpath={.metadata.resourceVersion}   # grows every second', note: bi('Так горячий цикл видно на метриках оператора: счётчик вызовов растёт, хотя никто ничего не меняет. Исправляют это сравнением: оператор пишет status, только если тот изменился.', 'This is how a hot loop shows in the operator’s metrics: the call counter grows although nobody changes anything. The cure is a comparison: write status only when it changed.') });
        return false;
      }
      return reconcile(i + 1);
    }
    push(`report-${i}`, bi(
      'Reconcile пишет условие Ready, только если оно изменилось, и возвращает успех. Рабочий освобождается.',
      'Reconcile writes the Ready condition only if it changed and returns success. The worker is free again.'),
    'worker', { fly: null, working: false });
    return true;
  };

  if (together) {
    for (let i = 1; i <= burst; i++) edit(i);
    if (p.owned) {
      push('owned', bi(
        'Тем временем кто-то вручную удалил Deployment blog. Обработчик Owns находит в ownerReferences владельца, Website blog, и кладёт его ключ. Ключ уже в очереди, и вызов снова один.',
        'Meanwhile someone deleted Deployment blog by hand. The Owns handler finds the owner in ownerReferences, Website blog, and queues its key. The key is already in the queue, so there is still one call.'),
      'queue', { fly: { what: 'DELETED', from: 'api', to: 'inf' }, have: 0 });
    }
    if (!reconcile(1)) return frames;
  } else {
    for (let i = 1; i <= burst; i++) {
      edit(i);
      if (!reconcile(i)) return frames;
    }
  }
  push('end', fmt(bi(
    'Очередь пуста. Всего было правок {e}, вызовов reconcile {c} и записей {w}. Число копий в Deployment равно {r}, как и просит последняя правка.',
    'The queue is empty. In total: {e} edits, {c} reconcile calls, {w} writes. The Deployment keeps as many replicas as the last edit asks for: {r}.'), { e: st.edits, c: st.calls, w: st.writes, r: st.replicas }),
  'queue', {});
  return frames;
}

const POS = (n: boolean): Record<'api' | 'inf' | 'queue' | 'worker', Pt> => (n
  ? { api: [190, 60], inf: [190, 170], queue: [190, 290], worker: [190, 420] }
  : { api: [90, 120], inf: [280, 120], queue: [480, 120], worker: [680, 120] });

export const queueScene: Scene<S> = {
  id: 'deep.work-queue',
  title: bi('Очередь работ, которая склеивает повторные правки', 'The work queue that merges repeated edits'),
  summary: bi(
    'Слева API-сервер, от него к информеру оператора летят события об изменениях. Информер превращает событие в ключ объекта и кладёт его в очередь, а рабочий берёт ключи по одному и вызывает reconcile. Внизу счётчики: сколько было правок, сколько вызовов reconcile и сколько записей сделал оператор.',
    'On the left is the API server; events about changes fly from it to the operator’s informer. The informer turns an event into the object’s key and puts it into the queue, and a worker takes keys one at a time and calls reconcile. At the bottom are the counters: how many edits there were, how many reconcile calls and how many writes the operator made.'),
  legend: [
    { cls: 'sw-env', text: bi('событие или ключ в пути', 'an event or a key on its way') },
    { cls: 'sw-ok', text: bi('рабочий занят reconcile', 'the worker is busy with reconcile') },
    { cls: 'sw-err', text: bi('ошибка: ключ ждёт повтора', 'an error: the key waits for a retry') },
  ],
  knobs: [
    { id: 'burst', label: bi('Сколько правок Website подряд', 'How many edits of the Website in a row'), kind: 'range', default: 3, min: 1, max: 5, step: 1, group: bi('Что делают люди', 'What people do') },
    { id: 'timing', label: bi('Когда приходят правки', 'When the edits arrive'), kind: 'choice', default: 'together', options: [{ id: 'together', label: bi('пока рабочий занят', 'while the worker is busy') }, { id: 'apart', label: bi('после каждого reconcile', 'after each reconcile') }], group: bi('Что делают люди', 'What people do') },
    { id: 'owned', label: bi('Кто-то удаляет Deployment вручную', 'Someone deletes the Deployment by hand'), kind: 'toggle', default: false, group: bi('Что делают люди', 'What people do') },
  ],
  breakTitle: bi('Сломать', 'Break it'),
  breaks: [
    { id: 'fail', label: bi('Провайдер DNS не отвечает: reconcile возвращает ошибку', 'The DNS provider does not answer: reconcile returns an error') },
    { id: 'noisy', label: bi('Reconcile пишет в status время проверки на каждом проходе', 'Reconcile writes the check time into status on every pass') },
  ],
  asks: [{
    id: 'five',
    prompt: bi('Пять правок Website пришли, пока рабочий был занят. Сколько раз вызовется reconcile?', 'Five edits of the Website arrived while the worker was busy. How many times will reconcile be called?'),
    options: [{ id: '1', text: bi('Один раз', 'Once') }, { id: '5', text: bi('Пять раз, по разу на правку', 'Five times, once per edit') }, { id: '6', text: bi('Шесть: пять правок и проверка в конце', 'Six: five edits and a check at the end') }],
    trigger: (c, p) => c.kind === 'param' && c.id === 'burst' && c.value === 5 && p.timing === 'together',
    resolve: (f) => String(f[f.length - 1].state.calls),
    why: bi('Очередь хранит ключ default/blog один раз. Пять событий дают один ключ, а reconcile читает объект целиком и видит последнюю правку.', 'The queue holds the key default/blog once. Five events give one key, and reconcile reads the whole object and sees the last edit.'),
  }],
  cards: {
    api: { title: 'kube-apiserver', what: bi('Принимает правки Website и рассылает подписчикам события ADDED, MODIFIED и DELETED.', 'Accepts edits of the Website and sends ADDED, MODIFIED and DELETED events to its watchers.'), who: bi('Статический под control plane.', 'A static pod of the control plane.'), see: 'kubectl get websites --watch' },
    informer: { title: bi('Информер', 'Informer'), what: bi('Получает события по подписке, обновляет кеш и через обработчики превращает событие в ключ объекта.', 'Receives events over the watch, updates the cache and, through the handlers, turns an event into the object’s key.'), who: bi('Менеджер controller-runtime.', 'The controller-runtime manager.'), see: 'kubectl get websites -w -o name' },
    queue: { title: bi('Очередь работ', 'Work queue'), what: bi('Хранит ключи «пространство имён/имя», каждый не больше одного раза. Ключ, который сейчас в работе, в очередь не попадёт второй раз до конца reconcile, а придёт снова после.', 'Holds “namespace/name” keys, each at most once. A key being worked on does not enter the queue a second time until reconcile ends; it comes again afterwards.'), who: bi('client-go/util/workqueue внутри controller-runtime.', 'client-go/util/workqueue inside controller-runtime.'), see: 'workqueue_depth{name="website"}' },
    worker: { title: bi('Рабочий и reconcile', 'Worker and reconcile'), what: bi('Берёт ключ, вызывает reconcile и ждёт результата. По умолчанию рабочий один; MaxConcurrentReconciles добавляет ещё, но один ключ никогда не обрабатывают двое сразу.', 'Takes a key, calls reconcile and waits for the result. By default there is one worker; MaxConcurrentReconciles adds more, but two never work on one key at once.'), who: bi('Код автора оператора.', 'The operator author’s code.'), see: 'controller_runtime_reconcile_total{controller="website"}' },
    retry: { title: bi('Повтор с паузой', 'Retry with a pause'), what: bi('Ключ, на котором reconcile вернул ошибку, возвращается через паузу, и каждая следующая ошибка её удваивает. Успех сбрасывает счёт.', 'A key whose reconcile returned an error comes back after a pause, and every next error doubles it. A success resets the count.'), who: bi('Ограничитель скорости очереди.', 'The queue’s rate limiter.'), see: 'controller_runtime_reconcile_errors_total{controller="website"}' },
    counters: { title: bi('Счётчики', 'Counters'), what: bi('Сколько правок пришло, сколько раз вызван reconcile и сколько записей сделал оператор. У хорошего оператора записей не больше, чем изменений.', 'How many edits came, how many times reconcile was called and how many writes the operator made. A good operator writes no more than there are changes.'), who: bi('Метрики controller-runtime.', 'controller-runtime metrics.'), see: 'curl -s localhost:8080/metrics | grep reconcile' },
  },
  size: (n) => (n ? { w: 380, h: 600 } : { w: 780, h: 330 }),
  run: (p, b) => run(p, b),
  draw(g, f, v) {
    const st = f.state;
    const n = v.narrow;
    const P = POS(n);
    const box = (id: string, at: Pt, title: string, sub: string, cls: string) => el(id, queueScene, '', rect(at[0] - 80, at[1] - 34, 160, 68, cls),
      text(at[0], at[1] - 6, title, 'dx-big', 0, 'middle'), text(at[0], at[1] + 14, sub, 'dx-small dx-muted', 0, 'middle'));
    if (!n) for (const [a, b] of [[P.api, P.inf], [P.inf, P.queue], [P.queue, P.worker]] as [Pt, Pt][]) g.append(line([a[0] + 80, a[1]], [b[0] - 80, b[1]], 'wire-thin'));
    else for (const [a, b] of [[P.api, P.inf], [P.inf, P.queue], [P.queue, P.worker]] as [Pt, Pt][]) g.append(line([a[0], a[1] + 34], [b[0], b[1] - 34], 'wire-thin'));
    g.append(box('api', P.api, 'kube-apiserver', `Website blog: replicas ${st.replicas}`, 'box'));
    g.append(box('informer', P.inf, t(bi('Информер', 'Informer')), t(bi('кеш и обработчики', 'cache and handlers')), 'box-proc'));
    const q = el('queue', queueScene, '', rect(P.queue[0] - 80, P.queue[1] - 34, 160, 68, 'box-proc'), text(P.queue[0], P.queue[1] - 16, t(bi('Очередь работ', 'Work queue')), 'dx-small dx-muted', 0, 'middle'));
    for (let i = 0; i < 3; i++) q.append(rect(P.queue[0] - 70 + i * 48, P.queue[1] - 6, 44, 30, st.queue[i] ? 'chip-hit' : 'chip', 4));
    if (st.queue[0]) q.append(text(P.queue[0] - 48, P.queue[1] + 13, 'blog', 'dx-mono dx-small', 0, 'middle'));
    g.append(q);
    g.append(el('worker', queueScene, '', rect(P.worker[0] - 80, P.worker[1] - 34, 160, 68, st.error ? 'box-err' : st.working ? 'box-ok' : 'box'),
      text(P.worker[0], P.worker[1] - 6, t(bi('Рабочий', 'Worker')), 'dx-big', 0, 'middle'),
      text(P.worker[0], P.worker[1] + 14, st.working ? 'Reconcile(default/blog)' : t(bi('свободен', 'free')), 'dx-mono dx-small', 0, 'middle')));
    if (st.retry) {
      const at: Pt = n ? [300, 360] : [480, 200];
      g.append(el('retry', queueScene, 'dx-pop', rect(at[0] - 70, at[1] - 14, 140, 28, 'box-err', 4), text(at[0], at[1] + 4, `blog · ${t(bi('через', 'in'))} ${st.retry.sec} ${t(bi('с', 's'))}`, 'dx-mono dx-small', 0, 'middle')));
    }
    if (st.fly) {
      const from = P[st.fly.from];
      const to = P[st.fly.to];
      const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - (n ? 0 : 50)];
      g.append(mover(mid(from, from), mid(from, to), v, envelope([st.fly.what], st.fly.what === 'DELETED' ? 'kill' : '', 110)));
    }
    const cy = n ? 520 : 270;
    const c = el('counters', queueScene, '', rect(n ? 20 : 120, cy - 22, n ? 340 : 540, 44, 'box', 4));
    const items: [string, number][] = [[t(bi('правок', 'edits')), st.edits], [t(bi('вызовов reconcile', 'reconcile calls')), st.calls], [t(bi('записей', 'writes')), st.writes]];
    items.forEach(([label, num], i) => {
      const x = (n ? 20 : 120) + (n ? 57 : 90) + i * (n ? 113 : 180);
      c.append(text(x, cy - 2, String(num), 'dx-big dx-mono', 0, 'middle'), text(x, cy + 14, label, 'dx-small dx-muted', 0, 'middle'));
    });
    g.append(c);
    void s;
  },
  delta(_a, next, c, _p0, p1) {
    if (c.kind !== 'param') return null;
    const last = next[next.length - 1].state;
    void p1;
    return bi(`Теперь правок: ${last.edits}, вызовов reconcile: ${last.calls}, записей: ${last.writes}.`, `Now edits: ${last.edits}, reconcile calls: ${last.calls}, writes: ${last.writes}.`);
  },
};
