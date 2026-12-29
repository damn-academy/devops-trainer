// The lab terminal keeps keys typed while a command runs, as a terminal's
// input buffer does, and replays them at the next prompt; Ctrl+C flushes them
// and tells the shell to drop a half-typed psql query (final pass, 18.12.2026).
import { describe, expect, it, vi } from 'vitest';

let onData: (d: string) => void = () => {};
vi.mock('../src/core/dom', () => ({
  h: () => ({ classList: { add() {}, remove() {} }, addEventListener() {}, hidden: true }),
}));
vi.mock('../src/engine/terminal/widget', () => ({
  readTheme: () => ({}),
  bindClipboard: () => {},
  clipboardKeys: () => () => undefined,
  loadXterm: async () => ({
    FitAddon: class { fit() {} },
    Terminal: class {
      cols = 80; rows = 24; options = {};
      loadAddon() {} open() {} write() {} clear() {} focus() {} dispose() {}
      attachCustomKeyEventHandler() {}
      onData(fn: (d: string) => void) { onData = fn; }
    },
  }),
}));

const { Pane } = await import('../src/engine/cloudlab/panes');

describe('lab terminal pane', () => {
  it('runs keys typed while a command runs once it ends, and drops them on Ctrl+C', async () => {
    const ran: string[] = [];
    let finish: () => void = () => {};
    let cancelled = 0;
    const shell = {
      history: [] as string[],
      complete: () => [],
      run: (line: string) => { ran.push(line); return new Promise<number>((r) => { finish = () => r(0); }); },
      cancelLine: () => { cancelled++; },
    };
    const pane = new Pane({ title: 't', shell, prompt: () => '$ ', fontSize: 13 });
    await vi.waitFor(() => expect(typeof onData).toBe('function'));
    await new Promise((r) => setTimeout(r, 0));
    for (const k of 'psql\r') onData(k);
    expect(ran).toEqual(['psql']);
    for (const k of 'BEGIN;\rx') onData(k);
    finish();
    await vi.waitFor(() => expect(ran).toEqual(['psql', 'BEGIN;']));
    finish();
    await new Promise((r) => setTimeout(r, 0));
    // The x after the Enter waits on the prompt, not run.
    expect(ran).toEqual(['psql', 'BEGIN;']);
    onData('\r');
    expect(ran.at(-1)).toBe('x');
    for (const k of 'lost') onData(k);
    onData('\x03');
    finish();
    await new Promise((r) => setTimeout(r, 0));
    onData('\r');
    expect(ran.at(-1)).toBe('');
    finish();
    await new Promise((r) => setTimeout(r, 0));
    onData('\x03');
    expect(cancelled).toBe(1);
    pane.dispose();
  });
});
