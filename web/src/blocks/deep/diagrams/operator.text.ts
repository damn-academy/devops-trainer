// Words of deep.d.operator (module 8). The Russian is the builder's text,
// checked against controller-runtime 0.25.3 and kube-apiserver 1.37.2
// (tools/deep-operator, module-08/real/).
import type { Bi } from '../../../core/i18n';
import type { ItemText } from './engine/types';

const b = (ru: string, en: string): Bi => ({ ru, en });

export const text: Record<string, ItemText> = {
  api: {
    label: 'kube-apiserver',
    sub: b('единственный путь к объектам', 'the only way to the objects'),
    what: b('Оператор, как и любой контроллер, не говорит ни с etcd, ни с другими контроллерами: он подписывается на изменения через API-сервер и пишет через него же.', 'An operator, like any controller, talks neither to etcd nor to other controllers: it watches for changes through the API server and writes through it too.'),
    who: b('Статический под на узлах управляющего слоя.', 'A static pod on the control-plane nodes.'),
    see: ['kubectl get --raw "/apis/web.example.com/v1/websites?watch=1"'],
  },
  site: {
    label: 'Website blog',
    sub: b('объект своего вида', 'an object of your kind'),
    what: b('Желаемое состояние, которое записал человек. Оператор читает spec, пишет status и ставит свой finalizer.', 'The desired state a person wrote. The operator reads spec, writes status and sets its finalizer.'),
    who: b('Вы, командой `kubectl apply`.', 'You, with `kubectl apply`.'),
    see: ['kubectl get website blog -o yaml'],
  },
  spec: {
    label: 'spec: image, replicas: 2, domain',
    what: b('Что хочет человек. Оператор его только читает.', 'What the person wants. The operator only reads it.'),
    who: b('Пишете вы.', 'You write it.'),
    see: ['kubectl get website blog -o jsonpath={.spec}'],
  },
  fin: {
    label: 'finalizers: [web.example.com/dns-record]',
    what: b('Метка, которая не даёт удалить объект, пока оператор не уберёт запись DNS. При удалении сервер ставит deletionTimestamp, оператор видит его, убирает запись и снимает метку, и только тогда объект исчезает.', 'A mark that keeps the object from being deleted until the operator removes the DNS record. On delete the server sets deletionTimestamp, the operator sees it, removes the record and takes the mark off, and only then the object disappears.'),
    who: b('Ставит и снимает оператор.', 'The operator sets and removes it.'),
    see: ['kubectl get website blog -o jsonpath={.metadata.finalizers}'],
  },
  status: {
    label: 'status.conditions: Ready=True',
    what: b('Отчёт оператора: условие Ready со статусом, причиной и сообщением. Пишется через подресурс status, поэтому оператор не может случайно изменить spec, а человек — status.', 'The operator’s report: the Ready condition with a status, a reason and a message. It is written through the status subresource, so the operator cannot change spec by accident, nor a person status.'),
    who: b('Оператор, запросом к `/status`.', 'The operator, with a request to `/status`.'),
    see: ['kubectl wait website/blog --for=condition=Ready'],
  },
  gen: {
    label: 'generation 2 · observedGeneration 2',
    what: b('Сервер увеличивает generation при каждой правке spec. Оператор пишет в условие observedGeneration того spec, по которому работал. Пока числа различаются, условие говорит о старом spec.', 'The server increases generation on every change of spec. The operator writes into the condition the observedGeneration of the spec it worked from. While the numbers differ, the condition speaks of the old spec.'),
    who: b('generation — сервер, observedGeneration — оператор.', 'generation is the server’s, observedGeneration the operator’s.'),
    see: ['kubectl get website blog -o jsonpath="{.metadata.generation} {.status.conditions[0].observedGeneration}"'],
  },
  deploy: {
    label: 'Deployment blog',
    sub: 'ownerReferences: Website blog (controller)',
    what: b('Объект, который создал оператор. Ссылка на владельца с пометкой controller говорит: этим Deployment управляет Website blog. По ней же информер находит, чей это Deployment, а сборщик мусора удаляет его вслед за владельцем.', 'The object the operator created. The owner reference marked controller says: Website blog manages this Deployment. The informer uses it to find whose Deployment this is, and the garbage collector deletes it after its owner.'),
    who: b('Оператор, с вызовом SetControllerReference.', 'The operator, calling SetControllerReference.'),
    see: ['kubectl get deploy blog -o jsonpath={.metadata.ownerReferences}'],
  },
  gc: {
    label: b('Сборщик мусора', 'Garbage collector'),
    sub: b('в kube-controller-manager', 'in kube-controller-manager'),
    what: b('Удаляет объекты, у которых не осталось владельцев. Работает только внутри кластера и только по ссылкам в том же пространстве имён, поэтому запись в зоне DNS ему не убрать.', 'Deletes objects that have no owners left. It works only inside the cluster and only by references in the same namespace, so it cannot remove the record in the DNS zone.'),
    who: b('Контроллер в kube-controller-manager.', 'A controller in kube-controller-manager.'),
    see: ['kubectl get events --field-selector reason=OwnerRefInvalidNamespace'],
  },
  operator: {
    label: b('Оператор website-operator', 'Operator website-operator'),
    sub: b('под с одним процессом: менеджер controller-runtime', 'a pod with one process: the controller-runtime manager'),
    what: b('Программа, которая знает одну предметную область и поддерживает её объекты. Сделана на библиотеке controller-runtime: менеджер запускает информеры, очередь и рабочих, автор пишет только reconcile.', 'A program that knows one subject area and maintains its objects. Built on the controller-runtime library: the manager starts the informers, the queue and the workers, and the author writes only reconcile.'),
    who: b('Разворачивается как обычный Deployment со своим ServiceAccount и правами RBAC.', 'It is deployed as an ordinary Deployment with its own ServiceAccount and RBAC permissions.'),
    see: ['kubectl -n web-system logs deploy/website-operator'],
  },
  informer: {
    label: b('Информер', 'Informer'),
    sub: b('list один раз, потом watch', 'list once, then watch'),
    what: b('Однажды читает весь список Website и Deployment, а дальше получает только изменения по подписке watch. Если подписка порвалась, читает список заново.', 'Reads the whole list of Websites and Deployments once and then receives only changes over the watch. If the watch breaks, it reads the list again.'),
    who: b('Менеджер controller-runtime, по одному на вид.', 'The controller-runtime manager, one per kind.'),
    see: ['kubectl get websites --watch -o name'],
  },
  cache: {
    label: b('Кеш', 'Cache'),
    sub: b('копия объектов в памяти оператора', 'a copy of the objects in the operator’s memory'),
    what: b('Reconcile читает из кеша, а не из API-сервера, поэтому чтение ничего не стоит. Кеш может отставать на доли секунды, и это нормально: на каждое изменение придёт свой ключ.', 'Reconcile reads from the cache, not from the API server, so reading costs nothing. The cache may lag a fraction of a second, and that is fine: every change brings its own key.'),
    who: b('Информер.', 'The informer.'),
    see: ['kubectl get websites,deploy -o wide'],
  },
  handlers: {
    label: b('Обработчики событий', 'Event handlers'),
    sub: b('For(Website) · Owns(Deployment)', 'For(Website) · Owns(Deployment)'),
    what: b('Превращают изменение в ключ: изменение Website даёт его собственный ключ, изменение Deployment — ключ его владельца из ownerReferences. Что именно изменилось, в ключ не попадает.', 'Turn a change into a key: a change of a Website gives its own key, a change of a Deployment gives the key of its owner from ownerReferences. What exactly changed does not go into the key.'),
    who: b('Настраивает автор оператора в SetupWithManager.', 'The operator’s author sets them up in SetupWithManager.'),
    see: ['ctrl.NewControllerManagedBy(mgr).For(&Website{}).Owns(&appsv1.Deployment{})'],
  },
  queue: {
    label: b('Очередь работ', 'Work queue'),
    sub: 'default/blog',
    what: b('Хранит ключи вида «пространство имён/имя», каждый не больше одного раза: десять изменений одного объекта до того, как рабочий освободился, дают один вызов reconcile. Ключ, на котором reconcile вернул ошибку, возвращается в очередь с растущей паузой.', 'Holds keys of the form “namespace/name”, each at most once: ten changes of one object before a worker is free give one reconcile call. A key whose reconcile returned an error comes back with a growing pause.'),
    who: b('Пакет client-go/util/workqueue внутри controller-runtime.', 'The client-go/util/workqueue package inside controller-runtime.'),
    see: ['controller_runtime_reconcile_total', 'workqueue_depth{name="website"}'],
  },
  reconcile: {
    label: 'Reconcile(ctx, default/blog)',
    sub: b('прочитать желаемое → сравнить с тем, что есть → исправить разницу → записать отчёт', 'read the desired state → compare with what exists → fix the difference → write the report'),
    what: b('Функция автора оператора. Получает только ключ, читает объект заново и приводит кластер к spec. Должна давать один результат, сколько бы раз её ни вызвали, и ничего не писать, если менять нечего.', 'The function of the operator’s author. It gets only the key, reads the object again and brings the cluster to spec. It must be idempotent, giving the same result however many times it is called, and write nothing when there is nothing to change.'),
    who: b('Автор оператора.', 'The operator’s author.'),
    see: ['kubectl -n web-system logs deploy/website-operator | grep reconcile'],
  },
  zone: {
    label: b('Зона DNS: ConfigMap dns/zone вместо провайдера', 'DNS zone: the ConfigMap dns/zone standing in for the provider'),
    sub: 'blog.example.com',
    what: b('Внешний ресурс, о котором кластер ничего не знает. Убрать его при удалении Website может только оператор, и чтобы он успел, на Website стоит finalizer.', 'An external resource the cluster knows nothing about. Only the operator can remove it when the Website is deleted, and the finalizer on the Website gives it the chance.'),
    who: b('Оператор, через API провайдера DNS.', 'The operator, through the DNS provider’s API.'),
    see: ['dig +short blog.example.com'],
  },
  lease: {
    label: 'Lease web-system/website-operator',
    what: b('Аренда лидера: из нескольких копий оператора работает та, чьё имя записано в holderIdentity, остальные ждут. Так две копии не правят одни объекты наперегонки.', 'The leader lease: of several copies of the operator the one named in holderIdentity works, the others wait. That way two copies do not race over the same objects.'),
    who: b('Менеджер controller-runtime при включённом LeaderElection.', 'The controller-runtime manager with LeaderElection on.'),
    see: ['kubectl -n web-system get lease website-operator'],
  },
  eWatch: { label: 'list + watch', cardOf: 'informer' },
  eFill: { label: b('копия', 'copy'), cardOf: 'cache' },
  eEvent: { label: b('изменение', 'change'), cardOf: 'handlers' },
  eKey: { label: b('ключ', 'key'), cardOf: 'queue' },
  eTake: { label: b('по одному', 'one at a time'), cardOf: 'queue' },
  eRead: { label: b('чтение', 'read'), cardOf: 'cache' },
  eWrite: { label: 'update · status', cardOf: 'status' },
  eOwn: { label: b('создать, поправить', 'create, fix'), cardOf: 'deploy' },
  eDns: { label: b('запись DNS', 'DNS record'), cardOf: 'zone' },
  eGc: { label: b('удаляет после владельца', 'deletes after the owner'), cardOf: 'gc' },
  eLease: { label: b('продлевает', 'renews'), cardOf: 'lease' },
};
