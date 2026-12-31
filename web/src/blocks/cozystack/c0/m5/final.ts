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
      { id: 'vmdisk', text: bi('В тенанте создаётся VMDisk с источником `http`', 'A VMDisk with an `http` source is created in the tenant') },
      { id: 'dv', text: bi('CDI скачивает образ, и DataVolume доходит до фазы `Succeeded`', 'CDI downloads the image, and the DataVolume reaches the `Succeeded` phase') },
      { id: 'vmi', text: bi('Диск готов, и KubeVirt создаёт VirtualMachineInstance, работающий экземпляр машины', 'The disk is ready, and KubeVirt creates the VirtualMachineInstance, the running instance of the machine') },
      { id: 'pod', text: bi('Скедулер ставит под virt-launcher на узел, и машина загружается', 'The scheduler places the virt-launcher pod on a node, and the machine boots') },
    ],
    explain: bi(
      'Диск и машина — два приложения, и машина запускается только с готовым диском. Объект VirtualMachine платформа создаёт сразу после заказа VMInstance, даже если CDI ещё наполняет том, но работающий экземпляр VirtualMachineInstance KubeVirt создаёт, только когда DataVolume дошёл до фазы `Succeeded`. Сама машина появляется на узле тогда же, когда туда попадает её под virt-launcher.',
      'The disk and the machine are two applications, and the machine starts only with a ready disk. The platform creates the VirtualMachine object right after the VMInstance is ordered, even while CDI is still filling the volume, but KubeVirt creates the running VirtualMachineInstance only once the DataVolume has reached the `Succeeded` phase. The machine appears on a node when its virt-launcher pod lands there.',
    ),
    concepts: ['cozy.vmdisk', 'cozy.cdi', 'cozy.vminstance', 'cozy.virt-launcher'],
  },
  {
    id: 'cozy.q.m5f-local-bug',
    kind: 'bugfind',
    prompt: bi(
      'Машина `billing` должна продолжать работать, когда её узел выводят на обслуживание. Коллега приготовил для неё манифест диска VMDisk `billing`. Какая строка этому помешает?',
      'The `billing` machine must keep running when its node is drained for maintenance. A colleague prepared the manifest of the `billing` VMDisk for it. Which line will get in the way?',
    ),
    code: 'apiVersion: apps.cozystack.io/v1alpha1\nkind: VMDisk\nmetadata:\n  name: billing\n  namespace: tenant-academy\nspec:\n  source:\n    http:\n      url: https://images.example.org/billing-2014.qcow2\n  storage: 20Gi\n  storageClass: local',
    lang: 'yaml',
    bug: [11],
    why: {
      2: bi('Диск машины описывает приложение `VMDisk`. Строка верна.', 'A machine’s disk is described by the `VMDisk` application. The line is correct.'),
      8: bi('Источник `http` скачивает образ по ссылке, и на переезд машины он не влияет. Строка верна.', 'The `http` source downloads the image from a URL and does not affect moving the machine. The line is correct.'),
      10: bi('Размер диска на переезд машины не влияет. Строка верна.', 'The disk size does not affect moving the machine. The line is correct.'),
      11: bi(
        'С классом `local` машина не запустится вовсе. Для диска VMDisk заказывается том в режиме ReadWriteMany, а LINSTOR выдаёт такой том только классу с копиями DRBD, поэтому заявка останется в Pending. Нужен класс `replicated`, и выбирать его надо сразу: поле `storageClass` у VMDisk после создания менять нельзя.',
        'With the `local` class the machine will not start at all. A VMDisk asks for a ReadWriteMany volume, and LINSTOR provides one only in a class with DRBD copies, so the claim stays Pending. The class must be `replicated`, and it has to be chosen at once: the `storageClass` field of a VMDisk cannot be changed after creation.',
      ),
    },
    concepts: ['cozy.live-migration', 'cozy.storage-class-local-replicated'],
  } as QuizItem,
  mcq(
    'cozy.q.m5f-drain-vm',
    bi(
      'Машина `demo` работает на узле `srv1`, её диск лежит в классе `replicated`. Администратор выполняет `kubectl drain srv1 --ignore-daemonsets --delete-emptydir-data`. Что покажет `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy` через минуту?',
      'The `demo` machine runs on the `srv1` node, and its disk is in the `replicated` class. The administrator runs `kubectl drain srv1 --ignore-daemonsets --delete-emptydir-data`. What will `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy` show a minute later?',
    ),
    options(
      [bi('Тот же экземпляр `vm-instance-demo` в фазе `Running`, но в столбце `NODENAME` другой узел', 'The same instance `vm-instance-demo` in the `Running` phase, but with another node in the `NODENAME` column'), bi('KubeVirt перенёс работающую машину живой миграцией: экземпляр тот же, его возраст не сбросился, сменился только узел.', 'KubeVirt moved the running machine by live migration: the instance is the same, its age did not reset, only the node changed.')],
      [bi('Новый экземпляр с возрастом в несколько секунд: машину остановили и запустили на другом узле', 'A new instance a few seconds old: the machine was stopped and started on another node'), bi('Машину не останавливают: том `replicated` доступен с любого узла, поэтому она переезжает живой миграцией. С диском в классе `local` машина не дошла бы и до запуска: такой класс не выдаёт том в режиме ReadWriteMany, который заказывается для диска машины.', 'The machine is not stopped: a `replicated` volume is reachable from any node, so it moves by live migration. With a disk in the `local` class the machine would never have started: that class does not provide the ReadWriteMany volume a machine’s disk asks for.')],
      [bi('Прежний экземпляр на `srv1`: drain отказывается выселять поды виртуальных машин', 'The old instance on `srv1`: drain will not evict virtual machine pods'), bi('Drain выселяет и под virt-launcher, а KubeVirt превращает это выселение в живую миграцию.', 'Drain evicts the virt-launcher pod too, and KubeVirt turns that eviction into a live migration.')],
    ),
    ['cozy.live-migration', 'k8s.drain'],
  ),
  {
    id: 'cozy.q.m5f-tenant-k8s',
    kind: 'multi',
    prompt: bi('Какие утверждения о кластере тенанта в Cozystack 1.8 верны?', 'Which statements about a tenant cluster in Cozystack 1.8 are true?'),
    options: [
      { id: 'kamaji', text: bi('Control plane кластера тенанта работает подами в кластере платформы', 'The tenant cluster’s control plane runs as pods in the platform cluster'), correct: true, why: bi('Так control plane запускает Kamaji.', 'This is how Kamaji runs the control plane.') },
      { id: 'etcd', text: bi('У каждого нового кластера свой etcd', 'Every new cluster has its own etcd'), correct: true, why: bi('Это новшество версии 1.8: EtcdCluster `kubernetes-<кластер>-etcd`.', 'This is new in version 1.8: the EtcdCluster `kubernetes-<cluster>-etcd`.') },
      { id: 'workers', text: bi('Рабочие узлы кластера тенанта — виртуальные машины Talos, созданные Cluster API', 'The tenant cluster’s worker nodes are Talos virtual machines created by Cluster API'), correct: true, why: bi('Машины задают пулы `KubernetesNodes`, а создаёт и заменяет их Cluster API.', 'The `KubernetesNodes` pools define the machines, and Cluster API creates and replaces them.') },
      { id: 'cp-vm', text: bi('Для control plane кластера тенанта заказываются три отдельные виртуальные машины', 'Three separate virtual machines are ordered for the tenant cluster’s control plane'), why: bi('Отдельных машин под control plane нет, Kamaji запускает его подами.', 'There are no separate machines for the control plane; Kamaji runs it as pods.') },
      { id: 'admin', text: bi('Пользователи кластера тенанта получают права администратора кластера платформы', 'Users of the tenant cluster get administrator permissions in the platform cluster'), why: bi('Права администратора команда получает только в своём кластере, и кластер платформы ей недоступен.', 'The team gets administrator permissions only in its own cluster, and the platform cluster stays out of its reach.') },
    ],
    concepts: ['cozy.tenant-kubernetes', 'cozy.kamaji', 'cozy.cluster-api'],
  },
  mcq(
    'cozy.q.m5f-choose-db',
    bi('Аналитикам «Веллума» нужна база PostgreSQL для отчётов. Что посоветовать им заказать, чтобы обновления и реплики не легли на их команду?', 'Vellum’s analysts need a PostgreSQL database for reports. What should they order so that upgrades and replicas do not fall on their team?'),
    options(
      [bi('Приложение Postgres из каталога', 'The Postgres application from the catalog'), bi('Это управляемая услуга: реплики и обновления берёт на себя платформа, а резервные копии она делает, когда их включили в заказе.', 'This is a managed service: the platform takes over replicas and upgrades, and it makes backups once they are turned on in the order.')],
      [bi('Виртуальную машину с Ubuntu и установить PostgreSQL на неё самим', 'A virtual machine with Ubuntu, and install PostgreSQL on it themselves'), bi('Тогда обновления, реплики и резервные копии останутся на команде аналитиков, а этого они и хотят избежать.', 'Then upgrades, replicas and backups stay with the analysts’ team, which is what they want to avoid.')],
      [bi('Собственный кластер `kubernetes` и поставить в него оператор PostgreSQL', 'A `kubernetes` cluster of their own, and install a PostgreSQL operator in it'), bi('Кластер добавит команде заботу о самом кластере и об операторе, хотя ей нужна только база.', 'A cluster leaves the team looking after the cluster and the operator, when all it needs is a database.')],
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
      { id: 'kcp', left: bi('поды control plane кластера тенанта', 'control-plane pods of a tenant cluster'), right: bi('Kamaji, по приложению kubernetes', 'Kamaji, from the kubernetes application') },
    ],
    explain: bi(
      'Сами вы создаёте только приложение. Всё остальное по цепочке создают другие участники: чарт приложения VMDisk создаёт DataVolume, KubeVirt запускает под virt-launcher для объекта VirtualMachineInstance, а Kamaji запускает поды control plane по приложению kubernetes.',
      'You create only the application yourself. Everything else is created down the chain by others: the VMDisk application chart creates the DataVolume, KubeVirt starts the virt-launcher pod for the VirtualMachineInstance object, and Kamaji starts the control-plane pods for the kubernetes application.',
    ),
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
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.vmInstance, S.vmDisk, S.kubernetes, S.kubernetesNodes]),
  sections: [
    text(
      'recap',
      'В этом модуле вы увидели, что виртуальная машина в Cozystack складывается из двух приложений каталога. VMDisk хранит данные в томе, который наполняет CDI, а VMInstance задаёт размер и профиль машины, процесс которой KubeVirt запускает в поде virt-launcher. Поскольку машина для Kubernetes — под, её размещает скедулер, учитывает квота тенанта, а при выводе узла на обслуживание она переносится живой миграцией, если её диск лежит в классе `replicated`. Кластер тенанта собран из тех же деталей: его control plane работает подами благодаря Kamaji, а рабочими узлами служат виртуальные машины Talos, которые создаёт Cluster API. Тест ниже состоит из шести заданий, которые смешивают все уроки модуля.',
      'In this module you saw that a virtual machine in Cozystack is made of two catalog applications. VMDisk keeps the data in a volume that CDI fills, and VMInstance sets the size and profile of the machine whose process KubeVirt runs in a virt-launcher pod. Because to Kubernetes the machine is a pod, the scheduler places it, the tenant’s quota counts it, and when its node is drained it leaves by live migration if its disk is in the `replicated` class. A tenant cluster is built of the same parts: its control plane runs as pods thanks to Kamaji, and its worker nodes are Talos virtual machines that Cluster API creates. The quiz below has six items that mix all the lessons of the module.',
      'review',
    ),
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Тест модуля 5', 'Module 5 quiz'), items: M5_FINAL_QUIZ.map((q) => q.id) },
    text(
      'transfer',
      'Прежде чем идти дальше, приложите модуль к своей работе. Ответьте себе на три вопроса, записывать ответы никуда не нужно:\n\n1. Какие программы в вашей компании не переносятся в контейнер и стали бы виртуальными машинами, и в каком классе хранения вы заказали бы их диски, чтобы машины не останавливались при обслуживании серверов?\n2. Какой из ваших команд понадобился бы собственный кластер Kubernetes, а какой хватило бы приложения из каталога или виртуальной машины?\n3. Сколько процессоров и памяти такой кластер занял бы в квоте тенанта, если сложить поды control plane, участников etcd и рабочие машины?',
      'Before you go on, apply the module to your own work. Answer three questions for yourself; there is no need to write the answers down:\n\n1. Which programs in your company cannot move into a container and would become virtual machines, and which storage class would you order their disks in so that the machines keep running during server maintenance?\n2. Which of your teams would need a Kubernetes cluster of its own, and for which would a catalog application or a virtual machine be enough?\n3. How much CPU and memory would such a cluster take from the tenant quota, adding up the control plane pods, the etcd members and the worker machines?',
      'review',
      ['Как это выглядит у вас', 'In your own work'],
    ),
  ],
};
