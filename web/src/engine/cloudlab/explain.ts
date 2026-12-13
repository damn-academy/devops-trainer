// What each part of a command of this lab means. The workshop shell shows it
// as a popover on every command in the text, and the command anatomy widget
// uses it for its examples. The explainer knows the programs of the lab
// (kubectl, git, flux, psql, curl, hey, sed, mc, the shell built-ins and the
// lab's own commands), their verbs, the kinds of objects, the flags and the
// names the workshop uses. A part it does not know falls back to a generic
// note; tests/cloudlab-explain.test.ts makes sure no command in the text does.

import { bi, type Bi } from '../../core/i18n';
import type { Role, Token } from '../workshop/anatomy';

/** Commands that are not real programs: they simulate something in this lab. Help, badges and the text use the same list. */
export const LAB_ONLY: Record<string, Bi> = {
  node: bi("Команда этой лаборатории, а не настоящая программа: она имитирует внезапную потерю питания сервера или его включение. В настоящем кластере так ведёт себя сервер, у которого выдернули кабель питания или который остановили из консоли облака.", 'A command of this lab, not a real program: it simulates a server that suddenly loses power or gets it back. In a real cluster this is a server whose power cable was pulled or which was stopped from the cloud console.'),
  load: bi("Команда этой лаборатории, а не настоящая программа: она управляет нагрузкой, которую создаёт `hey`. `load stop` в жизни соответствует остановке генератора нагрузки (Ctrl+C в окне, где он работает), а `load status` — его итоговому отчёту.", 'A command of this lab, not a real program: it controls the load that `hey` creates. In real life, `load stop` corresponds to stopping the load generator (Ctrl+C where it runs), and `load status` to its summary report.'),
  nuke: bi("Команда этой лаборатории, а не настоящая программа: она удаляет пространство имён `duckeats` со всем содержимым и показывает, что происходит. В настоящем кластере то же самое делает `kubectl delete namespace duckeats`.", 'A command of this lab, not a real program: it deletes the `duckeats` namespace with everything in it and narrates what happens. In a real cluster `kubectl delete namespace duckeats` does the same.'),
  dashboard: bi("Команда этой лаборатории, а не настоящая программа: она показывает на весь экран запросы в секунду, задержку, загрузку процессора и число реплик. В настоящем кластере это панель в Grafana, которая читает метрики из Prometheus.", 'A command of this lab, not a real program: it shows requests per second, latency, CPU and replicas on the full screen. In a real cluster this is a Grafana dashboard reading metrics from Prometheus.'),
  edit: bi("Команда этой лаборатории, а не настоящая программа: она открывает маленький текстовый редактор на весь экран (Ctrl+S сохраняет, Ctrl+X закрывает). На настоящем сервере вместо него пользуются nano или vim.", 'A command of this lab, not a real program: it opens a small full-screen text editor (Ctrl+S saves, Ctrl+X exits). On a real server you would use nano or vim instead.'),
};

const P = (ru: string, en: string): Bi => bi(ru, en);

const PROGRAMS: Record<string, Bi> = {
  kubectl: P("Программа kubectl, через которую люди работают с Kubernetes. Она отправляет запрос API-серверу кластера и печатает ответ.", 'kubectl is the program people use to work with Kubernetes. It sends a request to the cluster’s API server and prints the response.'),
  k: P("Короткое имя программы kubectl в этой лаборатории.", 'A short name for kubectl in this lab.'),
  git: P("Программа git, система контроля версий. Она хранит историю файлов и обменивается ею с сервером.", 'git is a version control system. It keeps the history of files and exchanges it with a server.'),
  flux: P("Программа flux управляет Flux, набором контроллеров GitOps, которые приводят кластер в соответствие с репозиторием git.", 'The flux program controls Flux, a set of GitOps controllers that keep the cluster in sync with a git repository.'),
  psql: P("Программа psql, стандартный клиент PostgreSQL. Она подключается к базе данных и выполняет запросы на языке SQL.", 'psql is the standard PostgreSQL client. It connects to a database and runs SQL queries.'),
  curl: P("Программа curl отправляет HTTP-запрос по адресу и печатает ответ сервера, как браузер, только без окна.", 'curl sends an HTTP request to an address and prints the server’s response, like a browser without a window.'),
  hey: P("Программа hey — настоящий генератор HTTP-нагрузки с открытым кодом (github.com/rakyll/hey). Она отправляет много запросов подряд и считает, сколько из них прошло и как быстро.", 'hey is a real open-source HTTP load generator (github.com/rakyll/hey). It sends many requests in a row and counts how many succeeded and how fast.'),
  sed: P("Программа sed заменяет текст в файле по образцу, не открывая редактор.", 'sed replaces text in a file by a pattern, without opening an editor.'),
  mc: P("Программа mc, клиент объектного хранилища MinIO. Она показывает и копирует файлы в бакетах.", 'mc is the MinIO client. It lists and copies files in object storage buckets.'),
  cat: P("Команда cat печатает содержимое файла в терминал.", 'cat prints a file to the terminal.'),
  ls: P("Команда ls показывает файлы в текущей папке.", 'ls lists the files in the current folder.'),
  cd: P("Команда cd переходит в другую папку.", 'cd changes to another folder.'),
  watch: P("Команда watch повторяет другую команду каждые две секунды и показывает свежий вывод на весь экран.", 'watch reruns another command every two seconds and shows the fresh output on the full screen.'),
  help: P("Команда help показывает все команды этой лаборатории.", 'help lists all the commands of this lab.'),
  date: P("Команда date показывает текущее время.", 'date prints the current time.'),
  ...LAB_ONLY,
};

const KUBECTL_VERBS: Record<string, Bi> = {
  get: P("Действие get: показать объекты таблицей. API-сервер возвращает объекты, которые хранит, и kubectl печатает их по строке на объект.", 'The get action: show objects as a table. The API server returns the objects it stores, and kubectl prints one line per object.'),
  describe: P("Действие describe: подробно описать один объект, включая события внизу вывода. В событиях Kubernetes записывает, почему что-то не получилось.", 'The describe action: describe one object in detail, with its events at the bottom. The events are where Kubernetes says why something did not work.'),
  create: P("Действие create: создать новый объект. Если объект с таким именем уже есть, kubectl сообщит об ошибке.", 'The create action: make a new object. If an object with that name already exists, kubectl reports an error.'),
  apply: P("Действие apply: привести объект в кластере к тому, что написано в файле. Если объекта нет, он создаётся, если есть, обновляются поля из файла. Поэтому один и тот же файл можно применять сколько угодно раз.", 'The apply action: make the object in the cluster match the file. If the object does not exist, it is created; if it does, the fields from the file are updated. So you can apply the same file again and again.'),
  delete: P("Действие delete: удалить объект.", 'The delete action: remove an object.'),
  scale: P("Действие scale: изменить число копий, поле replicas, у Deployment или ReplicaSet.", 'The scale action: change the number of copies, the replicas field, of a Deployment or a ReplicaSet.'),
  logs: P("Действие logs: показать журнал пода, то есть то, что программа в нём печатает о своей работе.", 'The logs action: show a pod’s log, what the program in it prints about its work.'),
  exec: P("Действие exec: выполнить команду внутри контейнера пода, как если бы вы зашли на этот сервер.", 'The exec action: run a command inside a pod’s container, as if you had logged in to that machine.'),
  top: P("Действие top: показать, сколько процессора и памяти сейчас занято. Цифры приходят из API метрик.", 'The top action: show how much CPU and memory is in use right now. The numbers come from the metrics API.'),
};

const KINDS: Record<string, Bi> = {
  nodes: P("Вид объекта Node, узел: сервер, на котором работают программы кластера.", 'The Node kind: a server where the cluster’s programs run.'),
  node: P("Вид объекта Node, узел: сервер, на котором работают программы кластера.", 'The Node kind: a server where the cluster’s programs run.'),
  rs: P("Вид объекта ReplicaSet (rs — короткое имя): его создаёт контроллер Deployment, а он сам держит нужное число одинаковых подов.", 'The ReplicaSet kind (rs is its short name): the Deployment controller creates it, and it keeps the right number of identical pods.'),
  pods: P("Вид объекта Pod, под: одна запущенная копия программы, самая маленькая единица, которую Kubernetes ставит на узел.", 'The Pod kind: one running copy of a program, the smallest unit Kubernetes places on a node.'),
  pod: P("Вид объекта Pod, под: одна запущенная копия программы.", 'The Pod kind: one running copy of a program.'),
  deployment: P("Вид объекта Deployment: описание программы и того, сколько её копий должно работать.", 'The Deployment kind: a description of a program and how many copies of it should run.'),
  deployments: P("Вид объекта Deployment: описание программы и того, сколько её копий должно работать.", 'The Deployment kind: a description of a program and how many copies of it should run.'),
  deploy: P("deploy — короткое имя вида Deployment.", 'deploy is the short name for the Deployment kind.'),
  svc: P("svc — короткое имя вида Service. Service даёт группе подов одно постоянное имя и адрес.", 'svc is the short name for the Service kind. A Service gives a group of pods one stable name and address.'),
  services: P("Вид объекта Service: одно постоянное имя и адрес для группы подов.", 'The Service kind: one stable name and address for a group of pods.'),
  secrets: P("Вид объекта Secret: пароли и другие учётные данные, которые программы читают при запуске.", 'The Secret kind: passwords and other credentials that programs read when they start.'),
  namespace: P("Вид объекта Namespace, пространство имён: отдельная область кластера со своими именами.", 'The Namespace kind: a separate area of the cluster with its own names.'),
  ns: P("ns — короткое имя вида Namespace, пространство имён.", 'ns is the short name for the Namespace kind.'),
  clusters: P("Вид объекта Cluster. Его добавил в API оператор CloudNativePG, и он описывает кластер PostgreSQL.", 'The Cluster kind. The CloudNativePG operator added it to the API, and it describes a PostgreSQL cluster.'),
  cluster: P("Вид объекта Cluster. Его добавил в API оператор CloudNativePG, и он описывает кластер PostgreSQL.", 'The Cluster kind. The CloudNativePG operator added it to the API, and it describes a PostgreSQL cluster.'),
  events: P("Вид объекта Event, событие: запись о том, какой компонент что сделал и почему, например «скедулер поставил под на узел srv2».", 'The Event kind: a record of which component did what and why, for example “the scheduler placed the pod on srv2”.'),
  backups: P("Вид объекта Backup, который тоже добавил CloudNativePG: одна резервная копия базы.", 'The Backup kind, also added by CloudNativePG: one backup of the database.'),
  hpa: P("hpa — короткое имя вида HorizontalPodAutoscaler, автомасштабировщика, который меняет число реплик по нагрузке.", 'hpa is the short name for the HorizontalPodAutoscaler kind, which changes the number of replicas with the load.'),
  'deploy,svc,pods': P("Три вида объектов через запятую: Deployment, Service и Pod. kubectl покажет все три таблицы одной командой.", 'Three kinds separated by commas: Deployment, Service and Pod. kubectl shows all three tables in one command.'),
};

/** Values of -n, names of objects and other words the workshop uses, with what they are. */
const NAMES: Record<string, Bi> = {
  duckeats: P("duckeats — имя: так называются пространство имён приложения, само приложение (Deployment) и его Service.", 'duckeats is a name: the app’s namespace, the app itself (its Deployment) and its Service are all called that.'),
  hello: P("hello — имя объекта, которое вы выбираете сами. По нему вы потом обращаетесь к этому Deployment.", 'hello is the name of the object, which you choose. You refer to this Deployment by it later.'),
  '<name>': P("Сюда подставьте имя пода из вывода `kubectl get pods`, например hello-7d9c6b5f4-x2k8p.", 'Replace this with a pod name from `kubectl get pods`, for example hello-7d9c6b5f4-x2k8p.'),
  '<node>': P("Сюда подставьте имя узла: srv1, srv2 или srv3.", 'Replace this with a node name: srv1, srv2 or srv3.'),
  srv1: P("srv1 — имя одного из трёх узлов.", 'srv1 is the name of one of the three nodes.'),
  srv2: P("srv2 — имя одного из трёх узлов. Подставьте имя узла, на котором работает основной экземпляр вашей базы.", 'srv2 is the name of one of the three nodes. Use the node where your database’s primary runs.'),
  srv3: P("srv3 — имя одного из трёх узлов.", 'srv3 is the name of one of the three nodes.'),
};

const FILES: Record<string, Bi> = {
  'hello.yaml': P("Файл hello.yaml с описанием того же Deployment hello. Он лежит в домашней папке.", 'The file hello.yaml, which describes the same hello Deployment. It is in your home folder.'),
  'db.yaml': P("Файл db.yaml с описанием кластера PostgreSQL. Он лежит в домашней папке.", 'The file db.yaml, which describes the PostgreSQL cluster. It is in your home folder.'),
  'backup.yaml': P("Файл backup.yaml: тот же кластер PostgreSQL, но с настройкой резервного копирования.", 'The file backup.yaml: the same PostgreSQL cluster with backups configured.'),
  'backup-now.yaml': P("Файл backup-now.yaml с объектом Backup, то есть с просьбой снять копию сейчас.", 'The file backup-now.yaml with a Backup object, a request to take a backup now.'),
  'restore.yaml': P("Файл restore.yaml: кластер PostgreSQL, который создаётся из резервной копии.", 'The file restore.yaml: a PostgreSQL cluster created from a backup.'),
  'app.yaml': P("Файл app.yaml в домашней папке: Deployment и Service приложения DuckEats.", 'The file app.yaml in your home folder: the Deployment and the Service of DuckEats.'),
  'namespace.yaml': P("Файл namespace.yaml из репозитория: пространство имён duckeats.", 'The file namespace.yaml from the repository: the duckeats namespace.'),
  'service.yaml': P("Файл service.yaml из репозитория: Service приложения.", 'The file service.yaml from the repository: the app’s Service.'),
  'deployment.yaml': P("Файл deployment.yaml из репозитория: описание приложения DuckEats.", 'The file deployment.yaml from the repository: the description of the DuckEats app.'),
  'hpa.yaml': P("Файл hpa.yaml из репозитория: описание автомасштабировщика.", 'The file hpa.yaml from the repository: the description of the autoscaler.'),
  'kustomization.yaml': P("Файл kustomization.yaml: список файлов, которые Flux применяет к кластеру.", 'The file kustomization.yaml: the list of files Flux applies to the cluster.'),
  duckeats: P("Папка duckeats, в которую git склонировал репозиторий.", 'The duckeats folder that git cloned the repository into.'),
  '~': P("Знак ~ означает домашнюю папку.", 'The ~ sign means your home folder.'),
};

const t = (text: string, role: Role, note: Bi, attach = false): Token => ({ text, role, note, ...(attach ? { attach } : {}) });

/** Splits a command line into words, keeping quoted strings whole (quotes included). */
export function words(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let q: string | null = null;
  for (const c of line) {
    if (q) {
      cur += c;
      if (c === q) q = null;
    } else if (c === '"' || c === "'") {
      q = c;
      cur += c;
    } else if (c === ' ') {
      if (cur) out.push(cur);
      cur = '';
    } else cur += c;
  }
  if (cur) out.push(cur);
  return out;
}

const GENERIC = P("Аргумент команды.", 'An argument of the command.');

/** A flag that may carry a value after = or as the next word. */
interface Flag { note: Bi; value?: (v: string) => Bi; takesValue?: boolean }

function flags(list: string[], i: number, table: Record<string, Flag>, out: Token[]): number {
  const w = list[i];
  const eq = w.indexOf('=');
  const name = eq > 0 ? w.slice(0, eq + 1) : w;
  const f = table[name] ?? table[w];
  if (!f) {
    out.push(t(w, w.startsWith('-') ? 'flag' : 'arg', GENERIC));
    return i + 1;
  }
  if (eq > 0) {
    out.push(t(name, 'flag', f.note));
    const v = w.slice(eq + 1);
    out.push(t(v, 'value', f.value ? f.value(v) : GENERIC, true));
    return i + 1;
  }
  out.push(t(w, 'flag', f.note));
  if (f.takesValue && i + 1 < list.length) {
    const v = list[i + 1];
    out.push(t(v, 'value', f.value ? f.value(v) : GENERIC));
    return i + 2;
  }
  return i + 1;
}

const nsValue = (v: string): Bi => (v === 'duckeats'
  ? P("duckeats — пространство имён, в котором работают приложение и база.", 'duckeats is the namespace where the app and the database run.')
  : P(`${v} — пространство имён.`, `${v} is a namespace.`));

const KFLAGS: Record<string, Flag> = {
  '-n': { note: P("Флаг -n (namespace) выбирает пространство имён. Без него kubectl работает в пространстве default.", 'The -n (namespace) flag picks the namespace. Without it kubectl works in the default namespace.'), takesValue: true, value: nsValue },
  '-o': { note: P("Флаг -o (output) выбирает вид вывода.", 'The -o (output) flag picks the output format.'), takesValue: true, value: (v) => (v === 'wide'
    ? P("wide — широкая таблица с дополнительными столбцами: у подов это узел (NODE) и IP-адрес, у узлов — адрес и операционная система.", 'wide means a wide table with extra columns: for pods, the node (NODE) and the IP address; for nodes, the address and the operating system.')
    : v === 'yaml'
      ? P("yaml — весь объект целиком в формате YAML, со всеми полями, которые хранит API-сервер.", 'yaml prints the whole object in YAML, with every field the API server stores.')
      : GENERIC) },
  '-w': { note: P("С флагом -w (watch) команда не завершается, а печатает новую строку при каждом изменении. Ctrl+C останавливает наблюдение.", 'With the -w (watch) flag the command keeps running and prints a new line on every change. Ctrl+C stops watching.') },
  '-f': { note: P("Флаг -f (file) говорит, что описание объекта нужно взять из файла.", 'The -f (file) flag says to take the description of the object from a file.'), takesValue: true, value: (v) => FILES[v] ?? P(`Файл ${v}.`, `The file ${v}.`) },
  '--image=': { note: P("Флаг --image задаёт образ контейнера, то есть упакованную программу, которую запустят поды.", 'The --image flag sets the container image, the packaged program the pods run.'), value: (v) => (v === 'nginx' ? P("nginx — образ веб-сервера nginx.", 'nginx is the image of the nginx web server.') : GENERIC) },
  '--replicas=': { note: P("Флаг --replicas задаёт желаемое число копий, поле replicas объекта Deployment.", 'The --replicas flag sets the desired number of copies, the replicas field of the Deployment.'), value: (v) => P(`${v} — сколько копий должно работать.`, `${v} is how many copies should run.`) },
  '--show-labels': { note: P("Флаг --show-labels добавляет столбец LABELS с метками объекта.", 'The --show-labels flag adds a LABELS column with the object’s labels.') },
  '--sort-by=': { note: P("Флаг --sort-by упорядочивает строки по полю объекта.", 'The --sort-by flag orders the lines by a field of the object.'), value: () => P(".lastTimestamp — по времени последнего повторения события, от старых к новым.", '.lastTimestamp: by the time the event last happened, oldest first.') },
  '-l': { note: P("Флаг -l (label) отбирает объекты по метке.", 'The -l (label) flag picks objects by a label.'), takesValue: true, value: (v) => P(`${v} — объекты с этой меткой.`, `${v}: objects with this label.`) },
  '-it': { note: P("Два флага вместе: -i передаёт в под то, что вы набираете, а -t даёт ему настоящий терминал, поэтому с программой в поде можно работать как с обычной.", 'Two flags together: -i passes what you type to the pod, and -t gives it a real terminal, so you can work with the program in the pod as usual.') },
  '-A': { note: P("Флаг -A показывает объекты во всех пространствах имён сразу.", 'The -A flag shows objects in all namespaces at once.') },
};

function kubectl(w: string[]): Token[] {
  const out: Token[] = [t(w[0], 'program', PROGRAMS[w[0]])];
  let i = 1;
  const verb = w[i];
  if (verb && KUBECTL_VERBS[verb]) {
    out.push(t(verb, 'verb', KUBECTL_VERBS[verb]));
    i++;
  }
  // logs and exec take a pod's name right after the action, with no kind.
  let kindSeen = verb === 'logs' || verb === 'exec';
  let nameSeen = false;
  while (i < w.length) {
    const x = w[i];
    if (x === '--' && verb === 'exec') {
      // Everything after -- is the command to run inside the pod.
      out.push(t(x, 'flag', P("Два дефиса отделяют параметры kubectl от команды, которую нужно выполнить в поде.", 'Two dashes separate kubectl’s options from the command to run in the pod.')));
      const cmd = w.slice(i + 1).join(' ');
      if (cmd) out.push(t(cmd, 'arg', P(`${cmd} — команда, которая выполнится внутри пода.`, `${cmd} is the command that runs inside the pod.`)));
      break;
    }
    if (x.startsWith('-')) {
      i = flags(w, i, KFLAGS, out);
      continue;
    }
    if (!kindSeen && verb !== 'apply') {
      out.push(t(x, 'kind', KINDS[x] ?? GENERIC));
      kindSeen = true;
    } else if (!nameSeen) {
      out.push(t(x, 'name', NAMES[x] ?? P(`${x} — имя объекта.`, `${x} is the name of the object.`)));
      nameSeen = true;
    } else out.push(t(x, 'arg', GENERIC));
    i++;
  }
  return out;
}

const GIT_SUB: Record<string, Bi> = {
  clone: P("Действие clone: скопировать репозиторий с сервера вместе со всей историей в новую папку.", 'The clone action: copy a repository from a server, with all its history, into a new folder.'),
  log: P("Действие log: показать историю изменений, то есть коммиты (записанные в историю наборы изменений), от новых к старым.", 'The log action: show the history of changes, that is, the commits (sets of changes recorded in the history), newest first.'),
  commit: P("Действие commit: записать изменения файлов в историю как один коммит с сообщением.", 'The commit action: record the changes to files in the history as one commit with a message.'),
  push: P("Действие push: отправить новые коммиты на сервер git. Оттуда их заберёт Flux.", 'The push action: send the new commits to the git server. That is where Flux picks them up.'),
  status: P("Действие status: показать, какие файлы изменены и ещё не записаны.", 'The status action: show which files changed and are not recorded yet.'),
  diff: P("Действие diff: показать сами изменения, строку за строкой.", 'The diff action: show the changes themselves, line by line.'),
};
const GIT_FLAGS: Record<string, Flag> = {
  '--oneline': { note: P("Флаг --oneline печатает каждый коммит одной строкой: короткий номер и сообщение.", 'The --oneline flag prints each commit on one line: a short id and the message.') },
  '-am': { note: P("Два флага вместе: -a записывает все изменённые файлы, за которыми git уже следит, а -m задаёт сообщение коммита, которое идёт следом.", 'Two flags together: -a records every changed file git already tracks, and -m sets the commit message that follows.'), takesValue: true, value: () => P("Сообщение коммита в кавычках, в котором коротко сказано, что изменено и зачем.", 'The commit message in quotes: briefly what changed and why.') },
};

function git(w: string[]): Token[] {
  const out: Token[] = [t('git', 'program', PROGRAMS.git)];
  let i = 1;
  if (w[i] && GIT_SUB[w[i]]) out.push(t(w[i], 'verb', GIT_SUB[w[i++]]));
  while (i < w.length) {
    const x = w[i];
    if (x.startsWith('-')) { i = flags(w, i, GIT_FLAGS, out); continue; }
    if (/^https?:/.test(x)) out.push(t(x, 'target', P("Адрес репозитория на git-сервере, который работает в этой вкладке.", 'The address of the repository on the git server that runs in this tab.')));
    else out.push(t(x, 'arg', GENERIC));
    i++;
  }
  return out;
}

const FLUX_FLAGS: Record<string, Flag> = {
  '--url=': { note: P("Флаг --url задаёт адрес репозитория.", 'The --url flag sets the address of the repository.'), value: () => P("Адрес того же репозитория, который вы склонировали.", 'The address of the repository you cloned.') },
  '--branch=': { note: P("Флаг --branch задаёт ветку, за которой следит Flux.", 'The --branch flag sets the branch that Flux follows.'), value: () => P("main — основная ветка.", 'main is the main branch.') },
  '--interval=': { note: P("Флаг --interval задаёт, как часто Flux сверяет кластер с репозиторием.", 'The --interval flag sets how often Flux compares the cluster with the repository.'), value: () => P("30s — каждые 30 секунд.", '30s means every 30 seconds.') },
  '--source=': { note: P("Флаг --source говорит, откуда брать файлы.", 'The --source flag says where to take the files from.'), value: () => P("GitRepository/duckeats — источник, который вы создали предыдущей командой: вид объекта, косая черта и его имя.", 'GitRepository/duckeats is the source you created with the previous command: the kind, a slash and its name.') },
  '--path=': { note: P("Флаг --path задаёт папку внутри репозитория.", 'The --path flag sets the folder inside the repository.'), value: () => P("./ — корень репозитория, где лежит kustomization.yaml.", './ is the root of the repository, where kustomization.yaml is.') },
  '--prune=': { note: P("Флаг --prune говорит, удалять ли из кластера то, что удалили из git.", 'The --prune flag says whether to delete from the cluster what was deleted from git.'), value: () => P("true — да, удалять.", 'true: yes, delete them.') },
  '--with-source': { note: P("С флагом --with-source Flux сначала забирает свежую версию репозитория, а потом применяет её.", 'With the --with-source flag Flux first fetches the latest version of the repository, then applies it.') },
};

function flux(w: string[]): Token[] {
  const out: Token[] = [t('flux', 'program', PROGRAMS.flux)];
  let i = 1;
  const sub = w[i];
  const VERBS: Record<string, Bi> = {
    install: P("Действие install: установить контроллеры Flux в кластер, в пространство имён flux-system.", 'The install action: install the Flux controllers into the cluster, in the flux-system namespace.'),
    create: P("Действие create: создать объект Flux.", 'The create action: make a Flux object.'),
    get: P("Действие get: показать объекты Flux и их состояние.", 'The get action: show Flux objects and their state.'),
    reconcile: P("Действие reconcile: сверить кластер с git сейчас, не дожидаясь следующей сверки по расписанию.", 'The reconcile action: compare the cluster with git now instead of waiting for the next scheduled sync.'),
  };
  if (sub && VERBS[sub]) out.push(t(sub, 'verb', VERBS[w[i++]]));
  const FK: Record<string, Bi> = {
    source: P("source — источник: откуда Flux берёт файлы.", 'source: where Flux takes the files from.'),
    git: P("git — вид источника: репозиторий git (объект GitRepository).", 'git: the kind of source, a git repository (a GitRepository object).'),
    kustomization: P("Вид объекта Kustomization во Flux: что и как часто применять из источника.", 'The Flux Kustomization kind: what to apply from a source and how often.'),
    kustomizations: P("Объекты Kustomization: в столбце READY видно, применил ли Flux репозиторий.", 'Kustomization objects: the READY column shows whether Flux has applied the repository.'),
  };
  while (i < w.length) {
    const x = w[i];
    if (x.startsWith('-')) { i = flags(w, i, FLUX_FLAGS, out); continue; }
    if (FK[x]) out.push(t(x, 'kind', FK[x]));
    else if (x === 'duckeats') out.push(t(x, 'name', P("duckeats — имя объекта Flux, которое вы выбираете сами.", 'duckeats is the name of the Flux object, which you choose.')));
    else out.push(t(x, 'arg', GENERIC));
    i++;
  }
  return out;
}

function psql(w: string[]): Token[] {
  const F: Record<string, Flag> = {
    '-h': { note: P("Флаг -h (host): к какому серверу подключаться.", 'The -h (host) flag: which server to connect to.'), takesValue: true, value: (v) => P(`${v} читается так: сервис ${v.split('.')[0]} в пространстве имён ${v.split('.')[1] ?? 'default'}. Сервис orders-db-rw всегда ведёт к основному экземпляру базы.`, `${v} reads as the ${v.split('.')[0]} Service in the ${v.split('.')[1] ?? 'default'} namespace. orders-db-rw always leads to the primary.`) },
    '-c': { note: P("Флаг -c (command): выполнить один запрос и выйти.", 'The -c (command) flag: run one query and exit.'), takesValue: true, value: () => P("Запрос на языке SQL в кавычках.", 'An SQL query in quotes.') },
  };
  const out: Token[] = [t('psql', 'program', PROGRAMS.psql)];
  for (let i = 1; i < w.length;) i = flags(w, i, F, out);
  return out;
}

function curl(w: string[]): Token[] {
  const F: Record<string, Flag> = {
    '-X': { note: P("Флаг -X: метод HTTP-запроса.", 'The -X flag: the HTTP method.'), takesValue: true, value: () => P("POST — отправить данные, здесь новый заказ.", 'POST sends data, here a new order.') },
    '-d': { note: P("Флаг -d (data): тело запроса.", 'The -d (data) flag: the body of the request.'), takesValue: true, value: () => P("Заказ в формате JSON: какое блюдо заказать.", 'The order in JSON: which dish to order.') },
  };
  const out: Token[] = [t('curl', 'program', PROGRAMS.curl)];
  for (let i = 1; i < w.length;) {
    if (w[i].startsWith('http')) {
      out.push(t(w[i], 'target', P("Адрес: протокол http, имя сервиса duckeats в пространстве имён duckeats (svc означает Service) и путь /orders, по которому приложение принимает и отдаёт заказы.", 'The address: the http protocol, the duckeats Service in the duckeats namespace (svc means Service) and the path /orders, where the app takes and lists orders.')));
      i++;
    } else i = flags(w, i, F, out);
  }
  return out;
}

/** The Russian form of a noun after the number v: 1 запрос, 2 запроса, 5 запросов. */
function ruPlural(v: string, one: string, few: string, many: string): string {
  const n = Math.abs(Number(v)) % 100;
  const d = n % 10;
  if (n >= 11 && n <= 14) return many;
  if (d === 1) return one;
  if (d >= 2 && d <= 4) return few;
  return many;
}

function hey(w: string[]): Token[] {
  const F: Record<string, Flag> = {
    '-z': { note: P("Флаг -z: сколько времени создавать нагрузку.", 'The -z flag: how long to send load.'), takesValue: true, value: (v) => P(`${v}: ${v.replace('m', '')} мин.`, `${v}: ${v.replace('m', '')} minutes.`) },
    '-q': { note: P("Флаг -q: сколько запросов в секунду отправляет каждый поток.", 'The -q flag: requests per second for each worker.'), takesValue: true, value: (v) => P(`${v} ${ruPlural(v, 'запрос', 'запроса', 'запросов')} в секунду на поток.`, `${v} ${v === '1' ? 'request' : 'requests'} per second per worker.`) },
    '-c': { note: P("Флаг -c: сколько потоков отправляют запросы одновременно.", 'The -c flag: how many workers send requests at once.'), takesValue: true, value: (v) => P(`${v} ${ruPlural(v, 'поток', 'потока', 'потоков')}.`, `${v} ${v === '1' ? 'worker' : 'workers'}.`) },
    '-m': { note: P("Флаг -m: метод HTTP-запроса.", 'The -m flag: the HTTP method.'), takesValue: true, value: () => P("POST — каждый запрос оформляет заказ.", 'POST: every request places an order.') },
  };
  const out: Token[] = [t('hey', 'program', PROGRAMS.hey)];
  for (let i = 1; i < w.length;) {
    if (w[i].startsWith('http')) {
      out.push(t(w[i], 'target', P("Адрес приложения: сервис duckeats в пространстве имён duckeats, путь /orders.", 'The app’s address: the duckeats Service in the duckeats namespace, path /orders.')));
      i++;
    } else i = flags(w, i, F, out);
  }
  return out;
}

function sed(w: string[]): Token[] {
  const out: Token[] = [t('sed', 'program', PROGRAMS.sed)];
  for (let i = 1; i < w.length; i++) {
    const x = w[i];
    if (x === '-i') out.push(t(x, 'flag', P("Флаг -i (in place): записать результат в тот же файл, а не печатать его.", 'The -i (in place) flag: write the result back to the file instead of printing it.')));
    else if (/^'s\//.test(x)) {
      const [, from, to] = x.slice(1, -1).split('/');
      const anchor = from.startsWith('^');
      const what = anchor ? from.slice(1) : from;
      const note = to
        ? P(`Образец замены s/старое/новое/: заменить «${from}» на «${to}».`, `The substitution s/old/new/: replace “${from}” with “${to}”.`)
        : anchor
          ? P(`Образец замены s/старое/новое/ с пустой второй частью: удалить «${what}». Знак ^ означает начало строки, поэтому удаляется только «${what}» в начале каждой строки.`, `The substitution s/old/new/ with an empty second part: delete “${what}”. The ^ sign means the start of a line, so only “${what}” at the start of each line is deleted.`)
          : P(`Образец замены s/старое/новое/ с пустой второй частью: удалить «${from}».`, `The substitution s/old/new/ with an empty second part: delete “${from}”.`);
      out.push(t(x, 'arg', note));
    } else out.push(t(x, 'target', FILES[x] ?? P(`Файл ${x}, в котором меняется текст.`, `The file ${x}, where the text changes.`)));
  }
  return out;
}

/** The parts of a command with what each means, or null when the program is unknown. */
export function explain(line: string): Token[] | null {
  const w = words(line.trim());
  if (!w.length) return null;
  const p = w[0];
  switch (p) {
    case 'kubectl':
    case 'k': return kubectl(w);
    case 'git': return git(w);
    case 'flux': return flux(w);
    case 'psql': return psql(w);
    case 'curl': return curl(w);
    case 'hey': return hey(w);
    case 'sed': return sed(w);
    case 'mc': return [t('mc', 'program', PROGRAMS.mc), ...w.slice(1).map((x) => (x === 'ls'
      ? t(x, 'verb', P("Действие ls: показать файлы.", 'The ls action: list files.'))
      : x === '-r' ? t(x, 'flag', P("Флаг -r (recursive): показать и файлы во вложенных папках.", 'The -r (recursive) flag: include files in nested folders.'))
        : t(x, 'target', P("minio/backups: сервер minio и бакет backups, в который база отправляет резервные копии.", 'minio/backups: the minio server and the backups bucket where the database sends its backups.'))))];
    case 'node': return [t('node', 'program', PROGRAMS.node), ...w.slice(1).map((x) => (x === 'off'
      ? t(x, 'verb', P("off — выключить узел: его kubelet перестаёт сообщать о себе, а его поды перестают отвечать.", 'off powers the node off: its kubelet stops reporting in and its pods stop answering.'))
      : x === 'on' ? t(x, 'verb', P("on — включить узел обратно.", 'on powers the node back on.'))
        : t(x, 'name', NAMES[x] ?? GENERIC)))];
    case 'load': return [t('load', 'program', PROGRAMS.load), ...w.slice(1).map((x) => (x === 'stop'
      ? t(x, 'verb', P("stop — остановить нагрузку.", 'stop ends the load.'))
      : x === 'status' ? t(x, 'verb', P("status — показать, сколько запросов прошло и сколько завершилось ошибкой.", 'status shows how many requests succeeded and how many failed.'))
        : t(x, 'arg', GENERIC)))];
    case 'cat':
    case 'cd':
    case 'edit': return [t(p, 'program', PROGRAMS[p]), ...w.slice(1).map((x) => t(x, 'target', FILES[x] ?? P(`${x} — файл или папка.`, `${x} is a file or folder.`)))];
    default:
      if (PROGRAMS[p]) return [t(p, 'program', PROGRAMS[p]), ...w.slice(1).map((x) => t(x, 'arg', GENERIC))];
      return null;
  }
}

/** True when every part of the command has its own explanation (none fell back to the generic note). */
export const fullyExplained = (line: string): boolean => !!explain(line)?.every((tk) => tk.note !== GENERIC);
