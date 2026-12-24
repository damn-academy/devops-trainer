// @vitest-environment jsdom
// A mouse press on a living-model scene must not scroll the page: the press
// focuses its control on pointerdown, and a scroll at that moment moved the
// control from under the pointer, so the click was lost (lesson order-path:
// breaks, answers to the prediction and «Пропустить прогноз» did nothing,
// persona round 24.12.2026). Keyboard focus still scrolls the control out from
// under the sticky step bar. The browser case is e2e/explainer-predict-click.spec.ts.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountScene } from '../src/blocks/deep/explainers/kit';
import { orderScene } from '../src/blocks/cozystack/c0/m4/explainers/order';

const ctx = { level: 'beginner', onComplete: () => {}, record: () => {}, openDoc: () => {} } as never;

function mount() {
  const host = document.createElement('div');
  document.body.append(host);
  mountScene(orderScene, host, ctx);
  const dx = host.querySelector('section.dx') as HTMLElement;
  const bar = dx.querySelector('.dx-bar') as HTMLElement;
  bar.getBoundingClientRect = () => ({ top: 0, bottom: 80, height: 80, left: 0, right: 800, width: 800, x: 0, y: 0, toJSON: () => ({}) });
  const target = dx.querySelector('[data-dx-key="brk-quota"]') as HTMLInputElement;
  target.getBoundingClientRect = () => ({ top: 40, bottom: 58, height: 18, left: 0, right: 18, width: 18, x: 0, y: 40, toJSON: () => ({}) });
  return { host, target };
}

afterEach(() => { document.body.innerHTML = ''; vi.restoreAllMocks(); });

describe('living-model scene focus scrolling', () => {
  it('a pointer press does not scroll the page', () => {
    const scroll = vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
    const { target } = mount();
    target.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    target.focus();
    expect(scroll).not.toHaveBeenCalled();
  });
  it('keyboard focus under the step bar still scrolls', () => {
    const scroll = vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
    const { target } = mount();
    target.focus();
    expect(scroll).toHaveBeenCalled();
  });
  it('the break opens a prediction whose answer unlocks the scene', () => {
    const { host, target } = mount();
    target.click();
    const answer = host.querySelector('.dx-ask-opts button') as HTMLButtonElement;
    expect(answer).not.toBeNull();
    answer.click();
    expect(host.querySelector('.dx-verdict')).not.toBeNull();
    expect((host.querySelector('[data-dx-key="play"]') as HTMLButtonElement).disabled).toBe(false);
    // The quota break orders t1.large, and the size switch shows it (persona round 24.12.2026).
    expect((host.querySelector('input[type="radio"][value="t1.large"]') as HTMLInputElement).checked).toBe(true);
  });
});
