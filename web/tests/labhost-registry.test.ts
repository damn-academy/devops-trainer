// registry.lab: the read-only registry the node in the tab pulls from,
// answered from a static source laid out as tools/trainer-images/site-registry.py writes it.

import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import type { HttpRequest } from '../src/engine/labhost/http';
import { registryHandler } from '../src/engine/labhost/registry';
import type { StaticFile } from '../src/engine/labhost/mirror';

const enc = (s: string) => new TextEncoder().encode(s);
const digest = (b: Uint8Array) => 'sha256:' + createHash('sha256').update(b).digest('hex');

const layer = enc('layer bytes');
const manifest = enc(JSON.stringify({ schemaVersion: 2, mediaType: 'application/vnd.oci.image.manifest.v1+json', layers: [{ digest: digest(layer) }] }));
const files: Record<string, Uint8Array> = {
  'v2/trainer/web/manifests/1.0': manifest,
  [`v2/trainer/web/manifests/${digest(manifest)}`]: manifest,
  [`v2/trainer/web/blobs/${digest(layer)}`]: layer,
};
const requested: string[] = [];
const source = async (path: string): Promise<StaticFile | null> => {
  requested.push(path);
  return files[path] ? { body: files[path] } : null;
};

const req = (path: string, method = 'GET'): HttpRequest => ({
  method, target: path, path, query: new URLSearchParams(), version: 'HTTP/1.1', headers: {}, body: new Uint8Array(),
  host: 'registry.lab', remote: { ip: '10.0.0.10', port: 40000 }, local: { ip: '10.0.0.1', port: 80 }, vlan: 1,
});

describe('registry.lab', () => {
  const handle = registryHandler(source);

  it('answers the API version check', async () => {
    const r = await handle(req('/v2/'));
    expect(r.status).toBe(200);
    expect(r.headers?.['docker-distribution-api-version']).toBe('registry/2.0');
  });

  it('serves a manifest by tag with its media type and digest', async () => {
    for (const method of ['GET', 'HEAD']) {
      const r = await handle(req('/v2/trainer/web/manifests/1.0', method));
      expect(r.status).toBe(200);
      expect(r.headers?.['content-type']).toBe('application/vnd.oci.image.manifest.v1+json');
      expect(r.headers?.['docker-content-digest']).toBe(digest(manifest));
    }
  });

  it('serves a manifest by digest and rejects one whose content does not match', async () => {
    expect((await handle(req(`/v2/trainer/web/manifests/${digest(manifest)}`))).status).toBe(200);
    expect((await handle(req(`/v2/trainer/web/manifests/sha256:${'0'.repeat(64)}`))).status).toBe(404);
  });

  it('serves blobs by digest', async () => {
    const r = await handle(req(`/v2/trainer/web/blobs/${digest(layer)}`));
    expect(r.status).toBe(200);
    expect(r.body).toEqual(layer);
    expect(r.headers?.['docker-content-digest']).toBe(digest(layer));
  });

  it('answers unknown tags and bad names as the distribution API does', async () => {
    const typo = await handle(req('/v2/trainer/web/manifests/typo'));
    expect(typo.status).toBe(404);
    expect(String(typo.body)).toContain('MANIFEST_UNKNOWN');
    expect((await handle(req('/v2/../etc/manifests/x'))).status).toBe(404);
    expect((await handle(req('/v2/trainer/web/blobs/latest'))).status).toBe(400);
    expect((await handle(req('/v2/trainer/web/manifests/1.0', 'PUT'))).status).toBe(405);
  });

  it('never asks the source for a path outside v2/', () => {
    expect(requested.every((p) => p.startsWith('v2/') && !p.includes('..'))).toBe(true);
  });
});
