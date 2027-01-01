// Lesson 23.1 «Карта идей» (csintro.idea-map): the scene «Карта идей» on the
// line of time, the question «which machine was the first computer» taken
// apart as a question of definition, the task to restore the arrows between
// ideas (a match item checked by the key) and the myths of the course with
// their sources (plan §6.3).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options, quiz, text } from '../shared';
import { R } from './refs';
import { uses } from './uses';

export const FIRST_QUIZ: QuizItem[] = [
  mcq('csintro.m23.q1-stored', bi('В энциклопедии первым компьютером называют первую электронную машину, которая выполнила программу из собственной памяти. Какую машину назовёт такая энциклопедия?', 'An encyclopedia calls the first computer the first electronic machine that ran a program from its own memory. Which machine will such an encyclopedia name?'),
    options(
      [bi('«Бэби», 1948', 'The Baby, 1948'), bi('По этому определению нужны оба признака, и первой их соединила «Бэби», выполнившая программу Килберна 21 июня 1948 года.', 'This definition needs both features, and the first to combine them was the Baby, which ran Kilburn’s program on 21 June 1948.')],
      [bi('ENIAC, 1945', 'ENIAC, 1945'), bi('ENIAC был электронным, но программу в него вводили проводами и переключателями, а не записывали в память.', 'ENIAC was electronic, but its program was entered with wires and switches rather than written into memory.')],
      [bi('Colossus, 1944', 'Colossus, 1944'), bi('Colossus был электронным, но программу в нём задавали переключателями и штекерами, а не хранили в памяти.', 'Colossus was electronic, but its program was set with switches and plugs rather than kept in memory.')],
      [bi('Z3, 1941', 'The Z3, 1941'), bi('Z3 был построен из реле, а программу читал с перфорированной ленты, так что по этому определению он не подходит дважды.', 'The Z3 was built of relays and read its program from a punched tape, so it fails this definition twice.')],
    ), { concepts: ['csintro.stored-program'] }),
  mcq('csintro.m23.q1-programmable', bi('В другой книге первым компьютером называют первую работающую машину, которая выполняла программу и считала в двоичной системе, из чего бы она ни была построена. Какую машину назовёт эта книга?', 'Another book calls the first computer the first working machine that ran a program and computed in binary, whatever it was built of. Which machine will this book name?'),
    options(
      [bi('Z3, 1941', 'The Z3, 1941'), bi('Z3 был релейным, но программируемым и двоичным, и он заработал раньше Colossus и ENIAC.', 'The Z3 was built of relays, but it was programmable and binary, and it worked before Colossus and ENIAC.')],
      [bi('Colossus, 1944', 'Colossus, 1944'), bi('Colossus появился на три года позже Z3 и служил одной задаче, взлому шифра.', 'Colossus came three years after the Z3 and served one task, breaking a cipher.')],
      [bi('Аналитическая машина Бэббиджа', 'Babbage’s Analytical Engine'), bi('Аналитическую машину Бэббиджа так и не построили, а определение требует работающей машины.', 'Babbage’s Analytical Engine was never built, and the definition requires a working machine.')],
    ), { concepts: ['csintro.stored-program'] }),
];

export const LINKS_QUIZ: QuizItem[] = [
  {
    id: 'csintro.m23.q1-links',
    kind: 'match',
    prompt: bi('На карте не хватает пяти стрелок. Соедините каждую пару идей с тем, что перешло от одной к другой.', 'Five arrows are missing from the map. Match each pair of ideas with what passed from one to the other.'),
    pairs: [
      { id: 'boole', left: bi('Буль → Шеннон', 'Boole → Shannon'), right: bi('Алгебра логики стала языком проектирования релейных схем', 'The algebra of logic became the language of relay circuit design') },
      { id: 'church', left: bi('Чёрч → Маккарти', 'Church → McCarthy'), right: bi('Лямбда-нотация стала способом записывать функции в Лиспе', 'Lambda notation became the way to write functions in Lisp') },
      { id: 'babbage', left: bi('Бэббидж → Лавлейс', 'Babbage → Lovelace'), right: bi('Аналитическая машина получила описанную программу', 'The Analytical Engine got a written-out program') },
      { id: 'hilbert', left: bi('Гильберт → Тьюринг', 'Hilbert → Turing'), right: bi('Вопрос о проблеме разрешения получил ответ: решения нет', 'The question of the decision problem got an answer: there is no solution') },
      { id: 'edvac', left: bi('Отчёт об EDVAC → «Бэби»', 'The EDVAC report → the Baby'), right: bi('Программа впервые выполнилась из той же памяти, где лежат данные', 'A program first ran from the same memory that holds the data') },
    ],
    concepts: ['csintro.boolean-algebra-laws', 'csintro.turing-machine', 'csintro.stored-program'],
  } as QuizItem,
];

export const MYTH_QUIZ: QuizItem[] = [
  mcq('csintro.m23.q1-myth-vn', bi('В популярной статье написано: «Джон фон Нейман изобрёл компьютер». Какая поправка точнее всего?', 'A popular article says: “John von Neumann invented the computer.” Which correction is the most accurate?'),
    options(
      [bi('Фон Нейман описал в отчёте об EDVAC идеи команды ENIAC, а первой хранимую программу выполнила манчестерская «Бэби»', 'In the EDVAC report von Neumann described the ideas of the ENIAC team, and the first stored program was run by the Manchester Baby'), bi('Отчёт фон Неймана важен, но идея выросла в команде, а сам он машину по этому отчёту первым не строил.', 'Von Neumann’s report matters, but the idea grew in a team, and he was not the first to build a machine from it.')],
      [bi('Поправлять нечего: архитектуру потому и называют фон-неймановской', 'Nothing needs correcting: that is why the design is called the von Neumann architecture'), bi('Название дано по автору отчёта, который разослали под одним его именем, а не по изобретателю машины.', 'The name comes from the author of a report circulated under his name alone, not from the inventor of the machine.')],
      [bi('Компьютер изобрёл Тьюринг в статье 1936 года, а фон Нейман только построил по его описанию первую настоящую машину в Принстоне', 'Turing invented the computer in his paper of 1936, and von Neumann only built the first real machine from his description at Princeton'), bi('Тьюринг описал математическую модель, а не машину, и фон Нейман не строил «Бэби».', 'Turing described a mathematical model, not a machine, and von Neumann did not build the Baby.')],
    ), { concepts: ['csintro.von-neumann-architecture'] }),
  mcq('csintro.m23.q1-myth-leibniz', bi('Вы читаете: «Лейбниц взял двоичную систему из китайской „Книги перемен“». Что в этой фразе неверно?', 'You read: “Leibniz took the binary system from the Chinese Book of Changes.” What is wrong in this sentence?'),
    options(
      [bi('Порядок событий: Лейбниц описал двоичную запись в 1679 году, за двадцать с лишним лет до письма Буве', 'The order of events: Leibniz described binary notation in 1679, more than twenty years before Bouvet’s letter'), bi('Гексаграммы стали для Лейбница подтверждением идеи, а не её источником.', 'For Leibniz the hexagrams became a confirmation of the idea, not its source.')],
      [bi('Лейбниц не занимался двоичной записью: её придумали в Китае, а в Европу её привезли миссионеры вместе с «Книгой перемен»', 'Leibniz did not work on binary notation: it was invented in China, and missionaries brought it to Europe together with the Book of Changes'), bi('Занимался: он описал её в 1679 году и опубликовал в 1703 году.', 'He did: he described it in 1679 and published it in 1703.')],
      [bi('Всё верно', 'It is all correct'), bi('Рукопись 1679 года написана за двадцать с лишним лет до того, как Буве прислал Лейбницу схему гексаграмм.', 'The manuscript of 1679 was written more than twenty years before Bouvet sent Leibniz the scheme of the hexagrams.')],
    ), { concepts: ['csintro.binary'] }),
];

export const L1_QUIZ: QuizItem[] = [...FIRST_QUIZ, ...LINKS_QUIZ, ...MYTH_QUIZ];

export const L1: Lesson = {
  id: 'csintro.idea-map',
  block: 'csintro',
  title: bi('Карта идей', 'The map of ideas'),
  summary: bi(
    'Исторические разделы курса стояли в тех модулях, где родилась идея. Этот урок собирает их на одну ось времени и показывает, как одна идея порождала другую: от двоичной записи Лейбница до доказательства BB(5). Вы пройдёте линии машин, информации, вычислимости, алгоритмов и языков, разберёте вопрос о первом компьютере как вопрос определения, восстановите пропущенные связи и соберёте в одном месте мифы, которые курс разбирал по дороге.',
    'The history sections of the course stood in the modules where each idea was born. This lesson gathers them on one line of time and shows how one idea gave rise to another: from Leibniz’s binary notation to the proof of BB(5). You will walk the lines of machines, information, computability, algorithms and languages, take the question of the first computer apart as a question of definition, restore the missing connections and gather in one place the myths the course took apart along the way.'),
  introduces: [],
  uses: uses('binary', 'boolean-algebra-laws', 'relay-switching', 'information-entropy', 'hamming-code', 'huffman-code', 'unicode-code-point', 'turing-machine', 'universal-turing-machine', 'halting-problem', 'godel-incompleteness', 'lambda-term', 'busy-beaver', 'dijkstra', 'quicksort', 'np-complete', 'stored-program', 'von-neumann-architecture', 'compiler', 'artificial-intelligence', 'public-key'),
  tier: 'core',
  minutes: 40,
  sources: {
    ru: [R.leibniz1679, R.chmBabbage, R.sketch, R.boole1854, R.censusHollerith, R.sepDecision, R.godel1931, R.church1936b, R.turing1936, R.shannon1937, R.chmZ3, R.dpmaZuse, R.rojasZ3, R.tnmocColossus, R.chmEniac, R.edvac, R.sepComputingHistory, R.chmBaby, R.shannon1948, R.hamming1950, R.huffman1952, R.chmA0, R.dartmouth, R.ibmFortran, R.dijkstra1959, R.mccarthy1960, R.hoare1961, R.cook1971, R.dh1976, R.unicodeDates, R.bb5Paper, R.chmDe2, R.wolframAda, R.bugLog, R.hopperYale],
    en: [R.leibniz1679, R.chmBabbage, R.sketch, R.boole1854, R.censusHollerith, R.sepDecision, R.godel1931, R.church1936b, R.turing1936, R.shannon1937, R.chmZ3, R.dpmaZuse, R.rojasZ3, R.tnmocColossus, R.chmEniac, R.edvac, R.sepComputingHistory, R.chmBaby, R.shannon1948, R.hamming1950, R.huffman1952, R.chmA0, R.dartmouth, R.ibmFortran, R.dijkstra1959, R.mccarthy1960, R.hoare1961, R.cook1971, R.dh1976, R.unicodeDates, R.bb5Paper, R.chmDe2, R.wolframAda, R.bugLog, R.hopperYale],
  },
  sections: [
    text('hook',
      'За курс вы встретили Лейбница в модуле о битах, Буля и Шеннона в модуле о логике, Тьюринга и Чёрча в модулях о вычислимости, а хранимую программу в модуле о том, как устроен компьютер. Каждая история стояла там, где вы трогали её модель, и поэтому они остались разрозненными. Если положить их на одну ось времени, видно другое: идеи передавались друг другу. Алгебра логики XIX века стала языком схем, вопрос Гильберта породил машину Тьюринга, а лямбда-исчисление Чёрча через четверть века стало языком программирования.',
      'During the course you met Leibniz in the module on bits, Boole and Shannon in the module on logic, Turing and Church in the modules on computability, and the stored program in the module on how a computer works. Each story stood where you touched its model, and so they stayed scattered. Laid on one line of time, they show something else: ideas were handed on from one to another. The algebra of logic of the 19th century became the language of circuits, Hilbert’s question gave rise to the Turing machine, and Church’s lambda calculus became a programming language a quarter of a century later.',
      'hook'),
    text('map-intro',
      'На модели ниже время идёт сверху вниз, от 1679 года до 2024 года. Каждая точка обозначает одну идею, цвет точки показывает линию, к которой идея относится, а дуга слева от оси показывает, что одна идея перешла в другую. Такие стрелки проведены только там, где связь подтверждена источником: Тьюринг сам назвал статью по вопросу Гильберта, Шеннон сам применил алгебру Буля к реле. Модель открыта на первом шаге линии машин: горит точка машин Бэббиджа, а подпись над рисунком рассказывает о них. Нажмите кнопку «▶» справа от «Проиграть», и загорится следующая машина; на каждом шаге подпись говорит, какая идея появилась и что перешло по новой стрелке. Кнопка «Проиграть» пройдёт линию сама.',
      'In the model below time runs from top to bottom, from 1679 to 2024. Each dot stands for one idea, the colour of the dot shows the line the idea belongs to, and an arc on the left of the axis shows that one idea passed into another. Such arrows are drawn only where a source confirms the connection: Turing himself named his paper after Hilbert’s question, and Shannon himself applied Boole’s algebra to relays. The model opens on the first step of the line of machines: the dot of Babbage’s engines is lit, and the caption above the drawing tells about them. Press the button “▶” to the right of Play, and the next machine lights up; at each step the caption says which idea has appeared and what passed along the new arrow. The Play button walks the line by itself.',
      'look'),
    { id: 'map', kind: 'explainer', step: 'look', explainer: 'csintro.ideamap' },
    text('first',
      'На линии машин вы видели четыре машины 1940-х годов, и каждую где-нибудь называют первым компьютером. Спор не решается фактами, потому что факты известны: Z3 был программируемым и двоичным, но релейным, и программу он читал с ленты; Colossus был электронным, но служил одной задаче и тридцать лет оставался секретом; ENIAC был электронным и гораздо более гибким, но программу в него вводили проводами; «Бэби» первой выполнила программу из собственной памяти. Ответ зависит от того, что назвать компьютером, поэтому вопрос «какая машина была первой» стоит задавать вместе с определением. Попробуйте применить два определения.',
      'On the line of machines you saw four machines of the 1940s, and each is called the first computer somewhere. The dispute is not settled by facts, because the facts are known: the Z3 was programmable and binary but built of relays, and it read its program from a tape; Colossus was electronic but served one task and stayed secret for thirty years; ENIAC was electronic and far more flexible, but its program was entered with wires; the Baby was the first to run a program from its own memory. The answer depends on what one calls a computer, so the question “which machine was first” is worth asking together with a definition. Try applying two definitions.',
      'explain'),
    quiz('first-quiz', FIRST_QUIZ.map((q) => q.id), bi('Первый компьютер по определению', 'The first computer by definition')),
    text('links-intro',
      'Теперь переключите линию идей на «информацию», а затем на «вычислимость» и «языки», и пройдите каждую. Обратите внимание на стрелки, которые соединяют разные линии: от Буля к Шеннону, от Чёрча к Тьюрингу и к Лиспу, от отчёта об EDVAC к «Бэби». Когда пройдёте линии, восстановите пропущенные стрелки: соедините пару идей с тем, что перешло от одной к другой.',
      'Now switch the line of ideas to information, then to computability and languages, and walk through each of them. Pay attention to the arrows that join different lines: from Boole to Shannon, from Church to Turing and to Lisp, from the EDVAC report to the Baby. When you have walked the lines, restore the missing arrows: match each pair of ideas with what passed from one to the other.',
      'practice'),
    quiz('links-quiz', LINKS_QUIZ.map((q) => q.id), bi('Пропущенные стрелки', 'The missing arrows')),
    text('myths',
      'По дороге курс разобрал восемь популярных пересказов, в которых факт смешан с ошибкой. Здесь они собраны вместе, и у каждого указано, что известно по источнику.\n\n**«Первый компьютерный баг — мотылёк, и нашла его Хоппер».** Запись в журнале машины Mark II от 9 сентября 1947 года существует, и мотылёк вклеен в неё. Слово «bug» для неисправности инженеры употребляли и раньше, поэтому запись «First actual case of bug being found» шутит над ним, а мотылька нашла команда машины, а не лично Хоппер (урок 1.2).\n\n**«Ада Лавлейс — первая программистка».** Таблица в примечании G — первая опубликованная подробная программа для машины общего назначения. У Бэббиджа в 1837–1838 годах были свои программы попроще, а мысль о том, что машина может работать не только с числами, но и с любыми символами, принадлежит Лавлейс (урок 6.5).\n\n**«Машины Бэббиджа не могли работать».** Разностную машину № 2 построили по его чертежам в лондонском Музее науки: вычислительную часть в 1991 году, печатающее устройство в 2002 году, и она работает так, как задумал Бэббидж (урок 6.5).\n\n**«Фон Нейман изобрёл компьютер».** Отчёт об EDVAC обобщил работу команды ENIAC, Эккерт и Мокли считали идею своей, а математическую основу, универсальную машину, Тьюринг описал девятью годами раньше (урок 17.1).\n\n**«ENIAC — первый компьютер».** Ответ зависит от определения, и вы только что применили два разных.\n\n**«Лейбниц взял двоичную систему из „Книги перемен“».** Его рукопись о двоичной записи датирована 15 марта 1679 года, а схему гексаграмм прислал ему Буве в письме 1701 года (урок 2.2).\n\n**«Хоппер создала COBOL».** Язык проектировал комитет CODASYL, а Хоппер была одним из двух технических советников его исполнительного комитета, и на язык сильно повлиял её FLOW-MATIC (урок 20.3).\n\n**«Машину Тьюринга строили».** Это математическая модель из статьи 1936 года: Тьюринг описал её, чтобы рассуждать о том, что может вычислить человек по правилам, и строить её было не нужно (урок 14.2).',
      'Along the way the course took apart eight popular retellings in which a fact is mixed with a mistake. Here they are gathered together, each with what the sources say.\n\n**“The first computer bug was a moth, and Hopper found it.”** The entry in the log book of the Mark II of 9 September 1947 exists, and the moth is taped into it. Engineers used the word “bug” for a fault before that, so the entry “First actual case of bug being found” is a joke about it, and the moth was found by the machine’s team rather than by Hopper herself (lesson 1.2).\n\n**“Ada Lovelace was the first programmer.”** The table in Note G is the first published detailed program for a general-purpose machine. Babbage had simpler programs of his own in 1837–1838, while the thought that the machine could work not only with numbers but with any symbols belongs to Lovelace (lesson 6.5).\n\n**“Babbage’s engines could not have worked.”** Difference Engine No. 2 was built from his drawings at the Science Museum in London: the calculating section in 1991, the printer in 2002, and it works as Babbage intended (lesson 6.5).\n\n**“John von Neumann invented the computer.”** The EDVAC report summed up the work of the ENIAC team, Eckert and Mauchly considered the idea theirs, and the mathematical foundation, the universal machine, was described by Turing nine years earlier (lesson 17.1).\n\n**“ENIAC was the first computer.”** The answer depends on the definition, and you have just applied two different ones.\n\n**“Leibniz took the binary system from the Book of Changes.”** His manuscript on binary notation is dated 15 March 1679, and Bouvet sent him the scheme of the hexagrams in a letter of 1701 (lesson 2.2).\n\n**“Hopper created COBOL.”** The language was designed by the CODASYL committee, Hopper was one of the two technical advisers of its executive committee, and her FLOW-MATIC strongly influenced the language (lesson 20.3).\n\n**“The Turing machine was built.”** It is a mathematical model from the 1936 paper: Turing described it to reason about what a person can compute by rules, and it did not need to be built (lesson 14.2).',
      'explain', bi('Мифы, которые курс разобрал', 'The myths the course took apart')),
    text('myths-task',
      'Когда вы встречаете такую фразу в статье или в ответе ИИ-помощника, полезно задать два вопроса: что именно утверждается и по какому источнику. Два вопроса ниже предлагают поправить фразы из популярных статей.',
      'When you meet such a sentence in an article or in an answer of an AI assistant, it helps to ask two questions: what exactly is claimed, and on what source. The two questions below ask you to correct sentences from popular articles.',
      'practice'),
    quiz('exit', MYTH_QUIZ.map((q) => q.id)),
  ],
};
