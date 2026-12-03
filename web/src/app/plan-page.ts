// The plan of one live session of a course (#/plan/<block>/<n>, n counts the
// block's modules from 1): for every portion of its lessons the minutes, what
// the presenter shows or does, the expected answer, and what can be dropped
// when the session runs short. Built from the presenter notes of the sections
// (Section.presenter) and of the module (CourseModule.presenter), so the plan
// and the lesson pages never disagree.

import { h } from '../core/dom';
import { bi, t, type Bi } from '../core/i18n';
import { plainText } from '../core/markdown';
import { registry } from '../core/registry';
import { href } from '../core/router';
import type { Lesson, QuizItem, Section } from '../core/types';
import { blockCrumbs, emptyState, prose, setTitle, type Page } from './common';
import { minutesOf, PRESENTER_UI, presenterToggle } from './presenter';

const KIND: Record<Section['kind'], Bi> = {
  text: bi('Текст', 'Text'),
  explainer: bi('Схема', 'Diagram'),
  terminal: bi('Задание', 'Task'),
  quiz: bi('Вопрос', 'Question'),
  docs: bi('Задание со справкой', 'Documentation task'),
  callout: bi('Выноска', 'Callout'),
  widget: bi('Задание на машине урока', 'Task on the lesson machine'),
};

const cut = (s: string, n = 110) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…` : s);
const firstSentence = (md: string) => cut(plainText(md).split(/(?<=[.!?:])\s/)[0] ?? '');

/** One line that tells the presenter which portion this is. */
export function portionLabel(s: Section): string {
  switch (s.kind) {
    case 'text':
      return t(s.title ?? bi(firstSentence(s.body.ru), firstSentence(s.body.en)));
    case 'callout':
      return t(s.title ?? bi(firstSentence(s.body.ru), firstSentence(s.body.en)));
    case 'explainer': {
      const title = registry.explainers.get(s.explainer)?.title;
      return title ? t(title) : s.explainer;
    }
    case 'quiz': {
      const items = s.items.map((it) => (typeof it === 'string' ? registry.quiz.get(it) : it)).filter(Boolean) as QuizItem[];
      return items.map((it) => cut(plainText(t(it.prompt)))).join(' ');
    }
    case 'widget': {
      const p = s.props as { lab?: { tasks: { id: string; prompt: Bi }[] }; tasks?: string[] } | undefined;
      const goals = (p?.tasks ?? []).map((id) => p?.lab?.tasks.find((g) => g.id === id)).filter(Boolean) as { prompt: Bi }[];
      return goals.length ? goals.map((g) => firstSentence(t(g.prompt))).join(' ') : s.widget;
    }
    default:
      return s.id;
  }
}

function lessonPlan(l: Lesson): HTMLElement {
  const secs = l.sections.filter((s) => s.id !== 'practice');
  const main = secs.filter((s) => !s.detail);
  const skips = secs.filter((s) => s.presenter?.skip && !s.detail);
  const detail = secs.filter((s) => s.detail);
  const row = (s: Section, i: number) => h('tr', { class: s.detail ? 'plan-detail' : '' },
    h('td.num', {}, String(i + 1)),
    h('td', {},
      h('a', { href: href({ name: 'lesson', id: l.id, section: s.id }) }, portionLabel(s)),
      h('div.small.muted', {}, [t(KIND[s.kind]), s.detail ? t(bi('в «Подробнее»', 'in “More detail”')) : ''].filter(Boolean).join(' · '))),
    h('td.num', {}, s.presenter?.minutes ? String(s.presenter.minutes) : ''),
    h('td', {}, s.presenter?.note ? prose(s.presenter.note) : null),
    h('td', {}, s.presenter?.answer ? prose(s.presenter.answer) : null));
  return h('section.plan-lesson', {},
    h('h2', {}, h('a', { href: href({ name: 'lesson', id: l.id }) }, t(l.title)), h('span.muted.plan-min', {}, ` · ${minutesOf(main)} ${t(PRESENTER_UI.min)}`)),
    h('div.md-table-scroll', {}, h('table.plan-table', {},
      h('thead', {}, h('tr', {}, ...[bi('№', '#'), bi('Порция', 'Portion'), bi('Мин', 'Min'), bi('Что делает ведущий', 'What the presenter does'), bi('Ответ', 'Answer')].map((c) => h('th', {}, t(c))))),
      h('tbody', {}, ...secs.map(row)))),
    skips.length || detail.length
      ? h('div.plan-skip', {},
          h('h3', {}, t(PRESENTER_UI.skip)),
          h('ul', {},
            ...skips.map((s) => h('li', {}, h('a', { href: href({ name: 'lesson', id: l.id, section: s.id }) }, portionLabel(s)), ` (${s.presenter?.minutes ?? 0} ${t(PRESENTER_UI.min)}). `, ...prose(s.presenter!.skip!).childNodes)),
            detail.length ? h('li', {}, t(bi(`Всё в «Подробнее» (${detail.length}) не входит в основной ход и пропускается без потерь.`, `Everything in “More detail” (${detail.length}) is outside the main line and can be skipped without loss.`))) : null))
      : null);
}

export function planPage(blockId: string, n: number): Page {
  const block = registry.blocks.get(blockId);
  const mod = block?.modules?.[n - 1];
  if (!block || !mod) return { el: emptyState(bi('Такого занятия нет.', 'There is no such session.')) };
  setTitle(`${t(PRESENTER_UI.plan)}: ${t(mod.title)}`, t(block.title));
  const lessons = mod.lessons.map((id) => registry.lessons.get(id)).filter(Boolean) as Lesson[];
  const total = lessons.reduce((m, l) => m + minutesOf(l.sections.filter((s) => !s.detail)), 0);
  const prev = n > 1 ? { name: 'plan' as const, id: blockId, n: n - 1 } : undefined;
  const next = n < block.modules!.length ? { name: 'plan' as const, id: blockId, n: n + 1 } : undefined;
  return {
    el: h('div.plan-page', {},
      blockCrumbs(blockId),
      h('h1', {}, `${t(PRESENTER_UI.plan)}. ${t(mod.title)}`),
      h('p.lede', {}, t(bi(
        `Основной ход занятия рассчитан примерно на ${total} мин. Минуты, пометки и ответы те же, что видит ведущий на страницах уроков в режиме ведущего.`,
        `The main line of the session takes about ${total} min. The minutes, notes and answers are the ones the presenter sees on the lesson pages in presenter mode.`))),
      h('p', {}, presenterToggle(() => window.dispatchEvent(new HashChangeEvent('hashchange')))),
      mod.presenter ? h('div.plan-notes', {}, h('h2', {}, t(bi('Перед занятием', 'Before the session'))), prose(mod.presenter)) : null,
      ...lessons.map(lessonPlan),
      h('nav.lesson-nav', {},
        prev ? h('a.btn.ghost', { href: href(prev) }, t(block.modules![n - 2].title)) : h('span'),
        next ? h('a.btn.ghost', { href: href(next) }, t(block.modules![n].title)) : h('span'))),
  };
}
