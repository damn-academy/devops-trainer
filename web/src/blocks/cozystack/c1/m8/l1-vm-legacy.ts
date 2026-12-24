// Module 8, lesson 1 «Машина под старую программу». A reminder of VMDisk and
// VMInstance from C0; a system disk from the default image collection
// (source.image.name, 20 GiB images in cozy-public), an empty data disk
// (no source), several disks with their bus and boot order, cloud-init
// (cloudInit with users, write_files, runcmd; sshKeys; cloudInitSeed changes
// the SMBIOS UUID and re-runs cloud-init), instance types (u1.small 1 core
// 2 GiB per golden 07-vm.txt; default u1.medium) and `resources` overriding
// them (cpu, sockets and memory together; a partial block next to an
// instanceType fails the render, _helpers.tpl effectiveInstanceType), the
// four disk sources image/upload/http/disk with an immutable `source`
// (vm-disk values.yaml), the size check against the golden image
// (vm-disk templates/dv.yaml:162-180, Block-mode images only). Facts: vm-disk
// and vm-instance values and README, vm-instance templates/_helpers.tpl
// (stableUuid), vm-default-images values, golden 07; the view level reads
// every apps.cozystack.io object, cloudInit included (cozystack-basics
// clusterroles.yaml, cozy:tenant:view:base).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, S, VERIFIED, figure, mcq, more, options, quiz, src, summary, text } from '../m7/shared';

export const VM_LEGACY_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m8-data-disk',
    bi(
      'Команда хранит базу программы расчёта счетов на отдельном диске `data` без поля `source`, а систему — на диске `system` из образа `ubuntu-24.04`. Что это даёт?',
      'The team keeps the invoicing program’s data on a separate disk `data` without a `source` field, and the system on a disk `system` from the image `ubuntu-24.04`. What does this give?',
    ),
    options(
      [bi('Системный диск можно пересоздать из нового образа, а данные останутся на своём диске', 'The system disk can be recreated from a new image while the data stays on its own disk'), bi('Диски — отдельные приложения со своими томами, поэтому замена одного не трогает другой.', 'The disks are separate applications with their own volumes, so replacing one does not touch the other.')],
      [bi('Диск без `source` работает быстрее диска из образа, потому что на нём нет лишних файлов', 'A disk without `source` runs faster than a disk from an image, because it holds no extra files'), bi('Скорость диска определяет класс хранения, а не то, откуда взялось содержимое.', 'A disk’s speed is set by the storage class, not by where its content came from.')],
      [bi('Пустой диск не учитывается в квоте тенанта', 'An empty disk does not count against the tenant’s quota'), bi('Квота считает запрошенный объём тома, пустой он или нет.', 'The quota counts the requested volume size, empty or not.')],
    ),
    ['cozy.vmdisk', 'cozy.vm-image-collection'],
  ),
  {
    id: 'cozy.q.c1-m8-image-size',
    kind: 'bugfind',
    prompt: bi(
      'Этот диск заказан из коллекции образов, но приложение так и не стало Ready. Найдите строку с ошибкой.',
      'This disk was ordered from the image collection, but the application never became Ready. Find the line with the mistake.',
    ),
    lang: 'yaml',
    code: `apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata:
  name: system
  namespace: tenant-academy
spec:
  source:
    image:
      name: ubuntu-24.04
  storage: 10Gi
  storageClass: replicated`,
    bug: [10],
    why: {
      10: bi('Образы коллекции занимают 20 ГиБ, а копия не может быть меньше оригинала. Чарт откажется устанавливать такой диск с сообщением `storage 10Gi is smaller than golden image … Set storage to 20Gi or more`, поэтому диску нужно `storage: 20Gi` или больше.', 'Collection images take 20 GiB, and a copy cannot be smaller than the original. The chart refuses to install such a disk with the message `storage 10Gi is smaller than golden image … Set storage to 20Gi or more`, so the disk needs `storage: 20Gi` or more.'),
      9: bi('Имя верное, потому что `ubuntu-24.04` есть в коллекции образов 1.8.0.', 'The name is right, because `ubuntu-24.04` is in the 1.8.0 image collection.'),
      11: bi('`replicated` — обычный класс хранения для дисков машин, с ним всё в порядке.', '`replicated` is the usual storage class for machine disks, and it is fine.'),
    },
    concepts: ['cozy.vm-image-collection'],
  },
  {
    id: 'cozy.q.c1-m8-cloud-init',
    kind: 'match',
    prompt: bi(
      'Сопоставьте задачу при первом запуске машины `billing` с разделом описания cloud-init.',
      'Match each task for the first boot of the machine `billing` with the cloud-init section that does it.',
    ),
    pairs: [
      { id: 'users', left: bi('создать пользователя `learner` с паролем', 'create the user `learner` with a password'), right: 'users' },
      { id: 'files', left: bi('положить файл настроек веб-сервиса', 'put the web service’s config file in place'), right: 'write_files' },
      { id: 'cmd', left: bi('выполнить команду после настройки', 'run a command after the setup'), right: 'runcmd' },
    ],
    explain: bi('Все три раздела — часть одного описания `#cloud-config` в поле `cloudInit`. Ключи SSH можно передать отдельным полем `sshKeys`.', 'All three sections are part of one `#cloud-config` description in the `cloudInit` field. SSH keys can go into the separate `sshKeys` field.'),
    concepts: ['cozy.cloud-init'],
  },
  mcq(
    'cozy.q.c1-m8-seed',
    bi(
      'Машина `billing` уже работает, и команда дописала в `cloudInit` новый файл. Почему после перезапуска файла в гостевой системе нет?',
      'The machine `billing` is already running, and the team added a new file to `cloudInit`. After a restart the file is not in the guest. Why?',
    ),
    options(
      [bi('cloud-init применяет описание один раз, а заново — после смены `cloudInitSeed`', 'cloud-init applies the description once, and again only after `cloudInitSeed` changes'), bi('Из `cloudInitSeed` чарт вычисляет идентификатор машины, и, увидев новый идентификатор, cloud-init считает запуск первым.', 'The chart derives the machine’s instance ID from `cloudInitSeed`, and cloud-init treats a new instance ID as a first boot.')],
      [bi('Поле `cloudInit` после создания машины менять нельзя, и платформа не приняла правку', 'The `cloudInit` field cannot be changed after the machine is created, and the platform did not accept the edit'), bi('Менять его можно: платформа примет новое значение и передаст его гостевой системе, но та применит его только при первом запуске.', 'It can be changed: the platform accepts the new value and passes it to the guest, but the guest applies it only on a first boot.')],
      [bi('Файлы из `write_files` cloud-init пишет только на диск `data`, а не на системный', 'cloud-init writes the files of `write_files` only to the disk `data`, not to the system disk'), bi('cloud-init пишет файлы по путям из описания, на тот диск, где этот путь находится.', 'cloud-init writes files to the paths in the description, on whatever disk holds that path.')],
    ),
    ['cozy.cloud-init'],
  ),
  mcq(
    'cozy.q.c1-m8-size',
    bi(
      'Программе расчёта счетов стало не хватать памяти, и команда дописала в машину `billing` рядом с `instanceType: u1.small` раздел `resources` с одним полем `memory: 6Gi`. Что сделает платформа?',
      'The invoicing program ran short of memory, and the team added to the machine `billing`, next to `instanceType: u1.small`, a `resources` section with a single field `memory: 6Gi`. What does the platform do?',
    ),
    options(
      [bi('Откажется устанавливать изменение и назовёт недостающие поля `resources`', 'It refuses to install the change and names the missing fields of `resources`'), bi('Чарт видит, что `resources` задаёт размер лишь частично, и останавливается с сообщением `instanceType "u1.small" cannot be combined with a resources block that sizes the VM only in part`. Нужно либо задать `cpu`, `sockets` и `memory` вместе, либо выбрать тип с бо́льшим объёмом памяти.', 'The chart sees that `resources` sizes the machine only in part and stops with the message `instanceType "u1.small" cannot be combined with a resources block that sizes the VM only in part`. Either set `cpu`, `sockets` and `memory` together or pick a type with more memory.')],
      [bi('Даст машине 6 ГиБ памяти и один процессор из `u1.small`', 'It gives the machine 6 GiB of memory and the one CPU of `u1.small`'), bi('Тип и раздел `resources` не складываются: KubeVirt не принимает машину, у которой есть и тип экземпляра, и свои процессоры или память, поэтому чарт отказывается от такого сочетания заранее.', 'A type and a `resources` section do not add up: KubeVirt rejects a machine that has both an instance type and its own CPUs or memory, so the chart refuses such a combination up front.')],
      [bi('Примет изменение без ошибки, но оставит машине 2 ГиБ из `u1.small`', 'It accepts the change without an error but leaves the machine the 2 GiB of `u1.small`'), bi('Чарт проверяет раздел `resources` и останавливается с сообщением, которое называет недостающие поля, так что изменение не проходит без следа.', 'The chart checks the `resources` section and stops with a message that names the missing fields, so the change does not pass without a trace.')],
    ),
    ['cozy.instance-type'],
  ),
];

const DISKS = `apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata:
  name: system
  namespace: tenant-academy
spec:
  source:
    image:
      name: ubuntu-24.04
  storage: 20Gi
  storageClass: replicated
---
apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata:
  name: data
  namespace: tenant-academy
spec:
  storage: 3Gi
  storageClass: replicated`;

const VM = `apiVersion: apps.cozystack.io/v1alpha1
kind: VMInstance
metadata:
  name: billing
  namespace: tenant-academy
spec:
  runStrategy: Always
  instanceType: u1.small
  instanceProfile: ubuntu
  disks:
  - name: system
    bus: virtio
  - name: data
    bus: sata
  cloudInit: |
    #cloud-config
    users:
      - name: learner
        plain_text_passwd: lab-password
        lock_passwd: false
    write_files:
      - path: /srv/index.html
        content: hello-from-billing
    runcmd:
      - [sh, -c, 'echo configured > /tmp/cloud-init-ran']`;

export const vmLegacy: Lesson = {
  id: 'cozystack-app-teams.vm-legacy',
  block: BLOCK,
  title: bi('Машина под старую программу', 'A machine for an old program'),
  summary: bi(
    'Старую программу, которую нельзя перенести в контейнер, команда запускает на виртуальной машине. Системный диск берут из коллекции образов платформы, данные хранят на отдельном пустом диске, а пользователей, файлы настроек и первые команды задают описанием cloud-init. Размер машины задаёт тип экземпляра.',
    'An old program that cannot move into a container runs on a virtual machine. The system disk comes from the platform’s image collection, the data lives on a separate empty disk, and users, config files and first commands are set by a cloud-init description. The machine’s size is set by an instance type.',
  ),
  introduces: ['cozy.vm-image-collection', 'cozy.cloud-init'],
  uses: ['cozy.vmdisk', 'cozy.vminstance', 'cozy.instance-type', 'cozy.cdi', 'cozy.storage-class-local-replicated', 'cozy.tenant-quota', 'cozy.tenant'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.vmDisk, S.vmInstance, S.vmImage, S.vmResources, S.srcVmDisk, S.srcVmInstance, S.srcVmImages, S.cloudInit]),
  sections: [
    text(
      'hook',
      '«Веллум» выставляет клиентам счета старой программой расчёта счетов. Её поставщик собирает только пакет для Linux, программа хранит данные в своих файлах и отдаёт отчёты по HTTP на порту 8080, и переписывать её под контейнеры никто не будет. Команда «Заказы» переносит её в свой тенант на виртуальной машине `billing`. Урок объясняет, из каких дисков собрать такую машину и как настроить её гостевую систему при первом запуске без ручной работы в консоли.',
      'Vellum bills its customers with an old invoicing program. Its vendor ships only a Linux package, the program keeps its data in its own files and serves reports over HTTP on port 8080, and nobody is going to rewrite it for containers. The Orders team moves it into its tenant on a virtual machine `billing`. This lesson explains which disks make up such a machine and how to set up its guest system on the first boot without manual work in the console.',
      'hook',
    ),
    text(
      'remind',
      'Напомним курс [«Основы Cozystack»](#/lesson/cozystack-fundamentals.vm-disk): виртуальная машина в Cozystack складывается из дисков [[cozy.vmdisk|VMDisk]], которые наполняет CDI, и самой машины [[cozy.vminstance|VMInstance]], которая для Kubernetes работает подом `virt-launcher`. Там диск скачивали по ссылке из интернета. Команде удобнее брать системный диск из [[cozy.vm-image-collection|коллекции образов]]: администратор платформы один раз загружает в пространство имён `cozy-public` готовые образы, в том числе Ubuntu, Debian, Rocky Linux, AlmaLinux, CentOS Stream, openSUSE и Alpine, и диск из коллекции получает копию образа без скачивания из интернета. Образы коллекции занимают 20 ГиБ, поэтому диск из неё не может быть меньше.',
      'Recall the [VM disk lesson in Cozystack Fundamentals](#/lesson/cozystack-fundamentals.vm-disk): a virtual machine in Cozystack is made of [[cozy.vmdisk|VMDisk]] disks, which CDI fills, and the machine itself, a [[cozy.vminstance|VMInstance]], which Kubernetes sees as a `virt-launcher` pod. There the disk was downloaded from a link on the internet. It is handier for a team to take the system disk from the [[cozy.vm-image-collection|image collection]]: the platform administrator loads ready-made images, among them Ubuntu, Debian, Rocky Linux, AlmaLinux, CentOS Stream, openSUSE and Alpine, once into the namespace `cozy-public`, and a disk from the collection gets a copy of the image with no download from the internet. Collection images take 20 GiB, so a disk from it cannot be smaller.',
    ),
    text(
      'disks',
      'Программе расчёта счетов команда заводит два диска. Системный диск `system` берёт образ `ubuntu-24.04` из коллекции. Диск данных `data` объявлен без поля `source`, поэтому платформа создаёт пустой том нужного размера. Данные лежат отдельно от системы, и когда поставщик потребует новую версию дистрибутива, команда пересоздаст системный диск из нового образа, а файлы программы останутся на своём. Кроме коллекции, диск можно наполнить образом по ссылке (`source.http.url`), загрузить в него свой файл (`source.upload`) или скопировать другой диск тенанта (`source.disk.name`). Источник задают при создании диска, и поменять его потом нельзя. Тем, кто работал в vSphere, коллекция образов знакома по библиотеке контента: диск из образа — полная копия тома с образом, как диск машины, развёрнутой из шаблона, и после создания он с образом больше не связан. Отличие в том, что образ здесь — только диск, а размер машины и настройку гостевой системы задают отдельно, типом экземпляра и описанием cloud-init, о которых рассказано ниже:',
      'The team sets up two disks for the invoicing program. The system disk `system` takes the image `ubuntu-24.04` from the collection. The data disk `data` is declared without a `source` field, so the platform creates an empty volume of the requested size. The data lives apart from the system, and when the vendor asks for a newer distribution, the team will recreate the system disk from a new image while the program’s files stay on their own disk. Besides the collection, a disk can be filled from an image at a link (`source.http.url`), from a file you upload (`source.upload`) or as a copy of another disk of the tenant (`source.disk.name`). The source is set when the disk is created and cannot be changed later. Those who worked with vSphere know the image collection as a content library: a disk from an image is a full copy of the image’s volume, like the disk of a machine deployed from a template, and once created it is no longer tied to the image. The difference is that an image here is only a disk, while the machine’s size and the guest setup are given separately, by an instance type and a cloud-init description, both covered below:',
    ),
    figure('disks-code', DISKS),
    quiz('check-disks', 'cozy.q.c1-m8-data-disk', 'cozy.q.c1-m8-image-size'),
    text(
      'bus',
      'Машина подключает диски в том порядке, в каком они перечислены в `disks`, и по умолчанию загружается с первого. Если нужно загрузиться с другого диска, например с установочного образа, ему задают `bootOrder: 1`, не переставляя список. Поле `bus` выбирает, каким устройством диск увидит гостевая система. `virtio` работает быстрее всего, но гостевой системе нужен драйвер virtio, а он есть во всех образах коллекции; Linux называет такие диски `vda`, `vdb` и дальше по алфавиту. `sata` медленнее, зато его понимают и старые системы без этого драйвера, и в Linux он виден как `sda`.',
      'The machine attaches the disks in the order they are listed in `disks` and boots from the first one by default. To boot from another disk, such as an installer image, give it `bootOrder: 1` without reordering the list. The `bus` field chooses which device the guest sees the disk as. `virtio` is the fastest, but the guest needs a virtio driver, which every image in the collection has; Linux names such disks `vda`, `vdb` and so on. `sata` is slower, but even old systems without that driver understand it, and Linux shows it as `sda`.',
    ),
    text(
      'cloud-init',
      'Гостевую систему нужно настроить, то есть завести пользователя, положить файлы и выполнить первые команды. Делать это руками в консоли каждой новой машины долго, и шаги легко забыть. Образы коллекции содержат [[cozy.cloud-init|cloud-init]], программу, которая при первом запуске системы читает описание в формате `#cloud-config` и выполняет его; в vSphere ту же работу делает спецификация настройки гостевой системы (customization specification). В Cozystack описание передают полем `cloudInit` машины, а ключи SSH — отдельным полем `sshKeys`. Вот машина `billing` с обоими дисками и описанием, которое создаёт пользователя `learner`, кладёт страницу для веб-сервиса и оставляет отметку о том, что настройка прошла:',
      'The guest system needs setting up: a user, some files, the first commands. Doing this by hand in the console of every new machine is slow, and steps are easy to forget. The collection images include [[cozy.cloud-init|cloud-init]], a program that reads a `#cloud-config` description on the system’s first boot and carries it out; in vSphere a guest customization specification does the same job. In Cozystack the description is passed in the machine’s `cloudInit` field, and SSH keys in the separate `sshKeys` field. Here is the machine `billing` with both disks and a description that creates the user `learner`, puts a page in place for the web service and leaves a mark that the setup ran:',
    ),
    figure('vm', VM),
    quiz('check-cloud-init', 'cozy.q.c1-m8-cloud-init'),
    text(
      'password',
      'Описание `cloudInit` хранится в самом приложении VMInstance открытым текстом, и его может прочитать каждый, у кого есть доступ к тенанту, начиная с уровня `view`; консоль Cozystack показывает его и на странице машины. Пароль в описании выше нужен учебной лабораторной, а в боевой машине пользователя заводят без пароля и передают ему ключ SSH полем `sshKeys`.',
      'The `cloudInit` description is stored in the VMInstance application itself as plain text, and anyone with access to the tenant can read it, from the `view` level up; the Cozystack console shows it on the machine’s page as well. The password in the description above serves the lab, while on a production machine the user is created without a password and gets an SSH key through the `sshKeys` field.',
    ),
    text(
      'seed',
      'cloud-init выполняет описание один раз на машину: при следующих запусках он видит, что эту машину уже настраивал, и ничего не повторяет. Чарт вычисляет идентификатор машины из её имени и поля `cloudInitSeed`. Если команда поменяла описание и хочет, чтобы гостевая система применила его заново, она меняет `cloudInitSeed`, например с `billing-1` на `billing-2`, и перезапускает машину. Тогда cloud-init видит новый идентификатор и принимает запуск за первый.',
      'cloud-init carries out the description once per machine: on later boots it sees that it has already set up this machine and repeats nothing. The chart derives the machine’s instance ID from its name and the `cloudInitSeed` field. If the team changed the description and wants the guest to apply it again, it changes `cloudInitSeed`, for example from `billing-1` to `billing-2`, and restarts the machine. Then cloud-init sees a new identity and treats the boot as a first one.',
    ),
    quiz('check-seed', 'cozy.q.c1-m8-seed'),
    text(
      'size',
      'Размер машины задаёт [[cozy.instance-type|тип экземпляра]]. По умолчанию это `u1.medium`, один процессор и 4 ГиБ памяти; программе расчёта счетов хватит `u1.small`, одного процессора и 2 ГиБ памяти. Ресурсы машины учитываются в квоте тенанта так же, как ресурсы подов. Если ни один тип не подходит, вместо `instanceType` можно задать раздел `resources`, и тогда в нём указывают все три поля: целое число процессоров `cpu`, число сокетов `sockets` и объём памяти `memory`. Типы всё же удобнее: по имени понятно, сколько машина занимает, и их легко сравнивать.',
      'The machine’s size is set by an [[cozy.instance-type|instance type]]. The default is `u1.medium`, one CPU and 4 GiB of memory; `u1.small`, one CPU and 2 GiB of memory, is enough for the invoicing program. The machine’s resources count against the tenant’s quota just as pod resources do. If no type fits, a `resources` section can replace `instanceType`, and then it carries all three fields: a whole number of CPUs in `cpu`, the number of sockets in `sockets` and the amount of memory in `memory`. Types are still handier: the name tells how much the machine takes, and they are easy to compare.',
    ),
    quiz('check-size', 'cozy.q.c1-m8-size'),
    ...more(
      text(
        'profile',
        'Поле `instanceProfile` выбирает набор настроек KubeVirt под гостевую систему: тип сетевой карты, часы, прошивку. По умолчанию это `ubuntu`. Для других систем есть свои профили, например `cirros`, с которым машина `demo` курса «Основы Cozystack» работала на платформе, где записывали материалы курсов. Профиль не меняет размер машины, а только то, какое оборудование увидит гостевая система.',
        'The `instanceProfile` field picks a set of KubeVirt settings for the guest system: the network card type, the clock, the firmware. The default is `ubuntu`. Other systems have their own profiles, such as `cirros`, which the machine `demo` of Cozystack Fundamentals used on the platform where the course materials were recorded. A profile does not change the machine’s size, only the hardware the guest system sees.',
      ),
    ),
    summary(
      'Машину под старую программу собирают из нескольких дисков: системный берут из коллекции образов полем `source.image.name` (не меньше 20 ГиБ), а диск данных заказывают пустым, без `source`, чтобы систему можно было пересоздать отдельно от данных. Порядок в `disks` задаёт порядок загрузки, а `bus` задаёт, каким устройством гостевая система видит диск. Гостевую систему при первом запуске настраивает cloud-init по описанию из поля `cloudInit`; чтобы применить изменённое описание заново, меняют `cloudInitSeed`. Размер машины задаёт тип экземпляра, по умолчанию `u1.medium`, или полный раздел `resources`.',
      'A machine for an old program is built from several disks: the system disk comes from the image collection through `source.image.name` (no less than 20 GiB), and the data disk is ordered empty, without `source`, so that the system can be recreated separately from the data. The order in `disks` sets the boot order, and `bus` sets the device the guest sees the disk as. On the first boot cloud-init sets up the guest from the description in the `cloudInit` field; to apply a changed description again, change `cloudInitSeed`. The machine’s size is set by an instance type, `u1.medium` by default, or by a complete `resources` section.',
    ),
  ],
};
