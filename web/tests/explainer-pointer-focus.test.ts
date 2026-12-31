// @vitest-environment jsdom
// A mouse press on a living-model scene must not scroll the page: the press
// focuses its control on pointerdown, and a scroll at that moment moved the
// control from under the pointer, so the click was lost (lesson order-path:
// breaks, answers to the prediction and «Пропустить прогноз» did nothing,
// persona round 24.12.2026). Keyboard focus still scrolls the control out from
// under the sticky step bar. The browser case is e2e/explainer-predict-click.spec.ts.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { halfSeen, mountScene, type Scene } from '../src/blocks/deep/explainers/kit';
import { bi } from '../src/core/i18n';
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

// Opt-in autoplay and first-touch mark (project rule of 31.12.2026: show first, then act).
const tiny = (extra: Partial<Scene<{ k: number }>> = {}): Scene<{ k: number }> => ({
  id: 'test.tiny',
  title: bi('Проба', 'Probe'),
  summary: bi('Проба.', 'Probe.'),
  knobs: [{ id: 'n', label: bi('Число', 'Number'), kind: 'range', default: 3, min: 1, max: 5 }],
  actions: [{ id: 'go', label: bi('Пуск', 'Go'), apply: (p) => ({ ...p, n: 5 }) }],
  cards: {},
  size: () => ({ w: 100, h: 50 }),
  run: (p) => Array.from({ length: Number(p.n) }, (_, k) => ({ id: `f${k}`, caption: bi(`Кадр ${k}.`, `Frame ${k}.`), state: { k } })),
  draw: () => {},
  ...extra,
});

let seen: IntersectionObserverCallback[] = [];
function mountTiny(sc: Scene<{ k: number }>) {
  const host = document.createElement('div');
  document.body.append(host);
  mountScene(sc, host, ctx);
  return host;
}
const step = (host: HTMLElement) => host.querySelector('.dx-count')!.textContent;
const inView = () => seen.forEach((cb) => cb([{ isIntersecting: true, intersectionRatio: 1, intersectionRect: { height: 400 }, rootBounds: { height: 800 } } as IntersectionObserverEntry], {} as IntersectionObserver));

describe('opt-in autoplay and first-touch mark', () => {
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); document.documentElement.removeAttribute('data-calm'); seen = []; });
  const stubIO = () => vi.stubGlobal('IntersectionObserver', class { constructor(cb: IntersectionObserverCallback) { seen.push(cb); } observe() {} disconnect() {} });

  it('a scene without the fields renders no mark and does not play', () => {
    vi.useFakeTimers();
    stubIO();
    const host = mountTiny(tiny());
    inView();
    vi.advanceTimersByTime(60_000);
    expect(host.querySelector('.dx-touch, .dx-touch-label')).toBeNull();
    expect(host.querySelector('[data-dx-key^="knob-"]')).toBeNull();
    expect(step(host)).toContain('1');
  });
  it('autoplay plays once to the last frame when the model comes into view', () => {
    vi.useFakeTimers();
    stubIO();
    const host = mountTiny(tiny({ autoplay: true }));
    expect(step(host)).toMatch(/1 из 3|1 of 3/);
    inView();
    vi.advanceTimersByTime(60_000);
    expect(step(host)).toMatch(/3 из 3|3 of 3/);
    expect((host.querySelector('[data-dx-key="play"]') as HTMLButtonElement).textContent).toMatch(/Проиграть|Play/);
  });
  it('autoplay does not start in calm mode', () => {
    vi.useFakeTimers();
    stubIO();
    document.documentElement.setAttribute('data-calm', '');
    const host = mountTiny(tiny({ autoplay: true }));
    inView();
    vi.advanceTimersByTime(60_000);
    expect(step(host)).toMatch(/1 из 3|1 of 3/);
  });
  it('autoplay stops when the learner touches a control', () => {
    vi.useFakeTimers();
    stubIO();
    const host = mountTiny(tiny({ autoplay: true, run: (p) => Array.from({ length: 6 + Number(p.n) * 0 }, (_, k) => ({ id: `f${k}`, caption: bi(`Кадр ${k}.`, `Frame ${k}.`), state: { k } })) }));
    inView();
    vi.advanceTimersByTime(3_100);
    const at = step(host);
    host.querySelector('[data-dx-key="back"]')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    vi.advanceTimersByTime(60_000);
    expect(step(host)).toBe(at);
    expect(at).not.toMatch(/6 из 6|6 of 6/);
  });
  it('autoplay stops before a step with a prediction, and the learner\'s own step asks it', () => {
    vi.useFakeTimers();
    stubIO();
    const host = mountTiny(tiny({
      autoplay: true,
      asks: [{ id: 'q', prompt: bi('Что дальше?', 'What next?'), options: [{ id: 'a', text: bi('А', 'A') }], trigger: (c) => c.kind === 'frame' && c.id === 'f2', resolve: () => 'a', why: bi('Так.', 'So.') }],
    }));
    inView();
    vi.advanceTimersByTime(60_000);
    expect(step(host)).toMatch(/2 из 3|2 of 3/);
    expect(host.querySelector('.dx-ask')).toBeNull();
    (host.querySelector('[data-dx-key="fwd"]') as HTMLButtonElement).click();
    expect(host.querySelector('.dx-ask')).not.toBeNull();
  });
  it('the first-touch mark sits on its control, is announced, and goes after the first press', () => {
    const host = mountTiny(tiny({ firstTouch: 'fwd' }));
    const fwd = host.querySelector('[data-dx-key="fwd"]') as HTMLButtonElement;
    expect(fwd.classList.contains('dx-touch')).toBe(true);
    expect(fwd.nextElementSibling?.classList.contains('dx-touch-label')).toBe(true);
    expect(host.querySelector('.dx-caption .sr-only')?.textContent).toMatch(/Нажмите сюда|Press here/);
    fwd.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    fwd.click();
    expect(host.querySelector('.dx-touch, .dx-touch-label')).toBeNull();
    expect(step(host)).toMatch(/2 из 3|2 of 3/);
  });
  it('a first-touch mark on a knob or an action stays until that control is pressed', () => {
    const host = mountTiny(tiny({ firstTouch: 'act-go', firstTouchLabel: bi('Начните здесь', 'Start here') }));
    expect(host.querySelector('.dx-touch-label')?.textContent).toMatch(/Начните здесь|Start here/);
    const fwd = host.querySelector('[data-dx-key="fwd"]') as HTMLButtonElement;
    fwd.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    fwd.click();
    expect(host.querySelector('[data-dx-key="act-go"]')!.classList.contains('dx-touch')).toBe(true);
    const go = host.querySelector('[data-dx-key="act-go"]') as HTMLButtonElement;
    go.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    go.click();
    expect(host.querySelector('.dx-touch')).toBeNull();
    const host2 = mountTiny(tiny({ firstTouch: 'knob-n' }));
    expect(host2.querySelector('[data-dx-key="knob-n"]')!.classList.contains('dx-touch')).toBe(true);
  });
});

describe('autoplay counts a tall model as seen', () => {
  const entry = (ratio: number, shown: number, view = 800) => ({ isIntersecting: ratio > 0, intersectionRatio: ratio, intersectionRect: { height: shown } as DOMRectReadOnly, rootBounds: { height: view } as DOMRectReadOnly });
  it('a host of ordinary height starts at half of itself in view', () => {
    expect(halfSeen(entry(0.5, 300))).toBe(true);
    expect(halfSeen(entry(0.3, 180))).toBe(false);
  });
  it('a host 2000 px tall on an 800 px phone starts once it fills half the screen', () => {
    // 2000 px host: at most 800 px are ever visible, a ratio of 0.4 — below the old 0.5 threshold.
    expect(halfSeen(entry(0.4, 800))).toBe(true);
    expect(halfSeen(entry(0.2, 400))).toBe(true);
    expect(halfSeen(entry(0.1, 200))).toBe(false);
  });
  it('an entry out of view never counts', () => {
    expect(halfSeen(entry(0, 0))).toBe(false);
  });
});
