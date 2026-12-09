// Course 0 of the hidden journalist profession (plan:
// ~/projects/damn-academy/journalist-profession/PLAN.ru.md, phase 0): one
// newsroom shift in the simulator and three trainers. Not on the route map and
// not in the catalog (hidden: true); reachable by #/profession/journalist and
// #/course/journalist-0. The English halves describe the same lesson.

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
    title: bi('Смена в редакции: пожар на химзаводе', 'A newsroom shift: the chemical plant fire'),
    summary: bi('Утренняя смена репортёра: источники, лента со слухами, документы и публикация, пока конкурент старается вас опередить.', 'One morning shift as a reporter: sources, a feed full of rumours, documents and publishing while a competitor races you.'),
    minutes: 60,
    sections: [
      { id: 'intro', kind: 'text', step: 'hook', body: bi('Утром на химзаводе у реки загорается склад растворителей, а вы дежурите репортёром в городском издании. За следующие часы в ленте появятся видео с пожаром, слух о десятках погибших и фотография «отравленной реки», а пресс-службы будут отвечать осторожно и не обо всём. Ваша задача — выяснить, что произошло на самом деле, и выпустить точную новость раньше, чем слухи станут чужими заголовками.\n\nЗвоните источникам, выезжайте на место, запрашивайте документы и проверяйте фотографии. Каждое действие отнимает время смены и деньги редакции, а конкурент тем временем выпускает свои новости. Людей в этой смене играет нейросеть: пресс-секретаря мэрии, рабочего у проходной, медсестру. Подключите свой ключ в настройках или копируйте запрос в любой чат с нейросетью и вставляйте ответ обратно.\n\nЧто произошло на самом деле, знает только движок симулятора, и с этой правдой он сверяет каждое предложение вашего материала. Он проверяет, верно ли утверждение на момент публикации, на что вы опирались и не навредит ли оно людям. В конце смены вы увидите таблицу правды, хронологию своих решений и оценки по шести осям. Одна ошибка проваливает смену сразу, как и в настоящей редакции: ложное обвинение частного человека, опубликованное имя погибшего или выданный анонимный источник.', 'You work one morning shift as the reporter on duty. People on the phone know parts of the truth, the feed mixes eyewitness posts with rumours, and the engine checks every sentence you publish against what really happened.') },
      { id: 'sim', kind: 'widget', step: 'practice', widget: 'newsroom', props: { scenario: 'news.chem-fire' } },
    ],
  }),
  lesson({
    id: 'journalist-0.lede',
    title: bi('Лид за 30 секунд', 'A lede in 30 seconds'),
    summary: bi('Как написать первую фразу новости из набора фактов, пока идёт таймер.', 'How to write the first sentence of a news story from a set of facts against the clock.'),
    minutes: 15,
    sections: [
      { id: 'intro', kind: 'text', step: 'explain', body: bi('Лид — первая фраза новости. Многие читатели дальше неё не идут, поэтому в лиде должно быть главное: что случилось, где и когда, и кто об этом сообщил. Мнениям и оценкам в лиде не место, а слух можно упомянуть только как слух, со ссылкой на тех, кто его распространяет.\n\nВ тренажёре вы получаете набор фактов о городском событии и 30 секунд на лид длиной от 20 до 40 слов. Движок проверит, что главные факты на месте, источник назван, а слух не подан как факт. Затем нейросеть оценит, насколько лид ясен и начинается ли он с главного, и подкрепит каждую оценку цитатой из вашего текста.', 'A lede states the main fact first, names its source and keeps opinion out. You get a set of facts and 30 seconds.') },
      { id: 'trainer', kind: 'widget', step: 'practice', widget: 'news.lede' },
    ],
  }),
  lesson({
    id: 'journalist-0.pyramid',
    title: bi('Перевёрнутая пирамида', 'The inverted pyramid'),
    summary: bi('Порядок абзацев новости: главное наверху, чтобы текст можно было сократить снизу.', 'The order of a news story’s paragraphs: the main facts on top, so the story can be cut from the bottom.'),
    minutes: 15,
    sections: [
      { id: 'intro', kind: 'text', step: 'explain', body: bi('Новость пишут сверху вниз по убыванию важности, чтобы её можно было сократить с конца. Места на странице может не хватить, а читатель может бросить текст на середине, но главное при этом останется. Такую форму называют перевёрнутой пирамидой: наверху самое важное, внизу подробности и история вопроса.\n\nРасставьте абзацы новости о закрытии библиотеки в порядке важности. После проверки тренажёр будет отрезать абзацы снизу по одному и покажет, какие из главных фактов остаются в тексте после каждого сокращения.', 'Put the paragraphs in order of importance. The trainer then cuts the story from the bottom and shows which essential facts survive.') },
      { id: 'trainer', kind: 'widget', step: 'practice', widget: 'news.pyramid' },
    ],
  }),
  lesson({
    id: 'journalist-0.factcheck',
    title: bi('Фактчекинг: ловушка сатирического сайта', 'Fact-checking: the satirical-site trap'),
    summary: bi('Проверка утверждений по досье, в котором одна «новость» взята с сатирического сайта.', 'Checking claims against a closed dossier in which one “news story” comes from a satirical site.'),
    minutes: 20,
    sections: [
      { id: 'intro', kind: 'text', step: 'explain', body: bi('Утверждение проверяют по документам, а не по тому, сколько раз его повторили. Слух, который разошёлся по пабликам, остаётся слухом. Сатирический сайт, который сам пишет о себе, что выдумывает новости ради смеха, ничего не доказывает, даже если его текст похож на настоящую новость.\n\nВ досье лежат постановление мэрии, заметка областной газеты, пост в городском паблике и статья сатирического сайта. Для каждого утверждения выберите вердикт, документ, который его доказывает, и цитату из этого документа. Тренажёр проверит, что цитата действительно есть в документе и что документ подтверждает ваш вердикт.', 'For each claim, choose a verdict, the document that proves it and a quote from that document. A satirical site is never evidence.') },
      { id: 'trainer', kind: 'widget', step: 'practice', widget: 'news.factcheck' },
    ],
  }),
];

const block: Block = {
  id: 'journalist-0',
  order: 1100,
  hidden: true,
  title: bi('Что делает журналист', 'What a journalist does'),
  summary: bi('Первый курс профессии «Журналист»: смена в симуляторе редакции и три тренажёра — лид, перевёрнутая пирамида и фактчекинг.', 'Course 0 of the journalist profession: a shift in the newsroom simulator and three trainers.'),
  checklistStep: null,
  levels: {
    beginner: bi('Первое знакомство с журналистикой', 'First contact with journalism'),
    intermediate: bi('Пишете тексты, но не новости', 'You write, but not news'),
    experienced: bi('Работали в редакции', 'You have worked in a newsroom'),
  },
  modules: [{ title: bi('Курс 0. Что делает журналист', 'Course 0. What a journalist does'), lessons: JOURNALIST0_LESSONS.map((l) => l.id) }],
  lessons: JOURNALIST0_LESSONS.map((l) => l.id),
  sources,
  placement: [],
};

export default defineModule({ blocks: [block], lessons: JOURNALIST0_LESSONS });
