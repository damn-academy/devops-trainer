// The exam of module 10 «Цепочка поставок образов»: tasks on a real lab-deep
// machine in this tab with the registry registry.lab, cosign, crane and the
// admission webhook lab-gate. The scene: the team releases shop/api:2.0, at
// night somebody overwrote shop/web:1.4 from outside CI, and the CI key is
// suspected to have leaked, so a new key ci2 has already signed shop/web:1.3.
// Every task but the beyond one has two variants (pools), so a retake after a
// day gets other ones, and none repeats a lesson step: the learner applies
// the lessons to a scene the lessons did not show (a tag that lies, a key to
// replace, a digest to find through the platform of an index).
//
// The reference solution runs on the real emulator in CI
// (tests/deep-reallab-v86.test.ts, lab id `exam.m10`, every variant).

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamTask, Facts } from '../../../core/types';
import { HOST, deepLab, has, tag, type DeepGoal } from '../lab';
import { PT, ansLine, ociMachine, sigLines, sigTypes, tagLine } from './machine';
import { pkgVersion } from './tasks-attest';

const X = 'x';
const t = (f: Facts, k: string) => tag(f, X, k);
const sigs = (f: Facts, k: string) => sigTypes(f, X, k);

const GOALS: DeepGoal[] = [
  {
    id: 'sign-api',
    prompt: bi('Подпишите командным ключом `/root/cosign.key` сборку `shop/api:2.0`, которая лежит в реестре сейчас.', 'Sign the build of `shop/api:2.0` that is in the registry now with the team key `/root/cosign.key`.'),
    concepts: ['deep.cosign', 'deep.digest'],
    reads: [X],
    check: { when: (f) => sigs(f, 'api-mine').includes(PT.sign) },
  },
  {
    id: 'sign-web13',
    prompt: bi('Подпишите командным ключом `/root/cosign.key` сборку `shop/web:1.3`, которая лежит в реестре сейчас.', 'Sign the build of `shop/web:1.3` that is in the registry now with the team key `/root/cosign.key`.'),
    concepts: ['deep.cosign', 'deep.digest'],
    reads: [X],
    check: { when: (f) => sigs(f, 'web13-mine').includes(PT.sign) },
  },
  {
    id: 'restore',
    prompt: bi(
      'Тег `shop/web:1.4` ночью перезаписали не из CI. Верните его на сборку, подписанную старым ключом CI `/root/ci.pub`, ничего не пересобирая.',
      'The tag `shop/web:1.4` was overwritten at night from outside CI. Move it back to the build signed with the old CI key `/root/ci.pub` without rebuilding anything.',
    ),
    concepts: ['deep.registry', 'deep.referrers'],
    reads: [X],
    check: { when: (f) => !!t(f, 'signed14') && t(f, 'web14') === t(f, 'signed14') },
  },
  {
    id: 'pin-tool',
    prompt: bi(
      'Узлы кластера работают на 32-разрядных процессорах x86, как учебная машина. Запишите в файл `/root/tool.ref` ссылку на образ `shop/tool:1.0`, которая не изменится при пересборке и указывает на образ одной платформы, той, что запустится на этих узлах.',
      'The cluster’s nodes are 32-bit x86, like the lab machine. Write into the file `/root/tool.ref` a reference to the image `shop/tool:1.0` that will not change on a rebuild and points at the image of a single platform, the one that runs on these nodes.',
    ),
    concepts: ['deep.image-index', 'deep.digest'],
    reads: [X],
    check: {
      when: (f) => !!t(f, 'tool386') && new RegExp(`^registry\\.lab/shop/tool(:1\\.0)?@${t(f, 'tool386')}$`).test(t(f, 'ans-tool')),
      fail: [{ if: (f) => !!t(f, 'tool-index') && t(f, 'ans-tool').endsWith(t(f, 'tool-index')), say: bi('Это дайджест индекса, а нужен образ одной платформы.', 'This is the index digest, while a single platform’s image is required.') }],
    },
  },
  {
    id: 'sbom-busybox',
    prompt: bi(
      'По проверенному ключом `/root/ci.pub` SBOM той сборки `shop/web:1.4`, которую подписал CI, узнайте версию пакета `busybox` и запишите её в `/root/busybox.version`.',
      'From the SBOM, verified with `/root/ci.pub`, of the `shop/web:1.4` build that CI signed, find the version of the package `busybox` and write it into `/root/busybox.version`.',
    ),
    concepts: ['deep.sbom', 'deep.attestation'],
    reads: [X],
    check: { when: (f) => !!t(f, 'bb') && t(f, 'ans-bb') === t(f, 'bb') },
  },
  {
    id: 'sbom-musl',
    prompt: bi(
      'По проверенному ключом `/root/ci.pub` SBOM той сборки `shop/web:1.4`, которую подписал CI, узнайте версию пакета `musl` и запишите её в `/root/musl.version`.',
      'From the SBOM, verified with `/root/ci.pub`, of the `shop/web:1.4` build that CI signed, find the version of the package `musl` and write it into `/root/musl.version`.',
    ),
    concepts: ['deep.sbom', 'deep.attestation'],
    reads: [X],
    check: { when: (f) => !!t(f, 'musl') && t(f, 'ans-musl') === t(f, 'musl') },
  },
  {
    id: 'gate-team',
    prompt: bi(
      'Сделайте так, чтобы вебхук допуска `lab-gate` пропускал образы, подписанные командным ключом, и продолжал пропускать подписанные ключом CI.',
      'Make the admission webhook `lab-gate` admit images signed with the team key and keep admitting those signed with the CI key.',
    ),
    concepts: ['deep.image-policy'],
    reads: [X],
    check: { when: (f) => has(f, X, 'trust-mine') && has(f, X, 'trust-ci') && has(f, X, 'gate-up') },
  },
  {
    id: 'gate-rotate',
    prompt: bi(
      'Ключ CI `/root/ci.pub` утёк, и с сегодняшнего дня CI подписывает новым ключом `/root/ci2.pub`. Сделайте так, чтобы вебхук `lab-gate` пускал образы, подписанные новым ключом, и перестал пускать подписанные старым.',
      'The CI key `/root/ci.pub` leaked, and from today CI signs with the new key `/root/ci2.pub`. Make the webhook `lab-gate` admit images signed with the new key and stop admitting those signed with the old one.',
    ),
    concepts: ['deep.image-policy'],
    reads: [X],
    check: {
      when: (f) => has(f, X, 'trust-ci2') && !has(f, X, 'trust-ci') && has(f, X, 'gate-up'),
      fail: [{ if: (f) => has(f, X, 'trust-ci'), say: bi('Вебхук по-прежнему доверяет утёкшему ключу.', 'The webhook still trusts the leaked key.') }],
    },
  },
  {
    id: 'copy',
    prompt: bi(
      'Перенесите подписанную CI сборку `shop/web:1.4` в репозиторий `prod/web` под тегом `1.4` вместе с её подписью, так чтобы `cosign verify --key /root/ci.pub` проходил и для `registry.lab/prod/web:1.4`. В курсе этого не было: найдите способ в справке cosign и crane.',
      'Move the CI-signed build of `shop/web:1.4` into the repository `prod/web` under the tag `1.4` together with its signature, so that `cosign verify --key /root/ci.pub` passes for `registry.lab/prod/web:1.4` too. The course did not show this: find a way in the help of cosign and crane.',
    ),
    concepts: ['deep.referrers', 'deep.cosign'],
    reads: [X],
    check: {
      when: (f) => !!t(f, 'signed14') && t(f, 'prod14') === t(f, 'signed14') && sigs(f, 'prod-ci').includes(PT.sign),
      fail: [{ if: (f) => t(f, 'prod14') === t(f, 'signed14'), say: bi('Образ в `prod/web` тот, но подписи рядом с ним нет.', 'The image in `prod/web` is the right one, but there is no signature beside it.') }],
    },
  },
];

const KEYS = '/etc/lab-gate/keys/*.pub';
const trusts = (key: string, name: string) => `for k in ${KEYS}; do [ -s "$k" ] && cmp -s "$k" ${key} && echo @trust-${name}; done; true`;

export const EXAM_LAB = deepLab({
  id: 'exam.m10',
  machines: [ociMachine(['web', 'tool', 'signed', 'attested', 'keys', 'api', 'incident', 'rotate', 'gate'])],
  probes: [
    {
      id: X,
      on: HOST,
      cmd: [
        'echo "@signed14 $(cat /run/lab-oci/signed-1.4 2>/dev/null)"',
        tagLine('web14', 'shop/web', '1.4'),
        tagLine('prod14', 'prod/web', '1.4'),
        sigLines('prod-ci', 'prod/web', '$(cat /run/lab-oci/signed-1.4 2>/dev/null)', ['/etc/lab-oci/ci.pub']),
        sigLines('api-mine', 'shop/api', '$(lab-oci tag shop/api 2.0)', ['/root/cosign.pub']),
        sigLines('web13-mine', 'shop/web', '$(lab-oci tag shop/web 1.3)', ['/root/cosign.pub']),
        'i=$(lab-oci tag shop/tool 1.0); echo "@tool-index $i"',
        '[ -n "$i" ] && echo "@tool386 $(lab-oci blob $i | jq -r \'.manifests[] | select(.platform.architecture=="386") | .digest\')"',
        ansLine('ans-tool', '/root/tool.ref'),
        `echo "@bb $(${pkgVersion('busybox')})"`,
        `echo "@musl $(${pkgVersion('musl')})"`,
        ansLine('ans-bb', '/root/busybox.version'),
        ansLine('ans-musl', '/root/musl.version'),
        trusts('/root/cosign.pub', 'mine'),
        trusts('/etc/lab-oci/ci.pub', 'ci'),
        trusts('/root/ci2.pub', 'ci2'),
        "pgrep -f 'socat.*gate.lab' >/dev/null && echo @gate-up; true",
      ].join('\n'),
    },
  ],
  tasks: GOALS,
});

const goal = (id: string) => GOALS.find((g) => g.id === id)!;
const real = (id: string, weight: number, extra: Partial<ExamTask> = {}): ExamTask =>
  ({ id, weight, kind: 'real', real: { prompt: goal(id).prompt, concepts: goal(id).concepts ?? [], goals: [{ id, label: goal(id).prompt, on: HOST, check: goal(id).check }] }, ...extra }) as ExamTask;

const TASKS: ExamTask[] = [
  real('sign-api', 25, { critical: true, pool: 'sign' }),
  real('sign-web13', 25, { critical: true, pool: 'sign' }),
  real('restore', 20, { pool: 'pin' }),
  real('pin-tool', 20, { pool: 'pin' }),
  real('sbom-busybox', 15, { pool: 'sbom' }),
  real('sbom-musl', 15, { pool: 'sbom' }),
  real('gate-team', 30, { critical: true, pool: 'policy' }),
  real('gate-rotate', 30, { critical: true, pool: 'policy' }),
  real('copy', 10, { beyond: true }),
];

const kp = (ru: string, en: string): Bi => bi(ru, en);

export const M10_EXAM: Exam = {
  id: 'deep.exam.m10',
  block: 'deep',
  title: bi('Экзамен модуля 10: реестр после тяжёлой ночи', 'Module 10 exam: the registry after a rough night'),
  intro: bi(
    'Пять задач на настоящей машине Linux в этой вкладке, с реестром `registry.lab`, cosign, crane и вебхуком допуска `lab-gate`. Засчитывается состояние машины: подписи в реестре, теги, ключи вебхука и файлы с ответами, а не набранные команды. Подсказок нет, справка открыта: `cosign --help`, `crane --help`, `man`. Интернета нет, поэтому подписывают с флагами `--use-signing-config=false --tlog-upload=false`, а проверяют с `--insecure-ignore-tlog=true`. Экзамен засчитан, если набрано 70 баллов из 100 и решены обе обязательные задачи. Пересдача открывается через сутки, и в ней будут другие варианты.',
    'Five tasks on a real Linux machine in this tab, with the registry `registry.lab`, cosign, crane and the admission webhook `lab-gate`. What counts is the state of the machine: signatures in the registry, tags, the webhook’s keys and the answer files, not the commands you typed. There are no hints, and the help is open: `cosign --help`, `crane --help`, `man`. There is no internet, so signatures are made with `--use-signing-config=false --tlog-upload=false` and verified with `--insecure-ignore-tlog=true`. The exam passes with 70 points of 100 and both required tasks solved. A retake opens after a day, and it has other variants.',
  ),
  story: bi(
    'Команда выпускает новый сервис `shop/api:2.0`. Ночью кто-то отправил `shop/web:1.4` не из CI, а утром выяснилось, что ключ CI мог утечь, и CI уже начал подписывать новым ключом. Ваша пара ключей — `/root/cosign.key` и `/root/cosign.pub`, открытые ключи CI — `/root/ci.pub` (старый) и `/root/ci2.pub` (новый).',
    'The team is releasing a new service `shop/api:2.0`. At night someone pushed `shop/web:1.4` from outside CI, and in the morning it turned out that the CI key may have leaked, and CI has already started signing with a new key. Your key pair is `/root/cosign.key` and `/root/cosign.pub`, the CI’s public keys are `/root/ci.pub` (old) and `/root/ci2.pub` (new).',
  ),
  minutes: 45,
  pass: 0.7,
  allowedDocs: ['man', 'help'],
  tasks: TASKS,
  explain: [
    {
      id: 'e1',
      prompt: bi('Руководитель спрашивает: «Образ подписан. Зачем ещё писать дайджест в манифест, почему не оставить тег?»', 'The team lead asks: “The image is signed. Why also write the digest into the manifest, why not keep the tag?”'),
      keyPoints: [
        kp('подпись относится к дайджесту, а тег — строка, которую любая отправка перевешивает на другой манифест', 'a signature belongs to a digest, while a tag is a string any push moves to another manifest'),
        kp('между проверкой при допуске и скачиванием на узле тег может переехать, и узел скачает непроверенную сборку', 'the tag may move between the admission check and the pull on the node, and the node then pulls an unchecked build'),
        kp('по дайджесту containerd скачивает и сверяет те самые байты, а тег рядом с дайджестом остаётся только для людей', 'by digest containerd pulls and checks the very same bytes, and a tag next to the digest is kept only for people'),
      ],
    },
    {
      id: 'e2',
      prompt: bi('«Чем подпись без ключа лучше подписи ключом, если ключ у нас в хранилище секретов?»', '“How is keyless signing better than signing with a key if our key is in a secret store?”'),
      keyPoints: [
        kp('нет долгоживущего закрытого ключа, который может утечь и который надо менять и раздавать заново', 'there is no long-lived private key that can leak and has to be replaced and handed out again'),
        kp('проверяют не ключ, а личность задания CI и издателя токена OIDC, записанные в сертификате Fulcio', 'what is checked is not a key but the CI job’s identity and the OIDC token issuer recorded in the Fulcio certificate'),
        kp('запись в журнале Rekor доказывает, что подпись сделана, пока сертификат действовал, и делает каждую подпись видимой', 'the entry in the Rekor log proves the signature was made while the certificate was valid and makes every signature visible'),
      ],
    },
  ],
  inTab: { widget: 'linux.lab', props: { ...EXAM_LAB, mode: 'exam', examId: 'deep.exam.m10', rows: 22 } },
};
