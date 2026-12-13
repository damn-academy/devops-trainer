// The dispute log: a learner who thinks the key is wrong writes why, and the
// entry is kept in this browser for later review. Course authors read the
// exported file and extend the accepted variants of the key; the key grows
// from learners' disputes. Nothing is sent anywhere by this module.

export interface Dispute {
  id: string;
  /** ISO time of the entry. */
  at: string;
  /** Which trainer and exercise: `proof.page:<text id>`, `proof.punct:<text id>`. */
  exercise: string;
  textId: string;
  seed?: number;
  /** The key item or gap the dispute is about; absent for a change the key did not expect. */
  itemId?: string;
  rule?: string;
  /** The text around the place as the learner saw it. */
  shown: string;
  /** What the learner wrote there. */
  learner: string;
  /** What the key expects there. */
  expected?: string;
  /** The learner's argument: "я считаю, что верно…". */
  comment: string;
  /**
   * The place in the attempt the dispute is about, as the trainer names it in
   * its list of misses (`item:e3`, `extra:120`, `gap:g12`, `slot:s4`,
   * `line7`). With `seed` it ties the dispute to one saved attempt, so a
   * later re-score can tell whether the key now accepts the learner's text.
   */
  place?: string;
  /** 'accepted' once a re-score against a grown key found the place right. */
  status?: 'open' | 'accepted';
  /** When the dispute was accepted and how the score of the attempt changed. */
  accepted?: { at: string; before: number; after: number };
}

const KEY = 'dt.disputes.v1';

function read(): Dispute[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function write(list: Dispute[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* Storage is optional: a private window keeps nothing. */
  }
}

export function listDisputes(): Dispute[] {
  return read();
}

export function addDispute(d: Omit<Dispute, 'id' | 'at'>, now = new Date()): Dispute {
  const entry: Dispute = { ...d, id: `d${now.getTime().toString(36)}${Math.floor(Math.random() * 1e4)}`, at: now.toISOString() };
  write([...read(), entry]);
  return entry;
}

/**
 * The open disputes of one attempt whose places are no longer among the
 * misses of a re-score: the key has grown and accepts the learner's text
 * there. `seed` is the attempt's variant seed (absent for trainers without
 * seeds); `failing` are the places the re-score still counts as wrong.
 */
export function acceptedBy(list: readonly Dispute[], exercise: string, seed: number | undefined, failing: ReadonlySet<string>): Dispute[] {
  return list.filter((d) => d.status !== 'accepted' && d.exercise === exercise && d.seed === seed && d.place !== undefined && !failing.has(d.place));
}

/** Mark disputes accepted after a re-score raised the attempt from `before` to `after`. */
export function markAccepted(ids: readonly string[], before: number, after: number, now = new Date()): void {
  if (!ids.length) return;
  const set = new Set(ids);
  write(read().map((d) => (set.has(d.id) ? { ...d, status: 'accepted' as const, accepted: { at: now.toISOString(), before, after } } : d)));
}

export function removeDispute(id: string): void {
  write(read().filter((d) => d.id !== id));
}

/** The file a learner sends to the course authors. */
export function exportDisputes(): string {
  return JSON.stringify({ format: 'refcompare-disputes/1', disputes: read() }, null, 2);
}
