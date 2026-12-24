// Module 11, the lab lessons: «Фронтенд из Git» (lab c1.front-git: Flux
// installed in cluster front, GitRepository and Kustomization Ready, a change
// of replicas in Git reaching Deployment web, a manual change reverted) and
// «База из Git» (lab c1.db-git: the manifest of Postgres audit in the team's
// repository applied by Flux into tenant-academy through the kubeconfig of
// the service account flux (role cozy:tenant:admin), which the
// platform team hands over, the application Ready, and deleting the file
// deleting the application with prune on; the HelmRelease itself is not
// readable by any tenant level, so the removal is checked on the application). The labs themselves are
// ../labs/front-git.ts and ../labs/db-git.ts.

import { bi } from '../../../../core/i18n';
import { S, after, lab, lesson, src, text } from '../m10/shared';

export const labFrontGit = lesson({
  slug: 'lab-front-git',
  title: bi('Лабораторная работа «Фронтенд из Git»', 'Lab: the frontend from Git'),
  summary: bi(
    'Вы ставите Flux в кластер front, направляете его на репозиторий команды, меняете число подов фронтенда коммитом и видите, как Flux возвращает число, которое поменяли в кластере руками.',
    'You install Flux in the front cluster, point it at the team’s repository, change the number of frontend pods with a commit and watch Flux restore a number that was changed in the cluster by hand.',
  ),
  introduces: [],
  uses: ['cozy.gitops', 'cozy.git-repository', 'cozy.flux-kustomization', 'cozy.flux', 'k8s.deployment'],
  minutes: 35,
  sources: src([S.fluxInstall, S.gitRepository, S.kustomization, S.workshopGitops]),
  sections: [
    text(
      'why',
      'Пока манифесты фронтенда применяют руками, каждый в команде может поменять кластер `front` так, что остальные об этом не узнают. В этой лабораторной вы переведёте фронтенд на Git: всё, что работает в кластере, будет записано в репозитории команды, менять это будут коммитом, а правку в обход репозитория кластер отменит сам.',
      'While the frontend’s manifests are applied by hand, anyone on the team can change the `front` cluster without the others knowing. In this lab you move the frontend to Git: everything that runs in the cluster will be recorded in the team’s repository, changes will be made with a commit, and the cluster will undo a change that bypasses the repository by itself.',
      'hook',
    ),
    text(
      'what',
      'Лабораторная продолжает кластер `front` из модуля 10, где вы администратор по его kubeconfig; если вы не проходили модули 9 и 10, лабораторная сама закажет этот кластер, и подготовка займёт на две-три минуты дольше. Репозиторий команды `http://git.lab/team.git` уже лежит на учебном Git-сервере лабораторной, а в его папке `front` записаны Deployment, Service и Ingress `web`. Сначала вы установите в кластер контроллеры Flux командой `flux install` и проверите, что их поды работают. Затем допишете заготовку с объектами GitRepository и Kustomization, примените её и дождётесь, пока оба станут Ready. Дальше вы склонируете репозиторий, поменяете в нём число подов Deployment `web` с двух на три, отправите коммит и проследите, как изменение дойдёт до кластера. В конце вы без подсказки поменяете число подов прямо в кластере и проверите, что через минуту Flux вернул значение из Git. Команды и цели ждут вас в панели лабораторной слева.',
      'The lab continues cluster `front` from module 10, where you are an administrator through its kubeconfig; if you skipped modules 9 and 10, the lab orders that cluster itself, and the preparation takes two or three minutes longer. The team’s `http://git.lab/team.git` repository is already on the lab’s training Git server, and its `front` directory records Deployment, Service and the `web` Ingress. First you will install the Flux controllers into the cluster with `flux install` and check that their pods run. Then you will fill in the draft with the GitRepository and Kustomization objects, apply it and wait until both are Ready. Next you will clone the repository, change the number of pods of Deployment `web` from two to three, push the commit and follow the change into the cluster. At the end you will change the number of pods right in the cluster on your own and check that a minute later Flux restored the value from Git. The commands and the goals are in the lab panel on the left.',
    ),
    lab('c1.front-git'),
    ...after(
      text(
        'saw',
        'Коммит дошёл до кластера без единой команды kubectl: GitRepository скачал новую версию ветки, а Kustomization применила папку `front` и дождалась, пока третий под станет готов. В выводе `flux get kustomizations` в столбце REVISION стоит ветка и хеш вашего коммита, поэтому по одной строке видно, какая версия репозитория сейчас работает в кластере.',
        'The commit reached the cluster without a single kubectl command: the GitRepository downloaded the branch’s new revision, and the Kustomization applied the `front` directory and waited until the third pod was ready. In the output of `flux get kustomizations` the REVISION column shows the branch and the hash of your commit, so one line tells which revision of the repository runs in the cluster now.',
        'review',
      ),
      text(
        'saw-drift',
        'Ручная правка числа подов продержалась только до следующей сверки. Команда kubectl не вернула ошибки, потому что Kubernetes принял изменение, а через минуту kustomize-controller применил манифест снова и вернул три пода из Git. Так кластер защищён от правок, о которых никто не знает, а срочную правку во время сбоя делают через `flux suspend` и коммит. В следующей лабораторной тот же Flux закажет в тенанте базу данных.',
        'The manual change of the pod count lasted only until the next reconciliation. The kubectl command returned no error, because Kubernetes accepted the change, and a minute later kustomize-controller applied the manifest again and restored three pods from Git. This protects the cluster from changes nobody knows about, while an urgent change during an outage goes through `flux suspend` and a commit. In the next lab the same Flux will order a database in the tenant.',
        'review',
      ),
    ),
  ],
});

export const labDbGit = lesson({
  slug: 'lab-db-git',
  title: bi('Лабораторная работа «База из Git»', 'Lab: a database from Git'),
  summary: bi(
    'Вы кладёте манифест Postgres `audit` в репозиторий команды, и Flux из кластера front заказывает базу в тенанте academy по kubeconfig учётной записи `flux` уровня `admin`; затем вы удаляете файл и видите, что вместе с ним удалилось приложение.',
    'You put the manifest of Postgres `audit` into the team’s repository, and Flux in the front cluster orders the database in the academy tenant with the kubeconfig of the `flux` account at the `admin` level; then you delete the file and see that the application went with it.',
  ),
  introduces: [],
  uses: ['cozy.platform-from-git', 'cozy.flux-kustomization', 'cozy.application', 'cozy.app-conditions', 'cozy.access-level', 'k8s.secret', 'k8s.kubeconfig'],
  minutes: 30,
  sources: src([S.kustomization, S.fluxRemote, S.postgresApp, S.tenantApp]),
  sections: [
    text(
      'why',
      'Фронтенд теперь описан в Git, а базы команды по-прежнему заказывают в консоли и командой kubectl, и об их настройках знает только платформа. Служба безопасности просит отдельную базу `audit` для журнала действий пользователей и хочет видеть в истории репозитория, кто и когда её заказал и менял. В этой лабораторной вы положите заказ базы в тот же репозиторий, что и фронтенд.',
      'The frontend is now described in Git, while the team’s databases are still ordered in the console and with kubectl, and only the platform knows their settings. The security team asks for a separate database `audit` for the log of user actions and wants to see in the repository’s history who ordered and changed it and when. In this lab you put the database order into the same repository as the frontend.',
      'hook',
    ),
    text(
      'what',
      'Flux в кластере `front` уже работает после прошлой лабораторной. Лабораторная играет роль платформенной команды «Веллума»: она заведёт в тенанте сервисную учётную запись `flux`, привязку `flux-admin` к роли `cozy:tenant:admin` и секрет `flux-kubeconfig`, как для конвейера CI в модуле 1. Вы прочитаете этот kubeconfig через `tenantsecrets` и сохраните его в кластере `front` как Secret `academy-kubeconfig` с ключом `value`. Затем вы допишете заготовку Kustomization `platform`, которая применяет папку `platform` репозитория в пространство имён `tenant-academy` через этот kubeconfig, и примените её. Дальше вы добавите в папку `platform` манифест Postgres `audit` с одним экземпляром и томом 1 ГиБ, отправите коммит и будете следить за приложением в тенанте, пока оно не станет Ready. В конце вы без подсказки уберёте базу из тенанта так, как это делают в GitOps, и проверите, что приложение исчезло из `kubectl get postgreses -n tenant-academy`. Сам HelmRelease `postgres-audit` тенанту не виден ни на одном уровне доступа, поэтому удаление проверяют по самому приложению. Команды и цели ждут вас в панели лабораторной слева.',
      'Flux already runs in the `front` cluster after the previous lab. The lab plays Vellum’s platform team: it creates in the tenant the service account `flux`, the binding `flux-admin` to the `cozy:tenant:admin` role and the `flux-kubeconfig` secret, as for the CI pipeline in module 1. You read this kubeconfig through `tenantsecrets` and save it in the `front` cluster as the `academy-kubeconfig` Secret with the `value` key. Then you fill in the draft of the `platform` Kustomization, which applies the repository directory `platform` to the `tenant-academy` namespace through this kubeconfig, and apply it. Next you add to the `platform` directory the manifest of Postgres `audit` with one instance and a 1 GiB volume, push the commit and watch the application in the tenant until it is Ready. At the end you remove the database from the tenant on your own, the way GitOps does it, and check that the application is gone from `kubectl get postgreses -n tenant-academy`. No tenant access level can read the `postgres-audit` HelmRelease itself, so the removal is checked on the application. The commands and the goals are in the lab panel on the left.',
    ),
    lab('c1.db-git'),
    ...after(
      text(
        'saw',
        'Заказ из Git прошёл тот же путь, что и заказ из консоли: Flux отправил объект Postgres в cozystack-api, тот проверил права учётной записи `flux` и схему и создал HelmRelease `postgres-audit`, а оператор CloudNativePG запустил экземпляр. По самому приложению не видно, что его заказал Flux, кроме меток `kustomize.toolkit.fluxcd.io/name` и `kustomize.toolkit.fluxcd.io/namespace`, которые Flux ставит на свои объекты.',
        'The order from Git took the same path as an order from the console: Flux sent the Postgres object to cozystack-api, which checked the permissions of the `flux` account and the schema and created the `postgres-audit` HelmRelease, and the CloudNativePG operator started the instance. The application itself does not show that Flux ordered it, except for the labels `kustomize.toolkit.fluxcd.io/name` and `kustomize.toolkit.fluxcd.io/namespace` that Flux puts on its objects.',
        'review',
      ),
      text(
        'saw-prune',
        'Когда вы удалили файл и отправили коммит, Flux сравнил новую версию со списком созданных объектов в статусе Kustomization, нашёл приложение, файла которого больше нет в Git, и удалил его, а платформа удалила HelmRelease, экземпляр и том. С базой `audit` это было безопасно, потому что данных в ней не было. Рабочие базы помечают аннотацией `kustomize.toolkit.fluxcd.io/prune: disabled`, чтобы такой коммит их не удалил.',
        'When you deleted the file and pushed the commit, Flux compared the new revision with the list of created objects in the Kustomization status, found an application whose file was no longer in Git and deleted it, and the platform deleted the HelmRelease, the instance and the volume. With the `audit` database this was safe, because it held no data. Production databases carry the annotation `kustomize.toolkit.fluxcd.io/prune: disabled`, so that such a commit does not delete them.',
        'review',
      ),
    ),
  ],
});
