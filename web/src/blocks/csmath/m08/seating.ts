// csmath.m08.seating — «Рассадка и комитет» (lesson 8.2). k chairs and n
// people: the model seats them chair by chair, lays out every seating as a
// card, and the switch «нам не важен порядок» glues the seatings of one
// committee into a stack of k! cards, so the number of committees is the
// number of seatings divided by k!. The break glues by k instead of k!, and
// one committee lands in several stacks.

import { bi, fmt, lang, pluralRu, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { arrangements, binom, fact, orderings } from './logic';
import '../csmath.css';
import './m08.css';

const NAMES_RU = ['А', 'Б', 'В', 'Г', 'Д', 'Е'];
const NAMES_EN = ['A', 'B', 'C', 'D', 'E', 'F'];

export interface SeatState {
  n: number;
  k: number;
  /** Chairs filled so far (people indices). */
  seated: number[];
  /** All seatings shown as cards. */
  cards: boolean;
  /** Cards glued into committees. */
  stacks: boolean;
  byK: boolean;
  seatings: number;
  committees: number;
}

export function seatParams(p: Params): { n: number; k: number; unordered: boolean } {
  const n = Math.max(2, Math.min(6, Math.round(Number(p.n ?? 4))));
  const k = Math.max(1, Math.min(n, 4, Math.round(Number(p.k ?? 2))));
  return { n, k, unordered: !!p.unordered };
}

export function seatRun(p: Params, broken: Set<string>): Frame<SeatState>[] {
  const { n, k, unordered } = seatParams(p);
  const byK = unordered && broken.has('byk');
  const seatings = arrangements(n, k);
  const committees = byK ? seatings / k : binom(n, k);
  const st = (seated: number[], cards = false, stacks = false): SeatState => ({ n, k, seated, cards, stacks, byK, seatings, committees });
  const frames: Frame<SeatState>[] = [{
    id: 'chairs',
    caption: fmt(bi('Кресел {k}, людей {n}. Кресла пронумерованы, поэтому важно, кто на каком сидит.', 'There are {k} chairs and {n} people. The chairs are numbered, so it matters who sits on which.'), { k: String(k), n: String(n) }),
    focus: 'chairs',
    state: st([]),
  }];
  let prod = 1;
  for (let i = 0; i < k; i++) {
    prod *= n - i;
    frames.push({
      id: `chair-${i + 1}`,
      caption: i === 0
        ? fmt(bi('На кресло 1 можно посадить любого из {n} человек.', 'Any of the {n} people can sit on chair 1.'), { n: String(n) })
        : fmt(bi('На кресло {c} — любого из {m} оставшихся, кого бы ни выбрали раньше. Вариантов уже {f} = {p}.', 'Any of the {m} remaining people can sit on chair {c}, whoever was chosen before. That is already {f} = {p} options.'), { c: String(i + 1), m: String(n - i), f: Array.from({ length: i + 1 }, (_, j) => n - j).join('·'), p: String(prod) }),
      focus: 'chairs',
      state: st(Array.from({ length: i + 1 }, (_, j) => j)),
    });
  }
  frames.push({
    id: 'cards',
    caption: fmt(bi('Каждая рассадка — карточка. Их {s}: по правилу произведения {f}.', 'Every seating is a card. There are {s} of them: by the product rule, {f}.'), { s: String(seatings), f: Array.from({ length: k }, (_, j) => n - j).join('·') }),
    focus: 'cards',
    state: st(Array.from({ length: k }, (_, j) => j), true),
  });
  if (unordered)
    frames.push({
      id: 'stacks',
      caption: byK
        ? fmt(bi('Карточки склеены по {k}, а не по {kf}. Стопок вышло {c}, но один и тот же комитет лежит в нескольких стопках: при k = {k} число порядков равно {k}! = {kf}, а не {k}.', 'The cards are glued in groups of {k}, not {kf}. There are {c} stacks, but the same committee lies in several stacks: {k} people have {kf} orders, not {k}.'), { k: String(k), kf: String(fact(k)), c: String(committees) })
        : fmt(bi('Порядок больше не важен: рассадки одного комитета склеены в стопку. При k = {k} число порядков равно {k}! = {kf}, поэтому в каждой стопке лежит {kf} {cards}, и комитетов {s} / {kf} = {c}.', 'Order no longer matters: the seatings of one committee are glued into a stack. {k} people have {kf} orders, so every stack holds {kf} cards, and there are {s} / {kf} = {c} committees.'), { k: String(k), kf: String(fact(k)), s: String(seatings), c: String(committees), cards: pluralRu(fact(k), ['карточка', 'карточки', 'карточек']) }),
      focus: 'cards',
      state: st(Array.from({ length: k }, (_, j) => j), true, true),
    });
  return frames;
}

export const seatScene: Scene<SeatState> = {
  id: 'csmath.m08.seating',
  title: bi('Рассадка и комитет', 'Seating and committee'),
  summary: bi(
    'Сверху кресла с номерами, правее или ниже — люди. Модель рассаживает людей по креслам и выкладывает каждую рассадку карточкой. Когда порядок не важен, карточки одного комитета складываются в стопку.',
    'At the top are numbered chairs, with the people next to or below them. The model seats people chair by chair and lays out every seating as a card. When the order does not matter, the cards of one committee go into one stack.',
  ),
  legend: [
    { cls: 'sw-warn', text: bi('кресло, которое заполняется сейчас', 'the chair being filled now') },
    { cls: 'sw-ok', text: bi('стопка: один комитет', 'a stack: one committee') },
    { cls: 'sw-err', text: bi('комитет, который попал во вторую стопку (при поломке)', 'a committee that landed in a second stack (with the break)') },
  ],
  knobs: [
    { id: 'n', label: bi('Людей n', 'People n'), kind: 'range', default: 4, min: 2, max: 6, step: 1 },
    { id: 'k', label: bi('Кресел k', 'Chairs k'), kind: 'range', default: 2, min: 1, max: 4, step: 1 },
    { id: 'unordered', label: bi('Нам не важен порядок: выбираем комитет, а не рассадку', 'Order does not matter: we choose a committee, not a seating'), kind: 'toggle', default: false },
  ],
  breaks: [{ id: 'byk', label: bi('Склеивать карточки по k штук, а не по числу порядков k человек', 'Glue the cards in groups of k, not by the number of orders of k people'), when: (p) => !!p.unordered }],
  breakTitle: bi('Сломайте деление', 'Break the division'),
  asks: [
    {
      id: 'stacks',
      prompt: bi('Четыре человека и два кресла дают 12 рассадок. Если порядок не важен, рассадки одного комитета склеятся в стопку. Сколько получится стопок?', 'Four people and two chairs give 12 seatings. If the order does not matter, the seatings of one committee are glued into a stack. How many stacks will there be?'),
      options: [{ id: '6', text: bi('6', '6') }, { id: '12', text: bi('12', '12') }, { id: '4', text: bi('4', '4') }],
      trigger: (c, p) => c.kind === 'param' && c.id === 'unordered' && c.value === true && seatParams(p).n === 4 && seatParams(p).k === 2,
      resolve: (f) => String(f[f.length - 1].state.committees),
      why: bi('Рассадки «А, Б» и «Б, А» — один и тот же комитет. Каждый комитет из двух человек встречается среди рассадок дважды, поэтому стопок 12 / 2 = 6.', 'The seatings “A, B” and “B, A” are the same committee. Every committee of two appears among the seatings twice, so there are 12 / 2 = 6 stacks.'),
    },
  ],
  cards: {
    chairs: { title: bi('Кресла', 'The chairs'), what: bi('Пронумерованные места: на каждом ровно один человек, и важно, кто где сидит.', 'Numbered places: exactly one person on each, and it matters who sits where.'), who: bi('Ручки «Людей n» и «Кресел k».', 'The People n and Chairs k knobs.'), whoLabel: bi('Что управляет', 'What controls it') },
    cards: { title: bi('Карточки и стопки', 'Cards and stacks'), what: bi('Карточка — одна рассадка. Стопка — все рассадки одного комитета; в ней столько карточек, сколько порядков у k человек.', 'A card is one seating. A stack is all seatings of one committee; it holds as many cards as k people have orders.'), who: bi('Переключатель «Нам не важен порядок».', 'The Order does not matter switch.'), whoLabel: bi('Что управляет', 'What controls it') },
  },
  firstTouch: 'knob-unordered',
  autoplay: true,
  size: (nw) => (nw ? { w: 380, h: 470 } : { w: 760, h: 400 }),
  run: seatRun,
  draw(g, f, v) {
    const s = f.state, nw = v.narrow;
    const H = nw ? 470 : 400;
    const names = lang() === 'ru' ? NAMES_RU : NAMES_EN;
    const chairs = el('chairs', seatScene, f.focus === 'chairs' ? 'dx-focus' : '');
    const cw = 44;
    for (let i = 0; i < s.k; i++) {
      const x = 16 + i * (cw + 10);
      const filled = i < s.seated.length;
      chairs.append(rect(x, 16, cw, 34, filled && i === s.seated.length - 1 && !s.cards ? 'box box-warn' : 'cm-sq-a', 6));
      chairs.append(text(x + cw / 2, 12, String(i + 1), 'dx-small dx-muted', 0, 'middle'));
      if (filled) chairs.append(text(x + cw / 2, 39, names[s.seated[i]], 'dx-big', 0, 'middle'));
    }
    const px = nw ? 16 : 16 + s.k * (cw + 10) + 30;
    const py = nw ? 66 : 22;
    for (let j = 0; j < s.n; j++) {
      const used = s.seated.includes(j) && !s.cards;
      chairs.append(rect(px + j * 30, py, 24, 24, used ? 'box box-zombie' : 'box box-proc', 12));
      chairs.append(text(px + j * 30 + 12, py + 17, names[j], 'dx-small', 0, 'middle'));
    }
    g.append(chairs);
    if (!s.cards) return;
    const cardsG = el('cards', seatScene, f.focus === 'cards' ? 'dx-focus' : '');
    const y0 = nw ? 106 : 70;
    const W = nw ? 360 : 740;
    const cardW = s.k * 11 + 10, cardH = 18;
    const label = (o: number[]) => o.map((i) => names[i]).join('');
    const all = orderings(s.n, s.k);
    if (!s.stacks) {
      const cols = Math.max(1, Math.floor((W - 16) / (cardW + 4)));
      const cap = cols * Math.floor((H - y0 - 34) / (cardH + 4));
      all.slice(0, cap).forEach((o, i) => {
        const x = 16 + (i % cols) * (cardW + 4), y = y0 + Math.floor(i / cols) * (cardH + 4);
        cardsG.append(rect(x, y, cardW, cardH, 'cm-sq-a', 3), text(x + cardW / 2, y + 13, label(o), 'dx-small dx-mono', 0, 'middle'));
      });
      if (all.length > cap) cardsG.append(text(16, H - 14, t(fmt(bi('и ещё карточек: {m}', 'and {m} more cards'), { m: String(all.length - cap) })), 'dx-small dx-muted'));
    } else {
      // A stack per committee: its cards lie slightly shifted on top of each other.
      const groups = new Map<string, number[][]>();
      all.forEach((o, i) => {
        const committee = [...o].sort().join('');
        const key = s.byK ? `${committee}|${Math.floor(i / s.k)}` : committee;
        groups.set(key, [...(groups.get(key) ?? []), o]);
      });
      const stackW = cardW + 14, stackH = cardH + 14;
      const cols = Math.max(1, Math.floor((W - 16) / (stackW + 6)));
      const rows = Math.floor((H - y0 - 40) / (stackH + 6));
      const seen = new Map<string, number>();
      const list = [...groups.entries()];
      list.slice(0, cols * rows).forEach(([key, os], i) => {
        const x = 16 + (i % cols) * (stackW + 6), y = y0 + Math.floor(i / cols) * (stackH + 6);
        const committee = key.split('|')[0];
        seen.set(committee, (seen.get(committee) ?? 0) + 1);
        const dup = s.byK && (seen.get(committee) ?? 0) > 1;
        for (let d = Math.min(os.length, 4) - 1; d >= 0; d--) cardsG.append(rect(x + d * 2, y + d * 2, cardW, cardH, dup ? 'box box-err' : 'box box-ok', 3));
        cardsG.append(text(x + cardW / 2, y + 13, label([...os[0]].sort()), 'dx-small dx-mono', 0, 'middle'));
        cardsG.append(text(x + cardW + 9, y + cardH + 10, `×${os.length}`, 'dx-small dx-muted'));
      });
      if (list.length > cols * rows) cardsG.append(text(16, H - 34, t(fmt(bi('и ещё стопок: {m}', 'and {m} more stacks'), { m: String(list.length - cols * rows) })), 'dx-small dx-muted'));
      cardsG.append(text(16, H - 12, t(fmt(bi('стопок: {c} = {s} / {d}', 'stacks: {c} = {s} / {d}'), { c: String(s.committees), s: String(s.seatings), d: String(s.byK ? s.k : fact(s.k)) })), s.byK ? 'dx-big dx-errt' : 'dx-big'));
    }
    g.append(cardsG);
  },
  delta(_p, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s || c.kind !== 'param') return null;
    return fmt(bi('Теперь людей {n}, кресел {k}: рассадок {a}, комитетов {c}.', 'Now {n} people and {k} chairs: {a} seatings, {c} committees.'), { n: String(s.n), k: String(s.k), a: String(s.seatings), c: String(binom(s.n, s.k)) });
  },
  done: bi('Поставьте 5 человек и 3 кресла: рассадок 60, а комитетов 10, по 6 карточек в стопке. Включите поломку и посмотрите, почему делить нужно на 6, а не на 3.', 'Set 5 people and 3 chairs: 60 seatings and 10 committees, 6 cards in a stack. Turn the break on and see why the division must be by 6, not by 3.'),
};
