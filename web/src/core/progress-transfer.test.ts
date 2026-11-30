// Transfer links: format 2 rebuilds the same progress from a much shorter
// link, old links still open, and a short code needs only the key in the link.
import { beforeEach, expect, it } from 'vitest';
import { replay } from './progress';
import { learner, NOW } from './progress-transfer.fixture';
import { MemoryBackend, store } from './store';
import type { StoreEvent } from './types';
import { compactProgress, decodeLink, encodeLink, encodeTransfer, essentialEvents, expandProgress, isShortCode, LONG_LINK, packProgress, seal, unpackProgress, unseal } from './progress-transfer';

const BASE = 'https://damn.academy/#/p/';


/** Progress with times to the minute, as a link carries them. */
const strip = (p: ReturnType<typeof replay>) => JSON.parse(JSON.stringify({ ...p, meta: undefined, docTrail: p.docTrail.slice(-50), lessons: Object.fromEntries(Object.entries(p.lessons).map(([id, l]) => [id, { ...l, openedAt: undefined }])) }), (_, v) => (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) ? v.slice(0, 16) : v));

beforeEach(async () => { await store.init(new MemoryBackend()); await store.reset(); });

it('rebuilds the same progress from format 2', async () => {
  const json = learner(40);
  const original = JSON.parse(json).events as StoreEvent[];
  const restored = JSON.parse(await unpackProgress(await packProgress(json, NOW), NOW)).events as StoreEvent[];
  expect(restored.length).toBeLessThan(original.length);
  expect(restored).toHaveLength(essentialEvents(original).length);
  expect(strip(replay(restored))).toEqual(strip(replay([...original].sort((a, b) => (a.t < b.t ? -1 : 1)))));
});

it('does not double-count a link imported next to the original file', async () => {
  const json = learner(12);
  const link = await decodeLink(await encodeLink(json, NOW), NOW);
  await store.importJSON(link);
  const once = store.log.length;
  expect((await store.importJSON(link)).added).toBe(0);
  await store.importJSON(json);
  expect(store.log.length).toBeGreaterThan(once);
  const original = replay(JSON.parse(json).events);
  expect(strip(store.state)).toEqual(strip(original));
});

it('keeps followed feedback threads with a short preview', async () => {
  const restored = JSON.parse(expandProgress(compactProgress(learner(20), NOW), NOW));
  expect(restored.feedback).toEqual([{ id: 'report-1234abcd', token: 'a'.repeat(64), type: 'report', message: expect.any(String), context: {} }]);
  expect(restored.feedback[0].message.length).toBe(120);
});

it('rejects expired, tampered and foreign links and still reads format 1', async () => {
  const json = learner(3);
  const payload = await encodeLink(json, NOW);
  await expect(decodeLink(payload, NOW + 8 * 86_400_000)).rejects.toThrow();
  await expect(decodeLink(payload.slice(0, -6) + 'AAAAAA', NOW)).rejects.toThrow();
  await expect(decodeLink('invalid!', NOW)).rejects.toThrow();
  const old = await encodeTransfer(json, NOW);
  expect(await decodeLink(old, NOW + 1000)).toBe(json);
});

it('seals the packed progress with a key that only the link carries', async () => {
  const bytes = await packProgress(learner(5), NOW);
  const { blob, key } = await seal(bytes);
  expect(key).toMatch(/^[\w-]{22}$/);
  expect(isShortCode(`abcdefghij.${key}`)).toBe(true);
  expect(await unseal(blob, key)).toEqual(bytes);
  const other = (await seal(bytes)).key;
  await expect(unseal(blob, other)).rejects.toThrow();
});

it('makes a link short enough to send and scan for a beginner', async () => {
  const sizes: Record<string, [number, number]> = {};
  for (const [name, count] of [['beginner', 5], ['mid', 60], ['full', 10_000]] as const) {
    const json = learner(count);
    sizes[name] = [(BASE.replace('/p/', '/settings?transfer=') + (await encodeTransfer(json, NOW))).length, (BASE + (await encodeLink(json, NOW))).length];
  }
  console.log('transfer link lengths [format 1, format 2]:', JSON.stringify(sizes));
  expect(sizes.beginner[1]).toBeLessThan(LONG_LINK);
  for (const [before, after] of Object.values(sizes)) expect(after).toBeLessThan(before / 2);
});
