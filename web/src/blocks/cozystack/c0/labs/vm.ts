// Lab 5 «Виртуальная машина» (module 5): VMDisk cirros from HTTP, VMInstance
// demo of type u1.small, and the serial console of the guest.
// Outputs: goldens/1.8.0 transcript 07.

import { bi } from '../../../../core/i18n';
import type { CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { NS, TENANT_ACADEMY, VM_DISK_CIRROS, VM_INSTANCE_DEMO, app, isTrue } from './common';

export const vm: CozyLab = {
  id: 'c0.vm',
  title: bi('Виртуальная машина', 'A virtual machine'),
  intro: bi(
    'Вы загрузите образ CirrOS в диск VMDisk на реплицируемом хранилище, запустите из него машину VMInstance типа u1.small, найдёте её под и узел и войдёте в гостевую систему через последовательную консоль.',
    'You will load the CirrOS image into a VMDisk on replicated storage, start a VMInstance of type u1.small from it, find its pod and node, and log in to the guest through the serial console.',
  ),
  identity: 'academy-admin',
  prepare: [TENANT_ACADEMY],
  files: { 'vm-disk-cirros.yaml': VM_DISK_CIRROS, 'vm-instance-demo.yaml': VM_INSTANCE_DEMO },
  sample: {
    command: 'kubectl get virtualmachines.kubevirt.io,virtualmachineinstances.kubevirt.io -n tenant-academy',
    output: 'NAME                                          AGE     STATUS    READY\nvirtualmachine.kubevirt.io/vm-instance-demo   6m53s   Running   True\n\nNAME                                                  AGE     PHASE     IP             NODENAME   READY\nvirtualmachineinstance.kubevirt.io/vm-instance-demo   6m53s   Running   10.244.0.140   cozy-01    True',
  },
  parts: [
    {
      id: 'disk',
      title: bi('Диск из образа', 'A disk from an image'),
      minutes: '0–12',
      body: [
        bi(
          'Машине нужен диск, и в Cozystack он заказывается отдельным приложением VMDisk. Посмотрите манифест командой `cat vm-disk-cirros.yaml`: диск `cirros` размером 1 ГиБ на классе `replicated` загружается по HTTP из образа CirrOS, маленькой системы для проверки облаков. Отправьте его командой `kubectl apply -f vm-disk-cirros.yaml`.',
          'A machine needs a disk, and in Cozystack a disk is ordered as a separate VMDisk application. Look at the manifest with `cat vm-disk-cirros.yaml`: the disk `cirros` of 1 GiB on the class `replicated` is loaded over HTTP from the CirrOS image, a small system made for testing clouds. Send it with `kubectl apply -f vm-disk-cirros.yaml`.',
        ),
        bi(
          'Загрузку выполняет CDI: он создаёт DataVolume и том под ним и копирует образ. Следите за ходом командой `kubectl get datavolumes.cdi.kubevirt.io -n tenant-academy -w`, пока фаза не станет Succeeded, а затем посмотрите на том командой `kubectl get pvc -n tenant-academy vm-disk-cirros`. Режим доступа RWX и класс `replicated` означают, что копии тома лежат на всех трёх узлах и машину можно будет перенести; панель серверов покажет эти тома.',
          'The load is done by CDI: it creates a DataVolume with a volume under it and copies the image. Follow the progress with `kubectl get datavolumes.cdi.kubevirt.io -n tenant-academy -w` until the phase is Succeeded, then look at the volume with `kubectl get pvc -n tenant-academy vm-disk-cirros`. The access mode RWX and the class `replicated` mean that copies of the volume sit on all three nodes and the machine can be moved later; the servers panel shows these volumes.',
        ),
      ],
      goals: [
        {
          id: 'disk',
          text: bi('Диск cirros загружен: DataVolume Succeeded, том Bound с копиями на трёх узлах', 'The disk cirros is loaded: DataVolume Succeeded, the volume Bound with copies on three nodes'),
          hint: bi('Наберите `kubectl apply -f vm-disk-cirros.yaml`, затем `kubectl get datavolumes.cdi.kubevirt.io -n tenant-academy -w`.', 'Type `kubectl apply -f vm-disk-cirros.yaml`, then `kubectl get datavolumes.cdi.kubevirt.io -n tenant-academy -w`.'),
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
          'Машину описывает приложение VMInstance. В манифесте `cat vm-instance-demo.yaml` задан тип `u1.small`, то есть один процессор и 2 ГиБ памяти, профиль `cirros` с настройками для этой системы и диск `cirros`. Отправьте его командой `kubectl apply -f vm-instance-demo.yaml`.',
          'A machine is described by a VMInstance application. The manifest `cat vm-instance-demo.yaml` sets the type `u1.small`, that is, one CPU and 2 GiB of memory, the profile `cirros` with the settings for this system, and the disk `cirros`. Send it with `kubectl apply -f vm-instance-demo.yaml`.',
        ),
        bi(
          'Чарт создал объект VirtualMachine для KubeVirt, а KubeVirt запустил по нему VirtualMachineInstance, работающую машину. Посмотрите на обе команды `kubectl get virtualmachines.kubevirt.io,virtualmachineinstances.kubevirt.io -n tenant-academy`: в столбце NODENAME записан узел, на котором она работает. Сама машина работает внутри пода `virt-launcher`, и планировщик учитывает его ресурсы так же, как ресурсы любого пода; посмотрите на него командой `kubectl get pods -n tenant-academy -l kubevirt.io=virt-launcher -o wide`.',
          'The chart created a VirtualMachine object for KubeVirt, and KubeVirt started a VirtualMachineInstance from it, the running machine. Look at both with `kubectl get virtualmachines.kubevirt.io,virtualmachineinstances.kubevirt.io -n tenant-academy`: the NODENAME column names the node it runs on. The machine itself runs inside a `virt-launcher` pod, and the scheduler counts its resources like those of any pod; look at it with `kubectl get pods -n tenant-academy -l kubevirt.io=virt-launcher -o wide`.',
        ),
      ],
      goals: [
        {
          id: 'running',
          text: bi('Машина demo типа u1.small готова и работает на одном из узлов', 'The machine demo of type u1.small is ready and runs on one of the nodes'),
          hint: bi('Наберите `kubectl apply -f vm-instance-demo.yaml`, затем `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy`.', 'Type `kubectl apply -f vm-instance-demo.yaml`, then `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy`.'),
          check: (f) => {
            const a = app(f.c, 'VMInstance', 'demo');
            const v = f.c.vms.find((x) => x.name === 'demo' && x.ns === NS);
            return !!a && a.spec.instanceType === 'u1.small' && isTrue(a) && v?.phase === 'Running' && /^srv[1-3]$/.test(v.node);
          },
        },
      ],
    },
    {
      id: 'console',
      title: bi('Последовательная консоль', 'The serial console'),
      minutes: '25–35',
      body: [
        bi(
          'К машине можно подключиться через последовательную консоль, как к серверу в стойке, даже если у неё ещё не настроена сеть. Подключитесь к ней командой `virtctl console -n tenant-academy vm-instance-demo` и нажмите Enter: CirrOS покажет приглашение входа. Войдите как `cirros` с паролем `gocubsgo`, которые образ сам подсказывает, и наберите `hostname`, `uname -a` или `free`. Покинуть консоль можно сочетанием Ctrl+].',
          'You can reach the machine through its serial console, as you would a server in a rack, even before its network is set up. Connect to it with `virtctl console -n tenant-academy vm-instance-demo` and press Enter: CirrOS shows its login prompt. Log in as `cirros` with the password `gocubsgo`, which the image itself suggests, and type `hostname`, `uname -a` or `free`. Ctrl+] leaves the console.',
        ),
      ],
      goals: [
        {
          id: 'login',
          text: bi('Войти в гостевую систему как cirros', 'Log in to the guest as cirros'),
          hint: bi('Наберите `virtctl console -n tenant-academy vm-instance-demo`, нажмите Enter, войдите как cirros с паролем gocubsgo.', 'Type `virtctl console -n tenant-academy vm-instance-demo`, press Enter, log in as cirros with the password gocubsgo.'),
          check: (f) => f.c.vmConsole.sessions.some((s) => s.ns === NS && s.vm === 'vm-instance-demo' && s.loggedIn && s.user === 'cirros'),
        },
      ],
    },
  ],
};
