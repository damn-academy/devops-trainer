// The check report in the page: one block per test with what was checked in
// words, how many cases passed, and for the first failure the input, the
// expected and the received value (on an exam only the input and what went
// wrong), the minimal failing input, the growth chart with the reference
// curves n, n log n and n², the mutants the learner's tests caught and the
// rules on the syntax tree with their reasons.

import { h, s } from '../../core/dom';
import { bi, t, type Bi } from '../../core/i18n';
import { renderInline } from '../../core/markdown';
import { explain } from './errors';
import type { CaseReport, CheckReport, LangId, TestKind, TestReport } from './types';

const KIND: Record<string, Bi> = {
  values: bi('Ответы на заданных входах', 'Answers on given inputs'),
  io: bi('Вывод программы', 'Output of the program'),
  property: bi('Сверка с эталоном на случайных входах', 'Comparison with the reference on random inputs'),
  counterexample: bi('Ваш контрпример', 'Your counterexample'),
  structure: bi('Устройство кода', 'How the code is built'),
  growth: bi('Рост числа операций', 'Growth of the operation count'),
  mutation: bi('Ваши тесты ловят неверные версии', 'Your tests catch wrong versions'),
};

const RULE: Record<string, Bi> = {
  recursion: bi('функция вызывает саму себя', 'the function calls itself'),
  loop: bi('в коде есть цикл', 'the code has a loop'),
  'nested-loop': bi('в коде есть цикл внутри цикла', 'the code has a loop inside a loop'),
  comprehension: bi('в коде есть генератор списка', 'the code has a comprehension'),
  dict: bi('в коде есть словарь', 'the code uses a dictionary'),
  call: bi('вызывается `{v}`', '`{v}` is called'),
  import: bi('подключается модуль `{v}`', 'the module `{v}` is imported'),
  defines: bi('определена функция `{v}`', 'a function `{v}` is defined'),
  node: bi('есть конструкция `{v}`', 'the construct `{v}` is used'),
};

/**
 * The same rules said the other way round, for a forbidden thing the code does not have: a green ✓
 * next to «нельзя: в коде есть цикл» was read by every learner as «there is a loop» (UX round of
 * 31.12.2026), so the line says «Цикла в коде нет, так и нужно».
 */
const RULE_NOT: Record<string, Bi> = {
  recursion: bi('функция не вызывает саму себя', 'the function does not call itself'),
  loop: bi('цикла в коде нет', 'the code has no loop'),
  'nested-loop': bi('цикла внутри цикла в коде нет', 'the code has no loop inside a loop'),
  comprehension: bi('генератора списка в коде нет', 'the code has no comprehension'),
  dict: bi('словаря в коде нет', 'the code uses no dictionary'),
  call: bi('`{v}` не вызывается', '`{v}` is not called'),
  import: bi('модуль `{v}` не подключается', 'the module `{v}` is not imported'),
  defines: bi('функции `{v}` в коде нет', 'no function `{v}` is defined'),
  node: bi('конструкции `{v}` в коде нет', 'the construct `{v}` is not used'),
};

/**
 * Syntax-tree node names in the learner's words: a report said «нужно: есть конструкция `BinOp`»,
 * a word from inside the checker that a beginner cannot read (persona round of 31.12.2026).
 */
const NODE: Record<string, Bi> = {
  BinOp: bi('арифметическое действие (например, `+` или `/`)', 'an arithmetic operation (such as `+` or `/`)'),
  Pow: bi('возведение в степень `**`', 'raising to a power with `**`'),
  Mult: bi('умножение `*`', 'multiplication with `*`'),
  Add: bi('сложение `+`', 'addition with `+`'),
  Sub: bi('вычитание `-`', 'subtraction with `-`'),
  Div: bi('деление `/`', 'division with `/`'),
  FloorDiv: bi('деление нацело `//`', 'floor division with `//`'),
  Mod: bi('остаток от деления `%`', 'the remainder with `%`'),
  LShift: bi('сдвиг битов влево `<<`', 'a left bit shift with `<<`'),
  RShift: bi('сдвиг битов вправо `>>`', 'a right bit shift with `>>`'),
  BitAnd: bi('побитовое «и» `&`', 'a bitwise “and” with `&`'),
  BitOr: bi('побитовое «или» `|`', 'a bitwise “or” with `|`'),
  BitXor: bi('побитовое «исключающее или» `^`', 'a bitwise “exclusive or” with `^`'),
  Compare: bi('сравнение (например, `<` или `==`)', 'a comparison (such as `<` or `==`)'),
  If: bi('условие `if`', 'an `if` condition'),
  For: bi('цикл `for`', 'a `for` loop'),
  While: bi('цикл `while`', 'a `while` loop'),
  Assert: bi('проверка `assert`', 'an `assert` check'),
  Try: bi('перехват ошибки `try`', 'catching an error with `try`'),
  Global: bi('слово `global`', 'the word `global`'),
  Return: bi('возврат значения `return`', 'returning a value with `return`'),
  Lambda: bi('функция без имени `lambda`', 'a nameless function with `lambda`'),
  Expr: bi('строка, которая вычисляет значение и никуда его не записывает', 'a line that computes a value and stores it nowhere'),
  keyword: bi('именованный аргумент при вызове', 'a named argument in a call'),
};

export const L = {
  passed: bi('Решение прошло проверку.', 'The solution passed the check.'),
  failed: bi('Решение пока не прошло проверку.', 'The solution has not passed the check yet.'),
  timedOut: bi('Функция не вернула ответ за отведённое время, поэтому проверка остановилась, а оставшиеся тесты не запускались. Похоже, цикл не кончается: проверьте, что условие цикла когда-нибудь станет ложным, то есть что переменная из условия меняется внутри цикла и движется в нужную сторону.', 'The function did not return an answer in the time it is given, so the check stopped and the remaining tests did not run. It looks like a loop never ends: make sure the loop condition becomes false at some point, that is, the variable in the condition changes inside the loop and moves in the right direction.'),
  cases: bi('пройдено {p} из {n}', '{p} of {n} passed'),
  input: bi('Вход', 'Input'),
  stdin: bi('Строки ввода', 'Input lines'),
  expect: bi('Ожидалось', 'Expected'),
  got: bi('Получено', 'Received'),
  hiddenFail: bi('Не прошёл скрытый тест: его данные не показываются, чтобы решение нельзя было подогнать под ответ.', 'A hidden test failed: its data is not shown, so that the solution cannot be fitted to the answer.'),
  minimal: bi('Самый маленький вход, на котором решение ошибается', 'The smallest input on which the solution is wrong'),
  /** A rule line is a whole sentence that says what the code has and whether that is right (UX round of 31.12.2026). */
  needOk: bi('{rule}, так и нужно.', '{rule}, as required.'),
  needFail: bi('Не выполнено требование: {rule}.', 'A requirement is not met: {rule}.'),
  forbidOk: bi('{rule}, так и нужно.', '{rule}, as required.'),
  forbidFail: bi('{rule}, а здесь это запрещено', '{rule}, and that is not allowed here'),
  line: bi('строка {n}', 'line {n}'),
  growth: bi('Проверка несколько раз удвоила размер входа n и посчитала шаги программы. Число шагов растёт примерно как n в степени {e}, а задача разрешает рост не быстрее, чем n в степени {limit} (это класс {max}).', 'The check doubled the input size n several times and counted the steps of the program. The step count grows roughly as n to the power {e}, while the task allows growth no faster than n to the power {limit} (the class {max}).'),
  size: bi('размер входа', 'input size'),
  ops: bi('операции', 'operations'),
  mutants: bi('Ваши тесты поймали {k} неверных версий из {n}.', 'Your tests caught {k} of {n} wrong versions.'),
  refFails: bi('Ваши тесты не проходят даже на верной реализации, поэтому ошибка в самих тестах.', 'Your tests fail even on the correct implementation, so the mistake is in the tests themselves.'),
  survivor: bi('Версия, которую тесты не поймали', 'A version your tests did not catch'),
  counterOk: bi('Ваш вход {input} размера {size}: неверная версия {d}.', 'Your input {input} of size {size}: the wrong version {d}.'),
  differs: bi('ошибается на нём', 'gets it wrong'),
  same: bi('отвечает на нём верно', 'answers it correctly'),
  invalid: bi('Вход {input} не подходит под условие задачи.', 'The input {input} does not fit the task.'),
  tooBig: bi('Вход слишком большой: размер {size}, а нужен не больше {max}.', 'The input is too large: size {size}, while at most {max} is needed.'),
  note: bi('Пояснение проверки', 'Note from the check'),
  none: bi('Функция вернула `None`: так Python отвечает, когда выполнение функции закончилось, не дойдя до `return` с ответом. Проверьте отступы: строки под `return` в том же блоке уже не выполняются, а `if` и `return` должны стоять внутри функции на нужном уровне.', 'The function returned `None`: Python answers so when the run of the function ended without reaching a `return` with an answer. Check the indentation: lines under a `return` in the same block no longer run, and `if` and `return` must stand inside the function at the right level.'),
};

const f = (s0: string, vars: Record<string, string | number>) => s0.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));

export function kindName(kind: TestKind, title?: Bi): string {
  if (title) return t(title);
  return KIND[kind] ? t(KIND[kind]) : kind.replace(/^layer:/, '');
}

/** A rule as a statement that the code has the thing (`has`) or does not have it, first letter capital. */
export function ruleStatement(rule: string, has: boolean): string {
  const [k, v] = rule.split(':');
  const kind = k.split(' ')[0];
  const name = (v ?? '').split(' in ')[0];
  const tail = rule.includes(' in ') ? ` (${t(bi('в функции', 'in the function'))} \`${rule.split(' in ')[1]}\`)` : '';
  let text: string;
  if (has) text = kind === 'node' && NODE[name] ? f(t(bi('в коде есть {v}', 'the code has {v}')), { v: t(NODE[name]) }) + tail : ruleText(rule);
  else if (kind === 'node' && NODE[name]) text = f(t(bi('в коде нет такой конструкции: {v}', 'the code has no such construct: {v}')), { v: t(NODE[name]) }) + tail;
  else text = RULE_NOT[kind] ? f(t(RULE_NOT[kind]), { v: name }) + tail : f(t(bi('в коде нет того, что здесь запрещено: {v}', 'the code has nothing of what is forbidden here: {v}')), { v: ruleText(rule) });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** One line of the structure report: a whole sentence for each of the four cases (required or forbidden, holds or not). */
export function ruleLine(x: { rule: string; must: boolean; holds: boolean }): string {
  const ok = x.holds === x.must;
  if (x.must) return ok ? f(t(L.needOk), { rule: ruleStatement(x.rule, true) }) : f(t(L.needFail), { rule: ruleText(x.rule) });
  return ok ? f(t(L.forbidOk), { rule: ruleStatement(x.rule, false) }) : f(t(L.forbidFail), { rule: ruleStatement(x.rule, true) });
}

export function ruleText(rule: string): string {
  const [k, v] = rule.split(':');
  const name = (v ?? '').split(' in ')[0];
  const tail = rule.includes(' in ') ? ` (${t(bi('в функции', 'in the function'))} \`${rule.split(' in ')[1]}\`)` : '';
  if (k.split(' ')[0] === 'node' && NODE[name]) return t(NODE[name]) + tail;
  const base = RULE[k.split(' ')[0]];
  return base ? f(t(base), { v: name }) + tail : rule;
}

function caseBlock(c: CaseReport, lang: LangId): HTMLElement {
  if (c.hidden) return h('p.code-case', {}, t(L.hiddenFail));
  const rows: HTMLElement[] = [];
  const row = (label: Bi, value: string) => rows.push(h('div.code-kv', {}, h('span.code-k', {}, t(label)), h('pre.code-v', {}, value)));
  if (c.args !== undefined) row(L.input, c.args);
  if (c.stdin !== undefined) row(L.stdin, c.stdin || '—');
  if (c.expect !== undefined) row(L.expect, c.expect);
  if (c.got !== undefined) row(L.got, c.got);
  // Notes are prose with inline code, so they are rendered as Markdown, not as a preformatted value.
  const prose = (label: Bi, value: string) => rows.push(h('div.code-kv', {}, h('span.code-k', {}, t(label)), h('div.code-v.code-note', {}, ...renderInline(value))));
  if (c.note) prose(L.note, c.note);
  if (c.say) prose(L.note, t(c.say));
  // «Получено None» alone told a beginner nothing: a Python function returns None when its run never reached a
  // return with a value, most often because of the indentation (teen persona, lesson 6.1, 01.01.2027).
  if (lang === 'python' && !c.note && !c.say && !c.error && c.got?.trim() === 'None' && c.expect !== undefined && c.expect.trim() !== 'None') prose(L.note, t(L.none));
  const out = h('div.code-case', {}, ...rows);
  if (c.error) out.append(h('div.code-explain', {}, ...renderInline(t(explain(c.error, lang)))));
  return out;
}

function growthChart(sizes: number[], ops: number[]): SVGElement {
  const W = 260;
  const H = 150;
  const pad = 28;
  const n0 = sizes[0];
  const o0 = Math.max(1, ops[0]);
  const curves: [string, (n: number) => number][] = [
    ['n', (n) => (o0 * n) / n0],
    ['n log n', (n) => (o0 * n * Math.log2(n)) / (n0 * Math.log2(n0))],
    ['n²', (n) => (o0 * n * n) / (n0 * n0)],
  ];
  const all = [...ops.map((o) => Math.max(1, o)), ...curves.map(([, c]) => c(sizes[sizes.length - 1]))];
  const ymax = Math.log(Math.max(...all));
  const ymin = Math.log(Math.min(...all));
  const xs = (n: number) => pad + ((Math.log(n) - Math.log(n0)) / (Math.log(sizes[sizes.length - 1]) - Math.log(n0) || 1)) * (W - pad * 2);
  const ys = (v: number) => H - pad - ((Math.log(Math.max(1, v)) - ymin) / (ymax - ymin || 1)) * (H - pad * 2);
  const line = (fn: (n: number) => number) => sizes.map((n, i) => `${i ? 'L' : 'M'}${xs(n).toFixed(1)},${ys(fn(n)).toFixed(1)}`).join(' ');
  const svg = s('svg.code-growth', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${t(L.size)}: ${sizes.join(', ')}; ${t(L.ops)}: ${ops.join(', ')}` });
  for (const [name, fn] of curves) {
    svg.append(s('path.code-ref', { d: line(fn) }));
    svg.append(s('text.code-ref-label', { x: W - pad + 2, y: ys(fn(sizes[sizes.length - 1])) + 3 }, name));
  }
  svg.append(s('path.code-mine', { d: sizes.slice(0, ops.length).map((n, i) => `${i ? 'L' : 'M'}${xs(n).toFixed(1)},${ys(ops[i]).toFixed(1)}`).join(' ') }));
  ops.forEach((o, i) => svg.append(s('circle.code-dot', { cx: xs(sizes[i]), cy: ys(o), r: 3 })));
  svg.append(s('text.code-axis', { x: pad, y: H - 6 }, `${t(L.size)} →`));
  svg.append(s('text.code-axis', { x: 4, y: 12 }, `${t(L.ops)} ↑`));
  return svg;
}

function testBlock(r: TestReport, lang: LangId): HTMLElement {
  const head = h('div.code-test-head', {}, h(`span.st-icon.${r.pass ? 'ok' : 'warn'}`, { 'aria-hidden': 'true' }, r.pass ? '✓' : '!'), h('strong', {}, ...renderInline(kindName(r.kind, r.title))), h('span.muted', {}, ' · ', f(t(L.cases), { p: r.passed, n: r.total })));
  const box = h(`div.code-test${r.pass ? '.ok' : '.fail'}`, { 'data-test': r.id }, head);
  if (r.rules) {
    const ul = h('ul.code-rules', {});
    for (const x of r.rules) {
      const ok = x.holds === x.must;
      // Rules are rendered as inline Markdown: the names in them are code, not raw backticks.
      ul.append(h(`li${ok ? '.ok' : '.fail'}`, {}, `${ok ? '✓' : '✗'} `, ...renderInline(ruleLine(x)), x.line && !ok && !x.must ? ` (${f(t(L.line), { n: x.line })}).` : '', !ok && x.say ? h('div.code-say', {}, ...renderInline(t(x.say))) : null));
    }
    box.append(ul);
  }
  if (r.growth) {
    box.append(h('p', {}, f(t(L.growth), { e: r.growth.exponent.toFixed(2), limit: r.growth.limit === Infinity ? '∞' : r.growth.limit.toFixed(2), max: r.growth.max })));
    if (r.growth.ops.length >= 2) box.append(growthChart(r.growth.sizes, r.growth.ops));
  }
  if (r.mutants) {
    if (!r.mutants.refPass) box.append(h('p', {}, t(L.refFails)));
    box.append(h('p', {}, f(t(L.mutants), { k: r.mutants.killed, n: r.mutants.total })));
    if (r.mutants.survivors[0]) box.append(h('details.code-survivor', {}, h('summary', {}, t(L.survivor)), h('pre', {}, r.mutants.survivors[0])));
  }
  if (r.counter) {
    const c = r.counter;
    if (!c.valid) box.append(h('p', {}, f(t(L.invalid), { input: c.input })));
    else box.append(h('p', {}, f(t(L.counterOk), { input: c.input, size: c.size, d: t(c.differs ? L.differs : L.same) })));
    if (c.valid && c.differs && c.maxSize !== undefined && c.size > c.maxSize) box.append(h('p', {}, f(t(L.tooBig), { size: c.size, max: c.maxSize })));
  }
  if (!r.pass) {
    const first = r.cases.find((c) => !c.pass);
    if (first && !r.counter && !r.growth && !r.rules) box.append(caseBlock(first, lang));
    else if (first?.error && (r.growth || r.counter)) box.append(caseBlock(first, lang));
    if (r.minimal) box.append(h('div.code-minimal', {}, h('p', {}, h('strong', {}, t(L.minimal))), caseBlock(r.minimal, lang)));
  }
  return box;
}

export function renderReport(host: HTMLElement, r: CheckReport, lang: LangId): void {
  host.replaceChildren(h(`p.code-verdict${r.pass ? '.ok' : '.fail'}`, {}, t(r.pass ? L.passed : L.failed)));
  if (r.timedOut) host.append(h('p', {}, t(L.timedOut)));
  for (const x of r.tests) host.append(testBlock(x, lang));
}

/** One line for screen readers and the mentor. */
export function reportSummary(r: CheckReport): string {
  return `${t(r.pass ? L.passed : L.failed)} ${r.tests.map((x) => `${kindName(x.kind, x.title)}: ${x.passed}/${x.total}`).join('; ')}`;
}
