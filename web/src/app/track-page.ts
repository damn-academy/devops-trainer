// #/track/<id>: a track, the route of level courses of a line such as General
// English A1–C2. Each level is a course of its own; levels not built yet are
// listed as coming. Under each level the page says in which language its
// explanations come (core/instruction.ts), because that changes from level
// to level. Painted from the manifest: it needs no course content.

import { h } from '../core/dom';
import { bi, count, lang, t, type Bi } from '../core/i18n';
import { instructionPlan, type InstructionPlan } from '../core/instruction';
import { productById } from '../core/products';
import { href } from '../core/router';
import type { Cefr } from '../core/types';
import { emptyState, setTitle, type Page } from './common';

// RU-DRAFT: the Russian halves are an agent's draft waiting for the owner's rewrite.
const S = {
  kicker: bi('Линейка уровней', 'A level track'),
  open: bi('Открыть курс', 'Open the course'),
  coming: bi('Готовится', 'In preparation'),
  hours: bi('часов на платформе', 'hours on the platform'),
  order: bi('RU-DRAFT: Уровни проходятся по порядку. Если ваш уровень выше A1, начните с курса своего уровня: проверка уровня в начале курса засчитает уроки, которые вы уже знаете.', 'Levels are taken in order. If your level is above A1, start with the course of your level: its level check credits the lessons you already know.'),
};

/** In which language a level explains things, for the line under it. */
export function policyLine(plan: InstructionPlan): Bi {
  if (plan.rules === 'ru') return bi('RU-DRAFT: Объяснения по-русски, английские термины рядом.', 'Explanations in graded English.');
  if (plan.russian === 'full') return bi('RU-DRAFT: Правила по-английски, рядом полное объяснение по-русски.', 'Rules in graded English.');
  if (plan.russian === 'detail') return bi('RU-DRAFT: Правила по-английски, краткий пересказ по-русски под кнопкой «Подробнее».', 'Rules in graded English.');
  if (plan.russian === 'contrast') return bi('RU-DRAFT: Всё по-английски; по-русски только глоссарий и заметки о разнице с русским.', 'Everything in English.');
  return bi('RU-DRAFT: Всё по-английски.', 'Everything in English.');
}

export function trackPage(id: string): Page {
  const p = productById(id);
  if (!p || p.kind !== 'track' || !p.levels) return { el: emptyState(bi('Такой линейки пока нет.', 'There is no such track yet.')) };
  setTitle(t(p.title));
  return {
    el: h('div.track-page.courses-page', {},
      h('p.kicker', {}, t(S.kicker)),
      h('h1', {}, t(p.title)),
      h('p.lede', {}, t(p.summary)),
      h('p', {}, t(S.order)),
      h('ol.track-levels', {}, ...p.levels.map((l) => {
        const plan = instructionPlan(l.name as Cefr, lang());
        const body = [
          h('span.track-name', {}, l.name),
          h('h2', {}, t(l.title)),
          h('p', {}, t(l.summary)),
          h('p.small.muted', {}, `${count(l.hours, ['час', 'часа', 'часов'], ['hour', 'hours'])} · ${t(policyLine(plan))}`),
          l.coming ? h('span.small.muted', {}, t(S.coming)) : h('span.catalog-cta', {}, t(S.open)),
        ];
        return h(`li.track-level${l.coming ? '.coming' : ''}`, {},
          l.coming ? h('div.course-card', { 'aria-disabled': 'true' }, ...body) : h('a.course-card', { href: href({ name: 'course', id: l.block }) }, ...body));
      })),
    ),
  };
}
