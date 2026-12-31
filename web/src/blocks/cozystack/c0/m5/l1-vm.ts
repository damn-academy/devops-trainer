// Module 5, lessons 1 and 2: the two halves of a virtual machine.
// «Из чего складывается диск машины» — a VMDisk takes its content from one of
// four sources, CDI fills a PVC through a DataVolume, and the chart puts the
// disk in `replicated` when no class is given (vm-disk values.yaml).
// «Как устроена машина и как она переезжает на другой узел» — a VMInstance becomes a
// KubeVirt VirtualMachine whose process runs in a virt-launcher pod (requests
// a tenth of the vCPU by cpuAllocationRatio 10, limit the full vCPU);
// draining its node live-migrates it (evictionStrategy LiveMigrateIfPossible
// in the platform's KubeVirt CR) when its disk is RWX on `replicated`. Ends
// with the VMware comparison table and what the comparison costs.
// Commands and outputs: goldens/1.8.0/transcripts/07-vm.txt.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, S, VERIFIED, mcq, more, options, quiz, src, summary, text } from './shared';

export const DISK_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.m5-disk-source',
    bi(
      'Финансовой команде нужно десять машин с Ubuntu, и администратор платформы уже положил образ Ubuntu в коллекцию образов. Какой источник указать в VMDisk каждой машины, чтобы диск взял этот образ из коллекции?',
      'The finance team needs ten machines running Ubuntu, and the platform administrator has already put an Ubuntu image into the image collection. Which source should the VMDisk of each machine name so that the disk takes this image from the collection?',
    ),
    options(
      [bi('Источник `image` с именем, под которым образ лежит в коллекции', 'The `image` source with the name the image has in the collection'), bi('Источник `image` берёт образ по имени из коллекции, которую ведёт администратор платформы, и из одного образа получается сколько угодно дисков.', 'The `image` source takes an image by name from the collection the platform administrator keeps, and one image yields as many disks as needed.')],
      [bi('Источник `upload`, потому что образ уже загружен в платформу', 'The `upload` source, because the image is already uploaded to the platform'), bi('Источник `upload` ждёт файл, который вы сами загрузите в этот диск командой `virtctl image-upload`, и коллекцию образов не читает.', 'The `upload` source waits for a file you upload into this very disk with `virtctl image-upload`, and it does not read the image collection.')],
      [bi('Источник `disk` с именем образа, потому что образ в коллекции тоже диск', 'The `disk` source with the image name, because an image in the collection is a disk too'), bi('Источник `disk` копирует другой VMDisk того же тенанта, а образы коллекции не приложения тенанта.', 'The `disk` source copies another VMDisk of the same tenant, and the images of the collection are not applications of the tenant.')],
    ),
    ['cozy.vmdisk'],
  ),
  mcq(
    'cozy.q.m5-cdi-progress',
    bi(
      'Команда `kubectl get datavolumes.cdi.kubevirt.io -n tenant-academy` показывает у тома `vm-disk-cirros` фазу `ImportInProgress` и в столбце `PROGRESS` значение `37.5%`. Что сейчас происходит?',
      'The `kubectl get datavolumes.cdi.kubevirt.io -n tenant-academy` command shows the volume `vm-disk-cirros` in the `ImportInProgress` phase with `37.5%` in the `PROGRESS` column. What is going on right now?',
    ),
    options(
      [bi('CDI ещё пишет образ в том, и машина запустится после импорта', 'CDI is still writing the image; the machine starts after the import'), bi('Пока DataVolume не дошёл до фазы `Succeeded`, KubeVirt не запускает машину, которой нужен этот диск.', 'Until the DataVolume reaches the `Succeeded` phase, KubeVirt does not start a machine that needs this disk.')],
      [bi('Машина уже загрузилась с той части диска, которая успела скачаться', 'The machine has already booted from the part of the disk that has been downloaded'), bi('Машина не загружается с недописанного диска: KubeVirt ждёт, когда том будет готов целиком.', 'A machine does not boot from a half-written disk: KubeVirt waits for the whole volume to be ready.')],
      [bi('Образ скачан целиком, и CDI сжимает его, чтобы том занимал меньше места', 'The whole image is downloaded, and CDI compresses it so that the volume takes less space'), bi('Когда образ записан целиком, фаза становится `Succeeded` и в столбце `PROGRESS` стоит `100.0%`.', 'When the whole image is written, the phase becomes `Succeeded` and the `PROGRESS` column shows `100.0%`.')],
    ),
    ['cozy.cdi'],
  ),
  mcq(
    'cozy.q.m5-disk-default-class',
    bi(
      'Коллега заказал VMDisk `billing` и не указал в манифесте поле `storageClass`. Классом хранения по умолчанию в кластере помечен `local`. В каком классе окажется том диска?',
      'A colleague ordered the `billing` VMDisk and left the `storageClass` field out of the manifest. The cluster’s default storage class is `local`. Which class will the disk’s volume be in?',
    ),
    options(
      [bi('В классе `replicated`, потому что его подставляет чарт VMDisk', 'In the `replicated` class, because the VMDisk chart fills it in'), bi('Заявку на том создаёт не пользователь, а чарт VMDisk, и в его настройках по умолчанию стоит `replicated`. Класс кластера по умолчанию получают приложения с пустым полем класса, например Postgres.', 'The volume claim is created by the VMDisk chart rather than by the user, and the chart’s default is `replicated`. The cluster’s default class goes to applications whose class field is empty, such as Postgres.')],
      [bi('В классе `local`, потому что он помечен в кластере как класс по умолчанию', 'In the `local` class, because the cluster marks it as the default'), bi('Класс кластера по умолчанию действует, только если в заявке класс не указан. Чарт VMDisk сам указывает в заявке `replicated`.', 'The cluster’s default class applies only when a claim names no class. The VMDisk chart itself names `replicated` in the claim.')],
      [bi('Ни в каком, потому что без класса платформа откажет в заказе диска', 'In none, because without a class the platform rejects the disk order'), bi('Поле `storageClass` у VMDisk необязательное, и заказ без него принимается.', 'The `storageClass` field of a VMDisk is optional, and an order without it is accepted.')],
    ),
    ['cozy.vmdisk', 'cozy.storage-class-local-replicated'],
  ),
];

export const INSTANCE_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.m5-disk-apart',
    bi(
      'Финансовая команда просит увеличить машину `billing` с типа `u1.small` до `u1.large` и не потерять данные на её диске. Диск машины хранится в отдельном VMDisk `billing`. Что для этого достаточно сделать?',
      'The finance team asks to grow the `billing` machine from type `u1.small` to `u1.large` without losing the data on its disk. The machine’s disk is a separate VMDisk `billing`. What is enough to do this?',
    ),
    options(
      [bi('Поменять `instanceType` в VMInstance `billing`, а VMDisk оставить как есть', 'Change `instanceType` in the `billing` VMInstance and leave the VMDisk as it is'), bi('Размер машины задаёт VMInstance, а данные лежат в отдельном VMDisk. Новый размер применится, при необходимости после перезапуска машины, а диск останется тем же.', 'The VMInstance sets the machine’s size, and the data sits in a separate VMDisk. The new size takes effect, after a restart of the machine if needed, and the disk stays the same.')],
      [bi('Создать VMDisk побольше и вручную перенести на него данные со старого диска', 'Create a bigger VMDisk and copy the data from the old disk to it by hand'), bi('Размер диска и размер машины никак не связаны: `u1.large` добавляет процессоры и память, а не место на диске.', 'The disk size and the machine size are unrelated: `u1.large` adds CPUs and memory, not disk space.')],
      [bi('Удалить VMInstance и VMDisk и заказать машину заново с типом `u1.large`', 'Delete the VMInstance and the VMDisk and order the machine again with the `u1.large` type'), bi('Вместе с VMDisk удалится и том с данными финансовой команды, а пересоздавать диск ради нового размера машины не нужно.', 'Deleting the VMDisk deletes the volume with the finance team’s data, and the disk need not be recreated for a new machine size.')],
    ),
    ['cozy.vmdisk', 'cozy.vminstance', 'cozy.instance-type'],
  ),
  mcq(
    'cozy.q.m5-launcher-node',
    bi(
      'Команда `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy` показывает у машины `vm-instance-demo` в столбце `NODENAME` узел `srv2`. Где выполняется процесс этой виртуальной машины?',
      'The `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy` command shows the `vm-instance-demo` machine with the `srv2` node in the `NODENAME` column. Where does the process of this virtual machine run?',
    ),
    options(
      [bi('В поде `virt-launcher-vm-instance-demo-…`, который скедулер поставил на узел `srv2`', 'In the `virt-launcher-vm-instance-demo-…` pod that the scheduler placed on the `srv2` node'), bi('KubeVirt запускает процесс машины внутри пода virt-launcher, поэтому машина работает там, где работает этот под.', 'KubeVirt runs the machine’s process inside the virt-launcher pod, so the machine runs where this pod runs.')],
      [bi('На отдельном гипервизоре вне кластера, а `srv2` только передаёт ему команды', 'On a separate hypervisor outside the cluster, while `srv2` only passes commands to it'), bi('В Cozystack нет отдельного гипервизора: машины работают на тех же узлах, что и остальные поды кластера.', 'Cozystack has no separate hypervisor: machines run on the same nodes as the cluster’s other pods.')],
      [bi('На том узле, где лежит первая копия её диска, а `NODENAME` показывает только последний адрес', 'On the node that holds the first copy of its disk, while `NODENAME` shows only the last address'), bi('Копии диска лежат на нескольких узлах, и том класса `replicated` доступен по сети с любого из них. Узел машины выбирает скедулер, а не размещение копий.', 'The disk’s copies sit on several nodes, and a `replicated` volume is reachable over the network from any of them. The scheduler picks the machine’s node, not the placement of the copies.')],
    ),
    ['cozy.virt-launcher'],
  ),
  mcq(
    'cozy.q.m5-type-profile',
    bi('Чем в манифесте VMInstance поле `instanceType` отличается от поля `instanceProfile`?', 'How does the `instanceType` field of a VMInstance manifest differ from the `instanceProfile` field?'),
    options(
      [bi('Тип задаёт процессоры и память, а профиль — настройки гостевой системы', 'The type sets CPUs and memory, the profile the guest system settings'), bi('`u1.small` даёт один процессор и 2 ГиБ памяти, а профиль `cirros` знает, какие устройства ждёт CirrOS.', '`u1.small` gives one CPU and 2 GiB of memory, and the `cirros` profile knows which devices CirrOS expects.')],
      [bi('Тип экземпляра выбирает образ операционной системы, а профиль задаёт размер машины', 'The instance type picks the operating system image, and the profile sets the machine’s size'), bi('Образ приходит с диском VMDisk, а размер задаёт тип экземпляра. Профиль образ не выбирает.', 'The image comes with the VMDisk, and the instance type sets the size. The profile does not pick the image.')],
      [bi('Тип экземпляра ограничивает квоту тенанта, а профиль задаёт права пользователей машины', 'The instance type limits the tenant’s quota, and the profile sets the permissions of the machine’s users'), bi('Квоту задаёт тенант, а права на машину дают уровни доступа тенанта. Оба поля описывают саму машину.', 'The tenant sets the quota, and the tenant’s access levels give permissions on the machine. Both fields describe the machine itself.')],
    ),
    ['cozy.instance-type'],
  ),
  mcq(
    'cozy.q.m5-launcher-requests',
    bi(
      'Машина `demo` заказана с типом `u1.small`, то есть с одним виртуальным процессором. Сколько процессора запрашивает её под virt-launcher и каков его лимит?',
      'The `demo` machine is ordered with the `u1.small` type, that is, with one virtual CPU. How much CPU does its virt-launcher pod request, and what is its limit?',
    ),
    options(
      [bi('Запрос — десятая часть процессора, 100m, а лимит — целый процессор', 'The request is a tenth of a CPU, 100m, and the limit is a whole CPU'), bi('Cozystack передаёт KubeVirt коэффициент `cpuAllocationRatio`, равный 10, тот же, что и в квоте тенанта из модуля 3. Запрос делится на него, а лимит остаётся равным виртуальному процессору.', 'Cozystack gives KubeVirt the `cpuAllocationRatio` of 10, the same ratio as in the tenant quota of module 3. The request is divided by it, while the limit stays equal to the virtual CPU.')],
      [bi('И запрос, и лимит равны целому процессору', 'Both the request and the limit are a whole CPU'), bi('Так было бы без коэффициента. С `cpuAllocationRatio: 10` под запрашивает только десятую часть процессора.', 'That would be the case without a ratio. With `cpuAllocationRatio: 10` the pod requests only a tenth of a CPU.')],
      [bi('Запрос равен нулю, потому что машиной управляет KubeVirt, а не скедулер', 'The request is zero, because KubeVirt rather than the scheduler manages the machine'), bi('Под virt-launcher ставит на узел обычный скедулер, и он учитывает запросы этого пода, как запросы любого другого.', 'The ordinary scheduler places the virt-launcher pod, and it counts this pod’s requests like those of any other pod.')],
    ),
    ['cozy.virt-launcher', 'cozy.instance-type'],
  ),
  {
    id: 'cozy.q.m5-vmware-match',
    kind: 'match',
    prompt: bi('Сопоставьте понятие VMware vSphere с тем, что выполняет ту же роль в Cozystack.', 'Match each VMware vSphere notion with what plays the same role in Cozystack.'),
    pairs: [
      { id: 'template', left: bi('шаблон виртуальной машины', 'virtual machine template'), right: bi('образ из коллекции и VMDisk с источником image', 'an image from the collection and a VMDisk with source image') },
      { id: 'vmdk', left: bi('виртуальный диск VMDK', 'VMDK virtual disk'), right: bi('VMDisk и его том PVC', 'a VMDisk and its PVC volume') },
      { id: 'vm', left: bi('виртуальная машина', 'virtual machine'), right: bi('VMInstance и под virt-launcher', 'a VMInstance and its virt-launcher pod') },
      { id: 'vmotion', left: bi('vMotion', 'vMotion'), right: bi('живая миграция KubeVirt', 'KubeVirt live migration') },
      { id: 'maintenance', left: bi('режим обслуживания хоста', 'host maintenance mode'), right: bi('kubectl drain узла', 'kubectl drain of the node') },
    ],
    explain: bi(
      'Роли совпадают, а устройство разное: шаблон и диск в Cozystack становятся приложением VMDisk с томом PVC, машина работает в поде virt-launcher, переезд выполняет живая миграция KubeVirt, а хост выводят на обслуживание командой kubectl drain.',
      'The roles match while the mechanics differ: in Cozystack a template and a disk become a VMDisk application with a PVC volume, a machine runs in a virt-launcher pod, the move is a KubeVirt live migration, and a host goes into maintenance with kubectl drain.',
    ),
    concepts: ['cozy.vmdisk', 'cozy.vminstance', 'cozy.live-migration'],
  },
  mcq(
    'cozy.q.m5-local-no-migrate',
    bi(
      'Диск машины `report` создан в классе `local`, а диск машины `demo` — в классе `replicated`. Машина `demo` работает, а `report` так и не запустилась: заявка её тома осталась в Pending. Почему?',
      'The disk of the `report` machine was created in the `local` class and the disk of the `demo` machine in the `replicated` class. The `demo` machine runs, while `report` never started: its volume claim stayed Pending. Why?',
    ),
    options(
      [bi('Для диска заказывается том ReadWriteMany, а класс `local` такой том не выдаёт', 'A disk asks for a ReadWriteMany volume, and the `local` class does not provide one'), bi('LINSTOR выдаёт том `RWX` только со слоем DRBD, а у класса `local` его нет, поэтому заявка не выполняется.', 'LINSTOR provides an `RWX` volume only with the DRBD layer, which the `local` class lacks, so the claim is refused.')],
      [bi('Машину на томе `local` нужно запустить вручную командой `virtctl start`', 'A machine on a `local` volume has to be started by hand with `virtctl start`'), bi('Машину платформа запускает сама. Мешает том: заявка диска `report` не выполнена, и подключать машине нечего.', 'The platform starts the machine itself. The volume is the problem: the claim of the `report` disk was refused, so there is nothing to attach.')],
      [bi('Живая миграция работает только для машин с типом экземпляра серии `cx1`', 'Live migration works only for machines of an instance type of the `cx1` series'), bi('Тип экземпляра задаёт размер машины и на возможность миграции не влияет.', 'The instance type sets the machine’s size and does not decide whether it can migrate.')],
    ),
    ['cozy.live-migration'],
  ),
];

export const VM_QUIZ: QuizItem[] = [...DISK_QUIZ, ...INSTANCE_QUIZ];

export const vmDisk: Lesson = {
  id: 'cozystack-fundamentals.vm-disk',
  block: BLOCK,
  title: bi('Из чего складывается диск машины', 'What a machine’s disk is made of'),
  summary: bi(
    'Виртуальная машина в Cozystack складывается из двух приложений каталога, диска и самой машины. В этом уроке вы разберёте диск VMDisk: откуда он берёт содержимое, кто его наполняет и в каком классе хранения он лежит.',
    'A virtual machine in Cozystack is made of two catalog applications, a disk and the machine itself. In this lesson you will look at the VMDisk disk: where its content comes from, what fills it and which storage class it lives in.',
  ),
  introduces: ['cozy.vmdisk', 'cozy.cdi'],
  uses: ['cozy.catalog', 'cozy.application', 'cozy.app-conditions', 'cozy.kubevirt', 'cozy.storage-class-local-replicated', 'cozy.tenant-namespace', 'k8s.pvc'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.vmDisk, S.vmImage, S.srcVmDisk, S.virtualization]),
  sections: [
    text(
      'hook',
      'Вы работаете в платформенной команде «Веллума», которая эксплуатирует Cozystack на собственных серверах компании и выдаёт ресурсы её продуктовым командам. Двенадцать лет назад финансовая команда «Веллума» установила программу расчёта счетов на виртуальную машину, и с тех пор эту программу никто не решается трогать. Перенести её в контейнер нельзя, поэтому финансовой команде нужна виртуальная машина в облаке «Веллума». Рядом с вами сидит коллега, который пятнадцать лет администрировал VMware, и он хочет понять, где в Cozystack привычные ему шаблон, диск, машина и vMotion. Машина в Cozystack складывается из двух приложений [[cozy.catalog|каталога]], диска и самой машины. Этот урок разбирает диск: откуда он берёт содержимое, кто его наполняет и в каком классе хранения он лежит, а о самой машине и её переездах расскажет следующий урок.',
      'You work in Vellum’s platform team, which runs Cozystack on the company’s own servers and gives resources to its product teams. Twelve years ago Vellum’s finance team installed a billing program on a virtual machine, and nobody has dared to touch that program since. It cannot be moved into a container, so the finance team needs a virtual machine in Vellum’s cloud. Next to you sits a colleague who ran VMware for fifteen years, and he wants to know where Cozystack keeps the template, disk, machine and vMotion he is used to. A machine in Cozystack is made of two [[cozy.catalog|catalog]] applications, a disk and the machine itself. This lesson covers the disk: where its content comes from, what fills it and which storage class it lives in, and the next lesson covers the machine and how it moves.',
      'hook',
    ),
    text(
      'disk',
      'В Cozystack диск и машина — два отдельных [[cozy.application|приложения]] каталога. [[cozy.vmdisk|VMDisk]] описывает диск: откуда взять его содержимое, какого он размера и в каком классе хранения он лежит. Содержимое берётся из одного из четырёх источников. Источник `http` скачивает образ по ссылке, `image` берёт образ по имени из коллекции, которую ведёт администратор платформы, `upload` ждёт, пока вы загрузите файл командой `virtctl image-upload`, а `disk` копирует другой VMDisk того же тенанта. Ниже показан диск `cirros`, который скачивает CirrOS, маленькую систему для проверки облаков:\n\n```yaml\napiVersion: apps.cozystack.io/v1alpha1\nkind: VMDisk\nmetadata:\n  name: cirros\n  namespace: tenant-academy\nspec:\n  source:\n    http:\n      url: https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img\n  storage: 1Gi\n  storageClass: replicated\n```\n\nДиск отделён от машины по практической причине. Машину можно удалить и создать заново с другим размером, а диск с данными останется и подключится к новой машине. Один образ из коллекции можно размножить на десяток дисков для десятка машин, и каждая машина получит свою копию.',
      'In Cozystack the disk and the machine are two separate catalog [[cozy.application|applications]]. [[cozy.vmdisk|VMDisk]] describes the disk: where its content comes from, how big it is and which storage class it lives in. The content comes from one of four sources. The `http` source downloads an image from a URL, `image` takes an image by name from the collection the platform administrator keeps, `upload` waits for you to upload a file with `virtctl image-upload`, and `disk` copies another VMDisk of the same tenant. Below is the `cirros` disk, which downloads CirrOS, a tiny system made for testing clouds:\n\n```yaml\napiVersion: apps.cozystack.io/v1alpha1\nkind: VMDisk\nmetadata:\n  name: cirros\n  namespace: tenant-academy\nspec:\n  source:\n    http:\n      url: https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img\n  storage: 1Gi\n  storageClass: replicated\n```\n\nThe disk is kept apart from the machine for a practical reason. The machine can be deleted and created again with another size, while the disk with the data stays and attaches to the new machine. One image from the collection can be copied into ten disks for ten machines, and each machine gets its own copy.',
    ),
    quiz('q-source', 'cozy.q.m5-disk-source'),
    text(
      'class',
      'Поле `storageClass` в этом манифесте можно было не писать. Если класс не указан, чарт VMDisk сам подставляет `replicated`, потому что это значение стоит по умолчанию в его настройках. У Postgres и других приложений, которые сами ведут свои реплики, поле класса по умолчанию пустое, и их тома получают класс кластера по умолчанию, то есть `local`. Зачем машине класс `replicated`, вы увидите в следующем уроке, когда она будет переезжать с узла на узел, а подробно о классах хранения расскажет модуль 6. Выбирать класс нужно сразу: поля `source` и `storageClass` у созданного VMDisk менять нельзя, и, чтобы взять другой образ или другой класс, диск удаляют и создают заново.',
      'You could leave the `storageClass` field out of this manifest. If no class is given, the VMDisk chart fills in `replicated` itself, because that is the default in its settings. Postgres and other applications that keep their own replicas have an empty class field by default, so their volumes get the cluster’s default class, `local`. You will see why a machine needs the `replicated` class in the next lesson, when it moves from node to node, and module 6 covers storage classes in detail. Choose the class at once: the `source` and `storageClass` fields of a VMDisk cannot be changed after it is created, so to use another image or class, delete the disk and create it again.',
    ),
    text(
      'cdi',
      'Образ скачивает не сам Cozystack, а [[cozy.cdi|CDI]] (Containerized Data Importer), дополнение [[cozy.kubevirt|KubeVirt]]. Платформа создаёт для диска объект DataVolume с именем `vm-disk-cirros`, CDI запускает под-импортёр, и тот скачивает образ и записывает его в том. Ход импорта виден в столбце `PROGRESS`, а когда образ записан целиком, фаза становится `Succeeded`. Объекты DataVolume видит администратор платформы, а администратор тенанта следит за импортом по столбцу `WORKLOADS` приложения VMDisk:\n\n```\n$ kubectl get datavolumes.cdi.kubevirt.io -n tenant-academy\nNAME             PHASE       PROGRESS   RESTARTS   AGE\nvm-disk-cirros   Succeeded   100.0%                6m52s\n```\n\nСам том — обычный PersistentVolumeClaim, то есть заявка на том нужного размера и класса хранения, по которой Kubernetes выделяет место на дисках узлов; в профессии DevOps такие заявки разбирает [урок о хранилище Kubernetes](/ru/lesson/k8s-1.storage). Обратите внимание на режим доступа `RWX` и класс `replicated`. Режим `RWX` означает, что том можно подключить сразу на нескольких узлах, а класс `replicated` хранит копии тома на разных серверах. Оба свойства понадобятся, когда машина будет переезжать с узла на узел: блочный том DRBD подключён к двум узлам одновременно только на время переезда, и общей файловой системой для нескольких машин он от этого не становится.\n\n```\n$ kubectl get pvc -n tenant-academy vm-disk-cirros\nNAME             STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   VOLUMEATTRIBUTESCLASS   AGE\nvm-disk-cirros   Bound    pvc-85162b65-88e2-4a63-92c0-e083c3372d5a   1Gi        RWX            replicated     <unset>                 6m53s\n```',
      'The image is downloaded by [[cozy.cdi|CDI]] (Containerized Data Importer), a [[cozy.kubevirt|KubeVirt]] add-on. The platform creates a DataVolume object named `vm-disk-cirros` for the disk, CDI starts an importer pod, and that pod downloads the image and writes it into the volume. The `PROGRESS` column shows how far the import has got, and once the whole image is written, the phase becomes `Succeeded`. DataVolume objects are visible to the platform administrator, while a tenant administrator follows the import in the `WORKLOADS` column of the VMDisk application:\n\n```\n$ kubectl get datavolumes.cdi.kubevirt.io -n tenant-academy\nNAME             PHASE       PROGRESS   RESTARTS   AGE\nvm-disk-cirros   Succeeded   100.0%                6m52s\n```\n\nThe volume itself is an ordinary PersistentVolumeClaim, a claim for a volume of a given size and storage class, for which Kubernetes allocates space on the nodes’ disks; in the DevOps profession such claims are covered by [the lesson on Kubernetes storage](/en/lesson/k8s-1.storage). Note the access mode `RWX` and the `replicated` class. Mode `RWX` means the volume can be attached on several nodes at once, and the `replicated` class keeps copies of the volume on different servers. Both properties matter once the machine moves from node to node: a DRBD block volume is attached to two nodes at once only for the duration of the move, and that does not make it a shared file system for several machines.\n\n```\n$ kubectl get pvc -n tenant-academy vm-disk-cirros\nNAME             STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   VOLUMEATTRIBUTESCLASS   AGE\nvm-disk-cirros   Bound    pvc-85162b65-88e2-4a63-92c0-e083c3372d5a   1Gi        RWX            replicated     <unset>                 6m53s\n```',
    ),
    quiz('q-disk', 'cozy.q.m5-cdi-progress', 'cozy.q.m5-disk-default-class'),
    ...more(
      text(
        'ready-vs-workloads',
        'У диска условия `Ready` и `WorkloadsReady` значат разное, и это стоит помнить, когда диск долго не становится готовым. `Ready` следует за релизом Helm и не ждёт, пока CDI наполнит том, а `WorkloadsReady` остаётся `False`, пока идёт импорт, копирование или приём файла. Сообщение этого условия называет DataVolume и его фазу, а если импорт не удаётся, например ссылка отвечает ошибкой 404 или имя сервера не находится, туда же попадает ошибка CDI. CDI повторяет такой импорт снова и снова, поэтому фаза остаётся `ImportInProgress`, и причину видно только в сообщении.',
        'For a disk, the `Ready` and `WorkloadsReady` conditions mean different things, which is worth remembering when a disk takes a long time to become ready. `Ready` follows the Helm release and does not wait for CDI to fill the volume, while `WorkloadsReady` stays `False` while an import, a clone or an upload is in progress. The message of that condition names the DataVolume and its phase, and if the import fails, for example because the URL returns 404 or the server name does not resolve, CDI’s error goes there too. CDI retries such an import again and again, so the phase stays `ImportInProgress`, and the cause shows only in the message.',
      ),
    ),
    summary(
      'Диск виртуальной машины в Cozystack — отдельное приложение VMDisk. Его содержимое приходит по ссылке, из коллекции образов, из загруженного файла или из другого диска, а наполняет том PVC дополнение CDI через объект DataVolume. Если класс хранения не указан, чарт VMDisk кладёт диск в класс `replicated`, и поменять класс у созданного диска нельзя.',
      'The disk of a virtual machine in Cozystack is a separate VMDisk application. Its content comes from a URL, the image collection, an uploaded file or another disk, and the CDI add-on fills the PVC volume through a DataVolume object. If no storage class is given, the VMDisk chart puts the disk in the `replicated` class, and the class of a created disk cannot be changed.',
    ),
  ],
};

export const vmInstance: Lesson = {
  id: 'cozystack-fundamentals.vm-instance',
  block: BLOCK,
  title: bi('Как устроена машина и как она переезжает на другой узел', 'How a machine works and how it moves to another node'),
  summary: bi(
    'Вы разберёте вторую половину виртуальной машины, приложение VMInstance: чем задаётся её размер, почему для Kubernetes она под и как она переезжает на другой узел, не останавливаясь. В конце урок сопоставляет Cozystack с VMware vSphere.',
    'You will look at the other half of a virtual machine, the VMInstance application: what sets its size, why to Kubernetes it is a pod and how it moves to another node without stopping. The lesson ends by comparing Cozystack with VMware vSphere.',
  ),
  introduces: ['cozy.vminstance', 'cozy.instance-type', 'cozy.virt-launcher', 'cozy.live-migration'],
  uses: ['cozy.vmdisk', 'cozy.cdi', 'cozy.catalog', 'cozy.application', 'cozy.app-conditions', 'cozy.kubevirt', 'cozy.storage-class-local-replicated', 'cozy.tenant-namespace', 'cozy.tenant-quota', 'k8s.pvc', 'k8s.pod', 'k8s.drain', 'k8s.scheduler'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.vmInstance, S.vmResources, S.vmware, S.srcVmInstance, S.srcKubevirt, S.kubevirtMigration]),
  sections: [
    text(
      'hook',
      'Диск `cirros` из прошлого урока готов, но сам по себе он ничего не запускает. Коллега из мира VMware задаёт следующие вопросы: где здесь сама машина, чем задаётся число её процессоров и объём памяти и что с ней будет, когда сервер уйдёт на обслуживание. В этом уроке вы разберёте вторую половину виртуальной машины, приложение VMInstance, увидите, что для Kubernetes машина — это под, и поймёте, как она переезжает с узла на узел, не останавливаясь.',
      'The `cirros` disk from the previous lesson is ready, but by itself it runs nothing. The colleague from the VMware world asks the next questions: where the machine itself is, what sets its number of CPUs and amount of memory, and what happens to it when its server goes down for maintenance. In this lesson you will look at the other half of a virtual machine, the VMInstance application, see that to Kubernetes a machine is a pod, and understand how it moves from node to node without stopping.',
      'hook',
    ),
    text(
      'instance',
      'Машину описывает приложение [[cozy.vminstance|VMInstance]], и его манифест короткий:\n\n```yaml\napiVersion: apps.cozystack.io/v1alpha1\nkind: VMInstance\nmetadata:\n  name: demo\n  namespace: tenant-academy\nspec:\n  runStrategy: Always\n  instanceType: u1.small\n  instanceProfile: cirros\n  disks:\n  - name: cirros\n```\n\nПоле `instanceType` задаёт [[cozy.instance-type|тип экземпляра]], то есть готовый размер машины. Тип `u1.small` даёт один процессор и 2 ГиБ памяти, а рядом с ним есть более крупные типы той же серии и другие серии: `cx1` для вычислений на выделенных ядрах и `m1` для задач, которым нужно много памяти. Поле `instanceProfile` выбирает профиль гостевой системы: профиль `cirros` знает, какие устройства и какую прошивку ждёт CirrOS, а для Ubuntu или Windows есть свои профили. Список `disks` подключает диски по именам VMDisk, и первый диск в нём становится загрузочным. Наконец, `runStrategy: Always` требует, чтобы машина всегда была включена, поэтому остановившуюся машину KubeVirt запустит снова.\n\nЧерез несколько минут после заказа оба приложения готовы. Условие `WorkloadsReady`, которое вы разбирали в модуле 4, здесь подтверждает, что диск наполнен, а машина работает:\n\n```\n$ kubectl get vmdisks.apps.cozystack.io,vminstances.apps.cozystack.io -n tenant-academy\nNAME     READY   WORKLOADS   AGE     VERSION\ncirros   True    True        6m53s   aea640fb39be\n\nNAME   READY   WORKLOADS   AGE     VERSION\ndemo   True    True        6m53s   7a8ac962c5cb\n```',
      'A machine is described by the [[cozy.vminstance|VMInstance]] application, and its manifest is short:\n\n```yaml\napiVersion: apps.cozystack.io/v1alpha1\nkind: VMInstance\nmetadata:\n  name: demo\n  namespace: tenant-academy\nspec:\n  runStrategy: Always\n  instanceType: u1.small\n  instanceProfile: cirros\n  disks:\n  - name: cirros\n```\n\nThe `instanceType` field sets the [[cozy.instance-type|instance type]], a ready-made machine size. Type `u1.small` gives one CPU and 2 GiB of memory, and next to it there are larger types of the same series and other series: `cx1` for computing on dedicated cores and `m1` for workloads that need a lot of memory. The `instanceProfile` field picks the guest system profile: the `cirros` profile knows which devices and firmware CirrOS expects, and Ubuntu or Windows have profiles of their own. The `disks` list attaches disks by VMDisk name, and the first disk in it becomes the boot disk. Finally, `runStrategy: Always` asks to keep the machine running, so KubeVirt starts it again if it stops.\n\nA few minutes after the order both applications are ready. The `WorkloadsReady` condition you studied in module 4 confirms here that the disk is filled and the machine runs:\n\n```\n$ kubectl get vmdisks.apps.cozystack.io,vminstances.apps.cozystack.io -n tenant-academy\nNAME     READY   WORKLOADS   AGE     VERSION\ncirros   True    True        6m53s   aea640fb39be\n\nNAME   READY   WORKLOADS   AGE     VERSION\ndemo   True    True        6m53s   7a8ac962c5cb\n```',
    ),
    text(
      'launcher',
      'Из VMInstance платформа создала объект VirtualMachine системы KubeVirt с именем `vm-instance-demo`, а KubeVirt запустил по нему VirtualMachineInstance, то есть работающий экземпляр машины. У экземпляра есть адрес и узел. Запись ниже сделал администратор платформы: администратор тенанта видит из объектов KubeVirt только VirtualMachine, а VirtualMachineInstance ему API не показывает.\n\n```\n$ kubectl get virtualmachines.kubevirt.io,virtualmachineinstances.kubevirt.io -n tenant-academy\nNAME                                          AGE     STATUS    READY\nvirtualmachine.kubevirt.io/vm-instance-demo   6m53s   Running   True\n\nNAME                                                  AGE     PHASE     IP             NODENAME   READY\nvirtualmachineinstance.kubevirt.io/vm-instance-demo   6m53s   Running   10.244.0.140   srv1       True\n```\n\nУ виртуальной машины есть узел, потому что для Kubernetes она под. KubeVirt запускает процесс машины внутри пода [[cozy.virt-launcher|virt-launcher]], и скедулер ставит этот под на узел так же, как поды базы данных или веб-сервера, по запросам процессора и памяти. Тип `u1.small` даёт машине один виртуальный процессор, и он становится лимитом пода, а запрашивает под только десятую часть процессора, 100m. Это тот же коэффициент один к десяти, по которому в модуле 3 квота тенанта считала процессоры: Cozystack передаёт его KubeVirt параметром `cpuAllocationRatio`. Память под запрашивает целиком, 2 ГиБ, и KubeVirt добавляет к ним немного на собственные нужды. Узел, на котором работает машина, виден в столбце `NODE`:\n\n```\n$ kubectl get pods -n tenant-academy -l kubevirt.io=virt-launcher -o wide\nNAME                                   READY   STATUS    RESTARTS   AGE     IP             NODE      NOMINATED NODE   READINESS GATES\nvirt-launcher-vm-instance-demo-mn9zh   1/1     Running   0          5m15s   10.244.0.140   srv1      <none>           1/1\n```\n\nИз этого следует главное отличие от платформ виртуализации, которые вы, возможно, знаете: машину обслуживают те же механизмы, что и все остальные поды кластера. Квота тенанта учитывает её ресурсы, вывод узла на обслуживание затрагивает её так же, как любой другой под, а события Kubernetes пишутся о ней так же, как о любом другом поде.',
      'From the VMInstance the platform created a KubeVirt VirtualMachine object named `vm-instance-demo`, and KubeVirt started a VirtualMachineInstance for it, the running instance of the machine. The instance has an address and a node. The platform administrator made the recording below: of the KubeVirt objects a tenant administrator sees only the VirtualMachine, and the API does not show the VirtualMachineInstance.\n\n```\n$ kubectl get virtualmachines.kubevirt.io,virtualmachineinstances.kubevirt.io -n tenant-academy\nNAME                                          AGE     STATUS    READY\nvirtualmachine.kubevirt.io/vm-instance-demo   6m53s   Running   True\n\nNAME                                                  AGE     PHASE     IP             NODENAME   READY\nvirtualmachineinstance.kubevirt.io/vm-instance-demo   6m53s   Running   10.244.0.140   srv1       True\n```\n\nA virtual machine has a node because to Kubernetes it is a pod. KubeVirt runs the machine’s process inside a [[cozy.virt-launcher|virt-launcher]] pod, and the scheduler places that pod on a node just as it places database or web server pods, by their CPU and memory requests. Type `u1.small` gives the machine one virtual CPU, which becomes the pod’s limit, while the pod requests only a tenth of a CPU, 100m. This is the same one-to-ten ratio by which the tenant quota counted CPUs in module 3: Cozystack passes it to KubeVirt as the `cpuAllocationRatio` parameter. The pod requests the memory in full, 2 GiB, and KubeVirt adds a little for its own needs. The `NODE` column shows the node the machine runs on:\n\n```\n$ kubectl get pods -n tenant-academy -l kubevirt.io=virt-launcher -o wide\nNAME                                   READY   STATUS    RESTARTS   AGE     IP             NODE      NOMINATED NODE   READINESS GATES\nvirt-launcher-vm-instance-demo-mn9zh   1/1     Running   0          5m15s   10.244.0.140   srv1      <none>           1/1\n```\n\nThis is the main difference from the virtualization platforms you may know: the same mechanisms serve the machine as every other pod of the cluster. The tenant’s quota counts its resources, draining a node affects it like any other pod, and Kubernetes reports events for it as for any other pod.',
    ),
    quiz('q-launcher', 'cozy.q.m5-launcher-node', 'cozy.q.m5-launcher-requests', 'cozy.q.m5-type-profile', 'cozy.q.m5-disk-apart'),
    text(
      'migration',
      'Вернёмся к коллеге из мира VMware. Его главный вопрос: что будет с машиной, когда узел, на котором она работает, нужно выключить для обслуживания? В Kubernetes узел выводят на обслуживание командой `kubectl drain`, которую в профессии DevOps разбирает [урок об обновлении кластера](/ru/lesson/k8s-2.upgrade): узел закрывается для новых подов, а работающие поды выселяются. Обычный под при выселении завершается, и его контроллер создаёт замену на другом узле. Для виртуальной машины это означало бы перезагрузку гостевой системы, поэтому KubeVirt поступает иначе. В настройках KubeVirt Cozystack задаёт машинам тенантов стратегию выселения `LiveMigrateIfPossible`. Вместо того чтобы завершить под virt-launcher, KubeVirt запускает второй такой под на другом узле, копирует в него память работающей машины и переключает машину на новый под. Это и есть [[cozy.live-migration|живая миграция]]. Гостевая система при этом продолжает работать без перезагрузки. У экземпляра VirtualMachineInstance остаются тот же идентификатор и тот же IP-адрес, потому что адреса машинам тенантов выдаёт сетевой плагин Kube-OVN и сохраняет их при переезде. Клиенты машины продолжают ходить к ней по прежнему адресу, а меняется только узел.\n\nУ живой миграции есть одно условие: диск машины должен быть доступен с узла, куда она переезжает. Поэтому диск `cirros` лежит в классе `replicated` с режимом `RWX`, и новый под подключает тот же том. Готовность к переезду KubeVirt показывает условиями `LiveMigratable` и `StorageLiveMigratable` у объекта VirtualMachine. Класс `local` для дисков машин не подходит вовсе: для VMDisk заказывается том в режиме ReadWriteMany, LINSTOR выдаёт такой том только со слоем DRBD, которого у класса `local` нет, и машина на таком диске не запускается. Если работающую машину перенести нельзя по другой причине, стратегия `LiveMigrateIfPossible` не задерживает вывод узла: машину выселяют с остановкой. Перенести машину можно и без вывода узла, командой `virtctl migrate`, когда сервер перегружен и машину нужно увести с него.',
      'Back to the colleague from the VMware world. His main question is: what happens to the machine when the node it runs on has to be powered off for maintenance? In Kubernetes a node is taken out for maintenance with `kubectl drain`, which the DevOps profession covers in [the lesson on upgrading a cluster](/en/lesson/k8s-2.upgrade): the node is closed to new pods, and the running pods are evicted. An ordinary pod ends when evicted, and its controller creates a replacement on another node. For a virtual machine this would mean rebooting the guest system, so KubeVirt does something else. In the KubeVirt settings Cozystack gives tenant machines the eviction strategy `LiveMigrateIfPossible`. Instead of ending the virt-launcher pod, KubeVirt starts a second such pod on another node, copies the running machine’s memory into it and switches the machine over to the new pod. This is [[cozy.live-migration|live migration]]. The guest system keeps running without a reboot. The VirtualMachineInstance keeps the same identifier and the same IP address, because tenant machines get their addresses from the Kube-OVN network plugin, which keeps them when a machine moves. The machine’s clients keep reaching it at the old address, and only the node changes.\n\nLive migration has one condition: the machine’s disk must be reachable from the node it moves to. This is why the `cirros` disk is in the `replicated` class with mode `RWX`, and the new pod attaches the same volume. KubeVirt shows that a machine can move with the conditions `LiveMigratable` and `StorageLiveMigratable` of the VirtualMachine object. The `local` class does not suit machine disks at all: a VMDisk asks for a ReadWriteMany volume, LINSTOR provides one only with the DRBD layer, which the `local` class lacks, and a machine on such a disk does not start. If a running machine cannot move for some other reason, the `LiveMigrateIfPossible` strategy does not hold up the drain: the machine is evicted with a stop. A machine can also be moved without draining its node, with `virtctl migrate`, when its server is overloaded and the machine has to leave it.',
    ),
    text(
      'vmware',
      'Теперь можно ответить коллеге целиком. Таблица ниже сопоставляет привычные ему понятия vSphere с тем, что выполняет ту же роль в Cozystack:\n\n<!-- table: cards -->\n| VMware vSphere | Cozystack | Чем похоже и чем отличается |\n|---|---|---|\n| Шаблон виртуальной машины | образ в коллекции и VMDisk с источником `image` | из одного образа делают диски для многих машин, но образ не содержит размера машины |\n| Виртуальный диск VMDK | VMDisk | отдельное приложение каталога, том PVC в LINSTOR, остаётся после удаления машины |\n| Виртуальная машина | VMInstance | объект VirtualMachine системы KubeVirt, процесс работает в поде virt-launcher |\n| Число vCPU и объём памяти | тип экземпляра, например `u1.small` | размер выбирают из готового списка или задают полем `resources` |\n| vMotion | живая миграция | запускается выводом узла или командой `virtctl migrate` |\n| Режим обслуживания хоста | `kubectl drain` узла | машины с томом `replicated` переносятся живой миграцией |\n| vSphere HA | запуск машины на другом узле после изоляции (fencing) отказавшего узла | пока выключенный узел не изолирован и не убран из кластера, под virt-launcher машины остаётся за ним, и машина возвращается вместе с узлом; изоляцию узлов этот курс не разбирает |\n\nУ такого перехода есть и цена, о которой коллеге стоит сказать сразу. Cozystack нужен кластер не меньше чем из трёх серверов, а команде, которая его обслуживает, нужны навыки Kubernetes: узел здесь выводят на обслуживание командой `kubectl drain`, а причину сбоя ищут в событиях и условиях объектов. Виртуализация на KubeVirt моложе vSphere, и части привычных возможностей в ней нет: например, у неё нет аналога vSphere Fault Tolerance, который поддерживает постоянно работающую теневую копию машины на другом хосте. Взамен машины, базы данных и кластеры Kubernetes заказываются через один API, а сама платформа распространяется с открытым кодом и без платы за лицензии.',
      'Now the colleague can get a full response. The table below maps the vSphere notions he knows to what plays the same role in Cozystack:\n\n<!-- table: cards -->\n| VMware vSphere | Cozystack | What is alike and what differs |\n|---|---|---|\n| Virtual machine template | an image in the collection and a VMDisk with source `image` | one image yields disks for many machines, but the image carries no machine size |\n| VMDK virtual disk | VMDisk | a separate catalog application, a PVC volume in LINSTOR, stays after the machine is deleted |\n| Virtual machine | VMInstance | a KubeVirt VirtualMachine object whose process runs in a virt-launcher pod |\n| Number of vCPUs and memory | an instance type such as `u1.small` | the size is picked from a predefined list or set with the `resources` field |\n| vMotion | live migration | started by draining the node or with `virtctl migrate` |\n| Host maintenance mode | `kubectl drain` of the node | machines on a `replicated` volume leave by live migration |\n| vSphere HA | starting the machine on another node after the failed node is fenced | until the powered-off node is fenced and removed from the cluster, the machine’s virt-launcher pod stays bound to it, and the machine comes back with the node; this course does not cover node fencing |\n\nThe move has its costs, and the colleague should hear them at once. Cozystack needs a cluster of at least three servers, and the team that runs it needs Kubernetes skills: a node is taken out for maintenance with `kubectl drain`, and the cause of a failure is found in the events and conditions of objects. Virtualization on KubeVirt is younger than vSphere, and some features he is used to are missing: for example, KubeVirt has no counterpart to vSphere Fault Tolerance, which keeps a constantly running shadow copy of a machine on another host. In return, machines, databases and Kubernetes clusters are ordered through one API, and the platform itself is open source with no license fees.',
    ),
    quiz('q-vmware', 'cozy.q.m5-vmware-match', 'cozy.q.m5-local-no-migrate'),
    ...more(
      text(
        'resize-and-workers',
        'Размер работающей машины можно менять. В настройках KubeVirt у Cozystack включена стратегия `vmRolloutStrategy: LiveUpdate`, поэтому новый тип экземпляра применяется на ходу, если машина это поддерживает. В остальных случаях у объекта VirtualMachine появляется условие `RestartRequired`, и новый размер вступает в силу после перезапуска машины. Стратегия выселения `LiveMigrateIfPossible` действует для машин, которые заказывают тенанты. У рабочих машин кластеров Kubernetes тенантов, о которых пойдёт речь после лабораторной, стоит стратегия `External`: такие машины переносит Cluster API, по возможности живой миграцией, а если она не удаётся, создаёт машину заново.',
        'The size of a running machine can be changed. Cozystack’s KubeVirt settings turn on `vmRolloutStrategy: LiveUpdate`, so a new instance type is applied on the fly when the machine supports it. Otherwise the VirtualMachine object gets the `RestartRequired` condition, and the new size takes effect after the machine restarts. The eviction strategy `LiveMigrateIfPossible` applies to machines that tenants order. The worker machines of tenant Kubernetes clusters, which come after the lab, have the `External` strategy: Cluster API moves them, by live migration when it can, and creates the machine again when it cannot.',
      ),
    ),
    summary(
      'Машину описывает приложение VMInstance: тип экземпляра задаёт её размер, профиль — настройки гостевой системы, а список дисков подключает VMDisk. Процесс машины KubeVirt запускает в поде virt-launcher, который запрашивает десятую часть виртуального процессора и ограничен целым процессором. Поскольку машина работает в поде, вывод узла на обслуживание переносит её живой миграцией, если её диск лежит в классе `replicated` и доступен с любого узла.',
      'A machine is described by the VMInstance application: the instance type sets its size, the profile sets what the guest system needs, and the disk list attaches VMDisks. KubeVirt runs the machine’s process in a virt-launcher pod, which requests a tenth of the virtual CPU and is limited to the whole CPU. Because the machine runs in a pod, draining its node moves it by live migration when its disk is in the `replicated` class and reachable from any node.',
    ),
  ],
};
