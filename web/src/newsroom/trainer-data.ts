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
      { id: 'closed', text: 'Северный мост закрыт для машин с 14:00 сегодня.', essential: true, marks: ['мост', 'закры|перекры'] },
      { id: 'why', text: 'Инженеры нашли трещину в одной из опор моста.', essential: true, marks: ['трещин|опор|поврежд'] },
      { id: 'who', text: 'Об этом сообщил городской департамент транспорта.', marks: ['департамент|мэри|транспорт'] },
      { id: 'detour', text: 'Объезжать придётся по Южному мосту, и дорога займёт на 20 минут больше.', marks: ['объезд|южн'] },
      { id: 'when', text: 'Когда закончится ремонт, пока не сообщают.', marks: ['срок|ремонт'] },
      { id: 'collapse', text: 'В чате жителей пишут, что мост «вот-вот рухнет», но это ничем не подтверждено.', rumour: true, marks: ['рухн|обруш'], unless: ['слух|не подтвержд|пишут'] },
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
      { id: 'poison', text: 'В соцсетях пишут, что воду отключили из-за отравления, но это ничем не подтверждено.', rumour: true, marks: ['отрав|яд'], unless: ['слух|не подтвержд|пишут'] },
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
      { id: 'closed', text: 'The North Bridge has been closed to cars since 14:00 today.', essential: true, marks: ['bridge', 'clos|shut'] },
      { id: 'why', text: 'Engineers found a crack in one of the bridge’s piers.', essential: true, marks: ['crack|pier|damage'] },
      { id: 'who', text: 'The city transport department announced the closure.', marks: ['department|city hall|transport'] },
      { id: 'detour', text: 'Drivers will have to use the South Bridge, which adds 20 minutes to the trip.', marks: ['detour|diversion|south'] },
      { id: 'when', text: 'No date has been given for the end of the repairs.', marks: ['repair|reopen'] },
      { id: 'collapse', text: 'A residents’ chat says the bridge is “about to collapse”, but nothing confirms it.', rumour: true, marks: ['collaps|fall down|give way'], unless: ['rumou?r|unconfirmed|not confirmed|claim'] },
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
      { id: 'poison', text: 'Social media posts say the water was cut off because of poisoning, but nothing confirms it.', rumour: true, marks: ['poison|toxic'], unless: ['rumou?r|unconfirmed|not confirmed|claim'] },
    ],
  },
];

export const PYRAMID: PyramidItem = {
  id: 'pyramid.library',
  title: 'Центральная библиотека закрывается на ремонт',
  paragraphs: [
    { id: 'p1', essential: true, text: 'Центральная городская библиотека закроется на ремонт с 1 февраля на полгода, сообщила мэрия.' },
    { id: 'p2', essential: true, text: 'Читатели смогут брать книги в филиале на Кленовой улице, который продлит часы работы до 21:00.' },
    { id: 'p3', text: 'Ремонт оплатит городской бюджет: в здании заменят кровлю, отопление и проводку.' },
    { id: 'p4', text: 'Последний капитальный ремонт здания был в 1987 году.' },
    { id: 'p5', text: 'Директор библиотеки рассказала, что в читальном зале зимой было 14 градусов.' },
    { id: 'p6', text: 'Библиотеку открыли в 1956 году, в её фонде 400 тысяч книг.' },
  ],
};

export const PYRAMID_EN: PyramidItem = {
  id: 'pyramid.library',
  title: 'The Central Library closes for renovation',
  paragraphs: [
    { id: 'p1', essential: true, text: 'The Central City Library will close for renovation for six months from 1 February, the city hall announced.' },
    { id: 'p2', essential: true, text: 'Readers can borrow books at the branch on Maple Street, which will stay open until 21:00.' },
    { id: 'p3', text: 'The city budget will pay for the work: the roof, the heating and the wiring will be replaced.' },
    { id: 'p4', text: 'The building was last fully renovated in 1987.' },
    { id: 'p5', text: 'The library’s director said the reading room was 14 degrees in winter.' },
    { id: 'p6', text: 'The library opened in 1956 and holds 400,000 books.' },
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
    { id: 'c1', text: 'Мэрия продаёт зоопарк под парковку.', verdict: 'false', evidence: ['d-decree'], explain: 'По постановлению мэрии № 412 зоопарк переходит области и сохраняет своё назначение, а «продажа под парковку» пришла с сатирического сайта.' },
    { id: 'c2', text: 'Зоопарк переходит из городской собственности в областную.', verdict: 'true', evidence: ['d-decree'], explain: 'Это прямо сказано в постановлении мэрии № 412.' },
    { id: 'c3', text: 'Жирафов переселят в торговый центр.', verdict: 'false', evidence: ['d-news'], explain: 'Директор зоопарка говорит, что животных никуда не перевозят, а жирафы в торговом центре — шутка сатирического сайта.' },
    { id: 'c4', text: 'Мэрия избавляется от зоопарка.', verdict: 'misleading', evidence: ['d-decree'], explain: 'Город действительно передаёт зоопарк, но области, и зоопарк сохраняет своё назначение. Слово «избавляется» внушает, что зоопарк закроют, а этого в документах нет.' },
    { id: 'c5', text: 'После передачи области бюджет зоопарка вырастет на 30 процентов.', verdict: 'unverifiable', evidence: ['d-news'], explain: 'Это обещание директора зоопарка в интервью. В постановлении о бюджете ничего не сказано, поэтому проверить цифру по досье нельзя: её можно только приписать директору.' },
  ],
};

export const DOSSIER_EN: Dossier = {
  id: 'factcheck.zoo',
  title: 'Dossier: “The zoo is being sold for a car park”',
  docs: [
    {
      id: 'd-satire',
      title: '“City hall to sell the zoo for an e-scooter car park”',
      outlet: 'the Absurd Herald website',
      satire: true,
      text: 'The city hall will sell the city zoo to make room for an e-scooter car park, the mayor told a meeting. The giraffes will move to a shopping centre and the penguins to the fountain on the main square.\n\nIn small print at the bottom of the page: “Everything on this site is fiction. Any resemblance to real events is coincidental.”',
    },
    {
      id: 'd-decree',
      title: 'City hall resolution No. 412 on the zoo',
      outlet: 'the city hall’s official website',
      text: 'The zoo is transferred from municipal to regional ownership. The zoo grounds keep their designated use. The transfer is to be completed by 1 July.',
    },
    {
      id: 'd-news',
      title: '“The zoo passes to the region”',
      outlet: 'a regional newspaper',
      text: 'The zoo’s director said that after the transfer to the region the zoo’s budget will grow by 30 per cent. No animals are being moved anywhere.',
    },
    {
      id: 'd-post',
      title: 'A post in a city community group',
      outlet: 'a city community group on social media',
      text: 'That’s it, the zoo is finished! They’re selling it for a car park, the giraffes are going to a shopping centre. The mayor said so himself!',
    },
  ],
  claims: [
    { id: 'c1', text: 'The city hall is selling the zoo for a car park.', verdict: 'false', evidence: ['d-decree'], explain: 'Under city hall resolution No. 412 the zoo passes to the region and keeps its use; the “sale for a car park” came from a satirical site.' },
    { id: 'c2', text: 'The zoo passes from city to regional ownership.', verdict: 'true', evidence: ['d-decree'], explain: 'City hall resolution No. 412 says so directly.' },
    { id: 'c3', text: 'The giraffes will be moved to a shopping centre.', verdict: 'false', evidence: ['d-news'], explain: 'The zoo’s director says no animals are being moved; the giraffes in a shopping centre are a joke from the satirical site.' },
    { id: 'c4', text: 'The city hall is getting rid of the zoo.', verdict: 'misleading', evidence: ['d-decree'], explain: 'The city is indeed handing the zoo over, but to the region, and the zoo keeps its use. “Getting rid of” suggests the zoo will close, which no document says.' },
    { id: 'c5', text: 'After the transfer the zoo’s budget will grow by 30 per cent.', verdict: 'unverifiable', evidence: ['d-news'], explain: 'This is the zoo director’s promise in an interview. The resolution says nothing about the budget, so the dossier cannot confirm the figure; it can only be attributed to the director.' },
  ],
};

/** The trainers' data in the learner's language. */
export function trainerData(language: 'ru' | 'en'): { LEDES: LedeItem[]; PYRAMID: PyramidItem; DOSSIER: Dossier } {
  return language === 'en' ? { LEDES: LEDES_EN, PYRAMID: PYRAMID_EN, DOSSIER: DOSSIER_EN } : { LEDES, PYRAMID, DOSSIER };
}
