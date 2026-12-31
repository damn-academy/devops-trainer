// The logic of the hash cabinet (hashcab.ts), kept apart from the DOM so that
// tests/csintro-m11-models.test.ts can check it: the three hash functions of
// the model, a chained table with an optional growth at a load-factor
// threshold, and the count of key comparisons in a lookup.

export type HashFn = 'good' | 'first' | 'const';

/** The same polynomial hash as the lesson's code task: h = (h·31 + code) mod size. */
export function hashOf(fn: HashFn, key: string, size: number): number {
  if (fn === 'const') return 0;
  if (fn === 'first') return key.charCodeAt(0) % size;
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) % size;
  return h;
}

export interface Table {
  fn: HashFn;
  slots: string[][];
  count: number;
  /** Grow (double the slots) when count / slots would exceed this; 0 = never. */
  grow: number;
  grown: number;
}

export function makeTable(size: number, fn: HashFn, grow = 0): Table {
  return { fn, slots: Array.from({ length: size }, () => []), count: 0, grow, grown: 0 };
}

export const loadFactor = (t: Table) => t.count / t.slots.length;

/** Puts a key; returns whether the table grew. */
export function put(t: Table, key: string): { slot: number; grew: boolean; fresh: boolean } {
  const slot = hashOf(t.fn, key, t.slots.length);
  if (t.slots[slot].includes(key)) return { slot, grew: false, fresh: false };
  t.slots[slot].push(key);
  t.count++;
  if (t.grow > 0 && loadFactor(t) > t.grow) {
    const keys = t.slots.flat();
    t.slots = Array.from({ length: t.slots.length * 2 }, () => []);
    for (const k of keys) t.slots[hashOf(t.fn, k, t.slots.length)].push(k);
    t.grown++;
    return { slot: hashOf(t.fn, key, t.slots.length), grew: true, fresh: true };
  }
  return { slot, grew: false, fresh: true };
}

/** A lookup: the slot, the keys compared in order and whether the key was found. */
export function find(t: Table, key: string): { slot: number; compared: string[]; found: boolean } {
  const slot = hashOf(t.fn, key, t.slots.length);
  const compared: string[] = [];
  for (const k of t.slots[slot]) {
    compared.push(k);
    if (k === key) return { slot, compared, found: true };
  }
  return { slot, compared, found: false };
}

/** Average comparisons over a successful lookup of every key. */
export function avgProbes(t: Table): number {
  if (!t.count) return 0;
  let s = 0;
  for (const chain of t.slots) chain.forEach((_k, i) => (s += i + 1));
  return s / t.count;
}

/** The article codes the cabinet hands out, in order: four first letters only, like a real warehouse's departments. */
export function articleCodes(n: number): string[] {
  const out: string[] = [];
  let x = 7;
  for (let i = 0; i < n; i++) {
    x = (x * 1103515245 + 12345) % 2147483648;
    const letter = 'KLMN'[x % 4];
    out.push(`${letter}-${String(1000 + ((x >> 8) % 9000)).padStart(4, '0')}`);
  }
  return [...new Set(out)];
}
