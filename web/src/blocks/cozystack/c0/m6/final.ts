// Module 6 summary: a recap and the module quiz (six items of five kinds,
// with a bugfind on a node maintenance script as the application item).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, S, VERIFIED, mcq, options, src, text } from '../m5/shared';

export const M6_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.m6f-where-store',
    kind: 'match',
    prompt: bi('Сопоставьте данные финансовой команды с тем, где их лучше хранить в Cozystack.', 'Match each kind of the finance team’s data with where to keep it in Cozystack.'),
    pairs: [
      { id: 'db', left: bi('том экземпляра базы Postgres', 'the volume of a Postgres instance'), right: bi('класс local, реплику делает сама база', 'the local class, the database keeps its own replica') },
      { id: 'vm', left: bi('единственный диск виртуальной машины', 'the only disk of a virtual machine'), right: bi('класс replicated, копии делает DRBD', 'the replicated class, DRBD makes the copies') },
      { id: 's3', left: bi('архивы сборок, которые конвейер сборки выгружает по S3', 'build archives that the CI pipeline uploads over S3'), right: bi('приложение Bucket на SeaweedFS', 'a Bucket application on SeaweedFS') },
    ],
    explain: bi(
      'Копии нужны один раз, а не дважды. PostgreSQL сам поддерживает реплику на другом узле, поэтому её тому хватает класса local; у машины другой копии нет, поэтому её диску нужен класс replicated с копиями DRBD; файлы, которые выгружают по S3, кладут в бакет.',
      'Copies are needed once, not twice. A database keeps its own replica on another node, so the local class is enough for its volume; a machine has no other copy, so its disk needs the replicated class with DRBD copies; files uploaded over S3 go into a bucket.',
    ),
    concepts: ['cozy.storage-class-local-replicated', 'cozy.drbd', 'cozy.bucket', 'cozy.seaweedfs'],
  },
  {
    id: 'cozy.q.m6f-maintenance-bug',
    kind: 'bugfind',
    prompt: bi(
      'Коллега написал порядок обслуживания узла `srv2`: после замены памяти узел должен вернуться в работу с тем же именем. В какой строке ошибка?',
      'A colleague wrote down the maintenance steps for the `srv2` node: after the memory is replaced, the node must return to work under the same name. Which line has the bug?',
    ),
    code: 'kubectl get virtualmachineinstances.kubevirt.io -A -o wide\nkubectl drain srv2 --ignore-daemonsets --delete-emptydir-data\nkubectl get virtualmachineinstances.kubevirt.io -A -o wide\nnode fail srv2\nkubectl delete node srv2',
    lang: 'sh',
    bug: [5],
    why: {
      1: bi('Перед обслуживанием полезно увидеть, какие машины работают на узле. Строка верна.', 'Before maintenance it helps to see which machines run on the node. The line is correct.'),
      2: bi('Вывод узла закрывает его для подов и выселяет их, а машины переносятся живой миграцией. Строка верна.', 'Draining closes the node to pods and evicts them, and machines leave by live migration. The line is correct.'),
      3: bi('Повторный вывод подтверждает, что машины переехали на другие узлы. Строка верна.', 'Listing again confirms that the machines have moved to other nodes. The line is correct.'),
      4: bi('В лабораторной так выключают узел перед заменой памяти. Строка верна.', 'In the lab this is how a node is powered off before the memory is replaced. The line is correct.'),
      5: bi(
        'Удаление объекта Node убирает узел из кластера, а по условию он должен вернуться в работу. После обслуживания узел включают, и когда он снова Ready, открывают для подов командой `kubectl uncordon srv2`.',
        'Deleting the Node object removes the node from the cluster, while the task says it must return to work. After maintenance the node is powered on, and once it is Ready again it is opened to pods with `kubectl uncordon srv2`.',
      ),
    },
    concepts: ['k8s.drain', 'cozy.live-migration'],
  } as QuizItem,
  mcq(
    'cozy.q.m6f-failover-ready',
    bi(
      'Узел с основным экземпляром базы `orders` внезапно выключился, и через минуту основным экземпляром стала реплика, а узел пока не включили. Что показывают условия приложения `orders` и кластер CloudNativePG?',
      'The node with the primary of the `orders` database suddenly powered off, and a minute later the replica became the primary, while the node is still off. What do the conditions of the `orders` application and the CloudNativePG cluster show?',
    ),
    options(
      [bi('`Ready` и `WorkloadsReady` равны `True`, а кластер CloudNativePG показывает один готовый экземпляр из двух', '`Ready` and `WorkloadsReady` are `True`, and the CloudNativePG cluster shows one ready instance out of two'), bi('`Ready` повторяет HelmRelease, который отказ узла не меняет, а `WorkloadsReady` достаточно одного работающего экземпляра. Второй экземпляр ждёт свой том `local` на выключенном узле.', '`Ready` follows the HelmRelease, which a node failure does not change, and `WorkloadsReady` needs only one working instance. The second instance waits for its `local` volume on the powered-off node.')],
      [bi('`Ready` равно `False`, пока выключенный узел не включат снова', '`Ready` is `False` until the powered-off node is back'), bi('`Ready` говорит об установке чарта, то есть повторяет HelmRelease, а отказ узла релиз не меняет.', '`Ready` is about the chart installation, that is, it follows the HelmRelease, and a node failure does not change the release.')],
      [bi('Всё снова как до отказа: кластер CloudNativePG создал второй экземпляр на третьем узле и показывает два готовых экземпляра', 'Everything is as before the failure: the CloudNativePG cluster created the second instance on the third node and shows two ready instances'), bi('Том `local` второго экземпляра остался на выключенном узле, поэтому CloudNativePG не создаёт экземпляр в другом месте, а ждёт возвращения узла.', 'The second instance’s `local` volume stayed on the powered-off node, so CloudNativePG does not create the instance elsewhere but waits for the node to return.')],
    ),
    ['cozy.failover', 'cozy.app-conditions', 'cozy.storage-class-local-replicated'],
  ),
  {
    id: 'cozy.q.m6f-true',
    kind: 'multi',
    prompt: bi('Какие утверждения о сети и наблюдении в Cozystack 1.8 верны?', 'Which statements about networking and observability in Cozystack 1.8 are true?'),
    options: [
      { id: 'inherit', text: bi('Тенант без `ingress: true` публикует сайты через контроллер ближайшего предка', 'A tenant without `ingress: true` publishes its sites through the controller of its nearest ancestor'), correct: true, why: bi('Ingress — наследуемый сервис, и метка `namespace.cozystack.io/ingress` показывает, чей контроллер работает.', 'Ingress is an inherited service, and the `namespace.cozystack.io/ingress` label shows whose controller is used.') },
      { id: 'metallb', text: bi('Внешние адреса объектам Service типа LoadBalancer выдаёт MetalLB из пула администратора', 'MetalLB gives LoadBalancer Services their external addresses from the administrator’s pool'), correct: true, why: bi('На своих серверах нет провайдера, который выдал бы адрес, и эту работу делает MetalLB.', 'On your own servers there is no provider to give an address, so MetalLB does this work.') },
      { id: 'logs', text: bi('Журналы приложений тенанта видны в консоли', 'Logs of the tenant’s applications are shown in the console'), correct: true, why: bi('Это новшество 1.8: консоль читает журналы через прокси, который проверяет права.', 'This is new in 1.8: the console reads logs through a proxy that checks permissions.') },
      { id: 'kubectl-logs', text: bi('Администратор тенанта читает журналы подов командой `kubectl logs`', 'A tenant administrator reads pod logs with `kubectl logs`'), why: bi('Ни один уровень доступа тенанта не разрешает читать журналы подов через API Kubernetes.', 'No tenant access level allows reading pod logs through the Kubernetes API.') },
      { id: 'subnets', text: bi('Каждый тенант получает свою подсеть, и это отделяет его от соседей', 'Each tenant gets its own subnet, and that keeps it apart from its neighbors'), why: bi('Поды всех тенантов получают адреса из общей сети, а изоляцию дают политики Cilium.', 'Pods of all tenants get addresses from a shared network, and isolation comes from Cilium policies.') },
    ],
    concepts: ['cozy.tenant-ingress', 'cozy.metallb', 'cozy.tenant-monitoring', 'cozy.tenant-isolation'],
  },
  {
    id: 'cozy.q.m6f-failover-order',
    kind: 'order',
    prompt: bi('Расставьте по порядку, что происходит, когда выключается узел с основным экземпляром базы.', 'Put in order what happens when the node with the database primary powers off.'),
    steps: [
      { id: 'off', text: bi('Узел с основным экземпляром выключается', 'The node with the primary powers off') },
      { id: 'notice', text: bi('CloudNativePG замечает, что основной экземпляр не отвечает', 'CloudNativePG notices that the primary does not respond') },
      { id: 'promote', text: bi('Реплика с самыми свежими данными становится основным экземпляром', 'The replica with the freshest data becomes the primary') },
      { id: 'rw', text: bi('Service `-rw` начинает указывать на новый основной экземпляр', 'The `-rw` Service now points to the new primary') },
      { id: 'rejoin', text: bi('Узел включают, и прежний основной экземпляр возвращается репликой', 'The node is powered on, and the former primary returns as a replica') },
    ],
    concepts: ['cozy.failover'],
  },
  mcq(
    'cozy.q.m6f-bucket-ready',
    bi(
      'Консоль показывает бакет `artifacts` готовым, но конвейер сборки не может ничего в него выгрузить. Какое условие приложения скажет, существует ли бакет на самом деле?',
      'The console shows the `artifacts` bucket as ready, but the CI pipeline cannot upload anything to it. Which condition of the application tells whether the bucket really exists?',
    ),
    options(
      [bi('условие `WorkloadsReady`', 'the `WorkloadsReady` condition'), bi('Условие `WorkloadsReady` смотрит на саму заявку BucketClaim и показывает `BucketClaimNotReady`, если хранилище бакет не создало.', 'The `WorkloadsReady` condition looks at the BucketClaim itself and shows `BucketClaimNotReady` if the store did not create the bucket.')],
      [bi('условие `Ready`, по которому судит консоль', 'the `Ready` condition the console goes by'), bi('`Ready` говорит только о том, что релиз Helm установлен, поэтому по нему консоль и показывает бакет готовым.', '`Ready` says only that the Helm release is installed, which is why the console shows the bucket as ready.')],
      [bi('условие `Released` релиза Helm', 'the `Released` condition of the Helm release'), bi('`Released` тоже следит за релизом Helm и о самом бакете ничего не знает.', '`Released` also follows the Helm release and knows nothing about the bucket itself.')],
    ),
    ['cozy.bucket', 'cozy.app-conditions'],
  ),
];

export const m6Final: Lesson = {
  id: 'cozystack-fundamentals.m6-final',
  block: BLOCK,
  title: bi('Итоги модуля 6 и тест', 'Module 6 summary and quiz'),
  summary: bi(
    'Тест модуля проверяет, где и в скольких копиях лежат данные, как трафик доходит до приложений и как платформа продолжает работать при обслуживании и отказе узла.',
    'The module quiz checks where data is kept and in how many copies, how traffic reaches applications, and how the platform keeps working through node maintenance and node failure.',
  ),
  introduces: [],
  uses: ['cozy.drbd', 'cozy.bucket', 'cozy.seaweedfs', 'cozy.tenant-ingress', 'cozy.metallb', 'cozy.tenant-isolation', 'cozy.tenant-monitoring', 'cozy.failover', 'cozy.live-migration', 'cozy.storage-class-local-replicated', 'cozy.app-conditions', 'k8s.drain'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.storage, S.network, S.logs, S.cnpgFailover, S.kubevirtMigration]),
  sections: [
    text(
      'recap',
      'В этом модуле вы увидели, что обеспечивает надёжность облака на Cozystack. LINSTOR и DRBD хранят тома класса `replicated` в нескольких копиях, поэтому диск виртуальной машины сохраняется при потере сервера, а у базы данных собственные реплики на томах `local`. Файлы S3 лежат в бакетах на SeaweedFS тенанта или его предка. Трафик из интернета приходит на адрес, который выдал MetalLB, и контроллер ingress направляет его к приложениям, а политики Cilium не пускают соседние тенанты друг к другу. Наконец, вы сами вывели узел на обслуживание без остановки машины и провели базу через отказ узла с её основным экземпляром, после которого база до возвращения узла работала на одном экземпляре из двух. Машина на выключенном узле при этом не переезжает, а ждёт его возвращения: запустить её на другом узле платформа может, только когда отказавший узел изолирован. Тест ниже состоит из шести заданий, которые смешивают все уроки модуля.',
      'In this module you saw what the reliability of a cloud on Cozystack rests on. LINSTOR and DRBD keep `replicated` volumes in several copies, so a virtual machine’s disk is kept when a server is lost, while a database has its own replicas on `local` volumes. S3 files sit in buckets on the SeaweedFS of the tenant or its ancestor. Traffic from the internet arrives at an address MetalLB gave out, and the ingress controller sends it to applications, while Cilium policies keep sibling tenants away from each other. Finally, you drained a node yourself without stopping a machine and took the database through the failure of the node with its primary, after which the database ran on one instance out of two until the node came back. A machine on the powered-off node does not move meanwhile but waits for the node to return: the platform can start it on another node only once the failed node is fenced. The quiz below has six items that mix all the lessons of the module.',
      'review',
    ),
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Тест модуля 6', 'Module 6 quiz'), items: M6_FINAL_QUIZ.map((q) => q.id) },
    text(
      'transfer',
      'Прежде чем идти дальше, приложите модуль к своей работе. Ответьте себе на три вопроса, записывать ответы никуда не нужно:\n\n1. Какие базы данных вашей компании ведут собственные реплики и могли бы лежать на томах `local`, а каким данным нужны копии тома на других серверах?\n2. Какой сервер у вас придётся выводить на обслуживание в ближайшие месяцы, и какие машины и экземпляры баз окажутся на нём в этот момент?\n3. Сколько минут недоступности записи в базу ваши сервисы переносят при отказе сервера, и хватит ли им асинхронной репликации или нужна синхронная?',
      'Before you go on, apply the module to your own work. Answer three questions for yourself; there is no need to write the answers down:\n\n1. Which databases in your company keep their own replicas and could sit on `local` volumes, and which data needs copies of its volume on other servers?\n2. Which of your servers will have to be drained for maintenance in the coming months, and which machines and database instances will be on it at that moment?\n3. How many minutes without writes to the database can your services tolerate when a server fails, and is asynchronous replication enough for them or do they need synchronous replication?',
      'review',
      ['Как это выглядит у вас', 'In your own work'],
    ),
  ],
};
