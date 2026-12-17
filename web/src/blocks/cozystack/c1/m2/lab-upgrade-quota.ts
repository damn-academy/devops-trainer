// Module 2, lab lesson «Лабораторная: обновление, которое упёрлось в квоту»
// (lab c1.upgrade-quota, steps drafted in ../labs/upgrade-quota.draft.md). It
// repeats goldens/1.8.0/transcripts/10-change-and-events.txt: a preset change
// of Postgres orders stalls on the preflight hook Job, the learner goes from
// the HelmRelease to the Job's events and the quotas, frees quota and sees the
// HelmRelease retry on its own (RetryOnFailure) and become Ready.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, after, figure, lab, mcq, options, quiz, S, src, text } from '../m1/shared';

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

const STALL = `$ kubectl get jobs -n tenant-academy
NAME                                     STATUS     COMPLETIONS   DURATION   AGE
postgres-orders-collation-repair         Complete   1/1           12s        18m
postgres-orders-collation-repair-start   Complete   1/1           10s        18m
postgres-orders-init-job                 Complete   1/1           12s        18m
postgres-orders-preflight                Running    0/1           58s        58s

$ kubectl get events -n tenant-academy --field-selector involvedObject.name=postgres-orders-preflight --sort-by=.lastTimestamp | tail -1
27s   Warning   FailedCreate   job/postgres-orders-preflight   Error creating: pods "postgres-orders-preflight-crjrp" is forbidden: exceeded quota: tenant-quota-allocated, requested: limits.cpu=1, used: limits.cpu=5750m, limited: limits.cpu=6`;

const AGAIN = `$ kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}'
Ready=Unknown Progressing: Running 'upgrade' action with timeout of 10m0s
Released=False UpgradeFailed: Helm upgrade failed for release tenant-academy/postgres-orders with chart postgres@0.0.0+746fab0ad290: pre-upgrade hooks failed: failed early due to stalled resources: [Job/tenant-academy/postgres-orders-preflight status: 'Failed']
WorkloadsReady=True WorkloadMonitorCheck: All workloads are operational`;

const READY = `$ kubectl get hr -n tenant-academy postgres-orders
NAME              AGE   READY   STATUS
postgres-orders   31m   True    Helm upgrade succeeded for release tenant-academy/postgres-orders.v5 with chart postgres@0.0.0+746fab0ad290`;

export const labUpgradeQuota: Lesson = {
  id: `${BLOCK}.lab-upgrade-quota`,
  block: BLOCK,
  title: bi('Лабораторная работа «Обновление, которое упёрлось в квоту»', 'Lab: an upgrade that ran into the quota'),
  summary: bi(
    'Вы меняете пресет базы `orders`, видите, что обновление не идёт, проходите от HelmRelease к заданию preflight, его событиям и квотам тенанта, освобождаете квоту и видите, как HelmRelease сам повторяет обновление и становится Ready.',
    'You change the preset of the database `orders`, see that the upgrade does not move, go from the HelmRelease to the preflight job, its events and the tenant’s quotas, free quota and watch the HelmRelease retry the upgrade on its own and become Ready.',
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
      'Обновление, которое не идёт, выглядит страшнее отказа: в консоли база висит в состоянии Progressing, данные на месте, а ошибки нигде не видно. Такое случилось на эталонной платформе, когда курс записывали, и в этой лабораторной вы пройдёте тот же путь поиска причины, чтобы на работе найти её за несколько минут, а не ждать администраторов платформы.',
      'An upgrade that does not move looks worse than a refusal: the console shows the database stuck in Progressing, the data is in place, and no error is visible anywhere. This happened on the reference platform while the course was being recorded, and in this lab you will walk the same path to the cause, so that at work you find it in a few minutes instead of waiting for the platform administrators.',
      'hook',
    ),
    text(
      'what',
      'Лабораторная работает от имени администратора тенанта academy. В тенанте работают база `orders`, кэш Redis и машина, а дочернему тенанту teama выдано 2 процессора, так что запаса в квоте почти нет. Вы смените пресет базы `orders` с `t1.micro` на `t1.small` и увидите, что через несколько минут HelmRelease всё ещё выполняет обновление. Дальше вы сами пройдёте от HelmRelease к заданиям тенанта, найдёте задание, которое не может создать под, прочитаете его события и сравните запрос с квотами. В конце без готовой команды освободите столько квоты, чтобы обновление прошло, и дождётесь, пока база станет Ready.',
      'The lab acts as the administrator of tenant academy. The tenant runs the database `orders`, a Redis cache and a machine, and the child tenant teama has 2 CPUs, so the quota has almost no headroom. You will change the preset of the database `orders` from `t1.micro` to `t1.small` and see that a few minutes later the HelmRelease is still running the upgrade. Then you will go from the HelmRelease to the tenant’s jobs on your own, find the job that cannot create a pod, read its events and compare the request with the quotas. Finally, with no ready command, you will free enough quota for the upgrade to go through and wait until the database is Ready.',
    ),
    lab('c1.upgrade-quota'),
    ...after(
      text(
        'saw',
        'Обновление остановилось ещё до экземпляров базы, на задании preflight, которое чарт запускает перед обновлением. Заданию нужен один процессор лимитов, а в `tenant-quota-allocated` оставалось 250m, потому что 2 процессора academy выдала дочернему тенанту teama. В `tenant-quota` при этом свободно больше двух процессоров, и если смотреть только на неё, причину не найти. Так этот след выглядел на эталонной платформе:',
        'The upgrade stopped before reaching the database instances, at the preflight job the chart runs before an upgrade. The job needs one CPU of limits, while `tenant-quota-allocated` had 250m left, because academy gave 2 CPUs to the child tenant teama. At the same time `tenant-quota` shows more than two CPUs free, and someone looking only at it will not find the cause. This is how the trail looked on the reference platform:',
        'review',
      ),
      figure('saw-stall', STALL),
      text(
        'saw-again',
        'Освободить квоту можно двумя путями, и на эталонной платформе испробовали оба. Сначала квоту дочернего тенанта уменьшили до одного процессора. Задание preflight прошло, экземпляры базы перешли на `t1.small` и заняли освободившийся процессор, и обновление встало снова, теперь на задании проверки сортировки строк после обновления. Условия приложения в этот момент показывали обе стороны: работа базы в порядке, а обновление чарта до новой версии не прошло:',
        'Quota can be freed in two ways, and both were tried on the reference platform. First the child tenant’s quota was cut to one CPU. The preflight job went through, the database instances moved to `t1.small` and took up the freed CPU, and the upgrade stopped again, this time at the collation repair job after the upgrade. The application’s conditions at that moment showed both sides: the database works fine, while the release of the new chart version failed:',
        'review',
      ),
      figure('saw-conditions', AGAIN),
      text(
        'saw-ready',
        'Помогло второе решение: администратор родительского тенанта поднял квоту academy с 8 до 10 процессоров. Никто не перезапускал обновление руками: HelmRelease приложения повторяет неудачное обновление сам, и при следующей попытке все задания нашли место в квоте:',
        'The second fix worked: the administrator of the parent tenant raised academy’s quota from 8 to 10 CPUs. Nobody restarted the upgrade by hand: an application’s HelmRelease retries a failed upgrade on its own, and on the next try every job found room in the quota:',
        'review',
      ),
      figure('saw-ready-out', READY),
      text(
        'saw-lesson',
        'Из этой истории следуют две привычки. Остаток квоты для своих подов показывает меньшая из двух квот тенанта, `tenant-quota-allocated`. Перед сменой пресета нужен запас на выросшие экземпляры и ещё на один процессор для заданий обновления. В модуле 12 этот же путь от условий приложения к событиям и квоте станет первым шагом поиска любой неисправности.',
        'Two habits follow from this story. What is left for your own pods is shown by the smaller of the tenant’s two quotas, `tenant-quota-allocated`. Before a preset change you need headroom for the grown instances plus one more CPU for the upgrade jobs. In module 12 the same path from the application’s conditions to the events and the quota becomes the first step of finding any fault.',
        'review',
      ),
      quiz('check-lab', 'cozy.q.c1-lab-upgrade-retry'),
    ),
  ],
};
