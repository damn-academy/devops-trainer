// Sources of module 7: the Kubernetes documentation for the pinned version
// (English pages: kubernetes.io has no Russian translation of these),
// the API reference and the CEL language definition.

import type { SourceLink, Sources } from '../../../core/types';

const k = (title: string, path: string): SourceLink => ({ title: `${title} — Kubernetes documentation`, url: `https://kubernetes.io/docs/${path}` });

export const M = {
  controlling: k('Controlling Access to the Kubernetes API', 'concepts/security/controlling-access/'),
  authn: k('Authenticating', 'reference/access-authn-authz/authentication/'),
  csr: k('Certificates and Certificate Signing Requests', 'reference/access-authn-authz/certificate-signing-requests/'),
  saConcept: k('Service Accounts', 'concepts/security/service-accounts/'),
  saAdmin: k('Managing Service Accounts', 'reference/access-authn-authz/service-accounts-admin/'),
  saTask: k('Configure Service Accounts for Pods', 'tasks/configure-pod-container/configure-service-account/'),
  projected: k('Projected Volumes', 'concepts/storage/projected-volumes/'),
  authz: k('Authorization', 'reference/access-authn-authz/authorization/'),
  rbac: k('Using RBAC Authorization', 'reference/access-authn-authz/rbac/'),
  rbacGood: k('Role Based Access Control Good Practices', 'concepts/security/rbac-good-practices/'),
  admission: k('Admission Control in Kubernetes', 'reference/access-authn-authz/admission-controllers/'),
  vap: k('Validating Admission Policy', 'reference/access-authn-authz/validating-admission-policy/'),
  map: k('Mutating Admission Policy', 'reference/access-authn-authz/mutating-admission-policy/'),
  cel: k('Common Expression Language in Kubernetes', 'reference/using-api/cel/'),
  webhooks: k('Dynamic Admission Control', 'reference/access-authn-authz/extensible-admission-controllers/'),
  webhookGood: k('Admission Webhook Good Practices', 'concepts/cluster-administration/admission-webhooks-good-practices/'),
  pss: k('Pod Security Standards', 'concepts/security/pod-security-standards/'),
  psa: k('Pod Security Admission', 'concepts/security/pod-security-admission/'),
  psaLabels: k('Enforce Pod Security Standards with Namespace Labels', 'tasks/configure-pod-container/enforce-standards-namespace-labels/'),
  securityContext: k('Configure a Security Context for a Pod or Container', 'tasks/configure-pod-container/security-context/'),
  audit: k('Auditing', 'tasks/debug/debug-cluster/audit/'),
  celSpec: { title: 'Common Expression Language — language definition', url: 'https://github.com/cel-expr/cel-spec/blob/master/doc/langdef.md' } as SourceLink,
};

export const src = (en: SourceLink[], ru: SourceLink[] = en): Sources => ({ en, ru });
