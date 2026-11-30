// Module M1 of the Vim and Neovim course, lessons 4–6: counts and the dot
// command, Visual mode, undo and the undo tree. These run only in the real
// editors (the shortcut trainer has no undo tree and no `:earlier`), judged by the
// buffer and, for undo, by the editor's undo history (`undotree()`).

import { bi } from '../../core/i18n';
import type { Facts, Lesson, QuizItem, Task } from '../../core/types';
import { keyCase } from './quiz-cases';
import { DIR, PRACTICAL_VIM, PRACTICAL_VIM_RU, WIKI_VIM_RU, bufHas, bufIs, either, fileFails, lab, lit, nvimdoc, nvimdocRu, put, sources, vimhelp, vimhelpRu } from './shared';

const opt = (id: string, text: string | ReturnType<typeof bi>, why?: ReturnType<typeof bi>, correct = false) => ({ id, text, ...(correct ? { correct } : {}), ...(why ? { why } : {}) });

// ── vim.dot ─────────────────────────────────────────────────────────────────

export const HANDLERS = `${DIR}/handlers.js`;
const pairs = Array.from({ length: 20 }, (_, i) => i + 1);
export const HANDLERS_TEXT = pairs.map((i) => `  const v${i} = load(${i})\n  return v${i}\n`).join('');
export const HANDLERS_DONE = pairs.map((i) => `  const v${i} = load(${i})\n  return v${i};`).join('\n');

export const RENAME = `${DIR}/rotate.sh`;
export const RENAME_TEXT = 'tmp=$(mktemp)\ncp config.yaml "$tmp"\nsed -i \'s/debug/info/\' "$tmp"\ntmp_dir=/srv/cache\necho "$tmp"\nmv "$tmp" config.yaml\nrm -f "$tmp"\n';
export const RENAME_DONE = 'work=$(mktemp)\ncp config.yaml "$work"\nsed -i \'s/debug/info/\' "$work"\ntmp_dir=/srv/cache\necho "$work"\nmv "$work" config.yaml\nrm -f "$work"';

export const DOT_TASKS: Task[] = [
  {
    id: 'returns',
    prompt: bi(
      `В файле \`${HANDLERS}\` сорок строк, и в двадцати из них, со словом \`return\`, забыта точка с запятой в конце. Откройте файл и допишите \`;\` в конец каждой строки с \`return\`, а остальные строки не трогайте. Сделайте первую правку руками, а дальше повторяйте её формулой точки: одно движение к следующей цели и одна точка.`,
      `\`${HANDLERS}\` has forty lines, and twenty of them, the ones with \`return\`, lack the semicolon at the end. Open the file and append \`;\` to the end of every \`return\` line, leaving the other lines alone. Make the first edit by hand and repeat it with the dot formula: one motion to the next target and one dot.`,
    ),
    chips: `vim ${HANDLERS}`,
    hints: {
      H1: bi('Поиск `/return` ставит курсор на первую цель, а `A;` и Esc дописывают точку с запятой. После этого `n` переходит к следующей строке с `return`, а `.` повторяет правку.', '`/return` puts the cursor on the first target, and `A;` with Esc appends the semicolon. After that `n` goes to the next `return` line and `.` repeats the edit.'),
      H2: bi('Пара `n.` повторяется девятнадцать раз. Её можно набирать подряд и смотреть, как каждая строка получает свою точку с запятой.', 'The pair `n.` is repeated nineteen times. Type it again and again and watch each line get its semicolon.'),
    },
    check: {
      when: bufIs(HANDLERS, HANDLERS_DONE),
      fail: [
        ...fileFails(HANDLERS),
        { if: bufHas(HANDLERS, ';;'), say: bi('В одной из строк две точки с запятой: точка сработала дважды на одной строке. Отмените лишнее командой `u`; формула повторяет пару «движение, точка», а не одну точку.', 'One line has two semicolons: the dot fired twice on one line. Undo the extra with `u`; the formula repeats the pair “motion, dot”, not the dot alone.') },
        { if: bufHas(HANDLERS, ');'), say: bi('Точка с запятой появилась и в строке с `load`. Отмените эту правку: цели — только строки с `return`, и к ним ведёт поиск `/return` и `n`, а не `j`.', 'A semicolon appeared on a `load` line too. Undo that edit: the targets are only the `return` lines, and `/return` with `n` leads there, not `j`.') },
        { if: bufHas(HANDLERS, ';'), say: bi('Часть строк уже исправлена. Продолжайте: `n` к следующему `return` и `.`.', 'Some lines are fixed already. Go on: `n` to the next `return`, then `.`.') },
      ],
    },
    solutionTokens: ['n.', 'A;'],
  },
  {
    id: 'cgn',
    prompt: bi(
      `В скрипте \`${RENAME}\` переменная \`tmp\` встречается шесть раз, и её нужно переименовать в \`work\`. Имя \`tmp_dir\` и команда \`mktemp\` — другие слова, их менять нельзя. Сделайте это поиском слова под курсором и командой \`cgn\`, повторяя её точкой.`,
      `In the script \`${RENAME}\` the variable \`tmp\` occurs six times, and it must be renamed to \`work\`. The name \`tmp_dir\` and the command \`mktemp\` are other words and must stay. Do it with a search for the word under the cursor and \`cgn\`, repeated with the dot.`,
    ),
    chips: `vim ${RENAME}`,
    hints: {
      H1: bi('`*` на слове `tmp` ищет его целиком, как отдельное слово, поэтому `tmp_dir` и `mktemp` не совпадут. `cgn` заменяет следующее совпадение поиска, а точка повторяет замену на следующем.', '`*` on the word `tmp` searches for it as a whole word, so `tmp_dir` and `mktemp` do not match. `cgn` changes the next match of the search, and the dot repeats the change on the following one.'),
      H2: bi('На первом `tmp` нажмите `*`, затем наберите `cgnwork` и нажмите Esc, а потом пять раз нажмите `.`.', 'On the first `tmp`: `*`, then `cgnwork` and Esc, then `.` five times.'),
    },
    check: {
      when: bufIs(RENAME, RENAME_DONE),
      fail: [
        ...fileFails(RENAME),
        { if: bufHas(RENAME, 'work_dir') || bufHas(RENAME, 'mkwork'), say: bi('Заменились и чужие слова: `tmp_dir` или `mktemp`. Так бывает после `:%s/tmp/work/g`, которое не смотрит на границы слов. Отмените замену и ищите слово целиком, через `*`.', 'Other words changed too: `tmp_dir` or `mktemp`. That happens after `:%s/tmp/work/g`, which ignores word boundaries. Undo it and search for the whole word with `*`.') },
        { if: bufHas(RENAME, '"$tmp"') || bufHas(RENAME, 'tmp=$('), say: bi('Ещё не все шесть вхождений заменены. Продолжайте точкой: `cgn` после замены сам находит следующее совпадение.', 'Not all six occurrences are changed yet. Go on with the dot: after a change `cgn` finds the next match by itself.') },
      ],
    },
    solutionTokens: ['cgn', '*'],
  },
];

const dot: Lesson = {
  id: 'vim.dot',
  block: 'vim',
  title: bi('Счётчики и точка: одна правка вместо двадцати', 'Counts and the dot: one edit instead of twenty'),
  summary: bi('Самая полезная клавиша Vim повторяет последнюю правку. В этом уроке вы научитесь строить правки так, чтобы их можно было повторять, разберёте счётчики и переименуете переменную поиском и `cgn`.', 'Vim’s most useful key repeats the last change. In this lesson you learn to shape edits so they can be repeated, take apart counts and rename a variable with search and `cgn`.'),
  introduces: ['vim.dot', 'vim.count'],
  uses: ['vim.operator', 'vim.motion', 'vim.text-object'],
  tier: 'core',
  minutes: 40,
  verifiedVersion: 'Vim 9.2.1352, Neovim 0.12.2 (Alpine 3.24, lab-editors)',
  sources: sources(
    [vimhelp('repeat', 'Single repeats', 'single-repeat'), vimhelp('visual', 'gn', 'gn'), vimhelp('motion', 'Count', 'count'), PRACTICAL_VIM],
    [vimhelpRu('repeat', 'повтор команды точкой', 'single-repeat'), vimhelpRu('visual', 'команда gn', 'gn'), PRACTICAL_VIM_RU],
  ),
  sections: [
    {
      id: 'hook',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Линтер нашёл в файле двадцать строк без точки с запятой. Можно двадцать раз доехать до конца строки, дописать знак и выйти из режима вставки, но Vim умеет лучше: первую правку вы делаете сами, а следующие девятнадцать повторяет одна клавиша, точка. Этот урок о том, как устроить правку так, чтобы точка могла её повторить, и о том, почему самые опытные пользователи Vim думают о точке раньше, чем начинают печатать.',
        'The linter found twenty lines without a semicolon in a file. You could reach the end of the line twenty times, type the character and leave Insert mode, but Vim does better: you make the first edit yourself, and the next nineteen are repeated by one key, the dot. This lesson is about shaping an edit so that the dot can repeat it, and about why the most experienced Vim users think of the dot before they start typing.',
      ),
    },
    {
      id: 'counts',
      kind: 'text',
      step: 'explain',
      title: bi('Где ставить число перед командой', 'Where to put a number before a command'),
      body: bi(
        'Число перед командой называется [[vim.count|счётчиком команды]], и его можно поставить в двух местах. Команда `3dw` повторяет удаление слова трижды, а `d3w` один раз удаляет текст на три слова вперёд. Результат у них одинаковый, но смысл разный, и это видно, когда счётчиков два: `2d3w` удаляет шесть слов, потому что счётчики перемножаются.\n\nКакой порядок выбрать, зависит от того, что вы собираетесь повторять. Команду `d3w` легче прочитать как одно предложение, «удалить три слова», и точка повторит её целиком, снова на три слова. После `3dw` точка тоже удалит три слова, потому что Vim запоминает правку вместе со счётчиком, но если перед точкой поставить своё число, например `5.`, оно заменит запомненное.\n\nСчётчик работает почти с любой командой: `5j` опускает курсор на пять строк, `3x` удаляет три символа, `2>>` сдвигает две строки. Число перед `G` означает не повтор, а номер строки: `42G` переходит на сорок вторую строку.',
        'A number before a command is called a [[vim.count|command count]], and it can go in two places. `3dw` repeats the word deletion three times, and `d3w` deletes three words ahead once. The result is the same, but the meaning differs, and it shows with two counts: `2d3w` deletes six words, because the counts multiply.\n\nWhich order to choose depends on what you are going to repeat. `d3w` reads more easily as one sentence, “delete three words”, and the dot repeats it whole, three words again. After `3dw` the dot also deletes three words, because Vim remembers the change with its count, but a number of your own before the dot, say `5.`, replaces the remembered one.\n\nA count works with almost any command: `5j` moves the cursor down five lines, `3x` deletes three characters, `2>>` shifts two lines. A number before `G` means not a repeat but a line number: `42G` goes to line forty-two.',
      ),
    },
    {
      id: 'dot',
      kind: 'text',
      step: 'explain',
      title: bi('Формула точки: одна повторяемая правка и одно движение', 'The dot formula: one repeatable change and one motion'),
      body: bi(
        '[[vim.dot|Команда точка]] повторяет последнее изменение текста. Изменением Vim считает всё от команды, начавшей правку, до возвращения в нормальный режим: `dw` — изменение, `A;` с нажатием Esc — тоже одно изменение, вместе с тем, что вы набрали в режиме вставки. Движения курсора изменениями не считаются, поэтому их можно делать между правкой и точкой сколько угодно.\n\nИз этого вытекает приём, который Дрю Нейл в книге «Practical Vim» называет формулой точки: одна правка, которую точка может повторить, и одно движение, которое ведёт к следующему месту правки. Если правка — это `A;` и Esc, то движение — `j` для соседних строк или `n` для следующего совпадения поиска. Повторяя пару `j.` или `n.`, вы правите файл почти так же быстро, как читаете его, и в каждом месте видите, что делаете, а там, где правка не нужна, нажимаете движение ещё раз.\n\nЧтобы правку можно было повторить, она не должна зависеть от того, где стоит курсор. Команда `A;` годится всегда, потому что `A` сама уходит в конец строки, а `$a;` — две команды, и точка повторит только `a;`, то есть вставит точку с запятой там, где стоит курсор. По той же причине для замены слова лучше `ciw`, чем `cw`: `ciw` берёт слово целиком, где бы внутри него ни был курсор.',
        'The [[vim.dot|dot command]] repeats the last change to the text. Vim takes a change to be everything from the command that started the edit to the return to Normal mode: `dw` is a change, and `A;` with Esc is one change too, together with what you typed in Insert mode. Cursor motions are not changes, so you may make as many as you like between the edit and the dot.\n\nHence what Drew Neil in “Practical Vim” calls the dot formula: one change the dot can repeat and one motion that leads to the next place to change. If the change is `A;` and Esc, the motion is `j` for adjacent lines or `n` for the next search match. Repeating the pair `j.` or `n.`, you edit a file almost as fast as you read it, see what you do at every place, and where no change is needed you just press the motion once more.\n\nTo be repeatable, a change must not depend on where the cursor is. `A;` always works, because `A` itself goes to the end of the line, while `$a;` is two commands, and the dot repeats only `a;`, inserting the semicolon wherever the cursor is. For the same reason `ciw` is better than `cw` for changing a word: `ciw` takes the whole word wherever the cursor is inside it.',
      ),
    },
    {
      id: 'cgn',
      kind: 'text',
      step: 'explain',
      title: bi('Звёздочка, `cgn` и точка: переименование без замены по всему файлу', 'Star, `cgn` and dot: renaming without a file-wide substitution'),
      body: bi(
        'Переименовать переменную можно командой замены по всему файлу, `:%s/tmp/work/g`, но у неё есть подвох: она заменит `tmp` и внутри других слов, например в `tmp_dir` и `mktemp`. Безопаснее связка из трёх команд. Клавиша `*` ищет слово под курсором целиком: Vim добавляет к образцу границы слова, поэтому `tmp_dir` не совпадёт, ведь знак подчёркивания входит в слово. Команда `gn` выделяет следующее совпадение последнего поиска, а с оператором работает как объект, так что `cgn` заменяет следующее совпадение. Самое полезное начинается после этого: точка повторяет `cgn` целиком, то есть сама находит следующее совпадение и заменяет его.\n\nПорядок действий такой: поставьте курсор на `tmp`, нажмите `*`, наберите `cgnwork` и Esc, а потом нажимайте точку столько раз, сколько осталось вхождений. Если какое-то вхождение менять не нужно, перед точкой нажмите `n`, чтобы перешагнуть через него. В отличие от `:%s`, вы видите каждое место перед правкой, а в отличие от `n` и `ciw`, на каждое место уходит одна клавиша. Команда `dgn` таким же образом удаляет совпадения одно за другим.',
        'A variable can be renamed with a file-wide substitution, `:%s/tmp/work/g`, but it has a catch: it replaces `tmp` inside other words as well, such as `tmp_dir` and `mktemp`. A trio of commands is safer. `*` searches for the word under the cursor as a whole word: Vim adds word boundaries to the pattern, so `tmp_dir` does not match, since the underscore belongs to the word. `gn` selects the next match of the last search, and with an operator it acts as an object, so `cgn` changes the next match. The useful part comes after that: the dot repeats `cgn` whole, that is, finds the next match by itself and changes it.\n\nSo it goes: cursor on `tmp`, then `*`, then `cgnwork` and Esc, and then the dot as many times as there are occurrences left. If some occurrence must stay, press `n` before the dot to step over it. Unlike `:%s`, you see every place before the change, and unlike `n` and `ciw`, every place costs one key. `dgn` deletes matches one after another the same way.',
      ),
    },
    {
      id: 'lab',
      kind: 'widget',
      step: 'practice',
      widget: 'v86.editor',
      props: lab(bi('### Точка в настоящем редакторе\n\nОбе цели проверяют текст буфера целиком, так что лишняя правка в любом месте тоже будет замечена. Какими клавишами вы пришли к результату, тренажёр не видит; формула точки нужна для скорости, а не для зачёта.', '### The dot in a real editor\n\nBoth goals check the whole text of the buffer, so a stray change anywhere is noticed too. The trainer does not see which keys got you to the result; the dot formula is for speed, not for the grade.'), DOT_TASKS, [put(HANDLERS, HANDLERS_TEXT), put(RENAME, RENAME_TEXT)]),
    },
    { id: 'quiz', kind: 'quiz', step: 'exit', items: ['vim.q.dw-dot', 'vim.q.counts', 'vim.q.dollar-a', 'vim.q.cgn-order'] },
  ],
};

// ── vim.visual ──────────────────────────────────────────────────────────────

export const PORTS = `${DIR}/ports.txt`;
export const PORTS_TEXT = 'name     port  proto\nweb      8080  tcp\napi      8080  tcp\nmetrics  8080  tcp\nadmin    8080  tcp\n';
export const PORTS_DONE = 'name     port  proto\nweb      9090  tcp\napi      9090  tcp\nmetrics  9090  tcp\nadmin    9090  tcp';
export const HOSTS = `${DIR}/hosts.txt`;
export const HOSTS_TEXT = 'web-01\napi-1\nmetrics-0001\ndb\n';
export const HOSTS_DONE = 'web-01.lab\napi-1.lab\nmetrics-0001.lab\ndb.lab';
export const OLD = `${DIR}/old.conf`;
export const OLD_TEXT = '[legacy]\nmode = compat\nretries = 9\ntimeout = 300\nverbose = yes\n[current]\nmode = fast\n';
export const OLD_DONE = '[legacy]\n# mode = compat\n# retries = 9\n# timeout = 300\n# verbose = yes\n[current]\nmode = fast';

export const VISUAL_TASKS: Task[] = [
  {
    id: 'column',
    prompt: bi(`В таблице \`${PORTS}\` у всех четырёх сервисов порт 8080, а нужен 9090. Замените столбец портов визуальным блоком: выделите четыре числа одним прямоугольником и замените их одной командой.`, `In the table \`${PORTS}\` all four services have port 8080, and 9090 is needed. Replace the port column with Visual block: select the four numbers as one rectangle and change them with one command.`),
    chips: `vim ${PORTS}`,
    hints: {
      H1: bi('Ctrl-V начинает блочное выделение. Встаньте на первую цифру первого порта, выделите блок вниз на три строки и вправо до конца числа, затем `c`, новое число и Esc.', 'Ctrl-V starts a block selection. Put the cursor on the first digit of the first port, extend the block three lines down and right to the end of the number, then `c`, the new number and Esc.'),
      H2: bi('На строке `web` наберите `f8`, затем Ctrl-V, `3j`, `3l`, `c9090` и Esc. Новый текст появится на всех строках блока после Esc.', 'On the `web` line type `f8`, then Ctrl-V, `3j`, `3l`, `c9090` and Esc. The new text appears on every line of the block after Esc.'),
    },
    check: {
      when: bufIs(PORTS, PORTS_DONE),
      fail: [...fileFails(PORTS), { if: bufHas(PORTS, '9090'), say: bi('Изменились не все строки или съехали столбцы. Сравните таблицу с исходной: ширина столбцов должна остаться прежней, а 9090 должно стоять в четырёх строках.', 'Not every line changed, or the columns shifted. Compare the table with the original: the column widths stay as they were, and 9090 must stand on four lines.') }],
    },
    solutionTokens: ['<C-v>'],
  },
  {
    id: 'append',
    prompt: bi(`Допишите \`.lab\` в конец каждой из четырёх строк файла \`${HOSTS}\`. Строки разной длины, поэтому блок нужно растянуть до конца каждой строки.`, `Append \`.lab\` to the end of each of the four lines of \`${HOSTS}\`. The lines differ in length, so the block must reach the end of every line.`),
    chips: `vim ${HOSTS}`,
    hints: {
      H1: bi('В блочном выделении `$` растягивает блок до конца каждой строки, а `A` дописывает текст после блока на всех его строках.', 'In a block selection `$` stretches the block to the end of every line, and `A` appends text after the block on all its lines.'),
      H2: bi('На первой строке нажмите Ctrl-V, затем `3j` и `$`, наберите `A.lab` и нажмите Esc.', 'On the first line: Ctrl-V, `3j`, `$`, `A.lab` and Esc.'),
    },
    check: {
      when: bufIs(HOSTS, HOSTS_DONE),
      fail: [...fileFails(HOSTS), { if: bufHas(HOSTS, '.lab'), say: bi('Окончание `.lab` встало не в конце всех строк. Без `$` блок кончается по самой короткой строке или там, где стоял курсор; растяните его клавишей `$` до концов строк.', 'The `.lab` ending did not land at the end of every line. Without `$` the block ends where the cursor stood; stretch it with `$` to the line ends.') }],
    },
    solutionTokens: ['$A'],
  },
  {
    id: 'comment',
    prompt: bi(`В файле \`${OLD}\` закомментируйте четыре строки раздела \`[legacy]\`: поставьте \`# \` в начало каждой из них. Заголовок раздела и раздел \`[current]\` не трогайте.`, `In \`${OLD}\` comment out the four lines of the \`[legacy]\` section: put \`# \` at the start of each. Leave the section header and the \`[current]\` section alone.`),
    chips: `vim ${OLD}`,
    hints: {
      H1: bi('`I` в блочном выделении вставляет текст перед блоком на всех его строках.', '`I` in a block selection inserts text before the block on all its lines.'),
      H2: bi('На строке `mode = compat` нажмите Ctrl-V и `3j`, наберите `I# ` (решётку и пробел) и нажмите Esc.', 'On the `mode = compat` line: Ctrl-V, `3j`, `I# ` (a hash and a space) and Esc.'),
    },
    check: {
      when: bufIs(OLD, OLD_DONE),
      fail: [...fileFails(OLD), { if: bufHas(OLD, '# [') || bufHas(OLD, '# mode = fast'), say: bi('Закомментирован заголовок раздела или раздел `[current]`. Отмените правку и начните блок со строки `mode = compat`.', 'The section header or the `[current]` section got commented. Undo and start the block on the `mode = compat` line.') }],
    },
    solutionTokens: ['<C-v>', 'I'],
  },
];

const visual: Lesson = {
  id: 'vim.visual',
  block: 'vim',
  title: bi('Визуальный режим: сначала выделить, потом действовать', 'Visual mode: select first, act second'),
  summary: bi('Иногда кусок текста проще показать, чем назвать движением или объектом. В этом уроке вы разберёте три вида визуального режима, научитесь править столбцы визуальным блоком и поймёте, как точка повторяет правку после выделения.', 'Sometimes a piece of text is easier to show than to name with a motion or an object. In this lesson you take apart the three kinds of Visual mode, learn to edit columns with Visual block and see how the dot repeats an edit after a selection.'),
  introduces: ['vim.visual'],
  uses: ['vim.operator', 'vim.motion', 'vim.dot'],
  tier: 'core',
  minutes: 35,
  verifiedVersion: 'Vim 9.2.1352, Neovim 0.12.2 (Alpine 3.24, lab-editors)',
  sources: sources(
    [vimhelp('visual', 'Visual mode', 'Visual-mode'), vimhelp('visual', 'Visual-block insert', 'v_b_I'), vimhelp('visual', 'Repeating a Visual mode operator', 'visual-repeat'), PRACTICAL_VIM],
    [vimhelpRu('visual', 'визуальный режим', 'Visual-mode'), vimhelpRu('visual', 'вставка в визуальный блок', 'v_b_I'), PRACTICAL_VIM_RU, WIKI_VIM_RU],
  ),
  sections: [
    {
      id: 'hook',
      kind: 'text',
      step: 'hook',
      body: bi(
        'В выровненной по столбцам таблице сервисов нужно поменять порт у четырёх строк подряд. Движение тут не поможет: числа стоят в середине строк, одно под другим, и ни слово, ни объект не описывают «столбец из четырёх чисел». Зато его легко показать: выделить прямоугольник и заменить его содержимое разом. Для таких случаев в Vim есть визуальный режим, в котором порядок команды обратный: сначала выделение, потом оператор.',
        'In a column-aligned table of services you need to change the port on four lines in a row. A motion will not help: the numbers stand in the middle of the lines, one under another, and neither a word nor an object describes “a column of four numbers”. But it is easy to show: select a rectangle and replace its contents at once. For such cases Vim has Visual mode, where the order of the command is reversed: the selection first, the operator second.',
      ),
    },
    {
      id: 'kinds',
      kind: 'text',
      step: 'explain',
      title: bi('Три вида выделения и что с ними делать', 'Three kinds of selection and what to do with them'),
      body: bi(
        'В [[vim.visual|визуальный режим]] ведут три клавиши. Клавиша `v` начинает посимвольное выделение, `V` построчное, а Ctrl-V блочное, то есть прямоугольник из одних и тех же колонок на нескольких строках. Выделение растягивается любыми движениями и объектами: `vip` выделяет абзац, `V3j` четыре строки, `vi"` содержимое кавычек. Клавиша `o` переносит курсор на другой конец выделения, так что выделение можно растянуть и в обратную сторону, а `gv` заново выделяет то, что было выделено в последний раз.\n\nКогда выделено нужное, нажимается оператор без движения: `d` удаляет выделенное, `c` заменяет, `y` копирует, `>` сдвигает, `gU` переводит в заглавные. Двоеточие в визуальном режиме открывает командную строку с диапазоном `:\'<,\'>`, то есть с выделенными строками, и следующая команда, например `:\'<,\'>sort`, подействует только на них.\n\nУ блочного выделения есть свои вставки. `I` вставляет текст перед блоком на каждой его строке, а `A` после блока; набранный текст появляется на всех строках после нажатия Esc. Если растянуть блок клавишей `$`, он дойдёт до конца каждой строки, какой бы длины она ни была, и `A` допишет текст в конец всех строк. Команда `c` в блоке заменяет прямоугольник на каждой строке одним и тем же текстом.',
        'Three keys lead into [[vim.visual|Visual mode]]. `v` starts a characterwise selection, `V` a linewise one, and Ctrl-V a blockwise one, a rectangle of the same columns over several lines. A selection is extended with any motions and objects: `vip` selects a paragraph, `V3j` four lines, `vi"` the inside of quotes. `o` moves the cursor to the other end of the selection, so you can extend it the other way too, and `gv` selects again what was selected last.\n\nOnce the right text is selected, you press an operator without a motion: `d` deletes the selection, `c` changes it, `y` copies, `>` shifts, `gU` makes uppercase. A colon in Visual mode opens the command line with the range `:\'<,\'>`, the selected lines, and the next command, say `:\'<,\'>sort`, acts on them only.\n\nA block selection has inserts of its own. `I` inserts text before the block on each of its lines and `A` after it; the typed text appears on every line after Esc. Stretched with `$`, the block reaches the end of every line, whatever its length, and `A` appends text to the end of them all. `c` in a block replaces the rectangle on every line with the same text.',
      ),
    },
    {
      id: 'fallback',
      kind: 'text',
      step: 'explain',
      title: bi('Почему визуальный режим — запасной выход и как его повторяет точка', 'Why Visual mode is a fallback and how the dot repeats it'),
      body: bi(
        'Визуальный режим нагляден, и новичкам он нравится больше всего. Но правка через выделение хуже повторяется. Точка после команды вроде `vjd` повторяет удаление не того же текста, а куска того же размера: столько же строк или символов, начиная от текущего места курсора. Поэтому после `Vjd`, удалившего две строки, точка удалит ещё две строки там, где стоит курсор, какими бы они ни были. Правка через оператор и объект, вроде `dap`, повторяется точнее: точка снова найдёт абзац, сколько бы в нём ни было строк.\n\nИз этого следует простое правило. Если кусок текста можно назвать движением или объектом, называйте его: такую правку легче повторить точкой и проще записать в макрос. Визуальный режим берите, когда кусок проще показать, чем назвать, и прежде всего для столбцов: блочному выделению замены нет.',
        'Visual mode is easy to see, and beginners like it best. But an edit through a selection repeats worse. The dot after a command like `vjd` does not repeat the deletion of the same text but of a piece of the same size: as many lines or characters, starting where the cursor is now. So after `Vjd` has deleted two lines, the dot deletes two more lines where the cursor is, whatever they are. An edit through an operator and an object, like `dap`, repeats more precisely: the dot finds a paragraph again, however many lines it has.\n\nHence a simple rule. If a piece of text can be named with a motion or an object, name it: such an edit is easier to repeat with the dot and simpler to record into a macro. Take Visual mode when a piece is easier to show than to name, and above all for columns: the block selection has no substitute.',
      ),
    },
    {
      id: 'lab',
      kind: 'widget',
      step: 'practice',
      widget: 'v86.editor',
      props: lab(bi('### Блоки в настоящем редакторе\n\nТри файла: таблица портов, список имён машин и старый файл настроек. Ctrl-V браузер обычно пропускает, а если нет, на панели над терминалом есть кнопка `C-v`.', '### Blocks in a real editor\n\nThree files: a port table, a list of host names and an old settings file. Browsers usually let Ctrl-V through; if not, the panel above the terminal has a `C-v` button.'), VISUAL_TASKS, [put(PORTS, PORTS_TEXT), put(HOSTS, HOSTS_TEXT), put(OLD, OLD_TEXT)]),
    },
    { id: 'quiz', kind: 'quiz', step: 'exit', items: ['vim.q.visual-dot', 'vim.q.block-A', 'vim.q.visual-kinds'] },
  ],
};

// ── vim.undo ────────────────────────────────────────────────────────────────

export const DRAFT = `${DIR}/draft.txt`;
export const DRAFT_TEXT = 'First paragraph about the plan.\n\nSecond paragraph with numbers 10 and 20.\n\nThird paragraph with a tpyo.\n';
export const DRAFT_BRANCH = 'First paragraph about the plan.\n\nThird paragraph with a tpyo.';
export const REPORT = `${DIR}/report.txt`;
export const REPORT_V1 = 'Quarterly report.\nRevenue grew by 12 percent.\nCosts stayed flat.\n';
export const REPORT_V1_BUF = REPORT_V1.replace(/\n$/, '');

type UndoF = { running?: boolean; buffers?: { file?: string; text?: string }[]; undo?: { seq_cur?: number; seq_last?: number } };
/** The buffer holds `text`, and it came from the undo history (an older state, not the newest one). */
const fromHistory = (file: string, text: string) => (f: Facts) =>
  (['vim', 'nvim'] as const).some((e) => {
    const x = f[e] as UndoF | undefined;
    const b = x?.running ? x.buffers?.find((y) => y.file === file) : undefined;
    const u = x?.undo;
    return !!b && b.text === text && !!u && (u.seq_last ?? 0) >= 2 && (u.seq_cur ?? 0) < (u.seq_last ?? 0);
  });

/**
 * The report's history, made before the learner comes: two saved edits in
 * Vim and the same two in Neovim (their undo files differ in format), with
 * `undofile` on for both editors through a plugin file, so `defaults.vim`
 * still loads.
 */
export const UNDO_SETUP = [
  put('/root/.vim/plugin/undofile.vim', '" The course machine keeps undo history across sessions (lesson on undo).\nset undofile\n'),
  put('/root/.config/nvim/plugin/undofile.lua', '-- The course machine keeps undo history across sessions (lesson on undo).\nvim.o.undofile = true\n'),
  put(DRAFT, DRAFT_TEXT),
  put(REPORT, REPORT_V1),
  `cd ${DIR} && vim -Nu NONE -i NONE -n -Es --cmd 'set undofile' -c '3d' -c 'let &ul=&ul' -c 'w' -c '2s/12/15/' -c 'let &ul=&ul' -c 'w' -c 'qa!' report.txt`,
  put(REPORT, REPORT_V1),
  `cd ${DIR} && nvim --headless -u NONE -i NONE -n --cmd 'set undofile' -c '3d' -c 'w' -c '2s/12/15/' -c 'w' -c 'qa!' report.txt > /dev/null 2>&1`,
];

export const UNDO_TASKS: Task[] = [
  {
    id: 'branch',
    prompt: bi(
      `Откройте \`${DRAFT}\` и сделайте три шага по порядку. Удалите второй абзац командой \`dap\` и сразу отмените удаление клавишей \`u\`. Затем исправьте опечатку \`tpyo\` на \`typo\` в третьем абзаце. Теперь верните состояние, в котором второго абзаца нет, а опечатка ещё не исправлена, но не удаляя абзац заново: возьмите это состояние из истории правок.`,
      `Open \`${DRAFT}\` and take three steps in order. Delete the second paragraph with \`dap\` and undo the deletion right away with \`u\`. Then fix the typo \`tpyo\` to \`typo\` in the third paragraph. Now bring back the state where the second paragraph is gone and the typo is not yet fixed, without deleting the paragraph again: take that state from the history of changes.`,
    ),
    chips: `vim ${DRAFT}`,
    hints: {
      H1: bi('После отмены и новой правки удалённый абзац остался в соседней ветке истории. `u` туда не ведёт, а `g-` идёт по состояниям в том порядке, в каком они появлялись.', 'After the undo and a new change the deleted paragraph is left on a neighbouring branch of the history. `u` does not lead there, while `g-` walks the states in the order they appeared.'),
      H2: bi('Нажимайте `g-`, пока второй абзац не исчезнет, а опечатка не вернётся.', 'Press `g-` until the second paragraph is gone and the typo is back.'),
    },
    check: {
      when: fromHistory(DRAFT, DRAFT_BRANCH),
      fail: [
        ...fileFails(DRAFT),
        { if: either((e) => `${e}.buffers[file=${lit(DRAFT)}].text = ${lit(DRAFT_BRANCH)} && ${e}.undo.seq_last < 2`), say: bi('Второй абзац удалён, это первый шаг. Теперь отмените удаление клавишей `u` и исправьте опечатку `tpyo`, а потом верните это состояние из истории.', 'The second paragraph is deleted; that is the first step. Now undo the deletion with `u` and fix the typo `tpyo`, and then bring this state back from the history.') },
        { if: bufIs(DRAFT, DRAFT_BRANCH), say: bi('Текст нужный, но он получен новой правкой, а не из истории. Нажмите «Сбросить машину» и повторите шаги, а в конце вернитесь к удалённому абзацу клавишей `g-`.', 'The text is right, but it came from a new change, not from the history. Press “Reset the machine”, repeat the steps and at the end go back to the deleted paragraph with `g-`.') },
        { if: bufHas(DRAFT, 'typo.') && bufHas(DRAFT, 'Second'), say: bi('Опечатка исправлена, и второй абзац на месте. Теперь отступите по истории назад клавишей `g-`: `u` только отменит исправление.', 'The typo is fixed and the second paragraph is in place. Now step back through the history with `g-`: `u` would only undo the fix.') },
      ],
    },
    solutionTokens: ['g-'],
  },
  {
    id: 'earlier',
    prompt: bi(
      `Отчёт \`${REPORT}\` правили и сохраняли дважды: сначала убрали строку о расходах, потом исправили цифру роста. В этой машине Vim и Neovim хранят историю правок в файле (опция \`undofile\`), поэтому история пережила выход из редактора. Откройте отчёт и верните текст, каким он был до обеих правок, взяв его из истории, а не набирая заново и не перечитывая файл с диска.`,
      `The report \`${REPORT}\` was edited and saved twice: first the line about costs was removed, then the growth figure was corrected. On this machine Vim and Neovim keep the history of changes in a file (the \`undofile\` option), so the history survived leaving the editor. Open the report and bring back the text as it was before both edits, taking it from the history, not retyping it and not rereading the file from disk.`,
    ),
    chips: `vim ${REPORT}`,
    hints: {
      H1: bi('`:earlier` с числом и буквой `f` отступает по истории на столько сохранений файла назад.', '`:earlier` with a number and the letter `f` steps back through the history by that many file writes.'),
      H2: bi('Из последнего сохранения до состояния перед первой правкой ведёт `:earlier 2f`.', 'From the last write to the state before the first edit, `:earlier 2f` leads.'),
    },
    check: {
      when: either((e) => `${e}.buffers[file=${lit(REPORT)}].text = ${lit(REPORT_V1_BUF)} && ${e}.undo.seq_cur = 0 && ${e}.undo.seq_last >= 2`),
      fail: [
        ...fileFails(REPORT),
        { if: either((e) => `${e}.buffers[file=${lit(REPORT)}].text = ${lit(REPORT_V1_BUF)}`), say: bi('Текст тот, но он набран заново, а не взят из истории. Отмените свои правки и отступите по истории командой `:earlier`.', 'The text is right, but it was retyped, not taken from the history. Undo your changes and step back through the history with `:earlier`.') },
        { if: bufHas(REPORT, '15 percent') && bufHas(REPORT, 'Costs'), say: bi('Это нужный путь, но остановка рано: сейчас отменена только первая из двух правок. Отступите ещё на одно сохранение.', 'This is the right way, but it stops early: only one of the two edits is undone now. Step back one more write.') },
        { if: either((e) => `${e}.buffers[file=${lit(REPORT)}].text ~ '15 percent' && ${e}.undo.seq_last = 0`), say: bi('Редактор не видит истории этого файла. Так бывает, если файл перечитали с диска командой `:e!` после правок или если история записана другим редактором: историю Vim не читает Neovim, и наоборот. Нажмите «Сбросить машину» и откройте отчёт снова.', 'The editor sees no history for this file. It happens when the file was reread with `:e!` after changes or when the history was written by the other editor: Neovim does not read Vim’s history, and the other way round. Press “Reset the machine” and open the report again.') },
      ],
    },
    solutionTokens: [':earlier'],
  },
];

const undo: Lesson = {
  id: 'vim.undo',
  block: 'vim',
  title: bi('Отмена правок и дерево истории', 'Undo and the tree of history'),
  summary: bi('Отмена в Vim не стирает отменённое: история правок ветвится, и к любому прежнему состоянию можно вернуться, даже по времени и даже после выхода из редактора. В этом уроке вы научитесь ходить по этой истории.', 'Undo in Vim does not erase what was undone: the history of changes branches, and any earlier state can be reached, even by time and even after leaving the editor. In this lesson you learn to walk that history.'),
  introduces: ['vim.undo-tree'],
  uses: ['vim.dot', 'vim.text-object'],
  tier: 'core',
  minutes: 35,
  verifiedVersion: 'Vim 9.2.1352, Neovim 0.12.2 (Alpine 3.24, lab-editors)',
  sources: sources(
    [vimhelp('undo', 'Undo branches', 'undo-branches'), vimhelp('undo', 'Undo persistence', 'undo-persistence'), vimhelp('undo', ':earlier', ':earlier'), nvimdoc('undo', 'Undo and redo')],
    [vimhelpRu('undo', 'ветки отмены', 'undo-branches'), vimhelpRu('undo', 'сохранение истории отмены', 'undo-persistence'), nvimdocRu('undo', 'отмена и повтор'), WIKI_VIM_RU],
  ),
  sections: [
    {
      id: 'hook',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Вы переписали абзац отчёта, потом передумали, нажали `u` несколько раз и поправили ещё одну мелочь. А через минуту выясняется, что тот самый первый вариант абзаца и был нужен. Во многих редакторах на этом всё: после отмены и новой правки отменённое пропадает. В Vim не пропадает ничего. История правок у него не прямая, а дерево, и по нему можно вернуться к любому состоянию, в том числе «каким файл был десять минут назад» или «каким он был два сохранения назад».',
        'You rewrote a paragraph of a report, changed your mind, pressed `u` a few times and fixed one more small thing. A minute later it turns out that the very first version of the paragraph was the right one. In many editors that is the end: after an undo and a new change the undone text is gone. In Vim nothing is gone. Its history of changes is not a line but a tree, and you can go back along it to any state, including “what the file was ten minutes ago” or “what it was two saves ago”.',
      ),
    },
    {
      id: 'basics',
      kind: 'text',
      step: 'explain',
      title: bi('Отмена, повтор и границы одной правки', 'Undo, redo and the bounds of one change'),
      body: bi(
        'Клавиша `u` отменяет последнее изменение, а Ctrl-R возвращает отменённое. Изменение здесь то же самое, что повторяет точка: всё от команды правки до возвращения в нормальный режим. Поэтому если вы десять минут печатали в режиме вставки, не выходя из него, `u` отменит весь этот текст разом. Чтобы разбить долгую вставку на части, внутри режима вставки нажимают Ctrl-G и `u`: с этого места Vim начинает новое изменение, и отмена не уйдёт дальше него.\n\nЗаглавная `U` устроена по-другому. Она отменяет все изменения последней правленой строки, а повторное `U` возвращает их. Эта команда досталась от редактора vi и считается сама изменением, так что `u` после неё отменит саму `U`. В повседневной работе она почти не нужна.',
        '`u` undoes the last change, and Ctrl-R brings the undone back. A change here is the same one the dot repeats: everything from the editing command to the return to Normal mode. So if you typed in Insert mode for ten minutes without leaving it, `u` undoes all that text at once. To split a long insert into parts, press Ctrl-G and `u` inside Insert mode: from there Vim starts a new change, and an undo will not go past it.\n\nThe capital `U` works differently. It undoes all the changes of the last changed line, and a second `U` brings them back. It comes from vi and counts as a change itself, so `u` after it undoes the `U`. In daily work you hardly need it.',
      ),
    },
    {
      id: 'tree',
      kind: 'text',
      step: 'explain',
      title: bi('Почему история ветвится и как по ней ходить', 'Why the history branches and how to walk it'),
      body: bi(
        'Представьте, что вы удалили абзац, отменили удаление и исправили опечатку. В прямой истории удаление пропало бы: новая правка сделана после отмены и заняла его место. Vim же хранит [[vim.undo-tree|дерево отмены]]: правка после отмены начинает новую ветку, а старая ветка с удалённым абзацем остаётся на месте. Клавиши `u` и Ctrl-R ходят только вверх и вниз по текущей ветке, поэтому до удалённого абзаца они не доведут.\n\nДля этого есть другие команды. `g-` и `g+` ходят по всем состояниям текста в том порядке, в каком они появлялись, через любые ветки: после трёх правок из примера одно нажатие `g-` вернёт текст без второго абзаца и с опечаткой. Команда `:undolist` показывает концы веток, а функция `undotree()` возвращает всё дерево для скриптов; тренажёр в этом уроке смотрит на неё.\n\nКоманды `:earlier` и `:later` ходят по той же истории по времени или по сохранениям. `:earlier 10m` возвращает текст, каким он был десять минут назад, `:earlier 30s` — тридцать секунд назад, а `:later 3f` переходит на три сохранения файла вперёд. Буква `f` здесь означает запись файла: `:earlier 1f` возвращает текст к последнему сохранению, а если изменений после него не было, то к предыдущему.',
        'Imagine you deleted a paragraph, undid the deletion and fixed a typo. In a straight history the deletion would be lost: the new change was made after the undo and took its place. Vim instead keeps an [[vim.undo-tree|undo tree]]: a change after an undo starts a new branch, and the old branch with the deleted paragraph stays where it is. `u` and Ctrl-R only move up and down the current branch, so they will not lead to the deleted paragraph.\n\nOther commands do. `g-` and `g+` walk all the states of the text in the order they appeared, across any branches: after the three changes of the example, one `g-` brings back the text without the second paragraph and with the typo. `:undolist` shows the ends of the branches, and the `undotree()` function returns the whole tree for scripts; the trainer in this lesson looks at exactly that.\n\n`:earlier` and `:later` walk the same history by time or by saves. `:earlier 10m` brings back the text as it was ten minutes ago, `:earlier 30s` thirty seconds ago, and `:later 3f` goes three file writes forward. The letter `f` here means a file write: `:earlier 1f` returns the text to the last save, and if there were no changes after it, to the one before.',
      ),
    },
    {
      id: 'undofile',
      kind: 'text',
      step: 'explain',
      title: bi('История правок после выхода из редактора', 'The history of changes after leaving the editor'),
      body: bi(
        'Обычно история правок хранится, пока открыт буфер, и пропадает, когда вы выходите из редактора. Опция `undofile` сохраняет её в отдельный файл при каждой записи и читает при следующем открытии, так что `u` и `:earlier` работают и на следующий день. Где лежат такие файлы, задаёт опция `undodir`. В Vim она по умолчанию указывает на каталог самого файла, и рядом с ним появляется скрытый файл вроде `.report.txt.un~`, поэтому в настройках её обычно направляют в отдельный каталог. В Neovim каталог по умолчанию уже отдельный, `~/.local/state/nvim/undo`. Файлы истории Vim и Neovim пишут в разных форматах, так что историю, записанную одним редактором, другой не прочтёт.\n\nИстория в файле привязана к содержимому: если файл изменили снаружи, например другой программой, Vim заметит расхождение и историю не загрузит. То же самое случится, если перечитать файл с диска командой `:e!` после правок. В учебной машине этого урока `undofile` включена для обоих редакторов, и история отчёта во второй цели уже записана.',
        'Usually the history of changes lasts while the buffer is open and is gone when you leave the editor. The `undofile` option saves it to a separate file on every write and reads it on the next open, so `u` and `:earlier` work the next day too. Where such files go is set by `undodir`. In Vim it defaults to the file’s own directory, and a hidden file like `.report.txt.un~` appears next to it, so configs usually point it at a directory of its own. In Neovim the default directory is separate already, `~/.local/state/nvim/undo`. Vim and Neovim write their history files in different formats, so a history written by one editor cannot be read by the other.\n\nThe history in the file is tied to the contents: if the file was changed outside, by another program say, Vim notices the mismatch and does not load the history. The same happens when you reread the file from disk with `:e!` after changes. On this lesson’s course machine `undofile` is on for both editors, and the report’s history for the second goal is already written.',
      ),
    },
    {
      id: 'lab',
      kind: 'widget',
      step: 'practice',
      widget: 'v86.editor',
      props: lab(bi('### История в настоящем редакторе\n\nОбе цели проверяют не только текст, но и историю правок буфера. Текст, набранный заново, не засчитывается: нужно вернуть его из истории.', '### History in a real editor\n\nBoth goals check not only the text but the buffer’s history of changes. Retyped text does not count: bring it back from the history.'), UNDO_TASKS, UNDO_SETUP),
    },
    { id: 'quiz', kind: 'quiz', step: 'exit', items: ['vim.q.undo-branch', 'vim.q.earlier-f', 'vim.q.ctrl-g-u'] },
    {
      id: 'exam',
      kind: 'callout',
      step: 'review',
      tone: 'note',
      title: bi('Экзамен модуля о грамматике правки', 'The exam of the module on the grammar of editing'),
      body: bi(
        'Модуль закончен. [Экзамен модуля](#/exam/vim.exam.m1) состоит из пяти задач в настоящем редакторе на новых файлах: правка через текстовый объект в YAML, серия правок формулой точки, замена шести вхождений через `cgn`, правка столбца визуальным блоком и возврат состояния через дерево отмены. На него отведено 25 минут, и время только записывается в протокол. Экзамен засчитан, если решены четыре задачи из пяти, и задача на дерево отмены среди них обязательна. Число нажатий на экзамене не считается.',
        'The module is done. [The module exam](#/exam/vim.exam.m1) has five tasks in a real editor on new files: an edit through a text object in YAML, a series of edits with the dot formula, replacing six occurrences with `cgn`, a column edit with Visual block and bringing back a state through the undo tree. It takes 25 minutes, and the time only goes into the record. The exam passes with four tasks of five, and the undo-tree task must be among them. Keystrokes are not counted in the exam.',
      ),
    },
  ],
};

export const M1B_LESSONS: Lesson[] = [dot, visual, undo];

export const M1B_QUIZ: QuizItem[] = [
  {
    id: 'vim.q.dw-dot',
    kind: 'mcq',
    concepts: ['vim.dot'],
    prompt: bi('Дана строка `alpha beta gamma delta`, и курсор стоит на первой букве. Что останется после `dw.`?', 'The line `alpha beta gamma delta`, the cursor on the first letter. What is left after `dw.`?'),
    options: [
      opt('right', keyCase('q.dw-dot').target.text, undefined, true),
      opt('one', 'beta gamma delta', bi('Это результат одного `dw`; точка повторяет удаление слова ещё раз.', 'That is the result of one `dw`; the dot repeats the word deletion once more.')),
      opt('line', bi('пустая строка', 'an empty line'), bi('Точка повторяет последнее изменение, `dw`, а не удаляет всю строку.', 'The dot repeats the last change, `dw`, and does not delete the whole line.')),
    ],
    explain: bi('Ответ проверен в настоящих Vim и Neovim: `dw` удаляет `alpha` с пробелом, а точка повторяет это на `beta`.', 'The answer is checked in real Vim and Neovim: `dw` deletes `alpha` with its space, and the dot repeats it on `beta`.'),
  },
  {
    id: 'vim.q.counts',
    kind: 'mcq',
    concepts: ['vim.count'],
    prompt: bi('Дана строка `one two three four five`, и курсор стоит на первой букве. Что останется после `2d2w`?', 'The line `one two three four five`, the cursor on the first letter. What is left after `2d2w`?'),
    options: [
      opt('right', keyCase('q.counts').target.text, undefined, true),
      opt('two', 'three four five', bi('Так было бы после `d2w`. Два счётчика перемножаются: два раза по два слова.', 'That would be `d2w`. Two counts multiply: twice two words.')),
      opt('add', 'four five', bi('Счётчики не складываются, а перемножаются: удаляется четыре слова, а не три.', 'Counts do not add up but multiply: four words go, not three.')),
    ],
  },
  {
    id: 'vim.q.dollar-a',
    kind: 'mcq',
    concepts: ['vim.dot'],
    prompt: bi('Вы дописали точку с запятой в конец строки командами `$`, затем `a;` и Esc, а потом нажали `j` и точку. Что получится на следующей строке?', 'You appended a semicolon to a line with `$`, then `a;` and Esc, and then pressed `j` and the dot. What happens on the next line?'),
    options: [
      opt('cursor', bi('точка с запятой встанет там, где оказался курсор после `j`, а не обязательно в конце строки', 'the semicolon goes where the cursor landed after `j`, not necessarily at the end of the line'), undefined, true),
      opt('end', bi('точка с запятой встанет в конец следующей строки, как и в первый раз', 'the semicolon goes to the end of the next line, just as the first time'), bi('Точка повторяет только изменение, `a;`, а движение `$` изменением не было. В конец строки вела бы `A;`.', 'The dot repeats only the change, `a;`; the `$` motion was not a change. `A;` would lead to the end of the line.')),
      opt('none', bi('ничего не случится: точка не умеет повторять то, что набрано в режиме вставки', 'nothing happens: the dot cannot repeat what was typed in Insert mode'), bi('Точка повторяет и вставку, вместе с набранным текстом.', 'The dot repeats inserts too, with the typed text.')),
    ],
  },
  {
    id: 'vim.q.cgn-order',
    kind: 'order',
    concepts: ['vim.dot'],
    prompt: bi('Расставьте шаги переименования переменной `tmp` в `work` по порядку.', 'Put the steps of renaming the variable `tmp` to `work` in order.'),
    steps: [
      { id: 'cursor', text: bi('поставить курсор на слово `tmp`', 'put the cursor on the word `tmp`') },
      { id: 'star', text: '*' },
      { id: 'cgn', text: 'cgn' },
      { id: 'type', text: bi('набрать `work` и нажать Esc', 'type `work` and press Esc') },
      { id: 'dot', text: bi('нажимать `.` на каждом следующем вхождении', 'press `.` for each following occurrence') },
    ],
  },
  {
    id: 'vim.q.visual-dot',
    kind: 'mcq',
    concepts: ['vim.visual', 'vim.dot'],
    prompt: bi('В файле шесть строк: `a`, `b`, `c`, `d`, `e`, `f`. Курсор стоит на первой строке. Вы набираете `Vjd`, затем `j` и точку. Какие строки останутся?', 'A file has six lines: `a`, `b`, `c`, `d`, `e`, `f`. The cursor is on the first. You type `Vjd`, then `j` and the dot. Which lines remain?'),
    options: [
      opt('right', keyCase('q.visual-dot').target.text.split('\n').join(', '), undefined, true),
      opt('one', 'c, e, f', bi('Точка после визуального режима удаляет кусок того же размера, две строки, а не одну.', 'The dot after Visual mode deletes a piece of the same size, two lines, not one.')),
      opt('same', 'c, d, e, f', bi('Точка повторяет удаление, а не только выделение, так что строки `d` и `e` тоже удалятся.', 'The dot repeats the deletion, not just the selection, so `d` and `e` go too.')),
    ],
  },
  {
    id: 'vim.q.block-A',
    kind: 'mcq',
    concepts: ['vim.visual'],
    prompt: bi('Строки разной длины, и в конец каждой нужно дописать `,`. Что сделать после Ctrl-V и выделения строк вниз?', 'Lines differ in length, and `,` must be appended to each. What do you do after Ctrl-V and selecting the lines down?'),
    options: [
      opt('dollar', bi('`$`, затем `A,` и Esc', '`$`, then `A,` and Esc'), undefined, true),
      opt('A', bi('сразу `A,` и Esc', '`A,` and Esc straight away'), bi('Без `$` блок кончается в колонке курсора, и запятая встанет в одну колонку, а не в конец каждой строки.', 'Without `$` the block ends at the cursor’s column, and the comma goes into one column, not to the end of each line.')),
      opt('I', bi('`I,` и Esc', '`I,` and Esc'), bi('`I` вставляет текст перед блоком, то есть в начало выделенных колонок.', '`I` inserts text before the block, at the start of the selected columns.')),
    ],
  },
  {
    id: 'vim.q.visual-kinds',
    kind: 'match',
    concepts: ['vim.visual'],
    prompt: bi('Сопоставьте клавишу и то, что она делает в визуальном режиме или для него.', 'Match each key with what it does in or for Visual mode.'),
    pairs: [
      { id: 'v', left: 'v', right: bi('посимвольное выделение', 'a characterwise selection') },
      { id: 'V', left: 'V', right: bi('построчное выделение', 'a linewise selection') },
      { id: 'cv', left: 'Ctrl-V', right: bi('блочное выделение', 'a block selection') },
      { id: 'o', left: 'o', right: bi('перенос курсора на другой конец выделения', 'moving the cursor to the other end of the selection') },
      { id: 'gv', left: 'gv', right: bi('повтор последнего выделения', 'the last selection again') },
    ],
  },
  {
    id: 'vim.q.undo-branch',
    kind: 'mcq',
    concepts: ['vim.undo-tree'],
    prompt: bi('Дана строка `abc`, и курсор стоит на первой букве. Вы нажимаете `x`, затем `u`, затем `$x` и, наконец, `g-`. Какой текст на строке?', 'The line `abc`, the cursor on the first letter. You press `x`, then `u`, then `$x` and finally `g-`. What text is on the line?'),
    options: [
      opt('right', keyCase('q.undo-branch').target.text, undefined, true),
      opt('abc', 'abc', bi('Так было бы после `u`: она идёт вверх по текущей ветке. `g-` идёт по состояниям в порядке их появления и приходит в ветку с первым `x`.', 'That is what `u` would give: it goes up the current branch. `g-` walks the states in the order they appeared and reaches the branch with the first `x`.')),
      opt('ab', 'ab', bi('Это текущее состояние до `g-`; `g-` уводит из него на шаг назад по времени.', 'That is the state before `g-`; `g-` moves one step back in time from it.')),
    ],
    explain: bi('Ответ проверен в настоящих Vim и Neovim: состояние `bc` появилось раньше, чем `ab`, хотя лежит в другой ветке.', 'The answer is checked in real Vim and Neovim: the state `bc` appeared before `ab`, though it lies on another branch.'),
  },
  {
    id: 'vim.q.earlier-f',
    kind: 'mcq',
    concepts: ['vim.undo-tree'],
    prompt: bi('Файл сохраняли три раза, и после последнего сохранения вы ничего не меняли. Куда приведёт `:earlier 1f`?', 'The file was saved three times, and you changed nothing after the last save. Where does `:earlier 1f` lead?'),
    options: [
      opt('prev', bi('к тексту второго сохранения', 'to the text of the second save'), undefined, true),
      opt('last', bi('к тексту последнего сохранения', 'to the text of the last save'), bi('Так было бы, если бы после сохранения были изменения; без них `:earlier 1f` уходит к предыдущему сохранению.', 'That would be so with changes after the save; without them `:earlier 1f` goes to the save before.')),
      opt('minute', bi('к тексту минутной давности', 'to the text of a minute ago'), bi('Буква `f` означает сохранения файла, а не минуты; минуты пишутся буквой `m`.', 'The letter `f` means file writes, not minutes; minutes are written with `m`.')),
    ],
  },
  {
    id: 'vim.q.ctrl-g-u',
    kind: 'mcq',
    concepts: ['vim.undo-tree'],
    prompt: bi('Вы долго печатали в режиме вставки, не выходя из него, и `u` отменила весь текст разом. Как сделать так, чтобы отмена шла частями?', 'You typed in Insert mode for a long time without leaving it, and `u` undid all the text at once. How do you make undo go in parts?'),
    options: [
      opt('cgu', bi('нажимать Ctrl-G и `u` в режиме вставки, чтобы начать новое изменение', 'press Ctrl-G and `u` in Insert mode to start a new change'), undefined, true),
      opt('U', bi('отменять заглавной `U`, которая отменяет правки по одной строке', 'undo with the capital `U`, which undoes changes one line at a time'), bi('`U` отменяет все изменения строки разом, то есть ещё крупнее.', '`U` undoes all of a line’s changes at once, that is, even coarser.')),
      opt('ul', bi('увеличить опцию `undolevels`, чтобы Vim запоминал больше изменений', 'raise the `undolevels` option so that Vim remembers more changes'), bi('`undolevels` задаёт, сколько изменений помнить, а не где кончается одно изменение.', '`undolevels` sets how many changes to remember, not where one change ends.')),
    ],
  },
];
