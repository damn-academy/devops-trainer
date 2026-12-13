// Lab 1 «Первая встреча с платформой» (module 1): nodes, a node's capacity,
// the catalog as ApplicationDefinitions and as the API group apps.cozystack.io,
// and the catalog in the console. Outputs: goldens/1.8.0 transcript 01.

import { bi } from '../../../../core/i18n';
import type { CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { allNodesReady, typedOk } from './common';

export const firstLook: CozyLab = {
  id: 'c0.first-look',
  title: bi('Первая встреча с платформой', 'First look at the platform'),
  intro: bi(
    'Во вкладке запустится платформа Cozystack 1.8.0 с тремя узлами: настоящий API Kubernetes, настоящий API Cozystack и настоящая консоль. Вы посмотрите на узлы и их ёмкость, найдёте каталог приложений в API и откроете его в консоли.',
    'A Cozystack 1.8.0 platform with three nodes starts in the tab: the real Kubernetes API, the real Cozystack API and the real console. You will look at the nodes and their capacity, find the application catalog in the API and open it in the console.',
  ),
  identity: 'platform-admin',
  sample: {
    command: 'kubectl get applicationdefinitions',
    output: 'NAME                  AGE\nbucket                12d\nclickhouse            12d\n…\npostgres              12d\n…\ntenant                12d\nvalkey                12d\nvirtualprivatecloud   12d\nvm-disk               12d\nvm-instance           12d\nvpn                   12d',
  },
  parts: [
    {
      id: 'nodes',
      title: bi('Узлы и их ёмкость', 'Nodes and their capacity'),
      minutes: '0–10',
      body: [
        bi(
          'Платформа работает на трёх серверах, `srv1`, `srv2` и `srv3`, и каждый из них — узел Kubernetes. Начните с того, с чего начинает любой администратор кластера: выведите список узлов командой `kubectl get nodes -o wide` и убедитесь, что все три в состоянии Ready. Вы работаете от имени администратора платформы, поэтому видите весь кластер.',
          'The platform runs on three servers, `srv1`, `srv2` and `srv3`, and each of them is a Kubernetes node. Start where any cluster administrator starts: list the nodes with `kubectl get nodes -o wide` and make sure all three are Ready. You act as the platform administrator, so you see the whole cluster.',
        ),
        bi(
          'Ёмкость узла показывает команда `kubectl describe node srv1`. В разделе Allocatable записано, сколько процессоров и памяти скедулер может раздать подам, а в разделе Allocated resources — сколько уже запрошено. Те же числа показывает панель серверов над консолью.',
          'The command `kubectl describe node srv1` shows a node\'s capacity. The Allocatable section says how much CPU and memory the scheduler may hand out to pods, and the Allocated resources section says how much is already requested. The Servers panel above the console shows the same numbers.',
        ),
      ],
      goals: [
        {
          id: 'nodes',
          text: bi('Вывести узлы и убедиться, что все три в состоянии Ready', 'List the nodes and make sure all three are Ready'),
          hint: bi('Наберите `kubectl get nodes -o wide`.', 'Type `kubectl get nodes -o wide`.'),
          check: (f) => allNodesReady(f.c) && !!typedOk(f.c, /\bget\s+(nodes?|no)\b/, ['srv1', 'srv2', 'srv3']),
        },
        {
          id: 'describe',
          text: bi('Посмотреть ёмкость узла', 'Look at a node\'s capacity'),
          hint: bi('Наберите `kubectl describe node srv1` и найдите раздел Allocatable.', 'Type `kubectl describe node srv1` and find the Allocatable section.'),
          check: (f) => !!typedOk(f.c, /\bdescribe\s+(nodes?|no)\b/, ['Allocatable']),
        },
      ],
    },
    {
      id: 'catalog',
      title: bi('Каталог в API', 'The catalog in the API'),
      minutes: '10–20',
      body: [
        bi(
          'Каждое приложение каталога описано объектом ApplicationDefinition: он связывает вид приложения с чартом, который его разворачивает. Выведите их командой `kubectl get applicationdefinitions` и найдите в списке `postgres` и `vm-instance`, с которыми вы будете работать в следующих модулях.',
          'Each application of the catalog is described by an ApplicationDefinition object, which ties the kind of application to the chart that deploys it. List them with `kubectl get applicationdefinitions` and find `postgres` and `vm-instance` in the list: you will work with them in the next modules.',
        ),
        bi(
          'Из этих определений cozystack-api строит группу API `apps.cozystack.io`, и в ней у каждого приложения появляется свой ресурс. Команда `kubectl api-resources --api-group=apps.cozystack.io` покажет их все, в том числе `postgreses` и `tenants`. Заказать базу данных — значит создать объект в этой группе.',
          'From these definitions cozystack-api builds the API group `apps.cozystack.io`, where every application gets a resource of its own. The command `kubectl api-resources --api-group=apps.cozystack.io` shows them all, `postgreses` and `tenants` among them. Ordering a database means creating an object in this group.',
        ),
      ],
      goals: [
        {
          id: 'appdefs',
          text: bi('Найти postgres и vm-instance среди ApplicationDefinition', 'Find postgres and vm-instance among the ApplicationDefinitions'),
          hint: bi('Наберите `kubectl get applicationdefinitions`.', 'Type `kubectl get applicationdefinitions`.'),
          check: (f) => !!typedOk(f.c, /\bapplicationdefinitions?\b/, [/^postgres\s/m, /^vm-instance\s/m]),
        },
        {
          id: 'api-group',
          text: bi('Вывести ресурсы группы apps.cozystack.io', 'List the resources of the group apps.cozystack.io'),
          hint: bi('Наберите `kubectl api-resources --api-group=apps.cozystack.io`.', 'Type `kubectl api-resources --api-group=apps.cozystack.io`.'),
          check: (f) => !!typedOk(f.c, /\bapi-resources\b/, ['postgreses', 'tenants']),
        },
      ],
    },
    {
      id: 'console',
      title: bi('Каталог в консоли', 'The catalog in the console'),
      minutes: '20–30',
      body: [
        bi(
          'Консоль Cozystack показывает тот же каталог, только плитками. Откройте вкладку «Консоль», если она скрыта, и перейдите в каталог приложений (Marketplace) в верхнем меню. Консоль запрашивает список приложений у того же API, от имени того, кто выбран в строке «Работать как», поэтому пользователи с разными правами видят разный набор приложений.',
          'The Cozystack console shows the same catalog as tiles. Open the Console tab if it is hidden and go to the application catalog (Marketplace) in the top menu. The console asks the same API for the list of applications, on behalf of whoever is chosen in the Act as bar, so users with different rights see different sets of applications.',
        ),
      ],
      goals: [
        {
          id: 'console-catalog',
          text: bi('Открыть каталог в консоли', 'Open the catalog in the console'),
          hint: bi('В консоли откройте Marketplace в верхнем меню.', 'In the console, open Marketplace in the top menu.'),
          // The page itself, not the list request: the console asks for application definitions on other pages too.
          check: (f) => (f.c.console.pages ?? []).some((p) => /\/marketplace(\/|$)/.test(p.path)),
        },
      ],
    },
  ],
};
