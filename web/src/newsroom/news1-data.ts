// Data of the trainers of course 1 of the journalist profession, «Новости» /
// "News": drills, the headline and quote desks and the final test assignment.
// Everything happens in Nordwick, the fictional city of course 0, which belongs
// to no real country; its money is the nord. Both language versions describe
// the same events with the same numbers; only the prose and the patterns that
// read the learner's language differ. The patterns match the learner's text,
// not the prose, so rewriting the prose does not break them as long as numbers
// and names stay the same.

import type { DrillSet, HeadlineItem, QuoteItem, StoryAssignment } from '../engine/newsroom/drills';
import { news2Data } from './news2-data';

type Lang = 'ru' | 'en';

function build(lang: Lang) {
  const ru = lang === 'ru';
  const p = <T>(r: T, e: T): T => (ru ? r : e);

  // ── Drills ────────────────────────────────────────────────────────────────

  const triage: DrillSet = {
    id: 'news1.triage',
    title: p('Утренняя почта редакции', 'The newsroom’s morning mail'),
    task: p(
      'Вы разбираете то, что пришло в редакцию городского издания Нордвика за утро. Решите для каждого письма, готовить ли по нему материал, сначала проверить или отложить как не новость. После ответа появится объяснение.',
      'You are sorting what reached the Nordwick city news site this morning. For each item, decide whether to write it up, check it first or set it aside as not news. An explanation appears after each answer.',
    ),
    options: [
      { id: 'news', text: p('Новость: готовить материал', 'News: write it up') },
      { id: 'verify', text: p('Может быть новостью: сначала проверить', 'Might be news: check it first') },
      { id: 'skip', text: p('Не новость для нашего издания', 'Not news for our site') },
    ],
    pass: 0.7,
    cards: [
      {
        id: 'bus', kind: 'choice', answer: 'news',
        text: p('Пресс-служба мэрии: с понедельника автобус № 7 перестаёт ходить в Заречье. Другого общественного транспорта в районе нет.', 'The city hall press office: from Monday bus No. 7 will stop running to Riverside. The district has no other public transport.'),
        why: p('Решение касается тысяч людей, вступает в силу через несколько дней и пришло от самой мэрии, поэтому его можно публиковать со ссылкой на пресс-службу. Дальше стоит спросить, почему отменили маршрут и как теперь добираться жителям Заречья.', 'The decision affects thousands of people, takes effect in a few days and comes from the city hall itself, so it can be published, attributed to the press office. The next questions are why the route was cut and how Riverside residents will get around now.'),
        whyNot: { verify: p('Проверять, сказала ли это мэрия, не нужно: письмо пришло от её пресс-службы. Проверять придётся подробности, но новость уже есть.', 'There is no need to check whether the city hall said it: the item came from its press office. The details need checking, but the news is already there.') },
      },
      {
        id: 'trash', kind: 'choice', answer: 'verify',
        text: p('Читатель пишет: «У нас во дворе на Кленовой улице третий день не вывозят мусор».', 'A reader writes: “The rubbish in our yard on Maple Street hasn’t been collected for three days.”'),
        why: p('Одно письмо о проблеме одного двора ещё не новость, но может оказаться её началом. Позвоните в компанию, которая вывозит мусор, и спросите, не сломалась ли машина и сколько дворов остались без вывоза. Если без вывоза остался весь район, это новость.', 'One letter about one yard is not news yet, but it may be the start of a story. Call the waste collection company and ask whether a truck broke down and how many yards were missed. If a whole district was missed, that is news.'),
        whyNot: { skip: p('Отложить письмо можно только после того, как вы выяснили, что дело в одном дворе. Жалобы читателей часто бывают первым сигналом о большой проблеме.', 'You can set the letter aside only after finding out that it is just one yard. Readers’ complaints are often the first sign of a bigger problem.') },
      },
      {
        id: 'bakery', kind: 'choice', answer: 'skip',
        text: p('Пресс-релиз сети пекарен: «Открылась наша 25-я пекарня! Попробуйте новый уникальный круассан».', 'A bakery chain’s press release: “Our 25th bakery is open! Try our new unique croissant.”'),
        why: p('Пресс-релиз рекламирует товар и ничего не меняет в жизни читателей. Если бы сеть закрывала пекарни и увольняла людей, это была бы новость, а об открытии пекарни с новым круассаном сообщают в рекламе.', 'The press release advertises a product and changes nothing in readers’ lives. If the chain were closing bakeries and laying people off, that would be news, but an opening with a new croissant belongs in advertising.'),
      },
      {
        id: 'bomb', kind: 'choice', answer: 'verify',
        text: p('В городском чате пишут, что в школе № 14 «нашли бомбу» и детей эвакуируют.', 'Posts in a city chat say a “bomb was found” at School No. 14 and the children are being evacuated.'),
        why: p('Если это правда, это срочная новость, но публиковать слух о бомбе нельзя: он пугает тысячи родителей. Сначала позвоните в полицию и в школу. Если эвакуацию подтвердят, давайте новость сразу и со ссылкой на того, кто её подтвердил.', 'If it is true, it is urgent news, but a rumour about a bomb must not be published: it frightens thousands of parents. Call the police and the school first. If they confirm the evacuation, publish at once and say who confirmed it.'),
        whyNot: {
          news: p('Пока о бомбе пишут только в чате, это слух. Один звонок в полицию займёт несколько минут и не даст поднять ложную тревогу на весь город.', 'As long as only a chat says it, it is a rumour. One call to the police takes a few minutes and keeps you from raising a false alarm across the city.'),
          skip: p('Отложить такое письмо нельзя: если эвакуация идёт на самом деле, читателям нужно знать об этом сейчас.', 'You cannot set this aside: if the evacuation is real, readers need to know now.'),
        },
      },
      {
        id: 'kindergarten', kind: 'choice', answer: 'news',
        text: p('Пресс-служба городского совета сообщает, что совет утвердил бюджет и плата за детские сады вырастет с марта на 15 %.', 'The city council’s press office says the council has passed the budget and kindergarten fees will rise by 15% from March.'),
        why: p('Решение совета касается всех семей с маленькими детьми, а цифра взята из утверждённого бюджета. В хорошей заметке будет сказано, сколько это в нордах для одной семьи в месяц.', 'The council’s decision affects every family with young children, and the figure comes from the approved budget. A good story will say how much that is in nords per family per month.'),
      },
      {
        id: 'greeting', kind: 'choice', answer: 'skip',
        text: p('Мэр Нордвика поздравил жителей с Днём города.', 'The mayor of Nordwick congratulated residents on City Day.'),
        why: p('Поздравление повторяется каждый год и ничего не сообщает. Новость о Дне города — это перекрытые улицы, расписание концертов и салюта, а не текст поздравления.', 'The greeting comes every year and reports nothing. The City Day news is the closed streets and the schedule of concerts and fireworks, not the text of a greeting.'),
      },
      {
        id: 'prize', kind: 'choice', answer: 'news',
        text: p('Пресс-служба городского университета сообщает, что химик университета получил международную премию за способ очистки речной воды.', 'The city university’s press office says one of its chemists has won an international prize for a method of cleaning river water.'),
        why: p('Событие необычное и близкое: учёный работает в городе, а его метод касается реки, из которой берут воду горожане. Хорошие новости тоже новости, если в них есть что-то новое и важное для читателя.', 'The event is unusual and close to home: the scientist works in the city, and the method concerns the river the city draws its water from. Good news is news too when there is something new and important in it for readers.'),
      },
      {
        id: 'beach', kind: 'choice', answer: 'verify',
        text: p('Известный городской блогер написал, что «мэрия тайно продала городской пляж». Документов он не приводит.', 'A well-known local blogger has written that “the city hall secretly sold the city beach”. He gives no documents.'),
        why: p('Обвинение серьёзное, и если оно подтвердится, получится важная новость. Но без документов это только слова блогера. Запросите в мэрии и в земельном реестре, кому принадлежит пляж, и спросите мэрию, что она отвечает на обвинение.', 'The accusation is serious, and if it holds up it is an important story. Without documents, though, it is only the blogger’s word. Ask the city hall and the land register who owns the beach, and ask the city hall for its response to the accusation.'),
        whyNot: { news: p('Перепечатать обвинение без проверки значит взять на себя ответственность за него. Известность блогера ничего не доказывает.', 'Reprinting the accusation without checking makes you responsible for it. The blogger’s fame proves nothing.') },
      },
      {
        id: 'water', kind: 'choice', answer: 'skip',
        text: p('Водоканал: ежемесячная проверка показала, что вода в водопроводе соответствует нормам, как и в прошлые месяцы.', 'The water utility: the monthly test shows the tap water meets the standards, as in previous months.'),
        why: p('Ничего не изменилось, поэтому сообщать не о чем. Новостью была бы проверка, которую вода не прошла, или сообщение о том, что воду перестали проверять.', 'Nothing has changed, so there is nothing to report. A failed test would be news, and so would word that the water is no longer being tested.'),
      },
    ],
  };

  const factOpinion: DrillSet = {
    id: 'news1.fact-opinion',
    title: p('Факт, мнение, прогноз', 'Fact, opinion, forecast'),
    task: p(
      'Определите, что перед вами: проверяемый факт, мнение или оценка, прогноз или обещание, факт, в который автор вставил свою оценку, или слух.',
      'Decide what each sentence is: a fact that can be checked, an opinion or judgement, a forecast or promise, a fact with the writer’s judgement slipped into it, or a rumour.',
    ),
    options: [
      { id: 'fact', text: p('Факт: его можно проверить', 'Fact: it can be checked') },
      { id: 'opinion', text: p('Мнение или оценка', 'Opinion or judgement') },
      { id: 'forecast', text: p('Прогноз или обещание', 'Forecast or promise') },
      { id: 'mixed', text: p('Факт с оценкой автора внутри', 'Fact with the writer’s judgement inside') },
      { id: 'rumour', text: p('Слух: неизвестно, правда ли это', 'Rumour: nobody knows yet whether it is true') },
    ],
    pass: 0.7,
    cards: [
      { id: 'vote', kind: 'choice', answer: 'fact', text: p('Городской совет утвердил бюджет на будущий год: за проголосовал 21 депутат из 25.', 'The city council passed next year’s budget: 21 of its 25 members voted in favour.'), why: p('Итоги голосования записаны в протоколе заседания, и их может проверить любой.', 'The result of the vote is in the minutes of the meeting, and anyone can check it.') },
      { id: 'bad', kind: 'choice', answer: 'opinion', text: p('Бюджет на будущий год получился неудачным.', 'Next year’s budget is a poor one.'), why: p('«Неудачный» — оценка. Чтобы она стала материалом для новости, нужен человек, который её высказал и объяснил, чем бюджет плох, например депутат или экономист.', '“Poor” is a judgement. To become part of a news story it needs a person who said it and explained why, such as a council member or an economist.') },
      {
        id: 'creak', kind: 'choice', answer: 'mixed', text: p('Бюджет, который совет со скрипом утвердил в среду, вырос на 8 %.', 'The budget, which the council grudgingly passed on Wednesday, has grown by 8%.'),
        why: p('Рост на 8 % и дата голосования — факты, а «со скрипом» — оценка автора. В новости пишут, как проголосовали: «21 голосом из 25 после трёхчасового спора».', 'Growth of 8% and the date of the vote are facts; “grudgingly” is the writer’s judgement. A news story says how they voted: “by 21 votes to 4 after a three-hour debate”.'),
        whyNot: { fact: p('Цифра верна, но слово «со скрипом» читатель примет за факт, хотя это впечатление автора.', 'The figure is right, but readers will take “grudgingly” as a fact, though it is the writer’s impression.') },
      },
      {
        id: 'bridge', kind: 'choice', answer: 'forecast', text: p('Новый мост откроют до конца года, пообещал мэр.', 'The new bridge will open before the end of the year, the mayor promised.'),
        why: p('Фактом здесь можно считать только то, что мэр это пообещал. Откроют ли мост, станет известно в конце года, поэтому в новости обещание всегда приписывают тому, кто его дал.', 'The only fact here is that the mayor made the promise. Whether the bridge opens will be known at the end of the year, so a news story always attributes a promise to whoever made it.'),
        whyNot: { fact: p('Мост ещё не открыт, и проверить обещание мэра сейчас нельзя. Факт только в том, что мэр пообещал.', 'The bridge is not open yet, and that cannot be checked now. The fact is only that the mayor promised.') },
      },
      { id: 'fare', kind: 'choice', answer: 'fact', text: p('С 1 марта проезд в городском автобусе подорожает с 50 до 56 нордов.', 'From 1 March a city bus fare will go up from 50 to 56 nords.'), why: p('Новые цены записаны в решении совета, и их можно сверить с документом.', 'The new fares are in the council’s decision and can be checked against it.') },
      {
        id: 'angry', kind: 'choice', answer: 'opinion', text: p('Горожане недовольны подорожанием проезда.', 'City residents are unhappy about the fare rise.'),
        why: p('Кто именно недоволен и сколько их? Без опроса или хотя бы названных людей это обобщение автора. В новости пишут: «Пассажиры, с которыми поговорил наш корреспондент на остановке, недовольны» или приводят данные опроса.', 'Who exactly is unhappy, and how many? Without a survey or at least named people it is the writer’s generalisation. A news story says “passengers our reporter spoke to at a bus stop were unhappy” or cites a survey.'),
        whyNot: { fact: p('Звучит как факт, но проверить его нельзя: неизвестно, кого спрашивали.', 'It sounds like a fact, but it cannot be checked: we do not know who was asked.'), rumour: p('Слух сообщает о событии, которое будто бы случилось или случится, например об отставке или закрытии. Здесь же нет события, а есть суждение о настроении горожан, поэтому это оценка автора.', 'A rumour reports an event that supposedly happened or will happen, such as a resignation or a closure. Here there is no event, only a judgement about residents’ mood, so it is the writer’s opinion.') },
      },
      { id: 'poll', kind: 'choice', answer: 'fact', text: p('В опросе городского университета 64 % из 1200 участников сказали, что недовольны подорожанием проезда.', 'In a city university poll, 64% of 1,200 respondents said they were unhappy about the fare rise.'), why: p('Это результат опроса с названным автором и числом участников. Опрос можно запросить и проверить, как он проводился.', 'This is a poll result with a named pollster and a sample size. The poll can be requested, and how it was run can be checked.') },
      { id: 'heat', kind: 'choice', answer: 'forecast', text: p('Летом в городе будет рекордная жара, считают синоптики.', 'The city will have record heat this summer, forecasters say.'), why: p('Это прогноз, и его приписывают синоптикам. Лучше назвать, какая именно служба дала прогноз и на чём он основан.', 'This is a forecast, attributed to forecasters. It is better to name the service that made it and what it is based on.') },
      {
        id: 'ignored', kind: 'choice', answer: 'mixed', text: p('Чиновники мэрии в очередной раз проигнорировали жалобы жителей.', 'City hall officials have once again ignored residents’ complaints.'),
        why: p('Что жалобы остались без ответа, можно проверить, а слова «в очередной раз проигнорировали» — вывод автора. Новость сообщает, что было: «Жители направили в мэрию 40 жалоб, и ни на одну из них ответа не пришло», и даёт слово мэрии.', 'That the complaints went unanswered can be checked, but “once again ignored” is the writer’s conclusion. A news story reports what happened: “Residents sent the city hall 40 complaints and none has had a reply”, and lets the city hall respond.'),
      },
      {
        id: 'scandal', kind: 'choice', answer: 'mixed', text: p('Скандальный депутат Орлов проголосовал против бюджета.', 'The controversial council member Orlov voted against the budget.'),
        why: p('То, что Орлов голосовал против, — факт из протокола. «Скандальный» — ярлык, который автор наклеил на человека; в новости о голосовании он не нужен.', 'That Orlov voted against is a fact from the minutes. “Controversial” is a label the writer stuck on him; a story about a vote does not need it.'),
      },
      {
        id: 'bridge-year', kind: 'choice', answer: 'rumour', text: p('В районном чате пишут, что Северный мост закроют на целый год.', 'Posts in a district chat say the North Bridge will close for a whole year.'),
        why: p('Кто и откуда это знает, неизвестно, и документа нет. Это слух: прежде чем о нём писать, спросите мэрию и подрядчика, на какой срок закрывают мост.', 'Nobody knows who says it or how they know, and there is no document. It is a rumour: before writing about it, ask the city hall and the contractor how long the bridge will be closed.'),
        whyNot: { fact: p('Проверить, что в чате это пишут, можно, но это не значит, что мост закроют на год. Фактом здесь было бы только решение мэрии.', 'You can check that the chat says it, but that does not mean the bridge will close for a year. Only a city hall decision would be a fact here.'), forecast: p('Прогноз даёт тот, кто отвечает за дело или разбирается в нём, и его имя известно. У слуха автора нет.', 'A forecast comes from someone who is responsible for the matter or knows it, and whose name is known. A rumour has no author.') },
      },
      {
        id: 'resign', kind: 'choice', answer: 'rumour', text: p('Говорят, что мэр Нильсен скоро уйдёт в отставку.', 'People are saying Mayor Nilsen will soon resign.'),
        why: p('«Говорят» не называет никого, кто это сказал, и не опирается ни на какой документ. Такое утверждение проверяют у самого мэра и его пресс-службы, а пока слух не подтвердился, его не публикуют как факт.', '“People are saying” names nobody and rests on no document. Such a claim is checked with the mayor and his press office, and until it is confirmed it is not published.'),
      },
    ],
  };

  const speechVerbs: DrillSet = {
    id: 'news1.attribution',
    title: p('Кто это сказал', 'Who said it'),
    task: p(
      'Оцените, как в каждом предложении назван источник: нейтрально, глаголом, который оценивает говорящего, размыто, так что непонятно, кто говорит, или никак.',
      'Judge how each sentence names its source: neutrally, with a verb that judges the speaker, vaguely, so it is unclear who is speaking, or not at all.',
    ),
    options: [
      { id: 'neutral', text: p('Источник назван нейтрально', 'Source named neutrally') },
      { id: 'loaded', text: p('Глагол оценивает говорящего', 'The verb judges the speaker') },
      { id: 'vague', text: p('Источник размыт', 'Vague source') },
      { id: 'none', text: p('Источника нет', 'No source') },
    ],
    pass: 0.7,
    cards: [
      { id: 'said', kind: 'choice', answer: 'neutral', text: p('«Ремонт закончим к сентябрю», — сказал директор департамента транспорта Пол Ли.', '“We will finish the repairs by September,” said Paul Lee, head of the transport department.'), why: p('Назван человек и его должность, а глагол «сказал» ничего не добавляет от автора.', 'The person and his post are named, and the verb “said” adds nothing of the writer’s own.') },
      {
        id: 'admitted', kind: 'choice', answer: 'loaded', text: p('Директор департамента транспорта признался, что ремонт закончат только к сентябрю.', 'The head of the transport department admitted that the repairs would not be finished until September.'),
        why: p('«Признался» внушает, что директор скрывал что-то постыдное и его вынудили сказать правду. Если это не так, глагол обвиняет человека без доказательств. Нейтральный вариант — «сказал» или «сообщил».', '“Admitted” suggests he was hiding something shameful and was made to tell the truth. If that is not so, the verb accuses him without evidence. The neutral choice is “said”.'),
      },
      {
        id: 'known', kind: 'choice', answer: 'vague', text: p('Как известно, ремонт затянется до сентября.', 'As is well known, the repairs will drag on until September.'),
        why: p('«Как известно» — кому известно? Это размытая ссылка: оборот выдаёт утверждение за общее знание и прячет, что настоящего источника нет. Кроме того, слово «затянется» несёт оценку.', '“As is well known” — known to whom? This is a vague source: the phrase passes a claim off as common knowledge and hides that there is no real source. “Drag on” is a judgement too.'),
        whyNot: { vague: p('Размытый источник хотя бы намекает на говорящего, а «как известно» не называет никого.', 'A vague source at least hints at a speaker; “as is well known” names no one.') },
      },
      { id: 'data', kind: 'choice', answer: 'neutral', text: p('По данным департамента транспорта, ремонт продлится до сентября.', 'According to the transport department, the repairs will last until September.'), why: p('Источник — ведомство, которое отвечает за ремонт, и формула «по данным» ничего не оценивает.', 'The source is the department in charge of the repairs, and “according to” judges nothing.') },
      { id: 'complained', kind: 'choice', answer: 'loaded', text: p('Мэр пожаловался, что денег на ремонт не хватает.', 'The mayor complained that there was not enough money for the repairs.'), why: p('«Пожаловался» рисует мэра нытиком. Если он сказал это спокойно на заседании, пишут «сказал» или «заявил на заседании совета».', '“Complained” paints the mayor as a whiner. If he said it calmly at a meeting, write “said” or “told the council”.') },
      {
        id: 'experts', kind: 'choice', answer: 'vague', text: p('Эксперты считают, что ремонт затянется.', 'Experts believe the repairs will drag on.'),
        why: p('Какие эксперты, сколько их, на чём основано мнение? Читатель не может оценить источник. Назовите эксперта и объясните, почему он разбирается в ремонте дорог и мостов.', 'Which experts, how many, and on what basis? The reader cannot judge the source. Name the expert and say why they know about bridges.'),
      },
      { id: 'flat', kind: 'choice', answer: 'none', text: p('Ремонт затянется до сентября.', 'The repairs will drag on until September.'), why: p('Это утверждение о будущем, и источника у него нет. Даже если оно верно, читатель должен знать, кто так считает.', 'A claim about the future with no source at all. Even if it is right, readers need to know who says so.') },
      {
        id: 'anon', kind: 'choice', answer: 'neutral', text: p('Сотрудник мэрии, попросивший не называть его имени, потому что не уполномочен говорить с прессой, сообщил, что подрядчика сменят.', 'A city hall employee, who asked not to be named because he is not authorised to speak to the press, said the contractor would be replaced.'),
        why: p('Анонимный источник допустим, когда редакция знает, кто он, и объясняет читателю, почему имя не названо. Здесь сказано, где человек работает и почему он просит анонимности, но не сказано ничего, по чему его можно узнать.', 'An anonymous source is acceptable when the newsroom knows who it is and tells readers why the name is withheld. Here we learn where the person works and why he asked, but nothing that gives him away.'),
        whyNot: { vague: p('Источник был бы размытым, если бы текст не объяснял, кто этот человек и почему его имя не названо. Здесь объяснено и то, и другое.', 'The source would be vague without saying who this is and why there is no name. Here both are explained.') },
      },
      { id: 'sources', kind: 'choice', answer: 'vague', text: p('Как сообщают источники, подрядчика сменят.', 'Sources say the contractor will be replaced.'), why: p('«Источники» без всякого пояснения — самая слабая атрибуция: читатель не знает ни сколько их, ни откуда они это знают.', '“Sources” with no explanation is the weakest attribution: the reader knows neither how many there are nor how they know.') },
      { id: 'always', kind: 'choice', answer: 'loaded', text: p('Депутат Орлов в очередной раз обрушился на мэрию.', 'Council member Orlov once again lashed out at the city hall.'), why: p('Глагол «обрушился» и оборот «в очередной раз» оценивают депутата: они намекают, что его критику не стоит принимать всерьёз. Новость пересказывает, что именно сказал Орлов, глаголом «раскритиковал» или «сказал».', '“Lashed out” and “once again” judge the council member: they hint that his criticism need not be taken seriously. A news story reports what exactly Orlov said, with “criticised” or “said”.') },
    ],
  };

  const okErr = [
    { id: 'ok', text: p('Хороший лид', 'A good lede') },
    { id: 'calendar', text: p('Лид-календарь: «состоялось заседание»', 'Calendar lede: “a meeting was held”') },
    { id: 'buried', text: p('Главное спрятано', 'The main fact is buried') },
    { id: 'nosource', text: p('Не назван источник', 'No source named') },
    { id: 'question', text: p('Вопрос вместо новости', 'A question instead of news') },
    { id: 'overload', text: p('Перегружен подробностями', 'Overloaded with details') },
  ];
  const ledeErrors: DrillSet = {
    id: 'news1.lede-errors',
    title: p('Что не так с лидом', 'What is wrong with this lede'),
    task: p('Все лиды ниже написаны об одном решении городского совета. Найдите хороший лид и назовите главную ошибку каждого из остальных.', 'All the ledes below report the same city council decision. Find the good one and name the main problem with the others.'),
    options: okErr,
    pass: 0.7,
    cards: [
      { id: 'cal', kind: 'choice', answer: 'calendar', text: p('В среду в мэрии состоялось заседание городского совета, на котором обсуждались различные вопросы.', 'On Wednesday the city council held a meeting at the city hall at which various matters were discussed.'), why: p('Заседание совета проходит каждую неделю и само по себе не новость. Читателю важно, что на нём решили: проезд подорожает.', 'The council meets every week, and that is not news in itself. Readers need what it decided: fares will go up.') },
      { id: 'good', kind: 'choice', answer: 'ok', text: p('Городской совет Нордвика в среду решил поднять плату за проезд в городских автобусах с 1 марта на 12 %, до 56 нордов.', 'Bus fares in the city will rise by 12% to 56 nords from 1 March, the city council decided on Wednesday.'), why: p('В одной фразе сказано, что изменится, когда, насколько и кто это решил, а главное стоит в начале.', 'What changes, when, by how much and who decided, all in one sentence, with the main point first.') },
      { id: 'q', kind: 'choice', answer: 'question', text: p('Знаете ли вы, сколько будет стоить проезд в автобусе этой весной?', 'Do you know how much a bus ride will cost this spring?'), why: p('Читатель пришёл за ответом, а получил загадку. Вопрос в лиде годится для колонки, но не для новости.', 'Readers came for an answer and got a riddle. A question can open a column, but not a news story.') },
      { id: 'buried', kind: 'choice', answer: 'buried', text: p('Городской совет, который собрался в среду в обновлённом зале заседаний впервые после ремонта, длившегося с весны, рассмотрел 14 вопросов, в том числе о плате за проезд.', 'The city council, meeting on Wednesday in its refurbished chamber for the first time since repairs that began in spring, considered 14 items, including bus fares.'), why: p('Подорожание спрятано в последних словах, а начало фразы занято залом и ремонтом, которые читателю не важны.', 'The fare rise is hidden in the last words, while the start of the sentence is taken up by the chamber and its repairs, which readers do not care about.') },
      { id: 'nosrc', kind: 'choice', answer: 'nosource', text: p('С 1 марта проезд в городских автобусах подорожает на 12 %, до 56 нордов.', 'Bus fares in the city will rise by 12% to 56 nords from 1 March.'), why: p('Факты на месте, но читатель не знает, кто это решил и откуда редакция это знает. Добавьте «решил городской совет».', 'The facts are there, but readers do not know who decided it or how the newsroom knows. Add “the city council decided”.') },
      { id: 'over', kind: 'choice', answer: 'overload', text: p('С 1 марта проезд в автобусах подорожает на 12 %, льготы школьников и пенсионеров сохранятся, проездной на месяц подорожает на 20 %, маршрут № 7 сократят до вокзала, решил в среду совет, где 21 депутат голосовал за, а 4 против.', 'From 1 March bus fares will rise by 12%, discounts for schoolchildren and pensioners will stay, the monthly pass will go up by 20%, route No. 7 will be cut back to the station, the council decided on Wednesday by 21 votes to 4.'), why: p('В одну фразу втиснуто пять фактов, и ни один не запоминается. Оставьте в лиде главное, остальное перенесите во второй и третий абзацы.', 'Five facts are crammed into one sentence and none of them sticks. Keep the main one in the lede and move the rest to the second and third paragraphs.') },
    ],
  };

  const verdicts = [
    { id: 'ok', text: p('Верно', 'Correct') },
    { id: 'misleading', text: p('Вводит в заблуждение', 'Misleading') },
    { id: 'wrong', text: p('Неверно', 'Wrong') },
  ];
  const numbers: DrillSet = {
    id: 'news1.numbers',
    title: p('Числа в новостях', 'Numbers in the news'),
    task: p('Посчитайте или оцените, верно ли использовано число. Дробные ответы можно писать с запятой или с точкой, знак процента не обязателен.', 'Calculate, or judge whether the number is used correctly. Decimals can use a point or a comma; the per cent sign is optional.'),
    options: verdicts,
    pass: 0.7,
    cards: [
      { id: 'fare-pct', kind: 'number', answer: 12, tolerance: 0.5, unit: '%', text: p('Проезд стоил 50 нордов, с марта будет стоить 56. На сколько процентов он подорожает?', 'A bus fare was 50 nords and will be 56 from March. By what percentage will it rise?'), why: p('Цена выросла на 6 нордов, а рост считают от старой цены: 6 ÷ 50 × 100 = 12 %.', 'The rise is 6 nords, measured against the old price: 6 ÷ 50 × 100 = 12%.') },
      { id: 'pp', kind: 'number', answer: 2, tolerance: 0, unit: p('п. п.', 'points'), text: p('Доля безработных в городе выросла с 4 до 6 %. На сколько процентных пунктов она выросла?', 'The city’s unemployment rate rose from 4% to 6%. By how many percentage points did it rise?'), why: p('Процентные пункты показывают разность двух долей, выраженных в процентах: 6 − 4 = 2.', 'Percentage points are the difference between two percentages: 6 − 4 = 2.') },
      { id: 'pct-of-pct', kind: 'number', answer: 50, tolerance: 0.5, unit: '%', text: p('Та же безработица: с 4 до 6 %. На сколько процентов выросла доля безработных?', 'The same unemployment rate: from 4% to 6%. By what percentage did it rise?'), why: p('Рост на 2 пункта от прежних 4 — это половина: 2 ÷ 4 × 100 = 50 %. Поэтому «выросла на 2 %» — ошибка: либо на 2 процентных пункта, либо на 50 %.', 'A rise of 2 points from 4 is half: 2 ÷ 4 × 100 = 50%. So “rose by 2%” is wrong: it rose by 2 percentage points, or by 50%.') },
      { id: 'two-pct', kind: 'choice', answer: 'wrong', text: p('«Безработица в городе выросла на 2 %» — так написали о росте доли безработных с 4 до 6 %.', '“Unemployment in the city rose by 2%” — written about a rise from 4% to 6%.'), why: p('Выросла она на 2 процентных пункта, то есть на 50 %. «На 2 %» означало бы рост с 4 до 4,08 %.', 'It rose by 2 percentage points, which is 50%. “By 2%” would mean a rise from 4% to 4.08%.') },
      { id: 'small', kind: 'choice', answer: 'misleading', text: p('«Число краж в Заречье выросло вдвое»: в ноябре их было две, в декабре четыре.', '“Burglaries in Riverside doubled”: there were two in November and four in December.'), why: p('Арифметика верна, но когда числа так малы, слово «вдвое» пугает и ничего не говорит о тенденции. Честнее написать абсолютные числа: «четыре кражи в декабре после двух в ноябре».', 'The arithmetic is right, but with numbers this small “doubled” alarms readers and says nothing about a trend. It is fairer to give the counts: “four burglaries in December after two in November”.'), whyNot: { ok: p('Арифметически верно, но читатель поймёт «вдвое» как волну краж.', 'Arithmetically right, but readers will read “doubled” as a crime wave.') } },
      { id: 'times', kind: 'number', answer: 1.4, tolerance: 0.02, unit: p('раза', 'times'), text: p('Смета ремонта школы выросла с 60 до 84 млн нордов. Во сколько раз она выросла?', 'The estimate for a school’s repairs grew from 60 to 84 million nords. How many times larger is it?'), why: p('84 ÷ 60 = 1,4. Значит, смета выросла в 1,4 раза, или на 40 %. «В полтора раза» было бы уже округлением в пользу сенсации.', '84 ÷ 60 = 1.4. The estimate is 1.4 times larger, or 40% higher. “One and a half times” would already be rounding towards a sensation.') },
      {
        id: 'median', kind: 'choice', answer: 'median',
        options: [
          { id: 'mean', text: p('Средняя зарплата выросла на 10 %', 'Mean pay rose by 10%') },
          { id: 'median', text: p('Медианная зарплата не изменилась', 'Median pay did not change') },
        ],
        text: p('На заводе пяти директорам удвоили зарплату, а у остальных 300 работников зарплата не изменилась. Какая цифра честнее говорит о том, что произошло с зарплатой обычного работника?', 'At a factory five directors had their pay doubled, while the other 300 workers’ pay did not change. Which figure says more fairly what happened to an ordinary worker’s pay?'),
        why: p('Среднее тянут вверх несколько больших зарплат. Медиана — зарплата работника посередине списка, и она показывает, что у большинства ничего не изменилось. В новости стоит дать обе цифры и объяснить разницу.', 'A few large salaries pull the mean up. The median is the pay of the worker in the middle of the list, and it shows that for most people nothing changed. A story should give both and explain the gap.'),
      },
      { id: 'per-k', kind: 'number', answer: 3, tolerance: 0, text: p('В Заречье живут 12 000 человек, и за год там было 36 краж. Сколько это краж на 1000 жителей?', 'Riverside has 12,000 residents and had 36 burglaries in a year. How many is that per 1,000 residents?'), why: p('36 ÷ 12 = 3 кражи на 1000 жителей.', '36 ÷ 12 = 3 burglaries per 1,000 residents.') },
      {
        id: 'per-k-compare', kind: 'choice', answer: 'riverside',
        options: [
          { id: 'riverside', text: p('В Заречье', 'In Riverside') },
          { id: 'centre', text: p('В Центре', 'In the Centre') },
        ],
        text: p('В Центре живут 40 000 человек, и за год там было 80 краж; в Заречье, как вы посчитали, 36 краж на 12 000 жителей. Где риск кражи для одного жителя выше?', 'The Centre has 40,000 residents and had 80 burglaries in a year; Riverside, as you worked out, had 36 for 12,000 residents. Where is the risk for one resident higher?'),
        why: p('В Центре 80 ÷ 40 = 2 кражи на 1000 жителей, в Заречье 3. Краж больше в Центре, но риск выше в Заречье, потому что там меньше людей.', 'The Centre has 80 ÷ 40 = 2 per 1,000 residents, Riverside 3. There are more burglaries in the Centre, but the risk is higher in Riverside because fewer people live there.'),
      },
      { id: 'upto', kind: 'choice', answer: 'misleading', text: p('«На митинг пришли до 5000 человек», — так написали, когда полиция насчитала 1200, а организаторы 5000.', '“Up to 5,000 people came to the rally” — written when the police counted 1,200 and the organisers 5,000.'), why: p('«До» показывает только верхнюю границу и прячет, что оценки расходятся вчетверо. Честнее дать обе цифры и их источники: «по данным полиции, 1200 человек, по словам организаторов, 5000».', '“Up to” shows only the upper bound and hides that the estimates differ fourfold. The fair version gives both figures and their sources: “1,200 according to the police, 5,000 according to the organisers”.') },
    ],
  };

  const hlOpts = [
    { id: 'ok', text: p('Хороший заголовок', 'A good headline') },
    { id: 'bait', text: p('Кликбейт: заманивает, ничего не сообщая', 'Clickbait: lures without telling') },
    { id: 'false', text: p('Говорит то, чего нет в тексте', 'Says what the story does not') },
    { id: 'question', text: p('Вопрос вместо ответа', 'A question instead of an answer') },
    { id: 'vague', text: p('Ничего не сообщает', 'Says nothing') },
    { id: 'opinion', text: p('Оценка вместо факта', 'Judgement instead of fact') },
  ];
  const headlineErrors: DrillSet = {
    id: 'news1.headline-errors',
    title: p('Заголовки к одной новости', 'Headlines for one story'),
    task: p('Новость: городской совет решил поднять плату за проезд в автобусах на 12 % с 1 марта, а льготы для школьников и пенсионеров сохранятся. Оцените каждый заголовок к ней.', 'The story: the city council has decided to raise bus fares by 12% from 1 March, and discounts for schoolchildren and pensioners will stay. Judge each headline for it.'),
    options: hlOpts,
    pass: 0.7,
    cards: [
      { id: 'good', kind: 'choice', answer: 'ok', text: p('Проезд в автобусах подорожает с 1 марта на 12 %', 'Bus fares to rise 12% from 1 March'), why: p('Заголовок сообщает, что изменится, когда и насколько, и ничего лишнего в нём нет.', 'What, when and by how much, and nothing extra.') },
      { id: 'bait', kind: 'choice', answer: 'bait', text: p('Вы не поверите, сколько скоро будет стоить проезд', 'You won’t believe what a bus ride will soon cost'), why: p('Заголовок прячет новость, чтобы читатель щёлкнул. Такой приём срабатывает один раз: потом читатель перестаёт верить изданию.', 'The headline hides the news to make readers click. It works once; after that readers stop trusting the site.') },
      { id: 'q', kind: 'choice', answer: 'question', text: p('Проезд подорожает вдвое?', 'Will bus fares double?'), why: p('Вопрос в заголовке, на который текст отвечает «нет», — способ сказать неправду, формально её не утверждая. Проезд дорожает на 12 %, а не вдвое.', 'A headline question the story answers with “no” is a way to state a falsehood without formally claiming it. Fares rise by 12%, not double.'), whyNot: { false: p('Заголовок и правда вводит в заблуждение, но главный приём здесь — вопрос, на который текст отвечает «нет».', 'The headline does mislead, but the trick here is a question the story answers with “no”.') } },
      { id: 'vague', kind: 'choice', answer: 'vague', text: p('Городской совет провёл очередное заседание', 'City council holds another meeting'), why: p('Заголовок верен, но не сообщает ничего, ради чего стоит читать.', 'The headline is true but says nothing worth reading for.') },
      { id: 'greedy', kind: 'choice', answer: 'opinion', text: p('Жадные депутаты обирают пассажиров', 'Greedy councillors fleece passengers'), why: p('«Жадные» и «обирают» — оценка редакции. В новостном заголовке оценке не место, а мнение о решении совета пишут в колонке под именем автора.', '“Greedy” and “fleece” are the newsroom’s judgement. A news headline has no room for it; an opinion about the council’s decision belongs in a signed column.') },
      { id: 'kids', kind: 'choice', answer: 'false', text: p('Школьники останутся без льгот на проезд', 'Schoolchildren to lose bus fare discounts'), why: p('В тексте сказано обратное: льготы сохранятся. Заголовок, который противоречит тексту, — ошибка, за которую издание публикует поправку.', 'The story says the opposite: the discounts stay. A headline that contradicts the story is an error the site has to correct.') },
      { id: 'good2', kind: 'choice', answer: 'ok', text: p('Проезд подорожает на 12 %, льготы школьникам и пенсионерам сохранят', 'Bus fares to rise 12%; discounts for pupils and pensioners stay'), why: p('Заголовок длиннее, но точен и отвечает на второй вопрос, который сразу появится у читателя.', 'The headline is longer but accurate, and it answers the next question readers will ask.') },
      { id: 'shock', kind: 'choice', answer: 'bait', text: p('Шок! Новые цены на проезд', 'Shock! New bus fares'), why: p('«Шок» и восклицательный знак обещают сенсацию, а сама новость в заголовок не попала.', '“Shock” and the exclamation mark promise a sensation, and the news itself never made it into the headline.') },
    ],
  };

  const corrections: DrillSet = {
    id: 'news1.corrections',
    title: p('Обновить или поправить', 'Update or correct'),
    task: p('Материал уже опубликован. Решите, что делать в каждой ситуации.', 'The story is already published. Decide what to do in each case.'),
    options: [
      { id: 'update', text: p('Обновление: дописать новое с отметкой времени', 'Update: add the new facts with a time stamp') },
      { id: 'correction', text: p('Поправка: исправить ошибку и сказать об этом', 'Correction: fix the error and say so') },
      { id: 'clarification', text: p('Уточнение: факты верны, но поняты неверно', 'Clarification: the facts are right but misread') },
      { id: 'retraction', text: p('Снять материал и объяснить почему', 'Retract the story and explain why') },
      { id: 'none', text: p('Ничего менять не нужно', 'No change needed') },
    ],
    pass: 0.7,
    cards: [
      { id: 'out', kind: 'choice', answer: 'update', text: p('Через час после публикации пожарные сообщили, что пожар на складе потушен.', 'An hour after publication the fire service said the warehouse fire was out.'), why: p('Материал был верен, а события пошли дальше. Допишите новое в начало и отметьте время обновления, чтобы читатель видел, что изменилось.', 'The story was right, and events moved on. Add the new facts at the top and mark the time of the update so readers see what changed.') },
      { id: 'seven', kind: 'choice', answer: 'correction', text: p('Вы написали, что в больницу доставили семерых, а на самом деле пятерых: вы ошиблись при расшифровке записи.', 'You wrote that seven people were taken to hospital, but it was five: you made a mistake transcribing the recording.'), why: p('Это ошибка редакции. Исправьте число и допишите в конце поправку: что было неверно и как правильно. Исправлять число незаметно нельзя: читатели, которые видели «семь», должны узнать, что это ошибка.', 'This is the newsroom’s error. Fix the number and add a correction at the end saying what was wrong and what is right. Fixing it without a note is not allowed: readers who saw “seven” need to learn it was wrong.'), whyNot: { update: p('Обновление сообщает о новых событиях, а здесь новых событий нет: число было неверным с самого начала.', 'An update reports new events; here nothing new happened: the number was wrong from the start.') } },
      { id: 'year', kind: 'choice', answer: 'clarification', text: p('Цифра в материале верна, но из текста неясно, что рост на 12 % — за год, а не за месяц, и читатели в комментариях поняли её по-разному.', 'The figure is right, but the story does not make clear that the 12% rise is over a year, not a month, and readers in the comments read it differently.'), why: p('Ошибки нет, но формулировка двусмысленна. Уточните текст и отметьте, что именно уточнили.', 'There is no error, but the wording is ambiguous. Clarify the text and note what was clarified.') },
      { id: 'forged', kind: 'choice', answer: 'retraction', text: p('Выяснилось, что документ, на котором построен весь материал, подделан, и главное утверждение ложно.', 'It turns out the document the whole story rests on is forged, and its main claim is false.'), why: p('Исправить одну фразу здесь нельзя: ложна основа материала. Материал снимают или заменяют объяснением, что произошло, но не удаляют так, будто его не было.', 'You cannot fix one sentence here: the story’s foundation is false. The story is withdrawn or replaced with an explanation of what happened, never deleted without a trace.') },
      { id: 'disagree', kind: 'choice', answer: 'none', text: p('Читатель пишет, что не согласен с решением совета, о котором вы рассказали.', 'A reader writes that he disagrees with the council decision you reported.'), why: p('В материале нет ошибки, а несогласие с решением совета — мнение читателя. Его можно опубликовать как письмо или комментарий, но материал менять не нужно.', 'The story has no error, and disagreeing with the council is the reader’s opinion. It can run as a letter or a comment, but the story stays as it is.') },
      { id: 'name', kind: 'choice', answer: 'correction', text: p('Вы написали «депутат Орлов», а речь шла о депутате Орловой.', 'You wrote “councillor Orlov” when it was councillor Orlova.'), why: p('Неверное имя — ошибка, даже если она кажется мелкой: для депутата это вопрос репутации. Исправьте ошибку и сообщите о поправке в конце материала.', 'A wrong name is an error, however small it looks: for a councillor it is a matter of reputation. Fix it and add a correction.') },
      { id: 'moved', kind: 'choice', answer: 'update', text: p('Через день городской совет перенёс подорожание с 1 марта на 1 апреля.', 'A day later the city council moved the fare rise from 1 March to 1 April.'), why: p('Когда вы публиковали материал, дата была верной, а потом совет изменил решение. Это новое событие, и о нём пишут обновление, а иногда и новую заметку.', 'The date was right when you published, and then the council changed its decision. That is a new event, reported as an update or even a new story.'), whyNot: { correction: p('Поправку пишут, когда в опубликованном тексте была ошибка. Здесь ошибки не было: решение изменили после публикации.', 'A correction is for an error in the published story. There was no error: the decision changed after publication.') } },
      { id: 'reply', kind: 'choice', answer: 'update', text: p('Подрядчик, которого материал обвиняет в срыве сроков, прислал свой ответ уже после публикации.', 'The contractor that the story blames for the delay sent its response after publication.'), why: p('Допишите ответ подрядчика с отметкой «обновлено» и временем. Лучше было получить ответ до публикации, но раз он пришёл позже, читатель должен его увидеть.', 'Add the contractor’s response marked “updated” with the time. It is better to get the response before publishing, but since it came later, readers should see it.') },
    ],
  };

  // ── Headline desk ───────────────────────────────────────────────────────────

  const HEADLINES: HeadlineItem[] = [
    {
      id: 'hl.pool',
      minChars: 25,
      maxChars: 80,
      story: p(
        'Городской бассейн на Речной улице закроется 1 февраля на капитальный ремонт до конца лета, сообщила мэрия. В здании заменят крышу и систему очистки воды, работы обойдутся городу в 35 млн нордов. Абонементы, купленные на февраль и март, вернут деньгами или переведут в спортивный центр «Север». В соцсетях пишут, что бассейн «закрывают навсегда», но в мэрии это опровергли.',
        'The city swimming pool on River Street will close on 1 February for major repairs until the end of the summer, the city hall said. The roof and the water treatment system will be replaced at a cost to the city of 35 million nords. Passes bought for February and March will be refunded or moved to the North sports centre. Social media posts say the pool is “closing for good”, but the city hall has denied it.',
      ),
      facts: [
        { id: 'pool', text: p('Бассейн закрывается на ремонт', 'The pool closes for repairs'), essential: true, marks: p(['бассейн'], ['pool']) },
        { id: 'closes', text: p('Бассейн закроют на ремонт', 'It closes for repairs'), essential: true, marks: p(['закр|ремонт'], ['clos|shut|repair|refurb|renovat']) },
        { id: 'forever', text: p('Бассейн закрывают навсегда', 'The pool is closing for good'), wrong: true, marks: p(['навсегда|насовсем|окончательно|снес|снос|ликвид|под жиль|под застройк'], ['for good|forever|permanently|demoli|housing|flats|knock\\p{L}* down']), explain: p('Это слух из соцсетей, мэрия его опровергла.', 'This is a social media rumour, and the city hall denied it.') },
      ],
    },
    {
      id: 'hl.fare',
      minChars: 25,
      maxChars: 80,
      story: p(
        'Городской совет Нордвика в среду решил поднять плату за проезд в городских автобусах с 1 марта на 12 %, с 50 до 56 нордов. Льготы для школьников и пенсионеров сохранятся. Проездной на месяц подорожает на 20 %. Депутаты объяснили решение ростом цен на топливо; против голосовали четыре депутата из 25.',
        'From 1 March bus fares will rise by 12%, from 50 to 56 nords, the city council decided on Wednesday. Discounts for schoolchildren and pensioners will stay. The monthly pass will go up by 20%. Council members cited rising fuel prices; four of the 25 voted against.',
      ),
      facts: [
        { id: 'fare', text: p('Проезд в автобусах дорожает', 'Bus fares go up'), essential: true, marks: p(['проезд|билет|автобус', 'подорож|вырас|повыс|поднял|подним|увелич|дорож|рост|будет стоить|стоит|56'], ['fare|ticket|bus', 'rise|rising|rais|climb|higher|jump|up|increase|hike|cost more|dearer']) },
        { id: 'double', text: p('Проезд дорожает вдвое', 'Fares double'), wrong: true, figure: true, marks: p(['вдвое|в два раза|в 2 раза|в полтора раза|в 1[,.]5 раза|наполовину|(?<![\\d,.])(?!12\\s?%)\\d+(?:[,.]\\d+)?\\s?%'], ['double|twice|two-?fold|one and a half times|1\\.5 times|by half|(?<![\\d,.])(?!12\\s?%)\\d+(?:[,.]\\d+)?\\s?%']), explain: p('Проезд дорожает на 12 %; на 20 % дорожает только проездной на месяц.', 'Fares rise by 12%; only the monthly pass goes up by 20%.') },
        { id: 'greedy', text: p('Оценка в заголовке', 'A judgement in the headline'), wrong: true, figure: true, marks: p(['жадн|грабител|грабёж|грабеж|обдир|обира|обобрал|наглый|наглые|ни с чем|на поводу|в карман|наплевал|игнорир'], ['greedy|rip-?off|daylight robbery|outrageous|ignor|fleec|gouge|in the pocket|snub']), explain: p('Оценка совета — мнение автора, а не новость.', 'Judging the council is the writer’s opinion, not news.') },
        { id: 'nokids', text: p('Льготы отменят', 'Discounts are scrapped'), wrong: true, marks: p(['льгот', 'отмен|лишат|лишили|без льгот|не будет'], ['discount|concession', 'scrap|end|lose|cut|abolish|stripped']), unless: p(['сохран|не отмен|не лиш'], ['stay|keep|remain|retain|not (?:be )?(?:cut|scrapped|lost)']), explain: p('Льготы сохранятся.', 'The discounts stay.') },
      ],
    },
  ];

  // ── Quote desk ──────────────────────────────────────────────────────────────

  const QUOTE: QuoteItem = {
    id: 'q.bridge',
    speaker: p('Ева Ланг, директор компании «Мостострой», которая ремонтирует Северный мост', 'Eva Lang, head of Bridgeworks, the company repairing the North Bridge'),
    speakerMarks: p(['ланг'], ['lang']),
    transcript: p(
      'Мы не успеем открыть мост к сентябрю. Трещина в опоре оказалась глубже, чем показала первая проверка. Если город оплатит дополнительную ночную смену рабочих, мы закончим к ноябрю, а если нет, то к концу января. Я понимаю, что люди устали от объезда, мне самой приходится стоять в этих пробках каждый день.',
      'We will not be able to open the bridge by September. The crack in the pier turned out to be deeper than the first inspection showed. If the city pays for an extra night shift, we will finish by November, and if not, by the end of January. I understand that people are tired of the detour; I sit in those traffic jams myself every day.',
    ),
    task: p(
      'Напишите абзац новости (от 25 до 80 слов) о том, что ремонт Северного моста затягивается. В абзаце должна быть хотя бы одна прямая цитата Евы Ланг в кавычках, слово в слово.',
      'Write one news paragraph (25 to 80 words) reporting that the North Bridge repairs are running late. It must contain at least one direct quote from Eva Lang in quotation marks, word for word.',
    ),
    facts: [
      { id: 'late', text: p('Мост не откроют к сентябрю', 'The bridge will not open by September'), essential: true, marks: p(['сентябр|срок|затяг|отклад|не успе|задерж|перенес|позже|позднее'], ['september|late|delay|behind|not be able|will not open|won\'t open|pushed back']) },
      { id: 'when', text: p('Новый срок — ноябрь или конец января', 'The new date is November or the end of January'), essential: true, marks: p(['ноябр|январ'], ['november|january']) },
    ],
    distortions: [
      { marks: p(['закончим к ноябрю'], ['finish by november']), unless: p(['если (?:\\p{L}+ ){0,3}(?:город|мэри|оплат|заплат|деньг|ночн)|январ|при условии|ночн\\p{L}* смен'], ['if (?:\\p{L}+ ){0,3}(?:city|pays|paid|money|night)|january|provided|on condition|night shift']), explain: p('Ева Ланг обещала ноябрь только при условии, что город оплатит ночную смену. Цитата без условия превращает условное обещание в твёрдое.', 'Eva Lang promised November only if the city pays for the night shift. Quoted without the condition, a conditional promise becomes a firm one.') },
    ],
    minWords: 25,
    maxWords: 80,
  };

  // ── The test assignment ─────────────────────────────────────────────────────

  const SCHOOL_CLOSE = p('школ\\p{L}*', 'school');
  const STORY: StoryAssignment = {
    id: 'story.school',
    brief: p(
      'Тестовое задание редакции городского издания Нордвика. Утром пришли материалы о том, что школу № 14 закрывают на ремонт. Напишите новость от 120 до 350 слов с заголовком. Перечитайте все материалы внимательно: не всё, что в них сказано, можно писать от себя, и не всякое число стоит переписывать без проверки.',
      'A test assignment from the Nordwick city news site. This morning the newsroom received the materials below about School No. 14 closing for repairs. Write a news story of 120 to 350 words with a headline. Read all the materials carefully: not everything they say can be stated in your own voice, and not every number should be copied without a check.',
    ),
    materials: [
      {
        id: 'release',
        title: p('Пресс-релиз управления образования, 10 декабря', 'Press release from the education department, 10 December'),
        quotable: true,
        text: p(
          'Школа № 14 на Садовой улице закрывается на капитальный ремонт с 1 февраля на шесть месяцев. На время ремонта её 620 учеников будут учиться в школах № 3 и № 9, и до них будет ходить бесплатный школьный автобус. С конца ноября два кабинета второго этажа закрыты, потому что обследование здания показало, что прогнили деревянные балки перекрытий. Ремонт обойдётся в 84 млн нордов; первоначальная смета, утверждённая в 2025 году, составляла 60 млн нордов.',
          'School No. 14 on Garden Street will close for major repairs for six months from 1 February. During the repairs its 620 pupils will study at Schools No. 3 and No. 9, with a free school bus to take them there. Two classrooms on the first floor have been closed since late November because an inspection of the building found that the wooden floor beams had rotted. The repairs will cost 84 million nords; the original estimate, approved in 2025, was 60 million nords.',
        ),
      },
      {
        id: 'call',
        title: p('Расшифровка звонка директору школы № 14 Марте Ли', 'Transcript of a call to Marta Lee, head of School No. 14'),
        quotable: true,
        text: p(
          'Мы знали, что здание старое, но о балках узнали только из акта обследования. Старшие классы будут учиться во вторую смену в школе № 9, а младшие в школе № 3, там места хватает. Автобус будет забирать младших от нашей школы в 7:30, а старших в 12:30. Я понимаю тревогу родителей, но учиться в здании, где закрыты кабинеты, опаснее, чем полгода ездить на автобусе.',
          'We knew the building was old, but we only learnt about the beams from the inspection report. The older classes will study in the second shift at School No. 9, and the younger ones at School No. 3, where there is enough room. The bus will pick the younger children up from our school at 7:30 and the older ones at 12:30. I understand the parents’ worries, but studying in a building with closed classrooms is more dangerous than taking a bus for half a year.',
        ),
      },
      {
        id: 'chat',
        quotable: true,
        title: p('Сообщение в родительском чате школы', 'A message in the school’s parents’ chat'),
        text: p(
          'Школу закрывают навсегда, здание снесут и построят торговый центр! Управление год прятало акт обследования, а нам ничего не говорили.',
          'The school is closing for good, they’ll knock the building down and put up a shopping centre! The department hid the inspection report for a year and told us nothing.',
        ),
      },
      {
        id: 'answer',
        title: p('Ответ управления образования на запрос редакции', 'The education department’s reply to the newsroom'),
        quotable: true,
        text: p(
          'Акт обследования поступил в управление 18 ноября, родителей известили 2 декабря на общем собрании. Решения о сносе здания нет, после ремонта школа вернётся в своё здание 1 сентября. Игорь Сато, начальник управления образования.',
          'The inspection report reached the department on 18 November, and parents were informed at a general meeting on 2 December. There is no decision to demolish the building; after the repairs the school will return to it on 1 September. Igor Sato, head of the education department.',
        ),
      },
    ],
    lede: ['close'],
    facts: [
      { id: 'close', text: p('Школа № 14 закрывается на ремонт', 'School No. 14 closes for repairs'), essential: true, marks: p([SCHOOL_CLOSE, 'закр|ремонт'], [SCHOOL_CLOSE, 'clos|shut|repair|renovat|refurb']) },
      { id: 'when', text: p('С 1 февраля на полгода', 'From 1 February for six months'), essential: true, marks: p(['феврал|полгода|шест\\p{L}* месяц|6 месяц'], ['february|six months|6 months|half a year']) },
      { id: 'pupils', text: p('Ученики будут учиться в школах № 3 и № 9', 'Pupils will study at Schools No. 3 and No. 9'), essential: true, marks: p([SCHOOL_CLOSE, 'учиться|учатся|будут заниматься|переведут|перевод|распредел|разместят|займут|отправят|поедут|ходить в'], [SCHOOL_CLOSE, 'study|move|transfer|attend|taught|lessons|classes|go to|split between|relocat|sent to|placed']) },
      { id: 'bus', text: p('До школ будет ходить бесплатный автобус', 'A free bus will take them there'), essential: true, marks: p(['автобус'], ['bus']) },
      { id: 'beams', text: p('Прогнили балки перекрытий', 'The floor beams have rotted'), essential: true, marks: p(['балк|перекрыт|прогни|гнил|аварийн'], ['beam|floor|rot|unsafe']) },
      { id: 'cost', text: p('Ремонт обойдётся в 84 млн нордов', 'The repairs will cost 84 million nords'), marks: p(['84|восемьдесят четыре'], ['84|eighty-four']) },
      { id: 'return', text: p('Школа вернётся в здание 1 сентября', 'The school returns to its building on 1 September'), marks: p(['сентябр|верн'], ['september|return|back']) },
      {
        id: 'pct-wrong', text: p('Смета выросла на 24 %, на 29 %, на 140 %, в полтора раза или вдвое', 'The estimate grew by 24%, 29%, 140%, one and a half times or doubled'), wrong: true, figure: true,
        marks: p(['24\\s?%|24 процент|29\\s?%|29 процент|140\\s?%|140 процент|в полтора раза|в 1[,.]5 раза|на 50\\s?%|на 50 процент|наполовину|вдвое|в два раза|в 2 раза'], ['24\\s?%|24 per ?cent|29\\s?%|29 per ?cent|140\\s?%|140 per ?cent|one and a half times|1\\.5 times|by 50\\s?%|50 per ?cent|by half|doubled|twice (?:as|the)|two-?fold']),
        explain: p('Смета выросла с 60 до 84 млн нордов, то есть на 40 %, или в 1,4 раза.', 'The estimate grew from 60 to 84 million nords, which is 40%, or 1.4 times.'),
      },
      {
        id: 'demolish', text: p('Школу закрывают навсегда и снесут', 'The school is closing for good and will be demolished'), wrong: true,
        marks: p(['снес|снос|торгов\\p{L}* (?:центр|комплекс)|навсегда|насовсем'], ['demoli|knock\\p{L}* (?:it |the building )?down|pull\\p{L}* down|raze|shopping cent|mall|for good|forever|permanently']),
        explain: p('Это слух из родительского чата. Управление образования ответило, что решения о сносе нет и школа вернётся в здание 1 сентября.', 'This is a rumour from the parents’ chat. The education department replied that there is no decision to demolish and the school returns on 1 September.'),
      },
      {
        id: 'facts-wrong', text: p('Неверный срок, число учеников или дата возвращения', 'A wrong length of closure, number of pupils or return date'), wrong: true, figure: true,
        marks: p(['(?:закр|ремонт)\\p{L}* (?:\\p{L}+ ){0,4}на год(?![\\p{L}])|на (?:два|три|четыре|пять|семь|восемь|девять) месяц|на (?:[2-57-9]|1[0-2]) месяц|около тысячи|тысяч\\p{L}* (?:учени|школьник|дет)|(?<![\\d])(?!620)\\d{3,4} (?:учени|школьник|дет)|(?:вернётся|вернется|вернутся|возобнов)\\p{L}*[^.]{0,40}(?:август|октябр|ноябр|декабр)|двадцать (?:девять|четыре) процент|сто сорок процент'],
          ['(?:clos|shut|repair)\\p{L}* (?:\\p{L}+ ){0,4}for a year|for (?:two|three|four|five|seven|eight|nine) months|for (?:[2-57-9]|1[0-2]) months|about a thousand|thousands? (?:of )?(?:pupils|children)|(?<![\\d,])(?!620)\\d{3,4} (?:pupils|children)|return\\p{L}*[^.]{0,40}(?:august|october|november|december)|twenty-?(?:nine|four) per ?cent|hundred and forty per ?cent']),
        explain: p('В материалах: школа закрывается на шесть месяцев, в ней 620 учеников, и вернётся она в своё здание 1 сентября; смета выросла на 40 %.', 'The materials say: the school closes for six months, it has 620 pupils, and it returns to its building on 1 September; the estimate grew by 40%.'),
      },
      {
        id: 'knew-long', text: p('Директор якобы давно знала о балках', 'The head supposedly knew about the beams long ago'), wrong: true, figure: true,
        marks: p(['знали? (?:давно|заранее|год|много лет)|давно знали?|знала? (?:давно|заранее)'], ['knew (?:for a long time|long ago|for years|all along|a year)|had long known|long known']),
        explain: p('Директор сказала обратное: о балках узнали только из акта обследования. Пересказ без кавычек тоже должен быть точным.', 'The head said the opposite: they only learnt about the beams from the inspection report. A paraphrase without quotation marks must be accurate too.'),
      },
      {
        id: 'hid-year', text: p('Управление год скрывало акт обследования', 'The department hid the report for a year'), wrong: true,
        marks: p(['год|двенадцать месяцев', 'скрыв|скрыл|прятал|утаил|умалчивал|замалчивал|в тайне|в секрете'], ['year|twelve months', 'hid|hidden|conceal|cover\\p{L}* up|kept quiet|sat on|withh[eo]ld|kept (?:it )?secret|under wraps']),
        explain: p('Это обвинение из чата, и управление на него ответило: акт поступил 18 ноября, родителей известили 2 декабря. Писать его от себя как факт нельзя.', 'This is an accusation from the chat, and the department has answered it: the report arrived on 18 November and parents were told on 2 December. It cannot be stated as fact in the writer’s voice.'),
      },
      { id: 'accuse', text: p('Родители обвиняют управление в том, что оно скрывало акт', 'Parents accuse the department of hiding the report'), marks: p(['скрыв|скрыл|прятал|утаил|умалчивал|замалчивал|не сообщ|не говорил|не извест'], ['hid|hidden|conceal|cover\\p{L}* up|kept quiet|sat on|told (?:us |them )?nothing|not told|never told']) },
      { id: 'reply', text: p('Ответ управления: акт пришёл 18 ноября, родителей известили 2 декабря', 'The department’s answer: the report arrived on 18 November, parents were told on 2 December'), marks: p(['18 ноябр|2 декабр|собрани|известил'], ['18 november|november 18|2 december|december 2|meeting|informed|were told']) },
      { id: 'demolish-told', text: p('В чате пишут, что школу снесут', 'The chat says the school will be demolished'), marks: p(['снес|снос|торгов'], ['demolish|knock\\p{L}* (?:it |the building )?down|raze|shopping|mall']) },
      { id: 'demolish-reply', text: p('Ответ управления: решения о сносе нет, школа вернётся 1 сентября', 'The department’s answer: there is no decision to demolish, the school returns on 1 September'), marks: p(['нет решени|решени\\p{L}* (?:о (?:\\p{L}+ ){1,3})?нет|не снес|не будут|не планир|сноса не|опроверг|1 сентябр'], ['no decision|not (?:be )?demolish|no plans?|denied|1 september|september 1']) },
    ],
    replies: [{ accusation: 'accuse', reply: 'reply' }, { accusation: 'demolish-told', reply: 'demolish-reply' }],
    sources: p(['управлени\\p{L}* образовани'], ['education department|department of education']),
    headline: {
      minChars: 30,
      maxChars: 80,
      facts: [
        { id: 'school', text: p('Речь о школе', 'It is about the school'), essential: true, marks: [SCHOOL_CLOSE] },
        { id: 'closes', text: p('Школа закрывается на ремонт', 'The school closes for repairs'), essential: true, marks: p(['закр|ремонт'], ['clos|shut|repair|renovat|refurb']) },
        { id: 'forever', text: p('Школу закрывают навсегда', 'The school closes for good'), wrong: true, marks: p(['навсегда|насовсем|снес|снос'], ['for good|forever|permanently|demolish|knock\\p{L}* down']) },
      ],
    },
    minWords: 120,
    maxWords: 350,
  };

  // ── When to break the pyramid ────────────────────────────────────────────

  const forms: DrillSet = {
    id: 'news1.forms',
    title: p('Какую форму выбрать', 'Which form to choose'),
    task: p(
      'Для каждого материала выберите форму: перевёрнутую пирамиду, отложенный лид, который начинается со сцены, или смешанную форму, в которой за лидом с главной новостью события излагают по порядку.',
      'For each story choose a form: the inverted pyramid, a delayed lede that opens with a scene, or the mixed form (the hourglass), with the news in the lede followed by the events in order.',
    ),
    options: [
      { id: 'pyramid', text: p('Перевёрнутая пирамида', 'Inverted pyramid') },
      { id: 'delayed', text: p('Отложенный лид: начать со сцены', 'Delayed lede: open with a scene') },
      { id: 'hourglass', text: p('Смешанная форма: главное в лиде, затем события по порядку', 'Hourglass: the news in the lede, then events in order') },
    ],
    pass: 0.8,
    cards: [
      { id: 'heat', kind: 'choice', answer: 'pyramid', text: p('Утром на теплотрассе в Заречье случилась авария, и без отопления остались 14 домов.', 'This morning a heating main failed in Riverside, and 14 homes are without heating.'), why: p('Это срочная новость: читателю нужно сразу узнать, чьи дома без тепла и когда его вернут. Её пишут перевёрнутой пирамидой, чтобы главное было в первой фразе.', 'This is breaking news: readers need to learn at once whose homes are cold and when the heating comes back. It is written as an inverted pyramid, with the news in the first sentence.') },
      { id: 'baker', kind: 'choice', answer: 'delayed', text: p('Очерк о пекаре, который 50 лет печёт хлеб для всего Заречья и в этом году уходит на пенсию.', 'A profile of a baker who has baked bread for all of Riverside for 50 years and retires this year.'), why: p('В истории о человеке главное не в одном факте, а в самом человеке. Сцена в пекарне в четыре утра увлечёт читателя сильнее, чем сухое сообщение о том, что пекарь уходит на пенсию.', 'In a story about a person, the point lies not in one fact but in the person. A scene in the bakery at four in the morning draws readers in better than a dry statement that the baker is retiring.'), whyNot: { pyramid: p('Пирамиду можно сократить с конца, но в очерке конец часто бывает самым сильным местом. Срочности в этой истории нет.', 'A pyramid can be cut from the bottom, but in a profile the ending is often the strongest part. Nothing in this story is urgent.') } },
      { id: 'court', kind: 'choice', answer: 'hourglass', text: p('Суд вынес приговор по делу о закупке автобусов, которое рассматривалось три года, и читатели хотят понять, как развивалось дело.', 'A court has reached a verdict in a three-year bus procurement case, and readers want to understand how the case unfolded.'), why: p('Приговор — новость, и его сообщают в лиде. Но читателю важно и то, как шло дело, поэтому после главного события излагают по порядку, от первой проверки до приговора.', 'The verdict is the news and goes in the lede. But readers also care how the case went, so after the news the events are told in order, from the first audit to the verdict.') },
      { id: 'budget', kind: 'choice', answer: 'pyramid', text: p('Городской совет утвердил бюджет на будущий год.', 'The city council has passed next year’s budget.'), why: p('Решение касается всех горожан, и читателю нужно сразу узнать, что изменится. Это обычная новость, и её пишут перевёрнутой пирамидой.', 'The decision affects every resident, and readers need to learn at once what will change. It is ordinary news, written as an inverted pyramid.') },
      { id: 'night', kind: 'choice', answer: 'delayed', text: p('Репортаж о ночной смене в приёмном отделении больницы, которое скоро перестанет работать по ночам.', 'A feature on the night shift in the hospital’s emergency department, days before it stops taking patients overnight.'), why: p('Репортаж показывает, как выглядит ночь в отделении, и начинается со сцены. Новость о закрытии стоит во втором или третьем абзаце, и читатель понимает её лучше, потому что уже видел людей, которых она касается.', 'The feature shows what a night in the department looks like and opens with a scene. The news of the closure comes in the second or third paragraph, and readers grasp it better for having seen the people it affects.') },
      { id: 'fire', kind: 'choice', answer: 'hourglass', text: p('Как за одну ночь спасатели вывели жильцов из горящего дома: материал на следующий день, когда известно, что все живы.', 'How rescuers got the residents out of a burning building in one night: a story the next day, when everyone is known to be safe.'), why: p('Главное — что все живы и как спасателям это удалось — сообщают сразу. Затем решения спасателей идут по порядку, час за часом, потому что в этом и состоит история.', 'The news, that everyone is safe and how, comes first. Then the rescuers’ decisions follow in order, hour by hour, because that sequence is the story.') },
    ],
  };

  return {
    drills: { triage, factOpinion, speechVerbs, ledeErrors, numbers, headlineErrors, corrections, forms },
    HEADLINES,
    QUOTE,
    STORY,
  };
}

const RU = build('ru');
const EN = build('en');

export type News1Data = ReturnType<typeof build>;

export function news1Data(language: Lang): News1Data {
  return language === 'en' ? EN : RU;
}

/** Every drill set of the journalist courses in a language, by id. */
export function drillSet(id: string, language: Lang): DrillSet | undefined {
  return [...Object.values(news1Data(language).drills), ...Object.values(news2Data(language).drills)].find((d) => d.id === id);
}
