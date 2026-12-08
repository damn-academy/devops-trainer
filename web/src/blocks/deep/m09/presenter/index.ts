// The presenter layer of module 9, kept beside the lessons: per lesson, per
// section id, the minutes, what the presenter shows, the expected answer and
// what to drop when short of time; per lesson and for the module, what to
// prepare. The module index puts it onto the lessons.
import { bi, type Bi } from '../../../../core/i18n';
import type { LessonId, PresenterNote } from '../../../../core/types';

const ANATOMY: Record<string, PresenterNote> = {
  idea: { minutes: 4, note: bi('Аналогию с мастером цеха стоит рассказать вслух: kubelet выполняет решения control plane, но сам их не принимает.', 'Tell the foreman analogy out loud: the kubelet carries out the control plane’s decisions but does not make them.') },
  config: { minutes: 5 },
  inside: {
    minutes: 12,
    note: bi('Слушатели работают от root на cp-1 в симуляторе. Покажите, что `cluster ff 60s` перематывает время: без этого узел не успеет стать NotReady.', 'Learners work as root on cp-1 in the simulator. Show that `cluster ff 60s` moves time forward: without it the node has no time to become NotReady.'),
    answer: bi('`cat /var/lib/kubelet/config.yaml` показывает `staticPodPath: /etc/kubernetes/manifests`; `kubectl get nodes -o wide` — колонку CONTAINER-RUNTIME с `containerd://`; после `systemctl stop kubelet` и `cluster ff 60s` cp-1 NotReady, а `kubectl get pods -n kube-system` по-прежнему отвечает; после `systemctl start kubelet` все узлы снова Ready.', '`cat /var/lib/kubelet/config.yaml` shows `staticPodPath: /etc/kubernetes/manifests`; `kubectl get nodes -o wide` shows the CONTAINER-RUNTIME column with `containerd://`; after `systemctl stop kubelet` and `cluster ff 60s` cp-1 is NotReady while `kubectl get pods -n kube-system` still answers; after `systemctl start kubelet` all nodes are Ready again.'),
  },
  'real-intro': { minutes: 1 },
  real: {
    minutes: 8,
    note: bi('Машина в браузере загружается около минуты: попросите слушателей открыть её, пока вы рассказываете вступление.', 'The machine in the browser boots in about a minute: ask learners to open it while you tell the introduction.'),
    answer: bi('`cat /var/lib/kubelet/config.yaml`; `kill $(cat /run/kubelet.pid)` и `crictl ps`: контейнер `web` в состоянии Running; `/usr/libexec/dt/lab-kube/kubelet-start` и снова `crictl ps`: тот же идентификатор контейнера, ATTEMPT 0.', '`cat /var/lib/kubelet/config.yaml`; `kill $(cat /run/kubelet.pid)` and `crictl ps`: the `web` container is Running; `/usr/libexec/dt/lab-kube/kubelet-start` and `crictl ps` again: the same container ID, ATTEMPT 0.'),
  },
  heartbeat: { minutes: 4 },
  'look-heartbeat-intro': { minutes: 1 },
  'look-heartbeat': { minutes: 4, skip: bi('Скажите одной фразой: узел 50 секунд не продлевает аренду и становится NotReady, ещё через 300 секунд его поды выселяют.', 'Say it in one sentence: a node silent for 50 seconds becomes NotReady, and 300 seconds later its pods are evicted.') },
  'outage-intro': { minutes: 1 },
  outage: {
    minutes: 8,
    answer: bi('`cluster power off worker-1`, `cluster ff 60s`: worker-1 NotReady; после `cluster ff 6m` все четыре пода `web` работают на других узлах.', '`cluster power off worker-1`, `cluster ff 60s`: worker-1 is NotReady; after `cluster ff 6m` all four `web` pods run on other nodes.'),
  },
  'look-node-intro': { minutes: 1 },
  'look-node': { minutes: 3 },
  check: { minutes: 3, answer: bi('Остановленный kubelet не трогает работающие контейнеры. Порядок: аренда перестаёт обновляться, NotReady через 50 секунд, выселение через 300, замена на других узлах.', 'A stopped kubelet leaves running containers alone. The order: the lease stops being renewed, NotReady after 50 seconds, eviction after 300, replacements on other nodes.') },
  summary: { minutes: 1 },
};

const JOIN: Record<string, PresenterNote> = {
  idea: { minutes: 4, note: bi('Спросите зал, как новая машина может доказать кластеру, что она своя, если сертификата у неё ещё нет.', 'Ask the room how a new machine can prove to the cluster that it belongs if it has no certificate yet.') },
  kubeadm: { minutes: 4 },
  tokens: {
    minutes: 8,
    answer: bi('`kubeadm token create --ttl 2h --print-join-command`, затем `kubeadm token list` (TTL 1h с минутами) и `kubectl get secrets -n kube-system` с `bootstrap-token-…` типа `bootstrap.kubernetes.io/token`.', '`kubeadm token create --ttl 2h --print-join-command`, then `kubeadm token list` (a TTL of 1h and minutes) and `kubectl get secrets -n kube-system` with `bootstrap-token-…` of type `bootstrap.kubernetes.io/token`.'),
  },
  csr: { minutes: 4 },
  'join-output': { minutes: 2 },
  cert: { minutes: 3 },
  'node-cert': {
    minutes: 5,
    answer: bi('`openssl x509 -in /var/lib/kubelet/pki/kubelet-client-current.pem -noout -subject` печатает `subject=O=system:nodes, CN=system:node:cp-1`; с `-dates` — `notBefore` и `notAfter` через год.', '`openssl x509 -in /var/lib/kubelet/pki/kubelet-client-current.pem -noout -subject` prints `subject=O=system:nodes, CN=system:node:cp-1`; with `-dates`, `notBefore` and `notAfter` a year later.'),
  },
  check: { minutes: 3, answer: bi('Хеш CA защищает машину от подставного сервера. Утёкший токен позволяет подключить свою машину, пока он действует, поэтому его удаляют командой `kubeadm token delete`.', 'The CA hash protects the machine from a fake server. A leaked token lets one join a machine while it lives, so it is deleted with `kubeadm token delete`.') },
  summary: { minutes: 1 },
};

const CERTS: Record<string, PresenterNote> = {
  idea: { minutes: 4, note: bi('Если в зале кто-то встречал такую аварию на своём кластере, дайте ему рассказать: такой рассказ лучше всего заинтересует зал.', 'If someone in the room has met this failure on their own cluster, let them tell it: it is the best hook of the lesson.') },
  terms: { minutes: 3 },
  'check-expiration': { minutes: 2 },
  read: { minutes: 1 },
  expiry: {
    minutes: 6,
    answer: bi('`kubeadm certs check-expiration` показывает около 64 дней у листовых сертификатов; `openssl x509 -in /etc/kubernetes/pki/apiserver.crt -noout -ext subjectAltName` печатает имена `kubernetes…` и адреса 10.96.0.1, 192.168.56.11, 127.0.0.1.', '`kubeadm certs check-expiration` shows about 64 days for the leaf certificates; `openssl x509 -in /etc/kubernetes/pki/apiserver.crt -noout -ext subjectAltName` prints the `kubernetes…` names and the addresses 10.96.0.1, 192.168.56.11, 127.0.0.1.'),
  },
  'calendar-intro': { minutes: 1 },
  calendar: { minutes: 4, skip: bi('Покажите только перемотку до истечения и `kubeadm upgrade apply`, который сдвигает все полосы.', 'Show only the fast-forward to the expiry and `kubeadm upgrade apply`, which moves all the bars.') },
  renewal: { minutes: 5 },
  'renew-howto': { minutes: 1 },
  renew: {
    minutes: 12,
    note: bi('Самая частая ошибка: после `renew all` слушатели сразу проверяют kubectl и думают, что продление не сработало. Попросите прочитать последнюю строку вывода kubeadm.', 'The most common mistake: after `renew all` learners check kubectl at once and think renewal failed. Ask them to read the last line of kubeadm’s output.'),
    answer: bi('`kubectl get nodes` даёт ошибку x509; `kubeadm certs renew all`; манифесты в `/etc/kubernetes/manifests-off`, `cluster ff 20s`, обратно, `cluster ff 20s`; `cp /etc/kubernetes/admin.conf /root/.kube/config`; узлы видны.', '`kubectl get nodes` gives the x509 error; `kubeadm certs renew all`; the manifests to `/etc/kubernetes/manifests-off`, `cluster ff 20s`, back, `cluster ff 20s`; `cp /etc/kubernetes/admin.conf /root/.kube/config`; the nodes are visible.'),
  },
  rotation: { minutes: 4 },
  rotate: {
    minutes: 6,
    answer: bi('`grep rotateCertificates /var/lib/kubelet/config.yaml` печатает `rotateCertificates: true`; после `cluster ff 300d` в `ls -l /var/lib/kubelet/pki` два файла `kubelet-client-…pem`, и ссылка current указывает на новый.', '`grep rotateCertificates /var/lib/kubelet/config.yaml` prints `rotateCertificates: true`; after `cluster ff 300d`, `ls -l /var/lib/kubelet/pki` has two `kubelet-client-…pem` files, and the current link points to the new one.'),
  },
  check: { minutes: 3, answer: bi('API-сервер держит старый сертификат до перезапуска; при обновлениях чаще раза в год сертификаты не истекают; порядок: проверка, renew, манифесты наружу, обратно, копия admin.conf.', 'The API server keeps the old certificate until a restart; with upgrades more often than once a year the certificates never expire; the order: check, renew, manifests out, back, copy admin.conf.') },
  summary: { minutes: 1 },
};

const UPGRADE: Record<string, PresenterNote> = {
  idea: { minutes: 3 },
  skew: { minutes: 4 },
  'ladder-intro': { minutes: 1 },
  ladder: { minutes: 5, note: bi('Сначала нажмите «Показать правильный порядок», потом попросите зал предложить, что сломать.', 'Press “Show the right order” first, then ask the room what to break.') },
  kubeadm: { minutes: 4 },
  skip: { minutes: 1 },
  'panel-howto': { minutes: 1, note: bi('Объясните, что `cluster upgrade-node` заменяет работу по ssh на другом узле: пакеты, перезапуск kubelet и перезагрузку.', 'Explain that `cluster upgrade-node` stands for the work over ssh on another node: packages, a kubelet restart and a reboot.') },
  'control-plane': {
    minutes: 8,
    answer: bi('`cluster upgrade-node worker-1 v1.37.3` отказывается: kubelet стал бы новее kube-apiserver v1.36.7; `kubeadm upgrade plan` предлагает `kubeadm upgrade apply v1.37.3`; `kubeadm upgrade apply v1.37.3 -y` заканчивается строкой SUCCESS.', '`cluster upgrade-node worker-1 v1.37.3` refuses: the kubelet would be newer than kube-apiserver v1.36.7; `kubeadm upgrade plan` offers `kubeadm upgrade apply v1.37.3`; `kubeadm upgrade apply v1.37.3 -y` ends with a SUCCESS line.'),
  },
  'drain-idea': { minutes: 4 },
  nodes: {
    minutes: 12,
    note: bi('cp-1 тоже освобождают: на нём работает CoreDNS, и без drain поды CoreDNS остановятся при перезагрузке.', 'cp-1 is drained too: CoreDNS runs on it, and without drain its pods stop with the reboot.'),
    answer: bi('Для каждого узла: `kubectl drain УЗЕЛ --ignore-daemonsets`, `cluster ff 30s`, `cluster upgrade-node УЗЕЛ v1.37.3`, `kubectl uncordon УЗЕЛ`.', 'For each node: `kubectl drain NODE --ignore-daemonsets`, `cluster ff 30s`, `cluster upgrade-node NODE v1.37.3`, `kubectl uncordon NODE`.'),
  },
  check: { minutes: 3, answer: bi('kubelet v1.34 при сервере v1.37 допустим; control plane первым, потому что kubelet не может быть новее сервера; порядок: kubeadm, plan, apply, drain, kubelet, uncordon.', 'kubelet v1.34 with server v1.37 is allowed; the control plane first because a kubelet may not be newer than the server; the order: kubeadm, plan, apply, drain, kubelet, uncordon.') },
  summary: { minutes: 1 },
};

const ETCD: Record<string, PresenterNote> = {
  idea: { minutes: 4 },
  tls: { minutes: 4, note: bi('Покажите, как `etcdctl member list` без флагов пять секунд ждёт ответа и завершается с ошибкой. Пусть слушатели увидят это сами, прежде чем добавить флаги.', 'Show `etcdctl member list` without flags: it waits five seconds. Let learners see it themselves before adding the flags.') },
  'flags-howto': { minutes: 1 },
  save: {
    minutes: 8,
    answer: bi('`etcdctl <флаги> member list -w table`; `etcdctl <флаги> snapshot save /var/backups/etcd-snap.db`; `etcdutl snapshot status /var/backups/etcd-snap.db -w table`.', '`etcdctl <flags> member list -w table`; `etcdctl <flags> snapshot save /var/backups/etcd-snap.db`; `etcdutl snapshot status /var/backups/etcd-snap.db -w table`.'),
  },
  'photo-intro': { minutes: 1 },
  photo: { minutes: 4, skip: bi('Скажите одной фразой: снимок возвращает объекты, но не данные томов.', 'Say it in one sentence: a snapshot brings back objects, but not volume data.') },
  'restore-order': { minutes: 6 },
  members: { minutes: 2 },
  'restore-howto': { minutes: 1 },
  restore: {
    minutes: 14,
    note: bi('Попросите слушателей до перезапуска kubelet посмотреть `kubectl get pod etcd-cp-1 -n kube-system`: Pending после восстановления видели и на настоящем кластере.', 'Ask learners to look at `kubectl get pod etcd-cp-1 -n kube-system` before restarting the kubelet: Pending after a restore was seen on a real cluster too.'),
    answer: bi('`mv /etc/kubernetes/manifests/kube-apiserver.yaml /root/`; `etcdutl snapshot restore /var/backups/etcd-snap.db --data-dir /var/lib/etcd-restore`; `sed` меняет путь тома в `etcd.yaml`; `cluster ff 20s`; манифест API-сервера обратно; `cluster ff 20s`; `systemctl restart kubelet`.', '`mv /etc/kubernetes/manifests/kube-apiserver.yaml /root/`; `etcdutl snapshot restore /var/backups/etcd-snap.db --data-dir /var/lib/etcd-restore`; `sed` changes the volume path in `etcd.yaml`; `cluster ff 20s`; the API server’s manifest back; `cluster ff 20s`; `systemctl restart kubelet`.'),
  },
  check: { minutes: 2, answer: bi('Вернутся объекты, но не данные тома; API-сервер останавливают, чтобы никто не писал в базу и кеш сервера не разошёлся с новой базой.', 'The objects come back, but not the volume data; the API server is stopped so nobody writes to the database and the server’s cache does not diverge from the new database.') },
  summary: { minutes: 1 },
};

const IMMUTABLE: Record<string, PresenterNote> = {
  idea: { minutes: 5, note: bi('Спросите зал, сколько у них узлов, которые никто не решится пересоздать.', 'Ask the room how many of their nodes nobody would dare to recreate.') },
  capi: { minutes: 5 },
  'machines-intro': { minutes: 1 },
  machines: { minutes: 5 },
  'panel-howto': { minutes: 1 },
  replace: {
    minutes: 8,
    answer: bi('`kubectl get nodes -o wide` показывает OS-IMAGE kuberoot; для каждого рабочего узла `kubectl drain УЗЕЛ --ignore-daemonsets`, `cluster ff 30s`, `cluster replace-node УЗЕЛ v1.37.3`; появляются worker-3 и worker-4.', '`kubectl get nodes -o wide` shows the kuberoot OS-IMAGE; for each worker `kubectl drain NODE --ignore-daemonsets`, `cluster ff 30s`, `cluster replace-node NODE v1.37.3`; worker-3 and worker-4 appear.'),
  },
  where: { minutes: 2 },
  check: { minutes: 2, answer: bi('Узел заменяют машиной из того же образа; Machine — Pod, MachineSet — ReplicaSet, MachineDeployment — Deployment.', 'The node is replaced with a machine from the same image; Machine is Pod, MachineSet is ReplicaSet, MachineDeployment is Deployment.') },
  summary: { minutes: 1 },
};

export const PRESENTER: Record<LessonId, Record<string, PresenterNote>> = {
  'deep.node-anatomy': ANATOMY,
  'deep.node-join': JOIN,
  'deep.cluster-certs': CERTS,
  'deep.cluster-upgrade': UPGRADE,
  'deep.etcd-backup': ETCD,
  'deep.immutable-nodes': IMMUTABLE,
};

/** What the presenter of the whole module prepares. */
export const MODULE_NOTE = bi(
  'Модуль опирается на модули 2–8: объекты API, контроллеры, планировщик, Service и RBAC слушатели уже знают. Практика уроков идёт в симуляторе, от root на управляющем узле cp-1 кластера kubeadm, потому что настоящий кластер во вкладке не даёт ни kubeadm, ни файлов узла. Исключение — шаг урока 1 на настоящем узле из модуля 2, машине Linux в браузере с настоящим kubelet. Всё, что показано в выводах команд, записано на настоящем кластере kubeadm v1.36.7 → v1.37.3 с etcd 3.6.8, и на это можно сослаться, если спросят. Модуль рассчитан на четыре встречи до 90 минут: уроки 1 и 2, урок 3, урок 4, уроки 5 и 6. Лабораторные в конце модуля слушатели проходят сами между встречами.',
  'The module builds on modules 2–8: learners already know API objects, controllers, the scheduler, Services and RBAC. The practice of the lessons runs in the simulator, as root on the control-plane node cp-1 of a kubeadm cluster, because the tab’s real cluster offers neither kubeadm nor the node’s files. The exception is the step of lesson 1 on the real node from module 2, a Linux machine in the browser with a real kubelet. Everything shown in command output was recorded on a real kubeadm cluster v1.36.7 → v1.37.3 with etcd 3.6.8, and one may point to that if asked. The module runs as four meetings of up to 90 minutes: lessons 1 and 2, lesson 3, lesson 4, lessons 5 and 6. Learners do the practice lessons at the end of the module on their own between meetings.',
);

/** Notes for the presenter of a whole lesson. */
export const LESSON_NOTES: Record<LessonId, Bi> = {
  'deep.cluster-certs': bi(
    'Перед уроком откройте модель календаря сертификатов и проверьте, что перемотка доходит до истечения. Во время практики следите, чтобы слушатели перематывали время после каждого перемещения манифестов.',
    'Before the lesson open the certificate calendar model and check that fast-forward reaches the expiry. During the practice watch that learners move time forward after each move of the manifests.',
  ),
  'deep.etcd-backup': bi(
    'Флаги etcdctl длинные: подготовьте их в заметке, которую можно показать на экране, или попросите слушателей скопировать их из панели «Как выполнить».',
    'The etcdctl flags are long: have them in a note you can show on screen, or ask learners to copy them from the how-to panel.',
  ),
};
