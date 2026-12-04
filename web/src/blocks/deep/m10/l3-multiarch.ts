// Lesson 3 «Один тег для разных процессоров» (deep.multiarch). Portions: why
// one program cannot serve every processor; the image index and how
// containerd picks a platform; building one (buildx, crane index). Emulation
// with QEMU binfmt is under «Подробнее».

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, more, options, quiz, step, text } from '../shared';
import { M, src } from './sources';
import { MULTIARCH_LAB } from './tasks-multiarch';

export const MULTIARCH_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m10-no-platform',
    bi(
      'Под на узле arm64 не стартует, в событиях `no match for platform in manifest`. Образ называется тегом `shop/web:1.4`. В чём дело?',
      'A pod on an arm64 node does not start, and its events say `no match for platform in manifest`. The image is named by the tag `shop/web:1.4`. What is wrong?',
    ),
    options(
      bi('Тег указывает на индекс или на образ без платформы `linux/arm64`, и containerd нечего выбрать для этого узла.', 'The tag points at an index or an image without the platform `linux/arm64`, and containerd has nothing to pick for this node.'),
      [bi('На узле не хватает памяти, чтобы распаковать слои образа, поэтому containerd прерывает скачивание и пишет об этом в события пода.', 'The node lacks the memory to unpack the image layers, so containerd aborts the pull and writes about it into the pod’s events.'), bi('Нехватка памяти дала бы другую ошибку. Это сообщение containerd пишет, когда в индексе нет записи с платформой узла.', 'A lack of memory would give another error. containerd writes this message when the index has no entry with the node’s platform.')],
      [bi('Узлу запрещено скачивать образы по тегу.', 'The node is not allowed to pull images by tag.'), bi('Такого запрета по умолчанию нет. Ошибка говорит о платформе, а не о способе назвать образ.', 'There is no such ban by default. The error is about the platform, not about how the image is named.')],
    ),
    ['deep.image-index'],
  ),
  mcq(
    'deep.q.m10-index-digest',
    bi('Команда `crane digest registry.lab/shop/tool:1.0` и команда `crane digest --platform linux/arm64 registry.lab/shop/tool:1.0` вернули разные дайджесты. Какой из них указать в поде, чтобы на узлах amd64 и arm64 работала одна и та же версия?', 'The command `crane digest registry.lab/shop/tool:1.0` and the command `crane digest --platform linux/arm64 registry.lab/shop/tool:1.0` returned different digests. Which one should the pod name so that the same version runs on amd64 and arm64 nodes?'),
    options(
      bi('Дайджест индекса, первый: каждый узел выберет из него свою платформу.', 'The index digest, the first one: every node picks its own platform from it.'),
      [bi('Дайджест для arm64: он точнее называет образ, а узлы amd64 возьмут из реестра свой вариант по тому же тегу.', 'The arm64 digest: it names the image more precisely, and amd64 nodes will fetch their own variant under the same tag.'), bi('Дайджест одного образа платформы на узле другой платформы не запустится. Дайджест индекса неизменен так же, как дайджест образа, и годится для всех узлов.', 'The digest of one platform’s image will not run on a node of another platform. The index digest is just as immutable as an image digest and fits every node.')],
    ),
    ['deep.image-index', 'deep.digest'],
  ),
];

export const multiarch: Lesson = {
  id: 'deep.multiarch',
  block: 'deep',
  title: bi('Один тег для разных процессоров', 'One tag for different processors'),
  summary: bi(
    'Контейнер — процесс на ядре узла, поэтому программы образа должны быть собраны под процессор узла. Многоархитектурный образ — это индекс: список образов одного приложения для разных платформ, каждый со своим дайджестом. containerd выбирает из индекса образ своей платформы, а у индекса есть свой дайджест, которым можно назвать все варианты сразу.',
    'A container is a process on the node’s kernel, so the image’s programs must be built for the node’s processor. A multi-architecture image is an index: a list of images of one application for different platforms, each with its own digest. containerd picks the image of its own platform from the index, and the index has a digest of its own that names all the variants at once.',
  ),
  introduces: ['deep.image-index'],
  uses: ['deep.oci-manifest', 'deep.digest', 'deep.registry', 'deep.containerd'],
  tier: 'core',
  minutes: 25,
  sources: src([M.index, M.manifest, M.crane, M.images], [M.imagesRu]),
  sections: [
    text(
      'hook',
      'Команда перевела часть узлов кластера на серверы с процессорами ARM, потому что они дешевле. Тот же образ `nginx:1.29` на новых узлах запустился, а собственный образ команды упал с ошибкой `exec format error`. Чтобы понять, почему один образ работает везде, а другой нет, нужно вспомнить первый модуль: контейнер — обычный процесс на ядре узла, и его программы исполняет процессор узла.',
      'The team moved some cluster nodes to servers with ARM processors because they are cheaper. The same image `nginx:1.29` started on the new nodes, while the team’s own image crashed with `exec format error`. To see why one image works everywhere and another does not, recall module 1: a container is an ordinary process on the node’s kernel, and the node’s processor executes its programs.',
      'hook',
    ),
    text(
      'arch',
      'Программа, собранная для x86-64, состоит из машинных команд x86-64, и процессор ARM их не понимает. Ядро, получив такой файл в вызове `execve`, отказывается его запускать и возвращает ошибку `ENOEXEC`, которую оболочка печатает как `Exec format error`. Поэтому в конфиге образа записаны `os` и `architecture`, а приложение, которое должно работать на разных процессорах, собирают несколько раз, по образу на каждую платформу.',
      'A program built for x86-64 consists of x86-64 machine instructions, and an ARM processor does not understand them. Given such a file in the `execve` call, the kernel refuses to run it and returns the `ENOEXEC` error, which the shell prints as `Exec format error`. That is why the image config records `os` and `architecture`, and an application that must run on different processors is built several times, one image per platform.',
    ),
    text(
      'index',
      'Чтобы все эти образы назывались одним тегом, над их манифестами ставят ещё один документ — [[deep.image-index|индекс образа]]. Это список дескрипторов манифестов, и у каждого кроме дайджеста указана платформа: `{"os": "linux", "architecture": "arm64"}`. По тегу многоархитектурного образа реестр отдаёт индекс, containerd на узле выбирает из него запись своей платформы и дальше скачивает этот манифест по дайджесту, как обычный образ. Если записи для платформы узла нет, containerd сообщает `no match for platform in manifest`, и под не стартует.\n\nВ складской картине индекс — общая опись над описями: «для склада в Европе — опись номер такой-то, для склада в Азии — такая-то». Индекс — тоже документ с дайджестом, поэтому ссылка на индекс по дайджесту так же неизменна, как ссылка на один образ, и при этом подходит узлам всех платформ.',
      'To give all these images one tag, one more document is put above their manifests: the [[deep.image-index|image index]]. It is a list of manifest descriptors, and each has a platform besides its digest: `{"os": "linux", "architecture": "arm64"}`. For the tag of a multi-architecture image the registry returns the index, containerd on the node picks the entry for its platform and then pulls that manifest by digest like an ordinary image. If there is no entry for the node’s platform, containerd reports `no match for platform in manifest`, and the pod does not start.\n\nIn the warehouse picture the index is a general list above the packing lists: “for the warehouse in Europe, packing list number such-and-such; for the one in Asia, another”. The index is a document with a digest too, so a reference to an index by digest is as immutable as a reference to one image and still suits nodes of every platform.',
    ),
    step('try-index', MULTIARCH_LAB, ['index'], {
      intro: bi(
        'В реестре учебной машины лежит образ `shop/tool:1.0` для трёх платформ: `linux/386`, `linux/amd64` и `linux/arm64`. В каждом одна маленькая программа `/hello`, которая печатает свою платформу.',
        'The lab machine’s registry holds the image `shop/tool:1.0` for three platforms: `linux/386`, `linux/amd64` and `linux/arm64`. Each has one small program `/hello` that prints its platform.',
      ),
    }),
    step('try-which', MULTIARCH_LAB, ['which']),
    step('try-foreign', MULTIARCH_LAB, ['foreign']),
    step('try-native', MULTIARCH_LAB, ['native']),
    text(
      'build',
      'Индекс обычно собирают в CI одной командой. `docker buildx build --platform linux/amd64,linux/arm64 --push` собирает образ для каждой платформы и отправляет индекс. Если образы уже собраны по отдельности, индекс из них составляет `crane index append` или `docker buildx imagetools create`. Узнать, для каких платформ есть образ, можно до того, как переводить узлы на новый процессор: `crane manifest <образ>` покажет индекс со списком платформ, а для образа одной платформы — обычный манифест.',
      'An index is usually built in CI with one command. `docker buildx build --platform linux/amd64,linux/arm64 --push` builds an image for every platform and pushes the index. If the images are already built separately, `crane index append` or `docker buildx imagetools create` assembles the index from them. You can find out which platforms an image has before moving nodes to a new processor: `crane manifest <image>` shows an index with the list of platforms, and for a single-platform image an ordinary manifest.',
    ),
    quiz('quiz-multiarch', 'deep.q.m10-no-platform', 'deep.q.m10-index-digest'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Контейнер — процесс на ядре узла, поэтому программы образа должны быть собраны под процессор узла. Многоархитектурный образ — это индекс: список образов одного приложения для разных платформ, каждый со своим дайджестом. containerd выбирает из индекса образ своей платформы, а у индекса есть свой дайджест, которым можно назвать все варианты сразу.',
        'A container is a process on the node’s kernel, so the image’s programs must be built for the node’s processor. A multi-architecture image is an index: a list of images of one application for different platforms, each with its own digest. containerd picks the image of its own platform from the index, and the index has a digest of its own that names all the variants at once.',
      ),
    },
    ...more(
      text(
        'qemu',
        'На машине разработчика buildx собирает образ для чужого процессора через эмуляцию: модуль ядра binfmt_misc узнаёт заголовок программы для arm64 и запускает её не напрямую, а через эмулятор QEMU. Это медленно, но позволяет собрать образ для arm64 на ноутбуке с x86-64. На узле кластера такую эмуляцию не включают: под чужой платформы работал бы в разы медленнее. Поэтому правильное решение для смешанного кластера — индекс с образом для каждой платформы.',
        'On a developer’s machine buildx builds an image for another processor through emulation: the kernel module binfmt_misc recognises the header of an arm64 program and starts it not directly but through the QEMU emulator. This is slow, but it lets you build an arm64 image on an x86-64 laptop. Nobody enables such emulation on a cluster node: a pod of another platform would run many times slower. That is why the right answer for a mixed cluster is an index with an image for every platform.',
      ),
    ),
  ],
};
