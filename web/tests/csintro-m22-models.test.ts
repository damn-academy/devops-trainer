// Module 22 of csintro: SHA-256 of the model «Лавина» against node's crypto
// and its avalanche (about half the bits flip), the weak sum hash and its
// collision, the numbers of the model «Смешивание красок», the Caesar
// ciphertexts of the tasks, RSA keys, and every SQL task on a real
// PGlite: the reference passes, the starter and the typical wrong queries
// are rejected, in both languages of the library.
import { createHash } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { bitDiff, caesar, crackShift, CYRILLIC, LATIN, modPow, rsaKeys, sha256, sumHash } from '../src/blocks/csintro/m22/core';
import { avalancheRun } from '../src/blocks/csintro/m22/models/avalanche';
import { paintRun } from '../src/blocks/csintro/m22/models/paint';
import { compareRows, librarySql, ordered, type Rows } from '../src/blocks/csintro/m22/sql-core';
import { CIPHERS, CRACK_SHIFTS, SQL_TASKS, TEXTS } from '../src/blocks/csintro/m22/tasks';

describe('csintro m22 models', () => {
  it('sha256 matches node crypto, and one-letter changes flip about half the bits', () => {
    const words = ['', 'abc', 'мельник1', 'Брегенц-на-Лете', 'x'.repeat(200), 'lethe2026'];
    for (const w of words) expect(sha256(w)).toBe(createHash('sha256').update(w, 'utf8').digest('hex'));
    let total = 0, n = 0;
    for (let i = 0; i < 300; i++) {
      const a = `reader${i}`, b = `reader${i + 1}`;
      total += bitDiff(sha256(a), sha256(b));
      n++;
    }
    const avg = total / n;
    expect(avg).toBeGreaterThan(120);
    expect(avg).toBeLessThan(136);
  });

  it('the avalanche model: SHA-256 flips about half, the sum hash a few and collides on a swap', () => {
    for (const word of ['miller', 'lethe']) {
      const f = avalancheRun({ word }, new Set());
      expect(f[f.length - 1].id).toBe('done');
      for (const x of f[f.length - 1].state.flips.ru.concat(f[f.length - 1].state.flips.en)) { expect(x).toBeGreaterThan(90); expect(x).toBeLessThan(166); }
      const w = avalancheRun({ word }, new Set(['sum']));
      const last = w[w.length - 1];
      expect(last.id).toBe('swap');
      expect(last.stop).toBeTruthy();
      expect(last.state.flips.en[0]).toBeLessThanOrEqual(4);
    }
    expect(sumHash('ab')).toBe(sumHash('ba'));
  });

  it('the paint model: both sides share a number, and Eva in the middle splits it', () => {
    const f = paintRun({ secrets: 's1' }, new Set());
    const done = f[f.length - 1].state;
    expect(done.anna[1].n).toBe(2);
    expect(done.bruno[1].n).toBe(2);
    expect(modPow(5, 6, 23)).toBe(8);
    expect(modPow(5, 15, 23)).toBe(19);
    const m = paintRun({ secrets: 's1' }, new Set(['mitm']));
    const st = m[m.length - 1].state;
    expect(st.anna[1].n).not.toBe(st.bruno[1].n);
    expect(m[m.length - 1].stop).toBeTruthy();
    const g = paintRun({ secrets: 's2' }, new Set());
    expect(g[g.length - 1].state.anna[1].n).toBe(g[g.length - 1].state.bruno[1].n);
  });

  it('the ciphertexts of the tasks are the texts under their shifts, and frequency analysis finds the shifts', () => {
    for (const lang of ['ru', 'en'] as const) {
      TEXTS[lang].forEach((txt, i) => {
        expect(caesar(txt, CRACK_SHIFTS[lang][i], lang === 'ru' ? CYRILLIC : LATIN)).toBe(CIPHERS[lang][i]);
        expect(crackShift(CIPHERS[lang][i], lang === 'ru' ? CYRILLIC : LATIN, lang === 'ru' ? 'о' : 'e')).toBe(CRACK_SHIFTS[lang][i]);
      });
    }
  });

  it('RSA keys decrypt what the public key encrypted', () => {
    const k = rsaKeys(61, 53, 17);
    expect(k).toEqual({ n: 3233, e: 17, d: 2753 });
    for (const m of [0, 1, 42, 1871, 3232]) expect(modPow(modPow(m, k.e, k.n), k.d, k.n)).toBe(m);
  });

  it('compareRows: multiset without ORDER BY, order with it, column count first', () => {
    const want: Rows = { columns: ['a', 'b'], rows: [[1, 'x'], [2, 'y']] };
    expect(compareRows({ columns: ['p', 'q'], rows: [[2, 'y'], [1, 'x']] }, want, false)).toBeNull();
    expect(compareRows({ columns: ['p', 'q'], rows: [[2, 'y'], [1, 'x']] }, want, true)?.en).toContain('order');
    expect(compareRows({ columns: ['p'], rows: [[1], [2]] }, want, false)?.en).toContain('column');
    expect(ordered('select 1 order by 1')).toBe(true);
  });

  it('every SQL task: the reference passes, the starter and the wrong queries fail, in both languages', async () => {
    for (const lang of ['ru', 'en'] as const) {
      const db = await PGlite.create();
      await db.exec(librarySql(lang));
      const run = async (q: string): Promise<Rows> => { const r = await db.query<Record<string, unknown>>(q); return { columns: r.fields.map((f) => f.name), rows: r.rows.map((row) => r.fields.map((f) => row[f.name])) }; };
      for (const t of SQL_TASKS) {
        const want = await run(t.ref);
        expect(want.rows.length, t.id).toBeGreaterThan(0);
        expect(compareRows(await run(t.ref), want, ordered(t.ref)), t.id).toBeNull();
        expect(compareRows(await run(t.starter), want, ordered(t.ref)), `${t.id} starter`).not.toBeNull();
        for (const f of t.fail ?? []) expect(compareRows(await run(f), want, ordered(t.ref)), `${t.id} ${f}`).not.toBeNull();
      }
      await db.close();
    }
  }, 120000);
});
