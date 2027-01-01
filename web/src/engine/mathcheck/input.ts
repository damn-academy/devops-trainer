// The answer field: a MathLive field with its own on-screen keyboard (it
// opens on a phone when the field gets focus, with the layouts a task names)
// and, always beside it, a plain text field for those who prefer a keyboard
// or use a screen reader. Both give one expression: typing in one updates
// the other. Under them the answer is shown as KaTeX renders it, so a typing
// mistake is visible before the check. MathLive (about 228 kB gzip) loads
// only when a field is mounted; the text field works before that.

import { h } from '../../core/dom';
import { bi, t, type Bi } from '../../core/i18n';
import { parse, ParseError, toTex } from './expr';
import { latexToText } from './latex';
import type { KeyboardLayout, MathSpec, MathType } from './spec';
import { parseErrorWhy } from './check';
import { notice } from './licences';
import { renderTex } from './tex';

export interface MathInputOptions {
  id: string;
  type: MathType;
  /** Variables of the task, listed under the field and used to read the preview. */
  vars?: string[];
  keyboard?: KeyboardLayout[];
  label?: Bi;
  /** The line under the field about how to type the answer, when the type's default does not fit the task. */
  format?: Bi;
  /** A binary number: the preview reads 0b101 as 101, as the check does. */
  binary?: boolean;
}

const BINARY = bi('Двоичная запись: только цифры 0 и 1, например 101101; приставку 0b можно не писать.', 'Binary notation: only the digits 0 and 1, for example 101101; the 0b prefix may be left out.');

/** The format line a task needs instead of its type's default (a binary number is not typed like a fraction). */
export function formatFor(spec: MathSpec): Bi | undefined {
  return spec.type === 'number' && spec.binary ? BINARY : undefined;
}

export interface MathInput {
  el: HTMLElement;
  /** The answer as plain text. */
  value(): string;
  set(text: string): void;
  onChange(fn: (text: string) => void): void;
  /** Called on Enter in either field. */
  onSubmit(fn: () => void): void;
  disable(on: boolean): void;
  focus(): void;
}

const T = {
  answer: bi('Ответ', 'Answer'),
  visual: bi('Поле формулы', 'Formula field'),
  text: bi('Или текстом', 'Or as text'),
  textAria: bi('Ответ текстом', 'Answer as text'),
  preview: bi('Так прочитан ваш ответ', 'This is how your answer reads'),
  loading: bi('Поле формулы загружается; текстовое поле уже работает.', 'The formula field is loading; the text field already works.'),
  vars: bi('Переменные: {v}.', 'Variables: {v}.'),
  unread: bi('Запись пока не читается: ', 'The answer does not read yet: '),
};

/** How each answer type is typed, shown under the field. */
const FORMAT: Partial<Record<MathType, Bi>> = {
  number: bi('Число: целое, дробь 3/4, десятичная дробь с запятой или точкой; корень пишется как √2 или корень(2), число π как пи или pi, бесконечность как ∞.', 'A number: an integer, a fraction 3/4, a decimal with a point or comma; a root is written √2 or sqrt(2), the number π as pi, infinity as ∞ or inf.'),
  expr: bi('Выражение: умножение можно не писать (2x sin x), степень ^, корень sqrt( ), логарифм ln( ).', 'An expression: multiplication may be left out (2x sin x), power ^, root sqrt( ), logarithm ln( ).'),
  equation: bi('Уравнение или неравенство со знаком =, <, >, <= или >=.', 'An equation or inequality with =, <, >, <= or >=.'),
  set: bi('Множество в фигурных скобках через запятую: {1, 2, 3}; с десятичными запятыми — через точку с запятой.', 'A set in braces, separated by commas: {1, 2, 3}.'),
  tuple: bi('Набор в круглых скобках по порядку: (1, 2).', 'A tuple in round brackets, in order: (1, 2).'),
  vector: bi('Вектор в круглых скобках: (1, −2, 3).', 'A vector in round brackets: (1, −2, 3).'),
  matrix: bi('Матрица по строкам: [[1, 2], [3, 4]] или [1 2; 3 4].', 'A matrix by rows: [[1, 2], [3, 4]] or [1 2; 3 4].'),
  interval: bi('Промежуток: [1; 3), (−inf; 2] ∪ (5; inf); квадратная скобка включает конец.', 'An interval: [1, 3), (−inf, 2] ∪ (5, inf); a square bracket includes the end.'),
  system: bi('Уравнения через точку с запятой: x + y = 3; x − y = 1.', 'Equations separated by semicolons: x + y = 3; x − y = 1.'),
  sequence: bi('Значения по порядку, через запятую или пробел: 1, 0, 0, 1.', 'The values in order, separated by commas or spaces: 1, 0, 0, 1.'),
  antiderivative: bi('Первообразная; постоянную можно дописать как + C.', 'An antiderivative; the constant may be added as + C.'),
  'kernel-basis': bi('Векторы базиса через запятую: (1, −2, 1), (0, 1, 3).', 'Basis vectors separated by commas: (1, −2, 1), (0, 1, 3).'),
  eigenvector: bi('Вектор в круглых скобках: (1, 2).', 'A vector in round brackets: (1, 2).'),
  'topo-order': bi('Вершины по порядку через запятую: A, C, B.', 'The nodes in order separated by commas: A, C, B.'),
  counterexample: bi('Значения переменных: n = 40 (или x = 1, y = 2).', 'Values of the variables: n = 40 (or x = 1, y = 2).'),
};

// ── keyboard layouts of MathLive ──

type Keycap = string | { latex?: string; label?: string; insert?: string; class?: string; command?: unknown; width?: number; ariaLabel?: string };
interface Layout { id?: string; label: string; tooltip?: string; rows: Keycap[][] }

const NAV: Keycap[] = ['[left]', '[right]', '[backspace]', '[hide-keyboard]'];

export const LAYOUTS: Record<KeyboardLayout, (l: 'ru' | 'en') => Layout> = {
  numbers: (l) => ({
    id: 'dt-numbers',
    label: '123',
    tooltip: l === 'ru' ? 'Числа и дроби' : 'Numbers and fractions',
    rows: [
      ['7', '8', '9', { latex: '\\frac{#@}{#?}', label: 'a/b', ariaLabel: l === 'ru' ? 'дробь' : 'fraction' }, '(', ')'],
      ['4', '5', '6', { latex: '\\cdot', label: '×' }, { latex: '#@^{#?}', label: 'xⁿ' }, '%'],
      ['1', '2', '3', '-', { latex: '\\sqrt{#0}', label: '√' }, { latex: '\\infty', label: '∞' }],
      ['0', { insert: '{,}', label: ',', ariaLabel: l === 'ru' ? 'десятичная запятая' : 'decimal comma' }, '.', '+', '=', ...NAV],
    ],
  }),
  variables: (l) => ({
    id: 'dt-variables',
    label: 'x y',
    tooltip: l === 'ru' ? 'Переменные и степени' : 'Variables and powers',
    rows: [
      ['x', 'y', 'z', 't', 'n', 'k', { latex: '\\pi', label: 'π' }, { latex: 'e', label: 'e' }],
      ['a', 'b', 'c', { latex: '#@^{2}', label: 'x²' }, { latex: '#@^{#?}', label: 'xⁿ' }, { latex: '#@_{#?}', label: 'xₙ' }, { latex: '\\sqrt{#0}', label: '√' }, { latex: '\\frac{#@}{#?}', label: 'a/b' }],
      ['(', ')', '+', '-', { latex: '\\cdot', label: '×' }, '<', '>', '='],
      [{ latex: '\\le', label: '≤' }, { latex: '\\ge', label: '≥' }, { latex: '\\lambda', label: 'λ' }, { latex: '\\theta', label: 'θ' }, ...NAV],
    ],
  }),
  functions: (l) => ({
    id: 'dt-functions',
    label: 'f(x)',
    tooltip: l === 'ru' ? 'Функции' : 'Functions',
    rows: [
      [{ latex: '\\sin(#0)', label: 'sin' }, { latex: '\\cos(#0)', label: 'cos' }, { latex: '\\tan(#0)', label: 'tan' }, { latex: '\\arcsin(#0)', label: 'arcsin' }, { latex: '\\arccos(#0)', label: 'arccos' }, { latex: '\\arctan(#0)', label: 'arctan' }],
      [{ latex: '\\ln(#0)', label: 'ln' }, { latex: '\\log_{#?}(#0)', label: 'logₐ' }, { latex: 'e^{#0}', label: 'eˣ' }, { latex: '\\left|#0\\right|', label: '|x|' }, { latex: '#@!', label: 'n!' }, { latex: '\\binom{#?}{#?}', label: 'C(n,k)' }],
      ['x', 'n', '(', ')', { latex: '\\sqrt[#?]{#0}', label: 'ⁿ√' }, ...NAV],
    ],
  }),
  matrix: (l) => ({
    id: 'dt-matrix',
    label: '[ ]',
    tooltip: l === 'ru' ? 'Матрицы и векторы' : 'Matrices and vectors',
    rows: [
      [{ latex: '\\begin{pmatrix}#?&#?\\\\#?&#?\\end{pmatrix}', label: '2×2' }, { latex: '\\begin{pmatrix}#?&#?&#?\\\\#?&#?&#?\\\\#?&#?&#?\\end{pmatrix}', label: '3×3' }, { latex: '\\begin{pmatrix}#?\\\\#?\\end{pmatrix}', label: '2×1' }, { label: l === 'ru' ? '+ строка' : '+ row', command: ['performWithFeedback', 'addRowAfter'] }, { label: l === 'ru' ? '+ столбец' : '+ column', command: ['performWithFeedback', 'addColumnAfter'] }],
      ['(', ')', ',', ';', '-', { latex: '\\frac{#@}{#?}', label: 'a/b' }],
      ['7', '8', '9', '4', '5', '6'],
      ['1', '2', '3', '0', ...NAV],
    ],
  }),
  sets: (l) => ({
    id: 'dt-sets',
    label: '{ }',
    tooltip: l === 'ru' ? 'Множества и промежутки' : 'Sets and intervals',
    rows: [
      [{ latex: '\\lbrace #0\\rbrace', label: '{ }' }, '(', ')', '[', ']', { latex: '\\cup', label: '∪' }, { latex: '\\varnothing', label: '∅' }],
      [',', ';', '-', { latex: '\\infty', label: '∞' }, '+', { latex: '\\frac{#@}{#?}', label: 'a/b' }],
      ['7', '8', '9', '4', '5', '6'],
      ['1', '2', '3', '0', ...NAV],
    ],
  }),
};

export function defaultKeyboard(type: MathType): KeyboardLayout[] {
  switch (type) {
    case 'number': case 'counterexample': return ['numbers'];
    case 'matrix': case 'vector': case 'tuple': case 'kernel-basis': case 'eigenvector': return ['matrix', 'numbers'];
    case 'set': case 'interval': case 'sequence': return ['sets', 'numbers'];
    case 'topo-order': return [];
    default: return ['variables', 'functions', 'numbers'];
  }
}

// ── MathLive ──

interface MathfieldLike extends HTMLElement {
  value: string;
  setValue(v: string, o?: { silenceNotifications?: boolean }): void;
  mathVirtualKeyboardPolicy: string;
  smartMode?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
}
type MathLiveModule = { MathfieldElement: { new (): MathfieldLike; fontsDirectory: string | null; soundsDirectory: string | null; locale: string; strings: Record<string, Record<string, string>> } };

let mathlive: Promise<MathLiveModule> | null = null;
/** Load MathLive once; fonts come from KaTeX's stylesheet (same families), sounds are off. */
export function loadMathLive(): Promise<MathLiveModule> {
  mathlive ??= Promise.all([import('mathlive'), import('./tex').then((m) => m.loadKatex())]).then(([m]) => {
    notice('mathlive');
    const mod = m as unknown as MathLiveModule;
    mod.MathfieldElement.fontsDirectory = null;
    mod.MathfieldElement.soundsDirectory = null;
    // The buttons of the field speak the page's language: «Toggle Virtual Keyboard» on a Russian page
    // puzzled a learner on a phone (persona round of csmath, 31.12.2026).
    mod.MathfieldElement.strings = {
      ru: {
        'tooltip.toggle virtual keyboard': 'Показать или скрыть экранную клавиатуру',
        'tooltip.menu': 'Меню',
        'tooltip.undo': 'Отменить',
        'tooltip.redo': 'Повторить',
      },
    };
    mod.MathfieldElement.locale = document.documentElement.lang === 'en' ? 'en' : 'ru';
    return mod;
  });
  return mathlive;
}

function texOf(text: string, vars: string[] | undefined): string | null {
  try {
    return toTex(parse(text, { vars, relations: true }));
  } catch {
    return null;
  }
}

export function createMathInput(opts: MathInputOptions): MathInput {
  const lang = (): 'ru' | 'en' => (document.documentElement.lang === 'en' ? 'en' : 'ru');
  const textId = `mc-text-${opts.id}-${Math.random().toString(36).slice(2, 7)}`;
  const visualBox = h('div.mc-visual', { 'aria-label': t(T.visual) }, h('p.muted.small', {}, t(T.loading)));
  const text = h('input.mc-text', { id: textId, type: 'text', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', 'aria-label': t(T.textAria) }) as HTMLInputElement;
  const preview = h('div.mc-preview', { 'aria-live': 'polite', 'aria-label': t(T.preview) });
  const format = opts.format ?? FORMAT[opts.type];
  const hint = h('p.mc-format.small.muted', {}, format ? t(format) : '', opts.vars?.length ? ` ${t(T.vars).replace('{v}', opts.vars.join(', '))}` : '');
  const el = h('div.mc-input', {}, h('div.mc-label', {}, t(opts.label ?? T.answer)), visualBox, h('label.mc-textrow', { for: textId }, h('span.small', {}, t(T.text)), text), preview, hint);

  const listeners: ((s: string) => void)[] = [];
  const submits: (() => void)[] = [];
  let mf: MathfieldLike | null = null;
  let disabled = false;
  const structured = !['number', 'expr', 'equation', 'antiderivative', 'counterexample'].includes(opts.type);

  let previewSeq = 0;
  const showPreview = (value: string) => {
    const seq = ++previewSeq;
    preview.replaceChildren();
    if (!value.trim()) return;
    if (opts.binary) value = value.trim().replace(/^0b/i, '');
    if (structured) {
      // A structure is shown as typed; KaTeX renders each formula inside it.
      preview.append(h('span.mc-preview-raw', {}, value));
      return;
    }
    const tex = texOf(value, opts.vars);
    if (tex === null) {
      let msg = '';
      try { parse(value, { vars: opts.vars, relations: true }); } catch (e) { msg = e instanceof ParseError ? t(parseErrorWhy(e, opts.type === 'number')) : ''; }
      preview.append(h('span.mc-preview-err.small', {}, t(T.unread), msg));
      return;
    }
    const box = h('span.mc-tex');
    preview.append(box);
    void renderTex(box, tex).then(() => { if (seq !== previewSeq) box.remove(); });
  };
  const changed = (value: string, from: 'text' | 'visual') => {
    if (from === 'visual') text.value = value;
    else if (mf) {
      const tex = structured ? null : texOf(value, opts.vars);
      mf.setValue(tex ?? '', { silenceNotifications: true });
    }
    // The formula field draws the answer itself; the preview reads back only what was typed as text.
    if (from === 'text') showPreview(value);
    else { previewSeq++; preview.replaceChildren(); }
    for (const fn of listeners) fn(value);
  };
  text.addEventListener('input', () => changed(text.value, 'text'));
  text.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); for (const fn of submits) fn(); } });

  // MathLive needs ResizeObserver; where it is missing (old browsers, jsdom in tests) the text field stays alone.
  if (typeof ResizeObserver === 'undefined') visualBox.replaceChildren();
  else void loadMathLive().then(({ MathfieldElement }) => {
    const field = new MathfieldElement();
    field.classList.add('mc-field');
    field.setAttribute('aria-label', t(T.visual));
    field.mathVirtualKeyboardPolicy = 'auto';
    field.smartMode = false;
    if (disabled) field.readOnly = true;
    if (text.value) field.setValue(structured ? '' : texOf(text.value, opts.vars) ?? '', { silenceNotifications: true });
    field.addEventListener('input', () => changed(latexToText(field.value), 'visual'));
    // Enter in the field checks the answer, as in the text field (MathLive's own change event also fires on blur).
    field.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Enter') { e.preventDefault(); for (const fn of submits) fn(); } });
    field.addEventListener('focusin', () => {
      (MathfieldElement as unknown as { locale: string }).locale = lang();
      const kbd = (window as unknown as { mathVirtualKeyboard?: { layouts: unknown } }).mathVirtualKeyboard;
      const ids = opts.keyboard ?? defaultKeyboard(opts.type);
      if (kbd) kbd.layouts = ids.length ? [...ids.map((k) => LAYOUTS[k](lang())), 'alphabetic'] : ['alphabetic'];
    });
    mf = field;
    visualBox.replaceChildren(field);
  }, () => visualBox.replaceChildren());

  return {
    el,
    value: () => text.value,
    set(v) { text.value = v; changed(v, 'text'); },
    onChange(fn) { listeners.push(fn); },
    onSubmit(fn) { submits.push(fn); },
    disable(on) {
      disabled = on;
      text.disabled = on;
      if (mf) mf.readOnly = on;
    },
    focus() { (mf ?? text).focus(); },
  };
}
