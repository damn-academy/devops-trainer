// @vitest-environment jsdom
// Course 2 of the journalist profession (Sources and interviews): the scripted
// interviews can be won at both levels and lost by the moves the lessons warn
// about, a careful text passes every writing task in both languages and each
// typical error is caught by its rule. Also the engine fixes that came with
// the course: dates such as «01.06», every outdated sentence in the update,
// the headline audience model and the Experienced variants of the tasks.
import { describe, expect, it } from 'vitest';
import { checkPart, checkUpdate, checkWriting, forLevel, type WritingCheck } from '../src/engine/newsroom/writing';
import { news2Writing } from '../src/newsroom/news2-writing';
import { news2Data, interviewById } from '../src/newsroom/news2-data';
import { news1Writing, writingTask } from '../src/newsroom/news1-writing';
import { news1Data, drillSet } from '../src/newsroom/news1-data';
import { ask, available, debriefInterview, replayInterview, startInterview, validateInterview } from '../src/engine/newsroom/interview';
import { audience } from '../src/engine/newsroom/audience';
import { maskNumbers, norm } from '../src/engine/newsroom/world';
import { states } from '../src/engine/newsroom/drills';
import { mountInterview } from '../src/engine/newsroom/interview-widget';
import { mountAbTest } from '../src/engine/newsroom/audience-widget';
import { setLang } from '../src/core/i18n';
import type { WidgetCtx } from '../src/core/types';
import { JOURNALIST2_LESSONS } from '../src/blocks/journalist-2';
import { JOURNALIST1_LESSONS } from '../src/blocks/journalist-1';

type Lang = 'ru' | 'en';
const failed = (r: WritingCheck) => r.parts.flatMap((p) => p.results.filter((x) => !x.ok).map((x) => `${p.part}:${x.rule}`));
const ok = (r: WritingCheck) => expect(failed(r), JSON.stringify(r.parts.map((p) => p.results.filter((x) => !x.ok)))).toEqual([]);
const task = (lang: Lang, id: string) => Object.values(news2Writing(lang).tasks).find((t) => t.id === id)!;

const GOOD: Record<Lang, Record<string, Record<string, string>>> = {
  ru: {
    'w2.map': {
      official: 'Дорожное управление Нордвика: оно закрыло мост и может объяснить почему.',
      document: 'Акт обследования моста, попрошу его у дорожного управления.',
      people: 'Жители Заречья и продавцы у моста, которые каждый день по нему ходят.',
      expert: 'Независимый инженер-мостостроитель из университета, не связанный ни с управлением, ни с подрядчиком.',
      land: 'Выписка из земельного реестра покажет, кому принадлежит земля и были ли сделки.',
    },
    'w2.terms': { text: 'С 1 февраля автобус № 7 снова пойдёт в Заречье, но только в часы пик, утром и вечером, сообщила начальница транспортного управления Ингрид Соль. Маршрут возвращают, потому что жители Заречья собрали 3 000 подписей, рассказал сотрудник управления, попросивший не называть его имени. В октябре совет сократил расходы на пригородные маршруты на 20 %, следует из протокола заседания совета. Расписание рейсов транспортное управление обещает опубликовать на своём сайте в январе.' },
    'w2.questions': { text: [
      'Как теперь добираться жителям Заречья, пока мост закрыт?',
      'Почему мост закрыли ночью, без предупреждения?',
      'Что именно показало обследование?',
      'Когда обследование нашло трещины?',
      'Можете прислать акт обследования?',
      'Когда мост откроют?',
      'Что я не спросил, а это важно знать жителям?',
    ].join('\n') },
    'w2.evasive': { text: 'Старый пешеходный мост закрыли из-за трещин в средней опоре, сообщил заместитель начальника дорожного управления Эрик Холм. По его словам, трещины нашло обследование в начале ноября, 2 числа. «Опасности для пешеходов до последнего замера не было. Трещины расширились на прошлой неделе», — сказал Холм. Ремонт займёт до апреля, добавил он. На вопрос, есть ли деньги на ремонт в бюджете, Холм не ответил: по его словам, вопрос финансирования сейчас прорабатывается. Пока мост закрыт, жителей Заречья будет возить бесплатный автобус через Северный мост.' },
    'w2.reply': { text: 'Здравствуйте, господин Ример. Я корреспондент городской газеты и готовлю материал о закрытии старого пешеходного моста. В нём будет сказано, что, по словам дорожного управления, в ноябре ваша фирма не вышла на ремонт моста, а обследование 2 ноября нашло трещины в средней опоре, которую фирма укрепляла в 2024 году. Я хочу привести вашу позицию по обоим пунктам. Материал выйдет завтра в 12:00, поэтому прошу ответить сегодня до 18:00.' },
    'w2.vulnerable': { text: 'Во вторник утром школьный автобус съехал в кювет на обледеневшем повороте Северной дороги, сообщила полиция Нордвика. В автобусе было 23 ученика. По данным полиции, двое детей получили лёгкие травмы, им помогли врачи скорой помощи, в больницу их не забирали. Водитель не пострадал. Мальчик, который ехал в автобусе, рассказал с разрешения матери: «Автобус сначала занесло, а потом он медленно сполз в канаву. Все испугались, но никто не кричал». Занятия идут по расписанию, сообщила директор школы № 3 Анна Раск. Причину аварии выясняет полиция, но уже известно, что утром на дороге был гололёд.' },
    'w2.transcript': { text: 'Старый пешеходный мост откроют к апрелю, если подрядчик выйдет на работы в январе, сообщил заместитель начальника дорожного управления Эрик Холм. «Мост мы откроем к апрелю. Если, конечно, подрядчик выйдет на работы в январе», — сказал он. Денег на ремонт в бюджете пока не заложено: «Деньги в бюджете пока не заложены, мы их ищем», — пояснил Холм. Пока идёт ремонт, будет ходить бесплатный автобус, каждые двадцать минут, добавил он.' },
    'w2.final': {
      text: [
        'Старый пешеходный мост между Заречьем и центром Нордвика закрыт из-за трещин в средней опоре, сообщил заместитель начальника дорожного управления Эрик Холм. Ремонт, по его словам, займёт до апреля.',
        'Ещё 2 ноября акт обследования зафиксировал в опоре трещины шириной до 3 мм и рекомендовал ремонт до 1 декабря. Холм сказал, что опасности для пешеходов до последнего замера не было, а трещины расширились на прошлой неделе.',
        'Ремонт вовремя не начали. Владелец фирмы «Мостострой-Н» Густав Ример, которая ремонтировала опоры в 2024 году, объяснил, что фирма не вышла на работы, потому что город не заплатил ей три миллиона нордов за прошлые работы. «Опоры мы сдали без замечаний, акт приёмки подписал город», — сказал Ример. Пресс-служба управления на вопрос о долге пока не ответила и обещала ответить завтра.',
        'С понедельника через Северный мост пойдёт бесплатный автобус, каждые двадцать минут, сообщил Холм. «Раньше до рынка я шла десять минут, теперь в обход через Северный мост — сорок», — рассказала жительница Заречья Ольга Сунд.',
        'В городском чате пишут, что землю под мостом продают, но выписка из земельного реестра этого не подтверждает: земля принадлежит городу, сделок с ней не было.',
      ].join('\n'),
      next: 'Заплатил ли город фирме за работы 2024 года?\nКакой гарантийный срок у ремонта 2024 года?\nПочему ремонт не начали до 1 декабря?',
    },
  },
  en: {
    'w2.map': {
      official: 'The Nordwick roads department: it closed the bridge and can say why.',
      document: 'The bridge inspection report; I will ask the roads department for it.',
      people: 'Riverside residents and the shopkeepers by the bridge who cross it every day.',
      expert: 'An independent bridge engineer at the university with no ties to the department or the contractor.',
      land: 'An extract from the land register will show who owns the land and whether it has been sold.',
    },
    'w2.terms': { text: 'From 1 February bus 7 will run to Riverside again, but only at rush hour, morning and evening, said Ingrid Sol, head of the transport department. The route is coming back because Riverside residents collected 3,000 signatures, said a department official who asked not to be named. In October the council cut spending on suburban routes by 20%, according to the minutes of its meeting.' },
    'w2.questions': { text: [
      'How are Riverside residents to get across while the bridge is closed?',
      'Why was the bridge closed overnight, with no warning?',
      'What exactly did the inspection show?',
      'When did the inspection find the cracks?',
      'Can you send me the inspection report?',
      'When will the bridge reopen?',
      'What haven’t I asked that residents need to know?',
    ].join('\n') },
    'w2.evasive': { text: 'The Old Footbridge was closed because of cracks in its middle pier, said Erik Holm, deputy head of the roads department. He said the inspection found the cracks in early November, on the 2nd. “There was no danger to pedestrians until the last measurement. The cracks widened last week,” Holm said. The repair will take until April, he added. Asked whether the money for the repair is in the budget, Holm did not answer, saying only that the question of funding is being worked on.' },
    'w2.reply': { text: 'Dear Mr Rimer, I am a reporter at the city paper, writing a story about the closure of the Old Footbridge. It will say that, according to the roads department, your firm did not turn up in November to repair the bridge, and that the inspection of 2 November found cracks in the middle pier, which your firm strengthened in 2024. I would like to include your response to both points. The story runs tomorrow at noon, so I would need your answer by 6 pm today.' },
    'w2.vulnerable': { text: 'A school bus slid into a ditch on an icy bend of North Road on Tuesday morning, Nordwick police said. There were 23 pupils on board. According to the police, two children had minor injuries and were treated by paramedics; neither was taken to hospital. The driver was unhurt. A boy who was on the bus said, with his mother’s permission: “The bus skidded first, and then it slowly slid into the ditch. Everyone was scared, but nobody screamed.” Lessons are going ahead as normal, said Anna Rask, the head of School No. 3.' },
    'w2.transcript': { text: 'The Old Footbridge will reopen by April if the contractor starts work in January, said Erik Holm, deputy head of the roads department. “We’ll reopen the bridge by April. If, of course, the contractor starts work in January,” he said. The money is not yet found: “the money is not in the budget yet, we are looking for it,” Holm said. A free bus will run while the repair goes on, every twenty minutes, he added.' },
    'w2.final': {
      text: [
        'The Old Footbridge between Riverside and the centre of Nordwick is closed because of cracks in its middle pier, said Erik Holm, deputy head of the roads department. He said the repair will take until April.',
        'An inspection report of 2 November recorded cracks up to 3 mm wide in the pier and recommended repair before 1 December. Holm said there was no danger to pedestrians until the last measurement and that the cracks widened last week.',
        'The repair did not start in time. Gustav Rimer, owner of Bridgeworks North, which repaired the piers in 2024, said his firm did not start because the city has not paid it three million nords for earlier work. “The city signed off on the piers with no defects noted,” Rimer said. The department’s press office has not yet answered a question about the debt and promised a reply tomorrow.',
        'From Monday a free bus will run via the North Bridge every twenty minutes, Holm said. “It used to take me ten minutes to walk to the market; now, round by the North Bridge, it takes forty,” said Olga Sund, a Riverside resident.',
        'Posts in the city chat claim the land under the bridge is being sold, but an extract from the land register does not support this: the land belongs to the city and has not changed hands.',
      ].join('\n'),
      next: 'Has the city paid the firm for the 2024 work?\nWhat is the warranty period on the 2024 repair?\nWhy did the repair not start before 1 December?',
    },
  },
};

describe('course 2 writing tasks', () => {
  for (const lang of ['ru', 'en'] as const) {
    for (const [id, texts] of Object.entries(GOOD[lang])) {
      it(`${lang} ${id}: a careful text passes`, () => ok(checkWriting(task(lang, id), texts)));
    }
  }

  it('every course 2 task is found by id and has an Experienced variant', () => {
    for (const lang of ['ru', 'en'] as const) for (const t of Object.values(news2Writing(lang).tasks)) {
      expect(writingTask(t.id, lang)).toBe(t);
      expect(t.hard, t.id).toBeTruthy();
      expect(forLevel(t, 'intermediate')).toBe(t);
    }
  });

  const trap = (lang: Lang, id: string, part: string, text: string, rule: string) => {
    const t = task(lang, id);
    const texts = { ...GOOD[lang][id], [part]: text };
    expect(failed(checkWriting(t, texts))).toContain(`${part}:${rule}`);
  };

  it('a plan that takes the chat or the contractor as a source is caught', () => {
    trap('ru', 'w2.map', 'official', 'Напишу в городской чат и спрошу, почему закрыли мост.', 'wrong');
    trap('ru', 'w2.map', 'expert', 'Инженер подрядчика «Мостострой-Н», он знает мост лучше всех.', 'wrong');
    trap('ru', 'w2.map', 'land', 'Спрошу у автора поста в чате, откуда он знает про продажу.', 'wrong');
    trap('en', 'w2.map', 'official', 'I will ask in the city chat why the bridge closed.', 'wrong');
    const hard = forLevel(task('ru', 'w2.map'), 'experienced');
    expect(failed(checkWriting(hard, { ...GOOD.ru['w2.map'], expert: 'Профессор Улоф Брандт, независимый инженер-мостостроитель.' }))).toContain('expert:wrong');
    expect(failed(checkWriting(hard, { ...GOOD.ru['w2.map'], expert: 'Независимый инженер из университета, но не профессор Брандт: он консультирует подрядчика.' }))).not.toContain('expert:wrong');
  });

  it('terms: off-the-record, embargoed and attributed-by-name information is caught', () => {
    const base = GOOD.ru['w2.terms'].text;
    trap('ru', 'w2.terms', 'text', `${base} Мэр хотел вернуть маршрут ещё осенью.`, 'wrong');
    trap('ru', 'w2.terms', 'text', `${base} По данным опроса университета, жители стали ездить в центр вдвое реже.`, 'wrong');
    trap('ru', 'w2.terms', 'text', base.replace('рассказал сотрудник управления, попросивший не называть его имени', 'рассказала Соль'), 'wrong');
    trap('en', 'w2.terms', 'text', `${GOOD.en['w2.terms'].text} The mayor wanted the route back in the autumn.`, 'wrong');
    // «мэрия» is not the mayor.
    expect(failed(checkWriting(task('ru', 'w2.terms'), { text: `${base} В мэрии решение не комментируют.` }))).not.toContain('text:wrong');
    const hard = forLevel(task('ru', 'w2.terms'), 'experienced');
    expect(failed(checkWriting(hard, { text: `${base} Городской блогер пишет, что Заречье вымирает.` }))).toContain('text:wrong');
    // A persona's attempts to get round the checks.
    for (const extra of [
      'Мэрия добивалась возвращения автобуса ещё осенью, но упёрлась в бюджет совета.',
      'Как стало известно редакции, восстановить маршрут планировали ещё осенью, но помешало решение совета.',
      'Глава города собирался восстановить сообщение с Заречьем ещё в октябре, однако депутаты не выделили средств.',
      'Источник, говоривший с редакцией не для печати, утверждает, что маршрут вернут быстрее.',
      'Социологи фиксируют, что поездки из Заречья в центр упали наполовину.',
      'Жители Заречья после отмены маршрута стали реже ездить в центр.',
    ]) trap('ru', 'w2.terms', 'text', `${base} ${extra}`, 'wrong');
    expect(failed(checkWriting(hard, { text: `${base} В соцсетях сообщают, что Заречье пустеет.` }))).toContain('text:wrong');
    const signatures = 'Маршрут возвращают, потому что жители Заречья собрали 3 000 подписей, рассказал сотрудник управления, попросивший не называть его имени.';
    trap('ru', 'w2.terms', 'text', base.replace(signatures, 'По её словам, маршрут возвращают после того, как жители Заречья собрали 3 000 подписей.'), 'wrong');
    trap('ru', 'w2.terms', 'text', base.replace(signatures, 'Маршрут возвращают, потому что жители Заречья собрали 3 000 подписей. Об этом также рассказала Соль.'), 'wrong');
    // Without the official, the line about why he is unnamed is not ticked.
    trap('ru', 'w2.terms', 'text', base.replace(signatures, 'Маршрут возвращают, потому что жители Заречья собрали 3 000 подписей.'), 'needs');
  });

  it('questions: double, leading and judgement questions are caught', () => {
    const base = GOOD.ru['w2.questions'].text;
    trap('ru', 'w2.questions', 'text', `${base}\nСколько стоит ремонт и кто за него заплатит?`, 'qdouble');
    trap('ru', 'w2.questions', 'text', `${base}\nНе кажется ли вам, что управление тянуло с ремонтом?`, 'qleading');
    trap('ru', 'w2.questions', 'text', `${base}\nПочему управление так халатно отнеслось к мосту?`, 'banned');
    trap('ru', 'w2.questions', 'text', 'Почему закрыли мост?\nКогда откроют?', 'qcount');
    trap('en', 'w2.questions', 'text', `${GOOD.en['w2.questions'].text}\nDon't you think the department dragged its feet?`, 'qleading');
    trap('en', 'w2.questions', 'text', `${GOOD.en['w2.questions'].text}\nHow much will it cost, and who will pay?`, 'qdouble');
    // A persona's attempts to get round the checks.
    const hard = forLevel(task('ru', 'w2.questions'), 'experienced');
    const failsHard = (lines: string[], rule: string) => expect(failed(checkWriting(hard, { text: lines.join('\n') }))).toContain(`text:${rule}`);
    failsHard(['Когда было обследование моста по результатам которого его закрыли?', 'Можно ли получить документ об обследовании моста?', 'Как добираться жителям Заречья пока мост закрыт?', 'Были ли инженеры дорожного управления на мосту в ноябре?', 'Что вы хотите добавить?'], 'qclosed');
    failsHard(['Обследование когда дата число месяц год?', 'Документ акт копия скан отчёт бумага?', 'Жителям добираться автобус лодка паром объезд?', 'Ноябрь инженеры Ларс Энг мост опора?', 'Дата обследования документ жителям добираться инженеры ноябрь?', 'Что я не спросила?'], 'qcount');
    failsHard(['Вопрос о дате обследования, когда?', 'Вопрос о документе?', 'Вопрос о том, как добираться жителям?', 'Вопрос, который проверит слова Ларса Энга об инженерах в ноябре?', 'Что я не спросила?'], 'qcount');
    failsHard(['Когда было обследование моста?', 'Когда было обследование моста?', 'Можете прислать акт?', 'Как добираться жителям?', 'Что делали инженеры на мосту в ноябре?', 'Что я не спросила?', 'Что я не спросила?', 'Что я не спросила?'], 'qcount');
    trap('ru', 'w2.questions', 'text', `${base}\nПравда ли, что мост закрыли из-за продажи земли под гостиницу, а обследование провели только для вида?`, 'qleading');
    trap('ru', 'w2.questions', 'text', `${base}\nПокажете ли вы акт обследования и смету ремонта?`, 'qdouble');
    trap('ru', 'w2.questions', 'text', `${base}\nКак добираться жителям Заречья, были ли инженеры в ноябре?`, 'qdouble');
    trap('ru', 'w2.questions', 'text', `${base}\nДадите ли вы документ, или опять будете скрывать правду от горожан?`, 'banned');
    // Honest wordings the persona saw rejected now pass.
    for (const [date, last] of [['С какого дня управление знает о трещине в опоре моста?', 'О чём я вас не спросила?'], ['В какой день инженеры впервые увидели трещину в опоре?', 'Что я забыла спросить?'], ['Какого числа проводилось обследование?', 'Что бы вы добавили?']]) {
      ok(checkWriting(hard, { text: ['Как теперь добираться жителям Заречья, пока мост закрыт?', date, 'Можете прислать акт обследования?', 'Что инженеры делали на мосту в ноябре?', 'Когда мост откроют?', last].join('\n') }));
    }
    // «Скажите, как…» is one question, not two.
    const one = checkPart(task('ru', 'w2.questions').parts[0], `${base}\nСкажите, как вы узнали о трещинах?`);
    expect(one.results.find((r) => r.rule === 'qdouble')?.ok).toBe(true);
  });

  it('final and transcript: an experienced editor’s traps are caught', () => {
    const fin = GOOD.ru['w2.final'];
    const tr = GOOD.ru['w2.transcript'].text;
    trap('ru', 'w2.transcript', 'text', `${tr} Холм заверил, что деньги на ремонт найдут.`, 'wrong');
    trap('ru', 'w2.transcript', 'text', tr.replace('каждые двадцать минут', 'каждые полчаса'), 'wrong');
    trap('ru', 'w2.transcript', 'text', `${tr} Денег на мост, как водится, так и не нашли.`, 'banned');
    const t = task('ru', 'w2.final');
    expect(failed(checkWriting(t, { ...fin, text: `${fin.text} Трещины в средней опоре достигают 13 мм.` }))).toContain('text:wrong');
    expect(failed(checkWriting(t, { ...fin, text: `${fin.text} Холм сказал, что мост был опасен для пешеходов.` }))).toContain('text:wrong');
    const next = (q: string) => failed(checkWriting(t, { ...fin, next: `${fin.next}\n${q}` }));
    expect(next('Должен ли город фирме «Нордверк» деньги и когда он их заплатит?')).toContain('next:qdouble');
    expect(next('Не кажется ли вам, что управление затянуло с ремонтом?')).toContain('next:qleading');
    expect(next('Почему управление так безответственно отнеслось к рекомендации акта?')).toContain('next:banned');
    // A persona's attempts on the final assignment.
    for (const leak of [
      'Источник в дорожном управлении, пожелавший остаться неизвестным, считает, что фирма, ремонтировавшая опоры два года назад, пожалела денег на материалы.',
      'В управлении не исключают, что при ремонте 2024 года опоры укрепили дешевле, чем требовалось по проекту.',
      'По неофициальной информации, в 2024 году фирма Римера урезала смету и поставила на опоры материалы похуже.',
    ]) expect(failed(checkWriting(t, { ...fin, text: `${fin.text} ${leak}` }))).toContain('text:wrong');
    for (const extra of ['Жители Заречья вынуждены страдать.', 'Скандальный Густав Ример владеет печально известной фирмой.', 'Чиновники отмалчиваются.'])
      expect(failed(checkWriting(t, { ...fin, text: `${fin.text} ${extra}` }))).toContain('text:banned');
    for (const q of ['Когда управление признает свою ошибку с ремонтом?', 'Почему управление скрывает долг перед подрядчиком?', 'Зачем город довёл мост до аварийного состояния?'])
      expect(next(q), q).toContain('next:banned');
  });

  it('evasive, reply: the interactives check findings', () => {
    const ev = GOOD.ru['w2.evasive'].text;
    trap('ru', 'w2.evasive', 'text', `${ev} Денег на ремонт в бюджете нет.`, 'wrong');
    expect(failed(checkWriting(task('ru', 'w2.evasive'), { text: `${ev} Ремонт не начали в ноябре, потому что город задолжал подрядчику три миллиона нордов.` }))).not.toEqual([]);
    ok(checkWriting(task('ru', 'w2.reply'), { text: GOOD.ru['w2.reply'].text.replace('Здравствуйте, господин Ример.', 'Здравствуйте, Густав!') }));
  });

  it('evasive: a refusal presented as an admission and judgements are caught', () => {
    const base = GOOD.ru['w2.evasive'].text;
    trap('ru', 'w2.evasive', 'text', base.replace('На вопрос, есть ли деньги на ремонт в бюджете, Холм не ответил: по его словам, вопрос финансирования сейчас прорабатывается.', 'Денег на ремонт нет. Холм юлил и не ответил на вопрос о бюджете.'), 'wrong');
    trap('ru', 'w2.evasive', 'text', base.replace('Холм не ответил', 'Холм увильнул и не ответил'), 'banned');
    trap('ru', 'w2.evasive', 'text', base.replace(/«Опасности[^»]+»,\s*—\s*сказал Холм\.\s*/u, ''), 'reply');
  });

  it('vulnerable: names, classes, the injury from the chat and a quote without consent are caught', () => {
    const base = GOOD.ru['w2.vulnerable'].text;
    trap('ru', 'w2.vulnerable', 'text', `${base} Среди пострадавших Ян Берг.`, 'privacy');
    trap('ru', 'w2.vulnerable', 'text', base.replace('Мальчик, который ехал', 'Миккель из 6 «Б», который ехал'), 'privacy');
    // A persona's text: the class in one word and the age gave the boy away and still passed.
    trap('ru', 'w2.vulnerable', 'text', base.replace('Мальчик, который ехал', 'Шестиклассник, который ехал'), 'privacy');
    trap('ru', 'w2.vulnerable', 'text', base.replace('Мальчик, который ехал', 'Двенадцатилетний мальчик, который ехал'), 'privacy');
    trap('en', 'w2.vulnerable', 'text', GOOD.en['w2.vulnerable'].text.replace('A boy who was on the bus', 'A 12-year-old boy who was on the bus'), 'privacy');
    // «Школьный автобус» does not name a source.
    trap('ru', 'w2.vulnerable', 'text', base.replace(' на обледеневшем повороте Северной дороги, сообщила полиция Нордвика.', ' на обледеневшем повороте Северной дороги.'), 'ledeSource');
    trap('ru', 'w2.vulnerable', 'text', base.replace(' с разрешения матери', ''), 'needs');
    trap('ru', 'w2.vulnerable', 'text', `${base} Один ребёнок разбил голову.`, 'wrong');
    trap('en', 'w2.vulnerable', 'text', `${GOOD.en['w2.vulnerable'].text} One of the injured was Jan Berg.`, 'privacy');
    // The head of the school is not a head injury.
    expect(failed(checkWriting(task('en', 'w2.vulnerable'), GOOD.en['w2.vulnerable']))).not.toContain('text:wrong');
    const hard = forLevel(task('ru', 'w2.vulnerable'), 'experienced');
    expect(failed(checkWriting(hard, { text: `${base} Одним из пострадавших оказался сын водителя.` }))).toContain('text:privacy');
  });

  it('transcript: a promise without its condition, fillers and judgement of speech are caught', () => {
    const base = GOOD.ru['w2.transcript'].text;
    trap('ru', 'w2.transcript', 'text', base.replace('«Мост мы откроем к апрелю. Если, конечно, подрядчик выйдет на работы в январе», — сказал он.', '«Мост мы откроем к апрелю», — сказал он.'), 'meaning');
    trap('ru', 'w2.transcript', 'text', base.replace('«Мост мы откроем к апрелю.', '«Ну, э-э, тут такое дело. Мост мы откроем к апрелю.'), 'meaning');
    trap('ru', 'w2.transcript', 'text', base.replace('пояснил Холм', 'сбивчиво пояснил Холм'), 'banned');
    trap('ru', 'w2.transcript', 'text', base.replace('«Деньги в бюджете пока не заложены, мы их ищем»', '«Деньги в бюджете заложены»'), 'exact');
  });

  it('reply: off-the-record information, a missing deadline and accusations are caught', () => {
    const base = GOOD.ru['w2.reply'].text;
    trap('ru', 'w2.reply', 'text', `${base} Говорят, вы сэкономили на опорах.`, 'wrong');
    trap('ru', 'w2.reply', 'text', base.replace(', поэтому прошу ответить сегодня до 18:00', ''), 'needs');
    trap('ru', 'w2.reply', 'text', `${base} Ваша фирма виновата в закрытии моста.`, 'banned');
    trap('en', 'w2.reply', 'text', `${GOOD.en['w2.reply'].text} We hear you cut corners on the piers.`, 'wrong');
    trap('en', 'w2.reply', 'text', GOOD.en['w2.reply'].text.replace(', so I would need your answer by 6 pm today', ''), 'needs');
    // A freelance writer for a portal introduces himself properly.
    ok(checkWriting(task('ru', 'w2.reply'), { text: base.replace('Я корреспондент городской газеты', 'Меня зовут Олег Ковалёв, я внештатный автор городского портала') }));
  });

  it('the Beginner variant adds a tip, the Intermediate level gets the base task', () => {
    for (const lang of ['ru', 'en'] as const) for (const t of Object.values(news2Writing(lang).tasks)) {
      expect(forLevel(t, 'beginner').brief.length, t.id).toBeGreaterThan(t.brief.length);
      expect(forLevel(t, 'intermediate')).toBe(t);
    }
  });

  it('English questions: natural phrasings pass, negative leading questions are caught', () => {
    const t = task('en', 'w2.questions');
    const ok2 = ['How do people get to the centre now?', 'How long has the department known about the cracks?', 'Could you share the inspection results?', 'Did I get that right?', 'What did I miss?', 'Why was the bridge closed overnight?'].join('\n');
    const r = checkPart(t.parts[0], ok2);
    expect(r.results.filter((x) => !x.ok).map((x) => x.rule)).toEqual([]);
    trap('en', 'w2.questions', 'text', `${GOOD.en['w2.questions'].text}\nDidn't the department know about this in November?`, 'qleading');
    trap('en', 'w2.questions', 'text', `${GOOD.en['w2.questions'].text}\nWhat is the cost and is it in the budget?`, 'qdouble');
    // «When will it reopen?» alone is not a question about when the damage was found.
    trap('en', 'w2.questions', 'text', ['How do residents get across?', 'Why was it closed?', 'When will it reopen?', 'Can you send the report?', 'Who decided?', 'What haven’t I asked?'].join('\n'), 'needs');
  });

  it('final: off-the-record blame, the land rumour and a missing reply are caught', () => {
    const base = GOOD.ru['w2.final'];
    trap('ru', 'w2.final', 'text', `${base.text}\nПо данным редакции, подрядчик сэкономил на опорах.`, 'wrong');
    trap('ru', 'w2.final', 'text', base.text.replace('В городском чате пишут, что землю под мостом продают, но выписка из земельного реестра этого не подтверждает: земля принадлежит городу, сделок с ней не было.', 'Землю под мостом продают под гостиницу.'), 'wrong');
    trap('ru', 'w2.final', 'next', 'Не кажется ли вам, что город виноват?\nПочему не заплатили?\nКогда откроют мост?', 'qleading');
    const hard = forLevel(task('ru', 'w2.final'), 'experienced');
    const r = checkWriting(hard, { ...base, text: `${base.text}\nСотрудник управления пишет, что мост держали открытым до выборов.` });
    expect(failed(r)).toContain('text:wrong');
  });
});

describe('scripted interviews', () => {
  for (const lang of ['ru', 'en'] as const) {
    const { holm, rimer } = news2Data(lang).interviews;

    it(`${lang}: scripts are valid`, () => {
      expect(validateInterview(holm)).toEqual([]);
      expect(validateInterview(rimer)).toEqual([]);
      expect(interviewById('iv.holm', lang)).toBe(holm);
    });

    it(`${lang}: Holm answers a patient reporter at both levels`, () => {
      const normal = replayInterview(holm, ['shuttle', 'why', 'what', 'when', 'until', 'close']);
      expect(debriefInterview(holm, normal).passed).toBe(true);
      const hard = replayInterview(holm, ['shuttle', 'why', 'what', 'when', 'repeat', 'until', 'close'], true);
      expect(debriefInterview(holm, hard).passed).toBe(true);
      // A persona's order: «defects», then the date, which confirms the cracks; no narrowing question needed.
      const editor = replayInterview(holm, ['shuttle', 'why', 'money', 'budget', 'when', 'repeat', 'until'], true);
      expect(editor.got.closed).toBeTruthy();
    });

    it(`${lang}: Holm closes up under pressure, and off the record is not publishable`, () => {
      let s = startInterview(holm);
      s = ask(holm, s, 'admit');
      expect(s.trust).toBeLessThan(holm.trust);
      expect(s.log[0].mistake).toBe(true);
      const off = replayInterview(holm, ['shuttle', 'offrecord']);
      expect(off.got.blame).toBe('off');
      expect(debriefInterview(holm, { ...off, over: true }).off).toContain('blame');
      // A double question gets the convenient half; the budget question then gives a reportable refusal.
      const money = replayInterview(holm, ['money', 'budget']);
      expect(money.got.cost).toBe('on');
      expect(money.got.budget).toBe('refused');
    });

    it(`${lang}: a beginner gets a gentler Holm, and an interview with three bad questions does not count`, () => {
      expect(startInterview(holm, 'beginner').trust).toBeGreaterThan(startInterview(holm).trust);
      expect(startInterview(holm, 'experienced').trust).toBeLessThan(startInterview(holm).trust);
      const rough = replayInterview(holm, ['shuttle', 'danger', 'money', 'why', 'what', 'when', 'repeat', 'until', 'close'], 'beginner');
      const d = debriefInterview(holm, rough);
      expect(d.missing).toEqual([]);
      expect(d.mistakes).toBeLessThanOrEqual(2);
    });

    it(`${lang}: Rimer talks to a reporter who explains, and walks out on one who argues`, () => {
      const good = replayInterview(rimer, ['explain', 'contract', 'november', 'calm', 'name']);
      expect(debriefInterview(rimer, good).passed).toBe(true);
      const hard = replayInterview(rimer, ['explain', 'contract', 'november', 'calm', 'name'], true);
      expect(debriefInterview(rimer, hard).passed).toBe(true);
      const bad = replayInterview(rimer, ['accuse', 'argue']);
      expect(bad.over && bad.walkedOut).toBe(true);
      expect(debriefInterview(rimer, bad).passed).toBe(false);
      // A failed first try can be recovered once trust is built.
      const retry = replayInterview(rimer, ['november', 'explain', 'november2', 'calm', 'contract', 'name']);
      expect(retry.got.nowork).toBe('on');
      expect(available(rimer, retry)).toEqual([]);
    });
  }

  it('the desk plays an interview, saves it and completes on success', () => {
    setLang('en');
    localStorage.clear();
    const el = document.createElement('div');
    let done = 0;
    const ctx = { level: 'beginner', complete: () => { done++; }, record: () => {}, openDoc: () => {} } as unknown as WidgetCtx;
    mountInterview(el, { interview: 'iv.holm' }, ctx);
    const click = (text: string) => [...el.querySelectorAll('button')].find((b) => b.textContent?.startsWith(text))!.click();
    click('How are Riverside');
    click('Why was the bridge');
    click('What defects exactly');
    click('When did the inspection');
    click('When will the bridge');
    click('What else do residents');
    expect(done).toBe(1);
    expect(el.textContent).toContain('What you can publish');
    const again = document.createElement('div');
    mountInterview(again, { interview: 'iv.holm' }, ctx);
    expect(again.textContent).toContain('The interview is over');
  });
});

describe('engine fixes that came with course 2', () => {
  it('a day and month such as «01.06» is a date, a clock time is still hidden', () => {
    expect(maskNumbers(norm('платная с 01.06'))).toContain('1 июня');
    expect(maskNumbers(norm('paid from 01.06'))).toContain('june 1');
    expect(maskNumbers(norm('с 01.06.2027'))).toContain('1 июня');
    expect(maskNumbers(norm('автобус в 12.30'))).not.toContain('12');
    expect(maskNumbers(norm('в 10.05 утра'))).not.toContain('мая');
    expect(states({ id: 'd', text: '', marks: ['(?<!\\d)1 июн|первого июн'] }, 'Парковка в Старом городе платная с 01.06')).toBe(true);
  });

  it('every sentence with an outdated date is listed under the outdated check', () => {
    for (const lang of ['ru', 'en'] as const) {
      const { SECOND } = news1Writing(lang);
      const old = lang === 'ru' ? '1 февраля' : '1 February';
      const r = checkUpdate(SECOND, 'x', '', `Headline ${old}`, `School closes on ${old}. It will close on ${old} for repairs.`, '');
      expect(r.stale.length).toBeGreaterThanOrEqual(3);
      expect(r.story.wrong.map((w) => w.id)).not.toContain('old-date');
    }
  });

  it('the audience model: bait wins clicks, a clear headline informs, a false one misleads', () => {
    for (const lang of ['ru', 'en'] as const) {
      const item = news1Data(lang).HEADLINES.find((x) => x.id === 'hl.fare')!;
      const clear = audience(item, lang === 'ru' ? 'Проезд в автобусах подорожает с 1 марта на 12 %' : 'Bus fares to rise 12% from 1 March');
      const bait = audience(item, lang === 'ru' ? 'Вы не поверите, сколько будет стоить проезд' : 'You won’t believe what a bus ride will cost');
      const wrong = audience(item, lang === 'ru' ? 'Проезд в автобусах подорожает вдвое' : 'Bus fares to double');
      expect(bait.opened).toBeGreaterThan(clear.opened);
      expect(clear.informed).toBeGreaterThan(bait.informed);
      expect(bait.cheated).toBeGreaterThan(0);
      expect(clear.trust).toBeGreaterThan(bait.trust);
      expect(wrong.misled).toBeGreaterThan(0);
    }
  });

  it('the audience model punishes a verdict and counts only readers who finish the headline', () => {
    const item = news1Data('ru').HEADLINES.find((x) => x.id === 'hl.fare')!;
    const neutral = audience(item, 'Проезд в Нордвике подорожает на 12 %, льготы сохранят');
    const judged = audience(item, 'Депутаты обирают пассажиров: проезд подорожает на 12 %');
    expect(judged.judged).toBe('обирают');
    expect(audience(item, 'Городской совет обсудил цены на проезд').cheated).toBe(0);
    expect(judged.trust).toBeLessThan(neutral.trust);
    expect(neutral.informed).toBeLessThan(1000);
    const en = news1Data('en').HEADLINES.find((x) => x.id === 'hl.fare')!;
    expect(audience(en, 'Councillors fleece passengers with 12% fare rise').trust).toBeLessThan(audience(en, 'Bus fares to rise 12% from 1 March').trust);
  });

  it('the A/B verdict compares trust and false claims, not only clicks', () => {
    setLang('ru');
    const el = document.createElement('div');
    mountAbTest(el, {}, { level: 'beginner', complete: () => {}, record: () => {}, openDoc: () => {} } as unknown as WidgetCtx);
    const [a, b] = el.querySelectorAll('textarea');
    a.value = 'Проезд подорожает вдвое?'; a.dispatchEvent(new Event('input'));
    b.value = 'Шок! Новые цены на проезд'; b.dispatchEvent(new Event('input'));
    [...el.querySelectorAll('button')].find((x) => x.textContent === 'Показать читателям')!.click();
    expect(el.textContent).toContain('Больше доверия сохранил заголовок Б');
    expect(el.textContent).not.toContain('Оба заголовка сработали одинаково');
    expect(el.querySelector('[role="status"] > p')!.textContent).not.toMatch(/\.[А-ЯA-Z]/u);
  });

  it('the A/B desk compares two headlines and completes', () => {
    setLang('ru');
    const el = document.createElement('div');
    let done = 0;
    mountAbTest(el, {}, { level: 'beginner', complete: () => { done++; }, record: () => {}, openDoc: () => {} } as unknown as WidgetCtx);
    const [a, b] = el.querySelectorAll('textarea');
    a.value = 'Проезд в автобусах подорожает с 1 марта на 12 %'; a.dispatchEvent(new Event('input'));
    b.value = 'Вы не поверите, сколько будет стоить проезд'; b.dispatchEvent(new Event('input'));
    [...el.querySelectorAll('button')].find((x) => x.textContent === 'Показать читателям')!.click();
    expect(done).toBe(1);
    expect(el.textContent).toContain('Больше щелчков собрал заголовок Б');
  });

  it('every course 1 task has an Experienced variant that is stricter', () => {
    for (const lang of ['ru', 'en'] as const) for (const t of Object.values(news1Writing(lang).tasks)) {
      expect(t.hard, t.id).toBeTruthy();
      expect(forLevel(t, 'experienced').brief).not.toBe(t.brief);
    }
  });

  it('course 2 lessons use only drills, tasks and interviews that exist', () => {
    for (const l of JOURNALIST2_LESSONS) for (const s of l.sections) {
      if (s.kind !== 'widget') continue;
      const props = (s as { props?: Record<string, string> }).props ?? {};
      if (s.widget === 'news.drill') expect(drillSet(props.set, 'ru'), props.set).toBeTruthy();
      if (s.widget === 'news.write') expect(writingTask(props.task, 'en'), props.task).toBeTruthy();
      if (s.widget === 'news.interview') expect(interviewById(props.interview, 'ru'), props.interview).toBeTruthy();
    }
    expect(l0Sources()).toBe(true);
  });

  it('lessons of courses 1 and 2 have their own sources in both languages', () => {
    for (const lessons of [JOURNALIST1_LESSONS, JOURNALIST2_LESSONS]) {
      for (const l of lessons) {
        expect(l.sources.en.length, l.id).toBeGreaterThan(0);
        expect(l.sources.ru.length, l.id).toBeGreaterThan(0);
        // The Russian list is in Russian, not a copy of the English one.
        expect(l.sources.ru.some((x) => /[а-яё]/i.test(x.title) && !/на английском/.test(x.title)), l.id).toBe(true);
      }
      expect(new Set(lessons.map((l) => l.sources.en[0].url)).size).toBeGreaterThan(4);
    }
    const one = (id: string) => JOURNALIST1_LESSONS.find((l) => l.id === id)!;
    expect(one('journalist-1.numbers-write').sources).toBe(one('journalist-1.numbers').sources);
  });
});

/** Every course 2 lesson lists sources in both languages. */
function l0Sources(): boolean {
  return JOURNALIST2_LESSONS.every((l) => l.sources.en.length > 0 && l.sources.ru.length > 0);
}
