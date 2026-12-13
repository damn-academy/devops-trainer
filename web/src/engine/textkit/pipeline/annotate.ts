// The annotation pipeline: clean text in, `textkit/1` annotation out. It runs
// in Node (scripts/textkit-annotate.mjs, in a pod), never on the page:
// - morphology of every word from Az.js with the OpenCorpora dictionaries;
// - a rule code for every punctuation mark from heuristics over the words
//   around it, with overrides from the text's `.rules.yaml` where the
//   heuristics cannot decide; a mark without a code fails the run;
// - spelling and grammar candidates by rule class, each wrong form checked
//   against Hunspell (dictionary-ru) and Az.js so that it is not itself a
//   correct word;
// - places where a wrong comma can be inserted.
// The person who checks the result reads the report and fixes overrides.

import type { Morph, Parse } from '../morph';
import { ruleByCode } from '../rules';
import { startsSentence, tokenize, type Token } from '../tokenize';
import type { AnnotatedText, Candidate, Fragile, InsertSite, PunctAnn, TextSource, WordAnn } from '../types';

export interface Speller {
  correct(word: string): boolean;
}

export interface CleanSource {
  id: string;
  title: string;
  sample?: boolean;
  typography?: 'own';
  source: TextSource;
  text: string;
}

/** `at` holds the text with one caret ‸ at the mark (punct) or two carets around a span (fragile, skip). */
export interface Overrides {
  /** `alt`: other marks the norm accepts here; `pair`: a group id shared by paired marks. */
  punct?: { at: string; rule: string; optional?: boolean; alt?: string[]; pair?: string }[];
  /** `accept`: today's spelling of an old form kept from the source. */
  fragile?: { at: string; why: string; accept?: string[] }[];
  /** Words that must not become candidates or insertion sites (a proper name the dictionary lacks, an archaic form). */
  skip?: { at: string }[];
  /**
   * Hand-made spelling candidates for classes the heuristics do not cover
   * (roots, suffixes, abbreviations, numbers, ё). Two carets mark the span.
   * A one-word wrong form is still checked against the dictionaries unless
   * `force` says the wrong form is a real word that this context forbids
   * («все» for «всё», «кампания» for «компания»).
   */
  candidates?: { at: string; rule: string; wrong: string[]; force?: boolean; accept?: string[] }[];
}

export interface Report {
  /** Marks without a rule, with their context: each needs an override. */
  unclassified: string[];
  /** Overrides whose anchor was not found exactly once. */
  badAnchors: string[];
  /** Words neither Hunspell nor the dictionary know: check them by eye. */
  unknownWords: string[];
  counts: Record<string, number>;
}

// ── Word lists for the heuristics ────────────────────────────────────────────

const SUBORD = new Set(['что', 'чтобы', 'когда', 'если', 'где', 'куда', 'откуда', 'кто', 'потому', 'пока', 'хотя', 'ибо', 'ли', 'как', 'чем', 'будто', 'словно', 'точно', 'который', 'которая', 'которое', 'которые', 'которого', 'которой', 'которому', 'которым', 'котором', 'которых', 'которыми', 'которую', 'отчего', 'почему', 'зачем', 'сколько', 'чей', 'чья', 'чьё', 'чьи']);
const COMPARE = new Set(['как', 'чем', 'будто', 'словно', 'точно', 'нежели']);
const COORD = new Set(['и', 'или', 'либо']);
const ADVERS = new Set(['а', 'но', 'однако', 'зато']);
const INTRO = ['конечно', 'впрочем', 'кажется', 'может быть', 'быть может', 'вероятно', 'наконец', 'во-первых', 'во-вторых', 'например', 'по-видимому', 'разумеется', 'к счастью', 'к сожалению', 'видимо', 'пожалуй', 'значит', 'итак', 'кстати', 'по-моему', 'говорят', 'оказывается', 'к примеру'];
const INTERJ = new Set(['да', 'нет', 'ах', 'ох', 'эх', 'ну', 'ой', 'ааа', 'батюшки']);
const SPEECH_VERBS = new Set(['сказать', 'говорить', 'спросить', 'ответить', 'воскликнуть', 'подумать', 'думать', 'крикнуть', 'шепнуть', 'произнести', 'начать', 'изумиться', 'соображать', 'вспоминать', 'замычать']);
const GENERALIZING = new Set(['все', 'всё', 'везде', 'всюду', 'никто', 'ничто', 'всегда', 'никогда']);
const FINITE = new Set(['VERB', 'PRTS', 'ADJS']);

/** The cases each preposition governs; a noun after it in any other case is a government error. */
export const PREP_CASES: Record<string, string[]> = {
  в: ['accs', 'loct', 'loc2'], во: ['accs', 'loct', 'loc2'], на: ['accs', 'loct', 'loc2'], с: ['gent', 'ablt', 'accs', 'gen2'], со: ['gent', 'ablt', 'accs'],
  из: ['gent', 'gen2'], у: ['gent'], к: ['datv'], ко: ['datv'], по: ['datv', 'accs', 'loct'], о: ['loct', 'accs'], об: ['loct', 'accs'], от: ['gent'],
  до: ['gent'], без: ['gent'], для: ['gent'], за: ['accs', 'ablt'], под: ['accs', 'ablt'], над: ['ablt'], перед: ['ablt'], при: ['loct'], через: ['accs'],
  между: ['ablt', 'gent'], после: ['gent'], около: ['gent'], против: ['gent'], из_за: ['gent'], из_под: ['gent'],
};
const CASES = ['nomn', 'gent', 'datv', 'accs', 'ablt', 'loct'];
const DERIVED_PREP: Record<string, string> = { 'в течение': 'в течении', 'в продолжение': 'в продолжении', вследствие: 'в следствие', ввиду: 'в виду', насчёт: 'на счёт', наподобие: 'на подобие' };

// ── Anchors ──────────────────────────────────────────────────────────────────

/** Resolve an anchor: the text without carets must occur once; returns the caret offsets. */
export function resolveAnchor(text: string, at: string): number[] | null {
  // A non-breaking space that typograf or the author put in the text matches an ordinary space of the anchor.
  const flat = (s: string) => s.replace(/\u00A0/g, ' ');
  const plain = flat(at.replace(/‸/g, ''));
  const hay = flat(text);
  const first = hay.indexOf(plain);
  if (first < 0 || hay.indexOf(plain, first + 1) >= 0) return null;
  const out: number[] = [];
  let shift = 0;
  for (let i = 0; i < at.length; i++) if (at[i] === '‸') out.push(first + i - shift++);
  return out;
}

const context = (text: string, at: number) => `${text.slice(Math.max(0, at - 30), at)}‸${text.slice(at, at + 30)}`.replace(/\n/g, ' ');

// ── The pipeline ─────────────────────────────────────────────────────────────

interface W {
  tok: Token;
  i: number; // token index
  lower: string;
  parses: Parse[];
  best: Parse | undefined;
}

export function annotate(src: CleanSource, ov: Overrides, morph: Morph, speller: Speller): { ann: AnnotatedText; report: Report } {
  const text = src.text.normalize('NFC');
  const tokens = tokenize(text);
  const report: Report = { unclassified: [], badAnchors: [], unknownWords: [], counts: {} };
  const known = (w: string) => speller.correct(w) || speller.correct(w.replace(/ё/g, 'е')) || morph.isKnown(w);

  // Words and morphology.
  const ws: W[] = [];
  const wordAt = new Map<number, W>();
  tokens.forEach((tok, i) => {
    if (tok.kind !== 'word') return;
    const parses = morph.parse(tok.text);
    const w: W = { tok, i, lower: tok.text.toLowerCase(), parses, best: parses[0] };
    ws.push(w);
    wordAt.set(i, w);
    if (!/^\d+$/.test(tok.text) && !known(tok.text)) report.unknownWords.push(tok.text);
  });
  const words: WordAnn[] = ws.map((w) => ({
    s: w.tok.start,
    e: w.tok.end,
    lemma: w.best?.lemma ?? w.lower,
    pos: w.best?.pos ?? 'UNKN',
    gr: w.best?.gr ?? [],
    ...(w.best && !w.best.known ? { guess: true as const } : {}),
  }));

  // Overrides.
  const punctOv = new Map<number, { rule: string; optional?: boolean; alt?: string[]; pair?: string }>();
  for (const o of ov.punct ?? []) {
    const pos = resolveAnchor(text, o.at);
    if (!pos || pos.length !== 1 || !ruleByCode(o.rule)) report.badAnchors.push(`punct ${o.at} (${o.rule})`);
    else punctOv.set(pos[0], { rule: o.rule, optional: o.optional, alt: o.alt, pair: o.pair });
  }
  const spanOv = (list: { at: string }[] | undefined, kind: string) => {
    const out: [number, number][] = [];
    for (const o of list ?? []) {
      const pos = resolveAnchor(text, o.at);
      if (!pos || pos.length !== 2) report.badAnchors.push(`${kind} ${o.at}`);
      else out.push([pos[0], pos[1]]);
    }
    return out;
  };
  const fragileSpans = spanOv(ov.fragile, 'fragile');
  const fragile: Fragile[] = fragileSpans.map(([s, e], k) => ({ s, e, why: ov.fragile![k].why, ...(ov.fragile![k].accept ? { accept: ov.fragile![k].accept } : {}) }));
  const skipSpans = spanOv(ov.skip, 'skip');
  const skipped = (s: number, e: number) => skipSpans.some(([a, b]) => s < b && a < e);

  // Helpers over the token stream within one paragraph.
  const isBreak = (t: Token) => t.kind === 'space' && t.text.includes('\n');
  const isPunct = (t: Token) => t.kind === 'punct';
  const segAfter = (i: number): W[] => {
    const out: W[] = [];
    for (let j = i + 1; j < tokens.length && !isBreak(tokens[j]) && !isPunct(tokens[j]); j++) if (wordAt.has(j)) out.push(wordAt.get(j)!);
    return out;
  };
  const segBefore = (i: number): W[] => {
    const out: W[] = [];
    for (let j = i - 1; j >= 0 && !isBreak(tokens[j]) && !isPunct(tokens[j]); j--) if (wordAt.has(j)) out.unshift(wordAt.get(j)!);
    return out;
  };
  /** Words to the end of the sentence (commas skipped). */
  const restOfSentence = (i: number): W[] => {
    const out: W[] = [];
    for (let j = i + 1; j < tokens.length && !isBreak(tokens[j]); j++) {
      if (isPunct(tokens[j]) && /[.!?…;]/.test(tokens[j].text)) break;
      if (wordAt.has(j)) out.push(wordAt.get(j)!);
    }
    return out;
  };
  const nextPunct = (i: number) => {
    for (let j = i + 1; j < tokens.length; j++) {
      if (tokens[j].kind === 'space') continue;
      return isPunct(tokens[j]) ? tokens[j].text : null;
    }
    return null;
  };
  const prevPunct = (i: number) => {
    for (let j = i - 1; j >= 0; j--) {
      if (tokens[j].kind === 'space') {
        if (isBreak(tokens[j])) return '\n';
        continue;
      }
      return isPunct(tokens[j]) ? tokens[j].text : null;
    }
    return '\n';
  };
  const paragraphOf = (i: number) => {
    let a = i;
    while (a > 0 && !isBreak(tokens[a - 1])) a--;
    let b = i;
    while (b < tokens.length - 1 && !isBreak(tokens[b + 1])) b++;
    return text.slice(tokens[a].start, tokens[b].end);
  };
  const isDialogue = (i: number) => /^[—«]/.test(paragraphOf(i)) || paragraphOf(i).includes('«');
  const hasFinite = (seg: W[]) => seg.some((w) => w.best && FINITE.has(w.best.pos));
  const hasSubjectAndVerb = (seg: W[]) => {
    const subj = seg.findIndex((w) => w.parses.some((p) => (p.pos === 'NOUN' || p.pos === 'NPRO') && p.gr.includes('nomn')));
    return subj >= 0 && seg.slice(subj + 1).some((w) => w.best && FINITE.has(w.best.pos));
  };
  const words2 = (seg: W[]) => seg.map((w) => w.lower).join(' ');
  const introIn = (seg: W[]) => INTRO.includes(words2(seg));
  const startsWith = (seg: W[], pos: string) => {
    const k = seg[0]?.lower === 'не' ? 1 : 0;
    return seg[k]?.parses.some((p) => p.pos === pos) ?? false;
  };

  const classify = (i: number): string | null => {
    const tok = tokens[i];
    const m = tok.text;
    if (m === '«' || m === '»') return 'punct.speech-quotes';
    if (m === '(' || m === ')') return 'punct.parenthesis';
    if (m === ';') return 'punct.asyndetic-semicolon';
    if (m === '...' || m === '…') {
      const after = segAfter(i)[0];
      return after && after.tok.text[0] === after.tok.text[0].toLowerCase() && nextPunct(i) === null ? 'punct.ellipsis' : 'punct.end';
    }
    if (m === '.' || m === '!' || m === '?') return 'punct.end';
    const before = segBefore(i);
    const after = segAfter(i);
    if (m === ':') {
      if (nextPunct(i) === '«' || nextPunct(i) === '—' || before.some((w) => SPEECH_VERBS.has(w.best?.lemma ?? ''))) return 'punct.speech-colon';
      if (before.length && GENERALIZING.has(before[before.length - 1].lower)) return 'punct.generalizing-colon';
      return 'punct.asyndetic-colon';
    }
    if (m === '—') {
      const prev = prevPunct(i);
      if (prev === '\n' || (isDialogue(i) && prev && /[»,.!?…]/.test(prev))) return 'punct.speech-dash';
      const lastBefore = before[before.length - 1];
      const rest = restOfSentence(i);
      if (lastBefore?.best?.pos === 'NOUN' && !hasFinite(after) && !hasFinite(rest.slice(0, after.length))) return 'punct.apposition-dash';
      if (hasFinite(after)) return 'punct.asyndetic-dash';
      return null;
    }
    if (m !== ',') return null;
    // A comma.
    const np = nextPunct(i);
    if (isDialogue(i) && (np === '—' || np === '»')) return 'punct.speech-comma';
    const first = after[0];
    const prevStart = before[0];
    // Closing commas: the segment before opened with the construction.
    if (before.length && introIn(before) && (prevPunct(tokens.indexOf(before[0].tok)) !== null)) return 'punct.intro';
    if (before.length === 1 && INTERJ.has(before[0].lower)) return 'punct.interjection';
    if (startsWith(before, 'GRND')) return 'punct.adverbial';
    if (startsWith(before, 'PRTF') && prevPunct(tokens.indexOf(prevStart.tok)) === ',') return 'punct.participial';
    if (prevStart && SUBORD.has(prevStart.lower) && !COMPARE.has(prevStart.lower) && prevPunct(tokens.indexOf(prevStart.tok)) === ',') {
      if (!first || !COORD.has(first.lower) || !hasSubjectAndVerb(restOfSentence(tokens.indexOf(first.tok)))) return 'punct.subordinate';
    }
    if (!first) return null;
    // Opening commas: the segment after starts the construction.
    if (introIn(after) && np === ',') return 'punct.intro';
    if (after.length === 1 && INTERJ.has(first.lower)) return 'punct.interjection';
    if (COMPARE.has(first.lower) && !hasFinite(after)) return 'punct.comparative';
    if (SUBORD.has(first.lower) || (first.best?.pos === 'PREP' && after[1] && /^котор/.test(after[1].lower))) return 'punct.subordinate';
    if (COORD.has(first.lower)) return hasSubjectAndVerb(restOfSentence(tokens.indexOf(first.tok))) ? 'punct.compound' : 'punct.homogeneous';
    if (ADVERS.has(first.lower)) return hasFinite(after) ? 'punct.compound' : 'punct.homogeneous-adversative';
    if (startsWith(after, 'GRND')) return 'punct.adverbial';
    const last = before[before.length - 1];
    if (first.parses.some((p) => p.pos === 'PRTF') && last && (last.best?.pos === 'NOUN' || last.best?.pos === 'NPRO')) return 'punct.participial';
    if (last && first.best && last.best && first.best.pos === last.best.pos && ['NOUN', 'ADJF', 'VERB', 'INFN', 'ADVB', 'PRTF'].includes(first.best.pos)) {
      const caseOf = (p: Parse) => CASES.find((c) => p.gr.includes(c));
      if (first.best.pos === 'VERB' || caseOf(first.best) === caseOf(last.best)) return 'punct.homogeneous';
    }
    return null;
  };

  const punct: PunctAnn[] = [];
  tokens.forEach((tok, i) => {
    if (tok.kind !== 'punct') return;
    const o = punctOv.get(tok.start);
    // A dot after ! or ? continues the mark («Ааа!..»): it ends the sentence too.
    const rule = o?.rule ?? (tok.text === '.' && /[!?.]/.test(text[tok.start - 1] ?? '') ? 'punct.end' : classify(i));
    if (!rule) {
      report.unclassified.push(`${tok.text}  ${context(text, tok.start)}`);
      return;
    }
    punct.push({
      s: tok.start, e: tok.end, mark: tok.text === '...' ? '…' : tok.text, rule,
      ...(o?.optional ? { optional: true as const } : {}),
      ...(o?.alt?.length ? { alt: o.alt } : {}),
      ...(o?.pair ? { pair: o.pair } : {}),
    });
    report.counts[rule] = (report.counts[rule] ?? 0) + 1;
  });

  // Spelling and grammar candidates.
  const candidates: Candidate[] = [];
  const addCand = (s: number, e: number, rule: string, wrong: string[]) => {
    const orig = text.slice(s, e);
    // A one-word wrong form must not be a word at all; a two-word form («не счастливая», «в течении») is wrong by context.
    const ok = [...new Set(wrong)].filter((x) => x !== orig && (x.includes(' ') || !known(x)));
    if (ok.length && !skipped(s, e) && !fragileSpans.some(([a, b]) => s < b && a < e)) candidates.push({ s, e, rule, wrong: ok });
  };
  const allCases = (w: W) => new Set(w.parses.flatMap((p) => p.gr.filter((g) => CASES.includes(g) || g === 'loc2' || g === 'gen2')));
  ws.forEach((w, k) => {
    const { tok } = w;
    const word = tok.text;
    const lw = w.lower;
    const pos = w.best?.pos ?? '';
    if (!w.best?.known) return;
    const cap = (x: string) => (word[0] === word[0].toUpperCase() ? x[0].toUpperCase() + x.slice(1) : x);
    // Н / НН in adjectives and participles.
    if (['ADJF', 'PRTF', 'ADJS', 'PRTS'].includes(pos)) {
      const nn = lw.lastIndexOf('нн');
      if (nn > 0) addCand(tok.start, tok.end, 'orth.nn', [cap(lw.slice(0, nn) + lw.slice(nn + 1))]);
      else {
        const m = /^(.*[аяиеыоу])н(ый|ий|ой|ая|яя|ое|ее|ые|ие|ого|его|ому|ему|ым|им|ом|ем|ую|юю|ых|их|ыми|ими)$/.exec(lw);
        if (m && pos === 'ADJF') addCand(tok.start, tok.end, 'orth.nn', [cap(`${m[1]}нн${m[2]}`)]);
      }
    }
    // НЕ with verbs and adverbial participles: written apart.
    const next = ws[k + 1];
    if (lw === 'не' && next && ['VERB', 'INFN', 'GRND'].includes(next.best?.pos ?? '') && text.slice(tok.end, next.tok.start) === ' ') {
      addCand(tok.start, next.tok.end, 'orth.ne-verb', [word + next.tok.text]);
    }
    // НЕ with adjectives and adverbs written together: the separate form is wrong without a contrast.
    if (/^не[а-яё]{3,}/.test(lw) && ['ADJF', 'ADJS', 'ADVB'].includes(pos) && known(lw.slice(2))) addCand(tok.start, tok.end, 'orth.ne-adj', [cap(`не ${lw.slice(2)}`)]);
    // ПРЕ- / ПРИ-: only when the rest of the lemma is a word, so the letters are a prefix.
    const lemma = w.best.lemma;
    const pm = /^(пре|при)(.+)$/.exec(lw);
    if (pm && /^(пре|при)/.test(lemma) && known(lemma.slice(3))) addCand(tok.start, tok.end, 'orth.pre-pri', [cap((pm[1] === 'пре' ? 'при' : 'пре') + pm[2])]);
    // -ТСЯ / -ТЬСЯ.
    if (pos === 'VERB' && /тся$/.test(lw)) addCand(tok.start, tok.end, 'orth.tsya', [cap(lw.replace(/тся$/, 'ться'))]);
    if (pos === 'INFN' && /ться$/.test(lw)) addCand(tok.start, tok.end, 'orth.tsya', [cap(lw.replace(/ться$/, 'тся'))]);
    // Hyphenated words: по-своему, кое-кто, что-то.
    if (/^(по|кое|во)-|-(то|либо|нибудь|таки|ка)$/.test(lw)) addCand(tok.start, tok.end, 'orth.hyphen', [word.replace('-', '')]);
    // Capital letters of proper names in the middle of a sentence.
    if (word[0] !== word[0].toLowerCase() && !startsSentence(text, tok.start) && w.parses.some((p) => p.gr.some((g) => ['Name', 'Surn', 'Patr', 'Geox', 'Orgn'].includes(g)))) {
      candidates.push(...(skipped(tok.start, tok.end) ? [] : [{ s: tok.start, e: tok.end, rule: 'orth.capital', wrong: [lw] }]));
    }
    // Agreement: an adjective or participle right before its noun.
    if (['ADJF', 'PRTF'].includes(pos) && !w.best.gr.some((g) => g === 'Apro' || g === 'Anum') && next?.best?.pos === 'NOUN' && text.slice(tok.end, next.tok.start) === ' ') {
      const nounCases = allCases(next);
      const own = w.best.gr.find((g) => CASES.includes(g));
      if (own && nounCases.has(own)) {
        const wrong: string[] = [];
        for (const c of CASES) {
          if (nounCases.has(c)) continue;
          const f = morph.inflect(word, lemma, pos, [c]);
          if (!f || f.toLowerCase() === lw) continue;
          const asCases = new Set(morph.parse(f).filter((p) => p.lemma === lemma).flatMap((p) => p.gr.filter((g) => CASES.includes(g))));
          if ([...asCases].some((c2) => nounCases.has(c2))) continue;
          wrong.push(cap(f));
          if (wrong.length === 2) break;
        }
        if (wrong.length && !skipped(tok.start, tok.end)) candidates.push({ s: tok.start, e: tok.end, rule: 'gram.agreement', wrong });
      }
    }
    // Government: the case after a preposition.
    if (w.parses.some((p) => p.pos === 'PREP') && PREP_CASES[lw] && next?.best?.pos === 'NOUN' && next.best.known && text.slice(tok.end, next.tok.start) === ' ') {
      const allowed = PREP_CASES[lw];
      const nounCases = allCases(next);
      if ([...nounCases].some((c) => allowed.includes(c))) {
        const wrong: string[] = [];
        for (const c of CASES) {
          if (allowed.includes(c)) continue;
          const f = morph.inflect(next.tok.text, next.best.lemma, 'NOUN', [c]);
          if (!f || f.toLowerCase() === next.lower) continue;
          const asCases = morph.parse(f).filter((p) => p.lemma === next.best!.lemma).flatMap((p) => p.gr);
          if (asCases.some((g) => allowed.includes(g))) continue;
          wrong.push(next.tok.text[0] === next.tok.text[0].toUpperCase() ? f[0].toUpperCase() + f.slice(1) : f);
          if (wrong.length === 2) break;
        }
        if (wrong.length && !skipped(next.tok.start, next.tok.end)) candidates.push({ s: next.tok.start, e: next.tok.end, rule: 'gram.government', wrong });
      }
    }
  });
  // Derived prepositions written in one or two words.
  for (const [right, wrong] of Object.entries(DERIVED_PREP)) {
    for (const m of text.matchAll(new RegExp(`(?<![\\p{L}])${right}(?![\\p{L}])`, 'giu'))) addCand(m.index!, m.index! + right.length, 'orth.derived-prep', [m[0][0] === m[0][0].toLowerCase() ? wrong : wrong[0].toUpperCase() + wrong.slice(1)]);
  }
  // Hand-made candidates come first, so they win over a heuristic one on the same span.
  const manual: Candidate[] = [];
  for (const o of ov.candidates ?? []) {
    const pos = resolveAnchor(text, o.at);
    if (!pos || pos.length !== 2 || !ruleByCode(o.rule)) {
      report.badAnchors.push(`candidate ${o.at} (${o.rule})`);
      continue;
    }
    const [s, e] = pos;
    const orig = text.slice(s, e);
    const ok = [...new Set(o.wrong)].filter((x) => x !== orig && (o.force || x.includes(' ') || !known(x)));
    if (ok.length !== new Set(o.wrong).size) report.badAnchors.push(`candidate ${o.at}: a wrong form is a dictionary word, add force: true if the context forbids it`);
    if (ok.length) manual.push({ s, e, rule: o.rule, wrong: ok, ...(o.accept?.length ? { accept: o.accept } : {}) });
  }
  candidates.unshift(...manual);
  // One candidate per span: the first class wins.
  const seen = new Set<string>();
  const uniq = candidates.filter((c) => {
    const k = `${c.s}:${c.e}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).sort((a, b) => a.s - b.s);

  // Places for a wrong comma.
  const inserts: InsertSite[] = [];
  const punctAfter = (w: W) => tokens[w.i + 1]?.kind !== 'space' || tokens[w.i + 1]?.text !== ' ';
  ws.forEach((w, k) => {
    const next = ws[k + 1];
    if (!next || punctAfter(w) || next.i !== w.i + 2 || skipped(w.tok.start, next.tok.end)) return;
    if (w.parses.some((p) => (p.pos === 'NOUN' || p.pos === 'NPRO') && p.gr.includes('nomn')) && next.best?.pos === 'VERB' && next.best.gr.includes('indc') && w.best?.gr.includes('nomn')) {
      inserts.push({ at: w.tok.end, mark: ',', rule: 'punct.extra.subject-predicate' });
    }
    const after = ws[k + 2];
    if (next.lower === 'и' && after && after.i === next.i + 2 && w.best && after.best && w.best.pos === after.best.pos && ['NOUN', 'ADJF', 'VERB', 'ADVB', 'INFN'].includes(w.best.pos)) {
      inserts.push({ at: w.tok.end, mark: ',', rule: 'punct.extra.single-and' });
    }
  });

  const ann: AnnotatedText = {
    format: 'textkit/1',
    id: src.id,
    ...(src.sample ? { sample: true } : {}),
    ...(src.typography === 'own' ? { typography: 'own' as const } : {}),
    title: src.title,
    lang: 'ru',
    source: src.source,
    text,
    words,
    punct,
    candidates: uniq,
    inserts,
    fragile,
  };
  return { ann, report };
}
