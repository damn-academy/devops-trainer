// csmath.m07.paint — «Смешивание красок» (lesson 7.2). Alice and Bob agree
// on a secret in front of Eve. Each mixes the public paint with a secret
// paint of their own, they swap the mixtures in the open and add their own
// secret once more; both end with the same colour. Eve has both mixtures,
// but mixing them gives a different colour: it holds the public paint twice.
// The knob «Чем считаем» replaces the paints by g^a mod p, step for step.
// The break «Мэллори посередине» puts Mallory on the wire: she swaps the
// mixtures for her own, and Alice and Bob end with different colours.

import { bi, fmt, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { dh, dhMitm, mixColour, sameColour, type RGB } from './logic';
import '../csmath.css';
import './m07.css';

export const DH_P = 29;
export const DH_G = 2;
const COMMON: RGB = [236, 200, 60];
const RED: RGB = [200, 40, 40];
const BLUE: RGB = [40, 80, 200];
const VIOLET: RGB = [60, 160, 90];

interface Pot { paints: RGB[]; num: number | null; label: string }

export interface PaintState {
  numbers: boolean;
  step: number;
  mitm: boolean;
  alice: Pot[];
  bob: Pot[];
  eve: Pot[];
  /** Pots on the wire, moving between the sides. */
  wire: Pot[];
  match: boolean | null;
}

const hex = (c: RGB) => `rgb(${c[0]}, ${c[1]}, ${c[2]})`;

export function paintRun(p: Params, broken: Set<string>): Frame<PaintState>[] {
  const numbers = String(p.mode ?? 'paint') === 'numbers';
  const a = Math.round(Number(p.a ?? 5)), b = Math.round(Number(p.b ?? 11)), m = 7;
  const mitm = broken.has('mitm');
  const N = dh(DH_P, DH_G, a, b);
  const M = dhMitm(DH_P, DH_G, a, b, m);
  const L = (ru: string, en: string) => t(bi(ru, en));
  const pot = (paints: RGB[], num: number | null, label: string): Pot => ({ paints, num: numbers ? num : null, label });
  const common = pot([COMMON], DH_G, numbers ? `g = ${DH_G}` : L('общая', 'public'));
  const secA = pot([RED], a, numbers ? `a = ${a}` : L('тайна Алисы', 'Alice’s secret'));
  const secB = pot([BLUE], b, numbers ? `b = ${b}` : L('тайна Боба', 'Bob’s secret'));
  const mixA = pot([COMMON, RED], N.A, numbers ? `A = ${N.A}` : L('смесь Алисы', 'Alice’s mix'));
  const mixB = pot([COMMON, BLUE], N.B, numbers ? `B = ${N.B}` : L('смесь Боба', 'Bob’s mix'));
  const mixM = pot([COMMON, VIOLET], M.M, numbers ? `M = ${M.M}` : L('смесь Мэллори', 'Mallory’s mix'));
  const st = (step: number, alice: Pot[], bob: Pot[], eve: Pot[], wire: Pot[], match: boolean | null = null): PaintState => ({ numbers, step, mitm, alice, bob, eve, wire, match });
  const v = (x: string | number) => String(x);
  const frames: Frame<PaintState>[] = [
    {
      id: 'public',
      caption: numbers
        ? fmt(bi('Всем известны простое p = {p} и число g = {g}. Ева тоже их знает.', 'Everyone knows the prime p = {p} and the number g = {g}. Eve knows them too.'), { p: v(DH_P), g: v(DH_G) })
        : bi('У всех есть банка общей жёлтой краски. Ева тоже её видит.', 'Everyone has a pot of the public yellow paint. Eve sees it too.'),
      focus: 'eve',
      state: st(0, [common], [common], [common], []),
    },
    {
      id: 'secrets',
      caption: numbers
        ? fmt(bi('Алиса выбирает тайное число a = {a}, Боб — b = {b}. Никому их не показывают.', 'Alice picks a secret number a = {a}, Bob picks b = {b}. They show them to nobody.'), { a: v(a), b: v(b) })
        : bi('Алиса берёт свою тайную красную краску, Боб — свою синюю. Их никто не видит.', 'Alice takes her secret red paint, Bob his blue one. Nobody sees them.'),
      focus: 'alice',
      state: st(1, [common, secA], [common, secB], [common], []),
    },
    {
      id: 'mix',
      caption: numbers
        ? fmt(bi('Алиса считает A = g^a mod p = {g}^{a} mod {p} = {A}, Боб считает B = {g}^{b} mod {p} = {B}. Возведение в степень — это «смешивание».', 'Alice computes A = g^a mod p = {g}^{a} mod {p} = {A}, Bob computes B = {g}^{b} mod {p} = {B}. Raising to a power is the “mixing”.'), { g: v(DH_G), a: v(a), b: v(b), p: v(DH_P), A: v(N.A), B: v(N.B) })
        : bi('Каждый смешивает общую краску со своей тайной. Разделить смесь обратно на две краски нельзя.', 'Each mixes the public paint with their own secret. A mixture cannot be split back into two paints.'),
      focus: 'alice',
      state: st(2, [secA, mixA], [secB, mixB], [common], []),
    },
    {
      id: 'swap',
      caption: mitm
        ? numbers
          ? fmt(bi('Мэллори перехватывает A и B и вместо них отправляет обоим своё M = {g}^7 mod {p} = {M}.', 'Mallory intercepts A and B and sends both of them her own M = {g}^7 mod {p} = {M} instead.'), { g: v(DH_G), p: v(DH_P), M: v(M.M) })
          : bi('Мэллори перехватывает обе смеси и вместо них отправляет Алисе и Бобу свою смесь с зелёной тайной.', 'Mallory intercepts both mixtures and sends Alice and Bob her own mixture with a green secret instead.')
        : numbers
          ? fmt(bi('Алиса и Боб открыто обмениваются числами A = {A} и B = {B}. Ева видит оба.', 'Alice and Bob openly swap the numbers A = {A} and B = {B}. Eve sees both.'), { A: v(N.A), B: v(N.B) })
          : bi('Алиса и Боб открыто обмениваются смесями. Ева видит обе.', 'Alice and Bob openly swap their mixtures. Eve sees both.'),
      focus: 'wire',
      state: st(3, [secA], [secB], mitm ? [mixA, mixB, mixM] : [mixA, mixB], mitm ? [mixM, mixM] : [mixB, mixA]),
    },
  ];
  if (mitm) {
    const kA = pot([COMMON, VIOLET, RED], M.kAlice, numbers ? `${M.kAlice}` : L('цвет Алисы', 'Alice’s colour'));
    const kB = pot([COMMON, VIOLET, BLUE], M.kBob, numbers ? `${M.kBob}` : L('цвет Боба', 'Bob’s colour'));
    frames.push({
      id: 'final',
      caption: numbers
        ? fmt(bi('Алиса получает M^a mod p = {x}, Боб получает M^b mod p = {y}. Числа разные, и каждое из них Мэллори знает: у неё есть A, B и своё 7. Она расшифрует письмо Алисы и зашифрует его заново для Боба.', 'Alice gets M^a mod p = {x}, Bob gets M^b mod p = {y}. The numbers differ, and Mallory knows each of them: she has A, B and her own 7. She will decrypt Alice’s letter and encrypt it again for Bob.'), { x: v(M.kAlice), y: v(M.kBob) })
        : bi('Каждый добавляет свою тайну к смеси Мэллори. Цвета у Алисы и Боба разные, и оба известны Мэллори: она смешала их сама из перехваченных смесей и своей тайны.', 'Each adds their secret to Mallory’s mixture. Alice and Bob end with different colours, and Mallory knows both: she mixed them herself from the intercepted mixtures and her own secret.'),
      focus: 'bob',
      state: st(4, [kA], [kB], [kA, kB], [], false),
    });
    return frames;
  }
  const kA = pot([COMMON, BLUE, RED], N.kA, numbers ? `B^a = ${N.kA}` : L('общий цвет', 'shared colour'));
  const kB = pot([COMMON, RED, BLUE], N.kB, numbers ? `A^b = ${N.kB}` : L('общий цвет', 'shared colour'));
  frames.push({
    id: 'final',
    caption: numbers
      ? fmt(bi('Алиса считает B^a mod p = {x}, Боб считает A^b mod p = {y}. Это одно число g^(ab) mod p, потому что (g^b)^a = (g^a)^b.', 'Alice computes B^a mod p = {x}, Bob computes A^b mod p = {y}. It is one number g^(ab) mod p, because (g^b)^a = (g^a)^b.'), { x: v(N.kA), y: v(N.kB) })
      : bi('Каждый добавляет свою тайну к смеси, которую получил. У обоих в банке жёлтая, красная и синяя краска поровну, поэтому цвет один и тот же.', 'Each adds their own secret to the mixture they received. Both pots hold equal parts of yellow, red and blue, so the colour is the same.'),
    focus: 'bob',
    state: st(4, [kA], [kB], [mixA, mixB], [], sameColour(mixColour(kA.paints), mixColour(kB.paints)) && N.kA === N.kB),
  });
  const eveMix = pot([COMMON, RED, COMMON, BLUE], (N.A * N.B) % DH_P, numbers ? `A·B = ${(N.A * N.B) % DH_P}` : L('смесь Евы', 'Eve’s mix'));
  frames.push({
    id: 'eve',
    caption: numbers
      ? fmt(bi('Ева перемножает перехваченные числа: A·B mod p = {e}. Это g^(a+b), а не g^(ab), и с общим секретом {k} оно не совпадает. Чтобы получить g^(ab), Еве нужно найти a по A, то есть решить задачу дискретного логарифма.', 'Eve multiplies the intercepted numbers: A·B mod p = {e}. That is g^(a+b), not g^(ab), and it differs from the shared secret {k}. To get g^(ab), Eve has to find a from A, that is, solve the discrete logarithm problem.'), { e: v((N.A * N.B) % DH_P), k: v(N.kA) })
      : bi('Ева смешивает обе перехваченные смеси. В её банке жёлтой краски вдвое больше, чем у Алисы и Боба, и цвет получается светлее. Отделить жёлтую краску от смеси она не может.', 'Eve mixes both intercepted mixtures. Her pot holds twice as much yellow as Alice’s and Bob’s, and the colour comes out lighter. She cannot separate the yellow from the mixture.'),
    focus: 'eve',
    state: st(5, [kA], [kB], [mixA, mixB, eveMix], [], true),
  });
  return frames;
}

export const paintScene: Scene<PaintState> = {
  id: 'csmath.m07.paint',
  title: bi('Смешивание красок', 'Mixing paints'),
  summary: bi(
    'Слева Алиса, справа Боб, посередине, над проводом, Ева, которая видит всё, что по нему идёт. Каждая банка показывает свой цвет и под ним подпись; банки на проводе едут от одной стороны к другой. Ручка «Чем считаем» заменяет краски числами по модулю p = 29.',
    'Alice is on the left, Bob on the right, and in the middle, above the wire, is Eve, who sees everything that travels along it. Every pot shows its colour with a caption below; pots on the wire travel from one side to the other. The knob Paints or numbers replaces the paints by numbers modulo p = 29.',
  ),
  legend: [
    { cls: 'm7-yellow', text: bi('общая жёлтая краска: её видят все', 'the public yellow paint: everyone sees it') },
    { cls: 'm7-red', text: bi('тайная краска Алисы', 'Alice’s secret paint') },
    { cls: 'm7-blue', text: bi('тайная краска Боба', 'Bob’s secret paint') },
    { cls: 'm7-green', text: bi('тайная краска Мэллори (только в поломке)', 'Mallory’s secret paint (only in the break)') },
  ],
  knobs: [
    { id: 'mode', label: bi('Чем считаем', 'Paints or numbers'), kind: 'choice', default: 'paint', options: [{ id: 'paint', label: bi('красками', 'paints') }, { id: 'numbers', label: bi('числами по модулю 29', 'numbers modulo 29') }] },
    { id: 'a', label: bi('Тайное число Алисы a', 'Alice’s secret number a'), kind: 'range', default: 5, min: 2, max: 27, step: 1, when: (p) => String(p.mode ?? 'paint') === 'numbers' },
    { id: 'b', label: bi('Тайное число Боба b', 'Bob’s secret number b'), kind: 'range', default: 11, min: 2, max: 27, step: 1, when: (p) => String(p.mode ?? 'paint') === 'numbers' },
  ],
  breaks: [{ id: 'mitm', label: bi('Мэллори посередине: подменяет смеси на проводе', 'Mallory in the middle: she swaps the mixtures on the wire') }],
  breakTitle: bi('Сломайте обмен', 'Break the exchange'),
  asks: [
    {
      id: 'eve',
      prompt: bi('Ева перехватила обе смеси и смешает их между собой. Что у неё получится?', 'Eve intercepted both mixtures and will mix them together. What will she get?'),
      options: [
        { id: 'lighter', text: bi('Цвет светлее общего: в нём лишняя жёлтая', 'A colour lighter than the shared one: it has extra yellow') },
        { id: 'same', text: bi('Тот же общий цвет, что у Алисы и Боба', 'The same shared colour as Alice and Bob') },
        { id: 'yellow', text: bi('Чистая жёлтая краска', 'Pure yellow paint') },
      ],
      trigger: (c, _p, broken) => c.kind === 'frame' && c.id === 'eve' && !broken?.has('mitm'),
      resolve: (f) => {
        const e = f.find((x) => x.id === 'eve')?.state, k = f.find((x) => x.id === 'final')?.state;
        return e && k && !sameColour(mixColour(e.eve[2].paints), mixColour(k.alice[0].paints)) ? 'lighter' : 'same';
      },
      why: bi('В каждой смеси уже есть жёлтая краска, поэтому в смеси двух смесей её вдвое больше, чем в общем цвете. Числами то же самое: Ева получает g^(a+b), а не g^(ab).', 'Each mixture already holds yellow, so a mixture of the two holds twice as much yellow as the shared colour. In numbers it is the same: Eve gets g^(a+b), not g^(ab).'),
    },
  ],
  cards: {
    alice: { title: bi('Алиса', 'Alice'), what: bi('Хранит свою тайну и никому её не отправляет. Отправляет только смесь.', 'She keeps her secret and sends it to nobody. She sends only the mixture.'), who: bi('Ручка «Тайное число Алисы» в режиме чисел.', 'The knob Alice’s secret number in the number mode.'), whoLabel: bi('Что меняет', 'What changes it') },
    bob: { title: bi('Боб', 'Bob'), what: bi('Делает то же, что Алиса, со своей тайной.', 'He does what Alice does, with his own secret.'), who: bi('Ручка «Тайное число Боба».', 'The knob Bob’s secret number.'), whoLabel: bi('Что меняет', 'What changes it') },
    eve: { title: bi('Ева', 'Eve'), what: bi('Подслушивает провод: видит общую краску и обе смеси, но не тайны.', 'She listens to the wire: she sees the public paint and both mixtures, but not the secrets.'), who: bi('Только смотрит; в поломке её место занимает Мэллори, которая подменяет смеси.', 'She only watches; in the break Mallory takes her place and swaps the mixtures.'), whoLabel: bi('Что может', 'What she can do') },
    wire: { title: bi('Провод', 'The wire'), what: bi('Открытый канал: всё, что по нему идёт, видят посторонние.', 'An open channel: outsiders see everything that travels along it.'), who: bi('Модель на шаге обмена.', 'The model at the swap step.'), whoLabel: bi('Когда работает', 'When it works') },
  },
  firstTouch: 'fwd',
  autoplay: true,
  size: (nw) => (nw ? { w: 380, h: 392 } : { w: 760, h: 330 }),
  run: paintRun,
  draw(g, f, v) {
    const s = f.state, nw = v.narrow;
    const potW = nw ? 66 : 82, potH = nw ? 44 : 50;
    const drawPot = (pt: Pot, x: number, y: number) => {
      const r = rect(x, y, potW, potH, 'm7-pot', 10);
      r.setAttribute('style', `fill: ${hex(mixColour(pt.paints))}`);
      const out = [r, text(x + potW / 2, y + potH + 14, pt.label, 'dx-small', potW + 30, 'middle')];
      if (pt.num !== null) out.push(text(x + potW / 2, y + potH / 2 + 5, String(pt.num), 'dx-big dx-mono', 0, 'middle'));
      return out;
    };
    const col = nw ? [{ k: 'alice', x: 8 }, { k: 'eve', x: 150 }, { k: 'bob', x: 292 }] : [{ k: 'alice', x: 20 }, { k: 'eve', x: 245 }, { k: 'bob', x: 560 }];
    const names: Record<string, ReturnType<typeof bi>> = { alice: bi('Алиса', 'Alice'), eve: s.mitm ? bi('Мэллори', 'Mallory') : bi('Ева', 'Eve'), bob: bi('Боб', 'Bob') };
    for (const c of col) {
      const pots = c.k === 'alice' ? s.alice : c.k === 'bob' ? s.bob : s.eve;
      const grp = el(c.k, paintScene, f.focus === c.k ? 'dx-focus' : '');
      grp.append(text(c.x, 20, t(names[c.k]), 'dx-big'));
      const perRow = nw ? 1 : c.k === 'eve' ? 3 : 2;
      pots.forEach((pt, i) => {
        const x = c.x + (i % perRow) * (potW + (c.k === 'eve' && !nw ? 12 : 14));
        const y = (nw ? 36 : 40) + Math.floor(i / perRow) * (potH + 34);
        grp.append(...drawPot(pt, x, y));
      });
      g.append(grp);
    }
    const wy = nw ? 330 : 250;
    const wire = el('wire', paintScene, f.focus === 'wire' ? 'dx-focus' : '', line([10, wy], [nw ? 370 : 750, wy], 'wire'), text(nw ? 10 : 340, wy + 18, t(bi('открытый провод', 'the open wire')), 'dx-small dx-muted'));
    if (s.wire.length === 2) {
      wire.append(...drawPot(s.wire[0], nw ? 60 : 200, wy - potH - 22), ...drawPot(s.wire[1], nw ? 250 : 480, wy - potH - 22));
      wire.append(text(nw ? 60 : 200, wy - potH - 30, '→', 'dx-big'), text(nw ? 310 : 560, wy - potH - 30, '←', 'dx-big'));
    }
    g.append(wire);
    if (s.match !== null && s.step >= 4) {
      const msg = s.match ? (s.numbers ? bi('у Алисы и Боба одно число', 'Alice and Bob have one number') : bi('у Алисы и Боба один цвет', 'Alice and Bob have one colour')) : bi('у Алисы и Боба разное, и всё знает Мэллори', 'Alice and Bob differ, and Mallory knows both');
      g.append(text(nw ? 10 : 30, nw ? wy + 48 : 310, t(msg), s.match ? 'dx-big' : 'dx-big dx-errt'));
    }
  },
  delta(_prev, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s || c.kind !== 'param' || !s.numbers || (c.id !== 'a' && c.id !== 'b')) return null;
    return bi('Тайное число изменилось, и все числа пересчитаны. Пройдите шаги заново и сравните, что получилось у Алисы и Боба на последнем шаге.', 'The secret number changed, and every number is recomputed. Step through again and compare what Alice and Bob get at the last step.');
  },
  done: bi('Пройдите все шаги красками, потом переключите «Чем считаем» на числа и пройдите их ещё раз: каждый шаг с красками соответствует шагу с числами. Наконец включите поломку «Мэллори посередине».', 'Step through with paints, then switch Paints or numbers to numbers and step through again: every paint step matches a number step. Finally, turn on the break Mallory in the middle.'),
};
