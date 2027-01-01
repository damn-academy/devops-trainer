// csintro.paint — «Смешивание красок» (plan, module 22, lesson 22.3), the
// Diffie–Hellman key exchange. Anna and Bruno must agree on a secret over the
// market square of Bregenz-on-Lethe, where Eva hears everything said aloud.
// Paint stands for numbers: the common yellow paint is the public pair
// g = 5, p = 23, each adds a secret paint of their own (a secret exponent),
// they swap the mixtures (g^a mod p and g^b mod p) in the open, and each
// adds their secret paint again, getting the same colour (the shared number
// g^(ab) mod p). Every paint carries its number, so the arithmetic is
// visible. Knob: the secret numbers. Break: Eva stands in the middle and
// swaps the mixtures for her own, so each of them shares a colour with Eva.

import { bi, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';
import { modPow } from '../core';

export const G = 5, P = 23, EVE = 3;
type Rgb = [number, number, number];
const YELLOW: Rgb = [236, 196, 40], RED: Rgb = [196, 44, 52], BLUE: Rgb = [44, 86, 200], GREY: Rgb = [110, 110, 110];
const mix = (...cs: Rgb[]): Rgb => [0, 1, 2].map((k) => Math.round(cs.reduce((s, c) => s + c[k], 0) / cs.length)) as Rgb;
const css = (c: Rgb) => `rgb(${c[0]},${c[1]},${c[2]})`;

interface Paint { n: number; c: Rgb; label: Bi }
export interface PaintS {
  a: number; b: number;
  /** Paints in Anna's hands, in Bruno's, on the square (Eva sees them) and in Eva's hands. */
  anna: Paint[]; bruno: Paint[]; square: Paint[]; eva: Paint[];
  mitm: boolean;
}

export const SECRETS: Record<string, [number, number]> = { s1: [6, 15], s2: [13, 4] };

export function paintRun(p: Params, broken: Set<string>): Frame<PaintS>[] {
  const [a, b] = SECRETS[String(p.secrets ?? 's1')] ?? SECRETS.s1;
  const mitm = broken.has('mitm');
  const A = modPow(G, a, P), B = modPow(G, b, P), E = modPow(G, EVE, P);
  const pub: Paint = { n: G, c: YELLOW, label: bi(`общая: ${G}, модуль ${P}`, `common: ${G}, modulus ${P}`) };
  const ra: Paint = { n: a, c: RED, label: bi(`секрет Анны: ${a}`, `Anna’s secret: ${a}`) };
  const rb: Paint = { n: b, c: BLUE, label: bi(`секрет Бруно: ${b}`, `Bruno’s secret: ${b}`) };
  const pa: Paint = { n: A, c: mix(YELLOW, RED), label: bi(`${G}^${a} mod ${P} = ${A}`, `${G}^${a} mod ${P} = ${A}`) };
  const pb: Paint = { n: B, c: mix(YELLOW, BLUE), label: bi(`${G}^${b} mod ${P} = ${B}`, `${G}^${b} mod ${P} = ${B}`) };
  const pe: Paint = { n: E, c: mix(YELLOW, GREY), label: bi(`смесь Евы: ${E}`, `Eva’s mixture: ${E}`) };
  const s = modPow(B, a, P);
  const shared: Paint = { n: s, c: mix(YELLOW, RED, BLUE), label: bi(`общий секрет: ${s}`, `shared secret: ${s}`) };
  const base = { a, b, mitm };
  const frames: Frame<PaintS>[] = [
    { id: 'start', focus: 'square', state: { ...base, anna: [], bruno: [], square: [pub], eva: [] }, caption: bi(
      `Анна и Бруно хотят договориться о тайном числе, но разговаривать могут только через рыночную площадь, где Ева слышит каждое слово. Сначала они вслух выбирают общую краску: число ${G} и модуль ${P}. Ева их тоже знает.`,
      `Anna and Bruno want to agree on a secret number, but they can talk only across the market square, where Eva hears every word. First they choose a common paint aloud: the number ${G} and the modulus ${P}. Eva knows them too.`) },
    { id: 'secrets', focus: 'anna', state: { ...base, anna: [ra], bruno: [rb], square: [pub], eva: [] }, caption: bi(
      `Каждый тайно выбирает свою краску: Анна число ${a}, Бруно число ${b}. Эти числа никто никому не говорит.`,
      `Each secretly chooses a paint of their own: Anna the number ${a}, Bruno the number ${b}. Nobody tells these numbers to anyone.`) },
    { id: 'mix', focus: 'anna', state: { ...base, anna: [ra, pa], bruno: [rb, pb], square: [pub], eva: [] }, caption: bi(
      `Каждый подмешивает свою краску к общей: Анна возводит ${G} в степень ${a} и берёт остаток от деления на ${P}, получается ${A}; у Бруно получается ${B}. Разделить смесь обратно на краски трудно, как и найти показатель степени по остатку.`,
      `Each mixes their paint into the common one: Anna raises ${G} to the power ${a} and takes the remainder of division by ${P}, which gives ${A}; Bruno gets ${B}. Separating a mixture back into paints is hard, and so is finding the exponent from the remainder.`) },
  ];
  if (!mitm) {
    frames.push({ id: 'swap', focus: 'square', state: { ...base, anna: [ra, pb], bruno: [rb, pa], square: [pub, pa, pb], eva: [pub, pa, pb] }, caption: bi(
      `Смеси пересылают через площадь: Анна отдаёт ${A}, Бруно отдаёт ${B}. Ева видит обе смеси, но не видит секретных красок.`,
      `The mixtures are sent across the square: Anna gives ${A}, Bruno gives ${B}. Eva sees both mixtures but not the secret paints.`) });
    frames.push({ id: 'shared', focus: 'anna', state: { ...base, anna: [ra, shared], bruno: [rb, shared], square: [pub, pa, pb], eva: [pub, pa, pb] }, caption: bi(
      `Каждый добавляет свою секретную краску к чужой смеси: Анна считает ${B}^${a} mod ${P}, Бруно считает ${A}^${b} mod ${P}, и у обоих выходит ${s}. Цвет одинаковый, потому что в нём те же три краски: общая, Аннина и Бруно.`,
      `Each adds their secret paint to the other’s mixture: Anna computes ${B}^${a} mod ${P}, Bruno computes ${A}^${b} mod ${P}, and both get ${s}. The colour is the same because it holds the same three paints: the common one, Anna’s and Bruno’s.`) });
    frames.push({ id: 'done', focus: 'eva', state: { ...base, anna: [ra, shared], bruno: [rb, shared], square: [pub, pa, pb], eva: [pub, pa, pb] }, caption: bi(
      `У Евы есть ${G}, ${P}, ${A} и ${B}, но для общего числа ей нужен секрет Анны или Бруно: показатель x, при котором ${G}^x mod ${P} = ${A}. С модулем ${P} его находят перебором, а с модулем из сотен цифр перебор займёт больше времени, чем существует Вселенная.`,
      `Eva has ${G}, ${P}, ${A} and ${B}, but for the shared number she needs Anna’s or Bruno’s secret: the exponent x for which ${G}^x mod ${P} = ${A}. With the modulus ${P} it is found by trying, and with a modulus of hundreds of digits the trying would take longer than the universe has existed.`) });
  } else {
    const sa = modPow(E, a, P), sb = modPow(E, b, P);
    const ka: Paint = { n: sa, c: mix(YELLOW, RED, GREY), label: bi(`общий с Евой: ${sa}`, `shared with Eva: ${sa}`) };
    const kb: Paint = { n: sb, c: mix(YELLOW, BLUE, GREY), label: bi(`общий с Евой: ${sb}`, `shared with Eva: ${sb}`) };
    frames.push({ id: 'swap', focus: 'eva', state: { ...base, anna: [ra, pe], bruno: [rb, pe], square: [pub], eva: [pa, pb, pe] }, caption: bi(
      `Ева встала посреди площади: она забирает смеси ${A} и ${B} и вместо них отдаёт каждому свою смесь ${E}. Анна и Бруно не могут отличить её смесь от смеси собеседника.`,
      `Eva has stepped into the middle of the square: she takes the mixtures ${A} and ${B} and gives each of them her own mixture ${E} instead. Anna and Bruno cannot tell her mixture from the other’s.`) });
    frames.push({ id: 'shared', focus: 'eva', state: { ...base, anna: [ra, ka], bruno: [rb, kb], square: [pub], eva: [ka, kb] }, caption: bi(
      `Анна получила число ${sa}, Бруно получил ${sb}, и оба числа знает Ева. Теперь она читает всё, что они шифруют, и пересылает дальше, а они ничего не замечают.`,
      `Anna got the number ${sa}, Bruno got ${sb}, and Eva knows both numbers. Now she reads everything they encrypt and passes it on, and they notice nothing.`),
      stop: { tool: `Anna: ${E}^${a} mod ${P} = ${sa}\nBruno: ${E}^${b} mod ${P} = ${sb}\nEva knows ${sa} and ${sb}`, note: bi('Обмен защищает от того, кто только слушает, но не от того, кто подменяет сообщения. Поэтому открытые числа собеседника проверяют: их подписывают электронной подписью, которую можно проверить заранее известным ключом.', 'The exchange protects against someone who only listens, but not against someone who replaces messages. That is why the other side’s public numbers are checked: they are signed with a digital signature that can be verified with a key known in advance.') } });
  }
  return frames;
}

const LY = (narrow: boolean) => (narrow
  ? { W: 380, H: 560, anna: [20, 20], bruno: [200, 20], square: [20, 220], eva: [20, 400], bw: 160, sw: 340, bh: 170 }
  : { W: 860, H: 380, anna: [20, 30], bruno: [640, 30], square: [230, 30], eva: [230, 230], bw: 200, sw: 400, bh: 180 });

function blob(x: number, y: number, p: Paint, w: number): SVGElement[] {
  const c = rect(x, y, 26, 26, 'box', 13);
  c.setAttribute('style', `fill:${css(p.c)}`);
  return [c, text(x + 34, y + 17, t(p.label), 'dx-small', w - 40)];
}

export const paintScene: Scene<PaintS> = {
  id: 'csintro.paint',
  title: bi('Смешивание красок', 'Mixing paints'),
  summary: bi(
    'Анна и Бруно договариваются о тайном числе через площадь, где всё слышит Ева. Краски обозначают числа: каждая подписана своим числом, а смешать краску значит возвести в степень по модулю.',
    'Anna and Bruno agree on a secret number across a square where Eva hears everything. Paints stand for numbers: each is labelled with its number, and mixing a paint in means raising to a power modulo a number.'),
  legend: [
    { cls: 'sw-warn', text: bi('общая краска, её знают все', 'the common paint, known to everyone') },
  ],
  knobs: [{ id: 'secrets', label: bi('Какие секретные числа выбрали Анна и Бруно', 'Which secret numbers Anna and Bruno chose'), kind: 'choice', default: 's1', options: [{ id: 's1', label: bi('6 и 15', '6 and 15') }, { id: 's2', label: bi('13 и 4', '13 and 4') }] }],
  breaks: [{ id: 'mitm', label: bi('Ева подменяет смеси посреди площади', 'Eva swaps the mixtures in the middle of the square') }],
  breaksAfter: 'done',
  breaksLocked: bi('Поломка откроется, когда вы досмотрите обмен до конца.', 'The break opens once you have watched the exchange to the end.'),
  asks: [{
    id: 'mitm-same',
    prompt: bi('Ева отдаст Анне и Бруно свою смесь вместо настоящих. Совпадут ли числа, которые они получат в конце?', 'Eva will give Anna and Bruno her own mixture instead of the real ones. Will the numbers they get at the end match?'),
    options: [{ id: 'yes', text: bi('совпадут', 'they match') }, { id: 'no', text: bi('не совпадут', 'they do not match') }],
    trigger: (c) => c.kind === 'break' && c.id === 'mitm' && c.on,
    resolve: (frames) => { const st = frames[frames.length - 1].state as PaintS; return st.anna[1]?.n === st.bruno[1]?.n ? 'yes' : 'no'; },
    why: bi('Анна смешала смесь Евы со своим секретом, а Бруно — со своим, и общих красок у них нет: у каждого общее число с Евой.', 'Anna mixed Eva’s mixture with her secret, and Bruno with his, so they share no paints: each has a number shared with Eva.'),
  }],
  cards: {
    anna: { title: bi('Анна', 'Anna'), what: bi('У Анны и у Бруно по своей секретной краске, которую никто не видит, и по смеси, которую можно показывать.', 'Anna and Bruno each have a secret paint nobody sees and a mixture that may be shown.'), who: bi('Ручка «Какие секретные числа выбрали Анна и Бруно».', 'The knob “Which secret numbers Anna and Bruno chose”.'), whoLabel: bi('Что меняет', 'What changes it') },
    bruno: { title: bi('Бруно', 'Bruno'), what: bi('Секретная краска Бруно и смесь, которую он показывает. Бруно делает то же, что Анна, со своим секретом.', 'Bruno’s secret paint and the mixture he shows. Bruno does the same as Anna with his own secret.'), who: bi('Ручка «Какие секретные числа выбрали Анна и Бруно».', 'The knob “Which secret numbers Anna and Bruno chose”.'), whoLabel: bi('Что меняет', 'What changes it') },
    square: { title: bi('Площадь', 'The square'), what: bi('Всё, что лежит на площади, видят все, включая Еву.', 'Everything on the square is seen by everyone, Eva included.'), who: bi('Поломка «Ева подменяет смеси».', 'The break “Eva swaps the mixtures”.'), whoLabel: bi('Что меняет', 'What changes it') },
    eva: { title: bi('Ева', 'Eva'), what: bi('Ева знает всё, что прошло через площадь. Чтобы узнать общее число, ей нужен один из секретов.', 'Eva knows everything that passed across the square. To learn the shared number she needs one of the secrets.'), who: bi('Поломка «Ева подменяет смеси».', 'The break “Eva swaps the mixtures”.'), whoLabel: bi('Что меняет', 'What changes it') },
  },
  size: (narrow) => { const l = LY(narrow); return { w: l.W, h: l.H }; },
  run: paintRun,
  draw(g, f, v) {
    const s = f.state;
    const l = LY(v.narrow);
    const person = (id: 'anna' | 'bruno', name: Bi, at: number[], paints: Paint[]) => {
      const parts: SVGElement[] = [rect(at[0], at[1], l.bw, l.bh, 'box pale', 8), text(at[0] + 10, at[1] + 20, t(name), 'dx-big')];
      paints.forEach((p, i) => parts.push(...blob(at[0] + 10, at[1] + 36 + i * 40, p, l.bw - 10)));
      return el(id, paintScene, '', ...parts);
    };
    g.append(person('anna', bi('Анна', 'Anna'), l.anna, s.anna));
    g.append(person('bruno', bi('Бруно', 'Bruno'), l.bruno, s.bruno));
    const sq: SVGElement[] = [rect(l.square[0], l.square[1], l.sw, v.narrow ? 160 : 180, 'box-proc', 8), text(l.square[0] + 10, l.square[1] + 20, t(bi('Площадь: это видят все', 'The square: everyone sees this')), 'dx-big')];
    s.square.forEach((p, i) => sq.push(...blob(l.square[0] + 10, l.square[1] + 36 + i * 40, p, l.sw - 10)));
    g.append(el('square', paintScene, '', ...sq));
    const ev: SVGElement[] = [rect(l.eva[0], l.eva[1], l.sw, v.narrow ? 150 : 140, s.mitm ? 'box-warn' : 'box pale', 8), text(l.eva[0] + 10, l.eva[1] + 20, t(bi(s.mitm ? 'Ева посреди площади' : 'Ева слушает', s.mitm ? 'Eva in the middle of the square' : 'Eva listens')), 'dx-big')];
    s.eva.forEach((p, i) => ev.push(...blob(l.eva[0] + 10 + (i % 2) * (l.sw / 2), l.eva[1] + 36 + Math.floor(i / 2) * 40, p, l.sw / 2 - 10)));
    g.append(el('eva', paintScene, '', ...ev));
    if (!v.narrow) {
      g.append(line([l.anna[0] + l.bw, l.anna[1] + l.bh / 2], [l.square[0], l.square[1] + 90], 'wire'));
      g.append(line([l.square[0] + l.sw, l.square[1] + 90], [l.bruno[0], l.bruno[1] + l.bh / 2], 'wire'));
    }
  },
  delta: (_a, _next, c) => {
    if (c.kind === 'param') return bi('Анна и Бруно выбрали другие секретные числа, и обмен начинается заново.', 'Anna and Bruno chose other secret numbers, and the exchange starts again.');
    if (c.kind === 'break') return c.on ? bi('Ева встала посреди площади и подменяет смеси.', 'Eva has stepped into the middle of the square and swaps the mixtures.') : bi('Ева снова только слушает.', 'Eva only listens again.');
    return null;
  },
  jump: (c) => (c.kind === 'param' || c.kind === 'break' ? 0 : undefined),
  done: bi('Выберите другие секретные числа и убедитесь, что общее число снова совпало. Потом включите поломку и посмотрите, что сделает Ева, если будет не только слушать, но и подменять смеси.', 'Choose other secret numbers and make sure the shared number matches again. Then turn the break on and see what Eva does if she not only listens but also swaps the mixtures.'),
};
