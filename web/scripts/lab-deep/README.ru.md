# lab-deep: машина для модуля о контейнерах

`lab-deep` — профиль Alpine, который тренажёр Kubernetes Deep Dive загружает
для заданий в терминале и домашних лабораторных. В него входит набор
инструментов `lab-node`, к которому добавлены `libcap-utils` (capsh,
getpcaps), `conntrack-tools`, `runc`, `tini` и `busybox-extras`. Машине
отведено 256 МБ памяти, ядро запускается с параметром `psi=1`. Репозитория
пакетов и sshd в профиле нет. Урок запрашивает эту машину, указывая
`profile: 'lab-deep'` у машины `linux.lab` или `net.reallab`.

Файлы из этой папки попадают в образ через функцию `deepOverlay` в
`scripts/build-lab-image.mjs`.

## Что есть на машине после загрузки

Служба OpenRC `lab-deep` (файл `lab-deep.initd`, который запускает
`setup.sh`) готовит машину до того, как запустится оболочка ученика:

- cgroup v2 смонтирована в `/sys/fs/cgroup`, а в `cgroup.subtree_control`
  корня включены контроллеры `cpu memory pids io`;
- в `/run` и `/c` смонтирован tmpfs; в `/c` ученик создаёт каталоги upper и
  work для overlay, потому что overlayfs не принимает верхний слой на 9p;
- корневое монтирование сделано `rshared`, как его оставляет systemd, поэтому
  `findmnt -o PROPAGATION` и `pivot_root` ведут себя так же, как на обычной
  машине;
- слои образа лежат в `/lab/img/base` (BusyBox на musl со всеми апплетами,
  `httpd`, `/etc/motd`, `/etc/issue`, `/etc/os-release`) и `/lab/img/app`
  (`/app/server`, `/www/index.html` и собственный `/etc/motd`);
- пакет runc лежит в `/lab/bundle/rootfs`, это копия базового слоя.

## Команды

| Команда | Что делает |
|---|---|
| `lab-net` | создаёт мост `br-lab` с адресом 10.200.0.1/24, включает пересылку пакетов и добавляет правило MASQUERADE для 10.200.0.0/24; повторный запуск ничего не ломает |
| `lab-break net` | создаёт сетевые пространства `shop` (10.210.0.2) и `db` (10.210.0.3) на мосту `br-shop` (10.210.0.1/24) и ломает сеть в четырёх местах: у db адрес с маской /32, интерфейс `db-br` выключен, у shop нет маршрута по умолчанию, `ip_forward` равен 0. Правило NAT при этом верное. Номера интерфейсов и inode пространств записываются в `/var/lib/lab-break/net` |
| `lab-break app` | создаёт группу `/sys/fs/cgroup/shop` с `memory.max` 64M без подкачки; в ней работают `api`, `worker` и `cache` под присмотром сторожа, который перезапускает остановившийся процесс (журнал `/var/log/shop-watchdog.log`); `cache` растёт на 1 МиБ каждые 4 секунды, пока его не завершит OOM killer |
| `lab-break zombies` | запускает `forker-start`: контейнер в группе `forker` (`pids.max` 40), PID 1 которого порождает осиротевшие процессы и никогда их не собирает |
| `lab-break reset` | убирает все сцены |
| `forker-start [--init ФАЙЛ]` | запускает контейнер forker; с `--init` первым процессом становится `sh ФАЙЛ /usr/libexec/dt/break/forker`, то есть init ученика; журнал в `/var/log/forker.log` |
| `alloc N` | занимает N МиБ памяти и держит их до прерывания |
| `burner` | загружает один процессор, пока его не остановят; при квоте `cpu.max` ядро притормаживает его группу (lab-deep загружается с ядром лаборатории, в котором есть квота процессора, см. `PROFILE_KERNELS` в build-lab-image.mjs) |

## Внешний узел

Урок с `outside: true` (в свойствах `linux.lab` или в описании `net.reallab`)
получает узел 10.0.0.1 на коммутаторе лаборатории. Он отвечает по HTTP на
порту 80 строкой `hello from outside, you came from <ip>`, где `<ip>` —
адрес, с которого пришёл запрос. Запрос из сетевого пространства, прошедший
через NAT от `lab-net`, приходит с адреса самой машины, по умолчанию
10.0.0.11. Такой узел есть только в лаборатории в браузере, поэтому
серверная лаборатория такие уроки не берёт.

## Проверки

Факты тренажёра читают такие файлы и команды:

- `files['/sys/fs/cgroup/<группа>/memory.events'].text ~ 'oom_kill [1-9]'`,
  а также `pids.events` (`max N`), `memory.max`, `cgroup.procs`,
  `cpu.pressure`;
- `ip netns exec red curl -s http://10.0.0.1/` (путь через NAT),
  `ip -n shop route` и сравнение `/var/lib/lab-break/net` с текущими inode;
- `runc state <id>` (номер процесса) и `cat /sys/fs/cgroup$(sed -n
  's/^0:://p' /proc/<pid>/cgroup)/memory.max`;
- `nsenter --uts=/run/ns/uts hostname` для пространства, которое сохранила
  команда `unshare --uts=/run/ns/uts`.

## Проверка на настоящем эмуляторе

Тест `tests/deep-lab-v86.test.ts` загружает профиль прямо в процессе теста
вместе с внешним узлом, проверяет каждый механизм из списка выше и печатает
PASS или FAIL по каждому:

```sh
npm run fetch:v86 && npm run build:lab-image
DEEP_LAB=1 npx vitest run tests/deep-lab-v86.test.ts --silent=false
DEEP_LAB=quick …                 # без медленных домашних сцен
DEEP_LAB_ONLY=net,runc …          # только выбранные проверки
DEEP_LAB_REPORT=/tmp/report.txt …  # отчёт ещё и в файл
```

Прогон занимает несколько минут, поэтому его запускают в CI или на машине
для сборки.

Для `cpu.max` и счётчиков ограничения в `cpu.stat` нужно ядро с
`CONFIG_CFS_BANDWIDTH`. В штатном ядре `linux-virt` эта настройка выключена,
поэтому тест сообщает результат этой проверки, но не падает из-за неё.
