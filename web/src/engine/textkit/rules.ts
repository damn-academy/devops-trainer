// The catalogue of rule codes. Every punctuation mark of an annotated text,
// every spelling and grammar candidate and every typography fault carries one
// of these codes; the trainers show the title after a check, and courses link
// a code to the lesson that teaches it. A code is a dotted path: the first
// part is the area (punct, orth, gram, typo), so a prefix selects a family.

import { bi, type Bi } from '../../core/i18n';

export type RuleArea = 'punct' | 'orth' | 'gram' | 'typo';

export interface Rule {
  code: string;
  title: Bi;
  /** A short name for marks inside the text, where the full title does not fit. */
  short?: Bi;
  /** A paragraph of a reference book (`Лопатин, § 37`), filled in by the course author; never a quoted rule text. */
  ref?: string;
}

const r = (code: string, ru: string, en: string): Rule => ({ code, title: bi(ru, en) });

export const RULES: Rule[] = [
  // Punctuation
  r('punct.end', 'точка, вопросительный или восклицательный знак в конце предложения', 'End of a sentence'),
  r('punct.homogeneous', 'запятая между однородными членами, соединёнными без союзов или повторяющимися союзами', 'Comma between homogeneous parts joined without a conjunction or by a repeated one'),
  r('punct.homogeneous-adversative', 'запятая перед противительным союзом («а», «но», «зато», «однако») и перед второй частью двойного союза («не только…, но и») между однородными членами', 'Comma before an adversative conjunction (а, но, зато, однако) or the second half of a double conjunction (не только…, но и) between homogeneous parts'),
  r('punct.compound', 'запятая между частями сложносочинённого предложения', 'Comma between the clauses of a compound sentence'),
  r('punct.subordinate', 'запятая на границе придаточной части сложноподчинённого предложения', 'Comma at the boundary of a subordinate clause'),
  r('punct.asyndetic-comma', 'запятая между частями бессоюзного сложного предложения, которые перечисляют события или сопоставляют их и тесно связаны по смыслу', 'Comma between clauses joined without a conjunction that list events or compare closely related ones'),
  r('punct.asyndetic-semicolon', 'точка с запятой между частями бессоюзного сложного предложения, которые распространены, имеют внутри запятые или далеки по смыслу', 'Semicolon between clauses joined without a conjunction that are long, contain commas or are distant in meaning'),
  r('punct.asyndetic-colon', 'двоеточие в бессоюзном сложном предложении, когда вторая часть поясняет первую, называет её причину или дополняет её после «смотрю», «знаю», «чувствую» (допустимо и тире, а после «смотрю», «смотрите» и запятая)', 'Colon between clauses joined without a conjunction when the second explains the first, gives its cause or completes a verb such as смотрю or знаю (a dash is also allowed, and after смотрю a comma)'),
  r('punct.asyndetic-dash', 'тире в бессоюзном сложном предложении при противопоставлении, следствии, условии, времени или быстрой смене событий', 'Dash between clauses joined without a conjunction: a contrast, a consequence, a condition, a time or a quick change of events'),
  r('punct.participial', 'обособление причастного оборота, который стоит после определяемого слова', 'Commas around a participial phrase that follows its noun'),
  r('punct.detached', 'обособление определения: прилагательного с зависимыми словами после определяемого слова, а также несогласованного определения (существительного с предлогом) при имени собственном, местоимении или в ряду с другими обособленными определениями', 'Commas around a detached modifier: an adjective with dependent words after its noun, or a prepositional phrase next to a proper name, a pronoun or other detached modifiers'),
  r('punct.adverbial','обособление деепричастного оборота и одиночного деепричастия, если оно сохраняет значение действия', 'Commas around an adverbial participle phrase, or a single adverbial participle that keeps the sense of an action'),
  r('punct.apposition', 'обособление приложения с зависимыми словами после определяемого слова, приложения при личном местоимении и уточняющего члена предложения', 'Commas around an apposition with dependent words after its noun, an apposition to a pronoun, or a clarifying part of the sentence'),
  r('punct.apposition-dash', 'тире перед приложением, которое пишущий хочет выделить или которым поясняет предыдущее слово; после слова, которое само требует раскрытия («одна вещь»), возможно и двоеточие', 'Dash before an apposition the writer wants to stress or uses to explain the word before it; after a word that itself calls for an explanation (одна вещь), a colon is also possible'),
  r('punct.apposition-colon', 'двоеточие перед приложением в конце предложения, когда слово перед ним само требует раскрытия («одна вещь», «новое лицо») или пояснение подчёркнуто', 'Colon before an apposition at the end of a sentence, when the word before it itself calls for an explanation (одна вещь, новое лицо) or the explanation is stressed'),
  r('punct.circumstance', 'обособление обстоятельства, выраженного существительным с производным предлогом: оборот с «ввиду» или «благодаря» обособляют по выбору пишущего и всегда, если он стоит между подлежащим и сказуемым, а оборот с «несмотря на» обособляют почти всегда', 'Commas around an adverbial with a derived preposition: with ввиду or благодаря the writer chooses, except between subject and predicate, where they are required; with несмотря на they are almost always used'),
  r('punct.subject-dash', 'тире между подлежащим и сказуемым, выраженными существительными или числительными; перед сказуемым с «не» его обычно не ставят, но при противопоставлении «не… а» оно нужно', 'Dash between a subject and a predicate that are both nouns or numerals; before a predicate with не it is usually left out, but a contrast with не… а requires it'),
  r('punct.comparative', 'выделение запятыми сравнительного оборота с союзами «как», «будто», «словно», «точно», «чем», «нежели»', 'Commas around a comparison introduced by как, будто, словно, точно, чем or нежели'),
  r('punct.intro', 'выделение запятыми вводных слов и сочетаний', 'Commas around an introductory word or phrase'),
  r('punct.address', 'выделение обращения запятыми', 'Commas around a form of address'),
  r('punct.interjection', 'выделение запятыми междометий; перед «как» и «какой» усилительное «ах» запятой можно не отделять', 'Commas around an interjection; an intensifying ах before как or какой may stand without a comma'),
  r('punct.yes-no', 'запятая после слов «да» и «нет» в начале ответа', 'Comma after да or нет at the start of an answer'),
  r('punct.generalizing-colon', 'двоеточие после обобщающего слова перед однородными членами', 'Colon after a summarising word that comes before a list'),
  r('punct.generalizing-dash', 'тире перед обобщающим словом, которое стоит после однородных членов', 'Dash before a summarising word that comes after a list'),
  r('punct.ellipsis-dash', 'тире на месте пропущенного члена предложения, если там делается пауза (при слабой паузе тире можно не ставить)', 'Dash in place of an omitted word where there is a pause (with a slight pause it may be left out)'),
  r('punct.parenthesis', 'скобки при вставной конструкции', 'Brackets: an inserted remark'),
  r('punct.speech-dash', 'тире в репликах диалога, перед словами автора и после них, перед прямой речью с нового абзаца', 'Dash in dialogue, before and after the reporting clause, and before speech that starts a new paragraph'),
  r('punct.speech-comma', 'запятая между прямой речью и словами автора', 'Comma between direct speech and the reporting clause'),
  r('punct.speech-colon', 'двоеточие перед прямой речью, которая идёт после слов автора', 'Colon before direct speech'),
  r('punct.speech-quotes','кавычки при прямой речи и при передаче мыслей героя', 'Quotation marks around direct speech and thoughts'),
  r('punct.ellipsis', 'многоточие при незаконченном высказывании или паузе', 'Ellipsis: an unfinished thought'),
  r('punct.author', 'авторский знак, которого правила не требуют', 'An author’s mark'),
  r('punct.dash-and', 'тире перед союзом «и», когда пишущий хочет показать неожиданность или резкую смену событий (ставится по выбору)', 'A dash before и for surprise or a sudden turn (the writer’s choice)'),
  r('punct.quotes', 'кавычки при названиях, цитатах и словах в особом значении', 'Quotation marks around titles, quotations and words used in a special sense'),
  r('punct.range', 'тире между числами, которые обозначают диапазон', 'The dash between numbers in a range'),
  r('punct.sign', 'знак при числе: минус, градус, параграф, номер, двоеточие во времени', 'A sign with a number: minus, degree, section, number sign, the colon in a time of day'),
  r('punct.abbr', 'точка в графическом сокращении (тыс., т. е., г.)', 'The full stop after an abbreviation (тыс., т. е., г.)'),
  r('punct.list', 'знак в конце пункта перечня: точка с запятой после пунктов со строчной буквы, точка после последнего пункта и после пунктов с прописной буквы', 'The mark at the end of a list item: a semicolon after lowercase items, a full stop after the last item and after capitalised ones'),
  r('punct.list-number', 'скобка или точка после номера пункта перечня', 'The bracket or full stop after the number of a list item'),
  r('punct.extra.subject-predicate', 'запятая между подлежащим и сказуемым не ставится', 'No comma between subject and predicate'),
  r('punct.extra.single-and', 'запятая перед одиночным союзом «и» между однородными членами не ставится', 'No comma before a single и between homogeneous parts'),
  // Spelling
  r('orth.root', 'безударные и чередующиеся гласные в корне', 'Unstressed and alternating vowels in the root'),
  r('orth.word', 'написание слова, которое проверяют по словарю: гласные в неизменяемых приставках, непроверяемые гласные и согласные, Ь и Й, ЖИ и ШИ', 'A spelling checked in the dictionary: vowels in fixed prefixes, unverifiable vowels and consonants, ь and й, жи and ши'),
  r('orth.address', 'обращение «вы» со строчной буквы, как требует руководство по стилю клиента', 'Lowercase «вы», as the client’s style guide requires'),
  r('orth.prefix','приставки на З и С, буква Ы после приставки, разделительный Ъ', 'Prefixes ending in З or С, Ы after a prefix, the hard sign'),
  r('orth.suffix', 'суффиксы существительных и глаголов: ик и ек, чик и щик, ова и ыва, гласная перед суффиксом л', 'Suffixes of nouns and verbs: ик and ек, чик and щик, ова and ыва, the vowel before л'),
  r('orth.suffix-participle', 'суффиксы действительных причастий настоящего времени: ущ/ющ у первого спряжения, ащ/ящ у второго', 'Suffixes of active present participles: ущ/ющ in the first conjugation, ащ/ящ in the second'),
  r('orth.ending', 'личные окончания глаголов и падежные окончания существительных', 'Verb endings and noun case endings'),
  r('orth.ni', 'частицы НЕ и НИ и приставки НЕ- и НИ- в местоимениях и наречиях', 'НЕ and НИ: particles, and prefixes in negative pronouns and adverbs'),
  r('orth.together', 'слитное и раздельное написание', 'Written as one word or as two'),
  r('orth.list', 'строчная или прописная буква в начале пункта перечня', 'A lowercase or capital letter at the start of a list item'),
  r('orth.abbr', 'графические сокращения и аббревиатуры', 'Abbreviations and acronyms'),
  r('orth.name', 'иноязычные имена и названия', 'Foreign names'),
  r('orth.number', 'числа в тексте: цифры или слова, наращения падежных окончаний', 'Numbers in text: figures or words, case endings after figures'),
  r('orth.yo', 'буква Ё там, где без неё слово можно прочитать иначе', 'The letter Ё where a word could be misread without it'),
  r('orth.nn', 'Н и НН в суффиксах прилагательных и причастий', 'Н and НН in adjectives and participles'),
  r('orth.ne-verb', 'НЕ с глаголами и деепричастиями: раздельно, кроме слов, которые без НЕ не употребляются (ненавидеть, недоумевая)', 'НЕ with verbs and adverbial participles: apart, except words that do not exist without НЕ (ненавидеть, недоумевая)'),
  r('orth.ne-adj', 'слитное и раздельное написание НЕ с существительными, прилагательными, наречиями и причастиями', 'НЕ with nouns, adjectives, adverbs and participles'),
  r('orth.pre-pri', 'правописание приставок ПРЕ- и ПРИ-', 'The prefixes ПРЕ- and ПРИ-'),
  r('orth.tsya', '-ТСЯ и -ТЬСЯ в глаголах: мягкий знак пишется в неопределённой форме и не пишется в третьем лице', '-ТСЯ and -ТЬСЯ: ь in the infinitive, none in the third person'),
  r('orth.hyphen', 'дефис: где он нужен и где его быть не должно', 'The hyphen: where it belongs and where it does not'),
  r('orth.capital', 'прописная или строчная буква в именах собственных, названиях, датах и должностях', 'Capital or lowercase letters in proper names, titles, dates and positions'),
  r('orth.variant', 'устаревшее написание из источника: верно и оно, и написание по современной норме', 'An old spelling kept from the source: both it and today’s spelling are right'),
  r('orth.derived-prep', 'правописание производных предлогов (в течение, вследствие, ввиду)', 'Derived prepositions (в течение, вследствие, ввиду)'),
  // Grammar
  r('gram.agreement', 'согласование прилагательного или причастия с существительным в роде, числе и падеже', 'Agreement of an adjective or participle with its noun'),
  r('gram.government', 'падеж существительного после предлога', 'Government: the case after a preposition'),
  r('gram.preposition', 'падеж после предлогов «согласно», «благодаря», «вопреки» и после «по» в значении «после»', 'The case after согласно, благодаря, вопреки and after по meaning “after”'),
  r('gram.govern-verb', 'управление: падеж или предлог после глагола и существительного (оплатить проезд, уверенность в успехе)', 'Government after a verb or a noun: the case or preposition it takes (оплатить проезд, уверенность в успехе)'),
  r('gram.paronym', 'паронимы: похожие по звучанию слова с разным значением (надеть и одеть, представить и предоставить)', 'Paronyms: similar-sounding words with different meanings (надеть and одеть, представить and предоставить)'),
  r('gram.pleonasm', 'плеоназм: лишнее слово, которое повторяет смысл соседнего (свободная вакансия, памятный сувенир)', 'Pleonasm: a superfluous word that repeats the meaning of its neighbour (свободная вакансия, памятный сувенир)'),
  r('gram.collocation', 'лексическая сочетаемость: слова, которые в языке не сочетаются (играть значение вместо иметь значение)', 'Collocation: words the language does not combine (играть значение for иметь значение)'),
  r('gram.form', 'формы слов: род, число и родительный падеж множественного числа (туфля, пара носков, нет мест)', 'Word forms: gender, number and the genitive plural (туфля, пара носков, нет мест)'),
  r('gram.numeral', 'склонение и употребление числительных (около пятисот, оба и обе, двое суток)', 'Declension and use of numerals (около пятисот, оба and обе, двое суток)'),
  // Typography
  r('typo.quotes', 'кавычки «ёлочки» вместо прямых машинописных кавычек', 'Guillemets instead of typewriter quotes'),
  r('typo.dash', 'тире, а не дефис, между словами', 'A dash, not a hyphen, between words'),
  r('typo.nbsp', 'неразрывный пробел после инициалов, между числом и единицей, после однобуквенных слов и перед тире', 'A non-breaking space after initials, between a number and its unit, after one-letter words and before a dash'),
  r('typo.ellipsis', 'многоточие одним знаком, а не тремя точками', 'The ellipsis as one character'),
  r('typo.apostrophe', 'типографский апостроф вместо машинописного', 'The typographic apostrophe'),
  r('typo.quotes-inner', 'кавычки „лапки“ внутри кавычек «ёлочек»', 'Low-high quotes „…“ inside guillemets'),
  r('typo.en-dash', 'короткое тире без пробелов между числами в диапазоне', 'The en dash between numbers in a range'),
  r('typo.minus', 'знак минуса, а не дефис, перед отрицательным числом', 'The minus sign before a negative number'),
  r('typo.hyphen', 'дефис внутри слова, а не тире', 'A hyphen inside a word, not a dash'),
  r('typo.space', 'обычный пробел там, где строку можно разорвать', 'An ordinary space where a line may break'),
];


// Short names for marks shown inside the text after a check.
const SHORT: Record<string, [string, string]> = {
  'punct.end': ['конец предложения', 'end of sentence'],
  'punct.homogeneous': ['однородные члены', 'list'],
  'punct.homogeneous-adversative': ['союзы «а», «но» и двойной союз', 'а, но, double conjunction'],
  'punct.compound': ['сложносочинённое предложение', 'compound sentence'],
  'punct.subordinate': ['придаточная часть', 'subordinate clause'],
  'punct.asyndetic-comma': ['запятая в бессоюзном предложении', 'comma, no conjunction'],
  'punct.asyndetic-semicolon': ['точка с запятой в бессоюзном предложении', 'semicolon, no conjunction'],
  'punct.asyndetic-colon': ['пояснение или причина без союза', 'explanation or cause'],
  'punct.asyndetic-dash': ['следствие, условие или противопоставление без союза', 'consequence, condition or contrast'],
  'punct.participial': ['причастный оборот', 'participial phrase'],
  'punct.detached': ['обособленное определение', 'detached modifier'],
  'punct.adverbial': ['деепричастный оборот', 'adverbial participle'],
  'punct.apposition': ['приложение', 'apposition'],
  'punct.apposition-dash': ['тире перед приложением', 'dash before apposition'],
  'punct.apposition-colon': ['двоеточие перед приложением', 'colon before apposition'],
  'punct.circumstance': ['обстоятельство с предлогом', 'adverbial with preposition'],
  'punct.subject-dash': ['тире между подлежащим и сказуемым', 'dash, subject and predicate'],
  'punct.comparative': ['сравнительный оборот', 'comparison'],
  'punct.intro': ['вводное слово', 'introductory word'],
  'punct.address': ['обращение', 'address'],
  'punct.interjection': ['междометие', 'interjection'],
  'punct.yes-no': ['«да» или «нет» в ответе', 'да or нет in an answer'],
  'punct.generalizing-colon': ['двоеточие после обобщающего слова', 'colon, summarising word'],
  'punct.generalizing-dash': ['тире перед обобщающим словом', 'dash, summarising word'],
  'punct.ellipsis-dash': ['тире на месте пропуска', 'dash for omitted word'],
  'punct.parenthesis': ['вставная конструкция', 'inserted remark'],
  'punct.speech-dash': ['тире при прямой речи', 'dash, direct speech'],
  'punct.speech-comma': ['запятая при прямой речи', 'comma, direct speech'],
  'punct.speech-colon': ['двоеточие перед прямой речью', 'colon before speech'],
  'punct.speech-quotes': ['кавычки при прямой речи и мыслях', 'quotes, speech or thought'],
  'punct.ellipsis': ['незаконченное высказывание', 'unfinished thought'],
  'punct.author': ['авторский знак', 'author’s mark'],
  'punct.dash-and': ['тире перед «и»', 'dash before и'],
  'punct.extra.subject-predicate': ['между подлежащим и сказуемым запятой нет', 'no comma between subject and predicate'],
  'punct.extra.single-and': ['перед одиночным «и» запятой нет', 'no comma before a single и'],
  'punct.abbr': ['точка в сокращении', 'abbreviation'],
  'punct.quotes': ['кавычки при названии', 'quotes, title'],
  'punct.range': ['диапазон', 'range'],
  'punct.sign': ['знак при числе', 'sign with a number'],
  'punct.list': ['конец пункта перечня', 'end of list item'],
  'punct.list-number': ['номер пункта', 'item number'],
};
for (const rule of RULES) if (SHORT[rule.code]) rule.short = bi(SHORT[rule.code][0], SHORT[rule.code][1]);

// Paragraphs of the 2006 academic reference edited by Lopatin, checked by the subject expert on 17.12.2026.
const REFS: Record<string, string> = {
  'punct.homogeneous': '§ 25, 26', 'punct.homogeneous-adversative': '§ 27, 29', 'punct.compound': '§ 112', 'punct.subordinate': '§ 115',
  'punct.asyndetic-comma': '§ 127', 'punct.asyndetic-semicolon': '§ 128', 'punct.asyndetic-colon': '§ 129', 'punct.asyndetic-dash': '§ 130',
  'punct.participial': '§ 46, 47', 'punct.detached': '§ 46, 53, 56', 'punct.adverbial': '§ 68–71', 'punct.apposition': '§ 61–63',
  'punct.apposition-dash': '§ 61, 65, 82', 'punct.apposition-colon': '§ 82', 'punct.circumstance': '§ 75', 'punct.subject-dash': '§ 10, 13, 15', 'punct.comparative': '§ 88–90',
  'punct.intro': '§ 91', 'punct.address': '§ 101', 'punct.interjection': '§ 107, 108', 'punct.yes-no': '§ 110', 'punct.generalizing-colon': '§ 33', 'punct.generalizing-dash': '§ 34',
  'punct.ellipsis-dash': '§ 16', 'punct.speech-dash': '§ 133–138', 'punct.speech-comma': '§ 133–136', 'punct.speech-colon': '§ 133, 138', 'punct.speech-quotes': '§ 133, 139',
  'punct.dash-and': '§ 31',
};
for (const rule of RULES) if (REFS[rule.code]) rule.ref = `Лопатин, ${REFS[rule.code]}`;

const BY_CODE = new Map(RULES.map((x) => [x.code, x]));

export function ruleByCode(code: string): Rule | undefined {
  return BY_CODE.get(code);
}

/** True when `code` equals one of the filters or starts with a filter ending in a dot. */
export function ruleMatches(code: string, filters?: string[]): boolean {
  if (!filters?.length) return true;
  return filters.some((f) => code === f || (f.endsWith('.') && code.startsWith(f)));
}

export function ruleArea(code: string): RuleArea {
  return code.split('.')[0] as RuleArea;
}
