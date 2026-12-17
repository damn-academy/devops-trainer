// The contract between the Cozystack lab stage (stage.ts, lab.ts) and the
// labs of the Cozystack courses (web/src/blocks/cozystack/*/labs). A lab is a
// list of workshop parts whose goals are checked against CozyFacts, the state
// of the in-tab platform gathered by facts.ts. Content imports only types
// from here, so a lesson page does not pull in the platform.

import type { Bi } from '../../core/i18n';
import type { GoalFacts, WorkshopPart } from '../workshop/types';

/** Who the console and kubectl act as (platform.ts IDENTITIES). */
export type IdentityId =
  | 'platform-admin'
  | 'root-super-admin'
  | 'root-admin'
  | 'root-view'
  | 'academy-super-admin'
  | 'academy-admin'
  | 'academy-view';

export interface NodeFact {
  name: string;
  ready: boolean;
  /** Cordoned or drained: spec.unschedulable. */
  unschedulable: boolean;
  /** Powered off in the tab (`node fail`). */
  off: boolean;
  /** Allocatable CPU in millicores and memory in MiB. */
  cpu: number;
  memoryMi: number;
  /** Sum of the requests of the pods on the node. */
  cpuRequested: number;
  memoryRequestedMi: number;
  pods: number;
  /** LINSTOR volume replicas placed on this node. */
  volumes: number;
}

export interface Condition {
  status: 'True' | 'False' | 'Unknown';
  reason?: string;
  message?: string;
}

export interface TenantFact {
  name: string;
  /** The tenant object's namespace (the parent's namespace). */
  parentNs: string;
  /** The namespace the tenant gets: tenant-<name> or <parent ns>-<name>. */
  namespace: string;
  ready: boolean;
  /** spec.resourceQuotas as written: { cpu: '8', memory: '16Gi', storage: '60Gi' }. */
  quotas: Record<string, string>;
  /** Whether the namespace exists, and its labels. */
  nsExists: boolean;
  nsLabels: Record<string, string>;
  /** The ResourceQuota tenant-quota in the tenant's namespace: hard limits, or null. */
  quotaObject: Record<string, string> | null;
  /** The ResourceQuota tenant-quota-allocated the tenant quota controller writes when the tenant shares a pool: hard limits, or null. */
  allocatedQuota?: Record<string, string> | null;
}

export interface AppFact {
  /** The kind in apps.cozystack.io: Postgres, VMDisk, VMInstance, Tenant… */
  kind: string;
  name: string;
  ns: string;
  ready: Condition | null;
  workloadsReady: Condition | null;
  spec: Record<string, unknown>;
  /** managedFields[].manager of the create: 'kubectl-client-side-apply', 'kubectl-create', 'cozystack-console'… */
  managers: string[];
  /** The user who created it, when the stage saw the request (console or terminal). */
  createdBy?: string;
  /** How it was created, when the stage saw the request. */
  via?: 'console' | 'kubectl';
  deleting: boolean;
}

export interface ReleaseFact {
  name: string;
  ns: string;
  ready: Condition | null;
}

export interface PodFact {
  name: string;
  ns: string;
  node: string;
  phase: string;
  ready: boolean;
  labels: Record<string, string>;
  /** Kind/name of the controller owner. */
  owner?: string;
  deleting: boolean;
}

export interface PvcFact {
  name: string;
  ns: string;
  phase: string;
  storageClass: string;
  size: string;
  /** Nodes that hold a replica of the volume. */
  replicaNodes: string[];
}

export interface PostgresFact {
  /** The application name (the CNPG cluster is postgres-<name>). */
  name: string;
  ns: string;
  instances: number;
  readyInstances: number;
  phase: string;
  primary: string;
  primaryNode: string;
  /** Nodes of the running instances. */
  nodes: string[];
  /** How many times a replica was promoted because the primary's node failed. */
  failovers: number;
  /** Switchovers: the primary handed over to a replica because its node was cordoned. */
  switchovers?: number;
}

export interface VmFact {
  /** The application name (the VMI is vm-instance-<name>). */
  name: string;
  ns: string;
  uid: string;
  phase: string;
  ready: boolean;
  node: string;
  /** Completed live migrations, and the nodes the VMI ran on in order. */
  migrations: number;
  nodesSeen: string[];
  /** Whether the VMI stopped running at any time since it first ran. */
  interrupted: boolean;
  // E5: VM configuration and evidence from the real Linux guest.
  disks?: { name: string; size: string; bus: string; optical: boolean }[];
  instanceType?: string;
  /** Requested type can differ until the VMI restarts. */
  requestedInstanceType?: string;
  restartRequired?: boolean;
  externalAddress?: string;
  externalPorts?: { port: number; targetPort: number; protocol: string }[];
  guest?: {
    backend: 'v86' | 'fallback' | 'stopped';
    loggedIn: boolean;
    commands: string[];
    listeningPorts: number[];
    curlReached: boolean;
  };
}

export interface DataVolumeFact {
  name: string;
  ns: string;
  phase: string;
  progress: string;
}

export interface TypedFact {
  line: string;
  /** Stage clock, ms. */
  at: number;
  exit: number;
  out: string;
  /** IdentityId the command ran as. */
  who: string;
}

export interface ConsoleFact {
  /** What the console asked the API for, as path and method, with the identity. */
  requests: { method: string; path: string; who: string; at: number }[];
  /** The console pages the learner opened, as paths under the console's base (/marketplace, /console/tenants/…). */
  pages?: { path: string; who: string; at: number }[];
}

export interface VmConsoleFact {
  /** Serial console sessions: which VM, and whether the guest login succeeded. */
  sessions: { ns: string; vm: string; loggedIn: boolean; user?: string; at: number }[];
}

// E2: credentials, network and observability facts. Arrays are bounded by their collectors.
export interface NetworkServiceFact { ns: string; name: string; type: string; addresses: string[] }
export interface NetworkIngressFact { ns: string; name: string; hosts: string[]; class: string }
export interface CredentialFact {
  ns: string; app: string; kind: string; user: string;
  state: 'NotIssued' | 'Minted' | 'Revoked' | 'Migrated';
  mints: number; revokes: number;
  connections: import('./credentials').ConnectionAttempt[];
}


// E4: tenant Kubernetes and repository facts, optional for older C0 fixtures.
export interface TenantClusterFact {
  name: string; ns: string; controlPlane: string;
  nodes: { name: string; ready: boolean }[];
  inside: {
    namespaces: string[];
    deployments: { name: string; ns: string; replicas: number; ready: number }[];
    pods: { name: string; ns: string; phase: string; ready: boolean }[];
    services: { name: string; ns: string; type: string; clusterIP: string }[];
    ingresses: { name: string; ns: string; hosts: string[] }[];
    flux: { name: string; ns: string; kind: string; ready: boolean; revision: string }[];
  };
}
export interface CozyFacts {
  // E1: populated by the clients extension.
  clients?: ClientsFact;
  // E2 extension facts are optional for older saved labs and fixtures.
  credentials?: CredentialFact[];
  net?: { services: NetworkServiceFact[]; ingresses: NetworkIngressFact[]; requests: import('./net/curl').NetworkRequestFact[] };
  services?: NetworkServiceFact[];
  ingress?: NetworkIngressFact[];
  credentialConnections?: import('./credentials').ConnectionAttempt[];
  logs?: { ns: string; app?: string; query: string; who: string; at: number }[];
  metrics?: { ns: string; app: string; peakCPU: number; peakMemory: number; peakDisk: number }[];
  alerts?: import('./obs/metrics').Alert[];
  // E3: backup objects and verified restore provenance.
  backups?: { kind: string; namespace: string; name: string; app: string; phase: string; bucket: string; prefix: string }[];
  restores?: { source: string; target: string; dataMatched: boolean; at?: number }[];
  /** BackupJobs, Plans and RestoreJobs of backups.cozystack.io as the learner wrote them, with their phase. */
  backupJobs?: { namespace: string; name: string; kind: string; app: string; backupClassName: string; phase: string; plan: string }[];
  plans?: { namespace: string; name: string; kind: string; app: string; backupClassName: string; scheduleType: string; cron: string }[];
  restoreJobs?: { namespace: string; name: string; backup: string; target: string; recoveryTime: string; phase: string }[];

  /** RedisFailovers: the current primary pod and the pods that were primary before it, oldest first. */
  redis?: { ns: string; name: string; master: string; history: string[] }[];
  // E4
  clusters?: TenantClusterFact[];
  git?: { applied: { cluster: string; ns: string; name: string; revision: string; ready: boolean }[]; commits: { repo: string; sha: string; message: string; files: Record<string, string> }[] };
  nodes: NodeFact[];
  tenants: TenantFact[];
  apps: AppFact[];
  releases: ReleaseFact[];
  pods: PodFact[];
  pvcs: PvcFact[];
  postgres: PostgresFact[];
  vms: VmFact[];
  dataVolumes: DataVolumeFact[];
  storageClasses: string[];
  /** Tables and row counts of the PGlite databases, by "<namespace>/<release>". */
  sql: Record<string, Record<string, number>>;
  typed: TypedFact[];
  console: ConsoleFact;
  vmConsole: VmConsoleFact;
}

/** What a lab goal is checked against: the platform's facts plus the shell's bookkeeping. */
export interface CozyStepFacts extends GoalFacts {
  c: CozyFacts;
}

export type CozyPart = WorkshopPart<CozyStepFacts>;

/**
 * A step of a lab's preparation beyond creating missing objects. Every step
 * must be idempotent: it runs again when the learner reopens the lab on the
 * saved tenant.
 * - `kubectl`: a command as the platform administrator (a `patch` of an object
 *   that exists); a failure is logged, not fatal, unless `required`.
 * - `sql`: SQL run as the database owner on a Postgres cluster
 *   (`<namespace>/postgres-<name>`) once its primary is ready.
 * - `wait`: polls `kubectl get …` as the platform administrator until its
 *   output matches `match` (a regular expression).
 */
export type PrepareStep =
  | { kubectl: string[]; stdin?: string; required?: boolean }
  | { sql: { cluster: string; sql: string } }
  | { wait: { args: string[]; match: string; timeoutSec?: number } };

/**
 * One lab. `prepare` brings the shared platform to the lab's starting state
 * (idempotently: it creates what is missing and leaves what the learner made
 * in earlier labs); `identity` is the identity the console and terminal start
 * as; `parts` are shown in the steps panel.
 */
export interface CozyLab {
  id: string;
  title: Bi;
  /** One paragraph on the lab's landing, before Start. */
  intro: Bi;
  identity: IdentityId;
  /**
   * The lab's starting state, in order: a manifest (YAML) is created as the
   * platform administrator if its object is missing; a step does what a
   * manifest cannot (change an object that exists, seed a database, wait).
   */
  prepare?: (string | PrepareStep)[];
  /**
   * Merge patches the platform administrator applies before `prepare`, on every
   * start (they are idempotent): settings of objects that exist from boot,
   * such as `seaweedfs: true` on the root tenant for the platform backup bucket.
   */
  preparePatches?: { resource: string; name: string; namespace?: string; patch: Record<string, unknown> }[];
  /** Files in the learner's home directory: name → content (a Bi gives the comments of a draft in the page's language). */
  files?: Record<string, string | Bi>;
  /** The panel the stage opens on (console by default). */
  panel?: 'console' | 'terminal' | 'monitoring';
  /** The lab's key command and what the real platform printed for it (goldens/1.8.0): shown instead of the lab on a phone. */
  sample?: { command: string; output: string };
  parts: CozyPart[];
}

// E1: application client state, keyed by namespace/release/resource.
export interface ClientsFact {
  /** Keys: mariadb|clickhouse/namespace/release/database; value: table -> row count. */
  sql: Record<string, Record<string, number>>;
  redis: Record<string, Record<string, string>>;
  kafka: Record<string, { partition: number; offset: number; value: string }[]>;
  rabbitmq: Record<string, string[]>;
  buckets: Record<string, { key: string; size: number }[]>;
}
