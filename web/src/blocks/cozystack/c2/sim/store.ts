// The saved state of a simulator lab: the model's state and the goals already
// reached, under `dt.c2sim.<lab id>` in localStorage. Every access is
// guarded: without storage (private mode, Node tests) the lab works in memory.

const KEY = (lab: string) => `dt.c2sim.${lab}`;

export interface Saved<S> {
  v: 1;
  state: S;
  done: [string, number][];
}

export function load<S>(lab: string): Saved<S> | null {
  try {
    const raw = globalThis.localStorage?.getItem(KEY(lab));
    if (!raw) return null;
    const s = JSON.parse(raw) as Saved<S>;
    return s && s.v === 1 && s.state ? s : null;
  } catch {
    return null;
  }
}

export function save<S>(lab: string, state: S, done: Map<string, number>): void {
  try {
    const s: Saved<S> = { v: 1, state, done: [...done] };
    globalThis.localStorage?.setItem(KEY(lab), JSON.stringify(s));
  } catch {
    /* storage full or unavailable: the lab goes on in memory */
  }
}

export function forget(lab: string): void {
  try {
    globalThis.localStorage?.removeItem(KEY(lab));
  } catch {
    /* nothing to forget */
  }
}
