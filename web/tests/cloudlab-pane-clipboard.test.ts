// @vitest-environment jsdom
// The terminal of the cloud lab (the workshop «Kubernetes in 90 minutes») copies its selection with
// Ctrl+Shift+C, Ctrl+Insert and Ctrl+C over a selection. xterm keeps only the last key handler
// attached, and the pane attached its own after bindClipboard, so copying was lost and Ctrl+Shift+C
// opened the developer tools in Chromium (learner report of 29.12.2026).
import { expect, it, vi } from 'vitest';

let handler: (ev: KeyboardEvent) => boolean = () => true;
let onData: (d: string) => void = () => {};
let selection = '';
vi.mock('../src/engine/terminal/widget', async (orig) => ({
  ...(await orig<typeof import('../src/engine/terminal/widget')>()),
  loadXterm: async () => ({
    FitAddon: class { fit() {} },
    Terminal: class {
      cols = 80; rows = 24; options = {};
      loadAddon() {} open() {} write() {} clear() {} focus() {} dispose() {}
      getSelection() { return selection; }
      hasSelection() { return selection !== ''; }
      clearSelection() { selection = ''; }
      attachCustomKeyEventHandler(fn: typeof handler) { handler = fn; }
      onData(fn: (d: string) => void) { onData = fn; }
    },
  }),
}));

const { Pane } = await import('../src/engine/cloudlab/panes');

const key = (init: KeyboardEventInit) => {
  const ev = new KeyboardEvent('keydown', { cancelable: true, ...init });
  return { result: handler(ev), prevented: ev.defaultPrevented };
};

it('copies a pod name from the workshop terminal and keeps Ctrl+C for the shell without a selection', async () => {
  const writeText = vi.fn(async () => {});
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  const shell = { history: [] as string[], complete: () => [], run: async () => 0, cancelLine: () => {} };
  const pane = new Pane({ title: 't', shell, prompt: () => '$ ', fontSize: 13 });
  document.body.append(pane.el);
  await vi.waitFor(() => expect(typeof onData).toBe('function'));
  await new Promise((r) => setTimeout(r, 0));

  selection = 'web-7d9f8c6b5-x2k4q';
  expect(key({ key: 'C', ctrlKey: true, shiftKey: true })).toEqual({ result: false, prevented: true });
  expect(writeText).toHaveBeenLastCalledWith('web-7d9f8c6b5-x2k4q');
  selection = 'web-7d9f8c6b5-x2k4q';
  expect(key({ key: 'Insert', ctrlKey: true })).toEqual({ result: false, prevented: true });
  selection = 'web-7d9f8c6b5-x2k4q';
  expect(key({ key: 'c', ctrlKey: true }).result).toBe(false);
  expect(writeText).toHaveBeenCalledTimes(3);
  await new Promise((r) => setTimeout(r, 0));
  expect(selection).toBe('');
  // No selection: Ctrl+C goes to the shell as an interrupt, and the pane's own keys still work.
  expect(key({ key: 'c', ctrlKey: true }).result).toBe(true);
  expect(key({ key: 'a' }).result).toBe(true);
  // The browser's paste event brings Ctrl+V and Ctrl+Shift+V in.
  expect(key({ key: 'V', ctrlKey: true, shiftKey: true }).result).toBe(false);
  expect(key({ key: 'v', ctrlKey: true }).result).toBe(false);
});
