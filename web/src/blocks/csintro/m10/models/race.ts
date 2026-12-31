// csintro.race — the living model of module 10 «Гонки сортировок» (plan,
// module 10). Several lanes, each a row of bars of different heights sorted
// by its own algorithm; a comparison lights two bars, a swap moves them
// along an arc (on small rows at a slow speed), a write into the helper list
// of merge sort shows in a second row under the main one. Over each lane
// are the counters of comparisons and moves, in the corner the model clock
// (one operation is one tick, not real time, and the clock says so). Knobs:
// the size (8–2000; from 100 up the bars turn into dots on a
// «position — value» plot), the starting order, the algorithm of each lane
// and the speed. Before the start the model asks who will finish first;
// after the finish it explains why the winner won.
//
// The same component is the panel `csintro.race` under a code editor: the
// button «Выпустить мою сортировку» runs the learner's function through the
// runner layer csintro.race (race-layer.ts) and replays its log on a lane
// next to the built-in ones.

import { h } from '../../../../core/dom';
import { bi, count, fmt, t, type Bi } from '../../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../../core/types';
import { registerPanel, type PanelApi } from '../../../../engine/code/panels';
import { RACE_CAP, type RaceLog } from '../race-layer';
import { ALGO_NAME, ALGOS, ORDER_NAME, ORDERS, SIZES, explain, events, makeLane, peekSwap, sortedNow, startValues, stepLane, type AlgoId, type Lane, type OrderId } from './race-core';
import './m10.css';

export interface RaceProps {
  /** The algorithms of the lanes at the start (two or three). */
  lanes: AlgoId[];
  size?: number;
  order?: OrderId;
  /** Algorithms the lane menus offer (all by default). */
  offer?: AlgoId[];
  /** The panel under an editor: the name of the learner's function. */
  fn?: string;
}

type Speed = 'slow' | 'mid' | 'fast' | 'max';
const SPEEDS: Speed[] = ['slow', 'mid', 'fast', 'max'];
/** Ticks per second of each speed; `max` spreads the race over about six seconds. */
const TPS: Record<Speed, number> = { slow: 2, mid: 25, fast: 400, max: 0 };

const T = {
  size: bi('Сколько элементов', 'How many elements'),
  order: bi('Начальный порядок', 'Starting order'),
  speed: bi('Скорость', 'Speed'),
  lane: bi('Дорожка {k}', 'Lane {k}'),
  speeds: { slow: bi('медленно: две операции в секунду', 'slow: two operations a second'), mid: bi('средне', 'medium'), fast: bi('быстро', 'fast'), max: bi('очень быстро: вся гонка за несколько секунд', 'very fast: the whole race in a few seconds') } as Record<Speed, Bi>,
  start: bi('Старт', 'Start'),
  pause: bi('Пауза', 'Pause'),
  step: bi('Шаг', 'Step'),
  reset: bi('Заново', 'Reset'),
  mine: bi('Выпустить мою сортировку', 'Release my sort'),
  ask: bi('Кто придёт первым на этом начальном порядке?', 'Who will finish first with this starting order?'),
  askFirst: bi('Сначала ответьте на вопрос над дорожками: так вы проверите своё предсказание.', 'First answer the question above the lanes: this is how you check your forecast.'),
  clock: bi('модельные часы, тиков: {n} (каждая операция занимает один тик, а секунды здесь не считаются)', 'model clock, ticks: {n} (each operation takes one tick; seconds are not counted here)'),
  counters: bi('сравнений: {c} · перемещений: {m}', 'comparisons: {c} · moves: {m}'),
  finished: bi('финиш на тике {n}', 'finished at tick {n}'),
  idle: bi('Выберите алгоритмы, размер и порядок, ответьте на вопрос и нажмите «Старт». Кнопка «Шаг» выполняет одну операцию на каждой дорожке.', 'Choose the algorithms, the size and the order, answer the question and press Start. Step performs one operation on every lane.'),
  result: bi('Первой пришла дорожка «{w}» на тике {t}. ', 'The lane “{w}” finished first at tick {t}. '),
  guessRight: bi('Ваше предсказание сбылось. ', 'Your forecast came true. '),
  guessWrong: bi('Вы предсказывали дорожку «{g}». ', 'You forecast the lane “{g}”. '),
  running: bi('Гонка идёт. Подсветка показывает последнюю операцию каждой дорожки: жёлтые столбики сравниваются, а синий столбик только что записан на новое место.', 'The race is on. The highlight shows each lane’s last operation: the yellow bars are being compared, the blue one has just been written into a new place.'),
  mineErr: bi('Ваша сортировка не выпущена: {e}', 'Your sort was not released: {e}'),
  mineNotSorted: bi('Ваша функция закончила работу, но ряд не упорядочен: проверьте её на маленьком списке в редакторе.', 'Your function finished, but the row is not sorted: check it on a small list in the editor.'),
  mineCut: bi('Журнал вашей сортировки обрезан на {cap} событиях. Всего она сделала {c} и {m}, и счётчики показывают полные числа.', 'The log of your sort was cut at {cap} events. In all it made {c} and {m}, and the counters show the full numbers.'),
  mineNoFn: bi('В редакторе нет функции `{fn}`.', 'The editor has no function `{fn}`.'),
  mineBusy: bi('Сортировка выполняется в редакторе…', 'The sort is running in the editor…'),
  aux: bi('вспомогательный список', 'helper list'),
  legend: bi('Высота столбика равна значению элемента. Жёлтые столбики сравниваются сейчас, а синий только что записан на новое место. Перемещением считается каждая запись элемента на новое место, поэтому обмен двух элементов даёт два перемещения.', 'The height of a bar is the element’s value. Yellow bars are being compared now, and the blue one has just been written into a new place. Every write of an element into a new place counts as a move, so swapping two elements makes two moves.'),
  legendDots: bi('При 500 и 2000 элементах каждый элемент нарисован точкой: по горизонтали отложено его место в ряду, а по вертикали значение. Упорядоченный ряд выглядит как прямая линия из нижнего левого угла в верхний правый.', 'With 500 and 2000 elements each element is a dot: across is its place in the row, up is its value. A sorted row is a straight line from bottom left to top right.'),
  says: {
    cmp: bi('сравнивает {a} и {b}', 'compares {a} and {b}'),
    write: bi('ставит {a} на место {p}', 'puts {a} into place {p}'),
    swap: bi('меняет местами {a} и {b}', 'swaps {a} and {b}'),
    aux: bi('копирует {a} во вспомогательный список', 'copies {a} into the helper list'),
    clear: bi('очищает вспомогательный список', 'clears the helper list'),
    read: bi('читает {a} и увеличивает на единицу счётчик этого значения', 'reads {a} and adds one to the counter of that value'),
    done: bi('финишировала', 'has finished'),
  },
};

interface LaneView {
  lane: Lane;
  canvas: HTMLCanvasElement;
  info: HTMLElement;
  finishedAt: number | null;
  anim: { p: number; q: number; t0: number } | null;
}

const cssVar = (el: Element, name: string, dflt: string) => getComputedStyle(el).getPropertyValue(name).trim() || dflt;

function drawLane(v: LaneView, now: number) {
  const { lane, canvas } = v;
  const W = canvas.clientWidth || 300;
  const n = lane.row.length;
  const hasAux = lane.id === 'merge' || lane.id === 'counting';
  const H = hasAux ? 150 : 110;
  const dpr = window.devicePixelRatio || 1;
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.height = `${H}px`;
  }
  const g = canvas.getContext('2d');
  if (!g) return;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);
  const ink = cssVar(canvas, '--ink-2', '#555');
  const warn = cssVar(canvas, '--c-warn', '#d8a200');
  const link = cssVar(canvas, '--link', '#2a6fdb');
  const ok = cssVar(canvas, '--c-ok', '#2a9d4b');
  const muted = cssVar(canvas, '--line-2', '#bbb');
  const vmax = Math.max(1, ...lane.values);
  const mainH = hasAux ? 92 : 104;
  const hot = new Set(lane.hot);
  const color = (p: number) => (lane.done && sortedNow(lane) ? ok : hot.has(p) ? (lane.hotKind === 0 ? warn : link) : ink);
  const bw = W / n;
  if (n <= 32 || n <= 100) {
    for (let p = 0; p < n; p++) {
      const id = lane.row[p];
      const val = id >= 0 ? lane.values[id] : vmax / 2;
      const bh = Math.max(2, (val / vmax) * (mainH - 4));
      let x = p * bw;
      let y = mainH - bh;
      if (v.anim && (p === v.anim.p || p === v.anim.q)) {
        const k = Math.min(1, (now - v.anim.t0) / 380);
        const from = p === v.anim.p ? v.anim.q : v.anim.p;
        const dx = (p - from) * bw;
        x = from * bw + dx * k;
        y -= Math.sin(Math.PI * k) * Math.min(40, Math.abs(dx) / 2 + 10);
      }
      g.fillStyle = id < 0 ? muted : color(p);
      g.fillRect(x + Math.max(0.5, bw * 0.12), y, Math.max(1, bw * 0.76), bh);
    }
  } else {
    const r = n > 1000 ? 1.2 : 1.8;
    for (let p = 0; p < n; p++) {
      const id = lane.row[p];
      const val = id >= 0 ? lane.values[id] : vmax / 2;
      g.fillStyle = id < 0 ? muted : color(p);
      g.fillRect(p * bw + bw / 2 - r, mainH - 2 - (val / vmax) * (mainH - 6) - r, r * 2, r * 2);
    }
  }
  if (hasAux) {
    const top = mainH + 10;
    const ah = H - top - 2;
    g.fillStyle = muted;
    g.fillRect(0, top - 4, W, 1);
    for (let p = 0; p < n; p++) {
      const id = lane.aux[p];
      if (id < 0) continue;
      const bh = Math.max(1, (lane.values[id] / vmax) * ah);
      g.fillStyle = link;
      if (n <= 100) g.fillRect(p * bw + bw * 0.12, top + ah - bh, Math.max(1, bw * 0.76), bh);
      else g.fillRect(p * bw, top + ah - bh, Math.max(1, bw), 1.5);
    }
  }
}

function sayLast(l: Lane): string {
  const e = l.last;
  const name = t(ALGO_NAME[l.id]);
  if (l.done) return `${name}: ${t(T.says.done)}`;
  if (!e) return '';
  const val = (id: number) => (id >= 0 && id < l.values.length ? String(l.values[id]) : '?');
  const s =
    e[0] === 0 ? fmt(T.says.cmp, { a: val(e[1]), b: val(e[2]) })
    : e[0] === 1 ? fmt(T.says.write, { a: val(e[2]), p: e[1] })
    : e[0] === 2 ? fmt(T.says.aux, { a: val(e[2]) })
    : e[0] === 3 ? T.says.clear
    : fmt(T.says.read, { a: val(e[1]) });
  return `${name}: ${t(s)}`;
}

export function mountRace(el: HTMLElement, p: RaceProps, ctx: Pick<WidgetCtx, 'complete' | 'record'> | null, api: PanelApi | null): Mounted {
  const offer = p.offer ?? ALGOS;
  let size = p.size ?? 32;
  let order: OrderId = p.order ?? 'random';
  let speed: Speed = 'mid';
  const algos: AlgoId[] = [...p.lanes];
  let mine: RaceLog | null = null;
  let guess: string | null = null;
  let views: LaneView[] = [];
  let tick = 0;
  let timer = 0;
  let lastT = 0;
  let carry = 0;
  let running = false;
  let finished = false;

  const sel = <V extends string | number>(label: Bi, opts: [V, Bi | string][], value: V, on: (v: V) => void) =>
    h('label.m10-knob', {}, h('span', {}, t(label)), h('select', { onchange: (e: Event) => { const raw = (e.target as HTMLSelectElement).value; on((typeof value === 'number' ? Number(raw) : raw) as V); } },
      ...opts.map(([v, txt]) => h('option', { value: String(v), selected: v === value }, typeof txt === 'string' ? txt : t(txt)))));

  const knobs = h('div.m10-knobs');
  const askBox = h('fieldset.m10-ask');
  const lanesBox = h('div.m10-lanes');
  const clock = h('p.m10-clock', { 'aria-live': 'off' });
  const status = h('p.m10-status', { role: 'status', 'aria-live': 'polite' }, t(T.idle));
  const legend = h('p.m10-legend');
  const btnStart = h('button.btn', { type: 'button', onclick: () => toggle() }, t(T.start)) as HTMLButtonElement;
  const btnStep = h('button.btn.btn-ghost', { type: 'button', onclick: () => { pause(); advance(1, true); } }, t(T.step)) as HTMLButtonElement;
  const btnReset = h('button.btn.btn-ghost', { type: 'button', onclick: () => reset() }, t(T.reset)) as HTMLButtonElement;
  const btnMine = api && p.fn ? (h('button.btn', { type: 'button', onclick: () => void runMine() }, t(T.mine)) as HTMLButtonElement) : null;
  const buttons = h('div.m10-buttons', {}, btnStart, btnStep, btnReset, btnMine);
  el.append(h('div.m10-race', {}, knobs, askBox, buttons, clock, lanesBox, legend, status));

  function buildKnobs() {
    knobs.replaceChildren(
      sel(T.size, SIZES.map((n) => [n, String(n)] as [number, string]), size, (v) => { size = v; mine = null; reset(); }),
      sel(T.order, ORDERS.map((o) => [o, ORDER_NAME[o]] as [OrderId, Bi]), order, (v) => { order = v; mine = null; reset(); }),
      ...algos.map((a, k) => sel(fmt(T.lane, { k: k + 1 }), offer.map((o) => [o, ALGO_NAME[o]] as [AlgoId, Bi]), a, (v) => { algos[k] = v; reset(); })),
      sel(T.speed, SPEEDS.map((s) => [s, T.speeds[s]] as [Speed, Bi]), speed, (v) => { speed = v; }),
    );
  }

  function laneIds(): (AlgoId | 'mine')[] {
    return [...algos, ...(mine ? (['mine'] as const) : [])];
  }

  function buildAsk() {
    const name = `m10-ask-${Math.random().toString(36).slice(2)}`;
    askBox.replaceChildren(h('legend', {}, t(T.ask)), ...laneIds().map((id) => h('label', {}, h('input', { type: 'radio', name, value: id, checked: guess === id, onchange: () => { guess = id; } }), ' ', t(ALGO_NAME[id]))));
  }

  function reset() {
    pause();
    tick = 0;
    finished = false;
    guess = null;
    const values = startValues(size, order);
    views = [];
    lanesBox.replaceChildren();
    for (const id of laneIds()) {
      const src = id === 'mine' ? { id, list: mine!.events } : { id, gen: events(id, values) };
      const lane = makeLane(src, values);
      const canvas = h('canvas.m10-canvas', { role: 'img', 'aria-label': `${t(ALGO_NAME[id])}` }) as HTMLCanvasElement;
      const info = h('div.m10-info');
      lanesBox.append(h('div.m10-lane', { 'data-lane': id }, h('div.m10-lane-head', {}, h('strong', {}, t(ALGO_NAME[id])), info), canvas));
      views.push({ lane, canvas, info, finishedAt: null, anim: null });
    }
    legend.textContent = `${t(T.legend)}${size > 100 ? ` ${t(T.legendDots)}` : ''}`;
    status.textContent = t(T.idle);
    btnStart.textContent = t(T.start);
    buildKnobs();
    buildAsk();
    render(performance.now());
  }

  function render(now: number) {
    clock.textContent = t(fmt(T.clock, { n: tick.toLocaleString(t(bi('ru-RU', 'en-US'))).replace(/\s/g, ' ') }));
    for (const v of views) {
      const l = v.lane;
      let txt = t(fmt(T.counters, { c: l.cmp, m: l.mov }));
      if (l.id === 'mine' && mine) txt = t(fmt(T.counters, { c: mine.summary.cmp, m: mine.summary.mov })) + (l.done ? '' : ` (${l.cmp} / ${l.mov})`);
      if (v.finishedAt !== null) txt += ` · ${t(fmt(T.finished, { n: v.finishedAt }))}`;
      v.info.textContent = txt;
      drawLane(v, now);
    }
  }

  function advance(k: number, stepMode = false) {
    const slow = stepMode || speed === 'slow';
    const now = performance.now();
    for (let i = 0; i < k && !finished; i++) {
      tick++;
      for (const v of views) {
        if (v.lane.done) continue;
        // A swap (two writes that exchange two elements) is one operation and one tick.
        const sw = peekSwap(v.lane);
        if (sw) {
          v.anim = slow && size <= 32 ? { p: sw[0], q: sw[1], t0: now } : null;
          stepLane(v.lane);
          stepLane(v.lane);
          v.lane.ticks--;
          v.lane.last = [1, -1, -1];
          v.lane.hot = [sw[0], sw[1]];
          continue;
        }
        v.anim = null;
        if (!stepLane(v.lane)) v.finishedAt = tick - 1;
      }
      if (views.every((v) => v.lane.done)) finish();
    }
    if (stepMode || speed === 'slow') status.textContent = views.map((v) => (v.lane.last && v.lane.last[1] === -1 && v.lane.last[0] === 1 ? `${t(ALGO_NAME[v.lane.id])}: ${t(fmt(T.says.swap, { a: v.lane.values[v.lane.row[v.lane.hot[1]]] ?? '?', b: v.lane.values[v.lane.row[v.lane.hot[0]]] ?? '?' }))}` : sayLast(v.lane))).join('. ') + '.';
    else if (!finished) status.textContent = t(T.running);
    render(now);
    if (!running && views.some((v) => v.anim)) animate();
  }

  let animTimer = 0;
  function animate() {
    cancelAnimationFrame(animTimer);
    const loop = (now: number) => {
      render(now);
      if (!running && views.some((v) => v.anim && now - v.anim.t0 < 420)) animTimer = requestAnimationFrame(loop);
    };
    animTimer = requestAnimationFrame(loop);
  }

  function frame(now: number) {
    if (!running) return;
    const dt = Math.min(0.25, (now - lastT) / 1000);
    lastT = now;
    let tps = TPS[speed];
    if (speed === 'max') {
      const left = Math.max(...views.map((v) => estimateLeft(v.lane)));
      tps = Math.max(2000, left / 6);
    }
    carry += dt * tps;
    const k = Math.floor(carry);
    carry -= k;
    if (k > 0) advance(k);
    else render(now);
    if (running) timer = requestAnimationFrame(frame);
  }

  function estimateLeft(l: Lane): number {
    if (l.done) return 0;
    const n = l.row.length;
    const est = l.id === 'selection' || l.id === 'insertion' || l.id === 'quick-first' ? n * n * 0.6 : l.id === 'counting' ? 3 * n : 2 * n * Math.log2(n + 1);
    return Math.max(100, est - l.ticks);
  }

  function toggle() {
    if (running) return pause();
    if (finished) reset();
    if (!guess) {
      status.textContent = t(T.askFirst);
      (askBox.querySelector('input') as HTMLInputElement | null)?.focus();
      return;
    }
    running = true;
    btnStart.textContent = t(T.pause);
    lastT = performance.now();
    carry = 0;
    timer = requestAnimationFrame(frame);
  }

  function pause() {
    running = false;
    cancelAnimationFrame(timer);
    btnStart.textContent = t(T.start);
  }

  function finish() {
    finished = true;
    pause();
    const order0 = [...views].sort((a, b) => (a.finishedAt ?? 0) - (b.finishedAt ?? 0));
    const w = order0[0], last = order0[order0.length - 1];
    let msg = t(fmt(T.result, { w: t(ALGO_NAME[w.lane.id]), t: w.finishedAt ?? 0 }));
    if (guess) msg += guess === w.lane.id ? t(T.guessRight) : t(fmt(T.guessWrong, { g: t(ALGO_NAME[guess as AlgoId]) }));
    msg += t(explain(w.lane.id, last.lane.id, order));
    if (mine) {
      const mv = views.find((v) => v.lane.id === 'mine');
      if (mv && !sortedNow(mv.lane) && !mine.summary.cut) msg += ` ${t(T.mineNotSorted)}`;
      if (mine.summary.cut) msg += ` ${t(fmt(T.mineCut, { cap: RACE_CAP.toLocaleString(t(bi('ru-RU', 'en-US'))).replace(/\s/g, ' '), c: count(mine.summary.cmp, ['сравнение', 'сравнения', 'сравнений'], ['comparison', 'comparisons']), m: count(mine.summary.mov, ['перемещение', 'перемещения', 'перемещений'], ['move', 'moves']) }))}`;
    }
    status.textContent = msg;
    ctx?.record({ kind: 'x.csintro.race.finished', winner: w.lane.id, order, size, guess } as never);
    ctx?.complete();
  }

  async function runMine() {
    if (!api || !p.fn || !btnMine) return;
    pause();
    const src = api.source();
    if (!new RegExp(`def\\s+${p.fn}\\s*\\(`).test(src)) {
      status.textContent = t(fmt(T.mineNoFn, { fn: p.fn }));
      return;
    }
    btnMine.disabled = true;
    status.textContent = t(T.mineBusy);
    const values = startValues(size, order);
    try {
      const r = await api.runner.run({ lang: 'python', src: `${src}\n\nimport csintro_race\ncsintro_race.race(${p.fn}, ${JSON.stringify(values)})\n`, layers: ['csintro.race'], limits: { timeMs: 20_000 } });
      const log = (r.extra?.['csintro.race'] ?? null) as RaceLog | null;
      if (!r.ok || !log) {
        status.textContent = t(fmt(T.mineErr, { e: r.error ? `${r.error.type}: ${r.error.message}` : '—' }));
        return;
      }
      mine = log;
      reset();
    } catch (e) {
      status.textContent = t(fmt(T.mineErr, { e: String(e) }));
    } finally {
      btnMine.disabled = false;
    }
  }

  const onResize = () => render(performance.now());
  window.addEventListener('resize', onResize);
  reset();

  return {
    dispose() {
      pause();
      cancelAnimationFrame(animTimer);
      window.removeEventListener('resize', onResize);
      el.replaceChildren();
    },
    describe: () => `${t(fmt(T.clock, { n: tick }))}. ${views.map((v) => `${t(ALGO_NAME[v.lane.id])}: ${t(fmt(T.counters, { c: v.lane.cmp, m: v.lane.mov }))}`).join('; ')}`,
  };
}

export const raceWidget: WidgetReg = {
  id: 'csintro.race',
  mount: (el, props, ctx) => mountRace(el, props as RaceProps, ctx, null),
};

registerPanel({
  id: 'csintro.race',
  title: bi('Гонка сортировок', 'Sorting race'),
  mount: (host, api, props) => mountRace(host, props as RaceProps, null, api),
});

/** A race section in a lesson. */
export function race(id: string, p: RaceProps, step: 'look' | 'try' | 'practice' = 'look') {
  return { id, kind: 'widget' as const, step, widget: 'csintro.race', props: p };
}
