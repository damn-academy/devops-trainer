// The files module 7 hands the learner in its terminals: one source for the
// lesson steps, the practice labs, the exam and the reference transcripts of
// the real API server (tests/fixtures/kube-wasm-m07, recorded by
// tools/kube-wasm/test/record-m07.mjs). Plain strings, no imports, so that
// Node can load this file directly when recording.

/** A real ECDSA key and certificate signing request for CN=alice, O=devs. */
export const ALICE_KEY = `-----BEGIN EC PRIVATE KEY-----
MHcCAQEEIJv7mgESXvwkstS3hddMn4Yaum+q5n28V4QfH+vR7Eg6oAoGCCqGSM49
AwEHoUQDQgAEgtHlfBGvtA2/olm4337YXi4YFuBczNp1mjkdiwc4vTcdLBWIXLiJ
2KiFArA68NV3xiE7rrdTl72RELtyI1o5sQ==
-----END EC PRIVATE KEY-----
`;
const ALICE_CSR_B64 = 'LS0tLS1CRUdJTiBDRVJUSUZJQ0FURSBSRVFVRVNULS0tLS0KTUlIYU1JR0JBZ0VBTUI4eERqQU1CZ05WQkFNTUJXRnNhV05sTVEwd0N3WURWUVFLREFSa1pYWnpNRmt3RXdZSApLb1pJemowQ0FRWUlLb1pJemowREFRY0RRZ0FFZ3RIbGZCR3Z0QTIvb2xtNDMzN1lYaTRZRnVCY3pOcDFtamtkCml3YzR2VGNkTEJXSVhMaUoyS2lGQXJBNjhOVjN4aUU3cnJkVGw3MlJFTHR5STFvNXNhQUFNQW9HQ0NxR1NNNDkKQkFNQ0EwZ0FNRVVDSUdSdklTcWRSZXlGZFZBdHN1dG1iN0ZjUkRoOFl1YTZmNjNtdUtyV3FLbmxBaUVBNEN4LwpkNGcvdCtOSGRpS00wRzloMzg0RUxhVjhjbmFFMmFsWEhackUyWEk9Ci0tLS0tRU5EIENFUlRJRklDQVRFIFJFUVVFU1QtLS0tLQo=';

export const ALICE_CSR_YAML = `apiVersion: certificates.k8s.io/v1
kind: CertificateSigningRequest
metadata:
  name: alice
spec:
  # the request made from alice.key: CN=alice, O=devs
  request: ${ALICE_CSR_B64}
  signerName: kubernetes.io/kube-apiserver-client
  expirationSeconds: 86400
  usages:
  - client auth
`;

const deployment = (name: string, replicas: number, ns = 'shop') => `apiVersion: apps/v1
kind: Deployment
metadata:
  name: ${name}
  namespace: ${ns}
spec:
  replicas: ${replicas}
  selector:
    matchLabels:
      app: ${name}
  template:
    metadata:
      labels:
        app: ${name}
    spec:
      containers:
      - name: web
        image: trainer/web:1.0
`;

const binding = (name: string, policy: string, actions: string, ns = 'shop') => `apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicyBinding
metadata:
  name: ${name}
spec:
  policyName: ${policy}
  validationActions: [${actions}]
  matchResources:
    namespaceSelector:
      matchLabels:
        kubernetes.io/metadata.name: ${ns}
`;

/** Lesson «ValidatingAdmissionPolicy»: at most five replicas in shop. */
export const REPLICAS_LIMIT = `apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: replicas-limit
spec:
  failurePolicy: Fail
  matchConstraints:
    resourceRules:
    - apiGroups: ["apps"]
      apiVersions: ["v1"]
      operations: ["CREATE", "UPDATE"]
      resources: ["deployments"]
  validations:
  - expression: "object.spec.replicas <= 5"
    message: "no more than 5 replicas"
---
${binding('replicas-limit-shop', 'replicas-limit', 'Deny')}`;

export const REPLICAS_LIMIT_WARN = REPLICAS_LIMIT.replace('validationActions: [Deny]', 'validationActions: [Warn, Audit]');

/** The skeleton the learner completes: images only from registry.lab. */
export const REGISTRY_SKELETON = `apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: our-registry
spec:
  matchConstraints:
    resourceRules:
    - apiGroups: [""]
      apiVersions: ["v1"]
      operations: ["CREATE", "UPDATE"]
      resources: ["pods"]
  validations:
  - expression: "true"
    message: "images must come from registry.lab"
    reason: Forbidden
---
${binding('our-registry-shop', 'our-registry', 'Deny')}`;

export const REGISTRY_DONE = REGISTRY_SKELETON.replace(`expression: "true"`, `expression: "object.spec.containers.all(c, c.image.startsWith('registry.lab/'))"`);

/** A colleague's policy with an evaluation error on deployments without labels.team. */
export const TEAM_LABEL_BROKEN = `apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: team-label
spec:
  failurePolicy: Fail
  matchConstraints:
    resourceRules:
    - apiGroups: ["apps"]
      apiVersions: ["v1"]
      operations: ["CREATE", "UPDATE"]
      resources: ["deployments"]
  validations:
  - expression: "object.metadata.labels.team != ''"
    messageExpression: "'deployment ' + object.metadata.name + ' has no team label'"
---
${binding('team-label-shop', 'team-label', 'Deny')}`;

export const TEAM_LABEL_FIXED = TEAM_LABEL_BROKEN.replace(`object.metadata.labels.team != ''`, 'has(object.metadata.labels.team)');

/** Lesson «MutatingAdmissionPolicy»: every new pod in shop gets team=shop. */
export const TEAM_STAMP = `apiVersion: admissionregistration.k8s.io/v1
kind: MutatingAdmissionPolicy
metadata:
  name: team-stamp
spec:
  matchConstraints:
    resourceRules:
    - apiGroups: [""]
      apiVersions: ["v1"]
      operations: ["CREATE"]
      resources: ["pods"]
  failurePolicy: Fail
  reinvocationPolicy: Never
  mutations:
  - patchType: ApplyConfiguration
    applyConfiguration:
      expression: >
        Object{
          metadata: Object.metadata{
            labels: {"team": "shop"}
          }
        }
---
apiVersion: admissionregistration.k8s.io/v1
kind: MutatingAdmissionPolicyBinding
metadata:
  name: team-stamp-shop
spec:
  policyName: team-stamp
  matchResources:
    namespaceSelector:
      matchLabels:
        kubernetes.io/metadata.name: shop
`;

/** The validating policy the stamp has to satisfy. */
export const NEED_TEAM = `apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: need-team
spec:
  matchConstraints:
    resourceRules:
    - apiGroups: [""]
      apiVersions: ["v1"]
      operations: ["CREATE"]
      resources: ["pods"]
  validations:
  - expression: "has(object.metadata.labels) && 'team' in object.metadata.labels"
    message: "pods need a team label"
    reason: Forbidden
---
${binding('need-team-shop', 'need-team', 'Deny')}`;

/** A webhook whose service was removed with the policy tool that served it. */
export const GUARD_WEBHOOK = `apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingWebhookConfiguration
metadata:
  name: guard
webhooks:
- name: guard.policy.example.com
  admissionReviewVersions: ["v1"]
  sideEffects: None
  failurePolicy: Fail
  timeoutSeconds: 5
  clientConfig:
    service:
      namespace: policy
      name: guard
      path: /validate
  rules:
  - apiGroups: ["apps"]
    apiVersions: ["v1"]
    operations: ["CREATE", "UPDATE"]
    resources: ["deployments"]
`;

/** The exam: a mutating webhook that added a helper container to pods; its Service is gone, and it fails closed. */
export const SIDECAR_WEBHOOK = `apiVersion: admissionregistration.k8s.io/v1
kind: MutatingWebhookConfiguration
metadata:
  name: sidecar
webhooks:
- name: sidecar.mesh.example.com
  admissionReviewVersions: ["v1"]
  sideEffects: None
  failurePolicy: Fail
  timeoutSeconds: 5
  clientConfig:
    service:
      namespace: mesh
      name: sidecar
      path: /mutate
  rules:
  - apiGroups: [""]
    apiVersions: ["v1"]
    operations: ["CREATE"]
    resources: ["pods"]
`;

/**
 * Lesson «Pod Security Admission»: the pod as a developer wrote it. The
 * 8080 tag listens on an unprivileged port, so the restricted variant (not
 * root, no capabilities) also runs on a real node.
 */
export const WEB_POD = `apiVersion: v1
kind: Pod
metadata:
  name: web
  namespace: secure
spec:
  containers:
  - name: web
    image: trainer/web:8080
`;

/** The same pod meeting the restricted level. */
export const WEB_POD_RESTRICTED = `apiVersion: v1
kind: Pod
metadata:
  name: web
  namespace: secure
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 1000
    seccompProfile:
      type: RuntimeDefault
  containers:
  - name: web
    image: trainer/web:8080
    securityContext:
      allowPrivilegeEscalation: false
      capabilities:
        drop: ["ALL"]
`;

export const BIG_DEPLOYMENT = deployment('big', 7);

/** Every file by the name the terminals give it. */
export const FILES: Record<string, string> = {
  'alice.key': ALICE_KEY,
  'alice-csr.yaml': ALICE_CSR_YAML,
  'replicas-limit.yaml': REPLICAS_LIMIT,
  'replicas-limit-warn.yaml': REPLICAS_LIMIT_WARN,
  'registry.yaml': REGISTRY_SKELETON,
  'registry-done.yaml': REGISTRY_DONE,
  'team-label.yaml': TEAM_LABEL_BROKEN,
  'team-label-fixed.yaml': TEAM_LABEL_FIXED,
  'team-stamp.yaml': TEAM_STAMP,
  'need-team.yaml': NEED_TEAM,
  'guard-webhook.yaml': GUARD_WEBHOOK,
  'web.yaml': WEB_POD,
  'web-restricted.yaml': WEB_POD_RESTRICTED,
  'big.yaml': BIG_DEPLOYMENT,
};
