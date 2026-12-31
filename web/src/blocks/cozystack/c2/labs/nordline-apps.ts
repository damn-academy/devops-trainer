// Nordline's applications in the labs of module 6 (C2-DESIGN «Модуль 6»;
// golden stand-c2-2026-12-24/03: the customer's Postgres shop with one
// instance and the machine legacy, CirrOS 0.6.3 on u1.nano), and the
// platform's backup storage the class cozy-default needs (SeaweedFS in
// tenant-root and the bucket cozy-backups, as in the C1 lab backup-orders).

import type { PrepareStep } from '../../../../engine/cozystack-kw/lab-types';
import { NORDLINE } from './vellum';

export const POSTGRES_SHOP = `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: shop
  namespace: ${NORDLINE}
spec:
  replicas: 1
  size: 1Gi
  resourcesPreset: t1.micro
`;
export const REDIS_CACHE = `apiVersion: apps.cozystack.io/v1alpha1
kind: Redis
metadata:
  name: cache
  namespace: ${NORDLINE}
spec:
  replicas: 2
  size: 1Gi
`;
export const VMDISK_LEGACY = `apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata:
  name: legacy
  namespace: ${NORDLINE}
spec:
  source:
    http:
      url: https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img
  storage: 1Gi
  storageClass: replicated
`;
export const VM_LEGACY = `apiVersion: apps.cozystack.io/v1alpha1
kind: VMInstance
metadata:
  name: legacy
  namespace: ${NORDLINE}
spec:
  instanceType: u1.nano
  instanceProfile: cirros
  runStrategy: Always
  disks:
    - name: legacy
`;
/** Three orders in the table orders of shop (golden 03: lamp, desk, chair). */
export const SEED_SHOP: PrepareStep = { sql: { cluster: `${NORDLINE}/postgres-shop`, sql: "CREATE TABLE IF NOT EXISTS orders (id int, item text); INSERT INTO orders SELECT * FROM (VALUES (1, 'lamp'), (2, 'desk'), (3, 'chair')) v WHERE NOT EXISTS (SELECT 1 FROM orders);" } };

export const backupJob = (name: string, ns: string, kind: string, app: string, klass = 'cozy-default') => `apiVersion: backups.cozystack.io/v1alpha1
kind: BackupJob
metadata:
  name: ${name}
  namespace: ${ns}
spec:
  applicationRef:
    apiGroup: apps.cozystack.io
    kind: ${kind}
    name: ${app}
  backupClassName: ${klass}
`;

/**
 * Room for the applications of module 6 in Nordline: the tree of module 2
 * gives Nordline 6 CPU and 12Gi, of which dev holds 2 and 4Gi; a database, a
 * Redis with its sentinels and a machine with their backup jobs need more, so
 * the lab raises Nordline from the pool of vellum, as the platform team would,
 * before it orders them.
 */
export const ROOM_FOR_NORDLINE: PrepareStep = { kubectl: ['patch', 'tenants.apps.cozystack.io', '-n', 'tenant-vellum', 'nordline', '--type=merge', '-p', '{"spec":{"resourceQuotas":{"cpu":"12","memory":"24Gi","storage":"100Gi"}}}'], required: true };
