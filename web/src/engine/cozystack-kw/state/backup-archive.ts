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
