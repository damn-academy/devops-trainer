// Practice lesson of module 3 (see lab-common.ts).

import { bi } from '../../../core/i18n';
import { lab } from './lab-common';
import { cluster, realOnly, step, text } from './shared';
import { RECORDED } from './recorded';

// ── Lab 2: a lost update ──

const LIMITS = `apiVersion: v1
kind: ConfigMap
metadata:
  name: limits
data:
  cpu: "1"
  memory: 512Mi
`;
const STALE = realOnly(
  'Симулятор не отвергает запись с устаревшим номером версии, поэтому задание проверяется только на настоящем кластере во вкладке.',
  'The simulator does not reject a write with a stale version number, so the task is checked only on the real cluster in the tab.',
);

export const labStaleWrite = lab('deep.m03.lab-stale-write', ['Лабораторная: правка, которая не затёрла чужую', 'Lab: an edit that did not overwrite another'], 25, ['deep.resource-version', 'deep.apiserver'], ['etcd-revisions', 'Амбарная книга: etcd, ревизии, watch и кворум', 'The ledger: etcd, revisions, watch and quorum'], [
  text(
    'situation',
    'Вы и коллега правите один ConfigMap `limits`. Вы сохранили его в файл, чтобы увеличить `memory` до `1Gi`, а пока вы правили файл, коллега увеличил `cpu` до `2`. Разыграйте эту историю на настоящем кластере во вкладке и убедитесь, что сервер не даст вашей устаревшей копии затереть правку коллеги, а потом внесите свою правку так, чтобы в кластере оказались обе.',
    'You and a colleague edit one ConfigMap, `limits`. You saved it to a file to raise `memory` to `1Gi`, and while you were editing the file, your colleague raised `cpu` to `2`. Act this story out on the real cluster in the tab and make sure the server does not let your stale copy overwrite your colleague’s edit, then make your edit so that both end up in the cluster.',
    'hook',
  ),
  step('lab', cluster({ manifests: [LIMITS] }), [
    {
      id: 'copy',
      prompt: bi('В домашнем каталоге лежит файл `mine.yaml` с копией `limits`, в которой `memory` равно `1Gi`.', 'The home directory holds the file `mine.yaml` with a copy of `limits` in which `memory` is `1Gi`.'),
      check: { when: "files['/home/learner/mine.yaml'].text~'memory: 1Gi' && files['/home/learner/mine.yaml'].text~'resourceVersion'" },
      chips: 'kubectl get configmap limits -o yaml > mine.yaml && sed -i "s/memory: 512Mi/memory: 1Gi/" mine.yaml',
      concepts: ['deep.resource-version'],
      real: { ...STALE, sample: RECORDED.copy },
    },
    {
      id: 'colleague',
      prompt: bi('Коллега успел раньше вас: в кластере у `limits` значение `cpu` равно `2`.', 'Your colleague got there first: in the cluster `limits` has `cpu` equal to `2`.'),
      check: { when: "k8s.objects[kind=ConfigMap][metadata.name=limits].data.cpu='2'" },
      chips: `kubectl patch configmap limits -p '{"data":{"cpu":"2"}}'`,
      concepts: ['deep.resource-version'],
      real: { ...STALE, sample: RECORDED.colleague },
    },
    {
      id: 'refused',
      prompt: bi('Ваша устаревшая копия получила отказ: сервер ответил конфликтом на замену объекта из `mine.yaml`.', 'Your stale copy was refused: the server answered the replacement of the object from `mine.yaml` with a conflict.'),
      check: { stdout: /Conflict|the object has been modified/ },
      chips: 'kubectl replace -f mine.yaml',
      concepts: ['deep.resource-version'],
      real: { ...STALE, sample: RECORDED.refused },
    },
    {
      id: 'both',
      prompt: bi('В кластере обе правки: `cpu` равно `2`, а `memory` равно `1Gi`.', 'Both edits are in the cluster: `cpu` is `2` and `memory` is `1Gi`.'),
      check: { when: "k8s.objects[kind=ConfigMap][metadata.name=limits].data.cpu='2' && k8s.objects[kind=ConfigMap][metadata.name=limits].data.memory='1Gi'" },
      chips: `kubectl patch configmap limits -p '{"data":{"memory":"1Gi"}}'`,
      hints: { H1: bi('Перечитайте объект и внесите свою правку в свежую копию, или поменяйте одно поле командой `kubectl patch`, которой номер версии не нужен.', 'Read the object again and make your edit in the fresh copy, or change one field with `kubectl patch`, which needs no version number.') },
      concepts: ['deep.resource-version'],
      real: { ...STALE, sample: RECORDED.both },
    },
  ]),
  text(
    'after',
    'Файл `mine.yaml` хранит `resourceVersion` того момента, когда вы его сохранили. После правки коллеги номер в кластере вырос, и замена с вашим старым номером получила 409 Conflict: без этой проверки правка коллеги пропала бы, и никто бы об этом не узнал. Правильный выход — перечитать объект и повторить правку на свежей копии; так же поступают контроллеры, когда получают конфликт. Команда `kubectl patch` меняет только названные поля и номер версии не передаёт, поэтому чужие поля она не трогает.',
    'The file `mine.yaml` holds the `resourceVersion` of the moment you saved it. After your colleague’s edit the number in the cluster grew, and the replacement with your old number got 409 Conflict: without this check your colleague’s edit would have been lost silently. The right way out is to read the object again and repeat the edit on the fresh copy; controllers do the same when they get a conflict. `kubectl patch` changes only the named fields and sends no version number, so it does not touch other fields.',
    'review',
  ),
]);
