// @vitest-environment jsdom
// The pages a manager reads on a phone before choosing course C1
// «Cozystack для команд приложений» (persona report reviews/C1/15-olga):
// the exam page says how its in-tab platform is used, keeps the platform box
// from spilling over the text on a narrow screen, and states its rules the
// way the exam runs them.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { MemoryBackend, store } from '../src/core/store';
import { setLang } from '../src/core/i18n';
import { C1_EXAM } from '../src/blocks/cozystack/c1/exam';

beforeAll(async () => {
  await store.init(new MemoryBackend());
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  Element.prototype.scrollIntoView ??= function () {};
});

const startTraining = async () => {
  const { examPage } = await import('../src/app/exam-page');
  const page = examPage(C1_EXAM.id);
  document.body.append(page.el);
  [...page.el.querySelectorAll<HTMLButtonElement>('button')].find((b) => /Training|Тренировка/.test(b.textContent ?? ''))!.click();
  return page;
};

describe('the C1 exam page', () => {
  for (const lang of ['ru', 'en'] as const)
    it(`explains the in-tab platform, not machines to start (${lang})`, async () => {
      setLang(lang);
      const page = await startTraining();
      const how = page.el.querySelector('.rl-how')!.textContent!.replace(/\u00a0/g, ' ');
      expect(how).toContain(C1_EXAM.inTab!.how![0][lang].slice(0, 40));
      expect(how).not.toMatch(/Запустите машины|Start the machines/);
      page.dispose?.();
      page.el.remove();
    });

  it('lets the exam platform grow with its content on a narrow screen', () => {
    const css = readFileSync(resolve(__dirname, '../src/engine/cozystack-kw/stage.css'), 'utf8');
    const narrow = css.slice(css.indexOf('.ckl-exam { min-height'));
    const block = /@media \(max-width: 1100px\) \{([^}]*\}[^}]*\}[^}]*\})/.exec(narrow)![1];
    expect(block).toMatch(/\.ckl-exam \{ height: auto;/);
    expect(block).toMatch(/\.ckl-exam \.ckl-work \{[^}]*height: 70svh/);
  });
});
