// Lab c1.front-https «Фронтенд по HTTPS» (module 10, lesson
// lab-front-https): the learner turns on the ingress-nginx addon (Proxied,
// with the frontend's name) and the cert-manager addon of cluster front,
// gives the group front-workers the role ingress-nginx (the platform replaces
// the group's machines with labeled ones), finds the controller pods on
// both workers, applies the training ClusterIssuer, writes Ingress `web`
// with a `tls` section and the cert-manager annotation, checks the page with
// the CA file, and at the end, without a ready command, sees what a user
// gets with no pods (503 from the cluster's ingress-nginx) and brings the
// pods back. Sources (Cozystack v1.8.0): packages/apps/kubernetes
// values.yaml (addons.ingressNginx, addons.certManager), templates/ingress.yaml
// (ssl-passthrough Ingress in the tenant namespace), templates/helmreleases
// (ingress-nginx in cozy-ingress-nginx, cert-manager in cozy-cert-manager);
// packages/apps/kubernetes-nodes values.yaml (`roles`, minReplicas 0 by
// default) and templates/nodegroup.yaml (roles in the content-hashed
// machine template, RollingUpdate maxSurge 1); ingress-nginx defaults (308,
// Fake Certificate, 503 without endpoints).

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { typedOk } from '../../c0/labs/common';
import { flag, kubectlCalls, readsResource } from '../../labs/cmd';
import { ACADEMY_CA_CRT, ACADEMY_CA_KEY } from './academy-ca';
import { FRONT_HOST, app, deployment, ensureFront, ensureWeb, front, frontUp, isTrue, typedIn } from './clusters';

/** The tenant ingress address of the course story (c1/m10/shared.ts NAMES.ingressIp). */
const INGRESS_IP = '192.168.100.201';
const ROLE_LABEL = 'node-role.kubernetes.io/ingress-nginx';
const CLUSTER = 'tenant-academy/kubernetes-front';

const ADDONS_BLANK = bi(`# Полный манифест: kubectl apply удаляет поля, которые были в прошлой применённой
# версии и пропали из новой.
apiVersion: apps.cozystack.io/v1alpha1
kind: Kubernetes
metadata:
  name: front
  namespace: tenant-academy
spec:
  version: v1.35
  controlPlane:
    replicas: 2
  addons:
    ingressNginx:
      enabled: ""           # впишите: включить дополнение, true без кавычек
      exposeMethod: ""      # впишите: Proxied, через ingress тенанта
      hosts:
      - ""                  # впишите: имя фронтенда ${FRONT_HOST}
    certManager:
      enabled: ""           # впишите: включить cert-manager, true без кавычек
`, `# A complete manifest: kubectl apply removes the fields that were in the last applied
# version and are missing from the new one.
apiVersion: apps.cozystack.io/v1alpha1
kind: Kubernetes
metadata:
  name: front
  namespace: tenant-academy
spec:
  version: v1.35
  controlPlane:
    replicas: 2
  addons:
    ingressNginx:
      enabled: ""           # fill in: turn the addon on, true without quotes
      exposeMethod: ""      # fill in: Proxied, through the tenant ingress
      hosts:
      - ""                  # fill in: the frontend's name ${FRONT_HOST}
    certManager:
      enabled: ""           # fill in: turn cert-manager on, true without quotes
`);

// cozystack-basics clusterroles.yaml (v1.8.0): only super-admin writes kubernetesnodeses.
const WORKERS_BLANK = bi(`# Группу узлов меняет суперадминистратор тенанта (dana@example.org). Манифест полный:
# без minReplicas группа узлов осталась бы без машин.
apiVersion: apps.cozystack.io/v1alpha1
kind: KubernetesNodes
metadata:
  name: front-workers
  namespace: tenant-academy
spec:
  cluster: front
  minReplicas: 2
  maxReplicas: 3
  instanceType: u1.medium
  roles:
  - ""                      # впишите: роль ingress-nginx
`, `# The tenant's super-admin (dana@example.org) changes node groups. The manifest is complete:
# without minReplicas the group would be left with no machines.
apiVersion: apps.cozystack.io/v1alpha1
kind: KubernetesNodes
metadata:
  name: front-workers
  namespace: tenant-academy
spec:
  cluster: front
  minReplicas: 2
  maxReplicas: 3
  instanceType: u1.medium
  roles:
  - ""                      # fill in: the role ingress-nginx
`);

const ISSUER = bi(`# ClusterIssuer учебного центра сертификации «Веллума». Его ключ
# платформенная команда положила в Secret academy-ca пространства имён cozy-cert-manager.
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: academy-ca
spec:
  ca:
    secretName: academy-ca
`, `# The issuer of the training certificate authority of the company Vellum. The platform team put its key
# into the Secret academy-ca of the namespace cozy-cert-manager.
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: academy-ca
spec:
  ca:
    secretName: academy-ca
`);

const INGRESS_BLANK = bi(`apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: web
  namespace: default
  annotations:
    cert-manager.io/cluster-issuer: ""    # впишите: ClusterIssuer academy-ca
spec:
  ingressClassName: nginx
  tls:
  - hosts:
    - ""                                  # впишите: имя фронтенда
    secretName: ""                        # впишите: секрет для сертификата front-tls
  rules:
  - host: ""                              # впишите: имя фронтенда
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: web
            port:
              number: ""                  # впишите: порт Service web, число без кавычек
`, `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: web
  namespace: default
  annotations:
    cert-manager.io/cluster-issuer: ""    # fill in: the issuer academy-ca
spec:
  ingressClassName: nginx
  tls:
  - hosts:
    - ""                                  # fill in: the frontend's name
    secretName: ""                        # fill in: the secret for the certificate, front-tls
  rules:
  - host: ""                              # fill in: the frontend's name
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: web
            port:
              number: ""                  # fill in: the port of Service web, a number without quotes
`);

type Addons = { ingressNginx?: { enabled?: boolean; exposeMethod?: string; hosts?: string[] }; certManager?: { enabled?: boolean } };
const requests = (c: CozyFacts) => (c.net?.requests ?? []).filter((r) => r.url.startsWith(`https://${FRONT_HOST}`));
const fromPod = (from: string) => from.startsWith(`pod ${CLUSTER}/default/web-`);

/**
 * The number of pods the learner gave Deployment web in the front cluster and
 * when (stage clock): `scale --replicas N` and a patch of `replicas`, both
 * answered by kubectl as scaled or patched.
 */
export function webReplicaChanges(c: CozyFacts): { at: number; n: number }[] {
  const out: { at: number; n: number }[] = [];
  for (const t of c.typed) {
    if (t.exit !== 0 || !/deployment\.apps\/web (scaled|patched)/.test(t.out)) continue;
    for (const k of kubectlCalls(t.line)) {
      const n = k.verb === 'scale' ? flag(k, 'replicas') : k.verb === 'patch' ? /"?replicas"?\s*:\s*(\d+)/.exec(flag(k, 'patch') ?? '')?.[1] : undefined;
      if (n !== undefined && /^\d+$/.test(n)) out.push({ at: t.at, n: Number(n) });
    }
  }
  return out;
}

/** Stage-clock moments the goal check saw Deployment web with no pods asked for (a file applied with `replicas: 0`, an edit). */
const zeroSeen: number[] = [];

export const frontHttps: CozyLab = {
  id: 'c1.front-https',
  title: bi('Фронтенд по HTTPS', 'The frontend over HTTPS'),
  intro: bi(
    'Тестировщикам нужен фронтенд по имени и по HTTPS. Вы включите кластеру `front` дополнения ingress-nginx и cert-manager, дадите группе узлов роль для контроллера, опубликуете фронтенд через Ingress с сертификатом от учебного центра сертификации и проверите страницу, а затем сами посмотрите, что увидит пользователь, если у фронтенда не останется подов. Если в тенанте ещё работают приложения, испытанные в модулях 4–6, например MariaDB `billing`, лабораторная удалит их, как это сделали перед модулем 9, чтобы кластеру `front` хватило квоты, и напишет об этом над терминалом.',
    'The testers need the frontend under a name and over HTTPS. You will turn on the ingress-nginx and cert-manager addons of the `front` cluster, give the node group the role for the controller, publish the frontend through an Ingress with a certificate from the training certificate authority and check the page, and then see for yourself what a user gets when the frontend has no pods left. If the tenant still runs applications tried out in modules 4 to 6, such as MariaDB `billing`, the lab deletes them, as was done before module 9, so that the `front` cluster has room in the quota, and says so above the terminal.',
  ),
  identity: 'academy-admin',
  panel: 'terminal',
  files: { 'front-addons.yaml': ADDONS_BLANK, 'front-workers-role.yaml': WORKERS_BLANK, 'academy-ca-issuer.yaml': ISSUER, 'web-ingress.yaml': INGRESS_BLANK, 'academy-ca.crt': ACADEMY_CA_CRT },
  async setup(s) {
    // The platform's ingress at the address of the course story, so that the sslip.io name resolves to it.
    await s.kubectl(['annotate', 'service', 'root-ingress-controller', '-n', 'tenant-root', `metallb.io/loadBalancerIPs=${INGRESS_IP}`, '--overwrite']);
    // The lab's names lead to this address only once MetalLB has moved the controller to it (on a platform
    // continued from other labs the controller may still hold the first address of the pool).
    await s.until(bi(`адрес ${INGRESS_IP} у ingress платформы`, `the platform's ingress at ${INGRESS_IP}`), async () => (await s.kubectl(['get', 'service', 'root-ingress-controller', '-n', 'tenant-root', '-o', 'jsonpath={.status.loadBalancer.ingress[0].ip}'])).stdout.trim() === INGRESS_IP, 120_000);
    await ensureFront(s);
    await ensureWeb(s, s.reached.includes('zero') && !s.reached.includes('back') ? 0 : 2);
    // The platform team's part: the training CA's key pair in the namespace the cert-manager addon uses.
    const secret = { apiVersion: 'v1', kind: 'Secret', type: 'kubernetes.io/tls', metadata: { name: 'academy-ca', namespace: 'cozy-cert-manager' }, data: { 'tls.crt': btoa(ACADEMY_CA_CRT), 'tls.key': btoa(ACADEMY_CA_KEY) } };
    await s.clusterKubectl('front', ['apply', '-f', '-'], JSON.stringify({ apiVersion: 'v1', kind: 'List', items: [{ apiVersion: 'v1', kind: 'Namespace', metadata: { name: 'cozy-cert-manager' } }, secret] }));
    if (!s.reached.length) await s.clusterKubectl('front', ['delete', 'ingress', 'web', '-n', 'default', '--ignore-not-found']);
  },
  parts: [
    {
      id: 'addons',
      title: bi('Дополнения и роль узлов', 'The addons and the node role'),
      minutes: '0–12',
      body: [
        bi(
          `Фронтенд нужно открыть тестировщикам по имени \`${FRONT_HOST}\`. В заготовке \`front-addons.yaml\` полный манифест кластера \`front\` из модуля 9 с добавленными дополнениями: впишите дополнение ingress-nginx в режиме Proxied с этим именем и дополнение cert-manager и отправьте файл командой \`kubectl apply -f front-addons.yaml\`. Контроллер ingress-nginx работает только на узлах с ролью \`ingress-nginx\`, а роль задаёт группа узлов. Группы узлов меняет только суперадминистратор тенанта, поэтому впишите роль в \`front-workers-role.yaml\`, выберите в списке над консолью \`dana@example.org\`, отправьте файл командой \`kubectl apply -f front-workers-role.yaml\` и вернитесь к \`erin@example.org\`.`,
          `The frontend has to open for the testers under the name \`${FRONT_HOST}\`. The draft \`front-addons.yaml\` holds the complete manifest of cluster \`front\` from module 9 with the addons added: fill in the ingress-nginx addon in Proxied mode with this name and the cert-manager addon, and send the file with \`kubectl apply -f front-addons.yaml\`. The ingress-nginx controller runs only on nodes with the \`ingress-nginx\` role, and the node group sets the role. Only the tenant’s super-admin changes node groups, so fill in the role in \`front-workers-role.yaml\`, pick \`dana@example.org\` in the list above the console, send the file with \`kubectl apply -f front-workers-role.yaml\` and switch back to \`erin@example.org\`.`,
        ),
        bi(
          'Роль меняет шаблон машин группы, поэтому платформа по одной заменяет машины `front-workers` новыми, уже с меткой роли, и поды фронтенда на это время переезжают. Следите за узлами кластера командой `kubectl --context front get nodes`, пока оба узла не станут Ready и у обоих в столбце `ROLES` не появится `ingress-nginx`: kubectl выводит в этом столбце роли из меток `node-role.kubernetes.io/<роль>`. Затем выведите Ingress тенанта командой `kubectl get ingress -n tenant-academy`: правило `kubernetes-front-ingress-nginx` передаёт запросы с этим именем в кластер `front`, не расшифровывая их.',
          'The role changes the template of the group’s machines, so the platform replaces the machines of `front-workers` one by one with new ones that carry the role’s label, and the frontend pods move meanwhile. Watch the cluster’s nodes with `kubectl --context front get nodes` until both nodes are Ready and both show `ingress-nginx` in the `ROLES` column: kubectl fills this column with the roles from the labels `node-role.kubernetes.io/<role>`. Then list the tenant’s Ingresses with `kubectl get ingress -n tenant-academy`: the `kubernetes-front-ingress-nginx` rule passes requests for this name to the `front` cluster without decrypting them.',
        ),
      ],
      goals: [
        {
          id: 'addons',
          text: bi('У кластера front включены ingress-nginx в режиме Proxied с именем фронтенда и cert-manager', 'The `front` cluster has ingress-nginx in Proxied mode with the frontend’s name and cert-manager turned on'),
          hint: bi('Впишите значения в `front-addons.yaml` и наберите `kubectl apply -f front-addons.yaml` от имени администратора тенанта.', 'Fill in the values in `front-addons.yaml` and type `kubectl apply -f front-addons.yaml` as the tenant administrator.'),
          check: (f) => {
            const a = (app(f.c, 'Kubernetes', 'front')?.spec.addons ?? {}) as Addons;
            return a.ingressNginx?.enabled === true && a.ingressNginx.exposeMethod === 'Proxied' && !!a.ingressNginx.hosts?.includes(FRONT_HOST) && a.certManager?.enabled === true;
          },
        },
        {
          id: 'role',
          text: bi('Оба узла front работают с ролью ingress-nginx', 'Both nodes of `front` run with the role ingress-nginx'),
          hint: bi('Роль задаёт поле `roles` группы `front-workers`, а файл `front-workers-role.yaml` отправляет суперадминистратор `dana@example.org`. Замена машин занимает несколько минут; следите за узлами командой `kubectl --context front get nodes`: у новых узлов в столбце `ROLES` стоит `ingress-nginx`.', 'The group’s `roles` field sets the role, and the super-admin `dana@example.org` sends the `front-workers-role.yaml` file. Replacing the machines takes a few minutes; watch the nodes with `kubectl --context front get nodes`: the new nodes show `ingress-nginx` in the `ROLES` column.'),
          check: (f) => {
            const roles = (app(f.c, 'KubernetesNodes', 'front-workers')?.spec.roles ?? []) as string[];
            const nodes = (front(f.c)?.nodes ?? []).filter((n) => n.ready);
            return roles.includes('ingress-nginx') && nodes.length >= 2 && nodes.every((n) => (n.labels ?? {})[ROLE_LABEL] !== undefined);
          },
        },
        {
          id: 'passthrough',
          text: bi('В тенанте найдено правило kubernetes-front-ingress-nginx', 'You found the `kubernetes-front-ingress-nginx` rule in the tenant'),
          hint: bi('Наберите `kubectl get ingress -n tenant-academy`.', 'Type `kubectl get ingress -n tenant-academy`.'),
          check: (f) => !!typedOk(f.c, /\bget\s+(ingress(es)?|ing)\b/, ['kubernetes-front-ingress-nginx', FRONT_HOST]),
        },
      ],
    },
    {
      id: 'tls',
      title: bi('Контроллер и сертификат', 'The controller and the certificate'),
      minutes: '12–25',
      body: [
        bi(
          'Дальше команды идут в кластер `front` с ключом `--context front`: лабораторная добавила контекст `front` из файла `front.kubeconfig` в `~/.kube/config` терминала, рядом с контекстом платформы `management`, и `kubectl config get-contexts` покажет оба. Найдите поды контроллера командой `kubectl --context front get pods -n cozy-ingress-nginx -o wide`. Их создаёт DaemonSet, по одному на каждый узел с ролью. Затем примените ClusterIssuer, который платформенная команда подготовила для учебного центра сертификации, командой `kubectl --context front apply -f academy-ca-issuer.yaml`. ClusterIssuer `academy-ca` подписывает сертификаты ключом из Secret `academy-ca`, а файл `academy-ca.crt` в домашней папке — его открытая часть, по которой клиент проверит сертификат.',
          'From here on commands go to the `front` cluster with the `--context front` flag: the lab added the `front` context from the `front.kubeconfig` file to the terminal’s `~/.kube/config`, next to the platform’s `management` context, and `kubectl config get-contexts` shows both. Find the controller pods with `kubectl --context front get pods -n cozy-ingress-nginx -o wide`. A DaemonSet creates them, one on each node with the role. Then apply the ClusterIssuer the platform team prepared for the training certificate authority with `kubectl --context front apply -f academy-ca-issuer.yaml`. The `academy-ca` ClusterIssuer signs certificates with the key from the `academy-ca` Secret, and the `academy-ca.crt` file in the home directory is its public part, with which a client checks the certificate.',
        ),
        bi(
          `Допишите заготовку \`web-ingress.yaml\`. Аннотация \`cert-manager.io/cluster-issuer\` связывает Ingress с ClusterIssuer: увидев её, cert-manager сам создаст Certificate для имён из раздела \`tls\` и положит ключ и сертификат в секрет \`front-tls\`, откуда их возьмёт ingress-nginx. Впишите \`academy-ca\`, имя фронтенда в разделе \`tls\` и в правиле, секрет \`front-tls\` и порт 80 Service \`web\`. Примените файл в кластере \`front\`, дождитесь, пока \`kubectl --context front get certificate\` покажет \`front-tls\` в состоянии True, и проверьте страницу: \`curl --cacert academy-ca.crt https://${FRONT_HOST}/\`. Без \`--cacert\` curl не доверится сертификату, потому что учебного центра нет в системном хранилище.`,
          `Fill in the draft \`web-ingress.yaml\`. The \`cert-manager.io/cluster-issuer\` annotation ties the Ingress to the ClusterIssuer: when cert-manager sees it, it creates a Certificate for the names in the \`tls\` section and puts the key and the certificate into the \`front-tls\` secret, where ingress-nginx takes them. Fill in \`academy-ca\`, the frontend’s name in the \`tls\` section and in the rule, the \`front-tls\` secret and port 80 of Service \`web\`. Apply the file in the \`front\` cluster, wait until \`kubectl --context front get certificate\` shows \`front-tls\` as True, and check the page: \`curl --cacert academy-ca.crt https://${FRONT_HOST}/\`. Without \`--cacert\` curl does not trust the certificate, because the training authority is not in the system store.`,
        ),
      ],
      goals: [
        {
          id: 'controller',
          text: bi('Поды ingress-nginx работают на обоих узлах front', 'The ingress-nginx pods run on both nodes of `front`'),
          hint: bi('Наберите `kubectl --context front get pods -n cozy-ingress-nginx -o wide`.', 'Type `kubectl --context front get pods -n cozy-ingress-nginx -o wide`.'),
          check: (f) => {
            const pods = (front(f.c)?.inside.pods ?? []).filter((p) => p.ns === 'cozy-ingress-nginx' && p.phase === 'Running');
            // Flags in any order (`-n cozy-ingress-nginx get po`), review round 24.12.2026, ПРА-4/3.
            return new Set(pods.map((p) => p.node)).size >= 2 && !!typedIn(f.c, 'cluster', /./, (t) => t.exit === 0 && kubectlCalls(t.line).some((k) => readsResource(k, ['pods', 'pod', 'po'])) && /ingress-nginx-controller/.test(t.out));
          },
        },
        {
          id: 'issuer',
          text: bi('ClusterIssuer academy-ca готов', 'The `academy-ca` ClusterIssuer is ready'),
          hint: bi('Наберите `kubectl --context front apply -f academy-ca-issuer.yaml`. Вид ClusterIssuer появляется в кластере вместе с дополнением cert-manager.', 'Type `kubectl --context front apply -f academy-ca-issuer.yaml`. The ClusterIssuer kind appears in the cluster together with the cert-manager addon.'),
          check: (f) => !!front(f.c)?.inside.clusterIssuers?.some((x) => x.name === 'academy-ca' && x.ready),
        },
        {
          id: 'ingress',
          text: bi('Ingress web с разделом tls опубликован, сертификат front-tls выпущен', 'The `web` Ingress with a `tls` section is published, the certificate `front-tls` is issued'),
          hint: bi('Впишите значения в `web-ingress.yaml`, наберите `kubectl --context front apply -f web-ingress.yaml` и проверьте `kubectl --context front get certificate`.', 'Fill in the values in `web-ingress.yaml`, type `kubectl --context front apply -f web-ingress.yaml` and check `kubectl --context front get certificate`.'),
          check: (f) => {
            const inside = front(f.c)?.inside;
            const ing = inside?.ingressRules?.find((i) => i.name === 'web' && i.ns === 'default');
            return !!ing && ing.issuer === 'academy-ca' && ing.tls.some((t) => t.secretName === 'front-tls' && t.hosts.includes(FRONT_HOST))
              && ing.backends.some((b) => b.host === FRONT_HOST && b.service === 'web' && b.port === 80)
              && !!inside?.certificates?.some((c) => c.name === 'front-tls' && c.ns === 'default' && c.ready);
          },
        },
        {
          id: 'page',
          text: bi('curl получил страницу фронтенда по HTTPS с проверкой сертификата', 'curl got the frontend’s page over HTTPS with the certificate checked'),
          hint: bi(`Наберите \`curl --cacert academy-ca.crt https://${FRONT_HOST}/\`. Ответ, полученный с ключом \`-k\`, не считается, потому что с этим ключом curl не проверяет сертификат.`, `Type \`curl --cacert academy-ca.crt https://${FRONT_HOST}/\`. A response received with \`-k\` does not count, because with this flag curl does not check the certificate.`),
          check: (f) => requests(f.c).some((r) => r.status === 200 && r.verified === true && fromPod(r.from)),
        },
      ],
    },
    {
      id: 'outage',
      title: bi('Что увидит пользователь', 'What a user sees'),
      minutes: '25–35',
      body: [
        bi(
          'Тестировщики спрашивают, что увидит пользователь, если фронтенд перестанет работать. Сделайте так, чтобы у фронтенда не осталось ни одного пода, получите ответ curl по его адресу, а затем верните два пода и убедитесь, что страница снова открывается. Готовых команд здесь нет.',
          'The testers ask what a user will see if the frontend stops working. Leave the frontend with no pods at all, get curl’s response at its address, then bring back two pods and make sure the page opens again. No commands are given here.',
        ),
      ],
      goals: [
        {
          id: 'zero',
          text: bi('Без подов фронтенда ingress-nginx кластера front ответил 503', 'With no frontend pods the ingress-nginx of the `front` cluster returned 503'),
          hint: bi('Число подов задаёт поле `replicas` у Deployment; поменять его можно командой kubectl в кластере front. Потом повторите запрос curl к фронтенду.', 'The Deployment’s `replicas` field sets the number of pods; a kubectl command in the front cluster changes it. Then repeat the curl request to the frontend.'),
          // A 503 counts only while the Deployment asked for no pods: nodes going NotReady gave a 503 with two
          // pods running, and the goal ticked with no action of the learner (review round 24.12.2026, ПРА-5/1).
          check: (f) => {
            const at = f.done.get('page');
            if (at === undefined) return false;
            const d = deployment(f.c, 'web');
            if (d && d.replicas === 0 && (zeroSeen.at(-1) ?? -Infinity) < f.now - 2000) { zeroSeen.push(f.now); if (zeroSeen.length > 200) zeroSeen.shift(); }
            const changes = webReplicaChanges(f.c);
            const zeros = [...changes.filter((x) => x.n === 0).map((x) => x.at), ...zeroSeen];
            return requests(f.c).some((r) => {
              const rs = f.now - (Date.now() - r.at);
              return r.status === 503 && r.from === `ingress-nginx ${CLUSTER}` && rs >= at
                && zeros.some((z) => z <= rs && !changes.some((x) => x.n > 0 && x.at > z && x.at < rs));
            });
          },
        },
        {
          id: 'back',
          text: bi('У фронтенда снова два пода, и страница открывается', 'The frontend has two pods again, and the page opens'),
          hint: bi('Верните Deployment прежнее число подов и повторите запрос с `--cacert`.', 'Give the Deployment back its number of pods and repeat the request with `--cacert`.'),
          check: (f) => {
            const at = f.done.get('zero');
            const d = deployment(f.c, 'web');
            return at !== undefined && frontUp(f.c) && !!d && d.replicas === 2 && d.ready === 2 && isTrue(app(f.c, 'Kubernetes', 'front'))
              && requests(f.c).some((r) => r.status === 200 && r.verified === true && fromPod(r.from) && r.at >= Date.now() - (f.now - at));
          },
        },
      ],
    },
  ],
};

