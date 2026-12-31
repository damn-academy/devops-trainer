// The logging object of Flat-Folder (note.js), replaced by no-ops: the engine
// reports its own errors. See ./LICENSE.txt for the Flat-Folder notice.
const noop = (..._args: unknown[]): void => {};
export const NOTE = { show: false, log: noop, time: noop, lap: noop, count: noop, annotate: noop, start: noop, start_check: noop, check: noop };
