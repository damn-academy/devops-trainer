// csintro.shelf — «Двоичный поиск на полке» (plan, module 9, lesson 9.3). An
// ordered shelf of boxes with codes; the search keeps two pointers, lo and
// hi, opens the box in the middle and throws away the half where the code
// cannot be: the thrown-away boxes go pale. The counter of opened boxes
// stops at ⌈log₂(n + 1)⌉ at most. «Сломать» shuffles the shelf: the same
// rule «меньше середины — значит левее» now throws away the half that holds
// the code, and the search misses; the caption names the broken
// precondition, an ordered shelf.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

/** The code on box i of an ordered shelf. */
export const codeAt = (i: number) => 100 + 7 * i + (i % 3);

export interface Look {
  lo: number;
  hi: number;
  mid: number;
  code: number;
  verdict: 'found' | 'right' | 'left';
}

export interface SS {
  shelf: number[];
  target: number;
  looks: Look[];
  lo: number;
  hi: number;
  result: number | null;
  broken: boolean;
  finished: boolean;
}

/** The shelf of the model: ordered, or shuffled by a fixed rule when broken. */
export function shelfOf(size: number, broken: boolean): number[] {
  const xs = Array.from({ length: size }, (_, i) => codeAt(i));
  if (!broken) return xs;
  let a = 7;
  for (let i = xs.length - 1; i > 0; i--) {
    a = (a * 1103515245 + 12345) % 2147483648;
    const j = a % (i + 1);
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
}

/** The looks of binary search for `target` on `shelf` (the rule assumes order). */
export function binaryLooks(shelf: number[], target: number): { looks: Look[]; result: number } {
  let lo = 0, hi = shelf.length - 1;
  const looks: Look[] = [];
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const code = shelf[mid];
    const verdict = code === target ? 'found' : code < target ? 'right' : 'left';
    looks.push({ lo, hi, mid, code, verdict });
    if (verdict === 'found') return { looks, result: mid };
    if (verdict === 'right') lo = mid + 1; else hi = mid - 1;
  }
  return { looks, result: -1 };
}

export const worstLooks = (n: number) => Math.ceil(Math.log2(n + 1));

export function shelfRun(p: Params, broken: Set<string>): Frame<SS>[] {
  const size = Number(p.size ?? 16);
  const isBroken = broken.has('unsorted');
  const shelf = shelfOf(size, isBroken);
  const k = Math.min(size - 1, Number(p.k ?? 11));
  const target = p.missing ? codeAt(k) + 3 : codeAt(k);
  const { looks, result } = binaryLooks(shelf, target);
  const where = shelf.indexOf(target);
  const base = { shelf, target, broken: isBroken };
  const frames: Frame<SS>[] = [{
    id: 'start', focus: 'shelf', state: { ...base, looks: [], lo: 0, hi: size - 1, result: null, finished: false },
    caption: isBroken
      ? fmt(bi('Полку перемешали: коды стоят не по порядку. Ищем код {t} тем же правилом, что и на упорядоченной полке: открываем середину и отбрасываем половину.', 'The shelf has been shuffled: the codes are not in order. We look for the code {t} by the same rule as on an ordered shelf: open the middle and throw away half.'), { t: target })
      : fmt(bi('На полке {n} коробок, коды идут по возрастанию слева направо. Ищем код {t}. Указатели lo и hi стоят на краях: код может лежать где угодно между ними.', 'The shelf holds {n} boxes, and the codes go up from left to right. We look for the code {t}. The pointers lo and hi stand at the ends: the code may lie anywhere between them.'), { n: size, t: target }),
  }];
  looks.forEach((lk, i) => {
    const lo = lk.verdict === 'right' ? lk.mid + 1 : lk.lo;
    const hi = lk.verdict === 'left' ? lk.mid - 1 : lk.hi;
    const caption: Bi = lk.verdict === 'found'
      ? fmt(bi('Середина отрезка от {lo} до {hi} — коробка {m} с кодом {c}. Это искомый код: поиск закончен на {k}-й открытой коробке.', 'The middle of the range from {lo} to {hi} is box {m} with the code {c}. This is the code we want: the search ends at the {kE} box opened.'), { lo: lk.lo, hi: lk.hi, m: lk.mid, c: lk.code, k: i + 1, kE: ordinal(i + 1) })
      : lk.verdict === 'right'
        ? fmt(bi('Середина отрезка от {lo} до {hi} — коробка {m} с кодом {c}. {c} меньше {t}, а коды растут слева направо, поэтому искомый код может лежать только правее: середина и всё левее неё бледнеют, lo переходит на {nlo}.', 'The middle of the range from {lo} to {hi} is box {m} with the code {c}. {c} is less than {t}, and the codes grow from left to right, so the code can only lie further right: the middle and everything left of it go pale, and lo moves to {nlo}.'), { lo: lk.lo, hi: lk.hi, m: lk.mid, c: lk.code, t: target, nlo: lo })
        : fmt(bi('Середина отрезка от {lo} до {hi} — коробка {m} с кодом {c}. {c} больше {t}, поэтому искомый код может лежать только левее: середина и всё правее неё бледнеют, hi переходит на {nhi}.', 'The middle of the range from {lo} to {hi} is box {m} with the code {c}. {c} is greater than {t}, so the code can only lie further left: the middle and everything right of it go pale, and hi moves to {nhi}.'), { lo: lk.lo, hi: lk.hi, m: lk.mid, c: lk.code, t: target, nhi: hi });
    frames.push({ id: `look${i}`, focus: 'shelf', state: { ...base, looks: looks.slice(0, i + 1), lo, hi, result: lk.verdict === 'found' ? lk.mid : null, finished: false }, caption });
  });
  const last = frames[frames.length - 1].state;
  const n = looks.length;
  const end: Bi = result >= 0
    ? fmt(bi('Код найден в коробке {r}, открыто коробок: {n}. На полке из {s} коробок двоичному поиску никогда не нужно больше {w}: каждая открытая коробка делит оставшийся отрезок пополам.', 'The code is found in box {r}; boxes opened: {n}. On a shelf of {s} boxes binary search never needs more than {w}: each opened box halves the remaining range.'), { r: result, n, s: size, w: worstLooks(size) })
    : isBroken && where >= 0
      ? fmt(bi('Поиск закончил работу, не найдя код {t}, хотя он лежит в коробке {w}. Правило «меньше середины — значит левее» верно только на упорядоченной полке, а здесь оно отбросило половину вместе с искомым кодом. Двоичный поиск требует, чтобы полка была упорядочена заранее.', 'The search ended without finding the code {t}, although it lies in box {w}. The rule “less than the middle means further left” holds only on an ordered shelf, and here it threw away the half that held the code. Binary search requires the shelf to be ordered beforehand.'), { t: target, w: where })
      : fmt(bi('Указатель lo обогнал hi: отрезок пуст, и кода {t} на полке нет. Чтобы узнать это, понадобилось открыть {n} коробок из {s}.', 'The pointer lo has passed hi: the range is empty, and the code {t} is not on the shelf. Finding this out took opening {n} boxes out of {s}.'), { t: target, n, s: size });
  frames.push({ id: 'end', focus: 'count', state: { ...last, result, finished: true }, caption: end, ...(isBroken && result < 0 && where >= 0 ? { stop: { tool: 'binary search', note: bi('Предусловие нарушено: полка не упорядочена.', 'The precondition is broken: the shelf is not ordered.') } } : {}) });
  return frames;
}

function ordinal(k: number): string {
  return k === 1 ? 'first' : k === 2 ? 'second' : k === 3 ? 'third' : `${k}th`;
}

export const shelfScene: Scene<SS> = {
  id: 'csintro.shelf',
  title: bi('Двоичный поиск на полке', 'Binary search on a shelf'),
  summary: bi(
    'Коробки на полке упорядочены по коду. Указатели lo и hi отмечают отрезок, где ещё может лежать искомый код; поиск открывает коробку в середине, сравнивает её код с искомым и отбрасывает половину, которая бледнеет. Счётчик внизу показывает, сколько коробок уже открыто.',
    'The boxes on the shelf are ordered by code. The pointers lo and hi mark the range where the code may still lie; the search opens the box in the middle, compares its code with the wanted one and throws away a half, which goes pale. The counter below shows how many boxes have been opened.'),
  legend: [
    { cls: 'sw-warn', text: bi('открытая сейчас середина', 'the middle opened now') },
    { cls: 'sw-ok', text: bi('найденная коробка', 'the box found') },
    { cls: 'sw-pale', text: bi('отброшенные коробки', 'boxes thrown away') },
  ],
  knobs: [
    { id: 'size', label: bi('Сколько коробок на полке', 'How many boxes are on the shelf'), kind: 'choice', default: '16', options: [8, 16, 32].map((v) => ({ id: String(v), label: bi(String(v), String(v)) })) },
    { id: 'k', label: bi('Какой код ищем: код коробки номер', 'Which code we look for: the code of box number'), kind: 'range', default: 11, min: 0, max: 31, step: 1 },
    { id: 'missing', label: bi('Искомого кода на полке нет: ищем код между этой коробкой и следующей', 'The wanted code is not on the shelf: look for a code between this box and the next'), kind: 'toggle', default: false },
  ],
  breaks: [{ id: 'unsorted', label: bi('Полку перемешали: коды стоят не по порядку', 'The shelf was shuffled: the codes are out of order') }],
  asks: [{
    id: 'worst',
    prompt: bi('На полке станет столько коробок, сколько вы выбрали. Сколько коробок двоичному поиску придётся открыть в худшем случае?', 'The shelf will hold the number of boxes you chose. How many boxes will binary search have to open in the worst case?'),
    options: [{ id: 'log', text: bi('около log₂ n: 4, 5 или 6', 'about log₂ n: 4, 5 or 6') }, { id: 'half', text: bi('половину полки', 'half the shelf') }, { id: 'all', text: bi('все коробки', 'all the boxes') }],
    trigger: (c) => c.kind === 'param' && c.id === 'size',
    resolve: () => 'log',
    why: bi('Каждая открытая коробка оставляет не больше половины отрезка: 8 коробок требуют не больше 4 открытий, 16 — не больше 5, 32 — не больше 6. Это ⌈log₂(n + 1)⌉.', 'Each opened box leaves at most half the range: 8 boxes need at most 4 openings, 16 at most 5, 32 at most 6. This is ⌈log₂(n + 1)⌉.'),
  }],
  cards: {
    shelf: { title: bi('Полка', 'The shelf'), what: bi('На полке стоят коробки с кодами, упорядоченными по возрастанию. Под коробками стоят указатели lo и hi; всё, что вне отрезка между ними, отброшено и бледнеет.', 'The shelf holds boxes with codes in ascending order. Under the boxes stand the pointers lo and hi; everything outside the range between them is thrown away and goes pale.'), who: bi('Полку меняют ручки «Сколько коробок на полке» и «Какой код ищем».', 'The knobs “How many boxes are on the shelf” and “Which code we look for” change the shelf.'), whoLabel: bi('Что меняет', 'What changes it') },
    count: { title: bi('Счётчик открытых коробок', 'The counter of opened boxes'), what: bi('Счётчик показывает, сколько коробок поиск уже открыл и сколько ему нужно в худшем случае на такой полке: ⌈log₂(n + 1)⌉.', 'The counter shows how many boxes the search has opened and how many it needs in the worst case on such a shelf: ⌈log₂(n + 1)⌉.'), who: bi('Счётчик растёт с каждой открытой коробкой.', 'The counter grows with each opened box.'), whoLabel: bi('Как меняется', 'How it changes') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 330 } : { w: 860, h: 230 }),
  run: (p, b) => shelfRun(p, b),
  draw(g, f, v) {
    const st = f.state;
    const n = st.shelf.length;
    const perRow = v.narrow ? Math.min(n, 8) : Math.min(n, 32);
    const bw = v.narrow ? 42 : Math.min(48, Math.floor(820 / perRow));
    const last = st.looks[st.looks.length - 1];
    const grp = el('shelf', shelfScene, '');
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / perRow), col = i % perRow;
      const x = 20 + col * bw, y = 20 + row * 62;
      const alive = i >= st.lo && i <= st.hi;
      const isMid = last && last.mid === i && !st.finished;
      const found = st.result === i && st.result !== null && st.result >= 0;
      const opened = st.looks.some((l) => l.mid === i);
      const box = rect(x, y, bw - 4, 34, found ? 'box-ok' : isMid ? 'box-warn' : alive ? 'box' : 'box', 4);
      if (!alive && !found) box.setAttribute('style', 'opacity:0.3');
      grp.append(box, text(x + (bw - 4) / 2, y + 15, opened || st.shelf[i] === st.target || bw > 40 ? String(st.shelf[i]) : '', 'dx-small dx-mono', 0, 'middle'));
      grp.append(text(x + (bw - 4) / 2, y + 29, String(i), 'dx-small dx-muted', 0, 'middle'));
      const marks = [i === st.lo && st.lo <= st.hi ? 'lo' : '', i === st.hi && st.lo <= st.hi ? 'hi' : ''].filter(Boolean).join(' ');
      if (marks) grp.append(text(x + (bw - 4) / 2, y + 48, marks, 'dx-small dx-mono', 0, 'middle'));
    }
    g.append(grp);
    const rows = Math.ceil(n / perRow);
    const y = 20 + rows * 62 + 14;
    const l1 = t(fmt(bi('ищем код {t}; открыто коробок: {k}', 'looking for code {t}; boxes opened: {k}'), { t: st.target, k: st.looks.length }));
    const l2 = t(fmt(bi('в худшем случае нужно {w}', 'the worst case needs {w}'), { w: worstLooks(n) }));
    g.append(el('count', shelfScene, '', ...(v.narrow ? [text(20, y, l1, 'dx-big'), text(20, y + 22, l2, 'dx-small')] : [text(20, y, `${l1} (${l2})`, 'dx-big')])));
  },
  delta(_a, next, c) {
    if (c.kind === 'break') return c.on ? bi('Полка перемешана, а правило поиска осталось прежним.', 'The shelf is shuffled, while the search rule stays the same.') : bi('Полка снова упорядочена.', 'The shelf is ordered again.');
    if (c.kind === 'param' && c.id === 'size') return fmt(bi('На полке теперь {n} коробок; в худшем случае поиску нужно открыть {w}.', 'The shelf now holds {n} boxes; in the worst case the search has to open {w}.'), { n: next[0].state.shelf.length, w: worstLooks(next[0].state.shelf.length) });
    if (c.kind === 'param') return fmt(bi('Теперь ищем код {t}.', 'Now we look for the code {t}.'), { t: next[0].state.target });
    return null;
  },
  done: bi('Поищите код первой и последней коробки и код, которого на полке нет, и сравните число открытых коробок. Затем включите поломку и посмотрите, как поиск промахивается.', 'Look for the code of the first and the last box and for a code that is not on the shelf, and compare the number of boxes opened. Then turn on the break and watch the search miss.'),
};
