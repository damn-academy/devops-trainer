// Learners' progress lives in their browsers, so an upgrade of a self-hosted
// copy (helm upgrade of deploy/damn-academy) must read what the previous
// release wrote. This test pins the storage contract: the progress
// database, the export format, the other browser stores and the
// localStorage keys, and replays a progress file written by the first platform release.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DB, DB_VERSION, EXPORT_FORMAT, MemoryBackend, Store } from '../src/core/store';
import fixture from './fixtures/progress-0.1.0.json';

const SRC = join(__dirname, '..', 'src');
function sources(dir = SRC): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return sources(p);
    return /\.ts$/.test(name) && !/\.test\.ts$/.test(name) ? [p] : [];
  });
}
const code = sources().map((f) => readFileSync(f, 'utf8')).join('\n');

describe('storage compatibility between releases', () => {
  it('keeps the progress database and its export format', () => {
    // Changing these needs an upgrade step that carries 'events' and 'kv' over, and a test of it.
    expect(DB).toBe('devops-trainer');
    expect(DB_VERSION).toBe(1);
    expect(EXPORT_FORMAT).toBe('devops-trainer/progress@1');
  });

  it('keeps the other browser databases', () => {
    for (const db of ["openDB('dt-feedback', 1", "openDB('dt-feedback-threads', 1", "openDB('dt-git', 1", "openDB('dt-ai', 1"]) expect(code, db).toContain(db);
  });

  it('keeps the localStorage keys learners already have', () => {
    const keys = ["'dt.lang'", "'dt.theme'", "'dt.weeklyHours'", "'dt.serverlab.token'", "'dt.scithink.calibration.v1'", '`dt.draft.', '`dt.trainers.', '`dt.deptsim.', '`dt.real.'];
    for (const k of keys) expect(code, k).toContain(k);
  });

  it('replays a progress file written by the first platform release', async () => {
    const s = new Store();
    await s.init(new MemoryBackend());
    const { added } = await s.importJSON(JSON.stringify({ format: fixture.format, exportedAt: fixture.exportedAt, events: fixture.events }));
    expect(added).toBe(fixture.events.length);
    const done = Object.entries(s.state.lessons).filter(([, l]) => l.status === 'done').map(([id]) => id).sort();
    expect(done).toEqual(fixture.expected.done);
    for (const task of fixture.expected.tasks) expect(s.state.tasks[task], task).toBeDefined();
    expect(s.state.levels).toMatchObject(fixture.expected.levels);
  });
});
