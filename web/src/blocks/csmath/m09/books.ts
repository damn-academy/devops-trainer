// csmath.m09.books — «Стопка книг на краю стола» (lesson on closed-form sums).
// n identical books of length 1 are stacked so that the top reaches as far
// past the table edge as possible: each new book goes under the stack, and the
// stack moves out by 1/(2k), half the harmonic number in all. The overhang
// grows without limit, but slowly: four books already put the top book
// wholly past the edge. The break moves every book out by half its length,
// and the stack topples.

import { bi, fmt, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { bookEnds, harmonic } from './logic';
import '../csmath.css';
import './m09.css';

export interface BooksState {
  /** How many books the frame shows (the top ones). */
  k: number;
  n: number;
  /** Right ends of the shown books from the top down, the table edge at 0. */
  ends: number[];
  overhang: number;
  half: boolean;
  /** The first book from the top whose stack above it tips over, or 0. */
  falls: number;
  done: boolean;
}

export const booksN = (p: Params): number => Math.max(1, Math.min(12, Math.round(Number(p.n ?? 3))));

/** Ends when every book sticks out half a length beyond the one under it; the bottom one half a length past the table. */
function halfEnds(k: number): number[] {
  return Array.from({ length: k }, (_, i) => (k - i) / 2);
}

/** The first level whose books above lie, on average, past the support: 1-based from the top, 0 if the stack stands. */
function firstFall(ends: number[]): number {
  for (let j = 1; j <= ends.length; j++) {
    const com = ends.slice(0, j).reduce((s, e) => s + (e - 0.5), 0) / j;
    const support = j < ends.length ? ends[j] : 0;
    if (com > support + 1e-9) return j;
  }
  return 0;
}

const frac = (x: number): string => x.toFixed(3).replace('.', ',');
const fracEn = (x: number): string => x.toFixed(3);

export function booksRun(p: Params, broken: Set<string>): Frame<BooksState>[] {
  const n = booksN(p), half = broken.has('half');
  const frames: Frame<BooksState>[] = [];
  for (let k = 1; k <= n; k++) {
    const ends = half ? halfEnds(k) : bookEnds(k);
    const falls = half ? firstFall(ends) : 0;
    const over = ends[0];
    frames.push({
      id: `book-${k}`,
      caption: k === 1
        ? fmt(bi('Одна книга лежит на краю стола и выступает на половину своей длины: дальше её центр окажется над пустотой, и она упадёт. Вылет 0,5.', 'One book lies at the table edge and sticks out half its length: any further, its centre would be over empty space and it would fall. The overhang is 0.5.'), {})
        : falls
          ? fmt(bi('Книг {k}, и каждая выступает на половину длины над нижней. Центр тяжести верхних книг ушёл за край опоры: стопка падает.', '{k} books, each sticking out half a length over the one below. The centre of mass of the top books has gone past the edge of its support: the stack falls.'), { k: String(k) })
          : half
            ? fmt(bi('Книг {k}, и каждая выступает на половину длины над нижней. Стопка пока держится, вылет {o}.', '{k} books, each sticking out half a length over the one below. The stack still holds, and the overhang is {oe}.'), { k: String(k), o: frac(over), oe: fracEn(over) })
            : fmt(bi('Книг {k}: новую книгу подложили снизу, и вся стопка сдвинулась за край ещё на 1/(2·{k}) = 1/{d}. Вылет верхней книги равен {o}.', '{k} books: a new book went under the stack, and the whole stack moved past the edge by another 1/(2·{k}) = 1/{d}. The overhang of the top book is {oe}.'), { k: String(k), d: String(2 * k), o: frac(over), oe: fracEn(over) }),
      focus: 'stack',
      state: { k, n, ends, overhang: over, half, falls, done: false },
    });
  }
  const last = frames[frames.length - 1].state;
  frames.push({
    id: 'total',
    caption: half
      ? last.falls
        ? bi('Сдвиг на половину длины на каждом уровне слишком велик: чем ниже книга, тем больше книг над ней, и их общий центр тяжести уходит за её край.', 'A shift of half a length on every level is too much: the lower a book, the more books lie on it, and their common centre of mass goes past its edge.')
        : bi('Пока книг мало, сдвиг на половину длины держится. Добавьте книги, и стопка упадёт.', 'While there are few books, a shift of half a length holds. Add books, and the stack will fall.')
      : fmt(bi('Вылет {n} книг равен 1/2 + 1/4 + 1/6 + … + 1/(2·{n}) = Hₙ / 2 = {o}, где Hₙ = 1 + 1/2 + … + 1/n. {past}', 'The overhang of {n} books is 1/2 + 1/4 + 1/6 + … + 1/(2·{n}) = Hₙ / 2 = {oe}, where Hₙ = 1 + 1/2 + … + 1/n. {pastEn}'), {
        n: String(n), o: frac(harmonic(n) / 2), oe: fracEn(harmonic(n) / 2),
        past: harmonic(n) / 2 > 1 ? 'Верхняя книга целиком за краем стола.' : 'Верхняя книга ещё не вся за краем стола.',
        pastEn: harmonic(n) / 2 > 1 ? 'The top book is wholly past the table edge.' : 'The top book is not yet wholly past the table edge.',
      }),
    focus: 'overhang',
    state: { ...last, done: true },
  });
  return frames;
}

export const booksScene: Scene<BooksState> = {
  id: 'csmath.m09.books',
  title: bi('Стопка книг на краю стола', 'Books stacked at the table edge'),
  summary: bi(
    'Одинаковые книги длиной 1 лежат стопкой у края стола, и каждая выступает над нижней так далеко, как можно, чтобы стопка не упала. Пунктир — край стола, число справа — вылет верхней книги.',
    'Identical books of length 1 lie in a stack at the table edge, and each sticks out over the one below as far as it can without the stack falling. The dashed line is the table edge, and the number on the right is the overhang of the top book.',
  ),
  legend: [
    { cls: 'm9-book', text: bi('книга длиной 1', 'a book of length 1') },
    { cls: 'm9-fall', text: bi('книги, которые падают (при поломке)', 'books that fall (with the break)') },
  ],
  knobs: [{ id: 'n', label: bi('Книг n', 'Books n'), kind: 'range', default: 3, min: 1, max: 12, step: 1 }],
  breaks: [{ id: 'half', label: bi('Сдвигать каждую книгу на половину длины', 'Shift every book by half its length') }],
  breakTitle: bi('Сломайте стопку', 'Break the stack'),
  asks: [
    {
      id: 'past',
      prompt: bi('Три книги выступают за край на 0,917 длины книги. Добавим четвёртую. Выйдет ли верхняя книга целиком за край стола?', 'Three books stick out 0.917 of a book length past the edge. Let us add a fourth. Will the top book be wholly past the table edge?'),
      options: [{ id: 'yes', text: bi('Да', 'Yes') }, { id: 'no', text: bi('Нет, для этого нужно больше книг', 'No, that needs more books') }],
      trigger: (c, p, broken) => c.kind === 'param' && c.id === 'n' && Number(c.value) === 4 && booksN(p) === 3 && !broken?.has('half'),
      resolve: (f) => (f[f.length - 1].state.overhang > 1 ? 'yes' : 'no'),
      why: bi('Четвёртая книга добавляет 1/8 = 0,125, и вылет становится 25/24 ≈ 1,042: больше длины книги. Под верхней книгой нет стола вовсе.', 'The fourth book adds 1/8 = 0.125, and the overhang becomes 25/24 ≈ 1.042: more than a book length. There is no table at all under the top book.'),
    },
  ],
  cards: {
    stack: { title: bi('Стопка', 'The stack'), what: bi('Книга k сверху выступает над книгой под ней на 1/(2k): тогда центр тяжести k верхних книг лежит ровно над краем книги k + 1.', 'Book k from the top sticks out 1/(2k) over the book under it: then the centre of mass of the top k books lies exactly over the edge of book k + 1.'), who: bi('Ручка «Книг n».', 'The Books n knob.'), whoLabel: bi('Что управляет', 'What controls it') },
    overhang: { title: bi('Вылет', 'The overhang'), what: bi('Сумма сдвигов: 1/2 + 1/4 + … + 1/(2n) = Hₙ / 2. Она растёт без предела, но медленно: для вылета в 2 длины нужна 31 книга.', 'The sum of the shifts: 1/2 + 1/4 + … + 1/(2n) = Hₙ / 2. It grows without limit, but slowly: an overhang of 2 lengths needs 31 books.'), who: bi('Считает модель.', 'The model counts.'), whoLabel: bi('Кто считает', 'Who counts') },
  },
  firstTouch: 'knob-n',
  autoplay: true,
  size: (nw) => (nw ? { w: 380, h: 380 } : { w: 760, h: 360 }),
  run: booksRun,
  draw(g, f, v) {
    const s = f.state, nw = v.narrow;
    const W = nw ? 380 : 760, H = nw ? 380 : 360;
    const L = nw ? 120 : 220, bh = Math.min(22, Math.floor((H - 140) / Math.max(s.n, 4)));
    const edge = nw ? 150 : 300, tableY = H - 90;
    const table = el('stack', booksScene, f.focus === 'stack' ? 'dx-focus' : '');
    table.append(rect(10, tableY, edge - 10, 18, 'm9-table', 2));
    table.append(line([edge, 20], [edge, tableY + 30], 'm9-edge'));
    s.ends.forEach((e, i) => {
      const y = tableY - (s.ends.length - i) * bh;
      const falling = s.falls > 0 && i < s.falls;
      table.append(rect(edge + (e - 1) * L, y, L - 1, bh - 2, falling ? 'm9-fall' : 'm9-book', 2));
    });
    g.append(table);
    const over = el('overhang', booksScene, f.focus === 'overhang' ? 'dx-focus' : '');
    const topY = tableY - s.ends.length * bh;
    over.append(line([edge, topY - 8], [edge + s.overhang * L, topY - 8], 'wire'));
    const label = t(fmt(bi('вылет {o}', 'overhang {o}'), { o: t(bi(frac(s.overhang), fracEn(s.overhang))) }));
    over.append(text(Math.min(W - 10, edge + s.overhang * L + 6), topY - 4, label, s.falls ? 'dx-big dx-errt' : 'dx-big', 0, edge + s.overhang * L + 120 > W ? 'end' : 'start'));
    over.append(text(edge + 4, tableY + 34, t(bi('край стола', 'table edge')), 'dx-small dx-muted'));
    g.append(over);
  },
  delta(_p, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s || c.kind !== 'param') return null;
    return fmt(bi('Теперь книг {n}, и вылет верхней книги {o}.', 'Now there are {n} books, and the top book overhangs by {oe}.'), { n: String(s.n), o: frac(s.overhang), oe: fracEn(s.overhang) });
  },
  done: bi('Поставьте 12 книг: вылет вырос только до 1,55. Каждая новая книга добавляет всё меньше, но сумма не останавливается. Затем включите поломку и найдите, на какой книге стопка начинает падать.', 'Set 12 books: the overhang has only grown to 1.55. Each new book adds less and less, but the sum does not stop. Then turn the break on and find at which book the stack starts to fall.'),
};
