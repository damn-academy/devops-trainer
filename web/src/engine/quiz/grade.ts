// Grading of quiz items (08 §3.10, 10 §2). Pure functions, except that
// fill-command with a check and predict-output run a fresh simulated machine:
// the reference is what the simulator really does, so it never drifts.

import { evaluateCheck } from '../../core/check';
import { bi } from '../../core/i18n';
import type { Bi, QText, BugfindItem, FillCommandItem, LabelItem, MatchItem, McqItem, MultiItem, OrderItem, PredictOutputItem, QuizGrade, QuizItem } from '../../core/types';
import { createSimMachine, stripAnsi } from '../terminal/shell';

const ok = (feedback: Bi[]): QuizGrade => ({ correct: true, score: 1, feedback });

function withExplain(item: QuizItem, fb: Bi[]): Bi[] {
  return item.explain ? [...fb, item.explain] : fb;
}

export function gradeMcq(item: McqItem, choice: string): QuizGrade {
  const o = item.options.find((x) => x.id === choice);
  const correct = !!o?.correct;
  return { correct, score: correct ? 1 : 0, feedback: withExplain(item, o?.why ? [o.why] : []) };
}

const plain = (q: QText, l: 'ru' | 'en'): string => (typeof q === 'string' ? q : q[l]);

function missedNote(texts: QText[]): Bi {
  const list = (l: 'ru' | 'en') => texts.map((q) => (l === 'ru' ? `«${plain(q, l)}»` : `“${plain(q, l)}”`)).join(', ');
  return texts.length === 1
    ? bi(`Среди верных вариантов есть ещё один, который вы не отметили: ${list('ru')}.`, `There is one more correct option that you did not mark: ${list('en')}.`)
    : bi(`Среди верных вариантов есть ещё несколько, которые вы не отметили: ${list('ru')}.`, `There are more correct options that you did not mark: ${list('en')}.`);
}

export function gradeMulti(item: MultiItem, choice: string[]): QuizGrade {
  const chosen = new Set(choice);
  const right = new Set(item.options.filter((o) => o.correct).map((o) => o.id));
  const fb: Bi[] = [];
  let hits = 0;
  for (const o of item.options) {
    const picked = chosen.has(o.id);
    if (picked && o.correct) hits++;
    if (picked !== !!o.correct && o.why) fb.push(o.why);
  }
  const wrongPicks = [...chosen].filter((c) => !right.has(c)).length;
  const correct = hits === right.size && wrongPicks === 0;
  const score = Math.max(0, (hits - wrongPicks) / right.size);
  // A partly right answer must say what was missed: otherwise the explanation of
  // the missed option reads as if the option the learner picked were wrong.
  const missed = item.options.filter((o) => o.correct && !chosen.has(o.id));
  if (!correct && missed.length > 0 && hits > 0) fb.unshift(missedNote(missed.map((o) => o.text)));
  // A fully right answer explains every option that has a why, in the options' order: why each
  // right one is right, as mcq shows the why of the chosen option, and why each left-out one
  // is wrong, which is half of the question's sense (most multi items carry their model in the
  // options' why, not in explain; final pass, 18.12.2026).
  if (correct) for (const o of item.options) if (o.why) fb.push(o.why);
  return { correct, score, feedback: withExplain(item, fb) };
}

/** Length of the longest increasing subsequence: partial credit for order. */
function lis(a: number[]): number {
  const tails: number[] = [];
  for (const x of a) {
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tails[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    tails[lo] = x;
  }
  return tails.length;
}

export function gradeOrder(item: OrderItem, order: string[]): QuizGrade {
  const pos = order.map((id) => item.steps.findIndex((s) => s.id === id));
  const correct = pos.every((p, i) => p === i) && pos.length === item.steps.length;
  const score = item.steps.length ? lis(pos) / item.steps.length : 0;
  const fb: Bi[] = [];
  if (!correct) {
    const first = pos.findIndex((p, i) => p !== i);
    const misplaced = item.steps[pos[first]];
    if (misplaced?.why) fb.push(misplaced.why);
  }
  return { correct, score, feedback: withExplain(item, fb) };
}

export function gradeMatch(item: MatchItem, pairs: Record<string, string>): QuizGrade {
  let right = 0;
  const fb: Bi[] = [];
  for (const p of item.pairs) {
    if (pairs[p.id] === p.id) right++;
    else if (p.why) fb.push(p.why);
  }
  const correct = right === item.pairs.length;
  return { correct, score: right / item.pairs.length, feedback: withExplain(item, fb) };
}

export function gradeBugfind(item: BugfindItem, line: number): QuizGrade {
  const correct = item.bug.includes(line);
  const why = item.why[line];
  return { correct, score: correct ? 1 : 0, feedback: withExplain(item, why ? [why] : []) };
}

export function gradeLabel(item: LabelItem, placed: Record<string, string>): QuizGrade {
  let right = 0;
  const fb: Bi[] = [];
  for (const slot of item.diagram.slots) {
    if (placed[slot.id] === slot.answer) right++;
    else {
      const wrong = item.labels.find((l) => l.id === placed[slot.id]);
      if (wrong?.why) fb.push(wrong.why);
    }
  }
  const n = item.diagram.slots.length;
  return { correct: right === n, score: n ? right / n : 0, feedback: withExplain(item, fb) };
}

/** Normalise a command line for comparison: trim, collapse spaces, unify quotes around simple words. */
export function normalizeCommand(s: string): string {
  return s
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/(["'])([\w./:=-]+)\1/g, '$2');
}

export function fullLine(item: FillCommandItem, answer: string): string {
  return item.template ? item.template.replace(/_{3,}/, answer.trim()) : answer;
}

/**
 * Clean a line before it runs on the machine: a copied shell prompt (`$ ` or `# `)
 * at the start goes, and non-breaking spaces become ordinary ones, so the shell
 * splits the words as the learner sees them.
 */
export function cleanCommandLine(s: string): string {
  return s.replace(/\u00a0|\u202f/g, ' ').replace(/^\s*[$#]\s+/, '');
}

/**
 * The lines a learner's answer to a template can mean: the template with the answer in the gap, and, when the
 * answer repeats the template's word next to the gap (`log_source:kube_events` typed into `log_source:___`) or
 * is the whole line, that line too. The answer is checked by its meaning, not by how much of the template it
 * repeats (p35 Рафаэль: `log_source:events` became `log_source:log_source:events`).
 */
export function answerLines(item: FillCommandItem, answer: string): string[] {
  const lines = [cleanCommandLine(fullLine(item, answer))];
  if (!item.template) return lines;
  const own = cleanCommandLine(answer).trim();
  const [a, b = ''] = item.template.split(/_{3,}/);
  const head = a.split(/\s/).pop() ?? '';
  const tail = b.split(/\s/)[0] ?? '';
  let x = own;
  if (head && x.startsWith(head)) x = x.slice(head.length);
  if (tail && x.endsWith(tail)) x = x.slice(0, -tail.length);
  if (x && x !== own) lines.push(cleanCommandLine(fullLine(item, x)));
  if (/\s/.test(own)) lines.push(own);
  return lines;
}

export async function gradeFill(item: FillCommandItem, answer: string): Promise<QuizGrade> {
  const line = cleanCommandLine(fullLine(item, answer));
  // A pattern may describe the whole line or only the learner's part of it: `^maxReplicas$`
  // is written for the answer, while the line starts with the template's `kubectl`
  // (review round 23.12.2026, ЗАД-5/1: such explanations were never shown).
  const own = cleanCommandLine(answer).trim();
  const misconception = item.misconceptions?.find((m) => { const re = new RegExp(m.match); return re.test(line) || (!!item.template && re.test(own)); });
  if (item.check) {
    const m = await createSimMachine(item.setup);
    await m.exec(line);
    const r = evaluateCheck(item.check, await m.facts());
    m.dispose();
    if (r.pass) return ok(withExplain(item, []));
    return { correct: false, score: 0, feedback: withExplain(item, misconception ? [misconception.why] : []), ...(r.say ? { reason: r.say } : {}) };
  }
  const expected = (item.answers ?? []).flatMap((a) => [fullLine(item, a), a]);
  const correct = answerLines(item, answer).some((l) => expected.some((a) => sameCommand(a, l)));
  // A JSON argument (a patch, a request body) that the shell hands over as something other
  // than JSON is refused by kubectl, so it is named as the reason (review round 24.12.2026, ЗАД-11/2).
  const reason = !correct && expected.some((a) => (shellWords(a) ?? []).some(isJsonWord)) && (shellWords(line) ?? []).some((w) => /^[[{]/.test(w) && !isJsonWord(w))
    ? bi('Аргумент в фигурных скобках не разбирается как JSON: в JSON имена полей и строковые значения берутся в двойные кавычки, а весь аргумент — в одинарные, чтобы оболочка передала кавычки программе.', 'The argument in curly braces does not parse as JSON: in JSON, field names and string values go in double quotes, and the whole argument goes in single quotes so that the shell passes those quotes on to the program.')
    : undefined;
  return { correct, score: correct ? 1 : 0, feedback: withExplain(item, misconception && !correct ? [misconception.why] : []), ...(reason ? { reason } : {}) };
}

/**
 * Split a command line into the words the shell hands to the program: quotes go,
 * `\` escapes inside double quotes and outside quotes are resolved. Returns undefined
 * for an unterminated quote, which the shell refuses.
 */
export function shellWords(line: string): string[] | undefined {
  const words: string[] = [];
  let cur = '';
  let has = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "'") {
      const end = line.indexOf("'", i + 1);
      if (end < 0) return undefined;
      cur += line.slice(i + 1, end); has = true; i = end;
    } else if (c === '"') {
      let j = i + 1;
      for (; j < line.length && line[j] !== '"'; j++) {
        if (line[j] === '\\' && j + 1 < line.length && '"\\$`'.includes(line[j + 1])) { cur += line[++j]; continue; }
        cur += line[j];
      }
      if (j >= line.length) return undefined;
      has = true; i = j;
    } else if (c === '\\' && i + 1 < line.length) { cur += line[++i]; has = true; }
    else if (/\s/.test(c)) { if (has) words.push(cur); cur = ''; has = false; }
    else { cur += c; has = true; }
  }
  if (has) words.push(cur);
  return words;
}

const isJsonWord = (w: string): boolean => {
  if (!/^[[{]/.test(w)) return false;
  try { JSON.parse(w); return true; } catch { return false; }
};

/** JSON with its object keys sorted, so that two documents with the same meaning compare equal. */
const canonicalJson = (v: unknown): string => Array.isArray(v)
  ? `[${v.map(canonicalJson).join(',')}]`
  : v && typeof v === 'object'
    ? `{${Object.keys(v as Record<string, unknown>).sort().map((k) => `${JSON.stringify(k)}:${canonicalJson((v as Record<string, unknown>)[k])}`).join(',')}}`
    : JSON.stringify(v);

/**
 * Two command lines do the same thing when the shell hands the program the same words.
 * A word that is a JSON document is compared by its parsed value, so spacing inside it
 * does not matter, and a word that is not valid JSON never matches one that is. kubectl
 * reads resource types in any case (`Postgres.spec` is `postgres.spec`), but field names
 * are case-sensitive, so the type before the first dot of an explain argument is folded
 * and the rest is not (review rounds 23.12.2026 and 24.12.2026, ЗАД-11/1).
 */
/**
 * kubectl reads its output flag in every form pflag accepts: `-o yaml`, `-oyaml`, `-o=yaml`,
 * `--output yaml` and `--output=yaml` are one flag (review round 29.12.2026, ЗАД-11/2).
 * The words are brought to `-o <format>`.
 */
export function kubectlOutputWords(words: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if ((w === '-o' || w === '--output') && i + 1 < words.length) { out.push('-o', words[++i]); continue; }
    const m = /^(?:--output=|-o=?)(.+)$/.exec(w);
    if (m) { out.push('-o', m[1]); continue; }
    out.push(w);
  }
  return out;
}

export function sameCommand(expected: string, given: string): boolean {
  let a = shellWords(expected), b = shellWords(given);
  // A line that is not shell (a quote left open, as in a Vim register `"a`) is compared as text.
  if (!a || !b) return normalizeCommand(expected) === normalizeCommand(given);
  if (a[0] === 'kubectl' && b[0] === 'kubectl') { a = kubectlOutputWords(a); b = kubectlOutputWords(b); }
  if (a.length !== b.length) return false;
  const explain = a[0] === 'kubectl' && a[1] === 'explain';
  return a.every((w, i) => {
    const v = b[i];
    if (isJsonWord(w)) return isJsonWord(v) && canonicalJson(JSON.parse(w)) === canonicalJson(JSON.parse(v));
    if (explain && i >= 2 && !w.startsWith('-')) {
      const dot = (x: string) => (x.includes('.') ? x.indexOf('.') : x.length);
      return w.slice(0, dot(w)).toLowerCase() === v.slice(0, dot(v)).toLowerCase() && w.slice(dot(w)) === v.slice(dot(v));
    }
    return w === v;
  });
}

/** Normalise output for predict-output: whitespace, trailing newlines. */
export function normalizeOutput(s: string): string {
  return stripAnsi(s)
    .replace(/[ \t]+/g, ' ')
    .split('\n')
    .map((l) => l.trim())
    .join('\n')
    .trim();
}

/** Run the command of a predict-output item and return what it prints. */
export async function runPredict(item: PredictOutputItem): Promise<string> {
  if (item.program) return (await import('../code/predict')).runForPredict(item.program);
  const m = await createSimMachine(item.setup);
  const r = await m.exec(item.command);
  m.dispose();
  return stripAnsi(r.out);
}

export async function gradePredict(item: PredictOutputItem, answer: string): Promise<QuizGrade & { actual: string }> {
  const actual = await runPredict(item);
  if (item.options) {
    const g = gradeMcq({ ...item, kind: 'mcq', options: item.options }, answer);
    return { ...g, actual };
  }
  const correct = normalizeOutput(answer) === normalizeOutput(actual);
  if (!correct && item.program && sameNumbers(answer, actual)) {
    return { correct: true, score: 1, feedback: withExplain(item, reportForm(answer, actual) ? [numberFormNote(actual), REPORT_NOTE] : [numberFormNote(actual)]), actual };
  }
  return { correct, score: correct ? 1 : 0, feedback: withExplain(item, []), actual };
}

const NUM = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i;

/**
 * The same numbers written differently, line by line: «24» for a program that prints «24.0». The
 * value is right, only its form differs, so the answer counts and a note shows the exact form:
 * marking «24» wrong before the course had said that `/` gives a fractional number read as a
 * trick question (persona round of 31.12.2026).
 */
export function sameNumbers(answer: string, actual: string): boolean {
  const a = normalizeOutput(answer).split('\n');
  const b = normalizeOutput(actual).split('\n');
  if (a.length !== b.length) return false;
  const same = (x: string, y: string) => {
    const xs = x.split(' '), ys = y.split(' ');
    return xs.length === ys.length && xs.every((w, j) => w === ys[j] || (NUM.test(w) && NUM.test(ys[j]) && Number(w) === Number(ys[j])));
  };
  return a.every((x, i) => x === b[i] || same(x, b[i]) || same(bookkeeping(x), b[i]));
}

/**
 * A number written as in a report: digit groups split by spaces («86 400») and a decimal comma («24,0»).
 * The accountant persona wrote «86 400» and got «Не совсем» with no word about the space (01.01.2027).
 */
function bookkeeping(line: string): string {
  return line.replace(/(\d)[ \u00a0\u202f](?=\d{3}(?!\d))/g, '$1').replace(/(\d),(\d)/g, '$1.$2');
}

/** The answer wrote its numbers as in a report, with spaces between digit groups or a decimal comma. */
function reportForm(answer: string, actual: string): boolean {
  const a = normalizeOutput(answer).split('\n'), b = normalizeOutput(actual).split('\n');
  return a.some((x, i) => x !== b[i] && bookkeeping(x) !== x);
}

const REPORT_NOTE: Bi = {
  ru: 'Python не разделяет разряды пробелами и отделяет дробную часть точкой, а не запятой: 86 400 он печатает как `86400`, а 24,5 как `24.5`.',
  en: 'Python does not split digit groups with spaces or commas and writes the fractional part after a point: it prints 86,400 as `86400`.',
};

function numberFormNote(actual: string): Bi {
  const raw = normalizeOutput(actual);
  // The output goes into inline code on one line: a several-line output ending in «200» followed by «. Точка…»
  // became a numbered list «200. Точка…» in the explanation (teen persona, module 1, 01.01.2027).
  const exact = `\`${raw.split('\n').join(' / ')}\``;
  return /\d\.\d|\.\d|e[-+]?\d/i.test(raw)
    ? { ru: `Ответ засчитан: число то же самое. Python напечатает его в точности так: ${exact}. Дробное число Python печатает с точкой и цифрами после неё. Такое число даёт, например, деление \`/\`: в Python его результат всегда дробный, даже когда одно число делится на другое нацело.`, en: `Answer accepted: the number is the same. Python prints it exactly like this: ${exact}. Python prints a fractional number with a point and digits after it. Division with \`/\` gives one, for example: in Python its result is always fractional, even when one number divides the other evenly.` }
    : { ru: `Ответ засчитан: число то же самое. Python напечатает его в точности так: ${exact}, без дробной части, потому что это целое число.`, en: `Answer accepted: the number is the same. Python prints it exactly like this: ${exact}, without a fractional part, because it is a whole number.` };
}
