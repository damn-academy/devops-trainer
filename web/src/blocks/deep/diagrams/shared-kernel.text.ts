// Words of deep.d.shared-kernel. Russian texts marked `src` are quoted from the
// lead's entities.ru.md or lesson text (text-2.ru.md); the rest is the builder's draft.
import type { ItemText } from './engine/types';

const SHARED_P = 'text-2.ru.md: Урок 4, shared';
const CMP: ItemText = {
  label: '',
  src: 'Общее ядро',
  what: { ru: 'Промежуточные решения закрывают общее ядро по-разному: gVisor перехватывает системные вызовы контейнера и выполняет их в своём ядре, написанном на Go, а Kata Containers запускает каждый под в лёгкой виртуальной машине со своим ядром.', en: 'Intermediate solutions close off the shared kernel in different ways: gVisor intercepts the container’s system calls and serves them in its own kernel written in Go, while Kata Containers runs every pod in a lightweight virtual machine with its own kernel.' },
  who: { ru: 'Обе среды подключаются к Kubernetes как обычные контейнерные среды, и для пода их выбирают настройкой runtimeClassName.', en: 'Both plug into Kubernetes as ordinary container runtimes, and a pod picks one with runtimeClassName.' },
  see: ['kubectl get runtimeclass'],
};

export const text: Record<string, ItemText> = {
  'c.web': {
    label: { ru: 'Контейнер web', en: 'Container web' },
    sub: 'uname -r: 6.18.64-0-virt',
    what: { ru: 'Обычный контейнер. Его процессы делают системные вызовы к тому же ядру, что и процессы хоста, и `uname -r` внутри показывает версию ядра хоста.', en: 'An ordinary container. Its processes make system calls to the same kernel as host processes, and `uname -r` inside shows the host kernel version.' },
    who: { ru: 'runc по config.json.', en: 'runc, from config.json.' },
    see: ['docker exec web uname -r', 'uname -r'],
  },
  'c.db': { label: { ru: 'Контейнер db', en: 'Container db' }, sub: 'uname -r: 6.18.64-0-virt', cardOf: 'c.web' },
  'c.priv': {
    label: { ru: 'Привилегированный контейнер', en: 'A privileged container' },
    sub: { ru: 'видит /dev хоста, может менять время', en: 'sees the host’s /dev, may change the clock' },
    src: SHARED_P,
    what: { ru: 'Общими остаются модули ядра и устройства: привилегированный контейнер видит каталог `/dev` хоста и может читать диски напрямую.', en: 'Kernel modules and devices stay shared too: a privileged container sees the host’s `/dev` and can read disks directly.' },
    who: { ru: 'Docker с флагом --privileged или под с privileged: true.', en: 'Docker with --privileged, or a pod with privileged: true.' },
    see: ['docker run --rm --privileged alpine ls /dev'],
  },
  kernel: {
    label: { ru: 'Одно ядро на всю машину', en: 'One kernel for the whole machine' },
    sub: 'Linux 6.18.64-0-virt',
    src: 'Общее ядро',
    what: { ru: 'Все контейнеры машины работают на одном ядре. Пространства имён и контрольные группы — это настройки этого ядра, а не отдельные экземпляры. Поэтому внутри контейнера команда `uname -r` показывает версию ядра хоста, а уязвимость в ядре, найденная из одного контейнера, затрагивает все остальные и сам хост.', en: 'Every container on a machine runs on one kernel. Namespaces and cgroups are settings of that kernel, not separate copies. So `uname -r` inside a container shows the host kernel version, and a kernel vulnerability found from one container affects all the others and the host itself.' },
    who: { ru: 'Ядро загружает загрузчик машины; контейнеры своего ядра не приносят.', en: 'The machine’s boot loader loads it; containers bring no kernel of their own.' },
    see: ['uname -r', 'cat /proc/version'],
  },
  hw: {
    label: { ru: 'Железо: процессоры, память, диски, сетевые карты', en: 'Hardware: CPUs, memory, disks, network cards' },
    what: { ru: 'Железом управляет только ядро. Контейнеры получают к нему доступ через системные вызовы и файлы устройств, которые им передали.', en: 'Only the kernel drives the hardware. Containers reach it through system calls and the device files they were given.' },
    who: { ru: 'Драйверы ядра.', en: 'Kernel drivers.' },
    see: ['lscpu', 'lsblk', 'ip link'],
  },
  'e.web': {
    label: { ru: 'системные вызовы', en: 'system calls' },
    what: { ru: 'Каждое обращение процесса контейнера к ядру — системный вызов. Пространства имён меняют только то, какую копию таблицы ядро покажет в ответ.', en: 'Every request a container process makes of the kernel is a system call. Namespaces only change which copy of a table the kernel answers from.' },
    who: { ru: 'Процессы контейнера.', en: 'The container’s processes.' },
    see: ['strace -c -p <pid>'],
  },
  'e.db': { label: { ru: 'системные вызовы', en: 'system calls' }, cardOf: 'e.web' },
  'e.priv': { label: { ru: 'системные вызовы', en: 'system calls' }, cardOf: 'e.web' },
  'e.hw': {
    label: { ru: 'драйверы', en: 'drivers' },
    what: { ru: 'Ядро работает с железом через драйверы, общие для всех процессов машины.', en: 'The kernel works with the hardware through drivers shared by every process on the machine.' },
    who: { ru: 'Ядро.', en: 'The kernel.' },
    see: ['lsmod'],
  },
  'k.syscalls': {
    label: { ru: 'Системные вызовы', en: 'System calls' },
    sub: { ru: 'одни на всех: больше трёхсот', en: 'the same for all: more than three hundred' },
    src: SHARED_P,
    what: { ru: 'Общим остаётся само ядро со всеми его ошибками: уязвимость в системном вызове одна на все контейнеры.', en: 'The kernel itself stays shared, with all its bugs: a vulnerability in a system call is the same for every container.' },
    who: { ru: 'Ядро.', en: 'The kernel.' },
    see: ['ausyscall --dump | wc -l'],
  },
  'k.sysctl': {
    label: { ru: 'Параметры /proc/sys', en: '/proc/sys parameters' },
    sub: { ru: 'многие общие: kernel.*, vm.*', en: 'many shared: kernel.*, vm.*' },
    src: SHARED_P,
    what: { ru: 'Общими остаются хранилище ключей ядра, часть файлов в `/proc` и `/sys`, по которым видны модель процессора, загрузка памяти и другие сведения о хосте.', en: 'The kernel keyring and part of the files in `/proc` and `/sys` stay shared, and they show the CPU model, memory load and other details of the host.' },
    who: { ru: 'Ядро; runc монтирует /proc/sys только для чтения.', en: 'The kernel; runc mounts /proc/sys read-only.' },
    see: ['sysctl vm.swappiness', 'sysctl net.ipv4.ip_forward'],
  },
  'k.modules': {
    label: { ru: 'Модули ядра', en: 'Kernel modules' },
    sub: { ru: 'одни на машину, загрузка требует CAP_SYS_MODULE', en: 'one set per machine; loading needs CAP_SYS_MODULE' },
    cardOf: 'c.priv',
  },
  'k.clock': {
    label: { ru: 'Часы с датой и временем', en: 'The wall clock' },
    sub: { ru: 'TIME сдвигает только MONOTONIC и BOOTTIME', en: 'TIME shifts only MONOTONIC and BOOTTIME' },
    src: SHARED_P,
    what: { ru: 'Общими остаются часы с текущей датой и временем: процесс с полномочием `CAP_SYS_TIME` меняет время всей машины, потому что пространство имён TIME сдвигает только часы MONOTONIC и BOOTTIME.', en: 'The wall clock stays shared: a process with `CAP_SYS_TIME` changes the time of the whole machine, because the TIME namespace shifts only the MONOTONIC and BOOTTIME clocks.' },
    who: { ru: 'Ядро.', en: 'The kernel.' },
    see: ['date', 'cat /proc/self/timens_offsets'],
  },
  'k.devices': {
    label: { ru: 'Устройства /dev', en: 'Devices in /dev' },
    sub: { ru: 'привилегированный контейнер видит диски хоста', en: 'a privileged container sees the host’s disks' },
    cardOf: 'c.priv',
  },
  'k.keyring': {
    label: { ru: 'Хранилище ключей ядра', en: 'The kernel keyring' },
    sub: { ru: 'keyctl; runc прячет /proc/keys', en: 'keyctl; runc hides /proc/keys' },
    cardOf: 'k.sysctl',
  },
  'k.meminfo': {
    label: '/proc/meminfo, /proc/cpuinfo',
    sub: { ru: 'вся машина, а не лимит контейнера', en: 'the whole machine, not the container’s limit' },
    src: 'text-2.ru.md: Урок 4, host-info',
    what: { ru: 'Пространства имён эти файлы не меняют, и контейнер видит память всей машины, даже если ему выделили её часть. Поэтому старые версии Java и других сред, которые смотрели в `/proc/meminfo`, выбирали размер кучи по памяти машины, а не по лимиту контейнера.', en: 'Namespaces do not change these files, and a container sees the memory of the whole machine even if it was given a part of it. That is why old versions of Java and other runtimes that read `/proc/meminfo` sized their heap by the machine’s memory, not by the container’s limit.' },
    who: { ru: 'Ядро.', en: 'The kernel.' },
    see: ['head -3 /proc/meminfo', 'grep "model name" /proc/cpuinfo | head -1'],
  },
  'k.uname': {
    label: { ru: 'Версия ядра', en: 'Kernel version' },
    sub: { ru: 'uname -r одинаков внутри и снаружи', en: 'uname -r is the same inside and outside' },
    cardOf: 'kernel',
  },
  'k.vuln': {
    label: { ru: 'Ошибки ядра', en: 'Kernel bugs' },
    sub: { ru: 'Dirty Pipe (2022) срабатывала из любого контейнера', en: 'Dirty Pipe (2022) worked from any container' },
    src: 'text-2.ru.md: Урок 4, hook',
    what: { ru: 'В марте 2022 года в ядре Linux нашли уязвимость Dirty Pipe. Она позволяла обычному процессу записать данные в файл, открытый только для чтения, и тем самым, например, вписать себя в `/etc/passwd`. Контейнеры от неё не защищали: процесс в контейнере работает на том же ядре, что и хост, и ошибка ядра срабатывала из любого контейнера.', en: 'In March 2022 the Dirty Pipe vulnerability was found in the Linux kernel. It let an ordinary process write into a file opened read-only and, for example, add itself to `/etc/passwd`. Containers gave no protection: a process in a container runs on the same kernel as the host, and the kernel bug worked from any container.' },
    who: { ru: 'Закрывает обновление ядра хоста, а не образа.', en: 'An update of the host kernel fixes it, not an image update.' },
    see: ['uname -r'],
  },
  vm: {
    label: { ru: 'Виртуальная машина', en: 'A virtual machine' },
    src: 'Общее ядро',
    what: { ru: 'Отсюда разница с виртуальной машиной: у неё своё ядро, и граница проходит по виртуальному железу.', en: 'Hence the difference from a virtual machine: it has its own kernel, and the boundary runs along virtual hardware.' },
    who: { ru: 'Гипервизор по запросу администратора или облака.', en: 'A hypervisor, at the request of an administrator or a cloud.' },
    see: ['virsh list', 'uname -r'],
  },
  'vm.top': { label: { ru: 'Своё ядро гостя', en: 'The guest’s own kernel' }, sub: { ru: 'системные вызовы идут к нему', en: 'system calls go to it' }, cardOf: 'vm' },
  'vm.bottom': { label: { ru: 'Гипервизор KVM', en: 'The KVM hypervisor' }, sub: { ru: 'граница по виртуальному железу', en: 'the boundary is virtual hardware' }, cardOf: 'vm' },
  gvisor: { ...CMP, label: 'gVisor (runsc)' },
  'gvisor.top': { label: { ru: 'Sentry: ядро на Go', en: 'Sentry: a kernel in Go' }, sub: { ru: 'перехватывает системные вызовы', en: 'intercepts system calls' }, cardOf: 'gvisor' },
  'gvisor.bottom': { label: { ru: 'Ядро хоста', en: 'The host kernel' }, sub: { ru: 'получает от Sentry узкий набор вызовов', en: 'gets a narrow set of calls from Sentry' }, cardOf: 'gvisor' },
  kata: { ...CMP, label: 'Kata Containers' },
  'kata.top': { label: { ru: 'Лёгкая ВМ на под', en: 'A light VM per pod' }, sub: { ru: 'своё ядро и kata-agent', en: 'its own kernel and kata-agent' }, cardOf: 'kata' },
  'kata.bottom': { label: { ru: 'Гипервизор на узле', en: 'A hypervisor on the node' }, sub: 'QEMU, Cloud Hypervisor, Firecracker', cardOf: 'kata' },
};
