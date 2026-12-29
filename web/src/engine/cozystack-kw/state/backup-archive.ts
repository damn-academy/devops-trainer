// A small ustar writer for Velero's resource archive. Payloads are actual gzip
// tar archives, not JSON files with a .tar.gz suffix. No large archive library.
// A path longer than the 100 bytes of the name field is split at a slash into
// the 155-byte prefix field, as Go's archive/tar writes a USTAR header for such
// a path (Velero writes its archive with archive/tar). Without the split
// resources/helmreleases.helm.toolkit.fluxcd.io/namespaces/<long namespace>/<name>.json
// lost its tail, and the restore did not find the HelmRelease.

/** Splits a path into the ustar prefix and name fields; throws if it does not fit. */
function ustarPath(path: string): [prefix: string, name: string] {
  const bytes = new TextEncoder().encode(path).length;
  if (bytes <= 100) return ['', path];
  for (let i = path.indexOf('/'); i > 0; i = path.indexOf('/', i + 1)) {
    const prefix = path.slice(0, i), name = path.slice(i + 1);
    if (new TextEncoder().encode(prefix).length <= 155 && new TextEncoder().encode(name).length <= 100) return [prefix, name];
  }
  throw new Error(`archive/tar: path too long for a ustar header: ${path}`);
}
export async function resourceArchive(files: Record<string, string>): Promise<Blob> {
  const encoder = new TextEncoder();
  const chunks: BlobPart[] = [];
  for (const [name, body] of Object.entries(files)) {
    const data = encoder.encode(body);
    const header = new Uint8Array(512);
    const write = (offset: number, value: string) => header.set(encoder.encode(value), offset);
    const [prefix, short] = ustarPath(name);
    write(0, short); write(345, prefix); write(100, '0000644\0'); write(108, '0000000\0'); write(116, '0000000\0');
    write(124, data.length.toString(8).padStart(11, '0') + '\0'); write(136, '00000000000\0');
    write(148, '        '); write(156, '0'); write(257, 'ustar\0'); write(263, '00');
    write(148, header.reduce((a, b) => a + b, 0).toString(8).padStart(6, '0') + '\0 ');
    chunks.push(header, data, new Uint8Array((512 - data.length % 512) % 512));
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
  for (let offset = 0; offset + 512 <= bytes.length;) {
    const header = bytes.subarray(offset, offset + 512);
    if (header.every((b) => b === 0)) return files;
    if (decoder.decode(header.subarray(257, 262)) !== 'ustar') throw new Error('archive/tar: invalid tar header');
    const field = (start: number, length: number) => decoder.decode(header.subarray(start, start + length)).replace(/\0.*$/s, '').trim();
    const size = Number.parseInt(field(124, 12), 8);
    if (!Number.isFinite(size) || offset + 512 + size > bytes.length) throw new Error('archive/tar: invalid tar header');
    const prefix = field(345, 155);
    files[prefix ? `${prefix}/${field(0, 100)}` : field(0, 100)] = decoder.decode(bytes.subarray(offset + 512, offset + 512 + size));
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  throw new Error('unexpected EOF');
}
