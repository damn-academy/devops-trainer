#!/usr/bin/env node
// Builds the platform bundle the in-tab Cozystack applies to kube.wasm:
// the real CRDs and ApplicationDefinitions of a Cozystack release, the
// platform objects (cozystack-basics rendered with helm), and the charts the
// helm-controller emulator installs, rendered once with helm and marked with
// tokens for the values it substitutes (release name, namespace, replicas,
// size).
//
//   node tools/cozy-wasm/bundle.mjs --cozystack <checkout of cozystack/cozystack> \
//     --helm <helm binary> --out <dir>      # -> <dir>/cozystack-bundle.json
//
// Every manifest comes from the checkout unchanged, except that CRD schemas
// lose their descriptions (see stripDescriptions); only helm templates are
// rendered. See tools/cozy-wasm/README.md.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { cozystack: { type: 'string' }, helm: { type: 'string', default: 'helm' }, out: { type: 'string' } } });
const SRC = values.cozystack;
const OUT = values.out;
if (!SRC || !OUT) throw new Error('usage: bundle.mjs --cozystack <dir> --helm <helm> --out <dir>');

const read = (p) => fs.readFileSync(path.join(SRC, p), 'utf8');
const docs = (text) => text.split(/^---\s*$/m).map((d) => d.trim()).filter((d) => /^kind:/m.test(d));
const kindOf = (d) => /^kind:\s*(\S+)/m.exec(d)?.[1];
// metadata.name, line by line (a regular expression over the block backtracks on big documents).
const nameOf = (d) => {
  const lines = d.split('\n');
  for (let i = lines.indexOf('metadata:') + 1; i > 0 && i < lines.length && /^\s|^$/.test(lines[i]); i++) {
    const m = /^  name:\s*(\S+)/.exec(lines[i]);
    if (m) return m[1];
  }
  return undefined;
};
const ls = (dir) => fs.readdirSync(path.join(SRC, dir)).filter((f) => f.endsWith('.yaml')).sort().map((f) => path.join(dir, f));
const helm = (args) => execFileSync(values.helm, args, { cwd: SRC, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] });

// The CRDs cozystack-api, the console and the emulated controllers read.
const FLUX_CRDS = new Set(['helmreleases.helm.toolkit.fluxcd.io', 'externalartifacts.source.toolkit.fluxcd.io', 'ocirepositories.source.toolkit.fluxcd.io',
  'helmrepositories.source.toolkit.fluxcd.io', 'helmcharts.source.toolkit.fluxcd.io', 'gitrepositories.source.toolkit.fluxcd.io', 'kustomizations.kustomize.toolkit.fluxcd.io']);
const crds = [
  ...ls('packages/system/application-definition-crd/definition'),
  ...ls('internal/crdinstall/manifests'),
  ...ls('packages/system/cozystack-controller/definitions'),
  ...ls('packages/system/backup-controller/definitions'),
  // E3: the CNPG and Velero strategies the tab runs, and the Velero objects they create.
  ...ls('packages/system/backupstrategy-controller/definitions').filter((f) => /_(cnpgs|veleroes)\.yaml$/.test(f)),
  ...ls('packages/system/velero/charts/velero/crds').filter((f) => /\/(backups|restores|backupstoragelocations)\.yaml$/.test(f)),
  ...ls('packages/system/cozystack-scheduler/charts/cozystack-scheduler/crds'),
].flatMap((f) => docs(read(f)));
crds.push(...docs(read('packages/core/flux-aio/manifests/fluxcd.yaml')).filter((d) => kindOf(d) === 'CustomResourceDefinition' && FLUX_CRDS.has(nameOf(d))));
// cloudnative-pg wraps its CRDs in `{{- if .Values.crds.create }}`.
const cnpg = read('packages/system/postgres-operator/charts/cloudnative-pg/templates/crds/crds.yaml').split('\n').filter((l) => !l.startsWith('{{')).join('\n');
crds.push(...docs(cnpg).filter((d) => kindOf(d) === 'CustomResourceDefinition' && /name: clusters\.postgresql\.cnpg\.io|name: databases\.postgresql\.cnpg\.io|name: poolers\.postgresql\.cnpg\.io|name: backups\.postgresql\.cnpg\.io|name: scheduledbackups\.postgresql\.cnpg\.io/.test(d)));

// E3: plugin-barman-cloud ObjectStore, as shipped by Cozystack 1.8.0.
const barman = read('packages/system/postgres-operator/charts/plugin-barman-cloud/templates/crds/crds.yaml').split('\n').filter((l) => !l.startsWith('{{')).join('\n');
crds.push(...docs(barman).filter((d) => kindOf(d) === 'CustomResourceDefinition'));

// Every ApplicationDefinition of the release: each packages/system/*-rd
// chart rendered with its default values, as the platform installs it.
const definitions = fs.readdirSync(path.join(SRC, 'packages/system')).filter((d) => d.endsWith('-rd')).sort()
  .flatMap((d) => docs(helm(['template', d, `packages/system/${d}`])).filter((x) => kindOf(x) === 'ApplicationDefinition'));

// Platform-level values, as the platform chart hands them to cozystack-basics.
const CLUSTER = {
  'root-host': 'example.org', 'bundle-name': 'isp-full', 'solver': 'http01', 'issuer-name': 'letsencrypt-prod',
  'oidc-enabled': 'false', 'cluster-domain': 'cozy.local', 'ingress-enabled': 'true', 'gateway-enabled': 'false',
  scheduling: {}, 'branding': {},
};
const clusterFile = path.join(OUT, 'cluster-values.yaml');
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(clusterFile, JSON.stringify({ _cluster: CLUSTER }));
const basics = docs(helm(['template', 'cozystack-basics', 'packages/system/cozystack-basics', '-n', 'cozy-system', '-f', clusterFile]));
// The access rules of cozystack-api's chart (who may read tenant namespaces,
// the auth delegation of the API server); its Deployment and Service are
// replaced by the page's wiring.
basics.push(...docs(helm(['template', 'cozystack-api', 'packages/system/cozystack-api', '-n', 'cozy-system']))
  .filter((d) => /^(ClusterRole|ClusterRoleBinding|Role|RoleBinding)$/.test(kindOf(d) ?? '')));
// The console's own access rules (every signed-in user reads the
// ApplicationDefinitions and the console configuration).
basics.push('apiVersion: v1\nkind: Namespace\nmetadata:\n  name: cozy-dashboard');
basics.push(...docs(helm(['template', 'dashboard', 'packages/system/dashboard', '-n', 'cozy-dashboard', '-f', clusterFile]))
  .filter((d) => /^(ClusterRole|ClusterRoleBinding|Role|RoleBinding|ConfigMap)$/.test(kindOf(d) ?? '')));

// Charts the helm-controller emulator installs. Rendered with tokens: the
// emulator replaces them with the HelmRelease's name, namespace and values.
const TOKENS = { name: 'qqrelqq', namespace: 'qqnsqq', replicas: '97531', size: '97531Mi' };
const values0 = path.join(OUT, 'platform-values.yaml');
fs.writeFileSync(values0, JSON.stringify({ _cluster: CLUSTER, _namespace: { host: 'example.org', etcd: 'tenant-root', ingress: 'tenant-root', monitoring: 'tenant-root', seaweedfs: 'tenant-root' } }));
// The tenant chart insists on a namespace that starts with tenant-, so the
// namespace token sits after that prefix there.
const render = (chart, prefix, ns, extra = []) => helm(['template', `${prefix}${TOKENS.name}`, `packages/apps/${chart}`, '-n', ns, '-f', values0, ...extra]);
// Chart revisions as a real Cozystack v1.8.0 reports them (helm-controller's
// chartVersion is 0.0.0+<first 12 hex of the chart artifact's OCI digest>),
// recorded on 2026-12-09 (course plan goldens/1.8.0, transcripts 02 and 03).
const REVISIONS = { postgres: '0.0.0+746fab0ad290', tenant: '0.0.0+9aa47a033229', 'vm-disk': '0.0.0+aea640fb39be', 'vm-instance': '0.0.0+7a8ac962c5cb', info: '0.0.0+9292d850349d' };
const appVersion = (chart) => /^appVersion:\s*"?([^"\n]+)"?/m.exec(read(`packages/apps/${chart}/Chart.yaml`))?.[1] ?? '';

// vm-instance looks up the instance type, the preference and the disk's
// DataVolume in the cluster and refuses to render without them; offline
// (helm template) there is no cluster, so a copy of the chart answers those
// three lookups as a cluster with the objects would. Nothing else changes.
const vmInstanceChart = () => {
  const dir = fs.mkdtempSync(path.join(OUT, 'vm-instance-'));
  fs.cpSync(path.join(SRC, 'packages/apps/vm-instance'), dir, { recursive: true, dereference: true });
  const file = path.join(dir, 'templates/vm.yaml');
  let t = fs.readFileSync(file, 'utf8');
  const swaps = [
    ['(not (lookup "instancetype.kubevirt.io/v1beta1" "VirtualMachineClusterInstancetype" "" $instanceType))', 'false'],
    ['(not (lookup "instancetype.kubevirt.io/v1beta1" "VirtualMachineClusterPreference" "" .Values.instanceProfile))', 'false'],
    ['lookup "cdi.kubevirt.io/v1beta1" "DataVolume" $.Release.Namespace (printf "vm-disk-%s" $disk.name)', 'dict "metadata" (dict "annotations" (dict "vm-disk.cozystack.io/optical" "false"))'],
  ];
  for (const [from, to] of swaps) {
    if (!t.includes(from)) throw new Error(`vm-instance/templates/vm.yaml changed: ${from}`);
    t = t.replace(from, to);
  }
  fs.writeFileSync(file, t);
  return dir;
};
// Values of the VM charts the emulator substitutes, besides name and namespace.
const VM_TOKENS = {
  'vm-disk': [
    { token: 'https://qqurlqq.invalid/disk.img', path: 'source.http.url', default: '' },
    { token: '97533Mi', path: 'storage', default: '5Gi' },
    { token: 'qqscqq', path: 'storageClass', default: 'replicated' },
  ],
  'vm-instance': [
    { token: 'qqitqq', path: 'instanceType', default: 'u1.medium' },
    { token: 'qqprofqq', path: 'instanceProfile', default: 'ubuntu' },
    { token: 'qqdiskqq', path: 'disks.0.name', default: '' },
    // The schema allows only the real strategies: the rendered line itself is the token.
    { token: 'runStrategy: "Always"', path: 'runStrategy', default: 'Always', template: 'runStrategy: "{}"', fixed: true },
  ],
};
const vmDir = vmInstanceChart();
const setArgs = (list) => list.filter((s) => !s.fixed).flatMap((s) => ['--set-string', `${s.path.replace(/\.(\d+)\./, '[$1].')}=${s.token}`]);
const charts = {
  'vm-disk': {
    prefix: 'vm-disk-', chart: 'vm-disk', version: REVISIONS['vm-disk'], appVersion: appVersion('vm-disk'), subst: VM_TOKENS['vm-disk'],
    manifest: render('vm-disk', 'vm-disk-', TOKENS.namespace, setArgs(VM_TOKENS['vm-disk'])),
  },
  'vm-instance': {
    prefix: 'vm-instance-', chart: 'vm-instance', version: REVISIONS['vm-instance'], appVersion: appVersion('vm-instance'), subst: VM_TOKENS['vm-instance'],
    manifest: helm(['template', `vm-instance-${TOKENS.name}`, vmDir, '-n', TOKENS.namespace, '-f', values0, ...setArgs(VM_TOKENS['vm-instance'])]),
  },
  // The tenant's own info module (packages/extra/info), installed by the tenant chart's HelmRelease `info`.
  info: { prefix: '', chart: 'info', version: REVISIONS.info, appVersion: '', manifest: helm(['template', 'info', 'packages/extra/info', '-n', TOKENS.namespace, '-f', values0]) },
  postgres: {
    prefix: 'postgres-', chart: 'postgres', version: REVISIONS.postgres, appVersion: appVersion('postgres'),
    manifest: render('postgres', 'postgres-', TOKENS.namespace, ['--set', `replicas=${TOKENS.replicas}`, '--set', `size=${TOKENS.size}`]),
  },
  tenant: { prefix: 'tenant-', chart: 'tenant', version: REVISIONS.tenant, appVersion: appVersion('tenant'), manifest: render('tenant', 'tenant-', `tenant-${TOKENS.namespace}`) },
  // The root tenant is a special case of the chart (no namespace of its own
  // to create, no parent), so it is rendered as itself, without tokens.
  'tenant-root': { prefix: 'tenant-', chart: 'tenant', version: REVISIONS.tenant, appVersion: appVersion('tenant'), manifest: helm(['template', 'tenant-root', 'packages/apps/tenant', '-n', 'tenant-root', '-f', values0]) },
};
fs.rmSync(clusterFile);
fs.rmSync(values0);
fs.rmSync(vmDir, { recursive: true, force: true });

// The cluster-wide instance types and preferences VMInstance refers to
// (u1.small, cirros…), as the kubevirt-instancetypes package installs them.
const kubevirt = docs(helm(['template', 'kubevirt-instancetypes', 'packages/system/kubevirt-instancetypes']))
  .filter((d) => /^VirtualMachineCluster(Instancetype|Preference)$/.test(kindOf(d) ?? ''));

// The platform's PackageSources and Packages: packages/core/platform rendered
// with the isp-full values, as on the recorded platform (transcript 01). The
// chart's repository.yaml looks up the installer's OCIRepository, which only
// exists in a cluster, so a copy of the chart without it is rendered. The
// platform Package itself is created by the installer; it is the one of
// goldens/1.8.0/yaml/live/platform-package.yaml with the tab's host.
const platformDir = path.join(OUT, 'platform-chart');
fs.cpSync(path.join(SRC, 'packages/core/platform'), platformDir, { recursive: true, dereference: true });
fs.rmSync(path.join(platformDir, 'templates/repository.yaml'));
const packages = docs(execFileSync(values.helm, ['template', 'cozystack-platform', platformDir, '-n', 'cozy-system', '-f', path.join(platformDir, 'values-isp-full.yaml')], { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] }))
  .filter((d) => /^Package(Source)?$/.test(kindOf(d) ?? ''));
fs.rmSync(platformDir, { recursive: true, force: true });
packages.push(`apiVersion: cozystack.io/v1alpha1
kind: Package
metadata:
  name: cozystack.cozystack-platform
spec:
  components:
    platform:
      values:
        networking:
          joinCIDR: 100.64.0.0/16
          podCIDR: 10.244.0.0/16
          podGateway: 10.244.0.1
          serviceCIDR: 10.96.0.0/16
        publishing:
          apiServerEndpoint: https://api.example.org:443
          exposedServices:
          - dashboard
          - api
          host: example.org
        scheduling:
          globalAppTopologySpreadConstraints: |
            topologySpreadConstraints:
            - maxSkew: 1
              topologyKey: kubernetes.io/hostname
              whenUnsatisfiable: ScheduleAnyway
  variant: isp-full`);

const version = execFileSync('git', ['-C', SRC, 'describe', '--tags', '--match', 'v[0-9]*', '--abbrev=0'], { encoding: 'utf8' }).trim();
// E3 memory: kube-apiserver keeps every CRD schema several times (structural
// schema, validators, OpenAPI v2 and v3), and the descriptions are most of
// their text. The tab never shows CRD descriptions (`kubectl explain
// postgres.spec` reads the ApplicationDefinitions, which keep theirs), so
// they are dropped: a `description:` key with a value, and the more-indented
// lines of that value. A schema property named `description` has no value on
// its own line and stays.
const stripDescriptions = (doc) => {
  const out = [];
  let skip = -1;
  for (const line of doc.split('\n')) {
    const indent = line.search(/\S/);
    if (skip >= 0) {
      if (indent < 0 || indent > skip) continue;
      skip = -1;
    }
    const m = /^(\s*)description:[ \t]*(\S.*)?$/.exec(line);
    if (m && m[2] !== undefined) { skip = m[1].length; continue; }
    out.push(line);
  }
  return out.join('\n');
};
const bundle = { format: 'dt.cozystack-bundle/v1', cozystack: version, tokens: TOKENS, crds: crds.map(stripDescriptions).join('\n---\n'), platform: basics.join('\n---\n'), definitions: definitions.join('\n---\n'), kubevirt: kubevirt.join('\n---\n'), packages: packages.join('\n---\n'), charts };
const file = path.join(OUT, 'cozystack-bundle.json');
fs.writeFileSync(file, JSON.stringify(bundle));
console.log(`${file}: ${crds.length} CRDs, ${definitions.length} ApplicationDefinitions, ${basics.length} platform objects, ${kubevirt.length} instance types and preferences, ${packages.length} packages and package sources, charts ${Object.keys(charts).join(', ')}; ${fs.statSync(file).size} bytes`);
