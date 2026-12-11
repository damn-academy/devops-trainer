// Module 5 summary: a recap and the module quiz (six items of five kinds,
// with a bugfind on a VMDisk manifest as the application item).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, S, VERIFIED, mcq, options, src, text } from './shared';

export const M5_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.m5f-vm-path',
    kind: 'order',
    prompt: bi('Расставьте по порядку, что происходит от заказа диска до работающей виртуальной машины.', 'Put in order what happens from ordering the disk to a running virtual machine.'),
    steps: [
      { id: 'vmdisk', text: bi('В тенанте создаётся VMDisk с источником `http`.', 'A VMDisk with an `http` source is created in the tenant.') },
      { id: 'dv', text: bi('CDI скачивает образ, и DataVolume доходит до фазы `Succeeded`.', 'CDI downloads the image, and the DataVolume reaches phase `Succeeded`.') },
      { id: 'vmi', text: bi('Из VMInstance платформа создаёт объект VirtualMachine системы KubeVirt.', 'From the VMInstance the platform creates a KubeVirt VirtualMachine object.') },
      { id: 'pod', text: bi('Планировщик ставит под virt-launcher на узел, и машина загружается.', 'The scheduler places the virt-launcher pod on a node, and the machine boots.') },
    ],
    explain: bi(
      'Диск и машина — два приложения, и машина запускается только с готовым диском: пока CDI не наполнил том, KubeVirt её не стартует. Сама машина появляется на узле тогда же, когда туда попадает её под virt-launcher.',
      'The disk and the machine are two applications, and the machine starts only with a ready disk: until CDI fills the volume, KubeVirt does not start it. The machine appears on a node when its virt-launcher pod lands there.',
    ),
    concepts: ['cozy.vmdisk', 'cozy.cdi', 'cozy.vminstance', 'cozy.virt-launcher'],
  },
  {
    id: 'cozy.q.m5f-local-bug',
    kind: 'bugfind',
    prompt: bi(
      'Машина `billing` должна переживать обслуживание узлов без остановки. Коллега приготовил для неё манифест диска VMDisk `billing`. Какая строка этому помешает?',
      'The machine `billing` must survive node maintenance without stopping. A colleague prepared the manifest of the VMDisk `billing` for it. Which line will get in the way?',
    ),
    code: 'apiVersion: apps.cozystack.io/v1alpha1\nkind: VMDisk\nmetadata:\n  name: billing\n  namespace: tenant-academy\nspec:\n  source:\n    http:\n      url: https://images.example.org/billing-2014.qcow2\n  storage: 20Gi\n  storageClass: local',
    lang: 'yaml',
    bug: [11],
    why: {
      2: bi('Диск машины описывает приложение `VMDisk`. Строка верна.', 'A machine’s disk is described by the `VMDisk` application. The line is correct.'),
      8: bi('Источник `http` скачивает образ по ссылке, и на переезд машины он не влияет. Строка верна.', 'The `http` source downloads the image from a URL and does not affect moving the machine. The line is correct.'),
      10: bi('Размер диска на переезд машины не влияет. Строка верна.', 'The disk size does not affect moving the machine. The line is correct.'),
      11: bi(
        'Том класса `local` лежит на одном узле, и новый под virt-launcher на другом узле не сможет его подключить, поэтому живой миграции не будет. Нужен класс `replicated`, и выбирать его надо сразу: поле `storageClass` у VMDisk после создания менять нельзя.',
        'A `local` volume sits on one node, and a new virt-launcher pod on another node cannot attach it, so there will be no live migration. The class must be `replicated`, and it has to be chosen at once: the `storageClass` field of a VMDisk cannot be changed after creation.',
      ),
    },
    concepts: ['cozy.live-migration', 'cozy.storage-class-local-replicated'],
  } as QuizItem,
  mcq(
    'cozy.q.m5f-drain-vm',
    bi(
      'Машина `demo` работает на узле `srv1`, её диск лежит в классе `replicated`. Администратор выполняет `kubectl drain srv1 --ignore-daemonsets --delete-emptydir-data`. Что покажет `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy` через минуту?',
      'The machine `demo` runs on node `srv1`, and its disk is in the `replicated` class. The administrator runs `kubectl drain srv1 --ignore-daemonsets --delete-emptydir-data`. What will `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy` show a minute later?',
    ),
    options(
      [bi('Тот же экземпляр `vm-instance-demo` в фазе `Running`, но в столбце `NODENAME` другой узел.', 'The same instance `vm-instance-demo` in phase `Running`, but with another node in the `NODENAME` column.'), bi('KubeVirt перенёс работающую машину живой миграцией: экземпляр тот же, его возраст не сбросился, сменился только узел.', 'KubeVirt moved the running machine by live migration: the instance is the same, its age did not reset, only the node changed.')],
      [bi('Новый экземпляр с возрастом в несколько секунд: машину остановили и запустили на другом узле.', 'A new instance a few seconds old: the machine was stopped and started on another node.'), bi('Так было бы с диском в классе `local`. Том `replicated` доступен с любого узла, поэтому машина переезжает без остановки.', 'That would happen with a disk in the `local` class. A `replicated` volume is reachable from any node, so the machine moves without stopping.')],
      [bi('Прежний экземпляр на `srv1`: drain отказывается выселять поды виртуальных машин.', 'The old instance on `srv1`: drain refuses to evict virtual machine pods.'), bi('Drain выселяет и под virt-launcher, а KubeVirt превращает это выселение в живую миграцию.', 'Drain evicts the virt-launcher pod too, and KubeVirt turns that eviction into a live migration.')],
    ),
    ['cozy.live-migration', 'k8s.drain'],
  ),
  {
    id: 'cozy.q.m5f-tenant-k8s',
    kind: 'multi',
    prompt: bi('Какие утверждения о кластере тенанта в Cozystack 1.8 верны? Отметьте все подходящие пункты.', 'Which statements about a tenant cluster in Cozystack 1.8 are true? Select all that apply.'),
    options: [
      { id: 'kamaji', text: bi('Его control plane работает подами в управляющем кластере.', 'Its control plane runs as pods in the management cluster.'), correct: true, why: bi('Так control plane запускает Kamaji.', 'This is how Kamaji runs the control plane.') },
      { id: 'etcd', text: bi('У каждого нового кластера свой etcd.', 'Every new cluster has its own etcd.'), correct: true, why: bi('Это новшество версии 1.8: EtcdCluster `kubernetes-<кластер>-etcd`.', 'This is new in version 1.8: the EtcdCluster `kubernetes-<cluster>-etcd`.') },
      { id: 'workers', text: bi('Его рабочие узлы — виртуальные машины Talos, созданные Cluster API.', 'Its worker nodes are Talos virtual machines created by Cluster API.'), correct: true, why: bi('Машины задают пулы `KubernetesNodes`, а создаёт и заменяет их Cluster API.', 'The `KubernetesNodes` pools define the machines, and Cluster API creates and replaces them.') },
      { id: 'cp-vm', text: bi('Для его control plane заказываются три отдельные виртуальные машины.', 'Three separate virtual machines are ordered for its control plane.'), why: bi('Отдельных машин под control plane нет, Kamaji держит его подами.', 'There are no separate machines for the control plane; Kamaji keeps it as pods.') },
      { id: 'admin', text: bi('Его пользователи получают права администратора управляющего кластера.', 'Its users get administrator rights in the management cluster.'), why: bi('Права администратора команда получает только в своём кластере, и управляющий кластер ей недоступен.', 'The team gets administrator rights only in its own cluster, and the management cluster stays out of its reach.') },
    ],
    concepts: ['cozy.tenant-kubernetes', 'cozy.kamaji', 'cozy.cluster-api'],
  },
  mcq(
    'cozy.q.m5f-choose-db',
    bi('Аналитикам «Веллума» нужна база PostgreSQL для отчётов. Что посоветовать им заказать, чтобы обновления и реплики не легли на их команду?', 'Vellum’s analysts need a PostgreSQL database for reports. What should they order so that upgrades and replicas do not fall on their team?'),
    options(
      [bi('Приложение Postgres из каталога.', 'The Postgres application from the catalog.'), bi('Готовая услуга, у которой реплики, обновления и резервные копии берёт на себя платформа.', 'A ready service: the platform takes over replicas, upgrades and backups.')],
      [bi('Виртуальную машину с Ubuntu и установить PostgreSQL на неё самим.', 'A virtual machine with Ubuntu, and install PostgreSQL on it themselves.'), bi('Тогда обновления, реплики и резервные копии останутся на команде аналитиков, а этого они и хотят избежать.', 'Then upgrades, replicas and backups stay with the analysts’ team, which is what they want to avoid.')],
      [bi('Собственный кластер `kubernetes` и поставить в него оператор PostgreSQL.', 'A `kubernetes` cluster of their own, and install a PostgreSQL operator in it.'), bi('Кластер добавит команде заботу о самом кластере и об операторе, хотя ей нужна только база.', 'A cluster adds the care of the cluster and the operator to the team, while it only needs a database.')],
    ),
    ['cozy.managed-service', 'cozy.tenant-kubernetes'],
  ),
  {
    id: 'cozy.q.m5f-who-creates',
    kind: 'match',
    prompt: bi('Сопоставьте объект с тем, кто его создаёт.', 'Match each object with what creates it.'),
    pairs: [
      { id: 'vmdisk', left: 'VMDisk cirros', right: bi('вы, в консоли или через kubectl', 'you, in the console or with kubectl') },
      { id: 'dv', left: 'DataVolume vm-disk-cirros', right: bi('платформа, из чарта приложения VMDisk', 'the platform, from the VMDisk application chart') },
      { id: 'launcher', left: 'Pod virt-launcher-vm-instance-demo-…', right: bi('KubeVirt, по объекту VirtualMachineInstance', 'KubeVirt, from the VirtualMachineInstance object') },
      { id: 'kcp', left: bi('поды control plane кластера тенанта', 'control-plane pods of a tenant cluster'), right: bi('Kamaji, по приложению `kubernetes`', 'Kamaji, from the `kubernetes` application') },
    ],
    concepts: ['cozy.vmdisk', 'cozy.cdi', 'cozy.virt-launcher', 'cozy.kamaji'],
  },
];

export const m5Final: Lesson = {
  id: 'cozystack-fundamentals.m5-final',
  block: BLOCK,
  title: bi('Итоги модуля 5 и тест', 'Module 5 summary and quiz'),
  summary: bi(
    'Тест модуля проверяет, как складываются в одно целое диск и машина, живая миграция и кластер тенанта и когда команде нужно каждое из них.',
    'The module quiz checks how the disk and the machine, live migration and the tenant cluster fit together, and when a team needs each of them.',
  ),
  introduces: [],
  uses: ['cozy.vmdisk', 'cozy.vminstance', 'cozy.cdi', 'cozy.virt-launcher', 'cozy.live-migration', 'cozy.tenant-kubernetes', 'cozy.kamaji', 'cozy.cluster-api', 'cozy.managed-service', 'cozy.storage-class-local-replicated', 'k8s.drain'],
  tier: 'core',
  minutes: 10,
  verifiedVersion: VERIFIED,
  sources: src([S.vmInstance, S.vmDisk, S.kubernetes, S.kubernetesNodes]),
  sections: [
    text(
      'recap',
      'В этом модуле вы увидели, что виртуальная машина в Cozystack складывается из двух приложений каталога. VMDisk хранит данные в томе, который наполняет CDI, а VMInstance задаёт размер и профиль машины, процесс которой KubeVirt запускает в поде virt-launcher. Поскольку машина для Kubernetes под, её размещает планировщик, учитывает квота тенанта, а при выводе узла на обслуживание она уезжает живой миграцией, если её диск лежит в классе `replicated`. Кластер тенанта собран из тех же деталей: его control plane работает подами благодаря Kamaji, а рабочими узлами служат виртуальные машины Talos, которые создаёт Cluster API. Тест ниже состоит из шести заданий, которые смешивают все уроки модуля.',
      'In this module you saw that a virtual machine in Cozystack is made of two catalog applications. VMDisk keeps the data in a volume that CDI fills, and VMInstance sets the size and profile of the machine whose process KubeVirt runs in a virt-launcher pod. Because to Kubernetes the machine is a pod, the scheduler places it, the tenant’s quota counts it, and when its node is drained it leaves by live migration if its disk is in the `replicated` class. A tenant cluster is built of the same parts: its control plane runs as pods thanks to Kamaji, and its worker nodes are Talos virtual machines that Cluster API creates. The quiz below has six items that mix all the lessons of the module.',
      'review',
    ),
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Тест модуля 5', 'Module 5 quiz'), items: M5_FINAL_QUIZ.map((q) => q.id) },
  ],
};
