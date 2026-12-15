// Keep asynchronous database writes, archive updates and platform checkpoints
// in one order. Callers must not acquire this queue recursively; physical dump
// internals do not acquire it because the enclosing operation already holds it.
let tail: Promise<unknown> = Promise.resolve();
function exclusive<T>(run: () => Promise<T>): Promise<T> {
  const result = tail.then(run, run);
  tail = result.then(() => undefined, () => undefined);
  return result;
}
export const withStateMutation = exclusive;
export const withStateSnapshot = exclusive;
