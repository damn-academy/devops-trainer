// Words of deep.d.api-extension (module 8). The Russian is the builder's
// text, checked against kube-apiserver 1.37.2 (module-08/real/).
import type { Bi } from '../../../core/i18n';
import type { ItemText } from './engine/types';

const b = (ru: string, en: string): Bi => ({ ru, en });

export const text: Record<string, ItemText> = {
  kubectl: {
    label: 'kubectl',
    sub: b('get websites', 'get websites'),
    what: b('Клиент не знает, кто обслуживает вид: он находит группу и версию в списке API, который сервер отдаёт по запросу, и отправляет обычный запрос HTTP по адресу `/apis/<группа>/<версия>/…`.', 'The client does not know who serves a kind: it finds the group and version in the API list the server hands out on request, and sends an ordinary HTTP request to `/apis/<group>/<version>/…`.'),
    who: b('Вы, контроллеры и операторы: любой клиент API.', 'You, controllers and operators: any API client.'),
    see: ['kubectl api-resources --api-group=web.example.com', 'kubectl get --raw /apis/web.example.com/v1'],
  },
  apiserver: {
    label: 'kube-apiserver',
    sub: b('один процесс, три сервера внутри', 'one process, three servers inside'),
    what: b('Внутри одного процесса kube-apiserver работают три сервера, соединённые цепочкой: агрегатор, встроенный API и сервер расширений для CRD. Снаружи это один адрес и один список групп.', 'Inside the one kube-apiserver process three servers work in a chain: the aggregator, the built-in API and the extensions server for CRDs. From outside it is one address and one list of groups.'),
    who: b('Запускается как статический под на узлах управляющего слоя.', 'It runs as a static pod on the control-plane nodes.'),
    see: ['kubectl -n kube-system get pods -l component=kube-apiserver', 'kubectl get --raw /apis'],
  },
  aggregator: {
    label: b('Агрегатор (kube-aggregator)', 'Aggregator (kube-aggregator)'),
    sub: b('по APIService решает, кто ответит', 'decides who answers from the APIService'),
    what: b('Первая станция запроса. Агрегатор собирает общий список групп и версий и для каждого запроса находит объект APIService его группы и версии. Если там Local, запрос идёт внутрь процесса, если указан сервис — агрегатор передаёт запрос по сети другому серверу API.', 'The request’s first station. The aggregator builds the common list of groups and versions and, for every request, finds the APIService of its group and version. If that says Local, the request goes inside the process; if it names a service, the aggregator passes the request over the network to another API server.'),
    who: b('Часть kube-apiserver; включён всегда.', 'Part of kube-apiserver; always on.'),
    see: ['kubectl get apiservices', 'kubectl get apiservice v1.web.example.com -o yaml'],
  },
  apiservices: {
    label: 'APIService',
    sub: 'v1.apps Local · v1.web.example.com Local\nv1beta1.metrics.k8s.io → kube-system/metrics-server',
    what: b('Объект APIService говорит агрегатору, кто обслуживает одну версию одной группы. Для встроенных групп и для групп из CRD сервер создаёт их сам с пометкой Local. Для сервера расширений APIService создаёт тот, кто его устанавливает, и указывает сервис.', 'An APIService object tells the aggregator where one version of one group lives. For the built-in groups and for groups from CRDs the server creates them itself, marked Local. For an extension server whoever installs it creates the APIService and names the service.'),
    who: b('kube-apiserver для своих групп и групп из CRD; установщик сервера расширений для остальных.', 'kube-apiserver for its own groups and the groups of CRDs; the installer of an extension server for the rest.'),
    see: ['kubectl get apiservices', 'kubectl get apiservice v1beta1.metrics.k8s.io -o jsonpath={.spec.service}'],
  },
  core: {
    label: b('Встроенный API', 'Built-in API'),
    sub: b('Pod, Deployment, ConfigMap…', 'Pod, Deployment, ConfigMap…'),
    what: b('Виды, которые собраны в сам kube-apiserver: их схемы и правила написаны на Go и меняются только с новой версией Kubernetes.', 'The kinds compiled into kube-apiserver itself: their schemas and rules are written in Go and change only with a new Kubernetes version.'),
    who: b('Часть kube-apiserver.', 'Part of kube-apiserver.'),
    see: ['kubectl api-resources --api-group=apps'],
  },
  extensions: {
    label: b('Сервер расширений', 'Extensions server'),
    sub: b('apiextensions-apiserver: виды из CRD', 'apiextensions-apiserver: kinds from CRDs'),
    what: b('Сервер, который обслуживает виды, описанные объектами CustomResourceDefinition. Новый CRD он подхватывает за секунды без перезапуска: создаёт адреса, проверку по схеме и правилам CEL, значения по умолчанию и подресурс status.', 'The server that serves kinds described by CustomResourceDefinition objects. It picks up a new CRD within seconds without a restart: it creates the paths, validation by the schema and the CEL rules, the defaults and the status subresource.'),
    who: b('Часть kube-apiserver.', 'Part of kube-apiserver.'),
    see: ['kubectl get crd', 'kubectl explain website.spec'],
  },
  crd: {
    label: 'CRD websites.web.example.com',
    what: b('Описание вида: группа, имена, версии и схема OpenAPI каждой версии. Сервер расширений читает его и начинает обслуживать вид Website.', 'The description of a kind: the group, the names, the versions and the OpenAPI schema of each version. The extensions server reads it and starts serving the Website kind.'),
    who: b('Вы или установщик оператора, командой `kubectl apply`.', 'You or the operator’s installer, with `kubectl apply`.'),
    see: ['kubectl get crd websites.web.example.com -o yaml'],
  },
  chain: {
    label: b('Общая цепочка записи', 'The common write chain'),
    sub: b('права, значения по умолчанию, схема, правила, admission', 'permissions, defaults, schema, rules, admission'),
    what: b('Запрос к своему виду проходит ту же цепочку, что и к встроенному: личность и права RBAC, значения по умолчанию, проверку схемы и правил CEL, вебхуки допуска кластера. Поэтому на свой вид работают и RBAC, и `--dry-run=server`, и `kubectl wait`.', 'A request for your own kind passes the same chain as one for a built-in kind: identity and RBAC permissions, defaults, schema and CEL rule checks, the cluster’s admission webhooks. That is why RBAC, `--dry-run=server` and `kubectl wait` work for your kind too.'),
    who: b('Часть kube-apiserver.', 'Part of kube-apiserver.'),
    see: ['kubectl apply -f blog.yaml --dry-run=server', 'kubectl auth can-i create websites'],
  },
  etcd: {
    label: 'etcd',
    sub: b('/registry/web.example.com/websites/default/blog', '/registry/web.example.com/websites/default/blog'),
    what: b('Свои объекты хранятся в той же etcd, что и встроенные, в версии хранения CRD. Другого хранилища у CRD нет.', 'Custom objects are kept in the same etcd as the built-in ones, in the CRD’s storage version. A CRD has no other storage.'),
    who: b('kube-apiserver пишет, etcd хранит.', 'kube-apiserver writes, etcd keeps.'),
    see: ['kubectl get crd websites.web.example.com -o jsonpath={.status.storedVersions}'],
  },
  extServer: {
    label: b('Сервер расширения API', 'Extension API server'),
    sub: b('metrics-server в kube-system', 'metrics-server in kube-system'),
    what: b('Отдельная программа, которая сама реализует API группы: адреса, проверку, хранение. Так устроены metrics.k8s.io и custom.metrics.k8s.io. Писать такой сервер долго; его выбирают, когда данные не должны лежать в etcd или нужны особые запросы.', 'A separate program that implements a group’s API itself: the paths, the validation, the storage. That is how metrics.k8s.io and custom.metrics.k8s.io work. Writing such a server takes long; it is chosen when the data must not sit in etcd or special requests are needed.'),
    who: b('Устанавливается как обычное приложение вместе со своим APIService.', 'It is installed as an ordinary application together with its APIService.'),
    see: ['kubectl get apiservice v1beta1.metrics.k8s.io', 'kubectl get --raw /apis/metrics.k8s.io/v1beta1/nodes'],
  },
  extData: {
    label: b('Свои данные', 'Its own data'),
    sub: b('в памяти или в своей базе', 'in memory or its own database'),
    what: b('Сервер расширения хранит данные где хочет: metrics-server держит последние замеры в памяти и в etcd ничего не пишет.', 'An extension server keeps data wherever it likes: metrics-server holds the latest samples in memory and writes nothing to etcd.'),
    who: b('Сам сервер расширения.', 'The extension server itself.'),
    see: ['kubectl get --raw /apis/metrics.k8s.io/v1beta1/pods'],
  },
  webhook: {
    label: b('Вебхук преобразования', 'Conversion webhook'),
    sub: b('v1alpha1 ⇄ v1', 'v1alpha1 ⇄ v1'),
    what: b('Если в CRD две версии с разными полями, сервер расширений вызывает эту программу, чтобы переписать объект из версии хранения в запрошенную и обратно. Без вебхука (стратегия None) сервер меняет только apiVersion, и поля, которых нет в схеме другой версии, отсекаются.', 'If a CRD has two versions with different fields, the extensions server calls this program to rewrite the object from the storage version to the requested one and back. Without a webhook (strategy None) the server changes only apiVersion, and fields missing from the other version’s schema are pruned.'),
    who: b('Пишет и разворачивает автор оператора; адрес указан в поле `spec.conversion.webhook` CRD.', 'The operator’s author writes and deploys it; its address is in the CRD field `spec.conversion.webhook`.'),
    see: ['kubectl get crd websites.web.example.com -o jsonpath={.spec.conversion}'],
  },
  eReq: { label: 'HTTPS', what: b('Обычный запрос HTTP к одному адресу kube-apiserver.', 'An ordinary HTTP request to the one kube-apiserver address.'), who: b('kubectl.', 'kubectl.'), see: ['kubectl get websites -v=6'] },
  eLocal: { label: 'Local', cardOf: 'apiservices' },
  eCore: { label: 'Local', cardOf: 'apiservices' },
  eProxy: { label: b('прокси', 'proxy'), what: b('Агрегатор передаёт запрос серверу расширения вместе с именем пользователя, которого уже проверил.', 'The aggregator passes the request on to the extension server together with the user name it has already checked.'), who: b('kube-aggregator.', 'kube-aggregator.'), see: ['kubectl get apiservice v1beta1.metrics.k8s.io -o yaml'] },
  eOwn: { label: b('хранит сам', 'keeps it itself'), cardOf: 'extData' },
  eChain: { label: b('та же цепочка', 'the same chain'), cardOf: 'chain' },
  eCoreChain: { label: b('цепочка', 'chain'), cardOf: 'chain' },
  eStore: { label: b('запись', 'write'), cardOf: 'etcd' },
  eConvert: { label: 'ConversionReview', cardOf: 'webhook' },
};
