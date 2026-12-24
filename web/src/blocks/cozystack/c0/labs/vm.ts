// Lab 5 «Виртуальная машина» (module 5), as the administrator of tenant
// academy: VMDisk cirros from HTTP and VMInstance demo of type u1.small from
// manifests with blanks (or ordered in the console), the serial console of
// the guest, and a second machine ordered without steps.
// Outputs: goldens/1.8.0 transcript 07. What a tenant administrator may read
// comes from cozy:tenant:admin:base (cozystack-basics clusterroles.yaml):
// VirtualMachines of KubeVirt and PVCs by name, but no DataVolumes or VMIs.

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { LAB4B_DATABASES, NS, TENANT_ACADEMY, VM_DISK_CIRROS_BLANK, VM_INSTANCE_DEMO_BLANK, app, clearForQuota, clearedNotice, isTrue, sameQuantity } from './common';

const running = (c: CozyFacts, name: string) => {
  const a = app(c, 'VMInstance', name);
  const v = c.vms.find((x) => x.name === name && x.ns === NS);
  return !!a && isTrue(a) && v?.phase === 'Running' && /^srv[1-3]$/.test(v.node) ? { a, v } : undefined;
};

export const vm: CozyLab = {
  id: 'c0.vm',
  title: bi('Виртуальная машина', 'A virtual machine'),
  intro: bi(
    'У финансовой команды «Веллума» программа расчёта счетов много лет работает на виртуальной машине, и команда хочет перенести её на платформу. Прежде чем переносить программу, платформенная команда проверяет весь путь машины на маленькой системе CirrOS. От имени администратора тенанта academy вы допишете манифест диска VMDisk на реплицируемом хранилище и загрузите в него образ CirrOS, запустите из него машину VMInstance типа u1.small, найдёте её под и узел, войдёте в гостевую систему через последовательную консоль, а затем сами закажете вторую машину.',
    'Vellum’s finance team has run its billing program on a virtual machine for years and wants to move it to the platform. Before moving the program, the platform team tries the whole path of a machine on the small CirrOS system. As the administrator of the academy tenant you will finish the manifest of a VMDisk on replicated storage and import the CirrOS image into it, start a VMInstance of type u1.small from it, find its pod and node, log in to the guest through the serial console, and then order a second machine on your own.',
  ),
  identity: 'academy-admin',
  prepare: [TENANT_ACADEMY],
  // Two machines and an image import need about 2.75 CPUs of academy's limits; after module 3 and
  // lab 4b only teama, teamb and orders keep their share (4 CPUs), so the databases of lab 4b go.
  setup: async (s) => {
    if (s.reached.length) return;
    const removed = await clearForQuota(s, LAB4B_DATABASES);
    if (removed.length) s.notice(clearedNotice(removed, 'чтобы в квоте хватило места для двух машин и загрузки их дисков', 'so that the quota has room for two machines and the import of their disks'));
  },
  files: { 'vm-disk-cirros.yaml': VM_DISK_CIRROS_BLANK, 'vm-instance-demo.yaml': VM_INSTANCE_DEMO_BLANK },
  sample: {
    command: 'kubectl get virtualmachines.kubevirt.io -n tenant-academy',
    output: 'NAME               AGE     STATUS    READY\nvm-instance-demo   6m53s   Running   True',
  },
  parts: [
    {
      id: 'disk',
      title: bi('Диск из образа', 'A disk from an image'),
      minutes: '0–12',
      body: [
        bi(
          'Лабораторная работает от имени `erin@example.org`, администратора тенанта academy: машины, как и базы, команда заказывает сама. Машине нужен диск, и в Cozystack он заказывается отдельным приложением VMDisk. В домашней папке лежит заготовка `vm-disk-cirros.yaml`: диск `cirros` загружается по HTTP из образа CirrOS, маленькой системы для проверки облаков, а размер и класс хранения оставлены пустыми. Откройте её командой `nano vm-disk-cirros.yaml` и впишите размер 1 ГиБ (`1Gi`) и класс, который хранит копии тома на трёх узлах. Классы хранения вы видели в лабораторной «Осмотр платформы».',
          'The lab acts as `erin@example.org`, the administrator of the academy tenant: the team orders machines itself, as it orders databases. A machine needs a disk, and in Cozystack a disk is ordered as a separate VMDisk application. Your home directory has a draft, `vm-disk-cirros.yaml`: the `cirros` disk is imported over HTTP from the CirrOS image, a small system made for testing clouds, and the size and the storage class are left empty. Open it with `nano vm-disk-cirros.yaml` and fill in a size of 1 GiB (`1Gi`) and the class that keeps copies of the volume on three nodes. You saw the storage classes in the lab “Inspecting the platform”.',
        ),
        bi(
          'Отправьте манифест командой `kubectl apply -f vm-disk-cirros.yaml`. Импорт выполняет CDI: он создаёт DataVolume и том под ним и копирует в том образ, а под импорта виден командой `kubectl get pods -n tenant-academy`. Следите за диском командой `kubectl get vmdisks.apps.cozystack.io -n tenant-academy -w`: WORKLOADS становится True, когда образ загружен. Затем посмотрите на том командой `kubectl get pvc -n tenant-academy vm-disk-cirros`. Класс `replicated` хранит копии тома на трёх узлах, а режим доступа RWX позволяет подключить том сразу на двух узлах на время переезда машины, поэтому машину можно будет перенести живой миграцией. Общей файловой системой для нескольких работающих машин такой блочный том не становится. Копии тома видны на панели серверов.',
          'Send the manifest with `kubectl apply -f vm-disk-cirros.yaml`. CDI does the import: it creates a DataVolume with a volume for it and copies the image into the volume, and the import pod shows up in `kubectl get pods -n tenant-academy`. Watch the disk with `kubectl get vmdisks.apps.cozystack.io -n tenant-academy -w`: WORKLOADS becomes True once the image is imported. Then look at the volume with `kubectl get pvc -n tenant-academy vm-disk-cirros`. The `replicated` class keeps copies of the volume on three nodes, and the access mode RWX lets the volume be attached on two nodes at once while the machine moves, so the machine can be moved by live migration later. Such a block volume does not become a shared file system for several running machines. The Servers panel shows the copies of the volume.',
        ),
      ],
      goals: [
        {
          id: 'disk',
          text: bi('Диск cirros загружен, и копии его тома лежат на трёх узлах', 'The `cirros` disk is imported, and copies of its volume sit on three nodes'),
          hint: bi('Впишите размер и класс `replicated` командой `nano vm-disk-cirros.yaml`, затем наберите `kubectl apply -f vm-disk-cirros.yaml` и `kubectl get vmdisks.apps.cozystack.io -n tenant-academy -w`. Если диск уже заказан с классом `local`, его том лежит на одном узле, а класс у заказанного диска менять нельзя: удалите диск командой `kubectl delete -f vm-disk-cirros.yaml`, исправьте класс и закажите диск снова.', 'Fill in the size and the `replicated` class with `nano vm-disk-cirros.yaml`, then type `kubectl apply -f vm-disk-cirros.yaml` and `kubectl get vmdisks.apps.cozystack.io -n tenant-academy -w`. If the disk is already ordered with the `local` class, its volume sits on one node, and the class of an ordered disk cannot be changed: delete the disk with `kubectl delete -f vm-disk-cirros.yaml`, fix the class and order the disk again.'),
          check: (f) => {
            const dv = f.c.dataVolumes.find((d) => d.name === 'vm-disk-cirros' && d.ns === NS);
            const pvc = f.c.pvcs.find((p) => p.name === 'vm-disk-cirros' && p.ns === NS);
            return !!app(f.c, 'VMDisk', 'cirros') && dv?.phase === 'Succeeded' && pvc?.phase === 'Bound' && pvc.storageClass === 'replicated' && new Set(pvc.replicaNodes).size === 3;
          },
        },
      ],
    },
    {
      id: 'instance',
      title: bi('Машина из диска', 'A machine from the disk'),
      minutes: '12–25',
      body: [
        bi(
          'Машину описывает приложение VMInstance. В заготовке `vm-instance-demo.yaml` задан профиль `cirros` с настройками для этой системы, а тип машины и имя диска оставлены пустыми. Впишите тип `u1.small`, то есть один виртуальный процессор и 2 ГиБ памяти, и имя диска, который вы создали, а затем отправьте манифест командой `kubectl apply -f vm-instance-demo.yaml`. Ту же машину можно заказать и в консоли: в каталоге тенанта academy выберите VMInstance, назовите машину `demo`, выберите тип `u1.small`, профиль `cirros` и диск `cirros`.',
          'A machine is described by a VMInstance application. The draft `vm-instance-demo.yaml` sets the `cirros` profile with the settings for this system and leaves the machine type and the disk name empty. Fill in the `u1.small` type, that is, one virtual CPU and 2 GiB of memory, and the name of the disk you created, then send the manifest with `kubectl apply -f vm-instance-demo.yaml`. You can also order the same machine in the console: in the catalog of the academy tenant, choose VMInstance, name the `demo` machine, and choose the `u1.small` type, the `cirros` profile and the `cirros` disk.',
        ),
        bi(
          'Чарт создал объект VirtualMachine для KubeVirt, а KubeVirt запустил по нему работающую машину. Посмотрите на неё командой `kubectl get virtualmachines.kubevirt.io -n tenant-academy`: столбцы STATUS и READY покажут, что машина работает. Сама машина работает внутри пода `virt-launcher`, и скедулер учитывает его ресурсы так же, как ресурсы любого пода. Найдите его узел командой `kubectl get pods -n tenant-academy -l kubevirt.io=virt-launcher -o wide`. Под запрашивает десятую часть процессора машины, потому что платформа делит виртуальные процессоры с коэффициентом 10, а пределом служит целый процессор.',
          'The chart created a VirtualMachine object for KubeVirt, and KubeVirt started the running machine from it. Look at it with `kubectl get virtualmachines.kubevirt.io -n tenant-academy`: the STATUS and READY columns show that the machine runs. The machine itself runs inside a `virt-launcher` pod, and the scheduler counts its resources like those of any pod. Find its node with `kubectl get pods -n tenant-academy -l kubevirt.io=virt-launcher -o wide`. The pod requests a tenth of the machine’s CPU, because the platform shares virtual CPUs with a ratio of 10, and its limit is the whole CPU.',
        ),
      ],
      goals: [
        {
          id: 'running',
          text: bi('Машина demo типа u1.small готова и работает на одном из узлов', 'The `demo` machine of type u1.small is ready and runs on one of the nodes'),
          hint: bi('Впишите тип и диск командой `nano vm-instance-demo.yaml` и наберите `kubectl apply -f vm-instance-demo.yaml` или закажите машину в консоли; затем наберите `kubectl get virtualmachines.kubevirt.io -n tenant-academy`.', 'Fill in the type and the disk with `nano vm-instance-demo.yaml` and type `kubectl apply -f vm-instance-demo.yaml`, or order the machine in the console; then type `kubectl get virtualmachines.kubevirt.io -n tenant-academy`.'),
          check: (f) => {
            const r = running(f.c, 'demo');
            return !!r && r.a.spec.instanceType === 'u1.small';
          },
        },
      ],
    },
    {
      id: 'console',
      title: bi('Последовательная консоль', 'The serial console'),
      minutes: '25–32',
      body: [
        bi(
          'К машине можно подключиться через последовательную консоль, как к серверу в стойке, даже если у неё ещё не настроена сеть. Подключитесь к ней командой `virtctl console -n tenant-academy vm-instance-demo`. Гостевая система во вкладке загружается до двух минут, и пока идут сообщения загрузки, нажатия клавиш теряются: дождитесь строки `login:`, а если её не видно, нажмите Enter после того, как сообщения закончились. Во вкладке вместо CirrOS работает похожая маленькая система Linux, поэтому `uname -a` покажет другое название и архитектуру i686, а среди сообщений загрузки встретятся строки этой системы, например `Hypervisor detected: VMware` и `Setting hostname to lab`; на настоящей платформе их не будет. Имя и пароль для входа те же. Войдите как `cirros` с паролем `gocubsgo`: настоящий образ CirrOS печатает их над приглашением входа, а система вкладки этой строки не показывает. Затем наберите `hostname`, `uname -a` или `free`. Покинуть консоль можно сочетанием Ctrl+]. Ту же консоль показывает и веб-консоль Cozystack на вкладке «Console» страницы машины, а вкладка «VNC» в этой лабораторной остаётся пустой: у машин вкладки браузера нет графического экрана.',
          'You can reach the machine through its serial console, as you would a server in a rack, even before its network is set up. Connect to it with `virtctl console -n tenant-academy vm-instance-demo`. The guest in the tab takes up to two minutes to boot, and keystrokes are lost while the boot messages run: wait for the line `login:`, and if it does not appear, press Enter after the messages stop. In the tab a similar small Linux system runs instead of CirrOS, so `uname -a` shows another name and the i686 architecture, and the boot messages include lines of that system, such as `Hypervisor detected: VMware` and `Setting hostname to lab`, which a real platform does not print. The login name and password are the same. Log in as `cirros` with the password `gocubsgo`: the real CirrOS image prints them above its login prompt, while the system in the tab does not show that line. Then type `hostname`, `uname -a` or `free`. Ctrl+] leaves the console. The same console opens in the Cozystack console too, on the Console tab of the machine’s page; the VNC tab stays empty in this lab, because the machines that run in this browser tab have no graphical display.',
        ),
      ],
      goals: [
        {
          id: 'login',
          text: bi('Пользователь cirros вошёл в гостевую систему', 'The `cirros` user is logged in to the guest'),
          hint: bi('Наберите `virtctl console -n tenant-academy vm-instance-demo`, нажмите Enter, войдите как cirros с паролем gocubsgo.', 'Type `virtctl console -n tenant-academy vm-instance-demo`, press Enter, log in as cirros with the password gocubsgo.'),
          check: (f) => f.c.vmConsole.sessions.some((s) => s.ns === NS && s.vm === 'vm-instance-demo' && s.loggedIn && s.user === 'cirros'),
        },
      ],
    },
    {
      id: 'own',
      title: bi('Вторая машина', 'A second machine'),
      minutes: '32–40',
      body: [
        bi(
          'Последнюю задачу решите сами. Для программы расчёта счетов нужна резервная машина `demo2` того же типа с собственным диском `cirros2` размером 2 ГиБ из того же образа на реплицируемом хранилище. Закажите диск и машину в консоли или манифестами и дождитесь, пока машина заработает.',
          'Solve the last task on your own. The billing program needs a standby machine `demo2` of the same type with its own 2 GiB disk `cirros2` from the same image on replicated storage. Order the disk and the machine in the console or with manifests and wait until the machine runs.',
        ),
        bi(
          'Под импорта и под машины, как любые поды тенанта, проверяются квотой. Если в ней не осталось места, CDI не может создать под импорта: диск остаётся без пода в фазе ImportScheduled, а в событиях тенанта у тома `vm-disk-cirros2` появляется предупреждение ErrExceededQuota. Тогда сравните занятое со свободным командой `kubectl get resourcequota -n tenant-academy` и удалите то, что больше не нужно: CDI повторяет попытку сам, но всё реже, поэтому импорт начнётся не сразу, а в пределах минуты-двух после того, как под стал помещаться.',
          'The import pod and the machine’s pod are checked against the quota like any pod of the tenant. If there is no room left in it, CDI cannot create the import pod: the disk stays in the ImportScheduled phase with no pod, and the tenant’s events show an ErrExceededQuota warning for the `vm-disk-cirros2` volume. Then compare what is used with what is free with `kubectl get resourcequota -n tenant-academy` and delete what is no longer needed: CDI tries again by itself, but less and less often, so the import starts within a minute or two after the pod fits, not at once.',
        ),
      ],
      goals: [
        {
          id: 'demo2',
          text: bi('Машина demo2 с диском cirros2 размером 2 ГиБ работает', 'The `demo2` machine with the 2 GiB disk `cirros2` runs'),
          hint: bi('Закажите диск и машину в консоли или напишите два манифеста по образцу тех, что вы уже заполнили. Если диск долго не загружается, посмотрите события тенанта командой `kubectl get events -n tenant-academy` и квоту командой `kubectl get resourcequota -n tenant-academy`.', 'Order the disk and the machine in the console, or write two manifests after the model of the ones you have already filled in. If the disk takes long to import, look at the tenant’s events with `kubectl get events -n tenant-academy` and at the quota with `kubectl get resourcequota -n tenant-academy`.'),
          check: (f) => {
            const d = app(f.c, 'VMDisk', 'cirros2');
            const r = running(f.c, 'demo2');
            const pvc = f.c.pvcs.find((p) => p.name === 'vm-disk-cirros2' && p.ns === NS);
            return !!d && sameQuantity(d.spec.storage, '2Gi') && pvc?.storageClass === 'replicated' && !!r && r.a.spec.instanceType === 'u1.small' && ((r.a.spec.disks ?? []) as { name?: string }[]).some((x) => x.name === 'cirros2');
          },
        },
      ],
    },
  ],
};
