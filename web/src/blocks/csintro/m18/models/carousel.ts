// csintro.carousel — «Карусель процессора» (plan, module 18, lesson 18.2).
// One processor and several programs: the editor, which sleeps until a key
// is pressed, the music player and background jobs that always want the
// processor. The kernel's scheduler gives the processor to the ready
// programs in turn, each for one quantum, as on a carousel; a program that
// waits for the disk steps off the carousel until its data arrives. At 5 ms
// the learner presses a key in the editor, and the counter measures how long
// the editor waits for its turn. The knobs set the quantum and the number of
// background jobs; the model is a plain round robin, simpler than the
// scheduler of a real kernel, and the lesson says so.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

export interface Slot {
  /** Start and end in milliseconds. */
  from: number;
  to: number;
  /** Who runs; null when nobody is ready. */
  who: string | null;
  /** Programs waiting for the disk during this slot. */
  waiting: string[];
  /** The ready queue after the slot. */
  queue: string[];
}

export interface CarouselState {
  slots: Slot[];
  shown: number;
  key: number;
  response: number | null;
}

export const KEY_AT = 5;
const EDITOR = 'editor';
const DOWNLOAD = 'download';
const BG = ['archiver', 'build', 'search', 'convert'];

export const NAMES: Record<string, Bi> = {
  editor: bi('Редактор', 'Editor'),
  download: bi('Загрузка', 'Download'),
  music: bi('Музыка', 'Music'),
  archiver: bi('Архиватор', 'Archiver'),
  build: bi('Сборка', 'Build'),
  search: bi('Поиск', 'Search'),
  convert: bi('Конвертер', 'Converter'),
};

/**
 * Round robin with a quantum of `q` ms: the editor sleeps until the key at
 * KEY_AT ms and then needs 1 ms; the download runs one quantum and then waits
 * `diskSlots` quanta for the disk; the music and `bg` background jobs always
 * want the processor. Returns the slots and the editor's response time.
 */
export function roundRobin(q: number, bg: number, disk: boolean, limit = 14): { slots: Slot[]; response: number | null } {
  const queue = ['music', ...(disk ? [DOWNLOAD] : []), ...BG.slice(0, bg)];
  const slots: Slot[] = [];
  let tNow = 0;
  let editorWoken = false;
  let editorDone = false;
  let response: number | null = null;
  let diskUntil = -1;
  for (let k = 0; k < limit && !(editorDone && slots.length >= 6); k++) {
    if (!editorWoken && tNow >= KEY_AT) {
      editorWoken = true;
      queue.push(EDITOR);
    }
    if (disk && diskUntil >= 0 && tNow >= diskUntil) {
      queue.push(DOWNLOAD);
      diskUntil = -1;
    }
    const who = queue.shift() ?? null;
    let dur = q;
    if (who === EDITOR) {
      dur = 1;
      response = tNow - KEY_AT;
      editorDone = true;
    }
    const waiting = diskUntil >= 0 ? [DOWNLOAD] : [];
    // The key comes during this slot: the editor wakes and joins the queue before the running program goes back to it.
    if (!editorWoken && KEY_AT < tNow + dur) {
      editorWoken = true;
      queue.push(EDITOR);
    }
    if (who === DOWNLOAD) diskUntil = tNow + dur + 3 * q;
    else if (who && who !== EDITOR) queue.push(who);
    slots.push({ from: tNow, to: tNow + dur, who, waiting: who === DOWNLOAD ? [] : waiting, queue: [...queue] });
    tNow += dur;
  }
  return { slots, response };
}

export function carouselFrames(p: Params): Frame<CarouselState>[] {
  const q = Number(p.quantum ?? 50);
  const bg = Number(p.bg ?? 2);
  const disk = p.disk !== false;
  const { slots, response } = roundRobin(q, bg, disk);
  return slots.map((s, i): Frame<CarouselState> => {
    const name = s.who ? t(NAMES[s.who]) : '';
    let caption: Bi;
    if (s.who === EDITOR) caption = fmt(bi('Очередь дошла до редактора: он получил процессор через {r} мс после нажатия клавиши, за 1 мс показал букву и снова уснул до следующего нажатия.', 'The turn came to the editor: it got the processor {r} ms after the key press, showed the letter in 1 ms and went back to sleep until the next press.'), { r: response ?? 0 });
    else if (s.who === DOWNLOAD) caption = fmt(bi('С {a} по {b} мс работает загрузка. Потом она просит ядро прочитать данные с диска и уходит с карусели: пока диск ищет данные, процессор ей не нужен, и её место занимают другие.', 'From {a} to {b} ms the download runs. Then it asks the kernel to read data from the disk and steps off the carousel: while the disk looks for the data, it needs no processor, and the others take its place.'), { a: s.from, b: s.to });
    else if (i === 0) caption = fmt(bi('Процессор один, а программ, которые хотят работать, несколько. Планировщик ядра даёт процессор по кругу, каждой на квант в {q} мс, и сейчас работает «{n}». Редактор спит: он ждёт нажатия клавиши, которое случится на {k}-й миллисекунде.', 'There is one processor and several programs that want to run. The kernel’s scheduler gives the processor round in turn, to each for a quantum of {q} ms, and “{n}” runs now. The editor is asleep: it waits for a key press, which will happen at the {k}th millisecond.'), { q, n: name, k: KEY_AT });
    else if (s.from <= KEY_AT && KEY_AT < s.to) caption = fmt(bi('На {k}-й миллисекунде вы нажали клавишу, и редактор проснулся. Но процессор сейчас у программы «{n}», и редактор встаёт в конец очереди.', 'At the {k}th millisecond you pressed a key, and the editor woke up. But the processor now belongs to “{n}”, and the editor joins the end of the queue.'), { k: KEY_AT, n: name });
    else caption = fmt(bi('С {a} по {b} мс работает «{n}», а остальные ждут в очереди. Квант кончился — и процессор переходит к следующей программе по кругу.', 'From {a} to {b} ms “{n}” runs while the others wait in the queue. When the quantum ends, the processor moves on to the next program in turn.'), { a: s.from, b: s.to, n: name });
    return { id: `s${i}`, focus: s.who === EDITOR ? 'editor' : 'cpu', caption, state: { slots, shown: i, key: KEY_AT, response } };
  });
}

export const carouselScene: Scene<CarouselState> = {
  id: 'csintro.carousel',
  title: bi('Карусель процессора', 'The processor carousel'),
  summary: bi('Один процессор и несколько программ: музыка, загрузка, фоновые задачи и редактор, в котором вы печатаете. Планировщик даёт процессор по кругу, каждой программе на квант времени. Посмотрите, сколько редактор ждёт после нажатия клавиши и как это зависит от длины кванта и числа программ.', 'One processor and several programs: music, a download, background jobs and the editor you type in. The scheduler gives the processor round in turn, to each program for a quantum of time. See how long the editor waits after a key press and how this depends on the length of the quantum and the number of programs.'),
  legend: [
    { cls: 'sw-run', text: bi('у программы сейчас процессор', 'the program has the processor now') },
    { cls: 'sw-idle', text: bi('программа ждёт диск и в очереди не стоит', 'the program waits for the disk and is not in the queue') },
  ],
  knobs: [
    { id: 'quantum', label: bi('Длина кванта', 'Length of the quantum'), kind: 'choice', default: '50', options: ['10', '50', '200'].map((x) => ({ id: x, label: bi(`${x} мс`, `${x} ms`) })) },
    { id: 'bg', label: bi('Сколько фоновых задач хотят процессор', 'How many background jobs want the processor'), kind: 'choice', default: '2', options: ['0', '1', '2', '4'].map((x) => ({ id: x, label: bi(x, x) })) },
    { id: 'disk', label: bi('Загрузка ждёт диск', 'The download waits for the disk'), kind: 'toggle', default: true },
  ],
  asks: [{
    id: 'long',
    prompt: bi('Квант стал 200 мс. Как изменится время, через которое редактор ответит на клавишу?', 'The quantum is now 200 ms. How will the time the editor takes to answer a key change?'),
    options: [{ id: 'longer', text: bi('Станет больше: каждой программе впереди достанется по 200 мс', 'It grows: each program ahead gets 200 ms') }, { id: 'same', text: bi('Не изменится: число программ то же', 'It stays the same: the number of programs is the same') }, { id: 'shorter', text: bi('Станет меньше: переключений будет меньше', 'It shrinks: there will be fewer switches') }],
    trigger: (c) => c.kind === 'param' && c.id === 'quantum' && c.value === '200',
    resolve: () => 'longer',
    why: bi('Редактор ждёт, пока свои кванты отработают все, кто стоит в очереди перед ним, поэтому ожидание растёт вместе с квантом. Короткий квант даёт быстрый отклик, но больше времени уходит на переключения.', 'The editor waits until everyone ahead of it in the queue has used their quanta, so the wait grows with the quantum. A short quantum gives a quick response, but more time goes into switching.'),
  }],
  cards: {
    cpu: { title: bi('Процессор', 'The processor'), what: bi('В каждый момент он выполняет команды одной программы. Чтобы казалось, что работают все сразу, ядро быстро переключает его между программами.', 'At each moment it executes the instructions of one program. To make it look as if all run at once, the kernel switches it quickly between programs.'), who: bi('В модели одно ядро процессора; у настоящих процессоров ядер несколько, и у каждого своя карусель.', 'The model has one processor core; real processors have several cores, and each has a carousel of its own.'), whoLabel: bi('Где встречается', 'Where you meet it') },
    queue: { title: bi('Очередь готовых программ', 'The queue of ready programs'), what: bi('Программы, которые хотят процессор и ждут своей очереди. Программа, которая ждёт диск или клавишу, в очереди не стоит.', 'Programs that want the processor and wait for their turn. A program waiting for the disk or a key is not in the queue.'), who: bi('В Linux состояние программы показывает `ps`: R — готова или работает, S — спит и ждёт события.', 'In Linux `ps` shows a program’s state: R — ready or running, S — asleep, waiting for an event.'), whoLabel: bi('Как посмотреть', 'How to look') },
    editor: { title: bi('Редактор', 'The editor'), what: bi('Почти всё время спит и просыпается от нажатия клавиши; ему нужна миллисекунда, но получить её он может только в свою очередь.', 'It sleeps almost all the time and wakes on a key press; it needs a millisecond, but it can get it only in its turn.'), who: bi('Время от нажатия до ответа — то, что человек чувствует как отзывчивость.', 'The time from the press to the answer is what a person feels as responsiveness.'), whoLabel: bi('Почему важно', 'Why it matters') },
    time: { title: bi('Лента времени', 'The timeline'), what: bi('Кто владел процессором в каждый отрезок времени.', 'Who owned the processor in each stretch of time.'), who: bi('Растёт с каждым квантом.', 'It grows with each quantum.'), whoLabel: bi('Как меняется', 'How it changes') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 440 } : { w: 860, h: 300 }),
  run: (p) => carouselFrames(p),
  draw(g, f, v) {
    const s = f.state;
    const cur = s.slots[s.shown];
    // the processor
    g.append(el('cpu', carouselScene, '', rect(14, 14, 170, 70, 'box-proc', 8), text(99, 38, t(bi('Процессор', 'Processor')), 'dx-big', 0, 'middle'), text(99, 62, cur.who ? t(NAMES[cur.who]) : '—', 'dx-big', 0, 'middle')));
    // the queue
    const qx = v.narrow ? 14 : 214, qy = v.narrow ? 104 : 14;
    const qg = el('queue', carouselScene, '');
    qg.append(text(qx, qy + 12, t(bi('Очередь готовых', 'Ready queue')), 'dx-small dx-muted'));
    cur.queue.forEach((w, i) => qg.append(rect(qx + i * 92, qy + 20, 86, 30, w === 'editor' ? 'box-ok' : 'box', 4), text(qx + i * 92 + 43, qy + 40, t(NAMES[w]), 'dx-small', 0, 'middle')));
    if (cur.waiting.length) qg.append(text(qx, qy + 70, t(fmt(bi('ждёт диск: {w}', 'waiting for the disk: {w}'), { w: cur.waiting.map((w) => t(NAMES[w])).join(', ') })), 'dx-small dx-muted'));
    g.append(qg);
    // the timeline
    const ty = v.narrow ? 220 : 130;
    const end = s.slots[s.slots.length - 1].to;
    const w = v.narrow ? 352 : 830;
    const sc = (x: number) => 14 + (x / end) * w;
    const tg = el('time', carouselScene, '');
    tg.append(text(14, ty - 8, t(bi('Кто владел процессором', 'Who owned the processor')), 'dx-small dx-muted'));
    s.slots.slice(0, s.shown + 1).forEach((sl, i) => {
      const x = sc(sl.from), x2 = sc(sl.to);
      tg.append(rect(x, ty, Math.max(2, x2 - x - 1), 34, sl.who === 'editor' ? 'box-ok' : i === s.shown ? 'box-warn' : 'box', 2));
      if (x2 - x > 40 && sl.who) tg.append(text((x + x2) / 2, ty + 22, t(NAMES[sl.who]), 'dx-small', 0, 'middle'));
    });
    tg.append(line([sc(s.key), ty - 4], [sc(s.key), ty + 42], 'wire-err'), text(sc(s.key) + 4, ty + 56, t(bi('клавиша', 'key')), 'dx-small'));
    g.append(tg);
    const ey = v.narrow ? 330 : 230;
    const editorRan = s.slots.slice(0, s.shown + 1).some((x) => x.who === 'editor');
    g.append(el('editor', carouselScene, '', text(14, ey, t(editorRan ? fmt(bi('Редактор ответил через {r} мс после нажатия', 'The editor answered {r} ms after the press'), { r: s.response ?? 0 }) : s.slots[s.shown].to > s.key ? bi('Редактор проснулся и ждёт своей очереди', 'The editor woke up and waits for its turn') : bi('Редактор спит до нажатия клавиши', 'The editor sleeps until a key press')), 'dx-big')));
  },
  delta: (_a, _b, c) => (c.kind === 'param' ? bi('Карусель запустилась заново с новыми настройками, а клавиша снова нажимается на 5-й миллисекунде.', 'The carousel started again with the new settings, and the key is again pressed at the 5th millisecond.') : null),
  done: bi('Сравните отклик редактора при кванте 10 и 200 мс и при четырёх фоновых задачах. Потом выключите ожидание диска и посмотрите, как загрузка начинает занимать процессор наравне со всеми.', 'Compare the editor’s response with a quantum of 10 and of 200 ms and with four background jobs. Then switch off the disk wait and see the download start taking the processor like everyone else.'),
};
