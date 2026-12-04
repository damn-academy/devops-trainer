// Lesson 2 «Реестр: теги переезжают, дайджесты нет» (deep.registry-tags).
// Portions: the registry's HTTP API and the Accept header; push and
// deduplication; the tag as a movable label, shown by a real rebuild; pulling
// by digest and what Kubernetes does with `name:tag@digest`; the warehouse
// model. The registry's storage and its garbage collector are under
// «Подробнее».

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, more, options, quiz, step, text } from '../shared';
import { look } from './shared';
import { M, src } from './sources';
import { REGISTRY_LAB } from './tasks-registry';

export const REGISTRY_QUIZ: QuizItem[] = [
  {
    ...mcq(
      'deep.q.m10-tag-digest',
      bi(
        'В поде указан образ `registry.lab/shop/web:1.4@sha256:aaa…`. Ночью CI перевесил тег `1.4` на новую сборку `sha256:bbb…`. Узел перезапускает под и скачивает образ заново. Что он запустит?',
        'A pod names the image `registry.lab/shop/web:1.4@sha256:aaa…`. At night CI moved the tag `1.4` to a new build `sha256:bbb…`. The node restarts the pod and pulls the image again. What does it run?',
      ),
      options(
        bi('Образ `sha256:aaa…`: когда есть дайджест, тег не читается вовсе.', 'The image `sha256:aaa…`: when a digest is given, the tag is not read at all.'),
        [bi('Образ `sha256:bbb…`: тег свежее.', 'The image `sha256:bbb…`: the tag is newer.'), bi('Тег в такой ссылке оставлен только для людей. containerd запрашивает манифест по дайджесту, а тег в реестр не отправляет совсем.', 'The tag in such a reference is kept only for people. containerd asks for the manifest by digest and does not send the tag to the registry at all.')],
        [bi('Ничего: тег и дайджест не совпадают, и узел откажется скачивать образ.', 'Nothing: the tag and the digest disagree, and the node refuses to pull the image.'), bi('Совпадение тега с дайджестом никто не проверяет: дайджест главнее, поэтому ссылки вида `тег@дайджест` безопасны.', 'Nobody checks that the tag matches the digest: the digest wins, which is why references of the form `tag@digest` are safe.')],
      ),
      ['deep.digest', 'deep.registry'],
    ),
    explain: bi(
      'По ссылке с дайджестом узел получает тот образ, который был проверен и выпущен, сколько бы раз тег ни переезжал. Тег рядом с дайджестом помогает человеку понять, какая это версия, и больше ни на что не влияет.',
      'With a reference by digest the node gets the image that was checked and released, however many times the tag has moved. The tag next to the digest helps a person see which version it is and affects nothing else.',
    ),
  } as QuizItem,
  mcq(
    'deep.q.m10-dedup',
    bi('В реестр отправили сто образов, собранных на одном базовом слое. Сколько раз реестр хранит этот слой?', 'A hundred images built on one base layer were pushed to a registry. How many times does the registry store that layer?'),
    options(
      bi('Один раз: блобы лежат по дайджесту, и одинаковые байты дают один файл.', 'Once: blobs are kept by digest, and identical bytes give one file.'),
      [bi('Сто раз: каждый репозиторий хранит свои копии слоёв, чтобы удаление одного образа не задело другие.', 'A hundred times: each repository keeps its own copies of the layers, so that deleting one image does not affect the others.'), bi('Репозиторий хранит только ссылки на блобы, а сам блоб лежит в общем хранилище один раз. Клиент перед отправкой спрашивает, есть ли блоб с таким дайджестом, и пропускает загрузку.', 'A repository holds only links to blobs, and the blob itself lies in the shared storage once. Before uploading, the client asks whether a blob with that digest exists and skips the upload.')],
    ),
    ['deep.registry'],
  ),
];

export const registryTags: Lesson = {
  id: 'deep.registry-tags',
  block: 'deep',
  title: bi('Реестр: теги переезжают, дайджесты нет', 'The registry: tags move, digests do not'),
  summary: bi(
    'Реестр хранит блобы и манифесты по дайджестам и даёт им имена-теги. Дайджест всегда указывает на одни и те же байты, а тег — лишь строка, которую любая новая отправка перевешивает на другой манифест. Поэтому выпущенный образ называют по дайджесту: в поде, в манифестах и в подписи, а тег оставляют людям.',
    'A registry stores blobs and manifests by digest and gives them names, tags. A digest always points at the same bytes, while a tag is just a string that any new push moves to another manifest. That is why a released image is named by digest: in the pod, in the manifests and in the signature, and the tag is left for people.',
  ),
  introduces: ['deep.registry'],
  uses: ['deep.oci-manifest', 'deep.digest', 'deep.containerd', 'deep.pod', 'deep.pod-spec'],
  tier: 'core',
  minutes: 40,
  sources: src([M.distribution, M.registry, M.crane, M.images], [M.imagesRu]),
  sections: [
    text(
      'hook',
      'В пятницу вечером под с образом `shop/web:1.4` работал как надо. В понедельник узел перезапустил его, и сайт сломался, хотя манифест пода никто не трогал. Образ в поде тот же, `shop/web:1.4`, но под ним уже другие байты: на выходных CI собрал `1.4` заново и отправил в реестр под тем же тегом. Чтобы такое не случалось, нужно понимать, что реестр хранит по тегу, а что по дайджесту.',
      'On Friday evening a pod with the image `shop/web:1.4` worked fine. On Monday the node restarted it, and the site broke, although nobody touched the pod’s manifest. The image in the pod is the same, `shop/web:1.4`, but there are other bytes behind it: over the weekend CI built `1.4` again and pushed it to the registry under the same tag. To prevent this, you need to know what a registry keeps by tag and what by digest.',
      'hook',
    ),
    text(
      'api',
      '[[deep.registry|Реестр образов]] — сервер HTTP, который говорит по спецификации OCI Distribution. У него два вида адресов. По адресу `/v2/<имя>/blobs/<дайджест>` лежат блобы, то есть слои и конфиги, и обратиться к ним можно только по дайджесту. По адресу `/v2/<имя>/manifests/<ссылка>` лежат манифесты, и ссылкой может быть как дайджест, так и тег. Отвечая на запрос манифеста, реестр ставит заголовок `Docker-Content-Digest` с дайджестом того манифеста, который отдал.\n\nОдна тонкость: клиент перечисляет в заголовке `Accept`, какие форматы манифеста понимает. Реестр Distribution, который работает в учебной машине, на запрос без этого заголовка отвечает 404 с сообщением `OCI manifest found, but accept header does not support OCI manifests`: манифест есть, но клиент не сказал, что сможет его прочитать.',
      'An [[deep.registry|image registry]] is an HTTP server that speaks the OCI Distribution specification. It has two kinds of addresses. Under `/v2/<name>/blobs/<digest>` lie blobs, that is, layers and configs, and they can be reached only by digest. Under `/v2/<name>/manifests/<reference>` lie manifests, and the reference may be either a digest or a tag. When it answers a manifest request, the registry sets the `Docker-Content-Digest` header to the digest of the manifest it returned.\n\nOne subtlety: the client lists in the `Accept` header which manifest formats it understands. The Distribution registry running in the lab machine answers a request without this header with 404 and the message `OCI manifest found, but accept header does not support OCI manifests`: the manifest exists, but the client did not say it can read it.',
    ),
    step('try-ask', REGISTRY_LAB, ['ask'], {
      intro: bi(
        'Машина урока запускает реестр `registry.lab` по HTTPS со своим удостоверяющим центром, которому система доверяет, и кладёт в него образы `shop/web:1.3` и `shop/web:1.4`. Загрузка занимает около минуты.',
        'The lesson machine starts the registry `registry.lab` over HTTPS with its own certificate authority, which the system trusts, and puts the images `shop/web:1.3` and `shop/web:1.4` into it. Booting takes about a minute.',
      ),
    }),
    text(
      'push',
      'Отправка образа идёт снизу вверх по цепочке дайджестов. Сначала клиент спрашивает реестр, есть ли у него блоб с таким дайджестом, и загружает только те слои и конфиг, которых нет. Потом он отправляет манифест по адресу с тегом, и реестр проверяет, что все блобы, которые манифест перечисляет, уже лежат у него. Блобы реестр хранит в общем хранилище один раз на дайджест, а репозиторий держит только ссылки на них. Поэтому сто образов на одном базовом слое занимают место одного слоя, а копия образа в другой репозиторий почти ничего не стоит.\n\nКоманды `docker push` и `crane push` делают всё это сами. Утилита crane из проекта go-containerregistry работает с реестром без демона Docker, и в этом модуле она заменяет `docker`: `crane digest` спрашивает дайджест, `crane manifest` и `crane config` выводят документы, `crane copy` копирует образ между репозиториями.',
      'A push goes bottom-up along the digest chain. First the client asks the registry whether it has a blob with a given digest and uploads only the layers and the config that are missing. Then it sends the manifest to the address with the tag, and the registry checks that every blob the manifest lists is already there. The registry keeps blobs in shared storage once per digest, and a repository holds only links to them. That is why a hundred images on one base layer take the space of one layer, and a copy of an image into another repository costs almost nothing.\n\n`docker push` and `crane push` do all of this themselves. The crane tool from the go-containerregistry project works with a registry without the Docker daemon, and in this module it stands in for `docker`: `crane digest` asks for a digest, `crane manifest` and `crane config` print the documents, `crane copy` copies an image between repositories.',
    ),
    step('try-copy', REGISTRY_LAB, ['copy']),
    text(
      'tags',
      'Тег — это имя, которое реестр сопоставляет одному дайджесту манифеста. Сопоставление хранится одной строкой, и каждая новая отправка под тем же тегом её перезаписывает. Реестр не спрашивает, тот ли это образ: тег `1.4` после пересборки указывает на новый манифест, а старый манифест остаётся в реестре и доступен по своему дайджесту. Тег `latest` ничем не особенный, это такой же тег, только его перезаписывают чаще других. Некоторые реестры (Harbor, ECR, GHCR) умеют запрещать перезапись тегов, но в спецификации такого правила нет.',
      'A tag is a name the registry maps to one manifest digest. The mapping is stored as one line, and every new push under the same tag overwrites it. The registry does not ask whether it is the same image: after a rebuild the tag `1.4` points at the new manifest, while the old manifest stays in the registry and is reachable by its digest. The tag `latest` is nothing special; it is an ordinary tag that just gets overwritten more often than the others. Some registries (Harbor, ECR, GHCR) can forbid overwriting tags, but the specification has no such rule.',
    ),
    step('try-save', REGISTRY_LAB, ['save']),
    step('try-rebuild', REGISTRY_LAB, ['rebuild']),
    ...look(
      'deep.registry-store',
      bi(
        'Модель ниже изображает склад реестра. Слева коробки-блобы, подписанные отпечатками, в середине описи-манифесты, а справа бирки-теги, которые висят на описях. Пересоберите образ и посмотрите, что происходит с биркой `1.4` и со старой описью. Потом переключите под на ссылку по дайджесту и пересоберите ещё раз.',
        'The model below is the registry’s warehouse. On the left are the blob boxes labelled with fingerprints, in the middle the manifest packing lists, and on the right the tag labels hanging on the lists. Rebuild the image and see what happens to the label `1.4` and to the old packing list. Then switch the pod to a reference by digest and rebuild again.',
      ),
      bi(
        'Кнопка «CI пересобирает 1.4» отправляет новую сборку под тем же тегом. Переключатель «Как под называет образ» выбирает тег или дайджест. Кнопка «Узел перезапускает под» показывает, что узел скачает. В разделе «Сломать» можно включить сборщик мусора реестра. Щелчок по коробке, описи или бирке открывает карточку.',
        'The “CI rebuilds 1.4” button pushes a new build under the same tag. The “How the pod names the image” switch picks a tag or a digest. The “The node restarts the pod” button shows what the node pulls. In the “Break it” section you can run the registry’s garbage collector. A click on a box, a packing list or a label opens its card.',
      ),
    ),
    text(
      'by-digest',
      'Чтобы на узел приезжал проверенный образ, его называют по дайджесту: `registry.lab/shop/web@sha256:…` или, чтобы людям была видна версия, `registry.lab/shop/web:1.4@sha256:…`. Когда в ссылке есть дайджест, containerd запрашивает манифест по дайджесту и тег в реестр не отправляет совсем, а скачав, сверяет байты с дайджестом. Если реестр отдаст что-то другое, скачивание завершится ошибкой.\n\nДаже когда в поде указан тег, kubelet после скачивания записывает в статус пода, какой образ запущен на самом деле: `kubectl get pod web -o jsonpath=\'{.status.containerStatuses[0].imageID}\'` покажет ссылку с дайджестом. По этому полю видно, на каких узлах работает старая сборка, а на каких новая.',
      'To have the checked image arrive at the node, the image is named by digest: `registry.lab/shop/web@sha256:…` or, so that people can see the version, `registry.lab/shop/web:1.4@sha256:…`. When a reference has a digest, containerd asks for the manifest by digest and does not send the tag to the registry at all, and after downloading it checks the bytes against the digest. If the registry returns anything else, the pull fails with an error.\n\nEven when a pod names a tag, after the pull kubelet records in the pod’s status which image actually runs: `kubectl get pod web -o jsonpath=\'{.status.containerStatuses[0].imageID}\'` shows a reference with a digest. This field tells you on which nodes the old build runs and on which the new one.',
    ),
    step('try-old', REGISTRY_LAB, ['old']),
    quiz('quiz-registry', 'deep.q.m10-tag-digest', 'deep.q.m10-dedup'),
    step('try-history', REGISTRY_LAB, ['history'], { levels: ['experienced'] }),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Реестр хранит блобы и манифесты по дайджестам и даёт им имена-теги. Дайджест всегда указывает на одни и те же байты, а тег — лишь строка, которую любая новая отправка перевешивает на другой манифест. Поэтому выпущенный образ называют по дайджесту: в поде, в манифестах и в подписи, а тег оставляют людям.',
        'A registry stores blobs and manifests by digest and gives them names, tags. A digest always points at the same bytes, while a tag is just a string that any new push moves to another manifest. That is why a released image is named by digest: in the pod, in the manifests and in the signature, and the tag is left for people.',
      ),
    },
    ...more(
      text(
        'pull-policy',
        'Тег влияет и на то, когда узел вообще идёт в реестр. Если `imagePullPolicy` не задан, Kubernetes ставит `Always` для тега `latest` и для образа без тега, а для остальных тегов и для дайджеста — `IfNotPresent`. С `IfNotPresent` узел, на котором уже есть `shop/web:1.4`, новую сборку под этим тегом не скачает, а соседний узел скачает, и в одном Deployment окажутся две разные сборки. Ссылка по дайджесту снимает вопрос: на всех узлах один и тот же образ.',
        'The tag also decides when the node goes to the registry at all. If `imagePullPolicy` is not set, Kubernetes uses `Always` for the tag `latest` and for an image without a tag, and `IfNotPresent` for other tags and for a digest. With `IfNotPresent` a node that already has `shop/web:1.4` does not pull the new build under that tag, while a neighbouring node does, and one Deployment ends up with two different builds. A reference by digest settles the question: every node runs the same image.',
      ),
      text(
        'gc',
        'Старые манифесты не исчезают сами. Удалить манифест можно запросом `DELETE /v2/<имя>/manifests/<дайджест>` (если реестр это разрешает), а место освобождает отдельный сборщик мусора: в Distribution это команда `registry garbage-collect`, которая удаляет блобы, на которые не ссылается ни один манифест. Пока сборщик не прошёл, образ по старому дайджесту можно скачать.',
        'Old manifests do not disappear by themselves. A manifest can be deleted with `DELETE /v2/<name>/manifests/<digest>` (if the registry allows it), and space is freed by a separate garbage collector: in Distribution it is the `registry garbage-collect` command, which removes blobs that no manifest refers to. Until the collector runs, the image can be pulled by the old digest.',
      ),
    ),
  ],
};
