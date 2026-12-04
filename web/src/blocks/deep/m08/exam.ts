// The module exam of module 8, deep.exam.m08 (design/10 §6.1): cards from
// teams that use the site operator, each on its own cluster. Every task has a
// pool of two variants, so neighbours get different cards: two critical tasks
// (a namespace stuck on a finalizer, a CEL rule), printer columns, the storage
// version, a beyond-the-course task found with kubectl explain (categories or
// a short name), and quiz cards on Helm and the work queue. Every task runs on
// the simulator and on a real cluster alike; the simulator's answers are
// proved against kube.wasm in tests/fixtures/kube-wasm-m08 (07–09).

import { bi } from '../../../core/i18n';
import type { Exam, Facts } from '../../../core/types';
import { mcq, options } from '../shared';
import { find } from './common';
import { BACKUP_CRD, CRD_ALPHA_STORED, CRD_DOMAIN, CRD_VERSIONS, HELD, HELD_BACKUP, ns, OUTSIDE, SITES, VIP, WEBSITE_CRD } from './files';
import { cluster } from './shared';

type Crd = {
  spec?: { names?: { categories?: string[]; shortNames?: string[] }; versions?: { name: string; served?: boolean; storage?: boolean; additionalPrinterColumns?: { name: string; jsonPath: string }[] }[] };
  status?: { storedVersions?: string[] };
};
const crd = (f: Facts, name = 'websites.web.example.com') => find(f, 'CustomResourceDefinition', name) as unknown as Crd | undefined;
const column = (f: Facts, path: string) => (crd(f)?.spec?.versions ?? []).some((v) => (v.additionalPrinterColumns ?? []).some((c) => c.jsonPath.replace(/^\./, '') === path));
const uid = (f: Facts | undefined, name: string) => (find(f, 'Website', name)?.metadata as { uid?: string } | undefined)?.uid;
/** The sites of the card are the ones the cluster started with: recreated sites get a new uid and do not count. */
const kept = (f: Facts, start?: Facts) => ['blog', 'shop'].every((n) => !!uid(f, n) && (!uid(start, n) || uid(start, n) === uid(f, n)));
const SITES_SETUP = cluster({ manifests: [CRD_DOMAIN, ...SITES] });

const NO_EDITOR = bi(
  ' Если редактора в терминале нет, файл переписывают командой `cat > website-crd.yaml <<\'EOF\'` или правят CRD прямо в кластере командой `kubectl patch crd … --type=json`.',
  ' If the terminal has no editor, rewrite the file with `cat > website-crd.yaml <<\'EOF\'` or change the CRD right in the cluster with `kubectl patch crd … --type=json`.',
);
const withNoEditor = (ru: string, en: string) => bi(ru + NO_EDITOR.ru, en + NO_EDITOR.en);

export const M08_EXAM: Exam = {
  id: 'deep.exam.m08',
  block: 'deep',
  title: bi('Экзамен модуля 8: дежурство у своего API', 'Module 8 exam: on call for your own API'),
  intro: bi(
    'Перед вами карточки из трекера, и у каждой свой кластер. Решайте так, как просит карточка: если сказано «сайты не трогайте», пересозданные сайты не засчитываются, и проверка это видит. Открыты справка kubectl, `kubectl explain` и страницы kubernetes.io, а наставник выключен. Одна карточка требует того, чего в курсе не было: ответ найдётся в `kubectl explain`. Задания проверяются по состоянию кластера, а где нужно увидеть отказ сервера, по выводу команды.',
    'Cards from the tracker, each with its own cluster. Solve them the way the card asks: where it says “do not touch the sites”, recreated sites do not count, and the check sees it. The kubectl help, `kubectl explain` and the kubernetes.io pages are open; the mentor is off. One card asks for something the course did not show: the answer is in `kubectl explain`. Tasks are checked by the state of the cluster and, where a server refusal must be seen, by the command output.',
  ),
  story: bi(
    'Вы дежурите в платформенной команде, которая ведёт оператор сайтов и вид Backup для команды баз данных. За смену пришли карточки от команды магазина, команды баз данных, маркетинга и от разработчиков оператора.',
    'You are on call in the platform team that runs the site operator and the Backup kind for the database team. During the shift cards came from the shop team, the database team, marketing and the operator’s developers.',
  ),
  minutes: 45,
  pass: 0.7,
  allowedDocs: ['kubectl-explain', 'help', 'kubernetes.io'],
  tasks: [
    {
      id: 'stuck-db',
      weight: 25,
      critical: true,
      pool: 'stuck',
      kind: 'task',
      setup: cluster({ manifests: [BACKUP_CRD, ns('db'), HELD_BACKUP], kubectl: ['kubectl delete namespace db --wait=false'] }),
      task: {
        id: 'x-stuck-db',
        prompt: bi('Карточка «Пространство имён `db` удаляется второй день». Оператор резервных копий сняли с кластера раньше времени, а снимок, который он должен был удалить, команда баз данных уже удалила в хранилище руками. Доведите удаление пространства имён `db` до конца.', 'Card “The namespace `db` has been deleting for two days”. The backup operator was removed from the cluster too early, and the database team has already deleted the snapshot it was supposed to delete in the storage by hand. Finish deleting the namespace `db`.'),
        check: { when: 'k8s.objects[kind=Namespace][metadata.name=db]#=0' },
        concepts: ['deep.finalizer'],
      },
    },
    {
      id: 'stuck-promo',
      weight: 25,
      critical: true,
      pool: 'stuck',
      kind: 'task',
      setup: cluster({ manifests: [CRD_DOMAIN, ns('promo'), HELD('landing', 'promo'), HELD('sale', 'promo')], kubectl: ['kubectl delete namespace promo --wait=false'] }),
      task: {
        id: 'x-stuck-promo',
        prompt: bi('Карточка «Распродажа кончилась, а `promo` не удаляется». Маркетинг удалил пространство имён `promo` с сайтами акции, но оператор сайтов на этом кластере уже не работает, а записи DNS акции команда убрала у регистратора руками. Доведите удаление пространства имён `promo` до конца.', 'Card “The sale is over, but `promo` will not go away”. Marketing deleted the namespace `promo` with the sale’s sites, but the site operator no longer runs on this cluster, and the team has removed the sale’s DNS records at the registrar by hand. Finish deleting the namespace `promo`.'),
        check: { when: 'k8s.objects[kind=Namespace][metadata.name=promo]#=0' },
        concepts: ['deep.finalizer'],
      },
    },
    {
      id: 'cel-premium',
      weight: 20,
      critical: true,
      pool: 'cel',
      kind: 'task',
      setup: cluster({ files: { 'website-crd.yaml': WEBSITE_CRD, 'vip.yaml': VIP }, manifests: [WEBSITE_CRD] }),
      task: {
        id: 'x-cel-premium',
        prompt: withNoEditor('Карточка «Премиум-сайт на одной копии». По договору сайт с тарифом premium работает минимум в двух копиях, а в `vip.yaml` у такого сайта одна. Сделайте так, чтобы API-сервер сам отвергал сайты premium меньше чем с двумя копиями с сообщением `premium sites need at least two replicas`, и покажите отказ на `vip.yaml`. Описание вида лежит в `website-crd.yaml`.', 'Card “A premium site on one replica”. By contract a site on the premium tier runs at least two replicas, and the one in `vip.yaml` has one. Make the API server itself reject premium sites with fewer than two replicas with the message `premium sites need at least two replicas`, and show the refusal on `vip.yaml`. The kind’s description is in `website-crd.yaml`.'),
        check: { stdout: /premium sites need at least two replicas/, when: 'k8s.objects[kind=Website][metadata.name=vip]#=0' },
        concepts: ['deep.cel-rule'],
      },
    },
    {
      id: 'cel-registry',
      weight: 20,
      critical: true,
      pool: 'cel',
      kind: 'task',
      setup: cluster({ files: { 'website-crd.yaml': WEBSITE_CRD, 'outside.yaml': OUTSIDE }, manifests: [WEBSITE_CRD] }),
      task: {
        id: 'x-cel-registry',
        prompt: withNoEditor('Карточка «Образы только из своего реестра». Служба безопасности требует, чтобы сайты запускались только из образов `registry.example.com/…`, а в `outside.yaml` образ с Docker Hub. Сделайте так, чтобы API-сервер сам отвергал Website с образом из другого места с сообщением `images must come from registry.example.com`, и покажите отказ на `outside.yaml`. Описание вида лежит в `website-crd.yaml`.', 'Card “Images from our own registry only”. Security requires sites to run only from `registry.example.com/…` images, and `outside.yaml` has an image from Docker Hub. Make the API server itself reject a Website with an image from anywhere else with the message `images must come from registry.example.com`, and show the refusal on `outside.yaml`. The kind’s description is in `website-crd.yaml`.'),
        check: { stdout: /images must come from registry\.example\.com/, when: 'k8s.objects[kind=Website][metadata.name=outside]#=0' },
        concepts: ['deep.cel-rule'],
      },
    },
    {
      id: 'columns-replicas',
      weight: 15,
      pool: 'columns',
      kind: 'task',
      setup: SITES_SETUP,
      task: {
        id: 'x-columns-replicas',
        prompt: bi('Карточка «Сколько копий у сайтов». Команда магазина хочет видеть число копий каждого сайта прямо в выводе `kubectl get websites`, колонкой `Replicas`. Сайты не трогайте.', 'Card “How many replicas do the sites have”. The shop team wants to see each site’s replica count right in the output of `kubectl get websites`, as the `Replicas` column. Do not touch the sites.'),
        check: { when: (f, start) => column(f, 'spec.replicas') && kept(f, start) },
        concepts: ['deep.printer-columns'],
      },
    },
    {
      id: 'columns-domain',
      weight: 15,
      pool: 'columns',
      kind: 'task',
      setup: SITES_SETUP,
      task: {
        id: 'x-columns-domain',
        prompt: bi('Карточка «Какой у сайта адрес». Команда магазина хочет видеть домен каждого сайта прямо в выводе `kubectl get websites`, колонкой `Domain`. Сайты не трогайте.', 'Card “What is the site’s address”. The shop team wants to see each site’s domain right in the output of `kubectl get websites`, as the `Domain` column. Do not touch the sites.'),
        check: { when: (f, start) => column(f, 'spec.domain') && kept(f, start) },
        concepts: ['deep.printer-columns'],
      },
    },
    {
      id: 'storage-v1',
      weight: 10,
      pool: 'storage',
      kind: 'task',
      setup: cluster({ manifests: [CRD_ALPHA_STORED] }),
      task: {
        id: 'x-storage-v1',
        prompt: bi('Карточка «Готовимся убрать v1alpha1». Разработчики оператора просят, чтобы новые и изменённые Website сохранялись в etcd уже в версии `v1`, а `v1alpha1` пока обслуживалась.', 'Card “Getting ready to remove v1alpha1”. The operator’s developers ask that new and changed Websites be stored in etcd in version `v1`, while `v1alpha1` is still served.'),
        check: {
          when: (f) => {
            const vs = crd(f)?.spec?.versions ?? [];
            return vs.some((v) => v.name === 'v1' && v.storage === true) && vs.some((v) => v.name === 'v1alpha1' && v.storage !== true && v.served !== false) && (crd(f)?.status?.storedVersions ?? []).includes('v1');
          },
        },
        concepts: ['deep.crd-version'],
      },
    },
    {
      id: 'storage-unserve',
      weight: 10,
      pool: 'storage',
      kind: 'task',
      setup: cluster({ manifests: [CRD_VERSIONS] }),
      task: {
        id: 'x-storage-unserve',
        prompt: bi('Карточка «Старых клиентов больше нет». Все клиенты перешли на `v1`, и разработчики оператора просят, чтобы API-сервер перестал отвечать на запросы к `v1alpha1`. Убирать версию из CRD пока нельзя: миграцию хранения ещё не проводили.', 'Card “The old clients are gone”. All clients have moved to `v1`, and the operator’s developers ask that the API server stop answering requests to `v1alpha1`. The version cannot be removed from the CRD yet: the storage migration has not been run.'),
        check: {
          when: (f) => {
            const vs = crd(f)?.spec?.versions ?? [];
            return vs.some((v) => v.name === 'v1alpha1' && v.served === false) && vs.some((v) => v.name === 'v1' && v.served !== false && v.storage === true);
          },
        },
        concepts: ['deep.crd-version'],
      },
    },
    {
      id: 'helm-uninstall',
      weight: 10,
      pool: 'helm',
      kind: 'quiz',
      item: mcq(
        'deep.q.m08-exam-helm-uninstall',
        bi('Карточка «Снимаем оператор сайтов». Оператор установлен чартом, его CRD лежит в каталоге `crds/` чарта, а в кластере сорок Website с finalizer оператора. Команда выполняет `helm uninstall website-operator`. Что останется в кластере?', 'Card “Taking the site operator down”. The operator is installed by a chart, its CRD sits in the chart’s `crds/` directory, and the cluster has forty Websites with the operator’s finalizer. The team runs `helm uninstall website-operator`. What stays in the cluster?'),
        options(
          [bi('CRD и все сорок Website: Helm не удаляет CRD из `crds/`. Оператора больше нет, поэтому сайт, который потом удалят, останется с deletionTimestamp, пока finalizer не снимут.', 'The CRD and all forty Websites: Helm does not delete CRDs from `crds/`. The operator is gone, so a site deleted later stays with deletionTimestamp until the finalizer is removed.'), bi('Helm намеренно не трогает CRD при удалении релиза, потому что вместе с CRD пропали бы все объекты вида. Правильный порядок — сначала удалить сайты и дождаться, пока оператор уберёт их внешние ресурсы, потом сам оператор.', 'Helm deliberately leaves CRDs alone on uninstall, because all objects of the kind would go with the CRD. The right order is to delete the sites first and wait for the operator to remove their external resources, then the operator itself.')],
          [bi('Ничего: Helm удалит CRD, а с ним все Website.', 'Nothing: Helm deletes the CRD, and all Websites go with it.'), bi('Так было бы при `kubectl delete crd`. Helm CRD из `crds/` не удаляет ни при uninstall, ни при upgrade.', 'That would happen with `kubectl delete crd`. Helm deletes CRDs from `crds/` neither on uninstall nor on upgrade.')],
          [bi('Сорок Website без CRD: Helm удалит CRD, а объекты останутся в etcd.', 'Forty Websites without a CRD: Helm deletes the CRD, and the objects stay in etcd.'), bi('Объекты своего вида не существуют без CRD: при удалении CRD сервер удаляет и их. К тому же Helm эту CRD не удаляет.', 'Objects of a custom kind do not survive without the CRD: deleting a CRD makes the server delete them too. Besides, Helm does not delete this CRD.')],
        ),
        ['deep.helm', 'deep.finalizer'],
      ),
    },
    {
      id: 'helm-mapping',
      weight: 10,
      pool: 'helm',
      kind: 'quiz',
      item: mcq(
        'deep.q.m08-exam-helm-mapping',
        bi('Карточка «Чарт не ставится на чистый кластер». Чарт кладёт CRD Website в каталог `templates/` рядом с Website `default`, который создаётся при установке. На кластере, где CRD ещё нет, `helm install` завершается ошибкой `no matches for kind "Website" in version "web.example.com/v1"` и советом `ensure CRDs are installed first`. Как поправить чарт?', 'Card “The chart will not install on a clean cluster”. The chart puts the Website CRD into `templates/` next to Website `default`, which is created on install. On a cluster without the CRD, `helm install` fails with `no matches for kind "Website" in version "web.example.com/v1"` and the advice `ensure CRDs are installed first`. How should the chart be fixed?'),
        options(
          [bi('Перенести CRD в каталог `crds/`: Helm применяет его до шаблонов, и вид уже известен серверу, когда дело доходит до Website.', 'Move the CRD into the `crds/` directory: Helm applies it before the templates, so the server already knows the kind when it comes to the Website.'), bi('Helm сопоставляет все объекты из `templates/` с видами API ещё до того, как что-то создать, а Website без CRD сопоставить не с чем. Каталог `crds/` для того и существует.', 'Helm maps every object of `templates/` to an API kind before it creates anything, and a Website has nothing to map to without the CRD. The `crds/` directory exists for exactly this.')],
          [bi('Поставить у Website в шаблоне `metadata.namespace`.', 'Set `metadata.namespace` on the Website in the template.'), bi('Ошибка не о пространстве имён: сервер ещё не знает сам вид Website.', 'The error is not about the namespace: the server does not know the Website kind yet.')],
          [bi('Повторить `helm install` с флагом `--wait`.', 'Repeat `helm install` with the `--wait` flag.'), bi('`--wait` ждёт готовности созданных объектов, а здесь Helm останавливается с ошибкой раньше, чем что-либо создаёт.', '`--wait` waits for created objects to become ready, while here Helm fails before it creates anything.')],
        ),
        ['deep.helm', 'deep.crd'],
      ),
    },
    {
      id: 'categories-all',
      weight: 10,
      beyond: true,
      pool: 'categories',
      kind: 'task',
      setup: SITES_SETUP,
      task: {
        id: 'x-categories-all',
        prompt: bi('Карточка «Сайтов не видно в общем списке». Дежурные смотрят пространство имён командой `kubectl get all` и не видят там Website. Сделайте так, чтобы сайты появлялись в выводе `kubectl get all`. Сайты не трогайте.', 'Card “Sites are missing from the overall list”. The on-call people look at a namespace with `kubectl get all` and do not see Websites there. Make the sites show up in the output of `kubectl get all`. Do not touch the sites.'),
        check: { when: (f, start) => (crd(f)?.spec?.names?.categories ?? []).includes('all') && kept(f, start) },
        concepts: ['deep.crd'],
      },
    },
    {
      id: 'categories-short',
      weight: 10,
      beyond: true,
      pool: 'categories',
      kind: 'task',
      setup: SITES_SETUP,
      task: {
        id: 'x-categories-short',
        prompt: bi('Карточка «Хотим писать короче». Команда магазина набирает `kubectl get site` и получает ошибку. Сделайте так, чтобы `kubectl get site` показывал сайты, а прежнее короткое имя `ws` тоже работало. Сайты не трогайте.', 'Card “We want to type less”. The shop team types `kubectl get site` and gets an error. Make `kubectl get site` show the sites, while the old short name `ws` keeps working. Do not touch the sites.'),
        check: { when: (f, start) => { const s = crd(f)?.spec?.names?.shortNames ?? []; return s.includes('site') && s.includes('ws') && kept(f, start); } },
        concepts: ['deep.crd'],
      },
    },
    {
      id: 'requeue-hot',
      weight: 10,
      pool: 'requeue',
      kind: 'quiz',
      item: mcq(
        'deep.q.m08-exam-hot-loop',
        bi('Карточка «Оператор нагружает процессор». В журнале оператора сайтов тысячи вызовов reconcile в минуту для одних и тех же сайтов, хотя их никто не меняет. В коде на каждом проходе в `status` пишется `lastChecked` с текущим временем. Что происходит?', 'Card “The operator is burning CPU”. The site operator’s log shows thousands of reconcile calls a minute for the same sites, although nobody changes them. The code writes `lastChecked` with the current time into `status` on every pass. What is going on?'),
        options(
          [bi('Каждая запись в status — событие, информер кладёт ключ обратно в очередь, и оператор будит сам себя. Писать нужно, только когда что-то изменилось.', 'Every status write is an event, the informer puts the key back into the queue, and the operator keeps triggering itself. Write only when something changed.'), bi('Это горячий цикл: reconcile должен давать один результат при повторах и ничего не писать без изменений.', 'This is a hot loop: reconcile must be idempotent and write nothing without a change.')],
          [bi('Очередь работ сломана: она должна была склеить ключи.', 'The work queue is broken: it should have merged the keys.'), bi('Очередь склеивает ключи, пока они ждут; новая запись после вызова даёт новый ключ.', 'The queue merges keys while they wait; a new write after the call gives a new key.')],
          [bi('API-сервер повторяет события, потому что оператор не подтвердил их.', 'The API server repeats events because the operator has not acknowledged them.'), bi('Подписка watch не требует подтверждений; события порождает сама запись оператора.', 'A watch needs no acknowledgements; the events come from the operator’s own writes.')],
        ),
        ['deep.work-queue', 'deep.operator'],
      ),
    },
    {
      id: 'requeue-owns',
      weight: 10,
      pool: 'requeue',
      kind: 'quiz',
      item: mcq(
        'deep.q.m08-exam-owns',
        bi('Карточка «Оператор не замечает удалённый Deployment». Кто-то удалил Deployment сайта `blog` руками, а оператор вернул его только через несколько часов. В `main.go` контроллер объявлен как `ctrl.NewControllerManagedBy(mgr).For(&Website{}).Complete(r)`. Почему?', 'Card “The operator does not notice a deleted Deployment”. Someone deleted the Deployment of site `blog` by hand, and the operator brought it back only hours later. In `main.go` the controller is declared as `ctrl.NewControllerManagedBy(mgr).For(&Website{}).Complete(r)`. Why?'),
        options(
          [bi('Контроллер следит только за Website. Без `Owns(&appsv1.Deployment{})` удаление Deployment не кладёт ключ сайта в очередь, и оператор узнаёт о нём лишь при плановом перечитывании кеша.', 'The controller watches only Websites. Without `Owns(&appsv1.Deployment{})` deleting the Deployment puts no site key into the queue, and the operator learns about it only at the scheduled cache resync.'), bi('`Owns` подписывает контроллер на Deployment и по ссылке на владельца превращает их события в ключ Website. Плановое перечитывание в controller-runtime по умолчанию случается раз в десять часов.', '`Owns` subscribes the controller to Deployments and turns their events into the Website’s key by the owner reference. The scheduled resync in controller-runtime happens every ten hours by default.')],
          [bi('Сборщик мусора удалил ключ сайта из очереди вместе с Deployment.', 'The garbage collector deleted the site’s key from the queue along with the Deployment.'), bi('Сборщик мусора работает с объектами кластера, а очередь хранится в памяти оператора, и сборщик её не видит.', 'The garbage collector works with cluster objects, while the queue is in the operator’s memory; it cannot see it.')],
          [bi('Очередь копила ошибки, и пауза между повторами выросла до нескольких часов.', 'The queue piled up errors, and the pause between retries grew to hours.'), bi('Паузы растут только после ошибок reconcile, а здесь reconcile вообще не вызывали.', 'Pauses grow only after reconcile errors, and here reconcile was not called at all.')],
        ),
        ['deep.work-queue', 'deep.controller-runtime'],
      ),
    },
  ],
  explain: [
    {
      id: 'why-finalizer',
      prompt: bi('Объясните, зачем оператору finalizer, если в Kubernetes есть сборщик мусора.', 'Explain why an operator needs a finalizer when Kubernetes has a garbage collector.'),
      keyPoints: [
        bi('сборщик мусора убирает только объекты кластера по ссылкам на владельца', 'the garbage collector removes only cluster objects by owner references'),
        bi('владелец объекта из пространства имён должен лежать в том же пространстве имён или быть объектом всего кластера', 'the owner of a namespaced object must be in the same namespace or be a cluster-wide object'),
        bi('внешние ресурсы может убрать только оператор, и finalizer задерживает удаление, пока он этого не сделал', 'only the operator can remove external resources, and a finalizer delays the delete until it has'),
      ],
    },
  ],
};
