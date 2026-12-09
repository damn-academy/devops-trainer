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

export function removeDispute(id: string): void {
  write(read().filter((d) => d.id !== id));
}

/** The file a learner sends to the course authors. */
export function exportDisputes(): string {
  return JSON.stringify({ format: 'refcompare-disputes/1', disputes: read() }, null, 2);
}
