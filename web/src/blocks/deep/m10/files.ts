// Files of the Kubernetes step of lesson 6 (module 10), without imports, so
// that tools/kube-wasm/test/record-m10.mjs can load them under Node.js and
// record the real API server's answers (tests/fixtures/kube-wasm-m10).

export const VAP_YAML = `apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: images-by-digest
spec:
  failurePolicy: Fail
  matchConstraints:
    resourceRules:
    - apiGroups: [""]
      apiVersions: ["v1"]
      operations: ["CREATE", "UPDATE"]
      resources: ["pods"]
  validations:
  - expression: "object.spec.containers.all(c, c.image.startsWith('registry.lab/') && c.image.contains('@sha256:'))"
    message: "images must come from registry.lab and be pinned by a digest"`;

/** The policy file of the step: the policy above and its binding to the namespace shop. */
export const VAP_FILE = `${VAP_YAML}
---
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicyBinding
metadata:
  name: images-by-digest-shop
spec:
  policyName: images-by-digest
  validationActions: [Deny]
  matchResources:
    namespaceSelector:
      matchLabels:
        kubernetes.io/metadata.name: shop
`;

export const FILES: Record<string, string> = { 'images-by-digest.yaml': VAP_FILE };
