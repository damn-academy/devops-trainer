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
  | 'academy-view'
  | 'vellum-super-admin'
  | 'nordline-super-admin'
  | 'nordline-admin'
  | 'orders-view'
  /** A user of the Keycloak realm cozy (keycloak.ts realmIdentities). */
  | `kc:${string}`;

export interface NodeFact {
  name: string;
  ready: boolean;
  /** Cordoned or drained: spec.unschedulable. */
  unschedulable: boolean;
  /** spec.taints: key, value and effect. */
  taints?: { key: string; value?: string; effect: string }[];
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
  /** status.used of tenant-quota and tenant-quota-allocated: what the tenant's pods take now (a lab's numbers follow the live platform). */
  quotaUsed?: Record<string, string>;
  allocatedUsed?: Record<string, string>;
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
  /** metadata.labels (cozystack-api keeps an application's labels). */
  labels?: Record<string, string>;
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
  /** C2: spec.dependsOn as `<namespace>/<name>`, and the message of the dependency the release waits for («dependency 'cozy-keycloak/keycloak' is not ready»). */
  dependsOn?: string[];
  waitsFor?: string;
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
  /** Completed live migrations of the VirtualMachine over all its VMIs (a restart starts `migrations` again, not this). */
  vmMigrations?: number;
  // E5: VM configuration and evidence from the real Linux guest.
  disks?: { name: string; size: string; bus: string; optical: boolean }[];
  instanceType?: string;
  /** Requested type can differ until the VMI restarts. */
  requestedInstanceType?: string;
  restartRequired?: boolean;
  /** VMI status.memory: what the VMI asks for now, what the guest has, and the size it booted with (KubeVirt v1.9.0). */
  memoryRequested?: string;
  memoryCurrent?: string;
  memoryAtBoot?: string;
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
  /** The kubeconfig context a kubectl or flux command went to ('management' for the platform), when the line ran one. */
  context?: string;
  /** The home file the line's output redirection wrote (path from home) and its content afterwards. */
  wrote?: { path: string; content: string };
  /** The SubjectAccessReviews the line created from a file and the API server's answers, whatever the output format printed. */
  reviews?: { user: string; groups: string[]; resourceAttributes: Record<string, string>; allowed: boolean }[];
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
  nodes: { name: string; ready: boolean; labels?: Record<string, string>; version?: string; unschedulable?: boolean }[];
  /** C2: the version of the Kubernetes application, of the KamajiControlPlane (spec and ready), and of each node pool (KubernetesNodes spec.version and its MachineDeployment). */
  versions?: {
    app: string;
    controlPlane: string;
    controlPlaneReady: boolean;
    pools: { name: string; version: string; machineDeployment: string; ready: number; replicas: number }[];
  };
  /** C2: the Machines of the cluster over time (tenantk8s/history.ts): when each appeared, became Running and went, on the stage clock. */
  machines?: { name: string; pool: string; version: string; created: number; running?: number; deleted?: number }[];
  inside: {
    namespaces: string[];
    deployments: { name: string; ns: string; replicas: number; ready: number }[];
    pods: { name: string; ns: string; phase: string; ready: boolean; node?: string }[];
    services: { name: string; ns: string; type: string; clusterIP: string }[];
    ingresses: { name: string; ns: string; hosts: string[] }[];
    flux: { name: string; ns: string; kind: string; ready: boolean; revision: string; suspended?: boolean; prune?: boolean; path?: string; targetNamespace?: string; kubeConfigSecret?: string; message?: string }[];
    // cert-manager addon (tenantk8s/certmanager.ts), Secrets by keys only, Ingress TLS and backends.
    certificates?: { name: string; ns: string; ready: boolean; secretName: string; issuer: string }[];
    clusterIssuers?: { name: string; ready: boolean }[];
    secrets?: { name: string; ns: string; keys: string[]; revision: string }[];
    ingressRules?: { name: string; ns: string; tls: { hosts: string[]; secretName: string }[]; issuer: string; backends: { host: string; service: string; port: number }[] }[];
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

// C2 (C2-DESIGN «Факты для проверок»), collected by facts-c2.ts.
/** A Package of cozystack.io: its variant, the Ready condition, the readiness of each dependency, the releases it owns, and how Helm holds it. */
export interface PackageFact {
  name: string;
  variant: string;
  ready: Condition | null;
  dependencies: Record<string, boolean>;
  /** HelmReleases labelled with the package, `<namespace>/<name>`. */
  releases: string[];
  /** helm.sh/resource-policy: keep, and whether the platform release's ownership metadata is on it. */
  keep: boolean;
  ownedByPlatform: boolean;
  /** spec.components.<name>.values, as written. */
  values: Record<string, unknown>;
}
/** A tenant in the tree: its quota, the pool the tenant quota controller left it (tenant-quota-allocated) and what its children took. */
export interface TenantTreeFact {
  name: string;
  namespace: string;
  /** The parent's namespace (where the Tenant object lives). */
  parentNs: string;
  quota: Record<string, string>;
  pool: Record<string, string> | null;
  children: string[];
  /** The sum of the children's quotas by resource: CPU in cores, memory and storage in bytes, counts as counts. */
  childrenSum: Record<string, number>;
  createdBy?: string;
}
/** One access question the learner asked: `kubectl auth can-i` or a SubjectAccessReview created from the terminal. */
export interface AccessCheckFact {
  via: 'can-i' | 'sar';
  /** Who the question was about (--as / spec.user, or the identity of the terminal), and the groups named. */
  user: string;
  groups: string[];
  verb: string;
  resource: string;
  namespace: string;
  allowed: boolean;
  /** The identity the terminal ran as. */
  who: string;
  at: number;
}
/** The catalog the customers see: the kinds of apps.cozystack.io, the cluster instance types and the images of cozy-public. */
export interface CatalogFact {
  kinds: string[];
  instanceTypes: { name: string; cpu: number; memory: string; labels: Record<string, string> }[];
  images: { name: string; image: string; phase: string; progress: string; storage: string }[];
}
/** A VirtualMachineInstanceMigration: the VMI, its phase, where from and where to, why it waits, and who ordered it. */
export interface MigrationFact {
  name: string;
  ns: string;
  vmi: string;
  phase: string;
  sourceNode: string;
  targetNode: string;
  /** Condition types that are True (migrationRejectedByResourceQuota …). */
  conditions: string[];
  /** 'evacuation' (a drain or cordon), 'workload-update' (a resize) or 'manual' (an object someone created). */
  origin: 'evacuation' | 'workload-update' | 'manual';
  createdBy?: string;
}
/**
 * The ticket queue of a lab (C2-DESIGN «Работы движка», item 11; tickets.ts): which ticket is
 * open, when each was prepared, arrived and was closed, what the learner typed while it was
 * open (reads: commands that change nothing; changes: commands that changed the platform and
 * succeeded), and the escalations the learner wrote.
 */
export interface TicketsFact {
  /** The part id of the ticket on duty now (arrived, not closed), or null. */
  open: string | null;
  items: {
    part: string;
    state: 'waiting' | 'preparing' | 'arrived' | 'closed';
    preparedAt?: number;
    arrivedAt?: number;
    closedAt?: number;
    /** The lines typed while the ticket was open (from its arrival to its closing). */
    reads: string[];
    changes: string[];
    /** The last preparation error, while it is retried. */
    error?: string;
  }[];
  escalations: { part: string; note: string; who: string; at: number }[];
}

/** A Keycloak realm user (keycloak.ts) and the groups it is in. */
export interface IdentityFact { realm: string; username: string; enabled: boolean; groups: string[]; by?: string }

export interface CozyFacts {
  /** The credentials Secret of every user of every Bucket (facts-c2.ts), present or not. */
  bucketKeys?: { ns: string; bucket: string; user: string; secret: string; present: boolean }[];
  /** The ticket queue of a lab with `tickets` (tickets.ts); absent elsewhere. */
  tickets?: TicketsFact;
  // C2 facts (facts-c2.ts, keycloak.ts); optional for older fixtures.
  packages?: PackageFact[];
  bundles?: { enabled: string[]; disabled: string[] };
  tenantTree?: TenantTreeFact[];
  identities?: IdentityFact[];
  accessChecks?: AccessCheckFact[];
  catalog?: CatalogFact;
  migrations?: MigrationFact[];
  /** RoleBindings of the tenant namespaces (`tenant-*`) with their subjects (facts-c2.ts): who has access besides the groups. */
  roleBindings?: { ns: string; name: string; role: string; subjects: { kind: string; name: string }[] }[];
  /** BackupClasses of backups.cozystack.io with the application kinds their strategies serve. */
  backupClasses?: { name: string; kinds: string[] }[];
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
  /** Console log queries: the filter, the pods picked in the stream picker, and the last lines returned (clipped), when known. */
  logs?: { ns: string; app?: string; query: string; who: string; at: number; pods?: string[]; lines?: string[] }[];
  metrics?: { ns: string; app: string; peakCPU: number; peakMemory: number; peakDisk: number; peakWaiting?: number; currentDisk?: number }[];
  alerts?: import('./obs/metrics').Alert[];
  /** Applications the learner looked at on the Monitoring tab (`<ns>/<app>`), with the identity. */
  monitoring?: { app: string; who: string; at: number; picked?: boolean }[];
  // E3: backup objects and verified restore provenance.
  /** `takenAt`: spec.takenAt of a Cozystack Backup, the start rounded down to the second (status.takenAt is empty). */
  backups?: { kind: string; namespace: string; name: string; app: string; phase: string; bucket: string; prefix: string; takenAt?: string }[];
  restores?: { source: string; target: string; dataMatched: boolean; at?: number }[];
  /** BackupJobs, Plans and RestoreJobs of backups.cozystack.io as the learner wrote them, with their phase. */
  backupJobs?: { namespace: string; name: string; kind: string; app: string; backupClassName: string; phase: string; plan: string; reason?: string }[];
  plans?: { namespace: string; name: string; kind: string; app: string; backupClassName: string; scheduleType: string; cron: string }[];
  restoreJobs?: { namespace: string; name: string; backup: string; target: string; recoveryTime: string; phase: string; targetNamespace?: string; reason?: string; message?: string }[];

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
  /** The stage clock when this lab was first prepared on this platform (0 when unknown): what came before belongs to earlier labs. */
  since?: number;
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
   * 'own': the lab runs on a clean platform of its own, saved apart from the
   * course's shared platform (the capstone); 'course' (default): the shared
   * platform that carries the tenant from lab to lab.
   */
  platform?: 'course' | 'own';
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
  /**
   * Steps a manifest cannot express (wait for an application, scale a
   * Deployment in a tenant cluster, revoke a password), run after `prepare`
   * and after the lab's files are in the home directory. It runs on every
   * start, so it must be idempotent; `reached` tells it whether the learner
   * already works on this lab, so that it does not undo their progress.
   */
  setup?: (s: LabSetup) => Promise<void>;
  /** Files in the learner's home directory: name → content (a Bi gives the comments of a draft in the page's language). */
  files?: Record<string, string | Bi>;
  /**
   * For an exam: the file → the exam task that uses it. A file whose task the attempt did not
   * draw is not laid out, so the home folder holds no manifest that no task mentions.
   */
  taskFiles?: Record<string, string>;
  /**
   * For an exam: the preparation of the drawn tasks (the exam page passes their ids). What it
   * returns replaces the lab's own fields, so a variant prepares only the failures its tasks need.
   */
  drawn?: (tasks: string[]) => Partial<Pick<CozyLab, 'prepare' | 'preparePatches' | 'setup' | 'files'>>;
  /** The panel the stage opens on (console by default). */
  panel?: 'console' | 'terminal' | 'monitoring';
  /**
   * The lab's key command and what the real platform printed for it (goldens/1.8.0): shown on
   * the lab card on a phone, and in the lab window on any screen as «an example from the reference platform».
   */
  sample?: { command: string; output: string };
  /**
   * Whether the servers carry a power button. Course C2 hides it unless the lab asks for it:
   * powering a node off is the server administrator's work (course C3), not the platform operator's (ПРА-7/1).
   */
  power?: boolean;
  parts: CozyPart[];
  /**
   * A queue of tickets (C2 module 11): the parts named here arrive one at a
   * time in the steps panel, each after the one before it is closed, and each
   * is prepared on the platform only then (CozyTicket). Every part of such a
   * lab is a ticket, in the order of `parts`.
   */
  tickets?: CozyTicket[];
}

/**
 * One ticket of a lab's queue (CozyLab.tickets): the part of the lab that
 * shows it, and how its failure is prepared on the platform. The stage
 * prepares a ticket in the background (tickets.ts) once the ticket before
 * it has arrived, and the ticket arrives (its part appears in the queue on
 * the left and its goals start to be checked) when it is prepared and the
 * ticket before it is closed. A ticket is prepared once per platform: the
 * stage keeps that it was prepared with the saved platform, so a reload does
 * not break again what the learner has started to fix. The preparation must
 * still be idempotent, because a reload in the middle of it runs it again.
 */
export interface CozyTicket {
  /** The id of the CozyPart that is this ticket. */
  part: string;
  /** Manifests and steps, as CozyLab.prepare. */
  prepare?: (string | PrepareStep)[];
  /** What a manifest cannot do (break a quota after an install, delete an application), as CozyLab.setup. */
  setup?: (s: LabSetup) => Promise<void>;
  /** Whether it may be prepared while the ticket before it is still open (default true); false waits for that ticket's closing. */
  early?: boolean;
}

/** What a lab's `setup` gets (prepare.ts). */
export interface LabSetup {
  /** kubectl in the platform cluster as the platform administrator. */
  kubectl(args: string[], stdin?: string): Promise<{ code: number; stdout: string; stderr: string }>;
  /** kubectl in a running tenant cluster (`front` in `tenant-academy`) as its administrator; code 1 when it does not run. */
  clusterKubectl(cluster: string, args: string[], stdin?: string, ns?: string): Promise<{ code: number; stdout: string; stderr: string }>;
  /** Polls `fn` every second until it is true; throws with `what` after `timeoutMs` (default 10 minutes). */
  until(what: string | Bi, fn: () => Promise<boolean>, timeoutMs?: number): Promise<void>;
  /** The learner's home files (name → content), editable in place. */
  files: Record<string, string>;
  /** Goals of this lab the learner has already reached. */
  reached: string[];
  /**
   * The ticket is prepared again after «Start the ticket again» or after its preparation failed
   * (TicketQueue.restart): what the learner changed must be broken again, not taken as prepared.
   */
  again?: boolean;
  /** A kubeconfig of tenant academy's administrator, for programs such as Flux (context `academy`). */
  managementKubeconfig(): string;
  /** A kubeconfig that acts as a ServiceAccount of a tenant namespace (the account and its RoleBindings are the lab's to create). */
  serviceAccountKubeconfig(ns: string, name: string): string;
  /** Commits files to the main branch of a repository of the tab's Git server (null deletes a file); creates the repository if needed. */
  gitCommit(repo: string, files: Record<string, string | null>, message: string): Promise<void>;
  /** Runs SQL as the database owner in the Postgres application `app` of `ns`, after its declared users and databases exist (tables of database <db> live in schema db_<db>). */
  sql(ns: string, app: string, statements: string): Promise<void>;
  /** Adds the contexts of a kubeconfig to ~/.kube/config next to the platform's context `management` (current). */
  mergeKubeconfig(text: string): Promise<void>;
  /** Fills the volume of a pod to its current capacity (obs/metrics.ts fillVolume): writes fail until the claim grows. */
  fillVolume(ns: string, pod: string): Promise<void>;
  /**
   * Boots the Linux guest of a running VMI without a console, as a running
   * machine of the platform is running whether anyone looks at it or not
   * (vm/runtime.ts startGuest), and starts a service in it if its port is
   * not listening. Resolves once the guest serves the port; a lab need not
   * wait for it. Does nothing where no v86 guest runs (Node tests).
   */
  startGuest(ns: string, vmi: string, service?: { port: number; command: string }): Promise<void>;
  /** Runs the flux CLI (`install`, `create`, `reconcile` …) against a running tenant cluster. */
  flux(cluster: string, args: string[], ns?: string): Promise<{ code: number; out: string }>;
  /** Progress line for the lab card. */
  say(s: string): void;
  /** Tells the learner, above the terminal and in it, what the setup changed in the tenant (an application it removed). */
  notice(text: Bi): void;
  /** Sets an environment variable of the learner's terminal (PGPASSWORD of a password the lab minted). */
  setEnv(name: string, value: string): void;
  /** Puts a file into the learner's home directory unless the learner already has one by that name (a Bi gives it in the page's language). */
  setFile(name: string, content: string | Bi): void;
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

/** The storage key of the answers typed into the answer fields of lab steps (c2/labs/field.ts); a platform reset (stage.ts) forgets them with the platform. */
export const LAB_FIELDS_KEY = 'ckl-fields';

/**
 * The labs the learner has started, with the scope of the platform that keeps their progress
 * (state/checkpoint.ts platformScope). After a reload the lab card read «Start the lab», though the
 * lab went on from the saved place (persona p33 Аушра, 31.12.2026): for a lab named here it reads
 * «Continue the lab». A platform reset or a discarded checkpoint forgets the labs of its scope.
 */
export const LAB_STARTED_KEY = 'ckl-started';

function startedMap(): Record<string, string> {
  try {
    const v = JSON.parse(globalThis.localStorage?.getItem(LAB_STARTED_KEY) ?? '{}') as unknown;
    return v && typeof v === 'object' ? v as Record<string, string> : {};
  } catch { return {}; }
}

function saveStarted(m: Record<string, string>): void {
  try { globalThis.localStorage?.setItem(LAB_STARTED_KEY, JSON.stringify(m)); } catch { /* private mode: the card says «Start» */ }
}

/** Whether the learner has started lab `id` on a platform that is still saved. */
export const labStarted = (id: string): boolean => Object.hasOwn(startedMap(), id);

/** Notes that lab `id` was prepared on the platform of `scope`. */
export function markLabStarted(id: string, scope: string): void {
  const m = startedMap();
  if (m[id] === scope) return;
  m[id] = scope;
  saveStarted(m);
}

/** Forgets the started labs of `scope`: its platform was reset or its checkpoint discarded. */
export function forgetStartedLabs(scope: string): void {
  const m = startedMap();
  const left = Object.fromEntries(Object.entries(m).filter(([, s]) => s !== scope));
  if (Object.keys(left).length !== Object.keys(m).length) saveStarted(left);
}
