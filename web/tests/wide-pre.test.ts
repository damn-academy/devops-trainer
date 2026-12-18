// @vitest-environment jsdom
// Wide code output scrolls inside its block and shows it: a block whose text
// goes on beyond an edge is marked with that edge (core/wide-pre.ts), and the
// stylesheet fades the block out there (base.css). Persona report
// reviews/C1/15-olga: on a phone the rights matrix hid its columns behind the
// right edge with nothing to say they were there.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { installWidePre, markWidePre } from '../src/core/wide-pre';

const pre = (scrollWidth: number, clientWidth: number, scrollLeft = 0) => {
  const el = document.createElement('pre');
  Object.defineProperty(el, 'scrollWidth', { configurable: true, get: () => scrollWidth });
  Object.defineProperty(el, 'clientWidth', { configurable: true, get: () => clientWidth });
  el.scrollLeft = scrollLeft;
  Object.defineProperty(el, 'scrollLeft', { configurable: true, writable: true, value: scrollLeft });
  return el;
};

describe('wide code blocks', () => {
  it('marks the sides that hide text and clears the mark when nothing is hidden', () => {
    const wide = pre(900, 358);
    markWidePre(wide);
    expect(wide.getAttribute('data-wide')).toBe('right');
    wide.scrollLeft = 200;
    markWidePre(wide);
    expect(wide.getAttribute('data-wide')).toBe('left right');
    wide.scrollLeft = 542;
    markWidePre(wide);
    expect(wide.getAttribute('data-wide')).toBe('left');
    const narrow = pre(300, 358);
    markWidePre(narrow);
    expect(narrow.hasAttribute('data-wide')).toBe(false);
  });

  it('keeps the fade off the text while the scroll stays within the padding, and no wider than the scroll', () => {
    const wide = pre(900, 358);
    document.body.append(wide);
    wide.style.paddingLeft = '14px';
    wide.style.paddingRight = '14px';
    wide.scrollLeft = 10;
    markWidePre(wide);
    expect(wide.getAttribute('data-wide')).toBe('right');
    wide.scrollLeft = 30;
    markWidePre(wide);
    expect(wide.getAttribute('data-wide')).toBe('left right');
    expect(wide.style.getPropertyValue('--fade-left')).toBe('16px');
    expect(readFileSync(resolve(__dirname, '../src/styles/base.css'), 'utf8')).toMatch(/#000 var\(--fade-left, 3rem\)/);
  });

  it('follows the scroll of any block on the page', () => {
    const root = document.createElement('div');
    document.body.append(root);
    const stop = installWidePre(root);
    const wide = pre(900, 358);
    root.append(wide);
    wide.scrollLeft = 542;
    wide.dispatchEvent(new Event('scroll'));
    expect(wide.getAttribute('data-wide')).toBe('left');
    stop();
    root.remove();
  });

  it('fades every marked side in the stylesheet', () => {
    const css = readFileSync(resolve(__dirname, '../src/styles/base.css'), 'utf8');
    for (const side of ['right', 'left', 'left right']) expect(css).toMatch(new RegExp(`pre\\[data-wide="${side}"\\] \\{[^}]*mask-image`));
    expect(css).toMatch(/pre \{ overflow-x: auto; \}/);
  });

  it('is installed for the whole site', () => {
    expect(readFileSync(resolve(__dirname, '../src/main.ts'), 'utf8')).toMatch(/installWidePre\(\)/);
  });
});
