// The C2 labs of modules 5, 9 and 10 without the platform, by the rules the
// C1 labs follow (tests/cozystack-c1-labs.test.ts): bilingual, Russian text
// with no style findings and no forbidden forms, English free of Cyrillic,
// unique goal ids, a hint for every goal and a last goal whose hint gives no
// ready command. The runs on the platform are in cozystack-c2-labs-b-e2e.

import { describe, expect, it } from 'vitest';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { C2_LABS } from '../src/blocks/cozystack/c2/labs';
import { LABS_B } from '../src/blocks/cozystack/c2/labs/labs-b';
import type { Bi } from '../src/core/i18n';
import { FORBIDDEN } from './cozystack-c1-shape';

const isBi = (x: unknown): x is Bi => !!x && typeof x === 'object' && typeof (x as Bi).ru === 'string' && typeof (x as Bi).en === 'string';
const COMMAND = /`(kubectl|virtctl|curl|cat|helm|watch)\s[^`]+`/;
const NO_YO = /(^|[^а-яё])(еще|ее|все равно|расчет|отчет|счет|учет|черт|пришел|нашел|ушел|прошел)(?=[^а-яё]|$)/i;

describe('C2 labs of modules 5, 9 and 10', () => {
  it('are registered', () => {
    for (const id of ['c2.catalog', 'c2.cluster-upgrade', 'c2.drain-vms']) expect(C2_LABS[id], id).toBeTruthy();
  });
  for (const lab of LABS_B) {
    describe(lab.id, () => {
      const texts: { where: string; t: Bi }[] = [{ where: 'title', t: lab.title }, { where: 'intro', t: lab.intro }];
      for (const p of lab.parts) {
        texts.push({ where: `${p.id} title`, t: p.title });
        p.body.forEach((b, i) => { if (isBi(b)) texts.push({ where: `${p.id} body ${i}`, t: b }); });
        for (const g of p.goals) {
          texts.push({ where: `${g.id} text`, t: g.text }, { where: `${g.id} hint`, t: g.hint as Bi });
          if (g.answer) texts.push({ where: `${g.id} answer`, t: g.answer as Bi });
        }
      }
      it('is bilingual, with English free of Cyrillic', () => {
        for (const { where, t } of texts) {
          expect(t.ru.trim(), where).toBeTruthy();
          expect(/[а-яё]/i.test(t.en), `${where}: ${t.en}`).toBe(false);
        }
        for (const [name, f] of Object.entries(lab.files ?? {})) if (isBi(f)) expect(/[а-яё]/i.test(f.en), name).toBe(false);
      });
      it('has Russian text with no style findings and no forbidden forms', () => {
        const findings: string[] = [];
        for (const { where, t } of texts) {
          for (const x of lintRuStyle(t.ru)) findings.push(`${where}: [${x.rules.join(',')}] ${x.sentence}`);
          for (const [re, rule] of FORBIDDEN) if (re.test(t.ru)) findings.push(`${where}: ${rule}: ${t.ru.match(re)![0]}`);
          const yo = t.ru.match(NO_YO);
          if (yo) findings.push(`${where}: ё is missing: ${yo[2]}`);
        }
        expect(findings).toEqual([]);
      });
      it('has unique goal ids, a hint for every goal and a last goal whose hint gives no ready command', () => {
        const goals = lab.parts.flatMap((p) => p.goals);
        expect(new Set(goals.map((g) => g.id)).size).toBe(goals.length);
        const last = goals.at(-1)!;
        for (const s of [(last.hint as Bi).ru, (last.hint as Bi).en]) expect(COMMAND.test(s), s).toBe(false);
      });
    });
  }
});
