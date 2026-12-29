// Golden 06-bucket.txt and COSI driver v0.5.0 pkg/driver/provisioner.go.
import { apiPath, now, type Obj } from '../client';
import { registerEmulator } from '../ext';
import { ownedMeta, watchOperator, writeStatus } from './operator';
import { s3store } from './s3store';
import { STORE_START_MS } from '../helm';

const version = 'objectstorage.k8s.io/v1alpha1';
/** The bucket whose <bucket>-system release backupstrategy-controller of 1.8.0 forces: cozy-backups in tenant-root. */
export const isPlatformBucket = (ns: string, claim: string) => ns === 'tenant-root' && claim === 'bucket-cozy-backups';
registerEmulator('bucket', (env) => {
  /**
   * Whether the store's COSI driver provisions: its Deployment is available and the store has come
   * up, that is its HelmRelease seaweedfs is Ready (helm.ts holds a new store's install for
   * STORE_START_MS) or the driver is that old. On the v1.8.0 stand the claim of a bucket ordered with
   * the tenant's new SeaweedFS was provisioned at +137 s (workshop-labs-2026-12-24/02, scenario B2),
   * while the tab starts the store's pods in seconds. A store without a driver (older bundles)
   * provisions at once.
   */
  const driverProvisions = async (driverName: string): Promise<boolean> => {
    const ns = driverName.replace('.seaweedfs.objectstorage.k8s.io', '');
    const deployments: Obj[] = (await env.client.get(apiPath('apps/v1', 'deployments', ns)).catch(() => ({ items: [] }))).items ?? [];
    const driver = deployments.find((d) => (d.spec?.template?.spec?.containers ?? []).some((c: Obj) => c.name === 'seaweedfs-cosi-driver'));
    if (!driver) return true;
    if ((driver.status?.availableReplicas ?? 0) < 1) return false;
    if (!(Date.now() - Date.parse(driver.metadata?.creationTimestamp ?? '') < STORE_START_MS)) return true;
    const store = await env.client.getOr(apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', ns, 'seaweedfs'));
    return (store?.status?.conditions ?? []).some((c: Obj) => c.type === 'Ready' && c.status === 'True');
  };
  const claims = watchOperator(env, 'bucket', version, 'bucketclaims', async (o) => {
    const cls = await env.client.getOr(apiPath(version, 'bucketclasses', undefined, o.spec.bucketClassName));
    if (!cls) {
      // Golden 06: claim accepted, Helm Ready=True, WorkloadsReady=False.
      await env.client.ensure(apiPath('v1', 'events', o.metadata.namespace), { apiVersion: 'v1', kind: 'Event', metadata: { name: `${o.metadata.name}.failed-create-bucket`, namespace: o.metadata.namespace }, involvedObject: { apiVersion: version, kind: o.kind, name: o.metadata.name, namespace: o.metadata.namespace, uid: o.metadata.uid }, type: 'Warning', reason: 'FailedCreateBucket', message: `bucketclasses.objectstorage.k8s.io "${o.spec.bucketClassName}" not found`, source: { component: 'cosi-controller-manager' }, firstTimestamp: now(), lastTimestamp: now(), count: 1 });
      return;
    }
    // The provisioner sidecar runs in the driver's pod (seaweedfs chart templates/cosi/cosi-deployment.yaml).
    if (!(await driverProvisions(cls.driverName))) return;
    // COSI names the backing bucket from the claim UID, rather than its display name.
    const bucketName = o.status?.bucketName ?? `bc-${o.metadata.uid}`;
    s3store.ensureBucket(bucketName);
    await writeStatus(env, o, 'bucketclaims', { bucketName, bucketReady: true });
  });
  const accesses = watchOperator(env, 'bucket-access', version, 'bucketaccesses', async (o) => {
    const claim = await env.client.getOr(apiPath(version, 'bucketclaims', o.metadata.namespace, o.spec.bucketClaimName));
    const cls = await env.client.getOr(apiPath(version, 'bucketaccessclasses', undefined, o.spec.bucketAccessClassName));
    if (!claim?.status?.bucketReady || !cls) return;
    const ns = cls.driverName.replace('.seaweedfs.objectstorage.k8s.io', '');
    const path = apiPath('v1', 'secrets', o.metadata.namespace, o.spec.credentialsSecretName);
    if (!await env.client.getOr(path)) {
      const random = () => Array.from(crypto.getRandomValues(new Uint8Array(20)), (v) => v.toString(16).padStart(2, '0')).join('');
      // The driver's ENDPOINT env (seaweedfs chart templates/cosi/cosi-deployment.yaml) is what
      // it writes into BucketInfo; read it from the Deployment the tenant's SeaweedFS rendered.
      const deployments: Obj[] = (await env.client.get(apiPath('apps/v1', 'deployments', ns)).catch(() => ({ items: [] }))).items ?? [];
      const driver = deployments.flatMap((d) => d.spec?.template?.spec?.containers ?? []).find((c: Obj) => c.name === 'seaweedfs-cosi-driver');
      const endpoint = driver?.env?.find((e: Obj) => e.name === 'ENDPOINT')?.value ?? `https://seaweedfs-s3.${ns}.svc:8333`;
      const info = { metadata: { name: claim.status.bucketName, creationTimestamp: null }, spec: { bucketName: claim.status.bucketName, authenticationType: 'KEY', secretS3: { endpoint, region: '', accessKeyID: random(), accessSecretKey: random() }, secretAzure: null, protocols: ['s3'] } };
      await env.client.ensure(apiPath('v1', 'secrets', o.metadata.namespace), { apiVersion: 'v1', kind: 'Secret', metadata: ownedMeta(o, o.spec.credentialsSecretName), type: 'Opaque', data: { BucketInfo: btoa(JSON.stringify(info)) } });
      // system/bucket/templates/user-credentials.yaml reads this Secret with lookup and is
      // skipped permanently when the <bucket>-system release rendered before it existed.
      // In 1.8.0 only the platform bucket is repaired: backupstrategy-controller's
      // DefaultObjectsGate forces bucket-cozy-backups-system in tenant-root
      // (BACKUP_CREDENTIALS_HELMRELEASE_* in its deployment.yaml) with
      // reconcile.fluxcd.io/forceAt + requestedAt. Tenant buckets keep the chart's
      // behaviour: a change of the order's users or ui, or the platform team's
      // forced upgrade, draws the credentials Secret.
      const hr = apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', o.metadata.namespace, `${o.spec.bucketClaimName}-system`);
      if (isPlatformBucket(o.metadata.namespace, o.spec.bucketClaimName) && await env.client.getOr(hr)) {
        const at = new Date().toISOString();
        await env.client.merge(hr, { metadata: { annotations: { 'reconcile.fluxcd.io/requestedAt': at, 'reconcile.fluxcd.io/forceAt': at } } });
      }
    }
    await writeStatus(env, o, 'bucketaccesses', { accessGranted: true });
  });
  return { name: 'bucket', stop() { claims.stop(); accesses.stop(); } };
});
