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

/** The Backup kind: the reference CRD of the design lab (checked on kube-apiserver 1.37.2, module-08/real/lab-backup-and-exam.txt). */

export const BACKUP_CRD = `apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: backups.ops.example.com
spec:
  group: ops.example.com
  names:
    kind: Backup
    plural: backups
    singular: backup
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
              required: [schedule, target]
              x-kubernetes-validations:
                - rule: "self.schedule.split(' ').size() == 5"
                  message: "schedule must be a cron expression with five fields"
              properties:
                schedule:
                  type: string
                target:
                  type: string
                  x-kubernetes-validations:
                    - rule: "self == oldSelf"
                      message: "target cannot be changed"
                keep:
                  type: integer
                  minimum: 1
                  maximum: 30
                  default: 7
`;

const backup = (name: string, schedule: string, extra = '') => `apiVersion: ops.example.com/v1
kind: Backup
metadata:
  name: ${name}
spec:
  schedule: "${schedule}"
  target: shop-db${extra}
`;
export const NIGHTLY = backup('nightly', '0 3 * * *');
export const BAD_CRON = backup('hourly', 'every hour');
export const BAD_KEEP = backup('forever', '0 4 * * *', '\n  keep: 365');

// ── The exam's clusters ──

export const ns = (name: string) => `apiVersion: v1
kind: Namespace
metadata:
  name: ${name}
`;
/** The CRD of the column and category cards: lesson 1's kind with a domain field. */
export const CRD_DOMAIN = CRD_V1.replace('                replicas:\n                  type: integer\n', '                replicas:\n                  type: integer\n                domain:\n                  type: string\n');
export const SITES = [site('blog', { image: 'trainer/web:1.0', replicas: 2, domain: 'blog.example.com' }), site('shop', { image: 'trainer/web:1.0', replicas: 3, domain: 'shop.example.com' })];
/** A Backup the backup operator once marked with its finalizer, in the namespace db. */
export const HELD_BACKUP = `apiVersion: ops.example.com/v1
kind: Backup
metadata:
  name: nightly
  namespace: db
  finalizers:
    - ops.example.com/snapshot
spec:
  schedule: "0 3 * * *"
  target: orders-db
`;
export const VIP = site('vip', { image: 'trainer/web:1.0', tier: 'premium', replicas: 1, domain: 'vip.example.com' });
export const OUTSIDE = site('outside', { image: 'docker.io/library/nginx:1.27' });

/** Every file of the module by the name a lesson or a reference transcript (tests/fixtures/kube-wasm-m08) gives it. */
export const FILES: Record<string, string> = {
  'crd.yaml': CRD_V1,
  'website-crd.yaml': WEBSITE_CRD,
  'crd-alpha.yaml': CRD_ALPHA_STORED,
  'crd-v1.yaml': CRD_VERSIONS,
  'crd-domain.yaml': CRD_DOMAIN,
  'blog.yaml': BLOG,
  'typo.yaml': TYPO,
  'big.yaml': BIG,
  'gold.yaml': GOLD,
  'empty.yaml': EMPTY,
  'https.yaml': HTTPS,
  'shop.yaml': SHOP,
  'old.yaml': OLD,
  'sites.yaml': SITES.join('---\n'),
  'vip.yaml': VIP,
  'outside.yaml': OUTSIDE,
  'backup-crd.yaml': BACKUP_CRD,
  'nightly.yaml': NIGHTLY,
  'bad-cron.yaml': BAD_CRON,
  'bad-keep.yaml': BAD_KEEP,
  'db.yaml': `${ns('db')}---\n${HELD_BACKUP}`,
  'promo.yaml': `${ns('promo')}---\n${HELD('landing', 'promo')}---\n${HELD('sale', 'promo')}`,
};
