// Module 10, the lab lessons: «Фронтенд по HTTPS» (lab c1.front-https: the
// ingress-nginx addon of cluster front in Proxied mode with the frontend's
// host, the role ingress-nginx on the node group, cert-manager, an Ingress
// web with tls, curl over HTTPS gets the page, and 503 with zero pods) and
// «База по внешнему адресу» (lab c1.db-external: `external: true` on Postgres
// reports, the Service postgres-reports-external-write with an address from
// the pool, psql over TLS with a minted password, a refused plain connection,
// then external access off and the address released). The labs themselves
// are ../labs/front-https.ts and ../labs/db-external.ts.

import { bi } from '../../../../core/i18n';
import { NAMES, S, after, lab, lesson, src, text } from './shared';

export const labFrontHttps = lesson({
  slug: 'lab-front-https',
  title: bi('Лабораторная работа «Фронтенд по HTTPS»', 'Lab: the frontend over HTTPS'),
  summary: bi(
    'От имени администратора тенанта academy вы публикуете фронтенд кластера front по имени в домене тенанта: включаете дополнения ingress-nginx в режиме Proxied и cert-manager, даёте группе узлов роль ingress-nginx, пишете Ingress с сертификатом, получаете страницу через curl, а потом убираете поды и видите ответ 503.',
    'As the administrator of the academy tenant you publish the frontend of the front cluster by a name in the tenant domain: you turn on the ingress-nginx addon in Proxied mode and cert-manager, give a node group the role ingress-nginx, write an Ingress with a certificate, get the page with curl, and then remove the pods and see the response 503.',
  ),
  introduces: [],
  uses: ['cozy.ingress-proxied', 'cozy.app-hostname', 'cozy.tenant-ingress', 'cozy.metallb', 'k8s.ingress', 'k8s.service', 'k8s.deployment', 'k8s.addon'],
  minutes: 35,
  sources: src([S.kubernetesApp, S.kubernetesChart, S.nodesValues, S.ingressNginx, S.certManager, S.curl]),
  sections: [
    text(
      'why',
      'Тестировщики ждут фронтенд по постоянному адресу с HTTPS, а не через проброс порта с ноутбука разработчика. Публикация через ingress тенанта не требует от команды ни своего адреса из пула, ни записи DNS: имя в домене тенанта уже ведёт к контроллеру ingress. В этой лабораторной вы соберёте весь путь из урока сами, от значений кластера до правила Ingress, и проверите его тем же curl, что и тестировщики.',
      'The testers expect the frontend at a permanent HTTPS address, not through a port forward from a developer’s laptop. Publishing through the tenant ingress needs neither an address of the team’s own from the pool nor a DNS record: a name in the tenant domain already leads to the ingress controller. In this lab you build the whole path from the lesson yourself, from the cluster’s values to the Ingress rule, and check it with the same curl the testers use.',
      'hook',
    ),
    text(
      'what',
      `Лабораторная работает от имени администратора тенанта academy, а в кластере \`front\` вы администратор по его kubeconfig, как в модуле 9; Deployment \`web\` с двумя подами и Service \`web\` там уже работают. Сначала вы допишете в заготовку манифеста кластера \`front\` дополнения ingress-nginx в режиме Proxied с именем \`${NAMES.frontHost}\` и cert-manager, а группе узлов \`front-workers\` от имени суперадминистратора тенанта дадите роль \`ingress-nginx\`: группы узлов меняет только этот уровень. Роль меняет шаблон рабочих машин, поэтому платформа по одной заменит обе машины группы новыми; дождитесь, пока \`kubectl --context front get nodes\` покажет два готовых узла с \`ingress-nginx\` в столбце \`ROLES\`. Затем вы переключитесь на контекст кластера \`front\`, найдёте поды контроллера ingress-nginx, создадите ClusterIssuer \`academy-ca\` из готового файла \`academy-ca-issuer.yaml\`, чтобы выдавать сертификаты учебным центром сертификации, ключ которого лабораторная подготовила, и допишете заготовку Ingress \`web\` с разделом \`tls\`. Адрес учебной платформы закрыт от интернета, поэтому публичный центр сертификации ей сертификат не выдаст, и curl проверяет сертификат по файлу учебного центра. Цель засчитывается, когда curl по адресу фронтенда получает страницу с кодом 200. В конце вы без подсказки уменьшите Deployment \`web\` до нуля, получите от curl код 503 и вернёте два пода. Команды и цели ждут вас в панели лабораторной слева.`,
      `In this lab you work as the administrator of the academy tenant, and in the \`front\` cluster you are an administrator through its kubeconfig, as in module 9; the \`web\` Deployment with two pods and the \`web\` Service already run there. First you will add to the draft manifest of cluster \`front\` the ingress-nginx addon in Proxied mode with the name \`${NAMES.frontHost}\` and cert-manager, and, as the tenant’s super-admin, give the node group \`front-workers\` the \`ingress-nginx\` role: only this level changes node groups. The role changes the template of the workers, so the platform will replace both machines of the group with new ones, one at a time; wait until \`kubectl --context front get nodes\` shows two ready nodes with \`ingress-nginx\` in the \`ROLES\` column. Then you will switch to the context of cluster \`front\`, find the pods of the ingress-nginx controller, create the \`academy-ca\` ClusterIssuer from the ready file \`academy-ca-issuer.yaml\` to issue certificates from a training certificate authority whose key the lab prepared, and fill in the draft of Ingress \`web\` with a \`tls\` section. The training platform’s address is closed to the internet, so a public certificate authority will not issue a certificate for it, and curl checks the certificate with the training authority’s file. The goal counts when curl gets the page with the code 200 at the frontend’s address. At the end you will scale the \`web\` Deployment down to zero on your own, get 503 from curl and bring the two pods back. The commands and the goals wait for you in the lab panel on the left.`,
    ),
    lab('c1.front-https'),
    ...after(
      text(
        'saw',
        'Вы прошли весь путь из урока руками. Значения `addons.ingressNginx` дали две вещи в пространстве имён тенанта: правило с ssl-passthrough в ingress тенанта и Service `kubernetes-front-ingress-nginx`, а роль `ingress-nginx` дала контроллеру кластера узлы, на которых он работает. Узлы с ролью оказались новыми машинами: роль изменила шаблон группы, и платформа заменила обе машины по одной, а поды `web` на это время переехали. Пока роли не было, DaemonSet контроллера не запускал ни одного пода, хотя приложение `front` было Ready; эту ловушку чарт оставляет на совести команды и предупреждает о ней только в тексте NOTES.',
        'You walked the whole path of the lesson by hand. The values `addons.ingressNginx` gave two things in the tenant’s namespace: a rule with ssl-passthrough in the tenant ingress and the `kubernetes-front-ingress-nginx` Service, while the `ingress-nginx` role gave the cluster’s controller nodes to run on. The nodes with the role were new machines: the role changed the group’s template, so the platform replaced both machines one at a time, and the `web` pods moved meanwhile. Until the role was there, the controller’s DaemonSet ran no pods, although application `front` was Ready; the chart leaves this trap to the team and warns about it only in the NOTES text.',
        'review',
      ),
      text(
        'saw-codes',
        'Коды ответа совпали со схемой. С подами curl получил 200 от пода `web`, без подов — 503 от ingress-nginx кластера `front`, который расшифровал запрос и нашёл правило, но не нашёл, кому его отдать. Сертификат выпустил cert-manager в вашем кластере, а платформа его ни разу не видела: контроллер тенанта передавал поток, не расшифровывая. Поэтому за срок действия и продление сертификата отвечает команда, а не платформа. Следующий урок разбирает второй путь публикации, а в лабораторной после него вы опубликуете этим путём базу, протокол которой не HTTP.',
        'The response codes matched the diagram. With pods curl got 200 from a `web` pod, and without pods it got 503 from the ingress-nginx of cluster `front`, which decrypted the request and found the rule but found nobody to hand it to. cert-manager issued the certificate in your cluster, and the platform never saw it: the tenant’s controller passed the stream without decrypting it. So the team, not the platform, is responsible for the certificate’s lifetime and renewal. The next lesson covers the second way of publishing, and in the lab after it you will use that way to publish a database that does not speak HTTP.',
        'review',
      ),
    ),
  ],
});

export const labDbExternal = lesson({
  slug: 'lab-db-external',
  title: bi('Лабораторная работа «База по внешнему адресу»', 'Lab: a database at an external address'),
  summary: bi(
    'От имени администратора тенанта academy вы включаете внешний доступ к Postgres `reports`, находите адрес, который MetalLB выдал Service `postgres-reports-external-write`, получаете пароль пользователя `analyst` и подключаетесь по этому адресу с TLS, видите отказ подключению без шифрования, а затем выключаете внешний доступ и проверяете, что адрес освободился.',
    'As the administrator of the academy tenant you turn on external access to Postgres `reports`, find the address MetalLB gave the `postgres-reports-external-write` Service, mint a password for the `analyst` user and connect at that address over TLS, see a plain connection rejected, and then turn external access off and check that the address was released.',
  ),
  introduces: [],
  uses: ['cozy.external-service', 'cozy.metallb', 'cozy.application', 'cozy.cloudnative-pg', 'k8s.service'],
  minutes: 25,
  sources: src([S.postgresApp, S.postgresChart, S.credentials, S.metallb, S.pgSsl]),
  sections: [
    text(
      'why',
      'Аналитик финансового отдела строит отчёты в своей программе на ноутбуке, и ему нужна база `reports`, а не кластер Kubernetes. Протокол PostgreSQL не проходит через ingress, поэтому базе нужен свой адрес. В этой лабораторной вы откроете его, подключитесь так, как подключится аналитик, и закроете снова, когда отчёт построен: открытый без нужды адрес базы видят все, кто может до него дотянуться.',
      'An analyst from the finance department builds reports in a program on their laptop and needs the `reports` database, not a Kubernetes cluster. The PostgreSQL protocol does not go through ingress, so the database needs an address of its own. In this lab you open it, connect the way the analyst will, and close it again once the report is built: a database address left open for no reason is visible to anyone who can reach it.',
      'hook',
    ),
    text(
      'what',
      'Лабораторная работает от имени администратора тенанта academy. База `reports` с пользователем `analyst` уже есть; если вы её не заказывали в прошлых модулях, лабораторная закажет её сама. Вы включите у неё поле `external` и будете следить за Service тенанта, пока у `postgres-reports-external-write` в столбце EXTERNAL-IP не появится адрес из пула. Затем выдайте пароль пользователя `analyst` через Credentials API, как в модуле 3, и подключитесь клиентом psql по внешнему адресу с параметром `sslmode=require`. Подключение с `sslmode=disable` получит отказ, и вы прочитаете, что пишет сервер. В конце вы без подсказки выключите внешний доступ и убедитесь, что Service и адрес исчезли. Команды и цели ждут вас в панели лабораторной слева.',
      'In this lab you work as the administrator of the academy tenant. The `reports` database with the `analyst` user already exists; if you did not order it in earlier modules, the lab orders it itself. You will turn on its `external` field and watch the tenant’s Services until `postgres-reports-external-write` shows an address from the pool in the EXTERNAL-IP column. Then you will mint the password of the `analyst` user through the Credentials API, as in module 3, and connect with psql at the external address with `sslmode=require`. A connection with `sslmode=disable` will be rejected, and you will read what the server says. At the end you will turn external access off on your own and make sure the Service and the address are gone. The commands and the goals wait for you in the lab panel on the left.',
    ),
    lab('c1.db-external'),
    ...after(
      text(
        'saw',
        'Поле `external: true` добавило к базе один объект, Service `postgres-reports-external-write` типа LoadBalancer, и MetalLB выдал ему адрес из того же пула, что и контроллеру ingress. Service ведёт только на основной экземпляр, поэтому через внешний адрес в базу можно писать, а после переключения основного экземпляра адрес останется прежним. Подключение без шифрования сервер отклонил по правилам pg_hba, которые чарт пишет для внешней базы, а с `sslmode=require` и выданным паролем аналитик получил доступ. Эти правила действуют на все соединения по сети: сервис тенанта, который подключался бы к `postgres-reports-rw` без TLS, тоже получал бы отказ, пока поле `external` включено.',
        'The `external: true` field added one object to the database, the LoadBalancer Service `postgres-reports-external-write`, and MetalLB gave it an address from the same pool as the ingress controller. The Service leads only to the primary, so the external address accepts writes, and after a failover the address stays the same. The server rejected the unencrypted connection by the pg_hba rules the chart writes for an external database, and with `sslmode=require` and the minted password the analyst got in. These rules apply to every network connection: a tenant service connecting to `postgres-reports-rw` without TLS would be rejected too while the `external` field is on.',
        'review',
      ),
      text(
        'saw-off',
        'Когда вы выключили поле `external`, чарт удалил Service, и адрес вернулся в пул: следующий Service типа LoadBalancer в платформе может получить его снова. Если аналитику доступ нужен постоянно, оставьте внешний адрес включённым, но выдайте ему отдельного пользователя с правами только на чтение, а пароль отзывайте, когда аналитик уходит из проекта; как это делается, показывал модуль 3.',
        'When you turned the `external` field off, the chart deleted the Service, and the address went back to the pool: the next LoadBalancer Service on the platform may get it again. If the analyst needs access all the time, keep the external address on but give them a separate read-only user, and revoke the password when the analyst leaves the project; module 3 showed how.',
        'review',
      ),
    ),
  ],
});
