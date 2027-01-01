// csintro.routes — «Таблицы маршрутов» (plan, module 19, lesson 19.2). The
// same weather network as the lesson's terminal (net.ts): the station, the
// routers r1 and r2 and the server, each with its routing table drawn under
// it. A ping goes from the station to the server: at every hop the machine
// finds the row of its table that covers the destination address, the row
// lights up, and the packet moves to the neighbour that row names; the reply
// goes back the same way using the tables in the other direction. The
// breaks remove one row each, the same faults the lesson's terminal and the
// exam use: r1 forgets the way to the servers' network (the packet stops at
// r1, which reports "Network is unreachable"), or r2 forgets the way back
// to the station's network (the request arrives, the reply is lost).

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';
import { NET } from '../net';

export type Node = 'station' | 'r1' | 'r2' | 'server';
const NODES: Node[] = ['station', 'r1', 'r2', 'server'];

export interface Row { dst: string; via: string }

export function tables(broken: Set<string>): Record<Node, Row[]> {
  return {
    station: [{ dst: '192.0.2.0/24', via: 'eth0' }, { dst: 'default', via: NET.r1a }],
    r1: [{ dst: '192.0.2.0/24', via: 'eth0' }, { dst: '198.51.100.0/24', via: 'eth1' }, ...(broken.has('r1') ? [] : [{ dst: '203.0.113.0/24', via: NET.r2a }])],
    r2: [{ dst: '198.51.100.0/24', via: 'eth0' }, { dst: '203.0.113.0/24', via: 'eth1' }, ...(broken.has('r2') ? [] : [{ dst: '192.0.2.0/24', via: NET.r1b }])],
    server: [{ dst: '203.0.113.0/24', via: 'eth0' }, { dst: 'default', via: NET.r2b }],
  };
}

export interface RoutesState {
  at: Node;
  dir: 'there' | 'back';
  /** The row of `at` that matched, or -1 when none did. */
  row: number;
  rows: Record<Node, Row[]>;
  result: 'going' | 'ok' | 'unreachable' | 'lost';
}

const inNet = (addr: string, dst: string) => dst === 'default' || addr.startsWith(dst.split('/')[0].split('.').slice(0, 3).join('.') + '.');

/** The row a machine uses for an address: a matching network first, the default last. */
export function pick(rows: Row[], addr: string): number {
  const exact = rows.findIndex((r) => r.dst !== 'default' && inNet(addr, r.dst));
  return exact >= 0 ? exact : rows.findIndex((r) => r.dst === 'default');
}

export function routesFrames(_p: Params, broken: Set<string>): Frame<RoutesState>[] {
  const rows = tables(broken);
  const F: Frame<RoutesState>[] = [];
  const push = (at: Node, dir: 'there' | 'back', row: number, result: RoutesState['result'], caption: Bi, focus: string = at) =>
    F.push({ id: `f${F.length}`, focus, caption, state: { at, dir, row, rows, result } });
  const pathThere: Node[] = ['station', 'r1', 'r2', 'server'];
  for (const at of pathThere) {
    if (at === 'server') break;
    const row = pick(rows[at], NET.server);
    if (row < 0) {
      push(at, 'there', -1, 'unreachable', fmt(bi('В таблице {n} нет строки, которая подходит под адрес {a}, и строки «default» тоже нет. Маршрутизатор выбрасывает пакет и сообщает станции, что сеть назначения недостижима.', 'The table of {n} has no row that covers the address {a}, and no “default” row either. The router drops the packet and tells the station that the destination network is unreachable.'), { n: at, a: NET.server }));
      return F;
    }
    const r = rows[at][row];
    push(at, 'there', row, 'going', at === 'station'
      ? fmt(bi('Станция отправляет ping серверу {a}. Сервер не в её сети 192.0.2.0/24, поэтому подходит строка «default»: пакет уходит маршрутизатору r1 по адресу {v}.', 'The station sends a ping to the server {a}. The server is not on its network 192.0.2.0/24, so the “default” row fits: the packet goes to the router r1 at {v}.'), { a: NET.server, v: r.via })
      : fmt(bi('{n} ищет в своей таблице строку для адреса {a}. Подходит строка {d}, и пакет уходит дальше по адресу {v}.', '{n} looks in its table for a row for the address {a}. The row {d} fits, and the packet goes on to {v}.'), { n: at, a: NET.server, d: r.dst, v: r.via }));
  }
  push('server', 'back', pick(rows.server, NET.station), 'going', fmt(bi('Запрос дошёл до сервера. Сервер отвечает станции {a}: её адрес не в сети сервера, и ответ уходит по строке «default» маршрутизатору r2.', 'The request reached the server. The server answers the station {a}: its address is not on the server’s network, and the reply goes by the “default” row to the router r2.'), { a: NET.station }));
  for (const at of ['r2', 'r1'] as Node[]) {
    const row = pick(rows[at], NET.station);
    if (row < 0) {
      push(at, 'back', -1, 'lost', fmt(bi('У {n} нет строки для обратного адреса {a}. Ответ выбрасывается, и станция ждёт напрасно: запрос до сервера дошёл, а ответ не вернулся. Маршрут нужен в обе стороны.', '{n} has no row for the return address {a}. The reply is dropped, and the station waits in vain: the request reached the server, but the reply did not come back. A route is needed in both directions.'), { n: at, a: NET.station }));
      return F;
    }
    const r = rows[at][row];
    push(at, 'back', row, 'going', fmt(bi('Ответ идёт обратно: {n} находит строку {d} для адреса станции и передаёт ответ по адресу {v}.', 'The reply goes back: {n} finds the row {d} for the station’s address and passes the reply on to {v}.'), { n: at, d: r.dst, v: r.via }));
  }
  push('station', 'back', -1, 'ok', bi('Ответ вернулся на станцию, и ping показывает время пути туда и обратно. Каждая машина по дороге знала только следующий шаг, а весь путь сложился из этих шагов.', 'The reply came back to the station, and ping shows the round trip time. Each machine on the way knew only the next step, and the whole path was made of these steps.'));
  return F;
}

export const routesScene: Scene<RoutesState> = {
  id: 'csintro.routes',
  title: bi('Таблицы маршрутов', 'Routing tables'),
  summary: bi('Станция отправляет ping серверу через два маршрутизатора. Под каждой машиной её таблица маршрутов: на каждом шаге подсвечивается строка, по которой машина решает, кому передать пакет. Уберите строку из таблицы и посмотрите, где пакет остановится.', 'The station sends a ping to the server through two routers. Under each machine is its routing table: at each step the row by which the machine decides whom to pass the packet to lights up. Remove a row from a table and see where the packet stops.'),
  legend: [
    { cls: 'sw-warn', text: bi('машина, у которой сейчас пакет, и строка, которую она выбрала', 'the machine that has the packet now and the row it chose') },
    { cls: 'sw-err', text: bi('строки не нашлось, пакет выброшен', 'no row was found, the packet is dropped') },
  ],
  knobs: [],
  breaks: [
    { id: 'r1', label: bi('Убрать у r1 маршрут в сеть серверов 203.0.113.0/24', 'Remove r1’s route to the servers’ network 203.0.113.0/24') },
    { id: 'r2', label: bi('Убрать у r2 обратный маршрут в сеть станции 192.0.2.0/24', 'Remove r2’s return route to the station’s network 192.0.2.0/24') },
  ],
  breaksAfter: 'done',
  breaksLocked: bi('Убирать маршруты можно после того, как ответ вернётся на станцию.', 'Routes can be removed once the reply has come back to the station.'),
  asks: [{
    id: 'back',
    prompt: bi('У r2 больше нет маршрута обратно в сеть станции. Дойдёт ли запрос до сервера?', 'r2 no longer has a route back to the station’s network. Will the request reach the server?'),
    options: [
      { id: 'yes', text: bi('Дойдёт, но ответ потеряется на r2', 'It will, but the reply will be lost at r2') },
      { id: 'no', text: bi('Не дойдёт: r2 выбросит запрос', 'It will not: r2 will drop the request') },
    ],
    trigger: (c) => c.kind === 'break' && c.id === 'r2' && c.on,
    resolve: () => 'yes',
    why: bi('Путь к серверу у r2 есть, поэтому запрос проходит. Обратный маршрут нужен для ответа, и без него теряется ответ, а станция видит только тишину.', 'r2 has the way to the server, so the request passes. The return route is needed for the reply, and without it the reply is lost, and the station sees only silence.'),
  }],
  cards: {
    station: { title: bi('Станция', 'The station'), what: bi('Её таблица короткая: своя сеть и строка «default», которая отправляет всё остальное маршрутизатору r1.', 'Its table is short: its own network and a “default” row that sends everything else to the router r1.'), who: bi('Таблицу показывает команда `ip route`.', 'The command `ip route` shows the table.'), whoLabel: bi('Как посмотреть', 'How to look') },
    r1: { title: bi('Маршрутизатор r1', 'The router r1'), what: bi('Соединяет сеть станции с транзитной сетью. Про сеть серверов он знает только из строки, которую ему добавили.', 'It joins the station’s network to the transit network. It knows about the servers’ network only from the row that was added to it.'), who: bi('Строку добавляет `ip route add 203.0.113.0/24 via 198.51.100.2`.', 'The row is added with `ip route add 203.0.113.0/24 via 198.51.100.2`.'), whoLabel: bi('Как добавить', 'How to add it') },
    r2: { title: bi('Маршрутизатор r2', 'The router r2'), what: bi('Соединяет транзитную сеть с сетью серверов и должен знать путь обратно к станции.', 'It joins the transit network to the servers’ network and must know the way back to the station.'), who: bi('Без обратной строки запросы доходят, а ответы теряются.', 'Without the return row requests arrive, but replies are lost.'), whoLabel: bi('Что бывает', 'What happens') },
    server: { title: bi('Сервер', 'The server'), what: bi('Отвечает на ping и отправляет ответ по своей строке «default».', 'It answers the ping and sends the reply by its “default” row.'), who: bi('Сервер погоды из терминала урока.', 'The weather server of the lesson’s terminal.'), whoLabel: bi('Где встретится', 'Where you meet it') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 640 } : { w: 860, h: 300 }),
  run: (p, broken) => routesFrames(p, broken),
  draw(g, f, v) {
    const s = f.state;
    const ADDR: Record<Node, string> = { station: NET.station, r1: `${NET.r1a} | ${NET.r1b}`, r2: `${NET.r2a} | ${NET.r2b}`, server: NET.server };
    const bw = v.narrow ? 352 : 196, bh = v.narrow ? 140 : 250;
    NODES.forEach((n, i) => {
      const x = v.narrow ? 14 : 14 + i * (bw + 16);
      const y = v.narrow ? 10 + i * (bh + 16) : 14;
      if (i > 0) g.append(v.narrow ? line([x + 40, y - 16], [x + 40, y], 'wire') : line([x - 16, y + 40], [x, y + 40], 'wire'));
      const here = s.at === n;
      const cls = here ? (s.result === 'unreachable' || s.result === 'lost' ? 'box-err' : s.result === 'ok' ? 'box-ok' : 'box-warn') : 'box';
      const grp = el(n, routesScene, '', rect(x, y, bw, bh, cls, 6), text(x + 10, y + 22, n, 'dx-big'), text(x + 10, y + 42, ADDR[n], 'dx-small dx-mono', 40));
      s.rows[n].forEach((r, j) => {
        const ry = y + 56 + j * (v.narrow ? 24 : 38);
        const lit = here && j === s.row;
        if (v.narrow) grp.append(rect(x + 6, ry, bw - 12, 22, lit ? 'box-warn' : 'box', 3), text(x + 12, ry + 15, `${r.dst} → ${r.via}`, 'dx-small dx-mono', 46));
        else grp.append(rect(x + 6, ry, bw - 12, 34, lit ? 'box-warn' : 'box', 3), text(x + 12, ry + 14, r.dst, 'dx-small dx-mono', 30), text(x + 12, ry + 28, `→ ${r.via}`, 'dx-small dx-mono', 30));
      });
      if (here && s.row < 0 && s.result !== 'ok') grp.append(text(x + 10, y + bh - 12, t(bi('подходящей строки нет', 'no row fits')), 'dx-small'));
      g.append(grp);
    });
  },
  delta: (_a, _b, c) =>
    c.kind === 'break' ? (c.on ? bi('Строка исчезла из таблицы, и ping пошёл заново.', 'The row is gone from the table, and the ping started again.') : bi('Строка вернулась в таблицу.', 'The row is back in the table.')) : null,
  done: bi('Уберите у r1 маршрут в сеть серверов и посмотрите, где остановится пакет. Потом верните его и уберите у r2 обратный маршрут.', 'Remove r1’s route to the servers’ network and see where the packet stops. Then bring it back and remove r2’s return route.'),
};
