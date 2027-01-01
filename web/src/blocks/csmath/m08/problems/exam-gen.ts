// Exam generators of module 8 (csmath.m08.exam). The two critical tasks are
// an «at least one» count by inclusion–exclusion in a situation the lessons
// did not use (licence plates of letters and digits) and stars and bars with
// lower bounds; the task beyond the lessons counts the maps onto a
// three-element set.

import { bi } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';
import { binom, starsBars, surjections } from '../logic';

/** Plates of L characters from `letters` letters and `digits` digits with at least one letter and at least one digit. */
export const platesMixed: MathGenerator = {
  id: 'csmath.m08.exam.plates-mixed',
  generate(p) {
    const letters = p.one([12, 15, 20, 22]), digits = p.one([8, 10]), L = p.int(4, 6);
    const all = BigInt(letters + digits) ** BigInt(L);
    const r = all - BigInt(letters) ** BigInt(L) - BigInt(digits) ** BigInt(L);
    const fix = BigInt(L * (L - 1)) * BigInt(letters) * BigInt(digits) * BigInt(letters + digits) ** BigInt(L - 2);
    return {
      vars: { a: String(letters), d: String(digits), L: String(L) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [
        { id: 'fix', answer: String(fix), why: bi('Если поставить букву и цифру на выбранные места, а остальные места заполнить любыми знаками, номер с двумя буквами посчитается несколько раз. Вычтите из всех номеров те, где нет ни одной цифры, и те, где нет ни одной буквы.', 'If a letter and a digit are put in chosen places and the other places filled with any characters, a plate with two letters is counted several times. Subtract from all plates those with no digit and those with no letter.') },
        { id: 'one', answer: String(all - BigInt(letters) ** BigInt(L)), why: bi('Вычтены только номера без цифр. Номера из одних цифр тоже не подходят: в них нет ни одной буквы.', 'Only the plates without digits were subtracted. Plates of digits only do not fit either: they have no letter.') },
      ] },
      sympy: { params: { letters, digits, L }, ref: String(r) },
      difficulty: { steps: 3, magnitude: L },
    };
  },
  python: `
def verify(p, ref):
    a, d, L = p['letters'], p['digits'], p['L']
    return (a + d)**L - a**L - d**L == sp.sympify(ref)
`,
};

/** A committee of k from m engineers and w designers with at least one designer. */
export const committeeWithOne: MathGenerator = {
  id: 'csmath.m08.exam.committee-with-one',
  generate(p) {
    const m = p.int(5, 9), w = p.int(3, 6), k = p.int(3, 4);
    const r = binom(m + w, k) - binom(m, k);
    return {
      vars: { m: String(m), w: String(w), k: String(k) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [
        { id: 'fix', answer: String(w * binom(m + w - 1, k - 1)), why: bi('Если выбрать «обязательного» дизайнера, а остальных взять любыми, комитет с двумя дизайнерами посчитается дважды. Проще вычесть из всех комитетов те, где одни инженеры.', 'If a “required” designer is chosen first and the rest taken freely, a committee with two designers is counted twice. It is simpler to subtract the engineers-only committees from all committees.') },
      ].filter((x) => x.answer !== String(r)) },
      sympy: { params: { m, w, k }, ref: String(r) },
      difficulty: { steps: 3, magnitude: m + w },
    };
  },
  python: `
def verify(p, ref):
    return sp.binomial(p['m'] + p['w'], p['k']) - sp.binomial(p['m'], p['k']) == sp.sympify(ref)
`,
};

/** x1 + … + xk = n with xi ≥ li (different lower bounds). */
export const starsBounds: MathGenerator = {
  id: 'csmath.m08.exam.stars-bounds',
  generate(p) {
    const k = p.int(3, 4);
    const lows = Array.from({ length: k }, () => p.int(0, 3));
    const sum = lows.reduce((a, b) => a + b, 0);
    const n = sum + p.int(4, 9);
    const r = starsBars(n - sum, k);
    const vars = ['x₁', 'x₂', 'x₃', 'x₄'].slice(0, k);
    return {
      vars: { n: String(n), k: String(k), eq: vars.join(' + '), bounds: vars.map((v, i) => `${v} ≥ ${lows[i]}`).join(', ') },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [
        { id: 'nolow', answer: String(starsBars(n, k)), why: bi('Так считают без нижних границ. Положите в каждую переменную её минимум заранее: останется n минус сумма границ, и эту величину раскладывают без ограничений.', 'That count ignores the lower bounds. Put each variable’s minimum in first: n minus the sum of the bounds remains, and that is distributed without limits.') },
        { id: 'kk', answer: String(binom(n - sum + k - 1, k)), why: bi('Перегородок на одну меньше, чем переменных.', 'There is one bar fewer than variables.') },
      ].filter((x) => x.answer !== String(r)) },
      sympy: { params: { n, lows }, ref: String(r) },
      difficulty: { steps: 3, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    k = len(p['lows'])
    m = p['n'] - sum(p['lows'])
    return sp.binomial(m + k - 1, k - 1) == sp.sympify(ref)
`,
};

/** Onto maps from an n-element set onto a 3-element set (beyond the lessons). */
export const surjThree: MathGenerator = {
  id: 'csmath.m08.exam.surj-three',
  generate(p) {
    const n = p.int(4, 9);
    const r = surjections(n, 3);
    return {
      vars: { n: String(n) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [
        { id: 'one', answer: String(3 ** n - 3 * 2 ** n), why: bi('Отображения, которые попадают только в один элемент, вычтены дважды: каждое лежит в двух множествах «пропущен элемент». Их три, и их нужно прибавить обратно.', 'The maps that hit only one element were subtracted twice: each lies in two of the sets “an element is missed”. There are three of them, and they must be added back.') },
        { id: 'all', answer: String(3 ** n), why: bi('Это все отображения, в том числе те, что пропускают какой-то элемент.', 'These are all maps, including those that miss some element.') },
      ] },
      sympy: { params: { n }, ref: String(r) },
      difficulty: { steps: 3, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    n = p['n']
    return 3**n - 3 * 2**n + 3 == sp.sympify(ref)
`,
};

/** Grid paths that pass through a given point (product rule after binomials). */
export const pathsThrough: MathGenerator = {
  id: 'csmath.m08.exam.paths-through',
  generate(p) {
    const a = p.int(2, 4), b = p.int(2, 4), c = p.int(1, 3), d = p.int(1, 3);
    const r = binom(a + b, a) * binom(c + d, c);
    return {
      vars: { a: String(a), b: String(b), c: String(c), d: String(d), A: String(a + c), B: String(b + d) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [
        { id: 'sum', answer: String(binom(a + b, a) + binom(c + d, c)), why: bi('Путь состоит из двух частей сразу: до точки и после неё. К каждому началу подходит любое продолжение, поэтому числа перемножаются.', 'A path consists of both parts: up to the point and after it. Any continuation fits every beginning, so the numbers multiply.') },
        { id: 'all', answer: String(binom(a + b + c + d, a + c)), why: bi('Это все пути, в том числе те, что обходят точку.', 'These are all paths, including those that avoid the point.') },
      ] },
      sympy: { params: { a, b, c, d }, ref: String(r) },
      difficulty: { steps: 3, magnitude: a + b + c + d },
    };
  },
  python: `
def verify(p, ref):
    return sp.binomial(p['a'] + p['b'], p['a']) * sp.binomial(p['c'] + p['d'], p['c']) == sp.sympify(ref)
`,
};

export const generators: MathGenerator[] = [platesMixed, committeeWithOne, starsBounds, surjThree, pathsThrough];
