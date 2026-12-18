// Work a page must finish before the app itself reloads it (an update of the
// offline course applied between lessons): a lab platform saves its state
// here, because a reload started by the app gives no time to async work.
// pagehide cannot wait for it; a reload the app starts can.

const hooks = new Set<() => Promise<unknown>>();

/** Registers work to finish before an app-started reload; returns its removal. */
export function onBeforeReload(fn: () => Promise<unknown>): () => void {
  hooks.add(fn);
  return () => { hooks.delete(fn); };
}

/** Runs every hook and waits for them, but never longer than `timeoutMs`. */
export async function beforeReload(timeoutMs = 15_000): Promise<void> {
  const all = Promise.allSettled([...hooks].map((fn) => fn()));
  await Promise.race([all, new Promise((r) => setTimeout(r, timeoutMs))]);
}
