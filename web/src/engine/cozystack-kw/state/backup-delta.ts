// Physical data-directory page deltas for the tab's WAL archive. Keeping
// changed 4 KiB blocks avoids retaining a complete PGlite gzip dump per SQL
// commit. These are tab payloads, not PostgreSQL binary WAL segments.
export async function gzip(bytes: Uint8Array): Promise<Blob> {
  return new Response(new Blob([new Uint8Array(bytes)]).stream().pipeThrough(new CompressionStream('gzip'))).blob();
}
export async function gunzip(blob: Blob): Promise<Uint8Array> {
  // A base backup is stored as the plain tar first and compressed later (takeDatabaseBackup).
  const head = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  if (head[0] !== 0x1f || head[1] !== 0x8b) return new Uint8Array(await blob.arrayBuffer());
  return new Uint8Array(await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
export async function encodeDelta(previous: Uint8Array, current: Uint8Array): Promise<Blob> {
  const blocks: { offset: number; data: Uint8Array }[] = [];
  for (let offset = 0; offset < current.length; offset += 4096) {
    const end = Math.min(current.length, offset + 4096);
    let changed = end > previous.length;
    for (let i = offset; !changed && i < end; i++) changed = previous[i] !== current[i];
    if (changed) blocks.push({ offset, data: current.slice(offset, end) });
  }
  const size = 12 + blocks.reduce((n, b) => n + 8 + b.data.length, 0);
  const payload = new Uint8Array(size);
  payload.set([80, 71, 68, 49]); // PGD1
  const view = new DataView(payload.buffer);
  view.setUint32(4, current.length); view.setUint32(8, blocks.length);
  let cursor = 12;
  for (const block of blocks) {
    view.setUint32(cursor, block.offset); view.setUint32(cursor + 4, block.data.length);
    payload.set(block.data, cursor + 8); cursor += 8 + block.data.length;
  }
  return gzip(payload);
}
export async function applyDelta(previous: Uint8Array, blob: Blob): Promise<Uint8Array> {
  const payload = await gunzip(blob);
  if (payload.length < 12 || payload[0] !== 80 || payload[1] !== 71 || payload[2] !== 68 || payload[3] !== 49) throw new Error('invalid database archive delta');
  const view = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
  const size = view.getUint32(4);
  if (size > 512 * 1024 * 1024) throw new Error('database archive exceeds the tab storage limit');
  const result = new Uint8Array(size);
  result.set(previous.subarray(0, Math.min(previous.length, size)));
  let cursor = 12;
  for (let i = 0; i < view.getUint32(8); i++) {
    if (cursor + 8 > payload.length) throw new Error('truncated database archive delta');
    const offset = view.getUint32(cursor); const length = view.getUint32(cursor + 4);
    if (length > 4096 || offset + length > size || cursor + 8 + length > payload.length) throw new Error('invalid database archive block');
    result.set(payload.subarray(cursor + 8, cursor + 8 + length), offset);
    cursor += 8 + length;
  }
  if (cursor !== payload.length) throw new Error('trailing database archive data');
  return result;
}
