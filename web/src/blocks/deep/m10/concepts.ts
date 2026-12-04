// Concepts of module 10 «Цепочка поставок образов». The card text is the
// first paragraph of the entity in ~/projects/damn-academy/deep/module-10/entities.ru.md.

import { bi } from '../../../core/i18n';
import type { Concept } from '../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string], forms?: Concept['forms']): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn,
  scan: false,
  ...(forms ? { forms } : {}),
});

export const M10_CONCEPTS: Concept[] = [
  // ── lesson 1: what an image is made of ──
  c('deep.oci-manifest', 'deep.oci-image', ['манифест образа', 'image manifest'], [
    'Манифест образа — небольшой документ JSON, который описывает один образ для одной платформы: ссылку на конфиг (что запускать, с какими переменными, для какой архитектуры) и список слоёв по порядку. Каждую часть он называет не по имени, а по дайджесту её содержимого и указывает её размер и тип. Формат задаёт спецификация OCI Image, поэтому один и тот же манифест понимают Docker, containerd, crane и любой реестр.',
    'An image manifest is a small JSON document that describes one image for one platform: a reference to the config (what to run, with which variables, for which architecture) and the list of layers in order. It names every part not by a name but by the digest of its content, together with its size and media type. The format comes from the OCI Image specification, so Docker, containerd, crane and any registry understand the same manifest.',
  ], { ru: ['манифеста образа', 'манифесту образа', 'манифестом образа', 'манифесте образа', 'манифесты образов'], en: ['image manifests'] }),
  c('deep.digest', 'deep.oci-image', ['дайджест', 'digest'], [
    'Дайджест — отпечаток содержимого: строка `sha256:` и шестьдесят четыре шестнадцатеричных знака хеша SHA-256 от байтов слоя, конфига или манифеста. Другие байты дают другой дайджест, поэтому ссылка по дайджесту всегда указывает на одно и то же содержимое, и его можно проверить после скачивания. Дайджест манифеста называет образ целиком, потому что манифест сам перечисляет дайджесты конфига и слоёв.',
    'A digest is a fingerprint of content: the string `sha256:` followed by the sixty-four hexadecimal characters of the SHA-256 hash of the bytes of a layer, a config or a manifest. Different bytes give a different digest, so a reference by digest always points at the same content, and the content can be checked after download. The digest of a manifest names the whole image, because the manifest itself lists the digests of the config and the layers.',
  ], { ru: ['дайджеста', 'дайджесту', 'дайджестом', 'дайджесте', 'дайджесты', 'дайджестов', 'дайджестам', 'дайджестами', 'дайджестах'], en: ['digests'] }),
  // ── lesson 2: the registry ──
  c('deep.registry', 'deep.registry-tags', ['реестр образов', 'image registry'], [
    'Реестр образов — сервер HTTP, который хранит образы по спецификации OCI Distribution: слои и конфиги лежат по адресам из дайджестов, манифесты — по дайджестам и по тегам. Тег — имя вроде `1.4`, которое реестр сопоставляет одному дайджесту манифеста и которое новая отправка перевешивает на другой манифест. Примеры реестров: Docker Hub, GHCR, Harbor, zot и Distribution, который работает в учебной машине под именем registry.lab.',
    'An image registry is an HTTP server that stores images by the OCI Distribution specification: layers and configs live at addresses made of their digests, manifests at their digests and under tags. A tag is a name such as `1.4` that the registry maps to one manifest digest, and a new push moves it to another manifest. Examples are Docker Hub, GHCR, Harbor, zot and Distribution, which runs in the lab machine as registry.lab.',
  ], { ru: ['реестр', 'реестра', 'реестру', 'реестром', 'реестре', 'реестры', 'реестров'], en: ['registry', 'registries'] }),
  // ── lesson 3: one name for every architecture ──
  c('deep.image-index', 'deep.multiarch', ['индекс образа', 'image index'], [
    'Индекс образа — манифест над манифестами: список образов одного приложения для разных платформ, где у каждого указаны дайджест, операционная система и архитектура. По тегу многоархитектурного образа реестр отдаёт индекс, а containerd на узле выбирает из него манифест своей платформы. Если подходящей платформы в индексе нет, образ на этот узел не скачивается.',
    'An image index is a manifest of manifests: a list of images of one application for different platforms, each with its digest, operating system and architecture. For the tag of a multi-architecture image the registry returns the index, and containerd on a node picks the manifest of its own platform from it. If the index has no matching platform, the image is not pulled to that node.',
  ], { ru: ['индекса образа', 'индексу образа', 'индексом образа', 'индексе образа'], en: ['image indexes', 'multi-architecture image'] }),
  // ── lesson 4: signatures ──
  c('deep.cosign', 'deep.signing', ['подпись образа (cosign)', 'image signature (cosign)'], [
    'Подпись образа — криптографическая подпись документа, в котором записан дайджест манифеста. cosign из проекта Sigstore создаёт её ключом или без ключа, кладёт в реестр рядом с образом и проверяет командой `cosign verify`. Подпись относится к дайджесту, а не к тегу, поэтому новая сборка под тем же тегом остаётся без подписи, пока её не подпишут.',
    'An image signature is a cryptographic signature over a document that records the manifest digest. cosign from the Sigstore project creates it with a key or without one, stores it in the registry next to the image and checks it with `cosign verify`. A signature belongs to a digest, not to a tag, so a new build under the same tag stays unsigned until someone signs it.',
  ], { ru: ['cosign', 'подпись образа', 'подписи образа'], en: ['cosign'] }),
  c('deep.referrers', 'deep.signing', ['ссылающиеся артефакты (referrers)', 'referrers'], [
    'Ссылающиеся артефакты (referrers) — подписи, SBOM и аттестации, которые лежат в реестре отдельными манифестами и ссылаются на образ полем `subject`. Спецификация OCI 1.1 даёт реестру адрес `/v2/<имя>/referrers/<дайджест>`, по которому их отдают списком; реестр без такого адреса, как Distribution 2.8 в учебной машине, держит тот же список индексом под тегом `sha256-<дайджест>`. Команда `cosign tree` показывает этот список.',
    'Referrers are the signatures, SBOMs and attestations that live in the registry as separate manifests and point at an image through their `subject` field. The OCI 1.1 specification gives the registry the address `/v2/<name>/referrers/<digest>` that returns them as a list; a registry without that address, such as Distribution 2.8 in the lab machine, keeps the same list as an index under the tag `sha256-<digest>`. The `cosign tree` command shows this list.',
  ], { ru: ['referrers'], en: ['referrer'] }),
  c('deep.keyless', 'deep.signing', ['подпись без ключа (keyless)', 'keyless signing'], [
    'Подпись без ключа (keyless) — способ подписи в Sigstore, при котором у команды нет долгоживущего закрытого ключа. Подписывающий подтверждает свою личность через OIDC, например токеном задания CI; удостоверяющий центр Fulcio выдаёт на эту личность сертификат, который действует десять минут, а подпись вместе с сертификатом записывается в публичный журнал прозрачности Rekor. Проверяющий требует не ключ, а личность и издателя токена: флаги `--certificate-identity` и `--certificate-oidc-issuer`.',
    'Keyless signing is the Sigstore way of signing in which the team holds no long-lived private key. The signer proves its identity through OIDC, for example with the token of a CI job; the Fulcio certificate authority issues a certificate for that identity which is valid for ten minutes, and the signature with the certificate is written to the public Rekor transparency log. The verifier asks not for a key but for the identity and the token issuer: the flags `--certificate-identity` and `--certificate-oidc-issuer`.',
  ], { ru: ['keyless', 'Sigstore'], en: ['keyless', 'Sigstore'] }),
  // ── lesson 5: what is inside and where it came from ──
  c('deep.sbom', 'deep.attestations', ['SBOM', 'SBOM'], [
    'SBOM (software bill of materials, перечень состава программ) — список пакетов и библиотек внутри образа с их версиями и идентификаторами вроде `pkg:apk/alpine/busybox@1.37.0-r32`. Его составляет сборка (Syft, Trivy, BuildKit), а форматы CycloneDX и SPDX понимают сканеры уязвимостей. По SBOM можно узнать, в каких образах есть уязвимая версия библиотеки, не скачивая сами образы.',
    'An SBOM (software bill of materials) is the list of packages and libraries inside an image with their versions and identifiers such as `pkg:apk/alpine/busybox@1.37.0-r32`. The build produces it (Syft, Trivy, BuildKit), and vulnerability scanners understand its formats, CycloneDX and SPDX. With SBOMs you can find out which images contain a vulnerable version of a library without pulling the images themselves.',
  ], { en: ['SBOMs'] }),
  c('deep.attestation', 'deep.attestations', ['аттестация', 'attestation'], [
    'Аттестация — подписанное утверждение об образе в формате in-toto: в нём записаны дайджест образа (`subject`), тип утверждения (`predicateType`) и само утверждение (`predicate`). Так к образу прикрепляют SBOM или запись о происхождении (provenance, формат SLSA): кто, на каком сборщике и из какого коммита собрал образ. cosign создаёт аттестацию командой `cosign attest` и проверяет командой `cosign verify-attestation`.',
    'An attestation is a signed statement about an image in the in-toto format: it records the image digest (`subject`), the type of the statement (`predicateType`) and the statement itself (`predicate`). This is how an SBOM or a provenance record (SLSA format) is attached to an image: who built it, on which builder and from which commit. cosign creates an attestation with `cosign attest` and checks it with `cosign verify-attestation`.',
  ], { ru: ['аттестации', 'аттестацию', 'аттестацией', 'аттестаций', 'аттестациям', 'provenance'], en: ['attestations', 'provenance'] }),
  // ── lesson 6: the gate ──
  c('deep.image-policy', 'deep.image-policy', ['политика допуска образов', 'image admission policy'], [
    'Политика допуска образов — правила контроля допуска (admission), которые решают, какие образы могут попасть в кластер. Дешёвая первая линия — ValidatingAdmissionPolicy, которая требует образ из своего реестра и с дайджестом. Подписи проверяет вебхук (Kyverno, Sigstore policy-controller): он сам спрашивает реестр о подписях, сверяет их с доверенными ключами и подставляет в под дайджест проверенного образа.',
    'An image admission policy is a set of admission rules that decide which images may enter the cluster. The cheap first line is a ValidatingAdmissionPolicy that requires an image from your own registry and pinned by a digest. Signatures are checked by a webhook (Kyverno, Sigstore policy-controller): it asks the registry for the signatures itself, checks them against trusted keys and puts the digest of the checked image into the pod.',
  ], { ru: ['политики допуска образов', 'политику допуска образов'], en: ['image admission policies'] }),
];
