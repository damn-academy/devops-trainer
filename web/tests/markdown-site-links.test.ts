// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { renderInline } from '../src/core/markdown';

describe('inline site links', () => {
  it('renders /<lang>/<path> links as anchors, not raw markdown', () => {
    const host = document.createElement('p');
    host.append(...renderInline('see the [lesson on reconcile](/ru/lesson/k8s-1.reconcile) now', { lang: 'ru' }));
    const a = host.querySelector('a');
    expect(a?.getAttribute('href')).toBe('/ru/lesson/k8s-1.reconcile');
    expect(a?.textContent).toBe('lesson on reconcile');
    expect(host.textContent).not.toContain('](');
  });
});
