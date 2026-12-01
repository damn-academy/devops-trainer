// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { bindClipboard } from '../src/engine/terminal/widget';

function fakeTerm(selection: string) {
  let handler: (ev: KeyboardEvent) => boolean = () => true;
  const term = {
    getSelection: () => selection,
    hasSelection: () => selection !== '',
    clearSelection: vi.fn(),
    attachCustomKeyEventHandler: (fn: typeof handler) => { handler = fn; },
  };
  return { term, key: (init: KeyboardEventInit) => handler(new KeyboardEvent('keydown', init)) };
}

it('copies the selection with Ctrl+C, Ctrl+Shift+C and Ctrl+Insert, and leaves Ctrl+C to the shell without one', async () => {
  const writeText = vi.fn(async () => {});
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  const sel = fakeTerm('6d1f-uuid');
  bindClipboard(sel.term as never);
  expect(sel.key({ key: 'c', ctrlKey: true })).toBe(false);
  expect(sel.key({ key: 'C', ctrlKey: true, shiftKey: true })).toBe(false);
  expect(sel.key({ key: 'Insert', ctrlKey: true })).toBe(false);
  expect(writeText).toHaveBeenCalledTimes(3);
  expect(writeText).toHaveBeenCalledWith('6d1f-uuid');
  const none = fakeTerm('');
  bindClipboard(none.term as never);
  expect(none.key({ key: 'c', ctrlKey: true })).toBe(true);
  expect(none.key({ key: 'a', ctrlKey: true })).toBe(true);
});

it('leaves the paste keys to the browser, and plain Ctrl+V only in the course shell', () => {
  const real = fakeTerm('');
  bindClipboard(real.term as never);
  expect(real.key({ key: 'V', ctrlKey: true, shiftKey: true })).toBe(false);
  expect(real.key({ key: 'Insert', shiftKey: true })).toBe(false);
  expect(real.key({ key: 'v', ctrlKey: true })).toBe(true);
  const sim = fakeTerm('');
  bindClipboard(sim.term as never, { ctrlV: true });
  expect(sim.key({ key: 'v', ctrlKey: true })).toBe(false);
});
