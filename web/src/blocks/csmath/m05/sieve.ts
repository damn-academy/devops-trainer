// csmath.m05.sieve — «Решето» (lesson 5.4). The numbers from 2 to 400 in a
// 20 × 20 table. Every step takes the next number that is not crossed out —
// it is prime — and crosses out its multiples in a wave; the counter shows
// how many numbers each prime crossed out for the first time. After
// √400 = 20 the waves cross out nothing new: every composite n ≤ 400 has a
// prime factor ≤ 20. The break «забыли про 7» skips the multiples of 7, and
// 49 = 7·7 stays in the table as a false prime (77 and 91 are still
// crossed out by the waves of 11 and 13, and 343 by the false wave of 49).

import { bi, fmt, pluralRu, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { isPrime, sieveWaves } from './logic';
import '../csmath.css';

export const N = 400;

export interface SieveState {
  /** How many primes have been processed. */
  done: number;
  /** The step each number was crossed out at (0 = not crossed). */
  crossedAt: number[];
  p: number | null;
  fresh: number;
  skip: boolean;
  /** Every number of the table has been reached. */
  complete: boolean;
}

export function sieveRun(p: Params, broken: Set<string>): Frame<SieveState>[] {
  const skip = broken.has('skip7');
  const waves = sieveWaves(N, skip ? 7 : undefined);
  const upto = Math.max(0, Math.min(Math.round(Number(p.upto) || 0), waves.length));
  const crossedAt = new Array<number>(N + 1).fill(0);
  const frames: Frame<SieveState>[] = [
    { id: 'start', caption: bi('Числа от 2 до 400. Ни одно ещё не вычеркнуто. Первое невычеркнутое число 2 — простое, потому что у него нет меньших делителей, кроме 1.', 'The numbers from 2 to 400. None is crossed out yet. The first number not crossed out, 2, is prime, because it has no smaller divisors except 1.'), focus: 'table', state: { done: 0, crossedAt: crossedAt.slice(), p: null, fresh: 0, skip, complete: false } },
  ];
  for (let i = 0; i < upto; i++) {
    const w = waves[i];
    w.fresh.forEach((m) => (crossedAt[m] = i + 1));
    const cap = skip && w.p === 7
      ? bi('Число 7 простое, но в этом прогоне его кратные не вычеркнули. Число 77 = 7·11 позже вычеркнет волна 11, а 91 = 7·13 — волна 13. Но у 49 = 7·7 других простых делителей нет, и оно останется в таблице как ложное простое.', 'The number 7 is prime, but in this run its multiples are not crossed out. The number 77 = 7·11 will later be crossed out by the wave of 11, and 91 = 7·13 by the wave of 13. But 49 = 7·7 has no other prime factors, and it will stay in the table as a false prime.')
      : w.p * w.p > N
        ? fmt(bi('Число {p} не вычеркнуто, значит, оно простое. Его кратные 2·{p}, 3·{p}, … уже вычеркнуты меньшими простыми, и новых вычеркиваний нет: {p}² = {sq} больше 400.', 'The number {p} is not crossed out, so it is prime. Its multiples 2·{p}, 3·{p}, … are already crossed out by smaller primes, and there are no new crossings: {p}² = {sq} is greater than 400.'), { p: String(w.p), sq: String(w.p * w.p) })
        : fmt(bi('Число {p} не вычеркнуто, значит, оно простое. Его кратные вычеркнуты волной; впервые вычеркнуто {k} {kn}, и первое из них {sq} = {p}², потому что меньшие кратные {p} уже убрали меньшие простые.', 'The number {p} is not crossed out, so it is prime. Its multiples are crossed out in a wave; {k} numbers are crossed out for the first time, and the first of them is {sq} = {p}², because the smaller multiples of {p} were removed by smaller primes.'), { p: String(w.p), k: String(w.fresh.length), kn: pluralRu(w.fresh.length, ['число', 'числа', 'чисел']), sq: String(w.fresh[0] ?? w.p * w.p) });
    frames.push({ id: `p-${w.p}`, caption: cap, focus: 'wave', state: { done: i + 1, crossedAt: crossedAt.slice(), p: w.p, fresh: w.fresh.length, skip, complete: i + 1 === waves.length } });
  }
  return frames;
}

export const sieveScene: Scene<SieveState> = {
  id: 'csmath.m05.sieve',
  title: bi('Решето Эратосфена', 'The sieve of Eratosthenes'),
  summary: bi(
    'Таблица чисел от 1 до 400, по двадцать в строке, а на узком экране по десять. Вычеркнутые числа бледные, а числа, вычеркнутые на последнем шаге, окрашены синим. Простые, которые уже обработаны, обведены зелёным. При поломке ложные простые — составные числа, которые остались невычеркнутыми, — обведены красным.',
    'A table of the numbers from 1 to 400, twenty to a row, or ten on a narrow screen. Crossed-out numbers are pale, and the numbers crossed out at the last step are blue. The primes already processed are outlined in green. With the break, false primes, composite numbers left uncrossed, are outlined in red.',
  ),
  legend: [
    { cls: 'sw-ok', text: bi('простое число, кратные которого уже вычеркнуты', 'a prime whose multiples are already crossed out') },
    { cls: 'sw-run', text: bi('вычеркнуто на последнем шаге', 'crossed out at the last step') },
    { cls: 'sw-pale', text: bi('вычеркнуто раньше', 'crossed out earlier') },
    { cls: 'sw-err', text: bi('ложное простое: составное, но не вычеркнуто', 'a false prime: composite but not crossed out') },
  ],
  knobs: [{ id: 'upto', label: bi('Обработано простых', 'Primes processed'), kind: 'range', default: 2, min: 0, max: 200, step: 1, hidden: true }],
  actions: [
    { id: 'next', label: bi('Вычеркнуть кратные следующего простого', 'Cross out the multiples of the next prime'), apply: (p) => ({ ...p, upto: Math.min(200, (Number(p.upto) || 0) + 1) }) },
    { id: 'to20', label: bi('Дойти до 20', 'Go up to 20'), apply: (p) => ({ ...p, upto: 8 }) },
    { id: 'all', label: bi('До конца таблицы', 'To the end of the table'), apply: (p) => ({ ...p, upto: 200 }) },
    { id: 'reset', label: bi('Начать заново', 'Start again'), apply: (p) => ({ ...p, upto: 0 }) },
  ],
  breaks: [{ id: 'skip7', label: bi('Забыли вычеркнуть кратные 7', 'Forgot to cross out the multiples of 7') }],
  breakTitle: bi('Сломайте решето', 'Break the sieve'),
  asks: [
    {
      id: 'after20',
      prompt: bi('Кратные 2, 3, 5, 7, 11, 13, 17 и 19 вычеркнуты. Сколько новых чисел вычеркнет следующее простое, 23?', 'The multiples of 2, 3, 5, 7, 11, 13, 17 and 19 are crossed out. How many new numbers will the next prime, 23, cross out?'),
      options: [
        { id: '0', text: bi('Ни одного', 'None') },
        { id: '1', text: bi('Одно', 'One') },
        { id: '16', text: bi('Шестнадцать', 'Sixteen') },
      ],
      trigger: (c, p, broken) => c.kind === 'action' && c.id === 'next' && Number(p.upto) === 8 && !broken?.has('skip7'),
      resolve: (f) => String(f[f.length - 1].state.fresh),
      why: bi('Кратное 23, не больше 400, — это 23·k при k ≤ 17, и у k есть простой делитель меньше 23, который его уже вычеркнул. Первое кратное, которое могло бы остаться, 23² = 529, лежит за пределами таблицы. Поэтому составному числу до 400 хватает простого делителя не больше √400 = 20.', 'A multiple of 23 up to 400 is 23·k with k ≤ 17, and k has a prime factor less than 23 that has already crossed it out. The first multiple that could survive, 23² = 529, lies outside the table. So a composite number up to 400 always has a prime factor no greater than √400 = 20.'),
    },
  ],
  cards: {
    table: { title: bi('Таблица чисел', 'The table of numbers'), what: bi('Числа от 1 до 400. Единица не простое и не составное число, поэтому она бледная с самого начала.', 'The numbers from 1 to 400. One is neither prime nor composite, so it is pale from the start.'), who: bi('Задаёт модель.', 'The model sets it.'), whoLabel: bi('Кто задаёт', 'Who sets it') },
    wave: { title: bi('Волна вычеркиваний', 'The wave of crossings'), what: bi('Кратные очередного простого p. Новые вычеркивания начинаются с p², а когда p² больше 400, новых вычеркиваний нет.', 'The multiples of the current prime p. New crossings start at p², and once p² is greater than 400 there are no new crossings.'), who: bi('Кнопка «Вычеркнуть кратные следующего простого».', 'The button Cross out the multiples of the next prime.'), whoLabel: bi('Что запускает', 'What starts it') },
  },
  firstTouch: 'act-next',
  autoplay: true,
  size: (n) => (n ? { w: 380, h: 680 } : { w: 760, h: 430 }),
  run: sieveRun,
  draw(g, f, v) {
    const n = v.narrow, s = f.state;
    // Narrow screens get ten wide columns, so three-digit numbers fit.
    const cols = n ? 10 : 20, cw = n ? 35 : 31, ch = n ? 15.5 : 19.5, x0 = n ? 15 : 20, y0 = 14;
    const done = new Set(sieveWaves(N, s.skip ? 7 : undefined).slice(0, s.done).map((w) => w.p));
    const all = s.complete;
    const tb = el('table', sieveScene, f.focus === 'table' ? 'dx-focus' : '');
    const wv = el('wave', sieveScene, f.focus === 'wave' ? 'dx-focus' : '');
    for (let k = 1; k <= N; k++) {
      const x = x0 + ((k - 1) % cols) * cw, y = y0 + Math.floor((k - 1) / cols) * ch;
      const at = s.crossedAt[k];
      const fake = all && at === 0 && k > 1 && !isPrime(k);
      const cls = fake ? 'box box-err' : done.has(k) ? 'box box-ok' : at && at === s.done ? 'box box-proc' : 'cm-sq-a';
      (at === s.done && at ? wv : tb).append(rect(x, y, cw - 1, ch - 1, cls, 2));
      const pale = k === 1 || (at > 0 && at !== s.done);
      (at === s.done && at ? wv : tb).append(text(x + (cw - 1) / 2, y + ch / 2 + 3, String(k), `dx-mono ${pale ? 'dx-muted' : ''}`.trim(), 0, 'middle'));
    }
    g.append(tb, wv);
    const ty = y0 + (N / cols) * ch + 18;
    const msg = s.p === null ? bi('ещё ничего не вычеркнуто', 'nothing crossed out yet') : fmt(bi('простое {p}: впервые вычеркнуто {k}', 'prime {p}: {k} crossed out for the first time'), { p: String(s.p), k: String(s.fresh) });
    g.append(text(x0, ty, t(msg), 'dx-big'));
    if (!n) g.append(text(x0 + 460, ty, t(fmt(bi('обработано простых: {d}', 'primes processed: {d}'), { d: String(s.done) })), 'dx-small'));
  },
  delta(_prev, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s || c.kind !== 'action') return null;
    if (c.id === 'reset') return bi('Таблица снова чистая.', 'The table is clean again.');
    return fmt(bi('Обработано простых: {d}; последнее из них {p}.', 'Primes processed: {d}; the last of them is {p}.'), { d: String(s.done), p: String(s.p ?? '—') });
  },
  done: bi('Дойдите до 20 и посчитайте невычеркнутые числа: это все простые до 400, их 78. Потом включите поломку «Забыли вычеркнуть кратные 7», пройдите таблицу до конца и найдите красные клетки.', 'Go up to 20 and count the numbers not crossed out: these are all the primes up to 400, and there are 78 of them. Then turn on the break Forgot to cross out the multiples of 7, go through the table to the end and find the red cells.'),
};
