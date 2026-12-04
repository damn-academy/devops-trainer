// Lesson 1 «Из чего состоит образ: манифест, конфиг и дайджест»
// (deep.oci-image). Continues module 1: the layers learners mounted with
// overlayfs are the layers of a real OCI image here. Portions: the warehouse
// analogy; the manifest; the config; the layers; the digest and the hash
// avalanche with its living model. Media types and the Docker manifest format
// are under «Подробнее».

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, more, options, quiz, step, text } from '../shared';
import { look } from './shared';
import { M, src } from './sources';
import { IMAGE_LAB } from './tasks-image';

export const IMAGE_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m10-config',
    bi('Где записано, какую программу запустит контейнер и для какой архитектуры собран образ?', 'Where is it written which program the container starts and which architecture the image is built for?'),
    options(
      bi('В конфиге образа, на который ссылается манифест.', 'In the image config the manifest refers to.'),
      [bi('В последнем слое образа, в файле `/etc/image.json`.', 'In the last layer of the image, in the file `/etc/image.json`.'), bi('Слои несут только файлы корня. Команда запуска, переменные и архитектура лежат отдельным документом, конфигом.', 'Layers carry only the root’s files. The start command, the variables and the architecture are a separate document, the config.')],
      [bi('В теге образа, например `1.4-386`.', 'In the image tag, for example `1.4-386`.'), bi('Тег служит только именем, и реестр ничего из него не читает. Архитектура записана в конфиге и в индексе образа.', 'A tag is just a name; the registry reads nothing from it. The architecture is written in the config and in the image index.')],
    ),
    ['deep.oci-manifest'],
  ),
  mcq(
    'deep.q.m10-avalanche',
    bi('В конфиге образа изменили одну переменную окружения. Какие дайджесты изменятся?', 'One environment variable was changed in an image config. Which digests change?'),
    options(
      bi('Дайджест конфига и дайджест манифеста, а дайджесты слоёв останутся прежними.', 'The config digest and the manifest digest; the layer digests stay the same.'),
      [bi('Только дайджест конфига: манифест лишь перечисляет части образа, и правка конфига его не касается.', 'Only the config digest: the manifest just lists the image’s parts, and editing the config does not touch it.'), bi('Манифест хранит дайджест конфига, поэтому изменились и байты манифеста, а с ними его дайджест, то есть имя образа.', 'The manifest stores the config digest, so the manifest’s bytes changed too, and with them its digest, that is, the image’s name.')],
      [bi('Все: и конфига, и манифеста, и каждого слоя.', 'All of them: the config, the manifest and every layer.'), bi('Слои не ссылаются на конфиг, их байты не изменились. Поэтому новый образ скачивает только новый конфиг, а слои берёт из кэша.', 'Layers do not refer to the config, and their bytes did not change. That is why the new image downloads only the new config and takes the layers from the cache.')],
    ),
    ['deep.digest'],
  ),
];

export const ociImage: Lesson = {
  id: 'deep.oci-image',
  block: 'deep',
  title: bi('Из чего состоит образ: манифест, конфиг и дайджест', 'What an image is made of: the manifest, the config and the digest'),
  summary: bi(
    'Образ OCI — это манифест, конфиг и слои, и каждая часть названа дайджестом своих байтов. Манифест перечисляет конфиг и слои, конфиг говорит, что запускать и для какой архитектуры, слои несут файлы корня. Изменение одного байта меняет дайджест части и всех документов, которые на неё ссылаются, поэтому дайджест манифеста называет образ целиком и защищает его от подмены.',
    'An OCI image is a manifest, a config and layers, and each part is named by the digest of its bytes. The manifest lists the config and the layers, the config says what to run and for which architecture, the layers carry the root’s files. A change of one byte changes the part’s digest and those of every document that refers to it, so the manifest digest names the whole image and protects it from substitution.',
  ),
  introduces: ['deep.oci-manifest', 'deep.digest'],
  uses: ['deep.layer', 'deep.overlayfs'],
  tier: 'core',
  minutes: 35,
  sources: src([M.manifest, M.descriptor, M.layout, M.images], [M.imagesRu, M.sha2Ru]),
  sections: [
    text(
      'hook',
      'В первом модуле вы собрали корень контейнера из двух каталогов, `/lab/img/base` и `/lab/img/app`, и назвали их слоями образа. Но на узел кластера образ приходит не каталогами, а по сети из реестра, и узел должен понять, какие слои скачать, в каком порядке наложить и что запустить. Кроме того, ему нужно убедиться, что по дороге ничего не подменили. Этот модуль о том, как образ попадает из сборки на узел и как убедиться, что запущен тот образ, который собрали. Начнём с того, из чего образ состоит.',
      'In module 1 you built a container’s root from two directories, `/lab/img/base` and `/lab/img/app`, and called them image layers. But an image comes to a cluster node not as directories but over the network from a registry, and the node has to work out which layers to download, in which order to stack them and what to start. It also has to make sure nothing was swapped on the way. This module is about how an image gets from the build to the node and how to be sure that the image running is the one that was built. We begin with what an image is made of.',
      'hook',
    ),
    text(
      'warehouse',
      'Весь модуль удобно представлять как склад. Каждая коробка на складе подписана не названием, а отпечатком своего содержимого: если в коробке что-то поменять, отпечаток станет другим. К отправке прилагается опись: какие коробки в неё входят, в каком порядке их распаковывать и как пользоваться содержимым. Опись — тоже документ, и у неё тоже есть отпечаток. В образе OCI коробки — это слои и конфиг, опись — это манифест, а отпечаток — дайджест.',
      'It helps to picture the whole module as a warehouse. Every box in the warehouse is labelled not with a name but with a fingerprint of its content: if anything inside the box changes, the fingerprint becomes different. A shipment comes with a packing list: which boxes it includes, in which order to unpack them and how to use the content. The packing list is a document too, and it has a fingerprint of its own. In an OCI image the boxes are the layers and the config, the packing list is the manifest, and the fingerprint is the digest.',
    ),
    text(
      'manifest',
      '[[deep.oci-manifest|Манифест образа]] — небольшой документ JSON. В поле `config` он ссылается на конфиг, в поле `layers` перечисляет слои снизу вверх, в том же порядке, в каком overlayfs накладывает их друг на друга. Каждая ссылка — дескриптор из трёх полей: тип содержимого (`mediaType`), размер в байтах (`size`) и [[deep.digest|дайджест]] (`digest`), строка вида `sha256:` и шестьдесят четыре шестнадцатеричных знака.\n\nОбраз можно хранить и не в реестре, а в каталоге на диске: такой формат называется OCI layout. В нём файл `index.json` указывает на манифест, а все части образа лежат в каталоге `blobs/sha256`, и имя каждого файла — дайджест его содержимого. В учебной машине так сохранён образ `shop/web:1.4`, и вы пройдёте по нему руками от `index.json` до файлов слоя.',
      'An [[deep.oci-manifest|image manifest]] is a small JSON document. In the `config` field it refers to the config, in the `layers` field it lists the layers from the bottom up, in the same order in which overlayfs stacks them. Each reference is a descriptor of three fields: the content type (`mediaType`), the size in bytes (`size`) and the [[deep.digest|digest]] (`digest`), a string of the form `sha256:` followed by sixty-four hexadecimal characters.\n\nAn image can also be kept not in a registry but in a directory on disk: this format is called an OCI layout. In it the file `index.json` points at the manifest, and every part of the image lies in the directory `blobs/sha256`, each file named by the digest of its content. The lab machine has the image `shop/web:1.4` saved this way, and you will walk through it by hand from `index.json` to the files of a layer.',
    ),
    step('try-walk', IMAGE_LAB, ['walk'], {
      intro: bi(
        'Машина урока запускает свой реестр `registry.lab` и сохраняет из него образ в `/root/web`. Загрузка занимает около минуты.',
        'The lesson machine starts its own registry `registry.lab` and saves the image from it into `/root/web`. Booting takes about a minute.',
      ),
    }),
    text(
      'config',
      'Конфиг — второй документ JSON, на который ссылается манифест. В нём записано всё, что нужно контейнерной среде, кроме самих файлов: операционная система и архитектура процессора, для которой собраны программы (`os`, `architecture`), команда запуска (`Entrypoint` и `Cmd`), переменные окружения, рабочий каталог, пользователь. Когда containerd создаёт контейнер, он берёт из конфига команду и переменные и записывает их в спецификацию runc, ту самую `config.json`, которую вы видели в первом модуле. Кроме того, в конфиге есть список `rootfs.diff_ids`: хеши слоёв уже в распакованном виде, по которым containerd проверяет, что распаковал их правильно.',
      'The config is the second JSON document the manifest refers to. It records everything the container runtime needs except the files themselves: the operating system and the processor architecture the programs are built for (`os`, `architecture`), the start command (`Entrypoint` and `Cmd`), environment variables, the working directory and the user. When containerd creates a container, it takes the command and the variables from the config and writes them into the runc specification, the same `config.json` you saw in module 1. The config also has the list `rootfs.diff_ids`: the hashes of the layers in unpacked form, by which containerd checks that it unpacked them correctly.',
    ),
    step('try-config', IMAGE_LAB, ['config']),
    text(
      'layers',
      'Слой — архив tar, обычно сжатый gzip или zstd. В нём лежат файлы, которые этот слой добавил или изменил, а файлы, которые слой удалил, отмечены заглушками с приставкой `.wh.` в имени, и overlayfs превращает их в те же заглушки, которые вы видели в верхнем слое контейнера. Слои образа `shop/web` собраны из тех же каталогов первого модуля: нижний — `base` с BusyBox, верхний — `app` с программой и страницей. Контейнерная среда скачивает каждый слой, проверяет его дайджест, распаковывает в свой каталог и передаёт эти каталоги overlayfs как `lowerdir`.',
      'A layer is a tar archive, usually compressed with gzip or zstd. It holds the files this layer added or changed, and the files the layer deleted are marked with placeholders whose names start with `.wh.`, which overlayfs turns into the same whiteouts you saw in the container’s upper layer. The layers of the image `shop/web` are built from the same directories as in module 1: the lower one is `base` with BusyBox, the upper one is `app` with the program and the page. The container runtime downloads each layer, checks its digest, unpacks it into a directory of its own and hands those directories to overlayfs as `lowerdir`.',
    ),
    step('try-layer', IMAGE_LAB, ['layer']),
    text(
      'digest',
      'Дайджест — это хеш SHA-256 от байтов части образа. У хеша два свойства, на которых держится весь модуль. Первое: одни и те же байты всегда дают один и тот же хеш, поэтому файл можно назвать его хешем, а скачав, проверить. Второе: найти другие байты с тем же хешем на практике невозможно, а изменение даже одного бита меняет примерно половину битов хеша. Это называют лавинным эффектом.\n\nДайджесты образуют цепочку. Манифест хранит дайджесты конфига и слоёв, поэтому изменение любого байта в слое меняет дайджест слоя, а с ним байты манифеста и дайджест манифеста. Значит, дайджест манифеста называет образ целиком, до последнего байта последнего файла, и ссылка на образ по дайджесту всегда ведёт к одному и тому же содержимому.',
      'A digest is the SHA-256 hash of the bytes of a part of the image. A hash has two properties on which the whole module rests. First, the same bytes always give the same hash, so a file can be named by its hash and checked after download. Second, finding other bytes with the same hash is impossible in practice, and changing even one bit changes about half the bits of the hash. This is called the avalanche effect.\n\nDigests form a chain. The manifest stores the digests of the config and the layers, so a change of any byte in a layer changes the layer’s digest, and with it the manifest’s bytes and the manifest’s digest. Hence the manifest digest names the whole image, down to the last byte of the last file, and a reference to an image by digest always leads to the same content.',
    ),
    step('try-digest', IMAGE_LAB, ['digest']),
    ...look(
      'deep.digest-chain',
      bi(
        'Модель ниже показывает цепочку дайджестов образа `shop/web:1.4`: внизу слои и конфиг, над ними манифест, который перечисляет их отпечатки, а сверху дайджест манифеста, то есть имя образа. Измените один байт в слое и проследите, какие отпечатки пересчитываются и какой из них в конце меняет имя образа.',
        'The model below shows the digest chain of the image `shop/web:1.4`: the layers and the config at the bottom, the manifest above them listing their fingerprints, and on top the manifest digest, that is, the image’s name. Change one byte in a layer and follow which fingerprints are recomputed and which of them finally changes the image’s name.',
      ),
      bi(
        'Переключатель «Изменить байт» выбирает, что поменять: слой, конфиг или только тег. Шаги показывают, как изменение поднимается по цепочке. В разделе «Сломать» можно подменить слой в реестре, не обновив манифест, и посмотреть, что скажет узел при скачивании. Щелчок по коробке открывает карточку.',
        'The “Change a byte” switch picks what to change: a layer, the config or only the tag. The steps show how the change climbs the chain. In the “Break it” section you can swap a layer in the registry without updating the manifest and see what the node says when it downloads. A click on a box opens its card.',
      ),
    ),
    step('try-avalanche', IMAGE_LAB, ['avalanche']),
    quiz('quiz-image', 'deep.q.m10-config', 'deep.q.m10-avalanche'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Образ OCI — это манифест, конфиг и слои, и каждая часть названа дайджестом своих байтов. Манифест перечисляет конфиг и слои, конфиг говорит, что запускать и для какой архитектуры, слои несут файлы корня. Изменение одного байта меняет дайджест части и всех документов, которые на неё ссылаются, поэтому дайджест манифеста называет образ целиком и защищает его от подмены.',
        'An OCI image is a manifest, a config and layers, and each part is named by the digest of its bytes. The manifest lists the config and the layers, the config says what to run and for which architecture, the layers carry the root’s files. A change of one byte changes the part’s digest and those of every document that refers to it, so the manifest digest names the whole image and protects it from substitution.',
      ),
    },
    ...more(
      text(
        'media-types',
        'Поле `mediaType` говорит, как читать часть образа: `application/vnd.oci.image.manifest.v1+json` — манифест OCI, `application/vnd.oci.image.config.v1+json` — конфиг, `application/vnd.oci.image.layer.v1.tar+gzip` — сжатый слой. Docker до появления OCI придумал свой формат с типами `application/vnd.docker.distribution.manifest.v2+json`, и он устроен так же: конфиг, слои, дайджесты. Реестры и containerd понимают оба формата, а спецификация OCI выросла из формата Docker, поэтому образ, собранный `docker build`, без переделки запускается в Kubernetes.',
        'The `mediaType` field says how to read a part of the image: `application/vnd.oci.image.manifest.v1+json` is an OCI manifest, `application/vnd.oci.image.config.v1+json` is a config, `application/vnd.oci.image.layer.v1.tar+gzip` is a compressed layer. Before OCI, Docker invented its own format with types such as `application/vnd.docker.distribution.manifest.v2+json`, and it is built the same way: a config, layers, digests. Registries and containerd understand both formats, and the OCI specification grew out of Docker’s, which is why an image built with `docker build` runs in Kubernetes unchanged.',
      ),
      text(
        'diff-ids',
        'Почему у слоя два хеша, дайджест в манифесте и `diff_id` в конфиге? Дайджест считают от сжатого архива, каким его хранит и отдаёт реестр. `diff_id` считают от несжатого tar, и он не зависит от того, каким алгоритмом и с какой степенью сжали слой. Первым узел проверяет скачанное, вторым — распакованное.',
        'Why does a layer have two hashes, the digest in the manifest and the `diff_id` in the config? The digest is computed from the compressed archive as the registry stores and serves it. The `diff_id` is computed from the uncompressed tar, and it does not depend on the algorithm and level the layer was compressed with. The node checks what it downloaded with the first and what it unpacked with the second.',
      ),
    ),
  ],
};
