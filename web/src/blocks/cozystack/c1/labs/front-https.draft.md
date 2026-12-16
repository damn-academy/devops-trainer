# Lab draft: c1.front-https «Фронтенд по HTTPS» (module 10)

Lesson: `cozystack-app-teams.lab-front-https`. Phase 2 turns this draft into `labs/front-https.ts`.

## Facts this lab relies on (Cozystack 1.8.0 source)

- `packages/apps/kubernetes/values.yaml`: `addons.ingressNginx.enabled` (default false), `exposeMethod` (default `Proxied`, the other value `LoadBalancer`), `hosts: []`; `addons.certManager.enabled` (default false).
- `packages/apps/kubernetes/templates/ingress.yaml`: with the addon on and `exposeMethod: Proxied` the chart creates, in `tenant-academy`, the Ingress `kubernetes-front-ingress-nginx` (class = the tenant's ingress from the namespace label `namespace.cozystack.io/ingress`, here `tenant-root`; annotations `ssl-passthrough: "true"`, `ssl-redirect: "false"`, `backend-protocol: AUTO_HTTP`; one rule per name in `hosts`, backends port 443 and 80) only when `hosts` is not empty, and always the Service `kubernetes-front-ingress-nginx` (ports 80→30000, 443→30001; selector `cluster.x-k8s.io/cluster-name: kubernetes-front`, `node-role.kubernetes.io/ingress-nginx: ""`).
- `packages/apps/kubernetes/templates/NOTES.txt`: the controller schedules only on nodes labeled `node-role.kubernetes.io/ingress-nginx`; without a pool with `roles: [ingress-nginx]` it has nowhere to run, and the chart does not fail.
- `packages/apps/kubernetes-nodes/values.yaml`: `roles` (each role `r` → label `node-role.kubernetes.io/<r>`); the KubernetesNodes object must be named `<cluster>-<pool>`, here `front-workers`.
- ingress-nginx defaults: an Ingress with a `tls` section redirects HTTP to HTTPS with 308; with the secret missing the controller serves its "Kubernetes Ingress Controller Fake Certificate"; a Service with no ready endpoints gives 503.
- Names: tenant domain `academy.192-168-100-201.sslip.io` (the in-tab ingress address 192.168.100.201, `NAMES` in `c1/m10/shared.ts`), frontend host `front.academy.192-168-100-201.sslip.io`.
- No golden transcript covers ingress or tenant clusters: the `kubectl get ingress/svc` columns of the platform side must come from the real kube-apiserver in the tab; the curl lines are curl's own (`-w '%{http_code}'`, error 60).

## prepare

State after module 9: tenant `academy`, application Kubernetes `front` Ready with node group `front-workers` (two workers, `roles: []`), the kubeconfig of `front` available in the terminal as context `front` (align the context name with module 9), in cluster `front` a Deployment `web` (2 replicas, image serving a page that names its pod) and Service `web` (port 80). Identity `academy-admin` (`erin@example.org`) on the platform side, cluster-admin in `front`.

In `front`, after cert-manager is installed, the lab prepares the ClusterIssuer `academy-ca` (a CA issuer from a training CA in the Secret `academy-ca` of namespace `cozy-cert-manager`, where the addon installs cert-manager) and puts the CA file at `~/academy-ca.crt`, so that curl verifies the certificate with `--cacert ~/academy-ca.crt`. The in-tab platform is closed to the internet, so ACME cannot issue a certificate.

Draft files in the editor:

`~/front-addons.yaml`:

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: Kubernetes
metadata:
  name: front
  namespace: tenant-academy
spec:
  # keep the other fields of module 9 as they are
  addons:
    ingressNginx:
      enabled: ___          # true
      exposeMethod: ___     # Proxied
      hosts:
      - ___                 # front.academy.192-168-100-201.sslip.io
    certManager:
      enabled: ___          # true
---
apiVersion: apps.cozystack.io/v1alpha1
kind: KubernetesNodes
metadata:
  name: front-workers
  namespace: tenant-academy
spec:
  cluster: front
  roles:
  - ___                     # ingress-nginx
```

`~/web-ingress.yaml` (applied in cluster `front`):

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: web
  namespace: default
  annotations:
    cert-manager.io/cluster-issuer: ___   # academy-ca
spec:
  ingressClassName: nginx
  tls:
  - hosts:
    - ___                                 # the frontend's name
    secretName: ___                       # front-tls
  rules:
  - host: ___                             # the frontend's name
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: web
            port:
              number: ___                 # 80
```

## Part 1. The addons and the node role (0–12 min)

RU. Фронтенд нужно открыть тестировщикам по имени `front.academy.192-168-100-201.sslip.io`. Допишите в заготовку `~/front-addons.yaml` дополнение ingress-nginx в режиме Proxied с этим именем и дополнение cert-manager, а группе узлов `front-workers` дайте роль `ingress-nginx`. Отправьте файл командой `kubectl apply -f ~/front-addons.yaml` и дождитесь, пока приложение `front` снова станет Ready. Потом выведите Ingress и Service тенанта: среди них должны появиться правило и Service `kubernetes-front-ingress-nginx`.

EN. The frontend has to open for the testers under the name `front.academy.192-168-100-201.sslip.io`. Fill in the ingress-nginx addon in Proxied mode with this name and the cert-manager addon in the draft `~/front-addons.yaml`, and give the node group `front-workers` the role `ingress-nginx`. Send the file with `kubectl apply -f ~/front-addons.yaml` and wait until application `front` is Ready again. Then list the tenant's Ingresses and Services: the rule and the Service `kubernetes-front-ingress-nginx` should be among them.

Goals:

- `addons`: Kubernetes `front` has `addons.ingressNginx.enabled: true`, `exposeMethod: Proxied`, the frontend's host in `hosts`, and `addons.certManager.enabled: true`. Fact: `apps` entry of kind Kubernetes with its `spec`.
- `role`: KubernetesNodes `front-workers` has `ingress-nginx` in `roles`, and both workers carry the label `node-role.kubernetes.io/ingress-nginx`. Fact: `apps` (KubernetesNodes spec) and `clusters.front.nodes[].labels`.
- `passthrough`: the learner listed the tenant's Ingresses and saw `kubernetes-front-ingress-nginx` (typed `get ingress` in `tenant-academy`, output contains the name). Fact: `ingress` (rule with host and ssl-passthrough) plus `typed`.
- Misconception to model: with the addon on but no role, `front` is Ready while the DaemonSet of ingress-nginx in `front` has 0 desired pods; `kubectl --context front get ds -n cozy-ingress-nginx` shows DESIRED 0 (the addon installs into `cozy-ingress-nginx`, `templates/helmreleases/ingress-nginx.yaml`).

## Part 2. The controller and the certificate (12–25 min)

RU. Переключитесь на кластер `front` и найдите поды контроллера ingress-nginx: они работают по одному на каждом узле с новой ролью. Найдите ClusterIssuer `academy-ca`, который лабораторная подготовила для учебного центра сертификации. Допишите заготовку `~/web-ingress.yaml`: имя фронтенда в правиле и в разделе `tls`, секрет `front-tls`, порт 80 Service `web` и выдающий сертификаты `academy-ca`. Примените её в кластере `front` и дождитесь, пока cert-manager выпустит сертификат. Проверьте фронтенд командой `curl --cacert ~/academy-ca.crt https://front.academy.192-168-100-201.sslip.io/`.

EN. Switch to cluster `front` and find the pods of the ingress-nginx controller: they run one on each node with the new role. Find the ClusterIssuer `academy-ca` the lab prepared for the training certificate authority. Fill in the draft `~/web-ingress.yaml`: the frontend's name in the rule and in the `tls` section, the secret `front-tls`, port 80 of Service `web` and the issuer `academy-ca`. Apply it in cluster `front` and wait until cert-manager issues the certificate. Check the frontend with `curl --cacert ~/academy-ca.crt https://front.academy.192-168-100-201.sslip.io/`.

Goals:

- `controller`: ingress-nginx pods Running on both workers of `front`, and the learner listed them. Fact: `clusters.front` pods plus `typed`.
- `ingress`: Ingress `web` in `front` with the frontend's host, `tls.secretName: front-tls`, backend Service `web` port 80; Certificate `front-tls` Ready. Fact: `clusters.front` objects (Ingress, Certificate condition Ready).
- `page`: a `curl` over HTTPS to the frontend's host got 200 from a pod of `web`, with the certificate verified (no `-k`). Fact: `ingress.curl[]` (address, code 200, answered by `web-…`, verified true).
- Misconception to model: curl without `--cacert` gets `curl: (60) SSL certificate problem: unable to get local issuer certificate`, because the training CA is not in the system store; curl with `-k` gets 200 but does not count for the goal.

## Part 3. Final goal without a ready command (25–35 min)

RU. Тестировщики спрашивают, что увидит пользователь, если фронтенд перестанет работать. Сделайте так, чтобы у фронтенда не осталось ни одного пода, получите ответ curl по его адресу, а затем верните два пода и убедитесь, что страница снова открывается.

EN. The testers ask what a user will see if the frontend stops working. Make the frontend have no pods at all, get curl's answer at its address, then bring back two pods and make sure the page opens again.

Goals:

- `zero`: Deployment `web` in `front` was scaled to 0 and a `curl` over HTTPS to the host got 503 from the ingress-nginx of `front`. Fact: `clusters.front` Deployment history and `ingress.curl[]` (code 503, answered by ingress-nginx).
- `back`: Deployment `web` has 2 ready replicas again and a later `curl` got 200. Fact: `clusters.front` and `ingress.curl[]` order.
- Hint without a ready command: «Число подов задаёт поле `replicas` у Deployment; поменять его можно командой kubectl в кластере front». No `kubectl scale` line in the hint.
