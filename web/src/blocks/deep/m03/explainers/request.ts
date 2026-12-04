// deep.request-desk — the path of one request through kube-apiserver, drawn as
// a reception desk with windows. kubectl hands in a form (an envelope); the
// first window checks who sent it and whether it is allowed (details are in
// module 7), the second fills in the defaults, the third checks the form
// against the schema, and only then the form is filed in etcd and a copy goes
// back with a resourceVersion. The API server then sends the event to everyone
// watching Deployments; kube-controller-manager sits by the API server, never
// by etcd. A read
// skips the middle windows; --dry-run=server passes every window but files
// nothing. Breaks give the real 403 and 422 messages of kube.wasm 1.37.

import { s } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import { el, envelope, line, mover, path as pathEl, rect, text, wrap, type Frame, type Params, type Pt, type Scene } from '../../explainers/kit';

export type Verb = 'create' | 'get' | 'dry';
type Station = 'kubectl' | 'gate' | 'defaults' | 'validate' | 'etcd' | 'watch';
const STATIONS: Station[] = ['kubectl', 'gate', 'defaults', 'validate', 'etcd', 'watch'];

interface S {
  env: { from?: Station | 'api'; to: Station; lines: string[]; cls: '' | 'kill' | 'ok' } | null;
  /** Stations the request has passed. */
  passed: Station[];
  failed: Station | null;
  stored: boolean;
  rv: string | null;
  out: string | null;
  notified: boolean;
}

/** The real messages of kube.wasm 1.37 for the two faults. */
export const MSG = {
  invalid: 'error: failed to create deployment: Deployment.apps "shop" is invalid: spec.replicas: Invalid value: -1: must be greater than or equal to 0',
  forbidden: (verb: string) => `Error from server (Forbidden): deployments.apps "shop" is forbidden: User "developer" cannot ${verb} resource "deployments" in API group "apps" in the namespace "default"`,
  forbiddenCreate: 'Error from server (Forbidden): deployments.apps is forbidden: User "developer" cannot create resource "deployments" in API group "apps" in the namespace "default"',
};

const cmdOf = (verb: Verb, bad: boolean) => verb === 'get'
  ? 'kubectl get deployment shop -o yaml'
  : `kubectl create deployment shop --image=trainer/web:1.0 --replicas=${bad ? -1 : 3}${verb === 'dry' ? ' --dry-run=server -o yaml' : ''}`;

/** Which windows a request passes, in order. A read skips defaults and validation. */
export function pathOf(verb: Verb): Station[] {
  return verb === 'get' ? ['kubectl', 'gate', 'etcd'] : verb === 'dry' ? ['kubectl', 'gate', 'defaults', 'validate'] : ['kubectl', 'gate', 'defaults', 'validate', 'etcd', 'watch'];
}

function run(p: Params, broken: Set<string>): Frame<S>[] {
  const verb = p.verb as Verb;
  const bad = broken.has('invalid') && verb !== 'get';
  const frames: Frame<S>[] = [];
  const base: S = { env: null, passed: [], failed: null, stored: false, rv: null, out: null, notified: false };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<S>, stop?: Frame<S>['stop']) => {
    const prev = frames.length ? frames[frames.length - 1].state : base;
    frames.push({ id, caption, focus, state: { ...prev, ...patch }, stop });
  };
  const form = verb === 'get' ? ['GET deployments/shop'] : [verb === 'dry' ? 'POST ?dryRun=All' : 'POST deployments', 'name: shop', `replicas: ${bad ? -1 : 3}`];
  const filled = [...form, t(bi('+ значения по умолчанию', '+ default values'))];

  push('send', verb === 'get'
    ? bi('Вы просите показать Deployment shop. kubectl превращает команду в запрос HTTP GET и относит его к окну приёма, то есть к kube-apiserver. Других путей в кластер у kubectl нет.',
      'You ask to see the Deployment shop. kubectl turns the command into an HTTP GET request and takes it to the reception desk, kube-apiserver. kubectl has no other way into the cluster.')
    : bi('Вы создаёте Deployment shop. kubectl заполняет бланк, то есть превращает команду в объект JSON, и отправляет его запросом HTTP POST к kube-apiserver. Других путей в кластер у kubectl нет.',
      'You create the Deployment shop. kubectl fills in a form, turning the command into a JSON object, and sends it to kube-apiserver as an HTTP POST request. kubectl has no other way into the cluster.'),
  'kubectl', { env: { to: 'kubectl', lines: form, cls: '' }, passed: ['kubectl'] });

  if (broken.has('forbidden')) {
    push('gate', bi('Первое окно выясняет, кто прислал запрос и разрешено ли ему это действие. Пользователю developer не выданы права на Deployment, и запрос дальше не идёт: сервер отвечает кодом 403.',
      'The first window finds out who sent the request and whether the sender may do this. The user developer has no rights on Deployments, so the request goes no further: the server answers 403.'),
    'gate', { env: { from: 'kubectl', to: 'gate', lines: form, cls: 'kill' }, failed: 'gate' },
    { tool: verb === 'get' ? MSG.forbidden('get') : MSG.forbiddenCreate,
      note: bi('Так выглядит отказ в правах на настоящем кластере. Запрос остановился у первого окна, до значений по умолчанию, проверки схемы и etcd. Как выдают права, разбирает седьмой модуль.',
        'This is how a permission refusal looks on a real cluster. The request stopped at the first window, before defaults, schema checks and etcd. Module 7 covers how rights are granted.') });
    return frames;
  }
  push('gate', bi('Первое окно выясняет, кто прислал запрос и разрешено ли ему это действие в пространстве имён default. Как устроены учётные записи и права, разбирает седьмой модуль. Здесь важно одно: запрос, у отправителя которого нет прав, дальше первого окна не идёт.',
    'The first window finds out who sent the request and whether the sender may do this in the default namespace. Module 7 covers accounts and rights. What matters here: a request without rights goes no further.'),
  'gate', { env: { from: 'kubectl', to: 'gate', lines: form, cls: '' }, passed: ['kubectl', 'gate'] });

  if (verb === 'get') {
    push('read', bi('Чтение не меняет кластер, поэтому окна значений по умолчанию и проверки схемы запрос проходит мимо. Сервер читает объект из etcd по ключу /registry/deployments/default/shop или из своей копии в памяти.',
      'A read changes nothing, so the request skips the windows for defaults and schema checks. The server reads the object from etcd under the key /registry/deployments/default/shop, or from its own copy in memory.'),
    'etcd', { env: { from: 'gate', to: 'etcd', lines: form, cls: '' }, passed: ['kubectl', 'gate', 'etcd'] });
    push('reply', bi('Сервер возвращает объект таким, каким он лежит в etcd: со всеми значениями по умолчанию, с uid и с resourceVersion, номером последней записи. kubectl печатает его в YAML. Ревизия etcd от чтения не выросла.',
      'The server returns the object as it is stored in etcd: with every default, with its uid and its resourceVersion, the number of its last write. kubectl prints it as YAML. Reading did not raise the etcd revision.'),
    'out', { env: { from: 'etcd', to: 'kubectl', lines: ['200 OK', 'resourceVersion: "412"'], cls: 'ok' }, out: 'resourceVersion: "412"', rv: '412' });
    return frames;
  }

  push('defaults', bi('Второе окно дополняет бланк. Всё, чего вы не указали, сервер заполняет значениями по умолчанию: у Deployment появляется стратегия RollingUpdate, у шаблона пода restartPolicy Always и schedulerName default-scheduler. Здесь же работают правила кластера, которые дописывают объект.',
    'The second window completes the form. Whatever you left out, the server fills in with defaults: the Deployment gets the RollingUpdate strategy, and the pod template gets restartPolicy Always and schedulerName default-scheduler. Cluster rules that add to the object run here as well.'),
  'defaults', { env: { from: 'gate', to: 'defaults', lines: filled, cls: '' }, passed: ['kubectl', 'gate', 'defaults'] });

  if (bad) {
    push('validate', bi('Третье окно сверяет бланк со схемой Deployment. Число реплик -1 схема не допускает, и сервер отвечает кодом 422 с именем поля и причиной. В etcd ничего не записано, ревизия не выросла.',
      'The third window checks the form against the Deployment schema. The schema does not allow -1 replicas, and the server answers 422 with the field name and the reason. Nothing was written to etcd, and the revision did not grow.'),
    'validate', { env: { from: 'defaults', to: 'validate', lines: filled, cls: 'kill' }, failed: 'validate' },
    { tool: `$ ${cmdOf(verb, true)}\n${MSG.invalid}`,
      note: bi('Это настоящий ответ kube-apiserver 1.37 во вкладке. Проверка стоит до записи, поэтому неправильный объект в кластер не попадает, и чинить приходится бланк, а не кластер.',
        'This is the real answer of kube-apiserver 1.37 in the tab. The check comes before the write, so an invalid object never enters the cluster: you fix the form, not the cluster.') });
    return frames;
  }
  push('validate', bi('Третье окно сверяет бланк со схемой Deployment: число реплик не меньше нуля, имя годится для адреса, селектор совпадает с метками шаблона. После схемы бланк смотрят проверяющие правила кластера: они могут отказать, но объект уже не меняют.',
    'The third window checks the form against the Deployment schema: replicas are not negative, the name fits into an address, the selector matches the template labels. After the schema, the cluster’s validating rules look at the form: they may refuse it, but they no longer change the object.'),
  'validate', { env: { from: 'defaults', to: 'validate', lines: filled, cls: '' }, passed: ['kubectl', 'gate', 'defaults', 'validate'] });

  if (verb === 'dry') {
    push('dry', bi('С флагом --dry-run=server бланк прошёл все окна, но в etcd его не кладут. Сервер возвращает объект со всеми значениями по умолчанию, и вы видите, каким он стал бы. Ревизия etcd не изменилась.',
      'With --dry-run=server the form passed every window, but it is not filed in etcd. The server returns the object with every default filled in, so you see what it would become. The etcd revision did not change.'),
    'out', { env: { from: 'validate', to: 'kubectl', lines: ['200 OK', 'dryRun: All'], cls: 'ok' }, out: t(bi('объект с умолчаниями, в etcd ничего', 'object with defaults, nothing in etcd')) });
    return frames;
  }

  push('store', bi('Бланк прошёл все окна, и только теперь сервер записывает объект в etcd по ключу /registry/deployments/default/shop. etcd выдаёт записи номер ревизии 413, и он становится resourceVersion объекта.',
    'The form has passed every window, and only now does the server write the object to etcd under /registry/deployments/default/shop. etcd gives the write revision 413, and it becomes the object’s resourceVersion.'),
  'etcd', { env: { from: 'validate', to: 'etcd', lines: filled, cls: '' }, passed: ['kubectl', 'gate', 'defaults', 'validate', 'etcd'], stored: true, rv: '413' });
  push('reply', bi('Сервер отвечает кодом 201 Created и возвращает сохранённый объект с uid и resourceVersion 413. kubectl печатает короткую строку deployment.apps/shop created. Подов ещё нет, потому что их пока никто не создавал.',
    'The server answers 201 Created and returns the stored object with its uid and resourceVersion 413. kubectl prints the short line deployment.apps/shop created. There are no pods yet: nobody has created them.'),
  'out', { env: { from: 'etcd', to: 'kubectl', lines: ['201 Created', 'resourceVersion: "413"'], cls: 'ok' }, out: 'deployment.apps/shop created' });
  push('watch', bi('Запрос закончен, а работа только начинается. API-сервер разослал событие ADDED всем, кто подписан на изменения Deployment, и среди них kube-controller-manager. Контроллер сам держит открытым watch на API-сервере, в etcd он не ходит. Дальше он создаст набор реплик.',
    'The request is over, and the work is only starting. The API server sent an ADDED event to everyone watching Deployments, kube-controller-manager among them. The controller keeps its own watch open on the API server and never goes to etcd. Next it will create a ReplicaSet.'),
  'watch', { env: { from: 'api', to: 'watch', lines: ['ADDED shop', 'resourceVersion: "413"'], cls: 'ok' }, passed: STATIONS, notified: true });
  return frames;
}

const pos = (st: Station, n: boolean): Pt => n
  ? ({ kubectl: [250, 60], gate: [250, 165], defaults: [250, 260], validate: [250, 355], etcd: [250, 460], watch: [250, 560] } as Record<Station, Pt>)[st]
  : ({ kubectl: [80, 190], gate: [250, 190], defaults: [385, 190], validate: [520, 190], etcd: [690, 190], watch: [385, 330] } as Record<Station, Pt>)[st];
/** Where kube-apiserver sends watch events from: the edge of its frame. */
const apiOut = (n: boolean): Pt => (n ? [85, 400] : [385, 255]);
/** Where the envelope stands next to a station: above it on a wide screen (the watch event: on its wire), to its left on a phone. */
const envAt = (st: Station | 'api', n: boolean): Pt => {
  if (st === 'api') return apiOut(n);
  const [x, y] = pos(st, n);
  // The watch event waits on its wire, between the API server's frame and kube-controller-manager, so it is not read as coming from etcd.
  return n ? [85, y] : st === 'watch' ? [x - 100, y - 55] : [x, 80];
};

const LABEL: Record<Station, Bi> = {
  kubectl: bi('kubectl', 'kubectl'),
  gate: bi('кто вы и что вам можно', 'who you are and what you may do'),
  defaults: bi('значения по умолчанию', 'defaults'),
  validate: bi('проверка схемы и правил кластера', 'schema and cluster-rule checks'),
  etcd: bi('etcd', 'etcd'),
  watch: bi('kube-controller-manager', 'kube-controller-manager'),
};
const NUM: Partial<Record<Station, string>> = { gate: '1', defaults: '2', validate: '3' };

export const requestScene: Scene<S> = {
  id: 'deep.request-desk',
  title: bi('Окно приёма, или путь запроса через kube-apiserver', 'The reception window: a request’s path through kube-apiserver'),
  summary: bi(
    'Слева kubectl, посередине kube-apiserver с тремя окнами приёма, справа etcd, где хранятся объекты. Под kube-apiserver стоит kube-controller-manager: он узнаёт об изменениях от API-сервера, а в etcd не ходит. Запрос изображён конвертом-бланком: жёлтым, пока он в пути, зелёным для ответа и красным для отказа.',
    'On the left is kubectl, in the middle kube-apiserver with three reception windows, on the right etcd, where objects are stored. Below kube-apiserver stands kube-controller-manager: it learns about changes from the API server and never goes to etcd. The request is a form in an envelope: yellow on its way, green for an answer and red for a refusal.'),
  legend: [
    { cls: 'sw-env', text: bi('запрос в пути', 'a request on its way') },
    { cls: 'sw-ok', text: bi('ответ сервера или событие watch', 'a server answer or a watch event') },
    { cls: 'sw-kill', text: bi('отказ: запрос дальше не идёт', 'a refusal: the request goes no further') },
  ],
  knobs: [
    { id: 'verb', label: bi('Какую команду выполнить', 'Which command to run'), kind: 'choice', default: 'create', options: [
      { id: 'create', label: bi('создать Deployment', 'create a Deployment') },
      { id: 'get', label: bi('прочитать Deployment', 'read a Deployment') },
      { id: 'dry', label: bi('создать с --dry-run=server', 'create with --dry-run=server') }] },
  ],
  breaks: [
    { id: 'invalid', label: bi('Отправить replicas: -1 (ошибка схемы, код 422)', 'Send replicas: -1 (a schema error, code 422)') },
    { id: 'forbidden', label: bi('Отправить от пользователя без прав (код 403)', 'Send as a user without rights (code 403)') },
  ],
  asks: [
    {
      id: 'dry-etcd',
      prompt: bi('Вы добавили флаг `--dry-run=server`. Появится ли Deployment shop в etcd?', 'You added `--dry-run=server`. Will the Deployment shop appear in etcd?'),
      options: [
        { id: 'yes', text: bi('Появится, раз бланк прошёл все проверки', 'Yes: the form passed every check, so it is written') },
        { id: 'no', text: bi('Не появится, потому что сервер проверит бланк и вернёт его, ничего не записав', 'No: the server checks the form and returns it without writing anything') },
      ],
      trigger: (c) => c.kind === 'param' && c.id === 'verb' && c.value === 'dry',
      resolve: (f) => (f.some((x) => x.state.stored) ? 'yes' : 'no'),
      why: bi('С этим флагом сервер проводит бланк через все окна, включая значения по умолчанию и проверку схемы, но шаг записи в etcd пропускает. Так проверяют манифест, ничего не меняя в кластере.', 'With this flag the server takes the form through every window, defaults and schema check included, but skips the write to etcd. This is how you check a manifest without changing the cluster.'),
    },
    {
      id: 'invalid-where',
      prompt: bi('В бланке `replicas: -1`. У какого окна остановится запрос?', 'The form says `replicas: -1`. At which window will the request stop?'),
      options: [
        { id: 'gate', text: bi('У первого окна, где проверяют права', 'At the first, which checks who you are and what you may do') },
        { id: 'validate', text: bi('У третьего окна, где проверяют схему', 'At the third, which checks the schema') },
        { id: 'etcd', text: bi('Дойдёт до etcd, и ошибку покажет контроллер', 'It reaches etcd, and the controller reports the error') },
      ],
      trigger: (c, p) => c.kind === 'break' && c.id === 'invalid' && c.on && p.verb !== 'get',
      resolve: (f) => String(f.find((x) => x.stop)?.state.failed ?? 'etcd'),
      why: bi('Права у пользователя есть, поэтому первое окно запрос пропускает. Отрицательное число реплик ловит проверка схемы, и до etcd такой объект не доходит.', 'The user has the rights, so the first window lets the request through. The schema check catches the negative replica count, and such an object never reaches etcd.'),
    },
  ],
  cards: {
    kubectl: { title: 'kubectl', what: bi('Клиент HTTP: берёт адрес сервера и учётные данные из kubeconfig, превращает команду в запрос к API-серверу и печатает ответ.', 'An HTTP client: it takes the server address and credentials from kubeconfig, turns a command into a request to the API server and prints the answer.'), who: bi('Его запускаете вы на своём компьютере.', 'You run it on your computer.'), see: 'kubectl get --raw /apis/apps/v1/namespaces/default/deployments' },
    env: { title: bi('Запрос-бланк', 'The request form'), what: bi('Запрос HTTP с объектом JSON внутри: метод, адрес вроде /apis/apps/v1/namespaces/default/deployments и тело с полями объекта.', 'An HTTP request with a JSON object inside: the method, an address such as /apis/apps/v1/namespaces/default/deployments and a body with the object’s fields.'), who: bi('Его собирает kubectl из команды или манифеста.', 'kubectl builds it from the command or the manifest.'), see: 'kubectl create deployment shop --image=trainer/web:1.0 --dry-run=client -o json' },
    apiserver: { title: 'kube-apiserver', what: bi('Единственная программа control plane, которая читает и пишет etcd. Каждый запрос на запись она проводит по одной цепочке: права, значения по умолчанию, проверка, запись, ответ.', 'The only control plane program that reads and writes etcd. It takes every write through one chain: rights, defaults, checks, the write, the answer.'), who: bi('Работает на узлах control plane, во вкладке тренажёра — внутри kube.wasm.', 'It runs on the control plane nodes; in the trainer tab, inside kube.wasm.'), see: 'kubectl get --raw /readyz' },
    gate: { title: bi('Окно 1: кто вы и что вам можно', 'Window 1: who you are and what you may do'), what: bi('Сервер узнаёт отправителя по его учётным данным и проверяет, разрешено ли ему это действие с этим ресурсом. Без прав ответ 403 Forbidden.', 'The server identifies the sender by credentials and checks whether this action on this resource is allowed. Without rights the answer is 403 Forbidden.'), who: bi('Устройство учётных записей и прав разбирает седьмой модуль.', 'Module 7 covers accounts and rights.'), see: 'kubectl auth can-i create deployments' },
    defaults: { title: bi('Окно 2: значения по умолчанию', 'Window 2: defaults'), what: bi('Сервер дописывает в объект поля, которые вы не указали: стратегию обновления, политику перезапуска, имя планировщика, срок на остановку.', 'The server adds the fields you did not give: the update strategy, the restart policy, the scheduler name, the grace period.'), who: bi('Значения записаны в схеме каждого вида объектов; часть добавляют правила кластера.', 'The values come from the schema of each kind; cluster rules add some more.'), see: 'kubectl create deployment shop --image=trainer/web:1.0 --dry-run=server -o yaml' },
    validate: { title: bi('Окно 3: проверка схемы и правил кластера', 'Window 3: schema and cluster-rule checks'), what: bi('Сервер сверяет объект со схемой, а затем с проверяющими правилами кластера. Ошибка возвращается кодом 422 Invalid с именем поля и причиной, и в etcd ничего не попадает.', 'The server checks the object against the schema and then against the cluster’s validating rules. An error comes back as 422 Invalid with the field name and the reason, and nothing reaches etcd.'), who: bi('Схему задаёт сам Kubernetes, правила добавляет администратор.', 'Kubernetes defines the schema; the administrator adds rules.'), see: 'kubectl explain deployment.spec.replicas' },
    etcd: { title: 'etcd', what: bi('База данных «ключ — значение», где лежат все объекты кластера. Каждая запись получает номер ревизии из общего счётчика, и он становится resourceVersion объекта.', 'The key-value database that holds every object of the cluster. Each write gets a revision number from one shared counter, and it becomes the object’s resourceVersion.'), who: bi('Пишет в неё только kube-apiserver. Во вкладке работает модель etcd в памяти.', 'Only kube-apiserver writes to it. The tab runs an in-memory model of etcd.'), see: 'kubectl get deployment shop -o jsonpath={.metadata.resourceVersion}' },
    watch: { title: 'kube-controller-manager', what: bi('Процесс со встроенными контроллерами. Он держит открытые запросы watch к API-серверу и узнаёт о новом Deployment по событию ADDED, а не по вызову от сервера. В etcd он не обращается.', 'The process with the built-in controllers. It keeps watch requests open to the API server and learns about a new Deployment from an ADDED event, not from a call by the server. It never talks to etcd.'), who: bi('Работает на узлах control plane рядом с kube-apiserver.', 'It runs on the control plane nodes next to kube-apiserver.'), see: 'kubectl get events --field-selector involvedObject.name=shop' },
    out: { title: bi('Ответ сервера', 'The server answer'), what: bi('Код HTTP и сохранённый объект. На запись приходит 201 Created, на чтение 200 OK, на отказ 403 или 422 с текстом причины.', 'An HTTP code and the stored object. A write gets 201 Created, a read 200 OK, a refusal 403 or 422 with the reason.'), who: bi('Его возвращает kube-apiserver, а kubectl печатает коротко или целиком с -o yaml.', 'kube-apiserver returns it; kubectl prints it briefly, or in full with -o yaml.'), see: 'kubectl get deployment shop -o yaml' },
  },
  size: (n) => (n ? { w: 380, h: 640 } : { w: 790, h: 420 }),
  run,
  draw(g, f, v) {
    const st = f.state;
    const n = v.narrow;
    // kube-apiserver frame around the three windows
    const [gx, gy] = pos('gate', n), [vx, vy] = pos('validate', n);
    g.append(el('apiserver', requestScene, '', n
      ? rect(gx - 85, gy - 45, 170, vy - gy + 90, 'box-ns', 10)
      : rect(gx - 70, gy - 60, vx - gx + 140, 120, 'box-ns', 10),
    text(n ? gx - 78 : gx - 62, n ? gy - 30 : gy - 42, 'kube-apiserver', 'dx-small dx-mono dx-muted')));
    // wires along the path
    const path = pathOf(v.p.verb as Verb);
    for (let i = 0; i < path.length - 1; i++) if (path[i + 1] !== 'watch') g.append(line(pos(path[i], n), pos(path[i + 1], n), 'wire-thin'));
    // kube-controller-manager hangs off kube-apiserver, not off etcd
    if (path.includes('watch')) {
      const [wx, wy] = pos('watch', n);
      g.append(n
        ? pathEl(`M${gx + 85} ${vy + 25} H${gx + 110} V${wy} H${wx + 85}`, 'wire-thin')
        : line([wx, gy + 60], [wx, wy - 26], 'wire-thin'));
      if (!n) g.append(text(wx + 8, gy + 85, 'watch', 'dx-mono dx-small dx-muted'));
    }
    for (const id of STATIONS) {
      if (!path.includes(id)) continue;
      const [x, y] = pos(id, n);
      const failed = st.failed === id;
      const done = st.passed.includes(id);
      const cls = failed ? 'box-err' : id === 'etcd' ? 'box-kernel' : done ? 'box-ok' : 'box';
      const w = id === 'watch' ? (n ? 170 : 190) : id === 'kubectl' ? 110 : 120;
      const parts: SVGElement[] = [rect(x - w / 2, y - 26, w, 52, cls)];
      if (NUM[id]) parts.push(text(x - w / 2 + 8, y - 12, NUM[id]!, 'dx-small dx-muted'));
      const mono = id === 'kubectl' || id === 'etcd' || id === 'watch';
      const rows = mono ? 1 : wrap(t(LABEL[id]), 15).length;
      parts.push(text(x, y + 4 - ((rows - 1) * 12) / 2 + (NUM[id] && rows > 2 ? 3 : 0), t(LABEL[id]), mono ? 'dx-mono dx-small' : 'dx-small', mono ? 0 : 15, 'middle', 12));
      if (id === 'etcd' && st.rv) parts.push(text(x, y + 44, `resourceVersion ${st.rv}`, 'dx-mono dx-small dx-okt', 0, 'middle'));
      g.append(el(id, requestScene, '', ...parts));
    }
    if (st.env) {
      const to = envAt(st.env.to, n);
      const from = st.env.from ? envAt(st.env.from, n) : undefined;
      g.append(el('env', requestScene, '', mover(from, to, v, envelope(st.env.lines, st.env.cls, n ? 150 : 165))));
    }
    if (st.out) {
      const y = n ? 625 : 400;
      g.append(el('out', requestScene, 'dx-pop', text(n ? 20 : 20, y, `$ ${st.out}`, 'dx-mono dx-small')));
    }
    if (st.failed) {
      const [x, y] = pos(st.failed, n);
      g.append(s('circle', { cx: x + (n ? 70 : 55), cy: y - 22, r: 11, class: 'box-err' }) as SVGElement);
      g.append(text(x + (n ? 70 : 55), y - 18, '✕', 'dx-small', 0, 'middle'));
    }
  },
  delta(_prev, next, c, _p0, p1) {
    if (c.kind === 'break' && c.id === 'invalid' && p1.verb === 'get') return bi('Чтение бланка не отправляет, поэтому replicas: -1 на него не влияет: проверку схемы проходит только запись.', 'A read sends no form, so replicas: -1 does not affect it: only writes go through the schema check.');
    if (c.kind !== 'param') return null;
    const last = next[next.length - 1];
    if (p1.verb === 'get') return bi('Чтение проходит только первое окно и берёт объект из etcd: значения по умолчанию и проверка схемы для него не нужны.', 'A read passes only the first window and takes the object from etcd: it needs no defaults and no schema check.');
    if (p1.verb === 'dry') return bi('Запрос проходит все три окна, но в etcd ничего не пишется, и ревизия не растёт.', 'The request passes all three windows, but nothing is written to etcd, and the revision does not grow.');
    return last.state.stored ? bi('Запрос проходит три окна, записывается в etcd и будит контроллер через watch.', 'The request passes three windows, is written to etcd and wakes the controller through watch.') : null;
  },
};
