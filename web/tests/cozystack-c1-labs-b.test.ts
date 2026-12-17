// The labs of modules 5-8 of C1 (group b) as text: both languages present,
// Russian text passes the style linter, no Cyrillic in English, every goal has
// a hint, and the hint of each lab's final goal gives no ready command.
import { describe, expect, it } from 'vitest';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { C1_LABS } from '../src/blocks/cozystack/c1/labs';
import type { Bi } from '../src/core/i18n';

const IDS = ['c1.redis-cache', 'c1.kafka-events', 'c1.rabbitmq-jobs', 'c1.bucket-exports', 'c1.backup-orders', 'c1.restore-orders', 'c1.billing-vm', 'c1.billing-external'];
const COMMAND = /`(kubectl|psql|redis-cli|kafka-[\w.-]+|amqp-[\w-]+|aws|virtctl|curl|wget|nginx|nano|date|lsblk|cat)\b[^`]*`/;

describe('C1 labs of modules 5-8', () => {
  for (const id of IDS) {
    const lab = C1_LABS[id];
    it(`${id}: registered, bilingual and clean`, () => {
      expect(lab, id).toBeTruthy();
      const texts: [string, Bi][] = [['title', lab.title], ['intro', lab.intro]];
      for (const p of lab.parts) {
        texts.push([`${p.id}.title`, p.title]);
        p.body.forEach((b, i) => { if ('ru' in (b as object)) texts.push([`${p.id}.body${i}`, b as Bi]); });
        for (const g of p.goals) { texts.push([`${g.id}.text`, g.text]); expect(g.hint, g.id).toBeTruthy(); texts.push([`${g.id}.hint`, g.hint!]); }
      }
      const findings: string[] = [];
      for (const [where, t] of texts) {
        expect(t.ru, where).toBeTruthy(); expect(t.en, where).toBeTruthy();
        expect(/[а-яё]/i.test(t.en), `${where}: Cyrillic in English`).toBe(false);
        for (const x of lintRuStyle(t.ru)) findings.push(`${where}: [${x.rules.join(',')}] ${x.sentence}`);
        if (/(^|[^а-яё])(молча|против([^а-яё]|$))/i.test(t.ru)) findings.push(`${where}: forbidden word`);
        const yo = t.ru.match(/(^|[^а-яё])(еще|ее|все равно|расчет|отчет|счет|учет|пришел|нашел|прошел)(?=[^а-яё]|$)/i);
        if (yo) findings.push(`${where}: ё is missing: ${yo[2]}`);
      }
      expect(findings).toEqual([]);
      const last = lab.parts.at(-1)!.goals.at(-1)!;
      expect(COMMAND.test(last.hint!.ru) || COMMAND.test(last.hint!.en), `${id}: the final hint gives a command`).toBe(false);
    });
  }
});
