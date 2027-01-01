// csintro.channel — «Шумный канал» (plan, module 3, lesson 3.6). A word of
// four bits goes down a wire; the learner flips any bit on the way (noise).
// Without protection the receiver takes the damaged word for a good one. A
// parity bit notices one flip but cannot say which bit it was. The Hamming
// (7,4) code adds three check bits; three overlapping circles show which
// data bits each check bit guards, the circles whose count of ones has
// become odd turn red, and the bit that lies in exactly those circles is
// flipped back. Two flips fool it: the code fixes the wrong bit.

import { h } from '../../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

export type Mode = 'none' | 'parity' | 'hamming';

/** Hamming (7,4): positions 1–7 hold p1 p2 d1 p3 d2 d3 d4. */
export function hammingEncode(d: number[]): number[] {
  const [d1, d2, d3, d4] = d;
  const p1 = (d1 + d2 + d4) % 2, p2 = (d1 + d3 + d4) % 2, p3 = (d2 + d3 + d4) % 2;
  return [p1, p2, d1, p3, d2, d3, d4];
}

/** Which circles see an odd count of ones, and the position they point at (0: none). */
export function syndrome(r: number[]): { s: [number, number, number]; pos: number } {
  const s1 = (r[0] + r[2] + r[4] + r[6]) % 2, s2 = (r[1] + r[2] + r[5] + r[6]) % 2, s3 = (r[3] + r[4] + r[5] + r[6]) % 2;
  return { s: [s1, s2, s3], pos: s1 + 2 * s2 + 4 * s3 };
}

export const dataOf = (word: number) => [3, 2, 1, 0].map((k) => (word >> k) & 1);
export const dataOfHamming = (r: number[]) => [r[2], r[4], r[5], r[6]];

export type Verdict = 'clean' | 'undetected' | 'detected' | 'fixed' | 'miscorrected';

export interface CS {
  mode: Mode;
  sent: number[];
  got: number[];
  flips: number[];
  /** The parity checks that failed (Hamming: circles 1–3; parity: one check). */
  odd: number[];
  pos: number;
  fixed: number[] | null;
  verdict: Verdict;
  stage: 'send' | 'noise' | 'check' | 'fix';
}

export function transmit(word: number, mode: Mode, flipMask: number): Omit<CS, 'stage'> {
  const d = dataOf(word);
  const sent = mode === 'hamming' ? hammingEncode(d) : mode === 'parity' ? [...d, d.reduce((a, b) => a + b, 0) % 2] : d;
  const flips = sent.map((_, i) => i).filter((i) => (flipMask >> i) & 1);
  const got = sent.map((b, i) => (flips.includes(i) ? 1 - b : b));
  let odd: number[] = [], pos = 0, fixed: number[] | null = null, verdict: Verdict;
  if (mode === 'hamming') {
    const sy = syndrome(got);
    odd = sy.s.flatMap((v, i) => (v ? [i] : []));
    pos = sy.pos;
    fixed = pos ? got.map((b, i) => (i === pos - 1 ? 1 - b : b)) : got;
    const ok = dataOfHamming(fixed).join('') === d.join('');
    verdict = !flips.length ? 'clean' : ok ? 'fixed' : pos ? 'miscorrected' : 'undetected';
  } else if (mode === 'parity') {
    const bad = got.reduce((a, b) => a + b, 0) % 2;
    odd = bad ? [0] : [];
    verdict = !flips.length ? 'clean' : bad ? 'detected' : 'undetected';
  } else verdict = flips.length ? 'undetected' : 'clean';
  return { mode, sent, got, flips, odd, pos, fixed, verdict };
}

const NAMES: Record<Mode, string[]> = {
  none: ['d1', 'd2', 'd3', 'd4'],
  parity: ['d1', 'd2', 'd3', 'd4', 'p'],
  hamming: ['p1', 'p2', 'd1', 'p3', 'd2', 'd3', 'd4'],
};

export function channelRun(p: Params): Frame<CS>[] {
  const mode = (String(p.mode ?? 'hamming') as Mode);
  const word = Number(p.word ?? 11);
  const mask = Number(p.flips ?? 0) & ((1 << NAMES[mode].length) - 1);
  const r = transmit(word, mode, mask);
  const bits = r.sent.join('');
  const frames: Frame<CS>[] = [];
  const sendCap: Record<Mode, Bi> = {
    none: fmt(bi('Отправитель кладёт на провод четыре бита данных {b} и больше ничего.', 'The sender puts four data bits {b} on the wire and nothing else.'), { b: bits }),
    parity: fmt(bi('К четырём битам данных отправитель добавляет бит чётности: он делает число единиц в слове чётным. На провод уходит {b}.', 'The sender adds a parity bit to the four data bits: it makes the number of ones in the word even. {b} goes on the wire.'), { b: bits }),
    hamming: fmt(bi('Отправитель добавляет три проверочных бита. Каждый из них служит битом чётности для своего круга: p1 следит за d1, d2 и d4, p2 следит за d1, d3 и d4, а p3 следит за d2, d3 и d4. На провод уходит {b}.', 'The sender adds three check bits. Each of them is a parity bit for its own circle: p1 guards d1, d2 and d4, p2 guards d1, d3 and d4, and p3 guards d2, d3 and d4. {b} goes on the wire.'), { b: bits }),
  };
  frames.push({ id: 'send', focus: 'sent', caption: sendCap[mode], state: { ...r, stage: 'send' } });
  frames.push({
    id: 'noise', focus: 'got', state: { ...r, stage: 'noise' },
    caption: r.flips.length
      ? fmt(bi('По дороге помеха переворачивает {k}: {n}. Получатель видит {g}.', 'On the way the noise flips {ke}: {n}. The receiver sees {g}.'), { k: r.flips.length === 1 ? 'один бит' : `${r.flips.length} ${r.flips.length < 5 ? 'бита' : 'битов'}`, ke: r.flips.length === 1 ? 'one bit' : `${r.flips.length} bits`, n: r.flips.map((i) => NAMES[mode][i]).join(', '), g: r.got.join('') })
      : bi('Помех нет: слово доходит таким, каким ушло. Переверните любой бит кнопками под схемой.', 'There is no noise: the word arrives as it left. Flip any bit with the buttons under the diagram.'),
  });
  const checkCap: Record<Mode, Bi> = {
    none: r.flips.length ? bi('Проверять получателю нечего: любые четыре бита выглядят как настоящие данные, и испорченное слово принято как верное.', 'The receiver has nothing to check: any four bits look like real data, and the damaged word is accepted as correct.') : bi('Получатель принимает четыре бита как есть.', 'The receiver takes the four bits as they are.'),
    parity: r.odd.length ? bi('Получатель считает единицы: их нечётное число, значит, по дороге что-то случилось. Но по одному биту чётности нельзя узнать, какой бит перевернулся, поэтому получатель может только попросить отправителя прислать слово ещё раз.', 'The receiver counts the ones: their number is odd, so something happened on the way. But one parity bit cannot tell which bit flipped, so all the receiver can do is ask the sender for the word again.')
      : r.flips.length ? bi('Единиц чётное число, и получатель считает слово верным, хотя по дороге перевернулось чётное число битов, а чётное число ошибок бит чётности не замечает.', 'The number of ones is even, and the receiver takes the word for correct, although an even number of bits flipped, and a parity bit does not notice an even number of errors.') : bi('Единиц чётное число, и получатель принимает слово.', 'The number of ones is even, and the receiver accepts the word.'),
    hamming: r.odd.length
      ? fmt(bi('Получатель пересчитывает единицы в каждом круге. Число единиц оказалось нечётным в {cw} {c}, поэтому испорченный бит лежит внутри {all}{rest}. Такой бит один: он стоит в позиции {p} и называется {n}.', 'The receiver recounts the ones in each circle. The count is odd in {cwe} {c}, so the damaged bit lies inside {alle}{reste}. Only one bit fits: it stands in position {p} and is called {n}.'), { c: r.odd.map((i) => `p${i + 1}`).join(', '), cw: r.odd.length === 1 ? 'круге' : 'кругах', cwe: r.odd.length === 1 ? 'circle' : 'circles', all: r.odd.length === 1 ? 'этого круга' : 'этих кругов', alle: r.odd.length === 1 ? 'this circle' : 'these circles', rest: r.odd.length < 3 ? ' и вне остальных кругов' : '', reste: r.odd.length < 3 ? ' and outside the other circles' : '', p: r.pos, n: NAMES.hamming[r.pos - 1] })
      : bi('Во всех трёх кругах число единиц чётное: получатель считает слово верным.', 'The count of ones is even in all three circles: the receiver takes the word for correct.'),
  };
  frames.push({ id: 'check', focus: mode === 'hamming' ? 'circles' : 'got', caption: checkCap[mode], state: { ...r, stage: 'check' } });
  if (mode === 'hamming' && r.pos) {
    frames.push({
      id: 'fix', focus: 'fixed', state: { ...r, stage: 'fix' },
      caption: r.verdict === 'fixed'
        ? fmt(bi('Получатель переворачивает бит {n} обратно и получает исходные данные {d}, ни о чём не переспросив отправителя.', 'The receiver flips bit {n} back and gets the original data {d} without asking the sender again.'), { n: NAMES.hamming[r.pos - 1], d: dataOfHamming(r.fixed!).join('') })
        : fmt(r.flips.length === 2 ? bi('Получатель переворачивает бит {n}, но ошибок было две, и получатель испортил третий бит: данные {d} неверны. Код (7,4) исправляет только одиночную ошибку.', 'The receiver flips bit {n}, but there were two errors, so the receiver has spoilt a third bit: the data {d} are wrong. The (7,4) code fixes only a single error.') : bi('Получатель переворачивает бит {n}, но ошибок было больше одной, и после исправления данные {d} всё равно неверны. Код (7,4) исправляет только одиночную ошибку.', 'The receiver flips bit {n}, but there was more than one error, and after the fix the data {d} are still wrong. The (7,4) code fixes only a single error.'), { n: NAMES.hamming[r.pos - 1], d: dataOfHamming(r.fixed!).join('') }),
    });
  }
  return frames;
}

const VERDICT: Record<Verdict, Bi> = {
  clean: bi('слово дошло без помех', 'the word arrived without noise'),
  undetected: bi('ошибка прошла незамеченной', 'the error went unnoticed'),
  detected: bi('ошибка замечена, но не исправлена', 'the error is noticed but not fixed'),
  fixed: bi('ошибка найдена и исправлена', 'the error is found and fixed'),
  miscorrected: bi('исправлен не тот бит', 'the wrong bit was fixed'),
};

const VENN: Record<number, [number, number]> = { 0: [-64, -40], 1: [64, -40], 2: [0, -52], 3: [0, 62], 4: [-34, 14], 5: [34, 14], 6: [0, -6] };
const CIRCLES: [number, number][] = [[-30, -18], [30, -18], [0, 32]];

export const channelScene: Scene<CS> = {
  id: 'csintro.channel',
  title: bi('Шумный канал', 'The noisy channel'),
  summary: bi(
    'Слово из четырёх битов идёт по проводу, и любой его бит можно перевернуть помехой. Без защиты получатель принимает испорченное слово, бит чётности замечает одну ошибку, а код Хэмминга (7,4) находит перевёрнутый бит по трём кругам проверок и переворачивает его обратно.',
    'A word of four bits goes down a wire, and any bit of it can be flipped by noise. Without protection the receiver accepts the damaged word, a parity bit notices one error, and the Hamming (7,4) code finds the flipped bit by three circles of checks and flips it back.'),
  legend: [
    { cls: 'sw-warn', text: bi('бит, равный 1', 'a bit equal to 1') },
    { cls: 'sw-err', text: bi('бит, перевёрнутый помехой, и круг с нечётным числом единиц', 'a bit flipped by noise, and a circle with an odd count of ones') },
    { cls: 'sw-ok', text: bi('бит, исправленный получателем', 'a bit fixed by the receiver') },
  ],
  knobs: [
    { id: 'mode', label: bi('Защита', 'Protection'), kind: 'choice', default: 'hamming', options: [{ id: 'none', label: bi('без защиты', 'none') }, { id: 'parity', label: bi('бит чётности', 'parity bit') }, { id: 'hamming', label: bi('код Хэмминга (7,4)', 'Hamming (7,4)') }] },
    { id: 'word', label: bi('Данные (четыре бита)', 'Data (four bits)'), kind: 'range', default: 11, min: 0, max: 15, step: 1, format: (v) => v.toString(2).padStart(4, '0') },
    { id: 'flips', label: bi('Перевёрнутые биты', 'Flipped bits'), kind: 'range', default: 0, hidden: true },
  ],
  asks: [{
    id: 'double',
    prompt: bi('Помеха переворачивает второй бит, и ошибок теперь две. Что сделает получатель с кодом Хэмминга?', 'The noise flips a second bit, so there are now two errors. What will the receiver with the Hamming code do?'),
    options: [{ id: 'miscorrected', text: bi('Исправит не тот бит и получит неверные данные', 'Fix the wrong bit and get wrong data') }, { id: 'fixed', text: bi('Исправит оба бита', 'Fix both bits') }, { id: 'undetected', text: bi('Ничего не заметит', 'Notice nothing') }],
    trigger: (c, p) => c.kind === 'param' && c.id === 'flips' && p.mode === 'hamming' && bitsCount(Number(c.value)) === 2,
    resolve: (f) => f[f.length - 1].state.verdict,
    why: bi('Две ошибки дают такой же рисунок красных кругов, как одна ошибка в третьем месте, поэтому получатель исправляет тот бит, на который указывают круги.', 'Two errors give the same pattern of red circles as one error in a third place, so the receiver fixes the bit the circles point to.'),
  }],
  cards: {
    sent: { title: bi('Отправленное слово', 'The word sent'), what: bi('Биты данных и проверочные биты, которые отправитель кладёт на провод.', 'The data bits and the check bits the sender puts on the wire.'), who: bi('Данные выбирает ручка «Данные», проверочные биты считает отправитель.', 'The data come from the knob “Data”; the sender computes the check bits.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
    got: { title: bi('Полученное слово', 'The word received'), what: bi('Слово в том виде, в каком оно дошло до получателя. Красные биты перевернула помеха: ноль превратился в единицу или единица в ноль.', 'What reached the receiver. The red bits were flipped by noise: a 0 became a 1 or the other way round.'), who: bi('Испортить бит можно кнопками «Помеха в бите …» под схемой.', 'You can spoil a bit with the buttons “Noise on bit …” under the diagram.'), whoLabel: bi('Как испортить', 'How to spoil it') },
    circles: { title: bi('Круги проверок', 'The circles of checks'), what: bi('Каждый круг объединяет один проверочный бит и три бита данных, за которыми этот бит следит, и в круге должно быть чётное число единиц. Каждый бит лежит в своём наборе кругов, поэтому набор красных кругов указывает на один бит.', 'Each circle holds one check bit and the three data bits it guards, and a circle must hold an even number of ones. Each bit lies in its own set of circles, so the set of red circles points to one bit.'), who: bi('Рисунок перерисован для курса по статье Хэмминга 1950 года.', 'A drawing after Hamming’s 1950 paper, redrawn for the course.'), whoLabel: bi('Откуда', 'Source') },
    fixed: { title: bi('Исправленное слово', 'The fixed word'), what: bi('Слово после того, как получатель перевернул бит, на который указали круги. Из него берутся четыре бита данных.', 'The word after the receiver flipped the bit the circles pointed to. The four data bits are taken from it.'), who: bi('Бит исправляет сам получатель, и повторно передавать слово не нужно.', 'The receiver fixes the bit on its own, and the word does not need to be sent again.'), whoLabel: bi('Кто исправляет', 'Who fixes it') },
    verdict: { title: bi('Итог', 'Outcome'), what: bi('Совпали ли данные получателя с отправленными и заметил ли он ошибку.', 'Whether the receiver’s data match what was sent and whether it noticed the error.'), who: bi('Итог получается сравнением данных получателя с исходными данными.', 'It comes from comparing the receiver’s data with the original data.'), whoLabel: bi('Как получен', 'How it is obtained') },
  },
  size: (n) => (n ? { w: 380, h: 520 } : { w: 860, h: 330 }),
  run: (p) => channelRun(p),
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const names = NAMES[st.mode];
    const bw = 36, gap = 8;
    const row = (id: string, y: number, label: Bi, bits: number[], cls: (i: number) => string) => {
      const grp = el(id, channelScene, '', text(20, y - 8, t(label), 'dx-small dx-muted'));
      bits.forEach((b, i) => {
        const x = 20 + i * (bw + gap);
        grp.append(rect(x, y, bw, 30, cls(i) || (b ? 'box-warn' : 'box'), 5), text(x + bw / 2, y + 21, String(b), 'dx-big dx-mono', 0, 'middle'), text(x + bw / 2, y + 44, names[i], 'dx-small dx-muted', 0, 'middle'));
      });
      g.append(grp);
    };
    row('sent', 30, bi('отправлено', 'sent'), st.sent, () => '');
    if (st.stage === 'send') return;
    g.append(line([20, 92], [20 + names.length * (bw + gap), 92], 'wire-dash'));
    row('got', 120, bi('получено', 'received'), st.got, (i) => (st.flips.includes(i) ? 'box-err' : ''));
    if (st.stage === 'fix' && st.fixed) row('fixed', 210, bi('после исправления', 'after the fix'), st.fixed, (i) => (i === st.pos - 1 ? 'box-ok' : ''));
    if (st.mode === 'hamming' && (st.stage === 'check' || st.stage === 'fix')) {
      const cx = n ? 190 : 640, cy = n ? 400 : 150, r = 58;
      const grp = el('circles', channelScene, '');
      CIRCLES.forEach(([dx, dy], i) => {
        const c = rect(cx + dx - r, cy + dy - r, 2 * r, 2 * r, st.odd.includes(i) ? 'box-err' : 'box-ns', r);
        c.setAttribute('style', 'fill-opacity:0.22');
        grp.append(c);
        const [lx, ly] = [cx + dx * 2.6, cy + dy * 2.6 + (i === 2 ? 26 : -12)];
        grp.append(text(lx, ly, `p${i + 1}`, `dx-small ${st.odd.includes(i) ? 'dx-errt' : 'dx-muted'}`, 0, 'middle'));
      });
      st.got.forEach((b, i) => {
        const [dx, dy] = VENN[i];
        grp.append(text(cx + dx, cy + dy + 6, String(b), `dx-mono ${st.flips.includes(i) ? 'dx-errt' : ''}`, 0, 'middle'));
        grp.append(text(cx + dx, cy + dy + 19, names[i], 'dx-small dx-muted', 0, 'middle'));
      });
      g.append(grp);
    }
    if (f.id === frameLast(st)) {
      const y = n ? 290 : 285;
      g.append(el('verdict', channelScene, '', rect(20, y, n ? 340 : 400, 30, st.verdict === 'clean' || st.verdict === 'fixed' ? 'box-ok' : 'box-err', 6), text(32, y + 20, t(VERDICT[st.verdict]), 'dx-small')));
    }
  },
  below(_f, p, api) {
    const mode = (String(p.mode ?? 'hamming') as Mode);
    const mask = Number(p.flips ?? 0);
    return h('div.dx-below', {},
      h('h5', {}, t(bi('Помеха на проводе', 'Noise on the wire'))),
      h('div.dx-cmds', {},
        ...NAMES[mode].map((nm, i) => h('button.btn.small', { type: 'button', 'aria-pressed': String(!!((mask >> i) & 1)), 'data-dx-key': `flip-${i}`, onclick: () => api.change({ kind: 'param', id: 'flips', value: mask ^ (1 << i) }) }, t(fmt(bi('Помеха в бите {n}', 'Noise on bit {n}'), { n: nm })))),
        h('button.btn.small', { type: 'button', 'data-dx-key': 'flip-none', onclick: () => api.change({ kind: 'param', id: 'flips', value: 0 }) }, t(bi('Убрать помехи', 'Clear the noise')))));
  },
  delta(_a, next) {
    const st = next[next.length - 1].state;
    return bi(`Итог прогона: ${VERDICT[st.verdict].ru}.`, `Outcome of the run: ${VERDICT[st.verdict].en}.`);
  },
  jump: (c, frames) => (c.kind === 'param' ? frames.length - 1 : undefined),
  done: bi('Переберите все семь позиций одной помехи в режиме кода Хэмминга, потом добавьте вторую помеху и посмотрите, какой бит получатель исправит.', 'Try all seven positions of a single flip in Hamming mode, then add a second flip and see which bit the receiver fixes.'),
};

function frameLast(st: CS): string {
  return st.mode === 'hamming' && st.pos ? 'fix' : 'check';
}

export function bitsCount(x: number): number {
  let c = 0;
  for (; x; x >>= 1) c += x & 1;
  return c;
}
