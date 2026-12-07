// Lesson 1 of module 4 «Deployment: как идёт выкладка и как её откатить».
// Order for a live session: the idea of a replacement in steps (the shop
// that never closes), the first step that shows two ReplicaSets, then the
// template hash and manual scaling, the two bounds, the model k8s.rolling,
// readiness as the only signal and the broken rollout, the history and the
// rollback, Recreate for versions that must not meet.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem, Task } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, srcs } from './sources';
import { cond, figure, imageOf, model, obj, objs, owner, practice, quiz, term, text } from './shared';
import { ROLLOUT_BROKEN, ROLLOUT_HISTORY, ROLLOUT_TEMPLATE } from './setups';
import type { Facts } from '../../../core/types';
import type { Obj } from '../../../engine/kube-lite/util';

const rsOf = (f: Facts, d = 'web'): Obj[] => objs(f, 'ReplicaSet').filter((r) => owner(r) === d);
const webPods = (f: Facts) => objs(f, 'Pod').filter((p) => p.metadata.labels?.app === 'web');
const revisionOf = (r: Obj) => Number(r.metadata.annotations?.['deployment.kubernetes.io/revision'] ?? 0);
const dep = (f: Facts) => obj(f, 'Deployment', 'web');
const avail = (f: Facts) => dep(f)?.status?.availableReplicas ?? 0;

// ── tasks ──

export const TEMPLATE_TASKS: Task[] = [
  {
    id: 'apply',
    prompt: bi('Создайте Deployment из файла `web.yaml` и дождитесь, пока все четыре пода станут готовыми.', 'Create the Deployment from `web.yaml` and wait until all four pods are ready.'),
    check: { when: (f) => (dep(f)?.status?.readyReplicas ?? 0) >= 4 },
    chips: 'kubectl apply -f web.yaml && kubectl get deploy,rs,pods',
    hints: { H1: bi('Команда `kubectl get deploy,rs,pods` показывает все три уровня сразу: Deployment, его ReplicaSet и поды.', '`kubectl get deploy,rs,pods` shows all three levels at once: the Deployment, its ReplicaSet and the pods.') },
  },
  {
    id: 'scale',
    prompt: bi('Увеличьте число реплик до пяти командой `kubectl scale`, затем посмотрите `kubectl get rs`. Появился ли второй ReplicaSet?', 'Raise the replica count to five with `kubectl scale`, then look at `kubectl get rs`. Did a second ReplicaSet appear?'),
    check: {
      when: (f) => dep(f)?.spec?.replicas === 5 && rsOf(f).length === 1 && (rsOf(f)[0].status?.readyReplicas ?? 0) === 5,
      fail: [{ if: (f) => rsOf(f).length > 1, say: bi('ReplicaSet стало два: значит, изменился шаблон пода. Число реплик меняют командой `kubectl scale deployment web --replicas=5`, она шаблон не трогает.', 'There are two ReplicaSets now, so the pod template changed. Change the replica count with `kubectl scale deployment web --replicas=5`, which leaves the template alone.') }],
    },
    chips: 'kubectl scale deployment web --replicas=5 && kubectl get rs',
  },
  {
    id: 'image',
    prompt: bi('Смените образ на `trainer/web:1.1` командой `kubectl set image` и снова посмотрите `kubectl get rs`.', 'Change the image to `trainer/web:1.1` with `kubectl set image` and look at `kubectl get rs` again.'),
    check: {
      when: (f) => {
        const rs = rsOf(f);
        const neu = rs.find((r) => imageOf(r) === 'trainer/web:1.1');
        const old = rs.find((r) => imageOf(r) === 'trainer/web:1.0');
        return !!neu && !!old && (neu.status?.readyReplicas ?? 0) === 5 && (old.spec?.replicas ?? 0) === 0;
      },
    },
    chips: 'kubectl set image deployment/web web=trainer/web:1.1 && kubectl get rs -w',
    hints: { H1: bi('В команде `kubectl set image deployment/web web=trainer/web:1.1` слово `web` перед знаком равенства — имя контейнера в шаблоне.', 'In `kubectl set image deployment/web web=trainer/web:1.1` the word `web` before the equals sign is the container name in the template.') },
  },
];

export const BROKEN_TASKS: Task[] = [
  {
    id: 'broken',
    prompt: bi('Выложите образ `trainer/web:2.0` и посмотрите `kubectl get rs` и `kubectl get pods`. Сколько подов продолжают отвечать пользователям?', 'Roll out the image `trainer/web:2.0` and look at `kubectl get rs` and `kubectl get pods`. How many pods keep answering users?'),
    check: { when: (f) => imageOf(dep(f)) === 'trainer/web:2.0' && avail(f) >= 4 && webPods(f).some((p) => imageOf(p) === 'trainer/web:2.0') },
    chips: 'kubectl set image deployment/web web=trainer/web:2.0 && kubectl get rs,pods',
  },
  {
    id: 'deadline',
    prompt: bi('Подождите минуту и посмотрите, что Deployment сообщает о выкладке: `kubectl rollout status deployment/web` или раздел Conditions в `kubectl describe deployment web`.', 'Wait a minute and see what the Deployment reports about the rollout: `kubectl rollout status deployment/web` or the Conditions section of `kubectl describe deployment web`.'),
    check: {
      when: (f) => cond(dep(f), 'Progressing')?.reason === 'ProgressDeadlineExceeded',
      fail: [{ if: (f) => imageOf(dep(f)) !== 'trainer/web:2.0', say: bi('Срок выкладки идёт, пока в шаблоне сломанный образ `trainer/web:2.0`. Если вы уже откатились, выложите его снова.', 'The deadline runs while the template has the broken image `trainer/web:2.0`. If you have already rolled back, roll it out again.') }],
    },
    chips: 'kubectl rollout status deployment/web',
    hints: { H1: bi('В манифесте `progressDeadlineSeconds: 60`, поэтому через минуту без продвижения условие `Progressing` станет `False`.', 'The manifest has `progressDeadlineSeconds: 60`, so after a minute without progress the `Progressing` condition turns `False`.') },
  },
  {
    id: 'undo',
    prompt: bi('Верните прошлую версию одной командой и дождитесь окончания выкладки.', 'Bring back the previous version with one command and wait until the rollout finishes.'),
    check: { when: (f) => imageOf(dep(f)) === 'trainer/web:1.1' && avail(f) >= 4 && !webPods(f).some((p) => imageOf(p) === 'trainer/web:2.0' && !p.metadata.deletionTimestamp) && (dep(f)?.status?.updatedReplicas ?? 0) >= 4 },
    chips: 'kubectl rollout undo deployment/web && kubectl rollout status deployment/web',
  },
];

export const HISTORY_TASKS: Task[] = [
  {
    id: 'to-rev',
    prompt: bi('Посмотрите историю выкладок и подробности ревизии 2, затем верните Deployment к ревизии 1.', 'Look at the rollout history and at the details of revision 2, then return the Deployment to revision 1.'),
    check: {
      when: (f) => {
        const top = [...rsOf(f)].sort((a, b) => revisionOf(b) - revisionOf(a))[0];
        return imageOf(dep(f)) === 'trainer/web:1.0' && avail(f) >= 4 && !!top && imageOf(top) === 'trainer/web:1.0' && revisionOf(top) > 3;
      },
      fail: [{ if: (f) => imageOf(dep(f)) === 'trainer/web:1.1', say: bi('Команда `kubectl rollout undo` без флага возвращает к предыдущей ревизии. Номер ревизии задаёт флаг `--to-revision=1`.', '`kubectl rollout undo` without a flag returns to the previous revision. The flag `--to-revision=1` sets the revision number.') }],
    },
    chips: 'kubectl rollout history deployment/web --revision=2 && kubectl rollout undo deployment/web --to-revision=1',
  },
  {
    id: 'cause',
    prompt: bi('Выложите образ `trainer/web:1.1` так, чтобы в истории выкладок у новой ревизии стояла причина `release 1.1`. Посмотрите историю ещё раз.', 'Roll out the image `trainer/web:1.1` so that the rollout history shows the cause `release 1.1` for the new revision. Look at the history again.'),
    check: {
      when: (f) => {
        const top = rsOf(f).sort((a, b) => revisionOf(b) - revisionOf(a))[0];
        return !!top && imageOf(top) === 'trainer/web:1.1' && top.metadata.annotations?.['kubernetes.io/change-cause'] === 'release 1.1';
      },
      fail: [{ if: (f) => imageOf(dep(f)) === 'trainer/web:1.1' && dep(f)?.metadata?.annotations?.['kubernetes.io/change-cause'] !== 'release 1.1', say: bi('Новая версия выложена, но причины у ревизии нет. Контроллер берёт её из аннотации `kubernetes.io/change-cause` в Deployment, так что запишите аннотацию командой `kubectl annotate`.', 'The new version is out, but its revision has no cause. The controller takes it from the Deployment’s annotation `kubernetes.io/change-cause`, so write the annotation with `kubectl annotate`.') }],
    },
    chips: 'kubectl set image deployment/web web=trainer/web:1.1 && kubectl annotate deployment/web kubernetes.io/change-cause="release 1.1" && kubectl rollout history deployment/web',
  },
];

// ── quiz ──

export const ROLLOUT_QUIZ: QuizItem[] = [
  mcq('deep.q.rollout-round', bi('В Deployment `replicas: 10`, `maxSurge: 25%` и `maxUnavailable: 25%`. Какие границы контроллер соблюдает во время выкладки?', 'A Deployment has `replicas: 10`, `maxSurge: 25%` and `maxUnavailable: 25%`. Which bounds does the controller keep during a rollout?'),
    options(
      [bi('Не больше 13 подов, и не меньше 8 доступных.', 'At most 13 pods, and at least 8 available.'), bi('`maxSurge` округляется вверх: 2,5 превращается в 3. `maxUnavailable` округляется вниз: 2,5 превращается в 2.', '`maxSurge` rounds up: 2.5 becomes 3. `maxUnavailable` rounds down: 2.5 becomes 2.')],
      [bi('Не больше 12 подов, и не меньше 8 доступных.', 'At most 12 pods, and at least 8 available.'), bi('Процент `maxSurge` округляется вверх, чтобы выкладка могла сделать хотя бы один шаг, поэтому 2,5 превращается в 3.', 'The `maxSurge` percentage rounds up so the rollout can always make a step, so 2.5 becomes 3.')],
      [bi('Не больше 13 подов, и не меньше 7 доступных.', 'At most 13 pods, and at least 7 available.'), bi('Процент `maxUnavailable` округляется вниз, чтобы не потерять лишнего, поэтому 2,5 превращается в 2, и доступных остаётся не меньше восьми.', 'The `maxUnavailable` percentage rounds down so as not to lose too much, so 2.5 becomes 2 and at least eight stay available.')],
    ), ['deep.rolling-update']),
  mcq('deep.q.rollout-stuck', bi('В Deployment четыре реплики, `maxSurge: 1` и `maxUnavailable: 1`. Вы выложили образ, контейнер которого завершается сразу после запуска. Сколько старых подов продолжат отвечать пользователям, когда выкладка остановится?', 'A Deployment has four replicas, `maxSurge: 1` and `maxUnavailable: 1`. You roll out an image whose container exits right after it starts. How many old pods keep answering users once the rollout stops?'),
    options(
      [bi('Три.', 'Three.'), bi('Контроллер убрал один старый под, как разрешает `maxUnavailable: 1`, и создал новые, но новые не стали доступными, поэтому убирать следующий старый под он не стал.', 'The controller removed one old pod, as `maxUnavailable: 1` allows, and created new ones, but the new ones never became available, so it did not remove the next old pod.')],
      [bi('Ни одного: выкладка заменит все поды, и сервис перестанет отвечать.', 'None: the rollout replaces all the pods and the service stops answering.'), bi('Контроллер убирает старый под только тогда, когда доступных подов хватает с учётом `maxUnavailable`. Сломанные новые поды доступными не становятся.', 'The controller removes an old pod only when there are enough available pods given `maxUnavailable`. Broken new pods never become available.')],
      [bi('Четыре: старые поды не трогаются, пока новый не стал готовым.', 'Four: the old pods are not touched until a new one is ready.'), bi('Так было бы при `maxUnavailable: 0`. С единицей контроллер сразу убирает один старый под.', 'That would be so with `maxUnavailable: 0`. With one, the controller removes one old pod at once.')],
    ), ['deep.rolling-update']),
  mcq('deep.q.rollout-scale', bi('Чем команда `kubectl scale deployment web --replicas=6` отличается от `kubectl set image deployment/web web=trainer/web:1.1`?', 'How does `kubectl scale deployment web --replicas=6` differ from `kubectl set image deployment/web web=trainer/web:1.1`?'),
    options(
      [bi('Первая меняет число реплик в текущем ReplicaSet, а вторая меняет шаблон пода, и появляются новый ReplicaSet и новая ревизия.', 'The first changes the replica count in the current ReplicaSet; the second changes the pod template, and a new ReplicaSet and a new revision appear.'), bi('Число реплик не входит в шаблон пода, поэтому масштабирование выкладки не запускает.', 'The replica count is not part of the pod template, so scaling does not start a rollout.')],
      [bi('Обе создают новую ревизию, но первая не заменяет работающие поды.', 'Both create a new revision, but the first does not replace running pods.'), bi('Ревизия появляется только с новым шаблоном, а `scale` шаблон не трогает.', 'A revision appears only with a new template, and `scale` does not touch the template.')],
      [bi('Первая записывает число в ReplicaSet напрямую, а вторая — в Deployment.', 'The first writes the number into the ReplicaSet directly, the second into the Deployment.'), bi('Обе пишут в Deployment. Число, записанное в ReplicaSet напрямую, контроллер Deployment вернул бы обратно.', 'Both write into the Deployment. A number written into the ReplicaSet directly would be put back by the Deployment controller.')],
    ), ['deep.revision']),
  mcq('deep.q.rollout-recreate', bi('Новая версия приложения меняет схему базы данных, и старая версия с новой схемой падает. Какую стратегию выкладки выбрать?', 'The new version of an application changes the database schema, and the old version crashes with the new schema. Which rollout strategy do you choose?'),
    options(
      [bi('`Recreate`: старые поды завершаются до запуска новых.', '`Recreate`: the old pods end before the new ones start.'), bi('Цена этой гарантии — время, когда сервис не отвечает совсем.', 'The price of this guarantee is a time when the service does not answer at all.')],
      [bi('`RollingUpdate` с `maxUnavailable: 0`, чтобы не терять готовые поды.', '`RollingUpdate` with `maxUnavailable: 0`, so no ready pods are lost.'), bi('При постепенной выкладке старые и новые поды работают одновременно, а здесь это и есть проблема.', 'In a rolling update old and new pods run at the same time, and that is the problem here.')],
      [bi('`RollingUpdate` с `maxSurge: 0`.', '`RollingUpdate` with `maxSurge: 0`.'), bi('Без запаса сверх `replicas` выкладка всё равно ведётся постепенно, и две версии встречаются.', 'Without room above `replicas` the rollout is still gradual, and the two versions meet.')],
    ), ['deep.rolling-update']),
];

// ── the lesson ──

export const rollout: Lesson = {
  id: 'deep.rollout',
  block: 'deep',
  title: bi('Deployment: как идёт выкладка и как её откатить', 'Deployments: how a rollout runs and how to roll it back'),
  summary: bi(
    'Deployment меняет поды старой версии на новые шагами, а размер шага задают два числа: на сколько подов можно превысить норму и на сколько опуститься ниже неё. Новый под засчитывается, только когда прошёл проверку готовности, поэтому сломанная версия застревает, а откат возвращает прежний шаблон за одну команду.',
    'A Deployment replaces old pods with new ones in steps, and two numbers set the step: how far above the desired replica count the pod count may go and how far below. A new pod counts only once it passes its readiness probe, so a broken version gets stuck, and a rollback brings the previous template back with one command.',
  ),
  introduces: [],
  uses: ['deep.pod', 'deep.deployment', 'deep.replicaset', 'deep.reconcile', 'deep.readiness'],
  tier: 'core',
  minutes: 75,
  sources: srcs([M.deployment], [M.ruDeployment]),
  sections: [
    text('hook',
      'Вечером вы выложили новую версию сервиса, и через минуту часть запросов стала заканчиваться ошибкой: новая версия не находит свой файл настроек и завершается сразу после запуска. Сколько пользователей это заметит, решают несколько настроек Deployment, о которых при написании манифеста часто не думают. В третьем модуле вы видели, что Deployment создаёт ReplicaSet, а ReplicaSet создаёт поды. В этом уроке вы разберёте, как Deployment заменяет одну версию другой, почему сломанная выкладка останавливается сама и как вернуть прежнюю версию одной командой.',
      'In the evening you rolled out a new version of a service, and a minute later some requests started to fail: the new version cannot find its config file and exits right after it starts. How many users notice is decided by a few Deployment settings that people often do not think about when they write the manifest. In module 3 you saw that a Deployment creates a ReplicaSet and the ReplicaSet creates pods. In this lesson you will see how a Deployment replaces one version with another, why a broken rollout stops by itself and how to bring the previous version back with one command.',
      'hook'),
    text('idea',
      'Представьте магазин, который нельзя закрывать даже на час, и смену кассиров в нём. Новых кассиров выводят не всех сразу, а по одному: новый садится за свободную кассу, проходит проверку, и только тогда кого-то из старых отпускают домой. У такой смены есть два правила. Первое говорит, сколько лишних касс можно открыть, пока старые кассиры ещё работают, и это ограничено числом свободных мест в зале. Второе говорит, сколько касс может одновременно пустовать, и это ограничено терпением покупателей.\n\nDeployment меняет поды так же. Для каждой версии шаблона пода он заводит свой ReplicaSet и шагами переносит реплики из старого ReplicaSet в новый: добавляет новые поды и убирает старые. Первое правило называется [[deep.rolling-update|`maxSurge`]], второе — `maxUnavailable`, а проверкой нового кассира служит проверка готовности пода из второго модуля. Пока новые поды её не проходят, старых никто не отпускает.',
      'Picture a shop that must not close even for an hour, and a shift change at its tills. The new cashiers do not come in all at once but one by one: a new one takes a free till, passes a check, and only then is one of the old ones sent home. Such a change has two rules. The first says how many extra tills may be opened while the old cashiers still work, and it is limited by the free room in the hall. The second says how many tills may stand empty at once, and it is limited by the customers’ patience.\n\nA Deployment replaces pods the same way. For every version of the pod template it keeps a ReplicaSet of its own and moves replicas from the old ReplicaSet to the new one in steps: it adds new pods and removes old ones. The first rule is called [[deep.rolling-update|`maxSurge`]], the second `maxUnavailable`, and the new cashier’s check is the pod’s readiness probe from module 2. Until the new pods pass it, nobody sends the old ones home.'),
    term('try-template', ROLLOUT_TEMPLATE, TEMPLATE_TASKS, bi(
      'Это кластер из трёх узлов. В файле `web.yaml` описан Deployment `web` на четыре реплики образа `trainer/web:1.0` с проверкой готовности. Создайте его, потом поменяйте число реплик, а потом версию, и каждый раз смотрите на список ReplicaSet.',
      'This is a cluster of three nodes. The file `web.yaml` describes the Deployment `web` with four replicas of the image `trainer/web:1.0` and a readiness probe. Create it, then change the replica count, then the version, and look at the list of ReplicaSets each time.',
    )),
    text('template',
      'После `kubectl scale` второго ReplicaSet не появилось, а после `kubectl set image` появился. Причина в том, как контроллер Deployment отличает версию от версии. Он вычисляет хеш шаблона пода `spec.template` и ищет ReplicaSet, в метке `pod-template-hash` которого записан тот же хеш; этот же хеш стоит в имени ReplicaSet, например `web-6b8f9d4c7`. Смена образа, переменной окружения, метки в шаблоне или запросов ресурсов меняет шаблон, а значит, и хеш: появляется новый ReplicaSet, и начинается выкладка.\n\nПоле `spec.replicas` в шаблон не входит. Когда вы меняете его командой `kubectl scale`, Deployment только меняет число реплик в текущем ReplicaSet, и это ручное масштабирование; автоматическое масштабирование подов по нагрузке разберёт двенадцатый модуль. Записывать число в ReplicaSet напрямую бесполезно: контроллер Deployment владеет своими ReplicaSet и при следующем согласовании вернёт число обратно. Старый ReplicaSet после выкладки остался с нулём реплик, и зачем он нужен, станет ясно в конце урока.',
      'After `kubectl scale` no second ReplicaSet appeared, and after `kubectl set image` one did. The reason is how the Deployment controller tells one version from another. It computes a hash of the pod template `spec.template` and looks for the ReplicaSet whose `pod-template-hash` label holds the same hash; the same hash is in the ReplicaSet’s name, for example `web-6b8f9d4c7`. Changing the image, an environment variable, a label in the template or the resource requests changes the template and so the hash: a new ReplicaSet appears and a rollout begins.\n\nThe `spec.replicas` field is not part of the template. When you change it with `kubectl scale`, the Deployment only changes the replica count of the current ReplicaSet, and this is manual scaling; automatic scaling of pods by load is covered in module 12. Writing the number into the ReplicaSet directly is useless: the Deployment controller owns its ReplicaSets and puts the number back at the next reconcile. The old ReplicaSet stayed after the rollout with zero replicas, and why it is needed will become clear at the end of the lesson.'),
    text('bounds',
      'Теперь о двух правилах подробнее. Поля `maxSurge` и `maxUnavailable` лежат в `spec.strategy.rollingUpdate`, принимают число или процент и по умолчанию оба равны 25 %. Проценты пересчитываются в поды по-разному. `maxSurge` округляется вверх, чтобы выкладка всегда могла сделать хотя бы один шаг, а `maxUnavailable` округляется вниз, чтобы не потерять лишнего. При четырёх репликах это по одному поду в каждую сторону: подов бывает не больше пяти, а доступных не меньше трёх. Оба поля сразу не могут быть нулями, иначе контроллеру нельзя ни добавить новый под, ни убрать старый, и API-сервер такой манифест отвергает.\n\nВыбор пары — это выбор между скоростью, запасом места и запасом прочности. Сочетание `maxSurge: 1` и `maxUnavailable: 0` никогда не опускает число доступных подов ниже нормы, но требует на кластере места под лишний под. Сочетание `maxSurge: 0` и `maxUnavailable: 1` лишнего места не требует, но на время каждого шага сервис отвечает на одну реплику меньше.',
      'Now the two rules in more detail. The fields `maxSurge` and `maxUnavailable` sit in `spec.strategy.rollingUpdate`, take a number or a percentage and both default to 25%. Percentages turn into pods differently. `maxSurge` rounds up, so that the rollout can always make at least one step, and `maxUnavailable` rounds down, so as not to lose too much. With four replicas that is one pod each way: there are never more than five pods and never fewer than three available. Both fields cannot be zero at once, or the controller could neither add a new pod nor remove an old one, and the API server rejects such a manifest.\n\nChoosing the pair is a choice between speed, spare room and safety margin. `maxSurge: 1` with `maxUnavailable: 0` never lets the number of available pods fall below the desired count, but needs room in the cluster for an extra pod. `maxSurge: 0` with `maxUnavailable: 1` needs no extra room, but during every step the service answers with one replica fewer.'),
    figure('fig-bounds',
      `replicas: 4   maxSurge: 25% → 1 (вверх)   maxUnavailable: 25% → 1 (вниз)

шаг   старый ReplicaSet   новый ReplicaSet   доступно
 0           4                   0               4
 1           3                   1               3    один старый ушёл, один новый ещё не готов
 2           3                   1               4    новый прошёл проверку готовности
 3           2                   2               3
 …
 8           0                   4               4`,
      `replicas: 4   maxSurge: 25% → 1 (up)   maxUnavailable: 25% → 1 (down)

step   old ReplicaSet   new ReplicaSet   available
 0           4                0              4
 1           3                1              3    one old pod gone, one new not ready yet
 2           3                1              4    the new one passed its readiness probe
 3           2                2              3
 …
 8           0                4              4`),
    quiz('q-round', 'deep.q.rollout-round'),
    ...model('look', 'k8s.rolling', bi(
      'Схема ниже показывает ту же выкладку Deployment `web` с версии 1.0 на версию 1.1, только по шагам и с настройками, которые можно менять. Наверху Deployment, внизу старый и новый ReplicaSet, а между ними служебный объект Service, который направляет запросы пользователей на поды; о нём подробно расскажет модуль о сети, а здесь важно одно: запросы получают только поды, прошедшие проверку готовности. На каждом шаге работает один участник, а счётчик под схемой «готово в худший момент» показывает, сколько подов отвечало пользователям в самый неудачный момент выкладки.',
      'The diagram below shows the same rollout of the Deployment `web` from version 1.0 to 1.1, step by step, with controls you can change. At the top is the Deployment, at the bottom the old and the new ReplicaSet, and between them a Service object that sends user requests to the pods; the networking module covers it in detail, and here one thing matters: only pods that passed their readiness probe get requests. At every step one participant acts, and the counter “ready at the worst moment” under the diagram shows how many pods answered users at the worst moment of the rollout.',
    ), bi(
      'Листайте выкладку кнопкой «Шаг вперёд». Когда дойдёте до конца, поменяйте значения maxSurge и maxUnavailable в группе «Границы выкладки» и сравните число шагов и счётчик. Затем переключите способ замены на Recreate. Напоследок включите в блоке «Сломать» образ, который аварийно завершается после запуска, и найдите шаг, на котором выкладка останавливается.',
      'Go through the rollout with “Step forward”. When you reach the end, change maxSurge and maxUnavailable in the “Rollout bounds” group and compare the number of steps and the counter. Then switch the strategy to Recreate. Finally, switch on the image that crashes after it starts in “Break it” and find the step where the rollout stops.',
    ), bi('Шаг, на котором застряла схема со сломанным образом, вы увидите в следующем задании на настоящем Deployment.', 'You will see the step where the diagram got stuck with the broken image in the next task, on a real Deployment.')),
    text('readiness',
      'Контроллер Deployment не знает, работает ли новая версия, и не пытается это выяснить сам. Он смотрит на одно условие пода, `Ready`, которое kubelet ставит по результату проверки готовности. Новый под считается доступным, когда он готов и остаётся готовым не меньше `minReadySeconds` секунд подряд (по умолчанию ноль), и только после этого контроллер убирает следующий старый под.\n\nИз этого правила следует поведение сломанной выкладки. Если контейнер новой версии завершается сразу после запуска, новые поды никогда не становятся доступными. Контроллер успевает убрать столько старых подов, сколько позволяет `maxUnavailable`, создать столько новых, сколько позволяет `maxSurge`, и дальше стоит, а оставшиеся старые поды продолжают отвечать. При `maxUnavailable: 0` не убирается ни одного старого пода, и сломанная версия пользователей вообще не задевает. Поэтому проверка готовности для Deployment — единственный способ узнать, что новая версия работает: под без проверки считается готовым, как только запустился его контейнер. А если сломанная версия успевает несколько секунд отвечать, прежде чем упасть, её поды ненадолго становятся готовыми, и от этого защищает `minReadySeconds`.\n\nСам Kubernetes сломанную выкладку не откатывает. Если за [[deep.progress-deadline|`progressDeadlineSeconds`]] секунд (по умолчанию 600, то есть десять минут) выкладка не продвинулась ни на один доступный под, условие `Progressing` в статусе Deployment становится `False` с причиной `ProgressDeadlineExceeded`, а команда `kubectl rollout status` завершается с ошибкой. Решение откатить версию принимает человек или его конвейер выкладки.',
      'The Deployment controller does not know whether the new version works and does not try to find out by itself. It looks at one condition of the pod, `Ready`, which the kubelet sets from the readiness probe. A new pod counts as available once it is ready and has stayed ready for at least `minReadySeconds` in a row (zero by default), and only then does the controller remove the next old pod.\n\nThe behaviour of a broken rollout follows from this rule. If the new version’s container exits right after it starts, the new pods never become available. The controller manages to remove as many old pods as `maxUnavailable` allows and to create as many new ones as `maxSurge` allows, and then it stalls, while the remaining old pods keep answering. With `maxUnavailable: 0` not a single old pod is removed, and the broken version does not touch users at all. That is why, for a Deployment, the readiness probe is the only way to learn that the new version works: a pod without a probe counts as ready as soon as its container has started. And if a broken version manages to answer for a few seconds before it crashes, its pods become ready for a moment, which `minReadySeconds` guards against.\n\nKubernetes itself does not roll back a broken rollout. If within [[deep.progress-deadline|`progressDeadlineSeconds`]] (600 by default, ten minutes) the rollout has not advanced by a single available pod, the `Progressing` condition in the Deployment’s status turns `False` with the reason `ProgressDeadlineExceeded`, and `kubectl rollout status` exits with an error. A person or their delivery pipeline decides to roll back.'),
    term('try-broken', ROLLOUT_BROKEN, BROKEN_TASKS, bi(
      'Deployment `web` уже работает в четырёх репликах версии 1.1 с настройками `maxSurge: 1` и `maxUnavailable: 0`, а `progressDeadlineSeconds: 60` задан, чтобы ждать минуту, а не десять. Образ `trainer/web:2.0` три секунды отвечает на запросы, а потом завершается с ошибкой `panic: config not found`. За эти три секунды он успевает пройти проверку готовности, поэтому в манифесте задано `minReadySeconds: 10`: под засчитывается доступным, только если остаётся готовым десять секунд подряд. В симуляторе время идёт быстрее, а если вы переключились на настоящий кластер, подождите минуту.',
      'The Deployment `web` is already running: four replicas of version 1.1, `maxSurge: 1`, `maxUnavailable: 0` and `progressDeadlineSeconds: 60`, so you wait one minute rather than ten. The image `trainer/web:2.0` answers requests for three seconds and then exits with the error `panic: config not found`. Within those three seconds it manages to pass the readiness probe, so the manifest sets `minReadySeconds: 10`: a pod counts as available only if it stays ready for ten seconds in a row. Time runs faster in the model; if you switched to the real cluster, wait a minute.',
    )),
    text('broken-answer',
      'Пользователям всё это время отвечали все четыре пода версии 1.1. Новый под версии 2.0 несколько секунд проходит проверку готовности, но не держится готовым десять секунд `minReadySeconds` и потому доступным не становится, а при `maxUnavailable: 0` контроллер не убирает ни одного старого пода, пока новый не стал доступным.',
      'All four pods of version 1.1 kept answering users all along. The new pod of version 2.0 passes the readiness probe for a few seconds but does not stay ready for the ten seconds of `minReadySeconds`, so it never becomes available, and with `maxUnavailable: 0` the controller removes no old pod until a new one is available.',
      'review'),
    text('history',
      'Откат сработал, потому что старый ReplicaSet никуда не делся. Каждому ReplicaSet контроллер ставит аннотацию `deployment.kubernetes.io/revision` с номером [[deep.revision|ревизии]], а команда `kubectl rollout history deployment/web` собирает номера в таблицу. В её столбце `CHANGE-CAUSE` стоит значение аннотации `kubernetes.io/change-cause`: при каждом согласовании контроллер копирует её из Deployment в ReplicaSet текущей ревизии. Поэтому конвейер выкладки записывает туда номер коммита или версии сразу после выкладки, а если этого не сделать, следующая ревизия унаследует прежнюю причину. Поле `revisionHistoryLimit` задаёт, сколько старых ReplicaSet хранить (по умолчанию 10); более старые контроллер удаляет, и к ним уже не вернуться.\n\nКоманда `kubectl rollout undo` не восстанавливает старый объект, а копирует шаблон из старого ReplicaSet в Deployment. Поэтому откат — такая же выкладка, как любая другая, с теми же `maxSurge` и `maxUnavailable`, и у неё появляется новый номер ревизии. Флаг `--to-revision=N` выбирает ревизию, без него откат идёт к предыдущей.',
      'The rollback worked because the old ReplicaSet had not gone anywhere. The controller gives every ReplicaSet the annotation `deployment.kubernetes.io/revision` with a [[deep.revision|revision]] number, and `kubectl rollout history deployment/web` gathers the numbers into a table. Its `CHANGE-CAUSE` column holds the annotation `kubernetes.io/change-cause`: on every sync the controller copies it from the Deployment to the current revision’s ReplicaSet. So a delivery pipeline writes a commit or version number there right after the rollout, and if it does not, the next revision inherits the old cause. `revisionHistoryLimit` sets how many old ReplicaSets are kept (10 by default); older ones are deleted by the controller and cannot be returned to.\n\n`kubectl rollout undo` does not restore an old object; it copies the template from an old ReplicaSet into the Deployment. So a rollback is a rollout like any other, with the same `maxSurge` and `maxUnavailable`, and it gets a new revision number. The flag `--to-revision=N` picks the revision; without it the rollback goes to the previous one.'),
    term('try-history', ROLLOUT_HISTORY, HISTORY_TASKS, bi(
      'Deployment `web` прошёл три ревизии: версия 1.0, версия 1.1 и снова 1.1 с переменной окружения `GREETING=hello`.',
      'The Deployment `web` has gone through three revisions: version 1.0, version 1.1 and 1.1 again with the environment variable `GREETING=hello`.',
    )),
    text('after-history',
      'После отката к ревизии 1 строки 1 в истории больше нет, зато появилась ревизия 4 с тем же шаблоном: история всегда идёт вперёд. Когда вы потом выложили образ 1.1, контроллер нашёл ReplicaSet с тем же хешем шаблона, созданный ещё для ревизии 2, и снова сделал его текущим, уже под номером 5, поэтому строки 2 в истории тоже больше нет. Ещё три команды управляют выкладкой целиком. `kubectl rollout pause` останавливает выкладку этого Deployment, чтобы несколько изменений, например образ, переменные и ресурсы, ушли одной ревизией после `kubectl rollout resume`. `kubectl rollout restart` пишет в шаблон аннотацию `kubectl.kubernetes.io/restartedAt`, и все поды постепенно пересоздаются без смены версии.',
      'After the rollback to revision 1 there is no line 1 in the history any more, but there is a revision 4 with the same template: the history always moves forward. When you then rolled out image 1.1, the controller found the ReplicaSet with the same template hash, created back for revision 2, and scaled it up again, now as number 5, which is why line 2 is gone from the history too. Three more commands control a rollout as a whole. `kubectl rollout pause` stops this Deployment’s rollout, so that several changes, for example image, variables and resources, go out as one revision after `kubectl rollout resume`. `kubectl rollout restart` writes the annotation `kubectl.kubernetes.io/restartedAt` into the template, and all pods are recreated gradually without a version change.'),
    text('recreate',
      'Постепенная замена подразумевает, что две версии приложения могут какое-то время работать одновременно, а так бывает не всегда. Если новая версия меняет схему базы данных и старая с новой схемой работать не умеет, или если приложение держит файл, в который может писать только один процесс, две версии одновременно запускать нельзя. Для таких случаев у Deployment есть стратегия `Recreate`: контроллер сначала сводит старый ReplicaSet к нулю, ждёт, пока все старые поды завершатся, и только потом создаёт новые. Сервис при этом какое-то время не отвечает совсем, и это цена гарантии, что версии не встретятся.',
      'A gradual replacement assumes that two versions of the application can run at the same time for a while, and that is not always so. If the new version changes the database schema and the old one cannot work with it, or if the application holds a file only one process may write to, the two versions must not run together. For such cases a Deployment has the `Recreate` strategy: the controller first scales the old ReplicaSet to zero, waits until all old pods have ended, and only then creates new ones. The service does not answer at all for a while, and that is the price of the guarantee that the versions never meet.'),
    quiz('q-rollout', 'deep.q.rollout-stuck', 'deep.q.rollout-scale', 'deep.q.rollout-recreate'),
    practice(),
  ],
};

