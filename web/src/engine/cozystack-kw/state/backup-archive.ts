// A small ustar writer for Velero's resource archive. Payloads are actual gzip
// tar archives, not JSON files with a .tar.gz suffix. No large archive library.
// A path longer than the 100 bytes of the name field is split at a slash into
// the 155-byte prefix field, as Go's archive/tar writes a USTAR header for such
// a path (Velero writes its archive with archive/tar); a path that does not
// split goes into a PAX extended header, Go's next format. Without this the
// path resources/helmreleases.helm.toolkit.fluxcd.io/namespaces/<long namespace>/<name>.json
// lost its tail, and a restore did not find the HelmRelease.

/** Splits a path into the ustar prefix and name fields at the last slash that fits (splitUSTARPath of Go's archive/tar). */
function ustarPath(path: string): [prefix: string, name: string] | undefined {
  if (path.length <= 100) return ['', path];
  if (!/^[\x00-\x7f]*$/.test(path)) return undefined;
  let length = path.length;
  if (length > 156) length = 156;
  else if (path[length - 1] === '/') length--;
  const i = path.slice(0, length).lastIndexOf('/');
  const nlen = path.length - i - 1;
  if (i <= 0 || nlen > 100 || nlen === 0 || i > 155) return undefined;
  return [path.slice(0, i), path.slice(i + 1)];
}

/** A PAX record "<length> path=<value>\n", whose length counts itself. */
function paxRecord(key: string, value: string): string {
  const body = ` ${key}=${value}\n`;
  const n = new TextEncoder().encode(body).length;
  let size = n + String(n).length;
  if (String(size).length !== String(n).length) size = n + String(size).length;
  return `${size}${body}`;
}

export async function resourceArchive(files: Record<string, string>): Promise<Blob> {
  const encoder = new TextEncoder();
  const chunks: BlobPart[] = [];
  const entry = (name: string, prefix: string, type: string, data: Uint8Array<ArrayBuffer>) => {
    const header = new Uint8Array(512);
    const write = (offset: number, value: string) => header.set(encoder.encode(value), offset);
    write(0, name); write(345, prefix); write(100, '0000644\0'); write(108, '0000000\0'); write(116, '0000000\0');
    write(124, data.length.toString(8).padStart(11, '0') + '\0'); write(136, '00000000000\0');
    write(148, '        '); write(156, type); write(257, 'ustar\0'); write(263, '00');
    write(148, header.reduce((a, b) => a + b, 0).toString(8).padStart(6, '0') + '\0 ');
    chunks.push(header, data, new Uint8Array((512 - data.length % 512) % 512));
  };
  for (const [path, body] of Object.entries(files)) {
    const split = ustarPath(path);
    if (split) { entry(split[1], split[0], '0', encoder.encode(body)); continue; }
    entry('PaxHeaders.0/' + path.split('/').pop()!.slice(0, 80), '', 'x', encoder.encode(paxRecord('path', path)));
    entry(path.slice(0, 100), '', '0', encoder.encode(body));
  }
  chunks.push(new Uint8Array(1024));
  return new Response(new Blob(chunks).stream().pipeThrough(new CompressionStream('gzip'))).blob();
}

export async function archiveChecksum(blob: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Reads a gzip tar written by resourceArchive (Velero's resource archive):
 * file names to contents. A damaged or replaced object fails here, as
 * Velero's UnzipAndExtractBackup fails on it.
 */
export async function readArchive(blob: Blob): Promise<Record<string, string>> {
  const bytes = new Uint8Array(await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const decoder = new TextDecoder();
  const files: Record<string, string> = {};
  let paxPath: string | undefined;
  for (let offset = 0; offset + 512 <= bytes.length;) {
    const header = bytes.subarray(offset, offset + 512);
    if (header.every((b) => b === 0)) return files;
    if (decoder.decode(header.subarray(257, 262)) !== 'ustar') throw new Error('archive/tar: invalid tar header');
    const field = (start: number, length: number) => decoder.decode(header.subarray(start, start + length)).replace(/\0.*$/s, '').trim();
    const size = Number.parseInt(field(124, 12), 8);
    if (!Number.isFinite(size) || offset + 512 + size > bytes.length) throw new Error('archive/tar: invalid tar header');
    const data = decoder.decode(bytes.subarray(offset + 512, offset + 512 + size));
    offset += 512 + Math.ceil(size / 512) * 512;
    // A PAX extended header names the next entry.
    if (field(156, 1) === 'x') { paxPath = /^\d+ path=(.*)$/m.exec(data)?.[1]; continue; }
    const prefix = field(345, 155);
    files[paxPath ?? (prefix ? `${prefix}/${field(0, 100)}` : field(0, 100))] = data;
    paxPath = undefined;
  }
  throw new Error('unexpected EOF');
}
