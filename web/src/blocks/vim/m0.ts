// Module M0 of the Vim and Neovim course: which editor you have and how it
// was built, and the built-in help as the main tool. Practice runs in real
// Vim and Neovim (profile lab-editors) and is judged by the editor's state:
// buffers, options, the quickfix list, the help window.

import { bi } from '../../core/i18n';
import type { Lesson, QuizItem, Task } from '../../core/types';
import { DIR, OPENNET_VIM, TUTOR_RU, WIKI_VIM_RU, either, lit, fileFails, lab, nvimdoc, nvimdocRu, optOff, optOn, put, sources, vimhelp, vimhelpRu } from './shared';

// ── vim.which ───────────────────────────────────────────────────────────────

const WHY = `${DIR}/why.txt`;
const WHY_START = '[ ] A\n[ ] B\n[ ] C\n[ ] D\n';
const mark = (letter: string) => WHY_START.replace(`[ ] ${letter}`, `[x] ${letter}`).replace(/\n$/, '');
const markX = (letter: string) => WHY_START.replace(`[ ] ${letter}`, `[X] ${letter}`).replace(/\n$/, '');

export const WHICH_TASKS: Task[] = [
  {
    id: 'clipboard',
    prompt: bi(
      `Коллега пишет: «Скопировал строку командой \`"+y\`, а в буфер обмена ничего не попало». Откройте файл \`${WHY}\` в том редакторе, который изучаете, выясните причину командой \`:version\` (в Neovim — \`:echo has('clipboard')\`) и отметьте верный ответ, заменив пробел в его скобках на \`x\`. Варианты такие: **A** — не установлен плагин для работы с буфером обмена; **B** — этот Vim собран без поддержки буфера обмена; **C** — Neovim не нашёл способа передать текст в буфер обмена системы, потому что в машине нет ни программы-посредника, ни графического сеанса; **D** — опция \`clipboard\` пуста. Отмечайте только один вариант; сохранять файл не обязательно.`,
      `A colleague writes: “I copied a line with \`"+y\`, and nothing reached the clipboard.” Open \`${WHY}\` in the editor you are learning, find the cause with \`:version\` (in Neovim, \`:echo has('clipboard')\`) and mark the right answer by replacing the space in its brackets with \`x\`. The choices: **A**, no clipboard plugin is installed; **B**, this Vim is built without clipboard support; **C**, Neovim found no way to hand text to the system clipboard, because the machine has neither a helper program nor a graphical session; **D**, the \`clipboard\` option is empty. Mark one choice only; saving the file is not required.`,
    ),
    chips: `vim ${WHY}`,
    hints: {
      H1: bi('В выводе `:version` найдите слово `clipboard`. Знак минус перед ним означает, что возможность в этот исполняемый файл не собрана.', 'Find the word `clipboard` in the output of `:version`. A minus before it means the feature is not built into this binary.'),
      H2: bi('Курсор ставится на пробел в скобках строки ответа, а команда `rx` заменяет символ под курсором на `x`.', 'Put the cursor on the space in the brackets of the answer line; `rx` replaces the character under the cursor with `x`.'),
    },
    check: {
      when: `(vim.buffers[file='${WHY}'].text in [${lit(mark('B'))}, ${lit(markX('B'))}]) || (nvim.buffers[file='${WHY}'].text in [${lit(mark('C'))}, ${lit(markX('C'))}])`,
      fail: [
        ...fileFails(WHY),
        { if: `vim.buffers[file='${WHY}'].text ~ 'x] C' || vim.buffers[file='${WHY}'].text ~ 'X] C'`, say: bi('Вариант C описывает Neovim, а у вас открыт Vim. Посмотрите, что Vim пишет о `clipboard` в `:version`.', 'Choice C is about Neovim, and you have Vim open. See what Vim says about `clipboard` in `:version`.') },
        { if: `nvim.buffers[file='${WHY}'].text ~ 'x] B' || nvim.buffers[file='${WHY}'].text ~ 'X] B'`, say: bi('Вариант B описывает сборку Vim, а у вас открыт Neovim: в нём поддержка буфера обмена есть всегда, но нужен способ передать текст системе. Посмотрите `:checkhealth provider`.', 'Choice B is about a Vim build, and you have Neovim open: it always has clipboard support but needs a way to hand text to the system. See `:checkhealth provider`.') },
        { if: either((e) => `${e}.buffers[file='${WHY}'].text ~ 'x] D' || ${e}.buffers[file='${WHY}'].text ~ 'x] A'`), say: bi('Этот ответ неверен. Опция `clipboard` говорит, куда копировать по умолчанию, а не может ли редактор достучаться до буфера обмена; плагин здесь тоже ни при чём. Начните с `:version`.', 'This answer is wrong. The `clipboard` option says where to copy by default, not whether the editor can reach the clipboard at all, and no plugin is involved. Start with `:version`.') },
      ],
    },
    solutionTokens: [':version', 'rx'],
  },
  {
    id: 'clean',
    prompt: bi(
      'Закройте редактор и запустите его снова так, чтобы он не прочитал ни одного файла настроек и ни одного модуля: Vim командой `vim --clean`, Neovim командой `nvim --clean`. Тренажёр увидит, что редактор запущен без своего системного модуля, и засчитает цель.',
      'Close the editor and start it again so that it reads no config file and no plugin: Vim with `vim --clean`, Neovim with `nvim --clean`. The trainer sees that the editor runs without its system plugin and counts the goal.',
    ),
    chips: 'vim --clean',
    check: {
      // The agent's stamp appears a moment after an ordinary start too, so the flag itself is what tells.
      when: "(vim.running && !vim.instrumented && procs[cmd=vim].argv has '--clean') || (nvim.running && !nvim.instrumented && procs[cmd=nvim].argv has '--clean')",
      fail: [{ if: 'vim.running || nvim.running', say: bi('Этот редактор прочитал настройки и модули при запуске. Выйдите из него командой `:q!` и запустите с ключом `--clean`.', 'This editor read its config and plugins at startup. Leave it with `:q!` and start it with `--clean`.') }],
    },
  },
];

const which: Lesson = {
  id: 'vim.which',
  block: 'vim',
  title: bi('Какой у вас Vim и с чем он собран', 'Which Vim you have and what it was built with'),
  summary: bi('Один и тот же Vim на разных машинах умеет разное. В этом уроке вы научитесь узнавать по `:version`, с какими возможностями собран редактор, находить его файлы настроек и запускать его без них.', 'The same Vim does different things on different machines. In this lesson you learn to read from `:version` what the editor was built with, to find its config files and to start it without them.'),
  introduces: ['vim.features', 'vim.normal-mode'],
  uses: [],
  tier: 'core',
  minutes: 25,
  verifiedVersion: 'Vim 9.2.1352, Neovim 0.12.2 (Alpine 3.24, lab-editors)',
  sources: sources(
    [vimhelp('various', ':version', ':version'), vimhelp('starting', 'vimrc and defaults.vim', 'defaults.vim'), nvimdoc('vim_diff', 'Differences between Nvim and Vim'), nvimdoc('provider', 'Clipboard integration')],
    [vimhelpRu('various', ':version', ':version'), nvimdocRu('vim_diff', 'отличия Neovim от Vim'), WIKI_VIM_RU, OPENNET_VIM],
  ),
  sections: [
    {
      id: 'hook',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Вы правите настройки на сервере и хотите перенести строку из Vim в рабочий чат. В Vim на своём ноутбуке вы делали это командой `"+y`, которая копирует строку в буфер обмена системы. На сервере та же команда отрабатывает без единой ошибки, но в буфер обмена ничего не попадает. Vim при этом не сломан, и вы не ошиблись в клавишах: исполняемый файл Vim на сервере собран без этой возможности, и редактор сам сообщает об этом, если знать, где спросить. В этом уроке вы научитесь задавать такой вопрос любому Vim и Neovim, который встретится на работе.',
        'You are editing settings on a server and want to move a line from Vim into the team chat. On your laptop you did it with `"+y`, which copies the line to the system clipboard. On the server the same command runs without a single error, yet nothing reaches the clipboard. Vim is not broken, and you did not mistype: the Vim binary on the server was built without that feature, and the editor says so plainly if you know where to ask. In this lesson you learn to ask that question of any Vim or Neovim you meet at work.',
      ),
    },
    {
      id: 'modes',
      kind: 'text',
      step: 'look',
      title: bi('Почему буквы в Vim сначала работают командами', 'Why letters in Vim act as commands first'),
      body: bi(
        'В уроке о файлах блока Linux говорилось, что Vim открывается в режиме команд, клавиша `i` переводит его в режим вставки, а Esc возвращает обратно. В документации Vim режим команд называется [[vim.normal-mode|нормальным режимом]], и дальше в курсе мы будем звать его так же. В нормальном режиме каждая буква — это команда: `x` удаляет символ под курсором, `u` отменяет последнюю правку, а двоеточие открывает внизу экрана командную строку, куда пишут длинные команды вроде `:wq`. Почти всё, что вы узнаете в этом курсе, набирается в нормальном режиме, поэтому первое правило звучит так: если не понимаете, что происходит, нажмите Esc, и вы окажетесь в нормальном режиме.',
        'The lesson on files in the Linux block said that Vim opens in command mode, `i` switches it to insert mode and Esc brings it back. Vim’s documentation calls command mode [[vim.normal-mode|Normal mode]], and so will the rest of this course. In Normal mode every letter is a command: `x` deletes the character under the cursor, `u` undoes the last change, and a colon opens the command line at the bottom of the screen, where longer commands like `:wq` go. Almost everything you learn in this course is typed in Normal mode, so the first rule is this: when unsure what is going on, press Esc, and you are in Normal mode.',
      ),
    },
    {
      id: 'version',
      kind: 'text',
      step: 'explain',
      title: bi('Что показывает команда :version', 'What :version shows'),
      body: bi(
        'Vim собирают из исходного кода с разным набором частей. Сборка для настольного компьютера включает связь с графической системой и буфером обмена, а сборка для сервера часто обходится без неё, потому что графического сеанса на сервере нет и библиотеки для него там не нужны. Набор частей, с которыми собран конкретный исполняемый файл, называется [[vim.features|возможностями сборки]], и посмотреть его можно командой `:version` в нормальном режиме.\n\nПосле номера версии и списка исправлений `:version` печатает таблицу слов со знаками плюс и минус. Плюс означает, что возможность в эту сборку вошла, минус означает, что её нет и включить её настройкой нельзя. Для ежедневной работы важнее всего несколько строк:\n\n```\n+clientserver   -clipboard   +terminal   +python3   -X11\n```\n\nСлово `clipboard` отвечает за регистры `+` и `*`, то есть за буфер обмена системы. Слово `terminal` означает, что внутри Vim можно открыть терминал командой `:terminal`, а `clientserver` позволяет другим программам отправлять Vim команды. Учебная машина курса устроена как обычный сервер: в её Vim поддержки буфера обмена нет, поэтому `"+y` там ничего не копирует. Из скрипта или из командной строки Vim тот же вопрос задают функцией `has()`: `:echo has(\'clipboard\')` печатает `1`, если возможность есть, и `0`, если её нет.\n\nВ Neovim всё устроено иначе. Его собирают с одним и тем же набором возможностей, поэтому `:version` в нём такой таблицы не печатает. Буфер обмена Neovim поддерживает всегда, но сам с системой не разговаривает: он ищет программу-посредника вроде `wl-copy`, `xclip` или `tmux`, а в некоторых терминалах пользуется особой управляющей последовательностью. Если ни один способ не нашёлся, `has(\'clipboard\')` тоже вернёт `0`, а команда `:checkhealth provider` напишет, чего не хватает.',
        'Vim is built from source with different sets of parts. A desktop build includes the link to the graphical system and the clipboard, and a server build often goes without, because a server has no graphical session and needs no libraries for it. The set of parts a particular binary was built with is called its [[vim.features|build features]], and `:version` in Normal mode shows it.\n\nAfter the version number and the list of patches, `:version` prints a table of words with plus and minus signs. A plus means the feature is in this build; a minus means it is not, and no setting can turn it on. For daily work a few of them matter most:\n\n```\n+clientserver   -clipboard   +terminal   +python3   -X11\n```\n\nThe word `clipboard` stands for the `+` and `*` registers, that is, the system clipboard. `terminal` means you can open a terminal inside Vim with `:terminal`, and `clientserver` lets other programs send commands to Vim. The course machine is set up like an ordinary server: its Vim has no clipboard support, so `"+y` copies nothing there. From a script or Vim’s command line the same question is asked with `has()`: `:echo has(\'clipboard\')` prints `1` if the feature is there and `0` if not.\n\nNeovim works differently. It is always built with the same set of features, so its `:version` prints no such table. Neovim always supports the clipboard, but it does not talk to the system itself: it looks for a helper program such as `wl-copy`, `xclip` or `tmux`, and in some terminals it uses a special escape sequence. If no way is found, `has(\'clipboard\')` returns `0` as well, and `:checkhealth provider` tells what is missing.',
      ),
    },
    {
      id: 'config',
      kind: 'text',
      step: 'explain',
      title: bi('Где редактор ищет настройки и как запустить его без них', 'Where the editor looks for settings and how to start it without them'),
      body: bi(
        'Свои настройки Vim читает при запуске из файла `~/.vimrc` или `~/.vim/vimrc`, а с версии 9.2 ещё и из `~/.config/vim/vimrc`, если первых двух нет. Если ни одного из этих файлов нет, Vim загружает файл `defaults.vim`, который поставляется вместе с редактором и включает несколько удобных умолчаний: подсветку синтаксиса, поиск по мере набора, отступ в пять строк от края экрана при прокрутке. Как только вы создадите свой `~/.vimrc`, `defaults.vim` перестанет загружаться сам, и многие удивляются, куда пропала подсветка. Кроме того, в дистрибутивах бывает общий для всех пользователей файл, например `/etc/vim/vimrc` в Alpine Linux на учебной машине.\n\nNeovim ищет настройки в каталоге `~/.config/nvim`: в файле `init.lua`, если настройки написаны на языке Lua, или в `init.vim`, если на языке Vim. Файла `defaults.vim` у Neovim нет, потому что удобные умолчания встроены в него самого, и подсветка, поиск по мере набора и многое другое включены сразу. В каких каталогах Neovim ищет файлы на вашей машине, показывает команда `:checkhealth`, которая проверяет настройки, программы-посредники и модули и печатает отчёт.\n\nКогда редактор ведёт себя странно, первым делом стоит проверить, виноваты ли настройки. Для этого есть ключ `--clean`: `vim --clean` и `nvim --clean` запускают редактор без ваших файлов настроек и без модулей, только со встроенными умолчаниями. Если в таком запуске странность пропала, искать её нужно в настройках. На учебной машине у этого есть побочное действие: тренажёр следит за редактором через собственный системный модуль, и в запуске с `--clean` этот модуль тоже не загружается, поэтому тренажёр видит только файлы на диске.',
        'Vim reads your settings at startup from `~/.vimrc` or `~/.vim/vimrc`, and since version 9.2 also from `~/.config/vim/vimrc` when the first two are missing. If none of these files exists, Vim loads `defaults.vim`, which ships with the editor and turns on a few handy defaults: syntax highlighting, search as you type, a margin of five lines when scrolling. As soon as you create your own `~/.vimrc`, `defaults.vim` is no longer loaded by itself, and many people wonder where their highlighting went. Distributions may also have a file shared by all users, such as `/etc/vim/vimrc` in the Alpine Linux of the course machine.\n\nNeovim looks for settings in the `~/.config/nvim` directory: in `init.lua` if they are written in Lua, or in `init.vim` if in the Vim language. Neovim has no `defaults.vim`, because its handy defaults are built in, and highlighting, search as you type and much more are on from the start. Where exactly Neovim looks for files on your machine is shown by `:checkhealth`, which checks settings, helper programs and plugins and prints a report.\n\nWhen the editor behaves oddly, first check whether the settings are to blame. That is what `--clean` is for: `vim --clean` and `nvim --clean` start the editor without your config files and plugins, with built-in defaults only. If the oddity is gone in such a run, look for it in the settings. On the course machine this has a side effect: the trainer watches the editor through a system plugin of its own, and with `--clean` that plugin is not loaded either, so the trainer sees only the files on disk.',
      ),
    },
    {
      id: 'servers',
      kind: 'text',
      step: 'explain',
      title: bi('Какие редакторы встретятся на серверах и на рабочей станции', 'Which editors you meet on servers and on a workstation'),
      body: bi(
        'На серверах чаще всего стоит обычный Vim, но не везде. В Debian и Ubuntu по умолчанию ставится урезанная сборка `vim-tiny`, которая запускается командой `vi` и умеет заметно меньше: в ней нет подсветки синтаксиса и многих команд. В маленьких системах вроде контейнеров на Alpine вместо Vim работает `vi` из набора BusyBox, простейший редактор с теми же основными клавишами. Поэтому, когда вы входите на незнакомую машину, сначала выясните, что у вас перед глазами: `vi --version` или `:version` внутри редактора отвечают на этот вопрос.\n\nNeovim — это ответвление Vim, которое появилось в 2014 году и развивается отдельно. На рабочих станциях разработчиков его встречают всё чаще, потому что в нём есть встроенный клиент для языковых серверов, разбор кода деревом tree-sitter и настройка на языке Lua. Клавиши и команды, которые разбирает первая половина курса, у Vim и Neovim общие, а различия курс отмечает там, где они встречаются. В 2026 году появилось ещё одно ответвление, Vim Classic, которое ведёт Vim дальше без генеративных нейросетей в разработке, но на серверах его пока не встретить.',
        'Servers most often have ordinary Vim, but not everywhere. Debian and Ubuntu install the trimmed build `vim-tiny` by default; it starts as `vi` and can do noticeably less: no syntax highlighting and many commands missing. Small systems such as Alpine containers run `vi` from BusyBox instead of Vim, a very simple editor with the same basic keys. So when you log in to an unfamiliar machine, first find out what is in front of you: `vi --version` or `:version` inside the editor answers that.\n\nNeovim is a fork of Vim that appeared in 2014 and develops on its own. It is more and more common on developers’ workstations, because it has a built-in client for language servers, code parsing with tree-sitter and configuration in Lua. The keys and commands of the first half of the course are the same in Vim and Neovim, and the course marks the differences where they occur. In 2026 another fork appeared, Vim Classic, which carries Vim on without generative AI in its development, but you will not meet it on servers yet.',
      ),
    },
    {
      id: 'lab',
      kind: 'widget',
      step: 'practice',
      widget: 'v86.editor',
      props: lab(
        bi('### Учебная машина с Vim и Neovim\n\nПеред вами настоящая машина с Alpine Linux, на которой установлены Vim 9.2 и Neovim 0.12. Цели проверяются по тому, что редактор держит в памяти, поэтому выходить из него и сохранять файл, если цель этого не требует, не нужно.', '### The course machine with Vim and Neovim\n\nThis is a real Alpine Linux machine with Vim 9.2 and Neovim 0.12. Goals are checked by what the editor holds in memory, so there is no need to leave it or save the file unless the goal asks for that.'),
        WHICH_TASKS,
        [put(WHY, WHY_START)],
      ),
    },
    {
      id: 'quiz',
      kind: 'quiz',
      step: 'exit',
      items: ['vim.q.clipboard-first', 'vim.q.config-place', 'vim.q.clean'],
    },
  ],
};

// ── vim.help ────────────────────────────────────────────────────────────────

/** Where help files live and where the tags of the help goals start, per editor (Vim 9.2.1352, Neovim 0.12.2 with neovim-doc). */
export const HELP_LINES: Record<'vim' | 'nvim', Record<string, number>> = { vim: { 'insert.txt': 78, 'cmdline.txt': 148 }, nvim: { 'insert.txt': 64, 'cmdline.txt': 140 } };
/** The help window shows `file`, and the cursor stands at the tag's article (a little slack for later patch levels). */
export const helpIn = (file: string) => either((e) => `${e}.buf.buftype = help && ${e}.buf.name ~ '/doc/${file}' && ${e}.cursor.lnum >= ${HELP_LINES[e][file] - 8} && ${e}.cursor.lnum <= ${HELP_LINES[e][file] + 12}`);
const inHelp = (file: string) => either((e) => `${e}.buf.buftype = help && ${e}.buf.name ~ '/doc/${file}'`);

export const HELP_TASKS: Task[] = [
  {
    id: 'tag',
    prompt: bi(
      'Запустите `vim` или `nvim` и откройте статью справки о сочетании Ctrl-W в режиме вставки. Курсор должен остаться в окне справки, на начале этой статьи.',
      'Start `vim` or `nvim` and open the help article about Ctrl-W in Insert mode. Leave the cursor in the help window, at the start of that article.',
    ),
    chips: 'vim',
    hints: {
      H1: bi('Имя статьи о клавише режима вставки начинается с приставки `i_`, а сочетания с Ctrl пишутся как `CTRL-` и буква.', 'The name of an article about an Insert-mode key starts with the prefix `i_`, and Ctrl combinations are written as `CTRL-` and a letter.'),
      H2: bi('Целиком команда выглядит так: `:help i_CTRL-W`.', 'The whole command: `:help i_CTRL-W`.'),
    },
    check: {
      when: helpIn('insert.txt'),
      fail: [
        { if: inHelp('index.txt'), say: bi('Открылся список всех команд, где Ctrl-W описан для нормального режима. Нужна статья о режиме вставки: у её имени приставка `i_`.', 'You opened the index of all commands, where Ctrl-W is listed for Normal mode. You need the Insert-mode article, whose name has the prefix `i_`.') },
        { if: inHelp('windows.txt'), say: bi('Это статья о командах окон в нормальном режиме. Нужна статья о Ctrl-W в режиме вставки.', 'This is the article on window commands in Normal mode. You need Ctrl-W in Insert mode.') },
        { if: inHelp('insert.txt'), say: bi('Это нужный файл справки, но курсор ушёл от статьи о Ctrl-W. Откройте её снова командой `:help`.', 'This is the right help file, but the cursor has left the Ctrl-W article. Open it again with `:help`.') },
        { if: either((e) => `${e}.running && ${e}.buf.buftype != help`), say: bi('Курсор стоит не в окне справки. Откройте статью командой `:help` или вернитесь в её окно сочетанием Ctrl-W и `w`.', 'The cursor is not in a help window. Open the article with `:help`, or go back to its window with Ctrl-W then `w`.') },
      ],
    },
    solutionTokens: ['i_CTRL-W'],
  },
  {
    id: 'helpgrep',
    prompt: bi(
      'Найдите во всей справке редактора места, где встречается выражение `upper case`, и откройте список найденного в отдельном окне.',
      'Find every place in the editor’s help where the phrase `upper case` occurs, and open the list of matches in a window of its own.',
    ),
    hints: {
      H1: bi('Поиск по всей справке делает команда `:helpgrep`, а список найденного открывает `:copen`.', '`:helpgrep` searches the whole help, and `:copen` opens the list of matches.'),
      H2: bi('Сначала выполните `:helpgrep upper case`, а затем `:copen`.', 'First `:helpgrep upper case`, then `:copen`.'),
    },
    check: {
      when: either((e) => `${e}.qf.count >= 5 && ${e}.qf.title ~ 'helpgrep' && ${e}.qf.title ~ 'upper case' && ${e}.windows[quickfix=true]`),
      fail: [
        { if: either((e) => `${e}.qf.count >= 1 && ${e}.qf.title ~ 'helpgrep' && !(${e}.qf.title ~ 'upper case')`), say: bi('Поиск по справке был, но с другими словами. Повторите его с выражением `upper case`.', 'You searched the help, but for other words. Repeat it with `upper case`.') },
        { if: either((e) => `${e}.qf.count >= 1 && ${e}.qf.title ~ 'upper case'`), say: bi('Список найденного готов, осталось открыть его окно командой `:copen`.', 'The list of matches is ready; now open its window with `:copen`.') },
      ],
    },
    solutionTokens: [':helpgrep', ':copen'],
  },
  {
    id: 'docfind',
    prompt: bi(
      'Вы хотите, чтобы поиск `/` не различал заглавные и строчные буквы, но различал их, как только в образце появляется заглавная. Найдите в справке опцию, которая включает такое поведение, и включите её в открытом редакторе. Подойдёт и Vim, и Neovim.',
      'You want the `/` search to ignore case, but to respect it as soon as the pattern contains an uppercase letter. Find in the help the option that gives this behaviour and turn it on in the open editor. Either Vim or Neovim will do.',
    ),
    hints: {
      H1: bi('Найдите статьи со словами `upper case` через `:helpgrep` и посмотрите, какие из них — опции: имена опций в справке стоят в апострофах.', 'Find the articles with `upper case` through `:helpgrep` and see which of them are options: option names in the help are in apostrophes.'),
      H2: bi('Прочтите статью `:help \'smartcase\'` до конца: в ней сказано, при каком условии эта опция работает.', 'Read `:help \'smartcase\'` to the end: it says under which condition this option works.'),
    },
    check: {
      when: either((e) => `${optOn(e, 'ignorecase')} && ${optOn(e, 'smartcase')}`),
      fail: [
        { if: either((e) => `${optOn(e, 'smartcase')} && ${optOff(e, 'ignorecase')}`), say: bi('Опция `smartcase` включена, но сама по себе ничего не меняет: в её статье сказано, что она работает только вместе с `ignorecase`. Включите и её.', '`smartcase` is on, but on its own it changes nothing: its article says it works only together with `ignorecase`. Turn that one on too.') },
        { if: either((e) => `${optOn(e, 'ignorecase')} && ${optOff(e, 'smartcase')}`), say: bi('Сейчас поиск не различает регистр никогда, даже если в образце есть заглавная буква. Нужна ещё одна опция, которая делает исключение для таких образцов.', 'Now the search ignores case always, even when the pattern has an uppercase letter. One more option is needed, the one that makes an exception for such patterns.') },
        { if: '!vim.running && !nvim.running', say: bi('Опции проверяются в открытом редакторе: запустите `vim` или `nvim`.', 'Options are checked in an open editor: start `vim` or `nvim`.') },
      ],
    },
    solutionTokens: ['smartcase', 'ignorecase'],
  },
];

const help: Lesson = {
  id: 'vim.help',
  block: 'vim',
  title: bi('Встроенная справка Vim как основной инструмент', 'Vim’s built-in help as the main tool'),
  summary: bi('Ответ почти на любой вопрос о Vim уже лежит на вашей машине. В этом уроке вы научитесь выводить имя нужной статьи справки, ходить по ссылкам, искать по всей справке и справляться с русской раскладкой.', 'The answer to almost any question about Vim is already on your machine. In this lesson you learn to derive the name of the help article you need, follow links, search the whole help and cope with a Russian keyboard layout.'),
  introduces: ['vim.help-tag', 'vim.langmap'],
  uses: ['vim.normal-mode'],
  tier: 'core',
  minutes: 30,
  verifiedVersion: 'Vim 9.2.1352 (Alpine 3.24, lab-editors)',
  sources: sources(
    [vimhelp('helphelp', 'Using the help files', 'helphelp.txt'), vimhelp('quickref', 'Quick reference guide', 'quickref'), vimhelp('options', '\'langmap\'', "'langmap'"), nvimdoc('helphelp', 'Help')],
    [vimhelpRu('helphelp', 'как пользоваться справкой', 'helphelp.txt'), vimhelpRu('options', 'опция langmap', "'langmap'"), TUTOR_RU, WIKI_VIM_RU],
  ),
  sections: [
    {
      id: 'hook',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Коллега спрашивает в чате, как в Vim стереть слово, которое вы только что набрали, не выходя из режима вставки. Можно открыть поисковик и прочитать три форума с противоречивыми советами для разных версий. А можно набрать в самом Vim шесть символов после `:help` и через секунду прочитать ответ, написанный для той версии, что у вас установлена. Справка Vim подробна и точна, но устроена не так, как страницы `man`, и пользоваться ей тоже нужно учиться. Этому и посвящён урок, а дальше в курсе справка будет вашим главным помощником, в том числе на экзаменах.',
        'A colleague asks in the chat how to delete the word you just typed in Vim without leaving Insert mode. You can open a search engine and read three forums with contradicting advice for different versions. Or you can type six characters after `:help` in Vim itself and read the answer a second later, written for the version you have. Vim’s help is detailed and exact, but it is built differently from `man` pages, and using it takes learning. This lesson teaches that, and for the rest of the course the help is your main aid, in exams too.',
      ),
    },
    {
      id: 'tags',
      kind: 'text',
      step: 'explain',
      title: bi('Как устроена справка и как по ней ходить', 'How the help is built and how to move around in it'),
      body: bi(
        'Справка Vim состоит из нескольких сотен текстовых файлов, и у каждой статьи в них есть имя, которое называют [[vim.help-tag|тегом справки]]. В тексте тег стоит справа от заголовка статьи и обрамлён звёздочками: `*i_CTRL-W*`. Команда `:help` с именем тега открывает окно справки и ставит курсор на эту статью, а `:help` без имени открывает оглавление.\n\nВнутри статей встречаются ссылки на другие статьи, обрамлённые вертикальными чертами: `|i_backspacing|`. Если поставить курсор на ссылку и нажать Ctrl-], Vim перейдёт к статье, на которую она указывает, а Ctrl-O вернёт вас туда, откуда вы пришли. Так можно уйти по ссылкам на несколько статей вглубь и вернуться тем же путём. Окно справки закрывается командой `:q`, как любое другое окно, и текст, который вы правили, остаётся на месте.\n\nЭтим справка Vim отличается от страниц `man`. Страница `man` — это один длинный документ о программе, который читают сверху вниз. Справка Vim больше похожа на энциклопедию со статьями о каждой клавише, команде и опции, связанными перекрёстными ссылками, и читать её целиком не нужно: нужно уметь найти одну статью.',
        'Vim’s help consists of several hundred text files, and every article in them has a name, called a [[vim.help-tag|help tag]]. In the text the tag stands to the right of the article’s heading between asterisks: `*i_CTRL-W*`. `:help` with a tag name opens a help window and puts the cursor on that article, and `:help` without a name opens the table of contents.\n\nArticles contain links to other articles between vertical bars: `|i_backspacing|`. Put the cursor on a link and press Ctrl-], and Vim jumps to the article it points to; Ctrl-O brings you back to where you came from. That way you can follow links several articles deep and return the same way. The help window closes with `:q` like any other window, and the text you were editing stays as it was.\n\nThis is where Vim’s help differs from `man` pages. A `man` page is one long document about a program, read top to bottom. Vim’s help is more like an encyclopedia with an article on every key, command and option, joined by cross references, and you do not read it whole: you learn to find one article.',
      ),
    },
    {
      id: 'names',
      kind: 'text',
      step: 'explain',
      title: bi('Как вывести имя статьи, а не угадывать его', 'How to derive an article’s name instead of guessing it'),
      body: bi(
        'Одна и та же клавиша в разных режимах Vim делает разные вещи. Ctrl-W в нормальном режиме начинает команды окон, в режиме вставки стирает слово перед курсором, а в командной строке стирает слово перед курсором уже там. Поэтому имя статьи о клавише начинается с приставки режима, и, если вы знаете правило, имя можно вывести самому:\n\n- без приставки — нормальный режим: `:help CTRL-W`, `:help dd`;\n- `i_` — режим вставки: `:help i_CTRL-W`;\n- `c_` — командная строка: `:help c_CTRL-R`;\n- `v_` — визуальный режим: `:help v_o`;\n- двоеточие — команда командной строки: `:help :substitute`, а флаги этой команды описаны в статье `:help :s_flags`;\n- апострофы — опция: `:help \'textwidth\'` или короче `:help \'tw\'`.\n\nКогда имени не знаете вовсе, помогают три способа. Команда `:help` дополняет имя по клавише Tab, так что можно набрать начало и посмотреть варианты. Команда `:helpgrep` ищет образец по всей справке и складывает найденные места в список, который открывает `:copen`, а `:cnext` переходит к следующему месту. Наконец, `:help quickref` открывает краткий справочник всех команд по темам, а `:help pattern-overview` — сводную таблицу регулярных выражений. В Neovim всё это работает так же, а `:help!` открывает статью о слове под курсором.\n\nВ Neovim справка устроена так же и открывается теми же командами. В некоторых дистрибутивах её ставят отдельным пакетом: в Alpine Linux он называется `neovim-doc`, и без него вместо статей Neovim показывает заглушку. В учебной машине этот пакет установлен.',
        'The same key does different things in different Vim modes. Ctrl-W in Normal mode starts the window commands, in Insert mode it deletes the word before the cursor, and on the command line it deletes the word before the cursor there. So the name of an article about a key starts with the mode’s prefix, and once you know the rule you can derive the name yourself:\n\n- no prefix: Normal mode, `:help CTRL-W`, `:help dd`;\n- `i_`: Insert mode, `:help i_CTRL-W`;\n- `c_`: the command line, `:help c_CTRL-R`;\n- `v_`: Visual mode, `:help v_o`;\n- a colon: a command-line command, `:help :substitute`, and the flags of that command are in `:help :s_flags`;\n- apostrophes: an option, `:help \'textwidth\'` or shorter `:help \'tw\'`.\n\nWhen you do not know the name at all, three ways help. `:help` completes the name with Tab, so you can type the start and look at the choices. `:helpgrep` searches the whole help for a pattern and puts the matches into a list that `:copen` opens and `:cnext` steps through. Finally, `:help quickref` opens a short reference of all commands by topic, and `:help pattern-overview` a summary table of regular expressions. In Neovim all this works the same, and `:help!` opens the article about the word under the cursor.\n\nIn Neovim the help is built the same way and opens with the same commands. Some distributions ship it as a separate package: in Alpine Linux it is called `neovim-doc`, and without it Neovim shows a stub instead of the articles. The course machine has that package installed.',
      ),
    },
    {
      id: 'layout',
      kind: 'text',
      step: 'explain',
      title: bi('Почему с русской раскладкой Vim не слушается', 'Why Vim does not obey with a Russian layout'),
      body: bi(
        'Если вы пишете по-русски, рано или поздно случится такое: вы нажимаете `j`, чтобы опуститься на строку, а курсор стоит на месте. Vim не сломался. Нормальный режим получает от клавиатуры не нажатую клавишу, а символ, и при русской раскладке клавиша `j` присылает букву `о`, у которой в нормальном режиме нет никакой команды. Учебная машина замечает такие буквы и показывает над терминалом предупреждение, но на рабочем сервере предупреждать будет некому.\n\nПроще всего завести привычку переключать раскладку на латинскую каждый раз, когда вы выходите из режима вставки. Есть и два способа настроить Vim. Опция [[vim.langmap|langmap]] задаёт таблицу перевода, по которой Vim в нормальном режиме понимает русские буквы как латинские, то есть `о` как `j`, а `ш` как `i`. Таблицу для раскладки ЙЦУКЕН можно найти в статье `:help \'langmap\'` и в настройках многих пользователей. Второй способ работает наоборот: клавиатура остаётся в латинской раскладке, а команда `:set keymap=russian-jcukenwin` заставляет Vim в режиме вставки превращать латинские буквы в русские по раскладке ЙЦУКЕН. Переключается такая раскладка внутри Vim сочетанием Ctrl-^, и нормальный режим её не замечает вовсе. В английской версии курса этот разговор о любой нелатинской раскладке — кириллице, греческой, иврите, — а русская служит главным примером.',
        'If you write in a non-Latin script, sooner or later this happens: you press `j` to go down a line, and the cursor does not move. Vim is not broken. Normal mode receives from the keyboard not the key pressed but a character, and with a Russian layout the `j` key sends the letter `о`, which has no command in Normal mode. The course machine notices such letters and shows a warning above the terminal, but on a production server there is nobody to warn you.\n\nThe simplest habit is to switch the layout to Latin when leaving Insert mode. There are also two ways to set Vim up. The [[vim.langmap|langmap]] option sets a translation table by which Vim in Normal mode takes non-Latin letters as Latin ones, that is, `о` as `j` and `ш` as `i`. A table for the Russian ЙЦУКЕН layout is in `:help \'langmap\'` and in many people’s configs. The second way works the other way round: the keyboard stays Latin, and `:set keymap=russian-jcukenwin` makes Vim turn Latin letters into Russian ones in Insert mode, following the ЙЦУКЕН layout. Such a layout is toggled inside Vim with Ctrl-^, and Normal mode does not notice it at all. This applies to any non-Latin layout you write with, Cyrillic, Greek or Hebrew; Russian is the main example here.',
      ),
    },
    {
      id: 'lab',
      kind: 'widget',
      step: 'practice',
      widget: 'v86.editor',
      props: lab(
        bi('### Справка в настоящем редакторе\n\nВсе три цели проверяются по состоянию Vim или Neovim: какое окно открыто и на какой строке стоит курсор, что лежит в списке найденного, какие опции включены. Текст файлов в этом уроке не меняется.', '### Help in a real editor\n\nAll three goals are checked by the state of Vim or Neovim: which window is open and which line the cursor is on, what is in the list of matches, which options are on. No file text changes in this lesson.'),
        HELP_TASKS,
        [],
      ),
    },
    {
      id: 'quiz',
      kind: 'quiz',
      step: 'exit',
      items: ['vim.q.tag-modes', 'vim.q.help-link', 'vim.q.langmap'],
    },
    {
      id: 'exam',
      kind: 'callout',
      step: 'review',
      tone: 'note',
      title: bi('Экзамен первого модуля', 'The exam of the first module'),
      body: bi(
        'Модуль закончен. [Экзамен модуля](#/exam/vim.exam.m0) состоит из трёх задач в настоящем редакторе: выяснить по `:version`, почему не работает возможность, найти опцию по описанию её поведения и открыть статью справки о клавише заданного режима. На него отведено 15 минут, и время только записывается в протокол. Экзамен засчитан, если решены две задачи из трёх, причём задача на поиск опции обязательна. Подсказок на экзамене нет, а справка Vim открыта.',
        'The module is done. [The module exam](#/exam/vim.exam.m0) has three tasks in a real editor: find out from `:version` why a feature does not work, find an option from a description of its behaviour, and open the help article about a key of a given mode. It takes 15 minutes, and the time only goes into the record. The exam passes with two tasks of three, and the option task is required. There are no hints in the exam, and Vim’s help is open.',
      ),
    },
  ],
};

export const M0_LESSONS: Lesson[] = [which, help];

export const M0_QUIZ: QuizItem[] = [
  {
    id: 'vim.q.clipboard-first',
    kind: 'mcq',
    concepts: ['vim.features'],
    prompt: bi('На сервере команда `"+y` в Vim ничего не копирует в буфер обмена. Что проверить первым?', 'On a server, `"+y` in Vim copies nothing to the clipboard. What do you check first?'),
    options: [
      { id: 'has', text: ":echo has('clipboard')", correct: true },
      { id: 'opt', text: ':set clipboard?', why: bi('Эта команда показывает настройку, то есть куда Vim копирует по умолчанию, но не говорит, есть ли в сборке поддержка буфера обмена.', 'This shows the setting, that is, where Vim copies by default, but not whether the build supports the clipboard at all.') },
      { id: 'plug', text: bi('переустановить модули редактора', 'reinstall the editor’s plugins'), why: bi('Поддержку буфера обмена дают не модули, а сама сборка Vim, и модуль её не добавит.', 'Clipboard support comes from the Vim build itself, not from plugins, and no plugin adds it.') },
      { id: 'health', text: ':checkhealth', why: bi('Такая команда есть только в Neovim, а на сервере открыт Vim.', 'That command exists only in Neovim, and the server has Vim.') },
    ],
    explain: bi('`has(\'clipboard\')` возвращает `1`, если поддержка буфера обмена собрана в этот Vim, и `0`, если нет; то же видно в `:version` как `+clipboard` или `-clipboard`.', '`has(\'clipboard\')` returns `1` if clipboard support is built into this Vim and `0` if not; `:version` shows the same as `+clipboard` or `-clipboard`.'),
  },
  {
    id: 'vim.q.config-place',
    kind: 'match',
    concepts: ['vim.features'],
    prompt: bi('Сопоставьте файл и то, когда редактор его читает.', 'Match each file with when the editor reads it.'),
    pairs: [
      { id: 'vimrc', left: '~/.vimrc', right: bi('настройки Vim этого пользователя', 'this user’s Vim settings') },
      { id: 'defaults', left: 'defaults.vim', right: bi('умолчания Vim, когда своего файла настроек нет', 'Vim’s defaults when there is no config file of your own') },
      { id: 'init', left: '~/.config/nvim/init.lua', right: bi('настройки Neovim на языке Lua', 'Neovim settings in Lua') },
      { id: 'etc', left: '/etc/vim/vimrc', right: bi('общие настройки Vim для всех пользователей машины', 'Vim settings shared by every user of the machine') },
    ],
    explain: bi('Как только появляется `~/.vimrc`, Vim перестаёт загружать `defaults.vim` сам; у Neovim такого файла нет, его умолчания встроены.', 'Once `~/.vimrc` exists, Vim stops loading `defaults.vim` by itself; Neovim has no such file, its defaults are built in.'),
  },
  {
    id: 'vim.q.clean',
    kind: 'mcq',
    concepts: ['vim.features'],
    prompt: bi('После правки настроек Vim стал вести себя странно. Зачем запустить его командой `vim --clean`?', 'After a settings change Vim behaves oddly. Why start it with `vim --clean`?'),
    options: [
      { id: 'cmp', text: bi('чтобы понять, виноваты ли ваши настройки', 'to see whether your settings are to blame'), correct: true },
      { id: 'reset', text: bi('чтобы стереть файл настроек и вернуть умолчания', 'to erase the config file and restore the defaults'), why: bi('Ключ `--clean` ничего не стирает: он только не читает настройки в этом запуске.', '`--clean` erases nothing: it just does not read the settings in this run.') },
      { id: 'swap', text: bi('чтобы удалить служебные файлы `.swp`', 'to delete the `.swp` helper files'), why: bi('Служебные файлы `.swp` ключ `--clean` не трогает.', '`--clean` does not touch `.swp` helper files.') },
      { id: 'feat', text: bi('чтобы включить возможности, которых нет в сборке', 'to turn on features missing from the build'), why: bi('Возможности сборки не включаются ключами запуска: их нет в исполняемом файле.', 'Build features are not turned on by startup flags: they are not in the binary.') },
    ],
  },
  {
    id: 'vim.q.tag-modes',
    kind: 'match',
    concepts: ['vim.help-tag'],
    prompt: bi('Сопоставьте тег справки и то, о чём его статья.', 'Match each help tag with what its article is about.'),
    pairs: [
      { id: 'i', left: 'i_CTRL-W', right: bi('клавиша в режиме вставки', 'a key in Insert mode') },
      { id: 'c', left: 'c_CTRL-R', right: bi('клавиша в командной строке', 'a key on the command line') },
      { id: 'v', left: 'v_o', right: bi('клавиша в визуальном режиме', 'a key in Visual mode') },
      { id: 's', left: ':s_flags', right: bi('флаги команды командной строки', 'the flags of a command-line command') },
      { id: 'o', left: "'tw'", right: bi('опция', 'an option') },
    ],
    explain: bi('Приставка тега называет режим: `i_` вставка, `c_` командная строка, `v_` визуальный режим, двоеточие — команда, апострофы — опция; без приставки — нормальный режим.', 'The tag’s prefix names the mode: `i_` Insert, `c_` the command line, `v_` Visual, a colon a command, apostrophes an option; no prefix means Normal mode.'),
  },
  {
    id: 'vim.q.help-link',
    kind: 'mcq',
    concepts: ['vim.help-tag'],
    prompt: bi('В статье справки вы видите `|i_backspacing|`. Что это и как туда попасть?', 'In a help article you see `|i_backspacing|`. What is it and how do you get there?'),
    options: [
      { id: 'link', text: bi('ссылка на другую статью: поставьте на неё курсор и нажмите Ctrl-], а назад вернёт Ctrl-O', 'a link to another article: put the cursor on it and press Ctrl-], back with Ctrl-O'), correct: true },
      { id: 'tag', text: bi('имя текущей статьи, которое набирают после `:help`, чтобы открыть её снова', 'the name of the current article, typed after `:help` to open it again'), why: bi('Имя статьи обрамлено звёздочками, а вертикальные черты обозначают ссылку.', 'An article’s name is between asterisks; vertical bars mark a link.') },
      { id: 'cmd', text: bi('команда, которую нужно набрать в режиме вставки', 'a command to type in Insert mode'), why: bi('Вертикальные черты в справке не означают ввод; это разметка ссылки.', 'Vertical bars in the help do not mean input; they are link markup.') },
    ],
  },
  {
    id: 'vim.q.langmap',
    kind: 'mcq',
    concepts: ['vim.langmap', 'vim.normal-mode'],
    prompt: bi('Включена русская раскладка, и в нормальном режиме клавиша `j` не двигает курсор. Что происходит?', 'A Russian layout is on, and in Normal mode the `j` key does not move the cursor. What is going on?'),
    options: [
      { id: 'char', text: bi('Vim получил букву `о`, для которой нет команды; поможет `langmap` или латинская раскладка', 'Vim got the letter `о`, which has no command; `langmap` or a Latin layout helps'), correct: true },
      { id: 'mode', text: bi('Vim сам перешёл в режим вставки и теперь ждёт, когда вы наберёте текст строки', 'Vim went into Insert mode by itself and now waits for you to type the line’s text'), why: bi('Тогда буква `о` появилась бы в тексте, а курсор сдвинулся бы на символ вправо.', 'Then the letter `о` would appear in the text and the cursor would move one character right.') },
      { id: 'term', text: bi('терминал не передаёт редактору нажатия, пока включена нелатинская раскладка клавиатуры', 'the terminal passes no keys to the editor while a non-Latin keyboard layout is on'), why: bi('Терминал передаёт символы при любой раскладке; Vim их получает, но не понимает как команды.', 'The terminal passes characters with any layout; Vim gets them but does not take them as commands.') },
    ],
  },
];
