// Module 4 «Пунктуация»: one lesson per topic of the plan, each with the
// theory in the course's own words and the punctuation trainer on the
// course's sentence sets or the classic passages, and a practice lesson with
// all three kinds of work.

import { bi } from '../../core/i18n';
import type { Lesson, Section } from '../../core/types';
import { SOURCES, trainer } from './common';

interface Topic {
  id: string;
  title: ReturnType<typeof bi>;
  minutes: number;
  /** Trainer props: the rules taken out of the text and, for a topic set, its text. */
  trainer: { rules?: string[]; texts?: string[] };
}

// Topic titles are those of the plan's module 4.
const TOPICS: Topic[] = [
  { id: 'proofreader.punct-homogeneous', title: bi('Однородные члены', 'Homogeneous parts of the sentence'), minutes: 25, trainer: { texts: ['own-homogeneous-1'], rules: ['punct.homogeneous', 'punct.homogeneous-adversative'] } },
  { id: 'proofreader.punct-detached', title: bi('Обособление', 'Detached constructions (обособление)'), minutes: 30, trainer: { rules: ['punct.participial', 'punct.adverbial', 'punct.detached', 'punct.apposition', 'punct.apposition-dash', 'punct.comparative'] } },
  { id: 'proofreader.punct-intro', title: bi('Вводные слова и обращения', 'Introductory words and forms of address'), minutes: 25, trainer: { texts: ['own-intro-1'], rules: ['punct.intro', 'punct.address', 'punct.interjection'] } },
  { id: 'proofreader.punct-complex', title: bi('Сложные предложения', 'Complex sentences'), minutes: 30, trainer: { rules: ['punct.compound', 'punct.subordinate', 'punct.asyndetic-comma', 'punct.asyndetic-semicolon', 'punct.asyndetic-colon', 'punct.asyndetic-dash'] } },
  { id: 'proofreader.punct-speech', title: bi('Прямая речь и цитаты', 'Direct speech and quotations'), minutes: 25, trainer: { rules: ['punct.speech-dash', 'punct.speech-comma', 'punct.speech-quotes', 'punct.speech-colon'] } },
  { id: 'proofreader.punct-dash-colon', title: bi('Тире и двоеточие', 'The dash and the colon'), minutes: 25, trainer: { texts: ['own-dash-colon-1', 'chekhov-lady-1'], rules: ['punct.asyndetic-colon', 'punct.asyndetic-dash', 'punct.generalizing-colon', 'punct.generalizing-dash', 'punct.apposition-dash', 'punct.subject-dash', 'punct.ellipsis-dash'] } },
  { id: 'proofreader.punct-optional', title: bi('Факультативные и авторские знаки', 'Optional marks and the author’s choices'), minutes: 20, trainer: { texts: ['own-optional-1'] } },
];

// The theory of each topic: the rule in the course's own words with examples.
const THEORY: Record<string, { summary: [string, string]; body: [string, string] }> = {
  'proofreader.punct-homogeneous': {
    summary: ['Когда между однородными членами ставится запятая, а когда нет', 'When a comma separates homogeneous parts and when it does not'],
    body: [
      'Однородными называют члены предложения, которые отвечают на один вопрос, относятся к одному слову и выполняют одну роль: «Он купил хлеб, молоко и сыр». Перечисления встречаются почти в каждом абзаце, поэтому эти правила корректор применяет чаще многих других.\n\nЕсли однородные члены соединены без союзов, между ними ставится запятая: «Шли дожди, ветры, туманы». Если союз «и», «или», «ни» или «то» повторяется, запятая ставится перед каждым союзом, начиная со второго: «И лес, и поле, и река», «Не помогли ни уговоры, ни угрозы». Перед одиночным соединительным союзом «и» запятой нет: «хлеб и молоко». Эту запятую часто ставят по ошибке, поэтому в упражнениях на вычитку генератор нарочно вставляет её в текст, а в расстановке знаков такой промежуток нужно оставить пустым.\n\nПеред противительными союзами «а», «но», «зато», «однако» между однородными членами ставится запятая: «Он устал, но доволен», «не дождь, а снег». Запятая ставится и перед второй частью двойного союза: «не только прочитать, но и проверить».\n\nИногда перед одиночным «и» запятая всё же стоит, но относится она не к союзу. Если перед «и» заканчивается придаточная часть или оборот, запятая закрывает их: «Жена узнала, что муж был в связи с гувернанткой, и объявила мужу…». Здесь «узнала» и «объявила» — однородные сказуемые, а запятая перед «и» закрывает придаточную часть «что муж был в связи с гувернанткой».\n\nВ ЕГЭ по русскому языку эти правила проверяет задание 16, вместе с запятой в сложносочинённом предложении.',
      'Homogeneous parts answer the same question, depend on the same word and play the same role: *Он купил хлеб, молоко и сыр* (he bought bread, milk and cheese). Lists appear in almost every paragraph, so a proofreader applies these rules more often than most.\n\nWithout conjunctions, homogeneous parts are separated by commas. When и, или, ни or то is repeated, a comma goes before every conjunction from the second on. A single connecting и takes no comma; people add one by mistake very often, so the proofreading exercises plant it on purpose, and in the placement exercise you leave that gap empty. A comma goes before the adversative conjunctions а, но, зато and однако and before the second half of a double conjunction such as *не только…, но и*.\n\nSometimes a comma does stand before a single и, but it belongs to something else: it closes a subordinate clause or a phrase that ends right before и.\n\nIn the Russian state school exam (ЕГЭ), task 16 tests these rules together with the comma in compound sentences.',
    ],
  },
  'proofreader.punct-detached': {
    summary: ['Причастные и деепричастные обороты, определения, приложения и сравнения, которые выделяются запятыми', 'Participial and adverbial participle phrases, attributes, appositions and comparisons set off by commas'],
    body: [
      'Обособить член предложения — значит выделить его запятыми или тире: так пишущий показывает, что этот член отделён от остального предложения интонацией и смыслом. Корректору чаще всего встречаются пять таких случаев.\n\nПричастный оборот обособляется, когда стоит после слова, к которому относится: «Письмо, полученное вчера, лежало на столе». Перед определяемым словом тот же оборот обычно запятыми не выделяется: «Полученное вчера письмо лежало на столе». Деепричастный оборот почти всегда выделяется запятыми, где бы он ни стоял: «Закрыв дверь, она вышла». Так же обособляется определение, выраженное прилагательным с зависимыми словами, если оно стоит после определяемого слова: «Дорога, мокрая от дождя, блестела под фонарями».\n\nПриложение обособляется, когда оно распространённое и стоит после определяемого слова («Анна, сестра хозяина, вошла первой») или когда оно относится к личному местоимению («Он, врач, сразу понял, в чём дело»). Одиночное приложение рядом с определяемым словом не обособляется: «река Волга», «инженер Петров». Если пишущий хочет выделить приложение, перед ним ставят тире, а в конце предложения допустимо и двоеточие: «Появилось новое лицо — дама с собачкой».\n\nСравнительный оборот с союзами «как», «будто», «словно», «точно» выделяется запятыми: «Тучи, словно горы, громоздились над лесом». Запятых нет, если оборот входит в устойчивое выражение («белый как снег»), входит в сказуемое («Сад был как лес») или если перед ним стоят слова «не», «совсем», «почти», «именно», «вроде»: «совсем как ребёнок». Когда оборот при глаголе показывает образ действия («лоснились как вишни»), запятые ставят по выбору автора, и в тренажёре такой знак засчитывается в обоих случаях.\n\nВ ЕГЭ эти правила проверяет задание 17.',
      'To detach (обособить) a part of a sentence is to set it off with commas or dashes, showing that intonation and meaning separate it from the rest. A participial phrase after the word it defines is detached; before that word it usually is not. An adverbial participle phrase is almost always set off. So is an adjective with dependent words after its noun.\n\nAn apposition is detached when it is extended and follows its noun, or when it refers to a personal pronoun; a single apposition next to its noun (*река Волга*) is not. To stress an apposition, a writer puts a dash before it, and at the end of a sentence a colon is also allowed.\n\nA comparative phrase with как, будто, словно or точно takes commas, except in set expressions, inside the predicate, or after не, совсем, почти, именно or вроде. When the phrase next to a verb describes the manner of action, the commas are the author’s choice, and the trainer accepts both.\n\nIn the Russian state school exam (ЕГЭ), task 17 tests these rules.',
    ],
  },
  'proofreader.punct-intro': {
    summary: ['Вводные слова, обращения и междометия, которые выделяются запятыми, и слова, которые вводными не бывают', 'Introductory words, forms of address and interjections set off by commas, and the words that are never introductory'],
    body: [
      'Вводные слова не являются членами предложения. Они показывают отношение говорящего к сказанному («конечно», «к счастью»), называют источник сведений («по-моему», «по словам редактора») или порядок мыслей («во-первых», «во-вторых»). Их выделяют запятыми с обеих сторон: «Он, кажется, опоздал».\n\nТруднее всего отличить вводное слово от такого же члена предложения. В предложении «Мне кажется странным его молчание» слово «кажется» служит сказуемым, и запятых нет. Если слово можно убрать и предложение останется верным, оно может быть вводным, но одной этой проверки мало: так же убираются частицы и наречия, которые вводными не бывают. Это «вдруг», «даже», «тоже», «почти», «буквально», «как будто», «вдобавок», «в конечном счёте», «как раз», и запятыми они не выделяются. Этот короткий список стоит выучить, а для остальных слов корректор каждый раз проверяет, какую роль слово играет в предложении.\n\nОбращение называет того, к кому обращаются, и выделяется запятыми в любом месте предложения: «Анна, подойдите», «Скажите, доктор, это надолго?». Так же выделяются междометия и слова «да» и «нет», когда они стоят в начале ответа: «Да, я приду», «Ах, какая досада!».\n\nВ ЕГЭ эти правила проверяет задание 18.',
      'Introductory words are not parts of the sentence. They show the speaker’s attitude (*конечно*, *к счастью*), name the source (*по-моему*, *по словам редактора*) or the order of thoughts (*во-первых*), and they are set off with commas on both sides.\n\nThe hard part is telling an introductory word from the same word used as a part of the sentence. A word that can be removed without breaking the sentence may be introductory, but that test is not enough: particles and adverbs such as вдруг, даже, тоже, почти, буквально, как будто, вдобавок, в конечном счёте and как раз can be removed too, and they never take commas. That short list is worth learning; for other words the proofreader checks their role every time.\n\nForms of address are set off wherever they stand, and so are interjections and да or нет opening an answer.\n\nIn the Russian state school exam (ЕГЭ), task 18 tests these rules.',
    ],
  },
  'proofreader.punct-complex': {
    summary: ['Знаки между частями сложносочинённых, сложноподчинённых и бессоюзных предложений', 'Marks between the clauses of compound, complex and asyndetic sentences'],
    body: [
      'В сложном предложении несколько грамматических основ, и границу между частями почти всегда отмечает знак. В сложносочинённом предложении части соединены союзами «и», «а», «но», «или», и перед союзом ставится запятая: «Стемнело, и в окнах зажёгся свет». Запятой нет, если части соединены союзом «и», «или», «либо» или «да» в значении «и» и у них есть общий второстепенный член или общее придаточное: «Вечером стемнело и в окнах зажёгся свет». Перед «а» и «но» запятая ставится и в этом случае.\n\nВ сложноподчинённом предложении придаточная часть обычно выделяется запятыми с обеих сторон: «Книга, которую ты принёс, оказалась скучной». Запятых нет, если придаточная часть стала устойчивым оборотом («работать как следует», «пришёл неизвестно кто») или если она сокращена до одного союзного слова («Он обещал прийти, но не сказал когда»).\n\nВ бессоюзном предложении знак выбирают по смыслу. Когда части перечисляют или сопоставляют события, ставится запятая, а если части распространены или далеки по смыслу, — точка с запятой. Двоеточие ставится, когда вторая часть поясняет первую или называет причину: «Я не пошёл: шёл дождь». Тире ставится, когда части противопоставлены, когда вторая часть называет следствие или когда первая называет условие или время: «Сказал — сделал». При противопоставлении автор может поставить и запятую: «Все счастливые семьи похожи друг на друга, каждая несчастливая семья несчастлива по-своему». В тренажёре на этом месте засчитываются запятая, тире и точка с запятой.\n\nВ ЕГЭ эти правила проверяют задания 16, 19 и 20.',
      'A compound sentence takes a comma before the conjunction joining its clauses. The comma is dropped when the clauses are joined by и, или, либо or да meaning “and” and share a secondary part or a subordinate clause; before а and но it stays. A subordinate clause is usually set off with commas on both sides, but not when it has become a set phrase (*как следует*, *неизвестно кто*) or is cut down to a single conjunctive word.\n\nIn an asyndetic sentence the mark follows the meaning: a comma for clauses that list or compare events, a semicolon for long or distant clauses, a colon when the second clause explains the first or gives its cause, and a dash for contrast, consequence, condition or time. With a contrast an author may also use a comma, and the trainer accepts a comma, a dash or a semicolon there.\n\nIn the Russian state school exam (ЕГЭ), tasks 16, 19 and 20 test these rules.',
    ],
  },
  'proofreader.punct-speech': {
    summary: ['Как оформить прямую речь, слова автора, диалог и цитату', 'How to punctuate direct speech, the author’s words, dialogue and quotation'],
    body: [
      'Прямую речь заключают в кавычки, когда она стоит в строку со словами автора. Если слова автора идут первыми, после них ставится двоеточие: Она сказала: «Я приду завтра». Если первой идёт прямая речь, после неё ставятся запятая и тире, а слова автора начинаются со строчной буквы: «Я приду завтра», — сказала она. Вопросительный и восклицательный знаки остаются внутри кавычек и заменяют запятую.\n\nЕсли реплику прерывают слова автора, перед ними ставятся запятая и тире, а если на месте разрыва стоит вопросительный или восклицательный знак или многоточие, он сохраняется и заменяет запятую: «Стойте! — крикнул сторож. — Сюда нельзя». После слов автора ставятся запятая и тире, когда предложение продолжается («Я, — сказал он, — приду»), или точка и тире, когда начинается новое предложение («Я приду, — сказал он. — Ждите»). В диалоге каждая реплика начинается с новой строки с тире, и кавычек нет.\n\nЦитату, которую приводят как прямую речь, оформляют по тем же правилам. В тексте чаще встречается другой случай: цитата входит в предложение автора, и тогда её пишут со строчной буквы, без двоеточия и без тире: Чехов писал, что «краткость — сестра таланта». Пропуск слов внутри цитаты отмечают многоточием. Мысли героя оформляют так же, как его речь.',
      'Direct speech run into the author’s words is put in quotation marks. A colon follows the author’s words when they come first; a comma and a dash follow the speech when it comes first, and the author’s words then start with a lowercase letter. A question mark or an exclamation mark stays inside the quotation marks and replaces the comma. When the author’s words interrupt a line, a comma and a dash stand before them, but a question mark, an exclamation mark or an ellipsis at the break stays and replaces the comma; after them come a comma and a dash if the sentence goes on, or a full stop and a dash if a new sentence starts. In dialogue every line starts on a new line with a dash and no quotation marks.\n\nA quotation given as speech follows the same rules. More often a quotation is part of the author’s sentence: then it starts with a small letter and takes no colon or dash. An ellipsis marks omitted words, and a character’s thoughts are punctuated like speech.',
    ],
  },
  'proofreader.punct-dash-colon': {
    summary: ['Когда ставят тире, а когда двоеточие', 'When to use a dash and when a colon'],
    body: [
      'Двоеточие предупреждает, что за ним последует пояснение, а тире чаще показывает противопоставление, следствие или пропуск слова. Ниже разобраны пять случаев, в которых корректору чаще всего приходится выбирать между этими знаками.\n\nПосле обобщающего слова перед однородными членами ставится двоеточие: «На столе лежало всё нужное: хлеб, сыр, яблоки». Если обобщающее слово стоит после перечня, перед ним ставят тире: «Хлеб, сыр, яблоки — всё было на столе». В бессоюзном предложении двоеточие ставится, когда вторая часть поясняет первую, называет причину («Я не пошёл на планёрку: мне нужно было дочитать полосу») или дополняет её после глаголов вроде «смотрю», «знаю», «чувствую» («Смотрю: на полях стоят вопросы»). Тире ставится, когда части противопоставлены, когда вторая часть называет следствие, а первая — условие или время («Сдадите текст к пятнице — поставим его в номер»).\n\nТире ставят и на месте пропущенного слова, обычно сказуемого, которое легко восстановить из соседней части: «Один автор пишет быстро, другой — медленно».\n\nТире ставят и перед приложением, когда пишущий хочет его выделить, особенно в конце предложения: «Говорили, что на набережной появилось новое лицо — дама с собачкой». В конце предложения на этом месте допустимо и двоеточие.\n\nМежду подлежащим и сказуемым, выраженными существительными в именительном падеже, ставится тире: «Ольховка — главная река Верхнереченска». Если перед сказуемым стоит отрицание «не», тире не ставят («Бедность не порок»), а при противопоставлении «не… а» тире нужно: «Он — не автор, а редактор этой книги». Тире не ставят и тогда, когда сказуемое присоединено сравнительным союзом: «Пруд как зеркало».\n\nВ ЕГЭ тире и двоеточие разбирают в задании 21.',
      'A colon warns that an explanation follows; a dash usually marks contrast, consequence or an omission. A colon follows a generalising word before a list, and a dash precedes a generalising word after a list. In an asyndetic sentence a colon introduces an explanation, a cause or a clause that completes a verb such as смотрю or знаю; a dash marks a contrast, a consequence, or a condition or time in the first clause. A dash also stands in place of an omitted word, usually a predicate that the reader restores from the clause next to it.\n\nA writer may put a dash before an apposition to stress it, especially at the end of a sentence, where a colon is also allowed.\n\nA dash stands between a subject and a predicate that are both nouns in the nominative. Before не the dash is left out (*Бедность не порок*), but a contrast with *не… а* requires it (*Он — не автор, а редактор этой книги*); no dash is used when a comparative conjunction joins the predicate.\n\nIn the Russian state school exam (ЕГЭ), task 21 asks about the dash and the colon.',
    ],
  },
  'proofreader.punct-optional': {
    summary: ['Знаки, которые автор ставит по своему выбору, и как корректору их не испортить', 'Marks the author places by choice, and how a proofreader leaves them alone'],
    body: [
      'Не каждый знак в тексте требуется правилом. Правила сами допускают варианты. Обстоятельство с предлогом «ввиду» или «благодаря» можно обособить или оставить без запятых, если оно не стоит между подлежащим и сказуемым. Тире перед союзом «и» правила требуют, когда пишущий показывает резкую смену действий или неожиданный результат («Он открыл дверь — и замер»), но есть ли здесь неожиданность, решает автор, поэтому знак остаётся на его выбор. Тире между подлежащим и сказуемым при отрицании академический справочник под редакцией Лопатина не ставит, а справочник Розенталя допускает для смыслового выделения, и часть изданий им пользуется. Такие знаки называют факультативными. Выбрав вариант, издание выдерживает его во всей книге: если в одной главе обстоятельство с «ввиду» обособлено, корректор проверяет, чтобы так же было и в остальных.\n\nАвторскими называют знаки, которых правила не предусматривают совсем: например, тире, которым писатель отделяет сказуемое-глагол, чтобы читатель задержался на паузе («А море — шумело»). Корректор такие знаки не исправляет, потому что они часть авторского стиля. Если ему кажется, что знак мешает пониманию, он не убирает знак сам, а ставит на полях вопрос редактору, и редактор решает его с автором.\n\nВ тренажёрах факультативный и авторский знаки засчитываются в обоих случаях: можно их поставить, а можно оставить промежуток пустым. После проверки такие места помечены отдельно, чтобы вы видели, где выбор был за вами, а обязательные знаки того же упражнения проверяются как обычно.',
      'Not every mark is required by a rule. The rules themselves allow variants. A circumstance with ввиду or благодаря may or may not be set off unless it stands between the subject and the predicate. A dash before и is required when the writer shows a sudden turn or an unexpected result (*Он открыл дверь — и замер*), but only the author decides whether there is a surprise, so the mark is the author’s choice. The academic reference edited by Lopatin puts no dash between subject and predicate before не, while Rosenthal allows it for emphasis, and some editions follow him. Such marks are called optional. Once an edition picks a variant, it keeps it through the whole book, and the proofreader checks that it does.\n\nAn author’s marks go further: the rules do not provide for them at all, as with a dash that sets off a verb predicate for a pause (*А море — шумело*). A proofreader does not correct such marks, because they are part of the author’s style; if one seems to obscure the meaning, the proofreader puts a query in the margin for the editor, who settles it with the author.\n\nIn the trainers an optional or author’s mark scores either way, placed or left out. After the check these places are marked so that you see where the choice was yours; required marks in the same exercise are checked as usual.',
    ],
  },
};

const theorySection = (topic: Topic): Section => ({
  id: 'theory',
  kind: 'text',
  step: 'explain',
  body: bi(THEORY[topic.id].body[0], THEORY[topic.id].body[1]),
});

const topicLesson = (topic: Topic): Lesson => ({
  id: topic.id,
  block: 'proofreader',
  title: topic.title,
  summary: bi(THEORY[topic.id].summary[0], THEORY[topic.id].summary[1]),
  introduces: [],
  uses: [],
  tier: 'core',
  minutes: topic.minutes,
  sources: SOURCES,
  sections: [
    theorySection(topic),
    trainer('trainer', 'proof.punct', bi('расстановка знаков', 'punctuation placement'), topic.trainer),
  ],
});

const practice: Lesson = {
  id: 'proofreader.punct-practice',
  block: 'proofreader',
  title: bi('Практикум по пунктуации', 'Punctuation practice'),
  summary: bi('Все знаки модуля в одном тексте, затем вычитка страницы на экране и страница на время', 'All marks of the module in one text, then proofreading a page on screen and a timed page'),
  introduces: [],
  uses: [],
  tier: 'core',
  minutes: 40,
  sources: SOURCES,
  sections: [
    // Three different passages: a placement shown above must not give away the proofreading below.
    trainer('all-marks', 'proof.punct', bi('расстановка знаков', 'punctuation placement'), { text: 'chekhov-fat-thin-1' }),
    trainer('proofread', 'proof.page', bi('вычитка страницы', 'proofreading a page'), { text: 'tolstoy-anna-1', mix: { 'punct-remove': 3, 'punct-insert': 1 } }),
    trainer('timed', 'proof.page', bi('страница на время', 'the timed page'), { timed: 300, text: 'chekhov-lady-1', mix: { 'punct-remove': 3, 'punct-insert': 1 } }, 'exit'),
  ],
};

export const PUNCT_LESSONS: Lesson[] = [...TOPICS.map(topicLesson), practice];
