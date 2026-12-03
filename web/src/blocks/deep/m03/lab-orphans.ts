// Practice lesson of module 3 (see lab-common.ts).

import { bi } from '../../../core/i18n';
import { lab, IMG, deployment, k8s, podUids } from './lab-common';
import { cluster, step, text } from './shared';

// ── Lab 1: rename a Deployment without restarting its pods ──

const API = deployment('api', 2);

export const labOrphans = lab('deep.m03.lab-orphans', ['Лабораторная: переименовать без перезапуска', 'Lab: rename without a restart'], 20, ['deep.owner-reference', 'deep.gc', 'deep.selector', 'deep.deployment'], ['owners', 'Бирки владельцев: ownerReferences и сборщик мусора', 'Owner tags: ownerReferences and the garbage collector'], [
  text(
    'situation',
    'Команда переходит на новые имена, и Deployment `api` должен называться `api-v2`. Имя объекта поменять нельзя, его можно только создать заново. Но в этот час `api` обслуживает клиентов, и перезапуск подов означает обрыв их соединений. Перенесите приложение под новое имя так, чтобы ни один под не был пересоздан. Файл `api.yaml` с описанием Deployment лежит в домашнем каталоге.',
    'The team is moving to new names, and the Deployment `api` must be called `api-v2`. An object’s name cannot be changed; it can only be created anew. But at this hour `api` serves customers, and restarting the pods means dropping their connections. Move the application under the new name so that not a single pod is recreated. The file `api.yaml` describing the Deployment is in the home directory.',
    'hook',
  ),
  step('lab', cluster({ files: { 'api.yaml': API }, manifests: [API] }), [
    {
      id: 'renamed',
      prompt: bi('Deployment `api` больше нет, а Deployment `api-v2` управляет теми же двумя подами: их имена и номера `uid` не изменились.', 'The Deployment `api` is gone, and the Deployment `api-v2` manages the same two pods: their names and `uid`s have not changed.'),
      check: {
        when: (f, start) =>
          !!k8s(f)?.objects.some((o) => o.kind === 'Deployment' && o.metadata?.name === 'api-v2') &&
          !k8s(f)?.objects.some((o) => o.kind === 'Deployment' && o.metadata?.name === 'api') &&
          podUids(f, 'api').split(',').filter(Boolean).length === 2 &&
          (!start || podUids(f, 'api') === podUids(start, 'api')) &&
          !!k8s(f)?.objects.some((o) => o.kind === 'ReplicaSet' && o.metadata?.labels?.app === 'api' && (o.metadata?.ownerReferences ?? []).some((r: { kind: string; name: string }) => r.kind === 'Deployment' && r.name === 'api-v2')),
        fail: [{ if: (f) => !k8s(f)?.objects.some((o) => o.kind === 'Deployment' && o.metadata?.name === 'api') && podUids(f, 'api').split(',').filter(Boolean).length < 2, say: bi('Сборщик мусора удалил поды вместе со старым Deployment. Верните машину к началу кнопкой «Сбросить машину» и удалите старый Deployment так, чтобы его дети остались.', 'The garbage collector deleted the pods together with the old Deployment. Return the machine to its start with “Reset machine” and delete the old Deployment so that its children stay.') }],
      },
      hints: {
        H1: bi('Новый Deployment с тем же селектором и шаблоном заберёт себе набор реплик без владельца.', 'A new Deployment with the same selector and template adopts a ReplicaSet without an owner.'),
        H2: bi('Флаг `--cascade` команды `kubectl delete` решает, что сборщик мусора сделает с детьми.', 'The `--cascade` flag of `kubectl delete` decides what the garbage collector does with the children.'),
      },
      concepts: ['deep.owner-reference', 'deep.gc'],
      real: IMG,
    },
  ]),
  text(
    'after',
    'Решение состоит из трёх шагов: удалить `api` с флагом `--cascade=orphan`, поменять в `api.yaml` имя на `api-v2` и применить файл. Набор реплик и поды пережили удаление владельца, потому что сборщик мусора только срезал с них бирку. Контроллер нового Deployment нашёл набор реплик по селектору, увидел, что шаблон совпадает, и забрал его себе, поэтому поды никто не пересоздал.',
    'The solution takes three steps: delete `api` with `--cascade=orphan`, change the name in `api.yaml` to `api-v2` and apply the file. The ReplicaSet and the pods survived the owner’s deletion, because the garbage collector only cut the tag off them. The new Deployment’s controller found the ReplicaSet by its selector, saw that the template matched and adopted it, so nobody recreated the pods.',
    'review',
  ),
]);
