// Sources of module 10: the OCI image and distribution specifications, the
// Sigstore documentation (cosign, Fulcio, Rekor, policy-controller), the
// in-toto, DSSE, SLSA and CycloneDX specifications, the Kubernetes pages on
// images and admission and Kyverno's image verification. The behaviour the
// lessons quote was checked with Distribution 2.8.3, crane 0.21.6, cosign
// 3.0.6 and kube-apiserver 1.37.3 (~/projects/damn-academy/deep/module-10/real/).

import type { SourceLink, Sources } from '../../../core/types';

const ext = (title: string, url: string): SourceLink => ({ title, url });
const k = (title: string, path: string): SourceLink => ({ title: `${title} — Kubernetes documentation`, url: `https://kubernetes.io/docs/${path}` });
const oci = (title: string, repo: string, file: string): SourceLink => ({ title: `OCI ${title}`, url: `https://github.com/opencontainers/${repo}/blob/main/${file}` });
const sig = (title: string, path: string): SourceLink => ({ title: `${title} — Sigstore documentation`, url: `https://docs.sigstore.dev/${path}` });

export const M = {
  manifest: oci('Image Manifest Specification', 'image-spec', 'manifest.md'),
  descriptor: oci('Content Descriptors (digests)', 'image-spec', 'descriptor.md'),
  index: oci('Image Index Specification', 'image-spec', 'image-index.md'),
  layout: oci('Image Layout Specification', 'image-spec', 'image-layout.md'),
  distribution: oci('Distribution Specification', 'distribution-spec', 'spec.md'),
  registry: ext('CNCF Distribution — documentation', 'https://distribution.github.io/distribution/'),
  crane: ext('crane — command reference', 'https://github.com/google/go-containerregistry/blob/main/cmd/crane/doc/crane.md'),
  images: k('Images', 'concepts/containers/images/'),
  imagesRu: ext('Образы — документация Kubernetes', 'https://kubernetes.io/ru/docs/concepts/containers/images/'),
  sha2Ru: ext('SHA-2 — Википедия', 'https://ru.wikipedia.org/wiki/SHA-2'),
  cosignSign: sig('Signing Containers', 'cosign/signing/signing_with_containers/'),
  cosignVerify: sig('Verifying Signatures', 'cosign/verifying/verify/'),
  keyless: sig('Signing overview', 'cosign/signing/overview/'),
  fulcio: sig('Fulcio overview', 'certificate_authority/overview/'),
  rekor: sig('Rekor overview', 'logging/overview/'),
  attestVerify: sig('In-Toto Attestations', 'cosign/verifying/attestation/'),
  policyController: sig('Policy Controller overview', 'policy-controller/overview/'),
  intoto: ext('in-toto Attestation Framework — Statement v1', 'https://github.com/in-toto/attestation/blob/main/spec/v1/statement.md'),
  dsse: ext('DSSE — Dead Simple Signing Envelope, protocol', 'https://github.com/secure-systems-lab/dsse/blob/master/protocol.md'),
  slsa: ext('SLSA v1.0 — Build provenance', 'https://slsa.dev/spec/v1.0/provenance'),
  cyclonedx: ext('CycloneDX — specification overview', 'https://cyclonedx.org/specification/overview/'),
  vap: k('Validating Admission Policy', 'reference/access-authn-authz/validating-admission-policy/'),
  webhooks: k('Dynamic Admission Control', 'reference/access-authn-authz/extensible-admission-controllers/'),
  kyverno: ext('Kyverno — Verify Images: Sigstore', 'https://kyverno.io/docs/policy-types/cluster-policy/verify-images/sigstore/'),
};

/** Sources of a lesson: the same list in both languages, with Russian pages first where they exist. */
export const src = (en: SourceLink[], ru: SourceLink[] = []): Sources => ({ en, ru: [...ru, ...en] });
