// csintro.lossy — «Потерянный пакет» (plan, module 19, lesson 19.3). The
// station sends the weather report to the server over TCP in five numbered
// segments, one per tick. Each segment is an envelope inside an envelope:
// the IP header with the two addresses outside, the TCP header with the
// number and the checksum inside, the piece of the report in the middle.
// The server answers every segment with an acknowledgement that names the
// first number it still waits for (a cumulative acknowledgement, RFC 9293
// §3.4). The station keeps a timer for the oldest unacknowledged segment and
// sends it again when the timer runs out (RFC 9293 §3.8). The breaks lose
// segment 3, damage it on the way so the checksum does not match (the
// receiver drops it, RFC 9293 §3.1: the checksum is never optional), or lose
// the acknowledgement of segment 3, which the next acknowledgement covers,
// so nothing is resent. The model is simpler than TCP: no window, a fixed
// timer of four ticks.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, envelope, line, mover, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

export const N = 5;
export const PIECES = ['station 7', ': +4.5 C', ', wind', ' 3 m/s', ', rain 0'];
const TIMER = 4;

export interface Flight { kind: 'seg' | 'ack'; n: number; sent: number; fate: 'ok' | 'lost' | 'bad'; resent?: boolean }

export interface LossyState {
  tick: number;
  /** Envelopes on the way now. */
  flying: Flight[];
  /** Segment numbers the server holds. */
  have: number[];
  /** The highest acknowledgement the station has received (the first number the server waits for). */
  acked: number;
  /** Numbers the station sent again. */
  resent: number[];
  event: Bi;
  focus: string;
  done: boolean;
}

export function lossyRun(fault: string | null): LossyState[] {
  const out: LossyState[] = [];
  let flights: Flight[] = [];
  const have = new Set<number>();
  let acked = 1;
  const lastSent = new Map<number, number>();
  const resent: number[] = [];
  let faultUsed = false;
  for (let tick = 0; tick < 30; tick++) {
    const events: Bi[] = [];
    let focus = 'channel';
    // arrivals: everything sent at tick-1
    const arriving = flights.filter((f) => f.sent === tick - 1);
    flights = flights.filter((f) => f.sent !== tick - 1);
    for (const f of arriving) {
      if (f.kind === 'seg') {
        focus = 'server';
        if (f.fate === 'lost') { events.push(fmt(bi('Сегмент {n} потерялся по дороге, и сервер о нём ничего не знает.', 'Segment {n} was lost on the way, and the server knows nothing about it.'), { n: f.n })); continue; }
        if (f.fate === 'bad') { events.push(fmt(bi('Сегмент {n} пришёл повреждённым: сервер пересчитал контрольную сумму, она не совпала с записанной в заголовке, и сервер выбросил сегмент.', 'Segment {n} arrived damaged: the server recomputed the checksum, it did not match the one in the header, and the server dropped the segment.'), { n: f.n })); continue; }
        have.add(f.n);
        let wait = 1;
        while (have.has(wait)) wait++;
        const lose = fault === 'ack' && f.n === 3 && !f.resent && !faultUsed;
        if (lose) faultUsed = true;
        flights.push({ kind: 'ack', n: wait, sent: tick, fate: lose ? 'lost' : 'ok' });
        events.push(wait === f.n + 1
          ? fmt(bi('Сервер получил сегмент {n} и отвечает подтверждением: «жду № {w}».', 'The server received segment {n} and answers with an acknowledgement: “waiting for no. {w}”.'), { n: f.n, w: wait })
          : fmt(bi('Сервер получил сегмент {n}, но сегмента {w} у него нет, поэтому подтверждение снова говорит «жду № {w}».', 'The server received segment {n}, but it does not have segment {w}, so the acknowledgement again says “waiting for no. {w}”.'), { n: f.n, w: wait }));
      } else {
        focus = 'station';
        if (f.fate === 'lost') { events.push(fmt(bi('Подтверждение «жду № {w}» потерялось по дороге к станции.', 'The acknowledgement “waiting for no. {w}” was lost on the way to the station.'), { w: f.n })); continue; }
        if (f.n > acked) { acked = f.n; events.push(fmt(bi('Станция получила «жду № {w}»: все сегменты до {p} включительно дошли.', 'The station received “waiting for no. {w}”: all segments up to {p} inclusive have arrived.'), { w: f.n, p: f.n - 1 })); }
      }
    }
    if (acked > N) {
      out.push({ tick, flying: [...flights], have: [...have].sort(), acked, resent: [...resent], event: events.length ? events[events.length - 1] : bi('Сводка доставлена целиком.', 'The report is delivered whole.'), focus: 'station', done: true });
      break;
    }
    // first transmissions
    if (tick < N) {
      const n = tick + 1;
      const hit = !faultUsed && n === 3 && (fault === 'lose' || fault === 'bad');
      if (hit) faultUsed = true;
      flights.push({ kind: 'seg', n, sent: tick, fate: hit ? (fault === 'lose' ? 'lost' : 'bad') : 'ok' });
      lastSent.set(n, tick);
      if (!events.length) events.push(tick === 0
        ? bi('Станция отправляет сводку погоды пятью сегментами. Первый уже в пути: снаружи у него IP-заголовок с адресами, внутри TCP-заголовок с номером и контрольной суммой, а в середине кусок сводки.', 'The station sends the weather report in five segments. The first is on its way: outside it has the IP header with the addresses, inside the TCP header with the number and the checksum, and in the middle a piece of the report.')
        : fmt(bi('Станция отправляет сегмент {n}, не дожидаясь ответа на предыдущие.', 'The station sends segment {n} without waiting for the answers to the previous ones.'), { n }));
    } else if (acked <= N) {
      // the timer of the oldest unacknowledged segment
      const sent = lastSent.get(acked) ?? 0;
      if (tick - sent >= TIMER) {
        flights.push({ kind: 'seg', n: acked, sent: tick, fate: 'ok', resent: true });
        lastSent.set(acked, tick);
        resent.push(acked);
        focus = 'station';
        events.push(fmt(bi('Подтверждения для сегмента {n} нет уже {k} такта: таймер станции истёк, и она отправляет сегмент {n} ещё раз.', 'There has been no acknowledgement for segment {n} for {k} ticks: the station’s timer has run out, and it sends segment {n} again.'), { n: acked, k: TIMER }));
      }
    }
    out.push({ tick, flying: [...flights], have: [...have].sort(), acked, resent: [...resent], event: events.length ? events[events.length - 1] : bi('Станция ждёт подтверждений.', 'The station waits for acknowledgements.'), focus, done: false });
  }
  return out;
}

export function lossyFrames(_p: Params, broken: Set<string>): Frame<LossyState>[] {
  const fault = broken.has('lose') ? 'lose' : broken.has('bad') ? 'bad' : broken.has('ack') ? 'ack' : null;
  return lossyRun(fault).map((s, i) => ({
    id: `t${i}`,
    focus: s.focus,
    caption: s.done ? fmt(bi('Станция получила «жду № 6»: сервер собрал сводку целиком. Повторно отправлено сегментов: {r}.', 'The station received “waiting for no. 6”: the server has put the whole report together. Segments sent again: {r}.'), { r: s.resent.length ? s.resent.join(', ') : t(bi('ни одного', 'none')) }) : s.event,
    state: s,
  }));
}

export const lossyScene: Scene<LossyState> = {
  id: 'csintro.lossy',
  title: bi('Потерянный пакет', 'The lost packet'),
  summary: bi('Станция отправляет сводку погоды серверу пятью сегментами TCP, а сервер подтверждает, какой номер ждёт следующим. Потеряйте или повредите сегмент и посмотрите, как TCP замечает пропажу и отправляет сегмент снова.', 'The station sends the weather report to the server in five TCP segments, and the server acknowledges which number it waits for next. Lose or damage a segment and see how TCP notices the loss and sends the segment again.'),
  legend: [
    { cls: 'sw-ok', text: bi('сегмент дошёл или подтверждён', 'a segment that arrived or is acknowledged') },
    { cls: 'sw-warn', text: bi('отправлен ещё раз', 'sent again') },
    { cls: 'sw-err', text: bi('потерян или повреждён', 'lost or damaged') },
  ],
  knobs: [],
  breaks: [
    { id: 'lose', label: bi('Потерять сегмент 3 по дороге', 'Lose segment 3 on the way') },
    { id: 'bad', label: bi('Повредить сегмент 3 по дороге', 'Damage segment 3 on the way') },
    { id: 'ack', label: bi('Потерять подтверждение сегмента 3', 'Lose the acknowledgement of segment 3') },
  ],
  breaksAfter: 'done',
  breaksLocked: bi('Ломать доставку можно после того, как сводка дойдёт целиком.', 'Delivery can be broken once the report has arrived whole.'),
  asks: [{
    id: 'ack',
    prompt: bi('Подтверждение сегмента 3 потеряется. Придётся ли станции отправлять сегмент 3 ещё раз?', 'The acknowledgement of segment 3 will be lost. Will the station have to send segment 3 again?'),
    options: [
      { id: 'no', text: bi('Нет: следующее подтверждение «жду № 5» скажет, что 3 тоже дошёл', 'No: the next acknowledgement “waiting for no. 5” will say that 3 arrived too') },
      { id: 'yes', text: bi('Да: без своего подтверждения сегмент считается потерянным', 'Yes: without its own acknowledgement the segment counts as lost') },
    ],
    trigger: (c) => c.kind === 'break' && c.id === 'ack' && c.on,
    resolve: () => 'no',
    why: bi('Подтверждение называет первый номер, которого серверу не хватает, поэтому «жду № 5» подтверждает сразу всё до 4 включительно, и потеря одного подтверждения ничего не стоит.', 'An acknowledgement names the first number the server is missing, so “waiting for no. 5” confirms everything up to 4 at once, and losing one acknowledgement costs nothing.'),
  }],
  cards: {
    station: { title: bi('Станция', 'The station'), what: bi('Отправляет сегменты, помнит, какие ещё не подтверждены, и держит таймер для самого старого из них.', 'It sends segments, remembers which are not yet acknowledged and keeps a timer for the oldest of them.'), who: bi('Этим занимается TCP в ядре станции, а программа просто пишет байты в соединение.', 'TCP in the station’s kernel does this, while the program just writes bytes into the connection.'), whoLabel: bi('Кто это делает', 'Who does it') },
    channel: { title: bi('Сеть', 'The network'), what: bi('Доставляет каждый пакет отдельно и ничего не обещает: пакет может потеряться или прийти повреждённым.', 'It delivers each packet separately and promises nothing: a packet may be lost or arrive damaged.'), who: bi('Протокол IP, которым вы пользовались в уроках 19.1 и 19.2.', 'The IP protocol you used in lessons 19.1 and 19.2.'), whoLabel: bi('Какой протокол', 'Which protocol') },
    server: { title: bi('Сервер', 'The server'), what: bi('Проверяет контрольную сумму каждого сегмента, складывает сегменты по номерам и подтверждает первый номер, которого ему не хватает.', 'It checks the checksum of every segment, puts the segments in order by number and acknowledges the first number it is missing.'), who: bi('TCP в ядре сервера; программа сервера получает уже собранные байты по порядку.', 'TCP in the server’s kernel; the server program receives the bytes already assembled in order.'), whoLabel: bi('Кто это делает', 'Who does it') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 470 } : { w: 860, h: 330 }),
  run: (p, broken) => lossyFrames(p, broken),
  draw(g, f, v) {
    const s = f.state;
    const W = v.narrow ? 380 : 860;
    const bw = v.narrow ? 110 : 170;
    const sx = 14, rx = W - 14 - bw;
    // the station with its segments
    const st = el('station', lossyScene, '', rect(sx, 14, bw, 120, 'box', 6), text(sx + 10, 34, t(bi('Станция', 'Station')), 'dx-big'));
    const cw = (bw - 20) / N;
    for (let n = 1; n <= N; n++) {
      const cls = n < s.acked ? 'box-ok' : s.resent.includes(n) ? 'box-warn' : 'box';
      st.append(rect(sx + 10 + (n - 1) * cw, 50, cw - 3, 26, cls, 3), text(sx + 10 + (n - 1) * cw + cw / 2 - 2, 68, String(n), 'dx-small', 0, 'middle'));
    }
    st.append(text(sx + 10, 100, t(fmt(bi('подтверждено до {p}', 'acknowledged up to {p}'), { p: s.acked - 1 })), 'dx-small', 26));
    g.append(st);
    // the server with what it holds
    const sv = el('server', lossyScene, '', rect(rx, 14, bw, 120, s.done ? 'box-ok' : 'box', 6), text(rx + 10, 34, t(bi('Сервер', 'Server')), 'dx-big'));
    for (let n = 1; n <= N; n++) sv.append(rect(rx + 10 + (n - 1) * cw, 50, cw - 3, 26, s.have.includes(n) ? 'box-ok' : 'box', 3), text(rx + 10 + (n - 1) * cw + cw / 2 - 2, 68, String(n), 'dx-small', 0, 'middle'));
    g.append(sv);
    // the channel: segments go right on the upper lane, acknowledgements left on the lower one
    const cx0 = sx + bw + 10, cx1 = rx - 10;
    const ch = el('channel', lossyScene, '', line([cx0, 50], [cx1, 50], 'wire-dash'), line([cx1, 110], [cx0, 110], 'wire-dash'));
    for (const fl of s.flying) {
      const x = cx0 + (cx1 - cx0) * 0.5 - 40;
      const y = fl.kind === 'seg' ? 36 : 96;
      const cls = fl.fate === 'ok' ? (fl.resent ? 'box-warn' : 'box-ok') : 'box-err';
      const label = fl.kind === 'seg' ? `№ ${fl.n}` : t(fmt(bi('жду {n}', 'want {n}'), { n: fl.n }));
      const off = s.flying.filter((o) => o.kind === fl.kind).indexOf(fl) * 8;
      ch.append(rect(x + off, y + off / 2, 64, 26, cls, 3), text(x + off + 32, y + off / 2 + 17, label, 'dx-small', 0, 'middle'));
    }
    g.append(ch);
    // the envelope of the newest segment: the layers
    const seg = [...s.flying].reverse().find((fl) => fl.kind === 'seg');
    const ey = 160;
    if (seg) {
      g.append(text(14, ey, t(fmt(bi('Сегмент № {n} в разрезе:', 'Segment no. {n} opened up:'), { n: seg.n })), 'dx-small dx-muted'));
      const lines = [
        `IP: 192.0.2.10 → 203.0.113.10`,
        t(fmt(bi('TCP: № {n}, сумма {c}', 'TCP: no. {n}, checksum {c}'), { n: seg.n, c: seg.fate === 'bad' ? t(bi('не сходится', 'mismatch')) : 'ok' })),
        t(fmt(bi('данные: «{d}»', 'data: “{d}”'), { d: PIECES[seg.n - 1] })),
      ];
      const ew = v.narrow ? 300 : 320;
      g.append(mover(undefined, [14 + ew / 2, ey + 10 + (12 + lines.length * 13) / 2], v, envelope(lines, seg.fate === 'ok' ? '' : 'sw-err', ew)));
    }
    g.append(text(14, v.narrow ? 440 : 310, t(s.done ? bi('Сводка доставлена целиком.', 'The report is delivered whole.') : fmt(bi('такт {k}', 'tick {k}'), { k: s.tick })), 'dx-small'));
  },
  delta: (_a, _b, c) =>
    c.kind === 'break' ? (c.on ? bi('Станция отправляет сводку заново, и на этот раз доставка будет с помехой.', 'The station sends the report again, and this time the delivery will have a fault.') : bi('Помеха убрана, сводка доходит без потерь.', 'The fault is removed, the report arrives without loss.')) : null,
  done: bi('Потеряйте сегмент 3 и посмотрите, когда станция отправит его снова. Потом повредите его вместо потери, а затем потеряйте подтверждение и сравните, сколько сегментов отправлено повторно.', 'Lose segment 3 and see when the station sends it again. Then damage it instead of losing it, and then lose the acknowledgement and compare how many segments were sent again.'),
};
