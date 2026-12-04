// Practice lessons of module 10: a release done by hand (pin, sign, attach
// the SBOM, make the gate trust the team key) and an incident (the tag 1.4
// was overwritten by a build from outside CI). No chips and no hints with the
// answer: the goals say what must be true, the learner chooses the commands.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson } from '../../../core/types';
import { deepLab, has, tag, type DeepGoal } from '../lab';
import { explanations, lab, practiceLesson } from '../practice';
import { PASSWORD_NOTE, PT, ansLine, ociMachine, origLine, sigLines, sigTypes, tagLine } from './machine';
import { M, src } from './sources';

// ── the release ─────────────────────────────────────────────────────────

const R = 'rel';
const api = (f: Facts) => tag(f, R, 'api');
const relSigs = (f: Facts) => sigTypes(f, R, 'mine');

export const RELEASE_GOALS: DeepGoal[] = [
  {
    id: 'pin',
    prompt: bi(
      'В манифесте `/root/release/deploy.yaml` образ указан тегом `registry.lab/shop/api:2.0`. Сделайте так, чтобы при любой пересборке под этим тегом кластер запускал ту сборку, которая лежит в реестре сейчас.',
      'The manifest `/root/release/deploy.yaml` names the image by the tag `registry.lab/shop/api:2.0`. Make sure that, whatever gets rebuilt under this tag, the cluster runs the build that is in the registry now.',
    ),
    concepts: ['deep.digest'],
    reads: [R],
    check: {
      when: (f) => !!api(f) && new RegExp(`image:\\s*registry\\.lab/shop/api(:2\\.0)?@${api(f)}(\\s|$)`).test(tag(f, R, 'yaml')),
      fail: [{ if: (f) => /image:.*@sha256:/.test(tag(f, R, 'yaml')), say: bi('В манифесте дайджест, но не тот, на который сейчас указывает `shop/api:2.0`.', 'The manifest has a digest, but not the one `shop/api:2.0` points at now.') }],
    },
  },
  {
    id: 'sign',
    prompt: bi(`Подпишите выпускаемую сборку командным ключом \`/root/cosign.key\`. ${PASSWORD_NOTE.ru}`, `Sign the build being released with the team key \`/root/cosign.key\`. ${PASSWORD_NOTE.en}`),
    concepts: ['deep.cosign'],
    reads: [R],
    check: { when: (f) => relSigs(f).includes(PT.sign) },
  },
  {
    id: 'sbom',
    prompt: bi(
      'Сборка оставила SBOM в `/root/release/api.cdx.json`. Прикрепите его к выпускаемой сборке так, чтобы сканер мог убедиться, что список составил ваш CI и что он относится к этой сборке.',
      'The build left an SBOM in `/root/release/api.cdx.json`. Attach it to the build being released so that a scanner can make sure your CI made the list and that it belongs to this build.',
    ),
    concepts: ['deep.attestation', 'deep.sbom'],
    reads: [R],
    check: { when: (f) => relSigs(f).includes(PT.sbom) },
  },
  {
    id: 'gate',
    prompt: bi(
      'Вебхук допуска `lab-gate` доверяет пока только ключу CI. Сделайте так, чтобы он пропустил под из `/root/release/deploy.yaml`, и убедитесь в этом, отправив ему запрос AdmissionReview о поде с этим образом (образец запроса — `/lab/m10/review-web.json`).',
      'The admission webhook `lab-gate` trusts only the CI key so far. Make it admit the pod of `/root/release/deploy.yaml`, and make sure of it by sending it an AdmissionReview request about a pod with this image (a sample request is `/lab/m10/review-web.json`).',
    ),
    concepts: ['deep.image-policy'],
    reads: [R],
    check: {
      when: (f) => has(f, R, 'trusted') && relSigs(f).includes(PT.sign) && has(f, R, 'admitted'),
      fail: [{ if: (f) => !has(f, R, 'trusted'), say: bi('Вебхук не доверяет командному ключу.', 'The webhook does not trust the team key.') }],
    },
    explain: bi(
      'Выпуск — это четыре факта о дайджесте: манифест называет его, ключ команды его подписал, SBOM привязан к нему подписью, а политика кластера доверяет этому ключу. Каждый факт проверяется отдельно, и ни один не держится на теге.',
      'A release is four facts about a digest: the manifest names it, the team key signed it, the SBOM is bound to it by a signature, and the cluster’s policy trusts that key. Each fact is checked separately, and none of them rests on a tag.',
    ),
  },
];

export const RELEASE_LAB = deepLab({
  id: 'm10.release',
  machines: [ociMachine(['keys', 'api', 'gate'])],
  probes: [
    {
      id: R,
      on: 'host',
      cmd: [
        origLine('api', 'api'),
        'echo "@yaml $(grep -E \'^[[:space:]]*image:\' /root/release/deploy.yaml 2>/dev/null | tr \'\\n\' \' \')"',
        sigLines('mine', 'shop/api', '$(cat /run/lab-oci/orig-api 2>/dev/null)', ['/root/cosign.pub']),
        'for k in /etc/lab-gate/keys/*.pub; do [ -s "$k" ] && cmp -s "$k" /root/cosign.pub && echo @trusted; done; true',
        // lab-gate logs every image it admitted: `allow <uid> <image>…`.
        "grep -q '^allow .*registry.lab/shop/api' /var/log/lab-gate.log 2>/dev/null && echo @admitted; true",
      ].join('\n'),
    },
  ],
  tasks: RELEASE_GOALS,
});

// ── the incident ────────────────────────────────────────────────────────

const I = 'inc';
const signed14 = (f: Facts) => tag(f, I, 'signed');

export const INCIDENT_GOALS: DeepGoal[] = [
  {
    id: 'find',
    prompt: bi(
      'Ночью кто-то отправил в реестр `shop/web:1.4` не из CI, и вебхук перестал пускать поды с этим тегом. Найдите в реестре дайджест сборки `1.4`, которую подписал CI (открытый ключ CI — `/root/ci.pub`), и запишите его в `/root/signed.digest`.',
      'At night someone pushed `shop/web:1.4` to the registry from outside CI, and the webhook stopped admitting pods with this tag. Find in the registry the digest of the `1.4` build that CI signed (the CI’s public key is `/root/ci.pub`), and write it into `/root/signed.digest`.',
    ),
    concepts: ['deep.referrers', 'deep.cosign'],
    reads: [I],
    check: {
      when: (f) => !!signed14(f) && tag(f, I, 'ans-signed') === signed14(f),
      fail: [{ if: (f) => !!tag(f, I, 'ans-signed') && tag(f, I, 'ans-signed') === tag(f, I, 'now'), say: bi('Это дайджест, на который тег указывает сейчас, то есть чужой сборки.', 'This is the digest the tag points at now, that is, the stranger’s build.') }],
    },
  },
  {
    id: 'restore',
    prompt: bi('Верните тег `1.4` на подписанную сборку, ничего не пересобирая.', 'Move the tag `1.4` back to the signed build without rebuilding anything.'),
    concepts: ['deep.registry'],
    reads: [I],
    check: { when: (f) => !!signed14(f) && tag(f, I, 'now') === signed14(f) },
  },
  {
    id: 'who',
    prompt: bi(
      'К чужой сборке прикреплена запись о происхождении, подписанная неизвестным ключом. Прочитайте её и запишите в `/root/intruder.builder` адрес сборщика, который в ней назван.',
      'The stranger’s build has a provenance record attached, signed with an unknown key. Read it and write into `/root/intruder.builder` the address of the builder it names.',
    ),
    concepts: ['deep.attestation', 'deep.referrers'],
    reads: [I],
    check: { when: (f) => tag(f, I, 'ans-who') === 'https://ci.example.net/runners/laptop-17' },
    explain: bi(
      'Подпись CI осталась у старого дайджеста, поэтому найти его можно по артефактам в реестре, а вернуть тег — одной командой, не трогая сборку. Запись о происхождении чужой сборки подписана ключом, которому никто не доверяет, и её можно прочитать, но нельзя ей верить: она говорит только то, что захотел написать её автор. Поэтому подпись проверяют до того, как читать содержимое.',
      'The CI’s signature stayed with the old digest, so it can be found through the artifacts in the registry, and the tag can be moved back with one command without touching the build. The provenance record of the stranger’s build is signed with a key nobody trusts, and it can be read but not believed: it says only what its author wanted to write. That is why a signature is checked before the content is read.',
    ),
  },
];

export const INCIDENT_LAB = deepLab({
  id: 'm10.incident',
  machines: [ociMachine(['web', 'signed', 'cipub', 'incident', 'gate'])],
  probes: [
    {
      id: I,
      on: 'host',
      cmd: [
        'echo "@signed $(cat /run/lab-oci/signed-1.4 2>/dev/null)"',
        tagLine('now', 'shop/web', '1.4'),
        ansLine('ans-signed', '/root/signed.digest'),
        ansLine('ans-who', '/root/intruder.builder'),
      ].join('\n'),
    },
  ],
  tasks: INCIDENT_GOALS,
});

const RELEASE_INTRO = bi(
  'Команда выпускает новый сервис `shop/api:2.0`. CI его собрал и отправил в реестр, но выпуск — это больше, чем образ в реестре: кластер должен запускать эту сборку и только её, она должна быть подписана командой, к ней должен быть приложен проверяемый список состава, а политика кластера должна её пропустить. Сделайте выпуск руками и без подсказок, выбирая команды сами.',
  'The team is releasing a new service `shop/api:2.0`. CI built it and pushed it to the registry, but a release is more than an image in a registry: the cluster must run this build and only it, the team must have signed it, a verifiable bill of materials must be attached to it, and the cluster’s policy must admit it. Do the release by hand, without hints: which commands to use is up to you.',
);

const INCIDENT_INTRO = bi(
  'Утром поды с `shop/web:1.4` перестали проходить вебхук допуска: он пишет, что у образа нет подписи доверенного ключа. CI ночью ничего не собирал. Разберитесь, что случилось с тегом, верните работу и выясните, откуда пришла чужая сборка.',
  'In the morning pods with `shop/web:1.4` stopped passing the admission webhook: it says the image has no signature by a trusted key. CI built nothing at night. Find out what happened to the tag, get things working again and find out where the stranger’s build came from.',
);

export const labRelease: Lesson = practiceLesson({
  id: 'deep.m10.lab-release',
  title: bi('Практика: выпуск руками', 'Practice: a release by hand'),
  summary: bi('Закрепить дайджест в манифесте, подписать сборку, прикрепить к ней SBOM и настроить вебхук допуска на ключ команды.', 'Pin the digest in the manifest, sign the build, attach its SBOM and set up the admission webhook for the team key.'),
  intro: RELEASE_INTRO,
  minutes: 25,
  sources: src([M.cosignSign, M.attestVerify, M.kyverno]),
  uses: ['deep.digest', 'deep.cosign', 'deep.attestation', 'deep.image-policy'],
  theory: { slug: 'signing', title: bi('Подпись образа: cosign, ключи и keyless', 'Signing an image: cosign, keys and keyless') },
  sections: [lab('lab', RELEASE_LAB), ...explanations('explain', RELEASE_GOALS)],
});

export const labIncident: Lesson = practiceLesson({
  id: 'deep.m10.lab-incident',
  title: bi('Практика: перезаписанный тег', 'Practice: an overwritten tag'),
  summary: bi('Найти подписанную сборку по артефактам в реестре, вернуть на неё тег и прочитать запись о происхождении чужой сборки.', 'Find the signed build through the artifacts in the registry, move the tag back to it and read the provenance record of the stranger’s build.'),
  intro: INCIDENT_INTRO,
  minutes: 20,
  sources: src([M.cosignVerify, M.distribution, M.attestVerify]),
  uses: ['deep.registry', 'deep.referrers', 'deep.attestation'],
  theory: { slug: 'registry-tags', title: bi('Реестр: теги переезжают, дайджесты нет', 'The registry: tags move, digests do not') },
  sections: [lab('lab', INCIDENT_LAB), ...explanations('explain', INCIDENT_GOALS)],
});

