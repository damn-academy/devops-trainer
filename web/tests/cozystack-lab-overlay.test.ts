// @vitest-environment jsdom
// The Cozystack lab workspace closes only by its «back» button: Escape closes
// the «Act as» list, an editor prompt or a popover, and must not drop the
// learner out of the lab (personas C1, 17.12.2026).
import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/engine/workshop/shell', () => ({ mountWorkshop: () => ({ dispose() {} }) }));
vi.mock('../src/engine/cozystack-kw/stage', () => ({ cozyStage: () => ({}) }));

import { bi, setLang } from '../src/core/i18n';
import { mountCozyLab } from '../src/engine/cozystack-kw/lab';
import type { CozyLab } from '../src/engine/cozystack-kw/lab-types';
import type { WidgetCtx } from '../src/core/types';

const lab = { id: 'x.lab', title: bi('Лаб', 'Lab'), intro: bi('В', 'Intro'), identity: 'academy-admin', parts: [] } as unknown as CozyLab;

describe('Cozystack lab workspace', () => {
  it('stays open on Escape and closes by its back button', async () => {
    setLang('en');
    Object.defineProperty(window, 'innerWidth', { value: 1400, configurable: true });
    const el = document.createElement('div');
    document.body.append(el);
    const m = mountCozyLab(el, { lab: 'x.lab' }, { complete() {} } as unknown as WidgetCtx, { 'x.lab': lab });
    el.querySelector<HTMLButtonElement>('.ckl-card .btn.primary')!.click();
    await vi.waitFor(() => expect(document.querySelector('.ckl-overlay')).not.toBeNull());
    const overlay = document.querySelector<HTMLElement>('.ckl-overlay')!;
    for (const target of [document.body, overlay]) target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(overlay.hidden).toBe(false);
    expect(document.body.classList.contains('ckl-open')).toBe(true);
    overlay.querySelector<HTMLButtonElement>('.ckl-back')!.click();
    expect(overlay.hidden).toBe(true);
    m.dispose();
  });
});
