// Module 9, lesson 3 «Внутри своего кластера». The kubeconfig of cluster
// front from tenantsecrets (NOTES.txt of the kubernetes chart: secret
// `<release>-admin-kubeconfig`, key `super-admin.conf`; the four keys of the
// Kamaji admin kubeconfig), choosing the cluster with --kubeconfig, KUBECONFIG
// and contexts, administrator rights inside the cluster against the rights of
// a tenant (golden 09-access-levels.txt), and the cluster addons: always on
// (cilium, coredns, metrics-server, and the CSI driver on LINSTOR storage)
// and turned on with `enabled: true` (ingress-nginx, cert-manager, Gateway
// API, monitoring agents, Velero, GPU Operator). Facts:
// packages/apps/kubernetes (NOTES.txt, values.yaml addons,
// templates/helmreleases/*.yaml: conditions and target namespaces).

// Node names in the printed `get nodes` are illustrative: Cluster API
// generates the suffixes from the MachineDeployment kubernetes-front-workers.

import { bi } from '../../../../core/i18n';
import type { QuizItem } from '../../../../core/types';
import { S, figure, lesson, mcq, options, quiz, src, summary, text } from './shared';

export const INSIDE_CLUSTER_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m9-addon-values',
    bi(
      'В кластере front включено дополнение ingress-nginx, и команде нужны три реплики его контроллера вместо стандартного числа. Как это сделать так, чтобы значение сохранилось после обновлений платформы?',
      'The front cluster has the ingress-nginx addon turned on, and the team needs three replicas of its controller instead of the default number. How is this done so that the value survives platform upgrades?',
    ),
    options(
      [bi('Записать число реплик в `valuesOverride` дополнения в приложении `front`', 'Put the replica count into the addon’s `valuesOverride` in the `front` application'), bi('Платформа передаёт `valuesOverride` чарту дополнения поверх своих значений при каждой установке и обновлении.', 'The platform passes `valuesOverride` to the addon’s chart on top of its own values at every install and upgrade.')],
      [bi('Выполнить `kubectl scale` для контроллера в кластере front', 'Run `kubectl scale` on the controller in the front cluster'), bi('Ручная правка не записана в значениях дополнения, и Helm вернёт число реплик из чарта при следующем обновлении дополнения.', 'A manual change is not recorded in the addon’s values, and Helm brings back the chart’s replica count at the next upgrade of the addon.')],
      [bi('Попросить платформенную команду поменять чарт дополнения для всех', 'Ask the platform team to change the addon’s chart for everyone'), bi('Менять общий чарт не нужно, потому что для одного кластера значения задают в `valuesOverride`.', 'There is no need to change the shared chart: values for one cluster go into `valuesOverride`.')],
    ),
    ['cozy.cluster-addons'],
  ),
  {
    id: 'cozy.q.c1-m9-kubeconfig',
    kind: 'fill-command',
    prompt: bi('Допишите команду, которая сохраняет kubeconfig кластера front тенанта academy в файл `front.kubeconfig`.', 'Complete the command that saves the kubeconfig of the front cluster of the academy tenant to the `front.kubeconfig` file.'),
    template: "kubectl get tenantsecret -n tenant-academy ___ -o jsonpath='{.data.super-admin\\.conf}' | base64 -d > front.kubeconfig",
    answers: ['kubernetes-front-admin-kubeconfig'],
    misconceptions: [
      { match: '^front-admin-kubeconfig$', why: bi('Имя секрета начинается с имени релиза приложения, а релиз кластера front называется `kubernetes-front`.', 'The secret’s name starts with the name of the application’s release, and the release of the front cluster is called `kubernetes-front`.') },
      { match: 'kubeconfig-tenant-academy', why: bi('Этот секрет даёт доступ к кластеру платформы от имени тенанта, а не к кластеру front.', 'This secret gives access to the platform cluster on behalf of the tenant, not to the front cluster.') },
      { match: '^kubernetes-front$', why: bi('Так называется релиз кластера, а секрет с kubeconfig получает к этому имени суффикс `-admin-kubeconfig`.', 'That is the name of the cluster’s release, and the secret with the kubeconfig adds the suffix `-admin-kubeconfig` to it.') },
    ],
    concepts: ['cozy.cluster-kubeconfig', 'cozy.tenantsecrets'],
  } as QuizItem,
  {
    id: 'cozy.q.c1-m9-rights',
    kind: 'multi',
    prompt: bi('Разработчик команды «Заказы» вписан в `oidc.users` кластера front с ролью `admin` и вошёл через `kubectl oidc-login`. Что он может сделать в кластере?', 'A developer of the Orders team is listed in `oidc.users` of the front cluster with the `admin` role and signed in through `kubectl oidc-login`. What can they do in the cluster? Select all that apply.'),
    options: [
      { id: 'logs', text: bi('прочитать журнал пода `web` командой `kubectl logs`', 'read the log of a pod of `web` with `kubectl logs`'), correct: true, why: bi('Роль `admin` даёт ClusterRole `cluster-admin`, и журналы подов ему доступны.', 'The `admin` role gives the `cluster-admin` ClusterRole, and pod logs are open to them.') },
      { id: 'crd', text: bi('поставить оператор со своими CRD', 'install an operator with its own CRDs'), correct: true, why: bi('С ClusterRole `cluster-admin` можно создавать CRD, пространства имён и роли.', 'With the `cluster-admin` ClusterRole one may create CRDs, namespaces and roles.') },
      { id: 'exec', text: bi('выполнить команду в поде `web` через `kubectl exec`', 'run a command in a pod of `web` with `kubectl exec`'), correct: true, why: bi('В пространстве имён тенанта в кластере платформы exec запрещён всем уровням доступа, а в своём кластере команде он разрешён.', 'In the tenant’s namespace of the platform cluster exec is forbidden to every access level, while in its own cluster the team may use it.') },
      { id: 'cp', text: bi('добавить флаг процессу kube-apiserver, отредактировав его под', 'add a flag to the kube-apiserver process by editing its pod'), why: bi('Под kube-apiserver работает в кластере платформы, и в кластере front его не видно. Флаги задают через значения приложения, например `controlPlane.apiServer.extraArgs`.', 'The kube-apiserver pod runs in the platform cluster and is not visible in the front cluster. Flags are set through the application’s values, such as `controlPlane.apiServer.extraArgs`.') },
      { id: 'quota', text: bi('увеличить квоту тенанта academy', 'raise the quota of the academy tenant'), why: bi('Квота тенанта хранится в кластере платформы, и менять её может только администратор платформы, как вы видели в модуле 1.', 'The tenant quota is in the platform cluster, and only the platform administrator can change it, as you saw in module 1.') },
    ],
    concepts: ['cozy.cluster-kubeconfig', 'cozy.tenant-kubernetes'],
  } as QuizItem,
  mcq(
    'cozy.q.c1-m9-addon',
    bi('Команде нужен cert-manager в кластере front. Она может поставить его своим чартом или включить в приложении `front` поле `addons.certManager.enabled: true`. Чем второй путь отличается от первого?', 'The team needs cert-manager in the front cluster. It can install it with a chart of its own or turn on the `addons.certManager.enabled: true` field in the `front` application. How does the second way differ from the first?'),
    options(
      [bi('Дополнение ставит и обновляет платформа вместе с кластером, а свой чарт команда обновляет сама', 'The platform installs and upgrades the addon together with the cluster, while the team upgrades its own chart itself'), bi('Дополнение — HelmRelease в кластере платформы, которым управляет Cozystack, поэтому его версия следует за версией платформы.', 'An addon is a HelmRelease in the platform cluster that Cozystack manages, so its version follows the platform’s version.')],
      [bi('Дополнение работает в кластере платформы, а не в кластере front', 'The addon runs in the platform cluster, not in the front cluster'), bi('Программы дополнения работают внутри кластера front, в пространстве имён вроде `cozy-cert-manager`; в кластере платформы находится только HelmRelease, который их ставит.', 'The addon’s programs run inside the front cluster, in a namespace such as `cozy-cert-manager`; only the HelmRelease that installs them is in the platform cluster.')],
      [bi('Своим чартом cert-manager в кластер front поставить нельзя', 'cert-manager cannot be installed into the front cluster with a chart of your own'), bi('В своём кластере команда — администратор и может поставить любой чарт, но обновлять его тогда будет сама.', 'The team is an administrator in its own cluster and may install any chart, but then it upgrades the chart itself.')],
    ),
    ['cozy.cluster-addons'],
  ),
];

const GET_KUBECONFIG = `$ kubectl get tenantsecrets -n tenant-academy | grep front
kubernetes-front-admin-kubeconfig   Opaque   12m
$ kubectl get tenantsecret -n tenant-academy kubernetes-front-admin-kubeconfig \\
    -o jsonpath='{.data.super-admin\\.conf}' | base64 -d > front.kubeconfig
$ kubectl --kubeconfig front.kubeconfig get nodes
NAME                                        STATUS   ROLES    AGE   VERSION
kubernetes-front-workers-7b9f6-k2x4q        Ready    <none>   9m    v1.35.6
kubernetes-front-workers-7b9f6-p8m3z        Ready    <none>   9m    v1.35.6`;

const ADDONS = `spec:
  addons:
    ingressNginx:
      enabled: false
      exposeMethod: Proxied
      hosts: []
    certManager:
      enabled: false
    gatewayAPI:
      enabled: false
    monitoringAgents:
      enabled: false
    velero:
      enabled: false
    gpuOperator:
      enabled: false`;

export const insideCluster = lesson({
  slug: 'inside-cluster',
  title: bi('Внутри своего кластера', 'Inside your own cluster'),
  summary: bi(
    'Урок показывает, как команда попадает в свой кластер: читает kubeconfig из `tenantsecrets`, выбирает кластер для kubectl файлом, переменной KUBECONFIG или контекстом и работает в нём с правами администратора. Отдельно он объясняет, какие программы платформа ставит в кластер сама, а какие команда включает дополнениями.',
    'The lesson shows how a team gets into its own cluster: it reads the kubeconfig from `tenantsecrets`, picks the cluster for kubectl with a file, the KUBECONFIG variable or a context, and works in it with administrator permissions. It also explains which programs the platform installs into the cluster itself and which ones the team turns on as addons.',
  ),
  introduces: ['cozy.cluster-addons'],
  uses: ['cozy.cluster-kubeconfig', 'cozy.tenantsecrets', 'cozy.tenant-kubeconfig', 'cozy.tenant-kubernetes', 'cozy.tenant-quota', 'cozy.application', 'k8s.kubeconfig', 'k8s.rbac', 'k8s.namespace', 'k8s.addon', 'k8s.node', 'k8s.pod'],
  minutes: 20,
  sources: src([S.kubernetesApp, S.kubernetesReadme, S.kubernetesValues, S.kubernetesAddons, S.kubeconfig, S.kubectlLogs]),
  sections: [
    text(
      'hook',
      'Кластер `front` готов, но kubectl на ноутбуке разработчика по-прежнему смотрит в кластер платформы и видит там только приложения тенанта academy. Чтобы команда начала работать в своём кластере, ей нужен файл доступа к нему и привычка всегда понимать, в какой из двух кластеров уйдёт вызов kubectl: `kubectl delete`, отправленный не туда, обойдётся дорого. Урок показывает, где взять этот файл, как переключаться между кластерами и что команде можно в своём кластере.',
      'The `front` cluster is ready, but kubectl on a developer’s laptop still looks at the platform cluster and sees only the applications of the academy tenant there. For the team to start working in its own cluster, it needs the cluster’s access file and the habit of always knowing which of the two clusters a command goes to: a `kubectl delete` sent to the wrong one costs a lot. The lesson shows where to get this file, how to switch between the clusters, and what the team may do in its own cluster.',
      'hook',
    ),
    text(
      'secret',
      'Платформа хранит [[cozy.cluster-kubeconfig|kubeconfig кластера]] в секрете `kubernetes-front-admin-kubeconfig`: к имени кластера она добавляет префикс `kubernetes-`, как у всех объектов приложения, и окончание `-admin-kubeconfig`. Читать обычные секреты тенанта не может никто из команды, поэтому этот секрет отдаёт [[cozy.tenantsecrets|tenantsecrets]], с уровня доступа `use` и выше. В секрете четыре файла. Файлы с окончанием `.conf` ведут к API-серверу по внешнему адресу, а файлы с окончанием `.svc` — по внутреннему адресу в кластере платформы, и команде на ноутбуке они не подойдут. Подсказка, которую чарт приложения печатает после установки, предлагает `super-admin.conf` и называет его аварийным доступом (break-glass). Этот файл даёт полные права в кластере, и он один на всех: его прочитает любой участник тенанта с уровнем `use`, отозвать его у одного человека нельзя, а в журнале аудита все, кто им пользуется, выглядят одним пользователем. Поэтому его не раздают команде и не кладут в CI, а хранят на случай, когда другой вход не работает. В лабораторных курса вы работаете с ним, потому что учебная среда не имитирует вход через Keycloak.',
      'The platform keeps the [[cozy.cluster-kubeconfig|cluster kubeconfig]] in the `kubernetes-front-admin-kubeconfig` secret: it adds the prefix `kubernetes-` to the cluster’s name, as with every object of the application, and the suffix `-admin-kubeconfig`. Nobody on the team can read the tenant’s ordinary secrets, so this secret comes through [[cozy.tenantsecrets|tenantsecrets]], from the access level `use` upwards. The secret holds four files. The files ending in `.conf` point to the API server at its external address, while those ending in `.svc` use an internal address in the platform cluster and will not work on a team member’s laptop. The note the application’s chart prints after installation suggests `super-admin.conf` and calls it the break-glass access. This file grants full permissions in the cluster, and there is one for everybody: any member of the tenant with the `use` level can read it, it cannot be revoked from one person, and in the audit log everyone who uses it looks like the same user. So it is not handed out to the team or put into CI; it is kept for the case when no other way in works. In the course labs you work with it because the lab environment does not imitate signing in through Keycloak.',
    ),
    figure('get-kubeconfig', GET_KUBECONFIG),
    text(
      'oidc',
      'Для ежедневной работы людей Cozystack 1.8.0 предлагает вход через OIDC. В приложении кластера задают `oidc.mode: System`, и API-сервер кластера `front` начинает доверять учётным записям платформы в Keycloak. В список `oidc.users` вписывают почту каждого участника и его роль: `admin` даёт ему ClusterRole `cluster-admin`, а `view` — ClusterRole `view` внутри кластера. Чарт кладёт в секрет `kubernetes-front-oidc-kubeconfig` файл для плагина `kubectl oidc-login`: при первом вызове kubectl откроет браузер, человек войдёт под своей учётной записью, и каждый вызов попадёт в аудит под его именем. Ушедшего участника убирают из `oidc.users`, и общий файл менять не приходится.',
      'For people’s daily work Cozystack 1.8.0 offers sign-in through OIDC. The cluster application gets `oidc.mode: System`, and the API server of cluster `front` starts trusting the platform’s accounts in Keycloak. The list `oidc.users` holds each member’s email and role: `admin` gives them the `cluster-admin` ClusterRole, and `view` the `view` ClusterRole inside the cluster. The chart puts into the `kubernetes-front-oidc-kubeconfig` secret a file for the `kubectl oidc-login` plugin: on the first call kubectl opens a browser, the person signs in with their own account, and every call reaches the audit log under their name. A member who leaves is removed from `oidc.users`, and no shared file has to change.',
    ),
    quiz('check-kubeconfig', 'cozy.q.c1-m9-kubeconfig'),
    text(
      'contexts',
      'Когда кластеров два, перед каждым вызовом kubectl нужно понимать, в какой кластер он уйдёт. Флаг `--kubeconfig front.kubeconfig` выбирает файл для одного вызова. Переменная `KUBECONFIG=front.kubeconfig` выбирает его для всех вызовов kubectl в этом окне терминала, пока вы её не сбросите. Внутри файла kubectl берёт контекст, то есть пару из кластера и пользователя, который назван в поле `current-context`; посмотреть его можно командой `kubectl config current-context`, а флаг `--context` выбирает другой контекст того же файла. Имя контекста задаёт программа, которая сгенерировала файл, для кластера тенанта это Kamaji, поэтому сначала посмотрите имена командой `kubectl config get-contexts --kubeconfig front.kubeconfig`. Если имя неудобное, его меняют командой `kubectl config rename-context <старое имя> front --kubeconfig front.kubeconfig`, и тогда `--context front` работает в любом окне, где выбран этот файл. В лабораторных курса строка над консолью показывает, какой контекст сейчас выбран, а на рабочем ноутбуке ту же роль играет приглашение оболочки с именем контекста.',
      'With two clusters, you have to know before every kubectl command which cluster it goes to. The `--kubeconfig front.kubeconfig` flag picks the file for one command. The variable `KUBECONFIG=front.kubeconfig` picks it for every command in that terminal window until you unset it. Inside the file kubectl takes the context, that is, the pair of a cluster and a user, named in the `current-context` field; `kubectl config current-context` shows it, and the `--context` flag picks another context of the same file. The context’s name is set by the program that generated the file, Kamaji for a tenant cluster, so first look at the names with `kubectl config get-contexts --kubeconfig front.kubeconfig`. If a name is awkward, rename it with `kubectl config rename-context <old name> front --kubeconfig front.kubeconfig`, and then `--context front` works in any window where this file is selected. In the course labs the bar above the console shows which context is selected, and on a work laptop a shell prompt with the context’s name does the same job.',
    ),
    text(
      'rights',
      'В кластере front команда — администратор, и это меняет почти всё, что вы знали о правах из модуля 1. Команда создаёт пространства имён и роли, ставит CRD и операторы, читает журналы подов командой `kubectl logs` и запускает в подах программы через `kubectl exec`. Граница проходит по control plane: поды kube-apiserver, controller-manager и скедулера работают в кластере платформы и в кластере front не видны. Их настройки команда меняет через значения приложения `front`, например `controlPlane.apiServer.extraArgs`, а квоту тенанта по-прежнему увеличивает только администратор платформы.',
      'In the front cluster the team is an administrator, and that changes almost everything you learned about permissions in module 1. The team creates namespaces and roles, installs CRDs and operators, reads pod logs with `kubectl logs` and runs commands in pods with `kubectl exec`. The boundary runs along the control plane: the pods of the kube-apiserver, controller manager and scheduler run in the platform cluster and are not visible in the front cluster. The team changes their settings through the values of application `front`, such as `controlPlane.apiServer.extraArgs`, and the tenant quota is still raised only by the platform administrator.',
    ),
    quiz('check-rights', 'cozy.q.c1-m9-rights'),
    text(
      'addons',
      'Даже только что заказанный кластер не пуст, потому что платформа всегда ставит в него Cilium, который связывает поды сетью, CoreDNS, который отвечает на имена сервисов, и metrics-server, по данным которого работают `kubectl top` и автомасштабирование подов. На хранилище LINSTOR платформа ставит ещё драйвер CSI, через который PVC кластера получают тома из хранилища платформы. Остальное — [[cozy.cluster-addons|дополнения кластера]], которые команда включает в поле `addons` приложения `front`: ingress-nginx, cert-manager, Gateway API, агенты мониторинга, Velero для резервных копий и GPU Operator. Каждое дополнение платформа ставит в своё пространство имён кластера, например cert-manager в `cozy-cert-manager`, и обновляет его вместе с кластером.',
      'Even a freshly ordered cluster is not empty, because the platform always installs Cilium, which connects the pods over the network, CoreDNS, which resolves service names, and metrics-server, whose data drives `kubectl top` and pod autoscaling. On LINSTOR storage the platform also installs a CSI driver, through which the cluster’s PVCs get volumes from the platform’s storage. Everything else is a [[cozy.cluster-addons|cluster addon]] that the team turns on in the `addons` field of application `front`: ingress-nginx, cert-manager, Gateway API, monitoring agents, Velero for backups and the GPU Operator. The platform installs each addon into a namespace of its own in the cluster, such as `cozy-cert-manager` for cert-manager, and upgrades it together with the cluster.',
    ),
    figure('addons-yaml', ADDONS),
    quiz('check-addon', 'cozy.q.c1-m9-addon'),
    text(
      'addon-values',
      'У большинства дополнений есть поле `valuesOverride`: в него команда кладёт значения Helm, которые платформа передаст чарту дополнения поверх своих. Так меняют, например, число реплик контроллера ingress-nginx или ресурсы агентов мониторинга. Дополнение ingress-nginx вы включите в модуле 10, когда будете публиковать фронтенд наружу.',
      'Most addons have the `valuesOverride` field: the team puts Helm values into it, and the platform passes them to the addon’s chart on top of its own. This is how you change, for example, the number of ingress-nginx controller replicas or the resources of the monitoring agents. You will turn on the ingress-nginx addon in module 10, when you publish the frontend.',
    ),
    quiz('check-addon-values', 'cozy.q.c1-m9-addon-values'),
    summary(
      'kubeconfig своего кластера команда читает через `tenantsecrets` из секрета `kubernetes-<кластер>-admin-kubeconfig`, ключ `super-admin.conf`; это аварийный доступ, а для ежедневной работы людей кластеру задают `oidc.mode: System` и список `oidc.users`. Кластер для kubectl выбирают флагом `--kubeconfig`, переменной KUBECONFIG или контекстом, и лучше всегда видеть, какой выбран сейчас. В своём кластере команда — администратор, а control plane и квота остаются за платформой. Cilium, CoreDNS и metrics-server работают в кластере всегда, а ingress-nginx, cert-manager и другие дополнения команда включает полем `enabled: true`, и платформа обновляет их вместе с кластером.',
      'A team reads its cluster’s kubeconfig through `tenantsecrets` from the `kubernetes-<cluster>-admin-kubeconfig` secret, the `super-admin.conf` key; that is the break-glass access, and for people’s daily work the cluster gets `oidc.mode: System` and an `oidc.users` list. The cluster for kubectl is picked with the `--kubeconfig` flag, the KUBECONFIG variable or a context, and it is best to always see which one is selected. In its own cluster the team is an administrator, while the control plane and the quota stay with the platform. Cilium, CoreDNS and metrics-server always run in the cluster, while the team turns on ingress-nginx, cert-manager and other addons with `enabled: true`, and the platform upgrades them together with the cluster.',
    ),
  ],
});
