// Task "expose": give the copies of a web server one stable address and
// route outside traffic to it, from the v1beta1 Service of 2014 to the
// Gateway API. Stops and sources: data/tasks-stops.ts. Errors recorded on
// builds: v0.4 (createExternalLoadBalancer without a cloud provider) and
// v1.16 (Ingress in networking.k8s.io/v1) and v1.20 (EndpointSlice in v1); see the test
// "the recorded errors match what the builds printed".

import { bi } from '../../../core/i18n';
import type { Goal, Task, TaskCommand, TaskFile } from './types';

const K = 'https://github.com/kubernetes/kubernetes';
const W = 'https://github.com/kubernetes/website/blob';
const web = { app: 'web' };

const rcV1beta1: TaskFile = {
  name: 'rc.json',
  body: JSON.stringify({
    kind: 'ReplicationController', apiVersion: 'v1beta1', id: 'web', labels: web,
    desiredState: {
      replicas: 2, replicaSelector: web,
      podTemplate: { labels: web, desiredState: { manifest: { version: 'v1beta1', id: 'web', containers: [{ name: 'web', image: 'nginx', ports: [{ containerPort: 80 }] }] } } },
    },
  }, null, 2) + '\n',
};

const serviceV1beta1 = (extra: Record<string, unknown>): TaskFile => ({
  name: 'service.json',
  body: JSON.stringify({ kind: 'Service', apiVersion: 'v1beta1', id: 'web', labels: web, port: 8080, containerPort: 80, selector: web, ...extra }, null, 2) + '\n',
});

const rcV1beta3: TaskFile = {
  name: 'rc.json',
  body: JSON.stringify({
    kind: 'ReplicationController', apiVersion: 'v1beta3', metadata: { name: 'web', labels: web },
    spec: { replicas: 2, selector: web, template: { metadata: { labels: web }, spec: { containers: [{ name: 'web', image: 'nginx', ports: [{ containerPort: 80 }] }] } } },
  }, null, 2) + '\n',
};

const serviceV1beta3: TaskFile = {
  name: 'service.json',
  body: JSON.stringify({
    kind: 'Service', apiVersion: 'v1beta3', metadata: { name: 'web', labels: web },
    spec: { type: 'NodePort', selector: web, ports: [{ port: 8080, targetPort: 80 }] },
  }, null, 2) + '\n',
};

const deploymentYaml = (apiVersion: string, selector: boolean): TaskFile => ({
  name: 'web.yaml',
  body: `apiVersion: ${apiVersion}
kind: Deployment
metadata:
  name: web
  labels:
    app: web
spec:
  replicas: 2
${selector ? `  selector:
    matchLabels:
      app: web
` : ''}  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
      - name: web
        image: nginx
        ports:
        - containerPort: 80
`,
});

const rcYaml: TaskFile = {
  name: 'web.yaml',
  body: `apiVersion: v1
kind: ReplicationController
metadata:
  name: web
  labels:
    app: web
spec:
  replicas: 2
  selector:
    app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
      - name: web
        image: nginx
        ports:
        - containerPort: 80
`,
};

const ingressV1beta1: TaskFile = {
  name: 'ingress.yaml',
  body: `apiVersion: extensions/v1beta1
kind: Ingress
metadata:
  name: web
spec:
  rules:
  - host: web.example.com
    http:
      paths:
      - path: /
        backend:
          serviceName: web
          servicePort: 80
`,
};

const ingressV1: TaskFile = {
  name: 'ingress.yaml',
  body: `apiVersion: networking.k8s.io/v1
kind: IngressClass
metadata:
  name: nginx
spec:
  controller: k8s.io/ingress-nginx
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: web
spec:
  ingressClassName: nginx
  rules:
  - host: web.example.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: web
            port:
              number: 80
`,
};

// Gateway API v1.0 ships its CRDs as standard-install.yaml of the release.
// The sandbox has no internet access, so this file declares the same three
// kinds with an open schema; the real file adds the full validation schema.
// Groups ending in k8s.io are protected: the API server rejects a CRD in such
// a group without the api-approved.kubernetes.io annotation, so the file
// carries the same annotations as standard-install.yaml of v1.0.0.
const crd = (kind: string, plural: string, scope: 'Namespaced' | 'Cluster') => `apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: ${plural}.gateway.networking.k8s.io
  annotations:
    api-approved.kubernetes.io: https://github.com/kubernetes-sigs/gateway-api/pull/2466
    gateway.networking.k8s.io/bundle-version: v1.0.0
    gateway.networking.k8s.io/channel: standard
spec:
  group: gateway.networking.k8s.io
  scope: ${scope}
  names:
    kind: '${kind}'
    plural: ${plural}
    singular: ${kind.toLowerCase()}
    listKind: ${kind}List
  versions:
  - name: v1
    served: true
    storage: true
    schema:
      openAPIV3Schema:
        type: object
        x-kubernetes-preserve-unknown-fields: true
`;

const gatewayCrds: TaskFile = {
  name: 'gateway-api-crds.yaml',
  body: [crd('GatewayClass', 'gatewayclasses', 'Cluster'), crd('Gateway', 'gateways', 'Namespaced'), crd('HTTPRoute', 'httproutes', 'Namespaced')].join('---\n'),
};

const gatewayRoute: TaskFile = {
  name: 'gateway.yaml',
  body: `apiVersion: gateway.networking.k8s.io/v1
kind: GatewayClass
metadata:
  name: example
spec:
  controllerName: example.com/gateway-controller
---
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: web
spec:
  gatewayClassName: example
  listeners:
  - name: http
    protocol: HTTP
    port: 80
---
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: web
spec:
  parentRefs:
  - name: web
  hostnames:
  - web.example.com
  rules:
  - matches:
    - path:
        type: PathPrefix
        value: /
    backendRefs:
    - name: web
      port: 80
`,
};

const svcGoal: Goal = { id: 'service', text: bi('В кластере есть сервис web.', 'The cluster has a service named web.'), check: { type: 'exists', kind: 'Service', name: 'web' } };
const podsGoal: Goal = { id: 'pods', text: bi('Работают не меньше двух подов с меткой app=web.', 'At least two pods labelled app=web are running.'), check: { type: 'running', labels: web, count: 2, atLeast: true } };
/** The endpoints controller found the copies: the service has their addresses (API v1). */
const endpointsGoal: Goal = { id: 'endpoints', text: bi('Сервис web нашёл копии: в его объекте Endpoints не меньше двух адресов подов.', 'The web service found the copies: its Endpoints object holds at least two pod addresses.'), check: { type: 'length', kind: 'Endpoints', name: 'web', namespace: 'default', path: 'subsets.0.addresses', atLeast: 2 } };
const nodePortGoal: Goal = { id: 'nodeport', text: bi('У сервиса web тип NodePort, и он открыт на порту каждого узла.', 'The web service is of type NodePort and open on a port of every node.'), check: { type: 'field', kind: 'Service', name: 'web', namespace: 'default', path: 'spec.type', equals: 'NodePort' } };

const v1Deploy: TaskCommand[] = [
  { cmd: 'kubectl create -f ~/web.yaml', goal: 'pods', note: bi('создаёт две копии веб-сервера', 'creates two copies of the web server') },
  { cmd: 'kubectl expose deployment web --port=80 --type=NodePort', goal: 'service', note: bi('создаёт сервис web с адресом внутри кластера и портом на каждом узле', 'creates the web service with an address inside the cluster and a port on every node') },
];
const getSvc: TaskCommand = { cmd: 'kubectl get services', note: bi('показывает сервисы, их адреса и порты', 'shows the services with their addresses and ports') };

export const EXPOSE: Task = {
  id: 'expose',
  title: bi('Дать веб-серверу постоянный адрес и пустить к нему трафик снаружи', 'Give a web server a stable address and let outside traffic reach it'),
  situation: bi(
    'Две копии веб-сервера работают в кластере, но у каждого пода свой адрес, и этот адрес меняется, когда под пересоздают. Соседним приложениям нужен один адрес, который не меняется, а пользователям нужен вход в кластер снаружи по имени сайта.',
    'Two copies of a web server run in the cluster, but every pod has its own address, and the address changes when the pod is recreated. Neighbouring applications need one address that stays the same, and users need a way into the cluster from outside by the site’s name.',
  ),
  features: ['service', 'service-external-lb-flag', 'service-cluster-ip', 'service-types', 'ingress', 'ingress-class', 'endpoints', 'endpoint-slices', 'gateway-api'],
  stops: [
    {
      version: 'v0.2',
      title: bi('Service в v1beta1 с портом и селектором', 'A v1beta1 Service with a port and a selector'),
      explain: bi(
        'Сервис в API v1beta1 описывается плоским объектом: id, порт port, на котором его слушает прокси на каждом узле, порт контейнера containerPort и селектор меток, по которому сервис находит поды. Собственного IP-адреса у сервиса ещё нет: приложения обращаются к прокси своего узла по номеру порта, а прокси пересылает запрос одному из подов. Внешний балансировщик включается флагом createExternalLoadBalancer, но API-сервер выполняет такой запрос только тогда, когда кластер запущен в облаке и знает своего облачного провайдера.',
        'A service in the v1beta1 API is a flat object: an id, the port that the proxy on every node listens on, the containerPort and a label selector that finds the pods. The service has no IP address of its own yet: applications reach the proxy of their node by the port number, and the proxy forwards the request to one of the pods. An external load balancer is turned on with the createExternalLoadBalancer flag, but the API server carries out such a request only when the cluster runs in a cloud and knows its cloud provider.',
      ),
      files: [rcV1beta1, serviceV1beta1({})],
      commands: [
        { cmd: 'kubecfg -c ~/rc.json create replicationControllers', goal: 'pods', note: bi('создаёт контроллер, который держит две копии веб-сервера', 'creates a controller that keeps two copies of the web server') },
        { cmd: 'kubecfg -c ~/service.json create services', goal: 'service', note: bi('создаёт сервис web на порту 8080', 'creates the web service on port 8080') },
        { cmd: 'kubecfg list services', note: bi('показывает сервисы, их селекторы и порты', 'shows the services with their selectors and ports') },
        { cmd: 'kubecfg list pods', note: bi('показывает поды и узлы, на которых они работают', 'shows the pods and the nodes they run on') },
      ],
      goals: [svcGoal, podsGoal],
      easier: bi(
        'До Kubernetes адреса копий приходилось вписывать в конфигурацию балансировщика руками. Сервис сам находит копии по меткам, поэтому новая копия начинает получать трафик без правки конфигурации.',
        'Before Kubernetes the addresses of the copies were written into a load balancer’s configuration by hand. A service finds the copies by their labels, so a new copy starts receiving traffic without a configuration change.',
      ),
      docs: [
        { label: bi('Поля Service в API v1beta1 (v0.4)', 'Service fields in the v1beta1 API (v0.4)'), url: `${K}/blob/v0.4/pkg/api/v1beta1/types.go` },
        { label: bi('Сервисы в документации v0.4', 'Services in the v0.4 docs'), url: `${K}/blob/v0.5/docs/services.md` },
      ],
    },
    {
      version: 'v0.5',
      title: bi('Сервис получает виртуальный IP-адрес', 'A service gets a virtual IP address'),
      explain: bi(
        'С v0.5 API-сервер выдаёт каждому сервису виртуальный адрес из отдельного диапазона и записывает его в поле portalIP. Прокси на узлах перехватывает обращения к этому адресу и пересылает их подам, так что приложения больше не зависят от номера порта на узле. Объект по-прежнему в формате v1beta1, а создаёт его новая утилита kubectl.',
        'From v0.5 the API server gives every service a virtual address from a separate range and records it in the portalIP field. The proxy on the nodes intercepts connections to this address and forwards them to the pods, so applications no longer depend on a port number on the node. The object is still in the v1beta1 format, and the new kubectl tool creates it.',
      ),
      files: [rcV1beta1, serviceV1beta1({})],
      commands: [
        { cmd: 'kubectl create -f ~/rc.json', goal: 'pods', note: bi('создаёт контроллер с двумя копиями', 'creates the controller with two copies') },
        { cmd: 'kubectl create -f ~/service.json', goal: 'service', note: bi('создаёт сервис web; адрес ему выдаёт API-сервер', 'creates the web service; the API server assigns its address') },
        { cmd: 'kubectl get services', goal: 'portal', note: bi('показывает сервисы и их виртуальные адреса в столбце IP', 'shows the services and their virtual addresses in the IP column') },
      ],
      // Solved on its build by the e2e run of 2026-12-16. The IP column
      // comes from the tag's pkg/kubectl/resource_printer.go.
      goals: [svcGoal, podsGoal, { id: 'portal', text: bi('У сервиса web есть виртуальный IP-адрес.', 'The web service has a virtual IP address.'), check: { type: 'output', cmd: 'kubectl get services', matches: 'web\\s.*\\d+\\.\\d+\\.\\d+\\.\\d+' } }],
      easier: bi(
        'Приложению достаточно одного адреса сервиса: его не нужно сочетать с портом узла, и он не меняется, пока сервис существует.',
        'An application needs only the service’s address: it is not combined with a node port, and it stays the same as long as the service exists.',
      ),
      docs: [
        { label: bi('Поле portalIP в API v1beta1 (v0.5)', 'The portalIP field in the v1beta1 API (v0.5)'), url: `${K}/blob/v0.5/pkg/api/v1beta1/types.go` },
        { label: bi('Список изменений v0.5', 'The v0.5 release notes'), url: `${K}/releases/tag/v0.5` },
      ],
    },
    {
      version: 'v0.18',
      title: bi('Поле type в v1beta3: ClusterIP, NodePort, LoadBalancer', 'The type field in v1beta3: ClusterIP, NodePort, LoadBalancer'),
      explain: bi(
        'В API v1beta3 объект разделён на metadata и spec, а у сервиса появилось поле type. Тип ClusterIP оставляет сервис доступным только изнутри кластера, NodePort вдобавок открывает один и тот же порт на каждом узле, а LoadBalancer просит облако поставить перед этими портами внешний балансировщик. Тип NodePort работает и без облака, поэтому в песочнице берём его.',
        'In the v1beta3 API an object is split into metadata and spec, and a service gained the type field. The ClusterIP type keeps the service reachable only from inside the cluster, NodePort also opens the same port on every node, and LoadBalancer asks the cloud to put an external load balancer in front of those ports. NodePort works without a cloud, so the sandbox uses it.',
      ),
      files: [rcV1beta3, serviceV1beta3],
      commands: [
        { cmd: 'kubectl create -f ~/rc.json', goal: 'pods', note: bi('создаёт контроллер с двумя копиями', 'creates the controller with two copies') },
        { cmd: 'kubectl create -f ~/service.json', goal: 'service', note: bi('создаёт сервис web типа NodePort', 'creates the web service of type NodePort') },
        getSvc,
      ],
      // Solved on its build by the e2e run of 2026-12-16. The field names come from the
      // tag's pkg/api/v1beta3/types.go (ServiceSpec.Type, ServicePort.NodePort).
      goals: [svcGoal, podsGoal],
      // Recorded on tm-v0.4-native (kubecfg create services); v0.5 has the same
      // message in pkg/registry/service/rest.go, and the v0.5 build reproduces it.
      failsBefore: {
        version: 'v0.5',
        cmd: 'kubectl create -f ~/service.json',
        files: [serviceV1beta1({ createExternalLoadBalancer: true })],
        expect: 'requested an external service, but no cloud provider supplied',
        explain: bi(
          'В v0.5 снаружи к сервису можно было попасть только через облачный балансировщик, и API-сервер без облачного провайдера отклонял такой сервис. С v0.6 адреса узлов можно было перечислить в поле publicIPs, но их приходилось вписывать в каждый сервис руками; тип NodePort открыл порт на всех узлах сам.',
          'In v0.5 a service could be reached from outside only through a cloud load balancer, and an API server without a cloud provider rejected such a service. From v0.6 the nodes’ addresses could be listed in the publicIPs field, but they had to be written into every service by hand; the NodePort type opened the port on every node by itself.',
        ),
      },
      easier: bi(
        'Кластер на собственном железе получил вход снаружи: тип NodePort открывает порт на каждом узле, и перед узлами можно поставить любой балансировщик.',
        'A cluster on its own hardware got a way in from outside: the NodePort type opens a port on every node, and any load balancer can stand in front of the nodes.',
      ),
      docs: [
        { label: bi('ServiceSpec в API v1beta3 (v0.18)', 'ServiceSpec in the v1beta3 API (v0.18)'), url: `${K}/blob/v0.18.0/pkg/api/v1beta3/types.go` },
        { label: bi('Сервисы в документации v0.18', 'Services in the v0.18 docs'), url: `${K}/blob/v0.18.0/docs/services.md` },
      ],
    },
    {
      version: 'v1.0',
      title: bi('kubectl expose и стабильный API v1', 'kubectl expose and the stable v1 API'),
      explain: bi(
        'В v1.0 сервис входит в стабильный API v1: поле portalIP в нём называется clusterIP, а publicIPs переименовано в deprecatedPublicIPs и объявлено устаревшим. Манифест для сервиса писать не обязательно: команда kubectl expose (она есть с v0.11, флаг --type у неё с v0.18) берёт селектор у существующего контроллера репликации и создаёт сервис с тем же селектором. Флаг --type задаёт тип сервиса, а флаг --port задаёт порт, на котором сервис принимает соединения.',
        'In v1.0 a service is part of the stable v1 API: its portalIP field is called clusterIP, and publicIPs is renamed deprecatedPublicIPs and deprecated. A service does not need a manifest: the kubectl expose command (present since v0.11, with the --type flag since v0.18) takes the selector from an existing replication controller and creates a service with the same selector. The --type flag sets the service type, and the --port flag sets the port the service accepts connections on.',
      ),
      files: [rcYaml],
      commands: [
        { cmd: 'kubectl create -f ~/web.yaml', goal: 'pods', note: bi('создаёт контроллер репликации с двумя копиями', 'creates a replication controller with two copies') },
        { cmd: 'kubectl expose rc web --port=80 --type=NodePort', goal: 'service', note: bi('создаёт сервис web с селектором контроллера', 'creates the web service with the controller’s selector') },
        getSvc,
      ],
      goals: [svcGoal, podsGoal, endpointsGoal, nodePortGoal],
      easier: bi(
        'Селектор больше не переписывают руками из контроллера в сервис: kubectl expose копирует его сам, и сервис не может разойтись с подами из-за опечатки.',
        'The selector is no longer copied from the controller to the service by hand: kubectl expose copies it itself, so a typo cannot separate the service from its pods.',
      ),
      docs: [
        { label: bi('Команда kubectl expose в v1.0', 'The kubectl expose command in v1.0'), url: `${K}/blob/v1.0.0/pkg/kubectl/cmd/expose.go` },
        { label: bi('Сервисы в документации v1.0', 'Services in the v1.0 docs'), url: `${K}/blob/v1.0.0/docs/services.md` },
      ],
    },
    {
      version: 'v1.1',
      title: bi('Ingress в extensions/v1beta1', 'Ingress in extensions/v1beta1'),
      explain: bi(
        'Сервис типа NodePort даёт по порту на каждое приложение, а сайту нужен один вход по имени хоста. Объект Ingress в группе extensions/v1beta1 описывает правила: запросы к web.example.com с путём / идут на сервис web. Сами правила исполняет контроллер Ingress, например nginx, который ставят в кластер отдельно; в песочнице его нет, поэтому объект создаётся, но трафик по нему никто не ведёт.',
        'A NodePort service gives each application a port of its own, while a site needs one way in by host name. The Ingress object in the extensions/v1beta1 group describes the rules: requests to web.example.com with the path / go to the web service. An Ingress controller, such as nginx, installed in the cluster separately, carries out the rules; the sandbox has none, so the object is created but nothing routes traffic by it.',
      ),
      files: [rcYaml, ingressV1beta1],
      commands: [
        { cmd: 'kubectl create -f ~/web.yaml', goal: 'pods', note: bi('создаёт контроллер репликации с двумя копиями', 'creates a replication controller with two copies') },
        { cmd: 'kubectl expose rc web --port=80', goal: 'service', note: bi('создаёт сервис web с адресом внутри кластера', 'creates the web service with an address inside the cluster') },
        { cmd: 'kubectl create -f ~/ingress.yaml', goal: 'ingress', note: bi('создаёт правило: web.example.com ведёт на сервис web', 'creates the rule: web.example.com leads to the web service') },
        { cmd: 'kubectl get ingress', note: bi('показывает правила Ingress и их хосты', 'shows the Ingress rules and their hosts') },
      ],
      goals: [svcGoal, podsGoal, endpointsGoal, { id: 'ingress', text: bi('В кластере есть Ingress web.', 'The cluster has an Ingress named web.'), check: { type: 'exists', kind: 'Ingress', name: 'web' } }],
      easier: bi(
        'Теперь многие сайты делят один вход и один адрес: правила маршрутизации по имени хоста и пути лежат в API рядом с сервисами, а не в конфигурации внешнего балансировщика.',
        'Many sites now share one entry point and one address: the routing rules by host name and path live in the API next to the services, not in an external load balancer’s configuration.',
      ),
      docs: [
        { label: bi('Ingress в документации v1.1', 'Ingress in the v1.1 docs'), url: `${K}/blob/v1.1.1/docs/user-guide/ingress.md` },
        { label: bi('Список изменений v1.1', 'The v1.1 release notes'), url: `${K}/releases/tag/v1.1.1` },
      ],
    },
    {
      version: 'v1.19',
      title: bi('Ingress и IngressClass в networking.k8s.io/v1', 'Ingress and IngressClass in networking.k8s.io/v1'),
      explain: bi(
        'В v1.19 Ingress стал стабильным в группе networking.k8s.io/v1. Серверная часть маршрута теперь задаётся вложенным полем backend.service с именем и портом, у каждого пути обязателен pathType, а контроллер, который исполняет правила, выбирается полем ingressClassName, указывающим на объект IngressClass, вместо прежней аннотации kubernetes.io/ingress.class. Копии приложения на этой остановке держит Deployment, а сервис для него создаёт та же команда kubectl expose.',
        'In v1.19 Ingress became stable in the networking.k8s.io/v1 group. A route’s backend is now set with the nested backend.service field holding a name and a port, every path needs a pathType, and the controller that carries out the rules is chosen with the ingressClassName field, which points to an IngressClass object, in place of the old kubernetes.io/ingress.class annotation. A Deployment keeps the application here, and the same kubectl expose command creates its service.',
      ),
      files: [deploymentYaml('apps/v1', true), ingressV1],
      commands: [
        ...v1Deploy,
        { cmd: 'kubectl create -f ~/ingress.yaml', goal: 'class', note: bi('создаёт класс nginx и правило Ingress, которое на него ссылается', 'creates the nginx class and an Ingress rule that refers to it') },
        { cmd: 'kubectl get ingress', note: bi('показывает правила, их класс и хосты', 'shows the rules with their class and hosts') },
      ],
      goals: [
        svcGoal, podsGoal, endpointsGoal, nodePortGoal,
        { id: 'class', text: bi('В кластере есть IngressClass nginx.', 'The cluster has an IngressClass named nginx.'), check: { type: 'exists', kind: 'IngressClass', name: 'nginx' } },
        { id: 'ingress', text: bi('Ingress web выбирает класс nginx полем ingressClassName.', 'The web Ingress chooses the nginx class with the ingressClassName field.'), check: { type: 'field', kind: 'Ingress', name: 'web', namespace: 'default', path: 'spec.ingressClassName', equals: 'nginx' } },
      ],
      failsBefore: {
        version: 'v1.16',
        cmd: 'kubectl create -f ~/ingress.yaml',
        expect: 'no matches for kind "IngressClass" in version "networking\\.k8s\\.io/v1"',
        explain: bi(
          'В v1.16 Ingress обслуживается только в бета-группах, а объекта IngressClass ещё нет: он появился в v1.18. kubectl не находит в API-сервере ни IngressClass, ни Ingress в версии networking.k8s.io/v1 и ничего не создаёт.',
          'In v1.16 Ingress is served only from beta groups, and the IngressClass object does not exist yet: it appeared in v1.18. kubectl finds neither IngressClass nor Ingress in version networking.k8s.io/v1 on the API server and creates nothing.',
        ),
      },
      easier: bi(
        'В одном кластере могут работать несколько контроллеров Ingress, и класс в спецификации однозначно говорит, какой из них исполняет правило; с тех пор формат Ingress не менялся.',
        'One cluster can run several Ingress controllers, and the class in the spec states unambiguously which of them carries out a rule; the Ingress format has stayed the same in every version since.',
      ),
      docs: [
        { label: bi('Ingress в документации v1.19', 'Ingress in the v1.19 docs'), url: `${W}/release-1.19/content/en/docs/concepts/services-networking/ingress.md` },
        { label: bi('Какие версии Ingress убраны в v1.22', 'Ingress versions removed in v1.22'), url: 'https://kubernetes.io/docs/reference/using-api/deprecation-guide/#ingress-v122' },
      ],
    },
    {
      version: 'v1.21',
      title: bi('EndpointSlice в discovery.k8s.io/v1', 'EndpointSlice in discovery.k8s.io/v1'),
      explain: bi(
        'Адреса подов, к которым ведёт сервис, раньше хранились в одном объекте Endpoints, и при тысячах подов каждое изменение пересылало весь список всем узлам. В v1.21 стал стабильным EndpointSlice из группы discovery.k8s.io/v1: контроллер раскладывает адреса по нескольким небольшим объектам и помечает каждый меткой kubernetes.io/service-name. Создавать EndpointSlice руками не нужно, его ведёт контроллер, а посмотреть его можно командой kubectl get endpointslices.',
        'The addresses of the pods behind a service used to be stored in one Endpoints object, and with thousands of pods every change sent the whole list to every node. In v1.21 EndpointSlice from the discovery.k8s.io/v1 group became stable: a controller spreads the addresses over several small objects and labels each with kubernetes.io/service-name. Nobody creates an EndpointSlice by hand, the controller maintains it, and kubectl get endpointslices shows it.',
      ),
      files: [deploymentYaml('apps/v1', true), ingressV1],
      commands: [
        ...v1Deploy,
        { cmd: 'kubectl get endpointslices.v1.discovery.k8s.io -l kubernetes.io/service-name=web', goal: 'slice', note: bi('показывает части списка адресов сервиса web в стабильной версии API', 'shows the slices of the web service’s address list in the stable API version') },
        { cmd: 'kubectl create -f ~/ingress.yaml', note: bi('создаёт класс nginx и правило Ingress', 'creates the nginx class and the Ingress rule') },
      ],
      goals: [
        svcGoal, podsGoal, endpointsGoal, nodePortGoal,
        { id: 'slice', text: bi('Контроллер создал EndpointSlice для сервиса web.', 'The controller created an EndpointSlice for the web service.'), check: { type: 'exists', kind: 'EndpointSlice', labels: { 'kubernetes.io/service-name': 'web' } } },
      ],
      failsBefore: {
        version: 'v1.20',
        cmd: 'kubectl get endpointslices.v1.discovery.k8s.io',
        files: [],
        expect: 'the server doesn\'t have a resource type "endpointslices"',
        explain: bi(
          'В v1.20 EndpointSlice ещё в бета-версии и обслуживается только в группе discovery.k8s.io/v1beta1. Когда kubectl просит его в стабильной версии v1, API-сервер отвечает, что такого типа ресурсов не знает.',
          'In v1.20 EndpointSlice is still beta and is served only from the discovery.k8s.io/v1beta1 group. When kubectl asks for it in the stable v1 version, the API server answers that it does not know this resource type.',
        ),
      },
      easier: bi(
        'Большой сервис перестал нагружать control plane: при смене одного пода узлы получают только изменившуюся часть списка адресов.',
        'A large service no longer puts a heavy load on the control plane: when one pod changes, the nodes receive only the slice of the address list that changed.',
      ),
      docs: [
        { label: bi('EndpointSlice в документации v1.21', 'EndpointSlice in the v1.21 docs'), url: `${W}/release-1.21/content/en/docs/concepts/services-networking/endpoint-slices.md` },
        { label: bi('Список изменений v1.21', 'The v1.21 changelog'), url: `${K}/blob/master/CHANGELOG/CHANGELOG-1.21.md` },
      ],
    },
    {
      version: 'v1.28',
      title: bi('Gateway API: Gateway и HTTPRoute из CRD', 'Gateway API: Gateway and HTTPRoute from CRDs'),
      explain: bi(
        'Gateway API не входит в сам Kubernetes. Это отдельный проект SIG Network, который ставят в кластер набором CRD. Версия 1.0 со стабильными Gateway и HTTPRoute вышла 31 октября 2023 года, когда новейшей была версия Kubernetes v1.28. Роли в нём разделены: администратор кластера описывает класс и Gateway, то есть сам вход со слушателями, а команда приложения описывает HTTPRoute, который подключается к Gateway и ведёт запросы на сервис. В настоящем кластере CRD ставят командой kubectl apply -f с файлом standard-install.yaml из версии v1.0.0. У песочницы нет доступа в интернет, поэтому файл gateway-api-crds.yaml объявляет три нужных здесь типа из четырёх (без ReferenceGrant) со схемой, которая принимает любые поля, без полной проверки.',
        'Gateway API is not part of Kubernetes itself: it is a separate SIG Network project installed in a cluster as a set of CRDs, and version 1.0, with Gateway and HTTPRoute stable, was released on 31 October 2023, while Kubernetes v1.28 was current. It separates roles: the cluster administrator describes the class and the Gateway, the entry point with its listeners, and the application team describes an HTTPRoute that attaches to the Gateway and sends requests to the service. In a real cluster the CRDs are installed with kubectl apply -f and the standard-install.yaml file of the v1.0.0 release; the sandbox has no internet access, so gateway-api-crds.yaml declares the three of its four kinds needed here (without ReferenceGrant) with a schema that accepts any fields (x-kubernetes-preserve-unknown-fields), without full validation.',
      ),
      files: [deploymentYaml('apps/v1', true), gatewayCrds, gatewayRoute],
      commands: [
        ...v1Deploy,
        { cmd: 'kubectl apply -f ~/gateway-api-crds.yaml', goal: 'gateway', note: bi('регистрирует типы GatewayClass, Gateway и HTTPRoute', 'registers the GatewayClass, Gateway and HTTPRoute kinds') },
        { cmd: 'kubectl wait --for=condition=Established crd/gatewayclasses.gateway.networking.k8s.io crd/gateways.gateway.networking.k8s.io crd/httproutes.gateway.networking.k8s.io', goal: 'gateway', note: bi('ждёт, пока API-сервер начнёт обслуживать новые типы; без этого следующая команда может не найти их', 'waits until the API server serves the new kinds; without it the next command may not find them') },
        { cmd: 'kubectl create -f ~/gateway.yaml', goal: 'gateway', note: bi('создаёт класс, вход и маршрут на сервис web', 'creates the class, the entry point and a route to the web service') },
        { cmd: 'kubectl get httproutes', note: bi('показывает маршруты и их хосты', 'shows the routes and their hosts') },
      ],
      goals: [
        svcGoal, podsGoal, endpointsGoal, nodePortGoal,
        { id: 'gateway', text: bi('В кластере есть Gateway web.', 'The cluster has a Gateway named web.'), check: { type: 'exists', kind: 'Gateway', name: 'web' } },
        { id: 'route', text: bi('HTTPRoute web подключён к Gateway web.', 'The web HTTPRoute is attached to the web Gateway.'), check: { type: 'field', kind: 'HTTPRoute', name: 'web', namespace: 'default', path: 'spec.parentRefs.0.name', equals: 'web' } },
      ],
      easier: bi(
        'Правила маршрута больше не держатся на аннотациях конкретного контроллера: веса, заголовки и разделение трафика описаны в самом API, а вход в кластер администратор настраивает объектом Gateway, и команды приложений подключают к нему свои HTTPRoute.',
        'Route rules no longer depend on one controller’s annotations: weights, headers and traffic splitting are part of the API itself, and the administrator configures the cluster’s entry point with a Gateway, while application teams attach their own HTTPRoutes to it.',
      ),
      docs: [
        { label: bi('Gateway API 1.0 в блоге Kubernetes', 'Gateway API 1.0 on the Kubernetes blog'), url: 'https://kubernetes.io/blog/2023/10/31/gateway-api-ga/' },
        { label: bi('Gateway API v1.0.0 на GitHub', 'Gateway API v1.0.0 on GitHub'), url: 'https://github.com/kubernetes-sigs/gateway-api/releases/tag/v1.0.0' },
      ],
    },
  ],
};
