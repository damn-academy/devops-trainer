// csintro.layers — «Слои» (plan, module 18, lesson 18.1). Four bands one
// above another: the program, the system library, the kernel and the device.
// A request leaves the program as an envelope, goes down band by band, each
// band turning it into the simpler request the band below understands, and
// the answer comes back up the same way. The knob chooses what the program
// asks for (read a file from the disk, print a line on the screen); the
// break removes the file, and the kernel's refusal climbs up to Python as
// FileNotFoundError, with the message Python really prints (checked by
// running it).

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, envelope, mover, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

type Band = 'program' | 'library' | 'kernel' | 'device';
const BANDS: Band[] = ['program', 'library', 'kernel', 'device'];

export interface LayersState {
  /** Where the envelope is now. */
  at: Band;
  dir: 'down' | 'up';
  /** The lines written on the envelope. */
  note: string[];
  /** What each band says now. */
  say: Partial<Record<Band, Bi>>;
  done: boolean;
  error: boolean;
  /** Bands the request has passed through. */
  passed: number;
}

/** The message Python prints when the file is missing (run in Python 3.14). */
export const NO_FILE = "FileNotFoundError: [Errno 2] No such file or directory: 'notes.txt'";

const DEVICE: Record<string, Bi> = { read: bi('Диск', 'Disk'), print: bi('Экран терминала', 'Terminal screen') };

export function layersFrames(p: Params, broken: Set<string>): Frame<LayersState>[] {
  const what = String(p.what ?? 'read');
  const gone = broken.has('nofile') && what === 'read';
  const F: Frame<LayersState>[] = [];
  let passed = 0;
  const push = (id: string, at: Band, dir: 'down' | 'up', note: string[], caption: Bi, say: Partial<Record<Band, Bi>>, extra: Partial<LayersState> = {}) => {
    if (dir === 'down') passed = Math.max(passed, BANDS.indexOf(at) + 1);
    F.push({ id, focus: at, caption, state: { at, dir, note, say, done: false, error: false, passed, ...extra } });
  };
  if (what === 'read') {
    push('program', 'program', 'down', ["open('notes.txt')", '.read()'],
      bi('Программа на Python хочет прочитать файл notes.txt и вызывает `open("notes.txt").read()`. Сама она не умеет обращаться к диску: ей доступны только её память и процессор, поэтому просьба уходит вниз.', 'The Python program wants to read the file notes.txt and calls `open("notes.txt").read()`. It cannot reach the disk by itself: it has only its memory and the processor, so the request goes down.'),
      { program: bi('Хочу прочитать notes.txt', 'I want to read notes.txt') });
    push('library', 'library', 'down', ['open("notes.txt")', 'read(…)'],
      bi('Системная библиотека, на которой построен CPython, превращает просьбу в два обращения к ядру: открыть файл и прочитать из него байты. Программе не нужно знать, как ядро их выполняет.', 'The system library CPython is built on turns the request into two requests to the kernel: open the file and read bytes from it. The program does not need to know how the kernel carries them out.'),
      { library: bi('Прошу ядро открыть и прочитать', 'I ask the kernel to open and read') });
    if (gone) {
      push('kernel', 'kernel', 'down', ['open("notes.txt")'],
        bi('Ядро ищет файл notes.txt и не находит его. Оно отвечает отказом с кодом ENOENT, «нет такого файла», и к диску даже не обращается.', 'The kernel looks for the file notes.txt and does not find it. It answers with a refusal coded ENOENT, “no such file”, and does not even touch the disk.'),
        { kernel: bi('Такого файла нет: ENOENT', 'No such file: ENOENT') });
      push('lib-up', 'library', 'up', ['-1', 'errno = 2'],
        bi('Библиотека получает отказ и передаёт его наверх как число −1 и код ошибки 2.', 'The library gets the refusal and passes it up as the number −1 and error code 2.'),
        { library: bi('Ядро отказало: код 2', 'The kernel refused: code 2') });
      F.push({ id: 'error', focus: 'program', state: { at: 'program', dir: 'up', note: ['FileNotFoundError'], say: { program: bi('Ошибка: файла нет', 'Error: no file') }, done: true, error: true, passed },
        caption: fmt(bi('Python превращает код 2 в исключение, и программа завершается с сообщением `{m}`. Это сообщение родилось в ядре и прошло через все слои.', 'Python turns code 2 into an exception, and the program ends with the message `{m}`. This message was born in the kernel and passed through every layer.'), { m: NO_FILE }),
        stop: { tool: 'python3', note: bi(NO_FILE, NO_FILE) } });
      return F;
    }
    push('kernel', 'kernel', 'down', ['notes.txt: 12 bytes', 'rights: ok'],
      bi('Ядро проверяет, что файл существует и программе разрешено его читать, и находит, в каких блоках диска лежат его байты. Только ядро знает, где на диске что лежит.', 'The kernel checks that the file exists and that the program may read it, and finds which disk blocks hold its bytes. Only the kernel knows where things lie on the disk.'),
      { kernel: bi('Проверяю права, ищу блоки', 'Checking rights, finding blocks') });
    push('device', 'device', 'down', ['READ block'],
      bi('Драйвер диска внутри ядра отдаёт контроллеру команду прочитать нужный блок, и диск возвращает его содержимое.', 'The disk driver inside the kernel tells the controller to read the block needed, and the disk returns its contents.'),
      { device: bi('Читаю блок', 'Reading the block'), kernel: bi('Жду диск', 'Waiting for the disk') });
    push('kernel-up', 'kernel', 'up', ['12 bytes'],
      bi('Ядро копирует 12 байт файла в память программы. Переписать чужую память программа не может, а ядро может, потому что работает с особыми правами процессора.', 'The kernel copies the 12 bytes of the file into the program’s memory. A program cannot write into memory that is not its own, but the kernel can, because it runs with special rights on the processor.'),
      { kernel: bi('Копирую 12 байт', 'Copying 12 bytes') });
    push('lib-up', 'library', 'up', ['read → 12'],
      bi('Библиотека получает от ядра ответ «прочитано 12 байт» и отдаёт байты CPython.', 'The library gets the kernel’s answer “12 bytes read” and hands the bytes to CPython.'),
      { library: bi('Прочитано 12 байт', '12 bytes read') });
    F.push({ id: 'done', focus: 'program', state: { at: 'program', dir: 'up', note: ["'Привет'"], say: { program: bi('Получила строку Привет', 'Got the string Привет') }, done: true, error: false, passed },
      caption: bi('CPython декодирует 12 байт из UTF-8 в строку «Привет» и возвращает её программе. Запрос прошёл четыре слоя вниз и вернулся наверх, а программа видела только вызов `read()`.', 'CPython decodes the 12 bytes from UTF-8 into the string “Привет” and returns it to the program. The request passed four layers down and came back up, and the program saw only the call `read()`.') });
    return F;
  }
  push('program', 'program', 'down', ["print('Привет')"],
    bi('Программа вызывает `print("Привет")`: она хочет показать строку на экране. Экран ей так же недоступен, как диск, поэтому и эта просьба уходит вниз.', 'The program calls `print("Привет")`: it wants to show a line on the screen. The screen is as unreachable for it as the disk, so this request goes down too.'),
    { program: bi('Хочу показать строку', 'I want to show a line') });
  push('library', 'library', 'down', ['write(1, …, 13)'],
    bi('CPython кодирует строку и перевод строки в 13 байт UTF-8, а библиотека просит ядро записать их в поток номер 1, стандартный вывод.', 'CPython encodes the line and the line break into 13 bytes of UTF-8, and the library asks the kernel to write them to stream number 1, the standard output.'),
    { library: bi('Прошу записать 13 байт', 'I ask to write 13 bytes') });
  push('kernel', 'kernel', 'down', ['tty: 13 bytes'],
    bi('Ядро знает, что поток 1 этой программы подключён к терминалу, и передаёт байты драйверу терминала.', 'The kernel knows that stream 1 of this program is connected to a terminal and passes the bytes to the terminal driver.'),
    { kernel: bi('Поток 1 — это терминал', 'Stream 1 is the terminal') });
  push('device', 'device', 'down', ['Привет'],
    bi('Терминал рисует буквы «Привет» на экране.', 'The terminal draws the letters “Привет” on the screen.'),
    { device: bi('Рисую буквы', 'Drawing the letters') });
  push('kernel-up', 'kernel', 'up', ['write → 13'],
    bi('Ядро отвечает, что записано 13 байт.', 'The kernel answers that 13 bytes were written.'),
    { kernel: bi('Записано 13 байт', '13 bytes written') });
  F.push({ id: 'done', focus: 'program', state: { at: 'program', dir: 'up', note: ['None'], say: { program: bi('print вернула None', 'print returned None') }, done: true, error: false, passed },
    caption: bi('Ответ поднимается к программе, и `print` возвращает `None`. Путь тот же, что у чтения файла, только внизу другое устройство, а программа об этом не знает.', 'The answer rises to the program, and `print` returns `None`. The path is the same as for reading a file, only another device sits at the bottom, and the program does not know it.') });
  return F;
}

const BAND_TITLE: Record<Band, Bi> = {
  program: bi('Программа на Python', 'Python program'),
  library: bi('Системная библиотека', 'System library'),
  kernel: bi('Ядро', 'Kernel'),
  device: bi('Устройство', 'Device'),
};

export const layersScene: Scene<LayersState> = {
  id: 'csintro.layers',
  title: bi('Слои', 'The layers'),
  summary: bi('Программа, системная библиотека, ядро и устройство лежат слоями. Посмотрите, как просьба программы прочитать файл или показать строку спускается слой за слоем до устройства и как ответ возвращается наверх.', 'The program, the system library, the kernel and the device lie in layers. Watch how a program’s request to read a file or show a line goes down layer by layer to the device and how the answer comes back up.'),
  legend: [
    { cls: 'sw-warn', text: bi('слой, который работает сейчас', 'the layer working now') },
    { cls: 'sw-err', text: bi('отказ', 'a refusal') },
  ],
  knobs: [{ id: 'what', label: bi('О чём просит программа', 'What the program asks for'), kind: 'choice', default: 'read', options: [{ id: 'read', label: bi('прочитать файл notes.txt', 'read the file notes.txt') }, { id: 'print', label: bi('показать строку на экране', 'show a line on the screen') }] }],
  breaks: [{ id: 'nofile', label: bi('Удалить файл notes.txt', 'Delete the file notes.txt'), when: (p) => (p.what ?? 'read') === 'read' }],
  breaksAfter: 'done',
  breaksLocked: bi('Сломать модель можно после того, как запрос дойдёт до конца.', 'The model can be broken once the request has gone all the way.'),
  asks: [{
    id: 'who',
    prompt: bi('Файл удалён. На каком слое станет известно, что читать нечего?', 'The file is deleted. On which layer will it become known that there is nothing to read?'),
    options: [{ id: 'kernel', text: bi('В ядре', 'In the kernel') }, { id: 'device', text: bi('На диске', 'On the disk') }, { id: 'program', text: bi('В самой программе', 'In the program itself') }],
    trigger: (c) => c.kind === 'break' && c.id === 'nofile' && c.on,
    resolve: () => 'kernel',
    why: bi('Где какие файлы лежат, знает только ядро: оно ищет имя и, не найдя его, отказывает, не обращаясь к диску.', 'Only the kernel knows where which files lie: it looks the name up and, not finding it, refuses without touching the disk.'),
  }],
  cards: {
    program: { title: BAND_TITLE.program, what: bi('Ваша программа. Ей доступны собственная память и процессор, а за всем остальным она обращается вниз.', 'Your program. It has its own memory and the processor, and for everything else it turns downward.'), who: bi('Python, браузер, текстовый редактор — любая программа.', 'Python, a browser, a text editor — any program.'), whoLabel: bi('Кто здесь', 'Who is here') },
    library: { title: BAND_TITLE.library, what: bi('Набор готовых функций, через которые программы просят ядро о работе. Он прячет от программы, как именно устроено обращение к ядру.', 'A set of ready functions through which programs ask the kernel for work. It hides from the program how exactly a request to the kernel is made.'), who: bi('В Linux обычно библиотека языка C; на ней построен и CPython.', 'In Linux usually the C library; CPython is built on it too.'), whoLabel: bi('Кто здесь', 'Who is here') },
    kernel: { title: BAND_TITLE.kernel, what: bi('Главная часть операционной системы. Ядро одно управляет устройствами, памятью и тем, какая программа сейчас работает, и проверяет, что каждой программе можно.', 'The main part of the operating system. The kernel alone manages devices, memory and which program runs now, and checks what each program may do.'), who: bi('Ядро Linux в лаборатории урока.', 'The Linux kernel in the lab of the lesson.'), whoLabel: bi('Кто здесь', 'Who is here') },
    device: { title: BAND_TITLE.device, what: bi('Железо: диск, экран, сетевая карта. Каждое устройство понимает свои команды, и знает их драйвер внутри ядра.', 'Hardware: a disk, a screen, a network card. Each device understands its own commands, and the driver inside the kernel knows them.'), who: bi('Диск или терминал, в зависимости от просьбы.', 'A disk or a terminal, depending on the request.'), whoLabel: bi('Кто здесь', 'Who is here') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 540 } : { w: 860, h: 380 }),
  run: (p, broken) => layersFrames(p, broken),
  draw(g, f, v) {
    const s = f.state;
    const bw = v.narrow ? 352 : 560;
    const bh = v.narrow ? 110 : 76;
    const gap = v.narrow ? 18 : 16;
    const x0 = 14, y0 = 14;
    const what = String(v.p.what ?? 'read');
    BANDS.forEach((b, i) => {
      const y = y0 + i * (bh + gap);
      const cls = s.error && b === 'kernel' ? 'box-err' : s.at === b ? 'box-warn' : b === 'kernel' ? 'box-kernel' : 'box';
      const title = b === 'device' ? `${t(BAND_TITLE.device)}: ${t(DEVICE[what] ?? DEVICE.read)}` : t(BAND_TITLE[b]);
      const say = s.say[b];
      g.append(el(b, layersScene, '', rect(x0, y, bw, bh, cls, 6), text(x0 + 12, y + 22, title, 'dx-big'), say ? text(x0 + 12, y + 46, t(say), 'dx-small', v.narrow ? 46 : 70) : null));
    });
    const i = BANDS.indexOf(s.at);
    const ex = v.narrow ? x0 + bw - 80 : x0 + bw + 24 + 68;
    const ey = y0 + i * (bh + gap) + (v.narrow ? 84 : 8);
    g.append(mover(undefined, [ex, ey], v, envelope(s.note, s.error ? 'sw-err' : '', 136)));
    if (!v.narrow) g.append(text(x0 + bw + 24, y0 + 4 * (bh + gap) - 4, t(fmt(s.dir === 'down' ? bi('запрос идёт вниз, пройдено слоёв: {n}', 'the request goes down, layers passed: {n}') : bi('ответ поднимается, пройдено слоёв: {n}', 'the answer rises, layers passed: {n}'), { n: s.passed })), 'dx-small dx-muted'));
  },
  delta: (_a, _b, c) =>
    c.kind === 'param' ? bi('Программа попросила о другом, и запрос пошёл тем же путём к другому устройству.', 'The program asked for something else, and the request went the same way to another device.')
    : c.kind === 'break' ? (c.on ? bi('Файла больше нет, и ядро откажет раньше, чем дело дойдёт до диска.', 'The file is gone, and the kernel will refuse before the disk is reached.') : bi('Файл вернулся, и чтение снова доходит до диска.', 'The file is back, and the read reaches the disk again.'))
    : null,
  done: bi('Переключите просьбу на вывод строки и сравните путь, а потом удалите файл и посмотрите, на каком слое родится ошибка.', 'Switch the request to printing a line and compare the path, then delete the file and see on which layer the error is born.'),
};
