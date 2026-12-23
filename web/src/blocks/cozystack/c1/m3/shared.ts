// Helpers of module 3 «Postgres и учётные данные»: the builders and sources of
// modules 1–3 (../m1/shared.ts) plus the sources only this module cites. Every
// fact of the module is checked on Cozystack 1.8.0: goldens transcripts 03, 04,
// 09 and 10, and the v1.8.0 source of the postgres chart (db.yaml,
// credentials.yaml, _accounts.tpl, init-script.yaml, values.yaml) and of the
// credentials API (pkg/registry/core/credential, pkg/apis/core/v1alpha1).

import type { SourceLink } from '../../../../core/types';
import { S as M1_SOURCES } from '../m1/shared';

export { BLOCK, VERIFIED, after, c0Link, c1Link, callout, concept, figure, finalTitle, howto, lab, look, matrix, mcq, moduleQuiz, more, options, quiz, src, summary, text } from '../m1/shared';

const gh = (title: string, path: string): SourceLink => ({ title: `${title} — Cozystack v1.8.0 source`, url: `https://github.com/cozystack/cozystack/tree/v1.8.0/${path}` });
const ext = (title: string, url: string): SourceLink => ({ title, url });

export const S = {
  ...M1_SOURCES,
  postgresInit: gh('The postgres chart: init script (roles, grants, removed users and databases)', 'packages/apps/postgres/templates/init-script.yaml'),
  postgresValues: gh('The postgres chart: users, databases and quorum values', 'packages/apps/postgres/values.yaml'),
  credentialTypes: gh('Credential origins: NotIssued, Migrated, Minted, Revoked', 'pkg/apis/core/v1alpha1/credential_types.go'),
  credentialEvents: gh('Events CredentialIssued and CredentialRevoked', 'pkg/registry/core/credential/event.go'),
  k8sSecrets: ext('Secrets — Kubernetes documentation', 'https://kubernetes.io/docs/concepts/configuration/secret/'),
  libpqParams: ext('PostgreSQL: libpq parameter keywords', 'https://www.postgresql.org/docs/current/libpq-connect.html#LIBPQ-PARAMKEYWORDS'),
  pgAuthPassword: ext('PostgreSQL: Password authentication', 'https://www.postgresql.org/docs/current/auth-password.html'),
  cnpgReplication: ext('CloudNativePG 1.30: Replication', 'https://cloudnative-pg.io/documentation/1.30/replication/'),
  cnpgSyncCode: ext('CloudNativePG v1.30.0: how minSyncReplicas and maxSyncReplicas lower the synchronous standbys', 'https://github.com/cloudnative-pg/cloudnative-pg/blob/v1.30.0/pkg/postgres/replication/legacy.go'),
  nodeController: ext('Nodes: node controller and heartbeats — Kubernetes documentation', 'https://kubernetes.io/docs/concepts/architecture/nodes/#node-controller'),
};

/** Names the lessons, the labs and the model share. */
export const NAMES = {
  app: 'orders',
  ns: 'tenant-academy',
  rw: 'postgres-orders-rw',
  credWeb: 'postgres-orders.web',
  credWeb2: 'postgres-orders.web2',
  service: 'orders-api',
  secret: 'orders-db',
} as const;

/** The mint and revoke requests as the lessons type them (transcript 04, with the body in a file as in C0's lab). */
export const mintCmd = (cred: string, op: 'mint' | 'revoke' = 'mint') =>
  `kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/${cred}/${op} -f credential-request.json`;
