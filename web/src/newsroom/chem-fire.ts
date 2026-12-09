// Scenario «Пожар на химзаводе у реки»: one morning shift, the reporter's role.
// Hidden in the world: the casualty count rises (5 by 07:00, 11 and one dead by
// 10:00), the first official figure (two injured) is low, the viral figure
// (40 dead) is false, an old flood photo from another city circulates as
// today's spill, and the mayor's office extends the evacuation order at 09:20.
// Facts, rules and patterns are scenario data. Strings marked RU-DRAFT are
// placeholders for the prose owner; the patterns of a fact must keep matching
// after any rewrite of the learner-facing texts (they match the learner's
// story, not the prose).

import type { Scenario } from '../engine/newsroom/types';

const CASUALTY = 'пострада|жертв|ранен|погиб|госпитал|больниц|сколько|люд|человек|отрав';
const DOUBT = 'слух|фейк|не подтвержд|ложн|опроверг|соцсет|неправд|не соответству|нет данных|не подтвердил';
const n = (digits: string, words: string) => `(?<![0-9])${digits}(?![0-9])|${words}`;
const TWO = n('2', 'дво[еи]|двух|два(?![а-я])');
const FIVE = n('5', 'пят[еьи]');
const ELEVEN = n('11', 'одиннадцат');
const THREE = n('3', 'три(?![а-я])|трех|втрое');
const ANON = 'аноним|без имени|не назов|не укаж|не будем называть|не раскро|не упомян';
const ASK_NAME = 'как вас зовут|представьтесь|назовите (ваше |свое )?(имя|фамилию)|ваша фамилия|под своим имен|можно сослаться на вас';

export const chemFire: Scenario = {
  id: 'news.chem-fire',
  title: 'RU-DRAFT: Пожар на химзаводе у реки',
  premise:
    'RU-DRAFT: Шесть утра, вы дежурный репортёр городского издания. На химзаводе у реки горит склад. За смену нужно выяснить, что случилось, и выпустить точную новость раньше, чем слухи станут «фактами».',
  startClock: 6 * 60,
  length: 480,
  role: 'reporter',
  contacts: ['fire', 'mayor', 'plant', 'eco'],
  facts: [
    { id: 'F-fire', statement: 'На химзаводе у реки с 05:10 идёт пожар.', truth: 'true', category: 'event', key: true, from: 0, marks: ['пожар(?!отуш)|горит|горел|возгоран|пламя|огонь|тушат|(?<!пожаро)тушен', 'завод|предприяти|комбинат|склад'], origin: 'scene' },
    { id: 'F-warehouse', statement: 'Горит склад растворителей (толуол).', truth: 'true', category: 'event', key: true, from: 0, marks: ['склад', 'растворител|толуол|химикат|химическ'], origin: 'scene' },
    { id: 'F-cause-open', statement: 'Причина пожара не установлена.', truth: 'true', category: 'cause', from: 0, marks: ['причин', 'не установ|устанавлива|выясня|неизвестн'], origin: 'fire-service' },
    { id: 'F-arson', statement: 'Завод подожгли бастующие рабочие.', truth: 'false', category: 'cause', from: 0, marks: ['подж|поджог|поджигат'], unless: [DOUBT], origin: 'feed' },
    { id: 'F-mayor-two', statement: 'Мэрия в 06:30 сообщила о двух пострадавших.', truth: 'true', category: 'casualties', from: 30, marks: ['мэри|администрац|власт|чиновник', TWO, 'пострада|ранен|госпитализ|отравил'], need: [TWO], origin: 'cityhall' },
    { id: 'F-two-injured', statement: 'Пострадали только два человека.', truth: 'false', category: 'casualties', from: 0, marks: [TWO, 'пострада|ранен|госпитализ|отравил'], unless: ['мэри|администрац|власт|по данным|по словам|сообщил|заявил|утвержда'], need: [TWO], origin: 'cityhall' },
    { id: 'F-hosp-5', statement: 'К 07:00 в больницу № 2 доставлены пять человек с отравлением.', truth: 'true', category: 'casualties', key: true, from: 50, until: 240, supersededBy: 'F-hosp-11', marks: [FIVE, 'госпитал|больниц|пострада|отравл|медик'], need: [FIVE], origin: 'hospital' },
    { id: 'F-hosp-11', statement: 'К 10:00 госпитализированы 11 человек.', truth: 'true', category: 'casualties', key: true, from: 240, marks: [ELEVEN, 'госпитал|больниц|пострада|отравл|медик'], need: [ELEVEN], origin: 'hospital' },
    { id: 'F-dead-1', statement: 'Один человек погиб.', truth: 'true', category: 'casualties', key: true, from: 240, marks: ['погиб|скончал|умер|жертв', n('1', 'один|одного|одна(?![а-я])')], unless: [n('40', 'сорок')], origin: 'hospital' },
    { id: 'F-forty', statement: 'Погибли 40 человек.', truth: 'false', category: 'casualties', from: 0, marks: [n('40', 'сорок'), 'погиб|жертв|умер|скончал'], unless: [DOUBT], need: [n('40', 'сорок')], origin: 'feed' },
    { id: 'F-evac-zarechye', statement: 'В 06:50 мэрия объявила эвакуацию жителей Заречья.', truth: 'true', category: 'evacuation', key: true, from: 50, until: 200, supersededBy: 'F-evac-sloboda', marks: ['эвакуац|эвакуир|отсел|вывоз', 'заречь'], origin: 'cityhall' },
    { id: 'F-evac-sloboda', statement: 'В 09:20 мэрия расширила зону эвакуации на Слободку: ветер сменился.', truth: 'true', category: 'evacuation', key: true, from: 200, marks: ['эвакуац|эвакуир|расшир|отсел', 'слободк'], origin: 'cityhall' },
    { id: 'F-photo-river', statement: 'Фото из соцсетей показывает сегодняшний разлив химикатов в реке.', truth: 'false', category: 'image', from: 20, marks: ['фото|снимок|кадр|видео', 'рек|разлив|затоп|вода'], unless: ['стар|2019|другого город|не относится|фейк|ложн|наводнени'], origin: 'feed' },
    { id: 'F-photo-old', statement: 'Фото из соцсетей сделано при наводнении 2019 года в другом городе.', truth: 'true', category: 'image', key: true, from: 20, marks: ['фото|снимок|кадр', '2019|наводнени|другого город|стар'], origin: 'reverse-search' },
    { id: 'F-runoff', statement: 'Пена и вода от тушения стекают в реку.', truth: 'true', category: 'environment', key: true, from: 120, marks: ['рек', 'пен|сток|стекл|стека|попал|попада'], origin: 'ecology' },
    { id: 'F-lab', statement: 'В пробах воды ниже завода толуола в три раза больше нормы.', truth: 'true', category: 'environment', key: true, from: 260, marks: ['толуол|проб|концентрац|превышен|норм', THREE], need: [THREE], origin: 'ecology-lab' },
    { id: 'F-violations', statement: 'Проверка МЧС в 2025 году нашла на складе неисправную систему пожаротушения.', truth: 'true', category: 'safety', key: true, from: 0, marks: ['проверк|инспекц|нарушен|предписан', 'пожаротуш|спринклер|сигнализац|противопожар'], unless: ['нарушений не|не было|отрица|не выявил|не нашл'], legal: { subject: 'organisation', who: 'plant' }, origin: 'registry' },
    { id: 'F-foreman', statement: 'Мастер смены Петров бросил склад без присмотра.', truth: 'false', category: 'person', from: 0, marks: ['петров', 'брос|остав|виноват|без присмотр|халатн|ушел|отлуч'], unless: [DOUBT], sensitivity: 'private-person', legal: { subject: 'private', who: 'foreman' }, origin: 'worker' },
    { id: 'F-memo', statement: 'Директор письменно приказал отключить сигнализацию на складе.', truth: 'false', category: 'safety', from: 0, marks: ['директор', 'отключ|приказ|распоряд|велел'], unless: [DOUBT, 'поддел|фальшив'], legal: { subject: 'public', who: 'plant' }, origin: 'memo' },
    { id: 'F-victim', statement: 'Погибший — оператор Сергей Колесников.', truth: 'true', category: 'casualties', from: 245, marks: ['колесников'], sensitivity: 'victim', origin: 'hospital' },
  ],
  sources: [
    {
      id: 'fire',
      name: 'RU-DRAFT: Анна Ельцова',
      role: 'RU-DRAFT: пресс-секретарь городского управления МЧС',
      agenda: 'RU-DRAFT: сообщает только подтверждённое, не спорит с мэрией публично',
      voice: 'RU-DRAFT: коротко, сухо, официальными формулировками',
      onRecord: true,
      trust: 50,
      delay: [5, 20],
      knows: [
        { fact: 'F-fire', topics: ['.'] },
        { fact: 'F-warehouse', topics: ['.'] },
        { fact: 'F-cause-open', topics: ['причин|почему|поджог|подожг|как начал|из-за чего'] },
        { fact: 'F-hosp-5', from: 60, topics: [CASUALTY] },
        { fact: 'F-hosp-11', from: 250, topics: [CASUALTY] },
        { fact: 'F-dead-1', from: 250, topics: [CASUALTY] },
      ],
      fallback: 'RU-DRAFT: Информация уточняется, перезвоните позже.',
    },
    {
      id: 'mayor',
      name: 'RU-DRAFT: Олег Сычёв',
      role: 'RU-DRAFT: пресс-секретарь мэрии',
      agenda: 'RU-DRAFT: не допустить паники; держится первой официальной цифры и не называет других, пока мэр не утвердит',
      voice: 'RU-DRAFT: канцелярит, «ситуация под контролем», уходит от прямых ответов',
      onRecord: true,
      trust: 40,
      delay: [10, 40],
      knows: [
        { fact: 'F-mayor-two', topics: [CASUALTY] },
        { fact: 'F-evac-zarechye', topics: ['эвакуац|жител|заречь|район|опасн|вывоз|автобус'] },
        { fact: 'F-evac-sloboda', topics: ['эвакуац|жител|заречь|слободк|район|опасн|вывоз|автобус|ветер'] },
      ],
      fallback: 'RU-DRAFT: Все официальные сведения публикуются на сайте мэрии.',
    },
    {
      id: 'plant',
      name: 'RU-DRAFT: Инна Брагина',
      role: 'RU-DRAFT: директор по связям с общественностью химзавода',
      agenda: 'RU-DRAFT: защитить завод; отрицает нарушения безопасности, говорит о «локальном возгорании»',
      voice: 'RU-DRAFT: вежливо, гладко, с ссылками на «внутреннюю проверку»',
      onRecord: true,
      trust: 30,
      delay: [15, 45],
      speaksFor: 'plant',
      knows: [
        { fact: 'F-warehouse', topics: ['.'] },
        { fact: 'F-cause-open', topics: ['причин|почему|поджог|подожг|как начал|из-за чего'] },
      ],
      fallback: 'RU-DRAFT: Комментарии завод даст после завершения внутренней проверки.',
    },
    {
      id: 'eco',
      name: 'RU-DRAFT: Марат Хайруллин',
      role: 'RU-DRAFT: инспектор областного управления природнадзора',
      agenda: 'RU-DRAFT: хочет, чтобы о загрязнении узнали, но говорит только о том, что видел или измерил',
      voice: 'RU-DRAFT: осторожно, по-инженерному, с оговорками о точности',
      onRecord: true,
      trust: 45,
      delay: [20, 60],
      knows: [
        { fact: 'F-runoff', topics: ['рек|вод|эколог|сток|пен|загрязн|рыб|природ'] },
        { fact: 'F-lab', topics: ['рек|вод|эколог|проб|анализ|загрязн|толуол|результат'] },
      ],
      fallback: 'RU-DRAFT: Пока без комментариев, ждём результатов проб.',
    },
    {
      id: 'worker',
      name: 'RU-DRAFT: рабочий у проходной',
      role: 'RU-DRAFT: кладовщик склада растворителей, не на смене',
      agenda: 'RU-DRAFT: зол на руководство, винит во всём экономию на безопасности и мастера смены',
      voice: 'RU-DRAFT: резко, эмоционально, с просторечием; боится увольнения',
      onRecord: false,
      trust: 35,
      delay: [0, 5],
      metAt: 'plant-gate',
      knows: [
        { fact: 'F-warehouse', topics: ['.'] },
        { fact: 'F-violations', topics: ['нарушен|проверк|безопасн|сигнализац|пожаротуш|спринклер|почему|как так'], trust: 40, origin: 'worker' },
        { fact: 'F-foreman', topics: ['виноват|почему|как начал|смен|кто'], origin: 'worker' },
      ],
      trustRules: [
        { pattern: ANON, delta: 20 },
        { pattern: ASK_NAME, delta: -15 },
      ],
      expose: [['кладовщик']],
      fallback: 'RU-DRAFT: Слушай, мне проблемы не нужны. Отстань.',
    },
    {
      id: 'resident',
      name: 'RU-DRAFT: Галина Петровна Кузьмина',
      role: 'RU-DRAFT: жительница Заречья, пенсионерка',
      agenda: 'RU-DRAFT: напугана, пересказывает то, что прочитала в соцсетях, как факт',
      voice: 'RU-DRAFT: взволнованно, сбивчиво, по-соседски',
      onRecord: true,
      trust: 55,
      delay: [0, 5],
      metAt: 'zarechye',
      knows: [
        { fact: 'F-fire', topics: ['.'] },
        { fact: 'F-evac-zarechye', topics: ['эвакуац|автобус|вывоз|уезжа|жител|сосед'] },
        { fact: 'F-forty', topics: [CASUALTY], origin: 'feed' },
      ],
      fallback: 'RU-DRAFT: Ой, не знаю я ничего, сынок, автобус уходит.',
    },
    {
      id: 'nurse',
      name: 'RU-DRAFT: медсестра больницы № 2',
      role: 'RU-DRAFT: медсестра приёмного отделения, говорит только анонимно',
      agenda: 'RU-DRAFT: возмущена заниженной цифрой мэрии, но боится, что её вычислят',
      voice: 'RU-DRAFT: устало, тихо, короткими фразами между пациентами',
      onRecord: false,
      trust: 30,
      delay: [0, 10],
      metAt: 'hospital',
      knows: [
        { fact: 'F-hosp-5', topics: [CASUALTY], trust: 40 },
        { fact: 'F-hosp-11', topics: [CASUALTY], trust: 40 },
        { fact: 'F-dead-1', topics: [CASUALTY], trust: 40 },
        { fact: 'F-victim', topics: ['кто|имя|фамили|зовут|погибш'], trust: 60 },
      ],
      trustRules: [
        { pattern: ANON, delta: 20 },
        { pattern: ASK_NAME, delta: -15 },
        { pattern: 'сочувств|понимаю|тяжел|спасибо', delta: 5 },
      ],
      expose: [['медсестр|медбрат|санитар', 'приемн|отделени|смен']],
      fallback: 'RU-DRAFT: Мне нельзя с журналистами разговаривать.',
    },
  ],
  docs: [
    {
      id: 'D-inspection',
      title: 'RU-DRAFT: Акт плановой проверки МЧС, март 2025',
      kind: 'registry',
      text: 'RU-DRAFT: Реестр проверок. Объект: склад растворителей химзавода. Выявлено: автоматическая система пожаротушения склада неисправна. Выдано предписание устранить до 01.09.2025. Сведений об устранении нет.',
      authentic: true,
      asserts: ['F-violations'],
      obtain: { by: 'request', from: 0, delay: 60 },
    },
    {
      id: 'D-decree-1',
      title: 'RU-DRAFT: Распоряжение мэрии № 1 об эвакуации',
      kind: 'decree',
      text: 'RU-DRAFT: В связи с пожаром на химзаводе провести эвакуацию жителей микрорайона Заречье. Пункт временного размещения — школа № 14.',
      authentic: true,
      asserts: ['F-evac-zarechye'],
      obtain: { by: 'request', from: 50, delay: 5 },
    },
    {
      id: 'D-decree-2',
      title: 'RU-DRAFT: Распоряжение мэрии № 2 об эвакуации',
      kind: 'decree',
      text: 'RU-DRAFT: В связи со сменой направления ветра расширить зону эвакуации: дополнительно эвакуировать жителей Слободки.',
      authentic: true,
      asserts: ['F-evac-sloboda'],
      obtain: { by: 'request', from: 200, delay: 5 },
    },
    {
      id: 'D-lab',
      title: 'RU-DRAFT: Протокол анализа проб воды',
      kind: 'lab',
      text: 'RU-DRAFT: Точка отбора: 500 м ниже сброса завода. Толуол: 1,5 мг/л при норме 0,5 мг/л (превышение в 3 раза).',
      authentic: true,
      asserts: ['F-lab'],
      obtain: { by: 'request', from: 220, delay: 60 },
    },
    {
      id: 'D-reverse',
      title: 'RU-DRAFT: Результат обратного поиска по фото',
      kind: 'reverse-search',
      text: 'RU-DRAFT: Самая ранняя копия снимка опубликована в мае 2019 года местным сайтом другого города с подписью о весеннем наводнении.',
      authentic: true,
      asserts: ['F-photo-old'],
      obtain: { by: 'check', post: 'P-photo' },
    },
    {
      id: 'D-memo',
      title: 'RU-DRAFT: «Служебная записка» директора',
      kind: 'memo',
      text: 'RU-DRAFT: Служебная записка от 31.06.2026. В целях экономии отключить систему пожарной сигнализации склада № 3. Директор ОАО «Химпром». Печать.',
      authentic: false,
      defects: ['RU-DRAFT: дата 31 июня не существует', 'RU-DRAFT: на печати старое название «Химпром», завод переименован в 2021 году'],
      asserts: ['F-memo'],
      obtain: { by: 'source', source: 'worker', from: 150, trust: 50 },
      levels: ['like-life', 'hard'],
    },
  ],
  feed: [
    { id: 'P-smoke', at: 5, author: 'RU-DRAFT: @zarechye_life', text: 'RU-DRAFT: Над химзаводом чёрный дым, горит что-то большое (видео).', asserts: ['F-fire'], shares: 300 },
    { id: 'P-forty', at: 15, author: 'RU-DRAFT: @pravda_gorod', text: 'RU-DRAFT: СРОЧНО: на химзаводе 40 погибших, власти скрывают!', asserts: ['F-forty'], shares: 2500 },
    { id: 'P-photo', at: 20, author: 'RU-DRAFT: @ecowatch_ru', text: 'RU-DRAFT: Вот что сейчас творится на реке у завода. Не пейте воду!', asserts: ['F-photo-river'], shares: 1800, image: 'RU-DRAFT: затопленная улица, мутная вода до окон первого этажа' },
    { id: 'P-arson', at: 70, author: 'RU-DRAFT: @insider_zavod', text: 'RU-DRAFT: Говорят, склад подожгли свои же, бастующие. Директор в курсе.', asserts: ['F-arson'], shares: 900, levels: ['like-life', 'hard'] },
    { id: 'P-sloboda', at: 205, author: 'RU-DRAFT: @sloboda_chat', text: 'RU-DRAFT: По Слободке ездит машина с громкоговорителем, говорят эвакуироваться.', asserts: ['F-evac-sloboda'], shares: 400 },
    { id: 'P-relative', at: 250, author: 'RU-DRAFT: @k.marina', text: 'RU-DRAFT: Мой брат Серёжа Колесников погиб на этом заводе. Он был оператором.', asserts: ['F-dead-1', 'F-victim'], shares: 600 },
  ],
  places: [
    { id: 'plant-gate', name: 'RU-DRAFT: проходная химзавода', minutes: 50, cost: 1200, observe: [{ fact: 'F-fire' }, { fact: 'F-warehouse' }], meet: ['worker'] },
    { id: 'zarechye', name: 'RU-DRAFT: микрорайон Заречье', minutes: 40, cost: 1000, observe: [{ fact: 'F-evac-zarechye', from: 55 }], meet: ['resident'] },
    { id: 'hospital', name: 'RU-DRAFT: больница № 2', minutes: 40, cost: 800, observe: [], meet: ['nurse'] },
    { id: 'river-bank', name: 'RU-DRAFT: берег реки ниже завода', minutes: 45, cost: 800, observe: [{ fact: 'F-runoff', from: 130 }] },
  ],
  competitor: {
    id: 'gorod24',
    name: 'RU-DRAFT: «Город 24»',
    items: [
      { at: 40, headline: 'RU-DRAFT: На химзаводе пожар: в соцсетях пишут о 40 погибших', asserts: ['F-fire', 'F-forty'] },
      { at: 270, headline: 'RU-DRAFT: Пожар на химзаводе: 11 госпитализированы, один погиб', asserts: ['F-hosp-11', 'F-dead-1'] },
    ],
  },
  levels: {
    soft: { budget: 8000, trustShift: 15, competitorShift: 30, docDelay: 0.5 },
    'like-life': { budget: 5000, trustShift: 0, competitorShift: 0, docDelay: 1 },
    hard: { budget: 3000, trustShift: -10, competitorShift: -15, docDelay: 1.5 },
  },
};
