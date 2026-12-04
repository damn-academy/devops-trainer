// Presenter layer of lesson deep.pod-config.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const POD_CONFIG_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: { minutes: 1 },
  configmap: { minutes: 3 },
  files: { minutes: 2 },
  secret: { minutes: 3 },
  'try-config': {
    minutes: 12,
    note: bi('Файл в поде обновляется до минуты после правки ConfigMap: пока ждёте, обсудите, почему переменная окружения не изменится.', 'The file in the pod is updated up to a minute after the ConfigMap is edited: while you wait, discuss why the environment variable will not change.'),
    answer: bi(
      'Переменная осталась `debug`, а файл стал `info`. Файл `LOG_LEVEL` в каталоге — ссылка на `..data/LOG_LEVEL`. В API пароль хранится как `aHVudGVyMg==`, а `/run/creds` смонтирован как tmpfs.',
      'The variable stayed `debug`, and the file became `info`. The file `LOG_LEVEL` in the directory is a link to `..data/LOG_LEVEL`. In the API the password is stored as `aHVudGVyMg==`, and `/run/creds` is mounted as tmpfs.',
    ),
  },
  'quiz-config': {
    minutes: 2,
    answer: bi('Новое значение появится в файле примерно через минуту, а переменная останется старой. Base64 позволяет хранить двоичные данные в YAML, но не защищает их.', 'The new value shows up in the file in about a minute, while the variable stays old. Base64 lets binary data live in YAML but does not protect it.'),
  },
  emptydir: { minutes: 3 },
  'try-emptydir': { minutes: 5, answer: bi('В журнале контейнера `reader` видны строки с временем, которые пишет `writer`.', 'The `reader` container’s log shows the lines with the time that `writer` writes.') },
  'quiz-emptydir': { minutes: 1, answer: bi('Файлы остались, потому что том существует, пока существует под.', 'The files stayed, because the volume exists for as long as the pod does.') },
  summary: { minutes: 1 },
};
