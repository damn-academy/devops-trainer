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
  r('punct.circumstance', 'обособление обстоятельства, выраженного существительным с предлогом («несмотря на», «ввиду», «благодаря»): при «несмотря на» почти всегда, при других предлогах по выбору пишущего', 'Commas: a circumstance with a preposition (несмотря на always, ввиду or благодаря by choice)'),
  r('punct.subject-dash', 'тире между подлежащим и сказуемым, выраженными существительными; перед отрицанием «не» его ставят только для смыслового выделения', 'Dash between a noun subject and a noun predicate; before не only for emphasis'),
  r('punct.comparative', 'выделение запятыми сравнительного оборота', 'Commas: comparative phrase'),
  r('punct.intro', 'выделение запятыми вводных слов и сочетаний', 'Commas: introductory word or phrase'),
  r('punct.address', 'выделение обращения запятыми', 'Commas: form of address'),
  r('punct.interjection', 'выделение междометий и слов «да» и «нет»', 'Commas: interjection, да or нет'),
  r('punct.generalizing-colon', 'двоеточие после обобщающего слова перед однородными членами', 'Colon: after a generalising word'),
  r('punct.parenthesis', 'скобки при вставной конструкции', 'Brackets: an inserted remark'),
  r('punct.speech-dash', 'тире в репликах диалога и перед словами автора', 'Dash in dialogue and around the author’s words'),
  r('punct.speech-comma', 'запятая между прямой речью и словами автора', 'Comma between direct speech and the author’s words'),
  r('punct.speech-colon', 'двоеточие перед прямой речью, которая идёт после слов автора', 'Colon before direct speech'),
  r('punct.speech-quotes','кавычки при прямой речи и при передаче мыслей героя', 'Quotation marks around direct speech and thoughts'),
  r('punct.ellipsis', 'многоточие при незаконченном высказывании или паузе', 'Ellipsis: an unfinished thought'),
  r('punct.author', 'авторский знак, которого правила не требуют', 'An author’s mark'),
  r('punct.extra.subject-predicate', 'запятая между подлежащим и сказуемым не ставится', 'No comma between subject and predicate'),
  r('punct.extra.single-and', 'запятая перед одиночным союзом «и» между однородными членами не ставится', 'No comma before a single и between homogeneous parts'),
  // Spelling
  r('orth.nn', 'Н и НН в суффиксах прилагательных и причастий', 'Н and НН in adjectives and participles'),
  r('orth.ne-verb', 'раздельное написание НЕ с глаголами и деепричастиями', 'НЕ with verbs and adverbial participles is written apart'),
  r('orth.ne-adj', 'слитное и раздельное написание НЕ с прилагательными и наречиями', 'НЕ with adjectives and adverbs'),
  r('orth.pre-pri', 'правописание приставок ПРЕ- и ПРИ-', 'The prefixes ПРЕ- and ПРИ-'),
  r('orth.tsya', '-ТСЯ и -ТЬСЯ в глаголах: мягкий знак пишется в неопределённой форме и не пишется в третьем лице', '-ТСЯ and -ТЬСЯ in verbs'),
  r('orth.hyphen', 'написание через дефис', 'Hyphenated spelling'),
  r('orth.capital', 'прописная буква в именах собственных и названиях', 'Capital letters in proper names'),
  r('orth.variant', 'устаревшее написание из источника: верно и оно, и написание по современной норме', 'An old spelling kept from the source: both it and today’s spelling are right'),
  r('orth.derived-prep', 'правописание производных предлогов (в течение, вследствие, ввиду)', 'Derived prepositions'),
  // Grammar
  r('gram.agreement', 'согласование прилагательного или причастия с существительным в роде, числе и падеже', 'Agreement of an adjective or participle with its noun'),
  r('gram.government', 'падеж существительного после предлога', 'Government: the case after a preposition'),
  // Typography
  r('typo.quotes', 'кавычки «ёлочки» вместо прямых машинописных кавычек', 'Guillemets instead of typewriter quotes'),
  r('typo.dash', 'тире, а не дефис, между словами', 'A dash, not a hyphen'),
  r('typo.nbsp', 'неразрывный пробел после инициалов, между числом и единицей и после коротких слов', 'A non-breaking space'),
  r('typo.ellipsis', 'многоточие одним знаком, а не тремя точками', 'The ellipsis as one character'),
  r('typo.apostrophe', 'типографский апостроф вместо машинописного', 'The typographic apostrophe'),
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
  'punct.apposition-dash': 'приложение, тире',
  'punct.circumstance': 'обстоятельство с предлогом',
  'punct.subject-dash': 'тире между подлежащим и сказуемым',
  'punct.comparative': 'сравнительный оборот',
  'punct.intro': 'вводное слово',
  'punct.address': 'обращение',
  'punct.interjection': 'междометие, «да» и «нет»',
  'punct.generalizing-colon': 'обобщающее слово',
  'punct.parenthesis': 'вставная конструкция',
  'punct.speech-dash': 'диалог и слова автора',
  'punct.speech-comma': 'прямая речь и слова автора',
  'punct.speech-colon': 'перед прямой речью',
  'punct.speech-quotes': 'кавычки при прямой речи',
  'punct.ellipsis': 'незаконченное высказывание',
  'punct.author': 'авторский знак',
  'punct.extra.subject-predicate': 'между подлежащим и сказуемым запятой нет',
  'punct.extra.single-and': 'перед одиночным «и» запятой нет',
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
