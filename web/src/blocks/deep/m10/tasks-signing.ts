// Tasks of lesson 4 «Подпись образа: cosign, ключи и keyless» (deep.signing).
// The registry holds shop/web 1.3 (unsigned) and 1.4, signed by the CI key;
// its public key is /root/ci.pub. The learner makes a key pair, verifies the
// CI's signature, signs 1.3 by digest, finds where the signature lives and,
// at the experienced level, checks the DSSE envelope by hand with openssl.
// Then CI rebuilds 1.3 and the signature stays with the old digest.
//
// The probe checks a signature the way cosign does, but without Go: the
// referrers of the digest are read from the registry's storage and the DSSE
// envelope of each is verified with openssl against /root/cosign.pub.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { anyOut, deepLab, has, tag, type DeepGoal } from '../lab';
import { OFFLINE_SIGN, OFFLINE_VERIFY, PASSWORD_NOTE, PT, after, hex, ociMachine, origLine, printed, sigLines, sigTypes } from './machine';

const P = 'sig';
const orig13 = (f: Facts) => tag(f, P, 'orig13');
const mine = (f: Facts) => sigTypes(f, P, 'mine');
const rebuilt = (f: Facts) => Number(tag(f, P, 'build13') || 1) >= 2;
const VERIFIED = /The signatures were verified against the specified public key/;

export const SIGNING_TASKS: DeepGoal[] = [
  {
    id: 'keys',
    prompt: bi(
      `Создайте в каталоге \`/root\` пару ключей cosign командой \`cosign generate-key-pair\`. ${PASSWORD_NOTE.ru}`,
      `Create a cosign key pair in the directory \`/root\` with \`cosign generate-key-pair\`. ${PASSWORD_NOTE.en}`,
    ),
    concepts: ['deep.cosign'],
    reads: [P],
    check: { when: (f) => /ENCRYPTED SIGSTORE PRIVATE KEY/.test(tag(f, P, 'key')) && has(f, P, 'pub') },
  },
  {
    id: 'verify',
    prompt: bi(
      `Проверьте подпись CI на образе \`registry.lab/shop/web:1.4\` открытым ключом \`/root/ci.pub\`. Журнала прозрачности в учебной машине нет, поэтому к \`cosign verify\` добавьте \`${OFFLINE_VERIFY}\`. Потом проверьте тем же ключом образ \`1.3\`.`,
      `Verify the CI’s signature on the image \`registry.lab/shop/web:1.4\` with the public key \`/root/ci.pub\`. The lab machine has no transparency log, so add \`${OFFLINE_VERIFY}\` to \`cosign verify\`. Then verify the image \`1.3\` with the same key.`,
    ),
    concepts: ['deep.cosign'],
    reads: [P],
    term: true,
    check: {
      when: (f) => anyOut(f, VERIFIED) && anyOut(f, /no signatures found/),
      fail: [
        { if: (f) => anyOut(f, /tlog|transparency log|rekor/i) && !anyOut(f, VERIFIED), say: bi(`cosign пытается проверить запись в журнале прозрачности, которого здесь нет. Добавьте \`${OFFLINE_VERIFY}\`.`, `cosign tries to check an entry in the transparency log, which is not here. Add \`${OFFLINE_VERIFY}\`.`) },
        { if: (f) => anyOut(f, VERIFIED) && !anyOut(f, /no signatures found/), say: bi('Подпись на `1.4` проверена. Теперь проверьте тем же ключом образ `1.3`.', 'The signature on `1.4` is verified. Now verify the image `1.3` with the same key.') },
      ],
    },
    hints: { H2: bi(`\`cosign verify --key /root/ci.pub ${OFFLINE_VERIFY} registry.lab/shop/web:1.4\``, `\`cosign verify --key /root/ci.pub ${OFFLINE_VERIFY} registry.lab/shop/web:1.4\``) },
  },
  {
    id: 'sign',
    prompt: bi(
      `Подпишите своим ключом образ \`shop/web:1.3\`, назвав его по дайджесту, а не по тегу. Без журнала прозрачности подпись создают с флагами \`${OFFLINE_SIGN}\`. Проверьте подпись своим открытым ключом.`,
      `Sign the image \`shop/web:1.3\` with your key, naming it by digest rather than by tag. Without a transparency log a signature is made with the flags \`${OFFLINE_SIGN}\`. Verify the signature with your public key.`,
    ),
    concepts: ['deep.cosign', 'deep.digest'],
    reads: [P],
    term: true,
    check: {
      when: (f) => mine(f).includes(PT.sign) && anyOut(f, VERIFIED),
      fail: [{ if: (f) => mine(f).includes(PT.sign), say: bi('Подпись в реестре есть. Проверьте её командой `cosign verify` со своим открытым ключом `/root/cosign.pub`.', 'The signature is in the registry. Verify it with `cosign verify` and your public key `/root/cosign.pub`.') }],
    },
    hints: {
      H1: bi('Дайджест образа даёт `crane digest`, а ссылка по дайджесту пишется через `@`.', '`crane digest` gives the image’s digest, and a reference by digest is written with `@`.'),
      H2: bi(`\`cosign sign --key /root/cosign.key ${OFFLINE_SIGN} registry.lab/shop/web@$(crane digest registry.lab/shop/web:1.3)\``, `\`cosign sign --key /root/cosign.key ${OFFLINE_SIGN} registry.lab/shop/web@$(crane digest registry.lab/shop/web:1.3)\``),
    },
  },
  {
    id: 'where',
    prompt: bi(
      'Найдите, где подпись лежит в реестре: выведите список тегов репозитория `shop/web` командой `crane ls` и посмотрите на подписи образа командой `cosign tree`.',
      'Find where the signature lives in the registry: list the tags of the repository `shop/web` with `crane ls` and look at the image’s signatures with `cosign tree`.',
    ),
    concepts: ['deep.referrers'],
    reads: [P],
    term: true,
    check: { when: (f) => !!orig13(f) && mine(f).length > 0 && printed(f, `sha256-${hex(orig13(f))}`) && anyOut(f, /via OCI referrer/) },
    explain: bi(
      'Подпись — отдельный артефакт в том же репозитории, а не часть образа: образ остался прежним, и его дайджест не изменился. Реестр учебной машины не поддерживает адрес `referrers` из OCI 1.1, поэтому cosign записал список артефактов образа индексом под тегом `sha256-<дайджест образа>`.',
      'The signature is a separate artifact in the same repository, not part of the image: the image stayed the same, and its digest did not change. The lab’s registry does not support the `referrers` address of OCI 1.1, so cosign wrote the list of the image’s artifacts as an index under the tag `sha256-<image digest>`.',
    ),
  },
  {
    id: 'manual',
    prompt: bi(
      'Проверьте свою подпись без cosign. Скачайте бандл подписи (`cosign download attestation`), достаньте из конверта DSSE поля `payload` и `sig`, соберите строку PAE и проверьте подпись командой `openssl dgst -sha256 -verify`.',
      'Verify your signature without cosign. Download the signature bundle (`cosign download attestation`), take the fields `payload` and `sig` out of the DSSE envelope, build the PAE string and verify the signature with `openssl dgst -sha256 -verify`.',
    ),
    concepts: ['deep.cosign'],
    reads: [P],
    term: true,
    check: { when: (f) => mine(f).length > 0 && anyOut(f, /^Verified OK$/m) },
    docRef: { url: 'https://github.com/secure-systems-lab/dsse/blob/master/protocol.md', label: 'DSSE · PAE' },
    hints: {
      H1: bi('Подписаны не сами данные, а строка `DSSEv1 <длина типа> <тип> <длина данных> <данные>`. Подпись в поле `sig` закодирована base64, внутри неё ASN.1 DER, который openssl понимает как есть.', 'What is signed is not the data itself but the string `DSSEv1 <type length> <type> <data length> <data>`. The signature in the `sig` field is base64-encoded, and inside it is ASN.1 DER, which openssl reads as it is.'),
      H2: bi(
        "`cosign download attestation registry.lab/shop/web@$(crane digest registry.lab/shop/web:1.3) | head -n 1 > b.json; jq -r .dsseEnvelope.payload b.json | base64 -d > p.json; jq -r '.dsseEnvelope.signatures[0].sig' b.json | base64 -d > s.der; t=$(jq -r .dsseEnvelope.payloadType b.json); printf 'DSSEv1 %d %s %d ' ${#t} $t $(wc -c < p.json) > pae; cat p.json >> pae; openssl dgst -sha256 -verify /root/cosign.pub -signature s.der pae`",
        "`cosign download attestation registry.lab/shop/web@$(crane digest registry.lab/shop/web:1.3) | head -n 1 > b.json; jq -r .dsseEnvelope.payload b.json | base64 -d > p.json; jq -r '.dsseEnvelope.signatures[0].sig' b.json | base64 -d > s.der; t=$(jq -r .dsseEnvelope.payloadType b.json); printf 'DSSEv1 %d %s %d ' ${#t} $t $(wc -c < p.json) > pae; cat p.json >> pae; openssl dgst -sha256 -verify /root/cosign.pub -signature s.der pae`",
      ),
    },
  },
  {
    id: 'rebuild',
    prompt: bi(
      'CI пересобирает `1.3`: выполните `lab-oci rebuild registry.lab/shop/web:1.3`. Снова проверьте своим ключом образ по тегу `1.3`, а потом по дайджесту, который вы подписали.',
      'CI rebuilds `1.3`: run `lab-oci rebuild registry.lab/shop/web:1.3`. Verify the image by the tag `1.3` with your key again, and then by the digest you signed.',
    ),
    concepts: ['deep.cosign', 'deep.digest'],
    reads: [P],
    term: true,
    after: true,
    check: {
      when: (f) => {
        const later = after(f, /CI: built registry\.lab\/shop\/web:1\.3 again/);
        return rebuilt(f) && later.some((o) => /no signatures found/.test(o)) && later.some((o) => VERIFIED.test(o));
      },
      fail: [{ if: (f) => rebuilt(f) && !after(f, /CI: built registry\.lab\/shop\/web:1\.3 again/).some((o) => VERIFIED.test(o)), say: bi('Проверьте ещё образ по дайджесту, который вы подписали: ссылка вида `registry.lab/shop/web@sha256:…`.', 'Also verify the image by the digest you signed: a reference of the form `registry.lab/shop/web@sha256:…`.') }],
    },
    explain: bi(
      'Подпись относится к дайджесту, поэтому новая сборка под тегом `1.3` осталась без подписи, а старая по-прежнему подписана. Проверять по тегу бессмысленно: между проверкой и скачиванием на узле тег может переехать. Поэтому политика допуска сначала превращает тег в дайджест, проверяет подпись этого дайджеста и подставляет его в под.',
      'A signature belongs to a digest, so the new build under the tag `1.3` is unsigned, while the old one is still signed. Verifying by tag makes no sense: the tag may move between the check and the pull on the node. That is why an admission policy first turns the tag into a digest, verifies the signature of that digest and puts it into the pod.',
    ),
  },
];

export const SIGNING_LAB = deepLab({
  id: 'signing',
  machines: [ociMachine(['web', 'signed', 'cipub'])],
  probes: [
    {
      id: P,
      on: 'host',
      cmd: [
        origLine('orig13', '1.3'),
        'echo "@key $(head -n 1 /root/cosign.key 2>/dev/null)"',
        '[ -s /root/cosign.pub ] && echo @pub',
        sigLines('mine', 'shop/web', '$(cat /run/lab-oci/orig-1.3 2>/dev/null)', ['/root/cosign.pub']),
        'echo "@build13 $(cat /run/lab-oci/build-1.3 2>/dev/null)"',
      ].join('\n'),
    },
  ],
  tasks: SIGNING_TASKS,
});
