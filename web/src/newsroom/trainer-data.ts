// Data of the three phase-0 journalism trainers, in Russian and in English.
// Both versions describe the same situations in the same fictional city.
// Facts, keys and patterns are data. The patterns match the learner's text, so
// they stay valid when the prose is rewritten, as long as the facts keep their
// numbers and names.

import type { Dossier, LedeItem, PyramidItem } from '../engine/newsroom/trainers';

export const LEDES: LedeItem[] = [
  {
    id: 'lede.bridge',
    situation: 'Вы дежурите в городском издании, и в редакцию пришли факты о закрытии моста.',
    minWords: 20,
    maxWords: 40,
    seconds: 90,
    facts: [
      { id: 'closed', text: 'Сегодня с 14:00 Северный мост закрыт для машин.', essential: true, marks: ['мост', 'закры|перекры'], unless: ['южн\\p{L}* мост\\p{L}* (?:\\p{L}+ )?(?:закры|перекры)'] },
      { id: 'why', text: 'Инженеры нашли трещину в одной из опор моста.', essential: true, marks: ['трещин|опор|поврежд'] },
      { id: 'who', text: 'Об этом сообщил городской департамент транспорта.', marks: ['департамент|мэри|транспорт'] },
      { id: 'detour', text: 'Объезжать придётся по Южному мосту, и дорога займёт на 20 минут больше.', marks: ['объезд|южн'] },
      { id: 'when', text: 'Когда закончится ремонт, пока не сообщают.', marks: ['срок|ремонт'] },
      { id: 'collapse', text: 'В чате жителей пишут, что мост «вот-вот рухнет», но это ничем не подтверждено.', rumour: true, marks: ['рухн|обруш'], unless: ['слух|не подтвержд|ничем не'] },
    ],
  },
  {
    id: 'lede.water',
    situation: 'Утро, и в редакцию пришли данные об отключении воды.',
    minWords: 20,
    maxWords: 40,
    seconds: 90,
    facts: [
      { id: 'off', text: 'В трёх районах города с 9:00 нет холодной воды.', essential: true, marks: ['вод', 'нет|отключ|без'] },
      { id: 'where', text: 'Без воды остались Нижний берег, Центр и Мельничный квартал.', essential: true, marks: ['нижн\\p{L}* берег|центр|мельничн|трех район|3 район'] },
      { id: 'why', text: 'Воду отключили из-за прорыва магистрального водопровода на Кленовой улице.', marks: ['прорыв|авари|магистрал'] },
      { id: 'who', text: 'Об этом сообщил городской водоканал.', marks: ['водоканал'] },
      { id: 'until', text: 'Воду обещают дать к 18:00.', marks: ['18|вечер'] },
      { id: 'poison', text: 'В соцсетях пишут, что воду отключили из-за отравления, но это ничем не подтверждено.', rumour: true, marks: ['отрав|яд'], unless: ['слух|не подтвержд|ничем не'] },
    ],
  },
  {
    id: 'lede.fare',
    situation: 'Вечер среды, и в редакцию пришли итоги заседания городского совета.',
    minWords: 15,
    maxWords: 40,
    seconds: 90,
    facts: [
      { id: 'fare', text: 'С 1 марта проезд в городских автобусах подорожает с 50 до 56 нордов, то есть на 12 %.', essential: true, marks: ['проезд|билет|автобус', 'подорож|повыс|вырас|дорож|56|12'] },
      { id: 'when', text: 'Новые цены начнут действовать 1 марта.', essential: true, marks: ['март'] },
      { id: 'who', text: 'Решение в среду принял городской совет: за проголосовал 21 депутат, против — четыре.', marks: ['совет|депутат'] },
      { id: 'kids', text: 'Льготы для школьников и пенсионеров сохранятся.', marks: ['льгот'] },
      { id: 'why', text: 'Депутаты объяснили решение ростом цен на топливо.', marks: ['топлив|бензин|солярк'] },
      { id: 'double', text: 'В городском чате пишут, что к лету проезд подорожает вдвое, но это ничем не подтверждено.', rumour: true, marks: ['вдвое|в два раза|в 2 раза'], unless: ['слух|не подтвержд|ничем не'] },
    ],
  },
  {
    id: 'lede.rink',
    situation: 'Утро четверга, и в редакцию пришло сообщение администрации парка.',
    minWords: 20,
    maxWords: 40,
    seconds: 90,
    facts: [
      { id: 'closed', text: 'Каток в Центральном парке закрыт с утра четверга.', essential: true, marks: ['като', 'закры|не работа'] },
      { id: 'why', text: 'В среду вечером лёд у бортика треснул под двумя подростками; оба выбрались сами, никто не пострадал.', essential: true, marks: ['лед|трещин|треснул|провалил'] },
      { id: 'who', text: 'О закрытии катка сообщила администрация парка.', marks: ['администрац|парк'] },
      { id: 'check', text: 'Специалисты проверяют толщину льда; когда каток откроется, пока неизвестно.', marks: ['толщин|провер|откро'] },
      { id: 'drown', text: 'В соцсетях пишут, что под лёд «ушли пятеро детей», но это ничем не подтверждено.', rumour: true, marks: ['пятер|5 дет|утон|погиб'], unless: ['слух|не подтвержд|ничем не|никто не (?:утонул|провалил|ушёл под|ушел под)|не утонул|без погибших|без жертв|обошлось без'] },
    ],
  },
];

export const LEDES_EN: LedeItem[] = [
  {
    id: 'lede.bridge',
    situation: 'You are on duty at a city news site, and the newsroom has received the facts about a bridge closure.',
    minWords: 20,
    maxWords: 40,
    seconds: 90,
    facts: [
      { id: 'closed', text: 'The North Bridge has been closed to cars since 14:00 today.', essential: true, marks: ['bridge', 'clos|shut'], unless: ['south bridge (?:\\p{L}+ ){0,2}(?:clos|shut)'] },
      { id: 'why', text: 'Engineers found a crack in one of the bridge’s piers.', essential: true, marks: ['crack|pier|damage'] },
      { id: 'who', text: 'The city transport department announced the closure.', marks: ['department|city hall|transport'] },
      { id: 'detour', text: 'Drivers will have to use the South Bridge, which adds 20 minutes to the trip.', marks: ['detour|diversion|south'] },
      { id: 'when', text: 'No date has been given for the end of the repairs.', marks: ['repair|reopen'] },
      { id: 'collapse', text: 'A residents’ chat says the bridge is “about to collapse”, but nothing confirms it.', rumour: true, marks: ['collaps|fall down|give way'], unless: ['rumou?r|unconfirmed|not confirmed|nothing confirms'] },
    ],
  },
  {
    id: 'lede.water',
    situation: 'It is morning, and the newsroom has received the facts about a water outage.',
    minWords: 20,
    maxWords: 40,
    seconds: 90,
    facts: [
      { id: 'off', text: 'Three districts of the city have had no cold water since 9:00.', essential: true, marks: ['water', 'no |cut|off|without|outage'] },
      { id: 'where', text: 'Lower Bank, the Centre and the Mill Quarter are without water.', essential: true, marks: ['lower bank|centre|center|mill quarter|three districts|3 districts'] },
      { id: 'why', text: 'The water was cut off after a burst main on Maple Street.', marks: ['burst|main|leak|break'] },
      { id: 'who', text: 'The city water utility announced the outage.', marks: ['utility|water company|waterworks'] },
      { id: 'until', text: 'The supply is expected back by 18:00.', marks: ['18|evening|6 ?pm'] },
      { id: 'poison', text: 'Social media posts say the water was cut off because of poisoning, but nothing confirms it.', rumour: true, marks: ['poison|toxic'], unless: ['rumou?r|unconfirmed|not confirmed|nothing confirms'] },
    ],
  },
  {
    id: 'lede.fare',
    situation: 'It is Wednesday evening, and the newsroom has received the results of the city council meeting.',
    minWords: 15,
    maxWords: 40,
    seconds: 90,
    facts: [
      { id: 'fare', text: 'From 1 March a city bus fare will rise from 50 to 56 nords, an increase of 12%.', essential: true, marks: ['fare|ticket|bus', 'rise|rising|up|increase|hike|56|12'] },
      { id: 'when', text: 'The new fares take effect on 1 March.', essential: true, marks: ['march'] },
      { id: 'who', text: 'The city council decided on Wednesday by 21 votes to 4.', marks: ['council'] },
      { id: 'kids', text: 'Discounts for schoolchildren and pensioners will stay.', marks: ['discount|concession'] },
      { id: 'why', text: 'Council members cited rising fuel prices.', marks: ['fuel|diesel|petrol'] },
      { id: 'double', text: 'A city chat says fares will double by the summer, but nothing confirms it.', rumour: true, marks: ['double|twice|two-?fold'], unless: ['rumou?r|unconfirmed|not confirmed|nothing confirms'] },
    ],
  },
  {
    id: 'lede.rink',
    situation: 'It is Thursday morning, and the newsroom has received a notice from the park management.',
    minWords: 20,
    maxWords: 40,
    seconds: 90,
    facts: [
      { id: 'closed', text: 'The ice rink in Central Park has been closed since Thursday morning.', essential: true, marks: ['rink|ice', 'clos|shut'] },
      { id: 'why', text: 'On Wednesday evening the ice by the barrier cracked under two teenagers; both climbed out and nobody was hurt.', essential: true, marks: ['crack|broke|gave way|fell through|went through'] },
      { id: 'who', text: 'The park management announced the closure.', marks: ['management|park'] },
      { id: 'check', text: 'Specialists are checking the thickness of the ice; no reopening date has been given.', marks: ['thick|check|reopen'] },
      { id: 'drown', text: 'Social media posts say “five children went under the ice”, but nothing confirms it.', rumour: true, marks: ['five|5 child|drown|died|dead'], unless: ['rumou?r|unconfirmed|not confirmed|nothing confirms|(?:nobody|no one) (?:drowned|went under|fell through)'] },
    ],
  },
];

export const PYRAMID: PyramidItem = {
  id: 'pyramid.library',
  title: 'Центральная библиотека закрывается на ремонт',
  paragraphs: [
    { id: 'p1', essential: true, text: 'Центральная городская библиотека закроется на ремонт с 1 февраля на полгода, сообщила мэрия.', why: 'Это главная новость: что случится, когда и кто сообщил. Она стоит первой, потому что многие читатели дальше не пойдут.' },
    { id: 'p2', essential: true, text: 'Читатели смогут брать книги в филиале на Кленовой улице, который продлит часы работы до 21:00.', why: 'Это второе, что нужно читателю: где теперь брать книги. Без этого абзаца новость нельзя сокращать.' },
    { id: 'p3', text: 'Ремонт оплатит городской бюджет: в здании заменят кровлю, отопление и проводку.', why: 'Этот абзац отвечает на следующий вопрос читателя после того, где брать книги: что будут делать с библиотекой и кто за это платит.' },
    { id: 'p4', rank: 3, text: 'Последний капитальный ремонт здания был в 1987 году.', why: 'Дата прошлого ремонта объясняет, почему ремонт нужен, но читателю она важна меньше, чем сам ремонт. Этот абзац и слова директора о холоде можно поставить в любом порядке.' },
    { id: 'p5', rank: 3, text: 'Директор библиотеки рассказала, что в читальном зале зимой было 14 градусов.', why: 'Слова директора о холоде тоже объясняют, зачем ремонт, и стоят после самого ремонта. Этот абзац и дату прошлого ремонта можно поставить в любом порядке.' },
    { id: 'p6', text: 'Библиотеку открыли в 1956 году, в её фонде 400 тысяч книг.', why: 'История библиотеки — самая необязательная подробность, поэтому её отрезают первой.' },
  ],
};

export const PYRAMID_EN: PyramidItem = {
  id: 'pyramid.library',
  title: 'The Central Library closes for renovation',
  paragraphs: [
    { id: 'p1', essential: true, text: 'The Central City Library will close for renovation for six months from 1 February, City Hall announced.', why: 'This is the news itself: what will happen, when, and who announced it. It comes first because many readers go no further.' },
    { id: 'p2', essential: true, text: 'Readers can borrow books at the branch on Maple Street, which will stay open until 21:00.', why: 'This is the next thing readers need: where to get books now. The story cannot be cut without it.' },
    { id: 'p3', text: 'The city budget will pay for the work: the roof, the heating and the wiring will be replaced.', why: 'This answers the reader’s next question after where to get books: what will be done to the library and who pays.' },
    { id: 'p4', rank: 3, text: 'The building was last fully renovated in 1987.', why: 'The date of the last renovation explains why the work is needed, but it matters less than the work itself. This paragraph and the director’s words about the cold can go in either order.' },
    { id: 'p5', rank: 3, text: 'The library’s director said the reading room was 14 degrees in winter.', why: 'The director’s words about the cold also explain why the work is needed and come after the work itself. This paragraph and the date of the last renovation can go in either order.' },
    { id: 'p6', text: 'The library opened in 1956 and holds 400,000 books.', why: 'The library’s history is the least necessary detail, so it is the first to be cut.' },
  ],
};

/** The second pyramid, for course 1: a council decision on fares. */
export const PYRAMID_FARE: PyramidItem = {
  id: 'pyramid.fare',
  title: 'Проезд в автобусах подорожает с 1 марта',
  paragraphs: [
    { id: 'p1', essential: true, text: 'Городской совет Нордвика в среду решил поднять плату за проезд в городских автобусах с 1 марта на 12 %, с 50 до 56 нордов.' },
    { id: 'p2', essential: true, text: 'Льготы для школьников и пенсионеров сохранятся, а проездной на месяц подорожает на 20 %.' },
    { id: 'p3', text: '«Топливо за год подорожало на треть, и держать старую цену мы больше не можем», — сказал на заседании председатель транспортной комиссии совета Карл Вебер.' },
    { id: 'p4', text: 'Против голосовали четыре депутата из 25. Депутат Анна Орлова предложила сначала проверить расходы перевозчика, но предложение не прошло.' },
    { id: 'p5', text: 'Городские автобусы перевозят около 90 тысяч пассажиров в день.' },
    { id: 'p6', text: 'В последний раз проезд дорожал три года назад, тогда цена выросла на 8 %.' },
  ],
};

export const PYRAMID_FARE_EN: PyramidItem = {
  id: 'pyramid.fare',
  title: 'Bus fares to rise from 1 March',
  paragraphs: [
    { id: 'p1', essential: true, text: 'The city council decided on Wednesday to raise bus fares by 12%, from 50 to 56 nords, from 1 March.' },
    { id: 'p2', essential: true, text: 'Discounts for schoolchildren and pensioners will stay, while the monthly pass will go up by 20%.' },
    { id: 'p3', text: '“Fuel has gone up by a third in a year, and we can no longer hold the old fare,” Karl Weber, who chairs the council’s transport committee, told the meeting.' },
    { id: 'p4', text: 'Four of the 25 council members voted against. Councillor Anna Orlova proposed auditing the bus operator’s costs first, but the proposal failed.' },
    { id: 'p5', text: 'City buses carry about 90,000 passengers a day.' },
    { id: 'p6', text: 'Fares last went up three years ago, by 8%.' },
  ],
};

export const DOSSIER: Dossier = {
  id: 'factcheck.zoo',
  title: 'Досье: «Зоопарк продают под парковку»',
  docs: [
    {
      id: 'd-satire',
      title: '«Мэрия продаст зоопарк под парковку для самокатов»',
      outlet: 'сайт «Вестник Абсурда»',
      satire: true,
      text: 'Мэрия продаст городской зоопарк под парковку для самокатов, сообщил мэр на совещании. Жирафов переселят в торговый центр, а пингвинов — в фонтан на площади.\n\nВнизу страницы мелким шрифтом: «Все материалы сайта — вымысел, любые совпадения случайны».',
    },
    {
      id: 'd-decree',
      title: 'Постановление мэрии № 412 о зоопарке',
      outlet: 'официальный сайт мэрии',
      text: 'Зоопарк передаётся из муниципальной собственности в областную. Территория зоопарка сохраняет целевое назначение. Срок передачи — до 1 июля.',
    },
    {
      id: 'd-news',
      title: '«Зоопарк перейдёт области»',
      outlet: 'областная газета',
      text: 'Директор зоопарка рассказал, что после передачи области бюджет зоопарка вырастет на 30 процентов. Животных никуда не перевозят.',
    },
    {
      id: 'd-post',
      title: 'Пост в городском сообществе',
      outlet: 'городское сообщество в соцсети',
      text: 'Всё, зоопарку конец! Продают под парковку, жирафов в торговый центр. Мэр сам сказал!',
    },
  ],
  claims: [
    { id: 'c1', quoteMarks: 'област|назначени|передает|парковк|прода', text: 'Мэрия продаёт зоопарк под парковку.', verdict: 'false', evidence: ['d-decree'], explain: 'По постановлению мэрии № 412 зоопарк переходит области и сохраняет своё назначение, а «продажа под парковку» пришла с сатирического сайта.' },
    { id: 'c2', quoteMarks: 'област|собственност', text: 'Зоопарк переходит из городской собственности в областную.', verdict: 'true', evidence: ['d-decree'], explain: 'Это прямо сказано в постановлении мэрии № 412.' },
    { id: 'c3', quoteMarks: 'перевоз|назначени', text: 'Жирафов переселят в торговый центр.', verdict: 'false', evidence: ['d-decree', 'd-news'], explain: 'Утверждение пришло с сатирического сайта, который сам называет свои материалы вымыслом. По постановлению мэрии № 412 территория зоопарка сохраняет своё назначение, а директор зоопарка прямо говорит, что животных никуда не перевозят.' },
    { id: 'c4', quoteMarks: 'област|назначени', text: 'Мэрия избавляется от зоопарка.', verdict: 'misleading', evidence: ['d-decree'], explain: 'Город действительно передаёт зоопарк, но области, и зоопарк сохраняет своё назначение. Слово «избавляется» внушает, что зоопарк закроют, а этого в документах нет.' },
    { id: 'c5', quoteMarks: '30|бюджет', text: 'После передачи области бюджет зоопарка вырастет на 30 процентов.', verdict: 'unverifiable', evidence: ['d-news'], explain: 'Это обещание директора зоопарка в интервью областной газете: выберите эту статью, потому что для вердикта «нельзя проверить» указывают документ, где утверждение прозвучало. В постановлении о бюджете ничего не сказано, поэтому проверить цифру по досье нельзя, и в материале её можно привести только со ссылкой на директора.' },
  ],
};

export const DOSSIER_EN: Dossier = {
  id: 'factcheck.zoo',
  title: 'Dossier: “The zoo is being sold for a car park”',
  docs: [
    {
      id: 'd-satire',
      title: '“City Hall to sell the zoo for an e-scooter car park”',
      outlet: 'the Absurd Herald website',
      satire: true,
      text: 'City Hall will sell the city zoo to make room for an e-scooter car park, the mayor told a meeting. The giraffes will move to a shopping centre and the penguins to the fountain on the main square.\n\nIn small print at the bottom of the page: “Everything on this site is fiction. Any resemblance to real events is coincidental.”',
    },
    {
      id: 'd-decree',
      title: 'City Hall resolution No. 412 on the zoo',
      outlet: 'City Hall’s official website',
      text: 'The zoo is transferred from municipal to regional ownership. The zoo grounds keep their designated use. The transfer is to be completed by 1 July.',
    },
    {
      id: 'd-news',
      title: '“The zoo passes to the region”',
      outlet: 'a regional newspaper',
      text: 'The zoo’s director said that after the transfer to the region the zoo’s budget will grow by 30%. No animals are being moved anywhere.',
    },
    {
      id: 'd-post',
      title: 'A post in a city community group',
      outlet: 'a city community group on social media',
      text: 'That’s it, the zoo is finished! They’re selling it for a car park, the giraffes are going to a shopping centre. The mayor said so himself!',
    },
  ],
  claims: [
    { id: 'c1', quoteMarks: 'region|designated use|transfer|car park|sell', text: 'City Hall is selling the zoo for a car park.', verdict: 'false', evidence: ['d-decree'], explain: 'Under City Hall resolution No. 412 the zoo passes to the region and keeps its use; the “sale for a car park” came from a satirical site.' },
    { id: 'c2', quoteMarks: 'region|ownership', text: 'The zoo passes from city to regional ownership.', verdict: 'true', evidence: ['d-decree'], explain: 'City Hall resolution No. 412 says so directly.' },
    { id: 'c3', quoteMarks: 'moved|designated use', text: 'The giraffes will be moved to a shopping centre.', verdict: 'false', evidence: ['d-decree', 'd-news'], explain: 'The claim came from a satirical site that calls everything it publishes fiction. Under City Hall resolution No. 412 the zoo grounds keep their use, and the zoo’s director says plainly that no animals are being moved.' },
    { id: 'c4', quoteMarks: 'region|designated use', text: 'City Hall is getting rid of the zoo.', verdict: 'misleading', evidence: ['d-decree'], explain: 'The city is indeed handing the zoo over, but to the region, and the zoo keeps its use. “Getting rid of” suggests the zoo will close, which no document says.' },
    { id: 'c5', quoteMarks: '30|budget', text: 'After the transfer the zoo’s budget will grow by 30%.', verdict: 'unverifiable', evidence: ['d-news'], explain: 'This is the zoo director’s promise in an interview with a regional newspaper: choose that article, because for “unverifiable” you give the document where the claim was made. The resolution says nothing about the budget, so the dossier cannot confirm the figure, and a story can only report it as the director’s claim.' },
  ],
};

/** The trainers' data in the learner's language. */
export function trainerData(language: 'ru' | 'en'): { LEDES: LedeItem[]; PYRAMID: PyramidItem; PYRAMIDS: PyramidItem[]; DOSSIER: Dossier } {
  return language === 'en'
    ? { LEDES: LEDES_EN, PYRAMID: PYRAMID_EN, PYRAMIDS: [PYRAMID_EN, PYRAMID_FARE_EN], DOSSIER: DOSSIER_EN }
    : { LEDES, PYRAMID, PYRAMIDS: [PYRAMID, PYRAMID_FARE], DOSSIER };
}
