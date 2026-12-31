// The shared memory between the page and the runner's worker: the Stop flag
// and the line typed into input(). Only with cross-origin isolation (the
// site sends COOP and COEP, deploy/headers.conf): without it the page stops
// a program by terminating the worker, and input() reads lines given in
// advance.

/** Slots of the control array (Int32Array). */
export const CTL = {
  /** 1: the learner pressed Stop. */
  stop: 0,
  /** input(): 0 idle, 1 the program waits, 2 a line is ready, 3 end of input. */
  input: 1,
  /** Length in bytes of the line in the input buffer. */
  len: 2,
} as const;

export const INPUT_BYTES = 64 * 1024;

/** Worker side: blocks until the page gives a line (or the end of input). */
export function readLine(control: Int32Array, buf: Uint8Array): string | null {
  Atomics.store(control, CTL.input, 1);
  while (Atomics.load(control, CTL.input) === 1) Atomics.wait(control, CTL.input, 1, 1000);
  const state = Atomics.load(control, CTL.input);
  Atomics.store(control, CTL.input, 0);
  if (state !== 2) return null;
  const n = Atomics.load(control, CTL.len);
  return new TextDecoder().decode(buf.slice(0, n));
}

/** Page side: hands a line (or null for the end of input) to a waiting program. */
export function writeLine(control: Int32Array, buf: Uint8Array, line: string | null): void {
  if (line === null) Atomics.store(control, CTL.input, 3);
  else {
    const bytes = new TextEncoder().encode(line).slice(0, INPUT_BYTES);
    buf.set(bytes);
    Atomics.store(control, CTL.len, bytes.length);
    Atomics.store(control, CTL.input, 2);
  }
  Atomics.notify(control, CTL.input);
}
