// The rule box of a language lesson (`lang.rule`). Its two halves follow the
// instruction policy of the course level (core/instruction.ts): at B1 the
// learner with the Russian interface reads the English rule with a Russian
// summary under «Подробнее», and the learner with the English interface
// reads the English rule alone.

import { h, onVisible } from '../../core/dom';
import { lang, t } from '../../core/i18n';
import { instructionPlan } from '../../core/instruction';
import { renderMd } from '../../core/markdown';
import type { Cefr, Mounted, WidgetCtx } from '../../core/types';
import { S } from './strings';

export interface RuleProps {
  cefr: Cefr;
  /** The rule's name in English: "Past continuous: the background". */
  title: string;
  /** The rule in graded English, Markdown. */
  rule: string;
  /** The Russian explanation or summary (shown as the policy says). */
  ru: string;
  /** Target-language examples. */
  examples?: string[];
}

export function mountRule(el: HTMLElement, p: RuleProps, ctx: WidgetCtx): Mounted {
  const plan = instructionPlan(p.cefr, lang());
  const ruBlock = () => renderMd(p.ru);
  const english = h('div.lang-rule-body', { lang: 'en' }, renderMd(p.rule));
  const main = plan.rules === 'ru' ? h('div.lang-rule-body', {}, ruBlock()) : english;
  const extra = plan.rules === 'en' && plan.russian === 'full'
    ? h('div.lang-rule-ru', {}, ruBlock())
    : plan.rules === 'en' && plan.russian === 'detail'
      ? h('details.lang-rule-more', {}, h('summary', {}, t(S.more)), h('div.lang-rule-ru', {}, ruBlock()))
      : null;
  const box = h('aside.lang-rule', { 'aria-label': `${t(S.rule)}: ${p.title}` },
    h('p.lang-rule-kicker', {}, t(S.rule)),
    h('h3', { lang: 'en' }, p.title),
    main,
    p.examples?.length ? h('ul.lang-examples', { lang: 'en' }, ...p.examples.map((x) => h('li', {}, renderMd(x)))) : null,
    extra,
    // The end of the rule: the section counts once the learner has scrolled down to here.
    h('span.lang-rule-end', { 'aria-hidden': 'true' }),
  );
  el.append(box);
  // A rule is read, not opened: it counts like a text section, once its end has come into view
  // (the lesson page also counts it when the learner finishes a task below it).
  const off = onVisible(box.querySelector('.lang-rule-end')!, () => ctx.complete(), 1);
  return { dispose: () => { off(); box.remove(); }, describe: () => `Rule: ${p.title}` };
}
