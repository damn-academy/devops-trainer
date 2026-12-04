// Presenter layer of lesson deep.pod-config.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const POD_CONFIG_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: {
    minutes: 2,
    note: bi(
      'Аналогия с конвертом ломается там, где начинается главная мысль урока. Конверт, вложенный в коробку, сам не меняется, а файл из ConfigMap kubelet подменяет на месте, пока контейнер работает. Не меняется только то, что процесс прочитал при запуске, то есть переменные окружения.',
      'The envelope analogy breaks right where the main idea of the lesson begins. An envelope put into the box does not change by itself, while the kubelet swaps a file from a ConfigMap in place while the container runs. Only what the process read at start, that is, the environment variables, stays the same.',
    ),
  },
  configmap: {
    minutes: 3,
    note: bi(
      'Частый вопрос: «Можно ли поменять ConfigMap без перезапуска приложения?» Можно, если приложение читает настройку из файла тома и перечитывает его: kubelet обновит файл в пределах минуты. Если настройка пришла переменной окружения, под придётся создать заново.',
      'A frequent question: “Can a ConfigMap be changed without restarting the application?” Yes, if the application reads the setting from a volume file and rereads it: the kubelet updates the file within a minute. If the setting came as an environment variable, the pod has to be created again.',
    ),
  },
  files: { minutes: 2 },
  secret: { minutes: 3 },
  'try-config': {
    minutes: 12,
    note: bi('Файл в поде обновляется до минуты после правки ConfigMap: пока ждёте, обсудите, почему переменная окружения не изменится. Команду `kubectl patch` из задания проще набрать, чем работать в редакторе `kubectl edit`.', 'The file in the pod is updated up to a minute after the ConfigMap is edited: while you wait, discuss why the environment variable will not change. The `kubectl patch` command from the task is easier to type than working in the `kubectl edit` editor.'),
    answer: bi(
      'Переменная осталась `debug`, а файл стал `info`. Файл `LOG_LEVEL` в каталоге — ссылка на `..data/LOG_LEVEL`. В API пароль хранится как `aHVudGVyMg==`, а `/run/creds` смонтирован как tmpfs.',
      'The variable stayed `debug`, and the file became `info`. The file `LOG_LEVEL` in the directory is a link to `..data/LOG_LEVEL`. In the API the password is stored as `aHVudGVyMg==`, and `/run/creds` is mounted as tmpfs.',
    ),
  },
  'look-intro': { minutes: 1 },
  look: {
    minutes: 3,
    note: bi('Включите переключатель «Изменили ConfigMap» и покажите на схеме то, что группа только что видела на узле: файл поменялся, а переменная осталась прежней.', 'Turn on the “ConfigMap changed” switch and show on the diagram what the group has just seen on the node: the file changed, while the variable stayed the same.'),
    skip: bi('Если времени мало, схему можно оставить на самостоятельный разбор.', 'If time is short, the diagram can be left for self-study.'),
  },
  'quiz-config': {
    minutes: 2,
    answer: bi('Новое значение появится в файле примерно через минуту, а переменная останется старой. Base64 позволяет хранить двоичные данные в YAML, но не защищает их.', 'The new value shows up in the file in about a minute, while the variable stays old. Base64 lets YAML hold binary data, but does not protect it.'),
  },
  emptydir: { minutes: 3 },
  'try-emptydir': { minutes: 5, answer: bi('В журнале контейнера `reader` видны строки с временем, которые пишет `writer`.', 'The `reader` container’s log shows the lines with the time that `writer` writes.') },
  'quiz-emptydir': { minutes: 1, answer: bi('Файлы остались, потому что том существует, пока существует под.', 'The files stayed, because the volume exists for as long as the pod does.') },
  summary: { minutes: 1 },
};
