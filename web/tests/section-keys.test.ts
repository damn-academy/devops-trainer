// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { navStops, OWN_KEYS, ownsKeys, sectionStep, targetSection } from '../src/app/section-keys';

describe('lesson section keys', () => {
  it('j and . go forward, k and , go back, other keys and modifiers do nothing', () => {
    expect(sectionStep({ key: 'j' })).toBe(1);
    expect(sectionStep({ key: '.' })).toBe(1);
    expect(sectionStep({ key: 'k' })).toBe(-1);
    expect(sectionStep({ key: ',' })).toBe(-1);
    expect(sectionStep({ key: 'ArrowDown' })).toBe(0);
    expect(sectionStep({ key: 'PageDown' })).toBe(0);
    expect(sectionStep({ key: 'j', ctrlKey: true })).toBe(0);
    expect(sectionStep({ key: 'k', metaKey: true })).toBe(0);
  });

  it('picks the next section below the top and the previous one above it', () => {
    // Sections at -900, -10, 0 (current, at the top), 500, 1400.
    const tops = [-900, -10, 0, 500, 1400];
    expect(targetSection(tops, 1)).toBe(3);
    expect(targetSection(tops, -1)).toBe(1);
    // At the very start: no previous section; at the end: no next one.
    expect(targetSection([0, 300], -1)).toBe(-1);
    expect(targetSection([-800, -300, 0], 1)).toBe(-1);
    expect(targetSection([], 1)).toBe(-1);
  });

  it('leaves keys to fields, terminals, explainers and widgets', () => {
    const at = (match: boolean) => ({ closest: (sel: string) => (match && sel === OWN_KEYS ? {} : null) });
    expect(ownsKeys(at(true))).toBe(true);
    expect(ownsKeys(at(false))).toBe(false);
    expect(ownsKeys(null)).toBe(false);
    for (const sel of ['input', 'textarea', '.xterm', '.lsec[data-kind="explainer"]', '.lsec[data-kind="widget"]', '.lsec[data-kind="terminal"]']) expect(OWN_KEYS).toContain(sel);
  });

  it('stops at a closed «Подробнее» fold once and walks its sections only when it is open', () => {
    const root = document.createElement('div');
    root.innerHTML = '<section class="lsec" id="s-a"></section><details class="lsec-more" id="s-more-b"><summary>Подробнее</summary><div><section class="lsec" id="s-b"></section><section class="lsec" id="s-c"></section></div></details><section class="lsec" id="s-d"></section>';
    expect(navStops(root).map((e) => e.id)).toEqual(['s-a', 's-more-b', 's-d']);
    (root.querySelector('details') as HTMLDetailsElement).open = true;
    expect(navStops(root).map((e) => e.id)).toEqual(['s-a', 's-more-b', 's-b', 's-c', 's-d']);
  });
});
