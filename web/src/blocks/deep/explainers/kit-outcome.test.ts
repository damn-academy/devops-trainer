// @vitest-environment jsdom
// The kit frame around every living model: the completion line follows the
// outcome of the run, the line about the last change does not stand above an
// open prediction, the controls show the parameters the prediction waits on,
// and on a phone the caption sticks with the step buttons, folded.
import { describe, expect, it } from 'vitest';
import { bi, setLang } from '../../../core/i18n';
import { mountScene, type Frame, type Scene } from './kit';

interface S { n: number }
const scene = (extra: Partial<Scene<S>> = {}): Scene<S> => ({
  id: 'test.kit-outcome',
  title: bi('Проба', 'Probe'),
  summary: bi('Проба набора.', 'A probe of the kit.'),
  knobs: [
    { id: 'what', label: bi('Что', 'What'), kind: 'choice', default: 'a', options: [{ id: 'a', label: bi('а', 'a') }, { id: 'b', label: bi('б', 'b') }] },
    { id: 'onlyB', label: bi('Ручка варианта б', 'Knob of b'), kind: 'toggle', default: false, when: (p) => p.what === 'b' },
  ],
  breaks: [{ id: 'x', label: bi('Сломать', 'Break') }],
  cards: {},
  size: () => ({ w: 100, h: 50 }),
  run(p, broken): Frame<S>[] {
    const long = 'Длинная подпись шага, которая на телефоне не помещается в четыре строки и потому сворачивается под кнопками, пока ученик её не раскроет. '.repeat(2);
    const f: Frame<S>[] = [
      { id: 's0', caption: bi(long, long), state: { n: 0 } },
      { id: 's1', caption: bi(`Второй шаг варианта ${p.what}.`, `Second step of ${p.what}.`), state: { n: 1 } },
    ];
    if (broken.has('x')) f.push({ id: 'stop', caption: bi('Здесь система остановилась.', 'The system stopped here.'), state: { n: 2 }, stop: { tool: 'ERROR', note: bi('сбой', 'failure') } });
    return f;
  },
  draw() {},
  done: bi('Всё прошло.', 'All went through.'),
  delta: () => bi('Вариант сменился.', 'The variant changed.'),
  ...extra,
});
const ctx = () => ({ level: 'intermediate' as const, onComplete: () => {}, record: () => {}, openDoc: () => {} });
const mount = (sc: Scene<S>) => {
  const host = document.createElement('div');
  document.body.append(host);
  const m = mountScene(sc, host, ctx());
  const press = (key: string) => host.querySelector('.dx')!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  return { host, m, press };
};

describe('the explainer kit', () => {
  setLang('ru');
  it('renders inline code in the summary instead of raw backticks (persona report 14-alexey)', () => {
    const { host, m } = mount(scene({ summary: bi('Service `web` и под.', 'Service `web` and a pod.') }));
    const p = host.querySelector('.dx-summary')!;
    expect(p.textContent).not.toContain('`');
    expect(p.querySelector('code')?.textContent).toBe('web');
    m.dispose(); host.remove();
  });
  it('reports a run that stopped instead of the scene’s success line', () => {
    const { host, m, press } = mount(scene());
    press('End');
    expect(host.querySelector('.task-completion')!.textContent).toBe('Всё прошло.');
    expect(host.querySelector('.task-completion')!.className).toContain('lab-ok');
    (host.querySelector('[data-dx-key="brk-x"]') as HTMLInputElement).click();
    const line = host.querySelector('.task-completion')!;
    expect(line.className).toContain('lab-fail');
    expect(line.textContent).toContain('шаг 3');
    m.dispose(); host.remove();
  });

  it('takes the line from doneFor when the scene builds it', () => {
    const { host, m, press } = mount(scene({ doneFor: (f) => (f.some((x) => x.stop) ? { ok: false, text: bi('Остановилось на третьем шаге.', 'Stopped at step 3.') } : null) }));
    press('End');
    expect(host.querySelector('.task-completion')!.textContent).toBe('Всё прошло.');
    (host.querySelector('[data-dx-key="brk-x"]') as HTMLInputElement).click();
    // The kit's text goes through the typographer: a short preposition keeps its word with a no-break space.
    expect(host.querySelector('.task-completion')!.textContent).toBe('Остановилось на\u00a0третьем шаге.');
    m.dispose(); host.remove();
  });

  it('hides the line about the last change while a prediction is open, and shows the knobs of the change it waits on', () => {
    const ask = { id: 'q', prompt: bi('Что будет?', 'What?'), options: [{ id: 'y', text: bi('да', 'yes') }, { id: 'n', text: bi('нет', 'no') }], trigger: (c: { kind: string; id: string }) => c.kind === 'break', resolve: () => 'y', why: bi('Потому что.', 'Because.') };
    const { host, m } = mount(scene({ asks: [ask] }));
    (host.querySelector('input[value="b"]') as HTMLInputElement).click();
    expect(host.querySelector('.dx-delta')?.textContent).toContain('Вариант сменился');
    (host.querySelector('input[value="a"]') as HTMLInputElement).click();
    (host.querySelector('[data-dx-key="brk-x"]') as HTMLInputElement).click();
    expect(host.querySelector('.dx-ask')).not.toBeNull();
    expect(host.querySelector('.dx-delta')).toBeNull();
    m.dispose(); host.remove();
  });

  it('shows the knobs a pending parameter change brings', () => {
    const ask = { id: 'q', prompt: bi('Что будет?', 'What?'), options: [{ id: 'y', text: bi('да', 'yes') }], trigger: (c: { kind: string; id: string; value?: unknown }) => c.kind === 'param' && c.id === 'what', resolve: () => 'y', why: bi('Потому что.', 'Because.') };
    const { host, m } = mount(scene({ asks: [ask] }));
    expect(host.textContent).not.toContain('Ручка варианта б');
    (host.querySelector('input[value="b"]') as HTMLInputElement).click();
    expect(host.querySelector('.dx-ask')).not.toBeNull();
    expect(host.textContent).toContain('Ручка варианта б');
    m.dispose(); host.remove();
  });

  it('keeps the caption inside the sticky bar on a phone, folded, with a button that opens it', () => {
    const sc = scene({ compactPhone: true });
    const host = document.createElement('div');
    document.body.append(host);
    // The kit reads the width of its section at mount: every element is 390 px wide here.
    const orig = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 390 });
    const m2 = mountScene(sc, host, ctx());
    const bar = host.querySelector('.dx-bar')!;
    expect(bar.querySelector('.dx-caption.dx-caption-fold')).not.toBeNull();
    const more = bar.querySelector('[data-dx-key="cap-more"]') as HTMLButtonElement;
    expect(more.getAttribute('aria-expanded')).toBe('false');
    more.click();
    expect(host.querySelector('.dx-bar .dx-caption-fold')).toBeNull();
    expect((host.querySelector('[data-dx-key="cap-more"]') as HTMLElement).getAttribute('aria-expanded')).toBe('true');
    m2.dispose();
    if (orig) Object.defineProperty(HTMLElement.prototype, 'clientWidth', orig);
    host.remove();
  });
});
