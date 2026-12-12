// Data of the trainers of course 2 of the journalist profession, «Источники и
// интервью» / "Sources and interviews": drills and the two scripted
// interviews. Everything happens in Nordwick, the fictional city of courses 0
// and 1, whose money is the nord. The course follows one story: the Old
// Footbridge between Riverside and the city centre is closed overnight, and
// the reporter finds out why. Both language versions describe the same events
// with the same numbers; only the prose differs.

import type { DrillSet } from '../engine/newsroom/drills';
import type { Interview } from '../engine/newsroom/interview';

type Lang = 'ru' | 'en';

function build(lang: Lang) {
  const ru = lang === 'ru';
  const p = <T>(r: T, e: T): T => (ru ? r : e);

  // ── Drills ────────────────────────────────────────────────────────────────

  const history: DrillSet = {
    id: 'news2.history',
    title: p('Что доказывает интервью', 'What an interview proves'),
    task: p(
      'Ответьте на четыре вопроса о том, что интервью может доказать и чего не может. После ответа появится объяснение.',
      'Four questions about what an interview can prove and what it cannot. An explanation appears after each answer.',
    ),
    pass: 0.66,
    cards: [
      {
        id: 'greeley', kind: 'choice', answer: 'said',
        text: p('Хорас Грили записал свои вопросы Бригаму Янгу и ответы Янга. Допустим, запись точная. Что она доказывает?', 'Horace Greeley wrote down his questions to Brigham Young and Young’s answers. Suppose the record is accurate. What does it prove?'),
        options: [
          { id: 'said', text: p('Что Янг сказал именно это', 'That Young said exactly this') },
          { id: 'true', text: p('Что слова Янга — правда', 'That what Young said is true') },
          { id: 'agree', text: p('Что газета согласна с Янгом', 'That the paper agrees with Young') },
        ],
        why: p('Точная запись разговора доказывает только одно: человек сказал эти слова. Правдивы ли они, проверяют другими источниками, а согласна ли газета, из публикации интервью не следует. Сама публикация, без записи, не доказывает даже этого: об этом следующий вопрос о Беннетте.', 'An accurate record of a conversation proves one thing: the person said these words. Whether they are true is checked against other sources, and an interview does not show whether the paper agrees. A publication alone, without a record, does not prove even that, as the question about Bennett shows.'),
      },
      {
        id: 'bridge', kind: 'choice', answer: 'attribute',
        text: p('Заместитель начальника дорожного управления говорит вам в интервью: «Мост был в полном порядке до последнего замера». Как поступить с этими словами?', 'The deputy head of the roads department tells you in an interview: “The bridge was perfectly sound until the last measurement.” What do you do with these words?'),
        options: [
          { id: 'fact', text: p('Написать как факт: мост был в порядке', 'Report it as fact: the bridge was sound') },
          { id: 'attribute', text: p('Привести как его слова и сверить с актом обследования', 'Report them as his words and check them against the inspection report') },
          { id: 'drop', text: p('Не упоминать: чиновник заинтересован', 'Leave them out: the official has an interest') },
        ],
        why: p('Слова заинтересованного человека пишут как его слова, с указанием, кто он, и сверяют с документом. Выбрасывать их нельзя: у управления есть право объяснить свою позицию.', 'The words of an interested party are reported as theirs, saying who they are, and checked against the document. Leaving them out is wrong too: the department has the right to explain itself.'),
        whyNot: { fact: p('Интервью доказывает, что заместитель начальника так сказал, но не доказывает, что мост был в порядке. Это нужно проверить по акту обследования.', 'The interview proves the deputy head said it, not that the bridge was sound. That has to be checked against the inspection report.') },
      },
      {
        id: 'bennett', kind: 'choice', answer: 'proof',
        text: p('Историки до сих пор спорят, говорил ли Беннетт в 1836 году с хозяйкой дома или выдумал интервью. Что из этого следует для репортёра?', 'Historians still argue over whether Bennett really talked to the woman who kept the house in 1836 or made the interview up. What follows for a reporter?'),
        options: [
          { id: 'proof', text: p('Публикация не доказывает даже того, что разговор был: нужны записи разговора и проверка', 'A published interview does not even prove the conversation took place: you need a record of it and checks') },
          { id: 'old', text: p('Так поступали в XIX веке, сегодня это неважно', 'That was the 19th century; it does not matter today') },
          { id: 'trust', text: p('Известному издателю можно верить на слово', 'A well-known publisher can be taken at his word') },
        ],
        why: p('Запись разговора, на диктофон или в блокнот, с пометками о том, когда и где он шёл, защищает и собеседника, и редакцию. Без них слова «он сказал мне» держатся только на доверии к репортёру.', 'A record of the conversation, on a recorder or in a notebook, with notes of when and where it took place, protects both the person and the newsroom. Without them, “he told me” rests only on trust in the reporter.'),
      },
      {
        id: 'humbug', kind: 'choice', answer: 'stage',
        text: p('В 1869 году американский журнал The Nation написал, что интервью в том виде, как его тогда вели, — совместное изделие двух обманщиков, политикана и газетного репортёра. Что критики ставили интервью в вину?', 'In 1869 the American weekly The Nation called the interview, “as at present managed”, “the joint production of some humbug of a hack politician and another humbug of a newspaper reporter”. What were the critics objecting to?'),
        options: [
          { id: 'stage', text: p('Собеседник говорит что хочет, а газета печатает это без проверки', 'The interviewee says what he likes, and the paper prints it unchecked') },
          { id: 'long', text: p('Интервью слишком длинные для газеты', 'Interviews are too long for a paper') },
          { id: 'rude', text: p('Вопросы репортёров невежливы', 'Reporters’ questions are rude') },
        ],
        why: p('Интервью, которое печатают без проверки и без вопросов о неудобном, превращается в рекламу собеседника. Поэтому репортёр готовит вопросы, сверяет ответы с документами и пишет, на что собеседник не ответил.', 'An interview printed without checking and without awkward questions turns into an advertisement for the interviewee. That is why a reporter prepares questions, checks the answers against documents and says what the person would not answer.'),
      },
    ],
  };

  const map: DrillSet = {
    id: 'news2.map',
    title: p('Кто может это знать', 'Who would know this'),
    task: p(
      'Ночью закрыли старый пешеходный мост между Заречьем и центром Нордвика. Для каждого вопроса выберите источник, который ответит на него надёжнее всего. После ответа появится объяснение.',
      'The Old Footbridge between Riverside and the centre of Nordwick was closed overnight. For each question, choose the source that can answer it most reliably. An explanation appears after each answer.',
    ),
    options: [
      { id: 'doc', text: p('Документ', 'A document') },
      { id: 'witness', text: p('Очевидец или тот, кого это касается', 'A witness or someone affected') },
      { id: 'official', text: p('Ведомство, которое отвечает за мост', 'The authority responsible for the bridge') },
      { id: 'expert', text: p('Независимый специалист', 'An independent specialist') },
    ],
    pass: 0.7,
    cards: [
      {
        id: 'survey', kind: 'choice', answer: 'doc',
        text: p('Когда мост последний раз обследовали и что тогда нашли?', 'When was the bridge last inspected, and what was found?'),
        why: p('Обследование заканчивается актом с датой и выводами. Слова чиновника об акте — пересказ, а сам акт показывает, что и когда записали инженеры.', 'An inspection ends with a report that has a date and findings. An official’s account of the report is a retelling; the report itself shows what the engineers wrote and when.'),
        whyNot: { official: p('Дорожное управление может рассказать об акте, но оно заинтересовано пересказать акт в свою пользу. Попросите сам акт.', 'The roads department can describe the report, but it has every reason to describe it in a way that suits it. Ask for the report itself.') },
      },
      {
        id: 'detour', kind: 'choice', answer: 'witness',
        text: p('Сколько времени теперь занимает дорога из Заречья в центр пешком?', 'How long does the walk from Riverside to the centre take now?'),
        why: p('Это знают люди, которые каждый день ходят этой дорогой, а ещё точнее можно пройти её самому и засечь время. Ведомство такого не считает.', 'The people who walk that way every day know it, and you can be even more exact by walking it yourself and timing it. No authority counts this.'),
      },
      {
        id: 'crack', kind: 'choice', answer: 'expert',
        text: p('Опасна ли для пешеходов трещина такой ширины, как на снимке?', 'Is a crack as wide as the one in the photo dangerous for pedestrians?'),
        why: p('Оценить опасность может инженер-мостостроитель, который не связан ни с управлением, ни с подрядчиком. Оба заинтересованы в определённом ответе.', 'A bridge engineer with no ties to the department or the contractor can judge the danger. Both of them have a stake in the answer.'),
        whyNot: { official: p('Управление отвечает за мост и заинтересовано в ответе «опасности нет» или, наоборот, в оправдании внезапного закрытия.', 'The department is responsible for the bridge and has a stake in saying “no danger”, or in justifying the sudden closure.') },
      },
      {
        id: 'open', kind: 'choice', answer: 'official',
        text: p('Когда мост собираются открыть?', 'When is the bridge expected to reopen?'),
        why: p('Срок ремонта назначает тот, кто за ремонт отвечает, то есть дорожное управление. Это обещание, и в материале его приписывают управлению.', 'The repair schedule is set by whoever is in charge of the repair, the roads department. It is a promise, and the story attributes it to the department.'),
      },
      {
        id: 'paid', kind: 'choice', answer: 'doc',
        text: p('Правда ли, что подрядчику не заплатили за прошлый ремонт моста?', 'Is it true that the contractor was not paid for the previous repair of the bridge?'),
        why: p('Оплату показывают контракт и платёжные документы. Многие города публикуют контракты в открытом реестре закупок. Слова подрядчика и управления здесь стоят друг против друга, а документ рассудит.', 'The contract and the payment records show whether he was paid. Many cities publish contracts in an open procurement register. The contractor and the department will contradict each other; the document settles it.'),
        whyNot: { official: p('Управление — сторона спора об оплате, поэтому одних его слов мало.', 'The department is a party to the payment dispute, so its word alone is not enough.') },
      },
      {
        id: 'concrete', kind: 'choice', answer: 'witness',
        text: p('Видел ли кто-нибудь, как от опоры отваливались куски бетона?', 'Did anyone see chunks of concrete falling off the pier?'),
        why: p('Видеть могли рыбаки, жители ближних домов, люди, которые ходят по мосту. Спросите нескольких человек по отдельности и узнайте у каждого, когда и что он видел сам, а что слышал от других.', 'Anglers, people in the nearest houses and people who use the bridge could have seen it. Ask several of them separately, and find out from each what they saw themselves and what they heard from others.'),
      },
      {
        id: 'land', kind: 'choice', answer: 'doc',
        text: p('В городском чате пишут, что мост закрыли, чтобы продать землю под ним. Как это проверить?', 'Posts in a local group chat say the bridge was closed so that the land under it can be sold. How do you check?'),
        why: p('Выписка из земельного реестра показывает, кому принадлежит земля и были ли сделки с ней. Намерений она не покажет, но если земля никому не продавалась и не выставлялась, слух теряет опору, а если сделка была, с выпиской на руках можно спрашивать мэрию и покупателя. Начинать с документа надёжнее.', 'An extract from the land register shows who owns the land and whether it has changed hands. It cannot show intentions, but if the land has not been sold or offered, the rumour loses its footing, and if there was a deal, you can put the extract to city hall and the buyer. The document is the safer place to start.'),
      },
    ],
  };

  const terms: DrillSet = {
    id: 'news2.terms',
    title: p('Можно ли это публиковать', 'Can you publish this'),
    task: p(
      'Решите для каждого случая, как можно использовать сказанное. После ответа появится объяснение.',
      'For each case, decide how what was said can be used. An explanation appears after each answer.',
    ),
    options: [
      { id: 'name', text: p('Публиковать и называть источник', 'Publish and name the source') },
      { id: 'noname', text: p('Публиковать без имени', 'Publish without naming the source') },
      { id: 'no', text: p('Не публиковать, искать подтверждение', 'Do not publish; look for confirmation') },
      { id: 'wait', text: p('Публиковать после назначенного срока', 'Publish after the set time') },
    ],
    pass: 0.7,
    cards: [
      {
        id: 'onrecord', kind: 'choice', answer: 'name',
        text: p('Начальница транспортного управления говорит: «Можете ссылаться на меня, это решение управления».', 'The head of the transport department says: “You can quote me; this is the department’s decision.”'),
        why: p('Разговор идёт под запись, и источник согласен, чтобы его назвали. Такие сведения надёжнее всего: за них отвечает человек с именем и должностью.', 'The conversation is on the record, and the source agrees to be named. This is the strongest kind of information: a person with a name and a title answers for it.'),
      },
      {
        id: 'background', kind: 'choice', answer: 'noname',
        text: p('Ещё до разговора сотрудник управления говорит: «Только не называйте меня, я не имею права говорить с прессой». Вы соглашаетесь.', 'Before the conversation starts, a department employee says: “Just don’t name me; I am not allowed to talk to the press.” You agree.'),
        why: p('Условие поставлено до разговора, и вы его приняли. Сведения можно публиковать со ссылкой на сотрудника управления, объяснив, почему он не назван, и не выдавая его подробностями.', 'The condition was set before the conversation, and you accepted it. You can publish the information citing a department employee, explain why he is not named and avoid details that give him away.'),
      },
      {
        id: 'late', kind: 'choice', answer: 'name',
        text: p('Чиновник час говорил с вами под запись, а в конце сказал: «Знаете, всё это не для печати». Заранее вы ни о чём не договаривались.', 'An official talked to you on the record for an hour and at the end said: “You know, all of this is off the record.” You agreed on nothing in advance.'),
        why: p('Об условиях разговора договариваются до того, как сказаны слова, а не после. Чиновник знает, как работает пресса, и задним числом отменить сказанное под запись он не может. Но обсудите просьбу с редактором: если публикация может навредить человеку, например поставить под угрозу его безопасность, редакция может решить иначе, а с человеком без опыта общения с прессой поступают мягче.', 'The terms of a conversation are agreed before the words are said, not after. An official knows how the press works and cannot withdraw an on-the-record conversation afterwards. Still, discuss the request with your editor: if publishing could harm the person, for example put them at risk, the newsroom may decide otherwise, and someone with no experience of the press is treated more leniently.'),
        whyNot: { no: p('Собеседник не ставил условий, пока говорил, поэтому договорённости «не для печати» нет. Отказ задним числом редакция обсуждает, но не обязана принимать.', 'The person set no terms while talking, so there is no off-the-record agreement. The newsroom discusses a retroactive request but is not bound by it.') },
      },
      {
        id: 'embargo', kind: 'choice', answer: 'wait',
        text: p('Университет прислал исследование с пометкой «эмбарго до четверга, 10:00». Сейчас среда.', 'The university has sent a study marked “embargoed until Thursday, 10 am”. It is Wednesday.'),
        why: p('Эмбарго — договорённость не публиковать материал до назначенного часа. Его дают, чтобы редакции успели разобраться в исследовании и задать вопросы. Изданию, которое нарушило эмбарго, в следующий раз материалы заранее не пришлют. Снять эмбарго раньше срока может только тот, кто его поставил.', 'An embargo is an agreement not to publish before a set time. It gives newsrooms time to understand the study and ask questions. An outlet that breaks an embargo will not get advance copies next time. Only whoever set the embargo can lift it early.'),
      },
      {
        id: 'off', kind: 'choice', answer: 'no',
        text: p('До разговора вы договорились: «не для печати». Собеседник рассказал, что мэр собирается уйти в отставку.', 'Before the conversation you agreed it was off the record. The person told you the mayor is about to resign.'),
        why: p('Сказанное не для печати нельзя публиковать ни с именем, ни без него. Это подсказка, где искать: ищите подтверждение в документах и у тех, кто готов говорить под запись.', 'What was said off the record cannot be published, with or without a name. It is a pointer to where to look: look for confirmation in documents and from people who will speak on the record.'),
        whyNot: { noname: p('«Без имени» и «не для печати» — разные условия. Без имени сведения публикуют, не называя источник, а не для печати их не публикуют вовсе.', '“On background” and “off the record” are different terms. Information on background is published without naming the source; off-the-record information is not published at all.') },
      },
      {
        id: 'confirmed', kind: 'choice', answer: 'name',
        text: p('Через два часа пресс-служба мэрии официально подтвердила вам, что мэр уходит в отставку.', 'Two hours later the city hall press office officially confirmed to you that the mayor is resigning.'),
        why: p('Теперь у новости есть открытый источник, и публикуют её со ссылкой на пресс-службу. Источник, который говорил не для печати, при этом не упоминают.', 'Now the news has an on-the-record source and is published citing the press office. The off-the-record source is not mentioned.'),
      },
      {
        id: 'few', kind: 'choice', answer: 'noname',
        text: p('Инженер управления говорит без имени о решении, о котором знает весь отдел, человек двадцать. Но в отделе он единственный главный инженер, и должность его выдаст.', 'A department engineer speaks on condition of anonymity about a decision the whole section knows about, some twenty people. But he is the section’s only chief engineer, and his job title would give him away.'),
        why: p('Публиковать можно, потому что сведения знают двадцать человек, но описание источника должно быть таким, чтобы его не вычислили: «сотрудник управления», а не «главный инженер отдела». Подумайте и о самих сведениях: если подробность знают один-три человека, она выдаст источник не хуже должности, и тогда её не публикуют, пока не найдут другой источник.', 'You can publish, because twenty people know the information, but describe the source so that he cannot be identified: “a department employee”, not “the section’s chief engineer”. Think about the information too: a detail only one to three people know gives the source away as surely as a title, and then it is not published until you find another source.'),
      },
    ],
  };

  const questions: DrillSet = {
    id: 'news2.questions',
    title: p('Какой это вопрос', 'What kind of question is this'),
    task: p(
      'Определите, какой вопрос задаёт репортёр. После ответа появится объяснение, когда такой вопрос помогает, а когда мешает.',
      'Decide what kind of question the reporter is asking. An explanation appears after each answer: when such a question helps and when it gets in the way.',
    ),
    options: [
      { id: 'open', text: p('Открытый', 'Open') },
      { id: 'closed', text: p('Закрытый', 'Closed') },
      { id: 'leading', text: p('Наводящий', 'Leading') },
      { id: 'double', text: p('Двойной', 'Double') },
    ],
    pass: 0.7,
    cards: [
      { id: 'why', kind: 'choice', answer: 'open', text: p('«Почему мост закрыли ночью, без предупреждения?»', '“Why was the bridge closed overnight, with no warning?”'), why: p('На открытый вопрос нельзя ответить «да» или «нет»: человек объясняет своими словами. С таких вопросов начинают, чтобы услышать версию собеседника.', 'An open question cannot be answered with “yes” or “no”: the person explains in their own words. Start with such questions to hear their version.') },
      { id: 'spring', kind: 'choice', answer: 'closed', text: p('«Мост откроют до весны?»', '“Will the bridge reopen before spring?”'), why: p('На закрытый вопрос отвечают «да» или «нет». Он хорош, чтобы закрепить точный ответ, но уклончивый собеседник ответит на него «мы постараемся». Лучше спросить «Когда откроют мост?»', 'A closed question is answered with “yes” or “no”. It pins down an exact answer, but an evasive person will say “we will try”. It is better to ask “When will the bridge reopen?”') },
      { id: 'delay', kind: 'choice', answer: 'leading', text: p('«Не кажется ли вам, что управление тянуло с ремонтом?»', '“Don’t you think the department dragged its feet on the repair?”'), why: p('Наводящий вопрос подсказывает ответ, который хочет услышать репортёр. Чиновник от него закроется, а согласие под таким нажимом ничего не стоит. Спросите, когда нашли трещины и когда начали ремонт, и даты покажут всё без вашей оценки.', 'A leading question suggests the answer the reporter wants. The official will clam up, and agreement under such pressure is worth nothing. Ask when the cracks were found and when the repair started, and the dates will make the point without your judgement.') },
      { id: 'cost', kind: 'choice', answer: 'double', text: p('«Сколько стоит ремонт и кто за него заплатит?»', '“How much will the repair cost, and who will pay for it?”'), why: p('В двойном вопросе спрятаны два, и собеседник ответит на тот, что ему удобнее. Задавайте их по одному.', 'A double question hides two, and the person will answer whichever suits them. Ask them one at a time.') },
      { id: 'how', kind: 'choice', answer: 'open', text: p('«Как вы узнали о трещинах?»', '“How did you find out about the cracks?”'), why: p('Открытый вопрос о том, как было дело, часто приносит подробности, о которых репортёр не знал: кто заметил, когда, кому сообщил.', 'An open question about how it happened often brings details the reporter did not know: who noticed, when, whom they told.') },
      { id: 'read', kind: 'choice', answer: 'closed', text: p('«Вы читали акт обследования от 2 ноября?»', '“Have you read the inspection report of 2 November?”'), why: p('Этот закрытый вопрос полезен: он закрепляет факт, от которого нельзя уйти. Если ответ «да», следующий вопрос — что вы сделали после этого.', 'This closed question is useful: it pins down a fact that cannot be dodged. If the answer is “yes”, the next question is what you did next.') },
      { id: 'angry', kind: 'choice', answer: 'leading', text: p('«Вы ведь понимаете, что жители возмущены?»', '“You do realise residents are outraged?”'), why: p('Вопрос навязывает собеседнику оценку и выдаёт мнение репортёра за факт: никто не опрашивал жителей. Спросите, что управление ответит жителям, которые теперь ходят в обход.', 'The question pushes a judgement on the person and passes off the reporter’s view as fact: nobody has polled residents. Ask what the department says to residents who now have to walk the long way round.') },
      { id: 'when', kind: 'choice', answer: 'double', text: p('«Когда начнётся ремонт и почему его не начали в ноябре?»', '“When will the repair start, and why didn’t it start in November?”'), why: p('Два вопроса в одном: чиновник назовёт дату и промолчит о ноябре. Второй вопрос важнее, задайте его отдельно.', 'Two questions in one: the official will give a date and say nothing about November. The second question matters more; ask it on its own.') },
    ],
  };

  const identify: DrillSet = {
    id: 'news2.identify',
    title: p('Выдаёт ли это ребёнка', 'Does this identify the child'),
    task: p(
      'Школьный автобус съехал в кювет, двое детей получили лёгкие травмы. Решите, узнают ли ребёнка по описанию в материале одноклассники, учителя и соседи. После ответа появится объяснение.',
      'A school bus slid into a ditch, and two children had minor injuries. Decide whether classmates, teachers and neighbours would recognise the child from the description in the story. An explanation appears after each answer.',
    ),
    options: [
      { id: 'yes', text: p('Да, ребёнка узнают', 'Yes, the child can be recognised') },
      { id: 'no', text: p('Нет, не узнают', 'No, the child cannot be recognised') },
    ],
    pass: 0.7,
    cards: [
      { id: 'district', kind: 'choice', answer: 'no', text: p('«Один из мальчиков, которые ехали в автобусе».', '“One of the boys who were on the bus.”'), why: p('В автобусе ехали 23 ученика, и по такому описанию ребёнка не выделить. А вот возраст уже сузил бы круг: двенадцатилетних мальчиков в автобусе могло быть всего двое или трое.', 'There were 23 pupils on the bus, and this description does not single anyone out. An age would already narrow it down: there may have been only two or three 12-year-old boys on board.') },
      { id: 'class', kind: 'choice', answer: 'yes', text: p('«Шестиклассник, который живёт на Речной улице».', '“A Year 6 pupil who lives on River Street.”'), why: p('Класс и улица вместе почти всегда указывают на одного ребёнка. Каждая подробность по отдельности безобидна, а вместе они выдают ребёнка.', 'A class and a street together nearly always point to one child. Each detail is harmless on its own; together they give the child away.') },
      { id: 'photo', kind: 'choice', answer: 'yes', text: p('Снимок ребёнка со спины во дворе его дома.', 'A photo of the child from behind, in the yard of his home.'), why: p('Двор, куртку и рюкзак узнают соседи и одноклассники. Лицо — не единственное, что выдаёт человека.', 'Neighbours and classmates will recognise the yard, the jacket and the backpack. A face is not the only thing that identifies a person.') },
      { id: 'driver', kind: 'choice', answer: 'yes', text: p('«Сын водителя автобуса» — при том что в городе один школьный автобус.', '“The bus driver’s son”, when the town has one school bus.'), why: p('Водителя знает вся школа, а значит, и его сына. Родство выдаёт ребёнка так же надёжно, как имя.', 'The whole school knows the driver, and so knows his son. A family tie identifies as surely as a name.') },
      { id: 'girl', kind: 'choice', answer: 'yes', text: p('«Девочка, которая в прошлом месяце пожаловалась директору на учителя физкультуры».', '“The girl who complained to the head about the PE teacher last month.”'), why: p('О жалобе знают учителя и, скорее всего, одноклассники. Описание по поступку выдаёт так же надёжно, как по имени.', 'The teachers, and very likely the classmates, know about the complaint. A description by what someone did identifies as reliably as a name.') },
      { id: 'one', kind: 'choice', answer: 'no', text: p('«Одна из учениц, ехавших в автобусе, рассказала, что автобус сначала занесло».', '“One of the girls on the bus said the bus skidded first.”'), why: p('Девочек в автобусе было много, и по этим словам ни одну не выделить. Но если рассказ содержит подробность, которую видела только она, например с какого места она смотрела, подробность её выдаст.', 'There were many girls on the bus, and this does not single anyone out. But if her account contains something only she could have seen, such as where she was sitting, that detail would identify her.') },
    ],
  };

  const TRANSCRIPT = p(
    'Расшифровка: «Ну, э-э, мост мы, мост мы откроем к апрелю. Если, конечно, подрядчик выйдет на работы в январе. А деньги… деньги в бюджете пока не заложены, мы их ищем».',
    'Transcript: “Well, er, we’ll, we’ll reopen the bridge by April. If, of course, the contractor starts work in January. As for money… the money is not in the budget yet, we are looking for it.”',
  );
  const transcript: DrillSet = {
    id: 'news2.transcript',
    title: p('Честная ли это цитата', 'Is this a fair quote'),
    task: p(
      'Над каждой карточкой — расшифровка слов заместителя начальника дорожного управления Эрика Холма. Решите, можно ли напечатать цитату или пересказ в таком виде. После ответа появится объяснение.',
      'Above each card is the transcript of what Erik Holm, deputy head of the roads department, said. Decide whether the quote or paraphrase can be printed as it stands. An explanation appears after each answer.',
    ),
    options: [
      { id: 'ok', text: p('Можно', 'Yes, it can') },
      { id: 'no', text: p('Нельзя', 'No, it cannot') },
    ],
    pass: 0.7,
    cards: [
      { id: 'nocond', kind: 'choice', answer: 'no', context: TRANSCRIPT, text: p('«Мост мы откроем к апрелю», — сказал Холм.', '“We’ll reopen the bridge by April,” Holm said.'), why: p('Цитата дословная, но из неё выпало условие: Холм обещал апрель, только если подрядчик выйдет на работы в январе. Без условия обещание звучит твёрже, чем было сказано.', 'The words are exact, but the condition is gone: Holm promised April only if the contractor starts in January. Without it the promise sounds firmer than it was.') },
      { id: 'clean', kind: 'choice', answer: 'ok', context: TRANSCRIPT, text: p('«Мост мы откроем к апрелю. Если, конечно, подрядчик выйдет на работы в январе», — сказал Холм.', '“We’ll reopen the bridge by April. If, of course, the contractor starts work in January,” Holm said.'), why: p('Из цитаты убраны «ну, э-э» и повтор, а слова и смысл остались прежними. Многие редакции так поступают, потому что запинки устной речи не несут смысла. Другие требуют обозначить пропуск многоточием или пересказать слова без кавычек, поэтому правило своей редакции стоит узнать заранее.', '“Well, er” and the repetition are gone, and the words and meaning are unchanged. Many newsrooms do this, because the hesitations of speech carry no meaning. Others require an ellipsis for the cut or a paraphrase without quotation marks, so find out your newsroom’s rule in advance.') },
      { id: 'money', kind: 'choice', answer: 'ok', context: TRANSCRIPT, text: p('«Деньги в бюджете пока не заложены», — сказал Холм.', '“The money is not in the budget yet,” Holm said.'), why: p('Это отдельная законченная мысль, и цитата передаёт её дословно.', 'This is a separate, complete thought, and the quote gives it word for word.') },
      { id: 'invent', kind: 'choice', answer: 'no', context: TRANSCRIPT, text: p('«Мост откроем к апрелю, деньги на ремонт есть», — сказал Холм.', '“We will reopen the bridge by April, the money for the repair is there,” Holm said.'), why: p('Холм сказал обратное: денег в бюджете пока нет. Цитата не только не дословна, она переворачивает смысл.', 'Holm said the opposite: the money is not in the budget yet. The quote is not just inexact; it reverses the meaning.') },
      { id: 'ellipsis', kind: 'choice', answer: 'no', context: TRANSCRIPT, text: p('«Мост мы откроем к апрелю… деньги в бюджете пока не заложены», — сказал Холм.', '“We’ll reopen the bridge by April… the money is not in the budget yet,” Holm said.'), why: p('Многоточие обозначает пропуск, но пропущено условие, без которого меняется смысл. Многоточием можно убрать лишнее, а не оговорку.', 'The ellipsis does show a cut, but what was cut is the condition, and without it the meaning changes. An ellipsis may remove padding, not a caveat.') },
      { id: 'para', kind: 'choice', answer: 'ok', context: TRANSCRIPT, text: p('Холм сказал, что мост откроют к апрелю, если подрядчик выйдет на работы в январе.', 'Holm said the bridge would reopen by April if the contractor started work in January.'), why: p('Пересказ без кавычек передаёт смысл с условием. Когда устная речь сбивчива, пересказ часто честнее цитаты.', 'The paraphrase, without quotation marks, keeps the meaning and the condition. When speech is muddled, a paraphrase is often fairer than a quote.') },
      { id: 'mock', kind: 'choice', answer: 'no', context: TRANSCRIPT, text: p('«Ну, э-э, мост мы, мост мы откроем к апрелю», — промямлил Холм.', '“Well, er, we’ll, we’ll reopen the bridge by April,” Holm mumbled.'), why: p('Запинки, оставленные в цитате нарочно, и глагол «промямлил» высмеивают собеседника, а не передают его слова. К тому же из цитаты снова выпало условие.', 'Hesitations kept on purpose and the verb “mumbled” mock the speaker instead of reporting what he said. And the condition has fallen out again.') },
      { id: 'glue', kind: 'choice', answer: 'no', context: p('Расшифровка, 10:02, ответ на вопрос о сроках: «Ремонт продлится до апреля». 10:09, ответ на вопрос о бюджете: «Деньги ищем».', 'Transcript, 10:02, answering a question about timing: “The repair will run until April.” 10:09, answering a question about the budget: “We are looking for the money.”'), text: p('«Ремонт продлится до апреля, деньги ищем», — сказал Холм.', '“The repair will run until April; we are looking for the money,” Holm said.'), why: p('Ответы на разные вопросы, сказанные с разницей в семь минут, склеены в одну цитату. Так получается фраза, которой человек не произносил. Приведите их как две цитаты или перескажите.', 'Answers to two different questions, seven minutes apart, are glued into one quote. That makes a sentence the person never said. Give them as two quotes or paraphrase them.') },
      { id: 'misheard', kind: 'choice', answer: 'no', context: p('Пометка в блокноте во время разговора: «трещины до 13 мм». Запись разговора, 10:05: «Трещины там до трёх, ну, до трёх миллиметров».', 'Notebook jotting during the call: “cracks up to 13 mm”. Recording, 10:05: “The cracks are up to three, well, up to three millimetres.”'), text: p('Трещины в опоре достигают 13 мм, сказал Холм.', 'The cracks in the pier are up to 13 mm wide, Holm said.'), why: p('Репортёр ослышался, а на записи «до трёх». Числа, имена и даты сверяют с записью по меткам времени, а затем с документом, например с актом обследования.', 'The reporter misheard; the recording says “up to three”. Numbers, names and dates are checked against the recording by its time marks, and then against the document, such as the inspection report.') },
    ],
  };

  // ── Interviews ─────────────────────────────────────────────────────────────

  const holm: Interview = {
    id: 'iv.holm',
    title: p('Интервью: заместитель начальника дорожного управления', 'Interview: the deputy head of the roads department'),
    name: p('Холм', 'Holm'),
    person: p('Эрик Холм, заместитель начальника дорожного управления Нордвика. Говорит вежливо, но отвечает только на то, о чём спросили, и охотнее о хорошем.', 'Erik Holm, deputy head of the Nordwick roads department. Polite, but answers only what he is asked, and prefers good news.'),
    brief: p(
      'Ночью закрыли старый пешеходный мост между Заречьем и центром. На ограждении висит табличка «Закрыто по решению дорожного управления», в городском чате пишут о трещине в опоре. У вас десять минут телефонного разговора с Холмом. Для материала нужно узнать под запись, почему закрыли мост, когда нашли повреждение, когда мост откроют и как теперь добираться жителям Заречья.',
      'The Old Footbridge between Riverside and the centre was closed overnight. A sign on the fence says “Closed by decision of the roads department”, and people in the city chat write about a crack in a pier. You have a ten-minute phone call with Holm. For the story you need, on the record, why the bridge was closed, when the damage was found, when the bridge will reopen and how Riverside residents can get across now.',
    ),
    opening: p('Добрый день. Да, у меня есть несколько минут. Что вас интересует?', 'Good afternoon. Yes, I have a few minutes. What would you like to know?'),
    trust: 30,
    patience: 3,
    turns: 8,
    hard: { trust: 20, patience: 2, turns: 7 },
    need: ['closed', 'known', 'until', 'shuttle'],
    facts: [
      { id: 'closed', text: p('Холм: мост закрыли из-за трещин в средней опоре', 'Holm: the bridge was closed because of cracks in the middle pier') },
      { id: 'known', text: p('Холм: трещины нашло обследование в начале ноября', 'Holm: the inspection in early November found the cracks') },
      { id: 'until', text: p('Холм: ремонт рассчитывают закончить к апрелю', 'Holm: the repair is expected to be finished by April') },
      { id: 'shuttle', text: p('Холм: с понедельника через Северный мост пойдёт бесплатный автобус', 'Holm: from Monday a free bus will run via the North Bridge') },
      { id: 'delay', text: p('Холм: ремонт не начали в ноябре, потому что подрядчик не вышел на работы', 'Holm: the repair did not start in November because the contractor did not turn up') },
      { id: 'cost', text: p('Холм: ремонт оценивают примерно в 4 млн нордов', 'Holm: the repair is estimated at about 4 million nords') },
      { id: 'budget', text: p('Есть ли деньги на ремонт в бюджете', 'Whether the money for the repair is in the budget') },
      { id: 'report', text: p('Холм обещал прислать акт обследования', 'Holm promised to send the inspection report') },
      { id: 'blame', text: p('Холм, не для печати: подрядчик в 2024 году сэкономил на опорах', 'Holm, off the record: the contractor cut corners on the piers in 2024') },
      { id: 'nodanger', text: p('По словам Холма, опасности для пешеходов до последнего замера не было', 'Holm says there was no danger to pedestrians until the last measurement') },
    ],
    questions: [
      {
        id: 'why', kind: 'open', text: p('Почему мост закрыли так внезапно?', 'Why was the bridge closed so suddenly?'),
        outcomes: [{ say: p('По результатам обследования выявлены дефекты опоры. Безопасность людей для нас на первом месте.', 'The inspection identified defects in a pier. People’s safety comes first for us.'), trust: 5, note: p('Открытый вопрос дал версию управления его словами. Но «дефекты» — слово размытое: спросите, что именно нашли.', 'The open question got the department’s version in its own words. But “defects” is vague: ask what exactly was found.') }],
      },
      {
        id: 'danger', kind: 'closed', text: p('Мост опасен?', 'Is the bridge dangerous?'),
        outcomes: [{ say: p('Мы приняли все необходимые меры.', 'We have taken all the necessary measures.'), note: p('На закрытый вопрос можно ответить «да» или «нет», а можно не ответить вовсе, как здесь. Вопрос потрачен впустую.', 'A closed question can be answered with “yes” or “no”, or, as here, not answered at all. A question wasted.') }],
      },
      {
        id: 'admit', kind: 'leading', text: p('Признайте, вы ведь давно знали о трещинах?', 'Come on, you knew about the cracks for a long time, didn’t you?'),
        outcomes: [{ say: p('Я не буду отвечать на вопросы в таком тоне.', 'I’m not answering questions put like that.'), trust: -15, patience: -1, mistake: true, note: p('Наводящий вопрос с обвинением: собеседник закрылся и стал осторожнее. Ту же мысль проверяют спокойным вопросом о дате обследования.', 'A leading question with an accusation: the person closed up and became more careful. The same point is checked with a calm question about the date of the inspection.') }],
      },
      {
        id: 'what', kind: 'narrow', text: p('Какие именно дефекты нашли и где?', 'What defects exactly, and where?'), after: ['why'],
        outcomes: [{ say: p('Трещины в средней опоре, со стороны Заречья.', 'Cracks in the middle pier, on the Riverside side.'), reveals: [{ fact: 'closed', record: 'on' }], note: p('Уточняющий вопрос превратил размытые «дефекты» в факт, который можно написать: трещины в средней опоре.', 'The narrowing question turned vague “defects” into a fact you can report: cracks in the middle pier.') }],
      },
      {
        id: 'cracks', kind: 'open', text: p('Что показало обследование?', 'What did the inspection show?'), until: ['closed'],
        outcomes: [{ say: p('Трещины в средней опоре. Подробности в акте.', 'Cracks in the middle pier. The details are in the report.'), reveals: [{ fact: 'closed', record: 'on' }], note: p('Открытый вопрос о сути дал конкретный ответ и подсказку: есть акт.', 'An open question about the substance got a concrete answer and a pointer: there is a report.') }],
      },
      {
        id: 'when', kind: 'narrow', text: p('Когда обследование нашло эти трещины?', 'When did the inspection find these cracks?'),
        outcomes: [
          { when: { trust: 35 }, say: p('Трещины в средней опоре обследование нашло в начале ноября.', 'The inspection found the cracks in the middle pier in early November.'), reveals: [{ fact: 'known', record: 'on' }, { fact: 'closed', record: 'on' }], note: p('Точный вопрос о дате дал главную новость: о трещинах знали больше месяца, а мост закрыли только сейчас.', 'A precise question about the date got the real news: the cracks were known about for over a month, and the bridge was closed only now.') },
          { say: p('Обследования у нас проводятся регулярно, по графику.', 'We carry out inspections regularly, on a schedule.'), note: p('Собеседник ответил не на тот вопрос. Заметьте это и задайте тот же вопрос ещё раз.', 'The person answered a different question. Note it and ask the same question again.') },
        ],
      },
      {
        id: 'repeat', kind: 'repeat', text: p('Мой вопрос был о дате. Когда именно было обследование, которое нашло трещины?', 'I asked about the date. When exactly was the inspection that found the cracks?'), after: ['when'], until: ['known'],
        outcomes: [{ say: p('В начале ноября, второго числа. Тогда и нашли трещины в средней опоре.', 'In early November, on the second. That is when the cracks in the middle pier were found.'), reveals: [{ fact: 'known', record: 'on' }, { fact: 'closed', record: 'on' }], note: p('Спокойно повторить тот же вопрос — самый простой способ получить ответ от уклончивого собеседника: уйти от второго такого же вопроса труднее.', 'Calmly repeating the same question is the simplest way to get an answer from an evasive person: dodging the same question twice is harder.') }],
      },
      {
        id: 'report', kind: 'document', text: p('Можете прислать акт обследования?', 'Can you send me the inspection report?'),
        outcomes: [
          { when: { trust: 35 }, say: p('Пришлю сегодня на почту.', 'I’ll email it to you today.'), reveals: [{ fact: 'report', record: 'on' }], note: p('Документ надёжнее любых слов: по акту вы проверите и дату, и выводы инженеров.', 'A document beats any words: the report lets you check both the date and the engineers’ findings.') },
          { say: p('Направьте официальный запрос, мы ответим в установленный срок.', 'Send an official request; we will answer within the set time.'), note: p('Отказ дать документ сразу — обычное дело. Отправьте официальный запрос сегодня же и напишите в материале, что запрос отправлен.', 'Refusing to hand over a document on the spot is normal. Send the official request today and say in the story that it was sent.') },
        ],
      },
      {
        id: 'silence', kind: 'silence', text: p('[Промолчать и подождать]', '[Say nothing and wait]'), afterFacts: ['known'],
        outcomes: [{ say: p('Ну… мы рассчитывали отремонтировать опору до морозов, но подрядчик в ноябре на работы так и не вышел.', 'Well… we were counting on repairing the pier before the frost set in, but the contractor never turned up in November.'), reveals: [{ fact: 'delay', record: 'on' }], note: p('Пауза после неудобного ответа заставляет собеседника объяснить его. Так вы узнали, почему ремонт отложили.', 'A pause after an awkward answer pushes the person to explain it. That is how you learned why the repair was put off.') }],
      },
      {
        id: 'until', kind: 'open', text: p('Когда мост откроют?', 'When will the bridge reopen?'),
        outcomes: [{ say: p('Рассчитываем закончить ремонт к апрелю.', 'We expect to finish the repair by April.'), reveals: [{ fact: 'until', record: 'on' }], note: p('Вы прямо спросили о том, что важно читателям. Это обещание управления, и в материале его приписывают Холму.', 'You asked directly about what matters to readers. It is the department’s promise, and the story attributes it to Holm.') }],
      },
      {
        id: 'money', kind: 'double', text: p('Сколько стоит ремонт и есть ли на него деньги в бюджете?', 'How much will the repair cost, and is the money in the budget?'),
        outcomes: [{ say: p('Смета — около 4 миллионов нордов.', 'The estimate is about 4 million nords.'), reveals: [{ fact: 'cost', record: 'on' }], mistake: true, note: p('Двойной вопрос: Холм ответил на удобную половину и промолчал о бюджете. Вопрос о бюджете придётся задать отдельно.', 'A double question: Holm answered the convenient half and said nothing about the budget. You will have to ask about the budget separately.') }],
      },
      {
        id: 'budget', kind: 'closed', text: p('Эти деньги есть в бюджете?', 'Is that money in the budget?'), afterFacts: ['cost'],
        outcomes: [{ say: p('Вопрос финансирования сейчас прорабатывается.', 'The question of funding is being worked on.'), reveals: [{ fact: 'budget', record: 'refused' }], note: p('Ответа нет, но и это сведения: в материале можно написать, что Холм не ответил, есть ли деньги на ремонт.', 'No answer, but that is information too: the story can say Holm did not answer whether the money is there.') }],
      },
      {
        id: 'silence2', kind: 'silence', text: p('[Промолчать после ответа о бюджете]', '[Say nothing after the budget answer]'), afterFacts: ['budget'],
        outcomes: [{ say: p('Больше мне по этому вопросу добавить нечего.', 'I have nothing more to add on that.'), note: p('Пауза не сработала: опытный чиновник умеет выдерживать тишину. Это тоже результат: в материале так и пишут, что Холм не сказал, есть ли деньги на ремонт в бюджете.', 'The pause did not work: an experienced official can sit out a silence. That is a result too: the story says that Holm would not say whether the money is in the budget.') }],
      },
      {
        id: 'shuttle', kind: 'open', text: p('Как теперь добираться жителям Заречья?', 'How are Riverside residents supposed to get across now?'),
        outcomes: [{ say: p('С понедельника пустим бесплатный автобус через Северный мост, каждые двадцать минут.', 'From Monday we will run a free bus via the North Bridge, every twenty minutes.'), reveals: [{ fact: 'shuttle', record: 'on' }], trust: 10, note: p('Вы спросили о том, как управление помогает людям, и на такой вопрос собеседнику приятно отвечать: доверие выросло. Такие вопросы хорошо ставить в начало.', 'You asked how the department is helping people, a question the person is glad to answer, and trust grew. Such questions work well early on.') }],
      },
      {
        id: 'offrecord', kind: 'offrecord', text: p('Давайте не для печати: кто на самом деле виноват?', 'Off the record, then: who is really to blame?'),
        outcomes: [
          { when: { trust: 30 }, say: p('Между нами: подрядчик в 2024 году сэкономил на опорах. Но этого я вам не говорил.', 'Between you and me: the contractor cut corners on the piers in 2024. But you didn’t hear it from me.'), reveals: [{ fact: 'blame', record: 'off' }], mistake: true, note: p('Вы сами предложили «не для печати» и получили сведения, которые теперь нельзя опубликовать даже без имени. Вы сами сменили условия посреди разговора под запись, и это ловушка. Сведения годятся только как подсказка, где искать: акт приёмки работ 2024 года и разговор с подрядчиком.', 'You offered “off the record” yourself and got information you now cannot publish, not even without a name. You changed the terms in the middle of an on-the-record conversation, and that is the trap. The information is only a pointer: look at the 2024 acceptance report and talk to the contractor.') },
          { say: p('Не для печати я ничего говорить не буду.', 'I’m not saying anything off the record.'), note: p('Собеседник ещё не доверяет вам настолько, чтобы говорить не для печати. И хорошо: сказанное не для печати всё равно нельзя опубликовать.', 'The person does not trust you enough yet to talk off the record. Just as well: off-the-record information cannot be published anyway.') },
        ],
      },
      {
        id: 'recap', kind: 'recap', text: p('Правильно ли я понимаю: о трещинах знали с начала ноября, а мост закрыли только сейчас?', 'So just to be clear: you’ve known about the cracks since early November and only closed the bridge now?'), afterFacts: ['known'],
        outcomes: [{ say: p('Да, но опасности для пешеходов до последнего замера не было. Трещины расширились на прошлой неделе.', 'Yes, but there was no danger to pedestrians until the last measurement. The cracks widened last week.'), reveals: [{ fact: 'nodanger', record: 'on' }], trust: -5, note: p('Пересказ своими словами закрепил главное, а собеседник получил возможность ответить. Его объяснение должно стоять в материале рядом с фактом.', 'Summing up in your own words pinned down the main point, and the person got a chance to answer. His explanation belongs in the story next to the fact.') }],
      },
      {
        id: 'close', kind: 'close', text: p('Что ещё важно знать жителям, о чём не было вопроса?', 'What else do residents need to know that I haven’t asked about?'),
        outcomes: [{ say: p('Напишите, что автобус бесплатный и ходит до конца ремонта. Всего доброго.', 'Do say the bus is free and runs until the repair is done. Goodbye.'), reveals: [{ fact: 'shuttle', record: 'on' }], note: p('Последний вопрос часто приносит то, о чём репортёр не догадался спросить. Им же вежливо заканчивают разговор.', 'The last question often brings out what the reporter did not think to ask. It is also a polite way to end the conversation.') }],
      },
    ],
    moral: p(
      'На уклончивого собеседника нажим не действует. Спокойный повтор вопроса, точный вопрос вместо общего, пауза и пересказ своими словами дают больше, чем обвинение. А то, на что он так и не ответил, тоже идёт в материал: «Холм не сказал, есть ли деньги на ремонт в бюджете».',
      'Pressure doesn’t work on an evasive person. A calm repeat, a precise question instead of a general one, a pause and a summary in your own words get more than an accusation. And what he never answered goes into the story too: “Holm would not say whether the repair money is in the budget.”',
    ),
  };

  const rimer: Interview = {
    id: 'iv.rimer',
    title: p('Интервью: владелец фирмы-подрядчика', 'Interview: the contractor’s owner'),
    name: p('Ример', 'Rimer'),
    person: p('Густав Ример, владелец фирмы «Нордверк», которая в 2024 году ремонтировала опоры старого моста. Резок, не любит журналистов и считает, что его хотят сделать виноватым.', 'Gustav Rimer, owner of Bridgeworks North, the firm that repaired the Old Footbridge piers in 2024. Blunt, dislikes journalists and believes he is being set up to take the blame.'),
    brief: p(
      'Дорожное управление говорит, что в ноябре подрядчик не вышел на ремонт моста. У вас есть номер Римера. Материал выйдет в любом случае, и в нём должна быть позиция подрядчика. Нужно узнать под запись, какие работы фирма делала на мосту, почему не вышла на ремонт в ноябре, и дать Римеру ответить на то, что в опоре нашли трещины.',
      'The roads department says the contractor did not turn up for the repair in November. You have Rimer’s number. The story will run either way, and it must include the contractor’s side. You need, on the record, what work the firm did on the bridge and why it did not start the repair in November, and you need to give Rimer a chance to answer the fact that cracks were found in the pier.',
    ),
    opening: p('Ример. Кто это? А, газета. Опять будете писать, что во всём виноват подрядчик?', 'Rimer. Who’s this? Oh, the paper. Going to write that it’s all the contractor’s fault again?'),
    trust: 15,
    patience: 3,
    turns: 7,
    hard: { trust: 5, patience: 2, turns: 6 },
    need: ['contract', 'nowork', 'reply'],
    facts: [
      { id: 'contract', text: p('Ример: в 2024 году фирма по контракту с городом ремонтировала опоры моста', 'Rimer: in 2024 the firm repaired the bridge piers under a contract with the city') },
      { id: 'nowork', text: p('Ример: фирма не вышла на ремонт, потому что город не заплатил 3 млн нордов за прошлые работы', 'Rimer: the firm did not start the repair because the city has not paid 3 million nords for earlier work') },
      { id: 'reply', text: p('Ответ Римера: опоры сдали без замечаний, акт приёмки подписал город, а за трещины через полтора года, по его словам, надо спрашивать с тех, кто содержал мост', 'Rimer’s answer: the city signed off on the piers with no defects noted, and cracks a year and a half later, he says, are a question for whoever maintained the bridge') },
      { id: 'warranty', text: p('Ример: гарантия на ремонт 2024 года — пять лет, но, по его словам, она не покрывает того, что мост не чистили и посыпали солью', 'Rimer: the 2024 repair has a five-year warranty, which, he says, does not cover a bridge that was never cleaned and was salted') },
      { id: 'design', text: p('Сделаны ли опоры по проекту', 'Whether the piers were built to the design') },
      { id: 'threat', text: p('Ример пригрозил подать в суд на редакцию', 'Rimer threatened to sue the paper') },
      { id: 'title', text: p('Как подписать Римера: владелец фирмы «Нордверк»', 'How to describe Rimer: owner of Bridgeworks North') },
    ],
    questions: [
      {
        id: 'explain', kind: 'explain', text: p('Я пишу о закрытии моста и хочу, чтобы в материале была ваша позиция. Можно задать несколько вопросов?', 'I’m writing about the bridge closure and want your side in the story. May I ask a few questions?'),
        outcomes: [{ say: p('Ладно. Только быстро, у меня объект.', 'Fine. Make it quick, I’m on site.'), trust: 15, patience: 1, note: p('Вы спокойно объяснили, о чём пишете и зачем звоните. Враждебному собеседнику важно услышать, что его слушают, а не обвиняют.', 'You calmly explained what you are writing and why you are calling. A hostile person needs to hear that he is being listened to, not accused.') }],
      },
      {
        id: 'accuse', kind: 'accusing', text: p('Это ваша фирма плохо отремонтировала опоры?', 'Was it your firm that botched the pier repair?'),
        outcomes: [{ say: p('Это клевета! Напишете такое — подам на вас в суд.', 'That is slander! Print that and I’ll sue you.'), reveals: [{ fact: 'threat', record: 'on' }], trust: -10, patience: -1, mistake: true, note: p('Обвинение вместо вопроса: собеседник перешёл в оборону и пригрозил судом. Угрозу запишите дословно, а разговор продолжайте спокойно.', 'An accusation instead of a question: the person went on the defensive and threatened to sue. Write the threat down word for word and carry on calmly.') }],
      },
      {
        id: 'argue', kind: 'argue', text: p('Вы не имеете права угрожать журналисту!', 'You have no right to threaten a journalist!'), afterFacts: ['threat'],
        outcomes: [{ say: p('А вы не имеете права меня оскорблять. Всё, разговор окончен.', 'And you have no right to insult me. That’s it, we’re done.'), patience: -3, end: true, mistake: true, note: p('Спор с собеседником ничего не даёт материалу. Угроза уже записана, и о ней можно написать, а позицию подрядчика вы так и не узнали.', 'Arguing gives the story nothing. The threat is already on record and can be reported, but you never got the contractor’s side.') }],
      },
      {
        id: 'calm', kind: 'reply', text: p('В материале будет сказано, что в средней опоре нашли трещины. Что вы на это ответите?', 'The story will say that cracks were found in the middle pier. How do you respond?'),
        outcomes: [{ say: p('Опоры мы сдали без замечаний, акт приёмки подписал город. Если что-то треснуло через полтора года, спрашивайте, как мост содержали.', 'The city signed off on the piers with no defects noted. If something cracked a year and a half later, ask how the bridge was maintained.'), reveals: [{ fact: 'reply', record: 'on' }], trust: 10, note: p('Вы дали собеседнику право на ответ: назвали факт, который появится в материале, и спросили, что он скажет. Его ответ должен стоять рядом с фактом.', 'You gave the person the right of reply: you named the fact that will be in the story and asked for his answer. It belongs next to the fact.') }],
      },
      {
        id: 'contract', kind: 'open', text: p('Какие работы ваша фирма делала на мосту?', 'What work did your firm do on the bridge?'),
        outcomes: [{ say: p('Укрепляли все три опоры, в двадцать четвёртом, по контракту с городом. Работу приняли, акт есть.', 'In 2024, under a contract with the city, we strengthened all three piers. The work was accepted.'), reveals: [{ fact: 'contract', record: 'on' }], trust: 5, note: p('Открытый нейтральный вопрос о фактах: на такой отвечает даже раздражённый человек.', 'An open, neutral question about facts: even an irritated person answers it.') }],
      },
      {
        id: 'november', kind: 'open', text: p('Почему в ноябре вы не вышли на ремонт?', 'Why didn’t you start the repair in November?'),
        outcomes: [
          { when: { trust: 25 }, say: p('Потому что город до сих пор не заплатил нам три миллиона за прошлые работы. Бесплатно я людей на мост не пошлю.', 'Because the city still owes us three million for the earlier work. I’m not sending people onto that bridge for free.'), reveals: [{ fact: 'nowork', record: 'on' }], note: p('Главный ответ подрядчика: у него своя версия задержки. Её нужно проверить по контракту и платёжным документам и спросить управление о долге.', 'The contractor’s key answer: he has his own version of the delay. Check it against the contract and payment records, and ask the department about the debt.') },
          { say: p('Это не ваше дело.', 'That’s none of your business.'), patience: -1, note: p('Собеседник пока не доверяет вам настолько, чтобы объяснять. Сначала спокойно скажите, зачем звоните, или спросите о фактах, на которые ответить легко.', 'The person does not trust you enough yet to explain. First say calmly why you are calling, or ask about facts that are easy to answer.') },
        ],
      },
      {
        id: 'november2', kind: 'reply', text: p('Управление говорит, что в ноябре вы не вышли на ремонт. Мне важно привести вашу версию: почему так вышло?', 'The department says you didn’t turn up for the repair in November. I want to include your side. Why didn’t you?'), until: ['nowork'],
        outcomes: [
          { when: { trust: 25 }, say: p('Моя версия простая: город не заплатил нам три миллиона за прошлые работы.', 'My version is simple: the city has not paid us three million for the earlier work.'), reveals: [{ fact: 'nowork', record: 'on' }], note: p('Второй заход сработал: вы объяснили, зачем вам его ответ, и назвали утверждение второй стороны, на которое он может ответить.', 'The second try worked: you explained why you need his answer and named the other side’s claim for him to answer.') },
          { say: p('Это не ваше дело.', 'That’s none of your business.'), patience: -1, note: p('Доверия всё ещё не хватает. Попробуйте сначала спросить о фактах, на которые ответить легко.', 'There is still not enough trust. Try asking first about facts that are easy to answer.') },
        ],
      },
      {
        id: 'warranty', kind: 'narrow', text: p('Какой гарантийный срок на ремонт 2024 года?', 'What is the warranty period on the 2024 repair?'),
        outcomes: [
          { when: { trust: 35 }, say: p('Пять лет. Но гарантия не покрывает того, что мост не чистили и солью поливали.', 'Five years. But the warranty does not cover a bridge that was never cleaned and was salted all winter.'), reveals: [{ fact: 'warranty', record: 'on' }], note: p('Точный вопрос о документе дал важную деталь: ремонт ещё на гарантии. Это следующий вопрос к управлению.', 'A precise question about a document brought an important detail: the repair is still under warranty. That is your next question for the department.') },
          { say: p('Читайте контракт.', 'Read the contract.'), note: p('Ответа нет, но совет дельный: гарантийный срок записан в контракте, его можно запросить.', 'No answer, but the advice is sound: the warranty period is in the contract, and you can request it.') },
        ],
      },
      {
        id: 'cheap', kind: 'leading', text: p('Вы ведь сэкономили на материалах, правда?', 'You saved money on materials, didn’t you?'),
        outcomes: [{ say: p('Ещё один такой вопрос — и я кладу трубку.', 'One more question like that and I’m hanging up.'), trust: -20, patience: -2, mistake: true, note: p('Наводящий вопрос с обвинением, которого вы не можете доказать. Проверить материалы помогут акт приёмки и независимый инженер, а не нажим.', 'A leading question with an accusation you cannot prove. The acceptance report and an independent engineer can check the materials; pressure cannot.') }],
      },
      {
        id: 'design', kind: 'closed', text: p('Опоры сделаны по проекту?', 'Were the piers built to the design?'),
        outcomes: [{ say: p('Без комментариев.', 'No comment.'), reveals: [{ fact: 'design', record: 'refused' }], note: p('Даже собеседник, который вам доверяет, может не ответить на вопрос, ответ на который обернётся против него, а на этот вопрос точнее ответит проектная документация. Отказ от комментария тоже записывают: в материале можно написать, что Ример на этот вопрос не ответил. Не пишите, что он «отмолчался» или «увильнул»: это оценка.', 'Even a person who trusts you may not answer a question whose answer could be used against him, and the design documents answer this one more precisely anyway. A “no comment” is recorded too: the story can say Rimer did not answer this question. Do not write that he “dodged” it: that is a judgement.') }],
      },
      {
        id: 'name', kind: 'check', text: p('Как вас подписать в материале: владелец фирмы «Нордверк»?', 'How should I describe you in the story: owner of Bridgeworks North?'), afterFacts: ['contract'],
        outcomes: [{ say: p('Да, так. Всё, мне пора.', 'Yes, that’s right. I have to go.'), reveals: [{ fact: 'title', record: 'on' }], end: true, note: p('Сверить имя и должность — обязательная часть разговора: ошибка в подписи требует поправки. Этот вопрос заканчивает разговор, поэтому его задают последним.', 'Checking the name and title is a required part of the conversation: a wrong title needs a correction. This question ends the call, so ask it last.') }],
      },
    ],
    moral: p(
      'С враждебным собеседником не спорят и не соревнуются в резкости. Объясните, что пишете и зачем звоните, назовите факты, на которые он может ответить, и запишите дословно и ответы, и угрозы, и отказы. Угроза подать в суд — не повод снимать материал, а повод ещё раз проверить каждое утверждение о человеке.',
      'Do not argue with a hostile person or get into a shouting match. Explain what you are writing and why you are calling, name the facts he can answer, and write down word for word the answers, the threats and the refusals. A threat to sue is no reason to drop the story, but it is a reason to check every claim about the person once more.',
    ),
  };

  return { drills: { history, map, terms, questions, identify, transcript }, interviews: { holm, rimer } };
}

const RU = build('ru');
const EN = build('en');

export type News2Data = ReturnType<typeof build>;

export function news2Data(language: Lang): News2Data {
  return language === 'en' ? EN : RU;
}

/** An interview script by id in a language. */
export function interviewById(id: string, language: Lang): Interview | undefined {
  return Object.values(news2Data(language).interviews).find((x) => x.id === id);
}
