// Module 9, lesson 5 «Снимок etcd и восстановление». Core idea: every object
// of the cluster lives in etcd, so an etcd snapshot is the backup of the
// cluster's state (not of the volumes' data). etcd on a kubeadm node accepts
// only TLS clients with a certificate of its own CA, so etcdctl needs the
// certificate flags. A restore (`etcdutl snapshot restore`) writes a new data
// directory and makes a new member of a new cluster; etcd is switched to it
// through the hostPath of its static pod manifest, with the API server
// stopped meanwhile, and the kubelet is restarted afterwards, as the
// Kubernetes documentation advises (on kubeadm 1.36 the etcd mirror pod stays
// Pending until then). Practice on cp-1 of a kubeadm cluster (simulator).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { find, figure, howto, look, node, nodeFacts, ON_NODE, quiz, step, summary, text } from './shared';

export const ETCD_FLAGS = '--endpoints=https://127.0.0.1:2379 --cacert=/etc/kubernetes/pki/etcd/ca.crt --cert=/etc/kubernetes/pki/etcd/server.crt --key=/etc/kubernetes/pki/etcd/server.key';
/** The same flags as ETCDCTL_* variables: etcdctl reads every global flag from its variable. */
const ETCD_ENV = ETCD_FLAGS.split(' ').map((f) => f.replace(/^--([a-z]+)=/, (_, k: string) => `export ETCDCTL_${k.toUpperCase()}=`)).join('\n');

export const ETCD_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m09-snapshot-scope',
    bi('База данных в кластере хранит данные на томе PersistentVolume. Её удалили вместе с пространством имён, а потом кластер восстановили из снимка etcd, снятого до удаления. Что вернулось?', 'A database in the cluster keeps its data on a PersistentVolume. It was deleted together with its namespace, and then the cluster was restored from an etcd snapshot taken before the deletion. What came back?'),
    options(
      [bi('Вернулись объекты (пространство имён, Deployment, Service и PersistentVolumeClaim), но не данные на томе.', 'The objects: the namespace, the Deployment, the Service and the PersistentVolumeClaim, but not the volume’s data.'), bi('В etcd лежат только описания объектов. Содержимое томов хранит система хранения, и резервные копии для неё делают отдельно.', 'etcd holds only the descriptions of objects. The volumes’ contents are kept by the storage system, and their backups are made separately.')],
      [bi('Вернулось всё вместе с данными базы на томе, потому что снимок etcd — полная копия кластера, включая диски узлов и содержимое всех томов.', 'Everything including the database’s data on the volume: an etcd snapshot is a full copy of the cluster, the nodes’ disks and every volume included.'), bi('Снимок etcd содержит только то, что хранится в etcd: объекты API. Файлов на дисках узлов и томах в нём нет.', 'An etcd snapshot contains only what etcd keeps: API objects. The files on the nodes’ disks and volumes are not in it.')],
      [bi('Ничего не вернулось, потому что удалённое пространство имён из снимка не возвращается.', 'Nothing: a deleted namespace does not come back from a snapshot.'), bi('Снимок снят до удаления, и в нём пространство имён ещё есть. Восстановление возвращает etcd к моменту снимка.', 'The snapshot was taken before the deletion, and the namespace is still in it. A restore takes etcd back to the moment of the snapshot.')],
    ),
    ['deep.etcd-snapshot'],
  ),
  mcq(
    'deep.q.m09-restore-apiserver',
    bi('Зачем перед восстановлением etcd останавливают API-сервер?', 'Why is the API server stopped before etcd is restored?'),
    options(
      [bi('Чтобы никто не писал в старую базу, пока etcd переключают на восстановленную, и чтобы API-сервер потом начал с новой базы, а не со старого кеша.', 'So that nobody writes to the old database while etcd is switched to the restored one, and so that the API server then starts from the new database rather than from its old cache.'), bi('API-сервер держит кеш объектов и следит за изменениями. После подмены базы под ним кеш и база разойдутся, а запущенный заново сервер прочитает всё из восстановленной базы.', 'The API server keeps a cache of objects and watches for changes. When the database under it is replaced, the cache and the database diverge, while a freshly started server reads everything from the restored database.')],
      [bi('etcdutl не может работать, пока работает API-сервер.', 'etcdutl cannot work while the API server runs.'), bi('etcdutl пишет новый каталог данных из файла снимка и с API-сервером не связан.', 'etcdutl writes a new data directory from the snapshot file and has nothing to do with the API server.')],
      [bi('Иначе API-сервер не позволит etcd перейти на новый каталог.', 'Otherwise the API server will not let etcd onto the new directory.'), bi('Каталог данных etcd задаёт манифест его статического пода, и его читает kubelet, а не API-сервер.', 'etcd’s data directory is set by its static pod manifest, which the kubelet reads, not the API server.')],
    ),
    ['deep.etcd-restore'],
  ),
];

const RESTORED_MEMBERS = `# до восстановления
$ etcdctl … member list -w table
+------------------+---------+------+----------------------------+----------------------------+------------+
|        ID        | STATUS  | NAME |         PEER ADDRS         |        CLIENT ADDRS        | IS LEARNER |
+------------------+---------+------+----------------------------+----------------------------+------------+
| 18201f4a28751458 | started | cp-1 | https://10.244.119.30:2380 | https://10.244.119.30:2379 |      false |
+------------------+---------+------+----------------------------+----------------------------+------------+

# после etcdutl snapshot restore и переключения каталога
$ etcdctl … member list -w table
+------------------+---------+------+-----------------------+----------------------------+------------+
|        ID        | STATUS  | NAME |      PEER ADDRS       |        CLIENT ADDRS        | IS LEARNER |
+------------------+---------+------+-----------------------+----------------------------+------------+
| 8e9e05c52164694d | started | cp-1 | http://localhost:2380 | https://10.244.119.30:2379 |      false |
+------------------+---------+------+-----------------------+----------------------------+------------+`;

const RESTORED_MEMBERS_EN = RESTORED_MEMBERS.replace('# до восстановления', '# before the restore').replace('# после etcdutl snapshot restore и переключения каталога', '# after etcdutl snapshot restore and the directory switch');

const SHOP = ['kubectl create namespace shop', 'kubectl create deployment web --image=nginx:1.27 --replicas=2 -n shop', 'kubectl create configmap prices --from-literal=apple=3 -n shop'];

export const etcdBackup: Lesson = {
  id: 'deep.etcd-backup',
  block: 'deep',
  title: bi('Снимок etcd и восстановление кластера', 'An etcd snapshot and restoring the cluster'),
  summary: bi(
    'Все объекты кластера хранятся в etcd, поэтому снимок etcd — резервная копия состояния кластера, но не данных на томах. etcd в кластере kubeadm принимает только клиентов с сертификатом своего центра, поэтому etcdctl нужны флаги сертификатов. Восстановление записывает снимок в новый каталог данных и создаёт нового участника нового кластера etcd. etcd переключают на этот каталог через манифест его статического пода, остановив на это время API-сервер, а потом перезапускают kubelet.',
    'Every object of the cluster is stored in etcd, so an etcd snapshot is a backup of the cluster’s state, but not of the data on volumes. etcd in a kubeadm cluster accepts only clients with a certificate of its own authority, and etcdctl needs the certificate flags. A restore writes the snapshot into a new data directory and makes a new member of a new etcd cluster. etcd is switched to that directory through its static pod manifest, with the API server stopped meanwhile, and then the kubelet is restarted.',
  ),
  introduces: ['deep.etcd-snapshot', 'deep.etcd-restore'],
  uses: ['deep.cluster-ca', 'deep.kubelet', 'deep.kubeadm', 'deep.etcd', 'deep.quorum', 'deep.resource-version', 'deep.watch', 'deep.static-pod', 'deep.hostpath', 'deep.pvc', 'deep.volume-snapshot', 'deep.velero'],
  tier: 'core',
  minutes: 45,
  verifiedVersion: 'etcd 3.6.8 on kubeadm v1.36.7 (deep/module-09/real/05-etcd-snapshot-restore.txt, 06e); the kube-lite simulator',
  sources: src([M.etcdOps, M.etcdRecovery, M.etcdutl, M.staticPods]),
  sections: [
    text(
      'idea',
      'Утром администратор удалил не то пространство имён. За секунду пропали Deployment магазина, его Service, ConfigMap с ценами и Secret с паролем базы, а вместе с ними и поды. Восстановить всё это по памяти нельзя: манифесты частью лежат в репозитории, частью создавались руками, и никто не помнит, в каком они состоянии. Вернуть их можно, только если есть копия той базы, в которой кластер хранит свои объекты.\n\nТакой базой служит etcd, а сам API-сервер ничего постоянно не хранит: каждый объект, который вы создаёте через kubectl, он записывает в etcd под ключом вида `/registry/deployments/shop/web`. Поэтому [[deep.etcd-snapshot|снимок etcd]], копия всей базы в одном файле, и есть резервная копия состояния кластера. При этом файлов на томах в снимке нет: в etcd лежит PersistentVolumeClaim, то есть заявка на том, но не данные базы, записанные на этом томе. Данные на томах сохраняют отдельно, снимками томов (VolumeSnapshot) или программой Velero, которые вы разбирали в модуле 6.\n\nСнимок etcd снимают по расписанию и обязательно перед каждым обновлением control plane, а хранят вне кластера. Снимок, из которого ни разу не восстанавливали, проверенным не считается: время от времени его разворачивают на отдельном стенде. Восстановление etcd — одна из тех процедур, которые дежурный делает редко и под давлением, поэтому её стоит отработать заранее, а на собеседованиях о ней спрашивают почти всегда.',
      'In the morning an administrator deleted the wrong namespace. In a second the shop’s Deployment, its Service, the ConfigMap with prices and the Secret with the database password were gone, and the pods with them. All of this cannot be restored from memory: some manifests are in a repository, some were created by hand, and nobody remembers what state they were in. They can come back only if there is a copy of the database where the cluster keeps its objects.\n\nThis database is etcd. The API server keeps nothing permanently: every object you create with kubectl it writes into etcd under a key like `/registry/deployments/shop/web`. So an [[deep.etcd-snapshot|etcd snapshot]], a copy of the whole database in one file, is the backup of the cluster’s state. It matters to know what a snapshot does not hold: the files on volumes. etcd keeps a PersistentVolumeClaim, the description of a volume, but not the database files written on it. Data on volumes is saved separately, with volume snapshots (VolumeSnapshot) or with Velero, which you met in module 6.\n\nAn etcd snapshot is taken on a schedule and always before every control-plane upgrade, and kept outside the cluster. A snapshot nobody has ever restored from does not count as checked: now and then it is restored on a separate test cluster. Restoring etcd is one of the procedures an on-call engineer does rarely and under pressure, so it is worth practising in advance, and interviews almost always ask about it.',
      'hook',
    ),
    text(
      'tls',
      'В кластере kubeadm etcd работает статическим подом на cp-1: его данные лежат в каталоге `/var/lib/etcd` на диске узла, а запросы он принимает по адресу `https://127.0.0.1:2379`. Подключиться к нему может только клиент с сертификатом, подписанным удостоверяющим центром `etcd-ca` из урока о сертификатах. Поэтому `etcdctl member list` без флагов ждёт пять секунд и завершается с ошибкой `context deadline exceeded`: в журнале клиента видно, что TLS-соединение не установилось. Флаги берут из манифеста `/etc/kubernetes/manifests/etcd.yaml`: адрес, сертификат центра и сертификат с ключом самого etcd.\n\nВ терминале ниже есть пространство имён `shop` с приложением. Посмотрите участников кластера etcd, снимите снимок в `/var/backups/etcd-snap.db` и проверьте снимок программой `etcdutl`. В etcd 3.6 команды для работы с файлами, `snapshot status` и `snapshot restore`, перенесли из etcdctl в etcdutl: etcdctl обращается к работающему etcd по сети, а etcdutl работает с файлами на диске.\n\nНа настоящем узле kubeadm программ etcdctl и etcdutl нет: etcd работает в контейнере, и они лежат в его образе. Их ставят на узел той же версии, что и etcd, или запускают внутри пода, например `kubectl -n kube-system exec etcd-cp-1 -- etcdctl …`; чтобы снимок, снятый внутри пода, оказался на диске узла, его сохраняют в каталог, который смонтирован с узла, например в `/var/lib/etcd`.',
      'In a kubeadm cluster etcd is a static pod on cp-1, its data is kept in the `/var/lib/etcd` directory on the node’s disk, and it listens on `https://127.0.0.1:2379`. It admits only clients with a certificate of its own `etcd-ca` authority from the lesson on certificates. So `etcdctl member list` without flags waits five seconds and ends with `context deadline exceeded`: the client’s log shows that the TLS connection did not come together. The flags come from the manifest `/etc/kubernetes/manifests/etcd.yaml`: the address, the authority’s certificate and etcd’s own certificate with its key.\n\nIn the terminal below there is a `shop` namespace with an application. Look at the members of the etcd cluster, take a snapshot into `/var/backups/etcd-snap.db` and check the snapshot with `etcdutl`. In etcd 3.6 the commands that work with files, `snapshot status` and `snapshot restore`, moved from etcdctl to etcdutl: etcdctl talks to a running etcd over the network, while etcdutl works with files on disk.\n\nA real kubeadm node has neither etcdctl nor etcdutl: etcd runs in a container, and they are in its image. They are installed on the node in the same version as etcd, or run inside the pod, for example `kubectl -n kube-system exec etcd-cp-1 -- etcdctl …`; for a snapshot taken inside the pod to land on the node’s disk, it is saved into a directory mounted from the node, such as `/var/lib/etcd`.',
    ),
    howto(
      'flags-howto',
      'Флаги для etcdctl на cp-1 кластера kubeadm:\n\n```\n' + ETCD_FLAGS.split(' ').join(' \\\n  ') + '\n```\n\nЧтобы не набирать их в каждой команде, их можно один раз записать в переменные окружения, и etcdctl возьмёт флаги оттуда:\n\n```\n' + ETCD_ENV + '\n```',
      'The etcdctl flags on cp-1 of a kubeadm cluster:\n\n```\n' + ETCD_FLAGS.split(' ').join(' \\\n  ') + '\n```\n\nTo avoid typing them in every command, put them into environment variables once, and etcdctl takes the flags from there:\n\n```\n' + ETCD_ENV + '\n```',
    ),
    step('save', node({ version: 'v1.37.3', kubectl: SHOP }), [
      {
        id: 'members',
        prompt: bi('Покажите таблицу участников кластера etcd.', 'Show the table of the etcd cluster’s members.'),
        // The table, the plain list and JSON all name the member.
        check: { stdout: /\|\s+ID\s+\|\s+STATUS\s+\|\s+NAME[\s\S]*started \| cp-1|[0-9a-f]{16}, started, cp-1,|"name":\s*"cp-1"/ },
        hints: {
          H1: bi('Нужна команда `etcdctl` с флагами сертификатов и подкомандой `member list`; ключ `-w table` выведет участников таблицей.', '`etcdctl` with the certificate flags and the `member list` subcommand; `-w table` prints the members as a table.'),
        },
        concepts: ['deep.etcd-snapshot', 'deep.cluster-ca'],
        real: ON_NODE,
      },
      {
        id: 'save',
        prompt: bi('Снимите снимок etcd в файл `/var/backups/etcd-snap.db`.', 'Take an etcd snapshot into the file `/var/backups/etcd-snap.db`.'),
        check: { when: (f) => (nodeFacts(f)?.snapshots ?? []).includes('/var/backups/etcd-snap.db') },
        hints: { H1: bi('Нужна подкоманда `snapshot save` с путём к файлу и теми же флагами.', 'The `snapshot save` subcommand and the file path, with the same flags.') },
        concepts: ['deep.etcd-snapshot'],
        real: ON_NODE,
      },
      {
        id: 'status',
        prompt: bi('Проверьте снимок: покажите его ревизию и число ключей.', 'Check the snapshot: show its revision and the number of keys.'),
        check: { stdout: /REVISION\s+\|\s+TOTAL KEYS|^[0-9a-f]{8}, \d+, \d+, [\d.]+ \w*B, \d/m },
        hints: { H1: bi('`etcdutl snapshot status /var/backups/etcd-snap.db -w table`', '`etcdutl snapshot status /var/backups/etcd-snap.db -w table`') },
        concepts: ['deep.etcd-snapshot'],
        real: ON_NODE,
      },
    ]),
    ...look('photo', 'deep.x.m09-snapshot'),
    text(
      'restore-order',
      '[[deep.etcd-restore|Восстановление etcd]] не возвращает данные в работающую базу, а создаёт новую. `etcdutl snapshot restore ФАЙЛ --data-dir КАТАЛОГ` пишет из снимка новый каталог данных, и etcd, запущенный на нём, считает себя новым участником нового кластера с новыми идентификаторами. По смене идентификатора участника и проверяют, что восстановление на самом деле произошло. Порядок такой:\n\n1. Остановить API-сервер, вынеся его манифест из `/etc/kubernetes/manifests`: пока etcd подменяют, в базу никто не пишет.\n2. Восстановить снимок в новый каталог, например `/var/lib/etcd-restore`.\n3. В `/etc/kubernetes/manifests/etcd.yaml` поменять путь тома `hostPath` с `/var/lib/etcd` на новый каталог. Флаг `--data-dir=/var/lib/etcd` в том же манифесте оставляют прежним: это путь внутри контейнера, и после правки на него смонтирован новый каталог узла. kubelet заметит изменение и перезапустит etcd на восстановленных данных.\n4. Вернуть манифест API-сервера.\n5. Перезапустить kubelet командой `systemctl restart kubelet`. Документация Kubernetes советует сделать это после восстановления. Когда на настоящем кластере, собранном для курса, этот шаг пропустили, зеркальный под etcd в API остался в состоянии Pending, хотя сам etcd работал; почему kubelet не обновил его состояние, мы не разбирали, а перезапуск kubelet это исправил.\n6. Записать новый каталог и в настройки kubeadm: поле `etcd.local.dataDir` в ConfigMap `kubeadm-config` пространства имён `kube-system`. Следующий `kubeadm upgrade apply` пишет манифест etcd заново по этим настройкам, и правка, сделанная только в `etcd.yaml`, пропадает. На кластере, собранном для курса, так и случилось: после обновления до v1.37 etcd вернулся в `/var/lib/etcd`, к данным, какими они были до восстановления.\n\nНиже участники кластера etcd на настоящем кластере до восстановления и после. Новый участник объявляет адрес для связи с другими участниками (peer URL) `http://localhost:2380`, потому что restore запускали без флагов `--name`, `--initial-cluster` и `--initial-advertise-peer-urls`. Пока участник в кластере etcd один, этот адрес никому не нужен. Но когда к кластеру присоединят второй управляющий узел, его etcd будет искать первого участника по адресу `localhost` и не найдёт, поэтому перед этим адрес исправляют командой `etcdctl member update ID --peer-urls=https://АДРЕС:2380`. Кластер etcd из трёх участников переживает потерю одного узла, пока сохраняется [[deep.quorum|кворум]], и из снимка его восстанавливают, только когда кворум потерян или данные испорчены: на каждом узле из одного и того же снимка, и там флаги `--name`, `--initial-cluster` и `--initial-advertise-peer-urls` обязательны.',
      'An [[deep.etcd-restore|etcd restore]] does not put data back into the running database; it creates a new one. `etcdutl snapshot restore FILE --data-dir DIRECTORY` writes a new data directory from the snapshot, and etcd started on it considers itself a new member of a new cluster with new identifiers. The changed member ID is how one checks that the restore has happened. The order is:\n\n1. Stop the API server by moving its manifest out of `/etc/kubernetes/manifests`: while etcd is being replaced, nobody writes to the database.\n2. Restore the snapshot into a new directory, for example `/var/lib/etcd-restore`.\n3. In `/etc/kubernetes/manifests/etcd.yaml` change the `hostPath` of the volume from `/var/lib/etcd` to the new directory. The flag `--data-dir=/var/lib/etcd` in the same manifest stays as it is: it is the path inside the container, and after the edit the new directory of the node is mounted there. The kubelet notices the change and restarts etcd on the restored data.\n4. Move the API server’s manifest back.\n5. Restart the kubelet with `systemctl restart kubelet`. The Kubernetes documentation advises it after a restore. When the step was skipped on the real cluster recorded for the course, etcd’s mirror pod in the API stayed Pending although etcd itself ran; we did not investigate why the kubelet did not update its status, and a kubelet restart fixed it.\n6. Write the new directory into kubeadm’s settings too: the `etcd.local.dataDir` field in the `kubeadm-config` ConfigMap of the `kube-system` namespace. The next `kubeadm upgrade apply` writes etcd’s manifest anew from these settings, and an edit made only in `etcd.yaml` is lost. On the real cluster recorded for the course this is what happened: after the upgrade to v1.37 etcd went back to `/var/lib/etcd`, to the data as it was before the restore.\n\nBelow are the members of the etcd cluster on a real cluster before the restore and after it. The new member advertises the peer address `http://localhost:2380` because restore ran without the `--name`, `--initial-cluster` and `--initial-advertise-peer-urls` flags. While the etcd cluster has one member, nobody needs this address. But once a second control-plane node joins, its etcd looks for the first member at `localhost` and does not find it, so before that the address is fixed with `etcdctl member update ID --peer-urls=https://ADDRESS:2380`. A three-member etcd cluster survives the loss of one node while it keeps [[deep.quorum|quorum]], and it is restored from a snapshot only when quorum is lost or the data is damaged: on each node from the same snapshot, and there the flags `--name`, `--initial-cluster` and `--initial-advertise-peer-urls` are required.',
    ),
    figure('members', RESTORED_MEMBERS, RESTORED_MEMBERS_EN),
    howto(
      'restore-howto',
      'В терминале ниже снимок `/var/backups/etcd-snap.db` уже снят, а после него пространство имён `shop` удалили. Путь тома удобно поменять одной командой:\n\n```\nsed -i \'s#path: /var/lib/etcd$#path: /var/lib/etcd-restore#\' /etc/kubernetes/manifests/etcd.yaml\n```\n\nПосле каждого перемещения манифеста дайте kubelet время командой `cluster ff 20s`.',
      'In the terminal below the snapshot `/var/backups/etcd-snap.db` is already taken, and after it the `shop` namespace was deleted. The volume path is conveniently changed with one command:\n\n```\nsed -i \'s#path: /var/lib/etcd$#path: /var/lib/etcd-restore#\' /etc/kubernetes/manifests/etcd.yaml\n```\n\nAfter every move of a manifest give the kubelet time with `cluster ff 20s`.',
    ),
    step('restore', node({ version: 'v1.37.3', kubectl: SHOP, snapshots: ['/var/backups/etcd-snap.db'], after: ['kubectl delete namespace shop'] }), [
      {
        id: 'apiserver-off',
        prompt: bi('Остановите API-сервер перед восстановлением.', 'Stop the API server before the restore.'),
        check: { stdout: /was refused/, when: (f) => !(f as { k8s?: { components?: Record<string, boolean> } }).k8s?.components?.apiserver },
        hints: { H1: bi('Вынесите `kube-apiserver.yaml` из каталога статических подов, например в `/root`, и проверьте, что kubectl больше не может подключиться к серверу.', 'Move `kube-apiserver.yaml` out of the static pod directory, for example to `/root`, and check that kubectl no longer reaches the server.') },
        concepts: ['deep.etcd-restore'],
        real: ON_NODE,
      },
      {
        id: 'back',
        prompt: bi('Восстановите etcd из снимка так, чтобы пространство имён `shop` с приложением `web` вернулось, а etcd работал как новый участник.', 'Restore etcd from the snapshot so that the `shop` namespace with the `web` application comes back and etcd runs as a new member.'),
        check: {
          when: (f) => !!nodeFacts(f)?.restored && !!find(f, 'Deployment', 'web', 'shop'),
          fail: [
            { if: (f) => !nodeFacts(f)?.restored && nodeFacts(f)?.dataDir === '/var/lib/etcd', say: bi('etcd работает на прежнем каталоге /var/lib/etcd. Если снимок уже развёрнут командой etcdutl snapshot restore, переключите на новый каталог путь hostPath тома в манифесте etcd.', 'etcd runs on its old directory /var/lib/etcd. If the snapshot is already unpacked with etcdutl snapshot restore, switch the volume’s hostPath in etcd’s manifest to the new directory.') },
            { if: (f) => !nodeFacts(f)?.restored, say: bi('Манифест etcd указывает на другой каталог, но в нём нет восстановленного снимка. Разверните снимок в этот каталог командой etcdutl snapshot restore.', 'etcd’s manifest points at another directory, but it holds no restored snapshot. Unpack the snapshot into that directory with etcdutl snapshot restore.') },
            { if: (f) => !(f as { k8s?: { components?: Record<string, boolean> } }).k8s?.components?.apiserver, say: bi('etcd восстановлен, но API-сервер всё ещё остановлен. Верните его манифест в /etc/kubernetes/manifests.', 'etcd is restored, but the API server is still stopped. Move its manifest back into /etc/kubernetes/manifests.') },
            { if: (f) => !find(f, 'Deployment', 'web', 'shop'), say: bi('etcd восстановлен, но объектов shop не видно: возможно, снимок развёрнут не тот.', 'etcd is restored, but the shop objects are not visible: perhaps the wrong snapshot was unpacked.') },
          ],
        },
        hints: {
          H1: bi('Выполните `etcdutl snapshot restore` с флагом `--data-dir`, затем поменяйте путь тома в манифесте etcd и верните манифест API-сервера на место.', '`etcdutl snapshot restore` with the `--data-dir` flag, then the volume path in etcd’s manifest and the API server’s manifest back in place.'),
          H2: bi('`etcdutl snapshot restore /var/backups/etcd-snap.db --data-dir /var/lib/etcd-restore`', '`etcdutl snapshot restore /var/backups/etcd-snap.db --data-dir /var/lib/etcd-restore`'),
        },
        concepts: ['deep.etcd-restore'],
        real: ON_NODE,
      },
      {
        id: 'kubelet',
        prompt: bi('Посмотрите на под etcd в `kube-system` и доведите восстановление до конца, чтобы он снова был Running.', 'Look at the etcd pod in `kube-system` and finish the restore so that it is Running again.'),
        check: { when: (f) => !!nodeFacts(f)?.restored && find(f, 'Pod', 'etcd-cp-1', 'kube-system')?.status?.phase === 'Running' },
        hints: { H1: bi('Последним шагом восстановления перезапускают kubelet.', 'The last step of the restore order is a kubelet restart.') },
        concepts: ['deep.etcd-restore', 'deep.kubelet'],
        real: ON_NODE,
      },
    ]),
    quiz('check', 'deep.q.m09-snapshot-scope', 'deep.q.m09-restore-apiserver'),
    summary(
      'Снимок etcd — резервная копия всех объектов кластера, но не данных на томах. etcdctl на узле kubeadm работает только с флагами сертификатов из манифеста etcd, `snapshot save` снимает снимок, а `etcdutl snapshot status` проверяет его. Восстановление создаёт новый каталог данных и нового участника etcd: API-сервер останавливают, `etcdutl snapshot restore` пишет каталог, манифест etcd переключают на него, API-сервер возвращают и перезапускают kubelet. В последнем уроке модуля посмотрим на узлы, которые не чинят, а заменяют.',
      'An etcd snapshot is a backup of all the cluster’s objects, but not of the data on volumes. etcdctl on a kubeadm node works only with the certificate flags from etcd’s manifest, `snapshot save` takes a snapshot, and `etcdutl snapshot status` checks it. A restore creates a new data directory and a new etcd member: the API server is stopped, `etcdutl snapshot restore` writes the directory, etcd’s manifest is switched to it, the API server is returned and the kubelet is restarted. The last lesson of the module looks at nodes that are not repaired but replaced.',
    ),
  ],
};
