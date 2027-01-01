// csintro.course-map — «Карта курса» (lesson 1.4). The six parts of the
// course are districts of Брегенц-на-Лете; each district holds the main
// question of its part and, where the part has one, a small model the
// learner can touch at once: switches that make a number (part 1), a race of
// two ways to line up twenty columns by height (part 3), the rule machine of
// lesson 1.3 (part 4) and a wave that spreads over the tram stops (part 5).
// The models run on their own tiny logic; the real ones come in their
// modules. The texts avoid the terms of later modules, because the glossary
// scan of the course forbids them in module 1.

import { bi, count, fmt, t, type Bi } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';

type Part = 'info' | 'prog' | 'algo' | 'limits' | 'map' | 'synth';

interface District {
  id: Part;
  name: Bi;
  place: Bi;
  modules: string;
  question: Bi;
}

export const DISTRICTS: District[] = [
  { id: 'info', name: bi('Информация', 'Information'), place: bi('Телеграф', 'The Telegraph'), modules: '2–4', question: bi('Как машина, у которой есть только «включено» и «выключено», хранит числа, текст, звук и картинки?', 'How does a machine that has only “on” and “off” store numbers, text, sound and pictures?') },
  { id: 'prog', name: bi('Программирование как мышление', 'Programming as thinking'), place: bi('Депо', 'The Depot'), modules: '5–8', question: bi('Что происходит внутри программы, пока она работает, и как разбить большую задачу на маленькие?', 'What happens inside a program while it runs, and how do you split a large problem into small ones?') },
  { id: 'algo', name: bi('Алгоритмы', 'Algorithms'), place: bi('Северная пристань', 'North Wharf'), modules: '9–13', question: bi('Почему один алгоритм справляется за секунду, а другой с той же задачей не справится и за год?', 'Why does one algorithm cope in a second while another would not cope with the same problem in a year?') },
  { id: 'limits', name: bi('Пределы вычислимого', 'The limits of computation'), place: bi('Библиотека', 'The Library'), modules: '14–16', question: bi('Есть ли задачи, которые не решит никакая программа, сколько бы времени ей ни дали?', 'Are there problems no program can solve, however much time it is given?') },
  { id: 'map', name: bi('Карта информатики', 'The map of computer science'), place: bi('Трамвайная сеть', 'The tram network'), modules: '17–22', question: bi('Как устроены сам компьютер, его система, связь между машинами, языки, искусственный интеллект и защита данных?', 'How are the computer itself, its system, the links between machines, languages, artificial intelligence and data protection built?') },
  { id: 'synth', name: bi('Синтез', 'Synthesis'), place: bi('Ратуша', 'The Town Hall'), modules: '23', question: bi('Как все идеи курса выросли друг из друга, от первых счётных машин до сегодняшних?', 'How did all the ideas of the course grow out of each other, from the first calculating machines to today’s?') },
];

/** «модули 2–4» for a range of modules, «модуль 23» for one. */
const modulesOf = (m: string): Bi => (m.includes('–') ? bi(`модули ${m}`, `modules ${m}`) : bi(`модуль ${m}`, `module ${m}`));
const cmp = (n: number): string => count(n, ['сравнение', 'сравнения', 'сравнений'], ['comparison', 'comparisons']);

export interface CM {
  part: Part;
  switches?: boolean[];
  /** Columns of the two lines (heights) and their comparison counts. */
  race?: { left: number[]; right: number[]; lc: number; rc: number; ldone: boolean; rdone: boolean };
  /** Stop → wave number (−1: not reached). */
  wave?: number[];
}

// The race: twenty columns, the same shuffled heights for both ways.
const HEIGHTS = [14, 3, 19, 8, 11, 1, 17, 6, 20, 9, 2, 15, 5, 12, 18, 7, 13, 4, 16, 10];

/** Neighbours swap passes: one frame per pass. */
function neighbourPasses(a: number[]): { arr: number[]; cmp: number }[] {
  const x = [...a];
  const out: { arr: number[]; cmp: number }[] = [];
  let cmp = 0;
  for (let end = x.length - 1; end > 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++) {
      cmp++;
      if (x[i] > x[i + 1]) {
        [x[i], x[i + 1]] = [x[i + 1], x[i]];
        swapped = true;
      }
    }
    out.push({ arr: [...x], cmp });
    if (!swapped) break;
  }
  return out;
}

/** Joining sorted runs of 1, 2, 4… columns: one frame per round. */
function joinRounds(a: number[]): { arr: number[]; cmp: number }[] {
  let x = [...a];
  const out: { arr: number[]; cmp: number }[] = [];
  let cmp = 0;
  for (let w = 1; w < x.length; w *= 2) {
    const next: number[] = [];
    for (let s = 0; s < x.length; s += 2 * w) {
      const l = x.slice(s, s + w), r = x.slice(s + w, s + 2 * w);
      let i = 0, j = 0;
      while (i < l.length && j < r.length) {
        cmp++;
        next.push(l[i] <= r[j] ? l[i++] : r[j++]);
      }
      next.push(...l.slice(i), ...r.slice(j));
    }
    x = next;
    out.push({ arr: [...x], cmp });
  }
  return out;
}

// The tram stops of the wave: positions in the model panel and links.
const STOPS: [number, number][] = [[30, 40], [110, 20], [190, 50], [60, 120], [150, 110], [240, 120], [30, 200], [120, 190], [210, 200]];
const LINKS: [number, number][] = [[0, 1], [1, 2], [0, 3], [1, 4], [2, 5], [3, 4], [4, 5], [3, 6], [4, 7], [5, 8], [6, 7], [7, 8]];

export function waveLevels(start: number, cut: number[] = []): number[] {
  const lv = STOPS.map(() => -1);
  lv[start] = 0;
  const q = [start];
  while (q.length) {
    const a = q.shift()!;
    for (const [u, w] of LINKS) {
      if (cut.includes(LINKS.findIndex((l) => l[0] === u && l[1] === w))) continue;
      const b = u === a ? w : w === a ? u : -1;
      if (b >= 0 && lv[b] < 0) {
        lv[b] = lv[a] + 1;
        q.push(b);
      }
    }
  }
  return lv;
}

export function mapRun(p: Params): Frame<CM>[] {
  const part = (p.part as Part) ?? 'info';
  const d = DISTRICTS.find((x) => x.id === part)!;
  const head = fmt(bi('Район «{place}» изображает часть курса «{name}» ({m}). Главный вопрос этой части звучит так: {q}', 'The district “{place}” stands for the part “{name}” of the course ({m}). The main question of this part is this: {q}'), { place: t(d.place), name: t(d.name), m: t(modulesOf(d.modules)), q: t(d.question) });
  if (part === 'info') {
    const sw = [0, 1, 2, 3].map((i) => p[`s${i}`] === true);
    const n = sw.reduce((acc, on) => acc * 2 + (on ? 1 : 0), 0);
    return [{
      id: 'info',
      caption: fmt(bi('{h} Четыре выключателя Телеграфа стоят в положении {w}, и машина читает это положение как число {n}. Переключайте их: у четырёх выключателей 16 положений, и каждому соответствует своё число от 0 до 15. Как читать такую запись, объясняет модуль 2.', '{h} The Telegraph’s four switches are set to {w}, and the machine reads this setting as the number {n}. Flip them: four switches have 16 settings, and each matches its own number from 0 to 15. Module 2 explains how to read such a record.'), { h: t(head), w: sw.map((x) => (x ? 1 : 0)).join(''), n }),
      focus: 'model',
      state: { part, switches: sw },
    }];
  }
  if (part === 'algo') {
    const L = neighbourPasses(HEIGHTS), R = joinRounds(HEIGHTS);
    const frames: Frame<CM>[] = [{
      id: 'race-0',
      caption: fmt(bi('{h} На схеме стоят два ряда по 20 столбиков разной высоты, и в обоих рядах эти столбики перемешаны одинаково. Верхний ряд выстраивают по высоте, меняя местами соседние столбики, а нижний ряд выстраивают, сливая уже упорядоченные кусочки ряда. Нажимайте ▶ и следите за числом сравнений под каждым рядом.', '{h} The diagram has two rows of 20 columns of different heights, shuffled the same way in both rows. The top row is put in order by swapping neighbouring columns, and the bottom row by merging pieces of the row that are already in order. Press ▶ and watch the number of comparisons under each row.'), { h: t(head) }),
      focus: 'model',
      state: { part, race: { left: HEIGHTS, right: HEIGHTS, lc: 0, rc: 0, ldone: false, rdone: false } },
    }];
    const steps = Math.max(L.length, R.length);
    for (let i = 0; i < steps; i++) {
      const l = L[Math.min(i, L.length - 1)], r = R[Math.min(i, R.length - 1)];
      const ldone = i >= L.length - 1, rdone = i >= R.length - 1;
      frames.push({
        id: `race-${i + 1}`,
        caption: rdone && !ldone
          ? fmt(bi('Нижний ряд уже выстроен за {rc}, а на верхний ряд ушло {lc}, и он всё ещё не выстроен. На 20 столбиках разница заметна, а на миллионе столбиков она превращается в разницу между секундой и неделей; причину объясняют модули 9 и 10.', 'The bottom row is already in order after {rc}, while the top row has taken {lc} and is still not in order. On 20 columns the difference is noticeable, and on a million columns it becomes the difference between a second and a week; modules 9 and 10 explain why.'), { rc: cmp(r.cmp), lc: cmp(l.cmp) })
          : ldone && rdone
            ? fmt(bi('Оба ряда выстроены: на верхний ряд ушло {lc}, а на нижний {rc}.', 'Both rows are in order: the top row took {lc}, and the bottom row {rc}.'), { lc: cmp(l.cmp), rc: cmp(r.cmp) })
            : fmt(bi('После прохода {k} на верхний ряд ушло {lc}, а на нижний {rc}.', 'After pass {k} the top row has taken {lc}, and the bottom row {rc}.'), { k: i + 1, lc: cmp(l.cmp), rc: cmp(r.cmp) }),
        focus: 'model',
        state: { part, race: { left: l.arr, right: r.arr, lc: l.cmp, rc: r.cmp, ldone, rdone } },
      });
    }
    return frames;
  }
  if (part === 'map') {
    const lv = waveLevels(0);
    const max = Math.max(...lv);
    const frames: Frame<CM>[] = [{
      id: 'wave-0',
      caption: fmt(bi('{h} На схеме нарисованы девять остановок трамвая. Из депо в левом верхнем углу выходит волна: на каждом шаге она занимает все остановки, соседние с уже занятыми. Так сообщение расходится по связанным между собой машинам, и так же ищут кратчайший путь.', '{h} The diagram shows nine tram stops. A wave leaves the depot in the top left corner: at each step it takes every stop next to the stops it already holds. This is how a message spreads over linked machines, and how the shortest way is found.'), { h: t(head) }),
      focus: 'model',
      state: { part, wave: lv.map((x) => (x === 0 ? 0 : -1)) },
    }];
    for (let k = 1; k <= max; k++)
      frames.push({
        id: `wave-${k}`,
        caption: k === max
          ? fmt(bi('На шаге {k} волна дошла до самой дальней остановки. Число на каждой остановке показывает, за сколько перегонов до неё можно доехать из депо, и ни один другой путь не будет короче.', 'At step {k} the wave has reached the farthest stop. The number on each stop shows how many hops it takes to get there from the depot, and no other route is shorter.'), { k })
          : fmt(bi('На шаге {k} волна заняла остановки, от которых до депо {n}.', 'At step {k} the wave has taken the stops that are {n} from the depot.'), { k, n: count(k, ['перегон', 'перегона', 'перегонов'], ['hop', 'hops']) }),
        focus: 'model',
        state: { part, wave: lv.map((x) => (x <= k ? x : -1)) },
      });
    return frames;
  }
  const extra: Record<Part, Bi> = {
    info: bi('', ''),
    algo: bi('', ''),
    map: bi('', ''),
    prog: bi('Здесь вы научитесь видеть программу как цепочку состояний: условная машина покажет, какие значения лежат в памяти после каждой строки. А пока запомните, что все программы курса вы запускаете здесь же, на странице, как в уроке 1.1.', 'Here you will learn to see a program as a chain of states: a model machine will show which values sit in memory after each line. For now, remember that you run every program of the course right on the page, as in lesson 1.1.'),
    limits: bi('На схеме нарисована машина из правил, знакомая по уроку 1.3. В модуле 14 она получит своё настоящее имя и станет первой машиной, которую вы запрограммируете сами, а в модуле 15 вы докажете, что для неё есть вопросы без ответа.', 'The diagram shows the rule machine of lesson 1.3. In module 14 it gets its real name and becomes the first machine you program yourself, and in module 15 you will prove that it has questions with no answer.'),
    synth: bi('В последнем модуле все идеи курса соберутся в одну карту причин: кто от чьей работы оттолкнулся и почему каждая идея появилась в своё время.', 'In the last module all the ideas of the course come together into one map of causes: whose work each idea grew from and why it appeared when it did.'),
  };
  return [{ id: part, caption: bi(`${head.ru} ${extra[part].ru}`, `${head.en} ${extra[part].en}`), focus: 'model', state: { part } }];
}

const POS: Record<Part, [number, number]> = { info: [0, 0], prog: [1, 0], algo: [2, 0], limits: [0, 1], map: [1, 1], synth: [2, 1] };

export const mapScene: Scene<CM> = {
  id: 'csintro.course-map',
  title: bi('Карта курса: шесть районов города', 'The course map: six districts of the city'),
  summary: bi(
    'Шесть частей курса нарисованы как районы Брегенца-на-Лете. Выберите район, и рядом с картой появятся главный вопрос этой части и, если у части есть живая модель, сама модель, которую можно потрогать уже сейчас.',
    'The six parts of the course are drawn as districts of Bregenz-on-Lethe. Choose a district, and the main question of that part appears next to the map together with its living model, if the part has one, which you can try right now.',
  ),
  knobs: [
    { id: 'part', label: bi('Район', 'District'), kind: 'choice', default: 'info', options: DISTRICTS.map((d) => ({ id: d.id, label: d.place })) },
    ...[0, 1, 2, 3].map((i) => ({ id: `s${i}`, label: fmt(bi('Выключатель {k}', 'Switch {k}'), { k: i + 1 }), kind: 'toggle' as const, default: i === 0 || i === 2 || i === 3, group: bi('Выключатели Телеграфа', 'The Telegraph’s switches'), when: (p: Params) => p.part === 'info' })),
  ],
  cards: {
    ...Object.fromEntries(DISTRICTS.map((d) => [`d-${d.id}`, { title: d.name, what: d.question, who: fmt(bi('Часть охватывает {m}.', 'The part covers {m}.'), { m: t(modulesOf(d.modules)) }), whoLabel: bi('Где в курсе', 'Where in the course') }])),
    model: { title: bi('Живая модель района', 'The district’s living model'), what: bi('Район показывает маленькую модель главной идеи своей части. Настоящая подробная модель ждёт вас в модулях этой части.', 'The district shows a small model of its part’s main idea. The real, detailed model is waiting in the modules of that part.'), who: bi('Выберите район ручкой «Район», а модель трогайте выключателями Телеграфа над схемой или кнопкой ▶.', 'Choose a district with the District knob, and touch the model with the Telegraph’s switches above the diagram or with the ▶ button.'), whoLabel: bi('Как трогать', 'How to touch it') },
  },
  size: (n) => (n ? { w: 380, h: 600 } : { w: 860, h: 360 }),
  run: (p) => mapRun(p),
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const dw = n ? 116 : 140, dh = n ? 78 : 96;
    const ox = n ? 10 : 20, oy = n ? 20 : 40;
    for (const d of DISTRICTS) {
      const [cx, cy] = POS[d.id];
      const x = ox + cx * (dw + 8), y = oy + cy * (dh + 10);
      const on = d.id === st.part;
      g.append(el(`d-${d.id}`, mapScene, on ? 'dx-pop' : 'pale', rect(x, y, dw, dh, on ? 'box-ok' : 'box', 14), text(x + dw / 2, y + 26, t(d.place), 'dx-small', n ? 16 : 20, 'middle'), text(x + dw / 2, y + dh - 14, t(modulesOf(d.modules)), 'dx-small dx-muted', 0, 'middle')));
    }
    // the model panel
    const mx = n ? 30 : 500, my = n ? 230 : 40;
    const panel = el('model', mapScene, '', rect(mx - 20, my - 20, n ? 340 : 350, n ? 350 : 300, 'box', 12));
    g.append(panel);
    if (st.switches) {
      st.switches.forEach((on, i) => {
        const x = mx + 20 + i * 70;
        panel.append(rect(x, my + 60, 44, 90, 'box', 8), rect(x + 6, on ? my + 66 : my + 106, 32, 38, on ? 'box-ok' : 'box-proc', 6), text(x + 22, my + 175, on ? '1' : '0', 'dx-big dx-mono', 0, 'middle'));
      });
      panel.append(text(mx + 150, my + 230, `= ${st.switches.reduce((a, on) => a * 2 + (on ? 1 : 0), 0)}`, 'dx-big dx-mono', 0, 'middle'));
    } else if (st.race) {
      const row = (arr: number[], y: number, done: boolean, cmp: number, label: Bi) => {
        arr.forEach((h, i) => panel.append(rect(mx + i * 15, y - h * 4, 12, h * 4, done ? 'box-ok' : 'box-proc', 2)));
        panel.append(text(mx, y + 18, `${t(label)}: ${cmp}`, 'dx-small'));
      };
      row(st.race.left, my + 90, st.race.ldone, st.race.lc, bi('обмен соседей, сравнений', 'swapping neighbours, comparisons'));
      row(st.race.right, my + 220, st.race.rdone, st.race.rc, bi('слияние кусочков, сравнений', 'merging pieces, comparisons'));
    } else if (st.wave) {
      for (const [a, b] of LINKS) panel.append(line([mx + STOPS[a][0], my + STOPS[a][1]], [mx + STOPS[b][0], my + STOPS[b][1]], 'wire-thin'));
      STOPS.forEach(([x, y], i) => {
        const w = st.wave![i];
        panel.append(rect(mx + x - 14, my + y - 14, 28, 28, w < 0 ? 'box' : 'box-ok', 14));
        panel.append(text(mx + x, my + y + 5, w < 0 ? '' : String(w), 'dx-small dx-mono', 0, 'middle'));
      });
      panel.append(text(mx + 30, my + 16, t(bi('депо', 'depot')), 'dx-small dx-muted', 0, 'middle'));
    } else if (st.part === 'limits') {
      ['', '1', '0', '1', '1', ''].forEach((c, i) => {
        panel.append(rect(mx + 20 + i * 48, my + 100, 44, 44, c ? 'box-proc' : 'box', 4));
        if (c) panel.append(text(mx + 42 + i * 48, my + 130, c, 'dx-big dx-mono', 0, 'middle'));
      });
      panel.append(text(mx + 186, my + 175, t(bi('▲ А', '▲ A')), 'dx-big', 0, 'middle'));
    } else {
      panel.append(text(mx + 150, my + 130, t(st.part === 'prog' ? bi('print("Привет")', 'print("Hello")') : bi('Бэббидж → Тьюринг → …', 'Babbage → Turing → …')), 'dx-big dx-mono', 0, 'middle'));
    }
  },
  delta(_prev, next, c) {
    if (c.kind === 'param' && c.id === 'part') {
      const d = DISTRICTS.find((x) => x.id === c.value);
      return d ? fmt(bi('Вы перешли в район «{p}».', 'You have moved to the district “{p}”.'), { p: t(d.place) }) : null;
    }
    if (c.kind === 'param' && /^s\d$/.test(c.id)) {
      const sw = next[0].state.switches ?? [];
      return fmt(bi('Вы перевели один выключатель, и число стало {n}.', 'You have flipped one switch, and the number is now {n}.'), { n: sw.reduce((a, on) => a * 2 + (on ? 1 : 0), 0) });
    }
    return null;
  },
  done: bi('Загляните в каждый район: у Северной пристани устройте гонку до конца, а в Трамвайной сети дождитесь, пока волна дойдёт до последней остановки.', 'Look into every district: at North Wharf run the race to the end, and in the tram network wait until the wave reaches the last stop.'),
};
