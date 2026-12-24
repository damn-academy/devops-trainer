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
    answers: ['postgres.spec', 'postgreses.spec', 'postgres.spec.', 'postgreses.apps.cozystack.io.spec', 'Postgres.spec', 'Postgreses.spec', 'Postgres.spec.', 'postgres.spec --recursive', 'postgreses.spec --recursive', 'Postgres.spec --recursive', 'postgreses.apps.cozystack.io.spec --recursive'],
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
    prompt: bi('Расставьте слои установки Cozystack снизу вверх по тому, что на чём работает, а не по порядку установки.', 'Put the layers of a Cozystack installation in order from the bottom up by what runs on what, not by the order of installation.'),
    steps: [
      { id: 'srv', text: bi('Серверы', 'Servers') },
      { id: 'talos', text: 'Talos Linux' },
      { id: 'k8s', text: bi('Кластер платформы', 'The platform cluster') },
      { id: 'svc', text: bi('Хранилище LINSTOR, сеть Kube-OVN и Cilium, KubeVirt', 'LINSTOR storage, Kube-OVN and Cilium networking, KubeVirt') },
      { id: 'cozy', text: bi('cozystack-api и консоль', 'cozystack-api and the console') },
      { id: 'apps', text: bi('Приложения клиентов', 'Clients’ applications') },
    ],
    explain: bi(
      'Каждый слой работает на том, что лежит под ним. Поэтому, разбирая сбой, полезно сначала понять, какой самый нижний слой перестал работать. Порядок установки здесь другой: cozystack-operator и Flux ставятся первыми и сами ставят хранилище и сеть, поэтому в этом задании их нет.',
      'Each layer runs on what lies below it. That is why, when you investigate a failure, it helps to start by finding the lowest layer that stopped working. The order of installation is different: cozystack-operator and Flux are installed first and install storage and networking themselves, which is why they are not in this item.',
    ),
    concepts: ['cozy.management-cluster', 'cozy.talos'],
  },
  {
    id: 'cozy.q.m2f-symptoms',
    kind: 'match',
    prompt: bi('Сопоставьте остановленный слой с тем, что видят клиенты на модели «Слоёный пирог».', 'Match each stopped layer with what clients see in the “Layer cake” model.'),
    pairs: [
      { id: 'k8s', left: bi('API-сервер кластера платформы', 'the platform cluster’s API server'), right: bi('базы отвечают, но заказать или изменить ничего нельзя, консоль не открывается', 'databases respond, but nothing can be ordered or changed, and the console does not open') },
      { id: 'storage', left: bi('тома хранилища на узлах', 'the storage volumes on the nodes'), right: bi('консоль работает, а базы и машины с дисками не отвечают', 'the console works, while databases and machines with disks do not respond') },
      { id: 'cozy', left: bi('cozystack-api', 'cozystack-api'), right: bi('базы отвечают, а kubectl к группе apps.cozystack.io возвращает ServiceUnavailable', 'databases respond, while kubectl for the apps.cozystack.io group returns ServiceUnavailable') },
      { id: 'power', left: bi('питание серверов', 'the servers’ power'), right: bi('не работает ничего, и kubectl не находит API-сервер', 'nothing works, and kubectl cannot find the API server') },
    ],
    explain: bi(
      'Каждый слой отвечает за своё, поэтому по симптому видно, какой слой остановился. Без API-сервера работающие поды продолжают работать, но изменить ничего нельзя; без томов не отвечает то, что хранит данные; без cozystack-api пропадает только группа apps.cozystack.io; без питания не работает ничего.',
      'Each layer does its own job, so the symptom shows which layer stopped. Without the API server the running pods keep running, but nothing can be changed; without volumes whatever keeps data stops responding; without cozystack-api only the apps.cozystack.io group disappears; without power nothing works.',
    ),
    concepts: ['cozy.management-cluster', 'cozy.linstor'],
  },
  mcq(
    'cozy.q.m2f-depends',
    bi(
      'После установки пакет `cozystack.linstor` долго не становится готовым, и в условиях объекта Package указана причина `DependenciesNotReady`. Где искать неисправность?',
      'After installation, the `cozystack.linstor` package stays not ready for a long time, and the conditions of the Package object give the reason `DependenciesNotReady`. Where should you look for the fault?',
    ),
    options(
      [bi('В пакетах, от которых зависит linstor, например в сети', 'In the packages linstor depends on, such as networking'), bi('cozystack-operator не создаёт HelmRelease пакета, пока не готовы пакеты, от которых он зависит по своему PackageSource. Неисправность лежит в одном из них.', 'cozystack-operator does not create a package’s HelmReleases until the packages its PackageSource depends on are ready. The fault lies in one of them.')],
      [bi('В дисках узлов: LINSTOR не нашёл места для томов', 'In the nodes’ disks: LINSTOR found no room for volumes'), bi('До дисков дело ещё не дошло: пока зависимости не готовы, оператор даже не создаёт HelmRelease `linstor`.', 'Things have not got as far as the disks yet: while the dependencies are not ready, the operator does not even create the `linstor` HelmRelease.')],
      [bi('В консоли: её нужно перезапустить, чтобы пакет установился', 'In the console: it has to be restarted for the package to install'), bi('Консоль не участвует в установке пакетов. Их ставят cozystack-operator и Flux.', 'The console takes no part in installing packages. cozystack-operator and Flux install them.')],
    ),
    ['cozy.package', 'cozy.package-source'],
  ),
  mcq(
    'cozy.q.m2f-classes',
    bi(
      'Администратор вывел классы хранения:\n\n```\n$ kubectl get storageclasses\nNAME              PROVISIONER              RECLAIMPOLICY   VOLUMEBINDINGMODE      ALLOWVOLUMEEXPANSION   AGE\nlocal (default)   linstor.csi.linbit.com   Delete          WaitForFirstConsumer   true                   12d\nreplicated        linstor.csi.linbit.com   Delete          Immediate              true                   12d\n```\n\nКлиент заказал базу Postgres и не указал класс хранения. Какие тома получат экземпляры базы?',
      'An administrator listed the storage classes:\n\n```\n$ kubectl get storageclasses\nNAME              PROVISIONER              RECLAIMPOLICY   VOLUMEBINDINGMODE      ALLOWVOLUMEEXPANSION   AGE\nlocal (default)   linstor.csi.linbit.com   Delete          WaitForFirstConsumer   true                   12d\nreplicated        linstor.csi.linbit.com   Delete          Immediate              true                   12d\n```\n\nA client ordered a Postgres database and named no storage class. Which volumes will the database instances get?',
    ),
    options(
      [bi('Тома класса local, каждый на одном узле, без копий', 'Local volumes, each on one node, with no copies'), bi('Чарт Postgres оставляет поле `storageClass` пустым, поэтому заявки на тома получают класс по умолчанию, а он помечен `(default)` у `local`. Реплика данных у базы из двух экземпляров и так есть: она работает на другом узле.', 'The Postgres chart leaves the `storageClass` field empty, so the volume claims get the default class, which is `local`, marked `(default)`. A database of two instances already has a replica of its data, and it runs on another node.')],
      [bi('Тома класса replicated, потому что база важна', 'Replicated volumes, because the database is important'), bi('Класс выбирает не важность данных, а чарт приложения или класс по умолчанию. `replicated` по умолчанию подставляет чарт диска машины VMDisk, а не Postgres.', 'The class is chosen by the application’s chart or by the default class, not by how important the data is. It is the VMDisk chart of a machine disk that sets `replicated` by default, not Postgres.')],
      [bi('Заказ отклонят, пока клиент не укажет класс', 'The order is rejected until the client names a class'), bi('Если класс по умолчанию задан, заявка без класса получает его без ошибки.', 'When a default class is set, a claim without a class gets it without an error.')],
    ),
    ['cozy.storage-class-local-replicated'],
  ),
];

export const m2Final: Lesson = {
  id: `${C0}.m2-final`,
  block: C0,
  title: bi('Итоги модуля 2 и тест', 'Module 2 summary and quiz'),
  summary: bi(
    'Тест модуля проверяет, знаете ли вы слои установки снизу вверх, что перестаёт работать при остановке каждого из них, как платформа ставит себя из пакетов и где искать схему параметров приложения.',
    'The module quiz checks that you know the layers of an installation from the bottom up, what stops working when each of them stops, how the platform installs itself from packages, and where to find an application’s parameter schema.',
  ),
  introduces: [],
  uses: ['cozy.talos', 'cozy.management-cluster', 'cozy.linstor', 'cozy.storage-class-local-replicated', 'cozy.package', 'cozy.package-source', 'cozy.flux', 'cozy.variant', 'cozy.application-definition'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.stack, S.install, S.variants, S.storage, S.api]),
  sections: [
    text(
      'recap',
      'Установка Cozystack складывается из слоёв: серверы, Talos Linux, кластер платформы, службы хранилища, сети и виртуализации, сама платформа и приложения клиентов. Когда останавливается слой на пути данных (серверы, Talos, хранилище или сеть), вместе с ним перестают отвечать приложения. Слои на пути управления, Kubernetes и Cozystack, при остановке замораживают приложения: базы и машины работают, но заказать или изменить ничего нельзя.\n\nПлатформа ставит себя сама. Чарт `cozy-installer` запускает cozystack-operator, тот ставит Flux, а администратор создаёт один Package с вариантом платформы. Остальные пакеты появляются из него, оператор превращает их в HelmRelease по описаниям PackageSource, и Flux ставит чарты в порядке зависимостей. Вариант платформы решает, какие слои она поставит сама. Описания приложений каталога, ApplicationDefinition, задают схему заказа, которую показывают и консоль, и `kubectl explain`.',
      'A Cozystack installation is made of layers: servers, Talos Linux, the platform cluster, the storage, networking and virtualization services, the platform itself and the clients’ applications. When a layer on the data path (the servers, Talos, storage or networking) stops, the applications stop with it. The layers on the control path, Kubernetes and Cozystack, freeze the applications when they stop: databases and machines run, but nothing can be ordered or changed.\n\nThe platform installs itself. The `cozy-installer` chart starts cozystack-operator, which installs Flux, and the administrator creates one Package with the platform variant. The other packages come from it, the operator turns them into HelmReleases from the PackageSource descriptions, and Flux installs the charts in dependency order. The platform variant decides which layers it installs itself. The descriptions of the catalog applications, the ApplicationDefinitions, set the order schema that both the console and `kubectl explain` show.',
      'review',
      ['Что вы узнали', 'What you learned'],
    ),
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Тест модуля 2', 'Module 2 quiz'), items: M2_FINAL_QUIZ.map((q) => q.id) },
    text(
      'transfer',
      'Слои и пакеты есть у любой инфраструктуры, не только у Cozystack. Приложите модуль к тому, что работает у вас, и ответьте на вопросы для себя:\n\n1. Из каких слоёв складывается инфраструктура вашей компании, от серверов до приложений, и какой из них лежит на пути данных, а какой на пути управления?\n2. Вспомните последний серьёзный сбой у вас. Какие два признака видели пользователи и до какого слоя они сузили бы поиск, если разбирать его по модели пирога?\n3. Какой вариант платформы подошёл бы вашей компании: `isp-full` на своих серверах с Talos, `isp-full-generic` на кластере, который у вас уже есть, или `isp-hosted` поверх кластера другого поставщика? Почему?',
      'Every infrastructure has layers and packages, not only Cozystack. Apply the module to what runs at your company and answer these questions for yourself:\n\n1. Which layers make up your company’s infrastructure, from the servers to the applications, and which of them lie on the data path and which on the control path?\n2. Recall your last serious outage. Which two symptoms did users see, and which layer would they narrow the search to if you walked through it with the cake model?\n3. Which platform variant would suit your company: `isp-full` on your own servers with Talos, `isp-full-generic` on a cluster you already have, or `isp-hosted` on top of another provider’s cluster? Why?',
      'review',
      ['Как это выглядит у вас', 'In your own work'],
    ),
    text(
      'next',
      'В модуле 3 вы займётесь тем, как платформа делит себя между клиентами: создадите отдельное пространство для учебной команды «Веллума», зададите ему квоты и проверите, что соседи не видят друг друга.',
      'In module 3 you turn to how the platform divides itself between clients: you create a separate space for Vellum’s training team, set quotas for it and check that neighbors cannot see each other.',
      'exit',
      ['Что дальше', 'What comes next'],
    ),
  ],
};
