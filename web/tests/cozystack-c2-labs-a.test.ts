// The C2 labs of modules 1–4 and 6 without the platform, by the rules of the
// C1 labs (tests/cozystack-c1-labs.test.ts): bilingual, Russian text with no
// style findings and no forbidden forms, English without Cyrillic, unique goal
// ids, a hint for every goal, the last goal's hint without a ready command;
// answer fields and questions are bilingual too. The runs on the platform are
// in tests/cozystack-c2-labs-a-e2e.test.ts.

import { describe, expect, it } from 'vitest';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { LABS_A } from '../src/blocks/cozystack/c2/labs/labs-a';
import { C2_LABS } from '../src/blocks/cozystack/c2/labs';
import type { Bi } from '../src/core/i18n';
import { FORBIDDEN } from './cozystack-c1-shape';

const isBi = (x: unknown): x is Bi => !!x && typeof x === 'object' && typeof (x as Bi).ru === 'string' && typeof (x as Bi).en === 'string';

/** Every { ru, en } text of a lab, with where it is. */
function texts(id: string): { where: string; t: Bi }[] {
  const lab = C2_LABS[id];
  const out: { where: string; t: Bi }[] = [{ where: `${id} title`, t: lab.title }, { where: `${id} intro`, t: lab.intro }];
  for (const p of lab.parts) {
    out.push({ where: `${id}/${p.id} title`, t: p.title });
    p.body.forEach((b, i) => {
      if (isBi(b)) { out.push({ where: `${id}/${p.id} body ${i}`, t: b }); return; }
      const w = b as { field?: { key: string; spec: { right: unknown; wrong: unknown } }; choice?: { key: string; options: { text: unknown; why: unknown }[] } };
      if (w.field) for (const [k, x] of [['right', w.field.spec.right], ['wrong', w.field.spec.wrong]] as const) if (isBi(x)) out.push({ where: `${id}/${w.field.key} ${k}`, t: x });
      if (w.choice) w.choice.options.forEach((o, j) => { for (const x of [o.text, o.why]) if (isBi(x)) out.push({ where: `${id}/${w.choice!.key} option ${j}`, t: x }); });
    });
    for (const g of p.goals) {
      out.push({ where: `${id}/${g.id} text`, t: g.text });
      if (g.hint) out.push({ where: `${id}/${g.id} hint`, t: g.hint });
      if (g.answer) out.push({ where: `${id}/${g.id} answer`, t: g.answer });
    }
  }
  return out;
}

const REQUIRED = ['c2.trace-app', 'c2.stuck-package', 'c2.tenant-tree', 'c2.offboard', 'c2.quota-tickets', 'c2.onboard-team', 'c2.backup-policy', 'c2.restore-deleted'];

/** A ready command in backticks: a tool the labs of any group use, followed by its arguments (a bare tool name only names it). */
const COMMAND = /`(kubectl|psql|writer|mysql|clickhouse-client|node|redis-cli|kafka-[\w.-]+|amqp-[\w-]+|rabbitmqadmin|aws|virtctl|curl|wget|nano|date|lsblk|cat|git|flux|helm|openssl|load|watch)\s[^`]+`/;

/** ё the Russian text must not lose (the same list as the module check). */
const NO_YO = /(^|[^а-яё])(еще|ее|все равно|расчет|отчет|счет|учет|черт|пришел|нашел|ушел|прошел)(?=[^а-яё]|$)/i;

describe('C2 labs of modules 1–4 and 6', () => {
  it('registers them', () => {
    for (const id of REQUIRED) expect(C2_LABS[id], id).toBeTruthy();
    expect(LABS_A.map((l) => l.id).sort()).toEqual([...REQUIRED].sort());
  });

  for (const id of REQUIRED) {
    describe(id, () => {
      const lab = C2_LABS[id];
      it('is bilingual, with English free of Cyrillic', () => {
        for (const { where, t } of texts(id)) {
          expect(t.ru.trim(), where).toBeTruthy();
          expect(t.en.trim(), where).toBeTruthy();
          expect(/[а-яё]/i.test(t.en), `${where}: ${t.en}`).toBe(false);
        }
        for (const [name, f] of Object.entries(lab.files ?? {})) {
          if (isBi(f)) expect(/[а-яё]/i.test(f.en), `${id} file ${name}`).toBe(false);
          else expect(/[а-яё]/i.test(f), `${id} file ${name} is one text for both languages`).toBe(false);
        }
      });
      it('has Russian text with no style findings and no forbidden forms', () => {
        const findings: string[] = [];
        for (const { where, t } of texts(id)) {
          for (const x of lintRuStyle(t.ru)) findings.push(`${where}: [${x.rules.join(',')}] ${x.sentence}`);
          for (const [re, rule] of FORBIDDEN) if (re.test(t.ru)) findings.push(`${where}: ${rule}: ${t.ru.match(re)![0]}`);
          const yo = t.ru.match(NO_YO);
          if (yo) findings.push(`${where}: ё is missing: ${yo[2]}`);
        }
        expect(findings).toEqual([]);
      });
      it('has unique goal ids, a hint for every goal and a last goal whose hint gives no ready command', () => {
        const goals = lab.parts.flatMap((p) => p.goals);
        expect(new Set(goals.map((g) => g.id)).size, id).toBe(goals.length);
        for (const g of goals) expect(g.hint, `${id}/${g.id}`).toBeTruthy();
        const last = goals.at(-1)!;
        for (const s of [last.hint!.ru, last.hint!.en]) expect(COMMAND.test(s), `${id}/${last.id}: ${s}`).toBe(false);
      });
    });
  }
});
