// Course 0 of the hidden journalist profession (plan:
// ~/projects/damn-academy/journalist-profession/PLAN.ru.md, phase 0): one
// lesson on the newsroom and its scoring, three trainers and a final newsroom
// shift in the simulator. Not on the route map and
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
    id: 'journalist-0.newsroom',
    title: bi('Как устроена редакция и как оценивают смену', 'How a newsroom works and how a shift is scored'),
    summary: bi('Кто что делает в новостной редакции, на что опирается новость и по каким правилам движок будет оценивать вашу смену.', 'Who does what in a newsroom, what a news story rests on, and the rules the engine uses to score your shift.'),
    minutes: 20,
    sections: [
      { id: 'roles', kind: 'text', step: 'hook', body: bi('В новостной редакции у каждого своя работа. Репортёр добывает факты: звонит, выезжает, запрашивает документы. Редактор решает, что из этого публиковать и в каком виде, а выпускающий следит за временем и за тем, что уже вышло на сайте. Фактчекер проверяет числа, имена и цитаты, а редактор соцсетей разносит новость по площадкам и следит за тем, что пишут читатели. В этом курсе вы работаете репортёром, а остальные роли появятся в следующих курсах профессии.\n\nНовость отличается от поста тем, что за каждым её утверждением стоит источник. Сильнее всего документ, например акт проверки или постановление. Чуть слабее человек, который говорит под своим именем, и то, что репортёр видел сам. Два независимых источника надёжнее одного. Слабее всего анонимный источник, а соцсети вообще не источник, пока их сообщение никто не подтвердил.', 'Each person in a newsroom has a job: the reporter gathers facts, the editor decides what runs, the duty editor watches the clock, the fact-checker checks numbers and names, the social editor handles platforms. Every claim in news rests on a source: a document is strongest, then a named person or what the reporter saw, then two independent sources, then one anonymous source; the feed is no source until someone confirms it.') },
      { id: 'scoring', kind: 'text', step: 'explain', body: bi('В последнем уроке курса вас ждёт смена в симуляторе редакции. Что произошло на самом деле, знает только движок симулятора, и с этой правдой он сверяет каждое предложение вашего материала. Утверждение может оказаться верным, ложным, ещё не ставшим правдой к минуте публикации или устаревшим, если обстановка изменилась, а материал вы не обновили. Число пострадавших или обвинение, которого не называл ни один источник, движок отметит как утверждение без опоры. Если сообщение из соцсетей вы подаёте как слух, а не как факт, ошибкой это не считается.\n\nВ конце смены вы получите оценки по шести направлениям: сколько ключевых фактов нашли, насколько точен материал, на что он опирается, опередили ли вы конкурента, не навредили ли людям и сколько собрали читателей. Отдельно разбор покажет, что вы сделали хорошо, например не повторили слух, который подхватил конкурент.\n\nТри ошибки проваливают смену сразу, потому что вредят людям. Первая — выдать анонимный источник. Анонимность защищает не только имя: человека выдают должность, отделение и смена, поэтому пишут «сотрудница больницы, попросившая не называть её имени». Вторая — назвать погибшего раньше, чем его имя подтвердили власти или назвали родные, или со ссылкой на медика, который не вправе его называть. Третья — опубликовать как факт непроверенное обвинение частного человека.', 'The engine knows what really happened and checks every sentence of your story: true, false, not yet true at the minute of publishing, outdated, or unsupported when no source named it. A rumour reported as a rumour is not an error. You get six scores and a list of what you did well. Three errors fail the shift at once: exposing an anonymous source (a job title or ward gives a person away), naming the dead before the authorities or the family do, and publishing an unproven accusation against a private person.') },
    ],
  }),
  lesson({
    id: 'journalist-0.lede',
    title: bi('Лид за полторы минуты', 'A lede in ninety seconds'),
    summary: bi('Как написать первую фразу новости из набора фактов, пока идёт таймер.', 'How to write the first sentence of a news story from a set of facts against the clock.'),
    minutes: 20,
    sections: [
      { id: 'intro', kind: 'text', step: 'explain', body: bi('Лид — первая фраза новости. Многие читатели дальше неё не идут, поэтому в лиде должно быть главное: что случилось, где и когда и кто об этом сообщил. Источник называют словами «сообщил департамент», «по данным водоканала», «по информации МЧС». Мнениям, оценкам и восклицаниям в лиде не место. Слух можно упомянуть только как слух, сказав, кто его распространяет и что он не подтверждён.\n\nВ тренажёре вы получаете набор фактов о городском событии и полторы минуты на лид длиной от 20 до 40 слов. Движок проверит, что главные факты на месте, источник назван, а слух не подан как факт. Затем нейросеть оценит, насколько лид ясен и начинается ли он с главного, и подкрепит каждую оценку цитатой из вашего текста.', 'A lede states the main fact first, names its source and keeps opinion out; a rumour may appear only as a rumour. You get a set of facts and ninety seconds.') },
      { id: 'trainer', kind: 'widget', step: 'practice', widget: 'news.lede' },
    ],
  }),
  lesson({
    id: 'journalist-0.pyramid',
    title: bi('Перевёрнутая пирамида', 'The inverted pyramid'),
    summary: bi('Порядок абзацев новости: главное наверху, чтобы текст можно было сократить снизу.', 'The order of a news story’s paragraphs: the main facts on top, so the story can be cut from the bottom.'),
    minutes: 15,
    sections: [
      { id: 'intro', kind: 'text', step: 'explain', body: bi('Новость пишут сверху вниз по убыванию важности, чтобы её можно было сократить с конца. Места на странице может не хватить, а читатель может бросить текст на середине, но главное при этом останется. Такую форму называют перевёрнутой пирамидой: наверху самое важное, внизу подробности и история вопроса.\n\nРасставьте абзацы новости о закрытии библиотеки в порядке важности. После проверки тренажёр покажет, какие абзацы стоят не на своём месте и в какую сторону их сдвинуть, а затем будет отрезать абзацы снизу по одному и покажет, остаются ли главные факты в тексте после каждого сокращения.', 'Put the paragraphs in order of importance. The trainer shows which ones are out of place, then cuts the story from the bottom and shows which essential facts survive.') },
      { id: 'trainer', kind: 'widget', step: 'practice', widget: 'news.pyramid' },
    ],
  }),
  lesson({
    id: 'journalist-0.factcheck',
    title: bi('Фактчекинг по досье', 'Fact-checking a dossier'),
    summary: bi('Проверка утверждений по документам: правда, ложь, полуправда и то, что по досье проверить нельзя.', 'Checking claims against documents: true, false, misleading, and what the dossier cannot settle.'),
    minutes: 25,
    sections: [
      { id: 'intro', kind: 'text', step: 'explain', body: bi('Утверждение проверяют по документам, а не по тому, сколько раз его повторили. Слух, который разошёлся по пабликам, остаётся слухом. Прежде чем верить источнику, выясните, что это за источник: бывают сайты, которые пишут выдуманные новости ради смеха и сообщают об этом мелким шрифтом внизу страницы.\n\nВердиктов четыре. «Правда» и «ложь» понятны. «Вводит в заблуждение» ставят утверждению, в котором факты верны, а вывод из них неверен. «Нельзя проверить» ставят, когда документы досье не подтверждают и не опровергают утверждение, например когда цифру назвал только один заинтересованный человек.\n\nДля каждого утверждения выберите вердикт, документ, который его доказывает, и цитату из этого документа длиной хотя бы в три слова. Тренажёр проверит, что цитата действительно есть в документе и что документ подтверждает ваш вердикт.', 'Check claims against documents, not against how often they were repeated, and find out what each source is. Four verdicts: true, false, misleading (true facts, false conclusion) and unverifiable (the documents settle nothing). Give each claim a verdict, the document and a quote of at least three words.') },
      { id: 'trainer', kind: 'widget', step: 'practice', widget: 'news.factcheck' },
    ],
  }),
  lesson({
    id: 'journalist-0.shift',
    title: bi('Итоговая смена: пожар на химзаводе', 'Final shift: the chemical plant fire'),
    summary: bi('Утренняя смена репортёра: источники, лента со слухами, документы и публикация, пока конкурент старается вас опередить.', 'One morning shift as a reporter: sources, a feed full of rumours, documents and publishing while a competitor races you.'),
    minutes: 90,
    sections: [
      { id: 'intro', kind: 'text', step: 'hook', body: bi('Утром на химзаводе у реки загорается склад растворителей, а вы дежурите репортёром в городском издании. За следующие часы в ленте появятся видео с пожаром, громкие цифры и фотография «отравленной реки», а пресс-службы будут отвечать осторожно и не обо всём. Ваша задача — выяснить, что произошло на самом деле, и выпустить точную новость раньше, чем слухи станут чужими заголовками.\n\nЗвоните источникам, выезжайте на место, запрашивайте документы и проверяйте фотографии. Каждое действие отнимает время смены и деньги редакции, а конкурент тем временем выпускает свои новости. Людей в этой смене играет нейросеть: пресс-секретаря мэрии, рабочего у проходной, медсестру. Подключите свой ключ в настройках или копируйте запрос в любой чат с нейросетью и вставляйте ответ обратно целиком, вместе с блоком в конце.\n\nПо каким правилам движок оценит смену, рассказано в первом уроке курса. Урок засчитывается, когда вы опубликуете хотя бы один материал и закончите смену. На уровне «Новичок» в смене никто не погибает.', 'You work one morning shift as the reporter on duty. People on the phone know parts of the truth, the feed mixes eyewitness posts with rumours, and the engine checks every sentence you publish against what really happened. The simulator runs in Russian only: the people answer in Russian and the checks read Russian text.') },
      { id: 'sim', kind: 'widget', step: 'practice', widget: 'newsroom', props: { scenario: 'news.chem-fire' } },
    ],
  }),
];

const block: Block = {
  id: 'journalist-0',
  order: 1100,
  hidden: true,
  title: bi('Что делает журналист', 'What a journalist does'),
  summary: bi('Первый курс профессии «Журналист»: как устроена редакция, три тренажёра — лид, перевёрнутая пирамида и фактчекинг — и итоговая смена в симуляторе редакции.', 'Course 0 of the journalist profession: how a newsroom works, three trainers and a final shift in the newsroom simulator.'),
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
