// Boots Cozystack in the tab: kube.wasm (the real Kubernetes control plane),
// cozy.wasm (the real cozystack-api as an aggregated API server), the real
// CRDs, ApplicationDefinitions and platform objects of the release, three
// virtual nodes with the platform's own workloads, and the emulated
// controllers (helm-controller, CloudNativePG, KubeVirt and CDI, the tenant
// quota and credential controllers of cozystack-controller).
//
// Wiring, as on a real cluster: kube-apiserver serves APIServices
// v1alpha1.apps.cozystack.io and v1alpha1.core.cozystack.io from Service
// cozy-system/cozystack-api (ClusterIP API_IP); the page forwards
// connections to API_IP:443 inside kube.wasm to cozystack-api's 127.0.0.1:443
// inside cozy.wasm, and cozystack-api reaches kube-apiserver through
// KUBE_LINK inside cozy.wasm, forwarded to kube.wasm's plain listener.
// Requests carry the identity with front-proxy client certificates and
// X-Remote-User headers, and cozystack-api checks them with TokenReview and
// SubjectAccessReview, as it does on a real cluster.

import { loadKubeWasm, type KubeWasm, type LoadOptions, type Loaded } from '../kube-wasm/loader';
import { guarded, loadCozyWasm, pipeListener, type CozyWasm, type LoadedCozy, type Pipe } from './gowasm';
import { httpRequest, type RequestInitLite } from './http';
import { Kube, type Obj } from './client';
import { startNodes, type NodeSim } from './nodes';
import { seedInventory, startHelmEmulator, type Bundle, type HelmEmulator } from './helm';
import { startCnpg, type CnpgEmulator } from './cnpg';
import { KUBEVIRT_CRDS, startKubevirt, type KubevirtEmulator } from './kubevirt';
import { startQuotaController, type QuotaController } from './quota';
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import { asHelmManaged, bootPackages, PLATFORM_PACKAGE, platformPackageSource, startPackageOperator, type PackageOperator } from './packages';
import { startDefinitionWatch } from './cozy-restart';
import { startCredentials, type CredentialController } from './credentials';
import { startExtensions, registerState, restoreStateParts } from './ext';
import type { Checkpoint } from './state/checkpoint';
import './extensions';
import { clusterConfig, endpoints } from './tenantk8s/contexts';
import { configureTenantRuntime, workerRuntime } from './tenantk8s/runtime';
import { platformWorkloads } from './platform-pods';
import { lazyCrds, splitCrds, type LazyCrds } from './crd-families';
import { realmIdentities } from './keycloak';
import { ensureGuardrail } from './platform-components';
import { seedDefaultImages } from './vm/images';

export const API_IP = '10.96.100.100';
const PKI = '/etc/cozy/pki';
const KUBECONFIG = '/etc/cozy/kubeconfig';
/** Where cozystack-api finds kube-apiserver inside cozy.wasm (its manager's metrics server takes :8080). */
const KUBE_LINK = '127.0.0.1:6080';

/** Who the console and kubectl act as: a user name and groups, as Keycloak would assert them. */
export interface Identity {
  id: string;
  user: string;
  groups: string[];
  /** The name the stage shows when it differs from the API user (a Keycloak user's username). */
  name?: string;
  /**
   * A Keycloak user switched off with `enabled: false`: Keycloak refuses their login and the
   * refresh of their token (TokenManager «User disabled», AbstractUsernameFormAuthenticator
   * «Account is disabled»), so kubectl gets no credentials for them (keycloak.ts realmIdentities).
   */
  disabled?: boolean;
}

export const IDENTITIES: Identity[] = [
  { id: 'platform-admin', user: 'admin', groups: ['system:masters'] },
  { id: 'root-super-admin', user: 'carol@example.org', groups: ['tenant-root-super-admin', 'system:authenticated'] },
  { id: 'root-admin', user: 'alice@example.org', groups: ['tenant-root-admin', 'system:authenticated'] },
  { id: 'root-view', user: 'bob@example.org', groups: ['tenant-root-view', 'system:authenticated'] },
  // Tenant academy of the course labs: the groups its tenant chart binds (transcript 09).
  { id: 'academy-super-admin', user: 'dana@example.org', groups: ['tenant-academy-super-admin', 'system:authenticated'] },
  { id: 'academy-admin', user: 'erin@example.org', groups: ['tenant-academy-admin', 'system:authenticated'] },
  { id: 'academy-view', user: 'frank@example.org', groups: ['tenant-academy-view', 'system:authenticated'] },
  // Course C2 (C2-DESIGN «Среда лабораторных»): the platform team of the company Vellum holds the subtree
  // tenant-vellum; the customer Nordline is its child tenant-vellum-nordline; the team Orders is tenant-vellum-orders.
  { id: 'vellum-super-admin', user: 'platform@vellum.example.org', groups: ['tenant-vellum-super-admin', 'system:authenticated'] },
  { id: 'nordline-super-admin', user: 'ops@nordline.example.net', groups: ['tenant-vellum-nordline-super-admin', 'system:authenticated'] },
  { id: 'nordline-admin', user: 'dev@nordline.example.net', groups: ['tenant-vellum-nordline-admin', 'system:authenticated'] },
  { id: 'orders-view', user: 'viewer@vellum.example.org', groups: ['tenant-vellum-orders-view', 'system:authenticated'] },
];

const C1_IDENTITIES = ['platform-admin', 'root-super-admin', 'root-admin', 'root-view', 'academy-super-admin', 'academy-admin', 'academy-view'];
const C2_IDENTITIES = ['platform-admin', 'vellum-super-admin', 'nordline-super-admin', 'nordline-admin', 'orders-view'];

/**
 * The identities the stage offers in a lab: the seven of C0 and C1, or the five
 * of C2 for a lab whose id starts with `c2.`, followed by the users of the
 * Keycloak realm `cozy` (keycloak.ts) once there are any.
 */
export function identitiesFor(labId = ''): Identity[] {
  const ids = labId.startsWith('c2.') ? C2_IDENTITIES : C1_IDENTITIES;
  return [...ids.map((id) => IDENTITIES.find((i) => i.id === id)!), ...realmIdentities()];
}

/** An identity by id: a fixed one or a user of the Keycloak realm (`kc:<username>`). */
export function findIdentity(id: string): Identity | undefined {
  return IDENTITIES.find((i) => i.id === id) ?? realmIdentities().find((i) => i.id === id);
}

/** Go runtime settings of the two programs (measured in tools/cozy-wasm/README.md). */
export const GO_MEMORY = {
  kube: { GOGC: '30', GOMEMLIMIT: '950MiB' },
  cozy: { GOMEMLIMIT: '96MiB' },
};

/** kube-apiserver and kube-controller-manager flags that cut memory (tools/cozy-wasm/README.md, E3 memory). */
export const KUBE_MEMORY_ARGS: { apiserver: string[]; controllerManager: string[] } = {
  apiserver: [],
  controllerManager: [],
};

export interface BootOptions {
  restore?: Checkpoint;
  kube: Omit<LoadOptions, 'onOutput'>;
  cozy: WebAssembly.Module | string;
  bundle: Bundle | string;
  onMark?: (name: string, ms: number) => void;
  onLog?: (line: string) => void;
  /** Delay between the emulated operator's steps, ms. */
  stepMs?: number;
}

export interface CozystackTab {
  kube: KubeWasm;
  cozy: CozyWasm;
  loaded: { kube: Loaded; cozy: LoadedCozy };
  bundle: Bundle;
  client: Kube;
  nodes: NodeSim;
  kubevirt: KubevirtEmulator;
  cnpg: CnpgEmulator;
  quota: QuotaController;
  marks: Record<string, number>;
  /** Operator CRDs registered on first use (crd-families.ts). */
  crds: LazyCrds;
  /** The cozystack-operator emulator (packages.ts), once the platform's packages are written. */
  readonly packageOperator?: PackageOperator;
  /** E4: lab-provided tenant-admin kubeconfig for remote Flux reconciliation. */
  managementKubeconfig?: string;
  /** A kubeconfig that acts as the ServiceAccount `name` of namespace `ns` against the platform API (context: the tenant's name). */
  serviceAccountKubeconfig?(ns: string, name: string): string;
  /** A fetch into kube-apiserver as an identity (impersonation of the platform admin, like an OIDC token would carry). */
  fetch(path: string, init?: RequestInitLite, who?: Identity): Promise<Response>;
  kubectl(args: string[], stdin?: string): Promise<{ stdout: string; stderr: string; code: number }>;
  stop(): void;
}

/** Impersonation headers for an identity; none for the platform admin (the plain listener's own identity). */
export function identityHeaders(who?: Identity): [string, string][] {
  if (!who || who.groups.includes('system:masters')) return [];
  return [['Impersonate-User', who.user], ...who.groups.map((g): [string, string] => ['Impersonate-Group', g])];
}

function mergeHeaders(h: RequestInitLite['headers'], extra: [string, string][]): [string, string][] {
  return [...(Array.isArray(h) ? h : Object.entries(h ?? {})), ...extra];
}

export async function bootCozystack(o: BootOptions): Promise<CozystackTab> {
  const t0 = performance.now();
  const marks: Record<string, number> = {};
  const mark = (name: string) => {
    marks[name] = Math.round(performance.now() - t0);
    o.onMark?.(name, marks[name]);
  };
  const log = o.onLog ?? (() => {});
  const goOut = (fd: number, text: string) => { if (fd === 2 && /^[EF]\d{4}|^Error|panic|fatal|exited/.test(text) && !/fsnotify|manifest file is empty/.test(text)) log(text); };

  const bundleP = typeof o.bundle === 'string' ? fetch(o.bundle).then((r) => { if (!r.ok) throw new Error(`${o.bundle}: HTTP ${r.status}`); return r.json() as Promise<Bundle>; }) : Promise.resolve(o.bundle);
  // Go's wasm memory never shrinks, so the heap's peak during the start
  // stays for the tab's life. A soft memory limit makes the collector run
  // before the heap grows past it (tools/cozy-wasm/README.md, E3 memory).
  const goEnv = (globalThis as { __cozystackGoEnv?: { kube?: Record<string, string>; cozy?: Record<string, string> } }).__cozystackGoEnv;
  // Compile cozy.wasm while kube.wasm downloads, compiles and starts its runtime.
  const cozyModule = typeof o.cozy === 'string' ? WebAssembly.compileStreaming(fetch(o.cozy)) : Promise.resolve(o.cozy);
  void cozyModule.catch(() => {});
  const kubeLoaded = await loadKubeWasm({ ...o.kube, env: { ...GO_MEMORY.kube, ...o.kube.env, ...goEnv?.kube }, onOutput: goOut });
  mark('kube.wasm loaded');
  const cozyLoaded = await loadCozyWasm(await cozyModule, { onOutput: goOut, env: { ...GO_MEMORY.cozy, ...o.kube.env, ...goEnv?.cozy } });
  mark('cozy.wasm loaded');
  const kube = kubeLoaded.api;
  const cozy = cozyLoaded.api;
  const bundle = await bundleP;

  // Experiments (scripts/cozystack-kw-measure.mjs --kubeargs) append flags.
  const kubeArgs = (globalThis as { __cozystackKubeArgs?: { apiserver?: string[]; controllerManager?: string[] } }).__cozystackKubeArgs;
  await cozy.writePKI(PKI);
  await kube.start({
    restore: o.restore?.kube,
    apiserverArgs: [
      `--requestheader-client-ca-file=${PKI}/front-proxy-ca.crt`,
      '--requestheader-allowed-names=front-proxy-client',
      '--requestheader-username-headers=X-Remote-User',
      '--requestheader-group-headers=X-Remote-Group',
      '--requestheader-extra-headers-prefix=X-Remote-Extra-',
      `--proxy-client-cert-file=${PKI}/front-proxy-client.crt`,
      `--proxy-client-key-file=${PKI}/front-proxy-client.key`,
      ...KUBE_MEMORY_ARGS.apiserver, ...(kubeArgs?.apiserver ?? []),
    ],
    controllerManagerArgs: [...KUBE_MEMORY_ARGS.controllerManager, ...(kubeArgs?.controllerManager ?? [])],
  });
  // On restore the API objects already exist. Start the stateless API while
  // kube-apiserver finishes its readiness hooks instead of waiting twice.
  // The running cozystack-api. A change of the ApplicationDefinitions replaces it (cozy-restart.ts).
  let current = { api: cozy, loaded: cozyLoaded };
  let apiPipe: Pipe | undefined;
  let linkPipe: Pipe | undefined;
  const startCozy = async () => {
    apiPipe = pipeListener((a, cb) => kube.listen(a, cb), `${API_IP}:443`, (a, d, c) => current.api.connect(a, d, c), '127.0.0.1:443');
    linkPipe = pipeListener((a, cb) => cozy.listen(a, cb), KUBE_LINK, (a, d, c) => kube.connect(a, d, c), '127.0.0.1:8080');
    kubeLoaded.memfs.writeFile(KUBECONFIG, `apiVersion: v1\nkind: Config\nclusters:\n- name: default\n  cluster:\n    server: http://${KUBE_LINK}\nusers:\n- name: default\n  user: {}\ncontexts:\n- name: default\n  context:\n    cluster: default\n    user: default\ncurrent-context: default\n`);
    await cozy.start(cozyArgs);
  };
  const cozyArgs = [
      '--secure-port=443', '--bind-address=127.0.0.1',
      `--tls-cert-file=${PKI}/cozystack-api.crt`, `--tls-private-key-file=${PKI}/cozystack-api.key`,
      // k8s.io/apiserver DelegatingAuthenticationOptions: an explicit front
      // proxy CA avoids initially loading the old CA from a restored ConfigMap.
      `--requestheader-client-ca-file=${PKI}/front-proxy-ca.crt`,
      '--requestheader-allowed-names=front-proxy-client',
      '--requestheader-username-headers=X-Remote-User',
      '--requestheader-group-headers=X-Remote-Group',
      '--requestheader-extra-headers-prefix=X-Remote-Extra-',
      `--kubeconfig=${KUBECONFIG}`, `--authentication-kubeconfig=${KUBECONFIG}`, `--authorization-kubeconfig=${KUBECONFIG}`,
      '--serve-sdn=false', '--enable-priority-and-fairness=false', '--profiling=false',
  ];
  /**
   * A rollout of the cozystack-api Deployment: a new process starts with the
   * same flags, reads the ApplicationDefinitions as they are now
   * (pkg/cmd/server/start.go lists them once, at start), and takes over once
   * it answers /readyz; the old one is stopped.
   */
  const restartCozy = async () => {
    const next = await loadCozyWasm(await cozyModule, { onOutput: goOut, env: { ...GO_MEMORY.cozy, ...o.kube.env, ...goEnv?.cozy }, replace: true });
    const nextLink = pipeListener((a, cb) => next.api.listen(a, cb), KUBE_LINK, (a, d, c) => kube.connect(a, d, c), '127.0.0.1:8080');
    await next.api.start(cozyArgs);
    await next.api.ready();
    const old = { loaded: current.loaded, link: linkPipe };
    current = { api: next.api, loaded: next };
    linkPipe = nextLink;
    apiPipe?.closeAll();
    old.link?.stop();
    // The pipes close in microtasks; the old program must still answer them.
    await new Promise((r) => setTimeout(r, 50));
    old.loaded.kill();
    log('cozystack-api restarted with the current ApplicationDefinitions');
    // kube-apiserver refetches an aggregated server's discovery when it marks
    // every APIService dirty, once a minute (kube-aggregator
    // handler_discovery.go). kubectl keeps discovery on disk for six hours and
    // refetches only on a kind it does not know, so a kind that left would
    // stay in its mapping: drop kubectl's cache now and after that refresh,
    // so `kubectl get <kind>` answers «the server doesn't have a resource
    // type» as on the stand (golden 07).
    clearDiscoveryCache(kubeLoaded.memfs.fs);
    if (discoveryTimer) clearTimeout(discoveryTimer);
    discoveryTimer = setTimeout(() => clearDiscoveryCache(kubeLoaded.memfs.fs), 65_000);
  };
  let discoveryTimer: ReturnType<typeof setTimeout> | undefined;
  const startingCozy = o.restore ? startCozy() : undefined;
  // The await below observes the error after the native API readiness check.
  void startingCozy?.catch(() => {});
  await kube.ready();
  mark('kube-apiserver ready');

  const dialKube = (onData: (b: Uint8Array) => void, onClose: (e?: string) => void) => guarded(kube.connect('127.0.0.1:8080', (b) => queueMicrotask(() => onData(b)), (e) => queueMicrotask(() => onClose(e))));
  const fetchAs = (path: string, init: RequestInitLite = {}, who?: Identity) => httpRequest(dialKube, path, { ...init, headers: mergeHeaders(init.headers, identityHeaders(who)) });
  const client = new Kube((path, init) => fetchAs(path, init));
  const kubectl = (args: string[], stdin?: string) => kube.kubectl(args, stdin);
  const must = async (what: string, args: string[], stdin?: string) => {
    const r = await kubectl(args, stdin);
    if (r.code !== 0) throw new Error(`${what}: ${r.stderr || r.stdout}`);
    return r.stdout;
  };

  // The catalog operators' CRDs wait for their first release (crd-families.ts).
  const { eager, lazy } = splitCrds(bundle.crds);
  const crds = lazyCrds(lazy, kubectl, log);
  if (!o.restore) {
    // CRDs first (create, not apply: the CloudNativePG CRD is larger than the last-applied annotation allows).
    await must('CRDs', ['create', '-f', '-'], [...eager, KUBEVIRT_CRDS].join('\n---\n'));
    await must('CRDs established', ['wait', '--for=condition=Established', 'crd', '--all', '--timeout=120s']);
    mark('CRDs established');
    await must('platform', ['create', '-f', '-'], [
      'apiVersion: v1\nkind: Namespace\nmetadata:\n  name: cozy-system',
      'apiVersion: v1\nkind: Namespace\nmetadata:\n  name: cozy-monitoring',
      STORAGE_CLASSES,
      bundle.platform,
    ].join('\n---\n'));
    await must('ApplicationDefinitions', ['create', '-f', '-'], bundle.definitions);
    if (bundle.kubevirt) await must('instance types', ['create', '-f', '-'], bundle.kubevirt);
    if (bundle.packages) await must('packages', ['create', '-f', '-'], platformObjects(bundle.packages).join('\n---\n'));
    await must('cozystack-api wiring', ['create', '-f', '-'], apiWiring());
    mark('platform objects applied');
  }

  await (startingCozy ?? startCozy());
  await cozy.ready();
  mark('cozystack-api ready');
  for (let i = 0; ; i++) {
    const r = await kubectl(['get', 'apiservice', 'v1alpha1.apps.cozystack.io', '-o', 'jsonpath={.status.conditions[?(@.type=="Available")].status}']);
    if (r.stdout.trim() === 'True') break;
    if (i > 600) throw new Error(`APIService v1alpha1.apps.cozystack.io is not available: ${r.stdout}${r.stderr}`);
    await new Promise((res) => setTimeout(res, 100));
  }
  mark('apps.cozystack.io available');

  if (o.restore) await restoreStateParts(o.restore.parts);
  const nodes = await startNodes(client, log);
  mark('three nodes registered');
  // The platform's agents and services, with their requests: the scheduler and the DaemonSet controller place them.
  if (!o.restore) await must('platform workloads', ['apply', '-f', '-'], platformWorkloads());
  mark('platform pods placed');
  const chartVersion = bundle.cozystack.replace(/^v/, '');
  const helm: HelmEmulator = startHelmEmulator(client, kubectl, bundle, chartVersion, log, crds);
  const cnpg: CnpgEmulator = startCnpg(client, log, o.stepMs);
  const kubevirt: KubevirtEmulator = startKubevirt(client, log, o.stepMs);
  const quota: QuotaController = startQuotaController(client, log);
  const credentials: CredentialController = startCredentials(client, log);
  configureTenantRuntime((state) => workerRuntime({ ...o.kube, wasmModule: kubeLoaded.module, env: { ...o.kube.env, GOGC: '50', GOMEMLIMIT: '256MiB' } }, state));
  // E4: the lab may give this kubeconfig to Flux; every request keeps tenant RBAC.
  const managementServer = 'https://management.tenant-academy.tab.invalid';
  const managementToken = crypto.randomUUID();
  const academyAdmin = IDENTITIES.find((i) => i.id === 'academy-admin')!;
  const managementClient = new Kube((path, init) => fetchAs(path, init, academyAdmin));
  endpoints.set(managementServer, { server: managementServer, token: managementToken, client: managementClient,
    kubectl: (args, stdin) => args.some((a) => /^(--as(?:-group|-uid)?|--server|--token|--username|--password|--client-certificate|--client-key)(=|$)/.test(a) || a === '-s')
      ? Promise.resolve({ code: 1, stdout: '', stderr: 'error: credential and server overrides are not supported for an in-tab kubeconfig\n' })
      : kubectl([...args, `--as=${academyAdmin.user}`, ...academyAdmin.groups.map((g) => `--as-group=${g}`)], stdin),
  });
  const managementState = { async save() { return endpoints.get(managementServer)?.token; }, async load(data: unknown) { if (typeof data !== 'string') throw new Error('invalid management credential state'); const endpoint = endpoints.get(managementServer); if (endpoint) endpoint.token = data; } };
  registerState('e4-management', managementState);
  // Registered after restoreStateParts above ran: a saved Flux kubeconfig keeps its token.
  if (o.restore && Object.hasOwn(o.restore.parts, 'e4-management')) await managementState.load(o.restore.parts['e4-management']);
  // A kubeconfig with the token of a ServiceAccount of a tenant: the way a platform team hands a
  // program (Flux) a tenant level such as `admin`. Requests act as system:serviceaccount:<ns>:<name>,
  // so RBAC decides by the account's RoleBindings. Endpoints are keyed `<server>#<token>`.
  const saTokens = new Map<string, string>();
  const saEndpoint = (key: string, token: string) => {
    const [ns, name] = key.split('/');
    const who: Identity = { id: `sa:${key}`, user: `system:serviceaccount:${ns}:${name}`, groups: ['system:serviceaccounts', `system:serviceaccounts:${ns}`, 'system:authenticated'] };
    endpoints.set(`${managementServer}#${token}`, { server: managementServer, token, client: new Kube((path, init) => fetchAs(path, init, who)),
      kubectl: (args, stdin) => args.some((a) => /^(--as(?:-group|-uid)?|--server|--token|--username|--password|--client-certificate|--client-key)(=|$)/.test(a) || a === '-s')
        ? Promise.resolve({ code: 1, stdout: '', stderr: 'error: credential and server overrides are not supported for an in-tab kubeconfig\n' })
        : kubectl([...args, `--as=${who.user}`, ...who.groups.filter((g) => g !== 'system:authenticated').map((g) => `--as-group=${g}`)], stdin) });
  };
  const saState = { async save() { return [...saTokens]; }, async load(data: unknown) { if (!Array.isArray(data)) throw new Error('invalid service account state'); for (const [k, t] of data as [string, string][]) { saTokens.set(k, t); saEndpoint(k, t); } } };
  registerState('e4-service-accounts', saState);
  if (o.restore && Object.hasOwn(o.restore.parts, 'e4-service-accounts')) await saState.load(o.restore.parts['e4-service-accounts']);
  await ensureGuardrail(kubectl, log);
  const extensions = startExtensions({ client, kubectl, log, stepMs: o.stepMs });
  // The C0 and C1 image collection, in place before any lab prepares (vm/images.ts).
  if (!o.restore) { await seedDefaultImages(client).catch((e) => log(`vm-images: ${String(e)}`)); mark('image collection seeded'); }
  // The platform release's manifest: the chart's Packages and PackageSources as the bundle has them rendered.
  if (bundle.packages) seedInventory('cozy-system/cozystack-platform', platformManifest(bundle.packages));
  // cozystack-operator: a fresh tab writes the healthy platform at once, then the operator works on events.
  let operator: PackageOperator | undefined;
  let stopped = false;
  if (bundle.packages) {
    const booted = o.restore ? Promise.resolve() : bootPackages(client, kubectl).then(() => mark('package statuses and releases written'));
    void booted.catch((e) => log(`packages: ${(e as Error).message}`)).then(() => { if (!stopped) operator = startPackageOperator(client, log); });
  }
  // cozystack-controller's applicationdefinition controller: a changed set of kinds rolls cozystack-api.
  const definitionWatch = startDefinitionWatch(client, restartCozy, log);
  if (o.restore) mark('saved state restored');

  return {
    kube, bundle, client, nodes, kubevirt, cnpg, quota, marks, crds,
    get cozy() { return current.api; },
    get packageOperator() { return operator; },
    get managementKubeconfig() { return clusterConfig('academy', managementServer, endpoints.get(managementServer)?.token ?? managementToken); },
    serviceAccountKubeconfig(ns: string, name: string) {
      const key = `${ns}/${name}`;
      let token = saTokens.get(key);
      if (!token) { token = crypto.randomUUID(); saTokens.set(key, token); saEndpoint(key, token); }
      return clusterConfig(ns.replace(/^tenant-/, ''), managementServer, token);
    },
    get loaded() { return { kube: kubeLoaded, cozy: current.loaded }; },
    fetch: fetchAs,
    kubectl,
    stop() {
      stopped = true;
      if (discoveryTimer) clearTimeout(discoveryTimer);
      operator?.stop();
      definitionWatch.stop();
      endpoints.delete(managementServer);
      for (const t of saTokens.values()) endpoints.delete(`${managementServer}#${t}`);
      nodes.stop();
      helm.stop();
      cnpg.stop();
      kubevirt.stop();
      quota.stop();
      credentials.stop();
      for (const e of extensions) e.stop();
    },
  };
}

const STORAGE_CLASSES = `apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: local
  annotations:
    storageclass.kubernetes.io/is-default-class: "true"
provisioner: linstor.csi.linbit.com
parameters:
  linstor.csi.linbit.com/storagePool: data
  linstor.csi.linbit.com/layerList: storage
  linstor.csi.linbit.com/allowRemoteVolumeAccess: "false"
volumeBindingMode: WaitForFirstConsumer
allowVolumeExpansion: true
---
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: replicated
provisioner: linstor.csi.linbit.com
parameters:
  linstor.csi.linbit.com/storagePool: data
  linstor.csi.linbit.com/autoPlace: "3"
  linstor.csi.linbit.com/layerList: drbd storage
  linstor.csi.linbit.com/allowRemoteVolumeAccess: "true"
  property.linstor.csi.linbit.com/DrbdOptions/auto-quorum: suspend-io
  property.linstor.csi.linbit.com/DrbdOptions/Resource/on-no-data-accessible: suspend-io
  property.linstor.csi.linbit.com/DrbdOptions/Resource/on-suspended-primary-outdated: force-secondary
  property.linstor.csi.linbit.com/DrbdOptions/Net/rr-conflict: retry-connect
volumeBindingMode: Immediate
allowVolumeExpansion: true`;

/** Service, Endpoints and APIServices of packages/system/cozystack-api, with a fixed ClusterIP and no pods behind it. */
function apiWiring(): string {
  const svc = `apiVersion: v1
kind: Service
metadata:
  name: cozystack-api
  namespace: cozy-system
spec:
  clusterIP: ${API_IP}
  ports:
  - port: 443
    protocol: TCP
    targetPort: 443
---
apiVersion: v1
kind: Endpoints
metadata:
  name: cozystack-api
  namespace: cozy-system
subsets:
- addresses:
  - ip: ${API_IP}
  ports:
  - port: 443
    protocol: TCP`;
  const apiservice = (group: string) => `apiVersion: apiregistration.k8s.io/v1
kind: APIService
metadata:
  name: v1alpha1.${group}
spec:
  group: ${group}
  groupPriorityMinimum: 1000
  versionPriority: 15
  insecureSkipTLSVerify: true
  service:
    name: cozystack-api
    namespace: cozy-system
  version: v1alpha1`;
  return [svc, apiservice('apps.cozystack.io'), apiservice('core.cozystack.io')].join('\n---\n');
}

/** The installer's platform Package, the operator's platform PackageSource and the chart's Packages and PackageSources with Helm's labels (golden 07). */
export function platformObjects(packages: string): string[] {
  const out: string[] = [];
  for (const text of packages.split(/^---\s*$/m)) {
    if (!/^kind:/m.test(text)) continue;
    const doc = parseYaml(text);
    out.push(JSON.stringify(doc.metadata?.name === PLATFORM_PACKAGE && doc.kind === 'Package' ? doc : asHelmManaged(doc)));
  }
  out.push(JSON.stringify(platformPackageSource()));
  return out;
}

/** The platform chart's part of the bundle's packages: the manifest of the release cozy-system/cozystack-platform. */
export function platformManifest(packages: string): string[] {
  return packages.split(/^---\s*$/m).filter((t) => /^kind:/m.test(t)).map((t) => parseYaml(t))
    .filter((d) => !(d.kind === 'Package' && d.metadata?.name === PLATFORM_PACKAGE))
    .map((d) => stringifyYaml(asHelmManaged(d)));
}

/** Removes kubectl's discovery cache ($HOME/.kube/cache/discovery of kube.wasm) from the in-memory file system. */
function clearDiscoveryCache(fs: Record<string, unknown>): void {
  type Cb<T = void> = (err: unknown, v: T) => void;
  const f = fs as { readdir(p: string, cb: Cb<string[]>): void; stat(p: string, cb: Cb<{ isDirectory(): boolean }>): void; unlink(p: string, cb: Cb): void; rmdir(p: string, cb: Cb): void };
  const walk = (path: string, done: () => void) => f.stat(path, (err, st) => {
    if (err) return done();
    if (!st.isDirectory()) return f.unlink(path, () => done());
    f.readdir(path, (e, names) => {
      let left = e ? 0 : names.length;
      const next = () => { if (--left <= 0) f.rmdir(path, () => done()); };
      if (!left) return f.rmdir(path, () => done());
      for (const n of names) walk(`${path}/${n}`, next);
    });
  });
  walk('/root/.kube/cache/discovery', () => {});
}

export type { Obj };
