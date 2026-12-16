// Task "rollout": put out a new image of a web server and roll it back.
// Stops: kubecfg rollingupdate (v0.2), kubectl rollingupdate with a second
// controller (v0.9), kubectl rolling-update --image (v0.17), the Deployment
// rolled out by the server and kubectl rollout undo (v1.2), kubectl set image
// and rollout status (v1.3), apps/v1 (v1.9, unchanged to this day).
// The commands and flags come from the v0.9.0, v0.17.0 and v1.3.0 trees and
// were run on those builds. --image first appeared in v0.16, but there
// addDeploymentKeyToReplicationController in pkg/kubectl/cmd/rollingupdate.go
// updated the old controller twice from the same stale copy, so the second
// update always failed with a conflict; v0.17 retries with a fresh copy.
// The v1.9 error is recorded on the v1.6 build.

import { bi } from '../../../core/i18n';
import type { Goal, LabelMatch, Task, TaskFile } from './types';

/** A v1beta1 replication controller of the v0.9 stop (field names: pkg/api/v1beta1/types.go of v0.9.0). */
const rc1beta1 = (name: string, version: string, image: string): TaskFile => ({
  name: `${name}.json`,
  body: `${JSON.stringify({
    kind: 'ReplicationController',
    apiVersion: 'v1beta1',
    id: name,
    labels: { app: 'web' },
    desiredState: {
      replicas: 3,
      replicaSelector: { app: 'web', version },
      podTemplate: {
        labels: { app: 'web', version },
        desiredState: { manifest: { version: 'v1beta1', id: name, containers: [{ name: 'web', image }] } },
      },
    },
  }, null, 2)}\n`,
});

const deployment = (apiVersion: string, selector: boolean, image = 'nginx', name = 'web.yaml'): TaskFile => ({
  name,
  body: `apiVersion: ${apiVersion}
kind: Deployment
metadata:
  name: web
spec:
  replicas: 3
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
        image: ${image}
`,
});

const text = {
  three: bi('Работают три копии веб-сервера.', 'Three copies of the web server are running.'),
  updated: bi('Все копии заменены на образ nginx:1.9.', 'Every copy is replaced with the nginx:1.9 image.'),
  rolledBack: bi('После отката копии снова работают на прежнем образе nginx.', 'After the rollback the copies run the previous nginx image again.'),
};

/** Goals on an object field: the image of the pod template. */
function imageGoals(kind: string, podImage: string, labels: LabelMatch, exists: Goal['text']): Goal[] {
  return [
    { id: 'exists', text: exists, check: { type: 'exists', kind, name: 'web' } },
    { id: 'three', text: text.three, check: { type: 'running', labels, count: 3, atLeast: true } },
    // The running pods, not the template: the goal ticks once the copies are replaced.
    { id: 'updated', text: text.updated, check: { type: 'running', labels, count: 3, where: { path: podImage, equals: 'nginx:1.9' } } },
    { id: 'rolledBack', text: text.rolledBack, after: 'updated', check: { type: 'running', labels, count: 3, where: { path: podImage, equals: 'nginx' } } },
  ];
}

const deploymentGoals = imageGoals('Deployment', 'spec.containers.0.image', { app: 'web' }, bi('В кластере есть Deployment с именем web.', 'The cluster has a Deployment named web.'));

export const ROLLOUT: Task = {
  id: 'rollout',
  title: bi('Выкатить новый образ и откатить его', 'Roll out a new image and roll it back'),
  situation: bi(
    'Веб-сервер работает в трёх копиях на образе nginx, и команда хочет перевести его на nginx:1.9 так, чтобы сайт всё время отвечал. Если с новым образом что-то пойдёт не так, копии нужно быстро вернуть на прежний образ.',
    'The web server runs three copies of the nginx image, and the team wants to move it to nginx:1.9 while the site keeps serving requests. If something goes wrong with the new image, the copies must quickly go back to the previous one.',
  ),
  features: ['replication-controller', 'kubecfg', 'kubectl-rolling-update', 'deployment', 'deployment-rollback', 'rollout-status'],
  stops: [
    {
      version: 'v0.2',
      title: bi('kubecfg rollingupdate удаляет поды по одному', 'kubecfg rollingupdate deletes the pods one by one'),
      explain: bi(
        'В 2014 году выкатку ведёт клиент. Команда kubecfg rollingupdate меняет образ в шаблоне пода контроллера репликации, а потом сама удаляет поды контроллера по одному и после каждого ждёт столько, сколько задано флагом -u. Контроллер видит, что пода не хватает, и создаёт новый уже из изменённого шаблона. Откат делается той же командой с прежним образом.',
        'In 2014 the client drives the rollout. kubecfg rollingupdate changes the image in the replication controller’s pod template, then deletes the controller’s pods one by one and waits for the time given by the -u flag after each. The controller sees that a pod is missing and creates a new one from the changed template. A rollback is the same command with the previous image.',
      ),
      files: [],
      commands: [
        { cmd: 'kubecfg run nginx 3 web', goal: 'exists', note: bi('создаёт контроллер репликации web с тремя копиями nginx', 'creates the replication controller web with three copies of nginx') },
        { cmd: 'kubecfg -u 5s -image nginx:1.9 rollingupdate web', goal: 'updated', note: bi('меняет образ в шаблоне и удаляет поды по одному раз в пять секунд; пока команда работает, терминал занят, потому что выкатку ведёт сам клиент', 'changes the image in the template and deletes the pods one every five seconds; the terminal stays busy while it runs, because the client itself drives the rollout') },
        { cmd: 'kubecfg list pods', note: bi('показывает поды и их образы: новые поды уже с nginx:1.9', 'shows the pods and their images: the new pods already run nginx:1.9') },
        { cmd: 'kubecfg -u 5s -image nginx rollingupdate web', goal: 'rolledBack', note: bi('откатывает: та же замена подов, только с прежним образом', 'rolls back: the same replacement of the pods, with the previous image') },
      ],
      goals: imageGoals('ReplicationController', 'desiredState.manifest.containers.0.image', { replicationController: 'web' }, bi('В кластере есть контроллер репликации web.', 'The cluster has a replication controller named web.')),
      easier: bi(
        'Раньше новую версию службы выкладывали на машины скриптом. Здесь клиенту достаточно поменять шаблон и удалять поды, а новые поды создаёт контроллер, и скедулер сам выбирает для них узлы.',
        'Before, a new version of a service was pushed to the machines by a script. Here the client only changes the template and deletes pods, the controller creates the new pods, and the scheduler picks their nodes.',
      ),
      docs: [
        { label: bi('Команда rollingupdate в kubecfg v0.2', 'The rollingupdate command of kubecfg v0.2'), url: 'https://github.com/kubernetes/kubernetes/blob/v0.2/cmd/kubecfg/kubecfg.go' },
        { label: bi('Как kubecfg заменяет поды (v0.4)', 'How kubecfg replaces the pods (v0.4)'), url: 'https://github.com/kubernetes/kubernetes/blob/v0.4/pkg/kubecfg/kubecfg.go' },
      ],
    },
    {
      // verified: false — no v0.9 build yet.
      version: 'v0.9',
      title: bi('kubectl rollingupdate переносит копии на второй контроллер', 'kubectl rollingupdate moves the copies to a second controller'),
      explain: bi(
        'В v0.9 выкатка переехала в kubectl и стала безопаснее. Новая версия описывается вторым контроллером репликации с другим именем и другим значением метки version в селекторе. Команда kubectl rollingupdate создаёт этот контроллер, по одной увеличивает его копии и уменьшает копии старого, а в конце удаляет старый контроллер. Всё это по-прежнему делает клиент: если прервать команду, в кластере останутся оба контроллера. Откат делается той же командой в обратную сторону.',
        'In v0.9 the rollout moved into kubectl and became safer. The new version is described by a second replication controller with another name and another value of the version label in its selector. kubectl rollingupdate creates that controller, adds its copies one at a time while removing copies of the old one, and deletes the old controller at the end. The client still does all of this: if the command is interrupted, both controllers stay in the cluster. A rollback is the same command in the opposite direction.',
      ),
      files: [rc1beta1('web', 'v1', 'nginx'), rc1beta1('web-v2', 'v2', 'nginx:1.9')],
      commands: [
        { cmd: 'kubectl create -f ~/web.json', goal: 'exists', note: bi('создаёт контроллер web с меткой version=v1', 'creates the controller web with the label version=v1') },
        { cmd: 'kubectl rollingupdate web -f ~/web-v2.json --update-period=5s', goal: 'updated', note: bi('создаёт контроллер web-v2 и переносит на него копии по одной; в выводе видно, сколько копий у каждого контроллера на каждом шаге', 'creates the controller web-v2 and moves the copies onto it one at a time; the output shows how many copies each controller has at every step') },
        { cmd: 'kubectl get replicationcontrollers', note: bi('показывает, какой контроллер остался', 'shows which controller remains') },
        { cmd: 'kubectl rollingupdate web-v2 -f ~/web.json --update-period=5s', goal: 'rolledBack', note: bi('откатывает: переносит копии обратно на контроллер web', 'rolls back: moves the copies back to the controller web') },
      ],
      goals: [
        { id: 'exists', text: bi('В кластере есть контроллер репликации web.', 'The cluster has a replication controller named web.'), check: { type: 'exists', kind: 'ReplicationController', name: 'web' } },
        { id: 'three', text: text.three, check: { type: 'running', labels: { app: 'web' }, count: 3, atLeast: true } },
        { id: 'updated', text: bi('Все три копии работают от контроллера web-v2 с меткой version=v2.', 'All three copies run under the controller web-v2 with the label version=v2.'), check: { type: 'running', labels: { app: 'web', version: 'v2' }, count: 3 } },
        { id: 'rolledBack', text: bi('После отката все три копии снова работают от контроллера web с меткой version=v1.', 'After the rollback all three copies run under the controller web with the label version=v1 again.'), after: 'updated', check: { type: 'running', labels: { app: 'web', version: 'v1' }, count: 3 } },
      ],
      failsBefore: {
        version: 'v0.4',
        cmd: 'kubectl rollingupdate web -f ~/web-v2.json --update-period=5s',
        expect: 'kubectl: command not found\\. Kubernetes v0\\.4 ships kubecfg',
        explain: bi(
          'В v0.4 утилиты kubectl ещё нет, есть только kubecfg, и её rollingupdate умеет лишь удалять поды одного контроллера.',
          'v0.4 has no kubectl yet, only kubecfg, whose rollingupdate can only delete the pods of one controller.',
        ),
      },
      easier: bi(
        'Старые и новые копии работают одновременно, и их число не падает ниже заданного: kubectl сначала добавляет новую копию, а потом убирает старую. Новая версия описана целым манифестом, поэтому вместе с образом можно поменять и остальной шаблон пода.',
        'Old and new copies run side by side, and their number never drops below the requested one: kubectl adds a new copy before it removes an old one. The new version is a whole manifest, so the rest of the pod template can change together with the image.',
      ),
      docs: [
        { label: bi('Команда kubectl rollingupdate в v0.9', 'The kubectl rollingupdate command in v0.9'), url: 'https://github.com/kubernetes/kubernetes/blob/v0.9.0/pkg/kubectl/cmd/rollingupdate.go' },
        { label: bi('Контроллер репликации в документации v0.9', 'The replication controller in the v0.9 docs'), url: 'https://github.com/kubernetes/kubernetes/blob/v0.9.0/docs/replication-controller.md' },
      ],
    },
    {
      // --image, run-container and its run-container label: the v0.17.0 tree.
      version: 'v0.17',
      title: bi('kubectl rolling-update --image', 'kubectl rolling-update --image'),
      explain: bi(
        'В v0.15 команду переименовали в kubectl rolling-update. Флаг --image, с которым она меняет только образ без второго манифеста, появился в v0.16, но там выкатка завершалась ошибкой «the resource was updated»: kubectl дважды обновлял старый контроллер из одной и той же устаревшей копии. В v0.17 это исправили. Второй контроллер kubectl создаёт сам: копирует шаблон старого, ставит новый образ и добавляет метку deployment со значением хеша шаблона, чтобы селекторы не пересекались. В конце kubectl удаляет старый контроллер и даёт новому прежнее имя web. Выкатку по-прежнему ведёт клиент, а прерванную выкатку с v0.17 откатывают той же командой с флагом --rollback.',
        'In v0.15 the command was renamed kubectl rolling-update. The --image flag, which changes just the image without a second manifest, appeared in v0.16, but there the rollout failed with "the resource was updated": kubectl updated the old controller twice from the same stale copy. v0.17 fixed this. kubectl creates the second controller itself: it copies the old one’s template, sets the new image and adds a deployment label holding a hash of the template, so that the selectors do not overlap. At the end kubectl deletes the old controller and gives the new one the old name web. The client still drives the rollout, and from v0.17 the --rollback flag of the same command reverts an interrupted one.',
      ),
      files: [],
      commands: [
        { cmd: 'kubectl run-container web --image=nginx --replicas=3', goal: 'exists', note: bi('создаёт ReplicationController web с тремя копиями и меткой run-container=web', 'creates the ReplicationController web with three copies and the label run-container=web') },
        { cmd: 'kubectl rolling-update web --image=nginx:1.9 --update-period=5s', goal: 'updated', note: bi('создаёт второй контроллер, переносит на него копии по одной и в конце переименовывает его в web; каждый шаг печатается в терминале', 'creates a second controller, moves the copies onto it one at a time and renames it to web at the end; each step is printed in the terminal') },
        { cmd: 'kubectl get rc', note: bi('показывает, что после выкатки снова один контроллер web', 'shows that after the rollout there is one controller web again') },
        { cmd: 'kubectl rolling-update web --image=nginx --update-period=5s', goal: 'rolledBack', note: bi('откатывает: такая же замена с прежним образом', 'rolls back: the same replacement with the previous image') },
      ],
      // kubectl run-container labels the copies run-container=web; the kubectl of v1.x, run=web.
      goals: imageGoals('ReplicationController', 'spec.containers.0.image', [{ 'run-container': 'web' }, { run: 'web' }], bi('В кластере есть ReplicationController с именем web.', 'The cluster has a ReplicationController named web.')),
      easier: bi(
        'Для смены образа больше не нужен второй манифест с ручной меткой version: kubectl строит новый контроллер сам и возвращает ему прежнее имя, поэтому скрипты, которые обращаются к контроллеру web, продолжают работать.',
        'Changing the image no longer needs a second manifest with a hand-made version label: kubectl builds the new controller itself and gives it back the old name, so scripts that refer to the controller web keep working.',
      ),
      docs: [
        { label: bi('Команда kubectl rolling-update в v0.17', 'The kubectl rolling-update command in v0.17'), url: 'https://github.com/kubernetes/kubernetes/blob/v0.17.0/docs/kubectl_rolling-update.md' },
        { label: bi('Как kubectl ведёт выкатку (v0.17)', 'How kubectl drives the rollout (v0.17)'), url: 'https://github.com/kubernetes/kubernetes/blob/v0.17.0/pkg/kubectl/rolling_updater.go' },
      ],
    },
    {
      version: 'v1.2',
      title: bi('Выкатку ведёт Deployment, откат — kubectl rollout undo', 'A Deployment drives the rollout, kubectl rollout undo rolls back'),
      explain: bi(
        'В v1.2 появился Deployment в группе extensions/v1beta1, и выкатка переехала на сервер. Достаточно заменить шаблон пода в Deployment, например командой kubectl replace с новым манифестом: контроллер Deployment создаст новый ReplicaSet и перенесёт на него копии, даже если клиент сразу отключится. Каждый прежний шаблон Deployment сохраняет как ревизию, поэтому откат делается одной командой kubectl rollout undo: она записывает номер ревизии в поле rollbackTo, и откат выполняет сервер.',
        'v1.2 introduced the Deployment in the extensions/v1beta1 group, and the rollout moved to the server. All you have to do is replace the Deployment’s pod template, for example with kubectl replace and a new manifest: the Deployment controller creates a new ReplicaSet and moves the copies onto it even if the client disconnects at once. The Deployment remembers every template as a revision, so a rollback is one command, kubectl rollout undo: it writes the revision number into the rollbackTo field, and the server performs the rollback.',
      ),
      files: [deployment('extensions/v1beta1', false), deployment('extensions/v1beta1', false, 'nginx:1.9', 'web-v2.yaml')],
      commands: [
        { cmd: 'kubectl create -f ~/web.yaml', goal: 'exists', note: bi('создаёт Deployment с тремя копиями nginx', 'creates the Deployment with three copies of nginx') },
        { cmd: 'kubectl replace -f ~/web-v2.yaml', goal: 'updated', note: bi('заменяет шаблон на образ nginx:1.9; команда сразу возвращает управление, а копии переносит сервер', 'replaces the template with the nginx:1.9 image; the command returns at once, and the server moves the copies') },
        { cmd: 'kubectl get rs', note: bi('показывает два ReplicaSet: новый набирает копии, старый их отдаёт', 'shows two ReplicaSets: the new one gains copies while the old one loses them') },
        { cmd: 'kubectl rollout history deployment/web', note: bi('показывает ревизии Deployment', 'shows the Deployment’s revisions') },
        { cmd: 'kubectl rollout undo deployment/web', goal: 'rolledBack', note: bi('возвращает предыдущую ревизию шаблона', 'brings back the previous revision of the template') },
      ],
      goals: deploymentGoals,
      easier: bi(
        'Выкатку больше не нужно держать открытой в терминале: её ведёт контроллер в кластере, а прежние шаблоны хранятся как ревизии, поэтому для отката не нужен старый манифест.',
        'The rollout no longer has to stay open in a terminal: a controller in the cluster drives it, and the previous templates are kept as revisions, so a rollback needs no old manifest.',
      ),
      docs: [
        { label: bi('Deployments в документации v1.2', 'Deployments in the v1.2 docs'), url: 'https://github.com/kubernetes/kubernetes/blob/v1.2.0/docs/user-guide/deployments.md' },
        { label: bi('Команда kubectl rollout undo в v1.2', 'The kubectl rollout undo command in v1.2'), url: 'https://github.com/kubernetes/kubernetes/blob/v1.2.0/docs/user-guide/kubectl/kubectl_rollout_undo.md' },
      ],
    },
    {
      // verified: false — no v1.3 build yet; set image and rollout status are read from the v1.3.0 tree.
      version: 'v1.3',
      title: bi('kubectl set image и kubectl rollout status', 'kubectl set image and kubectl rollout status'),
      explain: bi(
        'В v1.3 у kubectl появились две команды для Deployment. kubectl set image меняет образ контейнера в шаблоне без второго манифеста, а kubectl rollout status ждёт, пока все копии перейдут на новый шаблон, и печатает ход выкатки. Deployment по-прежнему живёт в группе extensions/v1beta1, и откат по-прежнему выполняет сервер по полю rollbackTo.',
        'v1.3 gave kubectl two commands for a Deployment. kubectl set image changes a container’s image in the template without a second manifest, and kubectl rollout status waits until every copy runs the new template and prints how the rollout goes. The Deployment still lives in the extensions/v1beta1 group, and the server still performs the rollback through the rollbackTo field.',
      ),
      files: [deployment('extensions/v1beta1', false)],
      commands: [
        { cmd: 'kubectl create -f ~/web.yaml', goal: 'exists', note: bi('создаёт Deployment с тремя копиями nginx', 'creates the Deployment with three copies of nginx') },
        { cmd: 'kubectl set image deployment/web web=nginx:1.9', goal: 'updated', note: bi('меняет образ контейнера web, не трогая манифест', 'changes the image of the web container without touching the manifest') },
        { cmd: 'kubectl rollout status deployment/web', note: bi('ждёт, пока все копии перейдут на новый образ', 'waits until every copy runs the new image') },
        { cmd: 'kubectl rollout undo deployment/web', goal: 'rolledBack', note: bi('возвращает предыдущую ревизию шаблона', 'brings back the previous revision of the template') },
      ],
      goals: deploymentGoals,
      easier: bi(
        'Для смены образа не нужен второй манифест, а за выкаткой не надо следить командой kubectl get rs: kubectl rollout status сообщает, когда она закончилась.',
        'Changing the image needs no second manifest, and the rollout no longer has to be watched with kubectl get rs: kubectl rollout status tells you when it is done.',
      ),
      docs: [
        { label: bi('Deployments в документации v1.3', 'Deployments in the v1.3 docs'), url: 'https://github.com/kubernetes/kubernetes/blob/v1.3.0/docs/user-guide/deployments.md' },
        { label: bi('Команда kubectl set image в v1.3', 'The kubectl set image command in v1.3'), url: 'https://github.com/kubernetes/kubernetes/blob/v1.3.0/pkg/kubectl/cmd/set/set_image.go' },
      ],
    },
    {
      version: 'v1.9',
      title: bi('apps/v1, kubectl set image и rollout status', 'apps/v1, kubectl set image and rollout status'),
      explain: bi(
        'В v1.9 Deployment стал стабильным в группе apps/v1, где selector обязателен, и этот способ не меняется до сих пор: манифест в apps/v1 принимают все следующие версии, а Deployment в extensions/v1beta1 API-сервер перестал обслуживать в v1.16. Команды kubectl set image и kubectl rollout status остались прежними. В apps/v1 нет поля rollbackTo, но kubectl v1.9 по-прежнему откатывает Deployment через подресурс rollback группы extensions/v1beta1, то есть на сервере. Брать шаблон из ReplicaSet нужной ревизии и записывать его в Deployment сам kubectl начал в v1.13.',
        'In v1.9 Deployment became stable in the apps/v1 group, where selector is required, and this approach has not changed since: every later version accepts the apps/v1 manifest, while the API server stopped serving Deployment from extensions/v1beta1 in v1.16. kubectl set image and kubectl rollout status stay the same. apps/v1 has no rollbackTo field, but kubectl v1.9 still rolls a Deployment back through the rollback subresource of extensions/v1beta1, that is, on the server. kubectl itself started taking the template from the revision’s ReplicaSet and writing it into the Deployment in v1.13.',
      ),
      files: [deployment('apps/v1', true)],
      commands: [
        { cmd: 'kubectl create -f ~/web.yaml', goal: 'exists', note: bi('создаёт Deployment с тремя копиями nginx', 'creates the Deployment with three copies of nginx') },
        { cmd: 'kubectl set image deployment/web web=nginx:1.9', goal: 'updated', note: bi('меняет образ контейнера web, не трогая манифест', 'changes the image of the web container without touching the manifest') },
        { cmd: 'kubectl rollout status deployment/web', note: bi('ждёт, пока все копии перейдут на новый образ', 'waits until every copy runs the new image') },
        { cmd: 'kubectl rollout history deployment/web', note: bi('показывает ревизии Deployment', 'shows the Deployment’s revisions') },
        { cmd: 'kubectl rollout undo deployment/web', goal: 'rolledBack', note: bi('возвращает предыдущую ревизию шаблона', 'brings back the previous revision of the template') },
      ],
      goals: deploymentGoals,
      failsBefore: {
        version: 'v1.6',
        cmd: 'kubectl create -f ~/web.yaml',
        expect: 'no kind "Deployment" is registered for version "apps/v1"',
        explain: bi(
          'В v1.6 группы apps/v1 ещё нет: она появилась в v1.9. API-сервер v1.6 отвечает, что не знает объекта Deployment в версии apps/v1, и ничего не создаёт.',
          'v1.6 has no apps/v1 group yet: it appeared in v1.9. The v1.6 API server answers that it does not know a Deployment in version apps/v1 and creates nothing.',
        ),
      },
      easier: bi(
        'Манифест в apps/v1 принимают все версии начиная с v1.9, поэтому его не придётся переписывать при обновлении кластера, тогда как манифест в extensions/v1beta1 с v1.16 отклоняется.',
        'Every version from v1.9 on accepts the apps/v1 manifest, so it does not have to be rewritten when the cluster is upgraded, whereas an extensions/v1beta1 manifest is rejected from v1.16.',
      ),
      docs: [
        { label: bi('Deployments в документации v1.9', 'Deployments in the v1.9 docs'), url: 'https://github.com/kubernetes/website/blob/release-1.9/docs/concepts/workloads/controllers/deployment.md' },
        { label: bi('Список изменений v1.8: rollbackTo объявлено устаревшим', 'The v1.8 changelog: rollbackTo deprecated'), url: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.8.md' },
        { label: bi('Список изменений v1.18: kubectl rolling-update удалена', 'The v1.18 changelog: kubectl rolling-update removed'), url: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.18.md' },
      ],
    },
  ],
};
