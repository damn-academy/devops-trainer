// Presenter layer of lesson deep.cni-plugin.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const CNI_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1 },
  idea: {
    minutes: 4,
    note: bi(
      'Аналогия с домом и электриком, который приходит по наряду: квартиру готовит контейнерная среда, а провода тянет плагин, когда его позовут.',
      'The analogy of a building and an electrician who comes on a work order: the container runtime prepares the flat, and the plugin runs the wires when called.',
    ),
  },
  'fig-call': {
    minutes: 1,
    note: bi('На схеме из символов обведите мышью kubelet, containerd и плагин.', 'On the character diagram, circle kubelet, containerd and the plugin with the mouse.'),
  },
  sheet: { minutes: 1 },
  'try-conf': {
    minutes: 3,
    note: bi('Сюда входит загрузка машины урока.', 'This includes booting the lesson machine.'),
    answer: bi(
      'Сети назначен плагин `lab-bridge` с мостом `cni0`, и он раздаёт подам адреса из диапазона `10.244.1.0/24`.',
      'The network is assigned the plugin `lab-bridge` with the bridge `cni0`, and it hands out pod addresses from the range `10.244.1.0/24`.',
    ),
  },
  contract: { minutes: 2 },
  'try-add': {
    minutes: 7,
    note: bi(
      'Самый важный шаг занятия: слушатели сами запускают плагин с командой `ADD`. Дождитесь, пока у всех появится JSON с полем `"ips"`, и спросите группу, откуда плагин узнал подсеть.',
      'The most important step of the session: learners run the plugin with the command `ADD` themselves. Wait until everyone has the JSON with the field `"ips"`, and ask the group where the plugin learned the subnet.',
    ),
    answer: bi(
      'Подсеть плагин узнал из настроек на стандартном вводе. Из переменных окружения он узнаёт только, что делать, с каким пространством имён и где лежат программы плагинов.',
      'The plugin learned the subnet from the configuration on standard input. From the environment variables it learns only what to do, with which namespace and where the plugin programs lie.',
    ),
  },
  ipam: { minutes: 2 },
  'try-ipam': {
    minutes: 5,
    note: bi('Спросите группу, почему адрес `pod-b` оканчивается на `.3`.', 'Ask the group why the address of `pod-b` ends in `.3`.'),
    answer: bi(
      'Адрес `.1` занял мост, а `.2` записан в каталоге адресов за `pod-a`, поэтому `pod-b` получил `.3`.',
      'The bridge took `.1`, and `.2` is recorded in the address directory for `pod-a`, so `pod-b` got `.3`.',
    ),
  },
  'quiz-who': {
    minutes: 3,
    answer: bi(
      'Пространство имён пода создаёт контейнерная среда, например containerd. Порядок: kubelet просит песочницу, containerd создаёт пустое пространство имён, читает настройки из `/etc/cni/net.d`, запускает плагин с `ADD`, плагин создаёт veth, выдаёт адрес и маршрут, kubelet записывает `status.podIP`.',
      'The container runtime, such as containerd, creates the pod’s namespace. The order: kubelet asks for a sandbox, containerd creates an empty namespace, reads the configuration in `/etc/cni/net.d`, runs the plugin with `ADD`, the plugin creates the veth, hands out the address and the route, and kubelet writes `status.podIP`.',
    ),
  },
  del: { minutes: 1 },
  'try-del': { minutes: 4 },
  'quiz-leak': {
    minutes: 3,
    answer: bi(
      'Записи в каталоге адресов остались от подов, которые исчезли без вызова `DEL`.',
      'The entries in the address directory were left by pods that vanished without a call to `DEL`.',
    ),
    skip: bi('Вопрос можно пропустить, если не хватает времени.', 'The question can be skipped when short of time.'),
  },
  summary: { minutes: 3 },
};
