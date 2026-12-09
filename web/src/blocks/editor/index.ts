// Hidden profession «Корректор и литературный редактор», phase 0 (plan:
// ~/projects/damn-academy/editor-profession/PLAN.ru.md). Only the skeleton of
// module 4 (punctuation) exists: one lesson per topic of the plan, each with
// the punctuation trainer limited to the topic's rule codes where the sample
// texts have such marks, and a practice lesson with all three kinds of work.
// Not on the catalog (hidden product); open it by #/profession/editor.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, Lesson, Section } from '../../core/types';


// The academic spelling resource of the Russian Language Institute (RAS) and the source of the sample texts.
const SOURCES = {
  ru: [
    { title: 'Орфографический академический ресурс «Академос», Институт русского языка РАН', url: 'https://orfo.ruslang.ru/' },
    { title: 'Викитека: тексты Толстого и Чехова для учебных образцов', url: 'https://ru.wikisource.org/' },
  ],
  en: [
    { title: 'Academos, the academic spelling resource of the Russian Language Institute (RAS)', url: 'https://orfo.ruslang.ru/' },
    { title: 'Russian Wikisource: the Tolstoy and Chekhov texts of the samples', url: 'https://ru.wikisource.org/' },
  ],
};

interface Topic {
  id: string;
  title: ReturnType<typeof bi>;
  /** Rule codes of the trainer; absent when the sample texts have no such marks yet. */
  rules?: string[];
}

// Topic titles are those of the plan's module 4.
const TOPICS: Topic[] = [
  { id: 'editor.punct-homogeneous', title: bi('Однородные члены', 'Homogeneous parts'), rules: ['punct.homogeneous', 'punct.homogeneous-adversative'] },
  { id: 'editor.punct-detached', title: bi('Обособление', 'Detached constructions'), rules: ['punct.participial', 'punct.adverbial', 'punct.detached', 'punct.apposition', 'punct.apposition-dash', 'punct.comparative'] },
  { id: 'editor.punct-intro', title: bi('Вводные слова и обращения', 'Introductory words and forms of address') },
  { id: 'editor.punct-complex', title: bi('Сложные предложения', 'Complex sentences'), rules: ['punct.compound', 'punct.subordinate', 'punct.asyndetic-comma', 'punct.asyndetic-semicolon', 'punct.asyndetic-colon', 'punct.asyndetic-dash'] },
  { id: 'editor.punct-speech', title: bi('Прямая речь и цитаты', 'Direct speech and quotations'), rules: ['punct.speech-dash', 'punct.speech-comma', 'punct.speech-quotes', 'punct.speech-colon'] },
  { id: 'editor.punct-dash-colon', title: bi('Тире и двоеточие', 'The dash and the colon'), rules: ['punct.asyndetic-colon', 'punct.asyndetic-dash', 'punct.generalizing-colon', 'punct.apposition-dash'] },
  { id: 'editor.punct-optional', title: bi('Факультативные и авторские знаки', 'Optional and author’s marks') },
];

// The theory of each topic: the rule in the course's own words with examples.
const THEORY: Record<string, { summary: [string, string]; body: [string, string] }> = {
  'editor.punct-homogeneous': {
    summary: ['Когда между однородными членами ставится запятая, а когда нет', 'When a comma separates homogeneous parts and when it does not'],
    body: [
      'Однородными называют члены предложения, которые отвечают на один вопрос, относятся к одному слову и выполняют одну роль: «Он купил хлеб, молоко и сыр». Корректору эти правила нужны чаще всех остальных, потому что перечисления встречаются почти в каждом абзаце.\n\nЕсли однородные члены соединены без союзов, между ними ставится запятая: «Шли дожди, ветры, туманы». Если союз «и» или «или» повторяется, запятая ставится перед каждым союзом, начиная со второго: «И лес, и поле, и река». Перед одиночным соединительным союзом «и» запятой нет: «хлеб и молоко». Это самая частая лишняя запятая в рукописях, и генератор тренажёра нарочно вставляет её, чтобы проверить, заметите ли вы.\n\nПеред противительными союзами «а», «но», «однако» запятая нужна всегда: «Он устал, но доволен», «не дождь, а снег».',
      'Homogeneous parts answer the same question, depend on the same word and play the same role: «Он купил хлеб, молоко и сыр». A proofreader needs these rules more than any other, because lists appear in almost every paragraph.\n\nWithout conjunctions, homogeneous parts are separated by commas. When и or или is repeated, a comma goes before every conjunction from the second on. A single connecting и takes no comma; this is the most frequent extra comma in manuscripts, and the trainer inserts it on purpose to see whether you notice. The adversative conjunctions а, но and однако always take a comma.',
    ],
  },
  'editor.punct-detached': {
    summary: ['Причастные и деепричастные обороты, определения, приложения и сравнения, которые выделяются запятыми', 'Participial and adverbial participle phrases, attributes, appositions and comparisons set off by commas'],
    body: [
      'Обособить член предложения значит выделить его запятыми или тире, чтобы интонацией и смыслом отделить его от остального предложения. Корректору чаще всего встречаются пять таких случаев, и они разобраны ниже.\n\nПричастный оборот обособляется, когда стоит после слова, к которому относится: «Письмо, полученное вчера, лежало на столе». Перед определяемым словом тот же оборот обычно запятыми не выделяется: «Полученное вчера письмо лежало на столе». Деепричастный оборот выделяется запятыми почти всегда, где бы он ни стоял: «Закрыв дверь, она вышла». Так же обособляется определение, выраженное прилагательным с зависимыми словами после определяемого слова: «Дорога, мокрая от дождя, блестела под фонарями».\n\nПриложение и уточнение выделяются, когда поясняют предыдущее слово: «Анна, сестра хозяина, вошла первой». В конце предложения перед приложением часто ставят тире. Сравнительный оборот с союзами «как», «будто», «словно» выделяется запятыми: «Вода блестела, как стекло», но не обособляется, если входит в устойчивое выражение («белый как снег») или в сказуемое.',
      'To detach a part of a sentence is to set it off with commas or dashes. A participial phrase after the word it defines is detached; before that word it usually is not. An adverbial participle phrase is set off almost always. An adjective with dependent words after its noun, appositions and clarifications are detached too, and a dash often precedes an apposition at the end of a sentence. A comparative phrase with как, будто or словно takes commas unless it is a set expression or part of the predicate.',
    ],
  },
  'editor.punct-intro': {
    summary: ['Вводные слова, обращения и междометия, которые выделяются запятыми', 'Introductory words, forms of address and interjections set off by commas'],
    body: [
      'Вводные слова показывают отношение говорящего к сказанному, но не являются членами предложения: «конечно», «к счастью», «по-моему», «во-первых», «кажется». Их выделяют запятыми с обеих сторон: «Он, кажется, ушёл». Труднее всего отличить вводное слово от такого же члена предложения. В предложении «Мне кажется странным его молчание» слово «кажется» служит сказуемым, и запятых нет. Проверка простая: вводное слово можно убрать, и предложение останется верным.\n\nОбращение называет того, к кому обращаются, и выделяется запятыми в любом месте предложения: «Анна, подойдите», «Скажите, доктор, это надолго?». Так же выделяются междометия и слова «да» и «нет», когда они стоят в начале ответа: «Да, я приду».\n\nСписки вводных слов есть в справочниках, но запоминать их бесполезно: одно и то же слово бывает вводным в одном предложении и членом предложения в другом. Поэтому корректор каждый раз проверяет, какую роль слово играет в предложении.',
      'Introductory words show the speaker\'s attitude and are not parts of the sentence; they are set off with commas on both sides. The hard part is telling an introductory word from the same word used as a part of the sentence: an introductory word can be removed without breaking the sentence. Forms of address are set off wherever they stand, and so are interjections and да or нет opening an answer.',
    ],
  },
  'editor.punct-complex': {
    summary: ['Знаки между частями сложносочинённых, сложноподчинённых и бессоюзных предложений', 'Marks between the clauses of compound, complex and asyndetic sentences'],
    body: [
      'В сложном предложении несколько грамматических основ, и границу между частями почти всегда отмечает знак. В сложносочинённом предложении части соединены союзами «и», «а», «но», «или», и перед союзом ставится запятая: «Стемнело, и в окнах зажёгся свет». Запятой нет, если у частей общий второстепенный член или общее придаточное: «Вечером стемнело и в окнах зажёгся свет».\n\nВ сложноподчинённом предложении придаточная часть выделяется запятыми с обеих сторон, где бы она ни стояла: «Книга, которую ты принёс, оказалась скучной».\n\nВ бессоюзном предложении знак выбирают по смыслу. Когда части перечисляют события, ставится запятая, а если части распространены или далеки по смыслу, точка с запятой. Двоеточие ставится, когда вторая часть поясняет первую или называет причину: «Я не пошёл: шёл дождь». Тире ставится, когда части противопоставлены, когда вторая часть называет следствие или когда первая задаёт условие: «Сказал — сделал».',
      'A compound sentence takes a comma before the conjunction joining its clauses, unless the clauses share a secondary part. A subordinate clause is set off with commas on both sides. In an asyndetic sentence the mark follows the meaning: a comma for a list of events, a semicolon for long or distant clauses, a colon when the second clause explains the first or gives its cause, and a dash for contrast, consequence or condition.',
    ],
  },
  'editor.punct-speech': {
    summary: ['Как оформить прямую речь, слова автора, диалог и цитату', 'How to punctuate direct speech, the author\'s words, dialogue and quotation'],
    body: [
      'Прямую речь заключают в кавычки, когда она стоит в строку со словами автора. Если слова автора идут первыми, после них ставится двоеточие: Она сказала: «Я приду завтра». Если первой идёт прямая речь, после неё ставятся запятая и тире, а слова автора начинаются со строчной буквы: «Я приду завтра», — сказала она. Вопросительный и восклицательный знак остаются внутри кавычек и заменяют запятую.\n\nВ диалоге каждая реплика начинается с новой строки с тире, и кавычек нет. Если реплику прерывают слова автора, их отделяют тире с обеих сторон.\n\nЦитату оформляют по тем же правилам, что и прямую речь, а пропуск внутри неё отмечают многоточием. Мысли героя пунктуационно оформляют так же, как его речь.',
      'Direct speech run into the author\'s words is put in quotation marks; a colon follows the author\'s words when they come first, and a comma with a dash follows the speech when it comes first. In dialogue every line starts on a new line with a dash and no quotation marks. Quotations follow the same rules, with an ellipsis for omitted words, and a character\'s thoughts are punctuated like speech.',
    ],
  },
  'editor.punct-dash-colon': {
    summary: ['Когда ставят тире, а когда двоеточие', 'When to use a dash and when a colon'],
    body: [
      'Двоеточие предупреждает, что дальше последует пояснение, а тире чаще показывает противопоставление, следствие или пропуск. Корректор встречает оба знака в четырёх положениях.\n\nПосле обобщающего слова перед однородными членами ставится двоеточие: «На столе лежало всё нужное: хлеб, сыр, яблоки». Если обобщающее слово стоит после перечня, перед ним ставят тире. В бессоюзном предложении двоеточие ставится, когда вторая часть поясняет первую, а тире, когда части противопоставлены или вторая часть называет следствие. Перед приложением в конце предложения ставят тире, если его нужно подчеркнуть.\n\nМежду подлежащим и сказуемым, выраженными существительными в именительном падеже, тоже ставится тире: «Москва — столица России». Если перед сказуемым стоит отрицание или сравнительный союз, тире обычно нет.',
      'A colon warns that an explanation follows; a dash usually marks contrast, consequence or an omission. A colon follows a generalising word before a list, and a dash precedes a generalising word after a list. In an asyndetic sentence a colon introduces an explanation and a dash a contrast or consequence. A dash may precede a final apposition, and it stands between a nominative subject and a nominative predicate unless a negation or a comparative conjunction comes before the predicate.',
    ],
  },
  'editor.punct-optional': {
    summary: ['Знаки, которые автор ставит по своему выбору, и как корректору их не испортить', 'Marks the author places by choice, and how a proofreader leaves them alone'],
    body: [
      'Не каждый знак в тексте требуется правилом. Правила прямо допускают варианты: например, обстоятельство, выраженное существительным с предлогом, можно обособить или нет, а тире между подлежащим и сказуемым иногда ставят и при отрицании. Знаки, которые можно поставить или не ставить, называют факультативными.\n\nАвторские знаки идут дальше: писатель ставит тире там, где хочет подчеркнуть паузу, или многоточие, чтобы оборвать фразу, хотя правила этого не требуют. Корректор такие знаки не исправляет, потому что они часть авторского стиля. Если ему кажется, что знак мешает пониманию, он пишет вопрос автору на полях, а не убирает знак сам.\n\nВ тренажёрах факультативный знак засчитывается в обоих случаях: можно его поставить, а можно оставить промежуток пустым. Лишняя правка там, где автор поставил знак по своему выбору, снижает оценку, как и в настоящей работе.',
      'Not every mark is required by a rule. The rules allow variants, and such marks are called optional. Author\'s marks go further: a writer adds a dash or an ellipsis for effect. A proofreader does not correct them; if a mark seems to obscure the meaning, the proofreader asks the author in the margin. In the trainers an optional mark scores either way, and removing an author\'s mark lowers the score.',
    ],
  },
};

const theory = (topic: Topic): Section => ({
  id: 'theory',
  kind: 'text',
  step: 'explain',
  body: bi(THEORY[topic.id].body[0], THEORY[topic.id].body[1]),
});

const topicLesson = (topic: Topic): Lesson => ({
  id: topic.id,
  block: 'editor',
  title: topic.title,
  summary: bi(THEORY[topic.id].summary[0], THEORY[topic.id].summary[1]),
  introduces: [],
  uses: [],
  tier: 'core',
  minutes: 30,
  sources: SOURCES,
  sections: [
    theory(topic),
    ...(topic.rules ? [{ id: 'trainer', kind: 'widget', widget: 'proof.punct', step: 'practice', props: { rules: topic.rules } } as Section] : []),
  ],
});

const practice: Lesson = {
  id: 'editor.punct-practice',
  block: 'editor',
  title: bi('Практикум по пунктуации', 'Punctuation practice'),
  summary: bi('Все знаки модуля в одном тексте, затем вычитка страницы на экране и страница на время', 'All marks of the module in one text, then proofreading a page on screen and a timed page'),
  introduces: [],
  uses: [],
  tier: 'core',
  minutes: 40,
  sources: SOURCES,
  sections: [
    { id: 'all-marks', kind: 'widget', widget: 'proof.punct', step: 'practice', props: {} },
    { id: 'proofread', kind: 'widget', widget: 'proof.page', step: 'practice', props: { mix: { 'punct-remove': 3, 'punct-insert': 1 } } },
    { id: 'timed', kind: 'widget', widget: 'proof.page', step: 'exit', props: { timed: 300, text: 'chekhov-lady-1', mix: { 'punct-remove': 3, 'punct-insert': 1 } } },
  ],
};

const LESSONS: Lesson[] = [...TOPICS.map(topicLesson), practice];

const block: Block = {
  id: 'editor',
  order: 1010,
  hidden: true,
  title: bi('Корректор и литературный редактор', 'Proofreader and literary editor'),
  summary: bi(
    'Профессия корректора и литературного редактора: от вычитки и пунктуации до стилистической и структурной правки, работы с автором и правки текстов, написанных нейросетью. Сейчас в ней открыт модуль о пунктуации.',
    'The proofreader and literary editor profession: from proofreading and punctuation to stylistic and structural editing, working with authors and editing AI-written text. The punctuation module is open for now.',
  ),
  checklistStep: null,
  levels: {
    beginner: bi('Только начинаете править тексты или готовитесь к экзамену в школе', 'Just starting to edit texts or preparing for a school exam'),
    intermediate: bi('Учитесь на филолога или журналиста или много пишете по работе', 'Studying philology or journalism, or writing a lot at work'),
    experienced: bi('Уже правите тексты и хотите привести знания в систему', 'Already editing texts and want to put your knowledge in order'),
  },
  modules: [{ title: bi('Модуль 4. Пунктуация', 'Module 4. Punctuation'), lessons: LESSONS.map((l) => l.id) }],
  lessons: LESSONS.map((l) => l.id),
  sources: { ru: [], en: [] },
  placement: [],
};

export default defineModule({ blocks: [block], lessons: LESSONS });
