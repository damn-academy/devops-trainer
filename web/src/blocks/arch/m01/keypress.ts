// arch.m01.keypress — «Путь нажатия» (lesson arch.keypress-journey). One
// press of the key A travels through the machines of a computer: the
// keyboard controller scans its matrix of rows and columns and finds the
// closed contact, waits out the contact bounce, packs the key number into a
// small envelope, the envelope waits for the computer's USB poll and flies
// down the cable, the USB controller rings the processor's bell (an
// interrupt), the driver turns the key number into a letter and queues it,
// the editor takes it, the graphics card draws it into the screen's memory,
// and the monitor's refresh line runs down the rows until it reaches the row
// with the word. Three bars under the drawing show where the milliseconds
// went; the knobs change the USB poll rate (125 or 1000 Hz) and the monitor's
// refresh rate (60 or 144 Hz).
//
// The model's numbers: the keyboard controller scans its matrix once a
// millisecond (a model assumption; on average the press waits half of that),
// the contact bounce is waited out for 5 ms (QMK's default debounce time),
// the wait for the USB poll and for the next frame is half of the period on
// average because the press comes at a random moment, the interrupt and the
// driver take 0.05 ms, the editor 1 ms and the drawing 0.5 ms (model values),
// and the refresh line reaches the middle of the screen in half a frame.
// The model shows a USB keyboard with polling, not every kind of keyboard,
// and no buffering in the operating system's window system; the lesson says
// so, and names Dan Luu's measured end-to-end latencies for real machines.

import { bi, fmt, t, type Bi } from '../../../core/i18n';
import type { Obj } from '../../../engine/scene';
import '../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../deep/explainers/kit';
import './kinds';
import { ms } from './util';

export const KEYS = ['Q', 'W', 'E', 'R', 'A', 'S', 'D', 'F', 'Z', 'X', 'C', 'V'];
/** The pressed key A: row 2, column 1 of the matrix (zero-based [1, 0]). */
const KEY_A: [number, number] = [1, 0];
/** The key number of A in the USB keyboard usage table (HID Usage Tables, Keyboard/Keypad page: a and A = 4). */
export const USAGE_A = 4;

export interface Times {
  scan: number;
  debounce: number;
  poll: number;
  irq: number;
  program: number;
  draw: number;
  frame: number;
  wait: number;
  scanout: number;
  kbd: number;
  pc: number;
  mon: number;
  total: number;
}

/** The milliseconds of every part of the path for a USB poll rate and a refresh rate, in Hz. */
export function keypressTimes(usb: number, hz: number): Times {
  const scan = 0.5, debounce = 5, irq = 0.05, program = 1, draw = 0.5;
  const poll = 1000 / usb / 2;
  const frame = 1000 / hz;
  const wait = frame / 2, scanout = frame / 2;
  const kbd = scan + debounce + poll, pc = irq + program + draw, mon = wait + scanout;
  return { scan, debounce, poll, irq, program, draw, frame, wait, scanout, kbd, pc, mon, total: kbd + pc + mon };
}

export const STEPS = ['press', 'scan', 'debounce', 'report', 'poll', 'wire', 'irq', 'driver', 'program', 'draw', 'wait', 'scanout', 'done'] as const;
export type StepId = (typeof STEPS)[number];

export interface KState {
  k: number;
  usb: number;
  hz: number;
  times: Times;
}

const at = (id: StepId) => STEPS.indexOf(id);

export function keypressRun(p: Params): Frame<KState>[] {
  const usb = Number(p.usb ?? 125) || 125;
  const hz = Number(p.hz ?? 60) || 60;
  const x = keypressTimes(usb, hz);
  const v = (b: Bi, o: Record<string, string | number> = {}) => fmt(b, o);
  const m = (n: number) => t(ms(n));
  const caps: Record<StepId, Bi> = {
    press: bi(
      'Палец нажал клавишу A, и под ней замкнулся контакт. Клавиши соединены сеткой из строк и столбцов, поэтому нажатие соединило одну строку с одним столбцом, но сама клавиатура этого ещё не заметила.',
      'A finger has pressed the key A, and a contact under it has closed. The keys are wired as a grid of rows and columns, so the press has joined one row to one column, but the keyboard has not noticed it yet.',
    ),
    scan: v(bi(
      'Контроллер клавиатуры по очереди подаёт импульс на каждую строку и смотрит, в каком столбце этот импульс появится. На второй строке импульс прошёл в первый столбец, значит, нажата клавиша A. В модели контроллер обходит сетку раз в миллисекунду, поэтому в среднем находит нажатие через {t}.',
      'The keyboard controller sends a pulse into each row in turn and watches which column the pulse comes out of. On the second row the pulse has come out of the first column, so the key A is pressed. In the model the controller goes over the grid once a millisecond, so on average it finds the press after {t}.',
    ), { t: m(x.scan) }),
    debounce: v(bi(
      'Металлический контакт, когда замыкается, несколько раз подпрыгивает, и без защиты одно нажатие превратилось бы в несколько букв. Поэтому контроллер ждёт {t}, пока контакт не перестанет дребезжать: столько ждёт по умолчанию, например, прошивка клавиатур QMK.',
      'A metal contact bounces several times as it closes, and without protection one press would turn into several letters. So the controller waits {t} for the contact to stop bouncing: that is how long the QMK keyboard firmware, for example, waits by default.',
    ), { t: m(x.debounce) }),
    report: bi(
      'Контроллер кладёт в маленький конверт номер клавиши A, который ей даёт стандарт USB, то есть число 4. Буквы «a» в конверте нет: какую букву означает эта клавиша, решит компьютер по своей раскладке.',
      'The controller puts the number the USB standard gives the key A, the number 4, into a small envelope. There is no letter “a” in the envelope: the computer decides which letter the key stands for, by its own keyboard layout.',
    ),
    poll: v(bi(
      'Клавиатура USB не отправляет конверт, когда захочет: компьютер сам опрашивает её {usb} раз в секунду, то есть раз в {per}. Конверт ждёт ближайшего опроса, а нажатие приходится на случайный момент, поэтому в среднем ожидание занимает половину этого промежутка, {t}.',
      'A USB keyboard does not send the envelope whenever it likes: the computer polls it {usb} times a second, that is, once every {per}. The envelope waits for the next poll, and a press comes at a random moment, so on average the wait takes half of that interval, {t}.',
    ), { usb, per: m(1000 / usb), t: m(x.poll) }),
    wire: bi(
      'Компьютер спросил клавиатуру, есть ли новости, и конверт ушёл по кабелю в контроллер USB системного блока. Сама передача занимает сотые доли миллисекунды, поэтому в модели она не добавляет времени.',
      'The computer has asked the keyboard for news, and the envelope has gone down the cable to the USB controller of the computer. The transfer itself takes hundredths of a millisecond, so in the model it adds no time.',
    ),
    irq: bi(
      'Контроллер USB звонит в звонок процессора. Процессор откладывает программу, которую выполнял, запоминает, где остановился, и переходит к программе, которая обслуживает клавиатуру. Такой звонок называется прерыванием: устройство прерывает текущую работу процессора, чтобы тот занялся этим устройством.',
      'The USB controller rings the processor’s bell. The processor sets aside the program it was running, remembers where it stopped and switches to the program that serves the keyboard. Such a bell is called an interrupt: a device interrupts the processor’s current work so that the processor attends to that device.',
    ),
    driver: v(bi(
      'Программа, которая обслуживает клавиатуру, называется драйвером. Она находит номер 4 в таблице раскладки, превращает его в букву «a» и кладёт букву в очередь ввода, а процессор возвращается к отложенной программе с того места, где остановился. Прерывание и драйвер вместе заняли около {t}.',
      'The program that serves the keyboard is called a driver. It looks up the number 4 in the layout table, turns it into the letter “a” and puts the letter into the input queue, and the processor goes back to the program it set aside, at the place where it stopped. The interrupt and the driver together took about {t}.',
    ), { t: m(x.irq) }),
    program: v(bi(
      'Редактор текста берёт букву из очереди и дописывает её к слову: было «dat», стало «data». В модели на это уходит {t}.',
      'The text editor takes the letter from the queue and adds it to the word: “dat” becomes “data”. In the model this takes {t}.',
    ), { t: m(x.program) }),
    draw: v(bi(
      'Видеокарта рисует новую букву точка за точкой в памяти, где хранится изображение экрана, и тратит на это {t}. На мониторе буквы ещё нет, потому что монитор показывает содержимое этой памяти кадр за кадром, а текущий кадр он начал рисовать раньше.',
      'The graphics card draws the new letter dot by dot into the memory that holds the picture of the screen, and spends {t} on it. The monitor does not show the letter yet, because it shows that memory frame by frame, and it began the current frame earlier.',
    ), { t: m(x.draw) }),
    wait: v(bi(
      'Монитор обновляет изображение {hz} раз в секунду, то есть каждые {f}. Текущий кадр он уже рисует без новой буквы, поэтому буква ждёт начала следующего кадра, в среднем полкадра, то есть {t}.',
      'The monitor refreshes the picture {hz} times a second, that is, every {f}. It is already drawing the current frame without the new letter, so the letter waits for the next frame to begin, on average half a frame, {t}.',
    ), { hz, f: m(x.frame), t: m(x.wait) }),
    scanout: v(bi(
      'Начался новый кадр. Монитор рисует строки сверху вниз, и до середины экрана, где стоит слово, линия обновления доходит ещё за полкадра, то есть за {t}. Только теперь на экране появилась буква «a».',
      'A new frame has begun. The monitor draws the rows from top to bottom, and the refresh line reaches the middle of the screen, where the word is, after another half a frame, {t}. Only now does the letter “a” appear on the screen.',
    ), { t: m(x.scanout) }),
    done: v(bi(
      'От нажатия до буквы прошло {tot}: клавиатура заняла {k}, компьютер {c}, а монитор {mo}. Большая часть этого времени ушла не на работу, а на ожидание: опроса клавиатуры и очередного кадра монитора.',
      '{tot} passed from the press to the letter: the keyboard took {k}, the computer {c} and the monitor {mo}. Most of that time went not into work but into waiting: for the keyboard poll and for the monitor’s next frame.',
    ), { tot: m(x.total), k: m(x.kbd), c: m(x.pc), mo: m(x.mon) }),
  };
  const focus: Record<StepId, string> = { press: 'kbd', scan: 'kbd', debounce: 'ctrl', report: 'env', poll: 'env', wire: 'cable', irq: 'bell', driver: 'queue', program: 'prog', draw: 'gpu', wait: 'screen', scanout: 'screen', done: 'total' };
  return STEPS.map((id, k) => ({ id, caption: caps[id], focus: focus[id], state: { k, usb, hz, times: x } }));
}

/** The part of a bar filled by step k: the keyboard, the computer and the monitor, in milliseconds. */
export function elapsed(s: KState): { kbd: number; pc: number; mon: number } {
  const x = s.times, k = s.k;
  const kbd = (k >= at('scan') ? x.scan : 0) + (k >= at('debounce') ? x.debounce : 0) + (k >= at('poll') ? x.poll : 0);
  const pc = (k >= at('driver') ? x.irq : 0) + (k >= at('program') ? x.program : 0) + (k >= at('draw') ? x.draw : 0);
  const mon = (k >= at('wait') ? x.wait : 0) + (k >= at('scanout') ? x.scanout : 0);
  return { kbd, pc, mon };
}

const card = (title: Bi, what: Bi, who: Bi, see?: string): Card => ({ title, what, who, ...(see ? { see } : {}) });

const CARDS: Record<string, Card> = {
  kbd: card(bi('Клавиатура и её сетка контактов', 'The keyboard and its grid of contacts'), bi('Под клавишами лежит сетка из проводов, которые идут строками и столбцами. Нажатая клавиша замыкает одну строку с одним столбцом, а пунктирная рамка показывает строку, в которую контроллер сейчас подаёт импульс.', 'Under the keys lies a grid of wires, rows and columns. A pressed key joins one row to one column, and the dashed frame shows the row the controller is sending a pulse into now.'), bi('Сетку проектирует производитель клавиатуры, а обходит её контроллер клавиатуры.', 'The keyboard maker designs the grid, and the keyboard controller goes over it.')),
  ctrl: card(bi('Контроллер клавиатуры', 'The keyboard controller'), bi('Маленький процессор внутри клавиатуры. Он обходит сетку, ждёт, пока контакт перестанет дребезжать, и отвечает компьютеру, когда тот спрашивает о новых нажатиях.', 'A small processor inside the keyboard. It goes over the grid, waits for a contact to stop bouncing and answers the computer when the computer asks about new presses.'), bi('Его программу, прошивку, пишет производитель клавиатуры; открытая прошивка QMK работает на многих самодельных клавиатурах.', 'Its program, the firmware, is written by the keyboard maker; the open QMK firmware runs on many home-built keyboards.')),
  env: card(bi('Конверт с номером клавиши', 'The envelope with the key number'), bi('Короткое сообщение, в котором лежит номер нажатой клавиши по стандарту USB. У клавиши A этот номер равен 4. Буквы в сообщении нет, её выберет компьютер по раскладке.', 'A short message that holds the number of the pressed key by the USB standard. For the key A that number is 4. There is no letter in the message; the computer picks it by the keyboard layout.'), bi('Сообщение собирает контроллер клавиатуры, а номера клавиш записаны в таблицах стандарта USB.', 'The keyboard controller builds the message, and the key numbers are written in the tables of the USB standard.')),
  cable: card(bi('Кабель USB', 'The USB cable'), bi('По кабелю конверт уходит в компьютер, но только тогда, когда компьютер сам спросит. Пока конверт ждёт опроса, рядом с ним пересыпаются песочные часы.', 'The envelope goes down the cable to the computer, but only when the computer asks. While the envelope waits for the poll, an hourglass runs next to it.'), bi('Частоту опроса задаёт компьютер, и её меняет ручка «Частота опроса клавиатуры».', 'The computer sets the poll rate, and the knob “Keyboard poll rate” changes it.')),
  glass: card(bi('Ожидание опроса', 'Waiting for the poll'), bi('Песочные часы показывают, как конверт ждёт, пока компьютер спросит клавиатуру о новостях. При 125 опросах в секунду промежуток между опросами равен 8 мс, а при 1000 опросах он равен 1 мс.', 'The hourglass shows the envelope waiting for the computer to ask the keyboard for news. At 125 polls a second the gap between polls is 8 ms, and at 1000 polls it is 1 ms.'), bi('Ручка «Частота опроса клавиатуры».', 'The knob “Keyboard poll rate”.')),
  pc: card(bi('Системный блок', 'The computer'), bi('Внутри работают контроллер USB, процессор, программы и видеокарта. Всё, что происходит здесь с одной буквой, занимает меньше двух миллисекунд.', 'Inside work the USB controller, the processor, the programs and the graphics card. Everything that happens here to one letter takes less than two milliseconds.'), bi('Собирает производитель компьютера из микросхем разных производителей.', 'The computer maker builds it from chips of different makers.')),
  usbh: card(bi('Контроллер USB', 'The USB controller'), bi('Микросхема, которая по расписанию опрашивает устройства USB. Получив конверт, она звонит в звонок процессора.', 'A chip that polls the USB devices on a schedule. When it gets an envelope, it rings the processor’s bell.'), bi('Расписание опроса ему задаёт операционная система.', 'The operating system gives it the poll schedule.')),
  cpu: card(bi('Процессор', 'The processor'), bi('Выполняет программы одну команду за другой. Когда звенит звонок, процессор откладывает текущую программу и переходит к программе, которая обслуживает устройство.', 'Runs programs one instruction after another. When the bell rings, the processor sets the current program aside and switches to the program that serves the device.'), bi('Как он устроен внутри, курс разбирает в частях 2–4.', 'Parts 2–4 of the course take it apart.')),
  bell: card(bi('Звонок: прерывание', 'The bell: an interrupt'), bi('Сигнал от устройства, который заставляет процессор отложить текущую работу и заняться устройством. Когда звонок горит, процессор выполняет программу обслуживания клавиатуры.', 'A signal from a device that makes the processor set aside its current work and attend to the device. While the bell is lit, the processor runs the program that serves the keyboard.'), bi('Подробно прерывания разбирает модуль 13.', 'Module 13 takes interrupts apart in detail.'), 'cat /proc/interrupts'),
  queue: card(bi('Очередь ввода', 'The input queue'), bi('Буквы, которые драйвер получил от клавиатуры, но программа ещё не забрала. Драйвер кладёт букву в конец очереди, а программа берёт её из начала.', 'Letters the driver got from the keyboard and the program has not taken yet. The driver puts a letter at the end of the queue, and the program takes it from the front.'), bi('Очередь ведёт операционная система.', 'The operating system keeps the queue.')),
  prog: card(bi('Редактор текста', 'The text editor'), bi('Программа, в которой вы печатаете. Она берёт букву из очереди, дописывает её к тексту и просит нарисовать текст заново.', 'The program you type in. It takes the letter from the queue, adds it to the text and asks for the text to be drawn again.'), bi('Любая программа, которая ждёт ввода с клавиатуры.', 'Any program that waits for keyboard input.')),
  gpu: card(bi('Видеокарта', 'The graphics card'), bi('Рисует изображение экрана в своей памяти точка за точкой. Монитор потом кадр за кадром читает эту память и показывает её.', 'Draws the picture of the screen into its own memory dot by dot. The monitor then reads that memory frame by frame and shows it.'), bi('Подробно видеокарту разбирают модули 22 и 28.', 'Modules 22 and 28 take the graphics card apart in detail.')),
  screen: card(bi('Монитор', 'The monitor'), bi('Обновляет изображение строка за строкой сверху вниз. Яркая линия показывает строку, которую монитор рисует сейчас. Буква появится, только когда линия дойдёт до её строки в новом кадре.', 'Refreshes the picture row by row from top to bottom. The bright line shows the row the monitor is drawing now. The letter appears only when the line reaches its row in a new frame.'), bi('Частоту обновления меняет ручка «Частота обновления монитора».', 'The knob “Monitor refresh rate” changes the refresh rate.')),
  'bar-kbd': card(bi('Время клавиатуры', 'The keyboard’s time'), bi('Обход сетки, подавление дребезга и ожидание опроса USB. Больше всего здесь зависит от частоты опроса.', 'Going over the grid, waiting out the bounce and waiting for the USB poll. The poll rate matters most here.'), bi('Считает модель по ручке «Частота опроса клавиатуры».', 'The model counts it from the knob “Keyboard poll rate”.')),
  'bar-pc': card(bi('Время компьютера', 'The computer’s time'), bi('Прерывание, драйвер, редактор и рисование буквы. Вся эта работа занимает меньше двух миллисекунд.', 'The interrupt, the driver, the editor and drawing the letter. All this work takes less than two milliseconds.'), bi('Значения в модели условные и постоянные.', 'The values in the model are illustrative and fixed.')),
  'bar-mon': card(bi('Время монитора', 'The monitor’s time'), bi('Ожидание нового кадра и проход линии обновления до строки с буквой. В среднем вместе это один кадр.', 'Waiting for a new frame and the refresh line’s way down to the row with the letter. Together that is one frame on average.'), bi('Считает модель по ручке «Частота обновления монитора».', 'The model counts it from the knob “Monitor refresh rate”.')),
  total: card(bi('Вся задержка', 'The whole delay'), bi('Это сумма трёх полос, то есть всё время от нажатия клавиши до появления буквы на экране.', 'The sum of the three bars: from the key press to the letter on the screen.'), bi('Считает модель.', 'The model counts it.')),
};

interface Lay {
  kbd: [number, number, number, number];
  ctrl: [number, number, number, number];
  cable: [[number, number], [number, number]];
  pc: [number, number, number, number];
  usbh: [number, number, number, number];
  cpu: [number, number, number, number];
  bell: [number, number];
  queue: [number, number, number, number];
  prog: [number, number, number, number];
  gpu: [number, number, number, number];
  video: [[number, number], [number, number]];
  screen: [number, number, number, number];
  env: { report: [number, number]; poll: [number, number]; wire: [number, number] };
  glass: [number, number];
  bars: { x: number; y: number; w: number; row: boolean };
  total: [number, number];
}

const WIDE: Lay = {
  kbd: [20, 40, 210, 130], ctrl: [30, 190, 190, 30], cable: [[220, 205], [335, 250]],
  pc: [320, 20, 300, 290], usbh: [335, 235, 140, 30], cpu: [335, 70, 140, 56], bell: [448, 78],
  queue: [490, 70, 120, 50], prog: [490, 135, 120, 50], gpu: [490, 200, 120, 56], video: [[610, 228], [660, 190]],
  screen: [650, 30, 235, 200],
  env: { report: [40, 230], poll: [215, 140], wire: [345, 150] }, glass: [300, 120],
  bars: { x: 20, y: 335, w: 860, row: false }, total: [650, 260],
};
const NARROW: Lay = {
  kbd: [10, 10, 190, 120], ctrl: [10, 140, 190, 28], cable: [[105, 168], [95, 250]],
  pc: [10, 200, 370, 260], usbh: [20, 250, 160, 30], cpu: [20, 300, 160, 56], bell: [155, 308],
  queue: [200, 215, 170, 50], prog: [200, 275, 170, 50], gpu: [200, 340, 170, 56], video: [[285, 396], [240, 480]],
  screen: [70, 480, 250, 200],
  env: { report: [215, 60], poll: [215, 130], wire: [40, 380] }, glass: [300, 30],
  bars: { x: 10, y: 700, w: 370, row: true }, total: [10, 840],
};

export const keypressScene: Scene<KState> = {
  id: 'arch.m01.keypress',
  title: bi('Путь нажатия', 'The path of a keypress'),
  summary: bi(
    'Слева клавиатура с сеткой контактов, в середине системный блок в разрезе, справа монитор, а внизу три полосы: сколько миллисекунд заняли клавиатура, компьютер и монитор. Конверт переносит номер клавиши, звонок на процессоре означает прерывание, а яркая линия на мониторе показывает строку, которую монитор рисует сейчас.',
    'On the left is the keyboard with its grid of contacts, in the middle the computer cut open, on the right the monitor, and at the bottom three bars show how many milliseconds the keyboard, the computer and the monitor took. The envelope carries the key number, the bell on the processor means an interrupt, and the bright line on the monitor shows the row the monitor is drawing now.',
  ),
  knobs: [
    { id: 'usb', label: bi('Частота опроса клавиатуры', 'Keyboard poll rate'), kind: 'choice', default: '125', group: bi('Клавиатура', 'The keyboard'), options: [{ id: '125', label: bi('125 раз в секунду', '125 times a second') }, { id: '1000', label: bi('1000 раз в секунду', '1000 times a second') }] },
    { id: 'hz', label: bi('Частота обновления монитора', 'Monitor refresh rate'), kind: 'choice', default: '60', group: bi('Монитор', 'The monitor'), options: [{ id: '60', label: bi('60 кадров в секунду', '60 frames a second') }, { id: '144', label: bi('144 кадра в секунду', '144 frames a second') }] },
  ],
  asks: [
    {
      id: 'usb-1000',
      prompt: bi(
        'Частоту опроса клавиатуры подняли с 125 до 1000 раз в секунду, то есть в восемь раз, а монитор остался прежним. Как изменится вся задержка от нажатия до буквы?',
        'The keyboard poll rate goes up from 125 to 1000 times a second, eight times higher, and the monitor stays the same. How will the whole delay from the press to the letter change?',
      ),
      options: [
        { id: 'x8', text: bi('Уменьшится примерно в восемь раз, как и промежуток между опросами', 'It will shrink about eight times, like the gap between polls') },
        { id: 'lt', text: bi('Уменьшится меньше чем на пятую часть', 'It will shrink by less than a fifth') },
        { id: 'same', text: bi('Не изменится, потому что опрос не влияет на задержку', 'It will not change, because the poll does not affect the delay') },
      ],
      trigger: (c) => c.kind === 'param' && c.id === 'usb' && c.value === '1000',
      resolve: (f) => {
        const s = (f[0] as Frame<KState>).state;
        const before = keypressTimes(125, s.hz).total, after = s.times.total;
        return after <= before / 4 ? 'x8' : after >= before - 0.01 ? 'same' : after > before * 0.8 ? 'lt' : 'x8';
      },
      why: bi(
        'Опрос стал чаще, и ожидание конверта сократилось с 4 мс до 0,5 мс в среднем. Но подавление дребезга и ожидание кадра монитора остались прежними, а они занимают большую часть пути, поэтому вся задержка уменьшилась лишь на 3,5 мс.',
        'The poll became more frequent, and the envelope’s wait shrank from 4 ms to 0.5 ms on average. But the debounce and the wait for the monitor’s frame stayed the same, and they take most of the path, so the whole delay shrank by only 3.5 ms.',
      ),
    },
  ],
  cards: CARDS,
  autoplay: true,
  firstTouch: 'knob-usb',
  firstTouchLabel: bi('Сделайте опрос чаще', 'Make the poll faster'),
  size: (n) => (n ? { w: 390, h: 860 } : { w: 900, h: 450 }),
  run: (p) => keypressRun(p),
  objects(f, v) {
    const L = v.narrow ? NARROW : WIDE;
    const s = f.state, k = s.k;
    const x = s.times;
    const out: Obj[] = [];
    const lit = (id: StepId) => k >= at(id);
    out.push({ key: 'kbd', kind: 'arch-kbd', x: L.kbd[0], y: L.kbd[1], w: L.kbd[2], h: L.kbd[3], label: t(bi('клавиатура', 'keyboard')), props: { keys: KEYS, pressed: KEY_A, scan: k === at('scan') ? KEY_A[0] : -1 }, card: 'kbd' });
    out.push({ key: 'ctrl', kind: 'chip', x: L.ctrl[0], y: L.ctrl[1], w: L.ctrl[2], h: L.ctrl[3], label: t(bi('контроллер клавиатуры', 'keyboard controller')), props: { fam: k === at('debounce') ? 'flow' : 'node' }, card: 'ctrl' });
    out.push({ key: 'cable', kind: 'line', props: { pa: L.cable[0], pb: L.cable[1] }, state: k === at('wire') ? 'live' : 'wire', card: 'cable' });
    out.push({ key: 'pc', kind: 'box', x: L.pc[0], y: L.pc[1], w: L.pc[2], h: L.pc[3], label: t(bi('системный блок', 'the computer')), props: { fam: 'neutral' }, card: 'pc' });
    out.push({ key: 'usbh', kind: 'chip', x: L.usbh[0], y: L.usbh[1], w: L.usbh[2], h: L.usbh[3], label: t(bi('контроллер USB', 'USB controller')), props: { fam: lit('wire') && k <= at('irq') ? 'flow' : 'node' }, card: 'usbh' });
    const busy = k === at('irq') || k === at('driver');
    out.push({ key: 'cpu', kind: 'box', x: L.cpu[0], y: L.cpu[1], w: L.cpu[2], h: L.cpu[3], label: t(bi('процессор', 'processor')), sub: t(busy ? bi('обслуживает клавиатуру', 'serving the keyboard') : bi('выполняет программу', 'running a program')), props: { fam: 'cp' }, card: 'cpu' });
    out.push({ key: 'bell', kind: 'lamp', x: L.bell[0], y: L.bell[1], state: k === at('irq') ? 'on' : 'off', card: 'bell', seq: 1 });
    const queued = k === at('driver') ? 'a' : '';
    out.push({ key: 'queue', kind: 'box', x: L.queue[0], y: L.queue[1], w: L.queue[2], h: L.queue[3], label: t(bi('очередь ввода', 'input queue')), sub: queued ? `[ a ]` : '[ ]', props: { fam: 'store' }, card: 'queue' });
    const word = lit('program') ? 'data' : 'dat';
    out.push({ key: 'prog', kind: 'box', x: L.prog[0], y: L.prog[1], w: L.prog[2], h: L.prog[3], label: t(bi('редактор текста', 'text editor')), sub: `${word}▏`, props: { fam: 'obj' }, card: 'prog' });
    out.push({ key: 'gpu', kind: 'box', x: L.gpu[0], y: L.gpu[1], w: L.gpu[2], h: L.gpu[3], label: t(bi('видеокарта', 'graphics card')), sub: t(lit('draw') ? bi('в памяти: data', 'in memory: data') : bi('в памяти: dat', 'in memory: dat')), props: { fam: 'obj' }, card: 'gpu' });
    out.push({ key: 'video', kind: 'line', props: { pa: L.video[0], pb: L.video[1] }, state: 'wire', card: 'screen' });
    // The envelope: packed at the controller, waits at the cable for the poll, flies to the USB controller, then is opened.
    if (k >= at('report') && k <= at('irq')) {
      const pos = k === at('report') ? L.env.report : k === at('poll') ? L.env.poll : L.env.wire;
      out.push({ key: 'env', kind: 'envelope', x: pos[0], y: pos[1], w: 90, h: 44, label: t(bi('код 4', 'code 4')), sub: t(bi('клавиша A', 'key A')), state: k === at('irq') ? 'open' : undefined, card: 'env', to: 'queue' });
    }
    if (k === at('poll')) out.push({ key: 'glass', kind: 'hourglass', x: L.glass[0], y: L.glass[1], value: 0.5, card: 'glass', bg: { kind: 'flip', period: 1, note: bi('Песочные часы пересыпаются, пока конверт ждёт опроса.', 'The hourglass runs while the envelope waits for the poll.') } });
    // The monitor: during the wait the line finishes the old frame below the word; then it runs down to the word's row.
    const beam = k === at('wait') ? 8 : k === at('scanout') ? 4 : -1;
    out.push({ key: 'screen', kind: 'arch-screen', x: L.screen[0], y: L.screen[1], w: L.screen[2], h: L.screen[3], label: t(bi('монитор', 'monitor')), props: { rows: 10, beam, letterRow: 4, before: 'dat', letter: lit('scanout') ? 'a' : '' }, card: 'screen' });
    // The three bars: how much of the path each part took so far.
    const e = elapsed(s);
    const parts: { key: string; name: Bi; now: number; full: number; fam: string }[] = [
      { key: 'bar-kbd', name: bi('клавиатура', 'keyboard'), now: e.kbd, full: x.kbd, fam: 'node' },
      { key: 'bar-pc', name: bi('компьютер', 'computer'), now: e.pc, full: x.pc, fam: 'cp' },
      { key: 'bar-mon', name: bi('монитор', 'monitor'), now: e.mon, full: x.mon, fam: 'obj' },
    ];
    const B = L.bars;
    const scale = B.row ? 16 : 26;
    const minW = B.row ? 110 : 120;
    let bx = B.x;
    parts.forEach((pt, i) => {
      const w = Math.max(minW, pt.full * scale);
      const px = B.row ? B.x : bx, py = B.row ? B.y + i * 46 : B.y;
      out.push({ key: pt.key, kind: 'box', x: px, y: py, w, h: 42, label: t(pt.name), sub: t(ms(pt.now)), state: pt.now > 0 ? undefined : 'off', props: { fam: pt.fam }, card: pt.key });
      bx += w + 8;
    });
    const tot = e.kbd + e.pc + e.mon;
    out.push({ key: 'total', kind: 'text', x: L.total[0], y: L.total[1], w: v.narrow ? 370 : 240, label: t(fmt(bi('от нажатия прошло {t}', 'since the press: {t}'), { t: t(ms(tot)) })), props: { size: 'big' }, state: k === at('done') ? 'ok' : undefined, card: 'total' });
    return out;
  },
  delta(_prev, next, c) {
    if (c.kind !== 'param') return null;
    const s = next[0].state;
    return c.id === 'usb'
      ? fmt(bi('Компьютер теперь опрашивает клавиатуру {n} раз в секунду, и в среднем конверт ждёт опроса {w}. Вся задержка стала {t}.', 'The computer now polls the keyboard {n} times a second, and on average the envelope waits {w} for the poll. The whole delay is now {t}.'), { n: s.usb, w: t(ms(s.times.poll)), t: t(ms(s.times.total)) })
      : fmt(bi('Монитор теперь рисует {n} кадров в секунду, один кадр длится {f}, и монитор занимает в среднем {m}. Вся задержка стала {t}.', 'The monitor now draws {n} frames a second, one frame lasts {f}, and the monitor takes {m} on average. The whole delay is now {t}.'), { n: s.hz, f: t(ms(s.times.frame)), m: t(ms(s.times.mon)), t: t(ms(s.times.total)) });
  },
  jump: (c, frames) => (c.kind === 'param' ? frames.length - 1 : undefined),
  done: bi(
    'Сравните четыре сочетания ручек: опрос 125 или 1000 раз в секунду и монитор на 60 или 144 кадра. Посмотрите, какая полоса сильнее всего меняется от каждой ручки.',
    'Compare the four combinations of the knobs: a poll of 125 or 1000 times a second and a monitor of 60 or 144 frames. See which bar changes most with each knob.',
  ),
};
