// Object storage for backups: the lab's S3 emulator (engine/cloud/s3.ts)
// served as MinIO at http://minio.backup.svc:9000, with one bucket, backups,
// and a fixed access key kept in Secret backup/minio-creds. The barman client
// below is what CloudNativePG's barman-cloud tools do: put and list objects
// under s3://<bucket>/<path>/<serverName>/{base,wals}, through the lab's
// service network, signed with the credentials of the Cluster's secret.

import { Cloud } from '../../cloud/api';
import { S3Store } from '../../cloud/s3';
import type { VmBackend } from '../../cloud/vm-backend';
import type { HttpRequest } from '../../labhost/http';
import { sha1 } from '../../labhost/git/objects';
import type { Lab } from '../types';
import type { Obj } from '../../cozystack-kw/client';

export const MINIO = { namespace: 'backup', service: 'minio', port: 9000, bucket: 'backups', accessKeyId: 'BACKUPLAB', secretAccessKey: 'backup-lab-secret' };
export const MINIO_URL = `http://${MINIO.service}.${MINIO.namespace}.svc:${MINIO.port}`;

export interface ObjectStore {
  store: S3Store;
  handle(req: Request): Promise<Response>;
}

export function objectStore(): ObjectStore {
  const cloud = new Cloud({ backend: { capacityMB: () => 4096 } as unknown as VmBackend, limits: { buckets: 50, storage_mb: 2048 } });
  const project = cloud.state.projects[0].id;
  cloud.state.keys.push({ id: 'key-minio', access_key_id: MINIO.accessKeyId, secret_hash: sha1(new TextEncoder().encode(MINIO.secretAccessKey)), description: 'minio root user', project, created_at: new Date().toISOString() });
  cloud.createBucket(project, MINIO.bucket);
  const store = new S3Store(cloud);
  const handle = async (req: Request): Promise<Response> => {
    const u = new URL(req.url);
    const headers: Record<string, string> = {};
    req.headers.forEach((v, k) => { headers[k.toLowerCase()] = v; });
    const body = req.method === 'GET' || req.method === 'HEAD' ? new Uint8Array() : new Uint8Array(await req.arrayBuffer());
    const hr: HttpRequest = {
      method: req.method, target: u.pathname + u.search, path: decodeURIComponent(u.pathname), query: u.searchParams, version: 'HTTP/1.1',
      headers, body, host: u.hostname, remote: { ip: '10.244.0.1', port: 40000 }, local: { ip: '10.96.0.90', port: MINIO.port }, vlan: 0,
    };
    const r = store.handle(hr);
    const empty = r.status === 204 || r.status === 304 || req.method === 'HEAD';
    const b = r.body === undefined || empty ? null : typeof r.body === 'string' ? r.body : new Blob([r.body as Uint8Array<ArrayBuffer>]);
    return new Response(b, { status: r.status, headers: { server: 'MinIO', ...(r.headers ?? {}) } });
  };
  return { store, handle };
}

/** barmanObjectStore of a Cluster or of an external cluster. */
export interface Barman {
  destinationPath: string;
  endpointURL?: string;
  serverName?: string;
  s3Credentials?: { accessKeyId?: { name: string; key: string }; secretAccessKey?: { name: string; key: string } };
}

export interface Target {
  endpoint: string;
  bucket: string;
  /** Prefix inside the bucket, ending with the server name and '/'. */
  prefix: string;
  accessKeyId: string;
}

/** Resolves a barmanObjectStore section: endpoint, bucket, prefix and the access key from the namespace's secret. */
export async function resolveTarget(lab: Lab, ns: string, b: Barman, serverName: string): Promise<Target> {
  const m = /^s3:\/\/([^/]+)\/?(.*)$/.exec(b.destinationPath ?? '');
  if (!m) throw new Error(`invalid destinationPath ${JSON.stringify(b.destinationPath ?? '')}: expected s3://<bucket>/<path>`);
  const ref = b.s3Credentials?.accessKeyId;
  if (!ref?.name) throw new Error('missing s3Credentials.accessKeyId in barmanObjectStore');
  const secret = await lab.kube.getOr(`/api/v1/namespaces/${ns}/secrets/${ref.name}`);
  if (!secret) throw new Error(`while getting secret ${ref.name}: secrets "${ref.name}" not found`);
  const raw = secret.data?.[ref.key];
  if (!raw) throw new Error(`missing key ${ref.key} in secret ${ref.name}`);
  const path = m[2].replace(/\/+$/, '');
  return { endpoint: (b.endpointURL ?? 'https://s3.amazonaws.com').replace(/\/+$/, ''), bucket: m[1], prefix: `${path ? `${path}/` : ''}${serverName}/`, accessKeyId: atob(raw) };
}

function auth(t: Target): Record<string, string> {
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return { authorization: `AWS4-HMAC-SHA256 Credential=${t.accessKeyId}/${day}/us-east-1/s3/aws4_request, SignedHeaders=host;x-amz-date, Signature=${'0'.repeat(64)}`, 'x-amz-date': `${day}T000000Z` };
}

async function check(r: Response, what: string): Promise<Response> {
  if (r.ok) return r;
  const text = await r.text();
  const code = /<Code>([^<]+)<\/Code>/.exec(text)?.[1] ?? `HTTP ${r.status}`;
  const msg = /<Message>([^<]+)<\/Message>/.exec(text)?.[1] ?? text.slice(0, 200);
  throw new Error(`${what}: ${code}: ${msg}`);
}

const url = (t: Target, key: string) => `${t.endpoint}/${t.bucket}/${key.split('/').map(encodeURIComponent).join('/')}`;

export async function putObject(lab: Lab, t: Target, key: string, body: Blob | string, contentType = 'application/octet-stream'): Promise<void> {
  await check(await lab.fetch(url(t, t.prefix + key), { method: 'PUT', headers: { ...auth(t), 'content-type': contentType }, body }), `upload ${t.prefix}${key}`);
}

export async function getObject(lab: Lab, t: Target, key: string): Promise<Blob> {
  return (await check(await lab.fetch(url(t, t.prefix + key), { headers: auth(t) }), `download ${t.prefix}${key}`)).blob();
}

/** Keys under the target's prefix + sub, relative to the prefix. */
export async function listObjects(lab: Lab, t: Target, sub: string): Promise<string[]> {
  const keys: string[] = [];
  let token = '';
  for (;;) {
    const q = new URLSearchParams({ 'list-type': '2', prefix: t.prefix + sub });
    if (token) q.set('continuation-token', token);
    const text = await (await check(await lab.fetch(`${t.endpoint}/${t.bucket}?${q}`, { headers: auth(t) }), `list ${t.prefix}${sub}`)).text();
    for (const m of text.matchAll(/<Key>([^<]+)<\/Key>/g)) keys.push(m[1].replace(/&amp;/g, '&').slice(t.prefix.length));
    token = /<NextContinuationToken>([^<]+)</.exec(text)?.[1] ?? '';
    if (!token) return keys;
  }
}

export type { Obj };
