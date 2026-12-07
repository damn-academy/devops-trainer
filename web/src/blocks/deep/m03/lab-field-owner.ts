// Practice lesson of module 3 (see lab-common.ts).

import { bi } from '../../../core/i18n';
import { lab, IMG, deployment } from './lab-common';
import { cluster, realOnly, step, text } from './shared';
import { RECORDED } from './recorded';

// ── Lab 4: hand a field over to the autoscaler ──

const SHOP = deployment('shop', 2);
const SSA = realOnly(
  'Симулятор не ведёт записи о владельцах полей и не выполняет server-side apply, поэтому задание проверяется только на настоящем кластере во вкладке.',
  'The simulator keeps no records of field owners and does not run server-side apply, so the task is checked only on the real cluster in the tab.',
);

export const labFieldOwner = lab('deep.m03.lab-field-owner', ['Лабораторная: отдать поле автоматике', 'Lab: hand a field over to the autoscaler'], 25, ['deep.ssa', 'deep.managed-fields'], ['apply', 'Подписи на полях: server-side apply и managedFields', 'Signatures on the fields: server-side apply and managedFields'], [
  text(
    'situation',
    'Вы применяете `shop.yaml` способом server-side apply при каждой выкладке, а число реплик теперь должна менять автоматика под именем `autoscaler`. После первого же её изменения ваша выкладка стала завершаться конфликтом. Настройте всё так, чтобы автоматика управляла числом реплик, а ваши выкладки проходили без конфликтов и без флага `--force-conflicts`. Эта лабораторная работает только на настоящем кластере во вкладке.',
    'You apply `shop.yaml` with server-side apply on every rollout, and now an automated client named `autoscaler` is to change the number of replicas. After its very first change your rollout started failing with a conflict. Set things up so that the autoscaler manages the replicas while your rollouts go through without conflicts and without `--force-conflicts`. Works only on the real cluster in the tab.',
    'hook',
  ),
  step('lab', cluster({ files: { 'shop.yaml': SHOP } }), [
    {
      id: 'own',
      prompt: bi('Deployment `shop` создан из `shop.yaml` способом server-side apply.', 'The Deployment `shop` is created from `shop.yaml` with server-side apply.'),
      check: { when: 'k8s.objects[kind=Deployment][metadata.name=shop]#=1', stdout: /serverside-applied/ },
      chips: 'kubectl apply --server-side -f shop.yaml',
      concepts: ['deep.ssa'],
      real: { ...SSA, ...IMG, sample: RECORDED.own },
    },
    {
      id: 'auto',
      prompt: bi('Автоматика `autoscaler` поставила четыре реплики, записав поле от своего имени.', 'The autoscaler `autoscaler` has set four replicas, writing the field under its own name.'),
      check: { when: 'k8s.objects[kind=Deployment][metadata.name=shop].spec.replicas=4' },
      chips: `kubectl patch deployment shop -p '{"spec":{"replicas":4}}' --field-manager=autoscaler`,
      concepts: ['deep.managed-fields'],
      real: { ...SSA, ...IMG, sample: RECORDED.auto },
    },
    {
      id: 'handover',
      prompt: bi('Ваша выкладка `shop.yaml` способом server-side apply проходит без флага `--force-conflicts`, а реплик остаётся четыре.', 'Your server-side apply rollout of `shop.yaml` goes through without `--force-conflicts`, and there are still four replicas.'),
      check: {
        when: "k8s.objects[kind=Deployment][metadata.name=shop].spec.replicas=4 && !(files['/home/learner/shop.yaml'].text~'replicas')",
        stdout: /serverside-applied/,
        fail: [{ if: "files['/home/learner/shop.yaml'].text~'replicas'", say: bi('В `shop.yaml` всё ещё есть поле `replicas`, и при каждой выкладке вы спорите за него с автоматикой.', 'There is still a `replicas` field in `shop.yaml`, and on every rollout you dispute it with the autoscaler.') }],
      },
      hints: { H1: bi('Поле, которого нет в вашем манифесте, перестаёт быть вашим при следующем применении.', 'A field that is not in your manifest stops being yours on the next apply.') },
      chips: "sed -i '/replicas:/d' shop.yaml && kubectl apply --server-side -f shop.yaml",
      concepts: ['deep.ssa', 'deep.managed-fields'],
      real: { ...SSA, ...IMG, sample: RECORDED.handover },
    },
  ]),
  text(
    'after',
    'Решение — убрать `replicas` из `shop.yaml`. При server-side apply сервер считает вашими те поля, которые есть в манифесте; поле, которое из манифеста исчезло, перестаёт быть вашим, и его единственным владельцем остаётся `autoscaler`. Флаг `--force-conflicts` здесь не помог бы: он вернул бы реплики к двум при каждой выкладке, и автоматика с вами спорила бы бесконечно.',
    'The solution is to remove `replicas` from `shop.yaml`. With server-side apply the server counts the fields in your manifest as yours; a field that has disappeared from the manifest stops being yours, and `autoscaler` stays its only owner. `--force-conflicts` would not help here: it would set the replicas back to two on every rollout, and the autoscaler would dispute with you forever.',
    'review',
  ),
]);
