// The last lesson of module 9: the module quiz (4–6 items, at least two
// types, an application item) mixing the lessons, and the way to the module
// exam deep.exam.m09.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { node, objects } from './shared';

export const FINAL_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.m09-cert-fates',
    kind: 'match',
    prompt: bi('Сопоставьте сертификат кластера kubeadm с тем, сколько он действует и как его продлевают', 'Match each certificate of a kubeadm cluster with how long it lasts and how it is renewed'),
    pairs: [
      { id: 'ca', left: bi('`ca.crt`, удостоверяющий центр', '`ca.crt`, the certificate authority'), right: bi('действует десять лет, `kubeadm certs renew` его не трогает', 'valid for ten years, `kubeadm certs renew` does not touch it') },
      { id: 'apiserver', left: bi('`apiserver.crt`', '`apiserver.crt`'), right: bi('действует год, продлевается `kubeadm certs renew` или `kubeadm upgrade apply`', 'valid for a year, renewed by `kubeadm certs renew` or `kubeadm upgrade apply`') },
      { id: 'client', left: bi('`kubelet-client-current.pem`', '`kubelet-client-current.pem`'), right: bi('действует год, kubelet сам получает новый, отправив заявку CertificateSigningRequest', 'valid for a year, the kubelet orders a new one itself with a CSR') },
      { id: 'serving', left: bi('`kubelet.crt`', '`kubelet.crt`'), right: bi('самоподписанный, по умолчанию не ротируется', 'self-signed, not rotated by default') },
    ],
    concepts: ['deep.cluster-ca', 'deep.cert-renewal', 'deep.cert-rotation'],
  },
  {
    id: 'deep.q.m09-drain',
    kind: 'fill-command',
    prompt: bi('Перед обновлением worker-2 одной командой запретите ставить на него новые поды и выселите оттуда поды приложений. На узле работают поды DaemonSet.', 'Before upgrading worker-2, with one command forbid putting new pods on it and evict the application pods from it. DaemonSet pods run on the node.'),
    setup: node({ version: 'v1.37.3', kubectl: ['kubectl create deployment web --image=nginx:1.27 --replicas=4'] }),
    check: {
      when: (f) =>
        !!objects(f).find((o) => o.kind === 'Node' && o.metadata?.name === 'worker-2')?.spec?.unschedulable &&
        !objects(f).some((o) => o.kind === 'Pod' && o.metadata?.namespace === 'default' && (o.spec as { nodeName?: string } | undefined)?.nodeName === 'worker-2'),
    },
    answers: ['kubectl drain worker-2 --ignore-daemonsets'],
    misconceptions: [
      { match: '^kubectl cordon', why: bi('cordon только запрещает ставить новые поды, а работающие остаются на узле и остановятся вместе с ним.', 'cordon only forbids new pods, while the running ones stay on the node and stop together with it.') },
      { match: '^kubectl drain worker-2\\s*$', why: bi('Без `--ignore-daemonsets` drain отказывается работать, потому что поды DaemonSet нечем заменить на других узлах.', 'Without `--ignore-daemonsets` drain fails, because DaemonSet pods cannot be replaced on other nodes.') },
    ],
    explain: bi('`kubectl drain` сначала делает то же, что cordon, а затем выселяет поды, и их контроллеры создают замену на других узлах. Поды DaemonSet остаются на месте, и флаг `--ignore-daemonsets` говорит, что это ожидаемо.', '`kubectl drain` first does what cordon does and then evicts the pods, and their controllers create replacements on other nodes. DaemonSet pods stay in place, and the `--ignore-daemonsets` flag says that this is expected.'),
    concepts: ['deep.kubeadm-upgrade'],
  } as QuizItem,
  {
    id: 'deep.q.m09-restore-bug',
    kind: 'bugfind',
    prompt: bi('Администратор восстанавливает etcd на cp-1 этим скриптом, и скрипт останавливается с ошибкой. В какой строке ошибка?', 'An administrator restores etcd on cp-1 with this script, and the script stops with an error. Which line has the bug?'),
    code: 'mv /etc/kubernetes/manifests/kube-apiserver.yaml /root/\netcdutl snapshot restore /var/backups/etcd.db --data-dir /var/lib/etcd\nmv /root/kube-apiserver.yaml /etc/kubernetes/manifests/\nsystemctl restart kubelet',
    lang: 'sh',
    bug: [2],
    why: {
      1: bi('API-сервер останавливают первым, чтобы никто не писал в базу во время подмены. Строка верна.', 'The API server is stopped first so that nobody writes to the database during the switch. The line is right.'),
      2: bi('Флаг `--data-dir /var/lib/etcd` указывает на каталог, на котором уже работает etcd. etcdutl отказывается писать в непустой каталог, и восстанавливают в новый, например `/var/lib/etcd-restore`, а потом переключают на него манифест etcd. Этого шага в скрипте тоже нет.', '`--data-dir /var/lib/etcd` is the directory etcd runs on. etcdutl will not write into a non-empty directory, and the restore goes into a new one, for example `/var/lib/etcd-restore`, with etcd’s manifest then switched to it. The script lacks that step too.'),
      3: bi('Манифест API-сервера возвращают на место после подмены etcd. Строка верна.', 'The API server’s manifest goes back after etcd is switched. The line is right.'),
      4: bi('Перезапуск kubelet после восстановления советует документация Kubernetes. Строка верна.', 'The Kubernetes documentation advises restarting the kubelet after a restore. The line is right.'),
    },
    concepts: ['deep.etcd-restore'],
  } as QuizItem,
  mcq(
    'deep.q.m09-restore-proof',
    bi('Как убедиться, что etcd на cp-1 работает на восстановленных данных, а не на прежнем каталоге?', 'How do you make sure etcd on cp-1 runs on the restored data rather than on its old directory?'),
    options(
      [bi('Сравнить ID участника в `etcdctl member list` с прежним.', 'Compare the member ID in `etcdctl member list` with the old one.'), bi('Восстановление создаёт нового участника нового кластера, и прежний ID после него не возвращается. Вернувшиеся объекты подтверждают результат.', 'A restore creates a new member of a new cluster, and the old ID does not come back after it. The returned objects complete the check.')],
      [bi('Посмотреть, что под etcd в пространстве имён `kube-system` в состоянии Running.', 'See that the etcd pod in the `kube-system` namespace is in the Running state.'), bi('Под etcd работает и на прежнем каталоге: его состояние не говорит, какие данные он читает.', 'The etcd pod runs on the old directory too: its state does not tell which data it reads.')],
      [bi('Проверить, что файл снимка по-прежнему лежит в каталоге `/var/backups`.', 'Check that the snapshot file is still in the `/var/backups` directory.'), bi('Восстановление читает файл снимка и не меняет его, поэтому файл на месте в обоих случаях.', 'A restore reads the snapshot file and does not change it, so the file is there in both cases.')],
    ),
    ['deep.etcd-restore'],
  ),
  mcq(
    'deep.q.m09-skew-order',
    bi('В кластере API-сервер v1.36, kubelet на узлах v1.36. Какое из действий политика перекоса версий запрещает?', 'In a cluster the API server is v1.36 and the kubelets on the nodes are v1.36. Which action does the version skew policy forbid?'),
    options(
      [bi('Поставить на один из узлов kubelet v1.37 до обновления control plane.', 'Put kubelet v1.37 on one of the nodes before the control plane is upgraded.'), bi('kubelet не может быть новее API-сервера, поэтому узлы обновляют после control plane.', 'A kubelet must not be newer than the API server, so nodes are upgraded after the control plane.')],
      [bi('Обновить API-сервер до v1.37, оставив kubelet на v1.36.', 'Upgrade the API server to v1.37 and leave the kubelets at v1.36.'), bi('kubelet может отставать от API-сервера на три минорные версии, так что это обычное состояние посреди обновления.', 'A kubelet may lag behind the API server by three minor versions, so this is the normal state in the middle of an upgrade.')],
      [bi('Заменить узел новой машиной из образа v1.36.', 'Replace a node with a new machine from a v1.36 image.'), bi('Новая машина той же версии, что и API-сервер, ничего не нарушает.', 'A new machine of the same version as the API server breaks nothing.')],
    ),
    ['deep.version-skew', 'deep.immutable-node'],
  ),
];

export const final: Lesson = {
  id: 'deep.m09.final',
  block: 'deep',
  title: bi('Итоги модуля 9: проверка и экзамен', 'Module 9 wrap-up: quiz and exam'),
  summary: bi(
    'Проверка по модулю связывает в одно целое узел, сертификаты, версии и etcd, а экзамен показывает, умеете ли вы обновить кластер, восстановить etcd и вернуть в работу узел и доступ к кластеру.',
    'The module quiz checks how the node, the certificates, the versions and etcd fit together, and the exam checks that you can upgrade a cluster, restore etcd and bring back a node and access to the cluster.',
  ),
  introduces: [],
  uses: ['deep.cluster-ca', 'deep.cert-renewal', 'deep.cert-rotation', 'deep.kubeadm-upgrade', 'deep.etcd-restore', 'deep.version-skew', 'deep.immutable-node'],
  tier: 'core',
  minutes: 10,
  sources: src([M.kubeadmCerts, M.skew, M.etcdOps]),
  sections: [
    {
      id: 'intro',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Модуль закончен. Проверка ниже состоит из пяти заданий и занимает около десяти минут. Задания касаются не отдельного урока, а того, как работа с узлом складывается в целое: как продлевается каждый сертификат, как освободить узел перед обновлением, где ошибка в восстановлении etcd, как доказать, что восстановление произошло, и в каком порядке можно менять версии.',
        'The module is done. The quiz below has five items and takes about ten minutes. It checks not a single lesson but how the work with a node adds up: which certificate has which fate, how to empty a node before an upgrade, where the mistake in an etcd restore is, how to prove that a restore has happened, and in which order versions may change.',
      ),
    },
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Проверка по модулю', 'Module quiz'), items: FINAL_QUIZ.map((q) => q.id) },
    {
      id: 'cheatsheet',
      kind: 'text',
      step: 'review',
      title: bi('Шпаргалка дежурного по кластеру kubeadm', 'An on-call cheat sheet for a kubeadm cluster'),
      body: bi(
        'Здесь собрано в одном месте то, что модуль разбирал по урокам. Эти задачи достаются дежурному по кластеру, собранному своими руками, а обновление кластера и поиск неисправности на узле входят в программу экзамена CKA.\n\n**Обновление на следующую минорную версию**\n\n1. Снять снимок etcd.\n2. Поставить на первый управляющий узел пакет kubeadm новой версии.\n3. `kubeadm upgrade plan`, затем `kubeadm upgrade apply v1.N.M`.\n4. На остальных управляющих узлах `kubeadm upgrade node`.\n5. Каждый узел по очереди: `kubectl drain УЗЕЛ --ignore-daemonsets`, пакеты kubelet и kubectl новой версии, `systemctl restart kubelet`, `kubectl uncordon УЗЕЛ`.\n\n**Продление сертификатов**\n\n1. `kubeadm certs check-expiration`, чтобы убедиться, что дело в сроках.\n2. `kubeadm certs renew all` на каждом управляющем узле.\n3. Перезапустить статические поды: вынести манифесты из `/etc/kubernetes/manifests` и через 20 секунд вернуть.\n4. Скопировать `/etc/kubernetes/admin.conf` в `~/.kube/config`.\n\n**Восстановление etcd из снимка**\n\n1. Вынести манифест `kube-apiserver.yaml` из `/etc/kubernetes/manifests`.\n2. `etcdutl snapshot restore СНИМОК --data-dir НОВЫЙ_КАТАЛОГ`.\n3. Поменять `hostPath` тома данных в `etcd.yaml` на новый каталог.\n4. Вернуть манифест API-сервера.\n5. `systemctl restart kubelet`.\n6. Записать новый каталог в `etcd.local.dataDir` ConfigMap `kubeadm-config`.\n\n**Узел NotReady**\n\n1. `systemctl status kubelet` и `journalctl -u kubelet`: причина почти всегда записана там.\n2. Конфигурация kubelet лежит в `/var/lib/kubelet/config.yaml`, а после правки kubelet перезапускают.\n3. Если kubelet работает, а API-сервер не отвечает, проверить каталог статических подов (`staticPodPath`).',
        'This gathers in one place what the module covered lesson by lesson. These are the tasks that fall to the on-call engineer of a self-built cluster, and upgrading a cluster and troubleshooting a node are part of the CKA exam curriculum.\n\n**Upgrading to the next minor version**\n\n1. Take an etcd snapshot.\n2. Install the new kubeadm package on the first control-plane node.\n3. `kubeadm upgrade plan`, then `kubeadm upgrade apply v1.N.M`.\n4. On the other control-plane nodes, `kubeadm upgrade node`.\n5. Each node in turn: `kubectl drain NODE --ignore-daemonsets`, the new kubelet and kubectl packages, `systemctl restart kubelet`, `kubectl uncordon NODE`.\n\n**Renewing certificates**\n\n1. `kubeadm certs check-expiration`, to make sure the terms are the cause.\n2. `kubeadm certs renew all` on every control-plane node.\n3. Restart the static pods: move the manifests out of `/etc/kubernetes/manifests` and back after 20 seconds.\n4. Copy `/etc/kubernetes/admin.conf` to `~/.kube/config`.\n\n**Restoring etcd from a snapshot**\n\n1. Move the `kube-apiserver.yaml` manifest out of `/etc/kubernetes/manifests`.\n2. `etcdutl snapshot restore SNAPSHOT --data-dir NEW_DIRECTORY`.\n3. Change the `hostPath` of the data volume in `etcd.yaml` to the new directory.\n4. Move the API server’s manifest back.\n5. `systemctl restart kubelet`.\n6. Write the new directory into `etcd.local.dataDir` of the `kubeadm-config` ConfigMap.\n\n**A NotReady node**\n\n1. `systemctl status kubelet` and `journalctl -u kubelet`: the cause is almost always written there.\n2. The kubelet configuration is in `/var/lib/kubelet/config.yaml`, and the kubelet is restarted after an edit.\n3. If the kubelet runs but the API server does not answer, check the static pod directory (`staticPodPath`).',
      ),
    },
    {
      id: 'exam',
      kind: 'callout',
      step: 'review',
      tone: 'note',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'На [экзамене модуля](#/exam/deep.exam.m09) вы дежурите по кластеру kubeadm, который достался команде от прежних администраторов. Задачи решаются от root на управляющем узле cp-1 в симуляторе: довести обновление кластера до конца без простоя, восстановить etcd из снимка, вернуть доступ к кластеру после истечения сертификатов и починить узел, который не выходит на связь. Первые две задачи обязательные. На экзамен отведено 60 минут, но время не ограничивает работу и только записывается в протокол. Экзамен засчитан, если набрано 70 баллов из 100 и решены обе обязательные задачи. Подсказок нет, а пересдача с другим вариантом открывается через сутки.',
        'In [the module exam](#/exam/deep.exam.m09) you are on call for a kubeadm cluster the team inherited from earlier administrators. The tasks are solved as root on the control-plane node cp-1 in the simulator: finish the cluster upgrade without downtime, restore etcd from a snapshot, get access to the cluster back after the certificates expired, and repair a node that does not come back. The first two tasks are required. The exam takes 60 minutes, and the time only goes into the record. It passes with 70 points of 100 and both required tasks solved. There are no hints, and a retake with another variant opens after a day.',
      ),
    },
  ],
};
