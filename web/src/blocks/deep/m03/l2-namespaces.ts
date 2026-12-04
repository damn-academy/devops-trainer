// Module 3, lesson 2 «Папки и наклейки: пространства имён, метки, селекторы»
// (text-1.ru.md, Урок 2). Core idea: a Kubernetes namespace is a folder in
// the filing cabinet, not a kernel namespace; labels are stickers on the
// forms, a selector is a search by stickers.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { cluster, howto, quiz, step, summary, text } from './shared';

export const NS_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m03-ns-isolation',
    bi('Поды `a` в пространстве имён `shop` и `b` в пространстве имён `blog` работают на одном узле. Что их разделяет?', 'Pod `a` in the namespace `shop` and pod `b` in the namespace `blog` run on the same node. What separates them?'),
    options(
      [bi('Пространства имён ядра и контрольные группы каждого контейнера, как в первом модуле; папки `shop` и `blog` на процессы не влияют.', 'Each container’s kernel namespaces and cgroups, as in module 1; the folders `shop` and `blog` have no effect on the processes.'), bi('Пространство имён Kubernetes — папка в базе данных кластера. Процессы разделяют механизмы ядра, и они одинаковы для подов из любых папок.', 'A Kubernetes namespace is a folder in the cluster’s database. The processes are separated by kernel mechanisms, which are the same for pods in any folder.')],
      [bi('Общее сетевое пространство имён ядра, которое Kubernetes создаёт для всей папки `shop` и в которое помещает все её поды.', 'One shared kernel network namespace that Kubernetes creates for the whole folder `shop` and puts all its pods into.'), bi('Сетевое пространство имён ядра своё у каждого пода, а не у папки. Поды из разных папок по умолчанию свободно связываются друг с другом по сети.', 'Each pod has its own kernel network namespace; a folder has none. By default pods in different folders reach each other over the network freely.')],
      [bi('Ничего: поды из разных папок видят процессы друг друга.', 'Nothing: pods in different folders see each other’s processes.'), bi('Каждый контейнер работает в своём пространстве имён PID и процессов соседа не видит, в какой бы папке ни лежал его под.', 'Every container lives in its own PID namespace and does not see its neighbour’s processes, whichever folder its pod is in.')],
    ),
    ['deep.k8s-namespace'],
  ),
  mcq(
    'deep.q.m03-selector',
    bi('У подов метки: `p1` — `app=shop,tier=front`, `p2` — `app=shop,tier=back`, `p3` — `app=shop,tier=front,canary=true`. Какие поды выберет `-l app=shop,tier=front,!canary`?', 'Pods have labels: `p1` — `app=shop,tier=front`, `p2` — `app=shop,tier=back`, `p3` — `app=shop,tier=front,canary=true`. Which pods does `-l app=shop,tier=front,!canary` pick?'),
    options(
      [bi('Только `p1`.', 'Only `p1`.'), bi('Запятая в селекторе означает «и»: нужны `app=shop`, `tier=front` и отсутствие ключа `canary`. Всем трём условиям удовлетворяет только `p1`.', 'A comma in a selector means “and”: `app=shop`, `tier=front` and no `canary` key are all needed. Only `p1` meets all three.')],
      [bi('`p1` и `p3`.', '`p1` and `p3`.'), bi('`!canary` отбрасывает объекты, у которых ключ `canary` есть, с любым значением, поэтому `p3` не подходит.', '`!canary` drops objects that have the key `canary`, with any value, so `p3` does not match.')],
      [bi('`p1`, `p2` и `p3`.', '`p1`, `p2` and `p3`.'), bi('Так отработал бы селектор `app=shop`. Здесь условий три, и все они должны выполняться вместе.', 'That is what the selector `app=shop` would return. Here there are three conditions, and all of them must hold at once.')],
    ),
    ['deep.selector'],
  ),
];

const pod = (name: string, labels: Record<string, string>) => `apiVersion: v1
kind: Pod
metadata:
  name: ${name}
  labels:
${Object.entries(labels).map(([k, v]) => `    ${k}: "${v}"`).join('\n')}
spec:
  containers:
    - name: web
      image: trainer/web:1.0
`;

const PODS = [
  pod('shop-front', { app: 'shop', tier: 'front' }),
  pod('shop-back', { app: 'shop', tier: 'back' }),
  pod('shop-canary', { app: 'shop', tier: 'front', canary: 'true' }),
  pod('blog-front', { app: 'blog', tier: 'front' }),
];

const IMG = { images: ['trainer/web:1.0'] };

export const k8sNamespaces: Lesson = {
  id: 'deep.k8s-namespaces',
  block: 'deep',
  title: bi('Папки и наклейки: пространства имён, метки и селекторы', 'Folders and stickers: namespaces, labels and selectors'),
  summary: bi(
    'Пространство имён Kubernetes — это папка в картотеке кластера: в одной папке имена объектов не повторяются, папку можно удалить целиком и выдать на неё права. С пространствами имён ядра из первого модуля у него общее только название. Метки — наклейки на объектах, а селектор — поиск по наклейкам; по селектору и люди выбирают объекты, и контроллеры находят своих подопечных.',
    'A Kubernetes namespace is a folder in the cluster’s filing cabinet: names do not repeat inside one folder, a folder can be deleted as a whole and given permissions. It shares only its name with the kernel namespaces of module 1. Labels are stickers on objects, and a selector is a search by stickers; people use selectors to pick objects, and controllers use them to find what they look after.',
  ),
  introduces: ['deep.k8s-namespace', 'deep.label', 'deep.selector'],
  uses: ['deep.api-object', 'deep.configmap', 'deep.manifest'],
  tier: 'core',
  minutes: 38,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.namespaces, M.labels], [M.ruNamespaces, M.ruLabels]),
  sections: [
    text(
      'idea',
      'В картотеке из прошлого урока бланков быстро становится много: заказы разных команд, тестовые и рабочие, свои и чужие. Их раскладывают по папкам. На папке написано «Магазин» или «Блог», внутри одной папки два бланка с одним названием лежать не могут, а в разных папках могут. Папку можно выбросить вместе с содержимым и можно дать кому-то ключ только от одной папки.\n\nВ Kubernetes такая папка называется [[deep.k8s-namespace|пространством имён]] (namespace). Название совпадает с пространствами имён ядра из первого модуля, но сходства между ними нет. Пространство имён ядра меняет то, что видит процесс: свои PID, своё имя узла, свою сеть. Пространство имён Kubernetes — запись в базе данных кластера, и процессы о нём не знают.',
      'In the filing cabinet of the last lesson forms soon pile up: orders of different teams, test and production ones, yours and others’. They are sorted into folders. A folder says “Shop” or “Blog” on it; two forms with the same title cannot sit in one folder, but they can in different folders. A folder can be thrown away with everything in it, and someone can be given a key to one folder only.\n\nIn Kubernetes such a folder is called a [[deep.k8s-namespace|namespace]]. The name is the same as that of the kernel namespaces of module 1, but they have nothing else in common. A kernel namespace changes what a process sees: its own PIDs, its own hostname, its own network. A Kubernetes namespace is a record in the cluster’s database, and processes do not know about it.',
      'hook',
    ),
    step('folders', cluster(), [
      {
        id: 'create',
        prompt: bi('Заведите две папки: пространства имён `shop` и `blog`.', 'Make two folders: the namespaces `shop` and `blog`.'),
        check: { when: 'k8s.objects[kind=Namespace][metadata.name=shop]#=1 && k8s.objects[kind=Namespace][metadata.name=blog]#=1' },
        chips: 'kubectl create namespace shop',
        concepts: ['deep.k8s-namespace'],
      },
      {
        id: 'same-name',
        prompt: bi('Положите в каждую папку ConfigMap с одним и тем же именем `settings`, например командой `kubectl create configmap settings --from-literal=color=blue -n shop`. Кластер примет оба объекта, потому что они лежат в разных папках.', 'Put a ConfigMap with the same name `settings` into each folder, for example with `kubectl create configmap settings --from-literal=color=blue -n shop`. The cluster accepts both, because they lie in different folders.'),
        check: { when: 'k8s.objects[kind=ConfigMap][metadata.name=settings][metadata.namespace=shop]#=1 && k8s.objects[kind=ConfigMap][metadata.name=settings][metadata.namespace=blog]#=1' },
        chips: 'kubectl create configmap settings --from-literal=color=blue -n blog',
        concepts: ['deep.k8s-namespace'],
      },
      {
        id: 'cluster-wide',
        prompt: bi('Не все бланки лежат в папках. Выведите ресурсы, которые принадлежат кластеру целиком, и найдите среди них узлы и сами пространства имён.', 'Not every form lies in a folder. Print the resources that belong to the cluster as a whole, and find nodes and the namespaces themselves among them.'),
        check: { stdout: /nodes\s+no\s+v1\s+false/ },
        chips: 'kubectl api-resources --namespaced=false',
        concepts: ['deep.k8s-namespace'],
      },
    ]),
    text(
      'contrast',
      'Сведём два понятия с одинаковым названием в одну таблицу, чтобы больше их не путать.\n\n| | Пространство имён ядра | Пространство имён Kubernetes |\n|---|---|---|\n| Где существует | В ядре Linux на одном узле | В базе данных кластера |\n| Что разделяет | То, что видит процесс: PID, сеть, точки монтирования, имя узла | Имена объектов API |\n| Кто создаёт | Контейнерная среда, для каждого пода | Администратор или программа установки |\n| Чем посмотреть | `lsns`, `/proc/<pid>/ns` | `kubectl get namespaces` |\n\nОтсюда следует то, о чём часто забывают: поды из разных папок по сети связываются друг с другом свободно, пока это не запретит сетевая политика из пятого модуля, а права на папку выдаются отдельно, и о них рассказывает седьмой модуль. Сама папка ничего не изолирует.',
      'Let’s put the two concepts with the same name into one table so as not to mix them up again.\n\n| | Kernel namespace | Kubernetes namespace |\n|---|---|---|\n| Where it exists | In the Linux kernel of one node | In the cluster’s database |\n| What it separates | What a process sees: PIDs, network, mount points, hostname | The names of API objects |\n| Who creates it | The container runtime, for every pod | An administrator or an installer |\n| How to see it | `lsns`, `/proc/<pid>/ns` | `kubectl get namespaces` |\n\nThis leads to something people often forget: pods in different folders reach each other over the network freely until a network policy forbids it (module 5), and permissions on a folder are granted separately (module 7). The folder itself isolates nothing.',
    ),
    text(
      'labels',
      'Папок мало, чтобы находить бланки. Внутри папки `shop` лежат поды витрины и поды склада, рабочие и пробные. Чтобы находить их, на бланки клеят наклейки: «приложение — магазин», «слой — витрина», «пробный». В Kubernetes наклейка называется [[deep.label|меткой]] (label): пара «ключ = значение» в `metadata.labels`, например `app=shop` или `tier=front`. На работу самого объекта метки не влияют.\n\nПоиск по наклейкам называется [[deep.selector|селектором]]. Селектор `app=shop` выбирает объекты с такой меткой, запятая между условиями означает «и», `tier in (front,back)` выбирает одно из нескольких значений, а `!canary` выбирает объекты без ключа `canary`. Отбирает объекты сам API-сервер, как база данных по запросу, и возвращает только подходящие.\n\nМетки нужны не только людям. В следующих уроках вы увидите, что набор реплик находит свои поды по селектору: он считает поды с нужными метками, а не те, которые сам создал. Поэтому чужая метка на поде меняет то, чьим этот под считается.',
      'Folders alone are not enough to find forms. The folder `shop` holds pods of the storefront and of the warehouse, production and trial ones. To find them, stickers go onto the forms: “application — shop”, “tier — storefront”, “trial”. In Kubernetes a sticker is called a [[deep.label|label]]: a key–value pair in `metadata.labels`, such as `app=shop` or `tier=front`. Labels do not affect how the object itself works.\n\nA search by stickers is called a [[deep.selector|selector]]. The selector `app=shop` picks objects with that label, a comma between conditions means “and”, `tier in (front,back)` picks one of several values, and `!canary` picks objects without the key `canary`. The API server itself does the picking, like a database answering a query, and returns only the matching objects.\n\nLabels are not only for people. In later lessons you will see that a ReplicaSet finds its pods by a selector: it counts pods with the right labels, not the ones it created itself. So a stray label on a pod changes whose pod it is considered to be.',
    ),
    howto(
      'labels-how',
      'В кластере следующего шага уже лежат четыре пода с разными метками: `shop-front`, `shop-back`, `shop-canary` и `blog-front`. Метки всех подов показывает команда `kubectl get pods --show-labels`.',
      'The cluster of the next step already holds four pods with different labels: `shop-front`, `shop-back`, `shop-canary` and `blog-front`. `kubectl get pods --show-labels` shows the labels of all pods.',
    ),
    step('stickers', cluster({ manifests: PODS }), [
      {
        id: 'app',
        prompt: bi('Выведите только поды магазина, то есть поды с меткой `app=shop`.', 'List only the shop’s pods, that is, the pods labelled `app=shop`.'),
        check: { stdout: /^(?![\s\S]*blog-front)(?=[\s\S]*shop-canary)[\s\S]*shop-back/ },
        chips: 'kubectl get pods -l app=shop',
        concepts: ['deep.selector'],
        real: IMG,
      },
      {
        id: 'set',
        prompt: bi('Выведите поды из слоёв `front` и `back`, кроме пробных, у которых есть метка `canary`. Селектор с восклицательным знаком возьмите в одинарные кавычки, иначе его разберёт оболочка.', 'List the pods of the tiers `front` and `back`, except the trial ones that have the label `canary`. Put a selector with an exclamation mark in single quotes, or the shell will interpret it.'),
        check: { stdout: /^(?![\s\S]*shop-canary)(?=[\s\S]*blog-front)[\s\S]*shop-back/ },
        chips: "kubectl get pods -l 'tier in (front,back),!canary'",
        concepts: ['deep.selector'],
        real: IMG,
      },
      {
        id: 'label',
        prompt: bi('Наклейте на все поды магазина метку `release=stable` одной командой, выбрав их селектором.', 'Put the label `release=stable` on all of the shop’s pods with one command, picking them with a selector.'),
        check: {
          when: "k8s.pods[labels.release=stable]#=3 && k8s.pods[name=blog-front][labels.release=stable]#=0",
          fail: [{ if: 'k8s.pods[labels.release=stable]#>=1', say: bi('Метка стоит не на всех подах магазина или попала на `blog-front`. Выберите поды тем же селектором `-l app=shop`.', 'The label is not on all of the shop’s pods, or it got onto `blog-front`. Pick the pods with the same selector `-l app=shop`.') }],
        },
        chips: 'kubectl label pods -l app=shop release=stable',
        concepts: ['deep.label'],
        real: IMG,
      },
    ]),
    quiz('check', 'deep.q.m03-ns-isolation', 'deep.q.m03-selector'),
    summary(
      'Пространство имён Kubernetes — папка для объектов API: в ней уникальны имена, её удаляют целиком и на неё выдают права. Процессы оно не изолирует, это делают пространства имён ядра. Метки — наклейки на объектах, селектор — поиск по ним, и этим поиском пользуются не только люди, но и контроллеры. В следующем уроке посмотрим, что происходит с бланком, когда kubectl отправляет его в кластер.',
      'A Kubernetes namespace is a folder for API objects: names are unique inside it, it is deleted as a whole and permissions are granted on it. It does not isolate processes; kernel namespaces do that. Labels are stickers on objects, a selector is a search by them, and not only people but also controllers use that search. In the next lesson we look at what happens to a form when kubectl sends it to the cluster.',
    ),
  ],
};
