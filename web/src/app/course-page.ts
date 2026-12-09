import { bi, t } from '../core/i18n';
import { h } from '../core/dom';
import { href } from '../core/router';
import { registry } from '../core/registry';
import { store } from '../core/store';
import { productById } from '../core/products';
import type { CourseModule } from '../core/types';
import { blockCrumbs, emptyState, setTitle, type Page } from './common';
import { certificateSection } from './certificate';
import { lessonStatus } from './status';
import { PRESENTER_UI, presenterOn } from './presenter';

/** The card of a module exam at the end of its module, with the last result if there is one. */
function examCard(id: string): HTMLElement | null {
  const exam = registry.exams.get(id);
  if (!exam) return null;
  const last = (store.state.exams[id] ?? []).at(-1);
  return h('a.course-card.course-exam', { href: href({ name: 'exam', id }), class: last?.passed ? 'done' : '' },
    h('h3', {}, t(exam.title)),
    h('p', {}, t(bi('Экзамен модуля на настоящей машине: задачи без подсказок, справка открыта.', 'The module exam on a real machine: tasks without hints, the documentation open.'))),
    h('p.small.muted', {}, exam.minutes ? t(bi(`≈${exam.minutes} мин`, `≈${exam.minutes} min`)) : '', last?.passed ? h('span.course-card-done', {}, ' · ✓ ', t(bi('сдан', 'passed'))) : null));
}

export function coursePage(id: string): Page {
  const product = productById(id);
  const block = registry.blocks.get(id);
  if (product?.kind !== 'course' || !block) return { el: emptyState(bi('Такого курса пока нет.', 'There is no such course yet.')) };
  setTitle(t(product.title));
  const groups: { title?: CourseModule['title']; lessons: string[]; exam?: string }[] = block.modules ?? [{ lessons: block.lessons }];
  return { el: h('div.courses-page', {}, blockCrumbs(id),
    h('h1', {}, t(product.title)),
    h('p.lede', {}, t(product.subtitle ?? product.summary)),
    ...groups.map((group, gi) => group.title && !group.lessons.length ? h('section.course-module.coming', {},
      h('h2', {}, t(group.title)),
      // A module listed in the plan whose lessons are not written yet (a language level built module by module).
      h('p.small.muted', {}, t(bi('Модуль готовится.', 'This module is in preparation.')))) : h('section.course-module', {},
      group.title ? h('h2', {}, t(group.title)) : null,
      group.title && presenterOn() ? h('p.small', {}, h('a', { href: href({ name: 'plan', id, n: gi + 1 }) }, t(PRESENTER_UI.plan))) : null,
      h('div.course-cards', {}, ...group.lessons.map(id => {
        const lesson = registry.lessons.get(id)!;
        const st = lessonStatus(lesson);
        const done = st === 'done' || st === 'credited';
        return h('a.course-card', { href: href({ name: 'lesson', id }), class: done ? 'done' : '' },
          h(group.title ? 'h3' : 'h2', {}, t(lesson.title)),
          h('p', {}, t(lesson.summary ?? lesson.title)),
          h('p.small.muted', {}, t(bi(`≈${lesson.minutes ?? 0} мин`, `≈${lesson.minutes ?? 0} min`)), done ? h('span.course-card-done', {}, ' · ✓ ', t(st === 'credited' ? bi('зачтён проверкой уровня', 'credited by the level check') : bi('пройден', 'done'))) : null));
      }),
      group.exam ? examCard(group.exam) : null))),
    certificateSection(id, [id]),
  ) };
}
