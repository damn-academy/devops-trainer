// Tasks of the lesson «Сеть пода на узле: модель Kubernetes и плагин CNI»
// (deep.cni-plugin · try). One lab-deep machine is the node: the CNI plugin
// `lab-bridge` and the node's configuration are in place, and the learner
// plays the container runtime: makes the pod's network namespace and calls
// the plugin with ADD and DEL, then looks at what the plugin did.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { anyOut, deepLab, hostMachine, ok, tag, type DeepGoal } from '../lab';
import { cniCall, CNI_SETUP, CONF_PATH } from './cni';

const STATE = [
  `echo "@netns $(ip netns list 2>/dev/null | cut -d' ' -f1 | tr '\\n' ' ')"`,
  `echo "@br $(ip -o -4 addr show dev cni0 2>/dev/null)"`,
  `echo "@a $(ip -n pod-a -o -4 addr show dev eth0 2>/dev/null)"`,
  `echo "@b $(ip -n pod-b -o -4 addr show dev eth0 2>/dev/null)"`,
  `echo "@ports $(bridge link 2>/dev/null | grep -c 'master cni0')"`,
  `echo "@store $(for f in /var/lib/cni/networks/lab/*; do [ -f "$f" ] && echo "\${f##*/}=$(cat "$f")"; done | tr '\\n' ' ')"`,
].join('\n');

const s = (f: Facts, t: string) => tag(f, 'cni', t);
const netns = (f: Facts, n: string) => new RegExp(`(^|\\s)${n}(\\s|$)`).test(s(f, 'netns'));
const podAddr = (f: Facts, t: 'a' | 'b') => /inet (10\.244\.1\.\d+)\/24/.exec(s(f, t))?.[1] ?? '';
const stored = (f: Facts, pod: string) => new RegExp(`10\\.244\\.1\\.\\d+=${pod}(\\s|$)`).test(s(f, 'store'));

export const CNI_TASKS: DeepGoal[] = [
  {
    id: 'conf',
    prompt: bi(
      `Прочитайте настройки сети узла в файле \`${CONF_PATH}\`: какой плагин назначен этой сети и какой диапазон адресов подов он раздаёт?`,
      `Read the node’s network settings in \`${CONF_PATH}\`: which plugin is assigned to this network, and which range of pod addresses does it hand out?`,
    ),
    term: true,
    check: { when: (f) => anyOut(f, /"type": "lab-bridge"/) && anyOut(f, /"subnet": "10\.244\.1\.0\/24"/) },
    chips: `cat ${CONF_PATH}`,
    explain: bi(
      'Плагин называется `lab-bridge`, и контейнерная среда найдёт его по этому имени в каталоге `/opt/cni/bin`. Подам этого узла он раздаёт адреса из `10.244.1.0/24`, а шлюзом им служит `10.244.1.1`, адрес моста `cni0`.',
      'The plugin is called `lab-bridge`, and the runtime finds it by that name in `/opt/cni/bin`. It hands this node’s pods addresses from `10.244.1.0/24`, and their gateway is `10.244.1.1`, the address of the bridge `cni0`.',
    ),
  },
  {
    id: 'sandbox',
    prompt: bi(
      'Подготовьте «квартиру» для пода так, как это делает containerd: создайте пустое сетевое пространство имён `pod-a`.',
      'Prepare the pod’s “flat” the way containerd does: create an empty network namespace `pod-a`.',
    ),
    reads: ['cni'],
    check: { when: (f) => netns(f, 'pod-a') },
    chips: 'ip netns add pod-a',
    explain: bi(
      'В новом пространстве имён есть только выключенный интерфейс `lo`: квартира готова, но проводов в ней нет. Containerd создаёт её до вызова плагина и передаёт плагину путь к ней, `/run/netns/pod-a`.',
      'The new namespace has only the interface `lo`, and it is down: the flat is ready, but there are no wires in it. Containerd creates it before calling the plugin and passes the plugin its path, `/run/netns/pod-a`.',
    ),
  },
  {
    id: 'add',
    prompt: bi(
      'Вызовите плагин так, как его вызывает контейнерная среда при создании пода: с командой `ADD`, именем `pod-a`, путём к его пространству имён и именем интерфейса `eth0`, а настройки сети подайте на стандартный ввод. Плагин напечатает, какой адрес выдал поду.',
      'Call the plugin the way the runtime calls it when a pod is created: with the command `ADD`, the name `pod-a`, the path to its namespace and the interface name `eth0`, and feed the network settings on standard input. The plugin prints which address it gave the pod.',
    ),
    reads: ['cni'],
    term: true,
    check: {
      when: (f) => !!podAddr(f, 'a') && /10\.244\.1\.1\/24/.test(s(f, 'br')) && anyOut(f, /"ips"/),
      fail: [
        { if: (f) => !netns(f, 'pod-a'), say: bi('Пространства имён `pod-a` нет, а плагину нужен путь к нему: сначала `ip netns add pod-a`.', 'There is no namespace `pod-a`, and the plugin needs the path to it: first `ip netns add pod-a`.') },
        { if: (f) => !!podAddr(f, 'a') && !anyOut(f, /"ips"/), say: bi('Адрес у пода есть. Вызовите плагин в этом терминале, чтобы увидеть его ответ в формате JSON.', 'The pod has an address. Call the plugin in this terminal to see its JSON answer.') },
      ],
    },
    chips: cniCall('ADD', 'pod-a'),
    hints: { H2: bi(`\`${cniCall('ADD', 'pod-a')}\``, `\`${cniCall('ADD', 'pod-a')}\``) },
    explain: bi(
      'В ответе плагина три части: интерфейсы, которые он создал (конец пары veth на узле и `eth0` в поде), выданный адрес со шлюзом и маршрут по умолчанию. Этот ответ containerd передаёт kubelet, а kubelet записывает адрес в `status.podIP` пода.',
      'The plugin’s answer has three parts: the interfaces it created (the veth end on the node and `eth0` in the pod), the address it gave with its gateway, and the default route. containerd passes this answer to kubelet, and kubelet writes the address into the pod’s `status.podIP`.',
    ),
  },
  {
    id: 'ipam',
    prompt: bi(
      'Найдите, где плагин записал, что адрес пода `pod-a` занят: загляните в каталог `/var/lib/cni/networks/lab` и в файл внутри него.',
      'Find where the plugin recorded that the address of `pod-a` is taken: look into the directory `/var/lib/cni/networks/lab` and the file inside it.',
    ),
    term: true,
    check: { when: (f) => anyOut(f, /(^|\s)10\.244\.1\.\d+(\s|$)/) && anyOut(f, /^pod-a\s*$/m) },
    chips: 'ls /var/lib/cni/networks/lab; cat /var/lib/cni/networks/lab/*',
    explain: bi(
      'Имя файла — это выданный адрес, а внутри записано, какому поду он принадлежит. Настоящий модуль `host-local` хранит адреса так же, но раздаёт их по кругу, начиная после последнего выданного, а плагин урока берёт первый адрес, для которого файла ещё нет.',
      'The file’s name is the address given out, and inside it says which pod it belongs to. The real module `host-local` keeps addresses the same way but hands them out in a circle, starting after the last one given, while the lesson’s plugin takes the first address that has no file yet.',
    ),
  },
  {
    id: 'second',
    prompt: bi(
      'Запустите второй под `pod-b` тем же способом и проверьте, что ping из `pod-a` до него доходит по адресу, который выдал плагин.',
      'Start a second pod `pod-b` the same way and check that `pod-a` can ping it at the address the plugin gave.',
    ),
    reads: ['cni', 'ab'],
    check: {
      when: (f) => !!podAddr(f, 'b') && ok(f, 'ab'),
      fail: [{ if: (f) => !podAddr(f, 'b'), say: bi('У пода `pod-b` пока нет адреса: создайте его пространство имён и вызовите плагин с `CNI_CONTAINERID=pod-b`.', 'Pod `pod-b` has no address yet: create its namespace and call the plugin with `CNI_CONTAINERID=pod-b`.') }],
    },
    hints: { H2: bi(`\`ip netns add pod-b && ${cniCall('ADD', 'pod-b')}\``, `\`ip netns add pod-b && ${cniCall('ADD', 'pod-b')}\``) },
    explain: bi(
      'Под `pod-b` получил адрес `.3`: адрес `.1` занимает мост, а `.2` записан в каталоге за `pod-a`. Оба пода подключены к одному мосту `cni0`, поэтому ping идёт между ними напрямую, без маршрутов.',
      'Pod `pod-b` got the address `.3`: the bridge holds `.1`, and `.2` is recorded in the directory for `pod-a`. Both pods are attached to the same bridge `cni0`, so the ping goes between them directly, without routes.',
    ),
  },
  {
    id: 'del',
    prompt: bi(
      'Удалите под `pod-b` так, как это делает контейнерная среда: вызовите плагин с командой `DEL`. Проверьте, что адрес пода освободился, а конец пары veth на узле исчез.',
      'Delete pod `pod-b` the way the runtime does: call the plugin with the command `DEL`. Check that the pod’s address is free again and the veth end on the node is gone.',
    ),
    reads: ['cni'],
    check: {
      when: (f) => !podAddr(f, 'b') && !stored(f, 'pod-b') && stored(f, 'pod-a') && s(f, 'ports') === '1',
      fail: [{ if: (f) => !netns(f, 'pod-b'), say: bi('Пространство имён `pod-b` удалять не нужно: это работа containerd, а не плагина. Создайте его заново и повторите `ADD` и `DEL`.', 'There is no need to delete the namespace `pod-b`: that is containerd’s job, not the plugin’s. Create it again and repeat `ADD` and `DEL`.') }],
    },
    hints: { H2: bi(`\`${cniCall('DEL', 'pod-b')}\``, `\`${cniCall('DEL', 'pod-b')}\``) },
    explain: bi(
      'Плагин удалил свой конец пары veth, и вместе с ним исчез `eth0` в поде, потому что пара veth не существует без одного из концов. Файл с адресом тоже удалён. Само пространство имён осталось: его создавала и удалит контейнерная среда.',
      'The plugin deleted its end of the veth pair, and `eth0` in the pod went with it, because a pair does not live without one of its ends. The address file is removed too. The namespace itself is still there: the runtime created it and will delete it.',
    ),
  },
];

export const CNI_PROBES = [
  { id: 'cni', on: 'host', cmd: STATE },
  { id: 'ab', on: 'host', cmd: `b=$(ip -n pod-b -o -4 addr show dev eth0 2>/dev/null | sed -n 's/.*inet \\([0-9.]*\\)\\/.*/\\1/p'); [ -n "$b" ] && ip netns exec pod-a ping -c1 -W2 $b` },
];

export const CNI_LAB = deepLab({
  id: 'm05-cni',
  machines: [hostMachine(bi('узел кластера', 'a cluster node'), CNI_SETUP)],
  probes: CNI_PROBES,
  tasks: CNI_TASKS,
});

