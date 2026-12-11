// The last lesson of module 2: a recap and the module test (six items, five
// kinds), with a buggy Package manifest and a command of the lab.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { C0, S, VERIFIED, mcq, options, src, text } from '../m1/shared';

export const M2_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.m2f-package-bug',
    kind: 'bugfind',
    prompt: bi(
      'Администратор написал манифест главного пакета платформы, но cozystack-operator его не видит, а `kubectl apply` сообщает, что вид не найден. В какой строке ошибка?',
      'An administrator wrote the manifest of the platform’s main package, but cozystack-operator does not see it, and `kubectl apply` reports that the kind is not found. Which line has the bug?',
    ),
    code: 'apiVersion: apps.cozystack.io/v1alpha1\nkind: Package\nmetadata:\n  name: cozystack.cozystack-platform\nspec:\n  variant: isp-full',
    lang: 'yaml',
    bug: [1],
    why: {
      1: bi('Package — служебный вид платформы, он лежит в группе `cozystack.io`, а не в группе приложений `apps.cozystack.io`. Правильно: `apiVersion: cozystack.io/v1alpha1`.', 'Package is one of the platform’s own kinds and lives in the `cozystack.io` group, not in the application group `apps.cozystack.io`. The right line is `apiVersion: cozystack.io/v1alpha1`.'),
      2: bi('Вид `Package` указан верно: так называется объект, которым заказывают часть платформы.', 'The kind `Package` is right: that is the object that orders a part of the platform.'),
      4: bi('Имя `cozystack.cozystack-platform` совпадает с именем главного пакета на эталонной установке.', 'The name `cozystack.cozystack-platform` matches the main package on the reference installation.'),
      6: bi('`isp-full` — существующий вариант платформы для узлов с Talos.', '`isp-full` is an existing platform variant for Talos nodes.'),
    },
    concepts: ['cozy.package'],
  },
  {
    id: 'cozy.q.m2f-explain',
    kind: 'fill-command',
    prompt: bi(
      'Допишите команду так, чтобы она показала поля, которые клиент может задать при заказе Postgres, например `replicas` и `size`.',
      'Complete the command so that it shows the fields a client can set when ordering Postgres, such as `replicas` and `size`.',
    ),
    template: 'kubectl explain ___',
    answers: ['postgres.spec', 'postgreses.spec', 'postgres.spec.', 'postgreses.apps.cozystack.io.spec'],
    misconceptions: [
      { match: 'explain\\s+applicationdefinitions?', why: bi('Так вы увидите поля самого описания приложения, а не поля заказа. Схему заказа показывает `kubectl explain postgres.spec`.', 'That shows the fields of the application description itself, not of an order. The order schema is shown by `kubectl explain postgres.spec`.') },
      { match: 'explain\\s+postgres(es)?\\s*$', why: bi('Без `.spec` команда покажет только верхний уровень объекта. Параметры заказа лежат в поле `spec`.', 'Without `.spec` the command shows only the top level of the object. The order parameters are in the `spec` field.') },
    ],
    explain: bi(
      '`kubectl explain` читает схему, которую cozystack-api взял из ApplicationDefinition `postgres`. Консоль строит форму заказа по той же схеме.',
      '`kubectl explain` reads the schema that cozystack-api took from the `postgres` ApplicationDefinition. The console builds the order form from the same schema.',
    ),
    concepts: ['cozy.application-definition'],
  },
  {
    id: 'cozy.q.m2f-layers-order',
    kind: 'order',
    prompt: bi('Расставьте слои установки Cozystack снизу вверх.', 'Put the layers of a Cozystack installation in order from the bottom up.'),
    steps: [
      { id: 'srv', text: bi('Серверы', 'Servers') },
      { id: 'talos', text: 'Talos Linux' },
      { id: 'k8s', text: bi('Управляющий кластер Kubernetes', 'Management Kubernetes cluster') },
      { id: 'svc', text: bi('Хранилище LINSTOR, сеть Kube-OVN и Cilium, KubeVirt', 'LINSTOR storage, Kube-OVN and Cilium networking, KubeVirt') },
      { id: 'cozy', text: bi('cozystack-operator, Flux, cozystack-api и консоль', 'cozystack-operator, Flux, cozystack-api and the console') },
      { id: 'apps', text: bi('Приложения клиентов', 'Clients’ applications') },
    ],
    explain: bi(
      'Каждый слой работает на том, что лежит под ним. Поэтому, разбирая сбой, полезно сначала понять, какой самый нижний слой перестал работать.',
      'Each layer runs on what lies below it. That is why, when you investigate a failure, it helps to find the lowest layer that stopped working first.',
    ),
    concepts: ['cozy.management-cluster', 'cozy.talos'],
  },
  {
    id: 'cozy.q.m2f-symptoms',
    kind: 'match',
    prompt: bi('Сопоставьте остановленный слой с тем, что видят клиенты', 'Match each stopped layer with what clients see'),
    pairs: [
      { id: 'k8s', left: bi('API-сервер управляющего кластера', 'the management cluster’s API server'), right: bi('базы отвечают, но заказать или изменить ничего нельзя, консоль не открывается', 'databases answer, but nothing can be ordered or changed, and the console does not open') },
      { id: 'storage', left: bi('хранилище', 'storage'), right: bi('консоль работает, а базы и машины с дисками не отвечают', 'the console works, while databases and machines with disks do not answer') },
      { id: 'cozy', left: bi('cozystack-api', 'cozystack-api'), right: bi('базы отвечают, а kubectl к группе `apps.cozystack.io` возвращает ServiceUnavailable', 'databases answer, while kubectl against the `apps.cozystack.io` group returns ServiceUnavailable') },
      { id: 'power', left: bi('питание серверов', 'the servers’ power'), right: bi('не работает ничего, и kubectl не находит API-сервер', 'nothing works, and kubectl cannot find the API server') },
    ],
    concepts: ['cozy.management-cluster', 'cozy.linstor'],
  },
  mcq(
    'cozy.q.m2f-depends',
    bi(
      'После установки HelmRelease `linstor` долго не становится готовым, и в его условиях указана причина `DependenciesNotReady`. Где искать неисправность?',
      'After installation, the HelmRelease `linstor` stays not ready for a long time, and its conditions give the reason `DependenciesNotReady`. Where should you look for the fault?',
    ),
    options(
      [bi('В релизах, от которых зависит linstor', 'In the releases linstor depends on'), bi('Flux не ставит релиз, пока не готовы те, что перечислены в его `dependsOn`. Неисправность лежит в одном из них.', 'Flux does not install a release until the ones listed in its `dependsOn` are ready. The fault lies in one of them.')],
      [bi('В дисках узлов: LINSTOR не нашёл места для томов', 'In the nodes’ disks: LINSTOR found no room for volumes'), bi('До дисков дело ещё не дошло: чарт linstor даже не начал устанавливаться.', 'Things have not got as far as the disks yet: the linstor chart has not even started installing.')],
      [bi('В консоли: её нужно перезапустить, чтобы пакет установился', 'In the console: it has to be restarted for the package to install'), bi('Консоль не участвует в установке пакетов. Их ставят cozystack-operator и Flux.', 'The console takes no part in installing packages. cozystack-operator and Flux install them.')],
    ),
    ['cozy.flux', 'cozy.package-source'],
  ),
  mcq(
    'cozy.q.m2f-classes',
    bi(
      'Администратор вывел классы хранения:\n\n```\n$ kubectl get storageclasses\nNAME              PROVISIONER              RECLAIMPOLICY   VOLUMEBINDINGMODE      ALLOWVOLUMEEXPANSION   AGE\nlocal (default)   linstor.csi.linbit.com   Delete          WaitForFirstConsumer   true                   12d\nreplicated        linstor.csi.linbit.com   Delete          Immediate              true                   12d\n```\n\nКлиент заказал виртуальную машину и не указал класс хранения для диска. Что получит её диск?',
      'An administrator listed the storage classes:\n\n```\n$ kubectl get storageclasses\nNAME              PROVISIONER              RECLAIMPOLICY   VOLUMEBINDINGMODE      ALLOWVOLUMEEXPANSION   AGE\nlocal (default)   linstor.csi.linbit.com   Delete          WaitForFirstConsumer   true                   12d\nreplicated        linstor.csi.linbit.com   Delete          Immediate              true                   12d\n```\n\nA client ordered a virtual machine and named no storage class for its disk. What will its disk get?',
    ),
    options(
      [bi('Том класса local на одном узле, без копий', 'A local volume on one node, with no copies'), bi('Класс `local` помечен `(default)`, поэтому заявка без класса получает его. Чтобы машина могла продолжить работу на другом узле, нужно указать `replicated`.', 'The `local` class is marked `(default)`, so a claim without a class gets it. For the machine to carry on on another node, you have to name `replicated`.')],
      [bi('Том класса replicated, потому что это виртуальная машина', 'A replicated volume, because it is a virtual machine'), bi('Kubernetes выбирает класс по умолчанию, а не по виду приложения.', 'Kubernetes picks the default class, not one based on the kind of application.')],
      [bi('Заказ отклонят, пока клиент не укажет класс', 'The order is rejected until the client names a class'), bi('Если класс по умолчанию задан, заявка без класса получает его без ошибки.', 'When a default class is set, a claim without a class gets it without an error.')],
    ),
    ['cozy.storage-class-local-replicated'],
  ),
];

export const m2Final: Lesson = {
  id: `${C0}.m2-final`,
  block: C0,
  title: bi('Итог модуля 2: слои платформы', 'Module 2 summary: the layers of the platform'),
  summary: bi(
    'Повторение модуля и проверка: слои установки снизу вверх, что перестаёт работать при остановке каждого из них, как платформа ставит себя из пакетов и где искать схему параметров приложения.',
    'A recap of the module and a test: the layers of an installation from the bottom up, what stops working when each of them stops, how the platform installs itself from packages, and where to find an application’s parameter schema.',
  ),
  introduces: [],
  uses: ['cozy.talos', 'cozy.management-cluster', 'cozy.linstor', 'cozy.storage-class-local-replicated', 'cozy.package', 'cozy.package-source', 'cozy.flux', 'cozy.application-definition'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.stack, S.install, S.variants, S.storage, S.api]),
  sections: [
    text(
      'recap',
      'Установка Cozystack складывается из слоёв: серверы, Talos Linux, управляющий кластер Kubernetes, службы хранилища, сети и виртуализации, сама платформа и приложения клиентов. Слои на пути данных, то есть серверы, хранилище и сеть, останавливают приложения, когда останавливаются сами. Слои на пути управления, Kubernetes и Cozystack, при остановке замораживают приложения: базы и машины работают, но заказать или изменить ничего нельзя.\n\nПлатформа ставит себя сама. Чарт `cozy-installer` запускает cozystack-operator, тот ставит Flux, а администратор создаёт один Package с вариантом платформы. Остальные пакеты появляются из него, оператор превращает их в HelmRelease по описаниям PackageSource, и Flux ставит чарты в порядке зависимостей. Описания приложений каталога, ApplicationDefinition, задают схему заказа, которую показывают и консоль, и `kubectl explain`.',
      'A Cozystack installation is made of layers: servers, Talos Linux, the management Kubernetes cluster, the storage, networking and virtualisation services, the platform itself and the clients’ applications. The layers on the data path, that is, the servers, storage and networking, stop the applications when they stop themselves. The layers on the control path, Kubernetes and Cozystack, freeze the applications when they stop: databases and machines run, but nothing can be ordered or changed.\n\nThe platform installs itself. The `cozy-installer` chart starts cozystack-operator, which installs Flux, and the administrator creates one Package with the platform variant. The other packages come from it, the operator turns them into HelmReleases from the PackageSource descriptions, and Flux installs the charts in dependency order. The descriptions of the catalog applications, the ApplicationDefinitions, set the order schema that both the console and `kubectl explain` show.',
      'review',
      ['Что вы узнали', 'What you learned'],
    ),
    { id: 'quiz', kind: 'quiz', step: 'exit', items: M2_FINAL_QUIZ.map((q) => q.id) },
    text(
      'next',
      'В модуле 3 вы займётесь тем, как платформа делит себя между клиентами: создадите для команды отдельное пространство, зададите ему квоты и проверите, что соседи не видят друг друга.',
      'In module 3 you turn to how the platform divides itself between clients: you create a separate space for a team, set quotas for it and check that neighbours cannot see each other.',
      'exit',
      ['Что дальше', 'What comes next'],
    ),
  ],
};
