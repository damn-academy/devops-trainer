// Presenter layer of the module's practice: the four labs, the module quiz in
// deep.m09.final and the notes on the module exam (how to review it, answers
// to its tasks and to its free questions). The labs are homework between
// meetings, so they carry no session minutes; the presenter needs their
// answers when a learner asks why a goal was not counted.

import { bi, type Bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

const join = (...xs: Bi[]): Bi => bi(xs.map((x) => x.ru).join('\n\n'), xs.map((x) => x.en).join('\n\n'));

export const LAB_NODE_PRESENTER: Record<string, PresenterNote> = {
  lab: {
    note: bi(
      'Слушатели часто ищут причину в `kubectl describe node`, но узел NotReady ничего не говорит о том, почему не запускается kubelet. Причина записана только в журнале службы: `journalctl -u kubelet` показывает строку `dial unix /var/run/containerd/containerd.socket: connect: no such file or directory`. Коллега ошибся в одной букве: сокет containerd называется `containerd.sock`.',
      'Learners often look for the cause in `kubectl describe node`, but a NotReady node says nothing about why the kubelet does not start. The cause is written only in the service’s journal: `journalctl -u kubelet` shows the line `dial unix /var/run/containerd/containerd.socket: connect: no such file or directory`. The colleague got one letter wrong: containerd’s socket is called `containerd.sock`.',
    ),
    answer: bi(
      '`journalctl -u kubelet`; затем `sed -i \'s#containerd.socket#containerd.sock#\' /var/lib/kubelet/config.yaml`, `systemctl restart kubelet`, `cluster ff 30s` и `kubectl get nodes`: все три узла Ready. Если слушатель исправил файл, но не перезапустил kubelet, цель не засчитывается: kubelet читает конфигурацию только при запуске.',
      '`journalctl -u kubelet`; then `sed -i \'s#containerd.socket#containerd.sock#\' /var/lib/kubelet/config.yaml`, `systemctl restart kubelet`, `cluster ff 30s` and `kubectl get nodes`: all three nodes are Ready. If a learner fixed the file but did not restart the kubelet, the goal is not counted: the kubelet reads its configuration only at start.',
    ),
  },
};

export const LAB_UPGRADE_PRESENTER: Record<string, PresenterNote> = {
  lab: {
    note: bi(
      'Цель засчитывается по состоянию: все три узла на v1.37.3, ни один не закрыт для подов, ни один не перезагружался с подами приложения, и у `cart` в `shop` три готовые реплики. Чаще всего слушатели забывают освободить cp-1: на нём работают поды CoreDNS и могут работать поды `cart`.',
      'The goal is counted by state: all three nodes on v1.37.3, none closed to pods, none rebooted with application pods, and `cart` in `shop` has three ready replicas. Most often learners forget to drain cp-1: CoreDNS pods run there, and `cart` pods may too.',
    ),
    answer: bi(
      '`kubeadm upgrade apply v1.37.3 -y`; затем для worker-1, worker-2 и cp-1 по очереди: `kubectl drain УЗЕЛ --ignore-daemonsets`, `cluster upgrade-node УЗЕЛ v1.37.3`, `kubectl uncordon УЗЕЛ`. После последнего узла `cluster ff 30s`, чтобы поды `cart` снова стали готовы.',
      '`kubeadm upgrade apply v1.37.3 -y`; then for worker-1, worker-2 and cp-1 in turn: `kubectl drain NODE --ignore-daemonsets`, `cluster upgrade-node NODE v1.37.3`, `kubectl uncordon NODE`. After the last node `cluster ff 30s`, so that the `cart` pods are ready again.',
    ),
  },
};

export const LAB_ETCD_PRESENTER: Record<string, PresenterNote> = {
  lab: {
    note: bi(
      'Первая цель засчитывается, когда etcd работает как новый участник на восстановленном каталоге и объекты `billing` вернулись; вторая — когда под etcd в `kube-system` снова Running, а kubectl отвечает. Если первая цель не закрывается, почти всегда забыт шаг с `hostPath` в `etcd.yaml`; если вторая — не перезапущен kubelet.',
      'The first goal counts once etcd runs as a new member on the restored directory and the `billing` objects are back; the second once the etcd pod in `kube-system` is Running again and kubectl answers. If the first goal does not close, the `hostPath` step in `etcd.yaml` is almost always missing; if the second, the kubelet was not restarted.',
    ),
    answer: bi(
      '`mv /etc/kubernetes/manifests/kube-apiserver.yaml /root/`; `etcdutl snapshot restore /var/backups/nightly.db --data-dir /var/lib/etcd-restore`; `sed -i \'s#path: /var/lib/etcd$#path: /var/lib/etcd-restore#\' /etc/kubernetes/manifests/etcd.yaml`; `cluster ff 20s`; `mv /root/kube-apiserver.yaml /etc/kubernetes/manifests/`; `cluster ff 20s`; `kubectl get ns`; `systemctl restart kubelet`; `cluster ff 20s`.',
      '`mv /etc/kubernetes/manifests/kube-apiserver.yaml /root/`; `etcdutl snapshot restore /var/backups/nightly.db --data-dir /var/lib/etcd-restore`; `sed -i \'s#path: /var/lib/etcd$#path: /var/lib/etcd-restore#\' /etc/kubernetes/manifests/etcd.yaml`; `cluster ff 20s`; `mv /root/kube-apiserver.yaml /etc/kubernetes/manifests/`; `cluster ff 20s`; `kubectl get ns`; `systemctl restart kubelet`; `cluster ff 20s`.',
    ),
  },
};

export const LAB_CERTS_PRESENTER: Record<string, PresenterNote> = {
  lab: {
    note: bi(
      'Лабораторная различает три стадии починки, и сообщение о неудаче называет ту, на которой слушатель остановился. До `renew` kubectl отвечает ошибкой x509: просрочен сертификат API-сервера. После `renew` API-сервер сам перечитывает свой серверный сертификат, и kubectl отвечает уже Unauthorized: в `~/.kube/config` старая копия `admin.conf`. После копии kubectl работает, но цель не засчитана, пока не перезапущены статические поды: controller-manager и scheduler входят с сертификатами, прочитанными при запуске, и новые поды не появляются.',
      'The lab tells three stages of the repair apart, and the failure message names the stage where the learner stopped. Before `renew` kubectl answers with an x509 error: the API server’s certificate has expired. After `renew` the API server reloads its serving certificate by itself, and kubectl answers Unauthorized instead: `~/.kube/config` holds an old copy of `admin.conf`. After the copy kubectl works, but the goal is not counted until the static pods are restarted: controller-manager and scheduler log in with the certificates they read at start, and no new pods appear.',
    ),
    answer: bi(
      '`kubeadm certs renew all`; `mkdir -p /etc/kubernetes/manifests-off && mv /etc/kubernetes/manifests/*.yaml /etc/kubernetes/manifests-off/`; `cluster ff 20s`; `mv /etc/kubernetes/manifests-off/*.yaml /etc/kubernetes/manifests/`; `cluster ff 20s`; `cp /etc/kubernetes/admin.conf /root/.kube/config`; `kubectl get nodes`.',
      '`kubeadm certs renew all`; `mkdir -p /etc/kubernetes/manifests-off && mv /etc/kubernetes/manifests/*.yaml /etc/kubernetes/manifests-off/`; `cluster ff 20s`; `mv /etc/kubernetes/manifests-off/*.yaml /etc/kubernetes/manifests/`; `cluster ff 20s`; `cp /etc/kubernetes/admin.conf /root/.kube/config`; `kubectl get nodes`.',
    ),
  },
};

export const EXAM_NOTES: Record<string, Bi> = {
  review: bi(
    'Экзамен слушатели сдают сами, вне встречи. Каждая задача начинается на свежем cp-1, засчитывается состояние кластера, а не набранные команды, и проверка идёт автоматически; порог 70 баллов и обе обязательные задачи, обновление и etcd, названы во вступлении экзамена. До сдачи не разбирайте с группой задачи экзамена. После сдачи разберите вопросы на объяснение: их проверяет человек по ключевым пунктам ниже.',
    'Learners take the exam on their own, outside a meeting. Each task starts on a fresh cp-1, the state of the cluster counts rather than the commands typed, and the checking is automatic; the pass mark of 70 points and both required tasks, the upgrade and etcd, are named in the exam’s introduction. Before the exam, do not go through its tasks with the group. Afterwards, go through the free questions: a person checks them against the key points below.',
  ),
  tasks: bi(
    '**Ответы к задачам.** Обновление: в `upgrade-finish` сначала `kubectl uncordon worker-1`, потом worker-2 и cp-1 через drain, `cluster upgrade-node … v1.37.3` и uncordon; в `upgrade-older` сначала `kubeadm upgrade apply v1.36.7 -y`, потом все три узла тем же порядком. etcd: остановить API-сервер, `etcdutl snapshot restore СНИМОК --data-dir КАТАЛОГ` (в `etcd-payments` каталог задан, `/var/lib/etcd-from-backup`), поменять `hostPath` в `etcd.yaml`, вернуть API-сервер и перезапустить kubelet. Сертификаты: в `certs-not-restarted` kubectl уже работает, а controller-manager и scheduler входят со старыми сертификатами, поэтому достаточно перезапустить статические поды; в `certs-old-kubeconfig` статические поды уже перезапущены, и достаточно скопировать `admin.conf` в `~/.kube/config`. Узел: `journalctl -u kubelet` показывает ошибку в `clientCAFile` (`ca.pem` вместо `ca.crt`) или в `staticPodPath` (`manifest` вместо `manifests`); исправить файл и перезапустить kubelet. За рамками уроков: удалить токены без срока командой `kubeadm token delete`, оставив токен со сроком.',
    '**Answers to the tasks.** Upgrade: in `upgrade-finish` first `kubectl uncordon worker-1`, then worker-2 and cp-1 through drain, `cluster upgrade-node … v1.37.3` and uncordon; in `upgrade-older` first `kubeadm upgrade apply v1.36.7 -y`, then all three nodes in the same order. etcd: stop the API server, `etcdutl snapshot restore SNAPSHOT --data-dir DIRECTORY` (in `etcd-payments` the directory is given, `/var/lib/etcd-from-backup`), change the `hostPath` in `etcd.yaml`, bring the API server back and restart the kubelet. Certificates: in `certs-not-restarted` kubectl already works while controller-manager and scheduler log in with old certificates, so restarting the static pods is enough; in `certs-old-kubeconfig` the static pods are already restarted, and copying `admin.conf` to `~/.kube/config` is enough. Node: `journalctl -u kubelet` shows the mistake in `clientCAFile` (`ca.pem` instead of `ca.crt`) or in `staticPodPath` (`manifest` instead of `manifests`); fix the file and restart the kubelet. Beyond the lessons: delete the tokens without a term with `kubeadm token delete`, keeping the token that has one.',
  ),
  e1: bi(
    '**Вопрос о порядке обновления.** Засчитывается ответ, в котором сказано, что kubelet не может быть новее API-сервера, потому что новый kubelet может обратиться к полям и API, которых старый сервер не знает, и что отставать на три минорные версии kubelet может, поэтому узлы обновляют после control plane и по одному.',
    '**The question on the upgrade order.** Count an answer that says a kubelet must not be newer than the API server, because a new kubelet may use fields and APIs the old server does not know, and that a kubelet may lag by three minor versions, so the nodes are upgraded after the control plane and one at a time.',
  ),
  e2: bi(
    '**Вопрос о ночном снимке.** Засчитывается ответ, в котором сказано, что снимок etcd хранит объекты API, но не данные на томах, что данные томов сохраняют отдельно (снимками томов или Velero) и что снимок нужно проверять восстановлением.',
    '**The question on the nightly snapshot.** Count an answer that says an etcd snapshot keeps API objects but not the data on volumes, that volume data is saved separately (with volume snapshots or Velero), and that a snapshot must be checked by restoring it.',
  ),
  e3: bi(
    '**Вопрос о сроках сертификатов.** Засчитывается ответ, в котором названы регулярные обновления через `kubeadm upgrade apply`, мониторинг сроков (`kubeadm certs check-expiration` по расписанию или метрика `apiserver_client_certificate_expiration_seconds`) и то, что клиентский сертификат kubelet ротируется сам.',
    '**The question on certificate terms.** Count an answer that names regular upgrades with `kubeadm upgrade apply`, monitoring of the terms (`kubeadm certs check-expiration` on a schedule or the `apiserver_client_certificate_expiration_seconds` metric), and the fact that the kubelet’s client certificate rotates itself.',
  ),
};

export const FINAL_PRESENTER: Record<string, PresenterNote> = {
  intro: {
    note: bi('Проверку по модулю удобно провести в конце четвёртой встречи: в ней пять вопросов, и она занимает около десяти минут.', 'The module quiz fits the end of the fourth meeting: it has five items and takes about ten minutes.'),
  },
  quiz: {
    note: bi('Дайте группе ответить самостоятельно, затем разберите вопрос со скриптом восстановления: ошибка в нём та, которую на настоящем кластере делают чаще всего.', 'Let the group answer on their own, then go through the question with the restore script: its mistake is the one made most often on real clusters.'),
    answer: bi(
      'Сертификаты: `ca.crt` действует десять лет и `renew` его не трогает; `apiserver.crt` действует год и продлевается `renew` или `upgrade apply`; `kubelet-client-current.pem` kubelet заказывает себе сам; `kubelet.crt` самоподписанный и не ротируется. Освобождение узла: `kubectl drain worker-2 --ignore-daemonsets`. Ошибка в скрипте — строка 2: восстанавливать нужно в новый каталог и переключать на него манифест etcd. Доказательство восстановления — новый ID участника в `etcdctl member list`. Политика запрещает ставить kubelet v1.37 до обновления control plane.',
      'Certificates: `ca.crt` is valid for ten years and `renew` does not touch it; `apiserver.crt` is valid for a year and is renewed by `renew` or `upgrade apply`; the kubelet orders `kubelet-client-current.pem` itself; `kubelet.crt` is self-signed and not rotated. Emptying the node: `kubectl drain worker-2 --ignore-daemonsets`. The mistake in the script is line 2: the restore goes into a new directory, and etcd’s manifest is switched to it. The proof of a restore is a new member ID in `etcdctl member list`. The policy forbids putting kubelet v1.37 on a node before the control plane is upgraded.',
    ),
  },
  cheatsheet: {
    note: bi('Шпаргалку стоит показать на экране в конце модуля: она собирает в одно место то, что разбросано по пяти урокам, и её слушатели унесут на дежурство.', 'Show the cheat sheet on screen at the end of the module: it gathers in one place what is scattered across five lessons, and learners take it with them on call.'),
  },
  exam: { note: join(...Object.values(EXAM_NOTES)) },
};
