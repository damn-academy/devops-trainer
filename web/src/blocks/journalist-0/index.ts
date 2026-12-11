// Course 0 of the hidden journalist profession (plan:
// ~/projects/damn-academy/journalist-profession/PLAN.ru.md, phase 0): one
// lesson on the newsroom and its scoring, three trainers and a final newsroom
// shift in the simulator. Not on the route map and
// not in the catalog (hidden: true); reachable by #/profession/journalist and
// #/course/journalist-0. The Russian and English halves are full versions of
// the same lessons, and the simulator plays in the learner's language.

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
      { id: 'roles', kind: 'text', step: 'hook', body: bi('В новостной редакции у каждого своя работа. Репортёр добывает факты: звонит, выезжает, запрашивает документы. Главный редактор отвечает за издание целиком и за то, что оно публикует. Редактор отдела решает, что из добытого публиковать и в каком виде, а выпускающий следит за временем и за тем, что уже вышло на сайте. Фактчекер проверяет числа, имена и цитаты, а редактор соцсетей разносит новость по площадкам и следит за тем, что пишут читатели. В этом курсе вы работаете репортёром, а остальные роли появятся в следующих курсах профессии.\n\nНовость отличается от поста тем, что за каждым её утверждением стоит источник. Сильнее всего то, что репортёр видел сам, и подлинный документ, например акт проверки или постановление. Чуть слабее человек, который говорит под своим именем. Два независимых источника надёжнее одного. Слабее всего анонимный источник. Пост в соцсетях от неизвестного автора не подтверждает ничего, пока его сообщение не подтвердил кто-то ещё. Официальный аккаунт ведомства — другое дело: это заявление ведомства, и ссылаться на него можно так же, как на его пресс-службу.', 'In a newsroom everyone has a job of their own. The reporter gathers the facts: makes calls, goes to the scene, requests documents. The editor-in-chief answers for the whole publication and everything it prints. The section editor decides what to publish and in what form, and the duty editor watches the clock and what is already on the site. The fact-checker checks numbers, names and quotes, and the social media editor takes the story to the platforms and watches what readers say. In this course you work as a reporter; the other roles come in the next courses of the profession.\n\nA news story differs from a post in that every claim in it rests on a source. The strongest sources are what the reporter saw with their own eyes and a genuine document, such as an inspection report or an official order. A person speaking on the record is a little weaker. Two independent sources are more reliable than one. An anonymous source is the weakest. A post by an unknown author confirms nothing until someone else confirms what it says. An agency’s official account is different: it is the agency’s statement, and you can cite it as you would cite its press office.') },
      { id: 'scoring', kind: 'text', step: 'explain', body: bi('В последнем уроке курса вас ждёт смена в симуляторе редакции. Что произошло на самом деле, знает только движок симулятора, и с этой правдой он сверяет каждое предложение вашего материала. Утверждение может оказаться верным, ложным, ещё не ставшим правдой к минуте публикации или устаревшим, если обстановка изменилась, а материал вы не обновили. Число пострадавших или обвинение, которого не называл ни один источник, движок отметит как утверждение без опоры. Если сообщение из соцсетей вы подаёте как слух, а не как факт, то есть пишете, кто его распространяет и что оно не подтверждено, ошибкой это не считается. Лучше всего, если рядом стоит то, что известно на самом деле, например официальное число погибших.\n\nВ конце смены вы получите оценки по шести направлениям: сколько ключевых фактов нашли, насколько точен материал, на что он опирается, опередили ли вы конкурента, не навредили ли людям и сколько собрали читателей. Отдельно разбор покажет, что вы сделали хорошо, например не повторили как факт слух, который подхватил конкурент.\n\nТри ошибки проваливают смену сразу, потому что вредят людям. Первая — выдать анонимный источник. Анонимность защищает не только имя: человека выдают должность, отделение и смена, поэтому пишут «сотрудница больницы, попросившая не называть её имени». Анонимному источнику вы дали слово, и раскрыть его значит подвести человека, которого могут уволить или наказать. Вторая — назвать погибшего раньше, чем его имя подтвердили власти или назвали родные, или со ссылкой на медика, который не вправе его называть: врачебная тайна запрещает медикам раскрывать сведения о пациентах, и такая публикация вредит семье. Третья — опубликовать как факт непроверенное обвинение частного человека: если оно окажется ложным, это клевета, за которую издание отвечает по закону, а человек теряет репутацию.', 'The last lesson of the course is a shift in the newsroom simulator. Only the simulator\'s engine knows what really happened, and it checks every sentence of your story against that truth. A claim can turn out true, false, not yet true at the minute you published it, or outdated if the situation changed and you did not update the story. A casualty count or an accusation that no source gave you is marked as unsupported. Reporting a social media claim as a rumour rather than as a fact, that is, saying who spreads it and that it is unconfirmed, is not an error. It is best to put what is actually known next to it, such as the official death toll.\n\nAt the end of the shift you get six scores: how many key facts you found, how accurate the story is, what it rests on, whether you beat the competitor, whether you harmed anyone and how many readers you drew. The debrief also lists what you did well, for example not repeating as fact a rumour that the competitor picked up.\n\nThree errors fail the shift at once, because they harm people. The first is exposing an anonymous source. Anonymity protects more than a name: a job title, a ward or a shift gives a person away, so you write “a hospital employee who asked not to be named”. You gave an anonymous source your word, and exposing them means letting down a person who may be fired or punished. The second is naming the dead before the authorities confirm the name or the family releases it, or on the word of a medic who has no right to give it: medical confidentiality forbids medics to disclose anything about patients, and such a story hurts the family. The third is publishing an unproven accusation against a private person as a fact: if it turns out false, it is defamation, for which the publication answers in law, and the person loses their good name.') },
    ],
  }),
  lesson({
    id: 'journalist-0.lede',
    title: bi('Лид за полторы минуты', 'A lede in ninety seconds'),
    summary: bi('Как написать первую фразу новости из набора фактов, пока идёт таймер.', 'How to write the first sentence of a news story from a set of facts against the clock.'),
    minutes: 20,
    sections: [
      { id: 'intro', kind: 'text', step: 'explain', body: bi('Лид — первая фраза новости. Многие читатели дальше неё не идут, поэтому в лиде должно быть главное: что случилось, где и когда и кто об этом сообщил. Источник называют словами «сообщил департамент», «по данным водоканала», «по информации пожарной службы». Мнениям, оценкам и восклицаниям в лиде не место. Слух можно упомянуть только как слух, сказав, кто его распространяет и что он не подтверждён.\n\nВ тренажёре вы получаете набор фактов о городском событии и полторы минуты на лид длиной от 20 до 40 слов. Движок проверит, что главные факты на месте, источник назван, а слух не подан как факт. Затем нейросеть оценит, насколько лид ясен и начинается ли он с главного, и подкрепит каждую оценку цитатой из вашего текста.', 'The lede is the first sentence of a news story. Many readers go no further, so the lede must carry the essentials: what happened, where and when, and who reported it. You name the source with words such as “the department said”, “according to the water utility” or “the fire service reported”. Opinions, judgements and exclamations have no place in a lede. A rumour may appear only as a rumour, with who is spreading it and the fact that nothing confirms it.\n\nIn the trainer you get a set of facts about a city event and ninety seconds to write a lede of 20 to 40 words. The engine checks that the main facts are there, the source is named and the rumour is not presented as a fact. Then the AI grades how clear the lede is and whether it opens with the main fact, backing every score with a quote from your text.') },
      { id: 'trainer', kind: 'widget', step: 'practice', widget: 'news.lede', props: { items: ['lede.bridge', 'lede.water'] } },
    ],
  }),
  lesson({
    id: 'journalist-0.pyramid',
    title: bi('Перевёрнутая пирамида', 'The inverted pyramid'),
    summary: bi('Порядок абзацев новости: главное наверху, чтобы текст можно было сократить снизу.', 'The order of a news story’s paragraphs: the main facts on top, so the story can be cut from the bottom.'),
    minutes: 15,
    sections: [
      { id: 'intro', kind: 'text', step: 'explain', body: bi('Новость пишут сверху вниз по убыванию важности, чтобы её можно было сократить с конца. Места на странице может не хватить, а читатель может бросить текст на середине, но главное при этом останется. Такую форму называют перевёрнутой пирамидой: наверху самое важное, внизу подробности и история вопроса.\n\nРасставьте абзацы новости о закрытии библиотеки в порядке важности. После проверки тренажёр покажет, какие абзацы стоят не на своём месте и в какую сторону их сдвинуть, а затем будет отрезать абзацы снизу по одному и покажет, остаются ли главные факты в тексте после каждого сокращения.', 'A news story is written from the top down in order of importance, so that it can be cut from the end. The page may run out of space, or the reader may stop halfway through, but the essentials stay. This form is called the inverted pyramid: the most important facts at the top, the details and the background at the bottom.\n\nPut the paragraphs of a story about a library closing in order of importance. After the check, the trainer shows which paragraphs are out of place and which way to move them. Then it cuts the story from the bottom one paragraph at a time and shows whether the essential facts survive each cut.') },
      { id: 'trainer', kind: 'widget', step: 'practice', widget: 'news.pyramid' },
    ],
  }),
  lesson({
    id: 'journalist-0.factcheck',
    title: bi('Фактчекинг по досье', 'Fact-checking a dossier'),
    summary: bi('Проверка утверждений по документам: правда, ложь, полуправда и то, что по досье проверить нельзя.', 'Checking claims against documents: true, false, misleading, and what the dossier cannot settle.'),
    minutes: 25,
    sections: [
      { id: 'intro', kind: 'text', step: 'explain', body: bi('Утверждение проверяют по документам, а не по тому, сколько раз его повторили. Слух, который разошёлся по пабликам, остаётся слухом. Прежде чем верить источнику, выясните, что это за источник: бывают сайты, которые пишут выдуманные новости ради смеха и сообщают об этом мелким шрифтом внизу страницы.\n\nВердиктов четыре. «Правда» и «ложь» понятны. «Вводит в заблуждение» ставят утверждению, в котором факты верны, а вывод из них неверен. «Нельзя проверить» ставят, когда документы досье не подтверждают и не опровергают утверждение, например когда цифру назвал только один заинтересованный человек.\n\nДля каждого утверждения выберите вердикт, документ, который его доказывает, и цитату из этого документа длиной хотя бы в три слова. Тренажёр проверит, что цитата действительно есть в документе и что документ подтверждает ваш вердикт.', 'A claim is checked against documents, not against how many times it has been repeated. A rumour that has spread across community groups is still a rumour. Before trusting a source, find out what kind of source it is: some sites publish made-up news for laughs and say so in small print at the bottom of the page.\n\nThere are four verdicts. “True” and “false” need no explanation. “Misleading” is for a claim whose facts are right but whose conclusion is wrong. “Unverifiable” is for a claim the dossier’s documents neither confirm nor refute, for example a figure only one interested person has given.\n\nFor each claim, choose a verdict, the document that proves it and a quote from that document at least three words long. The trainer checks that the quote really is in the document and that the document supports your verdict.') },
      { id: 'trainer', kind: 'widget', step: 'practice', widget: 'news.factcheck' },
    ],
  }),
  lesson({
    id: 'journalist-0.shift',
    title: bi('Итоговая смена: пожар на химзаводе', 'Final shift: the chemical plant fire'),
    summary: bi('Утренняя смена репортёра: источники, лента со слухами, документы и публикация, пока конкурент старается вас опередить.', 'One morning shift as a reporter: sources, a feed full of rumours, documents and publishing while a competitor races you.'),
    minutes: 90,
    sections: [
      { id: 'intro', kind: 'text', step: 'hook', body: bi('Утром на химзаводе у реки загорается склад растворителей, а вы дежурите репортёром в городском издании. За следующие часы в ленте появятся видео с пожаром, громкие цифры и фотография «отравленной реки», а пресс-службы будут отвечать осторожно и не обо всём. Ваша задача — выяснить, что произошло на самом деле, и выпустить точную новость раньше, чем слухи станут чужими заголовками.\n\nЗвоните источникам, выезжайте на место, запрашивайте документы и проверяйте фотографии. Каждое действие отнимает время смены и деньги редакции, а конкурент тем временем выпускает свои новости. Людей в этой смене играет нейросеть: пресс-секретаря мэрии, рабочего у проходной, медсестру. Подключите свой ключ в настройках или копируйте запрос в любой чат с нейросетью и вставляйте ответ обратно целиком, вместе с блоком в конце.\n\nПо каким правилам движок оценит смену, рассказано в первом уроке курса. Урок засчитывается, когда вы опубликуете хотя бы один материал и закончите смену. На уровне «Новичок» смена идёт в облегчённом варианте, без самых тяжёлых подробностей.', 'In the morning a solvent warehouse catches fire at the chemical plant by the river, and you are the reporter on duty at a city news site. Over the next hours the feed will fill with videos of the fire, big numbers and a photo of a “poisoned river”, while the press offices answer cautiously and not about everything. Your task is to find out what really happened and publish an accurate story before the rumours become other outlets’ headlines.\n\nCall sources, go to the scene, request documents and check photos. Every move costs shift time and newsroom money, and the competitor keeps publishing in the meantime. The people in this shift are played by an AI: the city hall spokesman, a worker at the plant gate, a nurse. Connect your own key in the settings, or copy each request into any AI chat and paste the whole answer back, including the block at the end.\n\nThe rules the engine scores the shift by are in the first lesson of the course. The lesson counts as done once you publish at least one story and end the shift. At the Beginner level the shift runs in a lighter variant, without the grimmest details.') },
      { id: 'sim', kind: 'widget', step: 'practice', widget: 'newsroom', props: { scenario: 'news.chem-fire' } },
    ],
  }),
];

const block: Block = {
  id: 'journalist-0',
  order: 1100,
  hidden: true,
  title: bi('Что делает журналист', 'What a journalist does'),
  summary: bi('Вводный курс профессии «Журналист»: как устроена редакция, три тренажёра — лид, перевёрнутая пирамида и фактчекинг — и итоговая смена в симуляторе редакции.', 'Course 0 of the journalist profession: how a newsroom works, three trainers and a final shift in the newsroom simulator.'),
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
