// Concepts of module 5: virtual machines and Kubernetes as a service.

import { bi } from '../../../../core/i18n';
import type { Concept } from '../../../../core/types';

const DISK = 'cozystack-fundamentals.vm-disk';
const VM = 'cozystack-fundamentals.vm-instance';
const K8S = 'cozystack-fundamentals.tenant-kubernetes';

export const M5_CONCEPTS: Concept[] = [
  {
    id: 'cozy.vmdisk',
    term: bi('VMDisk', 'VMDisk'),
    // Named as catalog applications from module 1 on (the Marketplace cards), so not scanned.
    scan: false,
    short: bi(
      'VMDisk — приложение каталога Cozystack, которое создаёт диск виртуальной машины из образа по ссылке, из коллекции образов, из загруженного файла или из копии другого диска. Диск существует отдельно от машины, поэтому его можно подключить к другой машине.',
      'VMDisk is a Cozystack catalog application that creates a virtual machine disk from an image at a URL, from the image collection, from an uploaded file or as a copy of another disk. The disk exists apart from any machine, so it can be attached to another machine.',
    ),
    introducedIn: DISK,
  },
  {
    id: 'cozy.vminstance',
    term: bi('VMInstance', 'VMInstance'),
    scan: false,
    short: bi(
      'VMInstance — приложение каталога Cozystack, которое описывает саму виртуальную машину: её размер, профиль гостевой системы, подключённые диски и сети. Платформа превращает его в объект VirtualMachine системы KubeVirt.',
      'VMInstance is a Cozystack catalog application that describes the virtual machine itself: its size, guest profile, attached disks and networks. The platform turns it into a KubeVirt VirtualMachine object.',
    ),
    introducedIn: VM,
  },
  {
    id: 'cozy.instance-type',
    term: bi('тип экземпляра', 'instance type'),
    forms: { ru: ['типа экземпляра', 'типу экземпляра', 'типом экземпляра', 'типы экземпляров', 'типов экземпляров'], en: ['instance types'] },
    short: bi(
      'Тип экземпляра — заранее заданный размер виртуальной машины, например `u1.small` с одним процессором и 2 ГиБ памяти. Профиль (`instanceProfile`) дополняет его настройками под гостевую систему.',
      'An instance type is a predefined virtual machine size, such as `u1.small` with one CPU and 2 GiB of memory. A profile (`instanceProfile`) adds settings for the guest operating system.',
    ),
    introducedIn: VM,
    scan: false,
  },
  {
    id: 'cozy.cdi',
    term: bi('CDI', 'CDI'),
    short: bi(
      'CDI (Containerized Data Importer) — дополнение KubeVirt, которое наполняет том данными: скачивает образ по ссылке, принимает загрузку или копирует другой том. Его объект DataVolume показывает фазу и ход загрузки.',
      'CDI (Containerized Data Importer) is a KubeVirt add-on that fills a volume with data: it downloads an image from a URL, accepts an upload or copies another volume. Its DataVolume object shows the phase and the progress of the import.',
    ),
    introducedIn: DISK,
  },
  {
    id: 'cozy.virt-launcher',
    term: bi('virt-launcher', 'virt-launcher'),
    short: bi(
      'virt-launcher — под, внутри которого KubeVirt запускает процесс виртуальной машины. Скедулер Kubernetes ставит его на узел так же, как любой другой под, и машина работает там, где работает этот под.',
      'virt-launcher is the pod in which KubeVirt runs the virtual machine process. The Kubernetes scheduler places it on a node like any other pod, and the machine runs where this pod runs.',
    ),
    introducedIn: VM,
    scan: false,
  },
  {
    id: 'cozy.live-migration',
    term: bi('живая миграция', 'live migration'),
    forms: { ru: ['живой миграции', 'живую миграцию', 'живой миграцией'], en: ['live migrations', 'live-migrates', 'live-migrate'] },
    short: bi(
      'Живая миграция — перенос работающей виртуальной машины на другой узел без остановки: KubeVirt запускает новый под virt-launcher, копирует в него память машины и переключает её туда. Для этого диск машины должен быть доступен с обоих узлов.',
      'Live migration moves a running virtual machine to another node without stopping it: KubeVirt starts a new virt-launcher pod, copies the machine’s memory into it and switches the machine over. The machine’s disk must be reachable from both nodes for this.',
    ),
    introducedIn: VM,
    scan: false,
  },
  {
    id: 'cozy.tenant-kubernetes',
    term: bi('Kubernetes тенанта', 'tenant Kubernetes'),
    forms: { ru: ['кластер тенанта', 'кластера тенанта', 'кластеры тенантов'], en: ['tenant cluster', 'tenant clusters'] },
    short: bi(
      'Kubernetes тенанта — отдельный кластер Kubernetes, который команда заказывает в каталоге приложением `kubernetes`. Его control plane работает подами в кластере платформы, а рабочими узлами служат виртуальные машины.',
      'Tenant Kubernetes is a separate Kubernetes cluster that a team orders from the catalog as the `kubernetes` application. Its control plane runs as pods in the platform cluster, and its worker nodes are virtual machines.',
    ),
    introducedIn: K8S,
    scan: false,
  },
  {
    id: 'cozy.kamaji',
    term: bi('Kamaji', 'Kamaji'),
    short: bi(
      'Kamaji — открытый проект, который запускает control plane кластера Kubernetes (kube-apiserver, controller-manager, scheduler) подами внутри другого кластера. С его помощью Cozystack размещает control plane каждого кластера тенанта в кластере платформы.',
      'Kamaji is an open-source project that runs the control plane of a Kubernetes cluster (kube-apiserver, controller-manager, scheduler) as pods inside another cluster. With it, Cozystack places the control plane of every tenant cluster in the platform cluster.',
    ),
    introducedIn: K8S,
  },
  {
    id: 'cozy.cluster-api',
    term: bi('Cluster API', 'Cluster API'),
    short: bi(
      'Cluster API — проект Kubernetes, который описывает машины кластера объектами Kubernetes (Machine, MachineDeployment) и сам создаёт и заменяет их. В Cozystack он создаёт рабочие узлы кластеров тенантов виртуальными машинами Talos.',
      'Cluster API is a Kubernetes project that describes a cluster’s machines as Kubernetes objects (Machine, MachineDeployment) and creates and replaces them itself. In Cozystack it creates the worker nodes of tenant clusters as Talos virtual machines.',
    ),
    introducedIn: K8S,
    scan: false,
  },
];
