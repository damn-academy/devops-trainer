// E5: variable sections of Cozystack v1.8.0 packages/apps/vm-{disk,instance}/templates.
// Keep the bundled chart's labels, monitors and networking; replace only the values
// that cannot be represented by its original single-disk token substitution.
import { parse, stringify } from 'yaml';
import { apiPath, type Kube, type Obj } from '../client';

const KV = 'kubevirt.io/v1';
const CDI = 'cdi.kubevirt.io/v1beta1';
const bytes = (q: unknown) => {
  const m = /^([0-9.]+)(Ki|Mi|Gi|Ti|K|M|G|T)?$/.exec(String(q));
  return m ? Number(m[1]) * ({ Ki: 1024, Mi: 1024 ** 2, Gi: 1024 ** 3, Ti: 1024 ** 4, K: 1e3, M: 1e6, G: 1e9, T: 1e12 }[m[2] ?? ''] ?? 1) : 0;
};

export function diskSource(values: Obj, namespace: string): Obj {
  const source = values.source ?? {};
  if (Object.keys(source).length > 1) throw new Error('Exactly one type of source is expected!');
  if (source.image) return { pvc: { name: `vm-default-images-${source.image.name}`, namespace: 'cozy-public' } };
  if (source.disk) return { pvc: { name: `vm-disk-${source.disk.name}`, namespace } };
  if (source.http) return { http: { url: source.http.url } };
  if (source.upload) return { upload: {} };
  if (Object.keys(source).length) throw new Error(`Unknown source type: ${Object.keys(source).join(', ')}. Expected one of: image, http, upload, disk.`);
  return { blank: {} };
}

// vm-instance/templates/_helpers.tpl: stableUuid (SHA256, fixed UUID version/variant).
export async function firmwareUuid(namespace: string, name: string, seed: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${namespace}-${name}-${seed}`);
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).map(x => x.toString(16).padStart(2, '0')).join('');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-9${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

export async function vmChartDocuments(kube: Kube, hr: Obj, chart: string, docs: string[]): Promise<string[]> {
  const ns = hr.metadata.namespace;
  const name = hr.metadata.name;
  const v = hr.spec?.values ?? {};
  const objects: Obj[] = docs.map(d => parse(d));
  // A chart without the documents this expansion edits is left as rendered.
  if (!objects.some(o => o.kind === (chart === 'vm-disk' ? 'DataVolume' : 'VirtualMachine'))) return docs;
  if (chart === 'vm-disk') {
    const dv = objects.find(o => o.kind === 'DataVolume')!;
    const existing = await kube.getOr(apiPath(CDI, 'datavolumes', ns, name));
    const source = diskSource(v, ns);
    const oldClass = existing?.metadata?.annotations?.['vm-disk.cozystack.io/storage-class'];
    if (!hr.metadata.deletionTimestamp && oldClass !== undefined && oldClass !== (v.storageClass ?? 'replicated')) throw new Error(`VMDisk storageClass is immutable after creation (current: "${oldClass}", requested: "${v.storageClass ?? 'replicated'}"). Delete and recreate the disk to change it.`);
    // vm-disk/templates/dv.yaml validates the golden before CDI clones it.
    if (!existing && v.source?.image && !hr.metadata.deletionTimestamp) {
      const golden = await kube.getOr(apiPath('v1', 'persistentvolumeclaims', 'cozy-public', source.pvc.name));
      if (!golden) throw new Error(`source.image "${v.source.image.name}": golden image "${source.pvc.name}" not found in cozy-public, so a clone of it would never start. Check the image name, or ask the platform administrator to add cozystack.vm-default-images to bundles.enabledPackages.`);
      const size = golden.spec.resources.requests.storage;
      if (bytes(v.storage ?? '10Gi') < bytes(size)) throw new Error(`storage ${v.storage ?? '10Gi'} is smaller than golden image "${source.pvc.name}" (${size}), so CDI refuses to clone it and the disk would stay pending forever. Set storage to ${size} or more.`);
    }
    const oldSource = existing?.metadata?.annotations?.['vm-disk.cozystack.io/source'];
    if (!hr.metadata.deletionTimestamp && oldSource && oldSource !== JSON.stringify(v.source ?? {})) throw new Error(`VMDisk source is immutable after creation (current: ${oldSource}, requested: ${JSON.stringify(v.source ?? {})}). Delete and recreate the disk to change it.`);
    dv.metadata.annotations = { ...dv.metadata.annotations, 'vm-disk.cozystack.io/source': JSON.stringify(v.source ?? {}), 'vm-disk.cozystack.io/storage-class': v.storageClass ?? 'replicated', 'vm-disk.cozystack.io/optical': String(v.optical ?? false) };
    // pvc-resize-hook.yaml: DataVolume is immutable; expansion is on its PVC.
    if (existing && !hr.metadata.deletionTimestamp) {
      const pvc = await kube.getOr(apiPath('v1', 'persistentvolumeclaims', ns, name));
      if (pvc && bytes(v.storage) > bytes(pvc.spec.resources.requests.storage)) await kube.merge(apiPath('v1', 'persistentvolumeclaims', ns, name), { spec: { resources: { requests: { storage: v.storage } } } });
    }
    dv.spec = existing?.spec ?? { contentType: 'kubevirt', source, storage: { resources: { requests: { storage: v.storage ?? '10Gi' } }, storageClassName: v.storageClass ?? 'replicated' } };
  } else {
    const vm = objects.find(o => o.kind === 'VirtualMachine')!;
    const old = await kube.getOr(apiPath(KV, 'virtualmachines', ns, name));
    const spec = vm.spec.template.spec;
    const domain = spec.domain;
    vm.spec.runStrategy = v.runStrategy ?? 'Always';
    const resources = v.resources ?? {};
    // _helpers.tpl domainResources/effectiveInstanceType rejects incomplete sizing.
    for (const field of ['cpu', 'sockets']) if (resources[field] !== undefined && (!/^[1-9][0-9]*$/.test(String(resources[field])) || Number(resources[field]) > 4294967295)) throw new Error(`resources.${field} must be a positive whole number`);
    if (resources.memory !== undefined && bytes(resources.memory) < 1e6) throw new Error('resources.memory must be at least 1M, such as 8Gi');
    if ((v.instanceType ?? 'u1.medium') && (resources.memory || resources.cpu && resources.sockets) && !(resources.cpu && resources.sockets && resources.memory)) throw new Error('instanceType cannot be combined with a resources block that sizes the VM only in part');
    if (resources.cpu && resources.sockets && resources.memory) {
      delete vm.spec.instancetype;
      domain.cpu = { cores: Number(resources.cpu), sockets: Number(resources.sockets), ...(v.cpuModel ? { model: v.cpuModel } : {}) };
      domain.resources = { requests: { memory: resources.memory } };
    } else {
      const instanceType = v.instanceType === undefined ? 'u1.medium' : v.instanceType;
      if (!instanceType) throw new Error('Either instanceType or resources (cpu, sockets, memory) must be specified');
      if (!await kube.getOr(apiPath('instancetype.kubevirt.io/v1beta1', 'virtualmachineclusterinstancetypes', undefined, instanceType))) throw new Error(`Specified instanceType does not exist in the cluster: ${instanceType}`);
      vm.spec.instancetype = { kind: 'VirtualMachineClusterInstancetype', name: instanceType };
    }
    const instanceProfile = v.instanceProfile === undefined ? 'ubuntu' : v.instanceProfile;
    if (instanceProfile) {
      if (!await kube.getOr(apiPath('instancetype.kubevirt.io/v1beta1', 'virtualmachineclusterpreferences', undefined, instanceProfile))) throw new Error(`Specified instanceProfile does not exist in the cluster: ${instanceProfile}`);
      vm.spec.preference = { kind: 'VirtualMachineClusterPreference', name: instanceProfile };
    } else delete vm.spec.preference;
    domain.firmware = { ...domain.firmware, uuid: !v.cloudInitSeed && old?.spec?.template?.spec?.domain?.firmware?.uuid || await firmwareUuid(ns, name, v.cloudInitSeed ?? '') };
    domain.devices.disks = [];
    spec.volumes = [];
    const bootOrders = new Set<number>();
    for (const [i, disk] of (v.disks ?? []).entries()) {
      const dv = await kube.getOr(apiPath(CDI, 'datavolumes', ns, `vm-disk-${disk.name}`));
      if (!dv && !hr.metadata.deletionTimestamp) throw new Error(`Specified disk not exists in cluster: ${disk.name}`);
      const optical = dv?.metadata?.annotations?.['vm-disk.cozystack.io/optical'] === 'true';
      const bootOrder = Number(disk.bootOrder ?? i + 1);
      if (bootOrders.has(bootOrder)) throw new Error(`Disk boot orders must be unique: ${bootOrder}`);
      bootOrders.add(bootOrder);
      domain.devices.disks.push({ name: `disk-${disk.name}`, [optical ? 'cdrom' : 'disk']: disk.bus ? { bus: disk.bus } : {}, bootOrder });
      spec.volumes.push({ name: `disk-${disk.name}`, dataVolume: { name: `vm-disk-${disk.name}` } });
    }
    const secret = (suffix: string, stringData: Obj) => ({ apiVersion: 'v1', kind: 'Secret', metadata: { name: `${name}-${suffix}`, namespace: ns }, stringData });
    if (v.cloudInit || v.sshKeys?.length) {
      domain.devices.disks.push({ name: 'cloudinitdisk', disk: {} });
      spec.volumes.push({ name: 'cloudinitdisk', cloudInitNoCloud: { secretRef: { name: `${name}-cloud-init` } } });
      objects.push(secret('cloud-init', { userdata: v.cloudInit ? `${String(v.cloudInit).replace(/\n+$/, '')}\n` : `#cloud-config\n${stringify({ ssh_authorized_keys: v.sshKeys })}` }));
    }
    if (v.sshKeys?.length) {
      objects.push(secret('ssh-keys', Object.fromEntries(v.sshKeys.map((key: string, i: number) => [`key${i}`, key]))));
      spec.accessCredentials = [{ sshPublicKey: { source: { secret: { secretName: `${name}-ssh-keys` } }, propagationMethod: { noCloud: {} } } }];
    } else delete spec.accessCredentials;
    const service = objects.find(o => o.kind === 'Service' && o.metadata.name === name)!;
    service.spec = { selector: service.spec.selector, type: v.external ? 'LoadBalancer' : 'ClusterIP', ...(v.external ? { externalTrafficPolicy: 'Local' } : { clusterIP: 'None' }), ports: v.external ? (v.externalPorts ?? [22]).map((p: number) => ({ name: `port-${p}`, port: p, targetPort: p })) : [{ port: 65535 }] };
    if (!service.spec.ports.length) service.spec.ports = [{ name: 'no-ports', port: 65535, protocol: 'SCTP' }];
    if (v.external) {
      service.metadata.labels = { ...service.metadata.labels, 'service.kubernetes.io/service-proxy-name': 'cozy-proxy' };
      service.metadata.annotations = { ...service.metadata.annotations, 'networking.cozystack.io/wholeIP': 'false', 'networking.cozystack.io/allowICMP': 'true' };
    }
    // vm-update-hook.yaml recreates the headless Service on the type transition.
    const oldService = await kube.getOr(apiPath('v1', 'services', ns, name));
    if (oldService && oldService.spec.type !== service.spec.type && !hr.metadata.deletionTimestamp) await kube.del(apiPath('v1', 'services', ns, name));
  }
  // YAML 1.1 for kube.wasm's kubectl (helm-render.ts releaseAnnotations).
  return objects.map(o => stringify(o, { version: '1.1' }));
}
