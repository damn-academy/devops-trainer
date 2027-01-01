// csmath.m03.hotel — «Гостиница Гильберта» (lesson 3.4). A corridor of an
// endless row of rooms, the first 30 visible, every room taken. One guest
// arrives, or a bus with a numbered seat for every natural number, or an
// endless column of such buses. The learner picks the rule of moving: n → n + 1,
// n → 2n, or the walk along the diagonals of the table «bus × seat». The model
// moves the guests and checks that everyone has a room and no room has two.

import { bi, fmt, t, type Bi } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { arrow } from './draw';
import { checkHotel, diagRoom, roomOf, type Arrival, type Guest, type HotelCheck, type Rule } from './logic';

export const ROOMS = 30;

export interface HS {
  arrival: Arrival;
  rule: Rule;
  /** 0 full hotel, 1 the newcomers wait, 2 old guests moved, 3 newcomers placed, 4 the check. */
  phase: number;
  check: HotelCheck;
}

const guestName = (g: Guest): Bi =>
  g.bus === 0 ? fmt(bi('гость из комнаты {s}', 'the guest from room {s}'), { s: g.seat }) : fmt(bi('пассажир {s} автобуса {b}', 'passenger {s} of bus {b}'), { s: g.seat, b: g.bus });

const RULE_TEXT: Record<Rule, Bi> = {
  shift: bi('каждый гость переходит из комнаты n в комнату n + 1', 'every guest moves from room n to room n + 1'),
  double: bi('каждый гость переходит из комнаты n в комнату 2n, а новые гости занимают освободившиеся нечётные комнаты', 'every guest moves from room n to room 2n, and the newcomers take the odd rooms that are freed'),
  diag: bi('все гости, старые и новые, записываются в таблицу «автобус × место» (старые жильцы — автобус 0), и таблица обходится по диагоналям: каждый получает номер своей клетки в этом обходе', 'all guests, old and new, are written into the table “bus × seat” (the old residents are bus 0), and the table is walked along its diagonals: each guest gets the number of their cell in this walk'),
};

const ARRIVAL_TEXT: Record<Arrival, Bi> = {
  one: bi('приехал один новый гость', 'one new guest has arrived'),
  bus: bi('приехал автобус, в котором занято место с каждым номером 1, 2, 3 и так далее без конца', 'a bus has arrived with a taken seat for every number 1, 2, 3 and so on without end'),
  buses: bi('приехала бесконечная колонна автобусов с номерами 1, 2, 3 и так далее, и в каждом автобусе занято место с каждым номером', 'an endless column of buses has arrived, numbered 1, 2, 3 and so on, with a taken seat for every number in each bus'),
};

export function hotelRun(p: Params): Frame<HS>[] {
  const arrival = String(p.arrival ?? 'one') as Arrival;
  const rule = String(p.rule ?? 'shift') as Rule;
  const check = checkHotel(arrival, rule, ROOMS);
  const base: HS = { arrival, rule, phase: 0, check };
  const frames: Frame<HS>[] = [
    { id: 'full', caption: bi('В гостинице бесконечно много комнат с номерами 1, 2, 3 и так далее, и в каждой живёт гость. На схеме видны первые 30 комнат, а коридор продолжается вправо без конца. Свободной комнаты нет ни одной.', 'The hotel has infinitely many rooms numbered 1, 2, 3 and so on, and a guest lives in each. The diagram shows the first 30 rooms, and the corridor goes on to the right without end. There is not a single free room.'), focus: 'corridor', state: base },
    { id: 'arrive', caption: fmt(bi('К гостинице {a}. Портье не может выгнать никого из жильцов, но может попросить всех переехать по одному правилу, одновременно и за конечное время для каждого.', 'At the hotel, {a}. The porter cannot turn anyone out, but can ask everyone to move by one rule, all at once and in finite time for each.'), { a: t(ARRIVAL_TEXT[arrival]) }), focus: 'newcomers', state: { ...base, phase: 1 } },
    { id: 'move-old', caption: fmt(bi('Портье объявляет правило: {r}. Старые жильцы переезжают; стрелки показывают переезд из первых комнат.', 'The porter announces the rule: {r}. The old residents move; the arrows show the moves from the first rooms.'), { r: t(RULE_TEXT[rule]) }), focus: 'corridor', state: { ...base, phase: 2 } },
    {
      id: 'place-new',
      caption: check.homeless
        ? fmt(bi('Новые гости занимают освободившиеся комнаты, но мест хватает не всем: {g} комнаты не получает, потому что правило для него никакой комнаты не называет.', 'The newcomers take the rooms that were freed, but not everyone gets one: {g} gets no room, because the rule names no room for them.'), { g: t(guestName(check.homeless)) })
        : bi('Новые гости занимают освободившиеся комнаты. Зелёные комнаты достались новым гостям, а синие остались старым жильцам.', 'The newcomers take the rooms that were freed. The green rooms went to the newcomers, the blue ones to the old residents.'),
      focus: 'newcomers',
      state: { ...base, phase: 3 },
    },
  ];
  if (check.homeless)
    frames.push({
      id: 'verdict',
      caption: fmt(bi('Правило не сработало: {g} остался без комнаты. Сдвиг на одну комнату освобождает одну комнату, а удвоение освобождает нечётные комнаты, которых хватает ровно на один бесконечный автобус. Выберите другое правило.', 'The rule failed: {g} is left without a room. A shift by one room frees one room, and doubling frees the odd rooms, which are enough for exactly one endless bus. Choose another rule.'), { g: t(guestName(check.homeless)) }),
      focus: 'check',
      state: { ...base, phase: 4 },
      stop: { tool: t(bi('портье', 'the porter')), note: fmt(bi('Для гостя «{g}» по этому правилу комнаты нет.', 'By this rule there is no room for “{g}”.'), { g: t(guestName(check.homeless)) }) },
    });
  else
    frames.push({
      id: 'verdict',
      caption: rule === 'diag'
        ? bi('Все гости размещены: гость с местом s в автобусе b получает комнату с номером его клетки в обходе по диагоналям, и у разных клеток разные номера, поэтому двух гостей в одной комнате не бывает. Модель проверила первые 40 мест каждого из первых четырёх автобусов и первых 40 старых жильцов: все получили комнаты, и совпадений не нашлось.', 'Everyone is housed. The guest in seat s of bus b gets the room numbered by their cell in the diagonal walk, and different cells have different numbers, so no two guests share a room. The model checked the first 40 seats of each of the first four buses and the first 40 old residents: all got rooms, with no clashes.')
        : bi('Все гости размещены, и в каждой комнате ровно один гость. Правило задаёт для каждого гостя номер комнаты формулой, поэтому каждый знает, куда идти, а двум разным гостям формула даёт разные комнаты. Модель проверила первых 40 жильцов и первых 40 новых гостей.', 'Everyone is housed, with exactly one guest in each room. The rule gives each guest a room number by a formula, so everyone knows where to go, and the formula gives different guests different rooms. The model checked the first 40 residents and the first 40 newcomers.'),
      focus: 'check',
      state: { ...base, phase: 4 },
    });
  return frames;
}

const cell = (i: number, narrow: boolean): [number, number] => (narrow ? [12 + (i % 10) * 36, 60 + Math.floor(i / 10) * 64] : [14 + i * 27.6, 120]);

export const hotelScene: Scene<HS> = {
  // Show first, act later: the walk plays by itself when the model comes into view (UX round of 31.12.2026).
  autoplay: true,
  id: 'csmath.m03.hotel',
  title: bi('Гостиница Гильберта', 'Hilbert’s hotel'),
  summary: bi(
    'Схема показывает коридор бесконечной гостиницы: видны первые 30 комнат, и в каждой живёт гость. Приезжает один гость, автобус с бесконечным числом мест или бесконечная колонна таких автобусов; вы выбираете правило переселения, а модель переселяет гостей и проверяет, что каждому досталась своя комната. Синяя комната занята старым жильцом, зелёная занята новым гостем, пустая комната осталась свободной, а красный цвет отмечает гостя без комнаты.',
    'The diagram shows the corridor of an infinite hotel: the first 30 rooms are visible, and a guest lives in each. One guest arrives, or a bus with infinitely many seats, or an endless column of such buses; you choose the rule of moving, and the model moves the guests and checks that each got a room of their own. A blue room holds an old resident, a green room holds a newcomer, an empty room stays free, and red marks a guest without a room.',
  ),
  legend: [
    { cls: 'sw-m3-old', text: bi('комната старого жильца', 'a room of an old resident') },
    { cls: 'sw-m3-new', text: bi('комната нового гостя', 'a room of a newcomer') },
    { cls: 'sw-m3-bad', text: bi('гость, которому правило не дало комнаты', 'a guest the rule gave no room') },
  ],
  knobs: [
    {
      id: 'arrival',
      label: bi('Кто приехал', 'Who has arrived'),
      kind: 'choice',
      default: 'one',
      options: [
        { id: 'one', label: bi('Один гость', 'One guest') },
        { id: 'bus', label: bi('Автобус с бесконечным числом мест', 'A bus with infinitely many seats') },
        { id: 'buses', label: bi('Бесконечная колонна автобусов', 'An endless column of buses') },
      ],
    },
    {
      id: 'rule',
      label: bi('Правило переселения', 'Rule of moving'),
      kind: 'choice',
      default: 'shift',
      options: [
        { id: 'shift', label: bi('n → n + 1', 'n → n + 1') },
        { id: 'double', label: bi('n → 2n', 'n → 2n') },
        { id: 'diag', label: bi('Обход по диагоналям', 'Walk along the diagonals') },
      ],
    },
  ],
  asks: [
    {
      id: 'bus-shift',
      prompt: bi('Приехал автобус с бесконечным числом мест. Портье выбирает правило n → 2n. Получит ли комнату каждый пассажир?', 'A bus with infinitely many seats has arrived. The porter chooses the rule n → 2n. Will every passenger get a room?'),
      options: [
        { id: 'yes', text: bi('Да, каждый', 'Yes, every one') },
        { id: 'no', text: bi('Нет, комнат хватит только части пассажиров', 'No, there will be rooms for only some of the passengers') },
      ],
      trigger: (c, p) => c.kind === 'param' && ((c.id === 'rule' && c.value === 'double' && p.arrival === 'bus') || (c.id === 'arrival' && c.value === 'bus' && p.rule === 'double')),
      resolve: (f) => (f[f.length - 1].state.check.homeless ? 'no' : 'yes'),
      why: bi('Правило n → 2n освобождает все нечётные комнаты 1, 3, 5 и так далее, а их столько же, сколько натуральных чисел: пассажир s идёт в комнату 2s − 1.', 'The rule n → 2n frees all odd rooms 1, 3, 5 and so on, and there are as many of them as there are natural numbers: passenger s goes to room 2s − 1.'),
    },
    {
      id: 'buses-double',
      prompt: bi('Приехала бесконечная колонна автобусов, а портье выбрал правило n → 2n. Хватит ли комнат пассажирам второго автобуса?', 'An endless column of buses has arrived, and the porter has chosen the rule n → 2n. Will the passengers of the second bus get rooms?'),
      options: [
        { id: 'no', text: bi('Нет, нечётные комнаты займёт первый автобус', 'No, the first bus will take the odd rooms') },
        { id: 'yes', text: bi('Да, нечётных комнат бесконечно много, хватит всем', 'Yes, there are infinitely many odd rooms, enough for everyone') },
      ],
      trigger: (c, p) => c.kind === 'param' && ((c.id === 'arrival' && c.value === 'buses' && p.rule === 'double') || (c.id === 'rule' && c.value === 'double' && p.arrival === 'buses')),
      resolve: (f) => (f[f.length - 1].state.check.homeless && f[f.length - 1].state.check.homeless!.bus >= 2 ? 'no' : 'yes'),
      why: bi('Правило должно назвать комнату каждому гостю. Нечётные комнаты по правилу 2s − 1 уже отданы пассажирам первого автобуса, и для пассажира 1 второго автобуса правило комнаты не называет, хотя комнат в гостинице бесконечно много. Разместить всех помогает обход по диагоналям.', 'The rule must name a room for every guest. By the rule 2s − 1 the odd rooms already went to the first bus, and for passenger 1 of the second bus the rule names no room, although the hotel has infinitely many rooms. The walk along the diagonals houses everyone.'),
    },
  ],
  cards: {
    corridor: { title: bi('Коридор', 'The corridor'), what: bi('Номера комнат 1, 2, 3 и так далее пробегают все натуральные числа. Видны первые 30 комнат, но гостиница продолжается без конца, и у каждой комнаты есть следующая.', 'The room numbers 1, 2, 3 and so on run through all the natural numbers. The first 30 rooms are visible, but the hotel goes on without end, and every room has a next one.'), who: bi('Гостиницу придумал Давид Гильберт для лекций о бесконечном; модель показывает её начало.', 'David Hilbert invented the hotel for his lectures on the infinite; the model shows its beginning.') },
    newcomers: { title: bi('Новые гости', 'The newcomers'), what: bi('Пассажир s автобуса b записан парой (b, s). Множество таких пар — это декартово произведение номеров автобусов и номеров мест.', 'Passenger s of bus b is written as the pair (b, s). The set of such pairs is the Cartesian product of bus numbers and seat numbers.'), who: bi('Число приехавших задаёт ручка «Кто приехал».', 'The knob “Who has arrived” sets how many arrive.') },
    check: { title: bi('Проверка портье', 'The porter’s check'), what: bi('Правило годится, если оно каждому гостю называет комнату и разным гостям называет разные комнаты. На языке функций это значит, что правило задаёт инъекцию из множества гостей в множество комнат.', 'A rule works if it names a room for every guest and different rooms for different guests. In the language of functions, the rule is an injection from the set of guests to the set of rooms.'), who: bi('Проверку делает модель на первых 40 жильцах и первых 40 местах каждого из первых четырёх автобусов.', 'The model makes the check on the first 40 residents and the first 40 seats of each of the first four buses.') },
  },
  size: (n) => (n ? { w: 380, h: 430 } : { w: 860, h: 330 }),
  run: (p) => hotelRun(p),
  draw(g, f, v) {
    const st = f.state;
    const n = v.narrow;
    const corridor = el('corridor', hotelScene, f.focus === 'corridor' ? 'dx-focus' : '');
    g.append(corridor);
    for (let i = 0; i < ROOMS; i++) {
      const [x, y] = cell(i, n);
      const w = n ? 32 : 24;
      let cls = 'm3-room-old';
      let who = '';
      if (st.phase >= 3) {
        const gst = st.check.plan[i];
        cls = gst ? (gst.bus === 0 ? 'm3-room-old' : 'm3-room-new') : 'm3-room';
        who = gst ? (gst.bus === 0 ? `${gst.seat}` : `${gst.bus}·${gst.seat}`) : '';
      } else if (st.phase === 2) {
        const gst = st.check.plan[i];
        cls = gst && gst.bus === 0 ? 'm3-room-old' : 'm3-room';
        who = gst && gst.bus === 0 ? `${gst.seat}` : '';
      } else who = String(i + 1);
      corridor.append(rect(x, y, w, n ? 40 : 46, cls, 3));
      corridor.append(text(x + w / 2, y - 4, String(i + 1), 'dx-small dx-muted', 0, 'middle'));
      if (who) corridor.append(text(x + w / 2, y + (n ? 25 : 28), who, 'dx-small dx-mono', 0, 'middle'));
    }
    corridor.append(text(n ? 366 : 846, n ? 240 : 190, '…', 'dx-big', 0, 'end'));
    if (st.phase === 2) {
      // arrows for the first moves of the old residents
      for (let s = 1; s <= 6; s++) {
        const to = roomOf(st.arrival, st.rule, { bus: 0, seat: s });
        if (!to || to > ROOMS) continue;
        const [x1, y1] = cell(s - 1, n), [x2, y2] = cell(to - 1, n);
        const w = n ? 32 : 24;
        if (n && Math.floor((s - 1) / 10) !== Math.floor((to - 1) / 10)) continue;
        g.append(arrow([x1 + w / 2, y1 - 14], [x2 + w / 2, y2 - 14], 'm3-arrow-new', 4, -16 - (to - s) * 2));
      }
    }
    // newcomers waiting outside
    const nx = n ? 12 : 14, ny = n ? 340 : 220;
    const box = el('newcomers', hotelScene, f.focus === 'newcomers' ? 'dx-focus' : '');
    box.append(rect(nx, ny, n ? 356 : 400, n ? 70 : 80, 'box', 6));
    const label = st.arrival === 'one' ? bi('новый гость', 'a new guest') : st.arrival === 'bus' ? bi('автобус 1: места 1, 2, 3, …', 'bus 1: seats 1, 2, 3, …') : bi('автобусы 1, 2, 3, … и в каждом места 1, 2, 3, …', 'buses 1, 2, 3, … each with seats 1, 2, 3, …');
    box.append(text(nx + 10, ny + 20, t(st.phase >= 1 ? label : bi('у входа пока никого нет', 'no one is at the door yet')), 'dx-small', n ? 50 : 60));
    if (st.phase >= 3 && st.rule === 'diag') box.append(text(nx + 10, ny + 44, t(fmt(bi('место s автобуса b → комната с номером клетки (b, s); например, (1, 1) → {a}, (2, 1) → {b}', 'seat s of bus b → the room of cell (b, s); for example (1, 1) → {a}, (2, 1) → {b}'), { a: diagRoom(1, 1), b: diagRoom(2, 1) })), 'dx-small dx-mono', n ? 50 : 62));
    else if (st.phase >= 3 && st.rule === 'double') box.append(text(nx + 10, ny + 44, t(bi('пассажир s автобуса 1 → комната 2s − 1', 'passenger s of bus 1 → room 2s − 1')), 'dx-small dx-mono'));
    else if (st.phase >= 3 && st.rule === 'shift') box.append(text(nx + 10, ny + 44, t(bi('новый гость → комната 1', 'the new guest → room 1')), 'dx-small dx-mono'));
    g.append(box);
    if (st.phase === 4) {
      const ok = !st.check.homeless && !st.check.shared;
      const cx = n ? 12 : 440, cy = n ? 280 : 220;
      g.append(el('check', hotelScene, f.focus === 'check' ? 'dx-focus' : '', rect(cx, cy, n ? 356 : 400, n ? 50 : 80, ok ? 'box-ok' : 'box-err', 6), text(cx + 10, cy + 22, t(ok ? bi('каждый гость в своей комнате', 'every guest has a room of their own') : fmt(bi('без комнаты: {g}', 'without a room: {g}'), { g: t(guestName(st.check.homeless!)) })), ok ? 'dx-okt' : 'dx-errt', n ? 50 : 60)));
    }
  },
  delta(_prev, next, c) {
    const v = next[next.length - 1].state.check;
    if (c.kind !== 'param') return null;
    return v.homeless
      ? fmt(bi('С новыми условиями правило не работает: {g} остаётся без комнаты.', 'Under the new conditions the rule fails: {g} is left without a room.'), { g: t(guestName(v.homeless)) })
      : bi('С новыми условиями правило работает: каждый гость получает свою комнату.', 'Under the new conditions the rule works: every guest gets a room of their own.');
  },
  jump: (c, frames) => (c.kind === 'param' ? frames.length - 1 : undefined),
  done: bi('Найдите для каждого приезда правило, которое всех размещает. Для колонны автобусов годится только одно из трёх.', 'Find a rule that houses everyone for each arrival. For the column of buses only one of the three works.'),
};
