// Tasks of lesson 2 «Реестр: теги переезжают, дайджесты нет»
// (deep.registry-tags). The registry registry.lab holds shop/web 1.3 and 1.4;
// `lab-oci rebuild` plays the team's CI, which builds 1.4 again and pushes it
// under the same tag. The probe reads the tags straight from the registry's
// storage and the digest 1.4 started with.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { anyOut, deepLab, tag, type DeepGoal } from '../lab';
import { after, ansLine, hex, ociMachine, origLine, printed, tagLine } from './machine';

const P = 'reg';
const t = (f: Facts, k: string) => tag(f, P, k);
const rebuilt = (f: Facts) => Number(t(f, 'build') || 1) >= 2;

export const REGISTRY_TASKS: DeepGoal[] = [
  {
    id: 'ask',
    prompt: bi(
      'Спросите реестр по HTTP, на какой манифест сейчас указывает тег `1.4` образа `shop/web`: запросите заголовки ответа на адрес `https://registry.lab/v2/shop/web/manifests/1.4` и найдите среди них дайджест.',
      'Ask the registry over HTTP which manifest the tag `1.4` of the image `shop/web` points at now: request the response headers of `https://registry.lab/v2/shop/web/manifests/1.4` and find the digest among them.',
    ),
    concepts: ['deep.registry'],
    reads: [P],
    term: true,
    check: {
      when: (f) => !!t(f, 'orig') && anyOut(f, new RegExp(`docker-content-digest:\\s*${t(f, 'orig')}`, 'i')),
      fail: [
        {
          if: (f) => anyOut(f, /MANIFEST_UNKNOWN|HTTP\/[0-9.]+ 404/),
          say: bi('Реестр ответил 404: клиент не сказал в заголовке `Accept`, что понимает манифест OCI. Добавьте `-H \'Accept: application/vnd.oci.image.manifest.v1+json\'`.', 'The registry answered 404: the client did not say in the `Accept` header that it understands an OCI manifest. Add `-H \'Accept: application/vnd.oci.image.manifest.v1+json\'`.'),
        },
      ],
    },
    docRef: { url: 'https://github.com/opencontainers/distribution-spec/blob/main/spec.md#pulling-manifests', label: 'OCI Distribution · Pulling manifests' },
    hints: {
      H1: bi('`curl -I` выводит только заголовки ответа. Реестр отдаёт манифест OCI, только если клиент перечислил его тип в заголовке `Accept`.', '`curl -I` prints only the response headers. The registry returns an OCI manifest only when the client lists its type in the `Accept` header.'),
      H2: bi("`curl -sI -H 'Accept: application/vnd.oci.image.manifest.v1+json' https://registry.lab/v2/shop/web/manifests/1.4`", "`curl -sI -H 'Accept: application/vnd.oci.image.manifest.v1+json' https://registry.lab/v2/shop/web/manifests/1.4`"),
    },
  },
  {
    id: 'copy',
    prompt: bi(
      'Скопируйте образ `shop/web:1.4` в репозиторий `team/web` под тем же тегом командой `crane copy` и сравните дайджесты двух ссылок командой `crane digest`.',
      'Copy the image `shop/web:1.4` into the repository `team/web` under the same tag with `crane copy` and compare the digests of the two references with `crane digest`.',
    ),
    concepts: ['deep.registry', 'deep.digest'],
    reads: [P],
    term: true,
    check: { when: (f) => !!t(f, 'team') && (t(f, 'team') === t(f, 'orig') || t(f, 'team') === t(f, 'web14')) && printed(f, t(f, 'team')) },
    explain: bi(
      'Копия получила тот же дайджест, потому что байты манифеста те же. Реестр не стал хранить слои второй раз: в его хранилище блоб лежит один раз по своему дайджесту, а у репозитория `team/web` появились только ссылки на него.',
      'The copy got the same digest because the manifest’s bytes are the same. The registry did not store the layers a second time: in its storage a blob lies once under its digest, and the repository `team/web` only got links to it.',
    ),
  },
  {
    id: 'save',
    prompt: bi(
      'Через минуту CI команды пересоберёт `1.4`. Сохраните в файл `/root/before` дайджест, на который тег `1.4` указывает сейчас.',
      'In a minute the team’s CI will rebuild `1.4`. Save into the file `/root/before` the digest the tag `1.4` points at now.',
    ),
    concepts: ['deep.digest'],
    reads: [P],
    check: {
      when: (f) => !!t(f, 'orig') && t(f, 'before') === t(f, 'orig'),
      fail: [{ if: (f) => !!t(f, 'before') && rebuilt(f) && t(f, 'before') === t(f, 'web14'), say: bi('В файле дайджест новой сборки: тег уже переехал. Старый дайджест вы видели в ответе реестра в первом задании.', 'The file holds the digest of the new build: the tag has already moved. You saw the old digest in the registry’s answer in the first task.') }],
    },
  },
  {
    id: 'rebuild',
    prompt: bi(
      'Запустите сборку командой `lab-oci rebuild registry.lab/shop/web:1.4`: она делает то, что делает CI при каждом коммите в main. Снова спросите у реестра дайджест тега `1.4`.',
      'Start the build with `lab-oci rebuild registry.lab/shop/web:1.4`: it does what CI does on every commit to main. Ask the registry for the digest of the tag `1.4` again.',
    ),
    concepts: ['deep.registry'],
    reads: [P],
    term: true,
    check: { when: (f) => rebuilt(f) && !!t(f, 'web14') && t(f, 'web14') !== t(f, 'orig') && after(f, /CI: built registry\.lab\/shop\/web:1\.4 again/).some((o) => o.includes(t(f, 'web14')) || o.includes(hex(t(f, 'web14')))) },
  },
  {
    id: 'old',
    prompt: bi(
      'Тег `1.4` теперь указывает на новую сборку. Достаньте из старой сборки, по дайджесту из `/root/before`, файл `www/index.html` и посмотрите, какой номер сборки на странице.',
      'The tag `1.4` now points at the new build. From the old build, by the digest in `/root/before`, extract the file `www/index.html` and see which build number is on the page.',
    ),
    concepts: ['deep.digest'],
    reads: [P],
    term: true,
    after: true,
    check: {
      when: (f) => rebuilt(f) && after(f, /CI: built registry\.lab\/shop\/web:1\.4 again/).some((o) => /<p>build 1<\/p>/.test(o)),
      fail: [{ if: (f) => after(f, /CI: built/).some((o) => /<p>build [2-9]<\/p>/.test(o)), say: bi('Это страница новой сборки: по тегу реестр отдаёт то, на что тег указывает сейчас. Обратитесь к образу по дайджесту: `registry.lab/shop/web@sha256:…`.', 'This is the page of the new build: by tag the registry returns what the tag points at now. Refer to the image by digest: `registry.lab/shop/web@sha256:…`.') }],
    },
    hints: {
      H1: bi('`crane export` выгружает файловую систему образа одним архивом tar на стандартный вывод.', '`crane export` writes the image’s filesystem as one tar archive to standard output.'),
      H2: bi('`crane export registry.lab/shop/web@$(cat /root/before) - | tar -xO www/index.html`', '`crane export registry.lab/shop/web@$(cat /root/before) - | tar -xO www/index.html`'),
    },
  },
  {
    id: 'history',
    prompt: bi(
      'Реестр помнит, на какие манифесты тег указывал раньше. Найдите это в его хранилище: каталог `/run/registry/docker/registry/v2/repositories/shop/web/_manifests/tags/1.4`.',
      'The registry remembers which manifests a tag pointed at before. Find this in its storage: the directory `/run/registry/docker/registry/v2/repositories/shop/web/_manifests/tags/1.4`.',
    ),
    concepts: ['deep.registry'],
    reads: [P],
    term: true,
    check: { when: (f) => rebuilt(f) && !!t(f, 'orig') && anyOut(f, new RegExp(hex(t(f, 'orig')))) && anyOut(f, new RegExp(hex(t(f, 'web14')))) && anyOut(f, /current|index/) },
    explain: bi(
      'В `current/link` записан дайджест, на который тег указывает сейчас, а в `index/sha256` лежат все манифесты, на которые он когда-либо указывал. Тег — это одна строка в файле, и `crane copy` или `docker push` перезаписывает её. Старый манифест при этом никуда не делся и доступен по дайджесту, пока его не удалит сборщик мусора реестра.',
      '`current/link` holds the digest the tag points at now, and `index/sha256` holds every manifest it ever pointed at. A tag is one line in a file, and `crane copy` or `docker push` overwrites it. The old manifest has not gone anywhere and is reachable by digest until the registry’s garbage collector removes it.',
    ),
  },
];

export const REGISTRY_LAB = deepLab({
  id: 'registry-tags',
  machines: [ociMachine(['web'])],
  probes: [
    {
      id: P,
      on: 'host',
      cmd: [
        tagLine('web14', 'shop/web', '1.4'),
        origLine('orig', '1.4'),
        tagLine('team', 'team/web', '1.4'),
        'echo "@build $(cat /run/lab-oci/build-1.4 2>/dev/null)"',
        ansLine('before', '/root/before'),
      ].join('\n'),
    },
  ],
  tasks: REGISTRY_TASKS,
});
