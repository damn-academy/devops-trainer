// What every line of the YAML files of the workshop means. A tiny parser
// turns each line into a key path ("spec.template.spec.containers[].image")
// within the kind of the current document, and the notes below explain the
// line by that path: first the file's own note, then one for the kind, then a
// shared one. tests/cloudlab-annotations.test.ts checks that every non-blank
// line of every file has a note in both languages.

import { bi, type Bi } from '../../core/i18n';
import type { ManifestFile } from '../workshop/manifest';
import { APP_YAML, BACKUP_NOW_YAML, BACKUP_YAML, DB_YAML, HELLO_YAML, RESTORE_YAML } from './commands';
import { DUCKEATS_FILES } from './gitops/seed';

export interface YamlLine {
  /** 'blank', 'comment', 'separator' or the key path, prefixed with the document's kind: "Cluster:spec.instances". */
  path: string;
  kind: string;
  value: string;
  text: string;
}

/** Key paths of the lines of a YAML file (block style, as the workshop's files are written). */
export function yamlLines(text: string): YamlLine[] {
  const lines = text.replace(/\n$/, '').split('\n');
  // The kind of each document is known before its keys are explained.
  const kinds: string[] = [];
  let doc = 0;
  for (const l of lines) {
    if (l.trim() === '---') doc++;
    const m = /^kind:\s*(\S+)/.exec(l);
    if (m) kinds[doc] = m[1];
  }
  doc = 0;
  let stack: { indent: number; key: string }[] = [];
  return lines.map((text) => {
    const kind = kinds[doc] ?? '';
    const trimmed = text.trim();
    if (!trimmed) return { path: 'blank', kind, value: '', text };
    if (trimmed.startsWith('#')) return { path: 'comment', kind, value: trimmed, text };
    if (trimmed === '---') {
      doc++;
      stack = [];
      return { path: 'separator', kind: kinds[doc] ?? '', value: '', text };
    }
    let indent = text.length - text.trimStart().length;
    let rest = trimmed;
    if (rest.startsWith('- ')) {
      // A list may sit at the same indent as its key ("externalClusters:\n- name: …"),
      // so a key at this indent stays the parent; an earlier item does not.
      stack = stack.filter((s) => s.indent < indent || (s.indent === indent && s.key !== '[]'));
      stack.push({ indent, key: '[]' });
      rest = rest.slice(2);
      indent += 2;
    } else stack = stack.filter((s) => s.indent < indent);
    const kv = /^([A-Za-z0-9_.\-/]+):(?:\s+(.*))?$/.exec(rest);
    const prefix = stack.map((s) => s.key).join('.').replace(/\.\[\]/g, '[]');
    if (!kv) return { path: `${kind}:${prefix}`, kind, value: rest, text };
    const [, key, value = ''] = kv;
    const path = (prefix ? `${prefix}.${key}` : key).replace(/\.\[\]/g, '[]');
    if (!value) stack.push({ indent, key });
    return { path: `${kind}:${path}`, kind, value: value.replace(/^"|"$/g, ''), text };
  });
}

const B = (ru: string, en: string): Bi => bi(ru, en);

/** Notes that hold in any file, by the path without the kind. */
const SHARED: Record<string, Bi> = {
  comment: B("Строка со знаком # в начале — комментарий для людей. Kubernetes пропускает такие строки, а автор файла объясняет в них, что файл делает.", 'A line that starts with # is a comment for people. Kubernetes skips it; the author uses it to say what the file does.'),
  separator: B("Три дефиса разделяют два объекта в одном файле. kubectl apply отправит API-серверу оба объекта, сначала верхний, потом нижний.", 'Three dashes separate two objects in one file. kubectl apply sends both to the API server, the upper one first.'),
  kind: B("kind называет вид объекта, то есть что это за вещь. По виду API-сервер понимает, какие поля допустимы, а нужный контроллер — что объект адресован ему.", 'kind names the kind of object, what sort of thing it is. The API server uses it to know which fields are allowed, and the right controller knows the object is for it.'),
  metadata: B("Раздел metadata: сведения об объекте, а не о том, что он должен делать. Здесь стоят имя, пространство имён и метки.", 'The metadata section: facts about the object rather than what it should do. The name, the namespace and the labels go here.'),
  'metadata.name': B("Имя объекта. Внутри пространства имён у объектов одного вида имена не повторяются, и по имени вы обращаетесь к объекту в командах kubectl.", 'The name of the object. Inside a namespace, objects of one kind have unique names, and kubectl commands refer to the object by it.'),
  'metadata.namespace': B("Пространство имён, в котором будет лежать объект. Пространство имён должно существовать заранее, иначе API-сервер откажется создавать объект.", 'The namespace the object goes into. The namespace must exist already, or the API server refuses the object.'),
  'metadata.labels': B("Раздел labels, метки: пары «ключ: значение», которые вы ставите на объект, чтобы потом находить группы объектов.", 'The labels section: key-value pairs you put on an object so that groups of objects can be found later.'),
  'metadata.labels.app': B("Метка app со значением duckeats. По ней удобно найти все объекты приложения.", 'The label app with the value duckeats. It makes all of the app’s objects easy to find.'),
  spec: B("Раздел spec, желаемое состояние: что вы просите у Kubernetes. Контроллер читает этот раздел и добивается, чтобы настоящее состояние ему соответствовало.", 'The spec section, the desired state: what you ask Kubernetes for. A controller reads it and makes the current state match.'),
};

const API_VERSION: Record<string, Bi> = {
  'apps/v1': B("apiVersion называет группу API и её версию. Deployment входит в группу apps версии v1, поэтому здесь написано apps/v1.", 'apiVersion names the API group and its version. Deployment belongs to the group apps, version v1, hence apps/v1.'),
  v1: B("apiVersion называет группу API и её версию. Namespace, Service и Secret входят в основную группу, у которой нет имени, поэтому здесь написана только версия v1.", 'apiVersion names the API group and its version. Namespace, Service and Secret are in the core group, which has no name, so only the version v1 is written.'),
  'postgresql.cnpg.io/v1': B("apiVersion называет группу API и её версию. Группу postgresql.cnpg.io добавил в API оператор CloudNativePG при установке, и обычный Kubernetes её не знает.", 'apiVersion names the API group and its version. The CloudNativePG operator added the group postgresql.cnpg.io to the API when it was installed; plain Kubernetes does not know it.'),
  'autoscaling/v2': B("apiVersion называет группу API и её версию. HorizontalPodAutoscaler входит в группу autoscaling версии v2.", 'apiVersion names the API group and its version. HorizontalPodAutoscaler is in the group autoscaling, version v2.'),
  'kustomize.config.k8s.io/v1beta1': B("apiVersion этого файла относится не к API кластера, а к Kustomize, программе, которая собирает несколько файлов в один набор. Flux понимает этот формат.", 'This apiVersion is not part of the cluster’s API but of Kustomize, a tool that assembles several files into one set. Flux understands this format.'),
};

const KIND: Record<string, Bi> = {
  Deployment: B("Вид объекта Deployment: описание программы и числа её копий. Контроллер Deployment создаёт по нему ReplicaSet, а ReplicaSet создаёт поды.", 'The Deployment kind: a program and the number of its copies. The Deployment controller creates a ReplicaSet from it, and the ReplicaSet creates the pods.'),
  Cluster: B("Вид объекта Cluster, пользовательский ресурс (custom resource): его добавил в API оператор CloudNativePG. Встроенные контроллеры Kubernetes такие объекты не трогают, их обрабатывает только оператор.", 'The Cluster kind, a custom resource that the CloudNativePG operator added to the API. The built-in controllers of Kubernetes ignore it; only the operator acts on it.'),
  Secret: B("Вид объекта Secret: учётные данные, которые программы читают при запуске. Здесь это ключи доступа к хранилищу резервных копий.", 'The Secret kind: credentials that programs read when they start. Here they are the keys to the backup storage.'),
  Backup: B("Вид объекта Backup, ещё один пользовательский ресурс CloudNativePG. Создать такой объект — значит попросить оператор снять резервную копию.", 'The Backup kind, another custom resource of CloudNativePG. Creating one asks the operator to take a backup.'),
  Namespace: B("Вид объекта Namespace, пространство имён: отдельная область кластера.", 'The Namespace kind: a separate area of the cluster.'),
  Service: B("Вид объекта Service: постоянное имя и адрес для группы подов. Поды появляются и исчезают, а адрес сервиса остаётся прежним.", 'The Service kind: a stable name and address for a group of pods. Pods come and go, but the Service’s address stays.'),
  HorizontalPodAutoscaler: B("Вид объекта HorizontalPodAutoscaler, автомасштабировщик: он меняет число реплик другого объекта по метрикам.", 'The HorizontalPodAutoscaler kind: it changes the number of replicas of another object from metrics.'),
  Kustomization: B("Вид Kustomization: список файлов, которые нужно применить вместе.", 'The Kustomization kind: a list of files to apply together.'),
};

/** Notes by kind and path. */
const BY_KIND: Record<string, Bi> = {
  // A Deployment (hello.yaml and the repository's deployment.yaml).
  'Deployment:spec.replicas': B("Желаемое число копий программы, то есть подов. ReplicaSet создаёт или удаляет поды, пока их не станет столько, сколько написано здесь.", 'The desired number of copies of the program, the pods. The ReplicaSet creates or deletes pods until there are this many.'),
  'Deployment:spec.selector': B("Раздел selector говорит, какие поды принадлежат этому Deployment. Kubernetes считает поды по меткам, а не по именам.", 'The selector section says which pods belong to this Deployment. Kubernetes counts pods by their labels, not by their names.'),
  'Deployment:spec.selector.matchLabels': B("matchLabels: под принадлежит Deployment, если у него есть все метки, перечисленные ниже.", 'matchLabels: a pod belongs to the Deployment if it has every label listed below.'),
  'Deployment:spec.template': B("Раздел template — шаблон пода. По нему ReplicaSet создаёт каждую новую копию.", 'The template section is the pod template. The ReplicaSet creates every new copy from it.'),
  'Deployment:spec.template.metadata': B("Сведения, которые получит каждый под, созданный по шаблону.", 'The metadata every pod made from the template gets.'),
  'Deployment:spec.template.metadata.labels': B("Метки, которые получит каждый под. Они должны совпадать с selector выше, иначе Deployment не узнает свои поды, и API-сервер такой объект не примет.", 'The labels every pod gets. They must match the selector above, or the Deployment would not recognise its pods, and the API server rejects such an object.'),
  'Deployment:spec.template.spec': B("Описание самого пода: какие контейнеры в нём запустить и как.", 'The pod itself: which containers to run in it and how.'),
  'Deployment:spec.template.spec.containers': B("Список контейнеров пода. Контейнер — это запущенная программа из образа. Здесь контейнер один.", 'The pod’s list of containers. A container is a program running from an image. There is one here.'),
  'Deployment:spec.template.spec.containers[].name': B("Имя контейнера внутри пода. Оно нужно, когда в поде несколько контейнеров или когда вы смотрите журнал одного из них.", 'The container’s name inside the pod. You need it when a pod has several containers or to read the log of one.'),
  'Deployment:spec.template.spec.containers[].image': B("Образ контейнера: упакованная программа, которую узел скачивает из реестра образов и запускает.", 'The container image: the packaged program the node downloads from an image registry and runs.'),
  'Deployment:spec.template.spec.containers[].ports': B("Порты, на которых программа в контейнере принимает соединения.", 'The ports where the program in the container accepts connections.'),
  'Deployment:spec.template.spec.containers[].ports[].name': B("Имя порта, http. На это имя ссылаются Service и проверка готовности, поэтому номер порта можно поменять в одном месте.", 'The port’s name, http. The Service and the readiness check refer to it, so the number can change in one place.'),
  'Deployment:spec.template.spec.containers[].ports[].containerPort': B("Номер порта, 8080, на котором приложение слушает внутри контейнера.", 'The port number, 8080, the app listens on inside the container.'),
  'Deployment:spec.template.spec.containers[].env': B("Переменные окружения, которые получит программа при запуске.", 'Environment variables the program gets when it starts.'),
  'Deployment:spec.template.spec.containers[].env[].name': B("Имя переменной, DATABASE_URL. Приложение берёт из неё адрес базы и пароль.", 'The variable’s name, DATABASE_URL. The app reads the database address and password from it.'),
  'Deployment:spec.template.spec.containers[].env[].valueFrom': B("Значение переменной не написано в файле, а берётся из другого объекта.", 'The value is not written in the file but taken from another object.'),
  'Deployment:spec.template.spec.containers[].env[].valueFrom.secretKeyRef': B("Значение берётся из объекта Secret. Так пароль не попадает в git.", 'The value comes from a Secret. That way the password never goes into git.'),
  'Deployment:spec.template.spec.containers[].env[].valueFrom.secretKeyRef.name': B("Имя объекта Secret, orders-db-app. Его создал оператор CloudNativePG в части 2.", 'The Secret’s name, orders-db-app. The CloudNativePG operator created it in part 2.'),
  'Deployment:spec.template.spec.containers[].env[].valueFrom.secretKeyRef.key': B("Ключ внутри объекта Secret, uri: полный адрес подключения к базе с паролем.", 'The key inside the Secret, uri: the full database connection address with the password.'),
  'Deployment:spec.template.spec.containers[].resources': B("Раздел resources: сколько процессора и памяти нужно программе.", 'The resources section: how much CPU and memory the program needs.'),
  'Deployment:spec.template.spec.containers[].resources.requests': B("Запросы (requests): сколько ресурсов скедулер резервирует для пода на узле. Если ни на одном узле не осталось столько свободного, под остаётся в состоянии Pending.", 'Requests: how much the scheduler reserves for the pod on a node. If no node has that much left, the pod stays Pending.'),
  'Deployment:spec.template.spec.containers[].resources.requests.cpu': B("300m — 300 тысячных долей процессора, то есть 0,3 процессора. От этого числа HPA считает процент загрузки, а на узел с двумя процессорами помещается не больше шести таких подов.", '300m is 300 thousandths of a CPU, 0.3 CPU. The HPA counts utilisation as a percentage of this number, and a node with two CPUs fits at most six such pods.'),
  'Deployment:spec.template.spec.containers[].resources.requests.memory': B("64Mi — 64 мебибайта памяти, которые скедулер резервирует для пода.", '64Mi is 64 mebibytes of memory the scheduler reserves for the pod.'),
  'Deployment:spec.template.spec.containers[].resources.limits': B("Пределы (limits): больше этого программа получить не может.", 'Limits: the program cannot get more than this.'),
  'Deployment:spec.template.spec.containers[].resources.limits.cpu': B("600m: процессорного времени больше 0,6 процессора программа не получит, даже если узел свободен.", '600m: the program gets no more than 0.6 CPU, even on an idle node.'),
  'Deployment:spec.template.spec.containers[].resources.limits.memory': B("128Mi: если программа займёт больше памяти, ядро завершит её, и Kubernetes перезапустит контейнер.", '128Mi: if the program uses more memory, the kernel stops it and Kubernetes restarts the container.'),
  'Deployment:spec.template.spec.containers[].readinessProbe': B("Проверка готовности (readiness probe): Kubernetes регулярно спрашивает программу, готова ли она принимать запросы. Пока ответа нет, Service не направляет к поду запросы.", 'The readiness probe: Kubernetes regularly asks the program whether it is ready for requests. Until it answers, the Service sends the pod no traffic.'),
  'Deployment:spec.template.spec.containers[].readinessProbe.httpGet': B("Проверка выполняется HTTP-запросом GET.", 'The check is an HTTP GET request.'),
  'Deployment:spec.template.spec.containers[].readinessProbe.httpGet.path': B("Путь /healthz, по которому приложение отвечает, что оно в порядке.", 'The path /healthz, where the app reports that it is healthy.'),
  'Deployment:spec.template.spec.containers[].readinessProbe.httpGet.port': B("Порт проверки, указанный по имени http, то есть 8080.", 'The port of the check, given by its name http, which is 8080.'),
  'Deployment:spec.template.spec.containers[].readinessProbe.periodSeconds': B("Kubernetes проверяет программу каждые 5 секунд.", 'Kubernetes checks the program every 5 seconds.'),
  'Deployment:spec.template.spec.containers[].readinessProbe.failureThreshold': B("После трёх неудачных проверок подряд под считается неготовым, и Service перестаёт направлять к нему запросы.", 'After three failed checks in a row the pod counts as not ready, and the Service stops sending it traffic.'),
  'Deployment:spec.template.spec.containers[].livenessProbe': B("Проверка живости (liveness probe): если программа перестала отвечать, например зависла, kubelet перезапускает контейнер. Проверка готовности решает, получать ли поду запросы, а проверка живости — перезапускать ли программу.", 'The liveness probe: if the program stops answering, say it hangs, the kubelet restarts the container. Readiness decides whether to send requests; liveness decides whether to restart the program.'),
  'Deployment:spec.template.spec.containers[].livenessProbe.httpGet': B("Проверка живости тоже выполняется запросом GET.", 'The liveness check is a GET request too.'),
  'Deployment:spec.template.spec.containers[].livenessProbe.httpGet.path': B("Проверка живости обращается к тому же пути /healthz.", 'The liveness check uses the same path, /healthz.'),
  'Deployment:spec.template.spec.containers[].livenessProbe.httpGet.port': B("Проверка живости обращается к тому же порту http.", 'The liveness check uses the same port, http.'),
  'Deployment:spec.template.spec.containers[].livenessProbe.periodSeconds': B("Проверку живости kubelet выполняет раз в 10 секунд.", 'The kubelet runs the liveness check every 10 seconds.'),
  'Deployment:spec.template.spec.containers[].livenessProbe.failureThreshold': B("Перезапускать после шести неудачных проверок подряд, то есть после минуты молчания программы. Порог выше, чем у проверки готовности, чтобы не перезапускать программу, которая занята долгим запросом.", 'Restart after six failed checks in a row, a minute of silence. The threshold is higher than for readiness so that a program busy with a long request is not restarted.'),
  'Deployment:spec.template.spec.topologySpreadConstraints': B("Правило размещения: раскладывать копии приложения по разным узлам, чтобы отказ одного узла не остановил всё приложение.", 'A placement rule: spread the app’s copies over different nodes, so that losing one node does not stop the whole app.'),
  'Deployment:spec.template.spec.topologySpreadConstraints[].maxSkew': B("maxSkew: 1 — на любом узле может быть не больше чем на одну копию больше, чем на другом.", 'maxSkew: 1 means no node may have more than one copy more than another.'),
  'Deployment:spec.template.spec.topologySpreadConstraints[].topologyKey': B("Что считать отдельным местом: kubernetes.io/hostname означает «отдельный узел».", 'What counts as a separate place: kubernetes.io/hostname means a separate node.'),
  'Deployment:spec.template.spec.topologySpreadConstraints[].whenUnsatisfiable': B("ScheduleAnyway: если разложить поровну нельзя, скедулер всё равно поставит под, а не оставит его ждать.", 'ScheduleAnyway: if an even spread is impossible, the scheduler still places the pod rather than leaving it waiting.'),
  'Deployment:spec.template.spec.topologySpreadConstraints[].labelSelector': B("Какие поды раскладывать по узлам: отобранные по меткам ниже.", 'Which pods to spread: the ones picked by the labels below.'),
  'Deployment:spec.template.spec.topologySpreadConstraints[].labelSelector.matchLabels': B("Отбирать поды по меткам, перечисленным ниже.", 'Pick pods by the labels listed below.'),
  'Deployment:spec.template.spec.topologySpreadConstraints[].labelSelector.matchLabels.app': B("Поды с меткой app: duckeats, то есть копии этого приложения.", 'Pods with the label app: duckeats, the copies of this app.'),

  // The CloudNativePG Cluster (db.yaml, backup.yaml, restore.yaml).
  'Cluster:metadata.name': B("Имя кластера базы, orders-db. Из него оператор строит имена подов (orders-db-1, orders-db-2 и orders-db-3), сервисов (orders-db-rw и orders-db-ro) и объекта Secret orders-db-app.", 'The database cluster’s name, orders-db. The operator builds the names of the pods (orders-db-1 to -3), the Services (orders-db-rw and orders-db-ro) and the orders-db-app Secret from it.'),
  'Cluster:metadata.namespace': B("Пространство имён duckeats. Его нужно создать раньше, чем применять этот файл.", 'The duckeats namespace. It must be created before you apply this file.'),
  'Cluster:spec.instances': B("Сколько экземпляров PostgreSQL запустить: три. Первый станет основным и будет принимать запись, два других станут репликами и будут копировать его данные.", 'How many PostgreSQL instances to run: three. The first becomes the primary and takes writes; the other two become replicas and copy its data.'),
  'Cluster:spec.storage': B("Раздел storage: диск для данных каждого экземпляра.", 'The storage section: the disk for each instance’s data.'),
  'Cluster:spec.storage.size': B("1Gi — один гибибайт на экземпляр. Оператор попросит у Kubernetes такой том, то есть отдельный диск, для каждого из трёх экземпляров.", '1Gi is one gibibyte per instance. The operator asks Kubernetes for such a volume, a separate disk, for each of the three.'),
  'Cluster:spec.backup': B("Раздел backup: куда и как оператор отправляет резервные копии этой базы.", 'The backup section: where and how the operator sends this database’s backups.'),
  'Cluster:spec.backup.barmanObjectStore': B("barmanObjectStore — настройка, по которой оператор отправляет резервные копии в объектное хранилище, совместимое с Amazon S3. Barman — программа, которой CloudNativePG снимает копии. В новых версиях CloudNativePG вместо этой настройки рекомендуют плагин Barman Cloud, а здесь она оставлена ради простоты.", 'barmanObjectStore: the setting by which the operator sends backups to object storage compatible with Amazon S3. Barman is the program CloudNativePG takes backups with. Recent CloudNativePG versions recommend the Barman Cloud plugin instead; the lab keeps this setting for simplicity.'),
  'Cluster:spec.backup.barmanObjectStore.destinationPath': B("Куда складывать копии: бакет backups. Бакет — это папка верхнего уровня в объектном хранилище.", 'Where to put the backups: the backups bucket. A bucket is a top-level folder in object storage.'),
  'Cluster:spec.backup.barmanObjectStore.endpointURL': B("Адрес хранилища: сервис minio в пространстве имён backup, порт 9000. Хранилище стоит вне пространства duckeats, поэтому переживёт его удаление.", 'The storage’s address: the minio Service in the backup namespace, port 9000. It lives outside duckeats, so it survives when duckeats is deleted.'),
  'Cluster:spec.backup.barmanObjectStore.s3Credentials': B("Где взять ключи доступа к хранилищу.", 'Where to find the keys to the storage.'),
  'Cluster:spec.backup.barmanObjectStore.s3Credentials.accessKeyId': B("Идентификатор ключа берётся из объекта Secret.", 'The key id comes from a Secret.'),
  'Cluster:spec.backup.barmanObjectStore.s3Credentials.accessKeyId.name': B("Имя объекта Secret, backup-creds. Он описан внизу этого же файла.", 'The Secret’s name, backup-creds. It is described at the bottom of this file.'),
  'Cluster:spec.backup.barmanObjectStore.s3Credentials.accessKeyId.key': B("Ключ внутри объекта Secret, в котором лежит идентификатор.", 'The key inside the Secret that holds the id.'),
  'Cluster:spec.backup.barmanObjectStore.s3Credentials.secretAccessKey': B("Секретная часть ключа тоже берётся из объекта Secret.", 'The secret part of the key also comes from the Secret.'),
  'Cluster:spec.backup.barmanObjectStore.s3Credentials.secretAccessKey.name': B("Тот же объект Secret, backup-creds.", 'The same Secret, backup-creds.'),
  'Cluster:spec.backup.barmanObjectStore.s3Credentials.secretAccessKey.key': B("Ключ внутри объекта Secret, в котором лежит секретная часть.", 'The key inside the Secret that holds the secret part.'),
  'Cluster:spec.bootstrap': B("Раздел bootstrap: с чего начинается новый кластер базы. Без него оператор создаёт пустую базу.", 'The bootstrap section: how a new database cluster starts. Without it the operator creates an empty database.'),
  'Cluster:spec.bootstrap.recovery': B("recovery — начать не с пустой базы, а восстановить её из резервной копии.", 'recovery: start not from an empty database but from a backup.'),
  'Cluster:spec.bootstrap.recovery.source': B("Из какой копии восстанавливать: имя источника из списка externalClusters ниже.", 'Which backup to restore: the name of a source in externalClusters below.'),
  'Cluster:spec.bootstrap.recovery.recoveryTarget': B("До какого места восстанавливать. Без этого раздела оператор восстановит всё, что есть в архиве.", 'How far to restore. Without this section the operator restores everything in the archive.'),
  'Cluster:spec.bootstrap.recovery.recoveryTarget.targetTime': B("Момент времени по UTC, до которого оператор проиграет журнал изменений базы. Команда nuke записала сюда момент за пять секунд до удаления, поэтому база вернётся в то состояние, в котором была перед удалением.", 'The moment, in UTC, up to which the operator replays the database’s change log. nuke wrote the moment five seconds before the deletion here, so the database returns to how it was just before.'),
  'Cluster:spec.externalClusters': B("Список внешних источников: баз, которые не работают в этом кластере, но из копий которых можно восстановиться.", 'A list of outside sources: databases not running here whose backups you can restore from.'),
  'Cluster:spec.externalClusters[].name': B("Имя источника, на которое ссылается recovery.source выше.", 'The source’s name, which recovery.source above refers to.'),
  'Cluster:spec.externalClusters[].barmanObjectStore': B("Копии этого источника лежат в объектном хранилище, в том же месте, куда их отправлял backup.yaml.", 'This source’s backups are in object storage, where backup.yaml sent them.'),
  'Cluster:spec.externalClusters[].barmanObjectStore.serverName': B("Под каким именем копии лежат в бакете: под именем прежнего кластера, orders-db.", 'The name the backups are filed under in the bucket: the old cluster’s name, orders-db.'),
  'Cluster:spec.externalClusters[].barmanObjectStore.destinationPath': B("Бакет, в котором лежат копии.", 'The bucket that holds the backups.'),
  'Cluster:spec.externalClusters[].barmanObjectStore.endpointURL': B("Адрес хранилища MinIO в пространстве имён backup.", 'The address of MinIO in the backup namespace.'),
  'Cluster:spec.externalClusters[].barmanObjectStore.s3Credentials': B("Ключи доступа к хранилищу, как в backup.yaml.", 'The keys to the storage, as in backup.yaml.'),
  'Cluster:spec.externalClusters[].barmanObjectStore.s3Credentials.accessKeyId': B("Идентификатор ключа берётся из объекта Secret.", 'The key id comes from a Secret.'),
  'Cluster:spec.externalClusters[].barmanObjectStore.s3Credentials.accessKeyId.name': B("Объект Secret backup-creds, описанный внизу файла. Прежний объект удалила команда nuke вместе с пространством имён, поэтому файл создаёт его заново.", 'The backup-creds Secret, described at the bottom. nuke deleted the old one with the namespace, so this file creates it again.'),
  'Cluster:spec.externalClusters[].barmanObjectStore.s3Credentials.accessKeyId.key': B("Ключ внутри объекта Secret с идентификатором.", 'The key inside the Secret that holds the id.'),
  'Cluster:spec.externalClusters[].barmanObjectStore.s3Credentials.secretAccessKey': B("Секретная часть ключа из того же объекта Secret.", 'The secret part of the key, from the same Secret.'),
  'Cluster:spec.externalClusters[].barmanObjectStore.s3Credentials.secretAccessKey.name': B("Тот же объект Secret, backup-creds.", 'The same Secret, backup-creds.'),
  'Cluster:spec.externalClusters[].barmanObjectStore.s3Credentials.secretAccessKey.key': B("Ключ внутри объекта Secret с секретной частью.", 'The key inside the Secret that holds the secret part.'),

  // The Secret with the storage keys.
  'Secret:metadata.name': B("Имя объекта Secret, backup-creds. На это имя ссылается кластер базы выше.", 'The Secret’s name, backup-creds. The database cluster above refers to it.'),
  'Secret:stringData': B("stringData — содержимое объекта Secret обычным текстом. API-сервер сам закодирует его при сохранении.", 'stringData: the Secret’s content as plain text. The API server encodes it when it stores it.'),
  'Secret:stringData.ACCESS_KEY_ID': B("Идентификатор ключа доступа к хранилищу MinIO этой лаборатории.", 'The access key id of this lab’s MinIO storage.'),
  'Secret:stringData.ACCESS_SECRET_KEY': B("Секретная часть ключа. В настоящем кластере её не пишут в файл, который хранится в git, а кладут в хранилище секретов.", 'The secret part of the key. In a real cluster it never goes into a file kept in git; it goes into a secret store.'),

  // The Backup.
  'Backup:metadata.name': B("Имя резервной копии, orders-db-base.", 'The backup’s name, orders-db-base.'),
  'Backup:spec.cluster': B("Какой кластер базы копировать.", 'Which database cluster to back up.'),
  'Backup:spec.cluster.name': B("Кластер orders-db. Оператор снимет с него базовую копию, то есть полную копию всех данных.", 'The cluster orders-db. The operator takes a base backup of it, a full copy of all its data.'),

  // The repository's Namespace and Service.
  'Namespace:metadata.name': B("Имя пространства имён, duckeats. Flux создаёт его первым, потому что остальные объекты лежат внутри.", 'The namespace’s name, duckeats. Flux creates it first, because the other objects go inside it.'),
  'Service:spec.selector': B("Раздел selector: к каким подам направлять запросы. Service отбирает поды по меткам.", 'The selector section: which pods get the traffic. A Service picks pods by labels.'),
  'Service:spec.selector.app': B("Поды с меткой app: duckeats, то есть копии приложения. Новые копии, которые создаст HPA, тоже получат эту метку и начнут получать запросы, как только станут готовы.", 'Pods with the label app: duckeats, the app’s copies. New copies the HPA creates get the label too and start getting traffic as soon as they are ready.'),
  'Service:spec.ports': B("Порты, которые открывает сервис.", 'The ports the Service opens.'),
  'Service:spec.ports[].name': B("Имя порта, http.", 'The port’s name, http.'),
  'Service:spec.ports[].port': B("Порт 80, на который приходят запросы к адресу duckeats.duckeats.svc.", 'Port 80, where requests to duckeats.duckeats.svc arrive.'),
  'Service:spec.ports[].targetPort': B("Куда сервис передаёт запрос: на порт пода с именем http, то есть 8080.", 'Where the Service forwards the request: the pod’s port named http, which is 8080.'),

  // The HPA.
  'HorizontalPodAutoscaler:spec.scaleTargetRef': B("Какой объект масштабировать.", 'Which object to scale.'),
  'HorizontalPodAutoscaler:spec.scaleTargetRef.apiVersion': B("Группа и версия API этого объекта, apps/v1.", 'The object’s API group and version, apps/v1.'),
  'HorizontalPodAutoscaler:spec.scaleTargetRef.kind': B("Его вид, Deployment.", 'Its kind, Deployment.'),
  'HorizontalPodAutoscaler:spec.scaleTargetRef.name': B("Его имя, duckeats. HPA будет менять поле replicas у Deployment duckeats.", 'Its name, duckeats. The HPA changes the replicas field of the duckeats Deployment.'),
  'HorizontalPodAutoscaler:spec.minReplicas': B("Меньше двух реплик HPA не оставит даже без нагрузки.", 'The HPA never goes below two replicas, even with no load.'),
  'HorizontalPodAutoscaler:spec.maxReplicas': B("Больше двадцати реплик HPA не попросит. На трёх узлах столько не поместится, поэтому часть подов останется в Pending.", 'The HPA never asks for more than twenty. That many do not fit on three nodes, so some pods stay Pending.'),
  'HorizontalPodAutoscaler:spec.metrics': B("По каким метрикам решать, сколько нужно реплик.", 'Which metrics decide how many replicas are needed.'),
  'HorizontalPodAutoscaler:spec.metrics[].type': B("Resource — ресурс самого пода, процессор или память.", 'Resource: a resource of the pod itself, CPU or memory.'),
  'HorizontalPodAutoscaler:spec.metrics[].resource': B("Какой ресурс и какая цель.", 'Which resource and which target.'),
  'HorizontalPodAutoscaler:spec.metrics[].resource.name': B("cpu — процессор.", 'cpu: the processor.'),
  'HorizontalPodAutoscaler:spec.metrics[].resource.target': B("Цель, к которой HPA подгоняет загрузку.", 'The target the HPA steers the usage to.'),
  'HorizontalPodAutoscaler:spec.metrics[].resource.target.type': B("Utilization — цель задана в процентах от запроса (requests) пода.", 'Utilization: the target is a percentage of the pod’s request.'),
  'HorizontalPodAutoscaler:spec.metrics[].resource.target.averageUtilization': B("50: в среднем каждый под должен использовать половину запрошенного процессора, то есть 150m из 300m. Если загрузка выше, HPA добавляет реплики, если ниже — убирает.", '50: on average each pod should use half the CPU it requested, 150m of 300m. Above that the HPA adds replicas; below it removes them.'),
  'HorizontalPodAutoscaler:spec.behavior': B("Раздел behavior: как быстро менять число реплик.", 'The behavior section: how fast to change the replica count.'),
  'HorizontalPodAutoscaler:spec.behavior.scaleDown': B("Правила уменьшения числа реплик.", 'The rules for scaling down.'),
  'HorizontalPodAutoscaler:spec.behavior.scaleDown.stabilizationWindowSeconds': B("Окно стабилизации в 30 секунд: прежде чем убрать реплики, HPA смотрит на свои расчёты за последние 30 секунд и берёт наибольший. Без этой строки окно было бы 300 секунд, и после нагрузки пришлось бы ждать пять минут.", 'A 30-second stabilisation window: before removing replicas, the HPA looks at its recommendations over the last 30 seconds and takes the highest. Without this line the window is 300 seconds, and scale-down would wait five minutes.'),

  // The Kustomization.
  'Kustomization:resources': B("Список файлов, которые Flux применяет к кластеру. Файл, которого нет в списке, Flux не применяет, даже если он лежит в репозитории.", 'The list of files Flux applies to the cluster. A file not on the list is not applied, even if it is in the repository.'),
};

/** Notes that belong to one file only, by path (and for list items, by value). */
const BY_FILE: Record<string, Record<string, Bi>> = {
  'hello.yaml': {
    'Deployment:metadata.name': B("Имя hello, то же, что вы дали в команде create. Поэтому kubectl apply обновит существующий объект, а не создаст второй.", 'The name hello, the same you gave in the create command. So kubectl apply updates the existing object instead of making a second one.'),
    'Deployment:metadata.namespace': B("Пространство имён default, в котором kubectl работает, когда флаг -n не указан.", 'The default namespace, where kubectl works when no -n flag is given.'),
    'Deployment:spec.replicas': B("Желаемое число копий: две. После kubectl apply -f hello.yaml ReplicaSet удалит лишние поды или создаст недостающие, пока их не станет две. Поменяйте число и примените файл ещё раз.", 'The desired number of copies: two. After kubectl apply -f hello.yaml the ReplicaSet deletes or adds pods until there are two. Change the number and apply the file again.'),
    'Deployment:spec.selector.matchLabels.app': B("Метка app: hello. Команда create поставила её сама, поэтому файл повторяет её точно: селектор Deployment менять нельзя.", 'The label app: hello. The create command set it, so the file repeats it exactly: a Deployment’s selector cannot be changed.'),
    'Deployment:spec.template.metadata.labels.app': B("Каждый под получит метку app: hello, и по ней ReplicaSet пересчитывает свои поды.", 'Every pod gets the label app: hello, and the ReplicaSet counts its pods by it.'),
    'Deployment:spec.template.spec.containers[].name': B("Имя контейнера, nginx. Команда create назвала контейнер по имени образа.", 'The container’s name, nginx. The create command named it after the image.'),
    'Deployment:spec.template.spec.containers[].image': B("Образ nginx, веб-сервер. В этой лаборатории контейнеры не запускаются по-настоящему, поэтому образ только записан в объект.", 'The image nginx, a web server. Containers do not really run in this lab, so the image is only recorded in the object.'),
  },
  'deployment.yaml': {
    'Deployment:metadata.name': B("Имя приложения, duckeats.", 'The app’s name, duckeats.'),
    'Deployment:metadata.namespace': B("Пространство имён duckeats, которое Flux создаёт из namespace.yaml.", 'The duckeats namespace, which Flux creates from namespace.yaml.'),
    'Deployment:spec.replicas': B("Две копии приложения. Это число записано в git, и Flux вернёт его, если кто-то поменяет число реплик вручную. В части 5 вы удалите эту строку, чтобы числом реплик управлял HPA.", 'Two copies of the app. The number is in git, and Flux puts it back if someone changes the replicas by hand. In part 5 you delete this line so that the HPA owns the replica count.'),
    'Deployment:spec.selector.matchLabels.app': B("Поды приложения узнаются по метке app: duckeats.", 'The app’s pods are recognised by the label app: duckeats.'),
    'Deployment:spec.template.metadata.labels.app': B("Каждый под получает метку app: duckeats. По ней их находят этот Deployment, Service и правило размещения ниже.", 'Every pod gets the label app: duckeats. This Deployment, the Service and the placement rule below find them by it.'),
    'Deployment:spec.template.spec.containers[].name': B("Имя контейнера, web.", 'The container’s name, web.'),
    'Deployment:spec.template.spec.containers[].image': B("Образ приложения DuckEats версии 1.0 из реестра ghcr.io.", 'The DuckEats image, version 1.0, from the ghcr.io registry.'),
  },
  'service.yaml': {
    'Service:metadata.name': B("Имя сервиса, duckeats. Вместе с пространством имён оно даёт адрес duckeats.duckeats.svc, по которому вы обращаетесь к приложению через curl.", 'The Service’s name, duckeats. With the namespace it makes the address duckeats.duckeats.svc that curl uses.'),
  },
  'hpa.yaml': {
    'HorizontalPodAutoscaler:metadata.name': B("Имя автомасштабировщика, duckeats.", 'The autoscaler’s name, duckeats.'),
  },
  'kustomization.yaml': {
    'Kustomization:resources[]=namespace.yaml': B("Первый файл: пространство имён duckeats.", 'The first file: the duckeats namespace.'),
    'Kustomization:resources[]=deployment.yaml': B("Второй файл: само приложение.", 'The second file: the app itself.'),
    'Kustomization:resources[]=service.yaml': B("Третий файл: Service, адрес приложения.", 'The third file: the Service, the app’s address.'),
    'Kustomization:resources[]=hpa.yaml': B("Четвёртый файл, автомасштабировщик: теперь Flux применяет и его.", 'The fourth file, the autoscaler: Flux now applies it too.'),
    'comment=# - hpa.yaml': B("Закомментированная строка списка: файл hpa.yaml пока не применяется. В части 5 вы уберёте знак #, и Flux начнёт применять и автомасштабировщик.", 'A commented-out list entry: hpa.yaml is not applied yet. In part 5 you remove the #, and Flux starts applying the autoscaler too.'),
  },
  'app.yaml': {
    'Deployment:metadata.namespace': B("Пространство имён duckeats, которое вы создали в части 2.", 'The duckeats namespace you created in part 2.'),
    'Deployment:spec.replicas': B("Две копии приложения. В части 4 это число будет храниться в git, и Flux станет следить за ним.", 'Two copies of the app. In part 4 this number moves to git, and Flux starts watching it.'),
  },
  'restore.yaml': {
    'Cluster:metadata.name': B("То же имя, orders-db. Приложение ищет базу по имени сервиса orders-db-rw, поэтому восстановленная база должна называться так же. Раздела backup в этом файле нет, поэтому восстановленная база больше не отправляет копии: прежний путь в хранилище уже занят, и CloudNativePG отказался бы писать туда. В жизни для неё задают новый путь.", 'The same name, orders-db. The app finds the database through the orders-db-rw Service, so the restored one must have the same name. This file has no backup section, so the restored database no longer sends backups: the old path in the storage is taken, and CloudNativePG would refuse to write there. In real life you give it a new path.'),
  },
};

// app.yaml is deployment.yaml and service.yaml in one file, so it shares their notes.
BY_FILE['app.yaml'] = { ...BY_FILE['deployment.yaml'], ...BY_FILE['service.yaml'], ...BY_FILE['app.yaml'] };

/** The note of one line of a file, or null for a blank line. */
export function noteFor(file: string, l: YamlLine): Bi | null {
  if (l.path === 'blank') return null;
  const own = BY_FILE[file] ?? {};
  if (l.path === 'comment') return own[`comment=${l.value}`] ?? SHARED.comment;
  if (l.path === 'separator') return SHARED.separator;
  const bare = l.path.replace(/^[^:]*:/, '');
  if (bare === 'apiVersion') return API_VERSION[l.value] ?? null;
  if (bare === 'kind') return KIND[l.value] ?? SHARED.kind;
  return own[`${l.path}=${l.value}`] ?? own[l.path] ?? BY_KIND[l.path] ?? SHARED[bare] ?? null;
}

/** The text of hpa.yaml once the learner has run sed -i 's/^# //' on it. */
export const HPA_ENABLED = DUCKEATS_FILES['hpa.yaml'].replace(/^# /gm, '');
/** kustomization.yaml with hpa.yaml listed. */
export const KUSTOMIZATION_ENABLED = DUCKEATS_FILES['kustomization.yaml'].replace('# - hpa.yaml', '- hpa.yaml');

/** The files the workshop explains line by line, by the name the learner prints them with. */
export const ANNOTATED: Record<string, string> = {
  'hello.yaml': HELLO_YAML,
  'db.yaml': DB_YAML,
  'app.yaml': APP_YAML,
  'namespace.yaml': DUCKEATS_FILES['namespace.yaml'],
  'deployment.yaml': DUCKEATS_FILES['deployment.yaml'],
  'service.yaml': DUCKEATS_FILES['service.yaml'],
  'kustomization.yaml': DUCKEATS_FILES['kustomization.yaml'],
  'hpa.yaml': HPA_ENABLED,
  'backup.yaml': BACKUP_YAML,
  'backup-now.yaml': BACKUP_NOW_YAML,
  'restore.yaml': RESTORE_YAML,
};

export function annotatedFile(name: string, text = ANNOTATED[name]): ManifestFile {
  return { name, text, notes: yamlLines(text).map((l) => noteFor(name, l)) };
}
