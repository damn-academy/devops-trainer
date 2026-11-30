// Command-trainer drills of module M1 (lessons on operators and motions, motions
// along the line, text objects). They run in the shortcut trainer (CodeMirror with
// the Vim layer, labelled as a shortcut trainer, not Vim); every solution here is
// replayed in the real Vim and Neovim of lab-editors by
// scripts/vim-course-traces.mjs and through applyDrill in
// tests/vim-course.test.ts, and a drill stays only while all three agree on
// every field its target names.

import { bi } from '../../core/i18n';
import type { Drill, DrillStart } from '../../engine/editor-drill/types';

const at = (text: string, line: number, ch: number): DrillStart => ({ text, cursor: { line, ch } });

export const GRAMMAR_DRILLS: Drill[] = [
  {
    id: 'vim.m1.d2w',
    engine: 'cm-vim',
    title: bi('Оператор и счётчик в движении', 'An operator and a count in the motion'),
    task: bi('Курсор стоит на первом из трёх одинаковых слов. Удалите два лишних слова одной командой, чтобы осталось «restart the service».', 'The cursor is on the first of three equal words. Delete the two extra words with one command so that “restart the service” remains.'),
    start: at('restart the the the service', 0, 8),
    target: { text: 'restart the service', cursor: { line: 0, ch: 8 } },
    solution: 'd2w',
    explain: bi('Оператор `d` ждёт движение, и движение `2w` говорит ему, докуда удалять: до начала второго слова впереди.', 'The `d` operator waits for a motion, and `2w` tells it how far to delete: up to the start of the second word ahead.'),
  },
  {
    id: 'vim.m1.cW',
    engine: 'cm-vim',
    title: bi('Слово и СЛОВО', 'A word and a WORD'),
    task: bi('Замените весь образ `nginx:1.27-alpine` на `nginx:1.29` и вернитесь в нормальный режим. Курсор уже стоит в начале образа.', 'Replace the whole image `nginx:1.27-alpine` with `nginx:1.29` and go back to Normal mode. The cursor is at the start of the image.'),
    start: at('image: nginx:1.27-alpine', 0, 7),
    target: { text: 'image: nginx:1.29', cursor: { line: 0, ch: 16 } },
    solution: 'cWnginx:1.29<Esc>',
    explain: bi('Для `w` двоеточие, точка и дефис разрывают слово, а для `W` слово тянется до пробела, поэтому `cW` захватывает образ целиком.', 'For `w` a colon, a dot and a hyphen break the word, while for `W` the word runs up to a space, so `cW` takes the whole image.'),
  },
  {
    id: 'vim.m1.gUw',
    engine: 'cm-vim',
    title: bi('Оператор из двух клавиш', 'A two-key operator'),
    task: bi('Сделайте имя константы заглавными буквами. Курсор стоит в начале имени.', 'Make the constant’s name uppercase. The cursor is at the start of the name.'),
    start: at('const max_retries = 3', 0, 6),
    target: { text: 'const MAX_RETRIES = 3', cursor: { line: 0, ch: 6 } },
    solution: 'gUw',
    explain: bi('`gU` — такой же оператор, как `d`: он ждёт движение, и знак подчёркивания для `w` входит в слово.', '`gU` is an operator just like `d`: it waits for a motion, and for `w` the underscore belongs to the word.'),
  },
];

export const LINE_DRILLS: Drill[] = [
  {
    id: 'vim.m1.f-D',
    engine: 'cm-vim',
    title: bi('Прыжок к символу', 'A jump to a character'),
    task: bi('Курсор стоит в начале строки. Удалите всё от второй запятой до конца строки, саму запятую тоже.', 'The cursor is at the start of the line. Delete everything from the second comma to the end of the line, the comma included.'),
    start: at('retries = 3, timeout = 30, backoff = 2', 0, 0),
    target: { text: 'retries = 3, timeout = 30', cursor: { line: 0, ch: 24 } },
    solution: '2f,D',
    explain: bi('`2f,` прыгает ко второй запятой строки, а `D` удаляет от курсора до конца строки, как `d$`.', '`2f,` jumps to the second comma on the line, and `D` deletes from the cursor to the end of the line, like `d$`.'),
  },
  {
    id: 'vim.m1.ct',
    engine: 'cm-vim',
    title: bi('Замена до символа', 'Change up to a character'),
    task: bi('Замените первый аргумент вызова, `fetch(url)`, на `cached` и вернитесь в нормальный режим.', 'Replace the first argument of the call, `fetch(url)`, with `cached` and go back to Normal mode.'),
    start: at('call(fetch(url), retries)', 0, 0),
    target: { text: 'call(cached, retries)', cursor: { line: 0, ch: 10 } },
    solution: 'f(lct,cached<Esc>',
    explain: bi('`t,` останавливается за один символ до запятой, поэтому `ct,` заменяет аргумент, а запятую оставляет.', '`t,` stops one character before the comma, so `ct,` changes the argument and keeps the comma.'),
  },
  {
    id: 'vim.m1.percent',
    engine: 'cm-vim',
    title: bi('Парная скобка', 'The matching bracket'),
    task: bi('Курсор стоит на первой открывающей скобке. Удалите всё условие вместе со скобками.', 'The cursor is on the first opening bracket. Delete the whole condition with its brackets.'),
    start: at('if (a && (b || c)) {', 0, 3),
    target: { text: 'if  {', cursor: { line: 0, ch: 3 } },
    solution: 'd%',
    explain: bi('`%` прыгает к парной скобке, и вложенные скобки по дороге он учитывает сам.', '`%` jumps to the matching bracket and takes the nested brackets on the way into account.'),
  },
];

export const OBJECT_DRILLS: Drill[] = [
  {
    id: 'vim.m1.ci-quote',
    engine: 'cm-vim',
    title: bi('Внутри кавычек', 'Inside the quotes'),
    task: bi('Курсор стоит в начале строки, перед кавычками. Замените значение в кавычках на `api` и вернитесь в нормальный режим.', 'The cursor is at the start of the line, before the quotes. Replace the value in quotes with `api` and go back to Normal mode.'),
    start: at('name = "web-frontend"', 0, 0),
    target: { text: 'name = "api"', cursor: { line: 0, ch: 10 } },
    solution: 'ci"api<Esc>',
    explain: bi('Объект `i"` Vim ищет на строке сам, даже если курсор стоит до кавычек.', 'Vim finds the `i"` object on the line by itself, even when the cursor is before the quotes.'),
  },
  {
    id: 'vim.m1.ci-paren',
    engine: 'cm-vim',
    title: bi('Внутри скобок', 'Inside the brackets'),
    task: bi('Курсор стоит на `3`. Замените все аргументы внешнего вызова на `job`.', 'The cursor is on `3`. Replace all the arguments of the outer call with `job`.'),
    start: at('retry(fetch(url), 3)', 0, 18),
    target: { text: 'retry(job)', cursor: { line: 0, ch: 8 } },
    solution: 'ci(job<Esc>',
    explain: bi('`i(` берёт содержимое ближайших скобок вокруг курсора; курсор стоит вне внутренних скобок, поэтому объект — аргументы `retry`.', '`i(` takes the inside of the nearest brackets around the cursor; the cursor is outside the inner brackets, so the object is the arguments of `retry`.'),
  },
  {
    id: 'vim.m1.daw',
    engine: 'cm-vim',
    title: bi('Слово с пробелом', 'A word with its space'),
    task: bi('Курсор стоит на повторённом слове. Удалите его так, чтобы между оставшимися словами был один пробел.', 'The cursor is on the repeated word. Delete it so that one space remains between the other words.'),
    start: at('the quick quick fox', 0, 10),
    target: { text: 'the quick fox', cursor: { line: 0, ch: 10 } },
    solution: 'daw',
    explain: bi('`aw` — слово вместе с пробелом за ним, а `iw` — только само слово, и после `diw` осталось бы два пробела.', '`aw` is the word with the space after it, `iw` only the word itself, and `diw` would leave two spaces.'),
  },
  {
    id: 'vim.m1.di-bracket',
    engine: 'cm-vim',
    title: bi('Внутри квадратных скобок', 'Inside square brackets'),
    task: bi('Курсор стоит на одном из чисел списка. Очистите список, оставив пустые скобки.', 'The cursor is on one of the numbers of the list. Empty the list, keeping the brackets.'),
    start: at('"backoff": [1, 2, 4]', 0, 15),
    target: { text: '"backoff": []', cursor: { line: 0, ch: 12 } },
    solution: 'di[',
    explain: bi('`i[` — содержимое квадратных скобок вокруг курсора; так же `i{` берёт содержимое фигурных, а `it` в настоящем Vim — содержимое тега разметки.', '`i[` is the inside of the square brackets around the cursor; likewise `i{` takes the inside of braces, and `it` in real Vim the inside of a markup tag.'),
  },
  {
    id: 'vim.m1.dap',
    engine: 'cm-vim',
    title: bi('Абзац целиком', 'A whole paragraph'),
    task: bi('Удалите первый абзац вместе с пустой строкой после него.', 'Delete the first paragraph together with the empty line after it.'),
    start: at('one\ntwo\n\nthree\nfour', 0, 0),
    target: { text: 'three\nfour', cursor: { line: 0, ch: 0 } },
    solution: 'dap',
    explain: bi('`ap` — абзац и пустые строки за ним; абзацем Vim считает строки между пустыми.', '`ap` is a paragraph and the empty lines after it; Vim takes a paragraph to be the lines between empty ones.'),
  },
];

export const VIM_COURSE_DRILLS: Drill[] = [...GRAMMAR_DRILLS, ...LINE_DRILLS, ...OBJECT_DRILLS];
