// The writing tasks of course 1 of the journalist profession, «Новости» /
// "News": one task for each topic of the course and the second stage of the
// final assignment, an update of the published story after new facts arrive.
// Everything happens in Nordwick, the fictional city of the course, whose
// money is the nord. Both language versions describe the same events with the
// same numbers; only the prose and the patterns that read the learner's
// language differ. The rules each task applies are declared on its parts and
// checked by engine/newsroom/writing.ts.

import type { Rubric, RubricCriterion } from '../engine/quiz/rubric';
import type { StoryMaterial, TextFact } from '../engine/newsroom/drills';
import { ERROR_WORDS, type UpdateAssignment, type WritingTask } from '../engine/newsroom/writing';
import { news1Data } from './news1-data';
import { news2Writing } from './news2-writing';

type Lang = 'ru' | 'en';

// ── Rubrics: what the engine cannot see ─────────────────────────────────────

const CLARITY: RubricCriterion = {
  id: 'clarity',
  title: { ru: 'Ясность', en: 'Clarity' },
  anchors: [
    { ru: 'читатель не поймёт, что случилось', en: 'A reader would not understand what happened' },
    { ru: 'понятно после второго прочтения', en: 'Clear on the second reading' },
    { ru: 'понятно, но есть лишнее или канцелярит', en: 'Clear, with padding or officialese' },
    { ru: 'понятно с первого прочтения, без лишнего', en: 'Clear on the first reading, nothing extra' },
  ],
};
const MAIN: RubricCriterion = {
  id: 'main',
  title: { ru: 'Главное', en: 'The main point' },
  anchors: [
    { ru: 'главного нет или вместо него второстепенное', en: 'The main point is missing or replaced by a minor one' },
    { ru: 'главное есть, но спрятано', en: 'The main point is there but buried' },
    { ru: 'главное в начале, но рядом лишние сведения', en: 'The main point comes first, with needless detail around it' },
    { ru: 'текст начинается с того, что меняется для читателя, лишнего нет', en: 'The text opens with what changes for readers, nothing needless' },
  ],
};
const rubric = (id: string, ru: string, en: string, criteria: RubricCriterion[]): Rubric => ({ id, title: { ru, en }, pass: 2, criteria });

const RUBRICS = {
  release: rubric('news.w.release', 'Рубрика новости из пресс-релиза', 'Press release item rubric', [MAIN, CLARITY, {
    id: 'neutral',
    title: { ru: 'Без оценок', en: 'No judgements' },
    anchors: [
      { ru: 'текст пересказывает рекламу или оценки водоканала', en: 'The text repeats the utility’s advertising or self-assessment' },
      { ru: 'есть оценки автора или водоканала', en: 'There are judgements by the writer or the utility' },
      { ru: 'оценок почти нет, но есть догадки автора', en: 'Hardly any judgements, but the writer guesses' },
      { ru: 'только проверяемые сведения с источником', en: 'Only checkable information with its source' },
    ],
  }]),
  neutral: rubric('news.w.neutral', 'Рубрика заметки без оценок', 'Neutral rewrite rubric', [
    {
      id: 'neutral',
      title: { ru: 'Беспристрастность', en: 'Neutrality' },
      anchors: [
        { ru: 'оценки автора остались', en: 'The writer’s judgements remain' },
        { ru: 'оценки смягчены, но заметны', en: 'Judgements are toned down but visible' },
        { ru: 'оценок нет, но одна сторона подана выгоднее', en: 'No judgements, but one side gets a better showing' },
        { ru: 'факты от редакции, мнения названных людей, оценок автора нет', en: 'Facts from the newsroom, opinions from named people, no judgement by the writer' },
      ],
    },
    {
      id: 'kept',
      title: { ru: 'Сохранённые факты', en: 'Facts kept' },
      anchors: [
        { ru: 'вместе с оценками пропали факты', en: 'Facts went out with the judgements' },
        { ru: 'пропал важный факт', en: 'An important fact is lost' },
        { ru: 'факты на месте, но оценки вычеркнуты, и на их месте ничего нет', en: 'The facts are there, but judgements were replaced with nothing' },
        { ru: 'на месте оценок стоят факты, которые за ними стояли', en: 'The facts behind each judgement replace it' },
      ],
    },
  ]),
  sourcing: rubric('news.w.sourcing', 'Рубрика заметки из нескольких источников', 'Multi-source item rubric', [
    {
      id: 'sourcing',
      title: { ru: 'Источники', en: 'Sourcing' },
      anchors: [
        { ru: 'непонятно, откуда сведения', en: 'Unclear where the information comes from' },
        { ru: 'источники названы не у всех утверждений', en: 'Some claims have no source' },
        { ru: 'источники названы, но читатель не поймёт, насколько им верить', en: 'Sources are named, but readers cannot tell how far to trust them' },
        { ru: 'у каждого утверждения свой источник, и ясно, кто он', en: 'Every claim has its source, and it is clear who that is' },
      ],
    },
    CLARITY,
  ]),
  quotes: rubric('news.w.quotes', 'Рубрика заметки с цитатами', 'Quotes item rubric', [
    {
      id: 'quote',
      title: { ru: 'Выбор цитаты', en: 'Choice of quote' },
      anchors: [
        { ru: 'цитаты нет или она искажает сказанное', en: 'No quote, or it distorts what was said' },
        { ru: 'в кавычках сухие сведения, которые лучше пересказать', en: 'Dry facts in quotation marks that should be paraphrased' },
        { ru: 'цитата уместна, но длинна или стоит без пояснения', en: 'The quote fits but is long or stands without context' },
        { ru: 'цитата передаёт важное словами самого человека и стоит рядом с пояснением', en: 'The quote carries what matters in the speaker’s words, in context' },
      ],
    },
    {
      id: 'paraphrase',
      title: { ru: 'Точность пересказа', en: 'Accuracy of paraphrase' },
      anchors: [
        { ru: 'пересказ меняет смысл сказанного', en: 'The paraphrase changes the meaning' },
        { ru: 'пересказ теряет условие или оговорку', en: 'The paraphrase drops a condition or a caveat' },
        { ru: 'пересказ точен, но тяжеловесен', en: 'Accurate but heavy' },
        { ru: 'пересказ точен и короче оригинала', en: 'Accurate and shorter than the original' },
      ],
    },
  ]),
  ledes: rubric('news.w.ledes', 'Рубрика лидов', 'Ledes rubric', [MAIN, CLARITY]),
  structure: rubric('news.w.structure', 'Рубрика структуры новости', 'Story structure rubric', [
    {
      id: 'structure',
      title: { ru: 'Порядок абзацев', en: 'Order of paragraphs' },
      anchors: [
        { ru: 'главное спрятано, порядок случайный', en: 'The main point is buried, the order is random' },
        { ru: 'главное наверху, но дальше подробности вперемешку', en: 'The main point is on top, the rest is jumbled' },
        { ru: 'порядок почти по убыванию важности', en: 'Mostly in order of importance' },
        { ru: 'текст можно сократить с конца без потери главного', en: 'The story can be cut from the bottom without losing the essentials' },
      ],
    },
    {
      id: 'fairness',
      title: { ru: 'Беспристрастность', en: 'Fairness' },
      anchors: [
        { ru: 'одна сторона, вторая не услышана', en: 'One side only' },
        { ru: 'вторая сторона упомянута для галочки', en: 'The other side is a token mention' },
        { ru: 'обе стороны представлены, но неравно', en: 'Both sides are there, unevenly' },
        { ru: 'каждая сторона сказала своё, оценок автора нет', en: 'Each side has its say, no judgement by the writer' },
      ],
    },
  ]),
  numbers: rubric('news.w.numbers', 'Рубрика новости с числами', 'Numbers item rubric', [
    {
      id: 'numbers',
      title: { ru: 'Понятность чисел', en: 'Clarity of numbers' },
      anchors: [
        { ru: 'числа свалены без объяснения', en: 'Numbers are dumped without explanation' },
        { ru: 'числа верны, но читатель не поймёт, много это или мало', en: 'Numbers are right, but readers cannot tell whether that is a lot' },
        { ru: 'числа объяснены, но их слишком много', en: 'Numbers are explained, but there are too many' },
        { ru: 'каждое число сравнимо и объясняет себя', en: 'Every number is comparable and explains itself' },
      ],
    },
    MAIN,
  ]),
  headlines: rubric('news.w.headlines', 'Рубрика заголовков', 'Headlines rubric', [
    {
      id: 'accuracy',
      title: { ru: 'Точность', en: 'Accuracy' },
      anchors: [
        { ru: 'строки говорят то, чего нет в новости', en: 'The lines say what the story does not' },
        { ru: 'строки преувеличивают или упрощают до искажения', en: 'The lines exaggerate or oversimplify' },
        { ru: 'строки верны, но размыты', en: 'The lines are accurate but vague' },
        { ru: 'каждая строка точно передаёт своё', en: 'Each line states its point exactly' },
      ],
    },
    {
      id: 'clarity',
      title: { ru: 'Ясность', en: 'Clarity' },
      anchors: [
        { ru: 'непонятно, о чём новость', en: 'Unclear what the story is about' },
        { ru: 'понятно после второго прочтения', en: 'Clear on the second reading' },
        { ru: 'понятно, но тяжело читается', en: 'Clear but heavy' },
        { ru: 'понятно с первого взгляда', en: 'Clear at a glance' },
      ],
    },
  ]),
  update: rubric('news.w.update', 'Рубрика обновления и поправки', 'Update and correction rubric', [
    {
      id: 'update',
      title: { ru: 'Обновление', en: 'Update' },
      anchors: [
        { ru: 'новые сведения не видны', en: 'The new information is not visible' },
        { ru: 'новое дописано в конец', en: 'The new information is tacked on at the end' },
        { ru: 'новое наверху, но старое противоречит ему', en: 'The new information is on top, but older text contradicts it' },
        { ru: 'новое наверху, текст согласован, видно, что изменилось', en: 'The new information is on top, the text is consistent, the change is visible' },
      ],
    },
    {
      id: 'honesty',
      title: { ru: 'Честность перед читателем', en: 'Honesty with readers' },
      anchors: [
        { ru: 'ошибка исправлена незаметно или новое событие названо ошибкой', en: 'The error is fixed without a note, or a new event is called an error' },
        { ru: 'поправка есть, но непонятно, что было неверно', en: 'There is a correction, but it is unclear what was wrong' },
        { ru: 'поправка называет ошибку, но читатель не поймёт, какое число верное', en: 'The correction names the error, but readers cannot tell which figure is right' },
        { ru: 'читатель видит, что изменилось после публикации и что было неверно, если ошибка была', en: 'Readers see what changed after publication and what was wrong, if anything was' },
      ],
    },
  ]),
};

function build(lang: Lang) {
  const ru = lang === 'ru';
  const p = <T>(r: T, e: T): T => (ru ? r : e);

  // ── History: a straight lede from a chronological report ──────────────────

  const history: WritingTask = {
    id: 'w.history',
    title: p('Прямой лид вместо хронологии', 'A straight lede instead of a chronicle'),
    what: p('прямой лид, переписанный из отчёта в манере XIX века, где события идут по порядку', 'a straight news lede rewritten from a chronological 19th-century-style report'),
    rubric: RUBRICS.ledes,
    brief: p(
      'Ниже начало депеши 1865 года и заметка, написанная по старинке, в порядке событий. Заметку сочинили для этого урока в манере газет того времени. Перепишите её в прямой лид от 12 до 40 слов, то есть в первую фразу, которая сразу сообщает главное: что решило собрание и сколько денег выделили на мост. Подробности заседания в лид не берите.',
      'Below are the opening of an 1865 dispatch and a report written the old way, in the order of events. The report was made up for this lesson in the manner of the papers of that time. Rewrite it as a straight lede of 12 to 40 words, that is, an opening sentence that gives the news at once: what the assembly decided and how much money it granted for the bridge. Leave the details of the meeting out of the lede.',
    ),
    materials: [
      {
        id: 'stanton',
        title: p('Начало депеши Эдвина Стэнтона, The New York Times, 15 апреля 1865 года', 'The opening of Edwin Stanton’s dispatch, The New York Times, 15 April 1865'),
        text: p(
          '«Сегодня вечером, около половины десятого, в театре Форда в президента, сидевшего в своей ложе с миссис Линкольн, миссис Харрис и майором Рэтберном, выстрелил убийца, который внезапно вошёл в ложу и подошёл к президенту сзади». Фамилия майора в депеше написана с ошибкой: его звали Генри Рэтбоун.',
          '“This evening at about 9:30 P.M., at Ford’s Theatre, the President, while sitting in his private box with Mrs. Lincoln, Mrs. Harris, and Major Rathburn [sic], was shot by an assassin, who suddenly entered the box and approached behind the President.” The major’s name was in fact Henry Rathbone.',
        ),
      },
      {
        id: 'old',
        title: p('Заметка в порядке событий', 'A report in the order of events'),
        text: p(
          'Вчера, в седьмом часу вечера, в зале городского собрания Нордвика собрались почтенные граждане города. Председатель открыл заседание речью о славном прошлом нашего города. Затем говорили купцы и доктор Эрн, и речи их были приняты с одобрением. Лишь к десяти часам, после долгих прений, собрание постановило построить через реку новый каменный мост и отпустить на это 30 000 нордов из городской казны.',
          'Yesterday, shortly after six in the evening, the worthy citizens of Nordwick gathered in the Assembly Rooms. The chairman opened the meeting with a speech on the glorious past of our town. Then the merchants and Doctor Ern spoke, and their speeches were received with approval. Only towards ten o’clock, after long debate, did the assembly resolve to build a new stone bridge across the river and to grant 30,000 nords for it from the town treasury.',
        ),
      },
    ],
    parts: [
      {
        id: 'lede',
        label: p('Ваш лид', 'Your lede'),
        min: 12,
        max: 40,
        facts: [
          { id: 'bridge', text: p('Решили построить мост', 'A bridge is to be built'), essential: true, marks: p(['мост', 'постанов|решил|решено|построят|постро|строить|выдел|отпуст|направ'], ['bridge', 'resolv|decid|build|built|approv|vot|grant|allocat|earmark|set aside']) },
          { id: 'money', text: p('На мост выделили 30 000 нордов', '30,000 nords are granted for it'), essential: true, marks: p(['30 ?000|30000|30 тыс|тридцать тысяч'], ['30,?000|thirty thousand']) },
        ],
        lede: ['bridge'],
        ledeSource: true,
        sources: p(['собрани'], ['assembly|meeting|council|citizens']),
        banned: [{ pattern: p('почтенн|славн|седьмом часу|собрались|речь|речи|речью|прени|спор|одобрени|наконец|целых|долг\\p{L}* обсужд', 'worthy|glorious|six in the evening|gathered|speech|debate|argu|with approval|at last|finally|a whole|whopping|long discussion'), explain: p('Кто собрался, кто выступал и как долго шли прения, читателю неважно. Из лида он хочет узнать, что решило собрание.', 'Who gathered, who spoke and how long the debate lasted is not what a lede reader needs: they want to know what was decided.') }],
        bannedLabel: p('Без хронологии заседания', 'No chronicle of the meeting'),
      },
    ],
  };

  // ── 1. News value: an item from a press release ──────────────────────────

  const release: WritingTask = {
    id: 'w.release',
    title: p('Новость из пресс-релиза', 'A news item from a press release'),
    what: p('короткая заметка по пресс-релизу водоканала', 'a short news item written from a utility’s press release'),
    rubric: RUBRICS.release,
    brief: p(
      'В редакцию пришёл пресс-релиз водоканала. Найдите в нём то, что меняет жизнь читателей, и напишите короткую новость для сайта, от 50 до 120 слов. Укажите, от кого исходят сведения, и оставьте за пределами текста всё, что нужно водоканалу, а не читателю.',
      'A press release from the water utility has reached the newsroom. Find what changes readers’ lives and write a short news item for the site, 50 to 120 words. Say where the news comes from, and leave out everything that serves the utility rather than the reader.',
    ),
    materials: [
      {
        id: 'release',
        quotable: true,
        title: p('Пресс-релиз водоканала Нордвика', 'Press release from Nordwick Water'),
        text: p(
          'Водоканалу Нордвика 90 лет! В юбилейный год мы обновили фирменный стиль и запустили новый сайт с удобным личным кабинетом. Продолжая программу модернизации, с 3 по 5 марта мы заменим магистральную трубу на Речной улице, в связи с чем в эти дни в Заречье будет приостановлена подача холодной воды. Для жителей будет организован подвоз питьевой воды в цистернах, график подвоза появится на сайте водоканала. С 1 апреля тариф на холодную воду вырастет на 9 %, с 40 до 43,6 норда за кубометр, и это одно из самых низких повышений в стране. Благодарим горожан за понимание!',
          'Nordwick Water turns 90! In our anniversary year we have refreshed our brand and launched a new website with a handy online account. As part of our modernisation programme, from 3 to 5 March we will replace the main pipe on River Street, so Riverside will have no cold water on those days. Drinking water will be brought to residents in tankers, and the delivery schedule will appear on the utility’s website. From 1 April the cold water tariff will rise by 9%, from 40 to 43.6 nords per cubic metre, one of the smallest increases in the country. We thank residents for their understanding!',
        ),
      },
      {
        id: 'stats',
        title: p('Справка городской статистики', 'City statistics'),
        text: p('В Заречье живут около 18 000 человек.', 'About 18,000 people live in Riverside.'),
      },
    ],
    parts: [
      {
        id: 'text',
        label: p('Текст новости', 'Story text'),
        min: 50,
        max: 120,
        facts: [
          { id: 'outage', text: p('В Заречье не будет холодной воды', 'Riverside will have no cold water'), essential: true, marks: p(['заречь', 'без (?:холодной )?вод|не будет (?:холодной )?вод|отключ|перекро|приостанов|нет (?:холодной )?вод|останутся без|остан\\p{L}* без'], ['riverside', 'no (?:cold )?water|turn(?:ed|ing)? off|switch(?:ed|ing)? off|lose (?:its |their )?(?:cold )?water|suspend|without (?:cold )?water|cut off|shut off|water (?:will be )?(?:off|cut)|supply (?:will be )?(?:cut|off|stopped|interrupted)|go without']) },
          { id: 'dates', text: p('С 3 по 5 марта', 'From 3 to 5 March'), essential: true, marks: p(['март', '3(?![\\d,.])|трет'], ['march', '3(?![\\d,.])|third']) },
          { id: 'tankers', text: p('Питьевую воду привезут в цистернах', 'Drinking water will come in tankers'), essential: true, marks: p(['цистерн|привез|подвоз|питьев'], ['tanker|bowser|drinking water|deliver|brought']) },
          { id: 'tariff', text: p('С 1 апреля тариф вырастет на 9 %', 'From 1 April the tariff rises by 9%'), essential: true, marks: p(['тариф|плат|стоимост|цен|подорож', '9\\s?%|9 процент|43[,.]6|подорож|вырас|повыс'], ['tariff|price|charge|rate|bill|cost', '9\\s?%|9 per ?cent|43\\.6|rise|rising|go up|increase|higher']) },
          { id: 'pct', text: p('Неверный процент', 'A wrong percentage'), wrong: true, figure: true, marks: p(['(?<![\\d.,])(?<!\\d[ \\u00a0])(?!9\\s?%)\\d+(?:[,.]\\d+)?\\s?%|(?<![\\d.,])(?<!\\d[ \\u00a0])(?!9 процент)\\d+(?:[,.]\\d+)? процент'], ['(?<![\\d.,])(?<!\\d[ \\u00a0])(?!9\\s?%)\\d+(?:\\.\\d+)?\\s?%|(?<![\\d.,])(?<!\\d[ \\u00a0])(?!9 per ?cent)\\d+(?:\\.\\d+)? per ?cent']), explain: p('Тариф вырастет на 9 %: с 40 до 43,6 норда, то есть на 3,6 ÷ 40 = 0,09.', 'The tariff rises by 9%: from 40 to 43.6 nords, which is 3.6 ÷ 40 = 0.09.') },
        ],
        lede: ['outage'],
        ledeAny: ['tariff'],
        ledeSource: true,
        sources: p(['водоканал'], ['nordwick water|(?:the )?(?:water )?utility|water company']),
        banned: [
          { pattern: p('юбиле|90 лет|девяносто лет', 'anniversar|90 years|ninety years|turns 90'), explain: p('Юбилей водоканала ничего не меняет для читателей: это повод для поздравления, а не новость.', 'The utility’s anniversary changes nothing for readers; it calls for congratulations, not news.') },
          { pattern: p('фирменн|новый сайт|новом сайте|нового сайта|личн\\p{L}* кабинет|удобн', 'brand|new website|personal account|online account|handy'), explain: p('Новый сайт и фирменный стиль — реклама водоканала. Читателю важно, где найти график подвоза воды, а не каким стал сайт.', 'The new website and brand are the utility’s advertising. Readers need to know where to find the water delivery schedule, not what the site looks like.') },
          { pattern: p('одно из самых низких|одним из самых низких|самых низких|самое низкое|самых маленьких', 'one of the smallest|smallest increase|lowest'), explain: p('Сравнение со страной — оценка самого водоканала, и проверить её по пресс-релизу нельзя. Чтобы сравнить, нужны тарифы других городов.', 'The comparison with the country is the utility’s own assessment, and the press release gives no way to check it. A comparison needs other cities’ tariffs.') },
          { pattern: p('непонятн|неясн|все равно|всё равно|раскошел', 'unclear|anyway|still have to pay|fork out'), explain: p('Это догадка или оценка автора. График подвоза водоканал обещает опубликовать на сайте, так и напишите, а о росте тарифа сообщите числами.', 'This is the writer’s guess or judgement. The utility promises to post the delivery schedule on its website: say that, and give the tariff rise in figures.') },
          { pattern: p('благодар|понимани', 'thank|understanding'), explain: p('Благодарность за понимание — слова водоканала, а не сведения для читателя.', 'Thanking residents for their understanding is the utility’s voice, not information for readers.') },
        ],
        bannedLabel: p('Без рекламы и самооценок водоканала', 'No advertising or self-praise from the utility'),
      },
    ],
  };

  // ── 2. Fact and opinion: a rewrite without judgements ────────────────────

  const neutral: WritingTask = {
    id: 'w.neutral',
    title: p('Заметка без оценок', 'A story without judgements'),
    what: p('заметка без оценок, переписанная из пристрастного черновика по записям репортёра', 'a neutral news item rewritten from a biased draft, using the reporter’s notes'),
    rubric: RUBRICS.neutral,
    brief: p(
      'Внештатный автор прислал заметку о бюджете, а репортёр, который был на заседании, — свои записи. Перепишите заметку в новость от 60 до 130 слов: оставьте факты, мнения и обещания припишите тем, кто их высказал, а ярлыки и оценки автора уберите. Сверяйте каждое утверждение с записями репортёра.',
      'A freelance writer has sent in a story about the budget, and the reporter who attended the meeting has sent his notes. Rewrite the story as news of 60 to 130 words: keep the facts, attribute opinions and promises to whoever made them, and cut the writer’s labels and judgements. Check every claim against the reporter’s notes.',
    ),
    materials: [
      {
        id: 'draft',
        title: p('Заметка внештатного автора', 'The freelance writer’s draft'),
        text: p(
          'Скандальный депутат Орлов опять сорвал заседание городского совета. Со скрипом, после трёхчасовой перепалки, совет всё-таки утвердил бюджет на будущий год: за проголосовал 21 депутат из 25. Бюджет получился неудачным: на ремонт дорог выделили жалкие 120 млн нордов. Зато мэр Нильсен пообещал, что новый мост откроют до конца года. Горожане, разумеется, возмущены.',
          'Controversial councillor Orlov has once again derailed a city council meeting. After a three-hour squabble the council grudgingly passed next year’s budget at last: 21 of its 25 members voted in favour. It is a poor budget, with a paltry 120 million nords for road repairs. Mayor Nilsen did at least promise that the new bridge will open before the end of the year. Residents are, of course, outraged.',
        ),
      },
      {
        id: 'notes',
        quotable: true,
        title: p('Записи репортёра с заседания', 'The reporter’s notes from the meeting'),
        text: p(
          'Заседание в среду шло три часа и закончилось голосованием. Депутат Орлов 40 минут выступал против статьи бюджета о дорогах. Бюджет утверждён 21 голосом из 25, против голосовали Орлов и ещё три депутата. На ремонт дорог выделено 120 млн нордов, в прошлом году было 150 млн. Депутат Нина Берг после голосования сказала: «Денег на дороги в этом бюджете слишком мало». Мэр Нильсен сказал журналистам: «Новый мост откроем до конца года». Опросов о бюджете никто не проводил.',
          'Wednesday’s meeting lasted three hours and ended with a vote. Councillor Orlov spoke for 40 minutes against the roads section of the budget. The budget passed by 21 votes to 4; Orlov and three other members voted against. Road repairs get 120 million nords, down from 150 million last year. After the vote councillor Nina Berg said: “There is too little money for roads in this budget.” Mayor Nilsen told reporters: “We will open the new bridge before the end of the year.” Nobody has polled residents about the budget.',
        ),
      },
    ],
    parts: [
      {
        id: 'text',
        label: p('Текст новости', 'Story text'),
        min: 60,
        max: 130,
        facts: [
          { id: 'passed', text: p('Совет утвердил бюджет', 'The council passed the budget'), essential: true, marks: p(['бюджет', 'утверд|принял|принят|одобр|проголосова'], ['budget', 'pass|approv|adopt|vot']) },
          { id: 'vote', text: p('За проголосовал 21 депутат из 25', '21 of 25 voted in favour'), essential: true, marks: p(['21'], ['21|twenty-one']) },
          { id: 'roads', text: p('На ремонт дорог выделено 120 млн нордов', '120 million nords for road repairs'), essential: true, marks: p(['120'], ['120']) },
          { id: 'little', text: p('Денег на дороги мало', 'There is too little money for roads'), marks: p(['мало|недостаточн|жалк|неудачн|скудн|не хватает'], ['too little|not enough|paltry|poor|meagre|meager|insufficient']), explain: p('Что денег мало, считает депутат Нина Берг. Это её мнение, и в новости его приписывают ей.', 'That the money is too little is councillor Nina Berg’s view, and the story attributes it to her.') },
          { id: 'bridge', text: p('Новый мост откроют до конца года', 'The new bridge will open by the end of the year'), marks: p(['мост', 'откро|открыт|заработ'], ['bridge', 'open']), explain: p('Открытие моста — обещание мэра, а не факт: в новости пишут, кто его дал.', 'The bridge opening is the mayor’s promise, not a fact: the story says who made it.') },
          { id: 'disrupt', text: p('Орлов сорвал заседание', 'Orlov derailed the meeting'), wrong: true, marks: p(['сорвал|сорван|срыв|сорвать'], ['derail|disrupt|wreck|sabotag']), explain: p('Заседание не сорвалось: оно шло три часа и закончилось голосованием. Факт в том, что Орлов 40 минут выступал против статьи о дорогах.', 'The meeting was not derailed: it lasted three hours and ended with a vote. The fact is that Orlov spoke for 40 minutes against the roads section.') },
          { id: 'outrage', text: p('Горожане возмущены', 'Residents are outraged'), wrong: true, figure: true, unless: p(['не знаем|неизвестно|опрос\\p{L}* не'], ['no poll|nobody has polled|not known']), marks: p(['горожан|жител|избирател|люди', 'возмущ|недовол|негоду|злы|в ярости|разочарован'], ['residents|people|citizens|voters|townspeople', 'outrag|angry|unhappy|furious|upset|disappointed']), explain: p('Опросов никто не проводил, поэтому редакция не знает, что думают горожане, и писать об их настроении не может.', 'Nobody has polled residents, so there is nothing to base a claim about their mood on.') },
        ],
        opinions: ['little', 'bridge'],
        sources: p(['берг|нильсен|мэр'], ['berg|nilsen|mayor']),
        banned: [
          { pattern: p('скандальн|бурн|всего 120|целых 150|уверенно', 'controversial|scandal|heated|stormy|only 120|a mere|confidently'), explain: p('Ярлык «скандальный» — оценка автора. В новости пишут, что депутат сделал.', 'The label “controversial” is the writer’s judgement. A news story says what the councillor did.') },
          { pattern: p('опять|в очередной раз', 'once again|yet again|as usual'), explain: p('Слово «опять» обвиняет человека в привычке, которую текст не доказывает.', '“Once again” accuses a person of a habit the story does not prove.') },
          { pattern: p('со скрипом|всё-таки|все-таки|наконец|зато', 'grudging|at last|finally|did at least'), explain: p('Эти слова передают отношение автора к решению, а не само решение. Как голосовали, показывают числа: 21 голос из 25 после трёхчасового обсуждения.', 'These words convey the writer’s attitude to the decision, not the decision. The numbers show how the vote went: 21 to 4 after a three-hour debate.') },
          { pattern: p('перепалк|склок|ругань', 'squabbl|bicker|slanging'), explain: p('Трёхчасовое заседание можно описать как спор или обсуждение, а слово «перепалка» оценивает его участников.', 'Three hours of debate is a debate; “squabble” is a judgement.') },
          { pattern: p('жалк|разумеется|конечно', 'paltry|measly|of course|naturally'), explain: p('«Жалкие» и «разумеется» — голос автора. Чтобы читатель понял, много ли 120 млн, сравните с прошлым годом: тогда было 150 млн.', '“Paltry” and “of course” are the writer’s voice. To show whether 120 million is a lot, compare it with last year’s 150 million.') },
        ],
        bannedLabel: p('Без ярлыков и оценок автора', 'No labels or judgements by the writer'),
      },
    ],
  };

  // ── 3. Attribution: a story from five sources ────────────────────────────

  const INSPECTION = p('октябр|акт\\p{L}* осмотр|акт(?:е|а|у|ом)?(?![\\p{L}])', 'october|inspection');
  const NO_ANSWER = p(
    'не ответил|не ответила|без ответа|ответа нет|ответа не|получить комментари[^.]{0,40}не удалось|не удалось получить|не удалось связаться|не прокомментир|не получил\\p{L}* ответ|отказал\\p{L}* от комментар|не дала ответ|не дал ответ',
    "did not respond|could not be reached|could not be contacted|has not responded|hasn't responded|had not responded|had yet to respond|has yet to respond|did not immediately respond|no response|not respond|did not reply|has not replied|no reply|declined to comment|did not answer|has not answered|no answer|did not comment|has not commented",
  );
  const sourcing: WritingTask = {
    id: 'w.sourcing',
    title: p('Новость из нескольких источников', 'A story from several sources'),
    what: p('заметка по нескольким источникам разной надёжности', 'a news item written from several sources of different reliability'),
    rubric: RUBRICS.sourcing,
    brief: p(
      'Утром на крытом рынке обрушилась часть крыши. У вас есть сообщение полиции, разговоры с директором рынка, продавщицей и сотрудником мэрии, ваш запрос в мэрию, на который пока нет ответа, и сообщение из городского чата. Напишите новость от 80 до 160 слов. У каждого важного утверждения должен быть назван источник; источник без имени допустим, если объяснить, почему имя не названо, и не выдать человека подробностями.',
      'This morning part of the market roof collapsed. You have a police statement, conversations with the market’s director, a stallholder and a city hall employee, your request to the city hall press office, still unanswered, and a post in a local group chat. Write a news story of 80 to 160 words. Every important claim must name its source; an unnamed source is acceptable if you explain why the name is withheld and do not give the person away with details.',
    ),
    materials: [
      { id: 'police', quotable: true, title: p('Сообщение пресс-службы полиции Нордвика, среда, 7:30', 'Statement from the Nordwick police press office, Wednesday, 7.30 am'), text: p('Сегодня в 6:10 обрушилась часть крыши крытого рынка на Рыночной площади. Рынок в это время был закрыт, пострадавших нет. Площадь у рынка оцеплена.', 'At 6.10 am today part of the roof of the covered market on Market Square collapsed. The market was closed at the time, and nobody was hurt. The square around the market has been cordoned off.') },
      { id: 'director', quotable: true, title: p('Расшифровка звонка директору рынка Хансу Вику', 'Transcript of a call to Hans Vik, the market’s director'), text: p('Рынок закрыт минимум на две недели, пока инженеры не проверят остальную крышу. Торговцам мы вернём арендную плату за эти дни.', 'The market is closed for at least two weeks, until engineers have checked the rest of the roof. We will refund the stallholders’ rent for those days.') },
      { id: 'trader', quotable: true, title: p('Разговор с продавщицей овощей Ольгой Сунд у оцепления', 'A conversation with Olga Sund, a vegetable seller, at the cordon'), text: p('Я приехала к шести разгружать овощи, услышала треск и успела отбежать к машине.', 'I came at six to unload vegetables, heard a crack and got back to my van in time.') },
      { id: 'insider', quotable: true, title: p('Разговор с сотрудником мэрии', 'A conversation with a city hall employee'), text: p('Сотрудник попросил не называть его имени, потому что не уполномочен говорить с прессой. Он работает в отделе городского имущества, где осмотром рынка занимаются два человека. Вот что он сказал: «В октябре мы осматривали рынок, и в акте было написано, что крышу нужно ремонтировать до зимы».', 'The employee asked not to be named because he is not authorised to speak to the press. He works in the city property department, where two people inspect the market. This is what he said: “We inspected the market in October, and the report said the roof had to be repaired before the winter.”') },
      { id: 'cityhall', title: p('Запрос в пресс-службу мэрии', 'Request to the city hall press office'), text: p('Вы отправили запрос в 8:00 и спросили, проверяли ли осенью рынок и что нашли. К полудню ответа так и не пришло.', 'You sent a request at 8 am asking whether the market had been inspected in the autumn and what was found. By noon there is no answer.') },
      { id: 'chat', quotable: true, title: p('Сообщение в городском чате', 'A post in a local group chat'), text: p('Крыша рухнула из-за снега, который неделю никто не убирал!', 'The roof came down because of snow nobody had cleared for a week!') },
    ],
    parts: [
      {
        id: 'text',
        label: p('Текст новости', 'Story text'),
        min: 80,
        max: 160,
        facts: [
          { id: 'collapse', text: p('Обрушилась крыша рынка', 'The market roof collapsed'), essential: true, marks: p(['крыш|кровл', 'обруш|рухн|провал|упал'], ['roof', 'collaps|cave|caved|fell|gave way|came down']) },
          { id: 'noinjured', text: p('Никто не пострадал', 'Nobody was hurt'), essential: true, marks: p(['никто не пострадал|пострадавших нет|без пострадавших|не пострадал|обошлось без|никого не'], ['nobody was (?:hurt|injured)|no one was (?:hurt|injured)|no-one was|no injur|unhurt|nobody (?:was )?hurt|no one hurt|without injur|no casualties']), explain: p('Об этом сообщила полиция, и в новости это нужно написать со ссылкой на неё.', 'The police said so, and the story must say it, citing them.') },
          { id: 'closed', text: p('Рынок закрыт минимум на две недели', 'The market is closed for at least two weeks'), essential: true, marks: p(['закрыт|закроют|закрыв|не будет работать|не работает', 'две недел|2 недел|14 дней|двух недел'], ['clos|shut', 'two weeks|2 weeks|fortnight|14 days']), explain: p('Срок закрытия назвал директор рынка Ханс Вик.', 'The market’s director, Hans Vik, gave the length of the closure.') },
          { id: 'rent', text: p('Торговцам вернут арендную плату', 'Stallholders will get their rent back'), essential: true, marks: p(['аренд'], ['rent|refund|reimburs']), explain: p('Вернуть торговцам арендную плату обещал директор рынка.', 'The market’s director promised the refund.') },
          { id: 'inspection', text: p('В октябре в акте осмотра было написано, что крышу нужно ремонтировать', 'An October inspection report said the roof needed repairs'), essential: true, marks: [INSPECTION], explain: p('Об акте рассказал сотрудник мэрии. Напишите, что это сотрудник мэрии, но не называйте ни имени, ни отдела.', 'A city hall employee told you about the report. Say he works at the city hall, but give neither his name nor his department.') },
          { id: 'identify', text: p('Подробности, по которым узнают источник', 'Details that identify the source'), wrong: true, figure: true, marks: p(['отдел\\p{L}* (?:городского )?имуществ|имущественн|двух сотрудник|два человека|двое сотрудник'], ['property department|department of (?:city )?property|property office|one of (?:the )?two|two people']), explain: p('По отделу, где рынок осматривают два человека, сотрудника легко узнать. Пишите «сотрудник мэрии».', 'A department where two people inspect the market gives the employee away. Write “a city hall employee”.') },
          { id: 'cause', text: p('Причина обрушения', 'The cause of the collapse'), marks: p(['причин'], ['cause']), explain: p('Даже то, что причину пока не установили, кто-то сообщил. Скажите кто, например «полиция причину пока не называет».', 'Even “the cause is not yet known” comes from someone. Say who, as in “the police have not yet given a cause”.') },
          { id: 'outed', text: p('Анонимный источник выдан подробностями', 'The unnamed source is given away by details'), wrong: true, marks: p(['(?:занима|отвеча|провод|проверя|осматрива|участвова)\\p{L}* (?:\\p{L}+ ){0,2}(?:осмотр|проверк|рын)|(?:осматривал|проверял)\\p{L}* рын|два человека'], ['(?:inspect|in charge of|responsible for|carried out|took part)\\p{L}*[^.]{0,30}(?:inspection|market)|two people']), explain: p('Осмотром рынка занимаются два человека, так что по такому описанию источника легко вычислить. Хватит места работы, например «сотрудник отдела городского имущества».', 'Only two people inspect the market, so this description gives the source away. The workplace is enough, as in “an official in the city property department”.') },
          { id: 'snow', text: p('Крыша рухнула из-за снега', 'Snow brought the roof down'), wrong: true, marks: p(['снег|снега|снегу|снегом', 'из-за|причин|под тяжест|не убира|не чистил|не убрал'], ['snow', 'because|cause|weight|cleared|due to|led to']), explain: p('Причину обрушения пока никто не установил, а о снеге пишут только в чате. Если упоминаете эту версию, скажите, что она не подтверждена.', 'Nobody has established the cause yet; only the chat mentions snow. If you mention that version, say it is unconfirmed.') },
        ],
        lede: ['collapse'],
        ledeSource: true,
        sources: p(['полици|пресс-служб|директор|вик|сунд|продав'], ['police|press office|director|vik|sund|seller|stallholder']),
        attributed: ['noinjured', 'closed', 'rent', 'inspection', 'cause'],
        needs: [
          {
            id: 'anon',
            if: INSPECTION,
            then: p('не уполномоч|не имеет права|не разреш|не вправе|не может говорить|не позволя|запрещ|боится|опасается', "not authori[sz]ed|not allowed|not permitted|no authority|cannot speak|can't speak|forbidden|fear|afraid"),
            label: p('Объяснено, почему источник не назван', 'It is explained why the source is unnamed'),
            explain: p('Если источник не назван, читателю нужно знать почему. Причину сотрудник назвал сам, она есть в материалах.', 'If a source is unnamed, readers need to know why. The employee gave the reason himself; it is in the materials.'),
          },
          {
            id: 'cityhall',
            if: INSPECTION,
            then: NO_ANSWER,
            label: p('Сказано, ответила ли мэрия на запрос', 'The story says whether the city hall answered'),
            explain: p('Сотрудник говорит о проверке, за которую отвечает мэрия. Читатель должен знать, что пресс-служба мэрии на запрос не ответила.', 'The employee describes an inspection the city hall is responsible for. Readers need to know that its press office has not answered the request.'),
          },
        ],
        banned: [{ pattern: p('эксперты считают|по данным источников|источники сообщают|по некоторым данным|по имеющимся данным|как известно|говорят, что|по слухам', 'experts (?:say|believe|think)|sources say|according to sources|it is said|as is well known|rumour has it|reportedly|some say'), explain: p('Размытая ссылка не говорит читателю, кто сообщил сведения. Назовите источник или объясните, почему он без имени.', 'A vague reference does not tell readers who supplied the information. Name the source, or explain why it is unnamed.') }],
        bannedLabel: p('Без размытых ссылок', 'No vague sourcing'),
      },
    ],
  };

  // ── 4. Quotes: a story from a transcript ─────────────────────────────────

  const quotes: WritingTask = {
    id: 'w.quotes',
    title: p('Новость по расшифровке выступления', 'A story from a transcript'),
    what: p('заметка с прямой и косвенной речью по расшифровке разговора', 'a news item with direct and indirect speech written from a transcript'),
    rubric: RUBRICS.quotes,
    brief: p(
      'Директор департамента транспорта Пол Ли рассказал в городском совете о новой трамвайной линии. Напишите новость от 70 до 150 слов. В ней должна быть хотя бы одна прямая цитата в кавычках, слово в слово, а числа и сухие сведения передайте пересказом. Следите, чтобы ни цитата, ни пересказ не меняли смысла сказанного.',
      'Paul Lee, head of the transport department, spoke to the city council about the new tram line. Write a news story of 70 to 150 words: at least one direct quote in quotation marks, word for word, with figures and dry facts in indirect speech. Make sure neither the quote nor the paraphrase changes the meaning of what he said.',
    ),
    materials: [
      {
        id: 'transcript',
        quotable: true,
        title: p('Расшифровка выступления Пола Ли на слушаниях в городском совете', 'Transcript of Paul Lee’s remarks at a city council hearing'),
        text: p(
          'Новую трамвайную линию в Заречье мы запустим в сентябре, если подрядчик получит рельсы до конца мая. Рельсы застряли на таможне, и я не могу сейчас назвать точную дату. Я не говорю, что проект провалился. Я говорю, что сентябрь — это срок в лучшем случае, а не обещание. Стоимость линии не изменилась, это по-прежнему 2,1 млрд нордов. Жители Заречья ждут трамвай восемь лет, и я понимаю их раздражение.',
          'We will launch the new tram line to Riverside in September if the contractor gets the rails by the end of May. The rails are held up at customs, and I cannot give an exact date now. I am not saying the project has failed. I am saying that September is the best case, not a promise. The cost of the line has not changed; it is still 2.1 billion nords. Riverside residents have been waiting for the tram for eight years, and I understand their frustration.',
        ),
      },
    ],
    parts: [
      {
        id: 'text',
        label: p('Текст новости', 'Story text'),
        min: 70,
        max: 150,
        quotes: 1,
        facts: [
          { id: 'sept', text: p('Линию могут запустить в сентябре', 'The line may launch in September'), essential: true, marks: p(['сентябр'], ['september']) },
          { id: 'rails', text: p('Всё зависит от рельсов, которые задерживаются на таможне', 'It depends on the rails held up at customs'), essential: true, marks: p(['рельс'], ['rail']) },
          { id: 'cost', text: p('Стоимость линии не изменилась: 2,1 млрд нордов', 'The cost is unchanged at 2.1 billion nords'), essential: true, marks: p(['2[,.]1'], ['2\\.1']) },
          { id: 'speaker', text: p('Назван тот, кто говорит: директор департамента транспорта Пол Ли', 'The speaker is named: Paul Lee, head of the transport department'), essential: true, marks: p(['пол\\p{L}* ли(?![\\p{L}])|директор\\p{L}* департамент\\p{L}* транспорт|глав\\p{L}* департамент\\p{L}* транспорт'], ['lee']) },
          { id: 'firm', text: p('Ли пообещал сентябрь', 'Lee promised September'), wrong: true, figure: true, marks: p(['сентябр', 'пообещ|обеща|гарантир|заверил|тв[её]рдо|точно(?![\\p{L}])|наверняка'], ['september', 'promis|guarantee|assur|firm|certain|definitely']), unless: p(['не обещ|не обещани|лучш\\p{L}* случа|если (?:подрядчик|рельс)|при условии|не может|не мог|не уверен|не стал обещать|не гарантир'], ["not (?:a )?promis|could not say|cannot say|can't say|couldn't say|not certain|not sure|best case|if (?:the )?(?:contractor|rails?)|provided|cannot give|can't give|no guarantee|would not promise|wouldn't promise|could not guarantee|couldn't guarantee|declined to promise|no firm|not (?:a )?firm|refused to promise"]), explain: p('Ли подчеркнул, что сентябрь — срок в лучшем случае, а не обещание. Пересказ, в котором он «пообещал» сентябрь, искажает его слова.', 'Lee stressed that September is the best case, not a promise. A paraphrase in which he “promised” September distorts his words.') },
          { id: 'failed', text: p('Проект провалился', 'The project has failed'), wrong: true, figure: true, marks: p(['провал|провалил|крах|неудач'], ['fail|flop|fiasco']), unless: p(['не говор|не считает|не провал|не утвержда|отрица|отверг|не назвал'], ["not saying|isn't saying|did not say|didn't say|denied|not failed|has not failed|hasn't failed|rejected|not a failure|if (?:the )?contractor|fails? to get|fails? to receive"]), explain: p('Ли сказал обратное: «Я не говорю, что проект провалился».', 'Lee said the opposite: “I am not saying the project has failed.”') },
          { id: 'costup', text: p('Линия подорожала', 'The line costs more'), wrong: true, figure: true, marks: p(['стоимост|смет|подорож', 'вырос|увелич|подорож|выше'], ['cost|price|budget', 'rise|rose|grow|grew|increas|higher']), unless: p(['не измен|не вырос|прежн|не увелич|не подорож'], ["not changed|has not changed|hasn't changed|had not changed|unchanged|still|not risen|did not rise|not increased|had not increased|has not increased|not gone up|has not gone up|hadn't gone up|not go up"]), explain: p('Стоимость линии не изменилась: по-прежнему 2,1 млрд нордов.', 'The cost of the line has not changed: it is still 2.1 billion nords.') },
          { id: 'costwrong', text: p('Неверная стоимость', 'A wrong cost'), wrong: true, figure: true, marks: p(['(?<![\\d.,])(?<!\\d[ \\u00a0])(?!2[,.]1)\\d+(?:[,.]\\d+)? (?:млрд|миллиард)'], ['(?<![\\d.,])(?<!\\d[ \\u00a0])(?!2\\.1)\\d+(?:\\.\\d+)? billion']), explain: p('Линия стоит 2,1 млрд нордов.', 'The line costs 2.1 billion nords.') },
        ],
        distortions: [
          { marks: p(['запустим в сентябре'], ['launch', 'in september']), unless: p(['если|при условии|только когда|лучш\\p{L}* случа|не обещ'], ['if |provided|only when|best case|not a promise']), scope: 'sentence', explain: p('Ли назвал сентябрь только при условии, что подрядчик получит рельсы до конца мая, и подчеркнул, что это срок в лучшем случае, а не обещание. Условие должно стоять рядом с цитатой.', 'Lee offered September only if the contractor gets the rails by the end of May, and called it the best case. The condition must stand next to the quote.') },
          { marks: p(['проект провалился'], ['project has failed']), unless: p(['не говорю'], ['not saying']), scope: 'quote', explain: p('Без слов «я не говорю» цитата утверждает обратное тому, что сказал Ли.', 'Without “I am not saying” the quote asserts the opposite of what Lee said.') },
        ],
      },
    ],
  };

  // ── 5. The lede: three weak ledes rewritten ──────────────────────────────

  const ledes: WritingTask = {
    id: 'w.ledes',
    title: p('Три слабых лида', 'Three weak ledes'),
    what: p('три лида, переписанные из слабых', 'three news ledes rewritten from weak ones'),
    rubric: RUBRICS.ledes,
    brief: p(
      'Перед вами три слабых лида и факты, из которых они написаны. Перепишите каждый в прямой лид от 12 до 40 слов: главное в начале, источник назван, без вопроса к читателю и без подробностей, которые ничего не меняют.',
      'Here are three weak ledes and the facts behind them. Rewrite each as a straight lede of 12 to 40 words: the news first, the source named, no question to the reader and no details that change nothing.',
    ),
    materials: [
      { id: 'weak1', title: p('Слабый лид 1', 'Weak lede 1'), text: p('В четверг в администрации Нордвика состоялось заседание комиссии по транспорту, на котором обсуждались различные вопросы, в том числе вопрос о ночных автобусах.', 'On Thursday a meeting of the transport committee took place at Nordwick city hall, at which various matters were discussed, among them the question of night buses.') },
      { id: 'facts1', title: p('Что решила комиссия: выписка из протокола', 'What the committee decided, from the minutes'), text: p('Комиссия по транспорту городского совета в четверг единогласно решила, что с 1 мая по пятницам и субботам в городе будут работать четыре ночных автобусных маршрута, с полуночи до 5 утра.', 'On Thursday the city council’s transport committee decided unanimously that from 1 May four night bus routes would run on Fridays and Saturdays, from midnight to 5 am.') },
      { id: 'weak2', title: p('Слабый лид 2', 'Weak lede 2'), text: p('Знаете ли вы, сколько деревьев посадили в Нордвике этой весной?', 'Do you know how many trees were planted in Nordwick this spring?') },
      { id: 'facts2', title: p('Сообщение городской службы озеленения', 'Statement from the city parks service'), text: p('Этой весной в Нордвике посадили 3200 деревьев, вдвое больше, чем прошлой весной, когда посадили 1600. Больше всего деревьев, 1100, посадили в Заречье.', 'This spring 3,200 trees were planted in Nordwick, twice as many as last spring, when 1,600 were planted. The most, 1,100, went into Riverside.') },
      { id: 'weak3', title: p('Слабый лид 3', 'Weak lede 3'), text: p('В большом зале Дома культуры на улице Лип, отремонтированном в 2019 году, где обычно выступает городской оркестр и проходят выпускные вечера, в понедельник выступил директор городской больницы Тор Хольм, который сообщил, что с 1 апреля приёмное отделение больницы будет закрыто по ночам.', 'In the main hall of the Lime Street Arts Centre, refurbished in 2019, where the city orchestra usually plays and school proms are held, the director of the city hospital, Tor Holm, spoke on Monday and said that from 1 April the hospital’s emergency department will close at night.') },
      { id: 'facts3', title: p('Из выступления Тора Хольма', 'From Tor Holm’s speech'), text: p('С 1 апреля приёмное отделение будет закрыто с 22:00 до 8:00, потому что в больнице не хватает врачей для ночных дежурств. Ночью скорая будет возить больных в больницу соседнего Эльвсбю, а до неё 40 километров.', 'From 1 April the emergency department will be closed from 10 pm to 8 am because the hospital is short of night doctors. At night ambulances will take patients to the hospital in neighbouring Elvsby, 40 kilometres away.') },
    ],
    parts: [
      {
        id: 'night',
        label: p('Новый лид 1: ночные автобусы', 'New lede 1: night buses'),
        min: 12,
        max: 40,
        facts: [
          { id: 'buses', text: p('Будут ходить ночные автобусы', 'Night buses will run'), essential: true, marks: p(['ночн', 'автобус|маршрут'], ['night', 'bus|route']) },
          { id: 'may', text: p('С 1 мая', 'From 1 May'), essential: true, marks: p(['мая'], ['1 may|may 1|from may|in may']) },
          { id: 'cancel', text: p('Маршруты отменяют', 'The routes are cancelled'), wrong: true, figure: true, marks: p(['отмен|прекрат|не будут ходить|не будут работать|закро'], ['cancel|scrap|axe|stop running|will not run|won\'t run']), explain: p('Комиссия решила пустить ночные маршруты, а не отменить их.', 'The committee decided to start night routes, not to cancel them.') },
          { id: 'routesnum', text: p('Неверное число маршрутов', 'A wrong number of routes'), wrong: true, figure: true, marks: p(['(?:два|три|пять|шесть|семь|восемь|[235-9]|1\\d) (?:ночн\\p{L}* )?(?:автобусн\\p{L}* )?маршрут'], ['(?:two|three|five|six|seven|eight|[235-9]|1\\d) (?:night )?(?:bus )?routes']), explain: p('Маршрутов четыре.', 'There are four routes.') },
          { id: 'fourbuses', text: p('Четыре ночных автобуса', 'Four night buses'), wrong: true, figure: true, marks: p(['(?:четыре|4) ночн\\p{L}* автобус(?!н)'], ['(?:four|4) night buses']), explain: p('Комиссия решила пустить четыре ночных маршрута, а не четыре автобуса: на маршруте может работать и несколько машин.', 'The committee approved four night routes, not four buses: a route may have several buses on it.') },
        ],
        lede: ['buses'],
        ledeSource: true,
        sources: p(['комисси|совет'], ['committee|commission|council']),
        banned: [{ pattern: p('долгожданн|с гордостью|самых красив|наконец|радостн|к счастью|к сожалению', 'long-awaited|proudly|most beautiful|at last|finally|happily|sadly|unfortunately'), explain: p('Оценочные слова в лиде — голос автора. Сообщите факт, а оценку оставьте читателю или приведите её со ссылкой на того, кто её дал.', 'Judgement words in a lede are the writer’s voice. State the fact and leave the judgement to readers, or quote whoever made it.') }, { pattern: p('состоял|различн|в том числе|рассматрива|рассмотрел|обсудил|обсуждал|прошл\\p{L}* заседани|заседани\\p{L}* прошл', 'was held|took place|held a meeting|various|among (?:them|other)|considered|discussed'), explain: p('Лид-календарь сообщает, что заседание прошло, а читателю нужно знать, что на нём решили.', 'A calendar lede says that a meeting happened; readers need to know what it decided.') }],
        bannedLabel: p('Не лид-календарь', 'Not a calendar lede'),
      },
      {
        id: 'trees',
        label: p('Новый лид 2: деревья', 'New lede 2: trees'),
        min: 12,
        max: 40,
        noQuestion: true,
        facts: [
          { id: 'trees', text: p('Посадили деревья', 'Trees were planted'), essential: true, marks: p(['дерев|саженц'], ['tree']) },
          { id: 'count', text: p('3200 деревьев', '3,200 trees'), essential: true, marks: p(['3 ?200|3[,.]2 тысяч'], ['3,?200']) },
          { id: 'notplanted', text: p('Деревья не посадили', 'The trees were not planted'), wrong: true, figure: true, marks: p(['не посадил|не высадил|не посажен|меньше'], ['not planted|were not|fewer|less than']), explain: p('Этой весной посадили 3200 деревьев, вдвое больше, чем прошлой.', 'This spring 3,200 trees were planted, twice as many as last spring.') },
          { id: 'times', text: p('Неверное сравнение', 'A wrong comparison'), wrong: true, figure: true, marks: p(['втрое|в три раза|в 3 раза|вчетверо|в четыре раза|в полтора раза'], ['three times|threefold|four times|fourfold|half as many again']), explain: p('Деревьев стало вдвое больше: 3200 вместо 1600.', 'Twice as many: 3,200 instead of 1,600.') },
        ],
        lede: ['trees', 'count'],
        ledeSource: true,
        sources: p(['служб\\p{L}* озеленени|озеленени'], ['parks service|parks department|landscaping']),
        banned: [{ pattern: p('долгожданн|с гордостью|самых красив|наконец|радостн|к счастью|к сожалению', 'long-awaited|proudly|most beautiful|at last|finally|happily|sadly|unfortunately'), explain: p('Оценочные слова в лиде — голос автора. Сообщите факт, а оценку оставьте читателю или приведите её со ссылкой на того, кто её дал.', 'Judgement words in a lede are the writer’s voice. State the fact and leave the judgement to readers, or quote whoever made it.') }, { pattern: p('знаете ли|угадайте|как вы думаете|вы удивитесь', "do you know|guess|ever wondered|you'll be surprised|you will be surprised"), explain: p('Читатель пришёл за ответом, а не за загадкой. Назовите число сразу.', 'Readers came for an answer, not a riddle. Give the number straight away.') }],
        bannedLabel: p('Не лид-загадка', 'Not a riddle lede'),
      },
      {
        id: 'er',
        label: p('Новый лид 3: приёмное отделение', 'New lede 3: the emergency department'),
        min: 12,
        max: 40,
        facts: [
          { id: 'closed', text: p('Приёмное отделение закроют', 'The emergency department will close'), essential: true, marks: p(['приёмн|приемн|неотложн', 'закр|не будет работать|не будет принимать|перестан'], ['emergency|a&e|casualty', 'clos|shut|stop']) },
          { id: 'night', text: p('По ночам', 'At night'), essential: true, marks: p(['ноч'], ['night|overnight']) },
          { id: 'april', text: p('С 1 апреля', 'From 1 April'), essential: true, marks: p(['апрел'], ['april']) },
          { id: 'elvsby', text: p('Закрывается больница Эльвсбю', 'The Elvsby hospital closes'), wrong: true, figure: true, marks: p(['эльвсбю', 'закр'], ['elvsby', 'clos|shut']), unless: p(['скор|вез|возить|отвез|достав|направ|соседн'], ['ambulance|take|taken|sent|neighbouring']), explain: p('Закрывается по ночам приёмное отделение городской больницы Нордвика, а больных будут возить в Эльвсбю.', 'It is the Nordwick city hospital’s emergency department that closes at night; patients will be taken to Elvsby.') },
          { id: 'money', text: p('Неверная причина', 'A wrong reason'), wrong: true, figure: true, marks: p(['денег|финанс|бюджет|экономи'], ['money|funding|budget|cost']), explain: p('Причина — нехватка врачей для ночных дежурств, а не денег.', 'The reason is a shortage of doctors for night shifts, not money.') },
        ],
        lede: ['closed', 'night'],
        ledeSource: true,
        sources: p(['хольм|больниц'], ['holm|hospital']),
        banned: [{ pattern: p('долгожданн|с гордостью|самых красив|наконец|радостн|к счастью|к сожалению', 'long-awaited|proudly|most beautiful|at last|finally|happily|sadly|unfortunately'), explain: p('Оценочные слова в лиде — голос автора. Сообщите факт, а оценку оставьте читателю или приведите её со ссылкой на того, кто её дал.', 'Judgement words in a lede are the writer’s voice. State the fact and leave the judgement to readers, or quote whoever made it.') }, { pattern: p('зал|дом\\p{L}* культур|2019|отремонтирован|выпускн|оркестр', 'main hall|arts centre|2019|refurbish|orchestra|graduation'), explain: p('Где выступал директор и когда ремонтировали зал, читателю неважно. Главное — что приёмное отделение закроют по ночам.', 'Where the director spoke and when the hall was refurbished do not matter to readers. The news is that the emergency department will close at night.') }],
        bannedLabel: p('Главное не спрятано за подробностями', 'The news is not buried in detail'),
      },
    ],
  };

  // ── 6. Structure: a whole story with a cut test ──────────────────────────

  const structure: WritingTask = {
    id: 'w.structure',
    title: p('Новость, которую можно сократить', 'A story that can be cut'),
    what: p('новость из нескольких абзацев в порядке перевёрнутой пирамиды', 'a news story of several paragraphs in inverted pyramid order'),
    rubric: RUBRICS.structure,
    brief: p(
      'Совет запретил грузовикам въезд в Старый город днём. Напишите новость от 150 до 260 слов, не меньше чем из четырёх абзацев, и начинайте каждый абзац с новой строки. Дайте хотя бы одну прямую цитату из материалов, слово в слово. Расставьте сведения по убыванию важности: после проверки тренажёр будет сокращать текст снизу и покажет, что пропадает с каждым абзацем.',
      'The council has banned lorries from the Old Town in the daytime. Write a news story of 150 to 260 words in at least four paragraphs, starting each paragraph on a new line. Include at least one direct quote from the materials, word for word. Put the information in order of importance: after the check the trainer cuts the story from the bottom and shows what each cut loses.',
    ),
    materials: [
      { id: 'decision', quotable: true, title: p('Решение городского совета, 12 апреля', 'City council decision, 12 April'), text: p('С 1 июня грузовым автомобилям с разрешённой максимальной массой более 3,5 тонны запрещается въезд в Старый город с 7:00 до 20:00. Магазины Старого города смогут получать товары с 20:00 до 7:00. Запрет не касается скорой помощи, пожарных машин и мусоровозов. За нарушение назначается штраф 5000 нордов. За решение проголосовали 17 депутатов, против — 8.', 'From 1 June lorries over 3.5 tonnes are banned from the Old Town between 7 am and 8 pm. Old Town shops may take deliveries between 8 pm and 7 am. The ban does not apply to ambulances, fire engines or refuse lorries. Breaking it carries a fine of 5,000 nords. Seventeen councillors voted for the decision and eight against.') },
      { id: 'weber', quotable: true, title: p('Карл Вебер, председатель транспортной комиссии совета', 'Karl Weber, chair of the council’s transport committee'), text: p('В прошлом году грузовики в Старом городе стали причиной девяти аварий с пешеходами. Улицы там узкие, тротуаров почти нет.', 'Last year lorries caused nine accidents involving pedestrians in the Old Town. The streets there are narrow, and there are hardly any pavements.') },
      { id: 'korn', quotable: true, title: p('Мия Корн, председатель ассоциации торговцев Старого города', 'Mia Korn, chair of the Old Town traders’ association'), text: p('Ночные разгрузки обойдутся нам дороже, а платить продавцам за ночную работу магазины не готовы.', 'Night deliveries will cost us more, and shops cannot afford to pay staff for night work.') },
      { id: 'archive', title: p('Справка из архива редакции', 'From the newsroom archive'), text: p('Запрет на въезд грузовиков в Старый город совет обсуждает с 2021 года. В соседнем Эльвсбю такой запрет действует с 2018 года.', 'The council has been discussing a lorry ban for the Old Town since 2021. Neighbouring Elvsby has had such a ban since 2018.') },
    ],
    parts: [
      {
        id: 'text',
        label: p('Текст новости', 'Story text'),
        min: 150,
        max: 260,
        paragraphs: 4,
        quotes: 1,
        facts: [
          { id: 'ban', text: p('Грузовикам запретили въезд', 'Lorries are banned'), essential: true, marks: p(['грузов|фур', 'запрет|запрещ|не смогут въезжать|не пустят|закрыт\\p{L}* (?:для|въезд)'], ['lorr|truck|hgv|heavy goods', 'ban|barred|prohibit|not be allowed|no longer (?:be )?allowed|closed to']) },
          { id: 'oldtown', text: p('В Старый город', 'From the Old Town'), essential: true, marks: p(['стар\\p{L}* город|центр'], ['old town|old city|centre|center']) },
          { id: 'when', text: p('С 1 июня', 'From 1 June'), essential: true, marks: p(['июн'], ['june']) },
          { id: 'shops', text: p('Магазины будут получать товары ночью', 'Shops will take deliveries at night'), essential: true, marks: p(['магазин|торгов|разгруз|товар|достав', 'ноч|вечер|получать товар|принимать товар|завоз|разгруж'], ['shop|store|trader|retailer|deliver', 'night|evening|take deliveries|receive goods|unload']) },
          { id: 'fine', text: p('Штраф 5000 нордов', 'A fine of 5,000 nords'), essential: true, marks: p(['5 ?000|пять тысяч'], ['5,?000|five thousand']) },
          { id: 'reason', text: p('Причина: девять аварий с пешеходами', 'The reason: nine accidents with pedestrians'), essential: true, marks: p(['авари|пешеход|дтп'], ['accident|crash|pedestrian']), explain: p('Причину решения, девять аварий с пешеходами, назвал председатель транспортной комиссии Карл Вебер.', 'Karl Weber, chair of the transport committee, gave the reason: nine accidents involving pedestrians.') },
          { id: 'traders', text: p('Мнение торговцев', 'The traders’ view'), essential: true, marks: p(['корн|ассоциаци|торговц'], ['korn|association|traders']) },
          { id: 'background', text: p('Предыстория: запрет обсуждают с 2021 года, а в Эльвсбю такой запрет действует с 2018 года', 'Background: discussed since 2021, Elvsby has had a ban since 2018'), marks: p(['2021|2018|эльвсбю'], ['2021|2018|elvsby']) },
          { id: 'costly', text: p('Ночные разгрузки обойдутся дороже', 'Night deliveries will cost more'), marks: p(['дороже|подорожа|убыт'], ['cost (?:us |them )?more|more expensive|costlier|dearer|losses|push(?:es)? up (?:the )?costs?|rais(?:e|es|ing) (?:the )?costs?|higher costs']), explain: p('Что ночные разгрузки обойдутся дороже, считают торговцы. Это их мнение, и в новости его приписывают Мие Корн.', 'That night deliveries will cost more is the traders’ view; the story attributes it to Mia Korn.') },
          { id: 'ready', text: p('Магазины готовы платить за ночную работу', 'Shops are ready to pay for night work'), wrong: true, figure: true, marks: p(['готов\\p{L}* (?:платить|оплачивать)|соглас\\p{L}* платить'], ['willing to pay|ready to pay|can afford|agree\\p{L}* to pay']), unless: p(['не готов|не соглас'], ['not|cannot|can\'t|unwilling']), explain: p('Мия Корн сказала обратное: магазины не готовы платить продавцам за ночную работу.', 'Mia Korn said the opposite: shops cannot afford to pay staff for night work.') },
          { id: 'unanimous', text: p('Решение приняли единогласно', 'The decision was unanimous'), wrong: true, figure: true, marks: p(['единоглас'], ['unanimous']), explain: p('За решение проголосовали 17 депутатов, против — 8: это не единогласие и даже не «почти».', 'Seventeen voted for and eight against: that is neither unanimous nor nearly so.') },
          { id: 'accidents', text: p('Неверное число аварий', 'A wrong number of accidents'), wrong: true, figure: true, marks: p(['девяност|(?<!\\d)(?!9 )\\d+ авари|десятк\\p{L}* авари|сотн\\p{L}* авари'], ['ninety|(?<![\\d,])(?!9 )\\d+ accidents|dozens of accidents|hundreds of accidents']), explain: p('Аварий с пешеходами было девять.', 'There were nine accidents involving pedestrians.') },
          { id: 'lives', text: p('Выдуманное следствие', 'An invented consequence'), wrong: true, figure: true, marks: p(['спас\\p{L}* (?:\\p{L}+ )?жизн'], ['save (?:\\p{L}+ )?lives']), explain: p('В материалах никто не говорит, сколько жизней спасёт запрет. Это догадка автора.', 'Nobody in the materials says how many lives the ban will save. It is the writer’s guess.') },
          { id: 'verdict', text: p('Оценка решения', 'A verdict on the decision'), marks: p(['назрел|оправдан|правильн\\p{L}* решени|разорит|разорени|возмущ|в ярости|давно пора'], ['overdue|justified|right decision|ruin|furious|outrag|about time']), explain: p('Хорошо ли решение и разорит ли оно торговцев — мнения. В новости их приписывают тем, кто их высказал, например Карлу Веберу или Мие Корн.', 'Whether the decision is right and whether it will ruin traders are opinions. The story attributes them to whoever voiced them, such as Karl Weber or Mia Korn.') },
          { id: 'finewrong', text: p('Неверный штраф', 'A wrong fine'), wrong: true, figure: true, marks: p(['(?<![\\d.,])(?<!\\d[ \\u00a0])(?!5 ?000)\\d{1,3}(?: ?\\d{3})? норд'], ['(?<![\\d.,])(?<!\\d[ \\u00a0])(?!5,?000)\\d{1,3}(?:,?\\d{3})? nords']), explain: p('Штраф составляет 5000 нордов.', 'The fine is 5,000 nords.') },
          { id: 'weightwrong', text: p('Неверная масса', 'A wrong weight'), wrong: true, figure: true, marks: p(['(?<![\\d.,])(?<!\\d[ \\u00a0])(?!3[,.]5)\\d+(?:[,.]\\d+)? тонн'], ['(?<![\\d.,])(?<!\\d[ \\u00a0])(?!3\\.5)\\d+(?:\\.\\d+)?[ -]?(?:tonnes?|tons?)']), explain: p('Запрет касается грузовиков массой больше 3,5 тонны.', 'The ban covers lorries over 3.5 tonnes.') },
        ],
        lede: ['ban'],
        ledeSource: true,
        sources: p(['совет'], ['council']),
        attributed: ['reason'],
        opinions: ['costly', 'verdict'],
        top: [{ facts: ['ban', 'oldtown', 'when'], within: 2 }, { facts: ['shops'], within: 3 }],
        last: { facts: ['background'], within: 2 },
      },
    ],
  };

  // ── 7. Numbers: a story from police figures ──────────────────────────────

  const numbers: WritingTask = {
    id: 'w.numbers',
    title: p('Новость с числами', 'A story with numbers'),
    what: p('заметка по таблице с цифрами полиции', 'a news item written from a table of police figures'),
    rubric: RUBRICS.numbers,
    brief: p(
      'Полиция прислала справку о кражах из квартир за первое полугодие 2025 и 2026 годов. Напишите новость от 70 до 150 слов. В ней должны быть три вещи: как изменилось число краж во всём городе, в каком районе больше всего краж в расчёте на 1000 жителей в первом полугодии 2026 года и как изменилась доля раскрытых краж. Посчитайте сами, калькулятор можно взять любой.',
      'The police have sent figures on burglaries in the first half of 2025 and the first half of 2026. Write a news item of 70 to 150 words. It must say three things: how the number of burglaries changed across the city, which district had the most burglaries per 1,000 residents in the first half of 2026, and how the share of solved burglaries changed. Do the sums yourself; any calculator will do.',
    ),
    materials: [
      {
        id: 'police',
        quotable: true,
        title: p('Справка полиции Нордвика: кражи из квартир в первом полугодии', 'Nordwick police figures: burglaries in the first half of the year'),
        text: p(
          'Заречье: 18 000 жителей, 36 краж в первом полугодии 2025 года и 45 краж в первом полугодии 2026 года.\nСтарый город: 6000 жителей, 3 кражи и 6 краж.\nСеверный район: 40 000 жителей, 60 краж и 52 кражи.\nВесь город: 64 000 жителей, 99 краж и 103 кражи.\nПолиция раскрыла 30 % краж первого полугодия 2025 года и 24 % краж первого полугодия 2026 года.',
          'Riverside: 18,000 residents, 36 burglaries in the first half of 2025 and 45 in the first half of 2026.\nOld Town: 6,000 residents, 3 burglaries and 6 burglaries.\nNorth district: 40,000 residents, 60 burglaries and 52 burglaries.\nWhole city: 64,000 residents, 99 burglaries and 103 burglaries.\nThe police solved 30% of the burglaries of the first half of 2025 and 24% of those of the first half of 2026.',
        ),
      },
    ],
    parts: [
      {
        id: 'text',
        label: p('Текст новости', 'Story text'),
        min: 70,
        max: 150,
        facts: [
          { id: 'total', text: p('Во всём городе краж стало 103 вместо 99, на 4 % больше', 'Citywide, 103 burglaries instead of 99, up 4%'), essential: true, marks: p(['103|4\\s?%|4 процент|четыре процент'], ['103|4\\s?%|4 per ?cent|four per ?cent']) },
          { id: 'rate', text: p('В Заречье 2,5 кражи на 1000 жителей, больше всех', 'Riverside has 2.5 burglaries per 1,000 residents, the most'), essential: true, marks: p(['2[,.]5', '1 ?000|тысяч'], ['2\\.5', '1,?000|thousand']) },
          { id: 'zar', text: p('Район с наибольшим числом краж на жителя — Заречье', 'The district with the highest rate is Riverside'), essential: true, marks: p(['заречь'], ['riverside']) },
          { id: 'detect', text: p('Доля раскрытых краж упала с 30 до 24 %, на 6 процентных пунктов', 'The share solved fell from 30% to 24%, by 6 percentage points'), essential: true, marks: p(['6 (?:процентн\\p{L}* пункт|п\\.\\s?п|пункт)|шесть (?:процентн|пункт)|30\\s?%? до 24|24\\s?%? с 30|24\\s?%[^.]{0,60}30\\s?%|30\\s?%[^.]{0,60}24\\s?%'], ['6 percentage points?|six percentage points?|6 (?:pp|p\\.p\\.|points?)|six points?|30%? to 24|30 per ?cent to 24|24%? from 30|24 per ?cent from 30|24%[^.]{0,60}30%|30%[^.]{0,60}24%']) },
          { id: 'source', text: p('Назван источник данных — полиция', 'The source of the figures, the police, is named'), essential: true, marks: p(['полици'], ['police']) },
          { id: 'detectwrong', text: p('Раскрываемость упала на 6 %', 'Solved share fell by 6%'), wrong: true, figure: true, marks: p(['6\\s?%|6 процент(?!н)|шесть процент(?!н)'], ['6\\s?%|6 per ?cent(?!age)|six per ?cent(?!age)']), explain: p('Доля раскрытых краж упала с 30 до 24 %, то есть на 6 процентных пунктов, или на 20 %. «На 6 %» здесь ошибка.', 'The share of solved burglaries fell from 30% to 24%, by 6 percentage points, or by 20%. “By 6%” is wrong here.') },
          { id: 'olddouble', text: p('В Старом городе краж стало вдвое больше', 'Old Town burglaries doubled'), wrong: true, figure: true, marks: p(['стар\\p{L}* город', 'вдвое|в два раза|в 2 раза|на 100\\s?%|удвоил'], ['old town', 'doubl|twice|two-?fold|100\\s?%|100 per ?cent']), unless: p(['тр[её]х|(?<!\\d)3 (?:краж|случа)|(?<!\\d)3 до 6|шест\\p{L}* вместо|(?<!\\d)6 вместо'], ['three|(?<!\\d)3 to 6|six instead|(?<!\\d)6 instead|from 3']), explain: p('В Старом городе краж стало 6 вместо 3. На таких маленьких числах «вдвое» пугает, но ничего не сообщает: пишите сами числа.', 'The Old Town had 6 burglaries instead of 3. With numbers this small, “doubled” alarms readers and tells them nothing: give the numbers.') },
          { id: 'north', text: p('Северный район самый опасный', 'The North district is the most dangerous'), wrong: true, unless: p(['заречь|в сравнении|тогда как|а в северн'], ['riverside|compared with|whereas|while']), marks: p(['северн', 'опасн|криминальн|неблагополуч|самый высокий|больше всего краж на'], ['north', 'dangerous|crime-ridden|worst|highest rate|most burglaries per']), explain: p('В Северном районе больше всего краж в абсолютных числах, но и жителей там больше всего. В расчёте на 1000 жителей больше всего краж в Заречье: 2,5 в сравнении с 1,3 в Северном районе и 1,0 в Старом городе.', 'The North district has the most burglaries in absolute terms, but also the most residents. Per 1,000 residents Riverside has the most: 2.5, compared with 1.3 in the North district and 1.0 in the Old Town.') },
          { id: 'citywrong', text: p('Неверный рост по городу', 'A wrong citywide rise'), wrong: true, figure: true, marks: p(['(?<![\\d,.])(?:40|3[,.]9|0[,.]4)\\s?%|(?<![\\d,.])40 процент'], ['(?<![\\d,.])(?:40|3\\.9|0\\.4)\\s?%|(?<![\\d,.])40 per ?cent']), explain: p('Во всём городе краж стало 103 вместо 99: рост на 4, то есть 4 ÷ 99 ≈ 4 %. Процент считают от прошлого значения.', 'Citywide there were 103 burglaries instead of 99: up 4, and 4 ÷ 99 is about 4%. A percentage is taken from the earlier figure.') },
          { id: 'detectup', text: p('Раскрываемость выросла', 'The solved share rose'), wrong: true, figure: true, marks: p(['раскр\\p{L}*[^.]{0,60}(?:вырос|увеличил|повысил|подрос)'], ['solved[^.]{0,60}(?:rose|risen|increased|went up|grew)|(?:rose|risen|increased|went up|grew)[^.]{0,30}solved']), explain: p('Доля раскрытых краж упала: с 30 % до 24 %.', 'The share of solved burglaries fell, from 30% to 24%.') },
          { id: 'scare', text: p('Вывод, которого нет в справке', 'A conclusion the figures do not support'), wrong: true, figure: true, marks: p(['работает (?:все |всё )?хуже|боятся|боится|страх|бездейству|не справляется|резк|стремительн|взлет|взлёт'], ['getting worse|afraid|fear|scared|failing|not coping|sharp|soar|surg|rocket']), explain: p('Справка сообщает числа, а не то, хорошо ли работает полиция и боятся ли жители. Такой вывод можно привести только со ссылкой на того, кто его сделал.', 'The figures give numbers, not whether the police are doing well or whether residents are afraid. Such a conclusion can appear only attributed to whoever drew it.') },
          { id: 'zarwrong', text: p('В Заречье краж больше на 9 %', 'Riverside burglaries up 9%'), wrong: true, figure: true, marks: p(['(?<![\\d,.])9\\s?%|(?<![\\d,.])9 процент|заречь[^.]{0,80}(?<![\\d,.])20\\s?%'], ['(?<![\\d,.])9\\s?%|(?<![\\d,.])9 per ?cent|riverside[^.]{0,80}(?<![\\d,.])20\\s?%']), explain: p('В Заречье краж стало больше на 9, но в процентах это 9 ÷ 36 = 0,25, то есть рост на 25 %.', 'Riverside had 9 more burglaries, but as a percentage that is 9 ÷ 36 = 0.25, a rise of 25%.') },
        ],
        sources: p(['полици'], ['police']),
        ledeSource: true,
      },
    ],
  };

  // ── 8. Headlines: headline, subhead and push notification ────────────────

  const PARKING = p('парков|стоянк', 'parking|park');
  const RUMOUR_200: TextFact = { id: 'price200', text: p('Час парковки за 200 нордов', 'Parking at 200 nords an hour'), wrong: true, figure: true, marks: ['200'], explain: p('200 нордов — слух из соцсетей, мэрия его опровергла. Час будет стоить 60 нордов.', '200 nords is a social media rumour that the city hall denied. An hour will cost 60 nords.') };
  const PRICE_WRONG: TextFact = { id: 'price', text: p('Неверная цена часа', 'A wrong hourly price'), wrong: true, figure: true, marks: p(['(?<!\\d)(?!60(?!\\d))(?!200(?!\\d))\\d{2,4} ?норд'], ['(?<!\\d)(?!60(?!\\d))(?!200(?!\\d))\\d{2,4} ?nords?']), explain: p('Час парковки будет стоить 60 нордов.', 'An hour will cost 60 nords.') };
  const RUMOUR_200_SUB: TextFact = { ...RUMOUR_200, unless: p(['опроверг|не подтверд'], ['denied|deny|not confirmed']) };
  const headlines: WritingTask = {
    id: 'w.headlines',
    title: p('Заголовок, подзаголовок и уведомление', 'Headline, subhead and push notification'),
    what: p('заголовок, подзаголовок и пуш-уведомление для одной новости', 'a news headline, a subhead and a push notification for one story'),
    rubric: RUBRICS.headlines,
    brief: p(
      'Для новости о платной парковке нужны три строки: заголовок длиной от 30 до 80 знаков, подзаголовок от 60 до 180 знаков, который сообщает второе по важности и не повторяет заголовок, и уведомление на телефон от 20 до 70 знаков, в котором названы предмет новости и дата, с которой всё изменится.',
      'The story about paid parking needs three lines: a headline of 30 to 80 characters, a subhead of 60 to 180 characters that gives the second most important point and does not repeat the headline, and a push notification of 20 to 70 characters that names the subject and the date the change takes effect.',
    ),
    materials: [
      {
        id: 'story',
        quotable: true,
        title: p('Новость', 'The story'),
        text: p(
          'С 1 июня парковка на улицах Старого города станет платной: час будет стоить 60 нордов, первые 15 минут бесплатно, решил городской совет. Жители Старого города получат бесплатные разрешения на парковку у своих домов. Деньги от парковки пойдут на ремонт улиц. В соцсетях пишут, что час парковки будет стоить 200 нордов, но в мэрии это опровергли.',
          'From 1 June drivers will have to pay to park on Old Town streets, 60 nords an hour with the first 15 minutes free, the city council decided. Old Town residents will get free permits to park near their homes. The parking money will go to street repairs. Social media posts say an hour will cost 200 nords, but the city hall has denied it.',
        ),
      },
    ],
    parts: [
      {
        id: 'headline',
        label: p('Заголовок', 'Headline'),
        line: true,
        headline: true,
        min: 30,
        max: 80,
        facts: [
          { id: 'parking', text: p('Речь о парковке', 'It is about parking'), essential: true, marks: [PARKING] },
          { id: 'paid', text: p('Парковка станет платной', 'Parking will be paid'), essential: true, marks: p(['платн|плат|60|стоить|стоит'], ['pay|paid|charg|fee|60|cost|no longer free']) },
          RUMOUR_200,
          PRICE_WRONG,
        ],
      },
      {
        id: 'subhead',
        label: p('Подзаголовок', 'Subhead'),
        line: true,
        headline: true,
        min: 60,
        max: 180,
        notSame: 'headline',
        facts: [
          { id: 'second', text: p('Второе по важности: жители получат бесплатные разрешения, первые 15 минут бесплатно или деньги пойдут на ремонт', 'The second point: free permits for residents, the first 15 minutes free, or the money going to repairs'), essential: true, marks: p(['жител|бесплатн|15 минут|разрешени|ремонт|опроверг|60 норд'], ['resident|free|15 minutes|permit|repair|denied|60 nord']) },
          RUMOUR_200_SUB,
          PRICE_WRONG,
        ],
      },
      {
        id: 'push',
        label: p('Уведомление на телефон', 'Push notification'),
        line: true,
        headline: true,
        min: 20,
        max: 70,
        facts: [
          { id: 'parking', text: p('Речь о парковке', 'It is about parking'), essential: true, marks: [PARKING] },
          { id: 'june', text: p('С 1 июня', 'From 1 June'), essential: true, marks: p(['июн'], ['june']) },
          RUMOUR_200,
          PRICE_WRONG,
        ],
      },
    ],
  };

  // ── 9. Updates and corrections ───────────────────────────────────────────

  const update: WritingTask = {
    id: 'w.update',
    title: p('Обновление и поправка', 'An update and a correction'),
    what: p('обновлённая заметка и поправка к ней', 'an updated news item and a correction note'),
    rubric: RUBRICS.update,
    brief: p(
      'В 10:00 издание опубликовало новость об аварии на теплотрассе. К 16:00 случились две вещи: теплосеть сообщила новые сведения, а редактор заметил в новости неверное число домов. В сообщении теплосети было 14 домов, а репортёр написал 40. Напишите обновлённый текст новости и поправку к нему.',
      'At 10 am the site published a story about a heating main failure. By 4 pm two things had happened: the heating company reported new information, and the editor noticed that the story had the wrong number of homes. The company’s statement said 14, but the reporter had written 40. Write the updated story and a correction to go with it.',
    ),
    materials: [
      { id: 'published', title: p('Опубликованная новость, 10:00', 'The published story, 10 am'), text: p('Без отопления остались 40 домов в Заречье после аварии на теплотрассе на улице Ив, сообщила теплосеть Нордвика. Ремонт обещают закончить к вечеру.', 'Forty homes in Riverside are without heating after a failure on the heating main in Willow Street, Nordwick Heat said. Repairs are expected to be finished by the evening.') },
      { id: 'morning', quotable: true, title: p('Сообщение теплосети в 9:40, по которому написана новость', 'The heating company’s statement, 9.40 am, which the story was based on'), text: p('Из-за аварии на теплотрассе на улице Ив без отопления остались 14 домов в Заречье. Ремонт планируем закончить к вечеру.', 'Because of a failure on the heating main in Willow Street, 14 homes in Riverside are without heating. We plan to finish repairs by the evening.') },
      { id: 'afternoon', quotable: true, title: p('Сообщение теплосети, 16:00', 'The heating company’s statement, 4 pm'), text: p('Теплоснабжение восстановлено в 10 домах из 14. В остальных четырёх домах ремонт продлится до утра среды: на трубопроводе обнаружен второй порыв.', 'Heating is back in 10 of the 14 homes. In the other four, repairs will go on until Wednesday morning: a second break was found in the pipe.') },
    ],
    parts: [
      {
        id: 'text',
        label: p('Обновлённый текст', 'Updated story'),
        hint: p('Первой строкой поставьте отметку об обновлении со временем, например «Обновлено в 16:30», затем текст с новыми сведениями в начале.', 'Start with an update line with the time, such as “Updated 4.30 pm”, then the story with the new information first.'),
        min: 40,
        max: 120,
        marker: p('обновлено|обновлен|upd', 'updated?|upd'),
        facts: [
          { id: 'restored', text: p('Отопление вернули в 10 домах из 14', 'Heating is back in 10 of the 14 homes'), essential: true, marks: p(['10 (?:дом|из 14)|десят\\p{L}* (?:дом|из 14)', 'верн|дали|восстанов|подключ|появил|есть отоплени|снова'], ['10 (?:of the 14 )?(?:homes|houses|buildings)|10 of (?:the )?14|ten (?:of (?:the )?(?:14|fourteen)|homes|houses)', 'restor|back|return|switched (?:back )?on|reconnect|on again|working again']) },
          { id: 'remain', text: p('В четырёх домах ремонт продлится до утра среды', 'Four homes wait until Wednesday morning'), essential: true, marks: p(['четыр\\p{L}* дом|4 дом|остальн', 'утр|сред'], ['four (?:homes|houses|buildings)|4 (?:homes|houses|buildings)|remaining|other four|rest', 'morning|wednesday']) },
          { id: 'wrong40', text: p('40 домов', '40 homes'), wrong: true, figure: true, marks: p(['40 дом|сорок дом'], ['40 (?:homes|houses|buildings)|forty (?:homes|houses)']), explain: p('Без отопления осталось 14 домов, а не 40. Неверное число исправляют в тексте и объясняют поправкой.', 'It was 14 homes, not 40. The wrong number is fixed in the text and explained in a correction.') },
        ],
        lede: ['restored'],
        ledeAny: ['remain'],
        ledeSource: true,
        sources: p(['теплосет'], ['nordwick heat|heating company|heat network|district heating']),
        needs: [{ id: 'marker', if: '', then: p('обновлено|обновлен|upd', 'updated?|upd'), label: p('Есть отметка об обновлении', 'There is an update line'), explain: p('Читатель, который видел утреннюю версию, должен понять, что текст изменился и когда.', 'A reader who saw the morning version must be able to tell that the story changed, and when.') }],
      },
      {
        id: 'note',
        label: p('Поправка', 'Correction'),
        hint: p('Поправка стоит в конце материала и сообщает, что было неверно и как правильно.', 'The correction goes at the end and says what was wrong and what is right.'),
        min: 12,
        max: 70,
        facts: [
          { id: 'old', text: p('Какое число было в первой версии: 40', 'The number in the first version: 40'), essential: true, marks: p(['40|сорок'], ['40|forty']) },
          { id: 'new', text: p('Какое число верное: 14', 'The right number: 14'), essential: true, marks: p(['14|четырнадцат'], ['14|fourteen']) },
          { id: 'error', text: p('Слова о том, что в первой версии была ошибка', 'Words saying the first version had an error'), essential: true, marks: [ERROR_WORDS] },
          { id: 'reversed', text: p('Числа перепутаны местами', 'The numbers are swapped'), wrong: true, figure: true, marks: p(['(?:на самом деле|в действительности|верно|правильно|правильное число|верное число)[^.]{0,50}(?<!\\d)40|(?:говорилось|написали|сообщалось|было указано)[^.]{0,50}(?<!\\d)14(?!\\d)'], ['(?:in fact|actually|correct (?:number|figure))[^.]{0,50}(?<!\\d)40|(?:said|stated|reported)[^.]{0,50}(?<!\\d)14(?!\\d)']), explain: p('Неверным было число 40, верное — 14. Поправка должна назвать неверное число неверным, а верное верным.', 'The wrong number was 40 and the right one is 14. The correction must call the wrong number wrong and the right one right.') },
        ],
      },
    ],
  };

  // ── The second stage of the final assignment ─────────────────────────────

  const { STORY } = news1Data(lang);
  const NEW: StoryMaterial[] = [
    { id: 'release2', quotable: true, title: p('Пресс-релиз управления образования, 12 декабря', 'Press release from the education department, 12 December'), text: p('Закрытие школы № 14 на ремонт переносится с 1 на 15 февраля. Две недели потребуются школе № 9, чтобы подготовить кабинеты к работе во вторую смену. Срок возвращения учащихся в здание школы № 14 остаётся прежним — 1 сентября.', 'The closure of School No. 14 for repairs has been moved from 1 February to 15 February. School No. 9 needs two weeks to prepare classrooms for the second shift. Pupils will still return to the School No. 14 building on 1 September.') },
    { id: 'letter', quotable: true, title: p('Письмо управления образования в редакцию, 12 декабря', 'Letter from the education department to the newsroom, 12 December'), text: p('В пресс-релизе от 10 декабря допущена неточность: в школе № 14 обучаются 640 учащихся, а не 620. Приносим извинения.', 'Our press release of 10 December contained an error: School No. 14 has 640 pupils, not 620. We apologise.') },
    { id: 'bus', quotable: true, title: p('Сообщение директора Марты Ли родителям, 12 декабря', 'Message from the head, Marta Lee, to parents, 12 December'), text: p('Уважаемые родители! Автобус для учеников старших классов будет отправляться от школы не в 12:30, а в 12:15, чтобы дети успевали к началу второй смены.', 'Dear parents, the bus for older pupils will leave the school at 12:15 instead of 12:30, so that the children are in time for the start of the second shift.') },
  ];
  const swap = (f: TextFact): TextFact => (f.id === 'facts-wrong' ? { ...f, marks: f.marks.map((m) => m.replace(/620/g, '640')), explain: p('В материалах сказано, что школа закрывается 15 февраля и вернётся в своё здание 1 сентября, что в ней 640 учеников и что смета выросла на 40 %.', 'The materials say that the school closes on 15 February and returns to its building on 1 September, that it has 640 pupils and that the estimate grew by 40%.') } : f);
  const STORY2 = {
    ...STORY,
    id: 'story.school.update',
    materials: [...STORY.materials, ...NEW],
    facts: [
      ...STORY.facts.filter((f) => f.id !== 'when').map(swap),
      { id: 'when', text: p('С 15 февраля', 'From 15 February'), essential: true, marks: p(['15 феврал|феврал\\p{L}* 15|середин\\p{L}* феврал'], ['15 february|february 15|feb\\.? 15|mid-february|middle of february']) },
      { id: 'old-date', text: p('Закрытие с 1 февраля', 'Closure from 1 February'), wrong: true, figure: true, marks: p(['(?<!\\d)1 феврал|первого феврал'], ['(?<!\\d)1 february|february 1(?!\\d)|1st of february']), unless: p(['вместо|а не|не 1|перенес|сдвин|изначальн|ранее|прежн|отлож|позже|планировал|должн'], ['instead of|rather than|not (?:on )?1|moved|postponed|pushed back|originally|earlier|previously|delayed|later than|due to|had been|planned for|scheduled for|was to']), explain: p('Управление перенесло закрытие на 15 февраля. Старую дату можно упомянуть, только сказав, что её перенесли.', 'The department has moved the closure to 15 February. The old date can appear only as the date that was moved.') },
      { id: 'old-count', text: p('620 учеников', '620 pupils'), wrong: true, figure: true, marks: ['620'], explain: p('Управление исправило число: в школе 640 учеников. Старое число остаётся только в поправке.', 'The department corrected the figure: the school has 640 pupils. The old number belongs only in the correction.') },
    ],
  };
  const SECOND: UpdateAssignment = {
    id: 'story.school.update',
    brief: p(
      'Ваша новость о школе № 14 опубликована. Через два дня в редакцию пришли три сообщения. Обновите материал: поставьте сверху отметку об обновлении с новой датой закрытия и внесите новые сведения в текст так, чтобы он не противоречил сам себе. Старых чисел и дат, которые больше не верны, в тексте оставаться не должно. Если в опубликованной версии было число, которое оказалось неверным, напишите поправку, даже если ошибку принёс источник. Если исправлять нечего, поле поправки оставьте пустым.',
      'Your story about School No. 14 has been published. Two days later three messages reached the newsroom. Update the story: put an update line with the new closing date at the top, and work the new information into the text so that it does not contradict itself. No figure or date that is no longer true may stay in the text. If the published version had a figure that turned out to be wrong, write a correction, even if the error came from a source. If there is nothing to correct, leave the correction field empty.',
    ),
    materials: NEW,
    story: STORY2,
    line: {
      id: 'line',
      label: p('Отметка об обновлении', 'Update line'),
      hint: p('Напишите одной строкой, когда обновлён материал (дату или время) и что изменилось, и назовите новую дату закрытия.', 'In one line, say when the story was updated (the date or time) and what changed, and give the new closing date.'),
      line: true,
      min: 20,
      max: 200,
      facts: [
        { id: 'marker', text: p('Слово «Обновлено»', 'The word “Updated”'), essential: true, marks: p(['обновлено|обновлен|upd'], ['updated?|upd']) },
        { id: 'when', text: p('Дата или время обновления', 'The date or time of the update'), essential: true, marks: p(['(?<!\\d)\\d{1,2}[:.]\\d{2}(?!\\d)|(?<!\\d)(?!15 феврал)\\d{1,2} (?:январ|феврал|март|апрел|ма[яй]|июн|июл|август|сентябр|октябр|ноябр|декабр)'], ['(?<!\\d)\\d{1,2}[:.]\\d{2}(?!\\d)|\\d{1,2} ?[ap]\\.?m|(?<!\\d)(?!15 feb)\\d{1,2} (?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)(?![\\p{L}])|(?<![\\p{L}])(?!feb\\p{L}*\\.? 15)(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\\.? \\d{1,2}(?!\\d)']), explain: p('По отметке читатель должен понять, когда изменился текст, поэтому в ней ставят дату или время, а не «сегодня».', 'The update line tells readers when the story changed, so it carries a date or time, not “today”.') },
        { id: 'date', text: p('Новая дата закрытия, 15 февраля', 'The new closing date, 15 February'), essential: true, marks: p(['15 феврал|феврал\\p{L}* 15'], ['15 february|february 15|feb\\.? 15']) },
      ],
    },
    note: {
      id: 'note',
      label: p('Поправка', 'Correction'),
      min: 8,
      max: 80,
      facts: [
        { id: 'old', text: p('Неверное число из первой версии: 620', 'The wrong number of the first version: 620'), essential: true, marks: ['620'] },
        { id: 'new', text: p('Верное число: 640', 'The right number: 640'), essential: true, marks: ['640'] },
        { id: 'error', text: p('Слова о том, что в первой версии была ошибка', 'Words saying the first version had an error'), essential: true, marks: [ERROR_WORDS] },
        { id: 'reversed', text: p('Числа перепутаны местами', 'The numbers are swapped'), wrong: true, figure: true, marks: p(['(?:на самом деле|в действительности|верно|правильно|правильное число|верное число)[^.]{0,50}620|(?:говорилось|написали|сообщалось|было указано)[^.]{0,50}640'], ['(?:in fact|actually|correct (?:number|figure))[^.]{0,50}620|(?:said|stated|reported)[^.]{0,50}640']), explain: p('Неверным было число 620, верное — 640.', 'The wrong number was 620 and the right one is 640.') },
      ],
      banned: [{ pattern: p('грубо|халатн|непростительн|безответствен|к сожалению|увы', 'gross|blatant|careless|negligen|unforgivabl|irresponsibl|unfortunately|sadly'), explain: p('Поправка называет ошибку и источник, но не оценивает их: оценка в поправке звучит как перекладывание вины.', 'A correction names the error and its source but does not judge them: a judgement sounds like shifting the blame.') }, { pattern: p('автобус|12[:.]15|12[:.]30', 'bus|12[:.]15|12[:.]30'), explain: p('Новое время автобуса — новое событие, а не ошибка: о нём пишут в тексте обновления, а не в поправке.', 'The new bus time is a new event, not an error: it belongs in the updated story, not in the correction.') }, { pattern: p('феврал', 'february'), explain: p('Перенос даты — новое событие, а не ошибка: о нём сообщают в отметке об обновлении, а не в поправке.', 'The new date is a new event, not an error: it belongs in the update line, not in the correction.') }],
      bannedLabel: p('Поправка говорит только об ошибке', 'The correction is about the error only'),
    },
    error: '620',
    staleFacts: ['old-date', 'old-count'],
    stale: [{ re: '12[:.]30', unless: p('вместо|а не|не в|перенес|раньше|изменил', 'instead of|instead|rather than|not at|not 12|moved|earlier|changed|brought forward'), explain: p('Автобус для старших классов теперь отходит в 12:15, а не в 12:30.', 'The bus for the older classes now leaves at 12:15, not 12:30.') }],
    rubric: RUBRICS.update,
  };

  // ── The Experienced variants ─────────────────────────────────────────────
  // At the Experienced level the same tasks come with a newsroom's tighter
  // limits: a shorter text, a first sentence that fits a phone screen and, in
  // the structure task, a first paragraph that can stand alone. The brief says
  // so in the same words as the base brief, with the new numbers.
  const harden = (t: WritingTask, swaps: [string, string][], extra: string, parts: NonNullable<WritingTask['hard']>['parts']) => {
    let brief = t.brief;
    for (const [from, to] of swaps) {
      if (!brief.includes(from)) throw new Error(`${t.id}: «${from}» is not in the brief`);
      brief = brief.replace(from, to);
    }
    t.hard = { brief: `${brief} ${extra}`, parts };
  };
  const firstLine = (n: number) => p(`Первая фраза — не длиннее ${n} слов: так её целиком видно в ленте на телефоне.`, `The first sentence may be no longer than ${n} words, so that it fits whole in a phone feed.`);
  harden(history, [[p('от 12 до 40 слов', '12 to 40 words'), p('от 12 до 30 слов', '12 to 30 words')]], p('Так короче, чем писали в 1865 году, и так пишут сегодня.', 'That is tighter than 1865, and it is how ledes are written today.'), { lede: { max: 30 } });
  harden(release, [[p('от 50 до 120 слов', '50 to 120 words'), p('от 50 до 90 слов', '50 to 90 words')]], firstLine(30), { text: { max: 90, ledeMax: 30 } });
  harden(neutral, [[p('от 60 до 130 слов', '60 to 130 words'), p('от 60 до 100 слов', '60 to 100 words')]], firstLine(30), { text: { max: 100, ledeMax: 30 } });
  harden(sourcing, [[p('от 80 до 160 слов', '80 to 160 words'), p('от 80 до 130 слов', '80 to 130 words')]], firstLine(30), { text: { max: 130, ledeMax: 30 } });
  harden(quotes, [[p('от 70 до 150 слов', '70 to 150 words'), p('от 70 до 120 слов', '70 to 120 words')]], firstLine(30), { text: { max: 120, ledeMax: 30 } });
  harden(ledes, [[p('от 12 до 40 слов', '12 to 40 words'), p('от 12 до 25 слов', '12 to 25 words')]], p('Так пишут лиды для уведомлений и ленты: каждое слово должно работать.', 'That is the length of a lede for a push alert or a feed: every word has to work.'), { night: { max: 25 }, trees: { max: 25 }, er: { max: 25 } });
  harden(structure, [[p('от 150 до 260 слов', '150 to 260 words'), p('от 150 до 220 слов', '150 to 220 words')]], p('Первая фраза — не длиннее 30 слов, а первый абзац — не длиннее 45: редактор поставит его в ленту отдельно, и он должен быть понятен без остального текста.', 'The first sentence may be no longer than 30 words and the first paragraph no longer than 45: the editor will run it alone in the feed, and it must make sense without the rest.'), { text: { max: 220, ledeMax: 30, firstParaMax: 45 } });
  harden(numbers, [[p('от 70 до 150 слов', '70 to 150 words'), p('от 70 до 120 слов', '70 to 120 words')]], firstLine(30), { text: { max: 120, ledeMax: 30 } });
  harden(headlines, [[p('от 30 до 80 знаков', '30 to 80 characters'), p('от 30 до 60 знаков', '30 to 60 characters')], [p('от 20 до 70 знаков', '20 to 70 characters'), p('от 20 до 50 знаков', '20 to 50 characters')]], p('Это лимиты мобильной ленты и уведомлений крупных изданий.', 'Those are the limits of a mobile feed and of push alerts at large outlets.'), { headline: { max: 60 }, push: { max: 50 } });
  harden(update, [], p('Обновлённый текст — не длиннее 90 слов, а первая фраза — не длиннее 30: читатель, который открыл новость второй раз, должен сразу увидеть, что изменилось.', 'The updated story may be no longer than 90 words, and its first sentence no longer than 30: a reader opening the story a second time must see at once what has changed.'), { text: { max: 90, ledeMax: 30 } });

  return { tasks: { history, release, neutral, sourcing, quotes, ledes, structure, numbers, headlines, update }, SECOND };
}

const RU = build('ru');
const EN = build('en');

export type News1Writing = ReturnType<typeof build>;

export function news1Writing(language: Lang): News1Writing {
  return language === 'en' ? EN : RU;
}

/** A writing task of the journalist courses by id in a language. */
export function writingTask(id: string, language: Lang): WritingTask | undefined {
  return [...Object.values(news1Writing(language).tasks), ...Object.values(news2Writing(language).tasks)].find((t) => t.id === id);
}
