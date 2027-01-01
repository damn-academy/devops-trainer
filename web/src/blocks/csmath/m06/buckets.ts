// csmath.m06.buckets — «Корзины» (lesson 6.6). Keys 0, s, 2s, … fall into
// m buckets by the rule «key mod m»; the knobs are the step s of the keys and
// the table size m. With a common divisor of s and m only m / gcd(s, m)
// buckets ever fill, and the model shows which share. The working problem of
// the module is m = 1000, s = 8: 125 buckets. The break «таблица выросла до
// степени двойки» replaces m by the next power of two, as tables that double
// their size do.

import { bi, fmt, pluralRu, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { bucketLoads, gcd } from './logic';
import '../csmath.css';

export const SIZES = ['10', '12', '13', '16', '17', '100', '101', '1000', '1009'];

export interface BucketState {
  m: number;
  step: number;
  keys: number;
  loads: number[];
  used: number;
  pow2: boolean;
}

const nextPow2 = (m: number) => 2 ** Math.ceil(Math.log2(m));

export function bucketRun(p: Params, broken: Set<string>): Frame<BucketState>[] {
  const pow2 = broken.has('pow2');
  const m0 = Number(p.m) || 1000;
  const m = pow2 ? nextPow2(m0) : m0;
  const step = Number(p.step) || 8;
  const keys = 2 * m;
  const st = (k: number): BucketState => {
    const loads = bucketLoads(m, step, k);
    return { m, step, keys: k, loads, used: loads.filter((x) => x > 0).length, pow2 };
  };
  const g = gcd(m, step);
  const half = Math.floor(m / 4);
  return [
    { id: 'start', caption: fmt(bi('Таблица на {m} {mn}. Ключи 0, {s}, {s2}, … падают в корзину номер «ключ mod {m}».', 'A table of {m} buckets. The keys 0, {s}, {s2}, … fall into the bucket numbered “key mod {m}”.'), { m: String(m), mn: pluralRu(m, ['корзину', 'корзины', 'корзин']), s: String(step), s2: String(2 * step) }), focus: 'buckets', state: st(0) },
    { id: 'some', caption: fmt(bi('Упало {k} {kn}, занято корзин: {u}.', '{k} keys have fallen, and {u} buckets are taken.'), { k: String(half), kn: pluralRu(half, ['ключ', 'ключа', 'ключей']), u: String(st(half).used) }), focus: 'buckets', state: st(half) },
    {
      id: 'all',
      caption: g === 1
        ? fmt(bi('Упало {k} {kn}, и заняты все {m} {mn}, по {l} {ln} в каждой: НОД({s}, {m}) = 1, и шаг {s} обходит все остатки.', '{k} keys have fallen, and all {m} buckets are taken, {l} keys in each: gcd({s}, {m}) = 1, and the step {s} goes through every remainder.'), { k: String(keys), kn: pluralRu(keys, ['ключ', 'ключа', 'ключей']), m: String(m), mn: pluralRu(m, ['корзина', 'корзины', 'корзин']), l: String(keys / m), ln: pluralRu(keys / m, ['ключу', 'ключа', 'ключей']), s: String(step) })
        : fmt(bi('Упало {k} {kn}, но занято только {u} {un} из {m}: НОД({s}, {m}) = {g}, поэтому все ключи попадают в корзины с номерами, кратными {g}. Доля занятых — 1/{g}, и в каждой занятой корзине в {g} {gn} больше ключей, чем могло бы быть.', '{k} keys have fallen, but only {u} of {m} buckets are taken: gcd({s}, {m}) = {g}, so every key lands in a bucket whose number is a multiple of {g}. The share taken is 1/{g}, and each taken bucket holds {g} times as many keys as it could.'), { k: String(keys), kn: pluralRu(keys, ['ключ', 'ключа', 'ключей']), u: String(m / g), un: pluralRu(m / g, ['корзина', 'корзины', 'корзин']), m: String(m), s: String(step), g: String(g), gn: pluralRu(g, ['раз', 'раза', 'раз']) }),
      focus: 'count',
      state: st(keys),
    },
  ];
}

export const bucketScene: Scene<BucketState> = {
  id: 'csmath.m06.buckets',
  title: bi('Корзины хеш-таблицы', 'The buckets of a hash table'),
  summary: bi(
    'Столбики — корзины хеш-таблицы, слева направо от 0 до m − 1; высота столбика — сколько ключей в него упало. Пустые корзины отмечены красной чертой внизу. Справа счётчик занятых корзин и их доля.',
    'The bars are the buckets of a hash table, left to right from 0 to m − 1; the height of a bar is how many keys fell into it. Empty buckets are marked by a red dash at the bottom. On the right are the count of taken buckets and their share.',
  ),
  legend: [
    { cls: 'sw-ok', text: bi('занятая корзина', 'a taken bucket') },
    { cls: 'sw-err', text: bi('пустая корзина', 'an empty bucket') },
  ],
  knobs: [
    { id: 'm', label: bi('Корзин m', 'Buckets m'), kind: 'choice', default: '1000', options: SIZES.map((x) => ({ id: x, label: bi(x, x) })) },
    { id: 'step', label: bi('Шаг ключей s', 'Step of the keys s'), kind: 'range', default: 8, min: 1, max: 12, step: 1 },
  ],
  breaks: [{ id: 'pow2', label: bi('Таблица выросла до ближайшей степени двойки', 'The table has grown to the nearest power of two') }],
  breakTitle: bi('Сломайте размер таблицы', 'Break the table size'),
  asks: [
    {
      id: 'prime',
      prompt: bi('Ключи кратны 8. Сколько корзин из 1009 займут ключи? (1009 — простое число.)', 'The keys are multiples of 8. How many of 1009 buckets will the keys take? (1009 is prime.)'),
      options: [{ id: '1009', text: bi('Все 1009', 'All 1009') }, { id: '126', text: bi('126', '126') }, { id: '8', text: bi('8', '8') }],
      trigger: (c, p, broken) => c.kind === 'param' && c.id === 'm' && c.value === '1009' && Number(p.step) === 8 && !broken?.has('pow2'),
      resolve: (f) => String(f[f.length - 1].state.used),
      why: bi('НОД(8, 1009) = 1, потому что 1009 простое и не равно 2. Тогда 8 обратимо по модулю 1009, и 8·k пробегает все остатки, когда k пробегает 0, …, 1008. Поэтому простой размер таблицы спасает от ключей с общим шагом.', 'gcd(8, 1009) = 1, because 1009 is prime and is not 2. Then 8 is invertible modulo 1009, and 8·k runs through all remainders as k runs through 0, …, 1008. That is why a prime table size protects against keys with a common step.'),
    },
  ],
  cards: {
    buckets: { title: bi('Корзины', 'The buckets'), what: bi('Корзина номер r получает ключи, которые дают остаток r при делении на m.', 'Bucket number r receives the keys that leave the remainder r on division by m.'), who: bi('Ручки «Корзин m» и «Шаг ключей s».', 'The knobs Buckets m and Step of the keys s.'), whoLabel: bi('Что управляет', 'What controls it') },
    count: { title: bi('Занятые корзины', 'Taken buckets'), what: bi('Ключи с шагом s занимают m / НОД(s, m) корзин. Если НОД равен 1, заняты все.', 'Keys with step s take m / gcd(s, m) buckets. If the gcd is 1, all are taken.'), who: bi('Считает модель.', 'The model counts.'), whoLabel: bi('Кто считает', 'Who counts') },
  },
  firstTouch: 'knob-m',
  autoplay: true,
  size: (nw) => (nw ? { w: 380, h: 300 } : { w: 760, h: 260 }),
  run: bucketRun,
  draw(g, f, v) {
    const s = f.state, nw = v.narrow;
    const W = nw ? 340 : 520, H = nw ? 150 : 180, x0 = 20, y0 = 20;
    const bw = W / s.m;
    const top = Math.max(1, ...s.loads);
    const bk = el('buckets', bucketScene, f.focus === 'buckets' ? 'dx-focus' : '', rect(x0, y0, W, H, 'cm-sq-b', 0));
    s.loads.forEach((l, i) => {
      const h = (l / top) * (H - 10);
      if (l > 0) bk.append(rect(x0 + i * bw, y0 + H - h, Math.max(bw - (bw > 3 ? 1 : 0), 0.6), h, 'box box-ok', 0));
      else if (s.keys > 0) bk.append(rect(x0 + i * bw, y0 + H - 4, Math.max(bw - (bw > 3 ? 1 : 0), 0.6), 4, 'box box-err', 0));
    });
    bk.append(text(x0, y0 + H + 16, '0', 'dx-small dx-mono dx-muted'), text(x0 + W, y0 + H + 16, String(s.m - 1), 'dx-small dx-mono dx-muted', 0, 'end'));
    g.append(bk);
    const tx = nw ? 20 : x0 + W + 30, ty = nw ? y0 + H + 50 : 60;
    g.append(el('count', bucketScene, f.focus === 'count' ? 'dx-focus' : '', text(tx, ty, t(fmt(bi('занято: {u} из {m}', 'taken: {u} of {m}'), { u: String(s.used), un: pluralRu(s.used, ['корзина', 'корзины', 'корзин']), m: String(s.m) })), 'dx-big'), text(tx, ty + 28, t(fmt(bi('доля занятых: {p} %', 'share taken: {p}%'), { p: String(Math.round((1000 * s.used) / s.m) / 10).replace('.', t(bi(',', '.'))) })), 'dx-small'), text(tx, ty + 52, t(fmt(bi('НОД({s}, {m}) = {g}', 'gcd({s}, {m}) = {g}'), { s: String(s.step), m: String(s.m), g: String(gcd(s.step, s.m)) })), 'dx-small dx-mono')));
  },
  delta(_p, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s || c.kind !== 'param') return null;
    return fmt(bi('Теперь занято {u} {un} из {m}.', 'Now {u} of {m} buckets are taken.'), { u: String(s.used), un: pluralRu(s.used, ['корзина', 'корзины', 'корзин']), m: String(s.m) });
  },
  done: bi('При m = 1000 и шаге 8 заняты 125 корзин: это рабочая задача модуля. Переключите m на 1009 и убедитесь, что заняты все. Затем включите поломку и посмотрите, что случится с таблицей на 1009 корзин, когда она вырастет до 1024.', 'With m = 1000 and step 8, 125 buckets are taken: this is the working problem of the module. Switch m to 1009 and see that all are taken. Then turn on the break and watch what happens to the 1009-bucket table when it grows to 1024.'),
};
