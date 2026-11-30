// registry.lab: a read-only OCI registry for the node in the tab. The files
// come from the site's static registry (tools/trainer-images/site-registry.py,
// served at /registry/): v2/<name>/manifests/<tag|digest> and
// v2/<name>/blobs/<digest>. The handler adds what a static server cannot:
// the manifest's media type and its Docker-Content-Digest, and registry
// errors in the distribution API's JSON. containerd on the node reaches it
// through its hosts.toml (tools/kube-wasm/node/node-media.py).

import type { HttpRequest, HttpResponse } from './http';
import type { StaticSource } from './mirror';

const OCI_MANIFEST = 'application/vnd.oci.image.manifest.v1+json';
const NAME = /^[a-z0-9]+(?:[._-][a-z0-9]+)*(?:\/[a-z0-9]+(?:[._-][a-z0-9]+)*)*$/;
const DIGEST = /^sha256:[0-9a-f]{64}$/;
const TAG = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

export interface RegistryEvent {
  path: string;
  status: number;
  bytes: number;
  ms: number;
}

const json = (status: number, code: string, message: string): HttpResponse => ({
  status,
  headers: { 'content-type': 'application/json', 'docker-distribution-api-version': 'registry/2.0' },
  body: JSON.stringify({ errors: [{ code, message }] }) + '\n',
});

async function sha256(body: Uint8Array): Promise<string> {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', body as Uint8Array<ArrayBuffer>));
  return 'sha256:' + Array.from(d, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** The media type a manifest names for itself; OCI image manifest if none. */
function manifestType(body: Uint8Array): string {
  try {
    const m = JSON.parse(new TextDecoder().decode(body)) as { mediaType?: unknown };
    if (typeof m.mediaType === 'string' && m.mediaType) return m.mediaType;
  } catch {
    // not JSON: served with the default type, the client will reject it
  }
  return OCI_MANIFEST;
}

/**
 * Serves /v2/ from a static source rooted at the registry directory. Manifests
 * by digest are kept in memory (small, immutable); blobs are not: the
 * browser's HTTP cache holds them.
 */
export function registryHandler(source: StaticSource, onServe?: (e: RegistryEvent) => void): (req: HttpRequest) => Promise<HttpResponse> {
  const manifests = new Map<string, Uint8Array>();
  return async (req) => {
    const t0 = Date.now();
    const done = (r: HttpResponse, bytes = 0) => {
      onServe?.({ path: req.path, status: r.status, bytes, ms: Date.now() - t0 });
      return r;
    };
    if (req.method !== 'GET' && req.method !== 'HEAD') return done(json(405, 'UNSUPPORTED', 'this registry is read-only'));
    const path = req.path.replace(/\/+$/, '');
    if (path === '/v2') return done({ status: 200, headers: { 'content-type': 'application/json', 'docker-distribution-api-version': 'registry/2.0' }, body: '{}\n' });
    const m = /^\/v2\/(.+)\/(manifests|blobs)\/([^/]+)$/.exec(path);
    if (!m || !NAME.test(m[1])) return done(json(404, 'NAME_UNKNOWN', 'repository name not known to registry'));
    const [, name, kind, ref] = m;
    const isDigest = DIGEST.test(ref);
    if (kind === 'blobs') {
      if (!isDigest) return done(json(400, 'DIGEST_INVALID', 'provided digest did not match uploaded content'));
      const f = await source(`v2/${name}/blobs/${ref}`).catch(() => null);
      if (!f) return done(json(404, 'BLOB_UNKNOWN', 'blob unknown to registry'));
      return done({ status: 200, headers: { 'content-type': 'application/octet-stream', 'docker-content-digest': ref, 'docker-distribution-api-version': 'registry/2.0' }, body: f.body }, f.body.length);
    }
    if (!isDigest && !TAG.test(ref)) return done(json(400, 'TAG_INVALID', 'manifest tag did not match URI'));
    let body = isDigest ? manifests.get(ref) : undefined;
    if (!body) {
      const f = await source(`v2/${name}/manifests/${ref}`).catch(() => null);
      if (!f) return done(json(404, 'MANIFEST_UNKNOWN', 'manifest unknown'));
      body = f.body;
    }
    const digest = await sha256(body);
    if (isDigest && digest !== ref) return done(json(404, 'MANIFEST_UNKNOWN', 'manifest unknown'));
    manifests.set(digest, body);
    return done({ status: 200, headers: { 'content-type': manifestType(body), 'docker-content-digest': digest, 'docker-distribution-api-version': 'registry/2.0' }, body }, body.length);
  };
}
