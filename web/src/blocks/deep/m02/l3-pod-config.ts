// Lesson 3 «Настройки и общие файлы пода: ConfigMap, Secret и emptyDir»
// (module-02/text-2.ru.md, Урок 3). Portions: ConfigMap as variables and
// files, the ..data link, Secret with the configmap, envfile and secret steps;
// emptyDir with the shared step; the structural diagram deep.d.pod-config.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { CONFIG_LAB } from './tasks-pod-config';
import { M, src } from './sources';
import { look, mcq, options, quiz, step, text } from './shared';

export const POD_CONFIG_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m02-config-env',
    bi(
      'В ConfigMap поменяли значение `LOG_LEVEL`. Контейнер получает его и переменной окружения, и файлом в томе. Что увидит работающий процесс без перезапуска?',
      'The value of `LOG_LEVEL` in a ConfigMap was changed. The container gets it both as an environment variable and as a file in a volume. What will the running process see without a restart?',
    ),
    options(
      bi('Новое значение в файле примерно через минуту, а переменная останется старой.', 'The new value in the file in about a minute, while the variable stays old.'),
      [
        bi('Новое значение и там, и там.', 'The new value in both places.'),
        bi('Переменные окружения процесс получает один раз при запуске, и kubelet не может поменять их у работающего процесса.', 'A process gets its environment variables once, at start, and the kubelet cannot change them in a running process.'),
      ],
      [
        bi('Старое значение и там, и там, пока под не пересоздадут.', 'The old value in both places until the pod is recreated.'),
        bi('Файлы тома ConfigMap kubelet обновляет на месте.', 'The kubelet updates the files of a ConfigMap volume in place.'),
      ],
    ),
    ['deep.configmap'],
  ),
  mcq(
    'deep.q.m02-config-base64',
    bi('Что даёт кодирование base64 в объекте Secret?', 'What does base64 encoding give in a Secret object?'),
    options(
      bi('Хранит двоичные данные в YAML, но не защищает их.', 'It lets YAML hold binary data, but protects nothing.'),
      [
        bi('Шифрует пароль так, что прочитать его может только kubelet.', 'It encrypts the password so that only the kubelet can read it.'),
        bi('Base64 — кодировка, а не шифр: `base64 -d` возвращает исходный текст без всякого ключа.', 'Base64 is an encoding, not a cipher: `base64 -d` returns the original text without any key.'),
      ],
    ),
    ['deep.secret'],
  ),
  mcq(
    'deep.q.m02-config-emptydir',
    bi(
      'Контейнер приложения упал и был перезапущен. Что стало с файлами, которые он записал в том emptyDir?',
      'The application container crashed and was restarted. What happened to the files it had written into an emptyDir volume?',
    ),
    options(
      bi('Остались: том существует, пока существует под.', 'Still there: the volume exists for as long as the pod does.'),
      [
        bi('Пропали: перезапуск создаёт контейнер с пустыми каталогами.', 'They are gone: a restart creates the container with empty directories.'),
        bi('Пропадает верхний слой корня контейнера, а том emptyDir принадлежит поду.', 'What disappears is the top layer of the container’s root, while an emptyDir volume belongs to the pod.'),
      ],
    ),
    ['deep.emptydir'],
  ),
];

export const podConfig: Lesson = {
  id: 'deep.pod-config',
  block: 'deep',
  title: bi('Настройки и общие файлы пода: ConfigMap, Secret и emptyDir', 'Pod settings and shared files: ConfigMap, Secret and emptyDir'),
  summary: bi(
    'Настройки хранят в объектах ConfigMap, а пароли и ключи — в объектах Secret, и kubelet отдаёт их контейнеру переменными окружения или файлами тома. Переменные процесс получает один раз при запуске, а файлы kubelet обновляет на месте, подменяя ссылку `..data`.',
    'Settings are kept in ConfigMap objects, and passwords and keys in Secret objects, and the kubelet hands them to a container as environment variables or as volume files. A process gets its variables once, at start, while the kubelet updates the files in place by swapping the `..data` link.',
  ),
  introduces: [],
  uses: ['deep.pod', 'deep.kubelet', 'deep.volume', 'deep.mount', 'deep.cgroup', 'deep.pod-spec', 'deep.container-state', 'deep.events', 'deep.sandbox'],
  tier: 'core',
  minutes: 40,
  sources: src([M.configMap, M.secret, M.volumes], [M.ruConfigMap, M.ruSecret, M.volumes]),
  sections: [
    text(
      'hook',
      'Одна и та же сборка приложения работает на тестовом стенде и на рабочих серверах, но ходит в разные базы данных, пишет журнал с разной подробностью и предъявляет разные пароли. Зашивать всё это в образ нельзя: тогда на каждое окружение нужна своя сборка, а пароль окажется в реестре образов у всех, кто может скачать образ. Kubernetes хранит настройки отдельно от образа и отдаёт их контейнеру при запуске, а kubelet раскладывает их по контейнерам в виде переменных и файлов. В этом уроке вы увидите, как это устроено, и заодно разберёте общий каталог, через который контейнеры одного пода обмениваются файлами.',
      'The same build of an application runs on the test environment and on the production servers, but it talks to different databases, logs with different levels of detail and presents different passwords. All this cannot be baked into the image: then every environment would need its own build, and the password would end up in the image registry for everyone who can pull the image. Kubernetes keeps settings apart from the image and hands them to the container at start, and the kubelet lays them out in the containers as variables and files. In this lesson you will see how this works, and along the way look at the shared directory through which the containers of one pod exchange files.',
      'hook',
    ),
    text(
      'idea',
      'Образ контейнера похож на типовую коробку с прибором, которую завод выпускает одинаковой для всех покупателей. Настройки для конкретного места — язык меню, сеть, к которой подключаться, пароль — кладут не внутрь коробки, а в конверт, который прикрепляют к ней при доставке. Kubernetes устроен так же: образ один на все окружения, а настройки хранятся в API отдельными объектами, и kubelet при запуске контейнера вкладывает их внутрь переменными окружения или файлами. Поэтому одна проверенная сборка работает и на тестовом стенде, и на рабочих серверах, а пароль не попадает в реестр образов. А если конверт заменили, новые бумаги kubelet подкладывает в коробку, но то, что прибор уже прочитал при включении, он не перечитывает.',
      'A container image is like a standard boxed device that the factory makes the same for every buyer. The settings for a particular place — the menu language, the network to connect to, the password — are not put inside the box but into an envelope attached to it on delivery. Kubernetes works the same way: there is one image for all environments, the settings are kept in the API as separate objects, and when the kubelet starts a container it puts them inside as environment variables or files. That is why one tested build runs both on the test environment and on the production servers, and the password never gets into the image registry. And if the envelope is replaced, the kubelet slips the new papers into the box, but what the device already read when it was switched on, it does not reread.',
      'hook',
    ),
    text(
      'configmap',
      'Настройки хранятся в API отдельным объектом [[deep.configmap|ConfigMap]]: это набор пар «ключ — значение», где значением может быть строка или содержимое целого файла. Создать его можно манифестом или командой:\n\n```\nkubectl create configmap web-config --from-literal=LOG_LEVEL=debug --from-file=app.conf\n```\n\nОписание пода ссылается на ConfigMap двумя способами. Первый способ — переменные окружения: поле `env` с `valueFrom.configMapKeyRef` берёт значение одного ключа, а поле `envFrom` превращает в переменные все ключи сразу. Второй способ — файлы: ConfigMap подключается к поду томом, и каждый ключ становится файлом в каталоге, куда том смонтирован.\n\n```yaml\nspec:\n  containers:\n  - name: web\n    image: busybox:1.37\n    env:\n    - name: LOG_LEVEL\n      valueFrom:\n        configMapKeyRef: {name: web-config, key: LOG_LEVEL}\n    volumeMounts:\n    - name: config\n      mountPath: /etc/web\n  volumes:\n  - name: config\n    configMap:\n      name: web-config\n```\n\nРазница между способами важна, когда настройку меняют. Переменные окружения kubelet записывает в `config.json` контейнера при его создании, и процесс получает их один раз при запуске, поэтому новое значение доходит до контейнера только после перезапуска. Файлы kubelet время от времени сверяет с API и обновляет на месте, обычно в пределах минуты, так что приложение, которое перечитывает свой файл, увидит новое значение без перезапуска.',
      'Settings are kept in the API as a separate object, a [[deep.configmap|ConfigMap]]: a set of key–value pairs where a value can be a string or the contents of a whole file. You can create one with a manifest or with a command:\n\n```\nkubectl create configmap web-config --from-literal=LOG_LEVEL=debug --from-file=app.conf\n```\n\nThe pod spec refers to a ConfigMap in two ways. The first is environment variables: the `env` field with `valueFrom.configMapKeyRef` takes the value of one key, and the `envFrom` field turns all the keys into variables at once. The second is files: the ConfigMap is attached to the pod as a volume, and every key becomes a file in the directory where the volume is mounted.\n\n```yaml\nspec:\n  containers:\n  - name: web\n    image: busybox:1.37\n    env:\n    - name: LOG_LEVEL\n      valueFrom:\n        configMapKeyRef: {name: web-config, key: LOG_LEVEL}\n    volumeMounts:\n    - name: config\n      mountPath: /etc/web\n  volumes:\n  - name: config\n    configMap:\n      name: web-config\n```\n\nThe difference between the two ways matters when a setting changes. The kubelet writes environment variables into the container’s `config.json` when it creates the container, and the process gets them once, at start, so a new value reaches the container only after a restart. The files the kubelet checks against the API from time to time and updates in place, usually within a minute, so an application that rereads its file will see the new value without a restart.',
    ),
    text(
      'files',
      'Kubelet кладёт файлы тома в каталог пода на узле, `/var/lib/kubelet/pods/<идентификатор>/volumes/kubernetes.io~configmap/<том>/`, и монтирует этот каталог в контейнер так же, как вы монтировали том в первом модуле. Файлы он обновляет так, чтобы приложение никогда не прочитало половину старого файла и половину нового. Каждая версия кладётся в отдельный скрытый каталог с отметкой времени, на текущую версию указывает символическая ссылка `..data`, а файлы ключей — это ссылки через `..data`. Чтобы обновить содержимое, kubelet создаёт новый скрытый каталог и одним вызовом подменяет ссылку `..data`. Поэтому `ls -la` в смонтированном каталоге показывает не файлы, а ссылки.\n\nЕсли смонтировать один ключ через `subPath` прямо поверх существующего файла образа, этот механизм не работает: монтируется сам файл, и обновления до контейнера не доходят.',
      'The kubelet puts the volume’s files into the pod’s directory on the node, `/var/lib/kubelet/pods/<id>/volumes/kubernetes.io~configmap/<volume>/`, and mounts that directory into the container the same way you mounted a volume in module 1. It updates the files so that the application never reads half of the old file and half of the new one. Each version goes into a separate hidden directory with a timestamp, the symbolic link `..data` points to the current version, and the key files are links through `..data`. To update the contents, the kubelet creates a new hidden directory and swaps the `..data` link in a single call. That is why `ls -la` in the mounted directory shows links, not files.\n\nIf you mount a single key with `subPath` right over an existing file of the image, this mechanism does not work: the file itself is mounted, and updates never reach the container.',
    ),
    text(
      'secret',
      'Пароли, ключи и сертификаты хранят в объекте [[deep.secret|Secret]]. Устроен он так же, как ConfigMap, и подключается к контейнеру теми же двумя способами: `secretKeyRef` для переменной и том `secret` для файлов. Отличий три. Значения в манифесте Secret записаны в кодировке base64, и это не шифрование: команда `base64 -d` возвращает исходный текст. Файлы Secret kubelet кладёт не на диск узла, а в tmpfs, то есть в память, и они исчезают вместе с подом. Наконец, к объектам Secret в кластере обычно дают доступ меньшему числу людей и программ, а API-сервер можно настроить так, чтобы он шифровал их при записи в etcd; об этом пойдёт речь в седьмом модуле.\n\nЕсли ConfigMap или Secret, которого нет, нужен для переменной, kubelet не создаёт контейнер и оставляет его в состоянии `Waiting` с причиной `CreateContainerConfigError`, а в событиях пишет, какого объекта или ключа не хватает. Если он нужен для тома, под стоит в `ContainerCreating`, а в событиях повторяется `FailedMount` с текстом `configmap "…" not found`. В обоих случаях kubelet сам доведёт дело до конца, когда объект появится, но том он перепроверяет с растущей паузой, до двух минут.',
      'Passwords, keys and certificates are kept in a [[deep.secret|Secret]] object. It is built like a ConfigMap and is attached to a container in the same two ways: `secretKeyRef` for a variable and a `secret` volume for files. There are three differences. The values in a Secret manifest are written in base64, and that is not encryption: `base64 -d` returns the original text. The kubelet puts the files of a Secret not on the node’s disk but into a tmpfs, that is, into memory, and they disappear together with the pod. Finally, access to Secret objects in a cluster is usually given to fewer people and programs, and the API server can be configured to encrypt them when writing to etcd; module 7 covers this.\n\nIf a missing ConfigMap or Secret is needed for a variable, the kubelet does not create the container and leaves it in the `Waiting` state with the reason `CreateContainerConfigError`, and the events say which object or key is missing. If it is needed for a volume, the pod stays in `ContainerCreating`, and the events repeat `FailedMount` with the text `configmap "…" not found`. In both cases the kubelet finishes the job by itself once the object appears, but it rechecks a volume with a growing pause, up to two minutes.',
    ),
    step('try-config', CONFIG_LAB, ['configmap', 'envfile', 'secret']),
    ...look(
      'deep.d.pod-config',
      bi(
        'Схема ниже показывает, откуда берутся файлы и переменные в контейнере. Наверху объекты в API: ConfigMap и Secret. Посередине kubelet, который их читает и раскладывает по каталогам пода на узле. Внизу два контейнера пода со своими корнями, в которые смонтированы тома. Щёлкните по любому каталогу или стрелке, чтобы увидеть, где это лежит на узле и какой командой туда заглянуть.',
        'The diagram below shows where the files and variables in a container come from. At the top are the objects in the API: a ConfigMap and a Secret. In the middle is the kubelet, which reads them and lays them out in the pod’s directories on the node. At the bottom are the pod’s two containers with their own roots, into which the volumes are mounted. Click any directory or arrow to see where it lives on the node and which command lets you look there.',
      ),
      bi(
        'Переключатель „Изменили ConfigMap“ показывает, что происходит после правки объекта в API: файл в контейнере меняется, а переменная окружения остаётся прежней. Щелчок по любому элементу открывает карточку: что это, кто его создаёт и какой командой его увидеть на настоящем узле.',
        'The “ConfigMap changed” switch shows what happens after the object is edited in the API: the file in the container changes, while the environment variable stays the same. Clicking any element opens a card: what it is, who creates it and which command shows it on a real node.',
      ),
    ),
    quiz('quiz-config', 'deep.q.m02-config-env', 'deep.q.m02-config-base64'),
    text(
      'emptydir',
      'Контейнеры одного пода часто работают с общими файлами: один пишет журнал, другой отправляет его дальше, один скачивает страницы сайта, другой отдаёт их. Корень у каждого контейнера свой, поэтому для обмена нужен том, подключённый в оба контейнера. Самый простой такой том — [[deep.emptydir|emptyDir]]: пустой каталог, который kubelet создаёт в каталоге пода на узле, когда под запускается, и удаляет, когда под удаляют. Перезапуск контейнера каталог не трогает, поэтому данные в нём переживают падение приложения, но не переживают удаление пода.\n\n```yaml\n  volumes:\n  - name: shared\n    emptyDir: {}\n```\n\nПо умолчанию emptyDir лежит на диске узла в `/var/lib/kubelet/pods/<идентификатор>/volumes/kubernetes.io~empty-dir/`. С настройкой `medium: Memory` kubelet создаёт его в tmpfs, и тогда записанное в него засчитывается в память контейнера, а значит, и в её лимит из первого модуля. Поле `sizeLimit` ограничивает размер тома: если контейнеры запишут больше, kubelet выселит под с узла.',
      'The containers of one pod often work with shared files: one writes a log and another ships it on, one downloads the pages of a site and another serves them. Each container has its own root, so the exchange needs a volume mounted into both containers. The simplest such volume is an [[deep.emptydir|emptyDir]]: an empty directory that the kubelet creates in the pod’s directory on the node when the pod starts and deletes when the pod is deleted. A container restart leaves the directory alone, so the data in it survives a crash of the application but does not survive the deletion of the pod.\n\n```yaml\n  volumes:\n  - name: shared\n    emptyDir: {}\n```\n\nBy default an emptyDir is kept on the node’s disk in `/var/lib/kubelet/pods/<id>/volumes/kubernetes.io~empty-dir/`. With `medium: Memory` the kubelet creates it in a tmpfs, and then whatever is written into it counts towards the container’s memory, and so towards its limit from module 1. The `sizeLimit` field limits the size of the volume: if the containers write more, the kubelet evicts the pod from the node.',
    ),
    step('try-emptydir', CONFIG_LAB, ['shared']),
    quiz('quiz-emptydir', 'deep.q.m02-config-emptydir'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Настройки хранят в объектах ConfigMap, а пароли и ключи — в объектах Secret, и kubelet отдаёт их контейнеру переменными окружения или файлами тома. Переменные процесс получает один раз при запуске, а файлы kubelet обновляет на месте, подменяя ссылку `..data`. Значения Secret закодированы base64, но не зашифрованы, а файлы Secret лежат в памяти узла. Если нужного объекта нет, контейнер ждёт с причиной `CreateContainerConfigError`, когда объект нужен для переменной, а под стоит в `ContainerCreating` с событием `FailedMount`, когда объект нужен для тома. Том emptyDir — общий каталог контейнеров пода, который переживает перезапуск контейнера, но не удаление пода.',
        'Settings are kept in ConfigMap objects, and passwords and keys in Secret objects, and the kubelet hands them to a container as environment variables or as volume files. A process gets its variables once, at start, while the kubelet updates the files in place by swapping the `..data` link. Secret values are encoded in base64 but not encrypted, and the files of a Secret live in the node’s memory. If a needed object is missing, the container waits with the reason `CreateContainerConfigError` when the object is needed for a variable, and the pod stays in `ContainerCreating` with a `FailedMount` event when it is needed for a volume. An emptyDir volume is a directory shared by the containers of a pod; it survives a container restart but not the deletion of the pod.',
      ),
    },
  ],
};
