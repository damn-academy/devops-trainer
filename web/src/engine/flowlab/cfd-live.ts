// The CFD live model (widget `flowlab.cfd`): the cumulative flow diagram of
// the S1 team from the flowlab trainer, drawn by the same chart code, with a
// day cursor the learner drags. At the cursor the model draws what the lesson
// text describes in words: the vertical distance (WIP), the horizontal
// distance (cycle time), and next to them throughput and Little's law. Five
// steps walk through the reading one thought at a time; two knobs re-run the
// simulation: a WIP limit and a "break it" switch (the tester is ill from day
// 8), which makes a band widen and Done go flat. Every drawn element opens a
// card with an explanation.

import { clear, h, icon, s } from '../../core/dom';
import { bi, fmt, lang, onLangChange, t, type Bi } from '../../core/i18n';
import type { Mounted, WidgetCtx } from '../../core/types';
import { cfdChart, type ChartGeo } from './charts';
import { edges, flatDone, ILL_FROM, readAt, runCfd, widest, WIP_MODES, type CfdRun, type Edges, type Reading, type WipMode } from './cfd-model';
import { colName } from './sim';
import type { Stage } from './types';
import './flowlab.css';

export interface CfdModelProps {
  /** Day the cursor starts on (default 10). */
  day?: number;
}

type Step = 0 | 1 | 2 | 3 | 4;
/** The last day before the break: widening is measured from here. */
const HEALTHY = ILL_FROM - 1;
type CardId = 'wip' | 'cycle' | 'cursor' | 'flat' | `band:${string}`;

const STEPS: { title: Bi }[] = [
  { title: bi('Полосы', 'Bands') },
  { title: bi('По вертикали — WIP', 'Vertical = WIP') },
  { title: bi('По горизонтали — время цикла', 'Horizontal = cycle time') },
  { title: bi('Полоса расширяется', 'A band widens') },
  { title: bi('«Готово» не растёт', 'Done goes flat') },
];

const MODE_LABEL: Record<WipMode, Bi> = {
  off: bi('Без лимитов', 'No limits'),
  loose: bi('Люди + 2', 'People + 2'),
  tight: bi('Люди + 1', 'People + 1'),
};

/** Decimal comma in Russian. */
const num = (x: number) => (lang() === 'ru' ? String(x).replace('.', ',') : String(x));

const cards = (n: number) => (lang() === 'ru' ? `${n} ${ruForm(n, ['карточка', 'карточки', 'карточек'])}` : `${n} card${n === 1 ? '' : 's'}`);
const days = (x: number) => (lang() === 'ru' ? `${num(x)} ${Number.isInteger(x) ? ruForm(x, ['день', 'дня', 'дней']) : 'дня'}` : `${num(x)} day${x === 1 ? '' : 's'}`);
function ruForm(n: number, f: [string, string, string]): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return f[2];
  if (b === 1) return f[0];
  if (b >= 2 && b <= 4) return f[1];
  return f[2];
}

/** What survives a language switch: the widget is rebuilt with the same knobs, day and step. */
interface Snapshot {
  wip: WipMode;
  ill: boolean;
  day: number;
  step: Step;
  saved: { wip: WipMode; ill: boolean; day: number } | null;
  seen: number[];
  movedCursor: boolean;
  turnedKnob: boolean;
  completed: boolean;
}

export function mountCfdModel(root: HTMLElement, props: unknown, ctx: WidgetCtx): Mounted {
  const host = h('div.cfd-host');
  root.append(host);
  let inner = mountInner(host, props, ctx, null);
  const rebuild = () => {
    const snap = inner.snapshot();
    clear(host);
    inner = mountInner(host, props, ctx, snap);
  };
  // Texts are built at mount: rebuild in the new language, keeping the state.
  const offLang = onLangChange(rebuild);
  // The chart has a phone layout: rebuild when the width crosses it.
  const mq = typeof window !== 'undefined' ? window.matchMedia?.('(max-width: 520px)') : undefined;
  mq?.addEventListener?.('change', rebuild);
  return {
    dispose: () => {
      offLang();
      mq?.removeEventListener?.('change', rebuild);
      host.remove();
    },
    describe: () => inner.describe(),
  };
}

function mountInner(root: HTMLElement, props: unknown, ctx: WidgetCtx, snap: Snapshot | null): { snapshot(): Snapshot; describe(): string } {
  const p = (props ?? {}) as CfdModelProps;
  let wip: WipMode = snap?.wip ?? 'loose';
  let ill = snap?.ill ?? false;
  let day = snap?.day ?? Math.max(1, Math.min(15, p.day ?? 10));
  let step: Step = snap?.step ?? 0;
  /** Knob values the learner had before steps 4–5 switched the model into the broken state. */
  let saved: Snapshot['saved'] = snap?.saved ?? null;
  let openCard: CardId | null = null;
  let delta: string = '';
  const seen = new Set<number>(snap?.seen ?? [0]);
  let movedCursor = snap?.movedCursor ?? false;
  let turnedKnob = snap?.turnedKnob ?? false;
  let completed = snap?.completed ?? false;

  let run: CfdRun = runCfd({ wip, ill });
  let e: Edges = edges(run);
  let geo: ChartGeo | null = null;
  let svg: SVGSVGElement | null = null;
  let layer: SVGGElement | null = null;

  const el = h('div.cfd-model');
  root.append(el);

  const reading = (): Reading => readAt(e, day);
  const sc = () => run.sc;
  const name = (st: Stage) => t(colName(sc(), st));

  const maybeComplete = () => {
    if (completed) return;
    if (seen.has(4) || (movedCursor && turnedKnob)) {
      completed = true;
      ctx.complete();
    }
  };

  // ── texts that depend on the numbers ──

  const limitsText = (r: CfdRun): string => {
    if (Object.values(r.limits).every((x) => x == null)) return t(bi('Лимитов нет: каждый ведёт до трёх карточек сразу, а разработчики передают в проверку всё, что закончили.', 'No limits: everybody keeps up to three cards going, and developers hand over to testing whatever they have finished.'));
    return r.work.map((c) => `${name(c)} ${r.limits[c]}`).join(' · ');
  };

  function stepCaption(): string {
    const r = reading();
    if (step === 0)
      return t(
        fmt(
          bi(
            'Каждая полоса изображает одну колонку доски, а её толщина в любой день равна числу карточек, которые лежали в этой колонке к концу дня. Внизу лежит полоса «{done}». Законченные карточки остаются в ней навсегда, поэтому она только растёт. На {d}-й день в «{done}» {n}.',
            'Each band is a column of the board; its thickness on a day is the number of cards in that column at the end of the day. {done} is at the bottom: finished cards stay there, so this band only grows. On day {d} there are {n} in {done}.',
          ),
          { done: name('done'), d: r.day, n: cards(r.done) },
        ),
      );
    if (step === 1)
      return t(
        fmt(
          bi(
            'Отмерьте расстояние по вертикали от верха полосы «{done}» до верха полос «{a}», «{dev}» и «{test}». Между ними лежит вся работа, которую начали, но ещё не закончили. На {d}-й день WIP = {n}.',
            'Measure vertically from the top of {done} to the top of the {a}, {dev} and {test} bands: that is all the work started and not yet finished. On day {d}, WIP = {n}.',
          ),
          { done: name('done'), a: name('analysis'), dev: name('dev'), test: name('test'), d: r.day, n: cards(r.wip) },
        ),
      );
    if (step === 2) {
      if (r.cycle === null) return t(bi('Пока ни одна карточка не дошла до «Готово», мерить по горизонтали нечего: передвиньте день правее.', 'No card has reached Done yet, so there is nothing to measure horizontally: move the day to the right.'));
      return t(
        fmt(
          bi(
            'На {d}-й день в «{done}» {n}. До той же высоты верх полос в работе поднялся около {from}-го дня, а значит, карточки, которые заканчивают сейчас, начали тогда. Расстояние между этими днями по горизонтали и есть время цикла, около {ct}.',
            'On day {d} there are {n} in {done}. The top of the work bands reached the same height around day {from}: the cards finishing now were started then. The horizontal distance is the cycle time, about {ct}.',
          ),
          { d: r.day, done: name('done'), n: cards(r.done), from: num(r.cycleFrom!), ct: days(r.cycle!) },
        ),
      );
    }
    if (step === 3) {
      const w = widest(run, e, HEALTHY, 15);
      if (w.grew <= 1) return t(bi('Здесь ни одна полоса заметно не расширяется: работа уходит так же быстро, как приходит. Включите «Тестировщик заболел» и посмотрите на затор.', 'No band widens noticeably here: work leaves as fast as it arrives. Turn on “The tester is ill” to see a jam.'));
      const c = e.counts[w.stage];
      return t(
        fmt(
          bi(
            'Полоса «{band}» выросла с {a} на {from}-й день до {b} на 15-й. В эту колонку приходит больше карточек, чем уходит, и работа копится в ней. {why}',
            'The {band} band grew from {a} on day {from} to {b} on day 15: more comes in than goes out, so work piles up in this column. {why}',
          ),
          {
            band: name(w.stage),
            from: HEALTHY,
            a: cards(c[HEALTHY - 1]),
            b: cards(c[14]),
            why: ill
              ? w.stage === 'test'
                ? t(bi('Тестировщик заболел, а разработчики продолжают передавать ему карточки.', 'The tester is ill, and developers keep handing cards over.'))
                : t(bi('Тестировщик заболел, проверка заполнилась до лимита, и очередь встала раньше, перед ней.', 'The tester is ill, testing is full up to its limit, and the queue stops earlier, in front of it.'))
              : '',
          },
        ),
      ).trim();
    }
    const f = flatDone(e);
    if (!f) return t(bi('Здесь верх «Готово» поднимается почти каждый день, то есть карточки доходят до покупателей. Включите «Тестировщик заболел» и посмотрите, как он замрёт.', 'Here the top of Done rises almost every day: cards reach the customers. Turn on “The tester is ill” to see it stop.'));
    return t(
      fmt(
        bi(
          'С {a}-го по {b}-й день верх полосы «{done}» идёт горизонтально: до покупателей не дошла ни одна карточка, хотя WIP по вертикали растёт. Пропускная способность упала до нуля, поэтому время цикла по горизонтали удлиняется с каждым днём.',
          'From day {a} to day {b} the top of {done} is flat: not one card reached the customers, although the WIP bracket keeps growing. With throughput down to zero, the horizontal cycle time grows every day.',
        ),
        { a: f[0], b: f[1], done: name('done') },
      ),
    );
  }

  function littleText(r: Reading): string {
    const win = r.windowFrom === r.day ? fmt(bi('{d}-й день', 'day {d}'), { d: r.day }) : fmt(bi('дни {a}–{b}', 'days {a}–{b}'), { a: r.windowFrom, b: r.day });
    if (r.little === null)
      return t(fmt(bi('За {win} не закончилась ни одна карточка, и закон Литтла считать не из чего: он работает, только когда работа и начинается, и заканчивается.', 'Not one card finished over {win}, so Little’s law has nothing to work with: it holds only while work both starts and finishes.'), { win: t(win) }));
    const base = t(
      fmt(bi('Закон Литтла за {win}: средний WIP {w} / пропускная способность {th} = {l}; по горизонтали на диаграмме {ct}.', 'Little’s law over {win}: average WIP {w} / throughput {th} = {l}; read horizontally off the chart, {ct}.'), {
        win: t(win),
        w: num(r.wipAvg),
        th: num(r.throughput),
        l: days(r.little),
        ct: r.cycle === null ? '—' : days(r.cycle),
      }),
    );
    if (r.cycle !== null && Math.abs(r.little - r.cycle) > Math.max(1.5, 0.4 * r.cycle))
      return `${base} ${t(bi('Числа расходятся, потому что поток неустойчив: работы начинают больше, чем заканчивают. Закон Литтла верен только для потока, из которого уходит столько же, сколько приходит.', 'The numbers differ because the flow is unstable: more is started than finished, and Little’s law holds for a flow where as much leaves as arrives.'))}`;
    return base;
  }

  function cardText(id: CardId): { title: string; body: string } {
    const r = reading();
    if (id === 'wip')
      return {
        title: t(bi('WIP — расстояние по вертикали', 'WIP is the vertical distance')),
        body: t(
          fmt(
            bi(
              'Верх полосы «Готово» показывает, сколько карточек закончено к этому дню, а верх полос в работе показывает, сколько начато. Разница между ними и есть незавершённая работа (WIP), то есть карточки, которые начали, но ещё не закончили. На {d}-й день это {n}. Чем больше WIP при той же пропускной способности, тем дольше каждая карточка ждёт своей очереди.',
              'The top of Done is how many cards have been finished by this day; the top of the work bands is how many have been started. The difference is the cards started and not yet finished, the work in progress (WIP). On day {d} it is {n}. The more WIP at the same throughput, the longer each card waits for its turn.',
            ),
            { d: r.day, n: cards(r.wip) },
          ),
        ),
      };
    if (id === 'cycle')
      return {
        title: t(bi('Время цикла — расстояние по горизонтали', 'Cycle time is the horizontal distance')),
        body: t(
          r.cycle === null
            ? bi('До этого дня ни одна карточка не закончена, поэтому отмерить время цикла пока нельзя.', 'No card is finished by this day, so the cycle time cannot be measured yet.')
            : fmt(
                bi(
                  'Карточки идут по доске по очереди, поэтому {n}-я законченная карточка примерно совпадает с {n}-й начатой. Верх полос в работе дошёл до высоты {n} на {from}-й день, а верх «Готово» — на {d}-й. Между началом и концом прошло около {ct}. Это и есть среднее время цикла, хотя и приблизительное, потому что карточки иногда обгоняют друг друга.',
                  'Cards move through the board in turn, so the {n}th card to finish is roughly the {n}th card started. The top of the work bands reached height {n} on day {from}, the top of Done on day {d}. About {ct} passed between the start and the finish: that is the average cycle time, roughly, because cards sometimes overtake each other.',
                ),
                { n: r.done, from: num(r.cycleFrom!), d: r.day, ct: days(r.cycle) },
              ),
        ),
      };
    if (id === 'cursor')
      return {
        title: t(fmt(bi('{d}-й день', 'Day {d}'), { d: r.day })),
        body: t(bi('Линия дня показывает, где снимать показания. Тяните её мышью или пальцем, двигайте ползунком под диаграммой или стрелками на клавиатуре.', 'The day line shows where the readings are taken. Drag it with the mouse or a finger, move the slider under the chart or use the arrow keys.')),
      };
    if (id === 'flat') {
      const f = flatDone(e);
      return {
        title: t(bi('Горизонтальный верх «Готово»', 'A flat top of Done')),
        body: f
          ? t(fmt(bi('С {a}-го по {b}-й день число законченных карточек не менялось: до покупателей ничего не дошло. Работа при этом идёт, люди заняты, но поток стоит. Ищите полосу, которая в эти дни расширяется: затор в ней.', 'From day {a} to day {b} the number of finished cards did not change: nothing reached the customers. Work goes on and people are busy, but the flow has stopped. Look for the band that widens on these days: the jam is there.'), { a: f[0], b: f[1] }))
          : t(bi('Сейчас верх «Готово» поднимается: карточки доходят до покупателей.', 'Right now the top of Done rises: cards reach the customers.')),
      };
    }
    const st = id.slice(5) as Stage;
    const n = e.counts[st]?.[r.day - 1] ?? 0;
    const what: Record<string, Bi> = {
      backlog: bi('Карточки, которые готовы к работе, но их ещё никто не начал. Это не WIP: работа над ними не идёт, и время цикла для них ещё не началось.', 'Cards that are ready for work but nobody has started them. This is not WIP: nobody works on them, and their cycle time has not started yet.'),
      analysis: bi('Владелец продукта разбирает задачи: что нужно сделать и как проверить.', 'The product owner analyses the tasks: what to build and how to check it.'),
      dev: bi('Двое разработчиков пишут код. Здесь же лежат карточки, которые уже написаны и ждут, когда их возьмут в проверку.', 'Two developers write the code. Cards that are written and wait to be taken into testing stay here too.'),
      test: bi('Тестировщик проверяет карточки. Пока проверка не закончена, карточка не дошла до покупателей.', 'The tester checks the cards. Until testing is finished, a card has not reached the customers.'),
      done: bi('Законченные карточки: они дошли до покупателей. Полоса только растёт, а наклон её верха — пропускная способность.', 'Finished cards: they reached the customers. The band only grows, and the slope of its top is the throughput.'),
    };
    return {
      title: `${name(st)}: ${cards(n)}`,
      body: `${t(fmt(bi('На {d}-й день в колонке «{c}» {n}.', 'On day {d} the {c} column holds {n}.'), { d: r.day, c: name(st), n: cards(n) }))} ${t(what[st] ?? bi('', ''))}`,
    };
  }

  // ── drawing ──

  const chartBox = h('figure.cm-chart');
  const caption = h('p.cm-caption', { 'aria-live': 'polite' });
  const stepButtons = STEPS.map((x, i) =>
    h('button.cm-step', { type: 'button', 'data-step': i, onclick: () => goStep(i as Step) }, h('span.cm-step-n', {}, String(i + 1)), h('span.cm-step-t', {}, t(x.title))),
  );
  const dayInput = h('input.cm-day', { type: 'range', min: 1, max: 15, step: 1, value: day }) as HTMLInputElement;
  const dayOut = h('output.cm-day-out');
  const readout = h('dl.cm-readout');
  const little = h('p.cm-little');
  const deltaEl = h('p.cm-delta', { 'aria-live': 'polite' });
  const cardEl = h('aside.ex-card.cm-card', { hidden: true, 'aria-live': 'polite' });
  const modeName = `cfd-wip-${Math.random().toString(36).slice(2, 7)}`;
  const modeInputs = new Map<WipMode, HTMLInputElement>();
  const limitsEl = h('p.cm-limits');
  const illInput = h('input', { type: 'checkbox', role: 'switch' }) as HTMLInputElement;

  function buildChart(): void {
    clear(chartBox);
    const narrow = typeof window !== 'undefined' && !!window.matchMedia?.('(max-width: 520px)').matches;
    svg = cfdChart(run.state, run.sc, {
      // On a phone a narrower viewBox keeps the labels readable instead of shrinking them.
      w: narrow ? 380 : undefined,
      h: narrow ? 300 : 250,
      overlay: (sv, g) => {
        geo = g;
        layer = s('g', { class: 'cm-layer' }) as SVGGElement;
        sv.append(layer);
      },
    });
    svg.classList.add('cm-svg');
    // Band names are labelled on the bands; they open the band's card from the keyboard too.
    for (const lb of svg.querySelectorAll<SVGElement>('.fl-label[data-stage]')) {
      const id = `band:${lb.dataset.stage}` as CardId;
      lb.setAttribute('tabindex', '0');
      lb.setAttribute('role', 'button');
      lb.classList.add('cm-band-label');
      lb.addEventListener('pointerdown', (ev) => ev.stopPropagation());
      lb.addEventListener('click', () => showCard(id));
      lb.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          showCard(id);
        }
      });
    }
    svg.setAttribute('aria-label', t(bi('Накопительная диаграмма потока команды за 15 дней', 'Cumulative flow diagram of the team over 15 days')));
    attachDrag(svg);
    chartBox.append(svg);
  }

  function label(x: number, y: number, text: string, cls: string, anchor: 'start' | 'middle' | 'end' = 'start'): SVGElement {
    return s('text', { class: `cm-label ${cls}`, x, y, 'text-anchor': anchor }, text);
  }

  function hit(id: CardId, ...children: SVGElement[]): SVGElement {
    const g = s('g', { class: `cm-el cm-${id.startsWith('band:') ? 'band' : id}`, tabindex: 0, role: 'button', 'data-card': id }, ...children);
    g.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    g.addEventListener('click', (ev) => {
      ev.stopPropagation();
      showCard(id);
    });
    g.addEventListener('keydown', (ev) => {
      const k = (ev as KeyboardEvent).key;
      if (k === 'Enter' || k === ' ') {
        ev.preventDefault();
        showCard(id);
      }
    });
    return g;
  }

  function drawOverlay(): void {
    if (!layer || !geo || !svg) return;
    clear(layer);
    const g = geo;
    const r = reading();
    const xd = g.x(r.day);
    const top = g.pad.t;
    const bottom = g.h - g.pad.b;
    const right = r.day > 10;
    // Bands the current step talks about.
    for (const b of svg.querySelectorAll('.fl-band, .fl-label')) b.classList.remove('hl', 'cm-dim');
    if (step === 3) {
      const w = widest(run, e, HEALTHY, 15);
      if (w.grew > 1) for (const b of svg.querySelectorAll(`[data-stage="${w.stage}"]`)) b.classList.add('hl');
    }
    // The day cursor.
    layer.append(
      hit(
        'cursor',
        s('line', { class: 'cm-cursor-line', x1: xd, x2: xd, y1: top, y2: bottom }),
        s('rect', { class: 'cm-cursor-hit', x: xd - 16, y: top, width: 32, height: bottom - top }),
        label(Math.min(Math.max(xd, g.pad.l + 24), g.w - g.pad.r), top + 10, t(fmt(bi('{d}-й день', 'day {d}'), { d: r.day })), 'cm-cursor-label', 'middle'),
      ),
    );
    // Vertical: WIP.
    if (r.wip > 0) {
      const y1 = g.y(r.done);
      const y2 = g.y(r.workTop);
      const bx = xd + (right ? -8 : 8);
      const tick = right ? 5 : -5;
      layer.append(
        hit(
          'wip',
          s('path', { class: 'cm-wip-line', d: `M${bx + tick},${y1} H${bx} V${y2} H${bx + tick}` }),
          s('rect', { class: 'cm-hitbox', x: bx - 10, y: y2, width: 20, height: Math.max(8, y1 - y2) }),
          label(bx + (right ? -6 : 6), (y1 + y2) / 2 + 4, `WIP = ${r.wip}`, 'cm-wip-label', right ? 'end' : 'start'),
        ),
      );
    }
    // Horizontal: cycle time.
    if (r.cycle !== null && r.cycleFrom !== null && r.cycle > 0) {
      const yy = g.y(r.done);
      const x0 = g.x(r.cycleFrom);
      layer.append(
        hit(
          'cycle',
          s('line', { class: 'cm-cycle-line', x1: x0, x2: xd, y1: yy, y2: yy }),
          s('path', { class: 'cm-cycle-head', d: `M${xd - 6},${yy - 4} L${xd},${yy} L${xd - 6},${yy + 4}` }),
          s('circle', { class: 'cm-cycle-dot', cx: x0, cy: yy, r: 3.5 }),
          s('rect', { class: 'cm-hitbox', x: x0, y: yy - 10, width: Math.max(10, xd - x0), height: 20 }),
          label((x0 + xd) / 2, yy + 16, t(fmt(bi('время цикла ≈ {ct}', 'cycle time ≈ {ct}'), { ct: days(r.cycle) })), 'cm-cycle-label', 'middle'),
        ),
      );
    }
    // Flat Done.
    const f = flatDone(e);
    if (f && step === 4) {
      const yy = g.y(e.done[f[0] - 1]);
      layer.append(
        hit(
          'flat',
          s('line', { class: 'cm-flat-line', x1: g.x(f[0] - 1), x2: g.x(f[1]), y1: yy, y2: yy }),
          s('rect', { class: 'cm-hitbox', x: g.x(f[0] - 1), y: yy - 10, width: g.x(f[1]) - g.x(f[0] - 1), height: 20 }),
          label(g.x(f[0] - 1), yy - 8, t(fmt(bi('«Готово» стоит: дни {a}–{b}', 'Done is flat: days {a}–{b}'), { a: f[0], b: f[1] })), 'cm-flat-label'),
        ),
      );
    }
  }

  function attachDrag(sv: SVGSVGElement): void {
    // Pointer capture sends the click to the svg, so a tap on a band is told
    // apart from a drag here: the cursor moves either way, a tap also opens the band card.
    let dragging = false;
    let band: string | null = null;
    let moved = false;
    const dayFrom = (ev: PointerEvent) => {
      if (!geo) return day;
      const r = sv.getBoundingClientRect();
      if (!r.width) return day;
      return geo.dayAt((ev.clientX - r.left) * (geo.w / r.width));
    };
    let startDay = day;
    sv.addEventListener('pointerdown', (ev) => {
      dragging = true;
      moved = false;
      band = (ev.target as Element | null)?.closest?.('.fl-band')?.getAttribute('data-stage') ?? null;
      try {
        sv.setPointerCapture?.(ev.pointerId);
      } catch {
        /* jsdom and old browsers */
      }
      startDay = dayFrom(ev);
      setDay(startDay);
    });
    sv.addEventListener('pointermove', (ev) => {
      if (!dragging) return;
      const d = dayFrom(ev);
      if (d !== startDay) moved = true;
      setDay(d);
    });
    sv.addEventListener('pointerup', () => {
      if (dragging && !moved && band) showCard(`band:${band}`);
      dragging = false;
    });
    sv.addEventListener('pointercancel', () => (dragging = false));
  }

  function renderReadout(): void {
    const r = reading();
    clear(readout);
    const item = (cls: string, k: Bi, v: string, hint: Bi) => h('div', { class: `cm-read ${cls}` }, h('dt', {}, t(k)), h('dd', {}, v), h('dd.cm-read-hint', {}, t(hint)));
    readout.append(
      item('wip', bi('WIP', 'WIP'), cards(r.wip), bi('по вертикали', 'vertical distance')),
      item('cycle', bi('Время цикла', 'Cycle time'), r.cycle === null ? '—' : `≈ ${days(r.cycle)}`, bi('по горизонтали', 'horizontal distance')),
      item('th', bi('Пропускная способность, карточек в день', 'Throughput, cards a day'), `≈ ${num(r.throughput)}`, fmt(bi('за последние {n} дн.', 'over the last {n} days'), { n: r.day - r.windowFrom + 1 })),
    );
    little.textContent = littleText(r);
    dayOut.textContent = t(fmt(bi('{d}-й день из 15', 'day {d} of 15'), { d: r.day }));
  }

  function renderSteps(): void {
    stepButtons.forEach((b, i) => {
      b.classList.toggle('on', i === step);
      b.setAttribute('aria-current', i === step ? 'step' : 'false');
      b.classList.toggle('seen', seen.has(i));
    });
    el.dataset.step = String(step);
    clear(caption);
    caption.append(h('span.cm-caption-title', {}, `${t(STEPS[step].title)}. `), stepCaption());
  }

  function renderKnobs(): void {
    for (const [m, input] of modeInputs) input.checked = m === wip;
    illInput.checked = ill;
    limitsEl.textContent = limitsText(run);
    deltaEl.textContent = delta;
    deltaEl.hidden = !delta;
  }

  function showCard(id: CardId | null): void {
    openCard = id;
    clear(cardEl);
    cardEl.hidden = !id;
    if (!id) return;
    const c = cardText(id);
    cardEl.append(
      h('header', {}, h('strong', {}, c.title), h('button.icon-btn', { type: 'button', 'aria-label': t(bi('Закрыть', 'Close')), onclick: () => showCard(null) }, icon('close'))),
      h('p', {}, c.body),
    );
  }

  function refresh(rebuild = false): void {
    if (rebuild) buildChart();
    dayInput.value = String(day);
    renderSteps();
    renderReadout();
    renderKnobs();
    drawOverlay();
    if (openCard) showCard(openCard);
  }

  function setDay(d: number): void {
    const nd = Math.max(1, Math.min(15, Math.round(d)));
    if (nd === day) return;
    day = nd;
    movedCursor = true;
    maybeComplete();
    refresh();
  }

  /** Re-run the model and say what changed at the cursor day and why. */
  function rerun(next: { wip?: WipMode; ill?: boolean }, why: (before: Reading, after: Reading, beforeEdges: Edges) => string): void {
    const before = reading();
    const beforeEdges = e;
    wip = next.wip ?? wip;
    ill = next.ill ?? ill;
    run = runCfd({ wip, ill });
    e = edges(run);
    delta = why(before, reading(), beforeEdges);
    refresh(true);
  }

  function wipWhy(prev: WipMode) {
    return (a: Reading, b: Reading) => {
      const tighter = WIP_MODES.indexOf(wip) > WIP_MODES.indexOf(prev);
      const head = t(
        fmt(bi('Лимиты: {mode}. На {d}-й день WIP {w1} → {w2}, время цикла {c1} → {c2}.', 'Limits: {mode}. On day {d}, WIP {w1} → {w2}, cycle time {c1} → {c2}.'), {
          mode: t(MODE_LABEL[wip]).toLowerCase(),
          d: b.day,
          w1: a.wip,
          w2: b.wip,
          c1: a.cycle === null ? '—' : num(a.cycle),
          c2: b.cycle === null ? '—' : num(b.cycle),
        }),
      );
      const reason = tighter
        ? bi('Когда карточек в работе меньше, каждый доводит начатое до конца, а не делит день между несколькими задачами, и карточки меньше ждут в очередях. Поэтому полосы сужаются.', 'With fewer cards in progress, people finish what they started instead of splitting the day between several tasks, and cards wait less in queues: the bands get thinner.')
        : bi('Когда карточек в работе больше, люди делят день между ними, и каждая карточка движется медленнее и дольше ждёт. Поэтому полосы расширяются.', 'With more cards in progress, people split the day between them, each card moves slower and waits longer: the bands get wider.');
      return `${head} ${t(reason)}`;
    };
  }

  function illWhy(a: Reading, b: Reading, prevEdges: Edges): string {
    if (!ill) return t(fmt(bi('Тестировщик снова работает все 15 дней: к 15-му дню в «Готово» {n} вместо {m}.', 'The tester works all 15 days again: by day 15 Done holds {n} instead of {m}.'), { n: cards(e.done[14]), m: cards(prevEdges.done[14]) }));
    const w = widest(run, e, HEALTHY, 15);
    const f = flatDone(e);
    const c = e.counts[w.stage];
    const sign = t(
      fmt(bi('Расширяется полоса «{band}»: {x} на {from}-й день → {y} на 15-й.', 'The {band} band widens: {x} on day {from} → {y} on day 15.'), { band: name(w.stage), x: c[HEALTHY - 1], y: c[14], from: HEALTHY }),
    );
    const flat = f ? t(fmt(bi('Верх «Готово» стоит на {n} с {a}-го дня: до покупателей ничего не доходит.', 'The top of Done stays at {n} from day {a}: nothing reaches the customers.'), { n: e.done[f[0] - 1], a: f[0] })) : '';
    const cause =
      w.stage === 'test'
        ? bi('Сбой: тестировщик заболел с 8-го дня до конца. Лимита у проверки нет, поэтому разработчики передают туда всё, что закончили, а проверять некому.', 'The failure: the tester is ill from day 8 to the end. Testing has no limit, so developers hand over everything they finish, and nobody checks it.')
        : bi('Сбой: тестировщик заболел с 8-го дня до конца. Проверка заполнилась до лимита, поэтому очередь встаёт раньше, и работа копится в начале доски.', 'The failure: the tester is ill from day 8 to the end. Testing is full up to its limit, so the queue stops earlier and work piles up in front of the team.');
    void a;
    void b;
    return `${t(cause)} ${sign} ${flat}`.trim();
  }

  function goStep(i: Step): void {
    const broken = i >= 3;
    step = i;
    seen.add(i);
    if (broken && !saved) {
      saved = { wip, ill, day };
      day = 15;
      if (wip !== 'off' || !ill) rerun({ wip: 'off', ill: true }, (a, b, pe) => `${t(bi('Для этого шага лимиты сняты.', 'For this step the limits are off.'))} ${illWhy(a, b, pe)}`);
      else refresh();
    } else if (!broken && saved) {
      const back = saved;
      saved = null;
      day = back.day;
      delta = '';
      wip = back.wip;
      ill = back.ill;
      run = runCfd({ wip, ill });
      e = edges(run);
      refresh(true);
    } else refresh();
    maybeComplete();
  }

  // ── controls ──

  dayInput.setAttribute('aria-label', t(bi('День, на котором снимаем показания', 'Day to take the readings on')));
  dayInput.addEventListener('input', () => setDay(Number(dayInput.value)));

  const modeGroup = h(
    'div.segmented',
    { role: 'radiogroup', 'aria-label': t(bi('Лимит незавершённой работы', 'WIP limit')) },
    ...WIP_MODES.map((m) => {
      const r = h('input', { type: 'radio', name: modeName, value: m, checked: m === wip }) as HTMLInputElement;
      modeInputs.set(m, r);
      r.addEventListener('change', () => {
        if (!r.checked) return;
        turnedKnob = true;
        saved = null;
        const prev = wip;
        rerun({ wip: m }, wipWhy(prev));
        maybeComplete();
      });
      return h('label', {}, r, h('span', {}, t(MODE_LABEL[m])));
    }),
  );
  illInput.setAttribute('aria-label', t(bi('Тестировщик заболел с 8-го дня', 'The tester is ill from day 8')));
  illInput.addEventListener('change', () => {
    turnedKnob = true;
    saved = null;
    rerun({ ill: illInput.checked }, illWhy);
    maybeComplete();
  });

  el.append(
    h('div.cm-steps', {}, h('div.cm-step-row', { role: 'group', 'aria-label': t(bi('Шаги', 'Steps')) }, ...stepButtons), caption),
    chartBox,
    h('div.cm-dayrow', {}, h('label', {}, h('span.cm-k', {}, t(bi('День', 'Day'))), dayInput), dayOut),
    readout,
    little,
    h(
      'div.cm-knobs',
      {},
      h('div.knob', { 'data-kind': 'choice' }, h('div.knob-head', {}, h('span.knob-label', {}, t(bi('Лимит WIP на колонку', 'WIP limit per column')))), modeGroup, limitsEl),
      h('div.cm-break', {}, h('h4', {}, icon('bolt'), ' ', t(bi('Сломать', 'Break it'))), h('label.break-toggle', {}, illInput, h('span.switch-track', { 'aria-hidden': 'true' }), h('span', {}, t(bi('Тестировщик заболел с 8-го дня', 'The tester is ill from day 8'))))),
    ),
    deltaEl,
    cardEl,
  );
  refresh(true);

  return {
    snapshot: () => ({ wip, ill, day, step, saved, seen: [...seen], movedCursor, turnedKnob, completed }),
    describe: () => {
      const r = reading();
      return `${t(bi('Накопительная диаграмма потока', 'Cumulative flow diagram'))}. ${t(MODE_LABEL[wip])}${ill ? `, ${t(bi('тестировщик заболел', 'tester ill'))}` : ''}. ${t(fmt(bi('{d}-й день', 'Day {d}'), { d: r.day }))}: WIP ${r.wip}, ${t(bi('время цикла', 'cycle time'))} ${r.cycle ?? '—'}, ${t(bi('пропускная способность', 'throughput'))} ${r.throughput}. ${stepCaption()}`;
    },
  };
}

