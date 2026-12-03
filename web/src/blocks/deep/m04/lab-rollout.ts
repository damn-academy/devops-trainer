// Lab of module 4 (a practice lesson at the end of the module): a statement
// that describes the result, not the steps, on a cluster of its own; the
// goals read the cluster's state.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { webDeploy } from './setups';
import { cluster, cond, file, imageOf, live, objs, podsOf, term } from './shared';
import { M, srcs } from './sources';
import { rollout } from './l-rollout';
import { simOnly, readyCount, dep, tpl } from './lab-kit';
import { practiceLesson } from '../practice';

// ── 1. A rollout that does not hurt users ──

const shop = webDeploy({ replicas: 4 }).replace(/: web\b/g, ': shop').replace(/        readinessProbe:[\s\S]*$/, '');
const zeroish = (v: unknown) => v === 0 || v === '0' || v === '0%';

export const labRollout: Lesson = practiceLesson({
  id: 'deep.m04.lab-rollout',
  title: bi('Лабораторная модуля 4: выкладка, которую не замечают пользователи', 'Module 4 lab: a rollout users do not notice'),
  theory: { slug: 'rollout', title: rollout.title },
  summary: bi('Настроить Deployment так, чтобы выкладка сломанной версии не задевала пользователей и останавливалась сама, а потом вернуть рабочую версию с причиной в истории.', 'Set up a Deployment so that a broken version’s rollout does not touch users and stops by itself, then bring the working version back with a cause in the history.'),
  minutes: 40,
  sources: srcs([M.deployment]),
  intro: bi(
    'Магазин `shop` работает на четырёх репликах, и прошлая выкладка сломанной версии на несколько минут выключила половину из них. Настройте Deployment так, чтобы следующая выкладка не уменьшала число готовых подов ни на один, а сломанная версия останавливала выкладку не позже чем через две минуты, даже если она успевает несколько секунд проходить проверку готовности. Затем проверьте настройку на образе `trainer/web:2.0`, который аварийно завершается после запуска, и верните рабочую версию так, чтобы в истории выкладок осталась причина `rollback from 2.0`. Манифест лежит в файле `shop.yaml`; контейнер отвечает на проверку готовности по адресу `/ready` на порту 80.',
    'The shop `shop` runs on four replicas, and the last rollout of a broken version switched half of them off for several minutes. Set up the Deployment so that the next rollout never lowers the number of ready pods by even one, and a broken version stops the rollout within two minutes at most, even if it passes the readiness probe for a few seconds. Then test the setup with the image `trainer/web:2.0`, which crashes after it starts, and bring the working version back so that the rollout history keeps the cause `rollback from 2.0`. The manifest is in `shop.yaml`; the container answers the readiness probe at `/ready` on port 80.',
  ),
  sections: [term('lab', cluster({ manifests: [shop], settle: 60_000 }, [file('~/shop.yaml', shop)]), simOnly([
    {
      id: 'safe',
      prompt: bi('Выкладка не уменьшает число готовых подов, у пода есть проверка готовности, новый под засчитывается доступным только после нескольких секунд готовности, а срок выкладки не больше двух минут; все четыре реплики готовы.', 'A rollout never lowers the number of ready pods, the pod has a readiness probe, a new pod counts as available only after several seconds of readiness, and the progress deadline is two minutes at most; all four replicas are ready.'),
      check: { when: (f) => !!tpl(f, 'shop')?.containers?.[0]?.readinessProbe && zeroish(dep(f, 'shop')?.spec?.strategy?.rollingUpdate?.maxUnavailable) && (dep(f, 'shop')?.spec?.minReadySeconds ?? 0) >= 5 && (dep(f, 'shop')?.spec?.progressDeadlineSeconds ?? 600) <= 120 && (dep(f, 'shop')?.status?.availableReplicas ?? 0) >= 4 && (dep(f, 'shop')?.status?.updatedReplicas ?? 0) >= 4 && (dep(f, 'shop')?.status?.replicas ?? 0) === 4 },
    },
    {
      id: 'stuck',
      prompt: bi('Образ `trainer/web:2.0` выложен, выкладка остановилась по сроку, а пользователям по-прежнему отвечают четыре готовых пода.', 'The image `trainer/web:2.0` is rolled out, the rollout stopped on its deadline, and four ready pods still answer users.'),
      check: { when: (f) => imageOf(dep(f, 'shop')) === 'trainer/web:2.0' && cond(dep(f, 'shop'), 'Progressing')?.reason === 'ProgressDeadlineExceeded' && (dep(f, 'shop')?.status?.availableReplicas ?? 0) >= 4 },
    },
    {
      id: 'back',
      prompt: bi('Работает прежняя версия с проверкой готовности, подов версии 2.0 не осталось, а у последней ревизии записана причина `rollback from 2.0`.', 'The previous version with the readiness probe runs, no pods of version 2.0 are left, and the latest revision has the cause `rollback from 2.0`.'),
      check: {
        when: (f) => {
          const rs = objs(f, 'ReplicaSet').filter((r) => r.metadata.name.startsWith('shop-')).sort((a, b) => Number(b.metadata.annotations?.['deployment.kubernetes.io/revision'] ?? 0) - Number(a.metadata.annotations?.['deployment.kubernetes.io/revision'] ?? 0))[0];
          return imageOf(dep(f, 'shop')) === 'trainer/web:1.0' && !!tpl(f, 'shop')?.containers?.[0]?.readinessProbe && readyCount(f, 'shop') === 4 && !podsOf(f, 'shop').some((p) => live(p) && imageOf(p) === 'trainer/web:2.0') && rs?.metadata?.annotations?.['kubernetes.io/change-cause'] === 'rollback from 2.0';
        },
      },
    },
  ]), bi('Кластер с Deployment `shop`.', 'A cluster with the Deployment `shop`.'))],
});
