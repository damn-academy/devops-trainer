// Module M1 of the Vim and Neovim course, lessons 1–3: operators and
// motions, motions along the line, text objects. Each lesson first gives the
// keys in the command trainer (CodeMirror, labelled as a command trainer, not Vim),
// then the same grammar on real files in real Vim or Neovim (lab-editors),
// judged by the editor's buffer and cursor.

import { bi } from '../../core/i18n';
import type { Lesson, QuizItem, Task } from '../../core/types';
import { GRAMMAR_DRILLS, LINE_DRILLS, OBJECT_DRILLS } from './drills';
import { keyCase } from './quiz-cases';
import { DIR, PRACTICAL_VIM, PRACTICAL_VIM_RU, TUTOR_RU, WIKI_VIM_RU, bufHas, either, fileFails, lab, lit, put, sources, vimhelp, vimhelpRu } from './shared';

/** A line of a file, exactly: the buffer contains it between two newlines. */
const line = (file: string, text: string) => bufHas(file, `\n${text}\n`);

const trainer = (items: typeof GRAMMAR_DRILLS, intro: ReturnType<typeof bi>) => ({ items, intro });

// ── vim.grammar ─────────────────────────────────────────────────────────────

export const GRAMMAR = `${DIR}/grammar.conf`;
export const GRAMMAR_TEXT = '# Service settings\nimage: nginx:1.27-alpine\nrestart: on-failure on-failure always\nlog_format = combined\nmax_body = 10m\n';

export const GRAMMAR_TASKS: Task[] = [
  {
    id: 'image',
    prompt: bi(`Откройте \`${GRAMMAR}\` и замените образ \`nginx:1.27-alpine\` на \`nginx:1.29\` одной командой замены, не стирая символы по одному.`, `Open \`${GRAMMAR}\` and replace the image \`nginx:1.27-alpine\` with \`nginx:1.29\` with one change command, without deleting characters one by one.`),
    chips: `vim ${GRAMMAR}`,
    hints: {
      H1: bi('Курсор ставится на начало образа, а оператор `c` с движением до конца СЛОВА, то есть до пробела, заменяет образ целиком.', 'Put the cursor at the start of the image; the `c` operator with a motion to the end of the WORD, that is, up to a space, changes the whole image.'),
      H2: bi('Целиком команда выглядит так: `cW`, затем `nginx:1.29` и Esc.', 'The whole command: `cW`, then `nginx:1.29` and Esc.'),
    },
    check: {
      when: line(GRAMMAR, 'image: nginx:1.29'),
      fail: [
        ...fileFails(GRAMMAR),
        { if: bufHas(GRAMMAR, 'nginx:1.29:') || bufHas(GRAMMAR, 'nginx:1.29.') || bufHas(GRAMMAR, '1.29-alpine'), say: bi('От старого образа осталась часть. Движение `w` останавливается на двоеточии, точке и дефисе, а `W` идёт до пробела. Отмените правку командой `u` и замените образ через `cW`.', 'Part of the old image is left. The `w` motion stops at a colon, a dot and a hyphen, while `W` runs to a space. Undo with `u` and change the image with `cW`.') },
      ],
    },
    solutionTokens: ['cW'],
  },
  {
    id: 'restart',
    prompt: bi('В строке `restart:` слово `on-failure` повторено дважды по ошибке, а правильное значение — `always`. Удалите оба лишних слова, чтобы осталась строка `restart: always`.', 'In the `restart:` line the word `on-failure` is repeated twice by mistake, and the right value is `always`. Delete both extra words so that the line reads `restart: always`.'),
    hints: {
      H1: bi('В `on-failure` есть дефис, поэтому для `w` это три слова, а для `W` одно. Счётчик перед движением удалит два СЛОВА сразу.', '`on-failure` has a hyphen, so for `w` it is three words and for `W` one. A count before the motion deletes two WORDs at once.'),
      H2: bi('На первом `on-failure` наберите `d2W`.', 'On the first `on-failure` type `d2W`.'),
    },
    check: {
      when: line(GRAMMAR, 'restart: always'),
      fail: [
        ...fileFails(GRAMMAR),
        { if: bufHas(GRAMMAR, '\nrestart: failure') || bufHas(GRAMMAR, '\nrestart: -failure'), say: bi('От слова `on-failure` осталась часть: движение `w` считает дефис отдельным словом. Отмените правку и удалите по СЛОВАМ, через `W`.', 'Part of `on-failure` is left: the `w` motion takes the hyphen as a word of its own. Undo and delete by WORDs, with `W`.') },
        { if: bufHas(GRAMMAR, '\nrestart:always') || bufHas(GRAMMAR, '\nrestart: \n'), say: bi('Удалилось на одно слово больше или меньше, чем нужно: после двоеточия должны остаться пробел и `always`.', 'One word too many or too few went: after the colon there must remain a space and `always`.') },
      ],
    },
    solutionTokens: ['d2W'],
  },
  {
    id: 'upper',
    prompt: bi('Сделайте имя параметра `log_format` заглавными буквами: `LOG_FORMAT`. Значение `combined` оставьте как есть.', 'Make the parameter name `log_format` uppercase: `LOG_FORMAT`. Leave the value `combined` as it is.'),
    hints: {
      H1: bi('Перевод в заглавные — тоже оператор, он набирается двумя клавишами `gU` и, как `d`, ждёт движение.', 'Making uppercase is an operator too; it is typed as two keys, `gU`, and waits for a motion just like `d`.'),
      H2: bi('В начале строки наберите `gUw`: знак подчёркивания входит в слово.', 'At the start of the line type `gUw`: the underscore belongs to the word.'),
    },
    check: {
      when: line(GRAMMAR, 'LOG_FORMAT = combined'),
      fail: [
        ...fileFails(GRAMMAR),
        { if: bufHas(GRAMMAR, 'COMBINED'), say: bi('Заглавными стало и значение. Отмените правку командой `u` и примените оператор только к имени, с движением `w` или `e`.', 'The value became uppercase too. Undo with `u` and apply the operator to the name only, with the `w` or `e` motion.') },
        { if: bufHas(GRAMMAR, 'LOG_format') || bufHas(GRAMMAR, 'LOG_FORmat'), say: bi('Заглавной стала только часть имени. Движение должно дойти до конца слова `log_format`.', 'Only part of the name became uppercase. The motion must reach the end of the word `log_format`.') },
      ],
    },
    solutionTokens: ['gUw'],
  },
];

const grammar: Lesson = {
  id: 'vim.grammar',
  block: 'vim',
  title: bi('Глагол и существительное: как Vim собирает команду правки', 'Verb and noun: how Vim builds an editing command'),
  summary: bi('Команды Vim не нужно зубрить по одной: они складываются из оператора и движения, как предложение из глагола и существительного. В этом уроке вы разберёте операторы и движения по словам.', 'Vim’s commands need not be learned one by one: they are built from an operator and a motion, like a sentence from a verb and a noun. In this lesson you take apart the operators and the word motions.'),
  introduces: ['vim.operator', 'vim.motion'],
  uses: ['vim.normal-mode', 'vim.help-tag'],
  tier: 'core',
  minutes: 40,
  verifiedVersion: 'Vim 9.2.1352, Neovim 0.12.2 (Alpine 3.24, lab-editors)',
  sources: sources(
    [vimhelp('motion', 'Operators', 'operator'), vimhelp('motion', 'Word motions', 'word-motions'), vimhelp('options', "'iskeyword'", "'iskeyword'"), PRACTICAL_VIM],
    [vimhelpRu('motion', 'операторы', 'operator'), vimhelpRu('motion', 'движения по словам', 'word-motions'), PRACTICAL_VIM_RU, TUTOR_RU],
  ),
  sections: [
    {
      id: 'hook',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Вы обновляете версию образа в файле настроек на сервере. Курсор стоит в начале `nginx:1.27-alpine`, и рука по привычке тянется зажать клавишу `x` и стирать символы, пока не сотрётся всё ненужное, а потом набирать новое в режиме вставки. Опытный пользователь Vim делает то же самое двумя клавишами и новым текстом, и дело не в памяти на сочетания: он знает правило, по которому команды Vim складываются из частей. Освоив это правило, вы будете знать девяносто команд, запомнив два десятка клавиш.',
        'You are bumping an image version in a settings file on a server. The cursor is at the start of `nginx:1.27-alpine`, and your hand reaches for `x`, to hold it until everything unneeded is gone and then type the new text in Insert mode. An experienced Vim user does the same with two keys and the new text, and it is not a memory for shortcuts: they know the rule by which Vim’s commands are built from parts. Once you have that rule, you know ninety commands while remembering a couple of dozen keys.',
      ),
    },
    {
      id: 'verbs',
      kind: 'text',
      step: 'explain',
      title: bi('Оператор говорит, что сделать, а движение говорит, с чем', 'The operator says what to do, the motion says to what'),
      body: bi(
        'Большая часть команд правки в нормальном режиме устроена как короткое предложение. Сначала вы набираете [[vim.operator|оператор]], то есть глагол: что сделать с текстом. Операторов немного, и каждый из них обозначается одной или двумя клавишами:\n\n- `d` удаляет;\n- `c` удаляет и сразу переводит в режим вставки, то есть заменяет;\n- `y` копирует, в терминах Vim «вытягивает» (yank);\n- `>` и `<` сдвигают строки вправо и влево на ширину отступа;\n- `=` выравнивает отступы по правилам языка файла;\n- `gu`, `gU` и `g~` переводят текст в строчные, в заглавные и меняют регистр букв на противоположный;\n- `gq` переносит длинные строки по ширине текста.\n\nКогда оператор набран, Vim ещё ничего не делает и ждёт, к какому куску текста его применить. Это состояние называется ожиданием оператора (operator-pending), и курсор в нём часто меняет форму. Теперь нужно назвать кусок текста, и проще всего сделать это [[vim.motion|движением]], то есть той же командой, которой вы двигаете курсор. Оператор действует на текст от курсора до того места, куда привело бы движение: `dw` удаляет до начала следующего слова, `d$` до конца строки, `y}` копирует до конца абзаца.\n\nПеред движением можно поставить число, и тогда движение повторится столько раз: `d3w` удаляет три слова. Если удвоить оператор, он подействует на всю текущую строку: `dd` удаляет строку, `yy` копирует её, `>>` сдвигает её вправо. Если вы ошиблись, нажмите Esc посреди команды, и Vim забудет начатое.',
        'Most editing commands in Normal mode are built like a short sentence. First you type an [[vim.operator|operator]], a verb: what to do with the text. Operators are few, each written as one or two keys:\n\n- `d` deletes;\n- `c` deletes and goes straight to Insert mode, that is, changes;\n- `y` copies, in Vim’s words “yanks”;\n- `>` and `<` shift lines right and left by one indent;\n- `=` reindents by the rules of the file’s language;\n- `gu`, `gU` and `g~` make text lowercase, uppercase and flip its case;\n- `gq` wraps long lines to the text width.\n\nAfter an operator Vim does nothing yet: it waits for the piece of text to apply it to. This state is called operator-pending, and the cursor often changes shape in it. Now you name the piece of text, and the simplest way is a [[vim.motion|motion]], the same command you move the cursor with. The operator acts on the text from the cursor to where the motion would take it: `dw` deletes to the start of the next word, `d$` to the end of the line, `y}` copies to the end of the paragraph.\n\nA number before the motion repeats it: `d3w` deletes three words. Doubling the operator makes it act on the whole current line: `dd` deletes the line, `yy` copies it, `>>` shifts it right. Made a mistake? Press Esc in the middle of a command, and Vim forgets what you started.',
      ),
    },
    {
      id: 'words',
      kind: 'text',
      step: 'explain',
      title: bi('Где для Vim кончается слово', 'Where a word ends for Vim'),
      body: bi(
        'Движений по словам шесть, и они различаются по двум признакам: куда встаёт курсор и что считается словом. Движение `w` переходит на начало следующего слова, `e` на конец текущего или следующего, `b` назад на начало слова, а `ge` назад на конец предыдущего.\n\nСловом Vim считает непрерывную цепочку букв, цифр и знаков подчёркивания или непрерывную цепочку остальных знаков, кроме пробелов. Поэтому в строке `image: nginx:1.27-alpine` для `w` целых девять слов: `image`, двоеточие, `nginx`, ещё одно двоеточие, `1`, точка, `27`, дефис, `alpine`. Какие символы входят в слово, задаёт опция `iskeyword`, и в разных типах файлов она разная: в файлах на языке Lisp в слово входит дефис, а в обычном тексте нет.\n\nЗаглавные буквы `W`, `E`, `B` и `gE` делают то же самое, но словом считают всё, что стоит между пробелами. Справка называет такое слово СЛОВОМ (WORD), заглавными буквами. Для `W` вся запись `nginx:1.27-alpine` — одно СЛОВО, и команда `cW` заменяет её целиком. Из этого следует простое правило: если текст выглядит как одно слово, но в нём есть точки, двоеточия, дефисы или косые черты, берите движение с заглавной буквой.\n\nУ команды `cw` есть одна давняя особенность. Если курсор стоит на слове, `cw` ведёт себя как `ce` и не трогает пробел после слова. Так сделано ещё в редакторе vi, и справка описывает это отдельно, в статье `:help cw`.',
        'There are six word motions, and they differ in two ways: where the cursor lands and what counts as a word. `w` goes to the start of the next word, `e` to the end of the current or next one, `b` back to the start of a word, and `ge` back to the end of the previous one.\n\nVim takes a word to be an unbroken run of letters, digits and underscores, or an unbroken run of other characters except spaces. So in the line `image: nginx:1.27-alpine` there are nine words for `w`: `image`, a colon, `nginx`, another colon, `1`, a dot, `27`, a hyphen, `alpine`. Which characters belong to a word is set by the `iskeyword` option, and it differs between file types: in Lisp files the hyphen belongs to a word, in plain text it does not.\n\nThe capitals `W`, `E`, `B` and `gE` do the same, but take as a word everything between spaces. The help calls such a word a WORD, in capitals. For `W` the whole `nginx:1.27-alpine` is one WORD, and `cW` changes it whole. Hence a simple rule: if the text looks like one word but has dots, colons, hyphens or slashes in it, take the motion with a capital letter.\n\n`cw` has one old peculiarity. When the cursor is on a word, `cw` acts like `ce` and leaves the space after the word alone. It has been so since the vi editor, and the help describes it separately, in `:help cw`.',
      ),
    },
    {
      id: 'trainer',
      kind: 'widget',
      step: 'try',
      widget: 'editor.drill',
      props: trainer(GRAMMAR_DRILLS, bi('Сначала попробуйте команды в тренажёре команд Vim и Emacs. Он запускается мгновенно и работает на любом устройстве, а Esc, Ctrl и стрелки вынесены в нём на экранные кнопки, но это эмуляция, а не Vim. Проверяется результат, то есть текст и место курсора, а не то, какими клавишами вы к нему пришли.', 'First try the commands in the Vim and Emacs command trainer. It starts at once and works on any device, with Esc, Ctrl and the arrows as on-screen buttons, but it is an emulation, not Vim. The result is checked, the text and the cursor position, not the keys that got you there.')),
    },
    {
      id: 'lab',
      kind: 'widget',
      step: 'practice',
      widget: 'v86.editor',
      props: lab(bi('### Те же команды в настоящем редакторе\n\nОткройте файл настроек сервиса в Vim или Neovim. Каждая цель проверяет одну строку буфера; сохранять файл не обязательно.', '### The same commands in a real editor\n\nOpen the service settings file in Vim or Neovim. Each goal checks one line of the buffer; saving the file is not required.'), GRAMMAR_TASKS, [put(GRAMMAR, GRAMMAR_TEXT)]),
    },
    { id: 'quiz', kind: 'quiz', step: 'exit', items: ['vim.q.dw-de', 'vim.q.w-vs-W', 'vim.q.operators'] },
  ],
};

// ── vim.line-motions ────────────────────────────────────────────────────────

export const JSONF = `${DIR}/timeouts.json`;
export const JSON_TEXT = '{\n  "retries": 3,\n  "timeout": "30s",\n  "backoff": [1, 2, 4]\n}\n';
const cursorAt = (lnum: number, col: number) => either((e) => `${e}.buf.file = ${lit(JSONF)} && ${e}.cursor.lnum = ${lnum} && ${e}.cursor.col = ${col}`);

export const LINE_TASKS: Task[] = [
  {
    id: 'quote',
    prompt: bi(
      `Откройте \`${JSONF}\`, перейдите на строку с \`"timeout"\` и поставьте курсор на третью кавычку этой строки, то есть на открывающую кавычку значения \`"30s"\`. Двигайтесь поиском символа, а не стрелками. Когда курсор встанет на место, выполните \`:DtDone\` — эта команда тренажёра сообщает, что вы закончили, — или нажмите «Проверить» над терминалом.`,
      `Open \`${JSONF}\`, go to the line with \`"timeout"\` and put the cursor on the third quote of that line, the opening quote of the value \`"30s"\`. Move with character search, not with the arrows. When the cursor is in place, run \`:DtDone\`, the trainer’s command that says you are done, or press “Check” above the terminal.`,
    ),
    chips: `vim ${JSONF}`,
    hints: {
      H1: bi('`f"` прыгает к следующей кавычке строки, а `;` повторяет прыжок. Перед `f` можно поставить счётчик.', '`f"` jumps to the next quote on the line, and `;` repeats the jump. A count can go before `f`.'),
      H2: bi('На строке с `"timeout"` наберите `0` и `3f"`.', 'On the `"timeout"` line type `0` and `3f"`.'),
    },
    check: {
      when: cursorAt(3, 14),
      fail: [
        ...fileFails(JSONF),
        { if: either((e) => `${e}.buf.file = ${lit(JSONF)} && ${e}.cursor.lnum = 3 && ${e}.cursor.col in [3, 11]`), say: bi('Курсор стоит на кавычке, но не на третьей: на строке их четыре, и нужна открывающая кавычка значения.', 'The cursor is on a quote, but not the third: the line has four, and you need the opening quote of the value.') },
        { if: either((e) => `${e}.buf.file = ${lit(JSONF)} && ${e}.cursor.lnum = 3 && ${e}.cursor.col = 18`), say: bi('Это последняя, четвёртая кавычка. Вернитесь на одну назад: `,` повторяет поиск в обратную сторону.', 'This is the last, fourth quote. Go back one: `,` repeats the search in the other direction.') },
        { if: either((e) => `${e}.buf.file = ${lit(JSONF)} && ${e}.cursor.lnum = 3 && ${e}.cursor.col = 13`), say: bi('Курсор стоит на символ левее кавычки. Так останавливается `t"`: этот поиск встаёт перед символом. Нужна сама кавычка, а на неё ставит `f"`.', 'The cursor is one character left of the quote. That is where `t"` stops: it lands before the character. You need the quote itself, which `f"` lands on.') },
        { if: either((e) => `${e}.buf.file = ${lit(JSONF)} && ${e}.cursor.lnum = 3 && ${e}.cursor.col = 15`), say: bi('Курсор стоит на символ правее кавычки. Так останавливается `T"`, поиск назад: он встаёт сразу за символом. Нужна сама кавычка, а на неё ставят `f"` и `F"`.', 'The cursor is one character right of the quote. That is where `T"`, the backward search, stops: it lands just after the character. You need the quote itself, which `f"` and `F"` land on.') },
        { if: either((e) => `${e}.buf.file = ${lit(JSONF)} && ${e}.cursor.lnum != 3`), say: bi('Курсор не на строке с `"timeout"`, а это третья строка файла.', 'The cursor is not on the `"timeout"` line, which is the third line of the file.') },
      ],
    },
    solutionTokens: ['3f"'],
  },
  {
    id: 'backoff',
    prompt: bi('Оставьте в массиве `backoff` только первое число: строка должна стать `"backoff": [1]`. Удалите лишнее одной командой, от первой запятой до закрывающей скобки, не трогая саму скобку.', 'Keep only the first number in the `backoff` array: the line must read `"backoff": [1]`. Delete the rest with one command, from the first comma to the closing bracket, leaving the bracket.'),
    hints: {
      H1: bi('`t]` останавливается за один символ до скобки, поэтому `dt]` удаляет всё до неё.', '`t]` stops one character before the bracket, so `dt]` deletes everything up to it.'),
      H2: bi('На строке `backoff` наберите `f,` и затем `dt]`.', 'On the `backoff` line type `f,` and then `dt]`.'),
    },
    check: {
      when: line(JSONF, '  "backoff": [1]'),
      fail: [
        ...fileFails(JSONF),
        { if: bufHas(JSONF, '"backoff": [1\n'), say: bi('Вместе с числами удалилась и закрывающая скобка: `f]` включает символ, к которому прыгает. Отмените правку и удалите через `t]`.', 'The closing bracket went too: `f]` includes the character it jumps to. Undo and delete with `t]`.') },
      ],
    },
    solutionTokens: ['dt]'],
  },
  {
    id: 'brace',
    prompt: bi('Поставьте курсор на открывающую фигурную скобку в первой строке и одним движением перейдите к парной ей закрывающей скобке. Затем выполните `:DtDone` или нажмите «Проверить».', 'Put the cursor on the opening brace on the first line and with one motion go to its matching closing brace. Then run `:DtDone` or press “Check”.'),
    hints: { H1: bi('Движение `%` прыгает от скобки к её паре.', 'The `%` motion jumps from a bracket to its pair.') },
    check: { when: cursorAt(5, 1), fail: [...fileFails(JSONF)] },
    solutionTokens: ['%'],
  },
];

const lineMotions: Lesson = {
  id: 'vim.line-motions',
  block: 'vim',
  title: bi('Движения по строке и по экрану', 'Motions along the line and the screen'),
  summary: bi('Чтобы править быстро, нужно быстро попадать в нужное место. В этом уроке вы научитесь прыгать к символу строки, к её началу и концу, к краям экрана и к парной скобке и пользоваться этими прыжками вместе с операторами.', 'To edit fast you need to get to the right place fast. In this lesson you learn to jump to a character of the line, to its start and end, to the edges of the screen and to the matching bracket, and to use these jumps with operators.'),
  introduces: ['vim.char-search'],
  uses: ['vim.operator', 'vim.motion'],
  tier: 'core',
  minutes: 35,
  verifiedVersion: 'Vim 9.2.1352, Neovim 0.12.2 (Alpine 3.24, lab-editors)',
  sources: sources(
    [vimhelp('motion', 'Left-right motions', 'left-right-motions'), vimhelp('motion', 'Various motions', 'various-motions'), vimhelp('scroll', 'Scrolling relative to the cursor', 'scroll-cursor'), PRACTICAL_VIM],
    [vimhelpRu('motion', 'движения влево и вправо', 'left-right-motions'), vimhelpRu('scroll', 'прокрутка относительно курсора', 'scroll-cursor'), PRACTICAL_VIM_RU, WIKI_VIM_RU],
  ),
  sections: [
    {
      id: 'hook',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Посреди длинной строки настроек нужно поправить одно значение, и курсор стоит в её начале. Если нажимать `l` или стрелку, курсор поползёт по символу, и на строке в восемьдесят знаков это займёт пару десятков нажатий. В Vim до нужного места обычно два-три нажатия: прыжок к символу, который стоит рядом с целью, и, может быть, повтор этого прыжка. Те же прыжки работают как движения после оператора, поэтому вместе с ними вы получаете команды вроде «удалить до запятой» и «заменить до закрывающей скобки».',
        'In the middle of a long settings line you need to fix one value, and the cursor is at its start. Pressing `l` or the arrow makes the cursor crawl character by character, and on an eighty-character line that is a couple of dozen presses. In Vim the right place is usually two or three presses away: a jump to a character next to the target and perhaps a repeat of that jump. The same jumps work as motions after an operator, so with them you get commands like “delete up to the comma” and “change up to the closing bracket”.',
      ),
    },
    {
      id: 'find',
      kind: 'text',
      step: 'explain',
      title: bi('Прыжок к символу строки и его повтор', 'A jump to a character of the line and its repeat'),
      body: bi(
        'Четыре движения ищут символ в текущей строке, и вместе их называют [[vim.char-search|поиском символа в строке]]. Команда `f` с символом прыгает вперёд на этот символ: `f,` встаёт на ближайшую запятую справа. Команда `t` с символом прыгает вперёд, но останавливается за один символ до него: `t,` встаёт перед запятой. Заглавные `F` и `T` делают то же самое в обратную сторону, влево от курсора.\n\nПосле такого прыжка клавиша `;` повторяет его в ту же сторону, а `,` в обратную. Поэтому к третьей кавычке строки можно прийти как `f"` и два раза `;`, так и одной командой со счётчиком `3f"`. Обычно удобнее прыгнуть к редкому символу, который стоит рядом с целью, чем считать частые.\n\nРазница между `f` и `t` важнее всего вместе с оператором. Команда `df,` удаляет текст до запятой вместе с ней, а `dt,` удаляет до запятой и оставляет её на месте. Так же `ct)` заменяет аргумент функции и не трогает закрывающую скобку. Если на строке нет нужного символа, движение не выполняется, курсор остаётся на месте, и оператор тоже ничего не делает.',
        'Four motions look for a character on the current line; together they are called [[vim.char-search|in-line character search]]. `f` with a character jumps forward onto that character: `f,` lands on the nearest comma to the right. `t` with a character jumps forward but stops one character before it: `t,` lands before the comma. The capitals `F` and `T` do the same backwards, to the left of the cursor.\n\nAfter such a jump `;` repeats it in the same direction and `,` in the opposite one. So the third quote of a line can be reached as `f"` and `;` twice, or with one command and a count, `3f"`. Jumping to a rare character next to the target is usually easier than counting frequent ones.\n\nThe difference between `f` and `t` matters most with an operator. `df,` deletes the text up to the comma together with it, and `dt,` deletes up to the comma and leaves it. Likewise `ct)` changes a function’s argument and keeps the closing bracket. When the line has no such character, the motion fails, the cursor stays, and the operator does nothing either.',
      ),
    },
    {
      id: 'ends',
      kind: 'text',
      step: 'explain',
      title: bi('Начало и конец строки, края экрана, скобки и абзацы', 'Line start and end, screen edges, brackets and paragraphs'),
      body: bi(
        'Чтобы попасть в начало строки, есть два движения: `0` встаёт в первую колонку, а `^` на первый символ, который не пробел, то есть туда, где начинается текст после отступа. В конец строки ведёт `$`, а `g_` ведёт на последний символ, который не пробел. С операторами это даёт `d$` (то же самое делает `D`), `c^` и `y$`.\n\nДругие движения не привязаны к строке. `H`, `M` и `L` ставят курсор на верхнюю, среднюю и нижнюю строку экрана. Команды `zt`, `zz` и `zb` не двигают курсор, а прокручивают текст так, чтобы строка с курсором оказалась вверху, посередине или внизу экрана; это удобно, когда нужно показать коллеге место в файле или увидеть, что идёт после строки. Если в настройках задана опция `scrolloff`, как в `defaults.vim`, Vim оставляет над строкой с курсором несколько строк запаса.\n\nДвижение `%` прыгает от скобки к её паре: от `(` к `)`, от `{` к `}`, от `[` к `]`, и вложенные скобки по пути учитывает. Если курсор стоит не на скобке, `%` сначала ищет ближайшую скобку справа на этой строке. Команды `[(` и `[{` прыгают назад к открывающей скобке, внутри которой стоит курсор. Наконец, `(` и `)` ходят по предложениям, а `{` и `}` по абзацам, то есть по пустым строкам между кусками текста. Все эти движения работают и после операторов: `d%` удаляет скобку с содержимым, `y}` копирует до конца абзаца.',
        'There are two motions to the start of a line: `0` goes to the first column, and `^` to the first non-blank character, where the text after the indent begins. `$` leads to the end of the line, and `g_` to the last non-blank character. With operators this gives `d$` (`D` does the same), `c^` and `y$`.\n\nOther motions are not tied to the line. `H`, `M` and `L` put the cursor on the top, middle and bottom line of the screen. `zt`, `zz` and `zb` do not move the cursor; they scroll the text so that the cursor line is at the top, the middle or the bottom of the screen, handy when you show a colleague a place in a file or want to see what follows a line. When `scrolloff` is set, as in `defaults.vim`, Vim keeps a few lines of margin above the cursor line.\n\n`%` jumps from a bracket to its pair: from `(` to `)`, from `{` to `}`, from `[` to `]`, taking the nested brackets on the way into account. When the cursor is not on a bracket, `%` first looks for the nearest bracket to the right on the line. `[(` and `[{` jump back to the opening bracket the cursor is inside of. Finally, `(` and `)` move by sentences, and `{` and `}` by paragraphs, that is, by the empty lines between pieces of text. All these motions work after operators too: `d%` deletes a bracket with its contents, `y}` copies to the end of the paragraph.',
      ),
    },
    {
      id: 'trainer',
      kind: 'widget',
      step: 'try',
      widget: 'editor.drill',
      props: trainer(LINE_DRILLS, bi('Три упражнения в тренажёре команд Vim и Emacs, на прыжки по строке и к парной скобке. Тренажёр — эмуляция, а не Vim; проверяется текст и место курсора.', 'Three drills in the Vim and Emacs command trainer, on jumps along the line and to the matching bracket. The trainer is an emulation, not Vim; the text and the cursor position are checked.')),
    },
    {
      id: 'lab',
      kind: 'widget',
      step: 'practice',
      widget: 'v86.editor',
      props: lab(bi('### Прыжки в настоящем редакторе\n\nДве цели из трёх проверяют, где стоит курсор. Простое движение курсора тренажёр не замечает, поэтому, встав на место, выполните `:DtDone` или нажмите «Проверить».', '### Jumps in a real editor\n\nTwo of the three goals check where the cursor is. The trainer does not notice a bare cursor movement, so once in place run `:DtDone` or press “Check”.'), LINE_TASKS, [put(JSONF, JSON_TEXT)]),
    },
    { id: 'quiz', kind: 'quiz', step: 'exit', items: ['vim.q.f-semicolon', 'vim.q.t-vs-f', 'vim.q.zero-caret'] },
  ],
};

// ── vim.text-objects ────────────────────────────────────────────────────────

export const HTML = `${DIR}/report.html`;
export const HTML_TEXT = '<table class="old-table">\n  <tr><td>alpha</td><td>beta</td><td>gamma</td><td>delta</td><td>epsilon</td></tr>\n</table>\n<script>render(items, {limit: 10})</script>\n';

export const OBJECT_TASKS: Task[] = [
  {
    id: 'cells',
    prompt: bi(`Откройте \`${HTML}\` и замените содержимое пяти ячеек \`<td>\` числами от 1 до 5 по порядку, не трогая сами теги.`, `Open \`${HTML}\` and replace the contents of the five \`<td>\` cells with the numbers 1 to 5 in order, leaving the tags alone.`),
    chips: `vim ${HTML}`,
    hints: {
      H1: bi('Объект `it` — содержимое тега. Встаньте внутрь первой ячейки и замените её содержимое через `cit`.', 'The `it` object is the inside of a tag. Get inside the first cell and change its contents with `cit`.'),
      H2: bi('В первой ячейке наберите `cit1` и нажмите Esc; затем дважды нажмите `f>`, чтобы попасть в следующую ячейку, и снова наберите `cit`.', '`cit1` and Esc in the first cell; then `f>` twice to get into the next one, and `cit` again.'),
    },
    check: {
      when: bufHas(HTML, '  <tr><td>1</td><td>2</td><td>3</td><td>4</td><td>5</td></tr>\n'),
      fail: [
        ...fileFails(HTML),
        { if: either((e) => `${e}.buffers[file=${lit(HTML)}].text ~ '<td></td>' || (${e}.buffers[file=${lit(HTML)}].text && !(${e}.buffers[file=${lit(HTML)}].text ~ '</td></tr>'))`), say: bi('Теги ячеек повреждены или одна ячейка пуста. Отмените правки командой `u` столько раз, сколько нужно, и меняйте только содержимое, через `cit`.', 'The cell tags are damaged or a cell is empty. Undo with `u` as many times as needed and change only the contents, with `cit`.') },
      ],
    },
    solutionTokens: ['cit'],
  },
  {
    id: 'class',
    prompt: bi('Замените значение атрибута `class` таблицы на `report`, чтобы получилось `<table class="report">`.', 'Replace the value of the table’s `class` attribute with `report`, so that it reads `<table class="report">`.'),
    hints: { H1: bi('Объект `i"` — то, что стоит внутри кавычек; курсору не обязательно стоять в кавычках, Vim найдёт их на строке сам.', 'The `i"` object is what is inside the quotes; the cursor need not be inside them, Vim finds them on the line by itself.'), H2: bi('На первой строке наберите `ci"report` и нажмите Esc.', 'On the first line: `ci"report` and Esc.') },
    check: {
      when: bufHas(HTML, '<table class="report">\n'),
      fail: [...fileFails(HTML), { if: bufHas(HTML, '<table class=report>') || bufHas(HTML, '<table report>'), say: bi('Вместе со значением удалились кавычки: `a"` берёт и их. Для значения нужен `i"`.', 'The quotes went with the value: `a"` takes them too. For the value you need `i"`.') }],
    },
    solutionTokens: ['ci"'],
  },
  {
    id: 'args',
    prompt: bi('В вызове `render` замените оба аргумента на один, `rows`, чтобы получилось `render(rows)`. Начните с курсора внутри `{limit: 10}`.', 'In the `render` call replace both arguments with one, `rows`, so that it reads `render(rows)`. Start with the cursor inside `{limit: 10}`.'),
    hints: {
      H1: bi('Объект `i(` берёт содержимое ближайших круглых скобок вокруг курсора, а фигурные скобки ему не мешают.', 'The `i(` object takes the inside of the nearest round brackets around the cursor; braces do not get in its way.'),
      H2: bi('Внутри `{limit: 10}` наберите `ci(rows` и Esc.', 'Inside `{limit: 10}` type `ci(rows` and Esc.'),
    },
    check: {
      when: bufHas(HTML, '<script>render(rows)</script>'),
      fail: [...fileFails(HTML), { if: bufHas(HTML, 'render(items, {rows})') || bufHas(HTML, 'render(items, rows)'), say: bi('Заменилось только содержимое фигурных скобок или они сами. Объект должен быть круглыми скобками вызова: `i(`, а не `i{`.', 'Only the braces or their contents were changed. The object must be the round brackets of the call: `i(`, not `i{`.') }],
    },
    solutionTokens: ['ci('],
  },
];

const textObjects: Lesson = {
  id: 'vim.text-objects',
  block: 'vim',
  title: bi('Текстовые объекты: правка того, что вокруг курсора', 'Text objects: editing what is around the cursor'),
  summary: bi('Движение говорит, докуда действовать от курсора, а текстовый объект называет кусок текста целиком: слово, кавычки, скобки, тег. В этом уроке вы научитесь править значения в YAML, JSON, HCL и HTML, не доводя курсор до начала правки.', 'A motion says how far to act from the cursor; a text object names a piece of text whole: a word, quotes, brackets, a tag. In this lesson you learn to edit values in YAML, JSON, HCL and HTML without first moving the cursor to the start of the edit.'),
  introduces: ['vim.text-object'],
  uses: ['vim.operator', 'vim.motion', 'vim.char-search'],
  tier: 'core',
  minutes: 40,
  verifiedVersion: 'Vim 9.2.1352, Neovim 0.12.2 (Alpine 3.24, lab-editors)',
  sources: sources(
    [vimhelp('motion', 'Text object selection', 'text-objects'), vimhelp('motion', 'Tag blocks', 'tag-blocks'), PRACTICAL_VIM],
    [vimhelpRu('motion', 'выбор текстовых объектов', 'text-objects'), vimhelpRu('motion', 'блоки тегов', 'tag-blocks'), PRACTICAL_VIM_RU],
  ),
  sections: [
    {
      id: 'hook',
      kind: 'text',
      step: 'hook',
      body: bi(
        'В манифесте нужно поменять значение `name: "web-frontend"`. С движениями из прошлых уроков сначала придётся довести курсор до первой буквы значения, а потом подобрать движение, которое остановится перед закрывающей кавычкой. Есть способ короче: сказать Vim «замени то, что внутри кавычек», и курсор при этом может стоять где угодно на строке. Такие куски текста, которые Vim находит вокруг курсора сам, называются текстовыми объектами, и с ними правка конфигов становится заметно быстрее.',
        'In a manifest you need to change the value `name: "web-frontend"`. With the motions of the previous lessons you first bring the cursor to the first letter of the value and then pick a motion that stops before the closing quote. There is a shorter way: tell Vim “change what is inside the quotes”, and the cursor can be anywhere on the line. Such pieces of text, which Vim finds around the cursor by itself, are called text objects, and with them editing configs gets noticeably faster.',
      ),
    },
    {
      id: 'objects',
      kind: 'text',
      step: 'explain',
      title: bi('Что такое текстовый объект и чем `i` отличается от `a`', 'What a text object is and how `i` differs from `a`'),
      body: bi(
        'После оператора вместо движения можно назвать [[vim.text-object|текстовый объект]]. Объект набирается двумя клавишами: первая говорит, брать ли только содержимое или вместе с краями, а вторая говорит, какой объект. Буква `i` (inner) берёт содержимое без разделителей, а буква `a` (a, «один такой») берёт объект вместе с разделителями или с пробелом за ним. Объект Vim ищет вокруг курсора, поэтому курсор может стоять в любом месте внутри него, а для кавычек даже до них на той же строке.\n\nОсновные объекты такие:\n\n- `iw` и `aw` — слово, у `aw` вместе с пробелом за ним; `iW` и `aW` — СЛОВО;\n- `is` и `as` — предложение, `ip` и `ap` — абзац, у `ap` вместе с пустыми строками после него;\n- `i"`, `i\'` и `` i` `` — содержимое кавычек; `a"` и остальные — вместе с кавычками;\n- `i(` или `ib` — содержимое круглых скобок, `i{` или `iB` — фигурных, `i[` и `i<` — квадратных и угловых;\n- `it` и `at` — содержимое тега разметки и тег вместе с ним, например в HTML или XML.\n\nПоэтому `ci"` заменяет значение в кавычках, `da(` удаляет скобки вместе с содержимым, `yap` копирует абзац, а `cit` заменяет текст ячейки таблицы. Повторённый объект в визуальном режиме расширяет выделение наружу, на следующие скобки, но о визуальном режиме речь пойдёт в отдельном уроке.',
        'After an operator you can name a [[vim.text-object|text object]] instead of a motion. An object is typed as two keys: the first says whether to take only the inside or the edges too, the second says which object. `i` (inner) takes the inside without the delimiters, and `a` (“a” as in “one such”) takes the object with its delimiters or with the space after it. Vim looks for the object around the cursor, so the cursor may be anywhere inside it, and for quotes even before them on the same line.\n\nThe main objects are:\n\n- `iw` and `aw`, a word, with `aw` taking the space after it; `iW` and `aW`, a WORD;\n- `is` and `as`, a sentence; `ip` and `ap`, a paragraph, with `ap` taking the empty lines after it;\n- `i"`, `i\'` and `` i` ``, the inside of quotes; `a"` and the rest, with the quotes;\n- `i(` or `ib`, the inside of round brackets; `i{` or `iB`, of braces; `i[` and `i<`, of square and angle brackets;\n- `it` and `at`, the inside of a markup tag and the tag with it, as in HTML or XML.\n\nSo `ci"` changes a value in quotes, `da(` deletes brackets with their contents, `yap` copies a paragraph, and `cit` changes the text of a table cell. Repeating an object in Visual mode grows the selection outwards to the next brackets, but Visual mode has a lesson of its own.',
      ),
    },
    {
      id: 'formats',
      kind: 'text',
      step: 'explain',
      title: bi('Объекты в YAML, JSON, HCL и HTML', 'Objects in YAML, JSON, HCL and HTML'),
      body: bi(
        'Конфигурационные файлы почти целиком состоят из таких объектов. В JSON значения стоят в кавычках, а списки в квадратных скобках, так что `ci"` меняет строку, а `ci[` весь список. В HCL, на котором пишут настройки Terraform и OpenTofu, блоки заключены в фигурные скобки, поэтому `di{` очищает блок, а `ya{` копирует его вместе со скобками, чтобы вставить рядом похожий. В HTML и XML работают объекты тегов.\n\nВ YAML кавычки необязательны, и это нужно помнить. В строке `image: nginx:1.27` нет ни кавычек, ни скобок, поэтому здесь удобнее СЛОВО: `ciW` заменяет значение целиком. Если значение взято в одинарные кавычки, как в `name: \'web\'`, нужен объект `i\'`, а `ci"` ничего не найдёт: Vim ищет на строке двойные кавычки и, не найдя их, не делает ничего. Многострочные значения и вложенные списки YAML объектами Vim не описываются, для них есть отступы и, позже в курсе, разбор дерева файла в Neovim.',
        'Config files consist almost entirely of such objects. In JSON values are in quotes and lists in square brackets, so `ci"` changes a string and `ci[` a whole list. In HCL, the language of Terraform and OpenTofu settings, blocks are in braces, so `di{` empties a block and `ya{` copies it with its braces, to put a similar one next to it. HTML and XML have the tag objects.\n\nIn YAML quotes are optional, and that is worth remembering. The line `image: nginx:1.27` has neither quotes nor brackets, so a WORD is handier here: `ciW` changes the whole value. When a value is in single quotes, as in `name: \'web\'`, you need the `i\'` object, and `ci"` finds nothing: Vim looks for double quotes on the line and, finding none, does nothing. Multi-line values and nested YAML lists are not described by Vim’s objects; for them there are indents and, later in the course, parsing the file’s tree in Neovim.',
      ),
    },
    {
      id: 'trainer',
      kind: 'widget',
      step: 'try',
      widget: 'editor.drill',
      props: trainer(OBJECT_DRILLS, bi('Пять упражнений в тренажёре команд Vim и Emacs: кавычки, круглые и квадратные скобки, слово и абзац. Объекта тегов `it` в тренажёре нет, его вы попробуете в настоящем редакторе ниже. Тренажёр — эмуляция, а не Vim; проверяется текст и место курсора.', 'Five drills in the Vim and Emacs command trainer: quotes, round and square brackets, a word and a paragraph. The trainer lacks the tag object `it`; you try it in the real editor below. The trainer is an emulation, not Vim; the text and the cursor position are checked.')),
    },
    {
      id: 'lab',
      kind: 'widget',
      step: 'practice',
      widget: 'v86.editor',
      props: lab(bi('### Объекты в настоящем редакторе\n\nКусок отчёта в HTML: таблица и вызов, который её отрисовывает. Цели проверяют строки буфера, так что тренажёр заметит и повреждённую разметку.', '### Objects in a real editor\n\nA piece of a report in HTML: a table and the call that renders it. Goals check the buffer’s lines, so the trainer notices damaged markup too.'), OBJECT_TASKS, [put(HTML, HTML_TEXT)]),
    },
    { id: 'quiz', kind: 'quiz', step: 'exit', items: ['vim.q.single-quotes', 'vim.q.iw-aw', 'vim.q.objects'] },
  ],
};

export const M1A_LESSONS: Lesson[] = [grammar, lineMotions, textObjects];

const opt = (id: string, text: string | ReturnType<typeof bi>, why?: ReturnType<typeof bi>, correct = false) => ({ id, text, ...(correct ? { correct } : {}), ...(why ? { why } : {}) });
const shown = (s: string) => (s.startsWith(' ') || s.endsWith(' ') ? `«${s}»` : s);

export const M1A_QUIZ: QuizItem[] = [
  {
    id: 'vim.q.dw-de',
    kind: 'mcq',
    concepts: ['vim.motion'],
    prompt: bi('Дана строка `deploy staging now`, и курсор стоит на первой букве. Что останется после `de`?', 'The line `deploy staging now`, the cursor on the first letter. What is left after `de`?'),
    options: [
      opt('de', shown(keyCase('q.dw-de').target.text), undefined, true),
      opt('dw', 'staging now', bi('Так было бы после `dw`: движение `w` идёт до начала следующего слова и забирает пробел, а `e` останавливается на конце текущего.', 'That is what `dw` leaves: `w` runs to the start of the next word and takes the space, while `e` stops at the end of the current one.')),
      opt('dd', bi('пустая строка', 'an empty line'), bi('Пустую строку оставило бы `d$`, а `dd` удалило бы строку целиком.', '`d$` would leave an empty line, and `dd` would delete the line whole.')),
    ],
    explain: bi('`e` ведёт на последнюю букву слова, и оператор `d` включает её, а пробел после слова остаётся.', '`e` leads to the last letter of the word, and `d` includes it, while the space after the word stays.'),
  },
  {
    id: 'vim.q.w-vs-W',
    kind: 'mcq',
    concepts: ['vim.motion'],
    prompt: bi('Курсор стоит в начале `nginx:1.27-alpine`. Какая команда заменит всю запись целиком?', 'The cursor is at the start of `nginx:1.27-alpine`. Which command changes the whole entry?'),
    options: [
      opt('cW', 'cW', undefined, true),
      opt('cw', 'cw', bi('Для `w` двоеточие разрывает слово, и `cw` заменит только `nginx`.', 'For `w` the colon breaks the word, and `cw` changes only `nginx`.')),
      opt('c3w', 'c3w', bi('Трёх слов не хватит: для `w` здесь семь слов, считая двоеточие, точку и дефис.', 'Three words are not enough: for `w` there are seven words here, counting the colon, the dot and the hyphen.')),
    ],
    explain: bi('СЛОВО (`W`) тянется до пробела, поэтому вся запись образа для него одно СЛОВО.', 'A WORD (`W`) runs to a space, so the whole image entry is one WORD for it.'),
  },
  {
    id: 'vim.q.operators',
    kind: 'match',
    concepts: ['vim.operator'],
    prompt: bi('Сопоставьте оператор и то, что он делает с текстом.', 'Match each operator with what it does to the text.'),
    pairs: [
      { id: 'd', left: 'd', right: bi('удаляет', 'deletes') },
      { id: 'c', left: 'c', right: bi('удаляет и переводит в режим вставки', 'deletes and goes to Insert mode') },
      { id: 'y', left: 'y', right: bi('копирует', 'copies') },
      { id: 'gU', left: 'gU', right: bi('делает буквы заглавными', 'makes letters uppercase') },
      { id: 'gt', left: '>', right: bi('сдвигает строки вправо', 'shifts lines right') },
    ],
  },
  {
    id: 'vim.q.f-semicolon',
    kind: 'mcq',
    concepts: ['vim.char-search'],
    prompt: bi('Дана строка `key=a,b,c`, и курсор стоит в её начале. Что останется после `f,;x`?', 'The line `key=a,b,c`, the cursor at its start. What is left after `f,;x`?'),
    options: [
      opt('right', keyCase('q.f-semicolon').target.text, undefined, true),
      opt('first', 'key=ab,c', bi('Так было бы без `;`: `f,` встаёт на первую запятую, а `;` переносит курсор на вторую.', 'That would be without `;`: `f,` lands on the first comma, and `;` moves the cursor to the second.')),
      opt('t', 'key=a,b,', bi('`x` удаляет один символ под курсором, а курсор стоит на второй запятой, не на последней букве.', '`x` deletes one character under the cursor, and the cursor is on the second comma, not on the last letter.')),
    ],
  },
  {
    id: 'vim.q.t-vs-f',
    kind: 'mcq',
    concepts: ['vim.char-search'],
    prompt: bi('В строке `call(fetch(url), retries)` курсор стоит на первой букве `fetch`. Какая команда заменит аргумент `fetch(url)`, сохранив запятую после него?', 'In `call(fetch(url), retries)` the cursor is on the first letter of `fetch`. Which command changes the argument `fetch(url)` and keeps the comma after it?'),
    options: [
      opt('ct', 'ct,', undefined, true),
      opt('cf', 'cf,', bi('`f,` включает запятую, и `cf,` удалит её вместе с аргументом.', '`f,` includes the comma, and `cf,` deletes it with the argument.')),
      opt('cT', 'cT,', bi('`T` ищет символ влево от курсора, а запятая справа.', '`T` looks for the character to the left of the cursor, and the comma is to the right.')),
    ],
  },
  {
    id: 'vim.q.zero-caret',
    kind: 'mcq',
    concepts: ['vim.motion'],
    prompt: bi('Строка начинается с четырёх пробелов отступа. Какое движение поставит курсор на первую букву текста?', 'A line starts with four spaces of indent. Which motion puts the cursor on the first letter of the text?'),
    options: [
      opt('caret', '^', undefined, true),
      opt('zero', '0', bi('`0` ведёт в первую колонку, то есть на первый пробел отступа.', '`0` goes to the first column, onto the first space of the indent.')),
      opt('H', 'H', bi('`H` ставит курсор на верхнюю строку экрана, а не в начало текущей.', '`H` puts the cursor on the top line of the screen, not at the start of the current one.')),
    ],
  },
  {
    id: 'vim.q.single-quotes',
    kind: 'mcq',
    concepts: ['vim.text-object'],
    prompt: bi("На строке `name: 'web'` команда `ci\"` ничего не делает. Почему?", "On the line `name: 'web'` the command `ci\"` does nothing. Why?"),
    options: [
      opt('quotes', bi('значение в одинарных кавычках, а `i"` ищет двойные; нужен `ci\'`', 'the value is in single quotes and `i"` looks for double ones; `ci\'` is needed'), undefined, true),
      opt('cursor', bi('курсор должен стоять внутри кавычек, а он стоит в начале строки', 'the cursor must be inside the quotes, and it is at the start of the line'), bi('Для кавычек Vim ищет объект на всей строке, и курсор может стоять до них.', 'For quotes Vim looks for the object on the whole line, and the cursor may be before them.')),
      opt('yaml', bi('в файлах YAML текстовые объекты Vim не работают, потому что там нет скобок', 'Vim’s text objects do not work in YAML files, because they have no brackets'), bi('Объекты не зависят от типа файла; их нет только там, где нет нужных разделителей.', 'Objects do not depend on the file type; they are missing only where the delimiters are missing.')),
    ],
  },
  {
    id: 'vim.q.iw-aw',
    kind: 'mcq',
    concepts: ['vim.text-object'],
    prompt: bi('В строке `the quick quick fox` курсор стоит на втором `quick`. Почему лучше `daw`, а не `diw`?', 'In `the quick quick fox` the cursor is on the second `quick`. Why is `daw` better than `diw`?'),
    options: [
      opt('space', bi('`aw` забирает и пробел за словом, а после `diw` остались бы два пробела подряд', '`aw` takes the space after the word too, while `diw` would leave two spaces in a row'), undefined, true),
      opt('both', bi('`diw` удалило бы оба слова `quick`, потому что они стоят рядом и одинаковы', '`diw` would delete both words `quick`, because they are equal and stand side by side'), bi('Объект всегда один, тот, на котором стоит курсор.', 'The object is always one, the one under the cursor.')),
      opt('same', bi('разницы между ними нет: это две записи одной и той же команды удаления', 'there is no difference between them: both spell the same delete command'), bi('Разница в пробеле: `i` берёт только содержимое объекта, `a` ещё и его край.', 'The difference is the space: `i` takes only the object’s inside, `a` its edge too.')),
    ],
  },
  {
    id: 'vim.q.objects',
    kind: 'match',
    concepts: ['vim.text-object'],
    prompt: bi('Сопоставьте команду и то, что она сделает.', 'Match each command with what it does.'),
    pairs: [
      { id: 'cq', left: 'ci"', right: bi('заменит значение в кавычках', 'changes the value in quotes') },
      { id: 'dab', left: 'da(', right: bi('удалит скобки вместе с содержимым', 'deletes the brackets with their contents') },
      { id: 'yap', left: 'yap', right: bi('скопирует абзац', 'copies a paragraph') },
      { id: 'cit', left: 'cit', right: bi('заменит содержимое тега', 'changes the inside of a tag') },
      { id: 'diB', left: 'di{', right: bi('очистит блок в фигурных скобках', 'empties a block in braces') },
    ],
  },
];
