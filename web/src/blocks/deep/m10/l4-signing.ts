// Lesson 4 «Подпись образа: cosign, ключи и keyless» (deep.signing).
// Portions: what a signature proves and what it signs (the digest); cosign
// with a key pair, offline, on the lab's registry; where the signature lives
// (referrers and the fallback tag); the DSSE envelope checked by hand
// (experienced); the rebuild that leaves the new build unsigned; keyless
// signing with Fulcio, Rekor and an OIDC identity, which needs Sigstore's
// public services and is shown in text and recorded output only.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { figure, mcq, more, options, quiz, step, text } from '../shared';
import { OFFLINE_SIGN, OFFLINE_VERIFY } from './machine';
import { M, src } from './sources';
import { SIGNING_LAB } from './tasks-signing';

export const SIGNING_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m10-sign-what',
    bi('Что подписывает команда `cosign sign` для образа `registry.lab/shop/web@sha256:abc…`?', 'What does `cosign sign` sign for the image `registry.lab/shop/web@sha256:abc…`?'),
    options(
      bi('Короткий документ, в котором записан дайджест манифеста `sha256:abc…`.', 'A short document that records the manifest digest `sha256:abc…`.'),
      [bi('Каждый слой образа по отдельности.', 'Every layer of the image separately.'), bi('Слои подписывать незачем: манифест перечисляет их дайджесты, а дайджест манифеста закрывает всю цепочку.', 'There is no need to sign the layers: the manifest lists their digests, and the manifest digest seals the whole chain.')],
      [bi('Тег образа: подпись закрепляет его за этой сборкой, чтобы тег нельзя было перевесить.', 'The image tag: the signature binds it to this build, so that the tag cannot be moved.'), bi('Подпись не мешает перевесить тег: она остаётся у старого дайджеста, а новая сборка под тем же тегом оказывается без подписи.', 'A signature does not stop a tag from moving: it stays with the old digest, and the new build under the same tag ends up unsigned.')],
    ),
    ['deep.cosign', 'deep.digest'],
  ),
  mcq(
    'deep.q.m10-keyless',
    bi('При подписи без ключа (keyless) что проверяющий задаёт вместо открытого ключа?', 'With keyless signing, what does the verifier give instead of a public key?'),
    options(
      bi('Кто должен был подписать: личность из сертификата и издателя токена OIDC.', 'Who must have signed: the identity in the certificate and the OIDC token issuer.'),
      [bi('Ничего: подпись без ключа проверять не нужно.', 'Nothing: a keyless signature needs no verification.'), bi('Без проверки личности подпись без ключа ничего не доказывает: сертификат Fulcio может получить любой, у кого есть аккаунт у издателя токенов.', 'Without checking the identity a keyless signature proves nothing: anyone with an account at a token issuer can get a Fulcio certificate.')],
      [bi('Закрытый ключ, который Fulcio вложил в сертификат вместе с открытым на время подписи.', 'The private key that Fulcio put into the certificate together with the public one for signing.'), bi('Закрытого ключа в сертификате нет. Ключ жил несколько минут в памяти подписывающего и был выброшен после подписи.', 'A certificate contains no private key. The key lived for a few minutes in the signer’s memory and was thrown away after signing.')],
    ),
    ['deep.keyless'],
  ),
];

// Recorded from the workshop cluster with cosign 3.0.6 (module-10/real/cosign-keyless-verify.txt).
const KEYLESS_OUT = `$ cosign verify ghcr.io/sigstore/cosign/cosign:v3.0.6 \\
    --certificate-identity=keyless@projectsigstore.iam.gserviceaccount.com \\
    --certificate-oidc-issuer=https://accounts.google.com

Verification for ghcr.io/sigstore/cosign/cosign:v3.0.6 --
The following checks were performed on each of these signatures:
  - The cosign claims were validated
  - Existence of the claims in the transparency log was verified offline
  - The code-signing certificate was verified using trusted certificate authority certificates

$ cosign verify ghcr.io/sigstore/cosign/cosign:v3.0.6 \\
    --certificate-identity-regexp='^https://github.com/sigstore/cosign/' \\
    --certificate-oidc-issuer=https://token.actions.githubusercontent.com
Error: no matching attestations: …
failed to verify certificate identity: no matching CertificateIdentity found, last error:
expected SAN value to match regex "^https://github.com/sigstore/cosign/", got "keyless@projectsigstore.iam.gserviceaccount.com"`;

export const signing: Lesson = {
  id: 'deep.signing',
  block: 'deep',
  title: bi('Подпись образа: cosign, ключи и keyless', 'Signing an image: cosign, keys and keyless'),
  summary: bi(
    'Подпись образа подтверждает, что конкретный дайджест выпустил тот, у кого есть ключ. cosign подписывает документ с дайджестом манифеста, кладёт подпись в реестр отдельным артефактом, который ссылается на образ, и проверяет её открытым ключом. Подпись остаётся у дайджеста, поэтому пересобранный образ под тем же тегом подписан не будет. Подпись без ключа заменяет долгоживущий ключ личностью из OIDC, сертификатом Fulcio на десять минут и записью в журнале Rekor.',
    'An image signature confirms that a particular digest was released by whoever holds the key. cosign signs a document with the manifest digest, puts the signature into the registry as a separate artifact that points at the image, and verifies it with the public key. The signature stays with the digest, so a rebuilt image under the same tag is not signed. Keyless signing replaces a long-lived key with an OIDC identity, a ten-minute Fulcio certificate and an entry in the Rekor log.',
  ),
  introduces: ['deep.cosign', 'deep.referrers', 'deep.keyless'],
  uses: ['deep.digest', 'deep.registry', 'deep.oci-manifest'],
  tier: 'core',
  minutes: 40,
  sources: src([M.cosignSign, M.cosignVerify, M.keyless, M.fulcio, M.rekor, M.dsse, M.distribution]),
  sections: [
    text(
      'hook',
      'Дайджест гарантирует, что байты образа не изменились, но ничего не говорит о том, кто его собрал. Если злоумышленник получит доступ к реестру, он соберёт свой образ и отправит его под тегом `1.4`, и у этого образа будет свой честный дайджест. Чтобы узел мог отличить образ, собранный в CI команды, от любого другого, образу нужна подпись: доказательство, что этот дайджест выпустил владелец определённого ключа.',
      'A digest guarantees that an image’s bytes have not changed, but it says nothing about who built it. If an attacker gets access to the registry, they build their own image and push it under the tag `1.4`, and that image has its own honest digest. For a node to tell an image built by the team’s CI from any other, the image needs a signature: a proof that this digest was released by the owner of a particular key.',
      'hook',
    ),
    text(
      'what',
      'Цифровая подпись устроена так: у подписывающего есть пара ключей. Закрытым ключом он вычисляет подпись от данных, а открытым ключом, который можно раздать всем, любой проверяет, что подпись сделана этим закрытым ключом и данные после этого не менялись. Подписывать весь образ незачем: дайджест манифеста уже закрывает всю цепочку из конфига и слоёв. Поэтому [[deep.cosign|cosign]] подписывает маленький документ, в котором записан дайджест манифеста. В складской картине подпись — нотариальная печать на отдельном листе, где написан отпечаток описи.\n\nИз этого следует главное свойство подписи: она относится к дайджесту, а не к тегу. Подписанный образ можно назвать тегом, но подписан будет тот дайджест, на который тег указывал в момент подписи, и cosign предупреждает об этом, если дать ему тег вместо дайджеста.',
      'A digital signature works like this: the signer has a key pair. With the private key the signer computes a signature over the data, and with the public key, which can be handed to everyone, anyone checks that the signature was made with that private key and that the data has not changed since. There is no need to sign the whole image: the manifest digest already seals the whole chain of the config and the layers. So [[deep.cosign|cosign]] signs a small document that records the manifest digest. In the warehouse picture a signature is a notary stamp on a separate sheet that names the fingerprint of the packing list.\n\nThis gives a signature its main property: it belongs to a digest, not to a tag. A signed image can be named by a tag, but what gets signed is the digest the tag pointed at when the signature was made, and cosign warns about this when given a tag instead of a digest.',
    ),
    step('try-keys', SIGNING_LAB, ['keys'], {
      intro: bi(
        'В реестре учебной машины лежат `shop/web:1.3` и `shop/web:1.4`, и `1.4` уже подписан ключом CI команды. Открытый ключ CI лежит в `/root/ci.pub`.',
        'The lab machine’s registry holds `shop/web:1.3` and `shop/web:1.4`, and `1.4` is already signed with the team CI’s key. The CI’s public key is in `/root/ci.pub`.',
      ),
    }),
    text(
      'offline',
      `По умолчанию cosign работает с публичными сервисами проекта Sigstore: записывает каждую подпись в журнал прозрачности Rekor и при проверке требует запись оттуда. В учебной машине интернета нет, как нет его и во многих закрытых контурах, поэтому подпись создают с флагами \`${OFFLINE_SIGN}\`, а проверяют с флагом \`${OFFLINE_VERIFY}\`. Проверка при этом напечатает предупреждение \`WARNING: Skipping tlog verification is an insecure practice\`, а в списке проверок останется строка о журнале прозрачности, хотя журнал не проверялся. Главная строка для нас — последняя: \`The signatures were verified against the specified public key\`.`,
      `By default cosign works with the Sigstore project’s public services: it writes every signature into the Rekor transparency log and requires an entry from there when verifying. The lab machine has no internet, like many closed environments, so a signature is made with the flags \`${OFFLINE_SIGN}\` and verified with the flag \`${OFFLINE_VERIFY}\`. The verification then prints the warning \`WARNING: Skipping tlog verification is an insecure practice\`, and the list of checks still has a line about the transparency log, although the log was not checked. The line that matters for us is the last one: \`The signatures were verified against the specified public key\`.`,
    ),
    step('try-verify', SIGNING_LAB, ['verify']),
    step('try-sign', SIGNING_LAB, ['sign']),
    text(
      'referrers',
      'Подпись не меняет образ. cosign кладёт её в тот же репозиторий отдельным манифестом: в его единственном слое лежит бандл с подписью, а поле `subject` ссылается на дайджест подписанного образа. Такие артефакты, которые указывают на образ, называются [[deep.referrers|ссылающимися (referrers)]]: так же к образу прикрепляют SBOM и аттестации из следующего урока.\n\nРеестр, поддерживающий OCI 1.1, сам отдаёт их списком по адресу `/v2/<имя>/referrers/<дайджест>`. Distribution 2.8 в учебной машине такого адреса не знает, и cosign делает то, что спецификация предлагает для старых реестров: ведёт список сам, индексом под тегом `sha256-<дайджест образа>`. Поэтому в `crane ls` у подписанного образа появляется странный тег, а `cosign tree` показывает, что к образу прикреплено.',
      'A signature does not change the image. cosign puts it into the same repository as a separate manifest: its only layer holds the bundle with the signature, and its `subject` field points at the digest of the signed image. Such artifacts, which point at an image, are called [[deep.referrers|referrers]]: SBOMs and the attestations of the next lesson are attached to an image the same way.\n\nA registry that supports OCI 1.1 returns them as a list at `/v2/<name>/referrers/<digest>`. Distribution 2.8 in the lab machine does not know that address, and cosign does what the specification suggests for older registries: it keeps the list itself, as an index under the tag `sha256-<image digest>`. That is why a signed image gets an odd tag in `crane ls`, and `cosign tree` shows what is attached to the image.',
    ),
    step('try-where', SIGNING_LAB, ['where']),
    text(
      'dsse',
      'Внутри бандла лежит конверт DSSE (Dead Simple Signing Envelope): тип данных `payloadType`, сами данные `payload` в base64 и подпись `sig`. Данные — утверждение in-toto: в поле `subject` записан дайджест образа, в поле `predicateType` — что утверждается, для простой подписи это `https://sigstore.dev/cosign/sign/v1`. Подписаны не сами данные, а строка PAE: `DSSEv1`, длина и значение типа, длина и значение данных. Так тип нельзя подменить, не испортив подпись.',
      'Inside the bundle is a DSSE envelope (Dead Simple Signing Envelope): the data type `payloadType`, the data itself `payload` in base64 and the signature `sig`. The data is an in-toto statement: the `subject` field records the image digest, the `predicateType` field what is stated, which for a plain signature is `https://sigstore.dev/cosign/sign/v1`. What is signed is not the data itself but the PAE string: `DSSEv1`, the length and value of the type, the length and value of the data. This way the type cannot be swapped without breaking the signature.',
    ),
    step('try-manual', SIGNING_LAB, ['manual'], { levels: ['experienced'] }),
    step('try-rebuild', SIGNING_LAB, ['rebuild']),
    text(
      'keyless',
      'У подписи ключом есть слабое место: закрытый ключ. Его надо где-то хранить, передавать в CI, менять при утечке и раздавать всем новый открытый ключ. Подпись [[deep.keyless|без ключа (keyless)]] убирает долгоживущий ключ совсем. Задание CI получает от своей платформы токен OIDC, в котором записано, кто оно: например, `https://github.com/shop/web/.github/workflows/release.yml@refs/heads/main` с издателем `https://token.actions.githubusercontent.com`. cosign создаёт одноразовую пару ключей в памяти, отправляет токен и открытый ключ удостоверяющему центру Fulcio и получает сертификат на эту личность, который действует десять минут. Подпись вместе с сертификатом записывается в публичный журнал прозрачности Rekor, и запись в журнале доказывает, что подпись сделана, пока сертификат действовал. После этого закрытый ключ выбрасывается.\n\nПроверяющий в этом случае задаёт не ключ, а то, кто должен был подписать: личность из сертификата и издателя токена. Ниже — две проверки настоящего образа самого cosign, который проект подписывает без ключа из своей сборки в Google Cloud. Первая называет верную личность и проходит. Вторая ожидает подпись из GitHub Actions и отказывает, хотя подпись настоящая: проверяется не только подпись, но и то, кто подписал. В учебной машине их не повторить, потому что нужен доступ к Fulcio и Rekor.',
      'Signing with a key has a weak spot: the private key. It has to be stored somewhere, handed to CI, replaced after a leak, and the new public key has to be handed out to everyone. [[deep.keyless|Keyless]] signing removes the long-lived key altogether. A CI job gets an OIDC token from its platform that says who it is: for example, `https://github.com/shop/web/.github/workflows/release.yml@refs/heads/main` issued by `https://token.actions.githubusercontent.com`. cosign creates a one-off key pair in memory, sends the token and the public key to the Fulcio certificate authority and gets a certificate for that identity, valid for ten minutes. The signature with the certificate is written to the public Rekor transparency log, and the log entry proves that the signature was made while the certificate was valid. After that the private key is thrown away.\n\nIn this case the verifier gives not a key but who must have signed: the identity in the certificate and the token issuer. Below are two verifications of a real image of cosign itself, which the project signs keylessly from its build in Google Cloud. The first names the right identity and passes. The second expects a signature from GitHub Actions and refuses, although the signature is genuine: what is checked is not only the signature but also who signed. They cannot be repeated in the lab machine, because they need access to Fulcio and Rekor.',
    ),
    figure('keyless-out', KEYLESS_OUT, KEYLESS_OUT),
    quiz('quiz-signing', 'deep.q.m10-sign-what', 'deep.q.m10-keyless'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Подпись образа подтверждает, что конкретный дайджест выпустил тот, у кого есть ключ. cosign подписывает документ с дайджестом манифеста, кладёт подпись в реестр отдельным артефактом, который ссылается на образ, и проверяет её открытым ключом. Подпись остаётся у дайджеста, поэтому пересобранный образ под тем же тегом подписан не будет. Подпись без ключа заменяет долгоживущий ключ личностью из OIDC, сертификатом Fulcio на десять минут и записью в журнале Rekor.',
        'An image signature confirms that a particular digest was released by whoever holds the key. cosign signs a document with the manifest digest, puts the signature into the registry as a separate artifact that points at the image, and verifies it with the public key. The signature stays with the digest, so a rebuilt image under the same tag is not signed. Keyless signing replaces a long-lived key with an OIDC identity, a ten-minute Fulcio certificate and an entry in the Rekor log.',
      ),
    },
    ...more(
      text(
        'old-format',
        'До версии 3 cosign по умолчанию хранил подпись иначе: тегом `sha256-<дайджест>.sig`, в слоях которого лежали данные и подпись в аннотациях. Такие подписи до сих пор встречаются в реестрах, и cosign 3 их понимает при проверке. Новый формат с бандлом и referrers принят в спецификации OCI 1.1, и его читают и другие инструменты, например oras и Notation.',
        'Before version 3 cosign by default stored a signature differently: as the tag `sha256-<digest>.sig`, whose layers held the data and the signature in annotations. Such signatures are still found in registries, and cosign 3 understands them when verifying. The new format with a bundle and referrers is part of the OCI 1.1 specification, and other tools read it too, for example oras and Notation.',
      ),
      text(
        'kms',
        'Закрытый ключ не обязательно хранить файлом. cosign умеет подписывать ключом из облачного хранилища ключей (AWS KMS, Google Cloud KMS, Azure Key Vault, HashiCorp Vault) или из секрета Kubernetes: тогда в `--key` указывают адрес вида `awskms://…` или `k8s://<пространство имён>/<секрет>`, и ключ никогда не покидает хранилище.',
        'The private key does not have to be kept in a file. cosign can sign with a key from a cloud key store (AWS KMS, Google Cloud KMS, Azure Key Vault, HashiCorp Vault) or from a Kubernetes secret: then `--key` takes an address such as `awskms://…` or `k8s://<namespace>/<secret>`, and the key never leaves the store.',
      ),
    ),
  ],
};
