// Module 6 wrap-up: a recap and the module quiz (six items of five kinds,
// with a bugfind on a node maintenance script as the application item).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, S, VERIFIED, mcq, options, src, text } from '../m5/shared';

export const M6_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.m6f-where-store',
    kind: 'match',
    prompt: bi('Сопоставьте данные клиента с тем, где их лучше хранить в Cozystack.', 'Match each kind of the client’s data with where to keep it in Cozystack.'),
    pairs: [
      { id: 'db', left: bi('том экземпляра базы Postgres', 'the volume of a Postgres instance'), right: bi('класс `local`, копии делает сама база', 'the `local` class, the database makes the copies') },
      { id: 'vm', left: bi('единственный диск виртуальной машины', 'the only disk of a virtual machine'), right: bi('класс `replicated`, копии делает DRBD', 'the `replicated` class, DRBD makes the copies') },
      { id: 's3', left: bi('архивы сборок, которые CI выгружает по S3', 'build archives that CI uploads over S3'), right: bi('приложение Bucket на SeaweedFS', 'a Bucket application on SeaweedFS') },
    ],
    concepts: ['cozy.storage-class-local-replicated', 'cozy.drbd', 'cozy.bucket'],
  },
  {
    id: 'cozy.q.m6f-maintenance-bug',
    kind: 'bugfind',
    prompt: bi(
      'Коллега написал порядок обслуживания узла `srv2`: после замены памяти узел должен вернуться в работу с тем же именем. В какой строке ошибка?',
      'A colleague wrote down the maintenance steps for node `srv2`: after the memory is replaced, the node must return to work under the same name. Which line has the bug?',
    ),
    code: 'kubectl get virtualmachineinstances.kubevirt.io -A -o wide\nkubectl drain srv2 --ignore-daemonsets --delete-emptydir-data\nkubectl get virtualmachineinstances.kubevirt.io -A -o wide\nnode fail srv2\nkubectl delete node srv2',
    lang: 'sh',
    bug: [5],
    why: {
      1: bi('Перед обслуживанием полезно увидеть, какие машины работают на узле. Строка верна.', 'Before maintenance it helps to see which machines run on the node. The line is right.'),
      2: bi('Вывод узла закрывает его для подов и выселяет их, а машины уезжают живой миграцией. Строка верна.', 'Draining closes the node to pods and evicts them, and machines leave by live migration. The line is right.'),
      3: bi('Повторный вывод подтверждает, что машины переехали на другие узлы. Строка верна.', 'Listing again confirms that the machines have moved to other nodes. The line is right.'),
      4: bi('В лабораторной так выключают узел перед заменой памяти. Строка верна.', 'In the lab this is how a node is powered off before the memory is replaced. The line is right.'),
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
      'Узел с основным экземпляром базы `orders` внезапно выключился. Что покажет условие `Ready` приложения `orders` в первые секунды после отказа и через минуту?',
      'The node with the primary of the database `orders` suddenly powered off. What will the application’s `Ready` condition show in the first seconds after the failure and a minute later?',
    ),
    options(
      [bi('Сначала `False`, потом снова `True` с новым основным экземпляром.', 'First `False`, then `True` again with the new primary instance.'), bi('Отказ без предупреждения даёт короткий перерыв: CloudNativePG сначала замечает, что основной экземпляр не отвечает, и только потом переключает запись на реплику.', 'A failure without warning gives a short break: CloudNativePG first notices that the primary does not answer, and only then switches writes to the replica.')],
      [bi('Всё время `True`, потому что у базы есть реплика на другом узле.', '`True` all the time, because the database has a replica on another node.'), bi('Реплика не принимает запись, пока её не назначат основной, поэтому короткий перерыв есть.', 'A replica takes no writes until it is promoted, so there is a short break.')],
      [bi('`False` всё время, пока выключенный узел не включат снова.', '`False` the whole time until the powered-off node is back.'), bi('Переключению не нужен прежний узел: CloudNativePG назначает основной реплику на другом узле.', 'The failover does not need the old node: CloudNativePG promotes the replica on another node.')],
    ),
    ['cozy.failover', 'cozy.app-conditions'],
  ),
  {
    id: 'cozy.q.m6f-true',
    kind: 'multi',
    prompt: bi('Какие утверждения о сети и наблюдении в Cozystack 1.8 верны? Отметьте все верные.', 'Which statements about networking and observability in Cozystack 1.8 are true? Tick every true one.'),
    options: [
      { id: 'inherit', text: bi('Тенант без `ingress: true` публикует сайты через контроллер ближайшего предка.', 'A tenant without `ingress: true` publishes its sites through the controller of its nearest ancestor.'), correct: true, why: bi('Ingress — наследуемый сервис, и метка `namespace.cozystack.io/ingress` показывает, чей контроллер работает.', 'Ingress is an inherited service, and the label `namespace.cozystack.io/ingress` shows whose controller is used.') },
      { id: 'metallb', text: bi('Внешние адреса сервисов LoadBalancer выдаёт MetalLB из пула администратора.', 'MetalLB gives LoadBalancer services their external addresses from the administrator’s pool.'), correct: true, why: bi('На своих серверах нет провайдера, который выдал бы адрес, и эту работу делает MetalLB.', 'On your own servers there is no provider to give an address, so MetalLB does this work.') },
      { id: 'logs', text: bi('Журналы приложений тенанта видны в консоли.', 'Logs of the tenant’s applications are shown in the console.'), correct: true, why: bi('Это новшество 1.8: консоль читает журналы через прокси, который проверяет права.', 'This is new in 1.8: the console reads logs through a proxy that checks rights.') },
      { id: 'kubectl-logs', text: bi('Администратор тенанта читает журналы подов командой `kubectl logs`.', 'A tenant administrator reads pod logs with `kubectl logs`.'), why: bi('Ни один уровень доступа тенанта не разрешает читать журналы подов через API Kubernetes.', 'No tenant access level allows reading pod logs through the Kubernetes API.') },
      { id: 'subnets', text: bi('Каждый тенант получает свою подсеть, и это отделяет его от соседей.', 'Each tenant gets its own subnet, and that keeps it apart from its neighbours.'), why: bi('Поды всех тенантов получают адреса из общей сети, а изоляцию дают политики Cilium.', 'Pods of all tenants get addresses from a shared network, and isolation comes from Cilium policies.') },
    ],
    concepts: ['cozy.tenant-ingress', 'cozy.metallb', 'cozy.tenant-monitoring', 'cozy.tenant-isolation'],
  },
  {
    id: 'cozy.q.m6f-failover-order',
    kind: 'order',
    prompt: bi('Расставьте по порядку, что происходит, когда выключается узел с основным экземпляром базы.', 'Put in order what happens when the node with the database primary powers off.'),
    steps: [
      { id: 'off', text: bi('Узел с основным экземпляром выключается.', 'The node with the primary powers off.') },
      { id: 'notice', text: bi('CloudNativePG замечает, что основной экземпляр не отвечает.', 'CloudNativePG notices that the primary does not answer.') },
      { id: 'promote', text: bi('Реплика с самыми свежими данными становится основным экземпляром.', 'The replica with the freshest data becomes the primary.') },
      { id: 'rw', text: bi('Сервис `-rw` начинает вести к новому основному экземпляру.', 'The `-rw` service starts leading to the new primary.') },
      { id: 'rejoin', text: bi('Узел включают, и прежний основной экземпляр возвращается репликой.', 'The node is powered on, and the former primary returns as a replica.') },
    ],
    concepts: ['cozy.failover'],
  },
  mcq(
    'cozy.q.m6f-bucket-ready',
    bi(
      'Консоль показывает бакет `artifacts` готовым, но CI не может в него ничего выгрузить. Какое условие приложения скажет, существует ли бакет на самом деле?',
      'The console shows the bucket `artifacts` as ready, but CI cannot upload anything to it. Which condition of the application tells whether the bucket really exists?',
    ),
    options(
      [bi('условие `WorkloadsReady`', 'the `WorkloadsReady` condition'), bi('Оно смотрит на саму заявку BucketClaim и показывает `BucketClaimNotReady`, если хранилище бакет не создало.', 'It looks at the BucketClaim itself and shows `BucketClaimNotReady` if the store did not create the bucket.')],
      [bi('условие `Ready`, по которому судит консоль', 'the `Ready` condition the console goes by'), bi('`Ready` говорит только о том, что релиз Helm установлен, поэтому по нему консоль и показывает бакет готовым.', '`Ready` says only that the Helm release is installed, which is why the console shows the bucket as ready.')],
      [bi('условие `Released` релиза Helm', 'the `Released` condition of the Helm release'), bi('`Released` тоже следит за релизом Helm и о самом бакете ничего не знает.', '`Released` also follows the Helm release and knows nothing about the bucket itself.')],
    ),
    ['cozy.bucket', 'cozy.app-conditions'],
  ),
];

export const m6Final: Lesson = {
  id: 'cozystack-fundamentals.m6-final',
  block: BLOCK,
  title: bi('Итоги модуля 6 и тест', 'Module 6 wrap-up and quiz'),
  summary: bi(
    'Тест модуля проверяет, где и в скольких копиях лежат данные, как трафик доходит до приложений и как платформа переживает обслуживание и отказ узла.',
    'The module quiz checks where data is kept and in how many copies, how traffic reaches applications, and how the platform survives node maintenance and node failure.',
  ),
  introduces: [],
  uses: ['cozy.drbd', 'cozy.bucket', 'cozy.seaweedfs', 'cozy.tenant-ingress', 'cozy.metallb', 'cozy.tenant-isolation', 'cozy.tenant-monitoring', 'cozy.failover', 'cozy.live-migration', 'cozy.storage-class-local-replicated', 'cozy.app-conditions', 'k8s.drain'],
  tier: 'core',
  minutes: 10,
  verifiedVersion: VERIFIED,
  sources: src([S.storage, S.network, S.logs, S.cnpgFailover, S.kubevirtMigration]),
  sections: [
    text(
      'recap',
      'В этом модуле вы увидели, на чём держится надёжность облака на Cozystack. LINSTOR и DRBD хранят тома класса `replicated` в нескольких копиях, поэтому диск виртуальной машины переживает потерю сервера, а база данных держит собственные реплики на томах `local`. Файлы S3 лежат в бакетах на SeaweedFS тенанта или его предка. Трафик из интернета приходит на адрес, который выдал MetalLB, и контроллер ingress направляет его к приложениям, а политики Cilium не пускают соседние тенанты друг к другу. Наконец, вы сами вывели узел на обслуживание без остановки машины и пережили отказ узла с основным экземпляром базы. Тест ниже состоит из шести заданий, которые смешивают все уроки модуля.',
      'In this module you saw what the reliability of a cloud on Cozystack rests on. LINSTOR and DRBD keep `replicated` volumes in several copies, so a virtual machine’s disk survives the loss of a server, while a database keeps its own replicas on `local` volumes. S3 files sit in buckets on the SeaweedFS of the tenant or its ancestor. Traffic from the internet arrives at an address MetalLB gave out, and the ingress controller sends it to applications, while Cilium policies keep sibling tenants away from each other. Finally, you drained a node yourself without stopping a machine and lived through the failure of the node with the database primary. The quiz below has six items that mix all lessons of the module.',
      'review',
    ),
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Тест модуля 6', 'Module 6 quiz'), items: M6_FINAL_QUIZ.map((q) => q.id) },
  ],
};
