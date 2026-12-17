// The C1 labs without the platform: every lab is bilingual, its Russian text
// passes the style linter and the owner's dictionary as the lessons do, its
// English has no Cyrillic, goal ids are unique, and the last goal of every
// lab is a task without a ready command in its hint (C1-DESIGN.ru.md,
// «Модули и уроки»). The runs on the platform are cozystack-c1-labs-e2e.test.ts.

import { describe, expect, it } from 'vitest';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { C1_LABS } from '../src/blocks/cozystack/c1/labs';
import type { Bi } from '../src/core/i18n';
import { FORBIDDEN } from './cozystack-c1-shape';

const isBi = (x: unknown): x is Bi => !!x && typeof x === 'object' && typeof (x as Bi).ru === 'string' && typeof (x as Bi).en === 'string';

/** Every { ru, en } text of a lab, with where it is. */
function texts(id: string): { where: string; t: Bi }[] {
  const lab = C1_LABS[id];
  const out: { where: string; t: Bi }[] = [{ where: `${id} title`, t: lab.title }, { where: `${id} intro`, t: lab.intro }];
  for (const p of lab.parts) {
    out.push({ where: `${id}/${p.id} title`, t: p.title });
    p.body.forEach((b, i) => { if (isBi(b)) out.push({ where: `${id}/${p.id} body ${i}`, t: b }); });
    for (const g of p.goals) {
      out.push({ where: `${id}/${g.id} text`, t: g.text }, { where: `${id}/${g.id} hint`, t: g.hint });
      if (g.answer) out.push({ where: `${id}/${g.id} answer`, t: g.answer });
    }
  }
  return out;
}

/** The labs this check covers: group a (modules 1–4). The labs of the other groups join the list once their texts pass it. */
const CHECKED = ['c1.own-tenant', 'c1.change-app', 'c1.upgrade-quota', 'c1.team-passwords', 'c1.failover-service', 'c1.mariadb-billing', 'c1.clickhouse-analytics'];

describe('C1 labs', () => {
  for (const id of CHECKED) {
    describe(id, () => {
      const lab = C1_LABS[id];
      it('is bilingual, with English free of Cyrillic', () => {
        for (const { where, t } of texts(id)) {
          expect(t.ru.trim(), where).toBeTruthy();
          expect(t.en.trim(), where).toBeTruthy();
          expect(/[а-яё]/i.test(t.en), `${where}: ${t.en}`).toBe(false);
        }
        for (const [name, f] of Object.entries(lab.files ?? {})) if (isBi(f)) expect(/[а-яё]/i.test(f.en), `${id} file ${name}`).toBe(false);
      });
      it('has Russian text with no style findings and no forbidden forms', () => {
        const findings: string[] = [];
        for (const { where, t } of texts(id)) {
          for (const x of lintRuStyle(t.ru)) findings.push(`${where}: [${x.rules.join(',')}] ${x.sentence}`);
          for (const [re, rule] of FORBIDDEN) if (re.test(t.ru)) findings.push(`${where}: ${rule}: ${t.ru.match(re)![0]}`);
        }
        expect(findings).toEqual([]);
      });
      it('has unique goal ids and ends with a goal whose hint gives no ready command', () => {
        const goals = lab.parts.flatMap((p) => p.goals);
        expect(new Set(goals.map((g) => g.id)).size, id).toBe(goals.length);
        const last = goals.at(-1)!;
        for (const s of [last.hint.ru, last.hint.en]) expect(/`(kubectl|psql|writer|mysql|clickhouse-client|node) [^`]*`/.test(s), `${id}/${last.id}: ${s}`).toBe(false);
      });
    });
  }
});
