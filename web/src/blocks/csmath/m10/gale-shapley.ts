// csmath.m10.gale-shapley — «Распределение выпускников по больницам»
// (lesson 10.6). Four graduates A–D and four hospitals 1–4, each with a
// list of preferences. In every round each graduate without a place sends
// an envelope to the best hospital that has not refused him yet; a hospital
// keeps the best offer it has seen and refuses the rest. When nobody is
// left without a place the matching is stable: no graduate and hospital
// prefer each other to what they got. The knob lets the hospitals propose
// instead; the action «Предложить улучшение» swaps the hospitals of two
// graduates, and the model looks for a blocking pair. The break makes a
// hospital keep the first offer forever.

import { bi, pluralRu, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, envelope, line, mover, text, type Frame, type Params, type Pt, type Scene } from '../../deep/explainers/kit';
import { blockingPairs, galeShapley } from './logic';
import '../csmath.css';
import './m10.css';

/** Graduate i's hospitals from best to worst (0-based). */
export const GRAD_PREFS = [[2, 0, 3, 1], [1, 3, 2, 0], [3, 2, 0, 1], [3, 1, 0, 2]];
/** Hospital j's graduates from best to worst. */
export const HOSP_PREFS = [[3, 0, 2, 1], [1, 3, 0, 2], [1, 3, 2, 0], [0, 3, 2, 1]];

const G = (i: number) => 'ABCD'[i];
const Hn = (j: number) => String(j + 1);

export interface GsState {
  /** Hospital of each graduate as held so far (−1: none). */
  match: number[];
  /** Offers of this round as [graduate, hospital]. */
  offers: [number, number][];
  rejected: [number, number][];
  blocking: [number, number][];
  /** The two graduates whose hospitals were swapped. */
  swapped: [number, number] | null;
  hospitals: boolean;
  stage: 'prefs' | 'round' | 'end' | 'swap';
}

export interface GsOutcome { match: number[]; rounds: { offers: [number, number][]; held: number[]; rejected: [number, number][] }[] }

/** Run the algorithm with the chosen side proposing; offers and matches are always written as [graduate, hospital]. */
export function gsOutcome(p: Params, first: boolean): GsOutcome {
  if (p.who !== 'hospitals') {
    const r = galeShapley(GRAD_PREFS, HOSP_PREFS, first);
    return { match: r.match, rounds: r.rounds.map((x) => { const m = Array(4).fill(-1); x.held.forEach((i, j) => { if (i !== null) m[i] = j; }); return { offers: x.offers, held: m, rejected: x.rejected }; }) };
  }
  const r = galeShapley(HOSP_PREFS, GRAD_PREFS, first);
  const flip = (xs: [number, number][]) => xs.map(([a, b]) => [b, a] as [number, number]);
  const match = Array(4).fill(-1);
  r.match.forEach((i, j) => { if (i >= 0) match[i] = j; });
  return { match, rounds: r.rounds.map((x) => { const m = Array(4).fill(-1); x.held.forEach((j, i) => { if (j !== null) m[i] = j; }); return { offers: flip(x.offers), held: m, rejected: flip(x.rejected) }; }) };
}

export function gsRun(p: Params, broken: Set<string>): Frame<GsState>[] {
  const hospitals = p.who === 'hospitals';
  const first = broken.has('first');
  const out = gsOutcome(p, first);
  const base = (stage: GsState['stage'], match: number[], offers: [number, number][] = [], rejected: [number, number][] = []): GsState => ({ match, offers, rejected, blocking: [], swapped: null, hospitals, stage });
  const frames: Frame<GsState>[] = [{
    id: 'prefs',
    caption: hospitals
      ? bi('Те же списки, но теперь предложения рассылают больницы, а выпускники держат лучшее и отказывают остальным.', 'The same lists, but now the hospitals send the offers, and the graduates keep the best one and refuse the rest.')
      : bi('Слева четыре выпускника, справа четыре больницы. Рядом с каждым — его список: кого он хочет сильнее всего, кого потом. Выпускники рассылают предложения, больницы отвечают.', 'Four graduates on the left, four hospitals on the right. Next to each is its list: whom it wants most, whom next. The graduates send offers, the hospitals answer.'),
    focus: 'lists',
    state: base('prefs', [-1, -1, -1, -1]),
  }];
  out.rounds.forEach((r, k) => {
    const who = r.offers.map(([i, j]) => (hospitals ? `${Hn(j)} → ${G(i)}` : `${G(i)} → ${Hn(j)}`)).join(', ');
    const n = r.rejected.length;
    frames.push({
      id: `r${k + 1}`,
      caption: bi(
        `Раунд ${k + 1}: предложения ${who}. ${hospitals ? 'Каждый выпускник держит' : 'Каждая больница держит'} лучшее из своих предложений${n ? `, отказов ${n}` : ', и отказов нет'}${first ? ' (сломанное правило: кто первым пришёл, того и держат)' : ''}.`,
        `Round ${k + 1}: offers ${who}. ${hospitals ? 'Each graduate keeps' : 'Each hospital keeps'} the best of its offers${n ? `, with ${n} ${n === 1 ? 'refusal' : 'refusals'}` : ', and nobody is refused'}${first ? ' (the broken rule: first come, kept for good)' : ''}.`,
      ),
      focus: 'pairs',
      state: base('round', r.held, r.offers, r.rejected),
    });
  });
  const block = blockingPairs(GRAD_PREFS, HOSP_PREFS, out.match);
  frames.push({
    id: 'end',
    ...(block.length ? { stop: { tool: t(bi('проверка устойчивости', 'the stability check')), note: bi('Найдена блокирующая пара.', 'A blocking pair is found.') } } : {}),
    caption: block.length
      ? bi(`Все распределены, но выпускник ${G(block[0][0])} и больница ${Hn(block[0][1])} предпочитают друг друга тем, кого получили: это блокирующая пара, и такое распределение неустойчиво.`, `Everyone is placed, but graduate ${G(block[0][0])} and hospital ${Hn(block[0][1])} prefer each other to what they got: a blocking pair, so the matching is unstable.`)
      : bi(`Все распределены: ${out.match.map((j, i) => `${G(i)}–${Hn(j)}`).join(', ')}. Блокирующих пар нет: ни один выпускник и ни одна больница не предпочитают друг друга тем, кого получили.`, `Everyone is placed: ${out.match.map((j, i) => `${G(i)}–${Hn(j)}`).join(', ')}. There is no blocking pair: no graduate and hospital prefer each other to what they got.`),
    focus: 'pairs',
    state: { ...base('end', out.match), blocking: block },
  });
  const swaps = Number(p.sw ?? 0);
  if (swaps > 0) {
    const a = (swaps - 1) % 4, b = swaps % 4;
    const m = [...out.match];
    [m[a], m[b]] = [m[b], m[a]];
    const bl = blockingPairs(GRAD_PREFS, HOSP_PREFS, m);
    const other = gsOutcome({ ...p, who: hospitals ? 'grads' : 'hospitals' }, false).match;
    const same = !first && other.every((j, i) => j === m[i]);
    frames.push({
      id: `swap${swaps}`,
      caption: bl.length
        ? bi(`Вы поменяли больницы выпускников ${G(a)} и ${G(b)}. Модель нашла ${bl.length} ${pluralRu(bl.length, ['блокирующую пару', 'блокирующие пары', 'блокирующих пар'])}, например ${G(bl[0][0])} и ${Hn(bl[0][1])}: они предпочитают друг друга новым партнёрам и договорятся в обход распределения.`, `You swapped the hospitals of graduates ${G(a)} and ${G(b)}. The model found ${bl.length} blocking ${bl.length === 1 ? 'pair' : 'pairs'}, for instance ${G(bl[0][0])} and ${Hn(bl[0][1])}: they prefer each other to their new partners and will make a deal outside the matching.`)
        : bi(`Вы поменяли больницы выпускников ${G(a)} и ${G(b)}, и блокирующих пар нет: это тоже устойчивое распределение${same ? (hospitals ? '. Оно совпадает с тем, которое получается, когда предлагают выпускники, и для выпускников оно лучше' : '. Оно совпадает с тем, которое получается, когда предлагают больницы, и для выпускников оно хуже') : ''}.`, `You swapped the hospitals of graduates ${G(a)} and ${G(b)}, and there is no blocking pair: this is a stable matching too${same ? (hospitals ? '. It is the one obtained when the graduates propose, and it is better for the graduates' : '. It is the one obtained when the hospitals propose, and it is worse for the graduates') : ''}.`),
      focus: 'pairs',
      state: { ...base('swap', m), blocking: bl, swapped: [a, b] },
    });
  }
  return frames;
}

const GX = 170, HX = 470;
const gy = (i: number) => 80 + i * 95;
/** On a phone the columns move closer and the lists lose their spaces, so the text keeps its size (round of 01.01.2027). */
const NGX = 96, NHX = 264;
const ngy = (i: number) => 70 + i * 96;

export const gsScene: Scene<GsState> = {
  id: 'csmath.m10.gale-shapley',
  title: bi('Распределение выпускников по больницам', 'Matching graduates to hospitals'),
  summary: bi(
    'Четыре выпускника и четыре больницы со списками предпочтений. Конверты — предложения; зелёная линия — предложение, которое держат; красная пунктирная — блокирующая пара.',
    'Four graduates and four hospitals with preference lists. Envelopes are offers; a green line is an offer being kept; a red dashed line is a blocking pair.',
  ),
  legend: [
    { cls: 'sw-ok', text: bi('предложение, которое держат', 'an offer being kept') },
    { cls: 'sw-err', text: bi('блокирующая пара', 'a blocking pair') },
  ],
  knobs: [
    { id: 'who', label: bi('Кто рассылает предложения', 'Who sends the offers'), kind: 'choice', default: 'grads', options: [{ id: 'grads', label: bi('выпускники', 'graduates') }, { id: 'hospitals', label: bi('больницы', 'hospitals') }] },
    { id: 'sw', label: bi('Замены', 'Swaps'), kind: 'range', default: 0, hidden: true },
  ],
  actions: [{ id: 'improve', label: bi('Предложить улучшение: поменять больницы у двух выпускников', 'Suggest an improvement: swap the hospitals of two graduates'), apply: (p) => ({ ...p, sw: Number(p.sw ?? 0) + 1 }) }],
  breaks: [{ id: 'first', label: bi('Тот, кто получает предложения, навсегда держит первое пришедшее', 'Whoever receives offers keeps the first one forever') }],
  breakTitle: bi('Сломайте правило ответа', 'Break the answering rule'),
  asks: [
    {
      id: 'improve',
      prompt: bi('Вы уже предлагали улучшение и видели, как модель ищет блокирующую пару. Вы меняете больницы у следующих двух выпускников. Найдёт ли модель блокирующую пару?', 'You have already suggested an improvement and seen the model look for a blocking pair. You swap the hospitals of the next two graduates. Will the model find a blocking pair?'),
      options: [
        { id: 'yes', text: bi('Да, найдёт', 'Yes, it will') },
        { id: 'no', text: bi('Нет, новое распределение тоже устойчиво', 'No, the new matching is stable too') },
      ],
      trigger: (c, p) => c.kind === 'action' && c.id === 'improve' && Number(p.sw) >= 2,
      resolve: (f) => (f[f.length - 1].state.blocking.length ? 'yes' : 'no'),
      why: bi('Устойчивых распределений может быть несколько, но их мало. Если выпускник получил больницу хуже прежней, а его прежняя больница — выпускника хуже прежнего, эти двое образуют блокирующую пару. Из четырёх замен соседних выпускников здесь устойчива только одна.', 'There may be several stable matchings, but few of them. If a graduate got a worse hospital and his former hospital got a worse graduate, those two form a blocking pair. Of the four swaps of neighbouring graduates only one is stable here.'),
    },
  ],
  cards: {
    lists: { title: bi('Списки предпочтений', 'Preference lists'), what: bi('Каждый выпускник упорядочил больницы, каждая больница — выпускников. Слева от знака > тот, кого хотят сильнее.', 'Each graduate ordered the hospitals and each hospital the graduates. The one left of the sign > is wanted more.'), who: bi('Списки заданы заранее.', 'The lists are fixed in advance.'), whoLabel: bi('Кто задаёт', 'Who sets them') },
    pairs: { title: bi('Пары', 'Pairs'), what: bi('Распределение устойчиво, если нет блокирующей пары: выпускника и больницы, которые предпочитают друг друга тем, кого получили.', 'A matching is stable if there is no blocking pair: a graduate and a hospital who prefer each other to what they got.'), who: bi('Алгоритм Гейла — Шепли и кнопка улучшения.', 'The Gale–Shapley algorithm and the improvement button.'), whoLabel: bi('Что управляет', 'What controls it') },
  },
  autoplay: true,
  firstTouch: 'act-improve',
  firstTouchLabel: bi('Попробуйте улучшить', 'Try to improve'),
  size: (n) => (n ? { w: 360, h: 400 } : { w: 640, h: 440 }),
  run: gsRun,
  draw(g, f, v) {
    const s = f.state;
    const gx = v.narrow ? NGX : GX, hx = v.narrow ? NHX : HX, y = v.narrow ? ngy : gy;
    const sep = v.narrow ? '>' : ' > ';
    const P = (i: number): Pt => [gx, y(i)];
    const Q = (j: number): Pt => [hx, y(j)];
    const pairs = el('pairs', gsScene, f.focus === 'pairs' ? 'dx-focus' : '');
    s.match.forEach((j, i) => { if (j >= 0) pairs.append(line(P(i), Q(j), s.swapped && s.swapped.includes(i) ? 'm10-e m10-e-hot' : 'm10-e m10-e-ok')); });
    for (const [i, j] of s.blocking) pairs.append(line(P(i), Q(j), 'm10-e m10-e-err'));
    s.offers.forEach(([i, j]) => {
      const from = s.hospitals ? Q(j) : P(i), to = s.hospitals ? P(i) : Q(j);
      const at: Pt = [to[0] + (s.hospitals ? 46 : -46), to[1] - 22];
      const refused = s.rejected.some(([a, b]) => a === i && b === j);
      pairs.append(mover(from, at, v, envelope([s.hospitals ? Hn(j) : G(i)], refused ? 'm10-env-no' : '', 34)));
    });
    for (let k = 0; k < 4; k++) {
      pairs.append(text(gx, y(k) + 5, G(k), 'dx-big', 0, 'middle'));
      pairs.append(text(hx, y(k) + 5, Hn(k), 'dx-big', 0, 'middle'));
    }
    g.append(pairs);
    const lists = el('lists', gsScene, f.focus === 'lists' ? 'dx-focus' : '');
    for (let k = 0; k < 4; k++) {
      lists.append(text(gx - 18, y(k) + 5, GRAD_PREFS[k].map(Hn).join(sep), 'dx-small dx-mono m10-pref', 0, 'end'));
      lists.append(text(hx + 18, y(k) + 5, HOSP_PREFS[k].map(G).join(sep), 'dx-small dx-mono m10-pref', 0, 'start'));
    }
    lists.append(text(gx, 24, t(bi('выпускники', 'graduates')), 'dx-small dx-muted', 0, 'middle'));
    lists.append(text(hx, 24, t(bi('больницы', 'hospitals')), 'dx-small dx-muted', 0, 'middle'));
    g.append(lists);
  },
  delta(_prev, next, c) {
    if (c.kind !== 'param') return null;
    const s = next[next.length - 1].state;
    return bi(`Итог: ${s.match.map((j, i) => `${G(i)}–${Hn(j)}`).join(', ')}.`, `Result: ${s.match.map((j, i) => `${G(i)}–${Hn(j)}`).join(', ')}.`);
  },
  done: bi('Сравните, кого получает каждый выпускник, когда предлагают выпускники и когда предлагают больницы: ни одному выпускнику второй вариант не лучше.', 'Compare whom each graduate gets when the graduates propose and when the hospitals propose: the second is better for no graduate.'),
};
