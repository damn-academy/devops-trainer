// Lesson 5 «Что внутри и откуда: SBOM и аттестации» (deep.attestations).
// Portions: the SBOM and why it is kept beside the image; the attestation as
// a signed in-toto statement about a digest; attaching an SBOM; reading a
// verified SBOM and a provenance record. SLSA levels are under «Подробнее».

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, more, options, quiz, step, text } from '../shared';
import { M, src } from './sources';
import { ATTEST_LAB } from './tasks-attest';

export const ATTEST_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m10-sbom-why',
    bi('Зачем хранить SBOM рядом с образом, если состав можно узнать, скачав образ и посмотрев пакеты?', 'Why keep an SBOM beside the image if its contents can be learned by pulling the image and looking at the packages?'),
    options(
      bi('Чтобы по сотне образов за минуту ответить, где стоит уязвимая версия, не скачивая их, и чтобы состав был подписан тем, кто собирал.', 'To answer for a hundred images within a minute where a vulnerable version is installed, without pulling them, and to have the contents signed by whoever built them.'),
      [bi('SBOM ускоряет запуск контейнера: узел заранее знает, какие пакеты в образе, не проверяет каждый слой при распаковке и сразу запускает программу.', 'An SBOM makes the container start faster: the node knows in advance which packages the image has, so it does not check each layer while unpacking and starts the program at once.'), bi('Узел SBOM не читает вовсе: его читают сканеры, аудит и политики допуска.', 'The node does not read an SBOM at all: scanners, audits and admission policies read it.')],
    ),
    ['deep.sbom'],
  ),
  mcq(
    'deep.q.m10-attest-vs-file',
    bi('Чем аттестация SBOM лучше файла `sbom.json`, выложенного рядом с релизом?', 'How is an SBOM attestation better than a file `sbom.json` published next to the release?'),
    options(
      bi('Она подписана и называет дайджест образа, поэтому её нельзя подменить или выдать за SBOM другого образа.', 'It is signed and names the image digest, so it cannot be swapped or passed off as the SBOM of another image.'),
      [bi('Она сжата и занимает в реестре меньше места, поэтому сканеры читают её быстрее, чем большой файл JSON рядом с релизом.', 'It is compressed and takes less space in the registry, so scanners read it faster than a large JSON file next to the release.'), bi('Размер не главное. Файл рядом с релизом кто угодно может заменить, и он ничем не привязан к байтам образа.', 'Size is not the point. Anyone can replace a file next to a release, and nothing binds it to the image’s bytes.')],
    ),
    ['deep.attestation'],
  ),
];

export const attestations: Lesson = {
  id: 'deep.attestations',
  block: 'deep',
  title: bi('Что внутри и откуда: SBOM и аттестации', 'What is inside and where it came from: SBOMs and attestations'),
  summary: bi(
    'SBOM — список пакетов образа с версиями, запись о происхождении — кто, где и из какого коммита собрал образ. Аттестация делает из такого документа подписанное утверждение in-toto о дайджесте образа: его кладут в реестр рядом с подписью и проверяют тем же ключом. Проверенный SBOM позволяет найти уязвимую библиотеку во всех образах, не скачивая их, а запись о происхождении — потребовать в политике допуска, чтобы образ собрал свой CI из своей ветки.',
    'An SBOM is the list of an image’s packages with their versions; a provenance record says who built the image, where and from which commit. An attestation turns such a document into a signed in-toto statement about the image digest: it is put into the registry beside the signature and verified with the same key. A verified SBOM lets you find a vulnerable library in every image without pulling them, and a provenance record lets an admission policy require that the image was built by your own CI from your own branch.',
  ),
  introduces: ['deep.sbom', 'deep.attestation'],
  uses: ['deep.cosign', 'deep.referrers', 'deep.digest'],
  tier: 'core',
  minutes: 30,
  sources: src([M.attestVerify, M.intoto, M.cyclonedx, M.slsa, M.cosignSign]),
  sections: [
    text(
      'hook',
      'В пятницу вышло предупреждение об уязвимости в BusyBox: уязвимы версии до определённой. В кластере работает двести образов, и на вопрос «где у нас эта библиотека и какой версии» нужно ответить за час, а не за неделю. Скачивать и разбирать каждый образ долго, а образы, которые собирали другие команды, вообще непонятно как устроены. Ответ дают документы, которые сборка прикладывает к образу: перечень состава и запись о происхождении, подписанные тем же ключом, что и образ.',
      'On Friday a vulnerability advisory for BusyBox came out: versions before a certain one are vulnerable. Two hundred images run in the cluster, and the question “where do we have this library and in which version” must be answered within an hour, not a week. Pulling and taking apart every image is slow, and the images other teams built are not even clear in structure. The answer comes from documents the build attaches to the image: a bill of materials and a provenance record, signed with the same key as the image.',
      'hook',
    ),
    text(
      'sbom',
      '[[deep.sbom|SBOM]] (software bill of materials, перечень состава программ) — список пакетов и библиотек внутри образа с версиями и идентификаторами purl вроде `pkg:apk/alpine/busybox@1.37.0-r32?arch=x86`. Его составляет сборка: Syft, Trivy или BuildKit читают базу пакетного менеджера и файлы зависимостей и пишут результат в формате CycloneDX или SPDX. Сканеры уязвимостей сверяют такой список с базами уязвимостей, поэтому образ, к которому SBOM приложен, проверяется без скачивания, а при новом предупреждении достаточно пройти по уже собранным спискам. В складской картине SBOM — список ингредиентов на коробке.',
      'An [[deep.sbom|SBOM]] (software bill of materials) is the list of packages and libraries inside an image with their versions and purl identifiers such as `pkg:apk/alpine/busybox@1.37.0-r32?arch=x86`. The build produces it: Syft, Trivy or BuildKit read the package manager’s database and the dependency files and write the result in the CycloneDX or SPDX format. Vulnerability scanners match such a list against vulnerability databases, so an image with an SBOM attached is checked without being pulled, and when a new advisory comes out it is enough to go through the lists already collected. In the warehouse picture an SBOM is the list of ingredients on the box.',
    ),
    text(
      'attestation',
      'Список сам по себе ничего не доказывает: файл `sbom.json` рядом с релизом может заменить кто угодно. Поэтому его превращают в [[deep.attestation|аттестацию]] — подписанное утверждение в формате in-toto. В утверждении три части: `subject` с дайджестом образа, `predicateType` с типом утверждения (`https://cyclonedx.org/bom` для SBOM в CycloneDX, `https://slsa.dev/provenance/v1` для записи о происхождении) и сам документ в `predicate`. Утверждение кладут в тот же конверт DSSE, что и простую подпись из прошлого урока, и в реестр оно попадает так же, артефактом, который ссылается на образ.\n\nКоманда `cosign attest` создаёт аттестацию, а `cosign verify-attestation` проверяет подпись и печатает конверт: утверждение в поле `payload`, закодированное base64.',
      'A list proves nothing by itself: anyone can replace a file `sbom.json` next to a release. That is why it is turned into an [[deep.attestation|attestation]], a signed statement in the in-toto format. A statement has three parts: `subject` with the image digest, `predicateType` with the type of the statement (`https://cyclonedx.org/bom` for an SBOM in CycloneDX, `https://slsa.dev/provenance/v1` for a provenance record) and the document itself in `predicate`. The statement goes into the same DSSE envelope as the plain signature of the previous lesson, and it reaches the registry the same way, as an artifact that points at the image.\n\n`cosign attest` makes an attestation, and `cosign verify-attestation` verifies the signature and prints the envelope: the statement is in the `payload` field, base64-encoded.',
    ),
    step('try-attest', ATTEST_LAB, ['attest'], {
      intro: bi(
        'В реестре учебной машины к `shop/web:1.4` уже прикреплены подпись CI, SBOM и запись о происхождении. У вас есть своя пара ключей `/root/cosign.key` и `/root/cosign.pub`, как после прошлого урока, и открытый ключ CI `/root/ci.pub`.',
        'In the lab machine’s registry `shop/web:1.4` already has the CI’s signature, an SBOM and a provenance record attached. You have your own key pair `/root/cosign.key` and `/root/cosign.pub`, as after the previous lesson, and the CI’s public key `/root/ci.pub`.',
      ),
    }),
    step('try-version', ATTEST_LAB, ['version']),
    text(
      'provenance',
      'Запись о происхождении (provenance) в формате SLSA отвечает на вопрос, откуда взялся образ. В ней записаны тип сборки, входные параметры (репозиторий и ветка), разрешённые зависимости с хешем коммита (`resolvedDependencies`) и сведения о запуске: кто собирал (`builder.id`) и какое это было задание. Если запись создаёт сама платформа CI, а не скрипт, который может поправить любой разработчик, ей можно доверять больше: так устроены уровни SLSA. Политика допуска может прочитать такую запись и пустить в кластер только образы, собранные общим сборщиком из ветки main.',
      'A provenance record in the SLSA format answers the question of where an image came from. It records the build type, the external parameters (the repository and the branch), the resolved dependencies with the commit hash (`resolvedDependencies`) and the run details: who built it (`builder.id`) and which job it was. If the CI platform itself creates the record, rather than a script any developer can edit, the record deserves more trust: this is what the SLSA levels are about. An admission policy can read such a record and let into the cluster only images built by the shared builder from the main branch.',
    ),
    step('try-commit', ATTEST_LAB, ['commit']),
    quiz('quiz-attest', 'deep.q.m10-sbom-why', 'deep.q.m10-attest-vs-file'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'SBOM — список пакетов образа с версиями, запись о происхождении — кто, где и из какого коммита собрал образ. Аттестация делает из такого документа подписанное утверждение in-toto о дайджесте образа: его кладут в реестр рядом с подписью и проверяют тем же ключом. Проверенный SBOM позволяет найти уязвимую библиотеку во всех образах, не скачивая их, а запись о происхождении — потребовать в политике допуска, чтобы образ собрал свой CI из своей ветки.',
        'An SBOM is the list of an image’s packages with their versions; a provenance record says who built the image, where and from which commit. An attestation turns such a document into a signed in-toto statement about the image digest: it is put into the registry beside the signature and verified with the same key. A verified SBOM lets you find a vulnerable library in every image without pulling them, and a provenance record lets an admission policy require that the image was built by your own CI from your own branch.',
      ),
    },
    ...more(
      text(
        'slsa-levels',
        'SLSA (Supply-chain Levels for Software Artifacts) описывает уровни доверия к сборке. На первом уровне запись о происхождении просто существует. На втором её создаёт и подписывает платформа сборки, а не сам проект. На третьем сборка идёт в изолированной среде, где задание одной сборки не может повлиять на другую и не имеет доступа к ключу, которым подписывают запись. GitHub Actions с `actions/attest-build-provenance` и GitLab CI с включённой записью о происхождении дают второй уровень без дополнительной работы.',
        'SLSA (Supply-chain Levels for Software Artifacts) describes levels of trust in a build. At level 1 a provenance record simply exists. At level 2 the build platform, not the project itself, creates and signs it. At level 3 the build runs in an isolated environment where one build’s job cannot affect another and has no access to the key that signs the record. GitHub Actions with `actions/attest-build-provenance` and GitLab CI with provenance enabled give level 2 with no extra work.',
      ),
      text(
        'syft',
        'В учебной машине SBOM уже собран, потому что Syft и Trivy для 32-разрядного x86 не выпускаются. На своей машине SBOM образа составляет `syft registry.lab/shop/web:1.4 -o cyclonedx-json`, а `syft attest` или связка `syft … > sbom.json && cosign attest --predicate sbom.json` сразу прикрепляет его к образу. BuildKit делает то же при сборке с флагом `--sbom=true`.',
        'In the lab machine the SBOM is already made, because Syft and Trivy are not released for 32-bit x86. On your own machine `syft registry.lab/shop/web:1.4 -o cyclonedx-json` produces an image’s SBOM, and `syft attest`, or `syft … > sbom.json && cosign attest --predicate sbom.json`, attaches it to the image right away. BuildKit does the same when building with the `--sbom=true` flag.',
      ),
    ),
  ],
};
