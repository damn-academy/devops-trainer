// csintro.post — «Почта пакетов» (plan, module 19, lesson 19.1). The
// weather station sends a report to the server. The report does not go as
// one piece: it is cut into numbered packets, each with the sender's and the
// receiver's address on its envelope, and every packet travels by itself
// through one of two intermediate nodes. The lower way is busy, so packets
// that take it arrive later, and the server receives them out of order; it
// lays them out by their numbers and gets the report back. The knob chooses
// how many packets the report is cut into and whether the lower way is busy;
// the break loses one packet on the way, and the server sees a gap by the
// numbers (lesson 19.3 shows what TCP does about it).

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

export type Where = 'station' | 'up' | 'down' | 'server' | 'lost';

export interface Pkt {
  n: number;
  part: string;
  at: Where;
  /** The way the packet takes. */
  via: 'up' | 'down';
}

export interface PostState {
  pkts: Pkt[];
  /** Numbers of the packets in the order they reached the server. */
  arrived: number[];
  tick: number;
  done: boolean;
}

export const REPORT = 'station 7: +4.5 C, wind 3 m/s';
export const STATION = '192.0.2.10';
export const SERVER = '203.0.113.10';

/** Cuts the report into `k` nearly equal parts. */
export function cut(msg: string, k: number): string[] {
  const size = Math.ceil(msg.length / k);
  return Array.from({ length: k }, (_, i) => msg.slice(i * size, (i + 1) * size));
}

/**
 * Packets leave the station one per tick; even-numbered packets take the
 * lower way, which takes three ticks to the node when it is busy and one
 * otherwise; every other hop takes one tick. With `lose`, packet 3 is lost
 * at the upper node. Returns the state at each tick.
 */
export function postRun(k: number, busy: boolean, lose: boolean): PostState[] {
  const parts = cut(REPORT, k);
  const plan = parts.map((part, i) => {
    const n = i + 1;
    const via: 'up' | 'down' = n % 2 === 0 ? 'down' : 'up';
    const leave = i;
    const atNode = leave + (via === 'down' && busy ? 3 : 1);
    const atServer = atNode + 1;
    return { n, part, via, leave, atNode, atServer, lost: lose && n === 3 };
  });
  const out: PostState[] = [];
  const arrived: number[] = [];
  const last = Math.max(...plan.map((p) => p.atServer));
  for (let tick = 0; tick <= last; tick++) {
    for (const p of plan) if (p.atServer === tick && !p.lost) arrived.push(p.n);
    const pkts = plan.map((p): Pkt => ({
      n: p.n,
      part: p.part,
      via: p.via,
      at: tick <= p.leave ? 'station' : tick < p.atServer ? (p.lost ? 'lost' : p.via) : p.lost ? 'lost' : 'server',
    }));
    out.push({ pkts, arrived: [...arrived], tick, done: tick === last });
  }
  return out;
}

const NAME: Record<'up' | 'down', Bi> = { up: bi('верхний узел', 'the upper node'), down: bi('нижний узел', 'the lower node') };

export function postFrames(p: Params, broken: Set<string>): Frame<PostState>[] {
  const k = Number(p.count ?? 4);
  const busy = p.busy !== false;
  const lose = broken.has('lose');
  const states = postRun(k, busy, lose);
  return states.map((s, i): Frame<PostState> => {
    const prev = i > 0 ? states[i - 1] : null;
    const newly = s.arrived.filter((n) => !prev?.arrived.includes(n));
    const moving = s.pkts.filter((x) => x.at === 'up' || x.at === 'down');
    let caption: Bi;
    if (i === 0) caption = fmt(bi('Станция разрезала сводку погоды на части, и пакетов получилось {k}. На каждом конверте она написала свой адрес {a}, адрес сервера {b} и номер пакета, и сейчас пакеты ждут отправки.', 'The station cut the weather report into {k} packets. On each envelope it wrote its own address {a}, the server’s address {b} and the packet’s number, and the packets are now waiting to be sent.'), { k, a: STATION, b: SERVER });
    else if (s.done && s.arrived.length < k) caption = fmt(bi('Пакет 3 потерялся по дороге. Сервер разложил пакеты по номерам и видит пропуск после пакета 2: сводку целиком собрать нельзя, пока пакет 3 не придёт ещё раз.', 'Packet 3 was lost on the way. The server laid the packets out by number and sees a gap after packet 2: the whole report cannot be put together until packet 3 comes again.'), {});
    else if (s.done) caption = fmt(bi('Пакеты пришли в порядке {o}, но по номерам сервер разложил их правильно и собрал сводку целиком.', 'The packets arrived in the order {o}, but the server laid them out correctly by their numbers and put the whole report together.'), { o: s.arrived.join(', ') });
    else if (newly.length) caption = fmt(bi('До сервера дошёл пакет {n}. Сервер кладёт его на место по номеру, даже если пакеты с меньшими номерами ещё в пути.', 'Packet {n} reached the server. The server puts it in its place by number, even if packets with smaller numbers are still on the way.'), { n: newly.join(', ') });
    else if (moving.length) caption = fmt(bi('Пакеты идут каждый своей дорогой: пакет {n} сейчас у узла «{w}». Узел смотрит только на адрес на конверте и передаёт пакет дальше.', 'The packets travel each its own way: packet {n} is now at {w}. The node looks only at the address on the envelope and passes the packet on.'), { n: moving[0].n, w: t(NAME[moving[0].at as 'up' | 'down']) });
    else caption = bi('Пакеты ждут отправки.', 'The packets are waiting to be sent.');
    return { id: `t${i}`, focus: newly.length || s.done ? 'server' : 'net', caption, state: s };
  });
}

export const postScene: Scene<PostState> = {
  id: 'csintro.post',
  title: bi('Почта пакетов', 'The packet post'),
  summary: bi('Метеостанция отправляет сводку погоды серверу. Сводка идёт не целиком, а пакетами с адресами и номерами, и каждый пакет добирается сам. Посмотрите, в каком порядке пакеты приходят и как сервер собирает из них сводку.', 'A weather station sends a weather report to a server. The report does not go whole but in packets with addresses and numbers, and each packet makes its own way. See in which order the packets arrive and how the server puts the report together from them.'),
  legend: [
    { cls: 'sw-ok', text: bi('пакет с номером или кусок сводки, который дошёл до сервера', 'a numbered packet or a piece of the report that reached the server') },
    { cls: 'sw-err', text: bi('потерянный пакет', 'a lost packet') },
  ],
  knobs: [
    { id: 'count', label: bi('На сколько пакетов резать сводку', 'How many packets to cut the report into'), kind: 'choice', default: '4', options: ['2', '4', '6'].map((x) => ({ id: x, label: bi(x, x) })) },
    { id: 'busy', label: bi('Нижняя дорога загружена', 'The lower way is busy'), kind: 'toggle', default: true },
  ],
  breaks: [{ id: 'lose', label: bi('Потерять пакет 3 по дороге', 'Lose packet 3 on the way'), when: (p) => Number(p.count ?? 4) >= 4 }],
  breaksAfter: 'done',
  breaksLocked: bi('Потерять пакет можно после того, как сводка дойдёт целиком.', 'A packet can be lost once the report has arrived whole.'),
  asks: [{
    id: 'gap',
    prompt: bi('Пакет 3 потеряется по дороге. Что увидит сервер?', 'Packet 3 will be lost on the way. What will the server see?'),
    options: [
      { id: 'gap', text: bi('Пропуск между пакетами 2 и 4: по номерам видно, чего не хватает', 'A gap between packets 2 and 4: the numbers show what is missing') },
      { id: 'whole', text: bi('Сводку целиком, просто чуть позже', 'The whole report, just a little later') },
      { id: 'none', text: bi('Ничего: без одного пакета не придут и остальные', 'Nothing: without one packet the others will not come either') },
    ],
    trigger: (c) => c.kind === 'break' && c.id === 'lose' && c.on,
    resolve: () => 'gap',
    why: bi('Каждый пакет идёт сам по себе, поэтому остальные доходят. Номера позволяют серверу понять, какого пакета нет, и попросить его снова; так поступает TCP, о котором урок 19.3.', 'Each packet goes by itself, so the others arrive. The numbers let the server tell which packet is missing and ask for it again; this is what TCP does, the subject of lesson 19.3.'),
  }],
  cards: {
    station: { title: bi('Метеостанция', 'The weather station'), what: bi('Отправитель. Её адрес в сети — 192.0.2.10, и он написан на каждом пакете в графе «от кого».', 'The sender. Its network address is 192.0.2.10, and it is written on every packet as “from”.'), who: bi('Та же станция будет в терминале этого урока.', 'The same station will be in the terminal of this lesson.'), whoLabel: bi('Где встретится', 'Where you meet it') },
    net: { title: bi('Узлы сети', 'The network nodes'), what: bi('Промежуточные компьютеры. Каждый смотрит на адрес получателя и передаёт пакет туда, откуда до этого адреса ближе. Содержимое пакета узлу не нужно.', 'Intermediate computers. Each looks at the receiver’s address and passes the packet on towards it. The node does not need the packet’s contents.'), who: bi('Как узел выбирает, куда передать пакет, объясняет следующий урок.', 'How a node chooses where to pass a packet is explained in the next lesson.'), whoLabel: bi('Что дальше', 'What next') },
    server: { title: bi('Сервер', 'The server'), what: bi('Получатель с адресом 203.0.113.10. Он раскладывает пакеты по номерам и собирает из них сводку.', 'The receiver with the address 203.0.113.10. It lays the packets out by number and puts the report together.'), who: bi('Сервер погоды из терминала урока.', 'The weather server of the lesson’s terminal.'), whoLabel: bi('Где встретится', 'Where you meet it') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 400 } : { w: 860, h: 380 }),
  run: (p, broken) => postFrames(p, broken),
  draw(g, f, v) {
    const s = f.state;
    const W = v.narrow ? 380 : 860;
    const sw = v.narrow ? 100 : 150;
    const sx = 14, rx = W - 14 - sw;
    const nx = W / 2 - 50;
    const yMid = 120, yUp = 40, yDown = 200;
    g.append(line([sx + sw, yMid], [nx, yUp + 20], 'wire'), line([nx + 100, yUp + 20], [rx, yMid], 'wire'));
    g.append(line([sx + sw, yMid], [nx, yDown + 20], 'wire'), line([nx + 100, yDown + 20], [rx, yMid], 'wire'));
    g.append(el('station', postScene, '', rect(sx, yMid - 34, sw, 68, 'box', 6), text(sx + sw / 2, yMid - 8, t(bi('Станция', 'Station')), 'dx-big', 0, 'middle'), text(sx + sw / 2, yMid + 16, STATION, 'dx-small dx-mono', 0, 'middle')));
    const net = el('net', postScene, '');
    net.append(rect(nx, yUp, 100, 40, 'box', 6), text(nx + 50, yUp + 25, t(bi('узел', 'node')), 'dx-small', 0, 'middle'));
    net.append(rect(nx, yDown, 100, 40, v.p.busy !== false ? 'box-warn' : 'box', 6), text(nx + 50, yDown + 25, t(v.p.busy !== false ? bi('узел, очередь', 'node, queue') : bi('узел', 'node')), 'dx-small', 0, 'middle'));
    g.append(net);
    g.append(el('server', postScene, '', rect(rx, yMid - 34, sw, 68, s.done ? (s.arrived.length < s.pkts.length ? 'box-err' : 'box-ok') : 'box', 6), text(rx + sw / 2, yMid - 8, t(bi('Сервер', 'Server')), 'dx-big', 0, 'middle'), text(rx + sw / 2, yMid + 16, SERVER, 'dx-small dx-mono', 0, 'middle')));
    // packets
    const pw = v.narrow ? 30 : 38, ph = 22;
    const slot: Record<string, number> = {};
    for (const pk of s.pkts) {
      if (pk.at === 'server') continue;
      const k = slot[pk.at] = (slot[pk.at] ?? 0) + 1;
      const [x, y] = pk.at === 'station' ? [sx + 4 + (k - 1) * (pw + 2), yMid + 40]
        : pk.at === 'up' ? [nx + (k - 1) * (pw + 2), yUp - 26]
        : pk.at === 'down' ? [nx + (k - 1) * (pw + 2), yDown + 46]
        : [nx + 110, yUp + 6];
      g.append(rect(x, y, pw, ph, pk.at === 'lost' ? 'box-err' : 'box-ok', 3), text(x + pw / 2, y + 15, `#${pk.n}`, 'dx-small dx-mono', 0, 'middle'));
    }
    // what the server has, laid out by number
    const by = 300;
    g.append(text(14, by - 10, t(bi('У сервера, по номерам:', 'At the server, by number:')), 'dx-small dx-muted'));
    const cw = (W - 28) / s.pkts.length;
    s.pkts.forEach((pk, i) => {
      const have = s.arrived.includes(pk.n);
      g.append(rect(14 + i * cw, by, cw - 4, 30, have ? 'box-ok' : s.done ? 'box-err' : 'box', 3), text(14 + i * cw + 4, by + 20, have ? `${pk.n}: ${pk.part}` : `${pk.n}: —`, 'dx-small dx-mono', Math.floor(cw / 7)));
    });
    if (s.arrived.length) g.append(text(14, by + 52, t(fmt(bi('порядок прихода: {o}', 'order of arrival: {o}'), { o: s.arrived.join(', ') })), 'dx-small'));
  },
  delta: (_a, _b, c) =>
    c.kind === 'param' ? bi('Станция отправила сводку заново с новыми настройками.', 'The station sent the report again with the new settings.')
    : c.kind === 'break' ? (c.on ? bi('Теперь пакет 3 потеряется на верхнем узле.', 'Now packet 3 will be lost at the upper node.') : bi('Пакеты снова доходят все.', 'All the packets arrive again.'))
    : null,
  done: bi('Выключите загрузку нижней дороги и посмотрите, изменится ли порядок прихода. Потом потеряйте пакет 3 и посмотрите, что останется у сервера.', 'Switch off the load on the lower way and see whether the order of arrival changes. Then lose packet 3 and see what the server is left with.'),
};
