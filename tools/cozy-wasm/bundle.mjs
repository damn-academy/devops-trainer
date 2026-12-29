#!/usr/bin/env node
// Builds the platform bundle the in-tab Cozystack applies to kube.wasm:
// the real CRDs and ApplicationDefinitions of a Cozystack release, the
// platform objects (cozystack-basics rendered with helm), and the charts the
// helm-controller emulator installs, carried as raw files for the real Helm
// loader and template engine in cozy.wasm.
//
//   node tools/cozy-wasm/bundle.mjs --cozystack <checkout of cozystack/cozystack> \
//     --helm <helm binary> --out <dir>      # -> <dir>/cozystack-bundle.json
//
// Every manifest comes from the checkout unchanged, except that CRD schemas
// lose their descriptions (see stripDescriptions) and the Kubernetes core
// types operators embed in them (trim-schemas.mjs); only helm templates are
// rendered. See tools/cozy-wasm/README.md.
import fs from 'node:fs';
import { tenantCRDs } from './tenant-bundle.mjs';
import { trimEmbeddedSchemas } from './trim-schemas.mjs';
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
  ...ls('packages/system/backupstrategy-controller/definitions').filter((f) => /_(cnpgs|veleroes|redis)\.yaml$/.test(f)),
  ...ls('packages/system/velero/charts/velero/crds').filter((f) => /\/(backups|restores|backupstoragelocations)\.yaml$/.test(f)),
  ...ls('packages/system/cozystack-scheduler/charts/cozystack-scheduler/crds'),
].flatMap((f) => docs(read(f)));
crds.push(...docs(read('packages/core/flux-aio/manifests/fluxcd.yaml')).filter((d) => kindOf(d) === 'CustomResourceDefinition' && FLUX_CRDS.has(nameOf(d))));
// cloudnative-pg wraps its CRDs in `{{- if .Values.crds.create }}`.
const cnpg = read('packages/system/postgres-operator/charts/cloudnative-pg/templates/crds/crds.yaml').split('\n').filter((l) => !l.startsWith('{{')).join('\n');
crds.push(...docs(tenantCRDs(SRC)));
crds.push(...docs(cnpg).filter((d) => kindOf(d) === 'CustomResourceDefinition' && /name: clusters\.postgresql\.cnpg\.io|name: databases\.postgresql\.cnpg\.io|name: poolers\.postgresql\.cnpg\.io|name: backups\.postgresql\.cnpg\.io|name: scheduledbackups\.postgresql\.cnpg\.io/.test(d)));

// E3: plugin-barman-cloud ObjectStore, as shipped by Cozystack 1.8.0.
const barman = read('packages/system/postgres-operator/charts/plugin-barman-cloud/templates/crds/crds.yaml').split('\n').filter((l) => !l.startsWith('{{')).join('\n');
crds.push(...docs(barman).filter((d) => kindOf(d) === 'CustomResourceDefinition'));
// E1: preserve upstream schemas and printer columns for the catalog operators.
const C1_CRDS = new Set(['mariadbs.k8s.mariadb.com', 'users.k8s.mariadb.com', 'databases.k8s.mariadb.com', 'grants.k8s.mariadb.com',
  'redisfailovers.databases.spotahome.com', 'clickhouseinstallations.clickhouse.altinity.com', 'clickhousekeeperinstallations.clickhouse-keeper.altinity.com',
  'kafkas.kafka.strimzi.io', 'kafkanodepools.kafka.strimzi.io', 'kafkatopics.kafka.strimzi.io', 'kafkausers.kafka.strimzi.io',
  'rabbitmqclusters.rabbitmq.com', 'users.rabbitmq.com', 'vhosts.rabbitmq.com', 'permissions.rabbitmq.com',
  'perconaservermongodbs.psmdb.percona.com', 'bucketclaims.objectstorage.k8s.io', 'bucketaccesses.objectstorage.k8s.io',
  'bucketclasses.objectstorage.k8s.io', 'bucketaccessclasses.objectstorage.k8s.io', 'buckets.objectstorage.k8s.io']);
for (const operator of ['mariadb-operator', 'redis-operator', 'clickhouse-operator', 'kafka-operator', 'rabbitmq-operator', 'mongodb-operator', 'objectstorage-controller']) {
  const dir = `packages/system/${operator}`;
  if (!fs.existsSync(path.join(SRC, dir))) throw new Error(`missing operator chart: ${dir}`);
  crds.push(...docs(helm(['template', operator, dir, '--include-crds'])).filter((d) => kindOf(d) === 'CustomResourceDefinition' && C1_CRDS.has(nameOf(d))));
}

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

// Runtime charts are loaded and rendered by Helm in cozy.wasm. Tokens remain
// only as a format-v1 compatibility field for older published bundles.
const TOKENS = { name: 'qqrelqq', namespace: 'qqnsqq', replicas: '97531', size: '97531Mi' };
// Golden transcripts 02, 03, 05, 06, 07: chart artifact revisions.
const REVISIONS = { postgres: '0.0.0+746fab0ad290', tenant: '0.0.0+9aa47a033229', redis: '0.0.0+6abda7469b6f', bucket: '0.0.0+05f500024cc2', 'vm-disk': '0.0.0+aea640fb39be', 'vm-instance': '0.0.0+7a8ac962c5cb', info: '0.0.0+9292d850349d' };
const appVersion = (chart) => /^appVersion:\s*"?([^"\n]+)"?/m.exec(read(`packages/apps/${chart}/Chart.yaml`))?.[1] ?? '';
const charts = {};
// E1: lossless chart loader input, including cozy-lib and nested dependencies.
// Exclude documentation and chart tests; they are not runtime render inputs.
const chartFiles = (dir, prefix = '') => Object.fromEntries(fs.readdirSync(dir).sort().flatMap((name) => {
  const relative = prefix + name;
  const file = path.join(dir, name);
  if (fs.statSync(file).isDirectory()) {
    if (['tests', 'ci', '.git'].includes(name)) return [];
    // images/ holds the build contexts of the chart's images (not needed) and
    // the <image>.tag files templates read with .Files.Get (needed: the bucket
    // chart's s3manager Deployment takes its image from images/s3manager.tag).
    if (name === 'images') return fs.readdirSync(file).filter((f) => f.endsWith('.tag')).sort().map((f) => [`${relative}/${f}`, fs.readFileSync(path.join(file, f)).toString('base64')]);
    return Object.entries(chartFiles(file, `${relative}/`));
  }
  if (/^(README|LICENSE|Makefile)|\.md$/.test(name)) return [];
  return [[relative, fs.readFileSync(file).toString('base64')]];
}));
const c1Apps = ['postgres', 'mariadb', 'clickhouse', 'mongodb', 'redis', 'kafka', 'rabbitmq', 'bucket', 'tenant', 'vm-disk', 'vm-instance', 'kubernetes', 'kubernetes-nodes'];
for (const name of c1Apps) {
  charts[name] = { prefix: `${name}-`, chart: name, version: REVISIONS[name], appVersion: appVersion(name), manifest: '' };
  charts[name].files = chartFiles(path.join(SRC, 'packages/apps', name));
}
charts['tenant-root'] = { ...charts.tenant };
// C2: NATS, the kind the catalog lab switches off (goldens 1.8.0 stand-c2-2026-12-24/07);
// the order's chart renders a <name>-system release of packages/system/nats
// (extra-charts.mjs writes the same charts for bundles published before C2).
charts.nats = { prefix: 'nats-', chart: 'nats', version: '0.0.0+20700842f428', appVersion: appVersion('nats'), manifest: '', files: chartFiles(path.join(SRC, 'packages/apps/nats')) };
charts['nats-system'] = { prefix: '', chart: 'cozy-nats', manifest: '', files: chartFiles(path.join(SRC, 'packages/system/nats')) };
charts.info = { prefix: '', chart: 'info', version: REVISIONS.info, manifest: '', files: chartFiles(path.join(SRC, 'packages/extra/info')) };
// bucket-system: the <bucket>-system release with the users' credentials Secrets.
for (const [name, dir] of Object.entries({ seaweedfs: 'packages/extra/seaweedfs', 'seaweedfs-system': 'packages/system/seaweedfs', 'seaweedfs-db': 'packages/system/seaweedfs-db', 'bucket-system': 'packages/system/bucket' })) {
  charts[name] = { prefix: '', chart: name, manifest: '', files: chartFiles(path.join(SRC, dir)) };
}
// Values normally injected by the platform and namespace valuesFrom sources.
const defaultValues = { _cluster: CLUSTER, _namespace: { host: 'example.org', etcd: 'tenant-root', ingress: 'tenant-root', monitoring: 'tenant-root', seaweedfs: 'tenant-root' } };
fs.rmSync(clusterFile);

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
// C2: the cozystack-operator emulator installs cozy-system/cozystack-platform
// from this chart, so that bundles.disabledPackages and the other platform
// values are rendered by Helm in the tab (platform-chart.mjs writes the same
// files for bundles published before it).
charts['cozy-platform'] = { prefix: '', chart: 'cozy-platform', version: '0.0.0+17515699007d', manifest: '', files: chartFiles(platformDir) };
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
// they are dropped, except for KEEP_DESCRIPTIONS: a `description:` key with a value, and the more-indented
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
// The backup API of the platform keeps its descriptions: the course has the
// learner read `kubectl explain backupjobs.spec` and `restorejobs.spec.options`
// (where recoveryTime goes), and these few CRDs are small.
const KEEP_DESCRIPTIONS = /\.backups\.cozystack\.io$/;
const bundle = { format: 'dt.cozystack-bundle/v1', cozystack: version, tokens: TOKENS, defaultValues, crds: crds.map((d) => KEEP_DESCRIPTIONS.test(nameOf(d) ?? '') ? trimEmbeddedSchemas(d) : stripDescriptions(trimEmbeddedSchemas(d))).join('\n---\n'), platform: basics.join('\n---\n'), definitions: definitions.join('\n---\n'), kubevirt: kubevirt.join('\n---\n'), packages: packages.join('\n---\n'), charts };
const file = path.join(OUT, 'cozystack-bundle.json');
fs.writeFileSync(file, JSON.stringify(bundle));
console.log(`${file}: ${crds.length} CRDs, ${definitions.length} ApplicationDefinitions, ${basics.length} platform objects, ${kubevirt.length} instance types and preferences, ${packages.length} packages and package sources, charts ${Object.keys(charts).join(', ')}; ${fs.statSync(file).size} bytes`);
