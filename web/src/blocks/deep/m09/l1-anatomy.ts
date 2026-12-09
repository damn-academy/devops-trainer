// Module 9, lesson 1 «Узел изнутри». Core idea: a node is a machine where
// three programs work for the control plane (the kubelet, the container
// runtime, kube-proxy or its replacement) and that proves who it is with a
// certificate; the kubelet reads its configuration at start, keeps the
// node's lease and status alive, and when it falls silent the control plane
// marks the node NotReady after 50 s and evicts its pods after 300 s, while
// the containers on the node keep running. Practice: a root shell on cp-1 of
// a kubeadm cluster (simulator) and a node outage on a workstation.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options, step as labStep } from '../shared';
import { KUBELET_REAL_LAB } from './real-kubelet';
import { M, src } from './sources';
import { allReady, apiWorks, k8s, laptop, look, node, nodeFacts, nodeOf, ON_NODE, quiz, step, summary, text } from './shared';

export const ANATOMY_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m09-kubelet-stop',
    bi('На рабочем узле завершился kubelet, а машина и containerd работают дальше. Что через минуту происходит с контейнерами подов на этом узле?', 'On a worker node the kubelet has exited, while the machine and containerd keep running. What happens to the containers of the pods on that node a minute later?'),
    options(
      [bi('Продолжают работать, потому что ими управляет containerd, а не kubelet.', 'They keep running: containerd manages them.'), bi('Без kubelet никто не перезапустит упавший контейнер и не доложит о нём, но работающие процессы остаются на месте. Control plane при этом видит узел NotReady.', 'Without the kubelet nobody restarts a crashed container or reports on it, but the running processes stay where they are. The control plane meanwhile sees the node as NotReady.')],
      [bi('Останавливаются вместе с kubelet, потому что kubelet их родительский процесс.', 'They stop together with the kubelet, because the kubelet is their parent process.'), bi('Контейнеры — дочерние процессы shim, а не kubelet, поэтому завершение kubelet их не трогает.', 'The containers are children of the shim, not of the kubelet, so the kubelet exiting does not touch them.')],
      [bi('Их сразу переносят на другие узлы кластера, где kubelet работает.', 'They are moved at once to other nodes of the cluster where the kubelet runs.'), bi('Сначала узел 50 секунд считается работающим, а потом поды ещё 300 секунд терпят taint недоступного узла. И даже тогда создаются новые поды, а старые процессы на узле остаются.', 'First the node is considered alive for 50 seconds, and then the pods tolerate the unreachable taint for another 300 seconds. Even then new pods are created, while the old processes on the node remain.')],
    ),
    ['deep.node-lifecycle', 'deep.kubelet'],
  ),
  {
    id: 'deep.q.m09-outage-order',
    kind: 'order',
    prompt: bi('Рабочий узел потерял питание. Расставьте события в том порядке, в каком их увидит администратор.', 'A worker node has lost power. Put the events in the order the administrator will see them.'),
    steps: [
      { id: 'lease', text: bi('аренда узла в `kube-node-lease` перестаёт обновляться', 'the node’s lease in `kube-node-lease` stops being renewed') },
      { id: 'notready', text: bi('через 50 секунд узел становится NotReady и получает taint `unreachable`', 'after 50 seconds the node becomes NotReady and gets the `unreachable` taint') },
      { id: 'evict', text: bi('ещё через 300 секунд поды узла выселяются', 'another 300 seconds later the node’s pods are evicted') },
      { id: 'replace', text: bi('контроллеры создают замену подов на других узлах', 'the controllers create replacement pods on other nodes') },
    ],
    explain: bi('Узел сам ничего не сообщает. Контроллер узлов в kube-controller-manager замечает, что аренда давно не продлевалась, и ставит узлу taint, а поды выселяются, когда истекает время, в течение которого они этот taint терпят.', 'The node reports nothing by itself: the node controller in kube-controller-manager notices that the lease is stale and sets the taint, and the pods are evicted when the time they tolerate it runs out.'),
    concepts: ['deep.node-lifecycle'],
  },
];

const HEALTHY = node({ version: 'v1.37.3' });

export const nodeAnatomy: Lesson = {
  id: 'deep.node-anatomy',
  block: 'deep',
  title: bi('Узел изнутри: kubelet, среда выполнения и пульс узла', 'The node from the inside: the kubelet, the runtime and the node’s heartbeat'),
  summary: bi(
    'Узел — машина, на которой три программы выполняют решения control plane: kubelet приводит поды к описанию, среда выполнения запускает контейнеры, kube-proxy или его замена делает Service доступными. kubelet читает свою конфигурацию при запуске и раз в 10 секунд продлевает аренду узла. Узел, который перестал продлевать аренду, через 50 секунд становится NotReady, а через 300 секунд его поды выселяются, хотя контейнеры на самом узле продолжают работать.',
    'A node is a machine where three programs carry out the control plane’s decisions: the kubelet brings pods in line with their descriptions, the runtime starts containers, kube-proxy or its replacement makes Services reachable. The kubelet reads its configuration at start and renews the node’s lease every 10 seconds. A node that stops renewing its lease becomes NotReady after 50 seconds, and its pods are evicted after 300 seconds, although the containers on the node itself keep running.',
  ),
  introduces: ['deep.node', 'deep.kubelet-config', 'deep.node-lifecycle'],
  uses: ['deep.kubelet', 'deep.containerd', 'deep.cri', 'deep.static-pod', 'deep.manifest', 'deep.crictl', 'deep.apiserver', 'deep.lease', 'deep.kcm', 'deep.taint', 'deep.toleration', 'deep.kube-proxy', 'deep.deployment'],
  tier: 'core',
  minutes: 40,
  verifiedVersion: 'Kubernetes 1.36.7 and 1.37.3 on kubeadm, containerd 2 (deep/module-09/real/); the kube-lite simulator',
  sources: src([M.nodes, M.heartbeats, M.kubelet, M.kubeletConfig, M.taintEviction, M.ruNodes]),
  sections: [
    text(
      'idea',
      'До сих пор кластер был для нас control plane: API-сервер принимает желаемое, etcd его хранит, контроллеры и планировщик решают, что и где должно работать. Но решения ничего не значат, пока их кто-то не выполнит. Представьте завод с главной конторой и цехами. Контора пишет наряды, а в каждом цехе работают станки, которые делают дело, коммутатор, который соединяет звонки снаружи с нужным станком, и мастер, который читает наряды своего цеха и запускает станки. На проходной у мастера спрашивают пропуск, иначе в контору его не пустят.\n\nЦех — это узел кластера. Мастер — kubelet: он узнаёт у API-сервера, какие поды назначены его машине, и приводит машину к этому описанию. Станки — среда выполнения, обычно containerd, которая по командам kubelet через интерфейс CRI запускает контейнеры. Коммутатор — kube-proxy, который пишет правила для Service, или сетевой плагин, который берёт эту работу на себя, как Cilium в модуле 13. Пропуском служит сертификат узла: по нему API-сервер узнаёт, kubelet какого узла к нему обращается. Сертификатам посвящены следующие два урока, а здесь посмотрим на мастера и его станки.',
      'So far the cluster has been the control plane for us: the API server accepts the desired state, etcd stores it, the controllers and the scheduler decide what should run where. But decisions mean nothing until someone carries them out. Picture a factory with a head office and workshops. The office writes work orders, and every workshop has a foreman who reads the orders for that workshop and starts the machines, the machines that do the work, and a switchboard that connects outside calls to the right machine. At the gate the foreman is asked for a pass, otherwise the office will not let them in.\n\nA workshop is a cluster node. The foreman is the kubelet: it learns from the API server which pods are assigned to its machine and brings the machine in line with that description. The machines are the container runtime, usually containerd, which starts containers on the kubelet’s commands through the CRI interface. The switchboard is kube-proxy, which writes the rules for Services, or a network plugin that takes this work over, like Cilium in module 13. The pass is the node certificate: by it the API server knows that it is talking to the kubelet of this very node. The next two lessons are about certificates, and here we look at the foreman and the machines.',
      'hook',
    ),
    text(
      'config',
      'У мастера есть должностная инструкция, и он перечитывает её только при выходе на смену. Для kubelet это файл конфигурации, объект KubeletConfiguration, который kubeadm, программа, собравшая учебный кластер (о ней подробно в следующем уроке), кладёт в `/var/lib/kubelet/config.yaml`. В нём сказано, где находится сокет среды выполнения (`containerRuntimeEndpoint`), из какого каталога брать статические поды (`staticPodPath`, с ними вы знакомы по модулю 2), каким удостоверяющим центром проверять тех, кто обращается к самому kubelet (`clientCAFile`), и должен ли kubelet сам обновлять свой сертификат (`rotateCertificates`). Сам kubelet на машине — обычная служба systemd, поэтому его состояние показывает `systemctl status kubelet`, а его журнал — `journalctl -u kubelet`.\n\nВ терминале ниже вы работаете от root на управляющем узле cp-1 учебного кластера kubeadm. Терминал подключён к симулятору, потому что в настоящем кластере во вкладке файлов узла нет. На настоящем кластере те же команды выполняют, зайдя на узел по ssh. Посмотрите конфигурацию kubelet и состояние службы, найдите версии kubelet и среды выполнения на всех узлах, а затем остановите kubelet на cp-1 и проследите, что видит control plane.',
      'The foreman has a job description and rereads it only when the shift starts. For the kubelet this is the configuration file, a KubeletConfiguration object that kubeadm, the tool that built the training cluster (the next lesson covers it), puts at `/var/lib/kubelet/config.yaml`. It says where the runtime’s socket is (`containerRuntimeEndpoint`), which directory to take static pods from (`staticPodPath`; you know them from module 2), which certificate authority to check those who call the kubelet itself with (`clientCAFile`), and whether to renew its own certificate (`rotateCertificates`). The kubelet itself is an ordinary systemd service on the machine, so `systemctl status kubelet` shows its state and `journalctl -u kubelet` its log.\n\nIn the terminal below you are root on the control-plane node cp-1 of a training kubeadm cluster. It is the simulator: the real cluster in the tab has no node files. On a real cluster the same commands are run after logging in to the node over ssh. Look at the kubelet’s configuration and the service’s state, find the versions of the kubelet and the runtime on all nodes, then stop the kubelet on cp-1 and follow what the control plane sees.',
    ),
    step('inside', HEALTHY, [
      {
        id: 'read-config',
        prompt: bi('Выведите конфигурацию kubelet на cp-1 и найдите в ней каталог статических подов.', 'Print the kubelet’s configuration on cp-1 and find the static pod directory in it.'),
        check: { stdout: /staticPodPath: \/etc\/kubernetes\/manifests/ },
        hints: { H1: bi('Файл называется `config.yaml` и лежит в рабочем каталоге kubelet `/var/lib/kubelet`.', 'The file is called `config.yaml` and lies in the kubelet’s working directory `/var/lib/kubelet`.') },
        concepts: ['deep.kubelet-config'],
        real: ON_NODE,
      },
      {
        id: 'versions',
        prompt: bi('Покажите все узлы с версией kubelet, системой и средой выполнения каждого.', 'Show all nodes with the kubelet version, the system and the runtime of each.'),
        check: { stdout: /CONTAINER-RUNTIME[\s\S]*containerd:\/\// },
        hints: { H1: bi('Широкий вывод `kubectl get` добавляет колонки с системой узла.', 'The wide output of `kubectl get` adds columns with the node’s system.') },
        concepts: ['deep.node'],
        real: ON_NODE,
      },
      {
        id: 'stop',
        prompt: bi('Остановите kubelet на cp-1 и дождитесь, пока control plane пометит узел cp-1 как NotReady.', 'Stop the kubelet on cp-1 and wait until the control plane marks the node cp-1 as NotReady.'),
        check: { when: (f) => nodeOf(f, 'cp-1')?.ready === false && k8s(f).components?.['kubelet.cp-1'] === false },
        hints: {
          H1: bi('kubelet работает как служба systemd, а время в симуляторе проматывает команда `cluster ff 60s`.', 'The kubelet is a systemd service. `cluster ff 60s` moves time forward in the simulator.'),
          H2: bi('`systemctl stop kubelet`, затем `cluster ff 60s` и `kubectl get nodes`.', '`systemctl stop kubelet`, then `cluster ff 60s` and `kubectl get nodes`.'),
        },
        concepts: ['deep.node-lifecycle'],
        real: ON_NODE,
      },
      {
        id: 'still-running',
        prompt: bi('Пока kubelet остановлен, убедитесь, что API-сервер на cp-1 по-прежнему отвечает, потому что его контейнер работает и без kubelet.', 'While the kubelet is stopped, make sure the API server on cp-1 answers: its container runs without the kubelet.'),
        // Any kubectl answer counts: a table header, a version, a YAML or JSON object, cluster-info.
        check: { when: (f) => k8s(f).components?.['kubelet.cp-1'] === false && apiWorks(f), stdout: /(^|\n)NAME\s|Server Version:|apiVersion|control plane is running|"kind"/ },
        hints: { H1: bi('Любая команда kubectl, которая получила ответ, доказывает, что API-сервер работает, например список подов в `kube-system`.', 'Any kubectl command that got an answer proves the API server is alive, for example the list of pods in `kube-system`.') },
        concepts: ['deep.kubelet'],
        real: ON_NODE,
      },
      {
        id: 'start',
        prompt: bi('Запустите kubelet снова и дождитесь, пока все узлы будут Ready.', 'Start the kubelet again and wait until all nodes are Ready.'),
        check: { when: (f, s) => k8s(f).components?.['kubelet.cp-1'] === true && allReady(f) && (nodeFacts(f)?.kubeletSince ?? 0) > (nodeFacts(s)?.kubeletSince ?? 0) },
        concepts: ['deep.node-lifecycle'],
        real: ON_NODE,
      },
    ]),
    text(
      'real-intro',
      'В симуляторе остановленный kubelet ведёт себя так же, как настоящий, и это легко проверить на настоящей машине. Ниже узел из модуля 2: Linux в вашем браузере с containerd и настоящим kubelet, который запустил статический под `web`. Control plane на этой машине нет, поэтому за контейнерами следят напрямую через CRI командой `crictl ps`. Остановите kubelet и посмотрите, что стало с контейнером, а потом запустите kubelet снова.',
      'A stopped kubelet behaves in the simulator as a real one does, and this is easy to check on a real machine too. Below is the node from module 2: Linux in your browser with containerd and a real kubelet that has started the static pod `web`. This machine has no control plane, so the containers are watched directly through CRI with `crictl ps`. Stop the kubelet and see what happened to the container, then start the kubelet again.',
      'look',
    ),
    labStep('real', KUBELET_REAL_LAB, ['config', 'stopped', 'back']),
    text(
      'heartbeat',
      'Почему cp-1 стал NotReady не в ту же секунду, когда остановился kubelet? Узел сам не сообщает, что перестал работать: остановленный kubelet или обесточенная машина ничего отправить не могут. Поэтому пропажу узла замечает control plane, когда узел перестаёт выходить на связь. kubelet раз в 10 секунд продлевает аренду узла, объект Lease в пространстве имён `kube-node-lease` (её вы видели в модуле 3). Контроллер узлов в kube-controller-manager следит за этими арендами, и если аренда не продлевалась 50 секунд, он ставит узлу условие Ready со значением Unknown и taint `node.kubernetes.io/unreachable` с действием NoExecute.\n\nКаждый под по умолчанию терпит этот taint 300 секунд: такую терпимость ему дописывает API-сервер при создании. Когда пять минут проходят, под выселяют, и его контроллер создаёт замену на другом узле. Обратите внимание на то, что вы видели сами: контейнеры на узле при этом не останавливаются. API-сервер на cp-1 отвечал без kubelet, потому что контейнерами управляет containerd, а kubelet только приводит их к описанию. Если узел работает и только потерял связь, после выселения на нём ещё какое-то время работают старые копии подов, а на других узлах уже запущены новые. Для приложения, данные которого должна менять только одна копия, например для базы данных, это опасно.',
      'Why did cp-1 not become NotReady the very second the kubelet stopped? A node reports nothing about its death: a stopped or powerless node cannot speak. The control plane notices its silence. Every 10 seconds the kubelet renews the node’s lease, a Lease object in the `kube-node-lease` namespace (you saw it in module 3). The node controller in kube-controller-manager watches these leases, and if a lease has not been renewed for 50 seconds, it gives the node the Ready condition Unknown and the taint `node.kubernetes.io/unreachable` with the NoExecute effect.\n\nBy default every pod tolerates this taint for 300 seconds: the API server adds the toleration when the pod is created. When the five minutes are up, the pod is evicted and its controller creates a replacement on another node. Note what you saw yourself: the containers on the node do not stop. The API server on cp-1 answered without the kubelet, because containerd manages the containers and the kubelet only brings them in line with the description. If the node is alive and has only lost its connection, old copies of the pods keep running on it for a while after the eviction, and for applications with a single writer that is dangerous.',
    ),
    ...look('look-heartbeat', 'deep.x.m09-heartbeat'),
    text(
      'outage-intro',
      'Теперь отключите узел целиком, как при аварии питания, и дождитесь, пока вместо его подов на других узлах запустятся новые. На рабочем месте ниже кластер из трёх узлов и Deployment `web` с четырьмя репликами. Команды, которые начинаются со слова `cluster`, — команды тренажёра: в настоящем кластере их нет, и они заменяют то, что администратор делает руками на других машинах или чего ему пришлось бы ждать. Команда `cluster power off worker-1` выключает питание узла, а команда `cluster ff` проматывает время в симуляторе; на настоящем кластере пришлось бы ждать шесть минут.',
      'Now switch a node off completely, as in a power failure, and wait until replacements of its pods start on other nodes. At the workstation below there is a three-node cluster and the Deployment `web` with four replicas. Commands that begin with the word `cluster` are trainer commands: a real cluster does not have them, and they stand for what an administrator does by hand on other machines or would have to wait for. `cluster power off worker-1` cuts the node’s power, and `cluster ff` moves time forward in the simulator; on a real cluster you would wait six minutes.',
    ),
    step('outage', laptop({ kubectl: ['kubectl create deployment web --image=nginx:1.27 --replicas=4'] }), [
      {
        id: 'notready',
        prompt: bi('Выключите узел worker-1 и дождитесь, пока он станет NotReady.', 'Switch off the node worker-1 and wait until it becomes NotReady.'),
        check: { when: (f) => nodeOf(f, 'worker-1')?.ready === false },
        hints: { H1: bi('`cluster power off worker-1`, затем `cluster ff 60s` и `kubectl get nodes`.', '`cluster power off worker-1`, then `cluster ff 60s` and `kubectl get nodes`.') },
        concepts: ['deep.node-lifecycle'],
        real: {
          simOnly: bi('В настоящем кластере во вкладке один рабочий узел, и запустить поды больше негде, а время там не проматывается, поэтому задание проверяется в симуляторе. На настоящем кластере узел выключают так же, как в любой аварии, и ждут шесть минут.', 'The real cluster in the tab has one worker node, so there is nowhere to start new pods, and time cannot be fast-forwarded there, so the task is checked in the simulator. On a real cluster the node is switched off as in any outage, and one waits six minutes.'),
          onServer: { simOnly: bi('Выключать узлы кластера компании урок не должен, поэтому задание проверяется в симуляторе. Тот же опыт ставят на учебном кластере.', 'A lesson must not switch off the company cluster’s nodes, so the task is checked in the simulator. The same experiment is done on a training cluster.') },
        },
      },
      {
        id: 'moved',
        prompt: bi('Дождитесь, пока все четыре реплики `web` снова будут готовы на оставшихся узлах.', 'Wait until all four replicas of `web` are ready again on the remaining nodes.'),
        check: {
          when: (f) => nodeOf(f, 'worker-1')?.ready === false && (k8s(f).deployments ?? []).some((d) => d.name === 'web' && d.ready === 4),
          fail: [{ if: (f) => nodeOf(f, 'worker-1')?.ready !== false, say: bi('Узел worker-1 снова работает, и новые поды на других узлах не создавались. Выключите его и подождите шесть минут виртуального времени.', 'The node worker-1 is back, and no new pods were created on other nodes. Switch it off and wait six minutes of virtual time.') }],
        },
        hints: { H1: bi('Поды терпят taint недоступного узла пять минут. Перемотайте время на шесть минут и посмотрите командой `kubectl get pods -o wide`, на каких узлах теперь работают поды и как их зовут.', 'Pods tolerate an unreachable node for five minutes. Move time forward six minutes and see where the pods are now: `kubectl get pods -o wide`.') },
        concepts: ['deep.node-lifecycle'],
        real: {
          simOnly: bi('В настоящем кластере во вкладке один рабочий узел, и запустить поды больше негде, а время там не проматывается, поэтому задание проверяется в симуляторе. На настоящем кластере узел выключают так же, как в любой аварии, и ждут шесть минут.', 'The real cluster in the tab has one worker node, so there is nowhere to start new pods, and time cannot be fast-forwarded there, so the task is checked in the simulator. On a real cluster the node is switched off as in any outage, and one waits six minutes.'),
          onServer: { simOnly: bi('Выключать узлы кластера компании урок не должен, поэтому задание проверяется в симуляторе. Тот же опыт ставят на учебном кластере.', 'A lesson must not switch off the company cluster’s nodes, so the task is checked in the simulator. The same experiment is done on a training cluster.') },
        },
      },
    ]),
    ...look('look-node', 'deep.d.m09-node'),
    quiz('check', 'deep.q.m09-kubelet-stop', 'deep.q.m09-outage-order'),
    summary(
      'Узел — машина, где kubelet приводит поды к описанию, containerd запускает контейнеры, а kube-proxy или его замена делает Service доступными. kubelet читает `/var/lib/kubelet/config.yaml` при запуске, работает службой systemd и раз в 10 секунд продлевает аренду узла. Если аренда не продлевается 50 секунд, узел становится NotReady, ещё через 300 секунд поды выселяются, а контейнеры на самом узле работают дальше. В следующем уроке разберём, как новая машина становится узлом и получает свой пропуск.',
      'A node is a machine where the kubelet brings pods in line with their descriptions, containerd starts containers, and kube-proxy or its replacement makes Services reachable. The kubelet reads `/var/lib/kubelet/config.yaml` at start, runs as a systemd service and renews the node’s lease every 10 seconds. After 50 seconds of silence the node becomes NotReady, after 300 seconds the pods are evicted, while the containers on the node itself keep running. The next lesson shows how a new machine becomes a node and gets its pass.',
    ),
  ],
};
