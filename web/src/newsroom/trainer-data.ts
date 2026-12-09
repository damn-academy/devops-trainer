// Data of the three phase-0 journalism trainers. Facts, keys and patterns are
// data; every learner-facing Russian text is marked RU-DRAFT for the prose
// owner. The patterns match the learner's text, so they stay valid when the
// prose is rewritten, as long as the facts keep their numbers and names.

import type { Dossier, LedeItem, PyramidItem } from '../engine/newsroom/trainers';

export const LEDES: LedeItem[] = [
  {
    id: 'lede.bridge',
    situation: 'RU-DRAFT: Вы на дежурстве в городском издании. Пришли факты о закрытии моста.',
    minWords: 20,
    maxWords: 40,
    seconds: 30,
    facts: [
      { id: 'closed', text: 'RU-DRAFT: Северный мост закрыт для машин с 14:00 сегодня.', essential: true, marks: ['мост', 'закры|перекры'] },
      { id: 'why', text: 'RU-DRAFT: Инженеры нашли трещину в опоре.', essential: true, marks: ['трещин|опор|поврежд'] },
      { id: 'who', text: 'RU-DRAFT: Об этом сообщил городской департамент транспорта.', marks: ['департамент|мэри|транспорт'] },
      { id: 'detour', text: 'RU-DRAFT: Объезд — по Южному мосту, на дорогу уйдёт на 20 минут больше.', marks: ['объезд|южн'] },
      { id: 'when', text: 'RU-DRAFT: Сроки ремонта пока не названы.', marks: ['срок|ремонт'] },
      { id: 'collapse', text: 'RU-DRAFT: В чате жителей пишут, что мост «вот-вот рухнет» (не подтверждено).', rumour: true, marks: ['рухн|обруш'], unless: ['слух|не подтвержд|пишут'] },
    ],
  },
  {
    id: 'lede.water',
    situation: 'RU-DRAFT: Утро, в редакцию пришли данные об отключении воды.',
    minWords: 20,
    maxWords: 40,
    seconds: 30,
    facts: [
      { id: 'off', text: 'RU-DRAFT: В трёх районах города с 9:00 нет холодной воды.', essential: true, marks: ['вод', 'нет|отключ|без'] },
      { id: 'where', text: 'RU-DRAFT: Отключены Заречный, Центральный и Слободской районы.', essential: true, marks: ['заречн|центральн|слободск|трех район|3 район'] },
      { id: 'why', text: 'RU-DRAFT: Причина — прорыв магистрального водопровода на улице Мира.', marks: ['прорыв|авари|магистрал'] },
      { id: 'who', text: 'RU-DRAFT: Об этом сообщил «Горводоканал».', marks: ['водоканал'] },
      { id: 'until', text: 'RU-DRAFT: Воду обещают дать к 18:00.', marks: ['18|вечер'] },
      { id: 'poison', text: 'RU-DRAFT: В соцсетях пишут, что воду отключили из-за отравления (не подтверждено).', rumour: true, marks: ['отрав|яд'], unless: ['слух|не подтвержд|пишут'] },
    ],
  },
];

export const PYRAMID: PyramidItem = {
  id: 'pyramid.library',
  title: 'RU-DRAFT: Городская библиотека закрывается на ремонт',
  paragraphs: [
    { id: 'p1', essential: true, text: 'RU-DRAFT: Центральная городская библиотека закроется на ремонт с 1 февраля на полгода, сообщила мэрия.' },
    { id: 'p2', essential: true, text: 'RU-DRAFT: Читатели смогут брать книги в филиале на улице Ленина, который продлит часы работы до 21:00.' },
    { id: 'p3', text: 'RU-DRAFT: Ремонт обойдётся бюджету в 48 млн рублей: заменят кровлю, отопление и проводку.' },
    { id: 'p4', text: 'RU-DRAFT: Последний капитальный ремонт здания был в 1987 году.' },
    { id: 'p5', text: 'RU-DRAFT: Директор библиотеки рассказала, что в читальном зале зимой было 14 градусов.' },
    { id: 'p6', text: 'RU-DRAFT: Библиотеку открыли в 1956 году, в её фонде 400 тысяч книг.' },
  ],
};

export const DOSSIER: Dossier = {
  id: 'factcheck.zoo',
  title: 'RU-DRAFT: Досье: «Зоопарк продают под парковку»',
  docs: [
    {
      id: 'd-satire',
      title: 'RU-DRAFT: «Мэрия продаст зоопарк под парковку для самокатов»',
      outlet: 'RU-DRAFT: «Вестник Абсурда» (раздел «О нас»: «Мы пишем выдуманные новости ради смеха»)',
      satire: true,
      text: 'RU-DRAFT: Мэрия продаст городской зоопарк под парковку для самокатов, сообщил мэр на совещании. Жирафов переселят в торговый центр, а пингвинов — в фонтан на площади.',
    },
    {
      id: 'd-decree',
      title: 'RU-DRAFT: Постановление мэрии № 412 о зоопарке',
      outlet: 'RU-DRAFT: официальный сайт мэрии',
      text: 'RU-DRAFT: Зоопарк передаётся из муниципальной собственности в областную. Территория зоопарка сохраняет целевое назначение. Срок передачи — до 1 июля.',
    },
    {
      id: 'd-news',
      title: 'RU-DRAFT: «Зоопарк перейдёт области»',
      outlet: 'RU-DRAFT: областная газета',
      text: 'RU-DRAFT: Директор зоопарка рассказал, что после передачи области бюджет зоопарка вырастет на 30 процентов. Животных никуда не перевозят.',
    },
    {
      id: 'd-post',
      title: 'RU-DRAFT: Пост в городском паблике',
      outlet: 'RU-DRAFT: паблик «Подслушано в городе»',
      text: 'RU-DRAFT: Всё, зоопарку конец! Продают под парковку, жирафов в торговый центр. Мэр сам сказал!',
    },
  ],
  claims: [
    { id: 'c1', text: 'RU-DRAFT: Мэрия продаёт зоопарк под парковку.', verdict: 'false', evidence: ['d-decree'], explain: 'RU-DRAFT: По постановлению зоопарк переходит области и сохраняет назначение; «продажа» пришла с сатирического сайта.' },
    { id: 'c2', text: 'RU-DRAFT: Зоопарк переходит из городской собственности в областную.', verdict: 'true', evidence: ['d-decree'], explain: 'RU-DRAFT: Это прямо сказано в постановлении № 412.' },
    { id: 'c3', text: 'RU-DRAFT: Жирафов переселят в торговый центр.', verdict: 'false', evidence: ['d-news'], explain: 'RU-DRAFT: Директор зоопарка говорит, что животных не перевозят; жирафы в торговом центре — шутка сатирического сайта.' },
  ],
};
