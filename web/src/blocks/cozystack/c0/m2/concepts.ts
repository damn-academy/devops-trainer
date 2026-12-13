// Concepts of module 2 «Слои платформы». Product names that other blocks of
// the site also mention (Talos, LINSTOR, KubeVirt, Flux, Cilium) are not
// scanned in prose; the Cozystack-only kinds (PackageSource, the operator)
// are.

import { bi } from '../../../../core/i18n';
import type { Concept } from '../../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string], forms?: Concept['forms'], scan = false): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn: `cozystack-fundamentals.${introducedIn}`,
  scan,
  ...(forms ? { forms } : {}),
});

export const M2_CONCEPTS: Concept[] = [
  // ── lesson 1: the layers ──
  c('cozy.talos', 'layers', ['Talos Linux', 'Talos Linux'], [
    'Talos Linux — операционная система, собранная только для узлов Kubernetes. В ней нет оболочки, входа по SSH и менеджера пакетов, корневая файловая система доступна только для чтения, а настраивают и обновляют узел через API командой `talosctl` или инструментом Talm. Cozystack ставят на узлы с Talos по умолчанию.',
    'Talos Linux is an operating system built only for Kubernetes nodes. It has no shell, no SSH login and no package manager, its root file system is read-only, and a node is configured and upgraded through an API with `talosctl` or the Talm tool. Cozystack is installed on Talos nodes by default.',
  ], { ru: ['Talos'], en: ['Talos'] }),
  c('cozy.management-cluster', 'layers', ['управляющий кластер', 'management cluster'], [
    'Управляющий кластер — кластер Kubernetes на серверах поставщика, в котором работает сама платформа Cozystack: её оператор, Flux, хранилище, сеть, виртуализация, консоль и операторы приложений. Базы данных и машины клиентов работают в нём же, а кластеры Kubernetes, которые заказывают клиенты, — отдельные кластеры внутри него.',
    'The management cluster is the Kubernetes cluster on the provider’s servers in which the Cozystack platform itself runs: its operator, Flux, storage, networking, virtualization, the console and the application operators. Clients’ databases and machines run in it too, while the Kubernetes clusters that clients order are separate clusters inside it.',
  ], { ru: ['управляющего кластера', 'управляющем кластере', 'управляющий кластер Kubernetes'], en: ['management Kubernetes cluster'] }),
  c('cozy.linstor', 'layers', ['LINSTOR', 'LINSTOR'], [
    'LINSTOR — система управления блочным хранилищем, которую Cozystack ставит по умолчанию. Она раскладывает тома по дискам узлов и вместе с модулем ядра DRBD держит копии одного тома на нескольких узлах, повторяя каждую запись на всех копиях. Тома для подов и машин LINSTOR выдаёт через драйвер CSI `linstor.csi.linbit.com`.',
    'LINSTOR is the block storage manager Cozystack installs by default. It places volumes on the nodes’ disks and, together with the DRBD kernel module, keeps copies of one volume on several nodes, repeating every write on all copies. LINSTOR provides volumes to pods and machines through the CSI driver `linstor.csi.linbit.com`.',
  ]),
  c('cozy.storage-class-local-replicated', 'layers', ['классы хранения local и replicated', 'storage classes local and replicated'], [
    'Классы хранения `local` и `replicated` — два StorageClass, которые администратор создаёт при установке Cozystack по документации. Том класса `local` лежит на диске одного узла, рядом с подом, и пропадает для пода, если узел выключится. Том класса `replicated` держит копии на нескольких узлах через DRBD, поэтому машина или под могут продолжить работу на другом узле.',
    'The storage classes `local` and `replicated` are two StorageClasses the administrator creates while installing Cozystack by the documentation. A `local` volume sits on one node’s disk, next to the pod, and becomes unavailable to the pod if that node goes down. A `replicated` volume keeps copies on several nodes through DRBD, so a machine or a pod can carry on on another node.',
  ], { en: ['local and replicated'] }),
  c('cozy.kubeovn-cilium', 'layers', ['Kube-OVN и Cilium', 'Kube-OVN and Cilium'], [
    'Kube-OVN и Cilium — сетевой слой Cozystack по умолчанию (вариант сети `kubeovn-cilium`). Kube-OVN раздаёт адреса подам и машинам и строит виртуальные сети, а Cilium, работающий вместе с ним, обрабатывает пакеты в ядре через eBPF, заменяет kube-proxy и применяет сетевые политики, которыми клиенты отделены друг от друга. В 1.8 появился экспериментальный вариант `cozyplane`, который заменяет обе программы одной, но пока не применяет сетевые политики и не годится для промышленных кластеров.',
    'Kube-OVN and Cilium are Cozystack’s default network layer (the `kubeovn-cilium` networking variant). Kube-OVN hands out addresses to pods and machines and builds virtual networks, while Cilium, running alongside it, processes packets in the kernel with eBPF, replaces kube-proxy and enforces the network policies that separate clients from each other. Version 1.8 added the experimental `cozyplane` variant, which replaces both with one program but does not enforce network policies yet and is not meant for production clusters.',
  ], { ru: ['Kube-OVN'], en: ['Kube-OVN'] }),
  c('cozy.kubevirt', 'layers', ['KubeVirt', 'KubeVirt'], [
    'KubeVirt — дополнение к Kubernetes, которое запускает виртуальные машины. Каждая машина работает внутри пода, а описывается объектами API, поэтому машинами управляют теми же средствами, что и контейнерами. В Cozystack на KubeVirt работают виртуальные машины клиентов и рабочие узлы их кластеров Kubernetes.',
    'KubeVirt is an add-on to Kubernetes that runs virtual machines. Each machine runs inside a pod and is described by API objects, so machines are managed with the same tools as containers. In Cozystack, KubeVirt runs clients’ virtual machines and the worker nodes of their Kubernetes clusters.',
  ]),
  // ── lesson 2: packages ──
  c('cozy.cozystack-operator', 'packages', ['cozystack-operator', 'cozystack-operator'], [
    'cozystack-operator — оператор, с которого начинается установка Cozystack. Его ставит Helm-чарт `cozy-installer` в пространство имён `cozy-system`; при запуске он ставит Flux, а потом превращает каждый объект Package в HelmRelease по описанию из PackageSource и следит, чтобы они соответствовали заказанному варианту.',
    'cozystack-operator is the operator a Cozystack installation starts with. The Helm chart `cozy-installer` puts it into the `cozy-system` namespace; on start it installs Flux, and then turns every Package object into HelmReleases according to its PackageSource and keeps them matching the chosen variant.',
  ], undefined, true),
  c('cozy.flux', 'packages', ['Flux', 'Flux'], [
    'Flux — набор контроллеров Kubernetes для доставки конфигурации. В Cozystack его helm-controller ставит и обновляет Helm-чарты по объектам HelmRelease: каждый компонент платформы и каждое заказанное приложение — это HelmRelease, а поле `dependsOn` задаёт, какие релизы должны быть готовы раньше.',
    'Flux is a set of Kubernetes controllers for delivering configuration. In Cozystack its helm-controller installs and upgrades Helm charts from HelmRelease objects: every platform component and every ordered application is a HelmRelease, and the `dependsOn` field says which releases must be ready first.',
  ]),
  c('cozy.package', 'packages', ['Package', 'Package'], [
    'Package (`packages.cozystack.io`) — объект, которым администратор заказывает установку части платформы. В нём сказано, какой вариант пакета нужен и с какими значениями; cozystack-operator создаёт по нему HelmRelease. Главный пакет `cozystack.cozystack-platform` выбирает вариант всей платформы, например `isp-full`, и создаёт остальные пакеты.',
    'A Package (`packages.cozystack.io`) is the object with which an administrator orders a part of the platform to be installed. It says which variant of the package is needed and with which values; cozystack-operator creates HelmReleases from it. The main package `cozystack.cozystack-platform` chooses the variant of the whole platform, for example `isp-full`, and creates the other packages.',
  ], { ru: ['пакет', 'пакета', 'пакеты', 'пакетов', 'пакетом'], en: ['Packages', 'package'] }),
  c('cozy.package-source', 'packages', ['PackageSource', 'PackageSource'], [
    'PackageSource (`packagesources.cozystack.io`) — описание того, что можно установить под одним именем пакета: варианты, для каждого варианта список компонентов (Helm-чартов) с пространствами имён и зависимости от других пакетов. Package выбирает один вариант из своего PackageSource.',
    'A PackageSource (`packagesources.cozystack.io`) describes what can be installed under one package name: the variants and, for each variant, the list of components (Helm charts) with their namespaces and the dependencies on other packages. A Package picks one variant from its PackageSource.',
  ], { en: ['PackageSources'] }, true),
  c('cozy.variant', 'packages', ['вариант платформы', 'platform variant'], [
    'Вариант платформы — набор компонентов, который ставит главный пакет Cozystack. `isp-full` ставит всё вместе с Talos, хранилищем, сетью и виртуализацией; `isp-full-generic` — то же на готовом кластере Kubernetes без Talos и с сетью Cilium без Kube-OVN; `isp-hosted` ставит только приложения каталога на чужой кластер, без хранилища, сети и виртуализации. Есть и облегчённые варианты `isp-slim`.',
    'A platform variant is the set of components the main Cozystack package installs. `isp-full` installs everything together with Talos, storage, networking and virtualization; `isp-full-generic` does the same on an existing Kubernetes cluster without Talos and with Cilium networking without Kube-OVN; `isp-hosted` installs only the catalog applications on someone else’s cluster, without storage, networking or virtualization. There are also lighter `isp-slim` variants.',
  ], { ru: ['варианта платформы', 'варианты платформы', 'вариантом платформы'], en: ['variant'] }),
  c('cozy.application-definition', 'packages', ['ApplicationDefinition', 'ApplicationDefinition'], [
    'ApplicationDefinition (`applicationdefinitions.cozystack.io`) — описание одного приложения каталога: имя вида в группе `apps.cozystack.io` (например, `Postgres`), схема его параметров, Helm-чарт, который ставится при заказе, и приставка имени HelmRelease (`postgres-`). По этим описаниям cozystack-api обслуживает группу `apps.cozystack.io`, а консоль строит каталог и формы заказа.',
    'An ApplicationDefinition (`applicationdefinitions.cozystack.io`) describes one catalog application: the name of its kind in the `apps.cozystack.io` group (for example, `Postgres`), the schema of its parameters, the Helm chart installed on order, and the prefix of the HelmRelease name (`postgres-`). From these descriptions cozystack-api serves the `apps.cozystack.io` group, and the console builds the catalog and the order forms.',
  ], { en: ['ApplicationDefinitions'] }),
];
