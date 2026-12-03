// The module exam of module 8, deep.exam.m08 (design/10 §6.1): cards from
// teams that use the site operator, each on its own cluster; two critical
// tasks (a namespace stuck on a finalizer, a CEL rule), a pool of printer
// columns, the storage version, Helm on the simulator, a beyond-the-course
// task found with kubectl explain (categories), a quiz card and an explain
// question.

import { bi } from '../../../core/i18n';
import type { Exam, Facts } from '../../../core/types';
import { mcq, options } from '../shared';
import { find, ON_REAL } from './common';
import { CRD_ALPHA_STORED, CRD_V1, HELD, site } from './files';
import { BACKUP_CRD } from './labs';
import { HELM_ONLY } from './l6-helm';
import { cluster } from './shared';

const NS_SHOP = `apiVersion: v1
kind: Namespace
metadata:
  name: shop
`;
/** The Backup kind without its CEL rules: the team forgot them. */
const BACKUP_NO_RULES = BACKUP_CRD.replace(/ {14}x-kubernetes-validations:\n {16}- rule: "self\.schedule[^\n]*\n {18}message:[^\n]*\n/, '').replace(/ {18}x-kubernetes-validations:\n {20}- rule: "self == oldSelf"\n {22}message:[^\n]*\n/, '');
const HOURLY = `apiVersion: ops.example.com/v1
kind: Backup
metadata:
  name: hourly
spec:
  schedule: "every hour"
  target: shop-db
`;
const SITES = [site('blog', { image: 'trainer/web:1.0', replicas: 2, domain: 'blog.example.com' }), site('shop', { image: 'trainer/web:1.0', replicas: 3, domain: 'shop.example.com' })];

type Crd = { spec?: { names?: { categories?: string[] }; versions?: { name: string; storage?: boolean; additionalPrinterColumns?: { name: string; jsonPath: string }[]; schema?: unknown }[] }; status?: { storedVersions?: string[] } };
const crd = (f: Facts, name = 'websites.web.example.com') => find(f, 'CustomResourceDefinition', name) as unknown as Crd | undefined;
const column = (path: string) => (f: Facts) => (crd(f)?.spec?.versions ?? []).some((v) => (v.additionalPrinterColumns ?? []).some((c) => c.jsonPath.replace(/^\./, '') === path));

export const M08_EXAM: Exam = {
  id: 'deep.exam.m08',
  block: 'deep',
  title: bi('Экзамен модуля 8: дежурство у своего API', 'Module 8 exam: on duty at your own API'),
  intro: bi(
    'Перед вами карточки из трекера, и у каждой свой кластер. Решайте так, как просит карточка: если сказано «не трогая объекты», пересоздание сайтов не засчитывается. Открыты справка kubectl, `kubectl explain` и страницы kubernetes.io, а наставник выключен. Одна карточка требует того, чего в курсе не было: ответ найдётся в `kubectl explain`. Задания проверяются по состоянию кластера, а где нужно увидеть отказ сервера, по выводу команды.',
    'Cards from the tracker, each with its own cluster. Solve them the way the card asks: where it says “without touching the objects”, recreated sites do not count. The kubectl help, `kubectl explain` and the kubernetes.io pages are open; the mentor is off. One card asks for something the course did not show: the answer is in `kubectl explain`. Tasks are checked by the state of the cluster and, where a server refusal must be seen, by the command output.',
  ),
  story: bi(
    'Вы дежурите в платформенной команде, которая ведёт оператор сайтов и вид Backup для команды баз данных. За смену пришли карточки от команды магазина, команды баз данных и от разработчиков оператора.',
    'You are on duty in the platform team that runs the site operator and the Backup kind for the database team. During the shift cards came from the shop team, the database team and the operator’s developers.',
  ),
  minutes: 45,
  pass: 0.7,
  allowedDocs: ['kubectl-explain', 'help', 'kubernetes.io'],
  tasks: [
    {
      id: 'stuck',
      weight: 25,
      critical: true,
      kind: 'task',
      setup: cluster({ manifests: [CRD_V1, NS_SHOP, HELD('blog', 'shop')], kubectl: ['kubectl delete namespace shop --wait=false'] }),
      task: {
        id: 'x-stuck',
        prompt: bi('Карточка «Пространство имён `shop` удаляется второй день». Оператор сайтов сняли с кластера раньше времени, а запись DNS магазина команда уже убрала у регистратора руками. Доведите удаление пространства имён `shop` до конца.', 'Card “The namespace `shop` has been deleting for two days”. The site operator was removed from the cluster too early, and the team has already removed the shop’s DNS record at the registrar by hand. Finish deleting the namespace `shop`.'),
        check: { when: 'k8s.objects[kind=Namespace][metadata.name=shop]#=0' },
        concepts: ['deep.finalizer'],
      },
    },
    {
      id: 'cel',
      weight: 20,
      critical: true,
      kind: 'task',
      setup: cluster({ files: { 'backup-crd.yaml': BACKUP_NO_RULES, 'hourly.yaml': HOURLY }, manifests: [BACKUP_NO_RULES] }),
      task: {
        id: 'x-cel',
        prompt: bi('Карточка «Резервные копии не запускаются». Команда баз данных создала Backup `hourly` с расписанием словами, и оператор падает на нём. Сделайте так, чтобы API-сервер сам отвергал расписание не из пяти полей с сообщением `schedule must be a cron expression with five fields`, и покажите отказ на `hourly.yaml`. Описание вида лежит в `backup-crd.yaml`.', 'Card “Backups do not run”. The database team created Backup `hourly` with a schedule in words, and the operator crashes on it. Make the API server itself reject a schedule that is not five fields with the message `schedule must be a cron expression with five fields`, and show the refusal on `hourly.yaml`. The kind’s description is in `backup-crd.yaml`.'),
        check: { stdout: /schedule must be a cron expression with five fields/, when: 'k8s.objects[kind=Backup][metadata.name=hourly]#=0' },
        concepts: ['deep.cel-rule'],
        real: ON_REAL.cel,
      },
    },
    {
      id: 'columns',
      weight: 15,
      pool: 'columns',
      kind: 'task',
      setup: cluster({ manifests: [CRD_V1.replace('                replicas:\n                  type: integer\n', '                replicas:\n                  type: integer\n                domain:\n                  type: string\n'), ...SITES] }),
      task: {
        id: 'x-columns-replicas',
        prompt: bi('Карточка «Сколько копий у сайтов». Команда магазина хочет видеть число копий каждого сайта прямо в выводе `kubectl get websites`, колонкой `Replicas`. Сайты не трогайте.', 'Card “How many replicas do the sites have”. The shop team wants to see each site’s replica count right in the output of `kubectl get websites`, as the `Replicas` column. Do not touch the sites.'),
        check: { when: column('spec.replicas') },
        concepts: ['deep.printer-columns'],
        real: ON_REAL.columns,
      },
    },
    {
      id: 'columns-domain',
      weight: 15,
      pool: 'columns',
      kind: 'task',
      setup: cluster({ manifests: [CRD_V1.replace('                replicas:\n                  type: integer\n', '                replicas:\n                  type: integer\n                domain:\n                  type: string\n'), ...SITES] }),
      task: {
        id: 'x-columns-domain',
        prompt: bi('Карточка «Какой у сайта адрес». Команда магазина хочет видеть домен каждого сайта прямо в выводе `kubectl get websites`, колонкой `Domain`. Сайты не трогайте.', 'Card “What is the site’s address”. The shop team wants to see each site’s domain right in the output of `kubectl get websites`, as the `Domain` column. Do not touch the sites.'),
        check: { when: column('spec.domain') },
        concepts: ['deep.printer-columns'],
        real: ON_REAL.columns,
      },
    },
    {
      id: 'storage',
      weight: 10,
      kind: 'task',
      setup: cluster({ manifests: [CRD_ALPHA_STORED] }),
      task: {
        id: 'x-storage',
        prompt: bi('Карточка «Готовимся убрать v1alpha1». Разработчики оператора просят, чтобы новые и изменённые Website сохранялись в etcd уже в версии `v1`, а `v1alpha1` пока обслуживалась.', 'Card “Getting ready to remove v1alpha1”. The operator’s developers ask that new and changed Websites be stored in etcd in version `v1`, while `v1alpha1` is still served.'),
        check: {
          when: (f) => {
            const vs = crd(f)?.spec?.versions ?? [];
            return vs.some((v) => v.name === 'v1' && v.storage === true) && vs.some((v) => v.name === 'v1alpha1' && v.storage !== true) && (crd(f)?.status?.storedVersions ?? []).includes('v1');
          },
        },
        concepts: ['deep.crd-version'],
        real: ON_REAL.versions,
      },
    },
    {
      id: 'helm',
      weight: 10,
      kind: 'task',
      setup: cluster(),
      task: {
        id: 'x-helm',
        prompt: bi('Карточка «Витрина для тестов». Поставьте из учебного репозитория `https://charts.example.test` чарт `podinfo` релизом `web` с тремя копиями.', 'Card “A storefront for tests”. Install the `podinfo` chart from the training repository `https://charts.example.test` as the release `web` with three replicas.'),
        check: { when: "k8s.objects[kind=Deployment][metadata.name=web].spec.replicas=3 && k8s.objects[kind=Secret][metadata.name='sh.helm.release.v1.web.v1']#=1" },
        concepts: ['deep.helm'],
        real: HELM_ONLY,
      },
    },
    {
      id: 'categories',
      weight: 10,
      beyond: true,
      kind: 'task',
      setup: cluster({ manifests: [CRD_V1, ...SITES.map((s) => s.replace('  domain: blog.example.com\n', '').replace('  domain: shop.example.com\n', ''))] }),
      task: {
        id: 'x-categories',
        prompt: bi('Карточка «Сайтов не видно в общем списке». Дежурные смотрят пространство имён командой `kubectl get all` и не видят там Website. Сделайте так, чтобы сайты появлялись в выводе `kubectl get all`. Сайты не трогайте.', 'Card “Sites are missing from the overall list”. The on-call people look at a namespace with `kubectl get all` and do not see Websites there. Make the sites show up in the output of `kubectl get all`. Do not touch the sites.'),
        check: { when: (f) => (crd(f)?.spec?.names?.categories ?? []).includes('all') },
        concepts: ['deep.crd'],
        real: ON_REAL.explain,
      },
    },
    {
      id: 'requeue',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'deep.q.m08-exam-hot-loop',
        bi('Карточка «Оператор ест процессор». В журнале оператора сайтов тысячи вызовов reconcile в минуту для одних и тех же сайтов, хотя их никто не меняет. В коде на каждом проходе в `status` пишется `lastChecked` с текущим временем. Что происходит?', 'Card “The operator eats CPU”. The site operator’s log shows thousands of reconcile calls a minute for the same sites, although nobody changes them. The code writes `lastChecked` with the current time into `status` on every pass. What is going on?'),
        options(
          [bi('Каждая запись в status — событие, информер кладёт ключ обратно в очередь, и оператор будит сам себя. Писать нужно, только когда что-то изменилось.', 'Every status write is an event, the informer puts the key back into the queue, and the operator wakes itself. Write only when something changed.'), bi('Это горячий цикл: reconcile должен давать один результат при повторах и ничего не писать без изменений.', 'This is a hot loop: reconcile must give the same result on repeats and write nothing without a change.')],
          [bi('Очередь работ сломана: она должна была склеить ключи.', 'The work queue is broken: it should have merged the keys.'), bi('Очередь склеивает ключи, пока они ждут; новая запись после вызова даёт новый ключ.', 'The queue merges keys while they wait; a new write after the call gives a new key.')],
          [bi('API-сервер повторяет события, потому что оператор не подтвердил их.', 'The API server repeats events because the operator has not acknowledged them.'), bi('Подписка watch не требует подтверждений; события порождает сама запись оператора.', 'A watch needs no acknowledgements; the events come from the operator’s own writes.')],
        ),
        ['deep.work-queue', 'deep.operator'],
      ),
    },
  ],
  explain: [
    {
      id: 'why-finalizer',
      prompt: bi('Объясните, зачем оператору finalizer, если в Kubernetes есть сборщик мусора.', 'Explain why an operator needs a finalizer when Kubernetes has a garbage collector.'),
      keyPoints: [
        bi('сборщик мусора убирает только объекты кластера по ссылкам на владельца', 'the garbage collector removes only cluster objects by owner references'),
        bi('ссылки на владельца действуют только внутри одного пространства имён', 'owner references work only within one namespace'),
        bi('внешние ресурсы может убрать только оператор, и finalizer задерживает удаление, пока он этого не сделал', 'only the operator can remove external resources, and a finalizer delays the delete until it has'),
      ],
    },
  ],
};
