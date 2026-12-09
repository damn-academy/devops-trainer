// Course 0 of the hidden journalist profession (plan:
// ~/projects/damn-academy/journalist-profession/PLAN.ru.md, phase 0): one
// newsroom shift in the simulator and three trainers. Not on the route map and
// not in the catalog (hidden: true); reachable by #/profession/journalist and
// #/course/journalist-0. Russian texts are RU-DRAFT placeholders for the prose
// owner; the English halves describe the same lesson.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, Lesson, Sources } from '../../core/types';

const sources: Sources = {
  en: [
    { title: 'Inverted pyramid (journalism) — Wikipedia', url: 'https://en.wikipedia.org/wiki/Inverted_pyramid_(journalism)' },
    { title: 'Verification Handbook — European Journalism Centre', url: 'https://datajournalism.com/read/handbook/verification-1' },
  ],
  ru: [
    { title: 'Перевёрнутая пирамида — Википедия (статья на английском)', url: 'https://en.wikipedia.org/wiki/Inverted_pyramid_(journalism)' },
    { title: 'Verification Handbook — Европейский журналистский центр (на английском)', url: 'https://datajournalism.com/read/handbook/verification-1' },
  ],
};

function lesson(l: Omit<Lesson, 'block' | 'tier' | 'introduces' | 'uses' | 'sources'>): Lesson {
  return { block: 'journalist-0', tier: 'core', introduces: [], uses: [], sources, ...l };
}

export const JOURNALIST0_LESSONS: Lesson[] = [
  lesson({
    id: 'journalist-0.shift',
    title: bi('RU-DRAFT: Смена в редакции: пожар на химзаводе', 'A newsroom shift: the chemical plant fire'),
    summary: bi('RU-DRAFT: Одна утренняя смена репортёра: источники, лента со слухами, документы и публикация под давлением конкурента.', 'One morning shift as a reporter: sources, a feed full of rumours, documents and publishing while a competitor races you.'),
    minutes: 60,
    sections: [
      { id: 'intro', kind: 'text', step: 'hook', body: bi('RU-DRAFT: Вводный текст урока: что происходит, что делает репортёр, как устроена оценка.', 'You work one morning shift as the reporter on duty. People on the phone know parts of the truth, the feed mixes eyewitness posts with rumours, and the engine checks every sentence you publish against what really happened.') },
      { id: 'sim', kind: 'widget', step: 'practice', widget: 'newsroom', props: { scenario: 'news.chem-fire' } },
    ],
  }),
  lesson({
    id: 'journalist-0.lede',
    title: bi('RU-DRAFT: Лид за 30 секунд', 'A lede in 30 seconds'),
    summary: bi('RU-DRAFT: Как написать первую фразу новости из набора фактов, пока идёт таймер.', 'How to write the first sentence of a news story from a set of facts against the clock.'),
    minutes: 15,
    sections: [
      { id: 'intro', kind: 'text', step: 'explain', body: bi('RU-DRAFT: Что такое лид и что в нём должно быть.', 'A lede states the main fact first, names its source and keeps opinion out. You get a set of facts and 30 seconds.') },
      { id: 'trainer', kind: 'widget', step: 'practice', widget: 'news.lede' },
    ],
  }),
  lesson({
    id: 'journalist-0.pyramid',
    title: bi('RU-DRAFT: Перевёрнутая пирамида', 'The inverted pyramid'),
    summary: bi('RU-DRAFT: Порядок абзацев новости: главное наверху, чтобы текст можно было сократить снизу.', 'The order of a news story’s paragraphs: the main facts on top, so the story can be cut from the bottom.'),
    minutes: 15,
    sections: [
      { id: 'intro', kind: 'text', step: 'explain', body: bi('RU-DRAFT: Зачем новость пишут сверху вниз по важности.', 'Put the paragraphs in order of importance. The trainer then cuts the story from the bottom and shows which essential facts survive.') },
      { id: 'trainer', kind: 'widget', step: 'practice', widget: 'news.pyramid' },
    ],
  }),
  lesson({
    id: 'journalist-0.factcheck',
    title: bi('RU-DRAFT: Фактчекинг: ловушка сатирического сайта', 'Fact-checking: the satirical-site trap'),
    summary: bi('RU-DRAFT: Проверка утверждений по закрытому досье, где одна «новость» взята с сатирического сайта.', 'Checking claims against a closed dossier in which one “news story” comes from a satirical site.'),
    minutes: 20,
    sections: [
      { id: 'intro', kind: 'text', step: 'explain', body: bi('RU-DRAFT: Как выносить вердикт и подкреплять его цитатой из документа.', 'For each claim, choose a verdict, the document that proves it and a quote from that document. A satirical site is never evidence.') },
      { id: 'trainer', kind: 'widget', step: 'practice', widget: 'news.factcheck' },
    ],
  }),
];

const block: Block = {
  id: 'journalist-0',
  order: 1100,
  hidden: true,
  title: bi('RU-DRAFT: Что делает журналист', 'What a journalist does'),
  summary: bi('RU-DRAFT: Курс 0 профессии «Журналист»: смена в симуляторе редакции и три тренажёра.', 'Course 0 of the journalist profession: a shift in the newsroom simulator and three trainers.'),
  checklistStep: null,
  levels: {
    beginner: bi('RU-DRAFT: Первое знакомство с журналистикой', 'First contact with journalism'),
    intermediate: bi('RU-DRAFT: Пишете тексты, но не новости', 'You write, but not news'),
    experienced: bi('RU-DRAFT: Работали в редакции', 'You have worked in a newsroom'),
  },
  modules: [{ title: bi('RU-DRAFT: Курс 0. Что делает журналист', 'Course 0. What a journalist does'), lessons: JOURNALIST0_LESSONS.map((l) => l.id) }],
  lessons: JOURNALIST0_LESSONS.map((l) => l.id),
  sources,
  placement: [],
};

export default defineModule({ blocks: [block], lessons: JOURNALIST0_LESSONS });
