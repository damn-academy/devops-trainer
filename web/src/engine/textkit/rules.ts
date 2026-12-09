// The catalogue of rule codes. Every punctuation mark of an annotated text,
// every spelling and grammar candidate and every typography fault carries one
// of these codes; the trainers show the title after a check, and courses link
// a code to the lesson that teaches it. A code is a dotted path: the first
// part is the area (punct, orth, gram, typo), so a prefix selects a family.
// Russian titles are drafts until the course author rewrites them.

import { bi, type Bi } from '../../core/i18n';

export type RuleArea = 'punct' | 'orth' | 'gram' | 'typo';

export interface Rule {
  code: string;
  title: Bi;
  /** A paragraph of a reference book (`Лопатин, § 37`), filled in by the course author; never a quoted rule text. */
  ref?: string;
}

const r = (code: string, ru: string, en: string): Rule => ({ code, title: bi(`RU-DRAFT: ${ru}`, en) });

export const RULES: Rule[] = [
  // Punctuation
  r('punct.end', 'знак в конце предложения', 'End of a sentence'),
  r('punct.homogeneous', 'однородные члены без союза или с повторяющимся союзом', 'Homogeneous parts without a conjunction or with a repeated one'),
  r('punct.homogeneous-adversative', 'однородные члены с противительным союзом (а, но)', 'Homogeneous parts joined by an adversative conjunction (а, но)'),
  r('punct.compound', 'части сложносочинённого предложения', 'Clauses of a compound sentence'),
  r('punct.subordinate', 'придаточная часть сложноподчинённого предложения', 'A subordinate clause'),
  r('punct.asyndetic-comma', 'запятая между частями бессоюзного предложения', 'Comma between clauses without a conjunction'),
  r('punct.asyndetic-semicolon', 'точка с запятой между частями бессоюзного предложения', 'Semicolon between clauses without a conjunction'),
  r('punct.asyndetic-colon', 'двоеточие: вторая часть поясняет первую', 'Colon: the second part explains the first'),
  r('punct.asyndetic-dash', 'тире в бессоюзном предложении', 'Dash in a sentence without a conjunction'),
  r('punct.participial', 'причастный оборот после определяемого слова', 'A participial phrase after the word it defines'),
  r('punct.detached', 'обособленное определение с зависимыми словами', 'A detached attribute with dependent words'),
  r('punct.adverbial','деепричастный оборот', 'An adverbial participle phrase'),
  r('punct.apposition', 'обособленное приложение или уточнение', 'A detached apposition or clarification'),
  r('punct.apposition-dash', 'тире перед приложением в конце предложения', 'Dash before an apposition at the end of a sentence'),
  r('punct.comparative', 'сравнительный оборот', 'A comparative phrase'),
  r('punct.intro', 'вводное слово или сочетание', 'An introductory word or phrase'),
  r('punct.address', 'обращение', 'A form of address'),
  r('punct.interjection', 'междометие или слова «да» и «нет»', 'An interjection or the words да and нет'),
  r('punct.generalizing-colon', 'двоеточие после обобщающего слова', 'Colon after a generalising word'),
  r('punct.parenthesis', 'вставная конструкция в скобках', 'An insertion in brackets'),
  r('punct.speech-dash', 'тире в диалоге и при словах автора', 'Dash in dialogue and around the author’s words'),
  r('punct.speech-comma', 'запятая между прямой речью и словами автора', 'Comma between direct speech and the author’s words'),
  r('punct.speech-colon', 'двоеточие перед прямой речью', 'Colon before direct speech'),
  r('punct.speech-quotes','кавычки при прямой речи и мыслях', 'Quotation marks around direct speech and thoughts'),
  r('punct.ellipsis', 'многоточие: незаконченная мысль', 'Ellipsis: an unfinished thought'),
  r('punct.author', 'авторский знак', 'An author’s mark'),
  r('punct.extra.subject-predicate', 'лишняя запятая между подлежащим и сказуемым', 'An extra comma between subject and predicate'),
  r('punct.extra.single-and', 'лишняя запятая перед одиночным союзом «и»', 'An extra comma before a single и'),
  // Spelling
  r('orth.nn', 'Н и НН в прилагательных и причастиях', 'Н and НН in adjectives and participles'),
  r('orth.ne-verb', 'НЕ с глаголами и деепричастиями — раздельно', 'НЕ with verbs and adverbial participles is written apart'),
  r('orth.ne-adj', 'НЕ с прилагательными и наречиями', 'НЕ with adjectives and adverbs'),
  r('orth.pre-pri', 'приставки ПРЕ- и ПРИ-', 'The prefixes ПРЕ- and ПРИ-'),
  r('orth.tsya', '-ТСЯ и -ТЬСЯ в глаголах', '-ТСЯ and -ТЬСЯ in verbs'),
  r('orth.hyphen', 'дефисное написание', 'Hyphenated spelling'),
  r('orth.capital', 'прописная буква в именах собственных', 'Capital letters in proper names'),
  r('orth.derived-prep', 'производные предлоги', 'Derived prepositions'),
  // Grammar
  r('gram.agreement', 'согласование прилагательного или причастия с существительным', 'Agreement of an adjective or participle with its noun'),
  r('gram.government', 'управление: падеж после предлога', 'Government: the case after a preposition'),
  // Typography
  r('typo.quotes', 'кавычки-ёлочки вместо машинописных', 'Guillemets instead of typewriter quotes'),
  r('typo.dash', 'тире, а не дефис', 'A dash, not a hyphen'),
  r('typo.nbsp', 'неразрывный пробел', 'A non-breaking space'),
  r('typo.ellipsis', 'многоточие одним знаком', 'The ellipsis as one character'),
  r('typo.apostrophe', 'типографский апостроф', 'The typographic apostrophe'),
];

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
