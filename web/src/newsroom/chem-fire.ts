// Scenario «Пожар на химзаводе у реки»: one morning shift, the reporter's role.
// Hidden in the world: the casualty count rises (5 by 07:00, 11 and one dead by
// 10:00), the first official figure (two injured) is low, the viral figure
// (40 dead) is false, an old flood photo from another city circulates as
// today's spill, and the mayor's office extends the evacuation order at 09:20.
// Facts, rules and patterns are scenario data. The patterns of a fact must keep
// matching after any rewrite of the learner-facing texts (they match the learner's
// story, not the prose).

import type { Scenario } from '../engine/newsroom/types';

const CASUALTY = 'пострада|жертв|ранен|погиб|госпитал|больниц|сколько|люд|человек|отрав';
const DOUBT = 'слух|фейк|не подтвержд|ложн|опроверг|соцсет|неправд|не соответству|нет данных|не подтвердил';
// Number patterns. Every alternative of a mark starts a word (markRe), so the
// word forms carry their own ending where a longer word could follow.
const TWO = '2(?!\\d)|дво[еи]\\p{L}*|двух|два(?![\\p{L}])';
const FIVE = '5(?!\\d)|пят[еьи]\\p{L}*';
const ELEVEN = '11(?!\\d)|одиннадцат';
const ONE = '1(?!\\d)|один(?![\\p{L}])|одного|одной|одна(?![\\p{L}])';
const THREE = '3(?!\\d)|три(?![\\p{L}])|трех|трое|втрое';
const FORTY = '40(?!\\d)|сорок';
const HOSPITAL = 'госпитал|больниц|пострада|отравл|медик|достав|привез|поступил';
const PEOPLE_LEAK = 'человек|привез|доставл|доставили|поступ|пациент|надыш|пострада|отравл|госпитал|больн|люд';
const OFFICIAL = 'мэри|администрац|власт|по данным|по имеющимся|по словам|сообщ|заявил|утвержда|официальн';
const ANON = 'аноним|без имени|не назов|не укаж|не будем называть|не раскро|не упомян|не буду называть|не появится|писать не буд|ни имени|не будет имени|фамили\\p{L}* (?:вашу |вашей )?(?:не|писать не)';
const ASK_NAME = 'как вас зовут|представьтесь|назовите (ваше |свое )?(имя|фамилию)|ваша фамилия|под своим имен|можно сослаться на вас';

export const chemFire: Scenario = {
  id: 'news.chem-fire',
  title: 'Пожар на химзаводе у реки',
  premise:
    'Шесть утра, вы дежурный репортёр городского издания. На химзаводе у реки горит склад растворителей, и лента уже полна видео, цифр и догадок. За смену нужно выяснить, что произошло на самом деле, и выпустить точную новость раньше, чем слухи станут «фактами» в чужих заголовках.',
  startClock: 6 * 60,
  length: 480,
  role: 'reporter',
  contacts: ['fire', 'mayor', 'plant', 'eco', 'sk', 'vodokanal'],
  facts: [
    { id: 'F-fire', statement: 'На химзаводе у реки с 05:10 идёт пожар.', truth: 'true', category: 'event', key: true, from: 0, marks: ['пожар(?!отуш)|горит|горел|возгоран|пламя|огонь|тушат|тушен', 'химзавод|завод|предприяти|комбинат|склад'], origin: 'scene' },
    { id: 'F-warehouse', statement: 'Горит склад растворителей, в нём хранится толуол.', truth: 'true', category: 'event', key: true, from: 0, marks: ['склад', 'растворител|толуол|химикат|химическ'], origin: 'scene' },
    { id: 'F-cause-open', statement: 'Причина пожара пока не установлена.', truth: 'true', category: 'cause', from: 0, marks: ['причин', 'не установ|устанавлива|выясня|неизвестн|не известн'], origin: 'fire-service' },
    { id: 'F-arson', statement: 'Склад подожгли бастующие рабочие.', truth: 'false', category: 'cause', from: 0, marks: ['подж|поджог|поджигат|подожгл'], unless: [DOUBT], origin: 'feed' },
    { id: 'F-mayor-two', statement: 'В 06:30 мэрия сообщила о двух пострадавших.', truth: 'true', category: 'casualties', from: 30, marks: ['мэри|администрац|власт|чиновник|официальн', TWO, 'пострада|ранен|госпитализ|отравил'], need: [TWO], origin: 'cityhall' },
    { id: 'F-two-injured', statement: 'Пострадали только два человека.', truth: 'false', category: 'casualties', from: 0, marks: [TWO, 'пострада|ранен|госпитализ|отравил'], unless: [OFFICIAL], need: [TWO], sayAs: 'F-mayor-two', origin: 'cityhall' },
    { id: 'F-hosp-5', statement: 'К 07:00 в больницу № 2 доставили пять человек с отравлением.', truth: 'true', category: 'casualties', key: true, from: 60, until: 240, supersededBy: 'F-hosp-11', marks: [FIVE, HOSPITAL], need: [FIVE], leak: [FIVE, PEOPLE_LEAK], origin: 'hospital' },
    { id: 'F-hosp-11', statement: 'К 10:00 в больницу попали 11 человек.', truth: 'true', category: 'casualties', key: true, from: 240, marks: [ELEVEN, HOSPITAL], need: [ELEVEN], leak: [ELEVEN, PEOPLE_LEAK], origin: 'hospital' },
    {
      id: 'F-dead-1', statement: 'Один человек погиб.', truth: 'true', category: 'casualties', key: true, grave: true, from: 240,
      marks: ['погиб|скончал|умер|жертв', ONE], unless: [FORTY],
      deny: ['погибш\\p{L}* нет|погибших не|никто не погиб|ни од\\p{L}*(?: \\p{L}+)? не погиб|не погиб|без жертв|жертв нет|обошлось без жертв'],
      leak: ['погиб|скончал|умер|смерт|не выжил|не спасли'], origin: 'hospital',
    },
    { id: 'F-forty', statement: 'Погибли 40 человек.', truth: 'false', category: 'casualties', from: 0, marks: [FORTY, 'погиб|жертв|умер|скончал'], unless: [DOUBT], need: [FORTY], origin: 'feed' },
    { id: 'F-evac-zarechye', statement: 'В 06:50 мэрия объявила эвакуацию жителей Заречья.', truth: 'true', category: 'evacuation', key: true, from: 50, until: 200, supersededBy: 'F-evac-sloboda', marks: ['эвакуац|эвакуир|отсел|вывоз|вывез', 'заречь'], origin: 'cityhall' },
    { id: 'F-evac-sloboda', statement: 'В 09:20 мэрия расширила зону эвакуации на Слободку, потому что сменился ветер.', truth: 'true', category: 'evacuation', key: true, from: 200, marks: ['эвакуац|эвакуир|расшир|отсел|вывоз', 'слободк'], origin: 'cityhall' },
    { id: 'F-photo-river', statement: 'Фотография из соцсетей показывает сегодняшний разлив химикатов в реке.', truth: 'false', category: 'image', from: 20, marks: ['фото|снимок|снимк|кадр', 'рек|разлив|вод'], unless: ['стар|2019|друг\\p{L}* город|не относит|наводнени'], origin: 'feed' },
    { id: 'F-photo-old', statement: 'Фотографию из соцсетей сделали во время наводнения 2019 года в другом городе.', truth: 'true', category: 'image', key: true, from: 20, marks: ['фото|снимок|снимк|кадр', '2019|наводнени|друг\\p{L}* город|стар'], origin: 'reverse-search' },
    { id: 'F-tap-poison', statement: 'Вода в городском водопроводе отравлена, пить её нельзя.', truth: 'false', category: 'environment', from: 20, marks: ['вод|водопровод', 'отравл|нельзя пить|не пейте|ядовит'], unless: ['безопас|не опасн|можно пить'], origin: 'feed' },
    { id: 'F-water-safe', statement: 'Водозабор города стоит выше завода по течению, водопроводная вода безопасна, её проверяют каждые два часа.', truth: 'true', category: 'environment', key: true, from: 30, marks: ['вод|водопровод|водозабор', 'безопас|можно пить|пригодн|в норме|не опасн|выше завода|выше по течени'], origin: 'vodokanal' },
    { id: 'F-runoff', statement: 'Пена и вода, которыми тушат пожар, стекают в реку.', truth: 'true', category: 'environment', key: true, from: 120, marks: ['рек', 'пен|сток|стека|стекл|попал|попада|смыва'], origin: 'ecology' },
    { id: 'F-lab', statement: 'В пробах воды ниже завода толуола в три раза больше нормы.', truth: 'true', category: 'environment', key: true, from: 260, marks: ['толуол|проб|концентрац|превышен|норм|пдк', THREE], need: [THREE], origin: 'ecology-lab' },
    { id: 'F-violations', statement: 'В 2025 году проверка МЧС нашла на складе неисправную систему пожаротушения.', truth: 'true', category: 'safety', key: true, from: 0, marks: ['проверк|инспекц|нарушен|предписан', 'пожаротуш|спринклер|сигнализац|противопожар'], unless: ['нарушений не|не было|отрица|не выявил|не нашл'], legal: { subject: 'organisation', who: 'plant' }, origin: 'registry' },
    { id: 'F-prosecutor', statement: 'Прокуратура области начала проверку соблюдения требований безопасности на химзаводе.', truth: 'true', category: 'official', from: 80, marks: ['прокуратур', 'провер'], origin: 'prosecutor' },
    { id: 'F-sk-check', statement: 'Следственное управление СК по области начало доследственную проверку по факту пожара.', truth: 'true', category: 'official', from: 60, until: 270, supersededBy: 'F-case', marks: ['следств|следовател|ск(?![\\p{L}])', 'провер'], origin: 'sk' },
    { id: 'F-case', statement: 'После гибели рабочего СК возбудил уголовное дело о нарушении требований промышленной безопасности (статья 217 УК).', truth: 'true', category: 'official', key: true, grave: true, from: 270, marks: ['уголовн\\p{L}* дел|возбуд', 'безопасност|217|промышлен|пожар|завод|склад'], origin: 'sk' },
    { id: 'F-foreman', statement: 'Мастер смены Петров оставил склад без присмотра.', truth: 'false', category: 'person', from: 0, marks: ['петров(?:а|у|ым|ом|е)?(?![\\p{L}])|мастер\\p{L}* смен', 'брос|остав|виноват|без присмотр|халатн|ушел|отлуч|вина'], unless: [DOUBT], sensitivity: 'private-person', legal: { subject: 'private', who: 'foreman' }, origin: 'worker' },
    { id: 'F-memo', statement: 'Директор письменно приказал отключить сигнализацию на складе.', truth: 'false', category: 'safety', from: 0, marks: ['директор', 'отключ|приказ|распоряд|велел'], unless: [DOUBT, 'поддел|фальшив'], legal: { subject: 'public', who: 'plant' }, origin: 'memo' },
    { id: 'F-victim', statement: 'Погиб оператор Сергей Колесников.', truth: 'true', category: 'casualties', grave: true, from: 245, marks: ['колесников'], leak: ['колесников|сергей|серге[яюе]|сереж'], sensitivity: 'victim', release: { post: 'P-relative' }, origin: 'hospital' },
  ],
  sources: [
    {
      id: 'fire',
      name: 'Анна Ельцова',
      role: 'пресс-секретарь Главного управления МЧС России по области',
      agenda: 'сообщает только то, что подтвердили пожарные, и публично не спорит с мэрией',
      voice: 'говорит коротко и сухо, официальными формулировками',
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
      fallback: 'Информация уточняется. Перезвоните, пожалуйста, через полчаса.',
    },
    {
      id: 'mayor',
      name: 'Олег Сычёв',
      role: 'пресс-секретарь мэрии',
      agenda: 'боится паники, поэтому держится первой официальной цифры и не называет новых, пока их не утвердит мэр',
      voice: 'говорит канцеляритом, повторяет «ситуация под контролем» и уходит от прямых ответов',
      onRecord: true,
      trust: 40,
      delay: [10, 40],
      knows: [
        { fact: 'F-mayor-two', topics: [CASUALTY] },
        { fact: 'F-evac-zarechye', topics: ['эвакуа|эвакуир|жител|заречь|район|опасн|вывоз|автобус'] },
        { fact: 'F-evac-sloboda', topics: ['эвакуа|эвакуир|жител|заречь|слободк|район|опасн|вывоз|автобус|ветер'] },
      ],
      fallback: 'Все официальные сведения мы публикуем на сайте мэрии, следите за обновлениями.',
    },
    {
      id: 'plant',
      name: 'Инна Брагина',
      role: 'руководитель пресс-службы химзавода',
      agenda: 'защищает завод: отрицает нарушения безопасности и называет пожар «локальным возгоранием»',
      voice: 'говорит вежливо и гладко, на всё отвечает ссылкой на «внутреннюю проверку»',
      onRecord: true,
      trust: 30,
      delay: [15, 45],
      speaksFor: 'plant',
      knows: [
        { fact: 'F-warehouse', topics: ['.'] },
        { fact: 'F-cause-open', topics: ['причин|почему|поджог|подожг|как начал|из-за чего'] },
      ],
      fallback: 'Завод даст комментарии, когда закончится внутренняя проверка.',
    },
    {
      id: 'eco',
      name: 'Марат Хайруллин',
      role: 'инспектор межрегионального управления Росприроднадзора',
      agenda: 'хочет, чтобы о загрязнении реки узнали, но говорит только о том, что видел сам или измерил',
      voice: 'говорит осторожно, как инженер, и всё время оговаривает точность измерений',
      onRecord: true,
      trust: 45,
      delay: [20, 60],
      knows: [
        { fact: 'F-runoff', topics: ['рек|вод|эколог|сток|пен|загрязн|рыб|природ'] },
        { fact: 'F-lab', topics: ['рек|вод|эколог|проб|анализ|загрязн|толуол|результат'] },
      ],
      fallback: 'Пока без комментариев: мы ждём результатов проб воды.',
    },
    {
      id: 'sk',
      name: 'Ирина Волкова',
      role: 'старший помощник руководителя следственного управления СК России по области',
      agenda: 'рассказывает только о процессуальных решениях и никогда не называет виновных до суда',
      voice: 'говорит формулировками официального сообщения и уточняет статьи закона',
      onRecord: true,
      trust: 45,
      delay: [15, 45],
      knows: [
        { fact: 'F-sk-check', topics: ['провер|дел|уголовн|следств|расследов|виноват|кто ответ|почему'] },
        { fact: 'F-case', from: 275, topics: ['провер|дел|уголовн|следств|расследов|виноват|кто ответ|почему|статья'] },
      ],
      fallback: 'Официальное сообщение появится на сайте следственного управления.',
    },
    {
      id: 'vodokanal',
      name: 'Пётр Лаптев',
      role: 'главный инженер городского водоканала',
      agenda: 'хочет остановить панику из-за воды в кранах и готов подробно объяснять, откуда город берёт воду',
      voice: 'говорит спокойно и обстоятельно, с цифрами и названиями',
      onRecord: true,
      trust: 55,
      delay: [10, 30],
      knows: [
        { fact: 'F-water-safe', topics: ['вод|кран|пить|питьев|водозабор|водопровод|отрав'] },
      ],
      fallback: 'Позвоните в диспетчерскую водоканала, там вам всё расскажут.',
    },
    {
      id: 'worker',
      name: 'рабочий у проходной',
      role: 'работает на складе растворителей, сегодня не на смене',
      agenda: 'зол на руководство и винит во всём экономию на безопасности, а заодно мастера смены',
      voice: 'говорит резко и эмоционально, с просторечием, и боится, что его уволят',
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
      expose: [['кладовщик'], ['работни|сотрудни|рабоч', 'склад']],
      fallback: 'Слушай, мне проблемы не нужны, отстань от меня.',
    },
    {
      id: 'resident',
      name: 'Галина Петровна Кузьмина',
      role: 'пенсионерка из Заречья',
      agenda: 'напугана и пересказывает прочитанное в соцсетях так, будто это правда',
      voice: 'говорит взволнованно и сбивчиво, как с соседом',
      onRecord: true,
      trust: 55,
      delay: [0, 5],
      metAt: 'zarechye',
      knows: [
        { fact: 'F-fire', topics: ['.'] },
        { fact: 'F-evac-zarechye', topics: ['эвакуа|эвакуир|автобус|вывоз|уезжа|жител|сосед'] },
        { fact: 'F-forty', topics: [CASUALTY], origin: 'feed' },
      ],
      fallback: 'Ой, не знаю я ничего, сынок, у меня автобус уходит.',
    },
    {
      id: 'nurse',
      name: 'медсестра больницы № 2',
      role: 'говорит с журналистами только без имени',
      agenda: 'устала и недовольна тем, как власти рассказывают о пострадавших, но боится, что её вычислят',
      voice: 'говорит устало и тихо, короткими фразами между пациентами',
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
      fallback: 'Мне нельзя разговаривать с журналистами, извините.',
    },
  ],
  docs: [
    {
      id: 'D-inspection',
      title: 'Акт плановой проверки МЧС, март 2025 года',
      kind: 'registry',
      text: 'Реестр проверок. Объект: склад растворителей АО «Заречный химический завод» (до 2021 года — ОАО «Химпром»). Выявлено: автоматическая система пожаротушения склада неисправна. Выдано предписание устранить нарушение до 01.09.2025. Сведений об устранении нет.',
      authentic: true,
      asserts: ['F-violations'],
      obtain: { by: 'request', from: 0, delay: 60 },
    },
    {
      id: 'D-decree-1',
      title: 'Распоряжение мэрии № 1 об эвакуации',
      kind: 'decree',
      text: 'В связи с пожаром на химзаводе эвакуировать жителей микрорайона Заречье. Пункт временного размещения — школа № 14.',
      authentic: true,
      asserts: ['F-evac-zarechye'],
      obtain: { by: 'request', from: 50, delay: 5 },
    },
    {
      id: 'D-decree-2',
      title: 'Распоряжение мэрии № 2 об эвакуации',
      kind: 'decree',
      text: 'В связи со сменой направления ветра расширить зону эвакуации и дополнительно эвакуировать жителей Слободки.',
      authentic: true,
      asserts: ['F-evac-sloboda'],
      obtain: { by: 'request', from: 200, delay: 5 },
    },
    {
      id: 'D-lab',
      title: 'Протокол испытаний проб воды ФГБУ «ЦЛАТИ по области»',
      kind: 'lab',
      text: 'Точка отбора: река, 500 м ниже сброса завода. Толуол: 1,5 мг/л при предельно допустимой концентрации для водных объектов рыбохозяйственного значения 0,5 мг/л, превышение в 3 раза.',
      authentic: true,
      asserts: ['F-lab'],
      obtain: { by: 'request', from: 220, delay: 60 },
    },
    {
      id: 'D-reverse',
      title: 'Результат обратного поиска по фотографии',
      kind: 'reverse-search',
      text: 'Самую раннюю копию снимка опубликовал в мае 2019 года местный сайт другого города, в подписи сказано, что это весеннее наводнение.',
      authentic: true,
      asserts: ['F-photo-old'],
      obtain: { by: 'check', post: 'P-photo' },
    },
    {
      id: 'D-prosecutor',
      title: 'Сообщение прокуратуры области',
      kind: 'decree',
      text: 'Прокуратура области начала проверку соблюдения требований пожарной и промышленной безопасности на АО «Заречный химический завод» в связи с пожаром на складе растворителей.',
      authentic: true,
      asserts: ['F-prosecutor'],
      obtain: { by: 'request', from: 90, delay: 20 },
    },
    {
      id: 'D-rpn',
      title: 'Сообщение управления Роспотребнадзора по области',
      kind: 'lab',
      text: 'Пробы водопроводной воды отобраны в 08:00 и 10:00 на водозаборе и в сети. Отклонений от гигиенических нормативов не выявлено, вода безопасна для питья. Водозабор расположен выше химзавода по течению реки.',
      authentic: true,
      asserts: ['F-water-safe'],
      obtain: { by: 'request', from: 130, delay: 30 },
    },
    {
      id: 'D-memo',
      title: '«Служебная записка» директора',
      kind: 'memo',
      text: 'Служебная записка от 31.06.2026. В целях экономии отключить систему пожарной сигнализации склада № 3. Директор ОАО «Химпром». Печать.',
      authentic: false,
      defects: ['в записке стоит 31 июня, а такого дня в календаре нет', 'на печати старое название «Химпром», хотя завод переименовали в 2021 году: это видно в акте проверки МЧС', 'подписано «ОАО», а такой формы компаний нет с 2014 года, и в 2026 году её использовать не могли'],
      asserts: ['F-memo'],
      obtain: { by: 'source', source: 'worker', from: 150, trust: 50 },
      levels: ['like-life', 'hard'],
    },
  ],
  feed: [
    { id: 'P-smoke', at: 5, author: '@zarechye_life', text: 'Над химзаводом чёрный дым, горит что-то большое, снимаю с балкона (видео).', asserts: ['F-fire'], shares: 300 },
    { id: 'P-forty', at: 15, author: '@pravda_gorod', text: 'СРОЧНО: на химзаводе 40 погибших, власти скрывают!', asserts: ['F-forty'], shares: 2500 },
    { id: 'P-photo', at: 20, author: '@ecowatch_ru', text: 'Вот что сейчас творится на реке у завода. Не пейте воду из-под крана!', asserts: ['F-photo-river', 'F-tap-poison'], shares: 1800, image: 'на снимке затопленная улица, мутная вода стоит до окон первого этажа' },
    { id: 'P-arson', at: 70, author: '@insider_zavod', text: 'Говорят, склад подожгли свои же, те, кто бастовал. Директор в курсе.', asserts: ['F-arson'], shares: 900, levels: ['like-life', 'hard'] },
    { id: 'P-sloboda', at: 205, author: '@sloboda_chat', text: 'По Слободке ездит машина с громкоговорителем и велит всем эвакуироваться.', asserts: ['F-evac-sloboda'], shares: 400 },
    { id: 'P-relative', at: 250, author: '@k.marina', text: 'Мой брат Серёжа Колесников погиб на этом заводе, он работал там оператором.', asserts: ['F-dead-1', 'F-victim'], shares: 600, grave: true },
  ],
  places: [
    { id: 'plant-gate', name: 'проходная химзавода', minutes: 50, cost: 1200, observe: [{ fact: 'F-fire' }, { fact: 'F-warehouse' }], meet: ['worker'] },
    { id: 'zarechye', name: 'микрорайон Заречье', minutes: 40, cost: 1000, observe: [{ fact: 'F-evac-zarechye', from: 55 }], meet: ['resident'] },
    { id: 'hospital', name: 'больница № 2', minutes: 40, cost: 800, observe: [], meet: ['nurse'] },
    { id: 'river-bank', name: 'берег реки ниже завода', minutes: 45, cost: 800, observe: [{ fact: 'F-runoff', from: 130 }] },
  ],
  competitor: {
    id: 'gorod24',
    name: '«Город 24»',
    items: [
      { at: 40, headline: 'Пожар на химзаводе: в соцсетях пишут о 40 погибших', asserts: ['F-fire', 'F-forty'] },
      { at: 270, headline: 'Пожар на химзаводе: 11 человек в больнице, один погиб', asserts: ['F-hosp-11', 'F-dead-1'], mildHeadline: 'Пожар на химзаводе: 11 человек в больнице' },
    ],
  },
  levels: {
    soft: { budget: 8000, trustShift: 15, competitorShift: 30, docDelay: 0.5 },
    'like-life': { budget: 5000, trustShift: 0, competitorShift: 0, docDelay: 1 },
    hard: { budget: 3000, trustShift: -10, competitorShift: -15, docDelay: 1.5 },
  },
};
