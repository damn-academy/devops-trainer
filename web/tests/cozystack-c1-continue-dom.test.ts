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
    expect(root.querySelector('.q-selected code')?.textContent).toBe('tenantsecrets');
  });
});
