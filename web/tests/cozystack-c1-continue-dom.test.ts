// @vitest-environment jsdom
// The page side of the C1 persona findings: «Start from a clean platform»
// asks on the page instead of window.confirm (which automation and some
// browsers dismiss without showing it), and code in match options, lab
// cards and long commands of the steps renders as code.

import { describe, expect, it, vi } from 'vitest';
import { resetButton } from '../src/engine/cozystack-kw/reset-confirm';
import { mountQuiz } from '../src/engine/quiz/render';
import type { QuizItem } from '../src/core/types';
import { bi } from '../src/core/i18n';
import { mountCozyLab } from '../src/engine/cozystack-kw/lab';
import type { CozyLab } from '../src/engine/cozystack-kw/lab-types';
import type { WidgetCtx } from '../src/core/types';

describe('the clean-platform button', () => {
  it('asks on the page, never with window.confirm, and resets only after «delete»', async () => {
    const confirm = vi.spyOn(window, 'confirm');
    const reset = vi.fn(async () => {});
    const el = resetButton(reset, 'Failed.');
    document.body.append(el);
    const btn = el.querySelector<HTMLButtonElement>('.ckl-reset')!;
    const ask = el.querySelector<HTMLElement>('.ckl-reset-ask')!;
    expect(ask.hidden).toBe(true);
    btn.click();
    expect(ask.hidden).toBe(false);
    expect(btn.hidden).toBe(true);
    el.querySelector<HTMLButtonElement>('.ckl-reset-no')!.click();
    expect(ask.hidden).toBe(true);
    expect(reset).not.toHaveBeenCalled();
    btn.click();
    el.querySelector<HTMLButtonElement>('.ckl-reset-yes')!.click();
    expect(reset).toHaveBeenCalledTimes(1);
    expect(el.querySelector('.ckl-reset-status')!.textContent).not.toBe('');
    expect(confirm).not.toHaveBeenCalled();
  });

  it('shows a failure and lets the learner try again', async () => {
    const el = resetButton(async () => { throw new Error('quota'); }, 'Failed.');
    document.body.append(el);
    el.querySelector<HTMLButtonElement>('.ckl-reset')!.click();
    el.querySelector<HTMLButtonElement>('.ckl-reset-yes')!.click();
    await new Promise((r) => setTimeout(r, 0));
    expect(el.querySelector('.ckl-reset-status')!.textContent).toContain('Failed. Error: quota');
    expect(el.querySelector<HTMLButtonElement>('.ckl-reset')!.hidden).toBe(false);
  });

  it('is on the lab card, without window.confirm', () => {
    const confirm = vi.spyOn(window, 'confirm');
    const lab = { id: 'c1.x', title: bi('Лаба', 'Lab'), intro: bi('Вы закажете Kafka `events` с топиком `orders`.', 'You will order Kafka `events` with the topic `orders`.'), identity: 'academy-admin', parts: [] } as unknown as CozyLab;
    const el = document.createElement('div');
    Object.defineProperty(window, 'innerWidth', { value: 1440, configurable: true });
    mountCozyLab(el, { lab: 'c1.x' }, { complete() {} } as unknown as WidgetCtx, { 'c1.x': lab });
    const intro = el.querySelector('.ckl-card p')!;
    expect(intro.textContent).not.toContain('`');
    expect([...intro.querySelectorAll('code')].map((c) => c.textContent)).toEqual(['events', 'orders']);
    el.querySelector<HTMLButtonElement>('.ckl-reset')!.click();
    expect(el.querySelector<HTMLElement>('.ckl-reset-ask')!.hidden).toBe(false);
    expect(confirm).not.toHaveBeenCalled();
  });
});

describe('code in a match question', () => {
  it('drops the backticks inside the options and shows the chosen one as code', () => {
    window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
    const item = {
      id: 'm', kind: 'match', prompt: bi('Кто', 'Who'),
      pairs: [
        { id: 'a', left: bi('Пароль', 'Password'), right: bi('тот, кто получил пароль в ответе на последний `mint`', 'whoever got the password in the last `mint`') },
        { id: 'b', left: bi('Секрет', 'Secret'), right: bi('через `tenantsecrets`', 'through `tenantsecrets`') },
      ],
    } as unknown as QuizItem;
    const root = document.createElement('div');
    mountQuiz(root, item, { context: 'lesson', feedback: true }, true);
    const options = [...root.querySelectorAll('option')].map((o) => o.textContent ?? '');
    expect(options.some((o) => o.includes('mint'))).toBe(true);
    expect(options.every((o) => !o.includes('`'))).toBe(true);
    const sel = root.querySelector('select')!;
    sel.value = [...sel.options].find((o) => o.textContent?.includes('tenantsecrets'))!.value;
    sel.dispatchEvent(new Event('change'));
    expect(root.querySelector('.q-pick-face code')?.textContent).toBe('tenantsecrets');
  });
});

describe('code in the workshop shell', () => {
  it('renders `code` in the landing, goal texts and step prose, and lets a long command wrap', async () => {
    const { mountWorkshop } = await import('../src/engine/workshop/shell');
    const long = 'kafka-console-producer.sh --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --topic orders';
    const def = {
      landing: { title: bi('Т', 'T'), intro: bi('Kafka `events` с топиком `orders`', 'Kafka `events` with the topic `orders`'), note: bi('З', 'N'), start: bi('Начать', 'Start') },
      parts: [{ id: 'one', title: bi('Топик `orders`', 'The topic `orders`'), minutes: '0–5', body: [bi(`Отправьте: \`${long}\`, имя \`kafka-events\`.`, `Send: \`${long}\`, the name \`kafka-events\`.`)], goals: [{ id: 'g', text: bi('Событие в топике `orders`', 'An event in the topic `orders`'), hint: bi('х', 'h'), check: () => false }] }],
      stage: () => ({ async boot() {}, mount: () => document.createElement('div'), async attached() {}, async facts(done: Map<string, number>) { return { done, now: 0 }; }, clock: () => 0, isCommand: () => false, type() {}, announce() {}, dispose() {} }),
      typeLabel: bi('В', 'T'), goalsNote: bi('Ц', 'G'), partKey: 'x.part', describe: 'x',
    };
    const root = document.createElement('div');
    mountWorkshop(root, def as never);
    expect([...root.querySelectorAll('.cl-landing p code')].map((c) => c.textContent)).toEqual(['events', 'orders']);
    root.querySelector<HTMLButtonElement>('.cl-start')!.click();
    for (let i = 0; i < 5; i++) await Promise.resolve();
    expect(root.querySelector('.cl-goal')!.textContent).not.toContain('`');
    expect(root.querySelector('.cl-goal code')?.textContent).toBe('orders');
    expect(root.querySelector('.cl-part-title code')?.textContent).toBe('orders');
    expect(root.querySelector('.cl-prose code.cl-code-long')?.textContent).toBe(long);
    expect(root.querySelector('.cl-prose code:not(.cl-code-long)')?.textContent).toBe('kafka-events');
  });
});

describe('a lab question with live options', () => {
  it('builds its buttons before the first facts arrive and relabels them with each round', async () => {
    const { choice } = await import('../src/blocks/cozystack/c1/labs/common');
    let push: (f: unknown) => void = () => {};
    const w = choice('t/q', bi('Сколько?', 'How many?'), [
      { text: (f) => bi(String((f as { n?: number } | null)?.n ?? 5), String((f as { n?: number } | null)?.n ?? 5)), right: true, why: bi('Потому что `x`.', 'Because `x`.') },
    ]);
    // The workshop shell calls back at once when it already has facts.
    const el = w.widget({ type() {}, typeLabel: '', subscribe(fn) { push = fn; fn({ n: 1 }); } });
    expect(el.querySelector('button')!.textContent).toBe('1');
    push({ n: 3 });
    expect(el.querySelector('button')!.textContent).toBe('3');
    el.querySelector<HTMLButtonElement>('button')!.click();
    expect(el.querySelector('.ws-an-note code')?.textContent).toBe('x');
  });
});

describe('the part a reloaded lab opens on', () => {
  const def = (hydrated: string[], key: string) => ({
    landing: { title: bi('Т', 'T'), intro: bi('И', 'I'), note: bi('З', 'N'), start: bi('Начать', 'Start') },
    parts: ['one', 'two', 'three'].map((id) => ({ id, title: bi(id, id), minutes: '0–5', body: [], goals: [{ id: `g-${id}`, text: bi(id, id), hint: bi('х', 'h'), check: () => false }] })),
    stage: () => ({
      async boot() {}, mount: () => document.createElement('div'), async attached() {},
      // A persistent stage restores the goals reached before the reload.
      async facts(done: Map<string, number>) { for (const g of hydrated) if (!done.has(g)) done.set(g, 1); return { done, now: 0 }; },
      clock: () => 0, isCommand: () => false, type() {}, announce() {}, dispose() {},
    }),
    typeLabel: bi('В', 'T'), goalsNote: bi('Ц', 'G'), partKey: key, describe: 'x',
  });
  const mountAndWait = async (d: ReturnType<typeof def>) => {
    const { mountWorkshop } = await import('../src/engine/workshop/shell');
    const root = document.createElement('div');
    mountWorkshop(root, d as never);
    root.querySelector<HTMLButtonElement>('.cl-start')!.click();
    await new Promise((r) => setTimeout(r, 2300));
    return root.querySelector('.cl-part-title')!.textContent;
  };
  it('opens on the first part with goals left when this tab has no part stored', async () => {
    sessionStorage.removeItem('reload.a');
    expect(await mountAndWait(def(['g-one', 'g-two'], 'reload.a'))).toBe('3. three');
  });
  it('opens on the part stored in this tab', async () => {
    sessionStorage.setItem('reload.b', '2');
    expect(await mountAndWait(def(['g-one'], 'reload.b'))).toBe('3. three');
  });
  it('stays on part 1 of a fresh lab', async () => {
    sessionStorage.removeItem('reload.c');
    expect(await mountAndWait(def([], 'reload.c'))).toBe('1. one');
  });
});
