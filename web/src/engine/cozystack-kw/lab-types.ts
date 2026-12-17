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
/** One run of the terminal's `writer` (obs/writer.ts): a try per second, each a new connection and one INSERT. */
export interface WriterRun {
  ns: string; app: string; cluster: string; service: string; host: string;
  user: string; database: string; table: string; managed: boolean;
  /** Stage clock, ms. */
  started: number; stopped?: number;
  ok: number; errors: number;
  /** Every try: its number (the row's n), when, whether the row was committed, the primary at the time and the client's error. */
  tries: { n: number; at: number; ok: boolean; primary?: string; error?: string }[];
  /** Only in facts: whether it still writes. */
  running?: boolean;
}

export interface CozyFacts {
  /** Runs of the terminal's writer (C1 labs of modules 2 and 3), oldest first. */
  writer?: WriterRun[];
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

/** What a lab's `setup` may do on the platform (prepare.ts). */
export interface LabSetup {
  /** kubectl as the platform administrator. */
  kubectl(args: string[], stdin?: string): Promise<{ code: number; stdout: string; stderr: string }>;
  /** Runs SQL as the database owner on the Postgres of "<namespace>/postgres-<name>"; returns the rows of the last statement. */
  sql(cluster: string, sql: string): Promise<Record<string, unknown>[]>;
  /** Polls `fn` every half second until it is true; throws after `timeoutMs` (default 5 minutes). */
  until(what: string, fn: () => Promise<boolean>, timeoutMs?: number): Promise<void>;
  /** A progress line for the lab card while the platform is being prepared. */
  say(s: string): void;
  /** Sets an environment variable of the learner's terminal (kept with the lab's home). */
  setEnv(name: string, value: string): void;
  /** Puts a file into the learner's home directory unless the learner already has one by that name (a Bi gives it in the page's language); it takes the place of the lab's `files` entry. */
  setFile(name: string, content: string | Bi): void;
}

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
  /** Manifests (YAML) applied as the platform administrator before the lab starts, if their objects are missing. */
  prepare?: string[];
  /**
   * After `prepare`: brings a tenant that earlier labs left behind to this
   * lab's start, as the platform administrator (reset a field an earlier lab
   * changed, add users, seed rows, wait until an application is Ready). It
   * runs on every start, so it must be idempotent and keep what the learner
   * made that the lab does not depend on.
   */
  setup?: (p: LabSetup) => Promise<void>;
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
