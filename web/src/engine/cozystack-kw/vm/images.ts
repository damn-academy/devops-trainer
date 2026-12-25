// E5: names and capacity from Cozystack v1.8.0
// packages/system/vm-default-images/values.yaml. These are already imported
// platform images; the tab stores their Kubernetes metadata, not image bytes.
import { registerEmulator } from '../ext';
import { apiPath, ApiError, type Obj } from '../client';
export const DEFAULT_VM_IMAGE_COLLECTION = [
  {
    "name": "ubuntu-22.04",
    "url": "https://cloud-images.ubuntu.com/jammy/current/jammy-server-cloudimg-amd64.img",
    "storage": "20Gi",
    "os": {
      "family": "Linux",
      "name": "Ubuntu",
      "version": "22.04"
    },
    "architecture": "amd64",
    "description": "Ubuntu 22.04 LTS (Jammy Jellyfish) cloud image"
  },
  {
    "name": "ubuntu-24.04",
    "url": "https://cloud-images.ubuntu.com/noble/current/noble-server-cloudimg-amd64.img",
    "storage": "20Gi",
    "os": {
      "family": "Linux",
      "name": "Ubuntu",
      "version": "24.04"
    },
    "architecture": "amd64",
    "description": "Ubuntu 24.04 LTS (Noble Numbat) cloud image"
  },
  {
    "name": "rocky-8",
    "url": "https://dl.rockylinux.org/pub/rocky/8/images/x86_64/Rocky-8-GenericCloud-Base.latest.x86_64.qcow2",
    "storage": "20Gi",
    "os": {
      "family": "Linux",
      "name": "Rocky Linux",
      "version": "8"
    },
    "architecture": "amd64",
    "description": "Rocky Linux 8 GenericCloud image"
  },
  {
    "name": "rocky-9",
    "url": "https://dl.rockylinux.org/pub/rocky/9/images/x86_64/Rocky-9-GenericCloud-Base.latest.x86_64.qcow2",
    "storage": "20Gi",
    "os": {
      "family": "Linux",
      "name": "Rocky Linux",
      "version": "9"
    },
    "architecture": "amd64",
    "description": "Rocky Linux 9 GenericCloud image"
  },
  {
    "name": "rocky-10",
    "url": "https://dl.rockylinux.org/pub/rocky/10/images/x86_64/Rocky-10-GenericCloud-Base.latest.x86_64.qcow2",
    "storage": "20Gi",
    "os": {
      "family": "Linux",
      "name": "Rocky Linux",
      "version": "10"
    },
    "architecture": "amd64",
    "description": "Rocky Linux 10 GenericCloud image"
  },
  {
    "name": "almalinux-8",
    "url": "https://repo.almalinux.org/almalinux/8/cloud/x86_64/images/AlmaLinux-8-GenericCloud-latest.x86_64.qcow2",
    "storage": "20Gi",
    "os": {
      "family": "Linux",
      "name": "AlmaLinux",
      "version": "8"
    },
    "architecture": "amd64",
    "description": "AlmaLinux 8 GenericCloud image"
  },
  {
    "name": "almalinux-9",
    "url": "https://repo.almalinux.org/almalinux/9/cloud/x86_64/images/AlmaLinux-9-GenericCloud-latest.x86_64.qcow2",
    "storage": "20Gi",
    "os": {
      "family": "Linux",
      "name": "AlmaLinux",
      "version": "9"
    },
    "architecture": "amd64",
    "description": "AlmaLinux 9 GenericCloud image"
  },
  {
    "name": "almalinux-10",
    "url": "https://repo.almalinux.org/almalinux/10/cloud/x86_64/images/AlmaLinux-10-GenericCloud-latest.x86_64.qcow2",
    "storage": "20Gi",
    "os": {
      "family": "Linux",
      "name": "AlmaLinux",
      "version": "10"
    },
    "architecture": "amd64",
    "description": "AlmaLinux 10 GenericCloud image"
  },
  {
    "name": "debian-12",
    "url": "https://cloud.debian.org/images/cloud/bookworm/latest/debian-12-generic-amd64.qcow2",
    "storage": "20Gi",
    "os": {
      "family": "Linux",
      "name": "Debian",
      "version": "12"
    },
    "architecture": "amd64",
    "description": "Debian 12 (Bookworm) generic cloud image"
  },
  {
    "name": "debian-13",
    "url": "https://cloud.debian.org/images/cloud/trixie/latest/debian-13-generic-amd64.qcow2",
    "storage": "20Gi",
    "os": {
      "family": "Linux",
      "name": "Debian",
      "version": "13"
    },
    "architecture": "amd64",
    "description": "Debian 13 (Trixie) generic cloud image"
  },
  {
    "name": "centos-stream-9",
    "url": "https://cloud.centos.org/centos/9-stream/x86_64/images/CentOS-Stream-GenericCloud-9-latest.x86_64.qcow2",
    "storage": "20Gi",
    "os": {
      "family": "Linux",
      "name": "CentOS",
      "version": "9"
    },
    "architecture": "amd64",
    "description": "CentOS Stream 9 GenericCloud image"
  },
  {
    "name": "centos-stream-10",
    "url": "https://cloud.centos.org/centos/10-stream/x86_64/images/CentOS-Stream-GenericCloud-10-latest.x86_64.qcow2",
    "storage": "20Gi",
    "os": {
      "family": "Linux",
      "name": "CentOS",
      "version": "10"
    },
    "architecture": "amd64",
    "description": "CentOS Stream 10 GenericCloud image"
  },
  {
    "name": "opensuse-leap-15.6",
    "url": "https://download.opensuse.org/repositories/Cloud:/Images:/Leap_15.6/images/openSUSE-Leap-15.6.x86_64-NoCloud.qcow2",
    "storage": "20Gi",
    "os": {
      "family": "Linux",
      "name": "openSUSE",
      "version": "15.6"
    },
    "architecture": "amd64",
    "description": "openSUSE Leap 15.6 NoCloud image"
  },
  {
    "name": "opensuse-leap-16.0",
    "url": "https://download.opensuse.org/distribution/leap/16.0/appliances/Leap-16.0-Minimal-VM.x86_64-Cloud.qcow2",
    "storage": "20Gi",
    "os": {
      "family": "Linux",
      "name": "openSUSE",
      "version": "16.0"
    },
    "architecture": "amd64",
    "description": "openSUSE Leap 16.0 Minimal VM cloud image"
  },
  {
    "name": "ubuntu-20.04",
    "url": "https://cloud-images.ubuntu.com/focal/current/focal-server-cloudimg-amd64.img",
    "storage": "20Gi",
    "os": {
      "family": "Linux",
      "name": "Ubuntu",
      "version": "20.04"
    },
    "architecture": "amd64",
    "description": "Ubuntu 20.04 LTS (Focal Fossa) cloud image"
  },
  {
    "name": "alpine-3.21",
    "url": "https://dl-cdn.alpinelinux.org/alpine/v3.21/releases/cloud/nocloud_alpine-3.21.7-x86_64-bios-cloudinit-r0.qcow2",
    "storage": "20Gi",
    "os": {
      "family": "Linux",
      "name": "Alpine",
      "version": "3.21"
    },
    "architecture": "amd64",
    "description": "Alpine Linux 3.21 cloud image (cloud-init)"
  }
] as const;
export const DEFAULT_VM_IMAGES = DEFAULT_VM_IMAGE_COLLECTION.map(image => image.name);

interface ImageEntry { name: string; url: string; storage?: string; storageClass?: string; os?: { family?: string; name?: string; version?: string }; architecture?: string; description?: string }

/**
 * What the chart vm-default-images renders for its values
 * (packages/system/vm-default-images/templates/dv.yaml at v1.8.0): a
 * DataVolume vm-default-images-<name> in cozy-public for every image, with the
 * image's metadata as annotations, an HTTP source, its size (5Gi when unset)
 * and its class (the image's, else the values' storageClass, `replicated` by
 * default). Without values of its own the release takes the chart's sixteen
 * images, 20Gi each (values.yaml:13: about 320Gi).
 */
export function defaultImageDataVolumes(values: { images?: ImageEntry[]; storageClass?: string }): Obj[] {
  const images: ImageEntry[] = values.images ?? DEFAULT_VM_IMAGE_COLLECTION.map((i) => structuredClone(i) as unknown as ImageEntry);
  const sc = values.storageClass ?? 'replicated';
  return images.map((image) => {
    if (!image.name) throw new Error('A valid .name entry required for each image!');
    if (!image.url) throw new Error(`A valid .url entry required for image '${image.name}'!`);
    const os = image.os ?? {};
    const annotations: Record<string, string> = { 'vm-default-images.cozystack.io/name': image.name };
    if (os.family) annotations['vm-default-images.cozystack.io/os-family'] = os.family;
    if (os.name) annotations['vm-default-images.cozystack.io/os-name'] = os.name;
    if (os.version) annotations['vm-default-images.cozystack.io/os-version'] = String(os.version);
    if (image.architecture) annotations['vm-default-images.cozystack.io/architecture'] = image.architecture;
    if (image.description) annotations['vm-default-images.cozystack.io/description'] = image.description;
    annotations['cdi.kubevirt.io/storage.bind.immediate.requested'] = 'true';
    annotations['cdi.kubevirt.io/storage.usePopulator'] = 'true';
    const storageClassName = image.storageClass || sc;
    return {
      apiVersion: 'cdi.kubevirt.io/v1beta1', kind: 'DataVolume',
      metadata: { name: `vm-default-images-${image.name}`, namespace: 'cozy-public', annotations, labels: { 'app.kubernetes.io/managed-by': 'cozystack' } },
      spec: { contentType: 'kubevirt', source: { http: { url: image.url } }, storage: { resources: { requests: { storage: image.storage || '5Gi' } }, ...(storageClassName ? { storageClassName } : {}) } },
    };
  });
}

/**
 * The C0 and C1 platform has the image collection in place from the start
 * (the workshop cluster those courses were recorded on): a fresh platform
 * gets the sixteen images already imported. A platform restored from its
 * saved state already has cozy-public, and the collection is whatever the
 * labs left there (the C2 catalog lab starts without it and enables the
 * package itself), so it is not seeded again.
 */
registerEmulator('vm-images', ({ client, log }) => {
  let stopped = false;
  void (async () => {
    const create = async (path: string, body: object) => {
      try { await client.create(path, body); } catch (e) { if (!(e instanceof ApiError && e.status === 409)) throw e; }
    };
    if (await client.getOr('/api/v1/namespaces/cozy-public')) return;
    await create('/api/v1/namespaces', { apiVersion: 'v1', kind: 'Namespace', metadata: { name: 'cozy-public' } });
    for (const image of DEFAULT_VM_IMAGE_COLLECTION) {
      if (stopped) break;
      const name = `vm-default-images-${image.name}`;
      await create(apiPath('v1', 'persistentvolumeclaims', 'cozy-public'), { apiVersion: 'v1', kind: 'PersistentVolumeClaim', metadata: { name, namespace: 'cozy-public', labels: { 'app.kubernetes.io/instance': 'vm-default-images' }, annotations: { 'cdi.kubevirt.io/storage.populatedFor': name } }, spec: { accessModes: ['ReadWriteMany'], volumeMode: 'Block', storageClassName: 'replicated', resources: { requests: { storage: '20Gi' } } } });
      // vm-default-images/templates/dv.yaml; import bytes are outside this
      // platform model, so these platform-owned volumes start prepopulated.
      await create(apiPath('cdi.kubevirt.io/v1beta1', 'datavolumes', 'cozy-public'), { apiVersion: 'cdi.kubevirt.io/v1beta1', kind: 'DataVolume', metadata: { name, namespace: 'cozy-public', labels: { 'app.kubernetes.io/managed-by': 'cozystack' }, annotations: { 'vm-default-images.cozystack.io/name': image.name, 'vm-default-images.cozystack.io/os-family': image.os.family, 'vm-default-images.cozystack.io/os-name': image.os.name, 'vm-default-images.cozystack.io/os-version': image.os.version, 'vm-default-images.cozystack.io/architecture': image.architecture, 'vm-default-images.cozystack.io/description': image.description, 'cdi.kubevirt.io/storage.bind.immediate.requested': 'true', 'cdi.kubevirt.io/storage.usePopulator': 'true' } }, spec: { contentType: 'kubevirt', source: { http: { url: image.url } }, storage: { resources: { requests: { storage: image.storage } }, storageClassName: 'replicated' } } });
    }
  })().catch(e => log(`vm-images: ${String(e)}`));
  return { name: 'vm-images', stop() { stopped = true; } };
});
