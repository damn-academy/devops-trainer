// Module exams of the Vim and Neovim course (plan §3, M0 and M1). They run in
// the tab on one lab-editors machine (Exam.inTab with the `v86.editor`
// widget in exam mode): the widget reports the editor's facts as the machine
// `lab`, and the goals below judge them. The files are new, not the ones of
// the lessons; no hints, Vim's own :help is open inside the editor.

import { bi } from '../../core/i18n';
import type { Exam, ExamTask, RealGoal } from '../../core/types';
import { predicates } from '../../engine/v86/editor-keys';
import { bufHas, bufIs, either, fileFails, lit, optOn, put } from './shared';

const EXAM_DIR = '/srv/exam';
const goal = (id: string, label: ReturnType<typeof bi>, when: string, fail: RealGoal['check']['fail'] = []): RealGoal => ({ id, label, on: 'lab', check: { when, fail } });
const real = (id: string, weight: number, prompt: ReturnType<typeof bi>, goals: RealGoal[], extra: Partial<ExamTask> = {}): ExamTask => ({ id, weight, kind: 'real', real: { prompt, goals }, ...extra }) as ExamTask;

/** Every string predicate of the exam's goals, so the in-tab machine collects what they read. */
const watchOf = (tasks: ExamTask[]): string[] =>
  tasks.flatMap((t) => (t.kind === 'real' ? (t.real.goals ?? []).flatMap((g) => predicates({ id: g.id, prompt: g.label, check: g.check })) : []));

// ── M0 ──────────────────────────────────────────────────────────────────────

const WHY = `${EXAM_DIR}/m0/crypt.txt`;
const WHY_START = '[ ] A\n[ ] B\n[ ] C\n[ ] D\n';
const marked = (letter: string) => ['x', 'X'].map((x) => lit(WHY_START.replace(`[ ] ${letter}`, `[${x}] ${letter}`).replace(/\n$/, '')));

const M0_TASKS: ExamTask[] = [
  real(
    'feature',
    1,
    bi(
      `Коллега хочет зашифровать файл с паролями прямо в редакторе и выполняет \`:setlocal cryptmethod=xchacha20v2\`, но получает ошибку. Выясните причину в том редакторе, который изучаете, и отметьте её в файле \`${WHY}\`, заменив пробел в скобках на \`x\`. **A** — шифрование включается только после установки модуля; **B** — этот Vim собран без библиотеки libsodium, на которой работает этот метод шифрования; **C** — в Neovim шифрования файлов нет вовсе; **D** — опция \`cryptmethod\` доступна только для чтения.`,
      `A colleague wants to encrypt a file with passwords right in the editor and runs \`:setlocal cryptmethod=xchacha20v2\`, but gets an error. Find the cause in the editor you are learning and mark it in \`${WHY}\` by replacing the space in the brackets with \`x\`. **A**, encryption works only after a plugin is installed; **B**, this Vim is built without the libsodium library that this encryption method runs on; **C**, Neovim has no file encryption at all; **D**, the \`cryptmethod\` option is read-only.`,
    ),
    [goal('mark', bi('в Vim отмечен вариант B, в Neovim вариант C', 'B is marked in Vim, C in Neovim'), `(vim.buffers[file=${lit(WHY)}].text in [${marked('B').join(', ')}]) || (nvim.buffers[file=${lit(WHY)}].text in [${marked('C').join(', ')}])`, fileFails(WHY))],
  ),
  real(
    'docfind',
    1,
    bi('Сделайте так, чтобы в открытом редакторе символы табуляции в тексте были видны на экране, а не выглядели как пробелы. Нужную опцию найдите в справке.', 'Make tab characters in the text visible on the screen in the open editor, instead of looking like spaces. Find the option you need in the help.'),
    [goal('list', bi('в открытом редакторе включена опция, которая показывает табуляцию', 'the option that shows tabs is on in the open editor'), either((e) => optOn(e, 'list')), [{ if: '!vim.running && !nvim.running', say: bi('Опции проверяются в открытом редакторе.', 'Options are checked in an open editor.') }])],
    { critical: true },
  ),
  real(
    'helpkey',
    1,
    bi('Запустите `vim` и откройте статью справки о сочетании Ctrl-R в командной строке, то есть там, куда вы набираете команды после двоеточия. Курсор оставьте в окне справки на этой статье.', 'Start `vim` and open the help article about Ctrl-R on the command line, where you type commands after a colon. Leave the cursor in the help window on that article.'),
    [goal('tag', bi('в Vim открыта статья о Ctrl-R в командной строке', 'Vim shows the article about Ctrl-R on the command line'), "vim.buf.buftype = help && vim.buf.name ~ '/doc/cmdline.txt' && vim.cursor.lnum >= 140 && vim.cursor.lnum <= 160")],
  ),
];

export const M0_EXAM: Exam = {
  id: 'vim.exam.m0',
  block: 'vim',
  title: bi('Экзамен модуля: какой у вас редактор и как пользоваться справкой', 'Module exam: which editor you have and how to use the help'),
  intro: bi(
    'Три задачи в настоящем редакторе на учебной машине в этой вкладке. Засчитывается состояние редактора: отмеченный ответ, включённая опция, открытая статья справки. Подсказок нет, а справка Vim открыта внутри редактора командой `:help`; справка Neovim в учебную машину не установлена, поэтому статьи читайте в Vim. Экзамен засчитан, если решены две задачи из трёх, причём задача на поиск опции обязательна.',
    'Three tasks in a real editor on the course machine in this tab. The editor’s state counts: the marked answer, the option turned on, the help article opened. There are no hints, and Vim’s help is open inside the editor with `:help`; Neovim’s help is not installed on the course machine, so read the articles in Vim. The exam passes with two tasks of three, and the option task is required.',
  ),
  minutes: 15,
  pass: 0.66,
  allowedDocs: ['man'],
  tasks: M0_TASKS,
  inTab: { widget: 'v86.editor', props: { editors: ['vim', 'nvim'], rows: 24, setup: [put(WHY, WHY_START)], watch: watchOf(M0_TASKS) } },
};

// ── M1 ──────────────────────────────────────────────────────────────────────

const D1 = `${EXAM_DIR}/m1`;
const YAML = `${D1}/deploy.yaml`;
const YAML_TEXT = "apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: 'shop-api'\nspec:\n  template:\n    spec:\n      containers:\n        - name: api\n          image: \"registry.lab/shop/api:2.3.1\"\n";
const LIST = `${D1}/regions.sql`;
const REGIONS = ['ams', 'ber', 'cph', 'dub', 'fra', 'hel', 'lis', 'lon', 'mad', 'par', 'rom', 'vie'];
const LIST_TEXT = `INSERT INTO regions (code) VALUES\n${REGIONS.map((r) => `  ('${r}')`).join('\n')}\n;\n`;
const LIST_DONE = `INSERT INTO regions (code) VALUES\n${REGIONS.map((r, i) => `  ('${r}')${i < REGIONS.length - 1 ? ',' : ''}`).join('\n')}\n;`;
const CGN = `${D1}/backup.sh`;
const CGN_TEXT = 'cfg=/etc/shop/app.conf\ncfg_path=/etc/shop\nmycfg=~/.shoprc\ncp "$cfg" "$cfg.bak"\ngrep -q listen "$cfg" || exit 1\ntar czf conf.tgz "$cfg" "$cfg_path" "$mycfg"\necho "saved $cfg"\n';
const CGN_DONE = 'conf=/etc/shop/app.conf\ncfg_path=/etc/shop\nmycfg=~/.shoprc\ncp "$conf" "$conf.bak"\ngrep -q listen "$conf" || exit 1\ntar czf conf.tgz "$conf" "$cfg_path" "$mycfg"\necho "saved $conf"';
const HOSTS = `${D1}/inventory.yaml`;
const HOST_NAMES = ['web-1', 'web-2', 'api-1', 'api-2', 'db-1', 'cache-1'];
const HOSTS_TEXT = `hosts:\n${HOST_NAMES.join('\n')}\n`;
const HOSTS_DONE = `hosts:\n${HOST_NAMES.map((n) => `  - ${n}`).join('\n')}`;
const LOG = `${D1}/changelog.txt`;
const LOG_V0 = 'Release notes.\nFixed login.\nFixed search.\nFixed export.\n';
const LOG_V1 = 'Release notes.\nFixed login timeout.\nFixed search.\nFixed export.';

const M1_TASKS: ExamTask[] = [
  real(
    'yaml',
    1,
    bi(`В манифесте \`${YAML}\` поменяйте имя \`shop-api\` на \`orders-api\` и образ на \`registry.lab/shop/api:2.4.0\`, не трогая кавычки. Правьте через текстовые объекты.`, `In the manifest \`${YAML}\` change the name \`shop-api\` to \`orders-api\` and the image to \`registry.lab/shop/api:2.4.0\`, keeping the quotes. Edit through text objects.`),
    [
      goal('name', bi("имя стало `'orders-api'` в одинарных кавычках", "the name is `'orders-api'` in single quotes"), bufHas(YAML, "\n  name: 'orders-api'\n"), fileFails(YAML)),
      goal('image', bi('образ стал `registry.lab/shop/api:2.4.0` в двойных кавычках', 'the image is `registry.lab/shop/api:2.4.0` in double quotes'), bufHas(YAML, '\n          image: "registry.lab/shop/api:2.4.0"\n'), fileFails(YAML)),
    ],
  ),
  real(
    'dot',
    1,
    bi(`В запросе \`${LIST}\` двенадцать строк со значениями в скобках, и между ними забыты запятые. Поставьте запятую в конце каждой строки со значением, кроме последней, \`('vie')\`.`, `The query \`${LIST}\` has twelve lines with values in brackets, and the commas between them are missing. Put a comma at the end of every value line except the last, \`('vie')\`.`),
    [goal('commas', bi('запятые стоят после одиннадцати значений, а после последнего нет', 'commas follow eleven values, and the last has none'), bufIs(LIST, LIST_DONE), fileFails(LIST))],
  ),
  real(
    'cgn',
    1,
    bi(`В скрипте \`${CGN}\` переименуйте переменную \`cfg\` в \`conf\` во всех шести местах. Переменные \`cfg_path\` и \`mycfg\` — другие, их не трогайте.`, `In the script \`${CGN}\` rename the variable \`cfg\` to \`conf\` in all six places. \`cfg_path\` and \`mycfg\` are other variables; leave them alone.`),
    [goal('rename', bi('шесть вхождений `cfg` стали `conf`, а `cfg_path` и `mycfg` остались', 'six occurrences of `cfg` became `conf`, while `cfg_path` and `mycfg` stayed'), bufIs(CGN, CGN_DONE), fileFails(CGN))],
  ),
  real(
    'block',
    1,
    bi(`В файле \`${HOSTS}\` шесть имён машин стоят под ключом \`hosts:\` без разметки списка. Превратите их в список YAML: в начало каждой из шести строк поставьте два пробела, дефис и пробел. Строку \`hosts:\` не трогайте.`, `In \`${HOSTS}\` six host names stand under the \`hosts:\` key without list markup. Make them a YAML list: put two spaces, a hyphen and a space at the start of each of the six lines. Leave the \`hosts:\` line alone.`),
    [goal('list', bi('шесть строк стали элементами списка', 'six lines became list items'), bufIs(HOSTS, HOSTS_DONE), fileFails(HOSTS))],
  ),
  real(
    'undo',
    1,
    bi(`Файл \`${LOG}\` правили и сохраняли три раза подряд, и история правок записана в файл. Верните текст, каким он был сразу после первого сохранения, когда в строке о входе уже появилось слово \`timeout\`, а другие строки ещё не менялись. Возьмите его из истории правок.`, `\`${LOG}\` was edited and saved three times in a row, and the history of changes is written to a file. Bring back the text as it was right after the first save, when the login line already had the word \`timeout\` and the other lines were not changed yet. Take it from the history of changes.`),
    [goal('history', bi('буфер равен тексту первого сохранения и взят из истории', 'the buffer equals the text of the first save and comes from the history'), either((e) => `${e}.buffers[file=${lit(LOG)}].text = ${lit(LOG_V1)} && ${e}.undo.seq_cur = 1 && ${e}.undo.seq_last >= 3`), fileFails(LOG))],
    { critical: true },
  ),
];

const LOG_EDITS = ["-c '2s/login/login timeout/'", "-c '3s/search/search paging/'", "-c '4s/export/export to CSV/'"];

export const M1_EXAM: Exam = {
  id: 'vim.exam.m1',
  block: 'vim',
  title: bi('Экзамен модуля: грамматика правки', 'Module exam: the grammar of editing'),
  intro: bi(
    'Пять задач в настоящем редакторе на учебной машине в этой вкладке, на файлах, которых не было в уроках. Засчитывается текст буфера и, в последней задаче, история правок; какими клавишами вы пришли к результату, не проверяется. Подсказок нет, справка Vim открыта внутри редактора. Экзамен засчитан, если решены четыре задачи из пяти, и задача на историю правок среди них обязательна.',
    'Five tasks in a real editor on the course machine in this tab, on files the lessons did not have. The buffer’s text counts and, in the last task, the history of changes; which keys got you there is not checked. There are no hints, and Vim’s help is open inside the editor. The exam passes with four tasks of five, and the history task must be among them.',
  ),
  minutes: 25,
  pass: 0.8,
  allowedDocs: ['man'],
  tasks: M1_TASKS,
  inTab: {
    widget: 'v86.editor',
    props: {
      editors: ['vim', 'nvim'],
      rows: 24,
      setup: [
        put(YAML, YAML_TEXT),
        put(LIST, LIST_TEXT),
        put(CGN, CGN_TEXT),
        put(HOSTS, HOSTS_TEXT),
        put('/root/.vim/plugin/undofile.vim', 'set undofile\n'),
        put('/root/.config/nvim/plugin/undofile.lua', 'vim.o.undofile = true\n'),
        put(LOG, LOG_V0),
        `cd ${D1} && vim -Nu NONE -i NONE -n -Es --cmd 'set undofile' ${LOG_EDITS.map((e) => `${e} -c 'let &ul=&ul' -c 'w'`).join(' ')} -c 'qa!' changelog.txt`,
        put(LOG, LOG_V0),
        `cd ${D1} && nvim --headless -u NONE -i NONE -n --cmd 'set undofile' ${LOG_EDITS.map((e) => `${e} -c 'w'`).join(' ')} -c 'qa!' changelog.txt > /dev/null 2>&1`,
      ],
      watch: watchOf(M1_TASKS),
    },
  },
};

export const VIM_EXAMS: Exam[] = [M0_EXAM, M1_EXAM];
