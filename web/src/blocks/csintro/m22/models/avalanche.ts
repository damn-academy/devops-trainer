// csintro.avalanche — «Лавина» (plan, module 22, lesson 22.2). The library
// of Bregenz-on-Lethe keeps not the readers' passwords but their SHA-256
// hashes. The scene shows the 256 bits of the hash of a password as a 16 × 16
// grid and then changes the password slightly: the last digit, the case of
// the first letter, two neighbouring letters swapped. Each time about half of
// the bits flip, and the flipped ones are marked. Knob: which password.
// Break: the hash is the sum of the character codes; then a small change of
// the password changes only a few low bits, and swapping two letters gives
// exactly the same hash, a collision anyone can find.

import { bi, lang, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';
import { bitDiff, bitsOf, sha256, sumHash } from '../core';

interface Pw { word: string; hex: string }
export interface AvS {
  /** The base password and the changed one, in each language of the page. */
  base: Record<'ru' | 'en', Pw>;
  cur?: Record<'ru' | 'en', Pw>;
  weak: boolean;
  /** Counts of flipped bits so far (the same in both languages only by chance, so per language). */
  flips: Record<'ru' | 'en', number[]>;
}

const BASES: Record<string, Record<'ru' | 'en', string>> = {
  miller: { ru: 'мельник1', en: 'miller1' },
  lethe: { ru: 'лета2026', en: 'lethe2026' },
};

const nextDigit = (w: string) => w.slice(0, -1) + String((Number(w.slice(-1)) + 1) % 10);
const capital = (w: string) => w[0].toUpperCase() + w.slice(1);
const swap12 = (w: string) => w[0] + w[2] + w[1] + w.slice(3);

export const CHANGES: { id: string; fn: (w: string) => string; what: Bi }[] = [
  { id: 'digit', fn: nextDigit, what: bi('последнюю цифру увеличили на единицу', 'the last digit was increased by one') },
  { id: 'capital', fn: capital, what: bi('первую букву сделали заглавной', 'the first letter was made a capital') },
  { id: 'swap', fn: swap12, what: bi('вторую и третью буквы поменяли местами', 'the second and third letters were swapped') },
];

export function avalancheRun(p: Params, broken: Set<string>): Frame<AvS>[] {
  const weak = broken.has('sum');
  const H = weak ? sumHash : sha256;
  const pick = BASES[String(p.word ?? 'miller')] ?? BASES.miller;
  const pw = (w: string): Pw => ({ word: w, hex: H(w) });
  const base = { ru: pw(pick.ru), en: pw(pick.en) };
  const flips: AvS['flips'] = { ru: [], en: [] };
  const frames: Frame<AvS>[] = [{
    id: 'start', focus: 'grid', state: { base, weak, flips: { ru: [], en: [] } },
    caption: weak
      ? bi(`Вместо SHA-256 библиотека складывает коды букв пароля «${base.ru.word}» и хранит сумму. Сумма маленькая, поэтому почти все 256 клеток пусты, а заполнены только последние.`, `Instead of SHA-256 the library adds up the codes of the letters of the password “${base.en.word}” and stores the sum. The sum is small, so almost all 256 cells are empty and only the last ones are filled.`)
      : bi(`Библиотека хранит не пароль «${base.ru.word}», а его хеш SHA-256: 256 битов, по клетке на бит, заполненная клетка — единица. Под сеткой те же биты записаны 64 шестнадцатеричными цифрами.`, `The library stores not the password “${base.en.word}” but its SHA-256 hash: 256 bits, a cell per bit, and a filled cell is a 1. Under the grid the same bits are written as 64 hexadecimal digits.`),
  }];
  let collided = false;
  for (const ch of CHANGES) {
    const cur = { ru: pw(ch.fn(pick.ru)), en: pw(ch.fn(pick.en)) };
    const n = { ru: bitDiff(base.ru.hex, cur.ru.hex), en: bitDiff(base.en.hex, cur.en.hex) };
    flips.ru.push(n.ru); flips.en.push(n.en);
    const st: AvS = { base, cur, weak, flips: { ru: [...flips.ru], en: [...flips.en] } };
    const same = n.ru === 0 && n.en === 0;
    const cap = same
      ? bi(`Пароль «${cur.ru.word}» отличается от «${base.ru.word}», но сумма кодов у них одна и та же: при перестановке букв слагаемые не меняются. Два разных пароля дали одинаковый хеш.`, `The password “${cur.en.word}” differs from “${base.en.word}”, but their sums of codes are the same: swapping letters does not change the terms. Two different passwords gave the same hash.`)
      : weak
        ? bi(`Пароль «${cur.ru.word}»: ${t(ch.what, 'ru')}. Изменилось битов: ${n.ru} из 256, и все они в конце, потому что сумма изменилась на несколько единиц. По хешу видно, что пароли почти одинаковые.`, `The password “${cur.en.word}”: ${t(ch.what, 'en')}. Bits changed: ${n.en} of 256, all of them at the end, because the sum changed by a few units. The hash shows that the passwords are almost the same.`)
        : bi(`Пароль «${cur.ru.word}»: ${t(ch.what, 'ru')}. Изменилось ${n.ru} битов из 256, они отмечены оранжевым и разбросаны по всей сетке. По новому хешу нельзя понять, что пароль почти не изменился.`, `The password “${cur.en.word}”: ${t(ch.what, 'en')}. ${n.en} of the 256 bits changed; they are marked in orange and scattered over the whole grid. The new hash does not show that the password barely changed.`);
    if (same) collided = true;
    frames.push({
      id: ch.id, focus: 'grid', state: st, caption: cap,
      ...(same ? { stop: { tool: `${base.en.word.padEnd(12)} ${base.en.hex.replace(/^0+/, '')}\n${cur.en.word.padEnd(12)} ${cur.en.hex.replace(/^0+/, '')}`, note: bi('Зная такой хеш, злоумышленник подберёт подходящий пароль за минуту: годится любая перестановка букв. У криптографической хеш-функции таких коротких путей нет, и найти два входа с одинаковым хешем практически невозможно.', 'Knowing such a hash, an attacker finds a fitting password in a minute: any rearrangement of the letters will do. A cryptographic hash function has no such shortcuts, and finding two inputs with the same hash is practically impossible.') } } : {}),
    });
    if (same) break;
  }
  if (!collided) {
    const last = frames[frames.length - 1].state;
    const avg = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);
    frames.push({
      id: 'done', focus: 'count', state: last,
      caption: weak
        ? bi(`Слабый хеш меняет в среднем ${avg(flips.ru)} бита из 256: близкие пароли дают близкие хеши.`, `The weak hash changes ${avg(flips.en)} bits of 256 on average: close passwords give close hashes.`)
        : bi(`В среднем изменилось ${avg(flips.ru)} битов из 256, около половины. Это свойство называют лавинным эффектом: малое изменение входа меняет весь хеш так, будто вход другой, поэтому по хешу нельзя подбирать пароль по частям.`, `On average ${avg(flips.en)} of the 256 bits changed, about half. This property is called the avalanche effect: a small change of the input changes the whole hash as if the input were different, so a password cannot be guessed piece by piece from its hash.`),
    });
  }
  return frames;
}

const LY = (narrow: boolean) => (narrow ? { W: 380, H: 520, gx: 30, gy: 50, c: 20, tx: 30, ty: 400 } : { W: 860, H: 420, gx: 40, gy: 40, c: 20, tx: 400, ty: 60 });

export const avalancheScene: Scene<AvS> = {
  id: 'csintro.avalanche',
  title: bi('Лавина', 'The avalanche'),
  summary: bi(
    'Сетка из 256 клеток показывает биты хеша пароля: заполненная клетка — единица. Модель меняет пароль на одну букву и отмечает оранжевым биты, которые от этого изменились.',
    'A grid of 256 cells shows the bits of a password’s hash: a filled cell is a 1. The model changes the password by one letter and marks in orange the bits that changed because of it.'),
  legend: [
    { cls: 'sw-ok', text: bi('бит равен 1', 'the bit is 1') },
    { cls: 'sw-warn', text: bi('бит изменился', 'the bit changed') },
  ],
  knobs: [{ id: 'word', label: bi('Какой пароль хранит библиотека', 'Which password the library stores'), kind: 'choice', default: 'miller', options: [{ id: 'miller', label: bi('мельник1', 'miller1') }, { id: 'lethe', label: bi('лета2026', 'lethe2026') }] }],
  breaks: [{ id: 'sum', label: bi('Вместо SHA-256 библиотека хранит сумму кодов букв пароля', 'Instead of SHA-256 the library stores the sum of the codes of the password’s letters') }],
  breaksAfter: 'done',
  breaksLocked: bi('Поломка откроется, когда вы досмотрите все изменения пароля.', 'The break opens once you have watched all the changes of the password.'),
  asks: [{
    id: 'weak-flips',
    prompt: bi('Библиотека хранит сумму кодов букв. Сколько битов из 256 изменится, если увеличить последнюю цифру пароля на единицу?', 'The library stores the sum of the letter codes. How many of the 256 bits change if the last digit of the password is increased by one?'),
    options: [{ id: 'few', text: bi('один или несколько', 'one or a few') }, { id: 'half', text: bi('около половины', 'about half') }, { id: 'all', text: bi('все', 'all of them') }],
    trigger: (c) => c.kind === 'break' && c.id === 'sum' && c.on,
    resolve: (frames) => ((frames[1]?.state as AvS | undefined)?.flips.en[0] ?? 0) <= 4 ? 'few' : 'half',
    why: bi('Сумма кодов вырастет на единицу, а при прибавлении единицы меняются только последние биты числа.', 'The sum of the codes grows by one, and adding one changes only the last bits of a number.'),
  }],
  cards: {
    grid: { title: bi('Биты хеша', 'The bits of the hash'), what: bi('256 клеток по 16 в ряд, слева направо и сверху вниз, от старшего бита к младшему. Под сеткой тот же хеш шестнадцатеричными цифрами: каждая цифра — четыре клетки.', '256 cells, 16 to a row, left to right and top to bottom, from the most significant bit to the least. Under the grid the same hash is in hexadecimal digits: each digit is four cells.'), who: bi('Ручка «Какой пароль хранит библиотека» и поломка с суммой кодов.', 'The knob “Which password the library stores” and the break with the sum of codes.'), whoLabel: bi('Что меняет', 'What changes it') },
    count: { title: bi('Сколько битов изменилось', 'How many bits changed'), what: bi('Число отличающихся битов у хеша исходного пароля и хеша изменённого. У хорошей хеш-функции оно близко к 128, половине от 256.', 'The number of differing bits between the hash of the original password and the hash of the changed one. For a good hash function it is close to 128, half of 256.'), who: bi('Поломка с суммой кодов.', 'The break with the sum of codes.'), whoLabel: bi('Что меняет', 'What changes it') },
  },
  size: (narrow) => { const l = LY(narrow); return { w: l.W, h: l.H }; },
  run: avalancheRun,
  draw(g, f, v) {
    const s = f.state;
    const L = lang() === 'ru' ? 'ru' : 'en';
    const l = LY(v.narrow);
    const shown = s.cur ? s.cur[L] : s.base[L];
    const bits = bitsOf(shown.hex), was = bitsOf(s.base[L].hex);
    const cells: SVGElement[] = [text(l.gx, l.gy - 14, t(bi(`«${shown.word}»`, `“${shown.word}”`)), 'dx-big')];
    bits.forEach((b, i) => {
      const x = l.gx + (i % 16) * l.c, y = l.gy + Math.floor(i / 16) * l.c;
      const flipped = s.cur && b !== was[i];
      cells.push(rect(x + 1, y + 1, l.c - 2, l.c - 2, flipped ? (b ? 'fill-warn' : 'box-warn') : b ? 'fill-ok' : 'box pale', 3));
    });
    const hexY = l.gy + 16 * l.c + 18;
    cells.push(text(l.gx, hexY, shown.hex.slice(0, 32), 'dx-small dx-mono'));
    cells.push(text(l.gx, hexY + 16, shown.hex.slice(32), 'dx-small dx-mono'));
    g.append(el('grid', avalancheScene, '', ...cells));
    const lines: SVGElement[] = [];
    const ty = v.narrow ? hexY + 40 : l.ty;
    lines.push(text(l.tx, ty, t(bi(`исходный пароль: «${s.base.ru.word}»`, `original password: “${s.base.en.word}”`)), 'dx-small'));
    CHANGES.forEach((ch, i) => {
      const n = s.flips[L][i];
      if (n === undefined) return;
      const word = ch.fn(s.base[L].word);
      lines.push(text(l.tx, ty + 22 * (i + 1), t(bi(`«${word}»: изменилось битов — ${n}`, `“${word}”: bits changed — ${n}`)), n === 0 ? 'dx-small dx-errt' : 'dx-small'));
    });
    if (!v.narrow) lines.push(text(l.tx, ty + 22 * 5, t(bi(s.weak ? 'хеш: сумма кодов букв' : 'хеш: SHA-256', s.weak ? 'hash: the sum of letter codes' : 'hash: SHA-256')), 'dx-small dx-muted'));
    g.append(el('count', avalancheScene, '', ...lines));
  },
  delta: (_a, _next, c) => {
    if (c.kind === 'param') return bi('Библиотека хранит другой пароль, и изменения начинаются сначала.', 'The library stores another password, and the changes start over.');
    if (c.kind === 'break') return c.on ? bi('Теперь вместо SHA-256 хранится сумма кодов букв.', 'Now the sum of the letter codes is stored instead of SHA-256.') : bi('Библиотека снова хранит SHA-256.', 'The library stores SHA-256 again.');
    return null;
  },
  jump: (c) => (c.kind === 'param' || c.kind === 'break' ? 0 : undefined),
  done: bi('Выберите другой пароль и убедитесь, что меняется снова около половины битов. Потом включите поломку и посмотрите, что будет со слабым хешем, когда буквы пароля поменяют местами.', 'Choose another password and make sure that again about half the bits change. Then turn the break on and see what happens to the weak hash when letters of the password are swapped.'),
};
