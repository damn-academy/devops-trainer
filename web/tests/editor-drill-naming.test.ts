// @vitest-environment jsdom
// The drill widget's name follows the input: the shortcut trainer at a
// keyboard, the command walkthrough on a touch screen (media query or first touch).
import { afterEach, describe, expect, it, vi } from 'vitest';

const media = (coarse: boolean) => (q: string) => ({ matches: q.includes('coarse') ? coarse : q.includes('hover: none') ? coarse : false, media: q, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList;

afterEach(() => vi.resetModules());

describe('drill naming', () => {
  it('is the keyboard shortcut trainer with a fine pointer', async () => {
    window.matchMedia = media(false);
    const n = await import('../src/engine/editor-drill/naming');
    expect(n.touchOnly()).toBe(false);
    expect(n.drillName().ru).toBe('Тренажёр сочетаний клавиш Vim и Emacs');
    expect(n.drillName().en).toBe('Vim and Emacs keyboard shortcut trainer');
  });

  it('is the command walkthrough with a coarse pointer and no hover', async () => {
    window.matchMedia = media(true);
    const n = await import('../src/engine/editor-drill/naming');
    expect(n.drillName().ru).toBe('Разбор команд Vim и Emacs');
    expect(n.drillName().en).toBe('Vim and Emacs command walkthrough');
  });

  it('switches on the first touch input', async () => {
    window.matchMedia = media(false);
    const n = await import('../src/engine/editor-drill/naming');
    const seen = vi.fn();
    n.onTouchInput(seen);
    const ev = new Event('pointerdown') as Event & { pointerType: string };
    Object.defineProperty(ev, 'pointerType', { value: 'touch' });
    window.dispatchEvent(ev);
    expect(seen).toHaveBeenCalledOnce();
    expect(n.touchOnly()).toBe(true);
  });
});
