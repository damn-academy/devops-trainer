# Терминал: симулятор Linux в браузере

[English](README.md) · Русский

В этой папке живёт модель Linux-машины, которая работает прямо в браузере ученика, и терминал, через который ученик с ней разговаривает. Урок описывает, в каком состоянии машина стартует: какие на ней файлы, пользователи, пакеты и запущенные программы. Ученик набирает настоящие команды в терминале на xterm.js, а курс проверяет результат по состоянию машины, которое он читает в виде фактов, и не сравнивает набранный текст с образцом. Ни сервер, ни виртуальная машина для этого не нужны: файловая система, процессы, ядро и systemd написаны на TypeScript как модели с детерминированным выводом. Остальные симуляторы курса (Docker, Kubernetes, сеть) работают внутри этой же машины как дополнительные команды.

## Что умеет

- **Подмножество bash.** Оболочка понимает кавычки, переменные (`$VAR`, `${VAR}`, `$?`, `$$`, `$#`, `$@`, `$1`…), подстановку команд `$(…)`, конвейеры, перенаправления (`>`, `>>`, `<`, `2>`, `2>&1`, `&>`, `>&2`), списки с `&&`, `||`, `;` и `&`, here-документы (`<<EOF`, `<<'EOF'`, `<<-EOF`), группы `{ … }`, подоболочки `( … )` и составные команды `if/elif/else/fi`, `for … in … do/done`, `while` и `until`. Программы ищутся по `PATH`; поддерживаются фоновые задания (`jobs`, `fg`, `bg`, `wait`) и вложенные сеансы (`su`, `sudo -i`, `unshare`, `chroot`, `ssh` на ту же машину).
- **Виртуальная файловая система** с инодами, правами и пользователями. Жёсткие ссылки делят один инод, для входа в каталог нужен бит `x`, для создания и удаления записей в нём нужны `w` и `x`, sticky-бит защищает `/tmp`, а root обходит проверки чтения и записи, но не бит `x` у обычных файлов.
- **Модель ядра** охватывает все восемь типов пространств имён, cgroup v2 с `memory.max`, `pids.max` и `cpu.max`, capabilities, `/proc`, точки монтирования и overlayfs. Из одного и того же состояния получаются файлы в `/proc` и `/sys/fs/cgroup`, вывод `ps`, `lsns` и `mount` и факты, которые читают проверки. Ядро называет себя `6.12.0-dt-sim`, а объём памяти задан константами в `kernel.ts` (`MEM_TOTAL = 2_013_184` КиБ).
- **systemd** повторяет поведение systemd 257 из Debian 13. В модели есть файлы юнитов на диске, состояния юнитов, поведение `Restart=` и `StartLimit*=` со значениями по умолчанию из апстрима (`Restart=no`, `RestartSec=100ms`, `StartLimitIntervalSec=10s`, `StartLimitBurst=5`), отдельная cgroup для каждого сервиса с `MemoryMax=`, `TasksMax=` и `CPUQuota=`, а также журнал.
- **Пакеты** ставятся через `apt`, `apt-get`, `apt-cache` и `dpkg` из небольшого модельного архива, в котором лежат `nginx`, `jq`, `htop`, `cowsay` и их зависимости. Прежде чем пакет найдётся, нужно выполнить `apt update`; после установки пакета со службой её юнит включается и запускается.
- **Виртуальные часы** стартуют с фиксированной даты курса (18 ноября 2026 года, 09:00 UTC), поэтому вывод команд воспроизводится от запуска к запуску.

Команды распределены по файлам каталога `commands/` так:

| Файл | Команды |
|---|---|
| `builtins.ts` | `cd`, `export`, `unset`, `true`, `false`, `exit`, `history`, `bash` |
| `basic.ts` | `echo`, `pwd`, `ls`, `cat`, `mkdir`, `touch`, `rm`, `grep`, `clear`, `help`, `man` |
| `shellx.ts` | `set`, `shift`, `source`, `read`, `test`/`[`, `alias`, `unalias`, `type`, `which`, `command`, `exec`, `jobs`, `fg`, `bg`, `wait`, `sleep`, `env`, `printenv`, `bash` (с вложенными интерактивными оболочками), `date` |
| `files.ts` | `cp`, `mv`, `ln`, `rmdir`, `stat`, `file`, `find`, `tree`, `chmod`, `chown`, `readlink`, `realpath`, `basename`, `dirname`, `du`, `df`, `tar`, `gzip`, `sha256sum`, `lsattr` |
| `text.ts` | `head`, `tail`, `less`, `wc`, `sort`, `uniq`, `cut`, `tr`, `sed`, `awk`, `tee`, `xargs`, `diff`, `printf`, `seq`, `nl`, `rev` |
| `users.ts` | `id`, `whoami`, `groups`, `who`, `getent`, `su`, `sudo`, `useradd`, `usermod`, `userdel`, `groupadd`, `chpasswd`, `passwd`, `umask` |
| `procs.ts` | `ps`, `pstree`, `top`, `kill`, `pgrep`, `pkill`, `killall`, `nohup`, `nice`, `yes`, учебные программы `memhog`, `leaky`, `threads-demo`, `burner`, `spawner`, `sigdemo`, `web-demo` и демоны, которые запускает systemd (`cron`, `sshd`, `nginx`, `journald`) |
| `system.ts` | `uname`, `hostname`, `hostnamectl`, `uptime`, `free`, `nproc`, `lscpu`, `dmesg`, `reboot`, `lsblk`, `blkid`, `mkfs.ext4`, `mount`, `umount`, `findmnt`, `ip`, `ss`, `curl`, `ping`, `ssh-keygen`, `ssh`, `ssh-copy-id`, `crontab`, `whatis`, `apropos` |
| `sysd.ts` | `systemctl`, `journalctl`, `systemd-run`, `systemd-cgls`, `systemd-analyze`, `service` |
| `pkg.ts` | `apt`, `apt-get`, `apt-cache`, `dpkg` |
| `kernelcmds.ts` | `unshare`, `nsenter`, `lsns`, `chroot`, `capsh`, `getpcaps`, `getcap`, `setcap`, `busybox` |
| `editor.ts` | построчный редактор `edit` (`:p`, `:N ТЕКСТ`, `:d N`, `:w`, `:wq`, `:q!`); здесь он не регистрируется, его подключают другие модули |

Поведение и сообщения команд следуют настоящим программам, версии которых названы в заголовке каждого файла: GNU coreutils 9, findutils 4.10, tar 1.35, gzip 1.13, sed 4.9, gawk 5, procps-ng 4, bash 5.2, util-linux 2.41 и libcap 2.75. Справка и man-страницы сокращены по оригиналам, и в каждой указан адрес страницы на man7.org, которой она следует.

### Другие симуляторы, работающие как команды терминала

Остальные симуляторы тренажёра тоже являются командами этой машины, но регистрируют их собственные модули:

| Команда | Симулятор | Где находится |
|---|---|---|
| `docker`, `crun` | движок Docker | [`../dsim`](../dsim/README.ru.md) |
| `kubectl`, `helm`, `cluster` | Kubernetes | [`../kube-lite`](../kube-lite/README.ru.md) |
| `ip`, `arp`, `ss`, `sysctl`, `ping`, `traceroute`, `nc`, `curl`, `dig`, `nslookup`, `host`, `tcpdump`, `iptables`, `iptables-save`, `dhcpcd`, `nginx` | сеть (netlab) | [`../sim-net`](../sim-net/README.ru.md) |
| `git` | Git (пользовательские команды в `cli.ts`, внутреннее устройство репозитория в `repo.ts`, удалённая сторона в `forge.ts`) | `src/blocks/git-cicd/git/` |
| `glab`, `yamllint`, `edit` | клиент GitLab для учебного сервера и проверка YAML | `src/blocks/git-cicd/ci/glab.ts`, `src/blocks/git-cicd/yaml.ts`, `src/blocks/git-cicd/shared/edit.ts` |
| `terraform` (он же `tofu`), `edu` | Terraform/OpenTofu и консоль учебного облака | `src/blocks/iac/tf/command.ts`, `src/blocks/iac/tf/edu.ts` |
| `ansible`, `ansible-playbook`, `ansible-inventory`, `ansible-galaxy`, `ansible-doc` | Ansible | `src/blocks/iac/ans/command.ts` |
| `promtool`, `amtool`, `logcli` | клиенты Prometheus, Alertmanager и Loki, работающие с учебными наборами данных | `src/blocks/monitoring/prom/commands.ts`, `src/blocks/monitoring/logs/command.ts` |

Пайплайны GitLab CI выполняются на отдельных машинах для заданий, у которых свой реестр команд (`src/blocks/git-cicd/ci/run.ts`). Модели инструментов из `ci/models.ts` (`npm`, `docker build` и другие) существуют только там и в терминале ученика не появляются.

Собственные `ip`, `ss`, `curl`, `ping` и `nginx` этого движка служат запасными. Если в сборке есть sim-net, побеждают его версии, а версия терминала остаётся доступной через `CommandSet.fallback(name)`.

### Ограничения

Оболочка реализует то подмножество bash, которым пользуется курс, а не весь bash. Программы здесь являются моделями, а не исполняемыми файлами: команды, которую не зарегистрировал ни один модуль, не существует, а в архиве пакетов есть только перечисленные выше пакеты. Модель ядра описывает то, что показывают уроки (пространства имён, cgroup v2, capabilities, монтирование, overlayfs), и не исполняет настоящий код. SSH внутри этого движка ведёт только на ту же машину; удалённые хосты берутся из сценариев sim-net, а полная семантика аутентификации SSH доступна на машине v86. Настоящий Linux в браузере работает в отдельном движке [`../v86`](../v86/README.md) за тем же интерфейсом `Machine`.

## Как устроен

Основные файлы перечислены ниже.

- `shell.ts` содержит `SimMachine`, саму машину. Ей принадлежат файловая система, пользователи и группы, таблица процессов, ядро, systemd, стек сеансов и таблица заданий. Машина реализует интерфейс `Machine` из `src/core/types.ts`, поэтому виджет терминала и проверки не знают, что разговаривают с симулятором. Функция `createSimMachine(setup, opts)` создаёт машину и применяет к ней `TerminalSetup`.
- `parser.ts` разбирает одну инструкцию на слова, конвейеры, перенаправления и списки с `&&` и `||`. Подстановка значений происходит во время выполнения, поэтому `$?` видит код возврата предыдущей команды в той же строке.
- `control.ts` делит сценарий на инструкции и строит дерево из `if`, `for`, `while` и `until` до того, как простые команды попадут в `parser.ts`.
- `vfs.ts` реализует файловую систему с инодами, правами, учётными данными и файлами устройств.
- `kernel.ts` моделирует пространства имён, cgroup v2, capabilities, procfs, монтирование и overlayfs. В заголовке файла перечислены man-страницы и документы ядра, по которым написаны правила.
- `systemd.ts` моделирует юниты, перезапуски, ограничения частоты запуска, cgroup каждой службы и журнал.
- `registry.ts` содержит `CommandSet`, в котором команды хранятся по именам и псевдонимам вместе с запасными версиями, и глобальный `terminalRegistry`, который `src/core/registry.ts` заполняет из всех модулей.
- `module.ts` регистрирует все команды из `commands/` и обработчик начального состояния `linux`.
- `bridge.ts` связывает этот движок с sim-net. Перед запуском `curl`, `ss`, `nc`, `ping`, `netstat` или `nmap` программы, которые слушают порт на машине (`web-demo`, `nginx` из apt, `sshd`), публикуются как службы локального хоста в модели сети. Благодаря этому `curl localhost:8080` достаёт до `web-demo`, запущенного на уроке по Linux.
- `widget.ts` подключает xterm.js к любой машине с интерфейсом `Machine`. Редактированием строки (история, стрелки, Ctrl+A/E/U/K/W/C/L, дополнение по Tab, вставка) и постраничным просмотром `man` в духе less занимается виджет, так что машина получает только готовые строки. Сам xterm загружается вместе с первым терминалом на странице.
- `goal-sources.ts` позволяет одному терминальному разделу проверять свои цели по машине другого раздела того же урока (`lessonGoalSources`, ключом служат урок и раздел).
- `feedback.ts` собирает снимок, который прикладывается к отзыву ученика: факты, историю команд, содержимое терминала, иноды, изменённые с начала урока, и состояние расширений других движков.

Строка проходит такой путь. Виджет передаёт законченную строку в `SimMachine.exec`, `control.ts` и `parser.ts` превращают её в дерево, а каждая простая команда ищется сначала среди локальных команд машины, затем в реестре. Найденная команда выполняется с контекстом `CmdContext`, через который она получает файловую систему с правами вызвавшего пользователя, стандартный ввод, вывод и поток ошибок. После команды машина рассылает события, а код урока вызывает `machine.facts()` и получает факты в формате `dt.facts/v1`. В них входят файлы с правами и владельцами, пользователи и группы, процессы, cgroup, пространства имён, точки монтирования, задания, `dmesg`, юниты systemd, если он используется, и разделы, которые добавляют поставщики фактов других движков. Состояние движков хранится в `machine.ext(key, init)`. Если состояние реализует `Snapshotable`, оно попадает в `snapshot()` и возвращается через `restore()`; на этом построены кнопка «Сбросить экран» и сохранённый прогресс.

Поле `TerminalSetup.ext.linux` обрабатывает хук `linux` из `module.ts`. Запись `{ packages: ['nginx'], procs: [{ argv: ['burner'], user: 'learner' }] }` устанавливает пакеты и запускает программы в фоне ещё до того, как ученик откроет терминал.

### Как модуль подключается

`module.ts` экспортирует `defineModule({ commands, setup })`. Модули движков находит `src/core/registry.ts` автоматически, раньше модулей блоков; договорённости описаны в [`web/CONTRACTS.ru.md`](../../../CONTRACTS.ru.md), а типы лежат в `src/core/types.ts`. Повторная регистрация команды с уже занятым именем считается ошибкой, если у новой команды нет `override: true` и ни одна из двух не является запасной. Команда, добавленная через `machine.addLocalCommand`, существует только на этой машине и имеет приоритет над глобальным реестром. Проектное описание находится в `design/02-linux.ru.md`.

## Как запустить отдельно

Курс запускается локально из каталога `web/`:

```sh
cd web
npm ci
npm run dev      # http://localhost:5173
```

У машины есть своя страница в разделе «Песочница» на сайте, [https://damn.academy/#/sandbox/terminal](https://damn.academy/#/sandbox/terminal); кроме того, она открывается в любом уроке по Linux, например `http://localhost:5173/#/lesson/linux.terminal`.

Чтобы управлять машиной из кода (из теста, из сценария под Vitest или из другого движка), соберите реестр с нужными командами и создайте машину. Так устроены тесты; `ALL_COMMANDS` уже содержит встроенные и базовые команды, и тем же способом реестр собирается в `tests/marketing-v2-trainers.test.ts`:

```ts
import { createTerminalRegistry } from './src/engine/terminal/registry';
import { createSimMachine, stripAnsi } from './src/engine/terminal/shell';
import { ALL_COMMANDS } from './src/engine/terminal/module';

const registry = createTerminalRegistry();
for (const c of ALL_COMMANDS) registry.commands.add(c);

const m = await createSimMachine(
  { user: 'root', files: [{ path: '/srv/index.html', content: 'hi\n' }] },
  { registry },
);
const r = await m.exec('chmod 600 /srv/index.html && stat -c %a /srv/index.html');
console.log(stripAnsi(r.out));
const facts = await m.facts();          // facts.files['/srv/index.html'].mode === '0600'
const snap = await m.snapshot();        // JSON; m.restore(snap) возвращает машину в это состояние
```

Если `opts.registry` не передан, машина берёт глобальный `terminalRegistry`, который функция `loadRegistry()` из `src/core/registry.ts` заполняет всеми модулями сборки. Чтобы показать машину на странице, вызовите `mountTerminal(element, { machine })` из `widget.ts`; функция вернёт объект с методами `focus`, `type`, `run`, `reset` и `dispose`.

## Тесты

Все перечисленные тесты запускаются командой `npm test` (Vitest, `tests/**/*.test.ts`), и ни один из них не зависит от переменных окружения.

- `tests/parser.test.ts` проверяет разбор командной строки.
- `tests/shell.test.ts` проверяет модельную оболочку целиком.
- `tests/linux-engine.test.ts` проверяет разбор и составные команды, поиск по `PATH`, задания и сеансы, модель ядра, systemd с журналом, пакеты и cron, а также текстовые утилиты.
- `tests/simulator-depth.test.ts` закрывает пробелы, найденные на ревью: явные источники целей, here-документы, построчный редактор, `ps -eL` и восстановление машины с открытым сеансом SSH.
- `tests/terminal-goal-source.test.ts` проверяет цели, которые читаются с машины другого раздела (в окружении jsdom).
- `tests/linux-content.test.ts`, `tests/linux-real.test.ts` и `tests/linux-persona-fixes.test.ts` доказывают, что каждое задание и экзамен блока Linux решается эталонным решением на этом симуляторе.
- `e2e/smoke.spec.ts` и `e2e/feedback.spec.ts` (`npm run test:e2e`, Playwright) проверяют в браузере, что команда выполняется в терминале урока `#/lesson/linux.terminal` и проверка задания проходит, а отзыв несёт снимок машины.

Большинство тестов блоков (`tests/networks-*.test.ts`, `tests/containers-*.test.ts`, `tests/kubernetes-*.test.ts`, `tests/iac-*.test.ts`, `tests/git-cicd-*.test.ts`) тоже работают на этой машине.

## Как помочь проекту

Код находится в `web/src/engine/terminal/`. Перед отправкой изменения выполните в каталоге `web/`:

```sh
npm run typecheck
npm test
npm run lint:explainers
```

Новой команде нужна справка, а если на неё ссылаются уроки, то и man-страница. Её вывод должен повторять настоящую программу той версии, которая названа в заголовке файла. Порядок работы описан в [CONTRIBUTING.ru.md](../../../../CONTRIBUTING.ru.md).

## Лицензия

Apache License 2.0, текст лежит в [LICENSE](../../../../LICENSE). Проект живёт в организации [damn-academy](https://github.com/damn-academy) на GitHub, и мы рады любому вкладу.
