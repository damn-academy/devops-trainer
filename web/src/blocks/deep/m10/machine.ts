// The machine of module 10 «Цепочка поставок образов»: the lab-deep profile
// with a real OCI registry, crane and cosign. `lab-oci up` (scripts/lab-deep/
// lab-oci) starts Distribution 2.8 as https://registry.lab with the lab's own
// certificate authority, which the system trusts; `lab-oci seed` pushes the
// images, signatures and attestations a lab starts from. The CI key lives in
// /etc/lab-oci (ci.key, ci.pub); `lab-gate` (scripts/lab-deep/lab-gate) is the
// admission webhook on https://gate.lab.
//
// The tab has no internet, so nothing reaches Sigstore's public services:
// signing runs with `--use-signing-config=false --tlog-upload=false` and
// verification with `--insecure-ignore-tlog=true`, which is how cosign works
// with a private registry without Rekor. Keyless signing needs Fulcio and an
// OIDC issuer and is shown in text and in the recorded output only.
//
// Every check reads the machine: tags and signatures straight from the
// registry's storage (`lab-oci tag`, `lab-oci sigs`, which verifies the DSSE
// envelope of each referrer with openssl), answer files the task names, and
// what commands printed. Digests change with every run (the application
// layer carries the build time), so probes read them, never the code.

import { bi, type Bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import type { LabMachine } from '../../linux/reallab/spec';
import { hostMachine, outs, tag, tags } from '../lab';

export const REG = 'registry.lab';
/** Signing without Sigstore's public services: what a learner types after `cosign sign`. */
export const OFFLINE_SIGN = '--use-signing-config=false --tlog-upload=false';
export const OFFLINE_VERIFY = '--insecure-ignore-tlog=true';

/** The lab machine of module 10: the registry up, then the scenes. Cosign is a large Go program, hence 512 MiB. */
export function ociMachine(scenes: string[], extra: string[] = []): LabMachine {
  return hostMachine(bi('учебная машина с реестром registry.lab', 'the lab machine with the registry registry.lab'), ['lab-oci up', `lab-oci seed ${scenes.join(' ')}`, ...extra], 512);
}

// ── probe fragments ─────────────────────────────────────────────────────

/** `@<key> <digest>`: where REPO:TAG points now, read from the registry's storage. */
export const tagLine = (key: string, repo: string, t: string) => `echo "@${key} $(lab-oci tag ${repo} ${t})"`;
/** `@<key> <digest>`: the digest a scene started with (`lab-oci seed web` keeps 1.3 and 1.4, `api` keeps api). */
export const origLine = (key: string, name: string) => `echo "@${key} $(cat /run/lab-oci/orig-${name} 2>/dev/null)"`;
/** `@<key> <text>`: an answer file without spaces and line breaks. */
export const ansLine = (key: string, file: string) => `echo "@${key} $(tr -d ' \\n\\r' < ${file} 2>/dev/null)"`;
/**
 * `@<key> <predicateType> <public key>` per signature or attestation of REPO@DIGEST
 * that one of KEYS verifies; DIGEST is a shell expression.
 */
export const sigLines = (key: string, repo: string, digest: string, keys: string[]) => `lab-oci sigs ${repo} "${digest}" ${keys.join(' ')} | sed 's/^@sig/@${key}/'`;

export const PT = { sign: 'https://sigstore.dev/cosign/sign/v1', sbom: 'https://cyclonedx.org/bom', slsa: 'https://slsa.dev/provenance/v1' };

// ── reading facts ───────────────────────────────────────────────────────

/** The predicate types of the signatures a probe line `@<key>` reported. */
export const sigTypes = (f: Facts, probe: string, key: string): string[] => tags(f, probe, key).map((l) => l.split(' ')[0]);
export const hex = (d: string) => d.replace(/^sha256:/, '');
/** A command printed this text (case-sensitive substring). */
export const printed = (f: Facts, s: string) => !!s && outs(f).some((o) => o.includes(s));
/** The outputs after the last one that matches `re` (what was printed after an event the terminal shows). */
export function after(f: Facts, re: RegExp): string[] {
  const o = outs(f);
  let i = -1;
  o.forEach((x, k) => {
    if (re.test(x)) i = k;
  });
  return i < 0 ? [] : o.slice(i + 1);
}
export const digestOf = (f: Facts, probe: string, key: string) => tag(f, probe, key);

/** cosign asks for the key's password; in the lab it is empty. */
export const PASSWORD_NOTE: Bi = bi(
  'Пароль закрытого ключа cosign спрашивает при создании ключа и при каждой подписи. В учебной машине пароль пустой: нажмите Enter или один раз выполните `export COSIGN_PASSWORD=`, как делают в CI.',
  'cosign asks for the private key’s password when it creates the key and at every signature. In the lab the password is empty: press Enter, or run `export COSIGN_PASSWORD=` once, as CI does.',
);
