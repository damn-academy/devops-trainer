// Keep asynchronous database writes, archive updates and platform checkpoints
// in one order. Callers must not acquire this queue recursively; physical dump
// internals do not acquire it because the enclosing operation already holds it.
let tail: Promise<unknown> = Promise.resolve();
let holder: { since: number; stack: string } | undefined;
function exclusive<T>(run: () => Promise<T>): Promise<T> {
  // Where the queued operation came from, for barrierHolder(): a holder that
  // never finishes stops every later database write and checkpoint.
  const stack = new Error().stack?.split('\n').slice(2, 9).join('\n') ?? '';
  const enter = () => { holder = { since: Date.now(), stack }; return run(); };
  const result = tail.then(enter, enter);
  tail = result.then(() => { holder = undefined; }, () => { holder = undefined; });
  return result;
}
export const withStateMutation = exclusive;
export const withStateSnapshot = exclusive;
/** The operation holding the barrier now, how long it has held it, and where it was queued (diagnostics). */
export function barrierHolder(): { heldMs: number; stack: string } | undefined {
  return holder && { heldMs: Date.now() - holder.since, stack: holder.stack };
}
