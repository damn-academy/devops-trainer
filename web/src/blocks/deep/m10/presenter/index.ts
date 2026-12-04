// The presenter layer of module 10, kept beside the lessons: per lesson, per
// section id, the minutes, what the presenter shows, the expected answer and
// what to drop when short of time; per lesson and for the module, what to
// prepare. The module index puts it onto the lessons.

import { bi, type Bi } from '../../../../core/i18n';
import type { LessonId, PresenterNote } from '../../../../core/types';

type Notes = Record<string, PresenterNote>;
const m = (minutes: number, extra: Omit<PresenterNote, 'minutes'> = {}): PresenterNote => ({ minutes, ...extra });

const BOOT = bi('Сюда входит загрузка машины урока с реестром и cosign, около полутора минут.', 'This includes booting the lesson machine with the registry and cosign, about a minute and a half.');

const IMAGE: Notes = {
  hook: m(2),
  warehouse: m(2, { note: bi('Нарисуйте на доске склад: коробки с отпечатками, опись над ними, бирку на описи. К этой картинке модуль возвращается в каждом уроке, поэтому оставьте её на доске до конца занятия.', 'Draw the warehouse on the board: boxes with fingerprints, the packing list above them, a label on the list. The module comes back to this picture in every lesson, so leave it on the board until the end of the session.') }),
  manifest: m(3),
  'try-walk': m(5, { note: BOOT, answer: bi('`index.json` указывает на манифест по дайджесту, а файл манифеста лежит в `blobs/sha256` под шестнадцатеричной частью этого дайджеста. В манифесте видны `config` и два слоя.', '`index.json` points at the manifest by digest, and the manifest file lies in `blobs/sha256` under the hexadecimal part of that digest. The manifest shows `config` and two layers.') }),
  config: m(2),
  'try-config': m(3, { answer: bi('`architecture: 386` и `Entrypoint: ["/app/server"]`. Спросите зал, откуда в конфиге 386: учебная машина 32-разрядная, и к этому вернёмся в третьем уроке.', '`architecture: 386` and `Entrypoint: ["/app/server"]`. Ask the room where the 386 in the config comes from: the lab machine is 32-bit, and the third lesson comes back to it.') }),
  layers: m(2),
  'try-layer': m(3, { answer: bi('В верхнем слое `app/server`, `etc/motd` и `www/index.html`, те же файлы, что в `/lab/img/app` первого модуля.', 'The top layer has `app/server`, `etc/motd` and `www/index.html`, the same files as `/lab/img/app` of module 1.') }),
  digest: m(3),
  'try-digest': m(2),
  'look-intro': m(1),
  look: m(3, { note: bi('Покажите три варианта подряд: байт в слое, байт в конфиге (задайте вопрос до показа) и только тег. Последний вариант готовит следующий урок: отпечатки не меняются, двигается бирка.', 'Show the three variants in a row: a byte in a layer, a byte in the config (ask the question before showing it) and only the tag. The last one sets up the next lesson: fingerprints do not change, the label moves.'), skip: bi('Если времени мало, покажите только вариант со слоем: задание `try-avalanche` повторит то же на настоящем файле.', 'If short of time, show only the layer variant: the `try-avalanche` task repeats it on a real file.') }),
  'try-avalanche': m(3),
  'quiz-image': m(2),
};

const REGISTRY: Notes = {
  hook: m(2),
  api: m(3),
  'try-ask': m(5, { note: BOOT, answer: bi('Без заголовка `Accept` реестр отвечает 404 и `MANIFEST_UNKNOWN`. С заголовком `Accept: application/vnd.oci.image.manifest.v1+json` в ответе есть `docker-content-digest`.', 'Without the `Accept` header the registry answers 404 and `MANIFEST_UNKNOWN`. With `Accept: application/vnd.oci.image.manifest.v1+json` the answer has `docker-content-digest`.') }),
  push: m(3),
  'try-copy': m(3, { answer: bi('Дайджесты совпадают: байты манифеста те же, а слои реестр второй раз не хранил.', 'The digests match: the manifest’s bytes are the same, and the registry did not store the layers twice.') }),
  tags: m(2),
  'try-save': m(1),
  'try-rebuild': m(3),
  'look-intro': m(1),
  look: m(4, { note: bi('Сначала пересоберите и перезапустите под по тегу: узел получает неподписанную сборку. Потом переключите на дайджест и повторите. В конце включите сборщик мусора и покажите, что ссылка по дайджесту не спасает удалённый образ.', 'First rebuild and restart the pod by tag: the node gets the unsigned build. Then switch to digest and repeat. Finally run the garbage collector and show that a reference by digest does not save a deleted image.') }),
  'by-digest': m(3),
  'try-old': m(3, { answer: bi('На странице старой сборки `build 1`, на странице по тегу — `build 2`.', 'The old build’s page says `build 1`, the page by tag says `build 2`.') }),
  'quiz-registry': m(2),
  'try-history': m(2, { skip: bi('Задание только для опытного уровня, на занятии его можно пропустить.', 'The task is for the experienced level only and can be skipped in class.') }),
};

const MULTIARCH: Notes = {
  hook: m(2),
  arch: m(2),
  index: m(3),
  'try-index': m(5, { note: BOOT }),
  'try-which': m(3, { answer: bi('`uname -m` показывает `i686`, это платформа `linux/386`. Её дайджест даёт `crane digest --platform linux/386`.', '`uname -m` shows `i686`, which is the platform `linux/386`. `crane digest --platform linux/386` gives its digest.') }),
  'try-foreign': m(3, { answer: bi('`cannot execute binary file: Exec format error`: ядро x86 не исполняет машинный код arm64.', '`cannot execute binary file: Exec format error`: an x86 kernel does not execute arm64 machine code.') }),
  'try-native': m(2),
  build: m(2),
  'quiz-multiarch': m(2),
};

const SIGNING: Notes = {
  hook: m(2),
  what: m(3, { note: bi('Дорисуйте на складской картине печать на отдельном листе, где написан отпечаток описи, а не бирка.', 'Add to the warehouse picture a stamp on a separate sheet that names the fingerprint of the packing list, not the label.') }),
  'try-keys': m(5, { note: BOOT }),
  offline: m(2, { note: bi('Предупредите, что строка «Existence of the claims in the transparency log was verified offline» печатается и без журнала: смотреть надо на последнюю строку списка проверок.', 'Warn that the line “Existence of the claims in the transparency log was verified offline” is printed even without a log: the last line of the checks is the one to look at.') }),
  'try-verify': m(3, { answer: bi('Для `1.4` — три строки проверок и JSON с `docker-manifest-digest`, для `1.3` — `Error: no signatures found`.', 'For `1.4`, three lines of checks and JSON with `docker-manifest-digest`; for `1.3`, `Error: no signatures found`.') }),
  'try-sign': m(4),
  referrers: m(3),
  'try-where': m(2, { answer: bi('В `crane ls` появился тег `sha256-<дайджест 1.3>`, а `cosign tree` показывает строку `https://sigstore.dev/cosign/sign/v1 artifacts via OCI referrer`.', '`crane ls` shows a new tag `sha256-<digest of 1.3>`, and `cosign tree` shows the line `https://sigstore.dev/cosign/sign/v1 artifacts via OCI referrer`.') }),
  dsse: m(2, { skip: bi('Для начинающих можно сказать одной фразой: внутри подписи — документ с дайджестом образа, подписанный ключом.', 'For beginners one sentence is enough: inside the signature is a document with the image digest, signed with the key.') }),
  'try-manual': m(4, { skip: bi('Задание только для опытного уровня.', 'The task is for the experienced level only.') }),
  'try-rebuild': m(3, { answer: bi('По тегу — `no signatures found`, по старому дайджесту — успешная проверка.', 'By tag, `no signatures found`; by the old digest, a successful check.') }),
  keyless: m(4, { note: bi('Если у вас есть доступ в интернет, повторите на своей машине проверку образа cosign из урока: она занимает пару секунд и убеждает лучше слов.', 'If you have internet access, repeat the lesson’s verification of the cosign image on your own machine: it takes a couple of seconds and convinces better than words.') }),
  'keyless-out': m(1),
  'quiz-signing': m(2),
};

const ATTEST: Notes = {
  hook: m(2),
  sbom: m(3),
  attestation: m(3),
  'try-attest': m(5, { note: BOOT }),
  'try-version': m(5, { answer: bi('`1.37.0-r32`. Обратите внимание, что версию берут из проверенной аттестации, а не из файла рядом с образом.', '`1.37.0-r32`. Note that the version comes from a verified attestation, not from a file next to the image.') }),
  provenance: m(3),
  'try-commit': m(3, { answer: bi('`3f9c2e1a7b54d0c8e6f2a9b1c4d7e0f3a6b9c2d5`, из `resolvedDependencies[0].digest.gitCommit`.', '`3f9c2e1a7b54d0c8e6f2a9b1c4d7e0f3a6b9c2d5`, from `resolvedDependencies[0].digest.gitCommit`.') }),
  'quiz-attest': m(2),
};

const POLICY: Notes = {
  hook: m(2),
  where: m(3),
  'vap-yaml': m(1),
  'try-vap': m(5, { note: bi('Этот шаг идёт на настоящем API-сервере в браузере. Покажите, что отказ пишет сам API-сервер, а вебхука здесь ещё нет.', 'This step runs on a real API server in the browser. Point out that the refusal is written by the API server itself, and there is no webhook here yet.'), answer: bi("Под по тегу отклонён: `ValidatingAdmissionPolicy 'images-by-digest' with binding 'images-by-digest-shop' denied request: images must come from registry.lab and be pinned by a digest`. Под по дайджесту проходит: `pod/pinned created (server dry run)`.", "The pod by tag is refused: `ValidatingAdmissionPolicy 'images-by-digest' with binding 'images-by-digest-shop' denied request: images must come from registry.lab and be pinned by a digest`. The pod by digest passes: `pod/pinned created (server dry run)`.") }),
  webhook: m(3),
  'try-send': m(5, { note: BOOT }),
  'try-patch': m(2, { answer: bi('`[{"op":"replace","path":"/spec/containers/0/image","value":"registry.lab/shop/web:1.4@sha256:…"}]`', '`[{"op":"replace","path":"/spec/containers/0/image","value":"registry.lab/shop/web:1.4@sha256:…"}]`') }),
  'try-deny': m(3, { answer: bi('`allowed: false` и сообщение `image registry.lab/shop/web:1.3 (sha256:…): no signature made with a trusted key`.', '`allowed: false` and the message `image registry.lab/shop/web:1.3 (sha256:…): no signature made with a trusted key`.') }),
  real: m(1),
  'gate-out': m(2),
  traps: m(3),
  'try-admit': m(4),
  kyverno: m(2),
  'kyverno-yaml': m(1),
  'quiz-policy': m(2),
};

export const PRESENTER: Record<LessonId, Notes> = {
  'deep.oci-image': IMAGE,
  'deep.registry-tags': REGISTRY,
  'deep.multiarch': MULTIARCH,
  'deep.signing': SIGNING,
  'deep.attestations': ATTEST,
  'deep.image-policy': POLICY,
  'deep.m10.lab-release': { intro: m(2), lab: m(20, { note: bi('Подсказок в задании нет. Если группа застряла, спросите, какой факт о дайджесте ещё не выполнен, а не какую команду набрать.', 'The lab has no hints. If the group is stuck, ask which fact about the digest is not true yet, not which command to type.') }), explain: m(3) },
  'deep.m10.lab-incident': { intro: m(2), lab: m(15, { note: bi('Ключ к первому заданию — теги `sha256-…` в `crane ls`: они ведут к подписанной сборке.', 'The key to the first task is the `sha256-…` tags in `crane ls`: they lead to the signed build.') }), explain: m(3) },
  'deep.m10.final': { intro: m(1), quiz: m(8), exam: m(1) },
};

export const MODULE_NOTE: Bi = bi(
  'У каждого урока своя учебная машина с реестром registry.lab, crane и cosign, и первая загрузка занимает около полутора минут, потому что cosign — большая программа. Попросите слушателей запустить машину урока в начале урока. Интернета на машинах нет: подписи создаются и проверяются без журнала прозрачности, а подпись без ключа показана записанным выводом. Для живой демонстрации keyless и политик на настоящем кластере подготовьте свой кластер с Kyverno или policy-controller.',
  'Every lesson has its own lab machine with the registry registry.lab, crane and cosign, and its first boot takes about a minute and a half, because cosign is a large program. Ask learners to start the lesson machine at the beginning of the lesson. The machines have no internet: signatures are made and verified without a transparency log, and keyless signing is shown as recorded output. For a live demo of keyless signing and of policies on a real cluster, prepare your own cluster with Kyverno or policy-controller.',
);

export const LESSON_NOTES: Record<LessonId, Bi> = {
  'deep.oci-image': bi('Урок продолжает первый модуль: напомните, как слушатели собирали корень контейнера из `/lab/img/base` и `/lab/img/app`. Эти же каталоги стали слоями образа в этом уроке.', 'The lesson continues module 1: remind learners how they built a container’s root from `/lab/img/base` and `/lab/img/app`. These same directories are the image layers in this lesson.'),
  'deep.signing': bi('Задания урока идут на одной машине и опираются друг на друга: ключи из первого задания нужны для подписи, а пересборка в последнем задании меняет тег. Попросите не перезапускать машину до конца урока.', 'The tasks of the lesson run on one machine and build on each other: the keys from the first task are needed for signing, and the rebuild in the last task moves the tag. Ask learners not to restart the machine until the end of the lesson.'),
  'deep.image-policy': bi('Проверочную политику слушатели пробуют на настоящем API-сервере в браузере, а у вебхука своя учебная машина без API-сервера: слушатели играют его роль, отправляя AdmissionReview руками. Если есть свой кластер, покажите в конце урока ту же политику в Kyverno вживую.', 'Learners try the validating policy on a real API server in the browser, while the webhook has its own lab machine without an API server: learners play its part by sending the AdmissionReview by hand. If you have your own cluster, show the same policy in Kyverno live at the end of the lesson.'),
};
