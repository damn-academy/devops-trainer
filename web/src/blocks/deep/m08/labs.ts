// The practice lessons of module 8 (common.ts gives the frame): designing a
// CRD with its rules on the real API, a namespace stuck on a finalizer, the
// whole operator in the lab widget checked by the perturbation scenario, and
// the same operator in Go with controller-runtime on a real cluster.

import { bi } from '../../../core/i18n';
import { find, lab } from './common';
import { CRD_V1, HELD } from './files';
import { cluster, howto, realOnly, step, text } from './shared';

// ── The Backup kind: the reference CRD of the design lab (checked on kube-apiserver 1.37.2, module-08/real/lab-backup-and-exam.txt) ──

export const BACKUP_CRD = `apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: backups.ops.example.com
spec:
  group: ops.example.com
  names:
    kind: Backup
    plural: backups
    singular: backup
  scope: Namespaced
  versions:
    - name: v1
      served: true
      storage: true
      schema:
        openAPIV3Schema:
          type: object
          properties:
            spec:
              type: object
              required: [schedule, target]
              x-kubernetes-validations:
                - rule: "self.schedule.split(' ').size() == 5"
                  message: "schedule must be a cron expression with five fields"
              properties:
                schedule:
                  type: string
                target:
                  type: string
                  x-kubernetes-validations:
                    - rule: "self == oldSelf"
                      message: "target cannot be changed"
                keep:
                  type: integer
                  minimum: 1
                  maximum: 30
                  default: 7
`;

const backup = (name: string, schedule: string, extra = '') => `apiVersion: ops.example.com/v1
kind: Backup
metadata:
  name: ${name}
spec:
  schedule: "${schedule}"
  target: shop-db${extra}
`;
export const NIGHTLY = backup('nightly', '0 3 * * *');
export const BAD_CRON = backup('hourly', 'every hour');
export const BAD_KEEP = backup('forever', '0 4 * * *', '\n  keep: 365');

const DESIGN = realOnly(
  'Правила CEL, значения по умолчанию и строгую проверку выполняет только настоящий API-сервер, поэтому эту лабораторную проверяет настоящий кластер во вкладке или кластер вашей компании.',
  'CEL rules, defaults and the strict check are carried out only by the real API server, so this lab is checked by the real cluster in the tab or your company’s cluster.',
);

export const labCrdDesign = lab(
  'deep.m08.lab-crd-design',
  ['Лабораторная: вид Backup со своими правилами', 'Lab: the Backup kind with its own rules'],
  [
    'Спроектировать CRD для резервных копий так, чтобы API-сервер сам отвергал неправильные заявки: расписание cron из пяти полей, срок хранения от 1 до 30 дней со значением по умолчанию, цель, которую нельзя поменять.',
    'Design a CRD for backups so that the API server itself rejects wrong requests: a cron schedule with five fields, a retention of 1 to 30 days with a default, a target that cannot be changed.',
  ],
  35,
  ['deep.crd', 'deep.crd-schema', 'deep.cel-rule'],
  ['crd-validation', 'Правила заполнения: схема, CEL, значения по умолчанию и status', 'Filling rules: the schema, CEL, defaults and status'],
  [
    text(
      'situation',
      'Команда баз данных пишет оператор резервных копий, а вам поручили его API: вид `Backup` в группе `ops.example.com`. В заявке три поля. `schedule` — расписание в формате cron из пяти полей через пробел. `target` — имя базы, которую копируют; поменять его после создания нельзя, потому что старые копии останутся привязаны к старой базе. `keep` — сколько дней хранить копии, от 1 до 30, а если не указано, то 7. Оператор ещё не написан, и все правила должен проверять API-сервер. В домашнем каталоге лежат три заявки: `nightly.yaml` правильная, у `bad-cron.yaml` расписание словами, а `bad-keep.yaml` хочет хранить копии год.',
      'The database team is writing a backup operator, and you are given its API: the `Backup` kind in the `ops.example.com` group. A request has three fields. `schedule` is a cron schedule, exactly five fields separated by spaces. `target` is the name of the database being backed up; it cannot change after creation, because old backups stay tied to the old database. `keep` is how many days to keep backups, 1 to 30, and 7 if not given. The operator is not written yet, and the API server must check all the rules. The home directory holds three requests: `nightly.yaml` is correct, `bad-cron.yaml` has a schedule in words, and `bad-keep.yaml` wants to keep backups for a year.',
      'hook',
    ),
    howto(
      'how',
      'В этом терминале нет текстового редактора. Напишите файл `backup-crd.yaml` у себя в редакторе и вставьте его в терминал целиком командой `cat > backup-crd.yaml <<\'EOF\'`, затем текст файла и строка `EOF`. Сообщения правил возьмите из заданий дословно: проверка сравнивает их с ответом сервера.',
      'This terminal has no text editor. Write the file `backup-crd.yaml` in your own editor and paste it into the terminal whole with `cat > backup-crd.yaml <<\'EOF\'`, then the file’s text and the line `EOF`. Take the rule messages from the tasks word for word: the check compares them with the server’s answer.',
    ),
    step('design', cluster({ files: { 'nightly.yaml': NIGHTLY, 'bad-cron.yaml': BAD_CRON, 'bad-keep.yaml': BAD_KEEP } }), [
      {
        id: 'crd',
        prompt: bi('В кластере есть CRD `backups.ops.example.com`: вид `Backup` с версией `v1` в пространствах имён.', 'The cluster has the CRD `backups.ops.example.com`: the `Backup` kind with version `v1` in namespaces.'),
        check: { when: 'k8s.objects[kind=CustomResourceDefinition][metadata.name=backups.ops.example.com]#=1' },
        hints: {
          H1: bi('Начните с CRD из первого урока модуля: поменяйте группу, имена и поля схемы.', 'Start from the CRD of the module’s first lesson: change the group, the names and the schema fields.'),
          H2: bi('Имя CRD — множественное число и группа: `backups.ops.example.com`. Поля `schedule` и `target` строковые и обязательные.', 'The CRD name is the plural plus the group: `backups.ops.example.com`. The `schedule` and `target` fields are strings and required.'),
        },
        concepts: ['deep.crd'],
        real: DESIGN,
      },
      {
        id: 'nightly',
        prompt: bi('Правильная заявка `nightly.yaml` принята, и сервер сам дописал в неё срок хранения 7 дней.', 'The correct request `nightly.yaml` is accepted, and the server filled in the retention of 7 days by itself.'),
        check: { when: (f) => find(f, 'Backup', 'nightly')?.spec?.keep === 7 },
        chips: "kubectl apply -f nightly.yaml && kubectl get backup nightly -o jsonpath='{.spec}'",
        hints: { H1: bi('Значение по умолчанию задаёт `default: 7` у поля `keep` в схеме.', 'The default is set with `default: 7` on the `keep` field in the schema.') },
        concepts: ['deep.crd-schema'],
        real: DESIGN,
      },
      {
        id: 'cron',
        prompt: bi('Заявка `bad-cron.yaml` отвергнута с сообщением `schedule must be a cron expression with five fields`.', 'The request `bad-cron.yaml` is rejected with the message `schedule must be a cron expression with five fields`.'),
        check: { stdout: /schedule must be a cron expression with five fields/, when: 'k8s.objects[kind=Backup][metadata.name=hourly]#=0' },
        chips: 'kubectl apply -f bad-cron.yaml',
        hints: {
          H1: bi('Правило CEL на `spec` может разбить строку расписания по пробелам и посчитать части.', 'A CEL rule on `spec` can split the schedule string on spaces and count the parts.'),
          H2: bi('`self.schedule.split(\' \').size() == 5`', '`self.schedule.split(\' \').size() == 5`'),
        },
        concepts: ['deep.cel-rule'],
        real: DESIGN,
      },
      {
        id: 'keep',
        prompt: bi('Заявка `bad-keep.yaml` отвергнута: сервер называет поле `spec.keep` и предел 30.', 'The request `bad-keep.yaml` is rejected: the server names the field `spec.keep` and the limit 30.'),
        check: { stdout: /spec\.keep in body should be less than or equal to 30/, when: 'k8s.objects[kind=Backup][metadata.name=forever]#=0' },
        chips: 'kubectl apply -f bad-keep.yaml',
        concepts: ['deep.crd-schema'],
        real: DESIGN,
      },
      {
        id: 'target',
        prompt: bi('Попытка поменять у `nightly` цель на `blog-db` отвергнута с сообщением `target cannot be changed`.', 'An attempt to change the target of `nightly` to `blog-db` is rejected with the message `target cannot be changed`.'),
        check: { stdout: /target cannot be changed/, when: "k8s.objects[kind=Backup][metadata.name=nightly].spec.target='shop-db'" },
        chips: `kubectl patch backup nightly --type=merge -p '{"spec":{"target":"blog-db"}}'`,
        hints: { H1: bi('Это правило перехода: оно висит на поле `target` и сравнивает `self` со `oldSelf`.', 'This is a transition rule: it hangs on the `target` field and compares `self` with `oldSelf`.') },
        concepts: ['deep.cel-rule'],
        real: DESIGN,
      },
    ]),
    text(
      'after',
      'Теперь оператор резервных копий может доверять каждой заявке, которую получил: расписание из пяти полей, срок хранения в пределах, цель не меняется. Обратите внимание, что ни одна из проверок не потребовала веб-хука допуска: всё уместилось в схему и два правила CEL, которые выполняет сам API-сервер. Если правило сложнее, например расписание должно быть не чаще раза в час, его тоже можно написать на CEL, но сообщение об ошибке должно объяснять человеку, что исправить.',
      'Now the backup operator can trust every request it gets: a five-field schedule, a retention within limits, a target that does not change. Note that none of the checks needed an admission webhook: everything fit into the schema and two CEL rules that the API server runs itself. If a rule is more complex, say the schedule must be no more often than hourly, it can also be written in CEL, but the error message must tell a person what to fix.',
      'review',
    ),
  ],
);

// ── A namespace stuck on a finalizer ──

const NS_SHOP = `apiVersion: v1
kind: Namespace
metadata:
  name: shop
`;
const SHOP_CONFIG = `apiVersion: v1
kind: ConfigMap
metadata:
  name: shop-config
  namespace: shop
data:
  theme: dark
`;

export const labStuckNamespace = lab(
  'deep.m08.lab-stuck-namespace',
  ['Лабораторная: пространство имён, которое не удаляется', 'Lab: a namespace that will not go away'],
  [
    'Удалить пространство имён магазина, которое повисло в Terminating, найти по его условиям объект и finalizer, которые его держат, и довести удаление до конца.',
    'Delete the shop’s namespace that hangs in Terminating, find from its conditions the object and the finalizer that hold it, and finish the deletion.',
  ],
  25,
  ['deep.finalizer', 'deep.operator'],
  ['finalizers', 'Защёлка на удалении: finalizer', 'A latch on deletion: finalizers'],
  [
    text(
      'situation',
      'Магазин закрыли, а его пространство имён `shop` надо удалить. Оператор сайтов, который когда-то работал в кластере, удалили ещё на прошлой неделе вместе с его пространством имён, а запись DNS магазина коллеги уже убрали у регистратора руками. Удалите пространство имён `shop`, выясните, почему оно не исчезает, и доведите удаление до конца.',
      'The shop has been closed, and its namespace `shop` must be deleted. The site operator that once ran in the cluster was removed last week together with its namespace, and colleagues have already removed the shop’s DNS record at the registrar by hand. Delete the namespace `shop`, find out why it does not disappear, and finish the deletion.',
      'hook',
    ),
    step('stuck', cluster({ manifests: [CRD_V1, NS_SHOP, HELD('blog', 'shop'), SHOP_CONFIG] }), [
      {
        id: 'delete',
        prompt: bi('Пространство имён `shop` удаляется: оно в состоянии Terminating.', 'The namespace `shop` is being deleted: it is in the Terminating state.'),
        check: { when: "k8s.objects[kind=Namespace][metadata.name=shop].status.phase='Terminating'" },
        chips: 'kubectl delete namespace shop --wait=false && kubectl get namespace shop',
        concepts: ['deep.finalizer'],
      },
      {
        id: 'cause',
        prompt: bi('Найдите в условиях пространства имён `shop` finalizer, который держит его содержимое.', 'Find in the conditions of the namespace `shop` the finalizer that holds its contents.'),
        check: { stdout: /finalizers remaining: web\.example\.com\/dns-record in 1 resource instances/ },
        chips: 'kubectl get namespace shop -o yaml',
        hints: { H1: bi('Контроллер пространств имён пишет причину в `status.conditions` самого пространства имён.', 'The namespace controller writes the reason into the namespace’s own `status.conditions`.') },
        concepts: ['deep.finalizer'],
      },
      {
        id: 'gone',
        prompt: bi('Оператора больше нет, а запись DNS уже убрана, поэтому finalizer можно снять руками. Пространство имён `shop` удалено целиком.', 'The operator is gone and the DNS record has already been removed, so the finalizer can be lifted by hand. The namespace `shop` is deleted entirely.'),
        check: { when: 'k8s.objects[kind=Namespace][metadata.name=shop]#=0' },
        chips: `kubectl -n shop get websites && kubectl -n shop patch website blog --type=merge -p '{"metadata":{"finalizers":null}}' && kubectl get namespace shop`,
        hints: {
          H1: bi('Условие `NamespaceContentRemaining` называет вид объекта, который остался: `websites.web.example.com`. Выведите объекты этого вида в пространстве имён `shop`.', 'The `NamespaceContentRemaining` condition names the kind of the remaining object: `websites.web.example.com`. List the objects of this kind in the namespace `shop`.'),
          H2: bi('Снимите finalizer правкой `kubectl patch` типа merge с `"finalizers":null`, и контроллер доделает удаление сам.', 'Lift the finalizer with a merge `kubectl patch` with `"finalizers":null`, and the controller finishes the deletion by itself.'),
        },
        concepts: ['deep.finalizer'],
      },
    ]),
    text(
      'after',
      'Пространство имён ждало одного объекта: Website `blog` с finalizer `web.example.com/dns-record`. Его некому было снять, потому что оператор удалили раньше сайтов. Правильный порядок обратный: сначала удаляют объекты своего вида и ждут, пока оператор уберёт за ними внешние ресурсы, потом сам оператор, и только потом его CRD. Снимать finalizer руками можно, только когда вы уверены, что уборку, ради которой он стоял, уже сделали, как в этой истории с записью DNS.',
      'The namespace was waiting for one object: Website `blog` with the finalizer `web.example.com/dns-record`. Nobody could lift it, because the operator had been removed before the sites. The right order is the reverse: first delete the objects of your kind and wait for the operator to remove their external resources, then the operator itself, and only then its CRD. Lifting a finalizer by hand is safe only when you are sure the cleanup it stood for has been done, as with the DNS record in this story.',
      'review',
    ),
  ],
);

// ── The whole operator in the lab widget ──

export const labOperator = lab(
  'deep.m08.lab-operator',
  ['Лабораторная: оператор Website целиком', 'Lab: the whole Website operator'],
  [
    'Написать reconcile оператора Website с нуля: Deployment во владении сайта, запись в зоне DNS с finalizer и условие Ready, и пройти сценарий возмущений из двенадцати проверок.',
    'Write the reconcile of the Website operator from scratch: a Deployment owned by the site, a record in the DNS zone with a finalizer and the Ready condition, and pass the perturbation scenario of twelve checks.',
  ],
  40,
  ['deep.operator', 'deep.work-queue', 'deep.condition', 'deep.observed-generation', 'deep.finalizer'],
  ['operator-loop', 'Управляющий для своего вида: оператор на controller-runtime', 'A manager for your own kind: an operator built with controller-runtime'],
  [
    text(
      'situation',
      'Теперь соберите оператор Website целиком, с пустого reconcile. Он должен держать Deployment с владельцем Website и числом копий из `spec.replicas`, писать запись `пространство имён.имя` с доменом сайта в ConfigMap `zone` пространства имён `dns`, ставить finalizer `web.example.com/dns-record` и убирать запись при удалении, а в `status` вести условие Ready с observedGeneration. Кнопка «Проверить сценарием» прогоняет ваш код через те же возмущения, что и проверка Go-оператора курса: удалённый вручную Deployment, правку числа копий, перезапуск оператора и удаление сайта.',
      'Now assemble the Website operator in full, from an empty reconcile. It must keep a Deployment owned by the Website with the replica count from `spec.replicas`, write the record `namespace.name` with the site’s domain into the ConfigMap `zone` of the namespace `dns`, set the finalizer `web.example.com/dns-record` and remove the record on delete, and keep the Ready condition with observedGeneration in `status`. The “Run the scenario” button puts your code through the same perturbations as the check of the course’s Go operator: a Deployment deleted by hand, a change of the replica count, an operator restart and the deletion of the site.',
      'hook',
    ),
    { id: 'lab', kind: 'widget', step: 'practice', widget: 'deep.operator-lab', props: { exercise: 'full' } },
    text(
      'after',
      'Каждая проверка сценария ловит свою типичную ошибку. Без ссылки на владельца Deployment переживает удалённый сайт. Без finalizer запись DNS остаётся после сайта. Если писать status на каждом проходе, после перезапуска оператор делает записи, хотя менять нечего, и будит сам себя. Если создавать Deployment, не проверив, что он уже есть, при повторном вызове reconcile появится ошибка или дубль. Пройденный сценарий значит, что reconcile сравнивает с уровнем и даёт один результат при повторах.',
      'Each check of the scenario catches its own typical mistake. Without an owner reference the Deployment outlives a deleted site. Without a finalizer the DNS record stays after the site. If status is written on every pass, after a restart the operator makes writes although there is nothing to change, and wakes itself. If the Deployment is created without checking whether it already exists, a repeated reconcile gets an error or a duplicate. A passed scenario means reconcile compares with the level and gives the same result on repeats.',
      'review',
    ),
  ],
);

// ── The same operator in Go on a real cluster ──

const GO_BLOG = `apiVersion: web.example.com/v1
kind: Website
metadata:
  name: blog
spec:
  image: trainer/web:1.0
  replicas: 2
  domain: blog.example.com
`;

const GO_CLUSTER = realOnly(
  'Оператору на Go нужен настоящий кластер, к которому он подключается сам, а во вкладке программы на Go не запускаются. Тренажёр проверяет эти задания, когда терминал подключён к кластеру dtlab или к кластеру компании. На своём кластере проверкой служит вывод `verify.sh`: каждое свойство он помечает словом PASS или FAIL.',
  'A Go operator needs a real cluster it connects to itself, and Go programs do not run in the tab. The trainer checks these tasks when the terminal is connected to the dtlab cluster or the company’s cluster. On your own cluster the check is the output of `verify.sh`: it marks each property PASS or FAIL.',
);

export const labGoOperator = lab(
  'deep.m08.lab-go-operator',
  ['Лабораторная: тот же оператор на Go и controller-runtime', 'Lab: the same operator in Go with controller-runtime'],
  [
    'Собрать и запустить оператор Website на Go с controller-runtime против настоящего кластера и проверить его тем же сценарием возмущений, что и в лаборатории на JavaScript.',
    'Build and run the Website operator in Go with controller-runtime against a real cluster and check it with the same perturbation scenario as in the JavaScript lab.',
  ],
  45,
  ['deep.operator', 'deep.controller-runtime', 'deep.finalizer', 'deep.condition'],
  ['operator-loop', 'Управляющий для своего вида: оператор на controller-runtime', 'A manager for your own kind: an operator built with controller-runtime'],
  [
    text(
      'situation',
      'Оператор из лаборатории на JavaScript написан строка в строку по оператору на Go из репозитория тренажёра, [tools/deep-operator](https://github.com/damn-academy/devops-trainer/tree/main/tools/deep-operator). Соберите его и запустите против настоящего кластера: на dtlab, на кластере компании или на своём, где у вас есть права администратора. Нужны Go 1.26 и kubectl. Оператор работает на вашей машине под вашими правами из `~/.kube/config`, как работает `make run` в проектах Kubebuilder.',
      'The operator of the JavaScript lab is written line by line after the Go operator in the trainer’s repository, [tools/deep-operator](https://github.com/damn-academy/devops-trainer/tree/main/tools/deep-operator). Build it and run it against a real cluster: on dtlab, on the company’s cluster or on your own where you have admin rights. You need Go 1.26 and kubectl. The operator runs on your machine with your rights from `~/.kube/config`, as `make run` does in Kubebuilder projects.',
      'hook',
    ),
    howto(
      'run',
      'Склонируйте репозиторий и запустите проверку: `git clone https://github.com/damn-academy/devops-trainer && cd devops-trainer/tools/deep-operator && ./verify.sh`. Скрипт применяет CRD из курса, создаёт пространство имён `dns` с зоной, собирает оператор командой `go build`, запускает его и прогоняет сценарий: создаёт Website, удаляет его Deployment, меняет число копий, перезапускает оператор и удаляет сайт. На каждое свойство он печатает PASS или FAIL, а журнал оператора пишет в `operator.log`.',
      'Clone the repository and run the check: `git clone https://github.com/damn-academy/devops-trainer && cd devops-trainer/tools/deep-operator && ./verify.sh`. The script applies the course’s CRD, creates the namespace `dns` with the zone, builds the operator with `go build`, starts it and runs the scenario: it creates a Website, deletes its Deployment, changes the replica count, restarts the operator and deletes the site. For each property it prints PASS or FAIL, and it writes the operator’s log to `operator.log`.',
    ),
    step('go', cluster({ files: { 'blog.yaml': GO_BLOG } }), [
      {
        id: 'ready',
        prompt: bi('Сценарий в конце останавливает оператор и удаляет сайт. Запустите оператор снова командой `./website-operator &` и создайте Website `blog` из домашнего каталога. У него появились Deployment во владении, запись в зоне `dns/zone` и условие Ready для текущего поколения.', 'At the end the scenario stops the operator and deletes the site. Start the operator again with `./website-operator &` and create Website `blog` from the home directory. It now has an owned Deployment, a record in the zone `dns/zone` and the Ready condition for the current generation.'),
        check: {
          when: (f) => {
            const site = find(f, 'Website', 'blog');
            const zone = find(f, 'ConfigMap', 'zone', 'dns') as { data?: Record<string, string> } | undefined;
            const ready = (site?.status?.conditions ?? []).find((c: { type: string }) => c.type === 'Ready');
            return !!site && !!find(f, 'Deployment', 'blog') && !!zone?.data?.['default.blog'] && ready?.observedGeneration === site.metadata?.generation;
          },
        },
        chips: "kubectl apply -f blog.yaml && kubectl wait website/blog --for=condition=Ready --timeout=60s && kubectl -n dns get configmap zone -o jsonpath='{.data}'",
        concepts: ['deep.operator', 'deep.condition'],
        real: GO_CLUSTER,
      },
      {
        id: 'clean',
        prompt: bi('Удалите Website `blog`. Оператор снял finalizer: сайта нет, записи `default.blog` в зоне нет, Deployment удалил сборщик мусора.', 'Delete Website `blog`. The operator lifted the finalizer: the site is gone, the `default.blog` record is gone from the zone, the garbage collector deleted the Deployment.'),
        check: {
          when: (f) => {
            const zone = find(f, 'ConfigMap', 'zone', 'dns') as { data?: Record<string, string> } | undefined;
            return !find(f, 'Website', 'blog') && !find(f, 'Deployment', 'blog') && !!zone && !zone.data?.['default.blog'];
          },
        },
        chips: 'kubectl delete website blog && kubectl -n dns get configmap zone -o yaml',
        concepts: ['deep.finalizer'],
        real: GO_CLUSTER,
      },
    ]),
    text(
      'after',
      'В журнале оператора видно, как controller-runtime повторяет ваш JavaScript: сначала запись `deployment` с `"operation": "created"`, потом обновления, потом `dns record removed, finalizer released`. Сравните `main.go` с кодом лаборатории: `CreateOrUpdate` делает то же, что пара `k.get` и `k.create`, `SetControllerReference` — то же, что `ownerRef(site)`, а `meta.SetStatusCondition` — то же, что `k.setCondition`. Так устроены и операторы, которые собирает Kubebuilder: он лишь добавляет к этому коду типы на Go вместо unstructured, манифесты RBAC и CRD, порождённые из комментариев, и тесты на envtest.',
      'The operator’s log shows controller-runtime repeating your JavaScript: first a `deployment` entry with `"operation": "created"`, then updates, then `dns record removed, finalizer released`. Compare `main.go` with the lab’s code: `CreateOrUpdate` does what the pair `k.get` and `k.create` does, `SetControllerReference` what `ownerRef(site)` does, and `meta.SetStatusCondition` what `k.setCondition` does. Operators built with Kubebuilder are made the same way: it only adds Go types instead of unstructured, RBAC and CRD manifests generated from comments, and envtest tests.',
      'review',
    ),
  ],
);

