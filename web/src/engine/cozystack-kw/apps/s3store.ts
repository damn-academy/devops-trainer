// Objects in the tab's buckets (SeaweedFS of a tenant). The Bucket emulator
// creates buckets and keys, the `aws s3` command and the backup emulators put
// and read objects. Saved with the lab state.

import { registerState } from '../ext';

export interface S3Object {
  key: string;
  body: string;
  /** Binary backups remain Blobs rather than base64 strings in the JS heap. */
  data?: Blob;
  size: number;
  /** Stage clock or Date.now() when it was written. */
  modified: number;
  contentType?: string;
}

const credentials = new Map<string, { accessKey: string; secretKey: string }>();

const buckets = new Map<string, Map<string, S3Object>>();

export const s3store = {
  ensureBucket(name: string): void { if (!buckets.has(name)) buckets.set(name, new Map()); },
  dropBucket(name: string): void { buckets.delete(name); credentials.delete(name); },
  setCredentials(name: string, accessKey: string, secretKey: string): void { credentials.set(name, { accessKey, secretKey }); },
  hasCredentials(name: string): boolean { return credentials.has(name); },
  authenticationError(name: string, accessKey: string, secretKey: string): 'InvalidAccessKeyId' | 'SignatureDoesNotMatch' | undefined {
    const expected = credentials.get(name);
    if (!expected || expected.accessKey !== accessKey) return 'InvalidAccessKeyId';
    return expected.secretKey === secretKey ? undefined : 'SignatureDoesNotMatch';
  },
  hasBucket(name: string): boolean { return buckets.has(name); },
  bucketNames(): string[] { return [...buckets.keys()]; },
  put(bucket: string, key: string, body: string, contentType?: string): S3Object {
    this.ensureBucket(bucket);
    const o: S3Object = { key, body, size: new TextEncoder().encode(body).length, modified: Date.now(), contentType };
    buckets.get(bucket)!.set(key, o);
    return o;
  },
  putBinary(bucket: string, key: string, data: Blob, contentType = 'application/octet-stream'): S3Object {
    this.ensureBucket(bucket);
    const o: S3Object = { key, body: '', data, size: data.size, modified: Date.now(), contentType };
    buckets.get(bucket)!.set(key, o);
    return o;
  },
  get(bucket: string, key: string): S3Object | undefined { return buckets.get(bucket)?.get(key); },
  delete(bucket: string, key: string): boolean { return buckets.get(bucket)?.delete(key) ?? false; },
  list(bucket: string, prefix = ''): S3Object[] {
    return [...(buckets.get(bucket)?.values() ?? [])].filter((o) => o.key.startsWith(prefix)).sort((a, b) => a.key.localeCompare(b.key));
  },
};

registerState('s3store', {
  async save() { return [...buckets].map(([b, m]) => [b, [...m.values()]]); },
  async load(data) {
    buckets.clear();
    for (const [b, objs] of (data as [string, S3Object[]][]) ?? []) buckets.set(b, new Map(objs.map((o) => [o.key, o])));
  },
});

registerState('s3credentials', {
  async save() { return [...credentials]; },
  async load(data) { credentials.clear(); for (const [name, value] of data as [string, { accessKey: string; secretKey: string }][]) credentials.set(name, value); },
});
