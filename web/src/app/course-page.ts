import { bi, count, fmt, t } from '../core/i18n';
import { h } from '../core/dom';
import { href } from '../core/router';
import { registry } from '../core/registry';
import { store } from '../core/store';
import { productById } from '../core/products';
import type { CourseModule } from '../core/types';
import { blockCrumbs, chosenLevel, emptyState, setTitle, type Page } from './common';
import { UI } from '../core/i18n';
import { certificateSection } from './certificate';
import { creditedByModuleCheck, isQuizCheck, lessonStatus } from './status';
import { PRESENTER_UI, presenterOn } from './presenter';
import { renderInline } from '../core/markdown';

/** The lede of a course page: Markdown links become links, any other text is left as it is. */
const lede = (text: string): (Node | string)[] => (/\]\(\//.test(text) ? renderInline(text) : [text]);

const isQuizCheckId = (id: string) => { const exam = registry.exams.get(id); return !!exam && isQuizCheck(exam); };

/** The card of a module exam at the end of its module (or of a part exam after it), with the last result if there is one. */
function examCard(id: string, ofCourse = false, ofPart = false): HTMLElement | null {
  const exam = registry.exams.get(id);
  if (!exam) return null;
  const passed = (store.state.exams[id] ?? []).some((r) => r.mode === 'exam' && r.passed);
  const check = isQuizCheck(exam);
  return h('a.course-card.course-exam', { href: href({ name: 'exam', id }), class: passed ? 'done' : '' },
    h('h3', {}, t(exam.title)),
    h('p', {}, t(check
      ? bi('Проверка задаёт вопросы по всему модулю и не даёт подсказок. Если тема вам знакома, начните с проверки: сданная проверка засчитает уроки модуля.', 'Questions on the whole module, without hints. If you already know the topic, start with the check: passing it counts the lessons of the module as done.')
      : ofPart
        ? bi('Экзамен части проверяет на новых задачах умения всех её модулей. Подсказок к задачам нет, справка открыта.', 'The part exam checks the skills of all its modules on new tasks. The tasks have no hints, and the documentation is open.')
        : ofCourse
        ? bi('Экзамен всего курса идёт без подсказок к задачам, засчитывает состояние системы и оставляет открытой справку.', 'The exam of the whole course gives no hints to its tasks, counts the state of the system and keeps the documentation open.')
        : bi('Экзамен модуля на настоящей машине: задачи без подсказок, справка открыта.', 'The module exam on a real machine: tasks without hints, the documentation open.'))),
    h('p.small.muted', {}, exam.minutes ? t(bi(`≈${exam.minutes} мин`, `≈${exam.minutes} min`)) : '', passed ? h('span.course-card-done', {}, ' · ✓ ', t(check ? bi('сдана', 'passed') : bi('сдан', 'passed'))) : null));
}

/** A duration for the course total: minutes up to an hour and a half, whole hours above; `about` puts it after «около» (genitive). */
function span(min: number, about = false): string {
  const n = min < 90
    ? count(min, about ? ['минуты', 'минут', 'минут'] : ['минута', 'минуты', 'минут'], ['minute', 'minutes'])
    : count(Math.round(min / 60), about ? ['часа', 'часов', 'часов'] : ['час', 'часа', 'часов'], ['hour', 'hours']);
  return n.replace(' ', '\u00a0');
}

/**
 * How long the whole course takes: the lessons (labs and the capstone are
 * lessons too) and the exams. A module check that stands in for its lessons
 * is not added. A manager plans the team's time by this line (persona report
 * reviews/C1/15-olga).
 */
export function courseTotal(groups: { lessons: string[]; exam?: string; partExam?: string; chooseOne?: boolean }[]): { lessons: number; exams: number } | null {
  const mins = (id: string) => registry.lessons.get(id)?.minutes ?? 0;
  const groupLessons = (g: { lessons: string[]; chooseOne?: boolean }) => {
    if (!g.chooseOne) return g.lessons.reduce((sum, id) => sum + mins(id), 0);
    const alt = g.lessons.filter((id) => registry.lessons.get(id)?.tier === 'plus');
    return g.lessons.filter((id) => !alt.includes(id)).reduce((sum, id) => sum + mins(id), 0) + Math.max(0, ...alt.map(mins));
  };
  const lessons = groups.reduce((sum, g) => sum + groupLessons(g), 0);
  const minutesOf = (id?: string) => (id && !isQuizCheckId(id) ? registry.exams.get(id)?.minutes ?? 0 : 0);
  const exams = groups.reduce((sum, g) => sum + minutesOf(g.exam) + minutesOf(g.partExam), 0);
  return lessons + exams > 0 ? { lessons, exams } : null;
}

function totalLine(groups: { lessons: string[]; exam?: string; partExam?: string; chooseOne?: boolean }[]): HTMLElement | null {
  const total = courseTotal(groups);
  if (!total) return null;
  const all = span(total.lessons + total.exams, true);
  return h('p.small.course-total', {}, total.exams
    ? t(bi(`Весь курс займёт около ${all}: уроки и лабораторные — ${span(total.lessons)}, экзамен — ${span(total.exams)}.`, `The whole course takes about ${all}: ${span(total.lessons)} of lessons and labs and ${span(total.exams)} for the exam.`))
    : t(bi(`Весь курс займёт около ${all}.`, `The whole course takes about ${all}.`)));
}

export function coursePage(id: string): Page {
  const product = productById(id);
  const block = registry.blocks.get(id);
  if (!product || !block) return { el: emptyState(bi('Такого курса пока нет.', 'There is no such course yet.')) };
  setTitle(t(product.title));
  const groups: { title?: CourseModule['title']; lessons: string[]; exam?: string; partExam?: string; chooseOne?: boolean }[] = block.modules ?? [{ lessons: block.lessons }];
  return { el: h('div.courses-page', {}, blockCrumbs(id),
    h('h1', {}, t(product.title)),
    // A subtitle may name lessons as links (the routes of «Основы Cozystack», persona round 24.12.2026); plain text stays plain.
    h('p.lede', {}, ...lede(t(product.subtitle ?? product.summary))),
    totalLine(block.casual ? groups.map(({ exam: _exam, partExam: _partExam, ...g }) => g) : groups),
    // The level changes only how lessons are told; it is chosen on the block page. A language course has its CEFR level
    // in its title and tells its lessons one way, so a second "level" there would only contradict it.
    block?.cefr ? null : h('p.small.course-level', {}, t(bi('Уровень подачи: ', 'Your level: ')), h('strong', {}, t(UI.levels[chosenLevel(id) ?? 'beginner'])), ' · ',
      h('a', { href: href({ name: 'block', id }) }, t(bi('сменить уровень', 'change the level')))),
    ...groups.map((group, gi) => group.title && !group.lessons.length ? h('section.course-module.coming', {},
      h('h2', {}, t(group.title)),
      // A module listed in the plan whose lessons are not written yet (a language level built module by module).
      h('p.small.muted', {}, t(bi('Модуль готовится.', 'This module is in preparation.')))) : h('section.course-module', {},
      group.title ? h('h2', {}, t(group.title)) : null,
      group.title && presenterOn() ? h('p.small', {}, h('a', { href: href({ name: 'plan', id, n: gi + 1 }) }, t(PRESENTER_UI.plan))) : null,
      // In a language course the module check can stand in for the lessons; say so above them, not only on the last card.
      group.exam && (block.cefr || isQuizCheckId(group.exam)) ? h('p.small', {}, t(bi('Если тема модуля вам знакома, начните с ', 'If you already know the topic of this module, start with ')), h('a', { href: href({ name: 'exam', id: group.exam }) }, t(bi('проверки модуля', 'the module check'))), t(bi(': сданная проверка засчитает его уроки.', ': passing it counts its lessons as done.'))) : null,
      h('div.course-cards', {}, ...group.lessons.map(id => {
        const lesson = registry.lessons.get(id)!;
        // A course taken for fun (Block.casual) marks nothing as done or started.
        const st = block.casual ? 'new' : lessonStatus(lesson);
        const done = st === 'done' || st === 'credited';
        // A lesson begun and left halfway says so, and how far it got, so the learner finds where to continue.
        const started = st === 'open' ? (store.state.lessons[id]?.sections?.length ?? 0) : 0;
        const total = lesson.sections.length;
        return h('a.course-card', { href: href({ name: 'lesson', id }), class: done ? 'done' : started ? 'started' : '' },
          h(group.title ? 'h3' : 'h2', {}, t(lesson.title)),
          h('p', {}, t(lesson.summary ?? lesson.title)),
          h('p.small.muted', {}, t(bi(`≈${lesson.minutes ?? 0} мин`, `≈${lesson.minutes ?? 0} min`)), done ? h('span.course-card-done', {}, ' · ✓ ', t(st === 'credited' ? (creditedByModuleCheck(id) ? bi('засчитан проверкой модуля', 'credited by the module check') : bi('зачтён проверкой уровня', 'credited by the level check')) : bi('пройден', 'done'))) : started ? h('span.course-card-started', {}, ' · ', t(fmt(bi('начат: пройдено разделов {n} из {total}, продолжить', 'started: {n} of {total} sections done, continue'), { n: Math.min(started, total), total }))) : null));
      }),
      group.exam && !block.casual ? examCard(group.exam, group.exam === block.exam || (gi === groups.length - 1 && groups.filter((g) => g.exam).length === 1)) : null,
      group.partExam && !block.casual ? examCard(group.partExam, false, true) : null))),
    block.casual ? null : certificateSection(id, [id]),
  ) };
}
