// The catalogue of rule codes. Every punctuation mark of an annotated text,
// every spelling and grammar candidate and every typography fault carries one
// of these codes; the trainers show the title after a check, and courses link
// a code to the lesson that teaches it. A code is a dotted path: the first
// part is the area (punct, orth, gram, typo, proof), so a prefix selects a family.

import { bi, type Bi } from '../../core/i18n';

export type RuleArea = 'punct' | 'orth' | 'gram' | 'typo' | 'proof';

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
  r('punct.homogeneous', 'запятая между однородными членами, соединёнными без союзов или повторяющимися союзами', 'Comma: homogeneous parts without a conjunction or with a repeated one'),
  r('punct.homogeneous-adversative', 'запятая перед противительным союзом (а, но, зато, однако) и перед второй частью двойного союза («не только…, но и») между однородными членами', 'Comma: homogeneous parts joined by an adversative or double conjunction (а, но, не только… но и)'),
  r('punct.compound', 'запятая между частями сложносочинённого предложения', 'Comma: clauses of a compound sentence'),
  r('punct.subordinate', 'запятая на границе придаточной части сложноподчинённого предложения', 'Comma: subordinate clause'),
  r('punct.asyndetic-comma', 'запятая между частями бессоюзного сложного предложения, которые перечисляют или сопоставляют события', 'Comma: clauses without a conjunction listing or comparing events'),
  r('punct.asyndetic-semicolon', 'точка с запятой между распространёнными или далёкими по смыслу частями бессоюзного сложного предложения', 'Semicolon: long or distant clauses without a conjunction'),
  r('punct.asyndetic-colon', 'двоеточие в бессоюзном сложном предложении, когда вторая часть поясняет первую или называет её причину', 'Colon between clauses: explanation or cause'),
  r('punct.asyndetic-dash', 'тире в бессоюзном сложном предложении при противопоставлении, следствии, условии или быстрой смене событий', 'Dash between clauses: contrast, consequence, condition or a quick change of events'),
  r('punct.participial', 'обособление причастного оборота, который стоит после определяемого слова', 'Commas: participial phrase after the word it defines'),
  r('punct.detached', 'обособление определения, выраженного прилагательным с зависимыми словами', 'Commas: detached attribute with dependent words'),
  r('punct.adverbial','обособление деепричастного оборота и одиночного деепричастия', 'Commas: adverbial participle phrase'),
  r('punct.apposition', 'обособление распространённого приложения после определяемого слова, приложения при личном местоимении и уточняющего члена предложения', 'Commas: extended apposition after its noun, apposition to a pronoun, clarification'),
  r('punct.apposition-dash', 'тире (в конце предложения допустимо и двоеточие) перед приложением, которое пишущий хочет выделить', 'Dash (at the end of a sentence also a colon): an apposition the writer wants to stress'),
  r('punct.circumstance', 'обособление обстоятельства, выраженного существительным с производным предлогом: оборот обособляется, когда пишущий подчёркивает его смысл, и всегда, если стоит между подлежащим и сказуемым; оборот с «несмотря на» не обособляют только сразу после глагола', 'Commas: a circumstance with a derived preposition, set off for emphasis and always between subject and predicate; несмотря на stays unmarked only right after the verb'),
  r('punct.subject-dash', 'тире между подлежащим и сказуемым, выраженными существительными; перед отрицанием «не» его ставят только для смыслового выделения', 'Dash between a noun subject and a noun predicate; before не only for emphasis'),
  r('punct.comparative', 'выделение запятыми сравнительного оборота', 'Commas: comparative phrase'),
  r('punct.intro', 'выделение запятыми вводных слов и сочетаний', 'Commas: introductory word or phrase'),
  r('punct.address', 'выделение обращения запятыми', 'Commas: form of address'),
  r('punct.interjection', 'выделение междометий и слов «да» и «нет»', 'Commas: interjection, да or нет'),
  r('punct.generalizing-colon', 'двоеточие после обобщающего слова перед однородными членами', 'Colon: after a generalising word'),
  r('punct.generalizing-dash', 'тире перед обобщающим словом, которое стоит после однородных членов', 'Dash: before a generalising word that follows the list'),
  r('punct.ellipsis-dash', 'тире на месте пропущенного члена предложения (неполное предложение)', 'Dash: in place of an omitted word'),
  r('punct.parenthesis', 'скобки при вставной конструкции', 'Brackets: an inserted remark'),
  r('punct.speech-dash', 'тире в репликах диалога, перед словами автора и перед прямой речью с нового абзаца', 'Dash in dialogue and around the author’s words'),
  r('punct.speech-comma', 'запятая между прямой речью и словами автора', 'Comma between direct speech and the author’s words'),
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
  r('gram.predicate', 'согласование сказуемого с подлежащим: число и род после «кто» и «что», после числительных на «один», при однородных подлежащих и при вежливом «вы»', 'Agreement of the predicate with the subject: number and gender after кто and что, after numerals ending in один, with several subjects and with the polite вы'),
  r('gram.apposition', 'согласование приложения: приложение стоит в том же падеже, что и определяемое слово, а название в кавычках после родового слова не склоняется (производителю, компании «Северный звук»; в газете «Вечерний город»)', 'Agreement of an apposition: it takes the case of its noun, and a name in quotation marks after a generic word does not decline (производителю, компании «Северный звук»; в газете «Вечерний город»)'),
  r('gram.abbr', 'род сложносокращённого слова: сказуемое согласуется с главным словом расшифровки (ГТК — компания, поэтому «ГТК сообщила»)', 'The gender of an abbreviation: the predicate agrees with the head word of its full form (ГТК stands for компания, so ГТК сообщила)'),
  r('gram.homogeneous', 'однородные члены с разным управлением: у каждого слова своё дополнение в нужном падеже (любят свой дом и заботятся о нём)', 'Homogeneous parts that govern different cases: each word gets its own object in its own case (любят свой дом и заботятся о нём)'),
  r('gram.adverbial', 'деепричастный оборот: действие деепричастия совершает тот, кто назван подлежащим главной части', 'An adverbial participle phrase: its action is done by the subject of the main clause'),
  r('gram.participle', 'причастный оборот: причастие относится к своему определяемому слову, оборот не разрывается этим словом, причастий будущего времени нет', 'A participial phrase: the participle belongs to its own noun, the noun does not split the phrase, and there are no future participles'),
  r('gram.order', 'порядок слов: зависимые слова стоят рядом с тем словом, к которому относятся, а частицы «только» и «даже» — перед выделяемым словом', 'Word order: dependent words stand next to the word they belong to, and the particles только and даже stand before the word they single out'),
  r('gram.ambiguity', 'двусмысленность: местоимение или оборот можно отнести к двум разным словам', 'Ambiguity: a pronoun or a phrase may refer to two different words'),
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
  // Typesetting faults that proofreading marks fix (module 7, the proof.marks trainer)
  r('proof.transpose', 'переставлены соседние буквы: знак перестановки', 'Two neighbouring letters transposed: the transposition mark'),
  r('proof.letter', 'пропущена буква: знак замены соседней буквы или знак вставки', 'A letter left out: the replacement mark on the neighbouring letter or the insertion mark'),
  r('proof.split', 'слово разбито пробелом: знак сводки (слить в одно слово)', 'A word split by a space: the close-up mark'),
  r('proof.join', 'два слова набраны слитно: знак «вставить пробел»', 'Two words run together: the mark that inserts a space'),
  r('proof.double', 'слово набрано дважды: знак выкидки', 'A word set twice: the deletion mark'),
  r('proof.case', 'предложение начато со строчной буквы: знак замены с двумя чертами под буквой', 'A sentence opening with a lowercase letter: the replacement mark with the capital lines'),
  r('proof.para', 'пропущен абзац: знак абзаца перед первым словом нового абзаца', 'A paragraph break missing: the new-paragraph mark before the first word'),
  r('proof.runon', 'лишний абзац: знак «в подбор» от конца одного абзаца к началу следующего', 'A wrong paragraph break: the run-on mark from the end of one paragraph to the start of the next'),
  r('proof.digits', 'переставлены цифры числа: число сверяют с другим его упоминанием или с источником', 'Two digits of a number transposed: the number is checked against its other mention or the source'),
];


// Short names for marks shown inside the text after a check.
const SHORT: Record<string, string> = {
  'punct.end': 'конец предложения',
  'punct.homogeneous': 'однородные члены',
  'punct.homogeneous-adversative': 'союз а, но, двойной союз',
  'punct.compound': 'сложносочинённое предложение',
  'punct.subordinate': 'придаточная часть',
  'punct.asyndetic-comma': 'бессоюзное предложение',
  'punct.asyndetic-semicolon': 'бессоюзное, далёкие части',
  'punct.asyndetic-colon': 'бессоюзное, пояснение',
  'punct.asyndetic-dash': 'бессоюзное, тире',
  'punct.participial': 'причастный оборот',
  'punct.detached': 'обособленное определение',
  'punct.adverbial': 'деепричастный оборот',
  'punct.apposition': 'приложение',
  'punct.apposition-dash': 'выделенное приложение',
  'punct.circumstance': 'обстоятельство с предлогом',
  'punct.subject-dash': 'тире между подлежащим и сказуемым',
  'punct.comparative': 'сравнительный оборот',
  'punct.intro': 'вводное слово',
  'punct.address': 'обращение',
  'punct.interjection': 'междометие, «да» и «нет»',
  'punct.generalizing-colon': 'обобщающее слово',
  'punct.generalizing-dash': 'обобщающее слово после перечня',
  'punct.ellipsis-dash': 'пропуск слова',
  'punct.parenthesis': 'вставная конструкция',
  'punct.speech-dash': 'тире при прямой речи',
  'punct.speech-comma': 'прямая речь и слова автора',
  'punct.speech-colon': 'перед прямой речью',
  'punct.speech-quotes': 'прямая речь и мысли',
  'punct.ellipsis': 'незаконченное высказывание',
  'punct.author': 'авторский знак',
  'punct.dash-and': 'тире перед «и»',
  'punct.extra.subject-predicate': 'между подлежащим и сказуемым запятой нет',
  'punct.extra.single-and': 'перед одиночным «и» запятой нет',
  'punct.abbr': 'точка в сокращении',
  'punct.quotes': 'кавычки при названии',
  'punct.range': 'диапазон',
  'punct.sign': 'знак при числе',
  'punct.list': 'конец пункта перечня',
  'punct.list-number': 'номер пункта',
  'proof.transpose': 'перестановка',
  'proof.letter': 'пропущена буква',
  'proof.split': 'сводка',
  'proof.join': 'вставить пробел',
  'proof.double': 'выкидка',
  'proof.case': 'прописная буква',
  'proof.para': 'абзац',
  'proof.runon': 'в подбор',
  'proof.digits': 'переставлены цифры',
};
for (const rule of RULES) if (SHORT[rule.code]) rule.short = bi(SHORT[rule.code], rule.title.en);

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
