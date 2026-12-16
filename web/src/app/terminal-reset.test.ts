// @vitest-environment jsdom
// "Reset machine" keeps the ticks of done tasks but undoes their effect on the
// machine (learner report of 15.12.2026 on methodology.batch): the lab says so
// and every done task keeps the way to redo it.
import { expect, it, vi } from 'vitest';
import type { SimMachine } from '../engine/terminal/shell';
const terminals = vi.hoisted(() => [] as { machine: SimMachine; onCommand(): void }[]);
vi.mock('../engine/terminal/widget', () => ({ mountTerminal: async (_: HTMLElement, options: typeof terminals[number]) => {
  terminals.push(options); return { dispose() {}, type() {}, reset() {}, focus() {} };
} }));
import { mountLab } from './terminal-section';
import { MemoryBackend, store } from '../core/store';
import { bi, setLang } from '../core/i18n';

it('after a reset a done task shows how to do it again, and the lab says why', async () => {
  await store.init(new MemoryBackend()); setLang('ru');
  vi.stubGlobal('confirm', () => true);
  const root = document.createElement('div');
  document.body.append(root);
  const mounted = mountLab(root, { key: 'reset-redo', setup: {}, level: 'beginner', index: 0, count: 1, tasks: [
    { id: 'first', prompt: bi('Создайте файл.', 'Create a file.'), check: { when: (f) => !!f.files?.['/tmp/a']?.exists }, chips: 'touch /tmp/a', hints: { H1: bi('Файл создаёт touch.', 'touch creates a file.'), H3: bi('Наберите `touch /tmp/a`.', 'Type `touch /tmp/a`.') } },
    { id: 'second', prompt: bi('Создайте второй файл рядом с первым.', 'Create a second file next to the first.'), check: { when: () => false } },
  ] });
  try {
    await vi.waitFor(() => expect(terminals.length).toBe(1));
    await terminals[0].machine.exec('touch /tmp/a'); terminals[0].onCommand();
    await vi.waitFor(() => expect(root.querySelector('.goal.done[data-task="first"]')).not.toBeNull());
    const redo = () => root.querySelector<HTMLDetailsElement>('.goal.done[data-task="first"] .goal-redo');
    expect(redo()?.textContent).toContain('touch /tmp/a');
    expect(redo()?.open).toBe(false);
    expect(root.querySelector<HTMLElement>('.lab-reset-note')!.hidden).toBe(true);
    const reset = [...root.querySelectorAll('button')].find((b) => b.textContent?.includes('Сбросить машину'))!;
    reset.click();
    await vi.waitFor(() => expect(root.querySelector<HTMLElement>('.lab-reset-note')!.hidden).toBe(false));
    expect(root.querySelector('.lab-reset-note')!.textContent).toContain('остаются засчитанными');
    expect(redo()?.open).toBe(true);
    expect(redo()?.textContent).toContain('Наберите');
    expect((await terminals[0].machine.facts()).files?.['/tmp/a']?.exists ?? false).toBe(false);
  } finally { mounted.dispose(); vi.unstubAllGlobals(); }
});
