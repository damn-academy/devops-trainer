// @vitest-environment jsdom
// The writing tasks of course 1 and the second stage of the test assignment:
// a careful text passes every check in both languages, and each typical error
// is caught by the rule that names it.
import { describe, expect, it } from 'vitest';
import { checkPart, checkUpdate, checkWriting, type WritingCheck } from '../src/engine/newsroom/writing';
import { checkStory } from '../src/engine/newsroom/drills';
import { news1Writing } from '../src/newsroom/news1-writing';
import { news1Data } from '../src/newsroom/news1-data';
import { mountUpdate, mountWrite } from '../src/engine/newsroom/writing-widgets';
import { setLang } from '../src/core/i18n';
import type { WidgetCtx } from '../src/core/types';

const RU = news1Writing('ru');
const EN = news1Writing('en');

/** The rules that failed, as part:rule. */
const failed = (r: WritingCheck) => r.parts.flatMap((p) => p.results.filter((x) => !x.ok).map((x) => `${p.part}:${x.rule}`));
const ok = (r: WritingCheck) => expect(failed(r), JSON.stringify(r.parts.map((p) => p.results.filter((x) => !x.ok)))).toEqual([]);

const GOOD: Record<'ru' | 'en', Record<string, Record<string, string>>> = {
  ru: {
    'w.history': { lede: 'Городское собрание Нордвика вчера постановило построить через реку новый каменный мост и выделить на него 30 000 нордов из городской казны.' },
    'w.release': { text: 'С 3 по 5 марта в Заречье не будет холодной воды: водоканал Нордвика заменит магистральную трубу на Речной улице, сообщила пресс-служба водоканала. Жителям района, а это около 18 000 человек, привезут питьевую воду в цистернах, график подвоза опубликуют на сайте водоканала. Кроме того, с 1 апреля тариф на холодную воду вырастет на 9 %, с 40 до 43,6 норда за кубометр.' },
    'w.neutral': { text: 'Городской совет Нордвика в среду утвердил бюджет на будущий год: за проголосовал 21 депутат из 25, против — Орлов и ещё три депутата. Обсуждение шло три часа, Орлов 40 минут выступал против статьи о дорогах. На ремонт дорог выделено 120 млн нордов, в прошлом году было 150 млн. «Денег на дороги в этом бюджете слишком мало», — сказала после голосования депутат Нина Берг. Мэр Нильсен пообещал журналистам открыть новый мост до конца года.' },
    'w.sourcing': { text: [
      'Утром в среду обрушилась часть крыши крытого рынка на Рыночной площади, сообщила пресс-служба полиции Нордвика. Рынок в это время был закрыт, и никто не пострадал, уточнили в полиции.',
      'Рынок закрыт минимум на две недели, пока инженеры не проверят остальную крышу, сказал директор рынка Ханс Вик. По его словам, торговцам вернут арендную плату за эти дни.',
      '«Я приехала к шести разгружать овощи, услышала треск и успела отбежать к машине», — рассказала продавщица овощей Ольга Сунд.',
      'Сотрудник мэрии, попросивший не называть его имени, потому что не уполномочен говорить с прессой, рассказал, что в октябре рынок осматривали и в акте было написано, что крышу нужно ремонтировать до зимы. Пресс-служба мэрии на запрос редакции не ответила.',
      'Причину обрушения полиция пока не называет.',
    ].join('\n') },
    'w.quotes': { text: 'Новую трамвайную линию в Заречье могут запустить в сентябре, но только если подрядчик получит рельсы до конца мая, сказал на слушаниях в городском совете директор департамента транспорта Пол Ли. Рельсы застряли на таможне, и точную дату Ли пока назвать не может. «Я говорю, что сентябрь — это срок в лучшем случае, а не обещание», — подчеркнул он. По словам Ли, стоимость линии не изменилась и составляет 2,1 млрд нордов. Ли добавил, что понимает раздражение жителей Заречья, которые ждут трамвай восемь лет.' },
    'w.ledes': {
      night: 'С 1 мая по пятницам и субботам по Нордвику будут ходить четыре ночных автобусных маршрута, решила в четверг комиссия по транспорту городского совета.',
      trees: 'Этой весной в Нордвике посадили 3200 деревьев, вдвое больше, чем годом раньше, сообщила городская служба озеленения.',
      er: 'С 1 апреля приёмное отделение городской больницы будет закрыто по ночам, с 22:00 до 8:00, сообщил в понедельник директор больницы Тор Хольм.',
    },
    'w.structure': { text: [
      'С 1 июня грузовикам массой больше 3,5 тонны запретят въезжать в Старый город с 7:00 до 20:00, решил 12 апреля городской совет Нордвика. За нарушение будет назначаться штраф 5000 нордов.',
      'Магазины Старого города смогут получать товары только вечером и ночью, с 20:00 до 7:00. Запрет не касается скорой помощи, пожарных машин и мусоровозов, а для легковых машин и небольших фургонов ничего не меняется.',
      'Председатель транспортной комиссии совета Карл Вебер объяснил решение тем, что в прошлом году грузовики стали причиной девяти аварий с пешеходами в Старом городе. «Улицы там узкие, тротуаров почти нет», — сказал он.',
      'Торговцы решением недовольны. «Ночные разгрузки обойдутся нам дороже, а платить продавцам за ночную работу магазины не готовы», — сказала председатель ассоциации торговцев Старого города Мия Корн.',
      'За решение проголосовали 17 депутатов, против — 8. Запрет на въезд грузовиков в Старый город совет обсуждал с 2021 года, а в соседнем Эльвсбю такой запрет действует с 2018 года.',
    ].join('\n') },
    'w.numbers': { text: 'В первом полугодии 2026 года в Нордвике совершили 103 кражи из квартир, на 4 % больше, чем годом раньше, когда их было 99, сообщила полиция. Больше всего краж в расчёте на жителя в Заречье: 2,5 на 1000 жителей, тогда как в Северном районе 1,3, а в Старом городе 1,0. В Заречье число краж выросло с 36 до 45, то есть на 25 %. В Старом городе краж стало 6 вместо 3. Доля раскрытых краж снизилась с 30 до 24 %, то есть на 6 процентных пунктов.' },
    'w.headlines': {
      headline: 'С 1 июня парковка в Старом городе станет платной',
      subhead: 'Час будет стоить 60 нордов, первые 15 минут бесплатно, а жители получат бесплатные разрешения у своих домов',
      push: 'Парковка в центре станет платной с 1 июня',
    },
    'w.update': {
      text: 'Обновлено в 16:30\nОтопление вернули в 10 домах из 14 в Заречье, где утром из-за аварии на теплотрассе на улице Ив пропало тепло, сообщила теплосеть Нордвика. В остальных четырёх домах ремонт продлится до утра среды: на трубе нашли второй разрыв.',
      note: 'В первой версии материала мы ошибочно написали, что без отопления остались 40 домов. На самом деле их было 14.',
    },
  },
  en: {
    'w.history': { lede: 'The Nordwick town assembly resolved yesterday to build a new stone bridge across the river and granted 30,000 nords for it from the town treasury.' },
    'w.release': { text: 'Riverside will have no cold water from 3 to 5 March while Nordwick Water replaces the main pipe on River Street, the utility said. Drinking water will be brought to the district’s 18,000 residents in tankers, and the delivery schedule will be posted on the utility’s website. From 1 April the cold water tariff will rise by 9%, from 40 to 43.6 nords per cubic metre.' },
    'w.neutral': { text: 'Nordwick city council passed next year’s budget on Wednesday by 21 votes to 4; Orlov and three other members voted against. The debate lasted three hours, and Orlov spoke for 40 minutes against the roads section. Road repairs get 120 million nords, down from 150 million last year. “There is too little money for roads in this budget,” councillor Nina Berg said after the vote. Mayor Nilsen told reporters the new bridge would open before the end of the year.' },
    'w.sourcing': { text: [
      'Part of the roof of the covered market on Market Square collapsed early on Wednesday, the Nordwick police press office said. The market was closed at the time and nobody was hurt, the police said.',
      'The market will stay closed for at least two weeks while engineers check the rest of the roof, its director, Hans Vik, said. He said stallholders would get their rent back for those days.',
      '“I came at six to unload vegetables, heard a crack and got back to my van in time,” said Olga Sund, a vegetable seller.',
      'A city hall employee, who asked not to be named because he is not authorised to speak to the press, said the market was inspected in October and the report said the roof had to be repaired before the winter. The city hall press office did not respond to a request for comment.',
      'The police have not yet given a cause for the collapse.',
    ].join('\n') },
    'w.quotes': { text: 'The new tram line to Riverside may open in September, but only if the contractor gets the rails by the end of May, Paul Lee, head of the transport department, told a city council hearing. The rails are held up at customs, and Lee said he could not give an exact date. “I am saying that September is the best case, not a promise,” he said. The cost of the line has not changed and is still 2.1 billion nords, Lee said. He added that he understood the frustration of Riverside residents, who have been waiting for the tram for eight years.' },
    'w.ledes': {
      night: 'From 1 May four night bus routes will run on Fridays and Saturdays, the city council’s transport committee decided on Thursday.',
      trees: 'This spring 3,200 trees were planted in Nordwick, twice as many as last spring, the city parks service said.',
      er: 'The city hospital’s emergency department will close at night from 1 April, its director, Tor Holm, said on Monday.',
    },
    'w.structure': { text: [
      'Lorries over 3.5 tonnes will be banned from the Old Town between 7 am and 8 pm from 1 June, Nordwick city council decided on 12 April. Breaking the ban will carry a fine of 5,000 nords.',
      'Old Town shops will be able to take deliveries only in the evening and at night, between 8 pm and 7 am. The ban does not apply to ambulances, fire engines or refuse lorries, and nothing changes for cars and small vans.',
      'Karl Weber, chair of the council’s transport committee, said lorries had caused nine accidents involving pedestrians in the Old Town last year. “The streets there are narrow, and there are hardly any pavements,” he said.',
      'Traders oppose the decision. “Night deliveries will cost us more, and shops cannot afford to pay staff for night work,” said Mia Korn, chair of the Old Town traders’ association.',
      'Seventeen councillors voted for the ban and eight against. The council has been discussing it since 2021, and neighbouring Elvsby has had such a ban since 2018.',
    ].join('\n') },
    'w.numbers': { text: 'Nordwick had 103 burglaries in the first half of 2026, 4% more than a year earlier, when there were 99, the police said. Per head, Riverside has the most: 2.5 burglaries per 1,000 residents, compared with 1.3 in the North district and 1.0 in the Old Town. In Riverside burglaries rose from 36 to 45, or by 25%. The Old Town had 6 burglaries instead of 3. The share of burglaries solved fell from 30% to 24%, or by 6 percentage points.' },
    'w.headlines': {
      headline: 'Old Town parking to cost 60 nords an hour from 1 June',
      subhead: 'The first 15 minutes stay free, and residents will get free permits to park near their homes',
      push: 'Old Town parking becomes paid from 1 June',
    },
    'w.update': {
      text: 'Updated 4.30 pm\nHeating is back in 10 of the 14 homes in Riverside that lost it this morning after a failure on the heating main in Willow Street, Nordwick Heat said. In the other four homes, repairs will go on until Wednesday morning because a second break was found in the pipe.',
      note: 'An earlier version of this story said 40 homes were without heating. The correct number was 14.',
    },
  },
};

describe('writing tasks: careful texts pass', () => {
  for (const [lang, data] of [['ru', RU], ['en', EN]] as const)
    for (const task of Object.values(data.tasks))
      it(`${lang} ${task.id}`, () => {
        expect(GOOD[lang][task.id], task.id).toBeDefined();
        ok(checkWriting(task, GOOD[lang][task.id]));
      });
  it('both languages have the same tasks, parts and rules', () => {
    const shape = (d: typeof RU) => Object.values(d.tasks).map((t) => [t.id, t.parts.map((p) => [p.id, p.min, p.max, (p.facts ?? []).map((f) => f.id), p.lede, p.attributed, p.opinions, p.needs?.map((n) => n.id)])]);
    expect(shape(EN)).toEqual(shape(RU));
  });
});

describe('writing tasks: typical errors are caught', () => {
  const T = RU.tasks;
  it('the chronological report is not a lede', () => {
    expect(failed(checkWriting(T.history, { lede: 'Вчера в седьмом часу вечера в зале собрания собрались почтенные граждане и после долгих прений решили построить мост за 30 000 нордов.' }))).toEqual(expect.arrayContaining(['lede:banned']));
  });
  it('advertising, a wrong percentage and a missing source in the press release item', () => {
    const r = failed(checkWriting(T.release, { text: 'Водоканалу Нордвика исполнилось 90 лет, и он запустил новый сайт с удобным личным кабинетом. С 3 по 5 марта в Заречье не будет холодной воды из-за замены трубы на Речной улице, питьевую воду привезут в цистернах. С 1 апреля тариф на холодную воду вырастет на 3,6 %, и это одно из самых низких повышений в стране.' }));
    expect(r).toEqual(expect.arrayContaining(['text:banned', 'text:wrong', 'text:lede']));
    const en = failed(checkWriting(EN.tasks.release, { text: 'Nordwick Water turns 90 and has launched a new website. Riverside will have no cold water from 3 to 5 March, and drinking water will come in tankers. From 1 April the tariff will rise by 3.6%, one of the smallest increases in the country, the utility said.' }));
    expect(en).toEqual(expect.arrayContaining(['text:banned', 'text:wrong']));
  });
  it('labels, an unattributed opinion and a false «сорвал» in the rewrite', () => {
    const r = failed(checkWriting(T.neutral, { text: 'Скандальный депутат Орлов опять сорвал заседание городского совета, но совет всё-таки утвердил бюджет: за проголосовал 21 депутат из 25. Бюджет получился неудачным, на ремонт дорог дали 120 млн нордов. Новый мост откроют до конца года. Горожане возмущены решением совета и считают его ошибкой.' }));
    expect(r).toEqual(expect.arrayContaining(['text:banned', 'text:wrong', 'text:opinions']));
  });
  it('an identified anonymous source, no reason, no city hall answer and the snow rumour as fact', () => {
    const text = 'Утром обрушилась часть крыши рынка на Рыночной площади, сообщила полиция. Никто не пострадал, сообщила полиция. Рынок закрыт минимум на две недели, сказал директор рынка Ханс Вик, и торговцам вернут аренду, сказал он. Сотрудник отдела городского имущества, попросивший не называть его имени, рассказал, что в октябре в акте было написано, что крышу нужно ремонтировать. Крыша рухнула из-за снега, который неделю никто не убирал.';
    const r = checkWriting(T.sourcing, { text });
    expect(failed(r)).toEqual(expect.arrayContaining(['text:wrong', 'text:needs']));
    const needs = r.parts[0].results.filter((x) => x.rule === 'needs' && !x.ok).length;
    expect(needs).toBe(2);
  });
  it('a claim without a source is flagged', () => {
    const text = GOOD.ru['w.sourcing'].text.replace('Рынок закрыт минимум на две недели, пока инженеры не проверят остальную крышу, сказал директор рынка Ханс Вик.', 'Рынок закрыт минимум на две недели, пока инженеры не проверят остальную крышу.');
    expect(failed(checkWriting(T.sourcing, { text }))).toEqual(['text:attributed']);
  });
  it('a quote cut from its condition and a lost «не говорю»', () => {
    const r = failed(checkWriting(T.quotes, { text: '«Новую трамвайную линию в Заречье мы запустим в сентябре», — сказал директор департамента транспорта Пол Ли. Рельсы задерживаются на таможне. Стоимость линии по-прежнему 2,1 млрд нордов. «Проект провалился», — заявил Ли на слушаниях в городском совете, говоря о задержке, из-за которой жители ждут трамвай уже восемь лет и не знают, когда он поедет.' }));
    expect(r).toEqual(expect.arrayContaining(['text:meaning', 'text:wrong']));
    const promise = failed(checkWriting(T.quotes, { text: GOOD.ru['w.quotes'].text.replace('могут запустить в сентябре, но только если подрядчик получит рельсы до конца мая, сказал', 'точно запустят в сентябре, пообещал') }));
    expect(promise).toContain('text:wrong');
    const en = failed(checkWriting(EN.tasks.quotes, { text: GOOD.en['w.quotes'].text.replace('“I am saying that September is the best case, not a promise,” he said.', '“We will launch the new tram line to Riverside in September,” he said.') }));
    expect(en).toContain('text:meaning');
  });
  it('weak ledes stay weak', () => {
    const r = failed(checkWriting(T.ledes, {
      night: 'В четверг состоялось заседание комиссии по транспорту, на котором обсуждались различные вопросы, в том числе ночные автобусы с 1 мая.',
      trees: 'Знаете ли вы, сколько деревьев посадили в Нордвике этой весной? Служба озеленения сообщила: 3200.',
      er: 'В большом зале Дома культуры, отремонтированном в 2019 году, директор больницы Тор Хольм сообщил, что с 1 апреля приёмное отделение закроют по ночам.',
    }));
    expect(r).toEqual(expect.arrayContaining(['night:banned', 'trees:question', 'trees:banned', 'er:banned']));
  });
  it('the cut test shows what each cut loses, and background on top is flagged', () => {
    const paras = GOOD.ru['w.structure'].text.split('\n');
    const upside = [paras[4], paras[0], paras[1], paras[2], paras[3]].join('\n');
    const r = checkWriting(T.structure, { text: upside });
    expect(failed(r)).toEqual(expect.arrayContaining(['text:lede', 'text:last']));
    const good = checkWriting(T.structure, { text: GOOD.ru['w.structure'].text }).parts[0];
    expect(good.cuts?.[0].lost).toEqual([]);
    expect(good.cuts?.at(-1)?.lost.length).toBeGreaterThan(0);
  });
  it('a wrong fine and weight are figures, «5000» and «3,5 тонны» are not', () => {
    const r = failed(checkWriting(T.structure, { text: GOOD.ru['w.structure'].text.replace('5000 нордов', '500 нордов').replace('3,5 тонны', '5 тонн') }));
    expect(r).toContain('text:wrong');
  });
  it('percent for percentage points, «вдвое» on small numbers and the North district as most dangerous', () => {
    for (const bad of [
      GOOD.ru['w.numbers'].text.replace('на 6 процентных пунктов', 'на 6 %'),
      GOOD.ru['w.numbers'].text.replace('В Старом городе краж стало 6 вместо 3.', 'В Старом городе краж стало вдвое больше.'),
      GOOD.ru['w.numbers'].text.replace('В Старом городе краж стало 6 вместо 3.', 'Самый опасный район — Северный.'),
      GOOD.ru['w.numbers'].text.replace('то есть на 25 %', 'то есть на 9 %'),
    ]) expect(failed(checkWriting(T.numbers, { text: bad }))).toContain('text:wrong');
    expect(failed(checkWriting(EN.tasks.numbers, { text: GOOD.en['w.numbers'].text.replace('by 6 percentage points', 'by 6%') }))).toContain('text:wrong');
  });
  it('a subhead that repeats the headline, a rumour and a question', () => {
    const r = failed(checkWriting(T.headlines, {
      headline: 'Парковка в Старом городе станет платной?',
      subhead: 'Парковка в Старом городе станет платной с 1 июня, час будет стоить 200 нордов',
      push: 'Шок: парковка за 200 нордов с 1 июня',
    }));
    expect(r).toEqual(expect.arrayContaining(['headline:question', 'subhead:repeat', 'subhead:wrong', 'push:bait', 'push:wrong']));
  });
  it('an update without a marker, with the old figure, and a correction without the error', () => {
    const r = failed(checkWriting(T.update, {
      text: 'Без отопления остались 40 домов в Заречье после аварии на теплотрассе, сообщила теплосеть Нордвика. Отопление вернули в 10 домах, в остальных четырёх ремонт продлится до утра среды.',
      note: 'Теплосеть сообщила новые данные о ремонте теплотрассы на улице Ив в Заречье.',
    }));
    expect(r).toEqual(expect.arrayContaining(['text:wrong', 'text:needs', 'text:lede', 'note:facts']));
  });
  it('a part checks alone', () => {
    const part = T.headlines.parts[0];
    expect(checkPart(part, 'С 1 июня парковка в Старом городе станет платной').passed).toBe(true);
  });
});

describe('review round 2026-12-11: good answers the rules used to reject', () => {
  const G = GOOD;
  it('a lede on the tariff is as good as a lede on the outage', () => {
    const t = 'С 1 апреля тариф на холодную воду в Нордвике вырастет на 9 %, с 40 до 43,6 норда за кубометр, сообщил водоканал. Кроме того, с 3 по 5 марта в Заречье, где живут около 18 000 человек, не будет холодной воды: водоканал заменит трубу на Речной улице, а питьевую воду привезут в цистернах.';
    expect(failed(checkWriting(RU.tasks.release, { text: t }))).toEqual([]);
  });
  it('the anonymous source needs a reason as soon as the October report appears', () => {
    const t = G.ru['w.sourcing'].text.replace('Сотрудник мэрии, попросивший не называть его имени, потому что не уполномочен говорить с прессой, рассказал', 'Сотрудник мэрии рассказал');
    expect(failed(checkWriting(RU.tasks.sourcing, { text: t }))).toContain('text:needs');
  });
  it('standard no-response formulas count', () => {
    for (const x of ['did not immediately respond to a request for comment.', 'could not be reached for comment.', 'had yet to respond by noon.'])
      expect(failed(checkWriting(EN.tasks.sourcing, { text: G.en['w.sourcing'].text.replace('did not respond to a request for comment.', x) }))).toEqual([]);
    expect(failed(checkWriting(RU.tasks.sourcing, { text: G.ru['w.sourcing'].text.replace('Пресс-служба мэрии на запрос редакции не ответила.', 'Получить комментарий пресс-службы мэрии не удалось.') }))).toEqual([]);
  });
  it('comparing Riverside with the North district is not the North trap', () => {
    expect(failed(checkWriting(EN.tasks.numbers, { text: G.en['w.numbers'].text.replace('Per head, Riverside has the most: 2.5 burglaries per 1,000 residents, compared with 1.3 in the North district and 1.0 in the Old Town.', 'Riverside has the highest rate, 2.5 burglaries per 1,000 residents, compared with 1.3 in the North district.') }))).toEqual([]);
  });
  it('both solve rates in one sentence count as the change', () => {
    expect(failed(checkWriting(RU.tasks.numbers, { text: G.ru['w.numbers'].text.replace('Доля раскрытых краж снизилась с 30 до 24 %, то есть на 6 процентных пунктов.', 'Полиция раскрыла 24 % краж, годом раньше — 30 %.') }))).toEqual([]);
  });
  it('an honest paraphrase of uncertainty is not a promise', () => {
    expect(failed(checkWriting(RU.tasks.quotes, { text: G.ru['w.quotes'].text.replace('и точную дату Ли пока назвать не может.', 'и Ли не может точно сказать, откроется ли линия в сентябре.') }))).toEqual([]);
  });
  it('English corrections and updates in house style count', () => {
    const g = G.en['w.update'];
    const r = failed(checkWriting(EN.tasks.update, { text: g.text.replace('Heating is back in 10 of the 14 homes', 'Ten of the 14 homes have heating on again').replace('Updated 4.30 pm', 'Update, 4.30 pm:'), note: 'This article was amended to correct the number of homes: it was 14, not 40.' }));
    expect(r).toEqual([]);
  });
  it('a subhead may deny the rumour', () => {
    expect(failed(checkWriting(RU.tasks.headlines, { ...G.ru['w.headlines'], subhead: 'Час будет стоить 60 нордов: слух о 200 нордах в мэрии опровергли, а жители получат бесплатные разрешения' }))).toEqual([]);
  });
});

describe('review round 2026-12-11: bad answers the rules used to accept', () => {
  const G = GOOD;
  it('an unsupported conclusion and a missing source in the numbers item', () => {
    const t = G.ru['w.numbers'].text.replace(', сообщила полиция.', '.') + ' Полиция работает всё хуже, а жители боятся оставлять квартиры.';
    expect(failed(checkWriting(RU.tasks.numbers, { text: t }))).toEqual(expect.arrayContaining(['text:ledeSource', 'text:wrong']));
  });
  it('the writer’s verdict on the lorry ban needs a source', () => {
    const t = G.ru['w.structure'].text.replace('Торговцы решением недовольны.', 'Торговцы решением возмущены, ведь ночная работа разорит их.');
    expect(failed(checkWriting(RU.tasks.structure, { text: t }))).toContain('text:opinions');
    expect(failed(checkWriting(EN.tasks.structure, { text: G.en['w.structure'].text.replace('Traders oppose the decision.', 'Traders are furious about the decision.') }))).toContain('text:opinions');
  });
  it('«считают» does not turn residents’ outrage into a sourced fact', () => {
    const t = G.ru['w.neutral'].text + ' Горожане возмущены решением совета и считают его ошибкой.';
    expect(failed(checkWriting(RU.tasks.neutral, { text: t }))).toContain('text:wrong');
  });
  it('bait with a typographic apostrophe is still bait', () => {
    expect(failed(checkWriting(EN.tasks.headlines, { ...G.en['w.headlines'], push: 'You won’t believe the new Old Town parking fees from 1 June' }))).toContain('push:bait');
  });
  it('an empty field shows only its length', () => {
    const r = checkWriting(RU.tasks.ledes, { ...G.ru['w.ledes'], trees: '' });
    expect(r.parts.find((x) => x.part === 'trees')!.results.map((x) => x.rule)).toEqual(['length']);
  });
});

describe('persona round 2026-12-11', () => {
  const G = GOOD;
  it('Svetlana: swapped numbers in a correction are caught', () => {
    expect(failed(checkWriting(RU.tasks.update, { ...G.ru['w.update'], note: 'В первой версии новости говорилось, что без отопления остались 14 домов. На самом деле, по данным теплосети, их 40.' }))).toContain('note:wrong');
  });
  it('Svetlana: an attribution carries over to the next sentence of the paragraph', () => {
    const t = G.ru['w.sourcing'].text.replace('Рынок закрыт минимум на две недели, пока инженеры не проверят остальную крышу, сказал директор рынка Ханс Вик. По его словам, торговцам вернут арендную плату за эти дни.', 'По словам директора рынка Ханса Вика, рынок закрыт минимум на две недели, пока инженеры не проверят остальную крышу. Торговцам вернут арендную плату за эти дни.');
    expect(failed(checkWriting(RU.tasks.sourcing, { text: t }))).toEqual([]);
  });
  it('Svetlana: «причины выясняются» needs a source', () => {
    expect(failed(checkWriting(RU.tasks.sourcing, { text: G.ru['w.sourcing'].text.replace('Причину обрушения полиция пока не называет.', 'Причины обрушения выясняются.') }))).toContain('text:attributed');
  });
  it('Svetlana: «бурного обсуждения» and «уверенно пообещал» are judgements', () => {
    expect(failed(checkWriting(RU.tasks.neutral, { text: G.ru['w.neutral'].text.replace('Обсуждение шло три часа', 'После бурного обсуждения, которое шло три часа,').replace('Мэр Нильсен пообещал', 'Мэр Нильсен уверенно пообещал') }))).toContain('text:banned');
  });
  it('Timofey: four night buses are not four routes', () => {
    expect(failed(checkWriting(RU.tasks.ledes, { ...G.ru['w.ledes'], night: 'С 1 мая по пятницам и субботам по Нордвику будут ходить четыре ночных автобуса, решила в четверг комиссия по транспорту городского совета.' }))).toContain('night:wrong');
  });
  it('Rustam: the update may open with the homes still cold', () => {
    const t = 'Обновлено в 16:30\nВ четырёх домах в Заречье отопления не будет до утра среды, сообщила теплосеть Нордвика: на трубе нашли второй разрыв. В остальных 10 домах из 14, где утром из-за аварии на теплотрассе на улице Ив пропало тепло, отопление уже вернули, уточнили в теплосети.';
    expect(failed(checkWriting(RU.tasks.update, { ...G.ru['w.update'], text: t }))).toEqual([]);
  });
  it('Vera: «наконец-то» and «целых» are not a straight lede', () => {
    expect(failed(checkWriting(RU.tasks.history, { lede: 'Городское собрание Нордвика после долгих споров наконец-то решило построить новый каменный мост и выделить на него целых 30 000 нордов.' }))).toContain('lede:banned');
  });
});

describe('persona round 2026-12-11: Alina, run 2', () => {
  const G = GOOD;
  const L = G.ru['w.ledes'];
  it('inverted ledes, wrong numbers and wrong causes are caught', () => {
    const r = failed(checkWriting(RU.tasks.ledes, {
      night: 'С 1 мая комиссия по транспорту городского совета решила отменить четыре ночных автобусных маршрута по пятницам и субботам.',
      trees: 'Этой весной в Нордвике посадили 3200 деревьев, втрое больше, чем годом раньше, сообщила городская служба озеленения.',
      er: 'С 1 апреля приёмное отделение городской больницы будет закрыто по ночам из-за нехватки денег, сообщил в понедельник директор больницы Тор Хольм.',
    }));
    expect(r).toEqual(expect.arrayContaining(['night:wrong', 'trees:wrong', 'er:wrong']));
    expect(failed(checkWriting(RU.tasks.ledes, { ...L, night: L.night.replace('четыре ночных', 'пять ночных') }))).toContain('night:wrong');
  });
  it('«обсудила вопрос» is a calendar lede, «долгожданные» is a judgement', () => {
    expect(failed(checkWriting(RU.tasks.ledes, { ...L, night: 'В четверг комиссия по транспорту городского совета обсудила вопрос о ночных автобусах, которые с 1 мая будут ходить по пятницам и субботам.' }))).toContain('night:banned');
    expect(failed(checkWriting(RU.tasks.ledes, { ...L, night: 'С 1 мая по пятницам и субботам по Нордвику будут ходить долгожданные ночные автобусы четырёх маршрутов, решила в четверг комиссия по транспорту городского совета.' }))).toContain('night:banned');
  });
  it('a flipped paraphrase, «почти единогласно», ninety accidents and saved lives are caught', () => {
    const base = G.ru['w.structure'].text;
    for (const bad of [
      base.replace('а платить продавцам за ночную работу магазины не готовы', 'а платить продавцам за ночную работу магазины не готовы»,  — сказала она. По её словам, магазины готовы платить за ночную работу, «но это дорого'),
      base.replace('За решение проголосовали 17 депутатов, против — 8.', 'Решение приняли почти единогласно: 17 голосов против 8.'),
      base.replace('девяти аварий', 'девяноста аварий'),
      base.replace('Улицы там узкие, тротуаров почти нет', 'Запрет спасёт десятки жизней'),
    ]) expect(failed(checkWriting(RU.tasks.structure, { text: bad }))).toContain('text:wrong');
  });
  it('«с 20:00 до 7:00» is enough for the deliveries', () => {
    const t = G.ru['w.structure'].text.replace('Магазины Старого города смогут получать товары только вечером и ночью, с 20:00 до 7:00.', 'Магазины Старого города смогут получать товары только с 20:00 до 7:00, когда покупателей на улицах почти нет.');
    expect(failed(checkWriting(RU.tasks.structure, { text: t }))).toEqual([]);
  });
});

// ── The second stage of the test assignment ────────────────────────────────

const PUBLISHED = [
  'Школа № 14 на Садовой улице закроется на капитальный ремонт с 1 февраля на шесть месяцев, сообщило управление образования Нордвика.',
  'На время ремонта 620 учеников будут учиться в школах № 3 и № 9, и до них будет ходить бесплатный школьный автобус. Он будет забирать младших от школы № 14 в 7:30, а старших в 12:30.',
  'Решение приняли после обследования здания: в нём прогнили деревянные балки перекрытий, и с конца ноября два кабинета второго этажа закрыты. Ремонт обойдётся в 84 млн нордов, то есть на 40 % дороже первоначальной сметы 2025 года.',
  '«Я понимаю тревогу родителей, но учиться в здании, где закрыты кабинеты, опаснее, чем полгода ездить на автобусе», — сказала директор школы Марта Ли.',
  'В родительском чате пишут, что школу закрывают навсегда и снесут, а управление год скрывало акт обследования. Начальник управления образования Игорь Сато ответил, что акт поступил 18 ноября, а родителей известили 2 декабря на общем собрании. По его словам, решения о сносе нет, и 1 сентября школа вернётся в своё здание.',
].join('\n\n');
const UPDATED = PUBLISHED
  .replace('закроется на капитальный ремонт с 1 февраля на шесть месяцев, сообщило управление образования Нордвика.', 'закроется на капитальный ремонт 15 февраля, а не 1 февраля, как планировалось раньше, сообщило управление образования Нордвика. Школе № 9 нужно две недели, чтобы подготовить кабинеты для второй смены.')
  .replace('620 учеников', '640 учеников')
  .replace('а старших в 12:30', 'а старших в 12:15');
const LINE = 'Обновлено 12 декабря: закрытие школы перенесено на 15 февраля, исправлено число учеников, изменилось время автобуса.';
const NOTE = 'В первой версии материала говорилось, что в школе 620 учеников. Это число было ошибочным в пресс-релизе управления образования, на самом деле учеников 640.';
const HL = 'Школу № 14 закроют на ремонт с 15 февраля';

describe('test assignment, part 2', () => {
  const S = RU.SECOND;
  it('the published story passes part 1', () => {
    expect(checkStory(news1Data('ru').STORY, 'Школу № 14 закроют на ремонт с 1 февраля на полгода', PUBLISHED).passed).toBe(true);
  });
  it('a careful update with a correction passes', () => {
    const r = checkUpdate(S, PUBLISHED, LINE, HL, UPDATED, NOTE);
    expect(r, JSON.stringify(r)).toMatchObject({ passed: true, correction: { needed: true, ok: true } });
  });
  it('a silent fix of 620 fails: the correction is needed', () => {
    const r = checkUpdate(S, PUBLISHED, LINE, HL, UPDATED, '');
    expect(r.passed).toBe(false);
    expect(r.correction).toMatchObject({ needed: true, written: false, ok: false });
  });
  it('the old date, the old count and the old bus time are caught', () => {
    const r = checkUpdate(S, PUBLISHED, LINE, HL, PUBLISHED, NOTE);
    // The outdated date and count are listed sentence by sentence under the outdated check, not once among wrong facts.
    expect(r.story.wrong.map((w) => w.id)).not.toContain('old-date');
    expect(r.story.missing).toContain('when');
    const samples = r.stale.map((x) => x.sample).join(' | ');
    expect(samples).toMatch(/1 февраля/);
    expect(samples).toMatch(/620/);
    expect(samples).toMatch(/12:30/);
    expect(r.passed).toBe(false);
  });
  it('no correction is needed when the published story had no count, and a date change is not an error', () => {
    const noCount = PUBLISHED.replace('620 учеников', 'ученики');
    const updated = UPDATED.replace('640 учеников', 'ученики');
    expect(checkUpdate(S, noCount, LINE, HL, updated, '').passed).toBe(true);
    const extra = checkUpdate(S, noCount, LINE, HL, updated, 'В первой версии ошибочно говорилось, что школа закроется 1 февраля.');
    expect(extra.correction).toMatchObject({ needed: false, ok: false });
    const dateAsError = checkUpdate(S, PUBLISHED, LINE, HL, UPDATED, `${NOTE} Также ошибочно была указана дата 1 февраля.`);
    expect(dateAsError.correction.check?.results.find((x) => x.rule === 'banned')?.ok).toBe(false);
  });
  it('the update line needs the word and the new date', () => {
    expect(checkUpdate(S, PUBLISHED, 'Мы внесли изменения в материал.', HL, UPDATED, NOTE).line.passed).toBe(false);
  });
  it('works in English', () => {
    const pub = [
      'School No. 14 on Garden Street will close for major repairs for six months from 1 February, the education department said.',
      'During the repairs its 620 pupils will study at Schools No. 3 and No. 9, with a free school bus to take them there. The bus will pick the younger children up at 7:30 and the older ones at 12:30.',
      'The decision followed an inspection of the building, which found that the wooden floor beams had rotted; two classrooms have been closed since late November. The repairs will cost 84 million nords, 40% more than the original 2025 estimate.',
      '“I understand the parents’ worries, but studying in a building with closed classrooms is more dangerous than taking a bus for half a year,” said Marta Lee, head of the school.',
      'A message in the parents’ chat claims the school is closing for good and the department hid the inspection report for a year. Igor Sato, head of the education department, said the report arrived on 18 November and parents were informed at a meeting on 2 December. There is no decision to demolish the building, he said, and the school will return to it on 1 September.',
    ].join('\n\n');
    expect(checkStory(news1Data('en').STORY, 'School No. 14 to close for six months of repairs from 1 February', pub).passed).toBe(true);
    const upd = pub
      .replace('will close for major repairs for six months from 1 February, the education department said.', 'will close for major repairs on 15 February instead of 1 February, the education department said. School No. 9 needs two weeks to prepare classrooms for the second shift.')
      .replace('620 pupils', '640 pupils')
      .replace('the older ones at 12:30', 'the older ones at 12:15');
    const r = checkUpdate(EN.SECOND, pub, 'Updated 12 December: the closure moved to 15 February, the number of pupils corrected, the bus time changed.', 'School No. 14 to close for repairs from 15 February', upd, 'An earlier version of this story said the school had 620 pupils. The figure was wrong in the education department’s press release; the school has 640 pupils.');
    expect(r, JSON.stringify(r)).toMatchObject({ passed: true });
  });
});

// ── Widgets ────────────────────────────────────────────────────────────────

const ctx = (): WidgetCtx & { done: number } => {
  const c = { done: 0, level: 'beginner' as const, complete() { c.done++; }, record() {}, openDoc() {} };
  return c as unknown as WidgetCtx & { done: number };
};
const noAi = { status: { configured: false }, stream: () => { throw new Error('no'); } } as never;
/** Paste a grade from the learner's chat into the widget: every criterion gets `score`, with a quote from `text` as evidence. */
const pasteGrade = (el: HTMLElement, ids: string[], text: string, score: number) => {
  const paste = el.querySelector('.nr-paste') as HTMLTextAreaElement;
  paste.value = JSON.stringify({ answers: [{ q: '1', criteria: ids.map((id) => ({ id, score, evidence: text.slice(0, 40) })) }] });
  ([...el.querySelectorAll('button')].find((b) => b.textContent === 'Принять ответ' || b.textContent === 'Accept the answer') as HTMLButtonElement).click();
};

describe('writing widgets', () => {
  it('news.write keeps the draft, shows the cut test and completes on a passing text', () => {
    setLang('ru');
    localStorage.clear();
    const el = document.createElement('div');
    const c = ctx();
    mountWrite(el, { task: 'w.structure' }, c, noAi);
    const ta = el.querySelector('textarea') as HTMLTextAreaElement;
    ta.value = GOOD.ru['w.structure'].text;
    ta.dispatchEvent(new Event('input'));
    const again = document.createElement('div');
    mountWrite(again, { task: 'w.structure' }, ctx(), noAi);
    expect((again.querySelector('textarea') as HTMLTextAreaElement).value).toBe(GOOD.ru['w.structure'].text);
    ([...el.querySelectorAll('button')].find((b) => b.textContent === 'Проверить текст') as HTMLButtonElement).click();
    expect(el.textContent).toContain('Сокращение снизу');
    expect(el.textContent).toContain('Зачтено');
    // The trainer's pass alone does not complete the lesson: the rubric grade must pass too.
    expect(c.done).toBe(0);
    const ids = news1Writing('ru').tasks.structure.rubric.criteria.map((x) => x.id);
    pasteGrade(el, ids, GOOD.ru['w.structure'].text, 1);
    expect(c.done).toBe(0);
    expect(el.textContent).toMatch(/не меньше 2.из.3/u);
    ([...el.querySelectorAll('button')].find((b) => b.textContent === 'Проверить текст') as HTMLButtonElement).click();
    pasteGrade(el, ids, GOOD.ru['w.structure'].text, 3);
    expect(c.done).toBe(1);
  });
  it('news.write with several fields checks each', () => {
    setLang('en');
    localStorage.clear();
    const el = document.createElement('div');
    const c = ctx();
    mountWrite(el, { task: 'w.headlines' }, c, noAi);
    const inputs = [...el.querySelectorAll('input')] as HTMLInputElement[];
    expect(inputs.length).toBe(3);
    const g = GOOD.en['w.headlines'];
    [g.headline, g.subhead, g.push].forEach((v, i) => { inputs[i].value = v; inputs[i].dispatchEvent(new Event('input')); });
    ([...el.querySelectorAll('button')].find((b) => b.textContent === 'Check the text') as HTMLButtonElement).click();
    pasteGrade(el, news1Writing('en').tasks.headlines.rubric.criteria.map((x) => x.id), g.headline, 3);
    expect(c.done).toBe(1);
    setLang('ru');
  });
  it('news.update waits for part 1, then starts from the published version', () => {
    setLang('ru');
    localStorage.clear();
    const el = document.createElement('div');
    mountUpdate(el, {}, ctx(), noAi);
    expect(el.textContent).toContain('Сначала сдайте новость');
    localStorage.setItem('dt.news1.ru.story.story.school.published', JSON.stringify({ headline: 'Школу № 14 закроют на ремонт с 1 февраля на полгода', text: PUBLISHED }));
    const el2 = document.createElement('div');
    const c = ctx();
    mountUpdate(el2, {}, c, noAi);
    const [line, hl] = [...el2.querySelectorAll('input')] as HTMLInputElement[];
    const [text, note] = [...el2.querySelectorAll('textarea')] as HTMLTextAreaElement[];
    expect(text.value).toBe(PUBLISHED);
    line.value = LINE; line.dispatchEvent(new Event('input'));
    hl.value = HL; hl.dispatchEvent(new Event('input'));
    text.value = UPDATED; text.dispatchEvent(new Event('input'));
    note.value = NOTE; note.dispatchEvent(new Event('input'));
    ([...el2.querySelectorAll('button')].find((b) => b.textContent === 'Сдать обновление редактору') as HTMLButtonElement).click();
    pasteGrade(el2, news1Writing('ru').SECOND.rubric.criteria.map((x) => x.id), UPDATED, 3);
    expect(c.done).toBe(1);
  });
});

describe('persona round 2026-12-11: Oleg', () => {
  it('an unnamed source described by the inspection job is given away', () => {
    const t = GOOD.ru['w.sourcing'].text.replace('Сотрудник мэрии, попросивший', 'Сотрудник мэрии, который занимается осмотром рынка и попросил').replace('потому что не уполномочен', 'так как не уполномочен');
    expect(failed(checkWriting(RU.tasks.sourcing, { text: t }))).toContain('text:wrong');
  });
});

describe('persona round 2026-12-11: Alina, run 1', () => {
  const N = GOOD.ru['w.numbers'].text;
  const H = GOOD.ru['w.headlines'];
  it('«вдвое» with the numbers beside it is accepted', () => {
    expect(failed(checkWriting(RU.tasks.numbers, { text: N.replace('В Старом городе краж стало 6 вместо 3.', 'В Старом городе краж стало вдвое больше, но речь идёт о трёх и шести случаях.') }))).toEqual([]);
    expect(failed(checkWriting(RU.tasks.numbers, { text: N.replace('В Старом городе краж стало 6 вместо 3.', 'В Старом городе краж стало в два раза больше, 6 вместо 3.') }))).toEqual([]);
  });
  it('wrong percentages, a rising solved share and «резко» are caught', () => {
    for (const bad of [
      N.replace('на 4 % больше', 'на 40 % больше'),
      N.replace('то есть на 25 %', 'то есть на 20 %'),
      N.replace('Доля раскрытых краж снизилась с 30 до 24 %, то есть на 6 процентных пунктов.', 'Доля раскрытых краж выросла на 6 процентных пунктов, с 30 до 24 %.'),
      N.replace('В Заречье число краж выросло', 'В Заречье число краж резко выросло'),
    ]) expect(failed(checkWriting(RU.tasks.numbers, { text: bad }))).toContain('text:wrong');
  });
  it('«3,9 %» is not explained as the Riverside error', () => {
    const r = checkWriting(RU.tasks.numbers, { text: N.replace('на 4 % больше', 'на 3,9 % больше') });
    expect(JSON.stringify(r)).not.toContain('9 ÷ 36');
    expect(failed(r)).toContain('text:wrong');
  });
  it('a wrong price is caught, a denied rumour is accepted', () => {
    expect(failed(checkWriting(RU.tasks.headlines, { ...H, headline: 'С 1 июня час парковки в Старом городе будет стоить 600 нордов' }))).toContain('headline:wrong');
    expect(failed(checkWriting(RU.tasks.headlines, { ...H, subhead: 'Час будет стоить 60 нордов, а не 200, как писали в соцсетях: в мэрии эти слухи опровергли' }))).toEqual([]);
  });
});
