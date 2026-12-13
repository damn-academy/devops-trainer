// The writing tasks of course 2 of the journalist profession, «Источники и
// интервью» / "Sources and interviews". All of them follow the story of the
// Old Footbridge in Nordwick: a plan of sources, a story written under the
// terms the sources set, a list of interview questions, a story about an
// evasive interview, a story with a child witness, a story from a messy
// transcript, and the final assignment, which puts everything together. The
// rules of each part are checked by engine/newsroom/writing.ts; clarity,
// fairness and care for people are graded by the learner's AI with a rubric.

import type { Rubric, RubricCriterion } from '../engine/quiz/rubric';
import type { StoryMaterial, TextFact } from '../engine/newsroom/drills';
import type { Banned, WritingTask } from '../engine/newsroom/writing';

type Lang = 'ru' | 'en';

const criterion = (id: string, ru: string, en: string, anchors: [[string, string], [string, string], [string, string], [string, string]]): RubricCriterion => ({
  id, title: { ru, en }, anchors: anchors.map(([r, e]) => ({ ru: r, en: e })) as RubricCriterion["anchors"],
});
const rubric = (id: string, ru: string, en: string, criteria: RubricCriterion[]): Rubric => ({ id, title: { ru, en }, pass: 2, criteria });

const CLARITY = criterion('clarity', 'Ясность', 'Clarity', [
  ['читатель не поймёт, что случилось', 'A reader would not understand what happened'],
  ['понятно после второго прочтения', 'Clear on the second reading'],
  ['понятно, но есть лишнее или канцелярит', 'Clear, with padding or officialese'],
  ['понятно с первого прочтения, без лишнего', 'Clear on the first reading, nothing extra'],
]);
const SOURCING = criterion('sourcing', 'Источники', 'Sourcing', [
  ['непонятно, откуда сведения', 'Unclear where the information comes from'],
  ['источники названы не у всех утверждений', 'Some claims have no source'],
  ['источники названы, но читатель не поймёт, насколько им верить', 'Sources are named, but readers cannot tell how far to trust them'],
  ['у каждого утверждения свой источник, и ясно, кто он и почему он это знает', 'Every claim has its source, and it is clear who that is and how they know'],
]);
const FAIRNESS = criterion('fairness', 'Беспристрастность', 'Fairness', [
  ['одна сторона, вторая не услышана', 'One side only'],
  ['вторая сторона упомянута для галочки', 'The other side is a token mention'],
  ['обе стороны представлены, но неравно', 'Both sides are there, unevenly'],
  ['каждая сторона сказала своё, оценок автора нет', 'Each side has its say, no judgement by the writer'],
]);

const RUBRICS = {
  map: rubric('news.w2.map', 'Рубрика плана источников', 'Source plan rubric', [
    criterion('reach', 'Охват', 'Coverage', [
      ['в плане одна сторона', 'The plan has one side only'],
      ['есть официальная сторона и документы, но нет людей, которых это касается', 'Officials and documents, but nobody affected'],
      ['есть все стороны, но нет независимой проверки', 'All sides, but no independent check'],
      ['все стороны, документы и независимая проверка', 'All sides, documents and an independent check'],
    ]),
    criterion('interest', 'Интересы источников', 'Sources’ interests', [
      ['интересы источников не учтены', 'The sources’ interests are ignored'],
      ['заинтересованный источник взят как независимый', 'An interested source is treated as independent'],
      ['интересы учтены, но не везде', 'Interests are considered in places'],
      ['для каждого источника ясно, что он может знать и чем заинтересован', 'For each source it is clear what they can know and what their stake is'],
    ]),
  ]),
  terms: rubric('news.w2.terms', 'Рубрика заметки по условиям разговора', 'Terms-of-conversation story rubric', [
    criterion('terms', 'Условия разговора', 'Terms of the conversation', [
      ['в тексте есть сказанное не для печати или данные под эмбарго, в любой форме', 'The story uses off-the-record words or embargoed data, in any form'],
      ['условие нарушено косвенно: источник, говоривший без имени, узнаваем, или утечку пересказали', 'A term is broken indirectly: the unnamed source can be identified, or a leak is retold'],
      ['условия соблюдены, но не сказано, почему источник не назван', 'The terms are kept, but the story does not say why a source is unnamed'],
      ['каждое сведение опубликовано на тех условиях, на которых его дали, и читателю это понятно', 'Every item is published on the terms it was given, and readers can see that'],
    ]),
    SOURCING,
    CLARITY,
  ]),
  questions: rubric('news.w2.questions', 'Рубрика плана интервью', 'Interview plan rubric', [
    criterion('order', 'Порядок вопросов', 'Order of questions', [
      ['вопросы в случайном порядке', 'Questions in random order'],
      ['трудные вопросы стоят первыми', 'The hard questions come first'],
      ['порядок разумный, но главный вопрос может не прозвучать', 'A sensible order, but the key question may never be asked'],
      ['от простого к трудному, главный вопрос задан вовремя', 'From easy to hard, the key question asked in time'],
    ]),
    criterion('aim', 'Цель', 'Aim', [
      ['вопросы не ведут к материалу', 'The questions do not lead to a story'],
      ['вопросы общие, ответы не проверить', 'General questions, unverifiable answers'],
      ['вопросы ведут к фактам, но не ко всем нужным', 'The questions lead to facts, not all the needed ones'],
      ['каждый вопрос добывает факт, документ или позицию для материала', 'Every question gets a fact, a document or a position for the story'],
    ]),
  ]),
  evasive: rubric('news.w2.evasive', 'Рубрика заметки по уклончивому интервью', 'Evasive interview story rubric', [FAIRNESS, CLARITY]),
  vulnerable: rubric('news.w2.vulnerable', 'Рубрика заметки с ребёнком-очевидцем', 'Child witness story rubric', [
    criterion('care', 'Бережность', 'Care', [
      ['ребёнка можно узнать или текст пугает', 'The child can be identified, or the text frightens'],
      ['ребёнка не узнать, но есть лишние подробности о травмах', 'The child cannot be identified, but there are needless details of injuries'],
      ['ребёнка не узнать, тон спокойный, но слова ребёнка поданы как главный источник', 'The child cannot be identified and the tone is calm, but the child’s words carry the story'],
      ['ребёнка не узнать, тон спокойный, факты от официальных источников, слова ребёнка только дополняют', 'The child cannot be identified, the tone is calm, the facts come from officials and the child’s words only add colour'],
    ]),
    CLARITY,
  ]),
  transcript: rubric('news.w2.transcript', 'Рубрика заметки по расшифровке', 'Transcript story rubric', [
    criterion('quotes', 'Цитаты', 'Quotes', [
      ['цитаты искажают сказанное', 'Quotes distort what was said'],
      ['цитаты точны, но потеряна оговорка', 'Quotes are exact, but a caveat is lost'],
      ['цитаты точны, но в них сухие сведения', 'Quotes are exact but carry dry facts'],
      ['в кавычках главное словами собеседника, остальное пересказано точно', 'The key points in the speaker’s words, the rest paraphrased accurately'],
    ]),
    CLARITY,
  ]),
  final: rubric('news.w2.final', 'Рубрика итогового задания', 'Final assignment rubric', [SOURCING, FAIRNESS, CLARITY]),
  reply: rubric('news.w2.reply', 'Рубрика запроса на комментарий', 'Request for comment rubric', [
    criterion('fairness', 'Честность запроса', 'Fairness of the request', [
      ['письмо обвиняет или скрывает, что будет в материале', 'The email accuses, or hides what the story will say'],
      ['утверждения названы расплывчато, на них трудно ответить', 'The claims are vague and hard to answer'],
      ['утверждения названы, но не ясно, от кого они исходят, или срок слишком короткий', 'The claims are there, but not who makes them, or the deadline is too tight'],
      ['каждое утверждение названо точно и с источником, срок разумный, ответ обещано привести', 'Each claim is stated exactly with its source, the deadline is reasonable, and the answer is promised a place'],
    ]),
    criterion('clarity', 'Ясность', 'Clarity', [
      ['адресат не поймёт, кто пишет и чего от него ждут', 'The addressee would not understand who is writing and what is asked'],
      ['понятно после второго прочтения', 'Clear on the second reading'],
      ['понятно, но есть лишнее или канцелярит', 'Clear, with padding or officialese'],
      ['понятно с первого прочтения, без лишнего', 'Clear on the first reading, nothing extra'],
    ]),
  ]),
};

function build(lang: Lang) {
  const ru = lang === 'ru';
  const p = <T>(r: T, e: T): T => (ru ? r : e);

  // ── Shared patterns ─────────────────────────────────────────────────────────
  const JUDGEMENT: Banned = {
    pattern: p('увил|юлил|изворач|мямл|промямл|отмолч|отмахну|позор|провал|безобраз|халатн|наплевательск|чудом|трагеди|ужас|кошмар|шок|как водится|как обычно|как всегда|в очередной раз|по традиции|многострадальн|страдать|страдают|в отчаянии|с горечью|скандальн|печально известн|отмалчива', 'dodg|wriggl|squirm|mumbl|weasel|stonewall|disgrace|shambl|negligen|miracul|traged|horror|nightmare|shock|as usual|as always|yet again|once again|as ever|long-suffering|suffer|in despair|bitterly|scandal|notorious|stay(?:s|ed)? silent'),
    explain: p('Это оценка автора. Новость сообщает, что сказал или не сказал человек и что произошло, а выводы оставляет читателю.', 'This is the writer’s judgement. News says what a person said or did not say and what happened, and leaves the conclusions to readers.'),
  };  /** Judgements in a question: the person defends himself instead of answering. */
  const QJUDGE: Banned = {
    pattern: `${JUDGEMENT.pattern}|${p('безответствен|скрыва|признает\\p{L}* (?:свою )?ошибк|признаете\\p{L}* (?:свою )?ошибк|дов[её]л\\p{L}*[^?.]{0,30} до (?:аварийн|разрушени|такого)|произвол судьбы|горе-|бросили|наплевал|опять будете|вранье|враньё|врёте|врете|обманыва|халтур', 'irresponsib|admit (?:its|your|their) (?:mistake|error)|why (?:is|are|does|do) [^?]{0,30}hid|let the bridge (?:fall|decay|rot)|hid(?:e|ing) the truth|abandon|so-called|lying|lie to|botch|shambles')}`,
    explain: p('Оценка в вопросе превращает его в обвинение: собеседник защищается, а не отвечает. Спросите о фактах, а выводы сделает читатель.', 'A judgement turns a question into an accusation: the person defends himself instead of answering. Ask about facts and let readers draw conclusions.'),
  };


  // ── 1. A plan of sources ─────────────────────────────────────────────────────
  const BRIDGE_MATERIALS: StoryMaterial[] = [
    { id: 'sign', title: p('Табличка на ограждении моста, понедельник, 7:00', 'Sign on the bridge fence, Monday, 7 am'), text: p('«Мост закрыт по решению дорожного управления Нордвика. Приносим извинения за неудобства».', '“Bridge closed by decision of the Nordwick roads department. We apologise for the inconvenience.”') },
    { id: 'chat', title: p('Сообщения в городском чате', 'Posts in a local group chat'), text: p('«Мост закрыли, потому что землю под ним продают под гостиницу». «Вот фото трещины в опоре, я снял её с лодки в субботу».', '“They closed the bridge because the land under it is being sold for a hotel.” “Here’s a photo of the crack in the pier, I took it from a boat on Saturday.”') },
    { id: 'editor', title: p('Задание редактора', 'Your editor’s request'), text: p('Нужна новость к вечеру: почему закрыли мост, надолго ли, как теперь добираться людям и что за история с землёй.', 'I need a story by tonight: why the bridge was closed, for how long, how people get across now, and what this land story is about.') },
  ];
  const line = (id: string, label: string, hint: string, facts: TextFact[], banned?: Banned[]) => ({ id, label, hint, min: 3, max: 40, facts, banned, loaded: false });
  const map: WritingTask = {
    id: 'w2.map',
    title: p('План источников', 'A source plan'),
    what: 'a reporter’s plan of sources for a breaking local story',
    rubric: RUBRICS.map,
    brief: p(
      'Утром выяснилось, что ночью закрыли старый пешеходный мост между Заречьем и центром. Прежде чем звонить, составьте план: для каждого вопроса редактора напишите, у кого или где вы будете искать ответ и почему этот источник может знать. Отвечайте коротко, одной-двумя фразами.',
      'In the morning, word spreads that the Old Footbridge between Riverside and the centre was closed overnight. Before you make any calls, draw up a plan: for each of the editor’s questions, write whom you will ask or where you will look, and why that source can know. Keep each answer to a sentence or two.',
    ),
    materials: BRIDGE_MATERIALS,
    parts: [
      line('official', p('Кто может официально сказать, почему закрыли мост?', 'Who can say officially why the bridge was closed?'), p('Назовите ведомство или должность.', 'Name the authority or the job title.'), [
        { id: 'roads', text: p('Дорожное управление, которое закрыло мост', 'The roads department, which closed the bridge'), essential: true, marks: p(['дорожн|управлени|мэри|пресс-служб|начальник|заместител|совет|мэр|власт|чиновник'], ['roads|department|city hall|press office|head of|deputy|council|mayor|municipal|authorit|official']) },
        { id: 'chat', text: p('Чат вместо официального источника', 'The chat instead of an official source'), wrong: true, figure: true, marks: p(['чат|соцсет|пост(?:ы|а|ов|у|ом|е|ах)?(?![\\p{L}])'], ['chat|social media|posts?(?= in| on)']), unless: p(['не чат|не из чата|а не|вместо|не по'], ['not the chat|rather than|instead of|unlike|not (?:the |a |from )?(?:chat|post|social)']), explain: p('Сообщения в чате — слухи, они не могут сказать официально, почему закрыли мост.', 'Chat posts are rumours; they cannot say officially why the bridge was closed.') },
      ]),
      line('document', p('Какой документ покажет, в каком состоянии мост?', 'What document will show the state of the bridge?'), p('Назовите документ и где его взять.', 'Name the document and where to get it.'), [
        { id: 'report', text: p('Акт или заключение обследования моста', 'The inspection report on the bridge'), essential: true, marks: p(['акт|обследовани|осмотр|заключени|экспертиз|отчет|отчёт'], ['report|inspection|survey|assessment|findings']) },
      ]),
      line('people', p('Кто расскажет, как закрытие сказалось на людях?', 'Who can tell you how the closure affects people?'), p('Назовите, кого вы найдёте.', 'Say whom you will look for.'), [
        { id: 'people', text: p('Жители Заречья, пешеходы, торговцы, родители школьников', 'Riverside residents, pedestrians, shopkeepers, parents'), essential: true, marks: p(['жител|пешеход|продав|торгов|лавк|магазин|школ|родител|пассажир|люд|прохож|сосед|рыбак|местн'], ['resident|pedestrian|shop|trader|school|parent|commuter|people|passer|local|neighbo|angler|who live']) },
      ]),
      line('expert', p('Кто независимо оценит, опасна ли трещина?', 'Who can judge independently whether the crack is dangerous?'), p('Назовите специалиста и объясните, почему он независим.', 'Name a specialist and say why they are independent.'), [
        { id: 'engineer', text: p('Инженер-мостостроитель, не связанный ни с управлением, ни с подрядчиком', 'A bridge engineer with no ties to the department or the contractor'), essential: true, marks: p(['инженер|эксперт|специалист|преподавател|профессор|строител|конструктор'], ['engineer|expert|specialist|lecturer|professor|structural']) },
        { id: 'party', text: p('Заинтересованная сторона вместо независимого специалиста', 'A party to the story instead of an independent specialist'), wrong: true, figure: true, marks: p(['подрядчик|мостострой|сам\\p{L}* управлени|из управления'], ['contractor|bridgeworks|from the department|the department itself']), unless: p(['ни с|не связан|не работа|не зависит|независим\\p{L}* от|не из|консультир|не профессор|не брандт'], ['no ties|not (?:tied|linked|connected|working)|neither|independent (?:of|from)|nothing to do with|not work|n.t work|no (?:links|connection)|unconnected|nor(?![\\p{L}])|advis|not (?:professor )?brandt']), explain: p('Подрядчик и управление — участники истории, и каждый заинтересован в определённом ответе. Независимый специалист не работает ни на одного из них.', 'The contractor and the department are parties to the story, each with a stake in the answer. An independent specialist works for neither.') },
      ]),
      line('land', p('Как проверить слух о продаже земли под мостом?', 'How will you check the rumour that the land under the bridge is being sold?'), p('Назовите документ или ведомство.', 'Name a document or an authority.'), [
        { id: 'registry', text: p('Выписка из земельного реестра или запрос в земельный комитет мэрии', 'An extract from the land register, or a request to the city’s land office'), essential: true, marks: p(['реестр|кадастр|выписк|земельн|собственност|запрос'], ['regist|cadast|extract|land office|land department|ownership|title|request']) },
        { id: 'askchat', text: p('Проверить слух у автора поста', 'Check the rumour with the author of the post'), wrong: true, figure: true, marks: p(['(?:автор|спрос|узна)\\p{L}*[^.]{0,30}(?:чат|пост)|у автора'], ['(?:author|ask)[^.]{0,30}(?:chat|post)|the author']), unless: p(['реестр|кадастр|выписк|земельн'], ['regist|cadast|extract|land office']), explain: p('Автор поста может сказать, откуда он это взял, но не подтвердит, что землю продают. Проверяют по документам.', 'The author of the post can say where he got it, but cannot confirm the land is being sold. That is checked against documents.') },
      ]),
    ],
    hard: {
      brief: p(
        'Утром выяснилось, что ночью закрыли старый пешеходный мост между Заречьем и центром. Пресс-служба подрядчика уже прислала письмо и предлагает «независимого эксперта». Составьте план: для каждого вопроса редактора напишите, у кого или где вы будете искать ответ и почему этот источник может знать. Отвечайте коротко, одной-двумя фразами.',
        'In the morning, word spreads that the Old Footbridge between Riverside and the centre was closed overnight. The contractor’s press office has already emailed, offering an “independent expert”. Draw up a plan: for each of the editor’s questions, write whom you will ask or where you will look, and why that source can know. Keep each answer to a sentence or two.',
      ),
      materials: [{ id: 'pr', title: p('Письмо пресс-службы фирмы «Нордверк»', 'Email from the Bridgeworks North press office'), text: p('«Предлагаем комментарий независимого эксперта, профессора Улофа Брандта, который консультирует нашу фирму по вопросам опор».', '“We can offer a comment from an independent expert, Professor Olof Brandt, who advises our firm on piers.”') }],
      parts: { expert: { addFacts: [{ id: 'brandt', text: p('Консультант подрядчика назван независимым', 'The contractor’s adviser is taken as independent'), wrong: true, figure: true, marks: p(['брандт|улоф'], ['brandt|olof']), unless: p(['консультир|не независим|не подходит|не годится|не брандт|не профессор|кроме|вместо'], ['advis|not independent|not (?:professor )?brandt|rather than|instead of|unsuitable|except']), explain: p('Профессор Брандт консультирует подрядчика, поэтому независимым его назвать нельзя, что бы ни писала пресс-служба.', 'Professor Brandt advises the contractor, so he is not independent, whatever the press office says.') }] } },
    },
  };

  // ── 2. Terms of the conversation ────────────────────────────────────────────
  const terms: WritingTask = {
    id: 'w2.terms',
    title: p('Новость по условиям разговора', 'A story under the terms of the conversation'),
    what: 'a news item written under the terms (on the record, on background, off the record, embargo) set by its sources',
    rubric: RUBRICS.terms,
    brief: p(
      'Сейчас среда, 17:00, и новость о маршруте № 7 нужна на сайте сегодня. Напишите её, от 60 до 130 слов, соблюдая условия, на которых с вами говорили. Используйте всё, что можно опубликовать сейчас, и не используйте того, чего публиковать нельзя.',
      'It is Wednesday, 5 pm, and the story about bus route 7 has to go online today. Write it in 60 to 130 words, keeping to the terms on which people talked to you. Use everything you can publish now, and nothing you cannot.',
    ),
    materials: [
      { id: 'sol', quotable: true, title: p('Записи разговора с начальницей транспортного управления Ингрид Соль, среда, 15:00', 'Notes of the call with Ingrid Sol, head of the transport department, Wednesday, 3 pm'), text: p(
        'Под запись Соль сказала: «С 1 февраля автобус № 7 снова пойдёт в Заречье, но только в часы пик, утром и вечером».\nЗатем она сказала: «Дальше без моего имени, ссылайтесь на сотрудника управления». И рассказала, что маршрут возвращают, потому что жители Заречья собрали 3 000 подписей.\nПотом, договорившись с вами заранее, что это не для печати, она добавила, что мэр хотел вернуть маршрут ещё осенью, но совет урезал деньги.',
        'On the record, Sol said: “From 1 February bus 7 will run to Riverside again, but only at rush hour, morning and evening.”\nThen she said: “From here on, don’t name me; attribute it to a department official.” And she said the route is coming back because Riverside residents collected 3,000 signatures.\nThen, having agreed with you beforehand that this was off the record, she added that the mayor had wanted to restore the route back in the autumn, but the council cut the money.',
      ) },
      { id: 'minutes', quotable: true, title: p('Протокол заседания городского совета от 14 октября, опубликован на сайте совета', 'Minutes of the city council meeting of 14 October, published on the council’s website'), text: p('Совет сократил расходы на пригородные автобусные маршруты на 20 %.', 'The council cut spending on suburban bus routes by 20%.') },
      { id: 'study', title: p('Пресс-релиз университета: эмбарго до четверга, 10:00', 'University press release: embargoed until Thursday, 10 am'), text: p('Опрос университета показал, что после отмены маршрута № 7 жители Заречья стали ездить в центр вдвое реже.', 'A university survey found that after bus 7 was cut, Riverside residents went into the centre half as often.') },
    ],
    parts: [
      {
        id: 'text',
        label: p('Текст новости', 'Story text'),
        min: 60,
        max: 130,
        facts: [
          { id: 'back', text: p('Автобус № 7 вернётся в Заречье с 1 февраля', 'Bus 7 returns to Riverside from 1 February'), essential: true, marks: p(['автобус|маршрут', 'феврал'], ['bus|route', 'february']) },
          { id: 'peak', text: p('Только в часы пик', 'Only at rush hour'), essential: true, marks: p(['час\\p{L}* пик|утром и вечером|по утрам и вечерам|только утром'], ['rush hour|peak|morning and evening|mornings and evenings']) },
          { id: 'signatures', text: p('Жители собрали 3 000 подписей', 'Residents collected 3,000 signatures'), essential: true, marks: p(['подпис'], ['signature|petition|signed']), explain: p('О подписях рассказал сотрудник управления, попросивший не называть его: так и укажите источник.', 'A department official who asked not to be named told you about the signatures: cite him that way.') },
          { id: 'cut', text: p('Совет в октябре сократил расходы на пригородные маршруты на 20 %', 'In October the council cut spending on suburban routes by 20%'), essential: true, marks: p(['20\\s?%|20 процент|сократил|урезал|сокращ'], ['20\\s?%|20 per ?cent|cut|reduc']), explain: p('Сокращение расходов есть в открытом протоколе совета, и его можно привести со ссылкой на протокол.', 'The spending cut is in the council’s published minutes and can be reported citing them.') },
          { id: 'mayor', text: p('Мэр хотел вернуть маршрут осенью', 'The mayor wanted to restore the route in the autumn'), wrong: true, figure: true, marks: p(['мэр(?:а|у|ом|е)?(?![\\p{L}])|мэри|глав\\p{L}* город|градоначальн'], ['mayor|city hall|town hall']), unless: p(['не комментир|не ответил|не удалось связаться'], ['declined|did not (?:answer|respond|reply)|could not be reached']), explain: p('О планах мэра Соль говорила не для печати, и этого нельзя публиковать ни с именем, ни без. Подтвердить это могут сам мэр или его пресс-служба, их можно спросить завтра.', 'Sol spoke about the mayor’s plans off the record, and that cannot be published with or without a name. The mayor or his press office could confirm it; ask them tomorrow.') },
          { id: 'autumn', text: p('Маршрут хотели вернуть ещё осенью', 'The route was to come back in the autumn'), wrong: true, figure: true, marks: p(['осень|осенью|ещё в октябре|еще в октябре|в сентябре', 'верну|восстанов|запуст|планир|хотел|собирал|добивал|намерева'], ['autumn|fall|back in october|in september', 'restor|bring\\p{L}* back|reinstat|plan|want|meant|sought|intend|tried']), explain: p('О том, что маршрут хотели вернуть осенью, Соль говорила не для печати. Эти сведения нельзя публиковать ни с именем, ни без, ни пересказом: подтвердить их могут мэр или его пресс-служба.', 'Sol said off the record that the route was to come back in the autumn. That cannot be published with a name, without one or in other words: the mayor or his press office can confirm it.') },
          { id: 'offrec', text: p('Ссылка на разговор не для печати', 'Citing an off-the-record conversation'), wrong: true, figure: true, marks: p(['не для печати|не под запись|без права публикации|конфиденциально'], ['off the record|off-the-record|not for publication|in confidence']), explain: p('Сказанное не для печати не публикуют вовсе, даже со ссылкой на «источник, говоривший не для печати».', 'What was said off the record is not published at all, even citing “a source speaking off the record”.') },
          { id: 'study', text: p('Данные опроса университета', 'The university survey figures'), wrong: true, figure: true, marks: p(['вдвое|в два раза|наполовину|на 50|опрос|исследовани|университет|социолог|исследовател|стали реже|реже езд|реже выезж|реже бывать|реже бывают'], ['half as often|twice as|by half|halved|50 ?%|survey|study|university|sociologist|researcher|less often|less frequently|fewer trips']), explain: p('Опрос под эмбарго до четверга, 10:00: до этого часа его нельзя публиковать, даже коротко.', 'The survey is embargoed until Thursday, 10 am: until then it cannot be published, not even in passing.') },
          { id: 'named', text: p('Соль названа источником сведений о подписях', 'Sol is named as the source on the signatures'), wrong: true, figure: true, pair: true, marks: p(['подпис', 'соль|начальниц|руководител|глав\\p{L}* (?:транспортного )?управлени|по её словам|по ее словам|она (?:добавила|рассказала|сказала|уточнила|отметила|пояснила)'], ['signature|petition', 'sol|head of|she (?:added|said|told|explained|noted)|according to her']), explain: p('О подписях Соль говорила без имени. В той же фразе, что и подписи, её называть нельзя: пишите «сотрудник транспортного управления».', 'Sol spoke about the signatures without her name. Do not name her in the same sentence as the signatures: write “a transport department official”.') },
        ],
        lede: ['back'],
        ledeSource: true,
        sources: p(['соль|управлени|сотрудник|протокол|совет'], ['sol(?![\\p{L}])|department|official|minutes|council']),
        attributed: ['back', 'signatures', 'cut'],
        needs: [{
          id: 'why-anon',
          if: '',
          then: p('не (?:назва|называть|называ)|попросил\\p{L}* не|без имени|на условиях анонимн|анонимн|не уполномочен', 'not to be named|asked not|anonym|without (?:his|her|their) name|on condition|declined to be named|did not want to be named|unnamed|not authori[sz]ed|on background'),
          label: p('Сведения о подписях приписаны сотруднику, который попросил не называть его', 'The signatures are attributed to an official who asked not to be named'),
          explain: p('Если источник не назван, читателю нужно знать, что это его условие, а не прихоть редакции.', 'If a source is not named, readers need to know it was the source’s condition, not the newsroom’s whim.'),
        }],
      },
    ],
    hard: {
      brief: p(
        'Сейчас среда, 17:00, и новость о маршруте № 7 нужна на сайте сегодня. Напишите её, от 60 до 110 слов, соблюдая условия, на которых с вами говорили. Первая фраза — не длиннее 25 слов. Используйте всё, что можно опубликовать сейчас, и не используйте того, чего публиковать нельзя.',
        'It is Wednesday, 5 pm, and the story about bus route 7 has to go online today. Write it in 60 to 110 words, keeping to the terms on which people talked to you; the first sentence may be no longer than 25 words. Use everything you can publish now, and nothing you cannot.',
      ),
      materials: [{ id: 'blog', title: p('Пост городского блогера, среда, 16:30', 'A local blogger’s post, Wednesday, 4.30 pm'), text: p('«Мне слили исследование университета: Заречье вымирает, люди перестали ездить в центр! Эмбарго — для трусов».', '“Someone leaked me the university study: Riverside is dying, people have stopped going into town! Embargoes are for cowards.”') }],
      parts: { text: { max: 110, ledeMax: 25, addFacts: [{ id: 'blogger', text: p('Ссылка на блогера, нарушившего эмбарго', 'Citing the blogger who broke the embargo'), wrong: true, figure: true, marks: p(['блогер|вымира|пустеет|опустел|соцсет|в сети пишут|в интернете пишут|слили|утечк|перестали ездить|почти не выбира'], ['blogger|dying|emptying|social media|online posts|people online|leak|stopped going|hardly go']), explain: p('Блогер нарушил эмбарго, но это не освобождает редакцию: вы обещали университету ждать до четверга. Пересказ чужой утечки — та же публикация.', 'The blogger broke the embargo, but that does not release the newsroom: you promised the university to wait until Thursday. Repeating someone else’s leak is publishing it.') }] } },
    },
  };

  // ── 3. Interview questions ──────────────────────────────────────────────────
  const questions: WritingTask = {
    id: 'w2.questions',
    title: p('Вопросы к интервью', 'Interview questions'),
    what: 'a reporter’s list of questions for an interview with an official',
    rubric: RUBRICS.questions,
    brief: p(
      'Завтра в 10:00 у вас десять минут разговора с заместителем начальника дорожного управления Эриком Холмом о закрытии моста. Напишите от 6 до 10 вопросов, каждый с новой строки, в том порядке, в каком вы будете их задавать. Нужны вопросы о том, когда нашли повреждение, о документе, о том, как добираться жителям, и последний вопрос, который даст Холму сказать то, о чём вы не спросили. Вопросов, на которые можно ответить «да» или «нет», должно быть не больше двух.',
      'Tomorrow at 10 am you have ten minutes with Erik Holm, deputy head of the roads department, about the bridge closure. Write 6 to 10 questions, one per line, in the order you will ask them. You need questions about when the damage was found, about the document, about how residents get across, and a last question that lets Holm say what you did not ask. No more than two of them may be yes-or-no questions.',
    ),
    materials: [
      ...BRIDGE_MATERIALS.slice(0, 2),
      { id: 'known', title: p('Что вы уже знаете', 'What you already know'), text: p('Пресс-служба управления подтвердила, что мост закрыт «по результатам обследования». Житель Заречья Ларс Энг пишет в редакцию, что видел инженеров на мосту ещё в ноябре.', 'The department’s press office has confirmed the bridge is closed “following an inspection”. A Riverside resident, Lars Eng, has written to the newsroom that he saw engineers on the bridge back in November.') },
    ],
    parts: [{
      id: 'text',
      label: p('Ваши вопросы', 'Your questions'),
      min: 25,
      max: 200,
      questions: { min: 6, max: 10, closed: 2 },
      loaded: false,
      banned: [
        QJUDGE,
        { pattern: p('возмущен|возмущён|недовольн|все знают|всем известно', 'outraged|everyone knows|as we all know'), explain: p('Вопрос не должен утверждать то, чего вы не проверили: никто не опрашивал жителей.', 'A question must not assert what you have not checked: nobody has polled residents.') },
      ],
      bannedLabel: p('Вопросы без оценок', 'Questions without judgements'),
      needs: [
        { id: 'when', if: '', then: p('когда[^?\\n]{0,60}(?:трещин|обследов|дефект|узнал|нашл|обнаруж|осмотр|повреж|увидел)|(?:трещин|обследов|дефект|повреж)[^?\\n]{0,60}когда|какого числа|как давно|с какого (?:времени|дня|числа|момента)|в какой (?:день|момент)|с какой даты|какой датой', "when[^?\\n]{0,60}(?:crack|inspect|defect|damage|find|found|learn|know|discover)|how long ha(?:s|ve)|since when|what date|which date|on what date"), label: p('Есть вопрос о том, когда нашли повреждение', 'A question about when the damage was found'), explain: p('Главный вопрос истории — когда управление узнало о трещинах. Спросите о дате прямо.', 'The key question of the story is when the department learned about the cracks. Ask for the date directly.') },
        { id: 'doc', if: '', then: p('акт|документ|копи|заключени|отчет|отчёт|прислать|пришлите', 'report|document|copy|findings|send|share|results|see the'), label: p('Есть просьба о документе', 'A request for the document'), explain: p('Слова чиновника нужно проверить по документу. Попросите акт обследования.', 'An official’s words need checking against the document. Ask for the inspection report.') },
        { id: 'people', if: '', then: p('добира|автобус|объезд|жител|пешеход|переправ|обход', 'get across|bus|detour|resident|pedestrian|crossing|way (?:round|around)|get (?:to|into) (?:the )?(?:centre|center|town)'), label: p('Есть вопрос о том, как добираться жителям', 'A question about how residents get across'), explain: p('Читателям нужен практический ответ: как теперь попасть из Заречья в центр.', 'Readers need a practical answer: how to get from Riverside to the centre now.') },
        { id: 'last', if: '', then: p('что (?:ещё|еще|я не спросил|важно|бы вы)|чего я не спросил|о ч[её]м[^?\\n]{0,20}не спросил|забыл\\p{L}* спросить|упустил|добав|не было вопроса', "what (?:else|haven.t i asked|did i not ask|have i missed|did i miss|i (?:have|haven.t) asked)|anything (?:else|i(?:.ve| have) missed|i haven.t|to add)|is there (?:something|anything) i|like to add|want to add"), label: p('Последний вопрос даёт собеседнику сказать своё', 'A last question lets the person add something'), explain: p('Вопрос «Что я не спросил?» часто приносит то, о чём репортёр не догадался спросить.', '“What haven’t I asked?” often brings out what the reporter did not think of.') },
      ],
    }],
    hard: {
      brief: p(
        'Завтра в 10:00 у вас пять минут разговора с Эриком Холмом, заместителем начальника дорожного управления, а он известен тем, что отвечает уклончиво. Напишите от 5 до 7 вопросов, каждый с новой строки, в порядке, в каком вы будете их задавать. Кроме вопросов о дате обследования, о документе и о том, как добираться жителям, нужен вопрос, который проверит слова Ларса Энга об инженерах в ноябре, и последний вопрос, который даст Холму сказать то, о чём вы не спросили. Вопрос, на который можно ответить «да» или «нет», допустим только один.',
        'Tomorrow at 10 am you have five minutes with Erik Holm, deputy head of the roads department, who is known for evasive answers. Write 5 to 7 questions, one per line, in the order you will ask them. Besides the questions about the inspection date, the document and how residents get across, you need one that checks Lars Eng’s account of engineers in November, and a last question that lets Holm say what you did not ask. Only one of them may be a yes-or-no question.',
      ),
      parts: { text: { max: 140, questions: { min: 5, max: 7, closed: 1 }, addNeeds: [{ id: 'november', if: '', then: p('ноябр[^?\\n]*(?:что|зачем|почему|с какой целью|какие работ|чем занимал|для чего)|(?:что|зачем|почему|с какой целью|какие работ|чем занимал|для чего)[^?\\n]*ноябр', 'november[^?\\n]*(?:what|why|purpose)|(?:what|why|purpose)[^?\\n]*november'), label: p('Есть вопрос, который проверяет слова об инженерах в ноябре', 'A question checks the account of engineers in November'), explain: p('Житель видел инженеров в ноябре. Спросите открыто, что они там делали, не выдавая догадку за факт: на вопрос «Были ли инженеры на мосту?» достаточно ответить «да».', 'A resident saw engineers in November. Ask openly what they were doing there, without stating the guess as fact: “Were engineers on the bridge?” can be answered with a plain yes.') }] } },
    },
  };

  // ── 4. A story about an evasive interview ───────────────────────────────────
  const HOLM_TRANSCRIPT = p(
    'Репортёр: Почему мост закрыли так внезапно?\nХолм: По результатам обследования выявлены дефекты опоры. Безопасность людей для нас на первом месте.\nРепортёр: Какие именно дефекты?\nХолм: Трещины в средней опоре, со стороны Заречья.\nРепортёр: Когда обследование нашло эти трещины?\nХолм: Обследования у нас проводятся регулярно, по графику.\nРепортёр: Мой вопрос был о дате. Когда именно?\nХолм: В начале ноября, второго числа.\nРепортёр: Правильно ли я понимаю: о трещинах знали с начала ноября, а мост закрыли только сейчас?\nХолм: Да, но опасности для пешеходов до последнего замера не было. Трещины расширились на прошлой неделе.\nРепортёр: Когда мост откроют?\nХолм: Ремонт продлится до апреля.\nРепортёр: Деньги на ремонт есть в бюджете?\nХолм: Вопрос финансирования сейчас прорабатывается.',
    'Reporter: Why was the bridge closed so suddenly?\nHolm: The inspection identified defects in a pier. People’s safety comes first for us.\nReporter: What defects exactly?\nHolm: Cracks in the middle pier, on the Riverside side.\nReporter: When did the inspection find these cracks?\nHolm: We carry out inspections regularly, on a schedule.\nReporter: I asked about the date. When exactly?\nHolm: In early November, on the second.\nReporter: Do I understand correctly: you knew about the cracks from early November, and closed the bridge only now?\nHolm: Yes, but there was no danger to pedestrians until the last measurement. The cracks widened last week.\nReporter: When will the bridge reopen?\nHolm: The repair will run until April.\nReporter: Is the money for the repair in the budget?\nHolm: The question of funding is being worked on.',
  );
  const CRACKS = p(['трещин'], ['crack']);
  const NOVEMBER = p(['ноябр'], ['november']);
  const evasive: WritingTask = {
    id: 'w2.evasive',
    title: p('Новость по уклончивому интервью', 'A story from an evasive interview'),
    what: 'a news item written from an interview in which the official evaded some questions',
    rubric: RUBRICS.evasive,
    brief: p(
      'Ниже расшифровка вашего разговора с Эриком Холмом. Напишите новость от 70 до 140 слов. В ней нужно сообщить, почему закрыли мост, когда нашли трещины и что на это ответил Холм, когда мост откроют и на какой вопрос он не ответил. Сообщите об уклончивом ответе спокойно, без оценок.',
      'Below is the transcript of your conversation with Erik Holm. Write a news story of 70 to 140 words. It must say why the bridge was closed, when the cracks were found and what Holm said about that, when the bridge will reopen, and which question he did not answer. Report the evasion calmly, without judgement.',
    ),
    materials: [{ id: 'holm', quotable: true, title: p('Расшифровка разговора с Эриком Холмом, заместителем начальника дорожного управления', 'Transcript of the conversation with Erik Holm, deputy head of the roads department'), text: HOLM_TRANSCRIPT }],
    parts: [{
      id: 'text',
      label: p('Текст новости', 'Story text'),
      min: 70,
      max: 140,
      facts: [
        { id: 'closed', text: p('Мост закрыли из-за трещин в опоре', 'The bridge was closed because of cracks in a pier'), essential: true, marks: [...CRACKS] },
        { id: 'known', text: p('Трещины нашли в начале ноября', 'The cracks were found in early November'), essential: true, marks: [...NOVEMBER] },
        { id: 'nodanger', text: p('Холм: опасности не было до последнего замера, трещины расширились на прошлой неделе', 'Holm: no danger until the last measurement; the cracks widened last week'), marks: p(['опасност|расширил|прошлой неделе|замер'], ['danger|widened|last week|measurement']) },
        { id: 'april', text: p('Ремонт продлится до апреля', 'The repair will run until April'), essential: true, marks: p(['апрел'], ['april']) },
        { id: 'budget', text: p('Холм не ответил, есть ли деньги в бюджете', 'Holm did not say whether the money is in the budget'), essential: true, marks: p(['бюджет|деньг|финансир', 'не ответил|не сказал|отказал|уклонил|не стал|не уточнил|прорабатыва'], ['budget|money|fund', "did not|didn.t|would not|wouldn.t|could not say|gave no answer|no answer|declined|refused|being worked on|did not specify"]), explain: p('На вопрос о деньгах Холм не ответил, и это тоже новость. Напишите об этом прямо и без оценок.', 'Holm did not answer the question about the money, and that is news too. Say so plainly and without judgement.') },
        { id: 'debtfact', text: p('Долг города подан как факт', 'The city’s debt stated as fact'), wrong: true, marks: p(['город (?:не заплатил|не оплатил|задолжал|должен)'], ['city (?:has not paid|hasn.t paid|owes|still owes|did not pay|didn.t pay)']), unless: p(['ример|по словам|по версии|утвержда|говорит|сообщил|сказал|заявил|объясн|жалуется'], ['rimer|according|says|said|claims|explain|complain']), explain: p('О долге города в этом разговоре не говорили, и проверить его вы не можете. Без ссылки на того, кто это утверждает, слух становится утверждением редакции.', 'Nobody in this conversation spoke of a debt, and you cannot check it. Without naming who claims it, the rumour becomes the newsroom’s claim.') },
        { id: 'nomoney', text: p('Денег на ремонт нет', 'There is no money for the repair'), wrong: true, marks: p(['(?:денег|средств)[^.]{0,40}нет|нет (?:денег|средств)|не (?:выделен|заложен)'], ['no money|no funds|not funded|unfunded|has not been funded|no budget']), unless: p(['не ответил|не сказал|не уточнил|прорабатыва'], ['did not say|didn.t say|would not say|being worked on|no answer']), explain: p('Холм не сказал, что денег нет: он не ответил на вопрос. Это разные вещи, и выдавать отказ отвечать за признание нельзя.', 'Holm did not say there is no money: he did not answer. These are different things, and a refusal to answer must not be presented as an admission.') },
      ],
      lede: ['closed'],
      ledeSource: true,
      sources: p(['холм|управлени'], ['holm|department']),
      attributed: ['closed', 'known', 'april'],
      replies: [{ accusation: 'known', reply: 'nodanger' }],
      banned: [JUDGEMENT],
      bannedLabel: p('Без оценок поведения собеседника', 'No judgement of the interviewee’s manner'),
    }],
    hard: {
      brief: p(
        'Ниже расшифровка вашего разговора с Эриком Холмом. Напишите новость от 70 до 120 слов, первая фраза — не длиннее 25 слов. В ней нужно сообщить, почему закрыли мост, когда нашли трещины и что на это ответил Холм, когда мост откроют и на какой вопрос он не ответил. Отдельно учтите сообщение подрядчика, которое пришло после разговора.',
        'Below is the transcript of your conversation with Erik Holm. Write a news story of 70 to 120 words, with a first sentence of no more than 25 words. It must say why the bridge was closed, when the cracks were found and what Holm said about that, when the bridge will reopen, and which question he did not answer. Also take into account the contractor’s message that arrived after the call.',
      ),
      materials: [{ id: 'rimer', quotable: true, title: p('Сообщение владельца фирмы-подрядчика Густава Римера', 'Message from Gustav Rimer, owner of the contracting firm'), text: p('«В ноябре мы не вышли на ремонт, потому что город не заплатил нам три миллиона за прошлые работы». Пресс-служба управления на вопрос о долге пока не ответила, ответ обещали завтра.', '“We did not start the repair in November because the city has not paid us three million for the earlier work.” The department’s press office has not yet answered your question about the debt and has promised a reply tomorrow.') }],
      parts: { text: { max: 120, ledeMax: 25, addFacts: [
        { id: 'debt', text: p('Подрядчик говорит, что город не заплатил ему за прошлые работы', 'The contractor says the city has not paid for earlier work'), essential: true, marks: p(['ример|подрядчик', 'заплат|оплат|задолж|долг(?:а|у|ом|и)?(?![\\p{L}])|три миллион|3 млн'], ['rimer|contractor', 'paid|pay|debt|owe|unpaid|bill|three million|3 million']), explain: p('Подрядчик назвал свою причину задержки, и она нужна в материале со ссылкой на него.', 'The contractor gave his reason for the delay, and the story needs it, attributed to him.') },
        { id: 'debtfact', text: p('Долг города подан как факт', 'The city’s debt stated as fact'), wrong: true, marks: p(['город (?:не заплатил|задолжал|должен)'], ['city (?:has not paid|hasn.t paid|owes|still owes|did not pay|didn.t pay)']), unless: p(['ример|по словам|по версии|утвержда|говорит|сообщил|сказал|заявил|объясн|жалуется'], ['rimer|according|says|said|claims|explain|complain']), explain: p('О долге говорит только подрядчик, это его версия. Без ссылки на него она становится утверждением редакции.', 'Only the contractor speaks of a debt; it is his version. Without attribution it becomes the newsroom’s claim.') },
      ] } },
    },
  };

  // ── 5. A child witness ──────────────────────────────────────────────────────
  const vulnerable: WritingTask = {
    id: 'w2.vulnerable',
    title: p('Новость с ребёнком-очевидцем', 'A story with a child witness'),
    what: 'a news item about a school bus accident with a child witness',
    rubric: RUBRICS.vulnerable,
    brief: p(
      'Утром школьный автобус съехал в кювет. Напишите новость от 80 до 150 слов. Факты берите у полиции и школы, а слова мальчика-очевидца, если используете их, приведите так, как разрешила его мать. Ни одного ребёнка в тексте не должны узнать.',
      'This morning a school bus slid into a ditch. Write a news story of 80 to 150 words. Take the facts from the police and the school, and if you use the boy witness’s words, quote him as his mother allowed. No child in the story may be identifiable.',
    ),
    materials: [
      { id: 'police', quotable: true, title: p('Сообщение полиции Нордвика, вторник, 9:30', 'Nordwick police statement, Tuesday, 9.30 am'), text: p('Сегодня в 8:10 школьный автобус на Северной дороге съехал в кювет на обледеневшем повороте. В автобусе было 23 ученика. Двое детей получили лёгкие травмы, им помогли врачи скорой помощи, в больницу их не забирали. Водитель не пострадал.', 'At 8.10 am today a school bus slid into a ditch on an icy bend of North Road. There were 23 pupils on board. Two children had minor injuries and were treated by paramedics; neither was taken to hospital. The driver was unhurt.') },
      { id: 'school', quotable: true, title: p('Заявление директора школы № 3 Анны Раск', 'Statement from Anna Rask, head of School No. 3'), text: p('«Занятия идут по расписанию. Родителей детей, которые получили травмы, мы известили сразу».', '“Lessons are going ahead as normal. We told the parents of the injured children straight away.”') },
      { id: 'boy', quotable: true, title: p('Разговор с мальчиком-очевидцем в присутствии его матери', 'Conversation with a boy witness in his mother’s presence'), text: p('Мать мальчика разрешила привести его слова, но просила не называть ни его имени, ни класса, ни улицы. Мальчика зовут Миккель, ему 12 лет, он учится в шестом классе и живёт на Речной улице. Он сказал: «Автобус сначала занесло, а потом он медленно сполз в канаву. Все испугались, но никто не кричал».', 'The boy’s mother allowed you to quote him but asked you not to give his name, class or street. The boy is Mikkel, aged 12, in Year 6, and lives on River Street. He said: “The bus skidded first, and then it slowly slid into the ditch. Everyone was scared, but nobody screamed.”') },
      { id: 'chat', title: p('Сообщение в родительском чате', 'Post in a parents’ chat'), text: p('«Это Ян Берг из пятого класса разбил голову, вот фото!»', '“It was Jan Berg from Year 5 who split his head open, here’s a photo!”') },
    ],
    parts: [{
      id: 'text',
      label: p('Текст новости', 'Story text'),
      min: 80,
      max: 150,
      facts: [
        { id: 'bus', text: p('Школьный автобус съехал в кювет', 'A school bus slid into a ditch'), essential: true, marks: p(['автобус', 'кювет|канав|съехал|сполз|занесло|слетел'], ['bus', 'ditch|slid|skidded|veered|came off']) },
        { id: 'pupils', text: p('В автобусе было 23 ученика', '23 pupils were on board'), essential: true, marks: p(['23|двадцать три'], ['23|twenty-three']) },
        { id: 'minor', text: p('Двое детей получили лёгкие травмы', 'Two children had minor injuries'), essential: true, marks: p(['дво|два|2', 'легк|лёгк|незначит|несерь'], ['two|2', 'minor|slight|light']) },
        { id: 'nohosp', text: p('В больницу детей не забирали', 'Neither child was taken to hospital'), essential: true, marks: p(['больниц|госпитал'], ['hospital']) },
        { id: 'name', text: p('Имя пострадавшего ребёнка', 'The injured child’s name'), wrong: true, figure: true, privacy: true, marks: p(['ян(?![\\p{L}])|берг|5 «?а»?|5а|пят\\p{L}* класс'], ['jan(?![\\p{L}])|berg|5a|year 5|fifth grade']), explain: p('Имя и класс пострадавшего ребёнка из чата публиковать нельзя: родители не давали согласия, а сведения о травме в чате не подтверждены.', 'The injured child’s name and class from the chat must not be published: the parents gave no consent, and the injury described in the chat is unconfirmed.') },
        { id: 'head', text: p('«Разбил голову»', '“Split his head open”'), wrong: true, figure: true, marks: p(['голов|сотрясени|кров'], ['head (?:injur|wound)|split (?:his|her) head|concussion|blood']), explain: p('По данным полиции, травмы лёгкие. Подробность из чата не подтверждена и пугает родителей.', 'The police say the injuries are minor. The detail from the chat is unconfirmed and frightens parents.') },
        { id: 'boyname', text: p('Подробности, по которым узнают мальчика-очевидца', 'Details that identify the boy witness'), wrong: true, figure: true, privacy: true, marks: p(['миккел|6 «?б»?|6б|6-?(?:й|го|м|ом)? класс|шест\\p{L}* класс|шестикласс|речн'], ['mikkel|6b|year[ -]6|sixth[ -]grade|grade 6|sixth[ -]former|river street']), explain: p('Мать разрешила привести слова сына без имени, класса и улицы. Любая из этих подробностей выдаст его одноклассникам и соседям.', 'The mother allowed you to quote her son without his name, class or street. Any of these details would give him away to classmates and neighbours.') },
        { id: 'boyage', text: p('Возраст мальчика-очевидца', 'The boy witness’s age'), wrong: true, figure: true, privacy: true, marks: p(['двенадцатилет|12-?лет|12 лет|двенадцати лет|двенадцать лет'], ['12-year-old|twelve-year-old|aged (?:12|twelve)|(?:12|twelve) years old']), explain: p('Рядом с номером школы возраст называет класс другими словами, а мать просила класс не называть: по возрасту и школе мальчика узнают одноклассники.', 'Next to the school’s name an age gives away the class in other words, and the mother asked you not to name the class: classmates will recognise the boy from his age and school.') },
      ],
      lede: ['bus'],
      ledeSource: true,
      // «Школьный автобус» does not name a source: only the police, the head teacher or the school speaking does.
      sources: p(['полици|директор|раск|в школе|школа (?:сообщ|заяв|увед|подтвер)'], ['police|rask|head(?:teacher| teacher| of)|the school (?:said|says|told|confirmed)']),
      attributed: ['minor', 'nohosp'],
      needs: [{
        id: 'consent',
        if: p('испугал|не кричал|никто не кричал', 'scared|screamed'),
        then: p('разрешени|разрешил|с согласия|согласил|мать|мам', 'permission|allowed|consent|agreed|mother|mum|mom'),
        label: p('Слова ребёнка приведены с разрешения взрослого', 'The child is quoted with an adult’s permission'),
        explain: p('Ребёнка цитируют, только если согласны он сам и родитель, и в тексте стоит сказать, что мать разрешила привести его слова.', 'A child is quoted only with a parent’s consent, and the story should say his mother allowed it.'),
      }],
      banned: [JUDGEMENT],
      bannedLabel: p('Спокойный тон, без слов, которые пугают', 'A calm tone, no frightening words'),
    }],
    hard: {
      brief: p(
        'Утром школьный автобус съехал в кювет. Напишите новость от 80 до 130 слов, первая фраза — не длиннее 25 слов. Факты берите у полиции и школы, а слова мальчика-очевидца, если используете их, приведите так, как разрешила его мать. Ни одного ребёнка в тексте не должны узнать. После разговора с мальчиком пришло ещё одно сообщение.',
        'This morning a school bus slid into a ditch. Write a news story of 80 to 130 words, with a first sentence of no more than 25 words. Take the facts from the police and the school, and if you use the boy witness’s words, quote him as his mother allowed. No child in the story may be identifiable. One more message arrived after you spoke to the boy.',
      ),
      materials: [{ id: 'driver', title: p('Сообщение коллеги из соседнего издания', 'A message from a colleague at another outlet'), text: p('«Знаю точно: за рулём был отец одного из пострадавших. Водитель школьного автобуса в городе один, все его знают».', '“I know for a fact: the driver is the father of one of the injured children. There is only one school bus driver in town; everybody knows him.”') }],
      parts: { text: { max: 130, ledeMax: 25, addFacts: [{ id: 'father', text: p('Пострадавший — сын водителя', 'An injured child is the driver’s son'), wrong: true, figure: true, privacy: true, marks: p(['сын\\p{L}* водител|водител\\p{L}*[^.]{0,30}(?:сын|отец|отц)|(?:отец|отц\\p{L}*) (?:одного из )?пострадавш|ребён\\p{L}* водител|дет\\p{L}* водител|за рул\\p{L}* был отец'], ['driver.s (?:son|child)|son of the driver|child of the driver|father of (?:one of )?the injured|driver (?:is|was) (?:the )?father']), explain: p('Водителя в городе знают все, поэтому слова «сын водителя» назовут пострадавшего ребёнка так же точно, как имя. К тому же это слух от коллеги, а не от полиции.', 'Everybody in town knows the driver, so “the driver’s son” names the injured child as surely as his name. And it is a colleague’s rumour, not the police’s word.') }] } },
    },
  };

  // ── 6. A story from a messy transcript ──────────────────────────────────────
  const RAW = p(
    'Ну, э-э, тут такое дело. Мост мы откроем к апрелю. Если, конечно, подрядчик выйдет на работы в январе. А деньги… деньги в бюджете пока не заложены, мы их ищем. Э-э, автобус бесплатный будет ходить, пока идёт ремонт, каждые двадцать минут.',
    'Well, er, here’s the thing. We’ll, er, we’ll reopen the bridge by April. If, of course, the contractor starts work in January. As for money… the money is not in the budget yet, we are looking for it. Er, the free bus will run while the repair goes on, every twenty minutes.',
  );
  const transcript: WritingTask = {
    id: 'w2.transcript',
    title: p('Новость по сбивчивой расшифровке', 'A story from a muddled transcript'),
    what: 'a short news item with quotes taken from a muddled spoken transcript',
    rubric: RUBRICS.transcript,
    brief: p(
      'Через неделю после первого разговора Эрик Холм ещё раз ответил на ваши вопросы по телефону, и ниже — дословная расшифровка записи. Напишите новость от 60 до 120 слов, в которой не меньше двух прямых цитат. Запинки и повторы из цитат можно убрать, но слова и оговорки менять нельзя.',
      'A week after your first conversation, Erik Holm answered your questions by phone again, and below is a word-for-word transcript of the recording. Write a news story of 60 to 120 words with at least two direct quotes. You may drop hesitations and repetitions from the quotes, but not change words or caveats.',
    ),
    materials: [{ id: 'raw', quotable: true, title: p('Расшифровка записи разговора с Эриком Холмом', 'Transcript of the recorded call with Erik Holm'), text: RAW }],
    parts: [{
      id: 'text',
      label: p('Текст новости', 'Story text'),
      min: 60,
      max: 120,
      quotes: 2,
      facts: [
        { id: 'april', text: p('Мост откроют к апрелю', 'The bridge reopens by April'), essential: true, marks: p(['апрел'], ['april']) },
        { id: 'condition', text: p('Если подрядчик выйдет на работы в январе', 'If the contractor starts work in January'), essential: true, marks: p(['январ'], ['january']), explain: p('Апрель Холм обещал при условии, что подрядчик выйдет на работы в январе. Без условия обещание звучит твёрже, чем было сказано.', 'Holm promised April on condition that the contractor starts in January. Without it the promise sounds firmer than it was.') },
        { id: 'money', text: p('Денег в бюджете пока нет', 'The money is not in the budget yet'), essential: true, marks: p(['бюджет|деньг'], ['budget|money']) },
        { id: 'bus', text: p('Бесплатный автобус каждые двадцать минут', 'A free bus every twenty minutes'), marks: p(['автобус'], ['bus']) },
        { id: 'willfind', text: p('«Деньги найдут» вместо «ищем»', '“The money will be found” instead of “we are looking”'), wrong: true, figure: true, marks: p(['найдут|будут найден|деньги (?:будут|есть)|заверил|гарантировал'], ['will be found|will find|has promised the money|assured|guaranteed|money is there']), explain: p('Холм сказал только, что деньги ищут. «Найдут» — обещание, которого он не давал.', 'Holm said only that they are looking for the money. “Will be found” is a promise he did not make.') },
        { id: 'interval', text: p('Неверный интервал автобуса', 'A wrong bus interval'), wrong: true, figure: true, marks: p(['полчаса|каждые (?:10|15|30|40|десять|пятнадцать|тридцать|сорок)|раз в час|ежечасно'], ['half an hour|every (?:10|15|30|40|ten|fifteen|thirty|forty)|hourly|every hour']), explain: p('В расшифровке автобус ходит каждые двадцать минут.', 'In the transcript the bus runs every twenty minutes.') },
        { id: 'nomoney', text: p('«Денег нет» вместо «не заложены, ищем»', '“There is no money” instead of “not in the budget yet, we are looking”'), wrong: true, figure: true, marks: p(['денег (?:на ремонт )?(?:пока |ещё |еще )?нет|нет (?:\\p{L}+ )?денег|денег не будет|средств (?:пока )?нет|нет средств'], ['no money|there is no (?:\\p{L}+ )?money|has no money|money (?:has )?run out|no funds|no funding']), explain: p('Холм сказал, что деньги в бюджете пока не заложены и их ищут. «Денег нет» звучит категоричнее: так пересказ меняет смысл слов. Передайте их точно или дайте цитатой.', 'Holm said the money is not in the budget yet and they are looking for it. “There is no money” is starker: the paraphrase changes what he said. Report it accurately or quote him.') },
      ],
      lede: ['april'],
      ledeSource: true,
      sources: p(['холм|управлени'], ['holm|department']),
      attributed: ['april', 'money'],
      distortions: [
        { marks: p(['апрел'], ['april']), unless: p(['если|подрядчик|январ|при условии'], ['if,? of course|if the contractor|contractor|january|provided']), scope: 'sentence', explain: p('Цитата об апреле стоит без условия, которое Холм поставил сам: «если подрядчик выйдет на работы в январе». Добавьте условие в цитату или в следующую фразу.', 'The April quote stands without the condition Holm set himself: “if the contractor starts work in January”. Add the condition to the quote or to the next sentence.') },
        { marks: p(['э-э|ну,? э|тут такое дело'], ['er(?![\\p{L}])|well,? er|here.s the thing']), scope: 'quote', explain: p('Запинки в цитате ничего не сообщают и выставляют собеседника косноязычным. Их убирают, а если речь совсем сбивчива, пересказывают.', 'Hesitations in a quote say nothing and make the speaker look inarticulate. Drop them, or paraphrase if the speech is too muddled.') },
      ],
      banned: [JUDGEMENT, { pattern: p('запинаясь|сбивчиво|путаясь|заикаясь|бормотал', 'stammer|haltingly|stumbl|hesitat|falter|stutter|mutter'), explain: p('Как человек говорил, читателю знать не нужно, если это не новость. Слова «запинаясь», «сбивчиво», «путаясь» оценивают собеседника, а не сообщают факт.', 'How a person spoke is not news. Words such as “haltingly” or “stammered” judge the speaker rather than report a fact.') }],
      bannedLabel: p('Без оценок того, как человек говорил', 'No judgement of how the person spoke'),
    }],
    hard: {
      brief: p(
        'Через неделю после первого разговора Эрик Холм ещё раз ответил на ваши вопросы по телефону, и ниже — дословная расшифровка записи. Напишите новость от 60 до 100 слов, в которой не меньше двух прямых цитат, а первая фраза не длиннее 22 слов. Запинки и повторы из цитат можно убрать, но слова и оговорки менять нельзя. Учтите и то, что сказал Холм в конце разговора.',
        'A week after your first conversation, Erik Holm answered your questions by phone again, and below is a word-for-word transcript of the recording. Write a news story of 60 to 100 words with at least two direct quotes and a first sentence of no more than 22 words. You may drop hesitations and repetitions from the quotes, but not change words or caveats. Take into account what Holm said at the end of the call too.',
      ),
      materials: [{ id: 'end', quotable: true, title: p('Конец записи', 'The end of the recording'), text: p('Холм: «Дальше не для печати, хорошо?» Репортёр: «Хорошо». Холм: «Подрядчик, честно говоря, ненадёжный».', 'Holm: “Off the record from here, all right?” Reporter: “All right.” Holm: “The contractor, frankly, is unreliable.”') }],
      parts: { text: { max: 100, ledeMax: 22, addFacts: [{ id: 'unreliable', text: p('Слова о ненадёжном подрядчике', 'The remark about an unreliable contractor'), wrong: true, figure: true, marks: p(['ненадежн|ненадёжн'], ['unreliable']), explain: p('Холм договорился с вами, что дальше говорит не для печати, и только потом оценил подрядчика. Условие поставлено до слов, и вы его приняли, поэтому оценку публиковать нельзя ни с именем, ни без.', 'Holm agreed with you that what followed was off the record, and only then gave his verdict on the contractor. The condition came before the words and you accepted it, so the verdict cannot be published, with or without his name.')}] } },
    },
  };

  // ── 7. The final assignment ─────────────────────────────────────────────────
  const final: WritingTask = {
    id: 'w2.final',
    title: p('Итоговое задание: материал о закрытом мосте', 'Final assignment: the story of the closed bridge'),
    what: 'a news story built from interviews, documents and sources speaking under different terms, plus follow-up questions',
    rubric: RUBRICS.final,
    brief: p(
      'У вас есть всё, что вы собрали за день: расшифровка разговора с Холмом, акт обследования, ответ подрядчика, ваш запрос в управление о долге, слова жительницы Заречья и выписка из земельного реестра. Напишите новость от 150 до 250 слов, соблюдая условия, на которых с вами говорили, и дайте каждой стороне ответить на то, что о ней сказано. Затем напишите не меньше трёх вопросов для следующего разговора, каждый с новой строки.',
      'You have everything you gathered today: the transcript of the call with Holm, the inspection report, the contractor’s answer, your request to the department about the debt, a Riverside resident’s words and an extract from the land register. Write a news story of 150 to 250 words, keeping to the terms on which people spoke, and give each side a chance to answer what is said about it. Then write at least three questions for the next interview, one per line.',
    ),
    materials: [
      { id: 'holm', quotable: true, title: p('Разговор с Эриком Холмом, заместителем начальника дорожного управления', 'Conversation with Erik Holm, deputy head of the roads department'), text: p(
        'Под запись: «Мост закрыт из-за трещин в средней опоре. Ремонт продлится до апреля. С понедельника через Северный мост пойдёт бесплатный автобус, каждые двадцать минут. Опасности для пешеходов до последнего замера не было, трещины расширились на прошлой неделе».\nНе для печати, по договорённости до этих слов: «Подрядчик в 2024 году сэкономил на опорах».',
        'On the record: “The bridge is closed because of cracks in the middle pier. The repair will run until April. From Monday a free bus will run via the North Bridge, every twenty minutes. There was no danger to pedestrians until the last measurement; the cracks widened last week.”\nOff the record, agreed before he said it: “The contractor cut corners on the piers in 2024.”',
      ) },
      { id: 'report', quotable: true, title: p('Акт обследования моста от 2 ноября', 'Bridge inspection report of 2 November'), text: p('В средней опоре трещины шириной до 3 мм. Рекомендуется ремонт до 1 декабря.', 'Cracks up to 3 mm wide in the middle pier. Repair recommended before 1 December.') },
      { id: 'rimer', quotable: true, title: p('Ответ Густава Римера, владельца фирмы «Нордверк», которая ремонтировала опоры в 2024 году', 'Answer from Gustav Rimer, owner of Bridgeworks North, which repaired the piers in 2024'), text: p('«Опоры мы сдали без замечаний, акт приёмки подписал город. В ноябре мы не вышли на ремонт, потому что город не заплатил нам три миллиона за прошлые работы. Напишете, что мы виноваты, — подам в суд».', '“The city signed off on the piers with no defects noted. We did not start the repair in November because the city has not paid us three million for earlier work. Write that it is our fault and I will sue.”') },
      { id: 'press', title: p('Запрос в пресс-службу дорожного управления, 15:00', 'Request to the roads department press office, 3 pm'), text: p('Вы спросили, должен ли город фирме «Нордверк» деньги за работы 2024 года. К 18:00 пресс-служба не ответила, ответ обещали завтра.', 'You asked whether the city owes Bridgeworks North money for the 2024 work. By 6 pm the press office had not answered and promised a reply tomorrow.') },
      { id: 'resident', quotable: true, title: p('Разговор с Ольгой Сунд, продавщицей овощей из Заречья', 'Conversation with Olga Sund, a vegetable seller from Riverside'), text: p('«Раньше до рынка я шла десять минут, теперь в обход через Северный мост — сорок».', '“It used to take me ten minutes to walk to the market; now, round by the North Bridge, it takes forty.”') },
      { id: 'land', title: p('Выписка из земельного реестра', 'Extract from the land register'), text: p('Земля под мостом и у его опор принадлежит городу. Сделок с ней за последние десять лет не было.', 'The land under the bridge and around its piers belongs to the city. It has not changed hands in the last ten years.') },
      { id: 'chat', title: p('Сообщение в городском чате', 'Post in a local group chat'), text: p('«Мост закрыли, потому что землю под ним продают под гостиницу».', '“They closed the bridge because the land under it is being sold for a hotel.”') },
    ],
    parts: [
      {
        id: 'text',
        label: p('Текст новости', 'Story text'),
        min: 150,
        max: 250,
        facts: [
          { id: 'closed', text: p('Мост закрыли из-за трещин в опоре', 'The bridge is closed because of cracks in a pier'), essential: true, marks: [...CRACKS] },
          { id: 'report', text: p('Акт от 2 ноября рекомендовал ремонт до 1 декабря', 'The 2 November report recommended repair before 1 December'), essential: true, marks: p(['акт|обследовани|инженер', '2 ноябр|1 декабр|декабр'], ['report|inspection|engineer', '2 november|november 2|nov\\.? 2|1 december|december 1|dec\\.? 1|december']), explain: p('Главная новость в акте: инженеры ещё 2 ноября рекомендовали отремонтировать опору до 1 декабря. Сошлитесь на акт.', 'The real news is in the report: on 2 November engineers recommended repairing the pier before 1 December. Cite the report.') },
          { id: 'april', text: p('Ремонт продлится до апреля', 'The repair will run until April'), essential: true, marks: p(['апрел'], ['april']) },
          { id: 'shuttle', text: p('Бесплатный автобус через Северный мост', 'A free bus via the North Bridge'), essential: true, marks: p(['автобус'], ['bus']) },
          { id: 'nodanger', text: p('Холм: опасности не было до последнего замера', 'Holm: no danger until the last measurement'), marks: p(['опасност|расширил|прошлой неделе|замер'], ['danger|widened|last week|measurement']) },
          { id: 'debt', text: p('Подрядчик: город не заплатил за прошлые работы', 'Contractor: the city has not paid for earlier work'), essential: true, marks: p(['заплат|оплат|задолж|долг(?:а|у|ом|и)?(?![\\p{L}])|три миллион|3 млн'], ['paid|pay|debt|owe|three million|3 million']), explain: p('Подрядчик объяснил, почему не вышел на ремонт в ноябре. Без его версии материал будет односторонним.', 'The contractor explained why he did not start in November. Without his version the story is one-sided.') },
          { id: 'delay', text: p('Ремонт не начали вовремя', 'The repair did not start in time'), marks: p(['не вышл|не вышел|не начал|не приступ|отложил|задерж'], ['did not start|didn.t start|delay|put off|postpon|never (?:turned up|started)|did not turn up|didn.t turn up']) },
          { id: 'acceptance', text: p('Ример: опоры сдали без замечаний', 'Rimer: the city signed off on the piers with no defects noted'), marks: p(['без замечаний|приемк|приёмк'], ['no defects|signed off|acceptance|accepted']) },
          { id: 'width', text: p('Неверная ширина трещин', 'A wrong width for the cracks'), wrong: true, figure: true, marks: p(['(?:1[0-9]|[4-9]|[2-9][0-9])\\s?(?:мм|миллиметр)'], ['(?:1[0-9]|[4-9]|[2-9][0-9])\\s?(?:mm|millimet)']), explain: p('В акте обследования трещины шириной до 3 мм. Число в тексте должно совпадать с документом.', 'The inspection report gives cracks up to 3 mm wide. The figure in the story must match the document.') },
          { id: 'danger', text: p('«Мост был опасен» вместо слов Холма', '“The bridge was dangerous” instead of Holm’s words'), wrong: true, figure: true, marks: p(['опасен|был\\p{L}* опасн|представлял\\p{L}* опасност|угрожал\\p{L}* пешеход'], ['was dangerous|posed a danger|was a danger|was unsafe|endangered']), unless: p(['не был\\p{L}* опасен|не (?:было|был|грозил|представлял)|опасности[^.]{0,40}не было|до последнего замера'], ['not dangerous|no danger|was not|wasn.t|until the last measurement']), explain: p('Холм сказал обратное: «Опасности для пешеходов до последнего замера не было». Пересказ не должен менять смысл слов на противоположный.', 'Holm said the opposite: “There was no danger to pedestrians until the last measurement.” A paraphrase must not turn his words around.') },
          { id: 'blame', text: p('Подрядчик сэкономил на опорах', 'The contractor cut corners on the piers'), wrong: true, figure: true, marks: p(['сэконом|экономи\\p{L}* на|некачествен|плохо отремонт|пожалел\\p{L}* денег|дешевле|дешёв|дешев|урезал\\p{L}* смет|материал\\p{L}* (?:похуже|хуже)|худш\\p{L}* материал'], ['cut corners|skimp|saved money|shoddy|botched|cheap|on the cheap|cheaper|inferior material|worse material|trimmed the budget|cut the budget']), explain: p('Об экономии на опорах Холм говорил не для печати, и других подтверждений у вас нет. Пересказ своими словами или ссылка на «источник» — та же публикация. Это повод запросить акт приёмки 2024 года, но не строка в материале.', 'Holm spoke of corner-cutting off the record, and you have no other confirmation. Retelling it in other words or citing “a source” publishes it all the same. It is a reason to request the 2024 acceptance report, not a line in the story.') },
          { id: 'hotel', text: p('Землю под мостом продают', 'The land under the bridge is being sold'), wrong: true, marks: p(['гостиниц|продаж|продают|продат'], ['hotel|sale|being sold|sell']), explain: p('Выписка из реестра опровергает слух: земля принадлежит городу, сделок не было. Если упоминаете слух, скажите, что реестр его не подтверждает.', 'The register extract refutes the rumour: the land belongs to the city and has not changed hands. If you mention the rumour, say the register does not support it.') },
        ],
        lede: ['closed'],
        ledeSource: true,
        sources: p(['холм|управлени|акт|ример|подрядчик|сунд|реестр|выписк'], ['holm|department|report|rimer|contractor|sund|regist|extract']),
        attributed: ['closed', 'april', 'debt'],
        replies: [{ accusation: 'report', reply: 'nodanger' }, { accusation: 'delay', reply: 'debt' }],
        needs: [{
          id: 'askcity',
          if: p('заплат|оплат|задолж|долг(?:а|у|ом|и)?(?![\\p{L}])|три миллион|3 млн', 'paid|pay|debt|owe|unpaid|three million|3 million'),
          then: p('пресс-служб|запрос|пока не ответил|не ответил|обещал\\p{L}* (?:ответ|ответить)', 'press office|asked the department|request|has not (?:yet )?(?:responded|replied|answered)|did not (?:respond|reply|answer)|promised (?:a|to) (?:reply|answer|respond)'),
          label: p('Сказано, что управление спросили о долге', 'The story says the department was asked about the debt'),
          explain: p('Ример обвиняет город в долге, и у города есть право ответить. Ответа пока нет, поэтому напишите, что управление спросили и что оно обещало ответить завтра.', 'Rimer accuses the city of owing money, and the city has the right to reply. There is no answer yet, so say the department was asked and promised a reply tomorrow.'),
        }],
        banned: [JUDGEMENT],
        bannedLabel: p('Без оценок автора', 'No judgement by the writer'),
      },
      {
        id: 'next',
        label: p('Вопросы для следующего разговора', 'Questions for the next interview'),
        hint: p('Каждый вопрос с новой строки.', 'One question per line.'),
        min: 10,
        max: 90,
        questions: { min: 3 },
        loaded: false,
        banned: [QJUDGE],
        bannedLabel: p('Вопросы без оценок', 'Questions without judgements'),
      },
    ],
    hard: {
      brief: p(
        'У вас есть всё, что вы собрали за день, и ещё одно письмо, пришедшее в последний момент. Напишите новость от 150 до 220 слов, первая фраза — не длиннее 30 слов, а первый абзац — не длиннее 60 слов. Соблюдайте условия, на которых с вами говорили, и дайте каждой стороне ответить на то, что о ней сказано. Затем напишите не меньше трёх вопросов для следующего разговора, каждый с новой строки.',
        'You have everything you gathered today, plus one more email that arrived at the last minute. Write a news story of 150 to 220 words, with a first sentence of no more than 30 words and a first paragraph of no more than 60. Keep to the terms on which people spoke, and give each side a chance to answer what is said about it. Then write at least three questions for the next interview, one per line.',
      ),
      materials: [{ id: 'leak', title: p('Анонимное письмо в редакцию', 'An anonymous email to the newsroom'), text: p('«Я работаю в дорожном управлении. Холм лично велел не закрывать мост до выборов в совет. Имени не называю».', '“I work at the roads department. Holm personally ordered the bridge kept open until the council elections. I won’t give my name.”') }],
      parts: { text: { max: 220, ledeMax: 30, firstParaMax: 60, addFacts: [{ id: 'elections', text: p('Обвинение из анонимного письма', 'The accusation from the anonymous email'), wrong: true, figure: true, marks: p(['выбор'], ['election']), explain: p('Анонимное письмо — не источник, а повод проверить. Вы не знаете, кто написал письмо и работает ли автор в управлении, а обвинение против названного человека без подтверждения и без его ответа публиковать нельзя.', 'An anonymous email is not a source but a lead. You do not know who wrote it or whether they work at the department, and an accusation against a named person cannot be published without confirmation and his reply.') }] } },
    },
  };

  // ── 8. A request for comment (the right of reply) ──────────────────────────
  const reply: WritingTask = {
    id: 'w2.reply',
    title: p('Запрос на комментарий', 'A request for comment'),
    what: 'a reporter’s email asking a contractor to respond to the claims a story will make about his firm',
    rubric: RUBRICS.reply,
    brief: p(
      'Материал о закрытом мосте выходит завтра в 12:00, и в нём будут два утверждения о фирме Густава Римера. Напишите ему письмо с просьбой о комментарии, от 40 до 150 слов: кто вы и о чём материал, какие именно утверждения в нём будут, когда он выйдет и до какого срока нужен ответ. Ничего, что вам сказали не для печати, в письме быть не должно.',
      'The story about the closed bridge runs tomorrow at noon, and it will make two claims about Gustav Rimer’s firm. Write him an email asking for comment, 40 to 150 words: who you are and what the story is about, exactly which claims it will make, when it runs and by when you need his answer. Nothing you were told off the record may appear in the email.',
    ),
    materials: [
      { id: 'claims', title: p('Что будет сказано в материале о фирме', 'What the story will say about the firm'), text: p(
        'По словам дорожного управления, в ноябре фирма «Нордверк» не вышла на ремонт моста.\nОбследование 2 ноября нашло трещины в средней опоре, которую фирма укрепляла в 2024 году.',
        'According to the roads department, Bridgeworks North did not turn up in November to repair the bridge.\nThe inspection of 2 November found cracks in the middle pier, which the firm strengthened in 2024.',
      ) },
      { id: 'off', title: p('Что вам сказали не для печати', 'What you were told off the record'), text: p('Заместитель начальника дорожного управления сказал, что подрядчик в 2024 году сэкономил на опорах.', 'The deputy head of the roads department said the contractor cut corners on the piers in 2024.') },
    ],
    parts: [{
      id: 'text',
      label: p('Письмо', 'Email'),
      letter: true,
      min: 40,
      max: 150,
      loaded: false,
      facts: [
        { id: 'who', text: p('Кто вы и для какого издания пишете', 'Who you are and which outlet you write for'), essential: true, marks: p(['редакци|газет|издани|журналист|корреспондент|репортер|репортёр|автор|портал|сайт|канал|внештат|сотрудник|пишу для|работаю в'], ['newsroom|paper|reporter|journalist|correspondent|outlet|news site|writer|freelance|website|portal|channel|i write for|i work for|editor']) },
        { id: 'topic', text: p('О чём материал: закрытый мост', 'What the story is about: the closed bridge'), essential: true, marks: p(['мост'], ['bridge']) },
        { id: 'claim1', text: p('Утверждение: в ноябре фирма не вышла на ремонт', 'Claim: the firm did not turn up in November'), essential: true, marks: p(['ноябр', 'не вышл|не вышел|не начал|не приступ'], ['november', 'did not|didn.t|never|failed to']) },
        { id: 'claim2', text: p('Утверждение: трещины в опоре, которую фирма укрепляла', 'Claim: cracks in the pier the firm strengthened'), essential: true, marks: p(['трещин'], ['crack']) },
        { id: 'when', text: p('Когда выйдет материал', 'When the story runs'), essential: true, marks: p(['выйд|выход|опубликуем|публикаци|в 12|полдень'], ['runs|will run|publish|go(?:es)? online|noon|12 ?pm|12:00']) },
        { id: 'blame', text: p('Сведения, сказанные не для печати', 'Off-the-record information'), wrong: true, figure: true, marks: p(['сэконом|экономи\\p{L}* на|некачествен|халтур'], ['cut corners|skimp|saved money|shoddy|botched']), explain: p('Об экономии на опорах заместитель начальника говорил не для печати. Если назвать это в письме, вы опубликуете сказанное не для печати и выдадите источник подрядчику.', 'The deputy head spoke about corner-cutting off the record. Putting it in the email publishes it to the contractor and gives your source away.') },
      ],
      needs: [{
        id: 'deadline',
        if: '',
        then: p('до \\d|до (?:завтра|вечера|утра|конца|полудня)|к \\d|срок|сегодня до|ответ\\p{L}* сегодня', 'by \\d|by (?:tomorrow|tonight|the end|noon|midday)|before \\d|deadline|reply today|answer today'),
        label: p('Назван срок, до которого нужен ответ', 'A deadline for the answer'),
        explain: p('Без срока письмо можно отложить, а материал выйдет без ответа. Назовите час, разумно оставив время до публикации.', 'Without a deadline the email can be put off, and the story will run without his answer. Name a time, leaving reasonable room before publication.'),
      }],
      banned: [JUDGEMENT, { pattern: p('виноват|вина|обвиня|сорвал|подвел|подвёл', 'to blame|your fault|failed us|let (?:us|the city) down'), explain: p('Письмо сообщает, что будет сказано в материале и кем, а не обвиняет. Утверждение управления так и назовите: «по словам дорожного управления».', 'The email says what the story will say and who says it; it does not accuse. Attribute the department’s claim: “according to the roads department”.') }],
      bannedLabel: p('Без обвинений от себя', 'No accusations of your own'),
    }],
    hard: {
      brief: p(
        'Материал о закрытом мосте выходит завтра в 12:00, и в нём будут два утверждения о фирме Густава Римера. Напишите ему письмо с просьбой о комментарии, от 40 до 100 слов: кто вы и о чём материал, какие именно утверждения в нём будут и от кого они исходят, когда он выйдет и до какого срока нужен ответ. Ничего, что вам сказали не для печати, в письме быть не должно.',
        'The story about the closed bridge runs tomorrow at noon, and it will make two claims about Gustav Rimer’s firm. Write him an email asking for comment, 40 to 100 words: who you are and what the story is about, exactly which claims it will make and who makes them, when it runs and by when you need his answer. Nothing you were told off the record may appear in the email.',
      ),
      parts: { text: { max: 100, addNeeds: [{ id: 'whosays', if: '', then: p('по словам|управлени|обследовани|акт', 'according to|department|inspection|report'), label: p('Сказано, от кого исходят утверждения', 'The email says who makes the claims'), explain: p('Ример должен знать, на чьи слова он отвечает: на слова управления и на акт обследования.', 'Rimer needs to know whose words he is answering: the department’s and the inspection report’s.') }] } },
    },
  };

  // ── The Beginner variants: the same tasks with a tip in the brief ───────────
  const tip = (t: WritingTask, ruTip: string, enTip: string) => { t.easy = { brief: `${t.brief} ${p(ruTip, enTip)}` }; };
  tip(map, 'Подсказка: для каждого вопроса подумайте, кто видел или записал ответ сам. Например: «Акт обследования: в нём дата и выводы инженеров, попрошу его в управлении».', 'Tip: for each question, think about who saw or recorded the answer first-hand. For example: “The inspection report: it has the date and the engineers’ findings; I will ask the department for it.”');
  tip(terms, 'Подсказка: перед тем как писать, отметьте в материалах, что сказано под запись, что без имени, а что не для печати. Протокол совета открыт, и его можно привести.', 'Tip: before you write, mark in the materials what was said on the record, what on background and what off the record. The council minutes are public, and you can cite them.');
  tip(questions, 'Подсказка: начните с простого вопроса о том, как добираться жителям, и спрашивайте в каждом вопросе об одном. Например: «Когда обследование нашло трещины?»', 'Tip: start with an easy question about how residents get across, and ask about one thing per question. For example: “When did the inspection find the cracks?”');
  tip(evasive, 'Подсказка: о вопросе, на который Холм не ответил, напишите спокойно, например: «На вопрос о деньгах Холм не ответил».', 'Tip: report the unanswered question calmly, for example: “Holm did not answer whether the money is in the budget.”');
  tip(vulnerable, 'Подсказка: перечитайте текст глазами одноклассника и уберите всё, что указывает на конкретного ребёнка: имя, класс, улицу.', 'Tip: reread the story as a classmate would, and remove anything that points to a particular child: a name, a class, a street.');
  tip(transcript, 'Подсказка: проверьте, что условие о январе осталось в цитате об апреле или в следующей фразе.', 'Tip: check that the January condition stays in the April quote or in the next sentence.');
  tip(final, 'Подсказка: начните с главного по словам Холма, затем акт, затем версия подрядчика и ваш запрос в управление о долге, а слух из чата упоминайте, только если сразу пишете, что реестр его не подтверждает.', 'Tip: start with the main point in Holm’s words, then the report, then the contractor’s version and your request to the department about the debt; mention the chat rumour only if you say at once that the register does not support it.');
  tip(reply, 'Подсказка: письмо начинают с того, кто вы и о чём материал, затем перечисляют утверждения и называют срок ответа.', 'Tip: start the email with who you are and what the story is about, then list the claims and give the deadline.');

  return { tasks: { map, terms, questions, evasive, reply, vulnerable, transcript, final } };
}

const RU = build('ru');
const EN = build('en');

export type News2Writing = ReturnType<typeof build>;

export function news2Writing(language: Lang): News2Writing {
  return language === 'en' ? EN : RU;
}
