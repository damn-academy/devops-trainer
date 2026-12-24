// Module 2, lab lesson «Лабораторная: обновление остановилось из-за квоты»
// (lab c1.upgrade-quota, steps in ../labs/upgrade-quota.ts). It
// repeats goldens/1.8.0/transcripts/10-change-and-events.txt: a preset change
// of Postgres orders stalls on the preflight hook Job, the learner goes from
// the application's conditions to the events of the preflight Job and the
// quotas, frees quota and sees the HelmRelease retry on its own
// (RetryOnFailure) and become Ready. The transcript was recorded as cluster
// admin; the figures keep only what a tenant reads (no tenant level reads
// helmreleases or jobs, cozystack-basics clusterroles.yaml), and the event
// line of the job is the transcript's, listed by reason. Only super-admin
// writes tenants: teama's quota is cut by academy's super-admin, academy's
// quota is raised by the platform team.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c1Link, after, figure, lab, mcq, options, quiz, S, src, text } from '../m1/shared';

export const LAB_UPGRADE_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-lab-upgrade-retry',
    bi('Администратор освободил квоту, пока обновление базы стояло на задании preflight. Что нужно сделать, чтобы обновление пошло дальше?', 'The administrator freed quota while the database upgrade was stuck on the preflight job. What has to be done for the upgrade to continue?'),
    options(
      [bi('Ничего: HelmRelease повторит обновление сам и станет Ready', 'Nothing: the HelmRelease retries the upgrade on its own and becomes Ready'), bi('HelmRelease приложений повторяет неудачное обновление сам, и на эталонной платформе после увеличения квоты он стал Ready без чьих-либо команд.', 'An application HelmRelease retries a failed upgrade on its own, and on the reference platform it became Ready after the quota grew, with nobody running a command.')],
      [bi('Удалить приложение и заказать его заново', 'Delete the application and order it again'), bi('Удаление уничтожит тома с данными, а для повтора обновления оно не нужно.', 'Deletion destroys the volumes with the data, and a retry does not need it.')],
      [bi('Вернуть прежний пресет, дождаться, пока приложение станет Ready, и поменять пресет ещё раз', 'Set the old preset back, wait until the application is Ready, and then change the preset once again'), bi('Повторная правка не нужна: HelmRelease и так пробует снова, пока обновление не пройдёт.', 'A second change is not needed: the HelmRelease keeps trying until the upgrade goes through.')],
    ),
    ['cozy.upgrade-hooks', 'k8s.helm-release'],
  ),
];

const STALL = `$ kubectl get postgreses.apps.cozystack.io -n tenant-academy orders
NAME     READY     WORKLOADS   AGE   VERSION
orders   Unknown   True        14m   746fab0ad290

$ kubectl get events -n tenant-academy --field-selector reason=FailedCreate --sort-by=.lastTimestamp | tail -1
27s   Warning   FailedCreate   job/postgres-orders-preflight   Error creating: pods "postgres-orders-preflight-crjrp" is forbidden: exceeded quota: tenant-quota-allocated, requested: limits.cpu=1, used: limits.cpu=5750m, limited: limits.cpu=6`;

const AGAIN = `$ kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}'
Ready=Unknown Progressing: Running 'upgrade' action with timeout of 10m0s
Released=False UpgradeFailed: Helm upgrade failed for release tenant-academy/postgres-orders with chart postgres@0.0.0+746fab0ad290: pre-upgrade hooks failed: failed early due to stalled resources: [Job/tenant-academy/postgres-orders-preflight status: 'Failed']
WorkloadsReady=True WorkloadMonitorCheck: All workloads are operational`;

const READY = `$ kubectl get postgreses.apps.cozystack.io -n tenant-academy orders
NAME     READY   WORKLOADS   AGE   VERSION
orders   True    True        31m   746fab0ad290

$ kubectl get events -n tenant-academy --field-selector involvedObject.kind=HelmRelease,involvedObject.name=postgres-orders --sort-by=.lastTimestamp | tail -1
6s          Normal    UpgradeSucceeded   helmrelease/postgres-orders   Helm upgrade succeeded for release tenant-academy/postgres-orders.v5 with chart postgres@0.0.0+746fab0ad290`;

export const labUpgradeQuota: Lesson = {
  id: `${BLOCK}.lab-upgrade-quota`,
  block: BLOCK,
  title: bi('Лабораторная работа «Обновление остановилось из-за квоты»', 'Lab: an upgrade stopped by the quota'),
  summary: bi(
    'Вы меняете пресет базы `orders`, видите, что обновление не завершается, проходите от условий приложения к событиям задания preflight и квотам тенанта, освобождаете квоту и видите, как платформа сама повторяет обновление и база становится Ready.',
    'You change the preset of the `orders` database, see that the upgrade is stuck, go from the application’s conditions to the events of the preflight job and the tenant’s quotas, free quota and watch the platform retry the upgrade on its own until the database is Ready.',
  ),
  introduces: [],
  uses: ['cozy.upgrade-hooks', 'cozy.resources-preset', 'cozy.tenant-quota', 'cozy.hierarchical-quota', 'cozy.pod-quota-refusal', 'cozy.app-conditions', 'k8s.helm-release', 'k8s.events'],
  tier: 'core',
  minutes: 35,
  verifiedVersion: VERIFIED,
  sources: src([S.resources, S.postgresHooks, S.helmHooks, S.hrRemediation, S.quota]),
  sections: [
    text(
      'why',
      'Обновление, которое не идёт, выглядит страшнее отказа: в консоли база остаётся в состоянии Progressing, данные на месте, а ошибки нигде не видно. Такое случилось на эталонной платформе, когда курс записывали, и в этой лабораторной вы пройдёте тот же путь поиска причины, чтобы на работе найти её за несколько минут, а не ждать администраторов платформы.',
      'An upgrade that is stuck looks worse than a rejection: the console shows the database stuck in Progressing, the data is in place, and no error is visible anywhere. This happened on the reference platform while the course was being recorded, and in this lab you will walk the same path to the cause, so that at work you find it in a few minutes instead of waiting for the platform administrators.',
      'hook',
    ),
    text(
      'what',
      'Лабораторная работает от имени администратора тенанта academy. В тенанте работают база `orders`, кэш Redis и машина, а дочернему тенанту teama выдано 2 процессора, так что запаса в квоте почти нет. Вы смените пресет базы `orders` с `t1.micro` на `t1.small` и увидите, что через несколько минут условие Ready приложения всё ещё говорит, что идёт обновление. Дальше вы сами пройдёте от условий приложения к событиям пространства имён, найдёте задание, которое не может создать под, и сравните его запрос с квотами. Ни HelmRelease, ни сами задания пользователю тенанта не видны, но их события читает любой уровень. В конце без готовой команды освободите столько квоты, чтобы обновление прошло. Уровень `admin` может для этого уменьшить или удалить другое приложение тенанта, квоту дочернего тенанта teama меняет суперадминистратор academy, а квоту самого academy увеличивает платформенная команда.',
      'In this lab you work as the administrator of the academy tenant. The tenant runs the `orders` database, a Redis cache and a machine, and the child tenant teama has 2 CPUs, so the quota has almost no headroom. You will change the preset of the `orders` database from `t1.micro` to `t1.small` and see that a few minutes later the application’s Ready condition still says an upgrade is running. Then you will go from the application’s conditions to the namespace events on your own, find the job that cannot create a pod and compare its request with the quotas. A tenant user sees neither the HelmRelease nor the jobs themselves, but every level reads their events. Finally, without a command given, you will free enough quota for the upgrade to go through. The `admin` level can shrink or delete another application of the tenant for that, a super-admin of academy changes the quota of the child tenant teama, and the platform team raises the quota of academy itself.',
    ),
    lab('c1.upgrade-quota'),
    ...after(
      text(
        'saw',
        'Обновление остановилось ещё до экземпляров базы, на задании preflight, которое чарт запускает перед обновлением. Заданию нужен один процессор лимитов, а из 6\u00a0процессоров в `tenant-quota-allocated` оставалось меньше одного, потому что 2\u00a0процессора из 8 academy выдала дочернему тенанту teama. В `tenant-quota` при этом свободно больше двух процессоров, и если смотреть только на неё, причину не найти. В лабораторной было занято 5250m и оставалось 750m. На эталонной платформе в тенанте работал ещё веб-интерфейс бакета с лимитом 500m, поэтому там было занято 5750m и оставалось 250m. Так этот след выглядел на эталонной платформе, если смотреть с правами тенанта:',
        'The upgrade stopped before reaching the database instances, at the preflight job the chart runs before an upgrade. The job needs one CPU in limits, while `tenant-quota-allocated` had less than one of its 6 CPUs left, because academy gave 2 of its 8 CPUs to the child tenant teama. At the same time `tenant-quota` shows more than two CPUs free, and someone looking only at it will not find the cause. In the lab 5250m were used and 750m were left. On the reference platform the tenant also ran a bucket web UI with a 500m limit, so 5750m were used there and 250m were left. This is how the trail looked on the reference platform, seen with a tenant’s permissions:',
        'review',
      ),
      figure('saw-stall', STALL),
      text(
        'saw-again',
        'Освободить квоту можно двумя путями, и на эталонной платформе испробовали оба. Сначала суперадминистратор academy уменьшил квоту дочернего тенанта teama до одного процессора. Задание preflight прошло, экземпляры базы перешли на `t1.small` и заняли освободившийся процессор, и обновление снова не прошло: каждая следующая попытка упиралась то в задание проверки сортировки строк после обновления, то снова в preflight. Условия приложения после одной из таких попыток показывали обе стороны: экземпляры базы работают, а обновление релиза не прошло:',
        'Quota can be freed in two ways, and both were tried on the reference platform. First a super-admin of academy cut the quota of the child tenant teama to one CPU. The preflight job went through, the database instances moved to `t1.small` and took up the freed CPU, and the upgrade failed again: each next attempt ran into either the collation repair job after the upgrade or the preflight job once more. The application’s conditions after one of these attempts showed both sides: the database instances are running, while the release upgrade failed:',
        'review',
      ),
      figure('saw-conditions', AGAIN),
      text(
        'saw-ready',
        'Помогло второе решение, когда платформенная команда увеличила квоту academy с 8 до 10 процессоров. Никто не перезапускал обновление руками: HelmRelease приложения повторяет неудачное обновление сам, и при следующей попытке все задания нашли место в квоте. Об успехе сказали условия приложения и событие HelmRelease:',
        'The second fix worked when the platform team raised academy’s quota from 8 to 10 CPUs. Nobody restarted the upgrade by hand: an application’s HelmRelease retries a failed upgrade on its own, and on the next attempt every job found room in the quota. The application’s conditions and a HelmRelease event reported the success:',
        'review',
      ),
      figure('saw-ready-out', READY),
      text(
        'saw-lesson',
        'Из этой истории стоит вынести две привычки. Остаток квоты для своих подов показывает меньшая из двух квот тенанта, `tenant-quota-allocated`. Перед сменой пресета нужен запас на выросшие экземпляры и ещё на один процессор для заданий обновления. В [уроке о поиске причины по симптому](' + c1Link('symptom-to-cause') + ') этот же путь от условий приложения к событиям и квоте станет первым шагом поиска любой неисправности.',
        'Two habits follow from this story. What is left for your own pods is shown by the smaller of the tenant’s two quotas, `tenant-quota-allocated`. Before a preset change you need headroom for the grown instances plus one more CPU for the upgrade jobs. In [the lesson on going from a symptom to the cause](' + c1Link('symptom-to-cause') + ') the same path from the application’s conditions to the events and the quota becomes the first step of finding any fault.',
        'review',
      ),
      quiz('check-lab', 'cozy.q.c1-lab-upgrade-retry'),
    ),
  ],
};
