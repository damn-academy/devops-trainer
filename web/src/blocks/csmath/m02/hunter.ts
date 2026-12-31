// csmath.m02.hunter — «Охотник за контрпримерами» (lesson 2.3). A claim about
// natural numbers and a knob «check up to N»; every checked case becomes a dot
// on a board of ten columns, dark when the claim holds and red when it fails.
// n² + n + 41 turns red at n = 40 (1681 = 41 · 41), «2ⁿ − 1 is prime for prime
// n» turns red at n = 11 (2047 = 23 · 89), and Goldbach's conjecture stays
// dark up to the limit of the model, which the caption says proves nothing.

import { bi, fmt, t, type Bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { V2 } from '../../../engine/scene/plane-math';

export const isPrime = (n: number): boolean => {
  if (n < 2 || !Number.isInteger(n)) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
};
/** The smallest divisor greater than 1 (n itself for a prime). */
const least = (n: number) => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return d; return n; };

export interface Case { n: number; ok: boolean; note: string }

type ClaimId = 'euler' | 'mersenne' | 'goldbach';

export const CLAIMS: Record<ClaimId, { text: Bi; max: number; cases: (N: number) => Case[] }> = {
  euler: {
    text: bi('для каждого натурального n число n² + n + 41 простое', 'for every natural n the number n² + n + 41 is prime'),
    max: 60,
    cases: (N) => Array.from({ length: N }, (_, i) => {
      const n = i + 1, v = n * n + n + 41;
      const ok = isPrime(v);
      return { n, ok, note: ok ? `${n}: ${v}` : `${n}: ${v} = ${least(v)} · ${v / least(v)}` };
    }),
  },
  mersenne: {
    text: bi('для каждого простого n число 2ⁿ − 1 простое', 'for every prime n the number 2ⁿ − 1 is prime'),
    max: 31,
    cases: (N) => Array.from({ length: N }, (_, i) => i + 1).filter(isPrime).map((n) => {
      const v = 2 ** n - 1;
      const ok = isPrime(v);
      return { n, ok, note: ok ? `${n}: ${v}` : `${n}: ${v} = ${least(v)} · ${v / least(v)}` };
    }),
  },
  goldbach: {
    text: bi('каждое чётное число больше 2 — сумма двух простых', 'every even number greater than 2 is a sum of two primes'),
    max: 200,
    cases: (N) => {
      const out: Case[] = [];
      for (let n = 4; n <= N; n += 2) {
        let p = 2;
        while (p <= n / 2 && !(isPrime(p) && isPrime(n - p))) p++;
        const ok = p <= n / 2;
        out.push({ n, ok, note: ok ? `${n} = ${p} + ${n - p}` : `${n}` });
      }
      return out;
    },
  },
};

export interface HunterState { claim: ClaimId; N: number; cases: Case[]; first?: Case }

/** Where a case sits on the board: ten in a row, the first row at the top. */
const at = (i: number): V2 => [(i % 10) + 1, -Math.floor(i / 10) - 1];

export function hunterState(claim: ClaimId, N: number): HunterState {
  const c = CLAIMS[claim];
  const lim = Math.max(1, Math.min(N, c.max));
  const cases = c.cases(lim);
  return { claim, N: lim, cases, first: cases.find((x) => !x.ok) };
}

export const hunterModel: PlaneModel<HunterState> = {
  id: 'csmath.m02.hunter',
  block: 'csmath',
  title: bi('Охотник за контрпримерами', 'The counterexample hunter'),
  summary: bi(
    'Утверждение о натуральных числах и ручка «Проверить до N». Модель проверяет каждый случай подстановкой и ставит точку: тёмную, если утверждение на этом случае верно, и красную, если ложно. Одна красная точка опровергает утверждение «для каждого n», а сколько угодно тёмных его не доказывают.',
    'A claim about natural numbers and the knob Check up to N. The model checks every case by substitution and puts a dot: dark if the claim holds on this case and red if it fails. One red dot refutes a “for every n” claim, while any number of dark ones do not prove it.',
  ),
  knobs: [
    { id: 'claim', label: bi('Утверждение', 'The claim'), kind: 'choice', default: 'euler', options: [
      { id: 'euler', label: bi('n² + n + 41 простое при каждом n', 'n² + n + 41 is prime for every n') },
      { id: 'mersenne', label: bi('2ⁿ − 1 простое при каждом простом n', '2ⁿ − 1 is prime for every prime n') },
      { id: 'goldbach', label: bi('Каждое чётное число больше 2 — сумма двух простых', 'Every even number greater than 2 is a sum of two primes') },
    ] },
    { id: 'N', label: bi('Проверить до N', 'Check up to N'), kind: 'range', default: 39, min: 4, max: 200, step: 1 },
  ],
  cards: {
    board: { title: bi('Доска проверок', 'The board of checks'), what: bi('Каждая точка — один проверенный случай, по десять в ряд. Подпись у красной точки показывает, почему утверждение на ней ложно, например 1681 = 41 · 41.', 'Each dot is one checked case, ten in a row. The label at a red dot shows why the claim fails on it, for example 1681 = 41 · 41.'), who: bi('Случаи проверяет модель подстановкой, а предел задаёте вы ручкой «Проверить до N».', 'The model checks the cases by substitution, and you set the limit with the knob Check up to N.'), whoLabel: bi('Кто проверяет', 'Who checks') },
  },
  legend: [
    { cls: 'pl-fam-data', text: bi('утверждение на этом случае верно', 'the claim holds on this case') },
    { cls: 'pl-fam-error', text: bi('контрпример: утверждение на этом случае ложно', 'a counterexample: the claim fails on this case') },
  ],
  asks: [
    {
      id: 'forty',
      prompt: bi('Коллега проверил n² + n + 41 до n = 39, и все 39 чисел простые. Что покажет проверка при n = 40?', 'A colleague checked n² + n + 41 up to n = 39, and all 39 numbers are prime. What will the check show at n = 40?'),
      options: [{ id: 'prime', text: bi('Снова простое число', 'A prime again') }, { id: 'comp', text: bi('Составное число', 'A composite number') }],
      trigger: (c, p) => c.kind === 'param' && c.id === 'N' && Number(c.value) >= 40 && p.claim === 'euler',
      resolve: () => 'comp',
      why: bi('При n = 40 первые два слагаемых дают 40² + 40 = 40 · 41, поэтому всё выражение равно 40 · 41 + 41 = 41 · 41 и делится на 41.', 'At n = 40 the first two terms give 40² + 40 = 40 · 41, so the whole expression equals 40 · 41 + 41 = 41 · 41 and is divisible by 41.'),
    },
  ],
  size: (n) => (n ? { w: 360, h: 420 } : { w: 520, h: 480 }),
  run(p) {
    const s = hunterState(p.claim as ClaimId, Number(p.N));
    const caption: Bi = s.first
      ? fmt(bi('Проверено {k} случаев, и на случае {n} утверждение ложно: {why}. Одного такого случая хватает, чтобы опровергнуть утверждение «{c}».', '{k} cases checked, and on the case {n} the claim fails: {why}. One such case is enough to refute the claim “{c}”.'), { k: String(s.cases.length), n: String(s.first.n), why: s.first.note, c: t(CLAIMS[s.claim].text) })
      : s.claim === 'goldbach'
        ? fmt(bi('Проверено {k} чётных чисел до {N}, и все точки тёмные. Это не доказательство: утверждение говорит о каждом чётном числе, а проверено конечное их количество. Его называют гипотезой Гольдбаха, и до сих пор никто не доказал её и не нашёл контрпримера.', '{k} even numbers up to {N} checked, and all of them are dark. This is not a proof: the claim speaks about every even number, and only finitely many were checked. It is called Goldbach’s conjecture, and nobody has yet proved it or found a counterexample.'), { k: String(s.cases.length), N: String(s.N) })
        : fmt(bi('Проверено {k} случаев, и все тёмные. Это ещё не доказательство: следующий случай может оказаться красным. Увеличьте N.', '{k} cases checked, and all are dark. This is not a proof yet: the next case may turn out red. Increase N.'), { k: String(s.cases.length) });
    return [{ id: 'now', caption, focus: 'board', state: s } as Frame<HunterState>];
  },
  plane: (f) => {
    const s = f.state;
    const rows = Math.max(1, Math.ceil(s.cases.length / 10));
    const items = s.cases.map((c, i) => ({ t: 'point' as const, at: at(i), fam: (c.ok ? 'data' : 'error') as 'data' | 'error', ...(c.ok ? {} : { label: String(c.n) }) }));
    const label = s.first ? [{ t: 'label' as const, at: [0.6, 0.4] as V2, text: s.first.note, fam: 'error' as const }] : [];
    // The value of n at the start of every row, so each dot can be read.
    const rowsN = s.cases.filter((_, i) => i % 10 === 0).map((c, r) => ({ t: 'label' as const, at: [-1.9, -r - 1] as V2, text: `n = ${c.n}`, fam: 'muted' as const }));
    return { props: { x: [-2, 11], y: [-rows - 1, 1], grid: 0, items: [...items, ...rowsN, ...label] } };
  },
  values: (f) => ({
    checked: f.state.cases.length,
    red: f.state.cases.filter((c) => !c.ok).length,
    first: f.state.first ? f.state.first.n : -1,
    eulerFirst: f.state.claim === 'euler' && f.state.first ? f.state.first.n : -1,
    mersenneFirst: f.state.claim === 'mersenne' && f.state.first ? f.state.first.n : -1,
  }),
  describe: (f) => {
    const s = f.state;
    const red = s.cases.filter((c) => !c.ok).length;
    return fmt(bi('Утверждение «{c}» проверено на {k} случаях; тёмных {g}, красных {r}.', 'The claim “{c}” is checked on {k} cases; {g} dark, {r} red.'), { c: t(CLAIMS[s.claim].text), k: String(s.cases.length), g: String(s.cases.length - red), r: String(red) });
  },
  tasks: [
    { id: 'euler', label: bi('Найдите первый контрпример к утверждению о n² + n + 41.', 'Find the first counterexample to the claim about n² + n + 41.'), check: { when: 'plane.values.eulerFirst = 40' }, hint: bi('Поднимите N выше 39.', 'Raise N above 39.') },
    { id: 'mersenne', label: bi('Найдите первый контрпример к утверждению о 2ⁿ − 1.', 'Find the first counterexample to the claim about 2ⁿ − 1.'), check: { when: 'plane.values.mersenneFirst = 11' }, hint: bi('Выберите это утверждение и поднимайте N, пока не появится красная точка.', 'Choose this claim and raise N until a red dot appears.') },
  ],
  done: bi('У первых двух утверждений нашлись контрпримеры, а третье остаётся тёмным, сколько бы вы ни проверяли. Тёмные точки ничего не доказывают: доказательство должно работать для каждого n сразу.', 'The first two claims had counterexamples, and the third stays dark however far you check. Dark dots prove nothing: a proof must work for every n at once.'),
};
