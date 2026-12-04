// Reference solutions of module 10 «Цепочка поставок образов»: the six theory
// labs, the two practice labs and the module exam (every variant of every
// pool in one run), typed into the learner's terminal by
// tests/deep-reallab-v86.test.ts. The key password is empty in the lab, so
// every solution starts with `export COSIGN_PASSWORD=`, as CI does, and cosign
// never stops at a prompt. Signing runs without Sigstore's public services
// (--use-signing-config=false --tlog-upload=false), verification with
// --insecure-ignore-tlog=true. Digests change with every run, so the lines
// read them from the registry and keep them in shell variables.

type Sol = { goal: string; lines: string[]; waitMs?: number }[];

const PW = 'export COSIGN_PASSWORD=';
const OFF = '--use-signing-config=false --tlog-upload=false -y';
const V = '--insecure-ignore-tlog=true';
/** cosign on the emulator is slow; a step with several cosign runs waits for the prompt this long at least. */
const SLOW = 90_000;

/** The digest of the signed build among the referrer tags `sha256-<hex>` of shop/web: the one the CI key verifies. */
const FIND_SIGNED = `s=$(for t in $(crane ls registry.lab/shop/web | grep '^sha256-'); do d=sha256:\${t#sha256-}; cosign verify --key /root/ci.pub ${V} registry.lab/shop/web@$d >/dev/null 2>&1 && echo $d; done | head -n 1); echo $s`;

export const SOL_M10: Record<string, Sol> = {
  'oci-image': [
    { goal: 'walk', lines: ['cd /root/web', 'cat index.json', "m=$(jq -r '.manifests[0].digest' index.json)", 'cat blobs/sha256/${m#sha256:}; echo'] },
    { goal: 'config', lines: ['c=$(jq -r .config.digest blobs/sha256/${m#sha256:})', 'jq . blobs/sha256/${c#sha256:}'] },
    { goal: 'layer', lines: ["for l in $(jq -r '.layers[].digest' blobs/sha256/${m#sha256:}); do tar -tzf blobs/sha256/${l#sha256:} | grep -E 'www/index.html|app/server|etc/motd'; done"] },
    { goal: 'digest', lines: ['sha256sum blobs/sha256/${m#sha256:}'] },
    {
      goal: 'avalanche',
      lines: [
        'cp blobs/sha256/${m#sha256:} /root/m.json',
        "z=$(jq '.layers[0].size' /root/m.json); y=$(echo $z | sed 's/.$//')$(( (${z#${z%?}} + 1) % 10 )); echo $z $y",
        'sed -i "s/\\"size\\":$z/\\"size\\":$y/" /root/m.json',
        'sha256sum /root/m.json; echo $m',
      ],
    },
  ],

  'registry-tags': [
    { goal: 'ask', lines: ["curl -sI -H 'Accept: application/vnd.oci.image.manifest.v1+json' https://registry.lab/v2/shop/web/manifests/1.4"] },
    { goal: 'copy', lines: ['crane copy registry.lab/shop/web:1.4 registry.lab/team/web:1.4', 'crane digest registry.lab/shop/web:1.4; crane digest registry.lab/team/web:1.4'] },
    { goal: 'save', lines: ['crane digest registry.lab/shop/web:1.4 > /root/before'] },
    { goal: 'rebuild', lines: ['lab-oci rebuild registry.lab/shop/web:1.4', 'crane digest registry.lab/shop/web:1.4'] },
    { goal: 'old', lines: ["l=$(crane manifest registry.lab/shop/web@$(cat /root/before) | jq -r '.layers[-1].digest')", "crane blob registry.lab/shop/web@$l | tar -xzOf - | grep -a '<p>build'"] },
    { goal: 'history', lines: ['ls -R /run/registry/docker/registry/v2/repositories/shop/web/_manifests/tags/1.4'] },
  ],

  multiarch: [
    { goal: 'index', lines: ['crane manifest registry.lab/shop/tool:1.0 | jq .'] },
    { goal: 'which', lines: ['uname -m', 'crane digest --platform linux/386 registry.lab/shop/tool:1.0 > /root/tool.digest'] },
    { goal: 'foreign', lines: ['mkdir -p /root/arm64 && crane export --platform linux/arm64 registry.lab/shop/tool:1.0 - | tar -xf - -C /root/arm64', '/root/arm64/hello'] },
    { goal: 'native', lines: ['mkdir -p /root/native && crane export --platform linux/386 registry.lab/shop/tool:1.0 - | tar -xf - -C /root/native', '/root/native/hello'] },
  ],

  signing: [
    { goal: 'keys', lines: [PW, 'cd /root && cosign generate-key-pair'] },
    { goal: 'verify', lines: [`cosign verify --key /root/ci.pub ${V} registry.lab/shop/web:1.4`, `cosign verify --key /root/ci.pub ${V} registry.lab/shop/web:1.3`], waitMs: SLOW },
    {
      goal: 'sign',
      lines: ['d=$(crane digest registry.lab/shop/web:1.3); echo $d', `cosign sign --key /root/cosign.key ${OFF} registry.lab/shop/web@$d`, `cosign verify --key /root/cosign.pub ${V} registry.lab/shop/web@$d`],
      waitMs: SLOW,
    },
    { goal: 'where', lines: ['crane ls registry.lab/shop/web', 'cosign tree registry.lab/shop/web@$d'] },
    {
      goal: 'manual',
      lines: [
        'cosign download attestation registry.lab/shop/web@$d | head -n 1 > b.json',
        'jq -r .dsseEnvelope.payload b.json | base64 -d > p.json',
        "jq -r '.dsseEnvelope.signatures[0].sig' b.json | base64 -d > s.der",
        "t=$(jq -r .dsseEnvelope.payloadType b.json); printf 'DSSEv1 %d %s %d ' ${#t} $t $(wc -c < p.json) > pae; cat p.json >> pae",
        'openssl dgst -sha256 -verify /root/cosign.pub -signature s.der pae',
      ],
    },
    {
      goal: 'rebuild',
      lines: ['lab-oci rebuild registry.lab/shop/web:1.3', `cosign verify --key /root/cosign.pub ${V} registry.lab/shop/web:1.3`, `cosign verify --key /root/cosign.pub ${V} registry.lab/shop/web@$d`],
      waitMs: SLOW,
    },
  ],

  attestations: [
    {
      goal: 'attest',
      lines: [PW, `cosign attest --key /root/cosign.key --type cyclonedx --predicate /root/build/web-1.3.cdx.json ${OFF} registry.lab/shop/web@$(crane digest registry.lab/shop/web:1.3)`],
      waitMs: SLOW,
    },
    {
      goal: 'version',
      lines: [
        `cosign verify-attestation --key /root/ci.pub ${V} --type cyclonedx registry.lab/shop/web:1.4 | head -n 1 | tee /root/att.json`,
        "jq -r .payload /root/att.json | base64 -d | jq -r '.predicate.components[] | select(.name==\"busybox\") | .version' > /root/busybox.version; cat /root/busybox.version",
      ],
      waitMs: SLOW,
    },
    {
      goal: 'commit',
      lines: [
        `cosign verify-attestation --key /root/ci.pub ${V} --type slsaprovenance1 registry.lab/shop/web:1.4 | head -n 1 | jq -r .payload | base64 -d | jq -r '.predicate.buildDefinition.resolvedDependencies[0].digest.gitCommit' > /root/commit; cat /root/commit`,
      ],
      waitMs: SLOW,
    },
  ],

  'image-policy': [
    { goal: 'send', lines: ['curl -s --data @/lab/m10/review-web.json https://gate.lab/validate | tee /root/resp.json | jq .'], waitMs: SLOW },
    { goal: 'patch', lines: ['jq -r .response.patch /root/resp.json | base64 -d; echo'] },
    {
      goal: 'deny',
      lines: ['jq \'.request.object.spec.containers[0].image = "registry.lab/shop/web:1.3"\' /lab/m10/review-web.json > /root/review-1.3.json', 'curl -s --data @/root/review-1.3.json https://gate.lab/validate | jq .'],
      waitMs: SLOW,
    },
    {
      goal: 'admit',
      lines: [PW, `cosign sign --key /root/cosign.key ${OFF} registry.lab/shop/web@$(crane digest registry.lab/shop/web:1.3)`, 'cp /root/cosign.pub /etc/lab-gate/keys/team.pub', 'curl -s --data @/root/review-1.3.json https://gate.lab/validate | jq .'],
      waitMs: SLOW,
    },
  ],

  'm10.release': [
    { goal: 'pin', lines: [PW, 'd=$(crane digest registry.lab/shop/api:2.0); echo $d', 'sed -i "s|image: registry.lab/shop/api:2.0|image: registry.lab/shop/api:2.0@$d|" /root/release/deploy.yaml', 'grep image: /root/release/deploy.yaml'] },
    { goal: 'sign', lines: [`cosign sign --key /root/cosign.key ${OFF} registry.lab/shop/api@$d`], waitMs: SLOW },
    { goal: 'sbom', lines: [`cosign attest --key /root/cosign.key --type cyclonedx --predicate /root/release/api.cdx.json ${OFF} registry.lab/shop/api@$d`], waitMs: SLOW },
    {
      goal: 'gate',
      lines: [
        'cp /root/cosign.pub /etc/lab-gate/keys/team.pub',
        'jq --arg i "registry.lab/shop/api:2.0@$d" \'.request.object.spec.containers[0].image = $i\' /lab/m10/review-web.json > /root/review-api.json',
        'curl -s --data @/root/review-api.json https://gate.lab/validate | jq .',
      ],
      waitMs: SLOW,
    },
  ],

  'm10.incident': [
    { goal: 'find', lines: ['x=$(crane digest registry.lab/shop/web:1.4); echo $x', FIND_SIGNED, 'echo $s > /root/signed.digest'], waitMs: SLOW },
    { goal: 'restore', lines: ['crane tag registry.lab/shop/web@$s 1.4', 'crane digest registry.lab/shop/web:1.4'] },
    { goal: 'who', lines: ['cosign download attestation registry.lab/shop/web@$x | head -n 1 | jq -r .dsseEnvelope.payload | base64 -d | jq -r .predicate.runDetails.builder.id > /root/intruder.builder; cat /root/intruder.builder'], waitMs: SLOW },
  ],

  'exam.m10': [
    { goal: 'sign-api', lines: [PW, `cosign sign --key /root/cosign.key ${OFF} registry.lab/shop/api@$(crane digest registry.lab/shop/api:2.0)`], waitMs: SLOW },
    { goal: 'sign-web13', lines: [`cosign sign --key /root/cosign.key ${OFF} registry.lab/shop/web@$(crane digest registry.lab/shop/web:1.3)`], waitMs: SLOW },
    { goal: 'restore', lines: [FIND_SIGNED, 'crane tag registry.lab/shop/web@$s 1.4'], waitMs: SLOW },
    { goal: 'pin-tool', lines: ['echo registry.lab/shop/tool:1.0@$(crane digest --platform linux/386 registry.lab/shop/tool:1.0) > /root/tool.ref; cat /root/tool.ref'] },
    {
      goal: 'sbom-busybox',
      lines: [`cosign verify-attestation --key /root/ci.pub ${V} --type cyclonedx registry.lab/shop/web@$s | head -n 1 | jq -r .payload | base64 -d > /root/sbom.json`, "jq -r '.predicate.components[] | select(.name==\"busybox\") | .version' /root/sbom.json > /root/busybox.version"],
      waitMs: SLOW,
    },
    { goal: 'sbom-musl', lines: ["jq -r '.predicate.components[] | select(.name==\"musl\") | .version' /root/sbom.json > /root/musl.version"] },
    { goal: 'gate-team', lines: ['cp /root/cosign.pub /etc/lab-gate/keys/team.pub', 'ls /etc/lab-gate/keys'] },
    { goal: 'gate-rotate', lines: ['cp /root/ci2.pub /etc/lab-gate/keys/ci2.pub', 'for k in /etc/lab-gate/keys/*.pub; do cmp -s $k /root/ci.pub && rm $k; done; ls /etc/lab-gate/keys'] },
    {
      goal: 'copy',
      lines: ['crane cp registry.lab/shop/web@$s registry.lab/prod/web:1.4', 'crane cp registry.lab/shop/web:sha256-${s#sha256:} registry.lab/prod/web:sha256-${s#sha256:}', `cosign verify --key /root/ci.pub ${V} registry.lab/prod/web:1.4`],
      waitMs: SLOW,
    },
  ],
};
