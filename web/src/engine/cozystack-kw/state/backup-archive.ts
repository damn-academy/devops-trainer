// A small ustar writer for Velero's resource archive. Payloads are actual gzip
// tar archives, not JSON files with a .tar.gz suffix. No large archive library.
export async function resourceArchive(files: Record<string, string>): Promise<Blob> {
  const encoder = new TextEncoder();
  const chunks: BlobPart[] = [];
  for (const [name, body] of Object.entries(files)) {
    const data = encoder.encode(body);
    const header = new Uint8Array(512);
    const write = (offset: number, value: string) => header.set(encoder.encode(value), offset);
    write(0, name.slice(0, 99)); write(100, '0000644\0'); write(108, '0000000\0'); write(116, '0000000\0');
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
    files[field(0, 100)] = decoder.decode(bytes.subarray(offset + 512, offset + 512 + size));
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  throw new Error('unexpected EOF');
}
