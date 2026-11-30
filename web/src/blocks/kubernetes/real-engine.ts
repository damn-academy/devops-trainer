// Texts of the engine choice in the Kubernetes blocks: why a task stays in
// the simulator, and the "Where to run" section that compares the four
// places to practise.

import { bi } from '../../core/i18n';
import type { Section } from '../../core/types';

export const METRICS_SIM_ONLY = bi(
  'Команде `kubectl top` нужен сервер метрик (metrics-server), который собирает с узлов потребление процессора и памяти. В настоящем кластере вкладки его нет, поэтому задание выполняется в симуляторе.',
  '`kubectl top` needs the metrics server (metrics-server), which collects CPU and memory usage from the nodes. The real cluster of the tab has none, so the task runs in the simulator.',
);
export const HPA_SIM_ONLY = bi(
  'В настоящем кластере вкладки работает облегчённый набор контроллеров, и контроллера, который пересчитывает HPA, среди них нет. К тому же нагрузку и ход времени в этом задании задаёт команда `cluster`, а она есть только в симуляторе.',
  'The real cluster of the tab runs a reduced set of controllers, and the one that computes HPAs is not among them. Besides, the load and the passing of time in this task come from the `cluster` command, which exists only in the simulator.',
);

export const CI_SIM_ONLY = bi(
  'Это задание проверяет конвейер CI: тренажёр принимает `git push` на учебный сервер Git и запускает задания конвейера, которые уже выкатывают приложение в кластер. Учебный сервер Git и исполнитель заданий есть только в симуляторе, поэтому задание выполняется в нём.',
  'This task checks a CI pipeline: the trainer takes a `git push` to the training Git server and runs the pipeline’s jobs, which then roll the application out to the cluster. The training Git server and the job runner exist only in the simulator, so the task runs there.',
);
export const GITOPS_SIM_ONLY = bi(
  'Задание идёт на кластере kubeadm, где установлен Argo CD, и Argo CD следит за учебным репозиторием Git. В настоящем кластере вкладки нет ни Argo CD, ни такого репозитория, поэтому задание выполняется в симуляторе.',
  'The task runs on a kubeadm cluster with Argo CD installed, and Argo CD watches a training Git repository. The real cluster of the tab has neither Argo CD nor such a repository, so the task runs in the simulator.',
);
export const CLUSTER_CMD_SIM_ONLY = bi(
  'Задание выполняется командой тренажёра `cluster`, которая показывает или меняет то, к чему у kubectl доступа нет: маршруты и правила в ядре узла, питание узла, адрес, открытый в браузере. Эта команда есть только в симуляторе, поэтому задание выполняется в нём.',
  'The task is done with the trainer’s `cluster` command, which shows or changes what kubectl has no access to: the routes and rules in the node’s kernel, the node’s power, an address opened in the browser. The command exists only in the simulator, so the task runs there.',
);
export const CONTROL_PLANE_SIM_ONLY = bi(
  'Заданию нужен управляющий узел с kubelet, потому что агент должен работать и на нём. В настоящем кластере вкладки управляющие компоненты работают прямо в браузере и узлом кластера не являются, поэтому задание выполняется в симуляторе.',
  'The task needs a control-plane node with a kubelet, because the agent must run there too. In the real cluster of the tab the control-plane components run right in the browser and are not a node of the cluster, so the task runs in the simulator.',
);
export const HELM_SIM_ONLY = bi(
  'Команды helm в настоящем кластере вкладки нет: в браузере работает только kubectl, а учебный репозиторий чартов есть только в симуляторе. Поэтому задания с Helm выполняются в симуляторе.',
  'The real cluster of the tab has no helm command: only kubectl runs in the browser, and the training chart repository exists only in the simulator. So the Helm tasks run in the simulator.',
);
export const STORAGE_SIM_ONLY = bi(
  'Заданию нужен драйвер хранилища csi-hostpath, который создаёт тома по заявкам, и контроллер, который привязывает заявки к томам. В облегчённом наборе контроллеров настоящего кластера вкладки такого контроллера нет, и драйвера на узле тоже нет, поэтому задание выполняется в симуляторе.',
  'The task needs the csi-hostpath storage driver, which creates volumes for claims, and the controller that binds claims to volumes. The reduced set of controllers of the real cluster in the tab lacks that controller, and the node has no such driver either, so the task runs in the simulator.',
);
export const NETPOL_SIM_ONLY = bi(
  'Сеть узла в настоящем кластере вкладки не применяет NetworkPolicy: политику можно создать, но пакеты она не останавливает. Проверить, как политика действует на трафик, можно только в симуляторе.',
  'The node network of the real cluster in the tab does not enforce NetworkPolicy: a policy can be created, but it stops no packets. How a policy acts on traffic can be checked only in the simulator.',
);

// On the company's server (serverlab/cluster.ts) a task marked simOnly for
// the tab runs unless it says otherwise; these are the reasons of those
// that stay in the simulator there too.
export const ROUTE_SERVER_SIM_ONLY = bi(
  'Ответ этого задания — маршрут сети flannel к диапазону подов другого узла, записанный в адресах симулятора. В кластере на сервере компании сеть подов устроена по-другому, и у неё другие маршруты и адреса, поэтому задание выполняется в симуляторе.',
  'The answer of this task is the flannel route to another node’s pod range, in the simulator’s addresses. The pod network of the cluster on the company’s server is built differently, with other routes and addresses, so the task runs in the simulator.',
);
export const RULE_SERVER_SIM_ONLY = bi(
  'На узлах kuberoot kube-proxy работает в режиме nftables, и цепочки KUBE-SERVICES в iptables, которую ищет задание, там нет. Поэтому задание выполняется в симуляторе.',
  'The kube-proxy of a kuberoot node runs in nftables mode, so the node has no iptables chain KUBE-SERVICES, which the task looks for. The task runs in the simulator.',
);
export const CONTROL_PLANE_SERVER_SIM_ONLY = bi(
  'Заданию нужны три узла, и один из них — управляющий узел cp-1 с запретом (taint) control-plane. В кластере на сервере компании узлов меньше и называются они по-другому, поэтому задание выполняется в симуляторе.',
  'The task needs three nodes, one of them the control-plane node cp-1 with the control-plane taint. The cluster on the company’s server has fewer nodes with other names, so the task runs in the simulator.',
);
export const CI_SERVER_SIM_ONLY = bi(
  'Учебный сервер Git и исполнитель конвейера работают в браузере, внутри симулятора, и конвейер выкатывает приложение в кластер симулятора, а не в кластер на сервере компании. Поэтому задание выполняется в симуляторе.',
  'The training Git server and the pipeline’s job runner run in the simulator in the browser, and their jobs roll the application out to the simulator’s cluster, not to the cluster on the company’s server. So the task runs in the simulator.',
);
export const GITOPS_SERVER_SIM_ONLY = bi(
  'Задание выполняется в кластере kubeadm, где Argo CD следит за учебным репозиторием Git. Этот репозиторий хранится в браузере, внутри симулятора, и Argo CD в кластере на сервере компании до него не достаёт, поэтому задание выполняется в симуляторе.',
  'The task runs on a kubeadm cluster with Argo CD, which watches a training Git repository. That repository lives in the simulator in the browser, and an Argo CD in the cluster on the company’s server cannot see it, so the task runs in the simulator.',
);

/**
 * "Where to run": the first lesson of each Kubernetes block shows it. The
 * stage 1 text comes before pods and the control plane are taught, so it
 * names only what the learner knows by then; the stage 2 text names them.
 */
export const whereToRun = (stage: 1 | 2): Section => ({
  id: 'where-to-run',
  kind: 'text',
  step: 'explain',
  title: bi('Где выполнять задания по Kubernetes', 'Where to run the Kubernetes tasks'),
  body: stage === 1 ? STAGE1 : STAGE2,
});

const STAGE1 = bi(
  'Начиная со следующего урока вы будете набирать команды в терминалах, и выполнять их можно в пяти местах. Каждое из них даёт своё, а начать удобнее всего с первого, которое включено по умолчанию.\n\n' +
    '**Симулятор в браузере** открывается в каждом терминале урока сразу и ничего не требует, кроме вкладки. Он изображает кластер из трёх серверов со всеми его частями, умеет перематывать время и выключать серверы по сценарию урока, а после каждой вашей команды тренажёр смотрит на состояние кластера и отмечает выполненные задания. Все задания блока работают в симуляторе.\n\n' +
    '**Настоящий кластер во вкладке** включается переключателем над терминалом. В этом случае в вашей вкладке работают настоящие программы Kubernetes версии 1.37, которые обычно запускают на серверах, а рабочий сервер кластера изображает эмулятор процессора RISC-V. Команды отвечают так же, как в любом кластере, а задания проверяются по тем же правилам, что и в симуляторе. Платить за это приходится временем и памятью: при первом запуске вкладка скачивает около 300 МБ и занимает около 3 ГБ памяти, а каждый новый контейнер запускается несколько минут, потому что эмулятор медленнее настоящего процессора. Для упражнения, которому нужны два рабочих сервера, вкладка запускает второй эмулятор, который загружается около 7 минут и добавляет ещё около 2,4 ГБ памяти, и упражнение предупреждает об этом до запуска. Этот вариант предлагается только на компьютере с Chrome, Edge или Firefox. Некоторые задания остаются только в симуляторе, и рядом с каждым таким заданием написано, почему.\n\n' +
    '**Сервер компании** появляется в переключателе над терминалом, если компания установила курс вместе с серверной лабораторией. Тогда кластер работает на настоящих серверах компании, в вашем учебном пространстве, а kubectl и helm выполняются на машине ученика в том же пространстве. Такой кластер запускается за две-три минуты и работает со скоростью обычного сервера. Задания на нём проверяются по тем же правилам, что в симуляторе, и большая часть тех, что во вкладке остаются в симуляторе, выполняется здесь.\n\n' +
    '**dtlab на вашем компьютере** запускает настоящий сервер кластера в виртуальной машине по [инструкции по установке](#/local-lab). Он работает с обычной скоростью компьютера, и на нём идёт практика второго этапа блока. Для машины ученика и одного сервера кластера компьютеру нужно 8 ГБ памяти, два ядра процессора и 10 ГБ свободного места на диске.\n\n' +
    '**Свой или арендованный кластер** понадобится в конце второго этапа, когда вы соберёте Kubernetes целиком из трёх виртуальных машин у облачного провайдера или у себя дома. Это самый близкий к работе вариант, но машины принадлежат вам и стоят денег, пока их не удалили, поэтому тот этап заканчивается обязательной уборкой.',
  'From the next lesson on you will type commands in terminals, and they can run in five places. Each gives something of its own, and the first one, which is on by default, is the easiest start.\n\n' +
    '**The simulator in the browser** opens in every lesson terminal at once and needs nothing but the tab. It plays a cluster of three servers with all its parts, can fast-forward time and switch servers off as the lesson’s scenario says, and after every command the trainer looks at the state of the cluster and marks the tasks you have done. Every task of the block works in the simulator.\n\n' +
    '**The real cluster in the tab** is switched on above the terminal. Your tab then runs the real programs of Kubernetes 1.37 that normally run on servers, and the cluster’s worker server is a RISC-V processor emulator. Commands answer as in any cluster, and the tasks are checked by the same rules as in the simulator. The price is time and memory: the first start downloads about 300 MB and the tab takes about 3 GB of memory, and every new container takes a few minutes to start, because the emulator is slower than a real processor. For an exercise that needs two worker servers the tab starts a second emulator, which boots in about 7 minutes and adds about 2.4 GB of memory, and the exercise says so before the start. It is offered only on a computer with Chrome, Edge or Firefox. Some tasks stay in the simulator only, and each of them says why.\n\n' +
    '**The company’s server** appears in the switch above the terminal when a company has installed the course together with the server lab. The cluster then runs on real kuberoot nodes in a learning space on the company’s servers, with kubectl and helm on a learner machine in the same space. It starts in two or three minutes and runs at a server’s speed. The tasks are checked by the same rules as in the simulator, and most of those that stay in the simulator in the tab run here, Helm, volumes, network policies and the metrics server included.\n\n' +
    '**dtlab on your computer** runs a real server of the cluster in a virtual machine, following the [setup guide](#/local-lab). It runs at the computer’s own speed, and the second stage of the block is practised on it. The learner’s machine and one server of the cluster need 8 GB of memory, two processor cores and 10 GB of free disk space.\n\n' +
    '**Your own or a rented cluster** is needed at the end of the second stage, when you build Kubernetes whole from three virtual machines at a cloud provider or at home. It is the closest to real work, but the machines are yours and cost money until deleted, so that stage ends with a mandatory cleanup.',
);

const STAGE2 = bi(
    'Задания по Kubernetes можно выполнять в пяти местах, и каждое из них даёт своё. Начать удобнее всего в симуляторе, а остальные места пригодятся, когда захочется увидеть то же самое на настоящих программах.\n\n' +
      '**Симулятор в браузере** открывается в каждом терминале урока сразу и ничего не требует, кроме вкладки. Он воспроизводит API-сервер, планировщик, контроллеры, kubelet и сеть кластера из трёх узлов, умеет перематывать время и ломать узлы по сценарию урока, а после каждой команды тренажёр проверяет состояние кластера. Поэтому все задания блока работают в симуляторе, и именно он включён по умолчанию.\n\n' +
      '**Настоящий кластер во вкладке** включается переключателем над терминалом. Это настоящие kube-apiserver, планировщик и контроллеры Kubernetes 1.37, собранные для браузера, и рабочий узел с kubelet и containerd в эмуляторе процессора RISC-V. Команды kubectl отвечают так же, как в любом кластере, а тренажёр проверяет задания по тем же правилам, что и в симуляторе. За это приходится платить: при первом запуске вкладка скачивает около 300 МБ и занимает около 3 ГБ памяти, а каждый новый под запускается несколько минут. Упражнениям с несколькими узлами, например выводу узла на обслуживание, вкладка добавляет рабочие узлы в своих эмуляторах: каждый следующий узел загружается около 7 минут и занимает ещё около 2,4 ГБ, и упражнение говорит об этом до запуска. Нужен компьютер с браузером Chrome, Edge или Firefox, и на телефоне этот вариант не предлагается. Часть заданий остаётся только в симуляторе, например те, что опираются на сервер метрик, на Helm или на команду тренажёра `cluster`, и рядом с таким заданием написано, почему.\n\n' +
      '**Сервер компании** появляется в переключателе над терминалом, если компания установила курс вместе с серверной лабораторией. Тогда кластер состоит из настоящих узлов kuberoot в учебном пространстве на серверах компании, а kubectl и helm выполняются на машине ученика в том же пространстве. Такой кластер запускается за две-три минуты и работает со скоростью обычного сервера. Задания на нём проверяются по тем же правилам, что в симуляторе, и здесь выполняются в том числе задания с Helm, томами, сетевыми политиками и сервером метрик, которые во вкладке остаются в симуляторе.\n\n' +
      '**dtlab на вашем компьютере** запускает настоящий узел kuberoot в виртуальной машине по [инструкции по установке](#/local-lab). Он работает с обычной скоростью компьютера, на нём ставятся Helm-чарты и контроллеры входа, а проверку выполняет скрипт, который снимает состояние кластера и отдаёт его тренажёру. Для машины ученика и одного узла компьютеру нужно 8 ГБ памяти, два ядра процессора и 10 ГБ свободного места на диске. На таком узле идёт практика второго этапа блока.\n\n' +
      '**Свой или арендованный кластер** нужен, когда вы собираете Kubernetes целиком: три виртуальные машины у облачного провайдера или у себя дома, kubeadm, сеть Cilium и восстановление кластера из резервной копии. Это самый близкий к работе вариант, но машины принадлежат вам и стоят денег, пока не удалены, поэтому второй этап блока заканчивается обязательной уборкой.',
    'The Kubernetes tasks can be done in five places, and each gives something of its own. The simulator is the easiest start; the other places come in handy once you want to see the same thing on real programs.\n\n' +
      '**The simulator in the browser** opens in every lesson terminal at once and needs nothing but the tab. It reproduces the API server, scheduler, controllers, kubelet and network of a three-node cluster, can fast-forward time and break nodes as the lesson’s scenario says, and after every command the trainer checks the state of the cluster. That is why every task of the block works in the simulator and why it is on by default.\n\n' +
      '**The real cluster in the tab** is switched on above the terminal. It runs the real kube-apiserver, scheduler and controllers of Kubernetes 1.37 built for the browser, and a worker node with a kubelet and containerd in a RISC-V processor emulator. kubectl answers as in any cluster, and the trainer checks the tasks by the same rules as in the simulator. The price: the first start downloads about 300 MB and the tab takes about 3 GB of memory, and every new pod takes a few minutes to start. For exercises with several nodes, such as taking a node out for maintenance, the tab adds worker nodes in emulators of their own: each further node boots in about 7 minutes and takes about 2.4 GB more, and the exercise says so before the start. It needs a computer with Chrome, Edge or Firefox and is not offered on a phone. Some tasks stay in the simulator only, for example those that rely on the metrics server, on Helm or on the trainer’s `cluster` command, and such a task says why.\n\n' +
      '**The company’s server** appears in the switch above the terminal when a company has installed the course together with the server lab. The cluster then runs on real kuberoot nodes in a learning space on the company’s servers, with kubectl and helm on a learner machine in the same space. It starts in two or three minutes and runs at a server’s speed. The tasks are checked by the same rules as in the simulator, and most of those that stay in the simulator in the tab run here, Helm, volumes, network policies and the metrics server included.\n\n' +
      '**dtlab on your computer** runs a real kuberoot node in a virtual machine, following the [setup guide](#/local-lab). It runs at the computer’s own speed, takes Helm charts and ingress controllers, and the check is a script that reads the state of the cluster and hands it to the trainer. The learner’s machine and one node need 8 GB of memory, two processor cores and 10 GB of free disk space. The second stage of the block is practised on such a node.\n\n' +
      '**Your own or a rented cluster** is needed when you build Kubernetes whole: three virtual machines at a cloud provider or at home, kubeadm, the Cilium network and restoring the cluster from a backup. It is the closest to real work, but the machines are yours and cost money until deleted, so the second stage of the block ends with a mandatory cleanup.',
);

// Addresses in output checks: the simulator models a k3s cluster (pods in
// 10.42.0.0/16, Services in 10.43.0.0/16, nodes cp-1 and worker-N), the real
// cluster in the tab kubeadm's defaults (10.244.0.0/16, 10.96.0.0/12) and
// kuberoot's node names (kuberoot-<last bytes of the MAC>), and the cluster
// on the company's server kuberoot's own defaults (10.200.0.0/16,
// 10.201.0.0/16), apart from the 10.244/16 and 10.96/12 of the Kubernetes
// the lab runs in. A check that reads an address accepts the plan of each
// engine, never any address.
