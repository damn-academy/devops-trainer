// Hidden profession «Корректор и литературный редактор», phase 0 (plan:
// ~/projects/damn-academy/editor-profession/PLAN.ru.md). Only the skeleton of
// module 4 (punctuation) exists: one lesson per topic of the plan, each with
// the punctuation trainer limited to the topic's rule codes where the sample
// texts have such marks, and a practice lesson with all three kinds of work.
// Lesson prose is a placeholder (RU-DRAFT) for the course author. Not on the
// catalog (hidden product); open it by #/profession/editor.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, Lesson, Section } from '../../core/types';

const d = (ru: string, en: string) => bi(`RU-DRAFT: ${ru}`, en);

// The academic spelling resource of the Russian Language Institute (RAS) and the source of the sample texts.
const SOURCES = {
  ru: [
    { title: 'Орфографический академический ресурс «Академос», Институт русского языка РАН', url: 'https://orfo.ruslang.ru/' },
    { title: 'Викитека: тексты Толстого и Чехова для учебных образцов', url: 'https://ru.wikisource.org/' },
  ],
  en: [
    { title: 'Academos, the academic spelling resource of the Russian Language Institute (RAS)', url: 'https://orfo.ruslang.ru/' },
    { title: 'Russian Wikisource: the Tolstoy and Chekhov texts of the samples', url: 'https://ru.wikisource.org/' },
  ],
};

interface Topic {
  id: string;
  title: ReturnType<typeof bi>;
  /** Rule codes of the trainer; absent when the sample texts have no such marks yet. */
  rules?: string[];
}

// Topic titles are those of the plan's module 4.
const TOPICS: Topic[] = [
  { id: 'editor.punct-homogeneous', title: bi('Однородные члены', 'Homogeneous parts'), rules: ['punct.homogeneous', 'punct.homogeneous-adversative'] },
  { id: 'editor.punct-detached', title: bi('Обособление', 'Detached constructions'), rules: ['punct.participial', 'punct.adverbial', 'punct.detached', 'punct.apposition', 'punct.apposition-dash', 'punct.comparative'] },
  { id: 'editor.punct-intro', title: bi('Вводные слова и обращения', 'Introductory words and forms of address') },
  { id: 'editor.punct-complex', title: bi('Сложные предложения', 'Complex sentences'), rules: ['punct.compound', 'punct.subordinate', 'punct.asyndetic-comma', 'punct.asyndetic-semicolon', 'punct.asyndetic-colon', 'punct.asyndetic-dash'] },
  { id: 'editor.punct-speech', title: bi('Прямая речь и цитаты', 'Direct speech and quotations'), rules: ['punct.speech-dash', 'punct.speech-comma', 'punct.speech-quotes', 'punct.speech-colon'] },
  { id: 'editor.punct-dash-colon', title: bi('Тире и двоеточие', 'The dash and the colon'), rules: ['punct.asyndetic-colon', 'punct.asyndetic-dash', 'punct.generalizing-colon', 'punct.apposition-dash'] },
  { id: 'editor.punct-optional', title: bi('Факультативные и авторские знаки', 'Optional and author’s marks') },
];

const placeholder = (topic: Topic): Section => ({
  id: 'theory',
  kind: 'text',
  step: 'explain',
  body: d(
    `теория урока «${topic.title.ru}» появится здесь: правило своими словами, примеры, ссылки на параграфы справочника Лопатина.`,
    `The theory of the lesson "${topic.title.en}" goes here: the rule in the course's own words, examples, references to the paragraphs of Lopatin's reference book.`,
  ),
});

const noTexts: Section = {
  id: 'trainer-later',
  kind: 'text',
  role: 'howto',
  body: d('тренажёр этой темы появится вместе с текстами курса: в учебных образцах таких знаков нет.', 'The trainer of this topic arrives with the course texts: the sample texts have no such marks.'),
};

const topicLesson = (topic: Topic): Lesson => ({
  id: topic.id,
  block: 'editor',
  title: topic.title,
  summary: d(`тема модуля 4: ${topic.title.ru.toLowerCase()}.`, `A topic of module 4: ${topic.title.en.toLowerCase()}.`),
  introduces: [],
  uses: [],
  tier: 'core',
  minutes: 30,
  sources: SOURCES,
  sections: [
    placeholder(topic),
    topic.rules ? { id: 'trainer', kind: 'widget', widget: 'proof.punct', step: 'practice', props: { rules: topic.rules } } : noTexts,
  ],
});

const practice: Lesson = {
  id: 'editor.punct-practice',
  block: 'editor',
  title: d('Практикум по пунктуации', 'Punctuation practice'),
  summary: d('все знаки сразу, корректура на экране и страница на время.', 'All marks at once, proofreading on screen and a timed page.'),
  introduces: [],
  uses: [],
  tier: 'core',
  minutes: 40,
  sources: SOURCES,
  sections: [
    { id: 'all-marks', kind: 'widget', widget: 'proof.punct', step: 'practice', props: {} },
    { id: 'proofread', kind: 'widget', widget: 'proof.page', step: 'practice', props: { mix: { 'punct-remove': 3, 'punct-insert': 1 } } },
    { id: 'timed', kind: 'widget', widget: 'proof.page', step: 'exit', props: { timed: 300, text: 'chekhov-lady-1', mix: { 'punct-remove': 3, 'punct-insert': 1 } } },
  ],
};

const LESSONS: Lesson[] = [...TOPICS.map(topicLesson), practice];

const block: Block = {
  id: 'editor',
  order: 1010,
  hidden: true,
  title: bi('Корректор и литературный редактор', 'Proofreader and literary editor'),
  summary: d(
    'профессия о правке текста: от корректуры и пунктуации до стилистической и структурной правки, работы с автором и текстами нейросетей. Сейчас открыт каркас модуля о пунктуации.',
    'A profession about editing text: from proofreading and punctuation to stylistic and structural editing, working with authors and with AI drafts. For now the skeleton of the punctuation module is open.',
  ),
  checklistStep: null,
  levels: {
    beginner: d('школьник или новичок в правке', 'A school student or a newcomer to editing'),
    intermediate: d('студент-филолог или пишущий по работе', 'A philology student or someone who writes at work'),
    experienced: d('работаете с текстами и хотите систему', 'You work with texts and want a system'),
  },
  modules: [{ title: bi('Модуль 4. Пунктуация', 'Module 4. Punctuation'), lessons: LESSONS.map((l) => l.id) }],
  lessons: LESSONS.map((l) => l.id),
  sources: { ru: [], en: [] },
  placement: [],
};

export default defineModule({ blocks: [block], lessons: LESSONS });
