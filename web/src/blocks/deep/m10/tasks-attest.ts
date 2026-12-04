// Tasks of lesson 5 «Что внутри и откуда: SBOM и аттестации»
// (deep.attestations). shop/web:1.4 carries the CI's signature and two
// attestations made with the CI key: a CycloneDX SBOM of its base layer and
// SLSA provenance naming the commit and the builder. The learner already has
// a key pair (/root/cosign.key, made by the setup as in the signing lesson)
// and the SBOM the build left for 1.3 (/root/build/web-1.3.cdx.json).

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { anyOut, deepLab, tag, type DeepGoal } from '../lab';
import { OFFLINE_SIGN, OFFLINE_VERIFY, PASSWORD_NOTE, PT, ansLine, ociMachine, sigLines, sigTypes } from './machine';

const P = 'att';
/** The commit and builder the seed's provenance names (scripts/lab-deep/lab-oci, scene `attested`). */
export const CI_COMMIT = '3f9c2e1a7b54d0c8e6f2a9b1c4d7e0f3a6b9c2d5';
export const CI_BUILDER = 'https://git.lab/ci/runners/shared';
const mine = (f: Facts) => sigTypes(f, P, 'mine');

/** The version of a package of the base layer, as the SBOM records it (read from the apk database). */
export const pkgVersion = (pkg: string) => `awk -v p=${pkg} '/^P:/{n=substr($0,3)} /^V:/{if(n==p){print substr($0,3); exit}}' /lib/apk/db/installed`;

export const ATTEST_TASKS: DeepGoal[] = [
  {
    id: 'attest',
    prompt: bi(
      `Сборка оставила SBOM образа \`shop/web:1.3\` в файле \`/root/build/web-1.3.cdx.json\`. Прикрепите его к образу аттестацией типа \`cyclonedx\`, подписав своим ключом \`/root/cosign.key\` и назвав образ по дайджесту. ${PASSWORD_NOTE.ru}`,
      `The build left the SBOM of the image \`shop/web:1.3\` in the file \`/root/build/web-1.3.cdx.json\`. Attach it to the image as an attestation of type \`cyclonedx\`, signed with your key \`/root/cosign.key\` and naming the image by digest. ${PASSWORD_NOTE.en}`,
    ),
    concepts: ['deep.attestation', 'deep.sbom'],
    reads: [P],
    check: {
      when: (f) => mine(f).includes(PT.sbom),
      fail: [{ if: (f) => mine(f).length > 0 && !mine(f).includes(PT.sbom), say: bi('К образу прикреплено что-то другое: проверьте тип, нужен `--type cyclonedx`.', 'Something else is attached to the image: check the type, it must be `--type cyclonedx`.') }],
    },
    hints: {
      H1: bi(`Аттестацию создаёт \`cosign attest\` с флагами \`--type\` и \`--predicate\`, без журнала прозрачности — с теми же \`${OFFLINE_SIGN}\`.`, `An attestation is made by \`cosign attest\` with the flags \`--type\` and \`--predicate\`, and without a transparency log with the same \`${OFFLINE_SIGN}\`.`),
      H2: bi(
        `\`cosign attest --key /root/cosign.key ${OFFLINE_SIGN} --type cyclonedx --predicate /root/build/web-1.3.cdx.json registry.lab/shop/web@$(crane digest registry.lab/shop/web:1.3)\``,
        `\`cosign attest --key /root/cosign.key ${OFFLINE_SIGN} --type cyclonedx --predicate /root/build/web-1.3.cdx.json registry.lab/shop/web@$(crane digest registry.lab/shop/web:1.3)\``,
      ),
    },
  },
  {
    id: 'version',
    prompt: bi(
      'Вышло предупреждение об уязвимости в BusyBox. Узнайте из SBOM, который CI прикрепил к `shop/web:1.4`, какая версия пакета `busybox` в этом образе, и запишите её в файл `/root/busybox.version`. Аттестацию проверяйте ключом CI `/root/ci.pub`: непроверенному SBOM верить нельзя.',
      'A vulnerability advisory for BusyBox came out. Find out from the SBOM that CI attached to `shop/web:1.4` which version of the package `busybox` this image has, and write it into the file `/root/busybox.version`. Verify the attestation with the CI key `/root/ci.pub`: an unverified SBOM cannot be trusted.',
    ),
    concepts: ['deep.sbom', 'deep.attestation'],
    reads: [P],
    term: true,
    check: {
      when: (f) => !!tag(f, P, 'bb') && tag(f, P, 'ans-bb') === tag(f, P, 'bb') && anyOut(f, /"payloadType"/),
      fail: [{ if: (f) => tag(f, P, 'ans-bb') === tag(f, P, 'bb') && !anyOut(f, /"payloadType"/), say: bi('Версия верная, но вы прочитали её не из проверенной аттестации. Выведите её через `cosign verify-attestation` с ключом CI.', 'The version is right, but you did not read it from a verified attestation. Get it through `cosign verify-attestation` with the CI key.') }],
    },
    hints: {
      H1: bi(`\`cosign verify-attestation --key /root/ci.pub ${OFFLINE_VERIFY} --type cyclonedx …\` печатает конверт JSON. Поле \`payload\` закодировано base64, в нём утверждение in-toto, а SBOM — в его поле \`predicate\`.`, `\`cosign verify-attestation --key /root/ci.pub ${OFFLINE_VERIFY} --type cyclonedx …\` prints a JSON envelope. Its \`payload\` field is base64-encoded and holds an in-toto statement, and the SBOM is in its \`predicate\` field.`),
      H2: bi(
        `\`cosign verify-attestation --key /root/ci.pub ${OFFLINE_VERIFY} --type cyclonedx registry.lab/shop/web:1.4 | jq -r .payload | base64 -d | jq -r '.predicate.components[] | select(.name=="busybox") | .version' > /root/busybox.version\``,
        `\`cosign verify-attestation --key /root/ci.pub ${OFFLINE_VERIFY} --type cyclonedx registry.lab/shop/web:1.4 | jq -r .payload | base64 -d | jq -r '.predicate.components[] | select(.name=="busybox") | .version' > /root/busybox.version\``,
      ),
    },
  },
  {
    id: 'commit',
    prompt: bi(
      'Узнайте из записи о происхождении (тип `slsaprovenance1`), которую CI прикрепил к `shop/web:1.4`, из какого коммита собран образ, и запишите хеш коммита в файл `/root/commit`.',
      'Find out from the provenance record (type `slsaprovenance1`) that CI attached to `shop/web:1.4` which commit the image was built from, and write the commit hash into the file `/root/commit`.',
    ),
    concepts: ['deep.attestation'],
    reads: [P],
    check: { when: (f) => tag(f, P, 'ans-commit') === CI_COMMIT },
    hints: { H1: bi('Коммит записан в `predicate.buildDefinition.resolvedDependencies[].digest.gitCommit`.', 'The commit is in `predicate.buildDefinition.resolvedDependencies[].digest.gitCommit`.') },
    explain: bi(
      'SBOM отвечает на вопрос «что внутри», запись о происхождении — на вопрос «откуда это взялось»: репозиторий, коммит, сборщик и задание. Обе подписаны ключом CI и привязаны к дайджесту, поэтому их нельзя переложить на другой образ, а политика допуска может требовать, например, чтобы образ был собран общим сборщиком из ветки main.',
      'An SBOM answers “what is inside”, a provenance record answers “where did it come from”: the repository, the commit, the builder and the job. Both are signed with the CI key and bound to the digest, so they cannot be moved to another image, and an admission policy can require, for example, that the image was built by the shared builder from the main branch.',
    ),
  },
];

export const ATTEST_LAB = deepLab({
  id: 'attestations',
  machines: [ociMachine(['web', 'signed', 'attested', 'keys', 'sbom'])],
  probes: [
    {
      id: P,
      on: 'host',
      cmd: [
        sigLines('mine', 'shop/web', '$(cat /run/lab-oci/orig-1.3 2>/dev/null)', ['/root/cosign.pub']),
        `echo "@bb $(${pkgVersion('busybox')})"`,
        ansLine('ans-bb', '/root/busybox.version'),
        ansLine('ans-commit', '/root/commit'),
      ].join('\n'),
    },
  ],
  tasks: ATTEST_TASKS,
});
