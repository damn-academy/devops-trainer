// Start loading the heavy parts of mathcheck only for an element that is on
// the page. A lesson is built detached and attached right after, so the
// check runs on the next turns of the event loop. Pages built and thrown away
// without being shown (link checks, previews) never start the imports.

const TRIES = 40;
const STEP_MS = 50;

/** Call `fn` once `el` is in the document; give up after about two seconds. Returns a cancel function. */
export function whenAttached(el: Node, fn: () => void): () => void {
  let left = TRIES;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tick = () => {
    if (el.isConnected) return fn();
    if (--left > 0) timer = setTimeout(tick, STEP_MS);
  };
  timer = setTimeout(tick, 0);
  return () => clearTimeout(timer);
}
