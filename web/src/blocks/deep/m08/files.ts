// The manifests of module 8: one kind, Website in the group web.example.com,
// grows through the module. Lesson 1 teaches the API the kind with a minimal
// schema (CRD_V1); lesson 2 and the operator lessons use the full definition
// (files/website-crd.yaml: limits, defaults, CEL rules, the status
// subresource and printer columns), which the Go operator's verification
// (tools/deep-operator/verify.sh) applies too; lesson 3 serves two versions
// (CRD_VERSIONS). Every answer of the API server quoted in the lessons was
// recorded on kube-apiserver 1.37.2 with these files
// (~/projects/damn-academy/deep/module-08/real/).

import WEBSITE_CRD_FULL from './files/website-crd.yaml?raw';

export const WEBSITE_CRD = WEBSITE_CRD_FULL;

export const CRD_V1 = `apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: websites.web.example.com
spec:
  group: web.example.com
  names:
    kind: Website
    plural: websites
    singular: website
    shortNames: [ws]
  scope: Namespaced
  versions:
    - name: v1
      served: true
      storage: true
      schema:
        openAPIV3Schema:
          type: object
          properties:
            spec:
              type: object
              properties:
                image:
                  type: string
                replicas:
                  type: integer
`;

/** Two served versions: v1alpha1 named the address `host`, v1 calls it `domain` and is stored. */
export const CRD_VERSIONS = `apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: websites.web.example.com
spec:
  group: web.example.com
  names:
    kind: Website
    plural: websites
    singular: website
    shortNames: [ws]
  scope: Namespaced
  versions:
    - name: v1alpha1
      served: true
      storage: false
      deprecated: true
      deprecationWarning: "web.example.com/v1alpha1 Website is deprecated; use web.example.com/v1"
      schema:
        openAPIV3Schema:
          type: object
          properties:
            spec:
              type: object
              properties:
                image: {type: string}
                replicas: {type: integer}
                host: {type: string}
    - name: v1
      served: true
      storage: true
      schema:
        openAPIV3Schema:
          type: object
          properties:
            spec:
              type: object
              properties:
                image: {type: string}
                replicas: {type: integer}
                domain: {type: string}
`;

/** The same definition while v1alpha1 is still the stored version (the start of lesson 3). */
export const CRD_ALPHA_STORED = CRD_VERSIONS.replace('      storage: false\n      deprecated: true', '      storage: true\n      deprecated: true').replace(/(- name: v1\n {6}served: true\n {6})storage: true/, '$1storage: false');

export const site = (name: string, spec: Record<string, string | number | boolean>, apiVersion = 'web.example.com/v1', extra = '') => `apiVersion: ${apiVersion}
kind: Website
metadata:
  name: ${name}${extra}
spec:
${Object.entries(spec).map(([k, v]) => `  ${k}: ${v}`).join('\n')}
`;

export const BLOG = site('blog', { image: 'trainer/web:1.0', replicas: 2 });
export const TYPO = site('typo', { image: 'trainer/web:1.0', replcias: 3 });
export const BIG = site('big', { image: 'trainer/web:1.0', replicas: 50 });
export const GOLD = site('gold', { image: 'trainer/web:1.0', tier: 'gold' });
export const EMPTY = site('empty', { replicas: 1 });
export const HTTPS = site('shop', { image: 'trainer/web:1.0', tls: true });
export const SHOP = site('shop', { image: 'trainer/web:1.0', tls: true, domain: 'shop.example.com' });
export const OLD = site('old', { image: 'trainer/web:1.0', replicas: 1, host: 'old.example.com' }, 'web.example.com/v1alpha1');
/** A Website that an operator once marked with its finalizer. */
export const HELD = (name: string, ns = '') => site(name, { image: 'trainer/web:1.0', domain: `${name}.example.com` }, 'web.example.com/v1', `${ns ? `\n  namespace: ${ns}` : ''}\n  finalizers:\n    - web.example.com/dns-record`);
