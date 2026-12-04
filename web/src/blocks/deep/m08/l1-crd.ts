// Module 8, lesson 1 «Новый бланк в окне приёма: CRD и свои объекты».
// Core idea: a CRD registers a new form with the front desk of
// module 3; from then on the API server accepts, stores and serves objects
// of the new kind like any other, checks them against the schema and drops
// what the schema does not know, but does nothing with them by itself.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { find } from './common';
import { BLOG, CRD_V1, TYPO } from './files';
import { M, src } from './sources';
import { cluster, figure, quiz, step, summary, text } from './shared';

export const CRD_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m08-crd-does',
    bi('Вы создали CRD для вида `Website` и объект `blog` этого вида. Оператора в кластере нет. Что произойдёт с объектом `blog`?', 'You created a CRD for the `Website` kind and an object `blog` of that kind. There is no operator in the cluster. What happens to the object `blog`?'),
    options(
      [bi('Он хранится и виден в `kubectl get`, но ничего не запускается.', 'It is stored and listed, but nothing starts.'), bi('CRD учит API-сервер принимать и хранить бланки нового вида. Что делать по этим бланкам, решает отдельная программа, контроллер или оператор.', 'A CRD teaches the API server to accept and store forms of a new kind. What to do with those forms is decided by a separate program, a controller or an operator.')],
      [bi('API-сервер создаст по нему Deployment с образом из `spec.image`.', 'The API server creates a Deployment from it with the image from `spec.image`.'), bi('API-сервер не знает, что значат поля вашего вида: `image` для него всего лишь строка.', 'The API server does not know what the fields of your kind mean: `image` is just a string to it.')],
      [bi('API-сервер откажет: объектам без контроллера создаваться нельзя.', 'The API server refuses: objects without a controller may not be created.'), bi('Сервер принимает любой объект, который прошёл схему; есть ли у вида контроллер, он не проверяет.', 'The server accepts any object that passes the schema; it does not check whether the kind has a controller.')],
    ),
    ['deep.crd', 'deep.custom-resource'],
  ),
  mcq(
    'deep.q.m08-pruning',
    bi('В схеме CRD есть поля `image` и `replicas`. Вы применили объект с полем `replcias: 3` командой `kubectl apply --validate=false`. Что окажется в `spec`?', 'The CRD schema has the fields `image` and `replicas`. You applied an object with the field `replcias: 3` using `kubectl apply --validate=false`. What ends up in `spec`?'),
    options(
      [bi('Только `image`: опечатку сервер отсёк.', 'Only `image`: the server pruned the typo.'), bi('Сервер хранит только поля, описанные в схеме. Без строгой проверки kubectl ошибки нет, и поле с опечаткой пропадает без всякого сообщения.', 'The server keeps only the fields described in the schema. Without kubectl’s strict check there is no error, and the typo disappears silently.')],
      [bi('`image` и `replcias: 3`: сервер хранит всё, что прислали.', '`image` and `replcias: 3`: the server keeps whatever was sent.'), bi('Так было до схем со структурой; сервер версии 1.37 отсекает неизвестные поля.', 'That was before structural schemas; a 1.37 server prunes unknown fields.')],
      [bi('`image` и `replicas: 3`: сервер исправит опечатку.', '`image` and `replicas: 3`: the server fixes the typo.'), bi('Сервер не угадывает, что вы имели в виду: поля, которого нет в схеме, для него нет вовсе.', 'The server does not guess what you meant: a field missing from the schema does not exist for it.')],
    ),
    ['deep.pruning'],
  ),
];

export const crdIntro: Lesson = {
  id: 'deep.crd-intro',
  block: 'deep',
  title: bi('Новый бланк в окне приёма: CRD и свои объекты', 'A new form at the front desk: CRDs and custom resources'),
  summary: bi(
    'CustomResourceDefinition учит API-сервер новому виду объектов: называет группу, вид, версии и схему полей. После этого объекты нового вида принимаются, хранятся в etcd и отдаются так же, как Pod или ConfigMap, а поля, которых нет в схеме, сервер отсекает. Сам он с объектами ничего не делает: этим займётся оператор.',
    'A CustomResourceDefinition teaches the API server a new kind of object: it names the group, the kind, the versions and the schema of the fields. From then on objects of the new kind are accepted, stored in etcd and served just like a Pod or a ConfigMap, and the server prunes the fields the schema does not have. By itself it does nothing with the objects: an operator will do that.',
  ),
  introduces: ['deep.crd', 'deep.custom-resource', 'deep.pruning'],
  uses: ['deep.volume-snapshot', 'deep.apiserver', 'deep.etcd', 'deep.kcm', 'deep.k8s-controller', 'deep.api-object', 'deep.api-group', 'deep.k8s-namespace', 'deep.deployment', 'deep.watch', 'deep.rbac'],
  tier: 'core',
  minutes: 40,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator; answers checked on kube-apiserver 1.37.2)',
  sources: src([M.crdConcept, M.crdTask, M.ruCrd]),
  sections: [
    text(
      'idea',
      'В третьем модуле мы сравнивали [[deep.apiserver|API-сервер]] с окном приёма в ведомстве: окно принимает бланки известных ему образцов, проверяет их и подшивает в картотеку. Представьте, что ведомству понадобился новый образец, например заявка на сайт. Никто не перестраивает здание и не нанимает нового сотрудника: образец бланка утверждают, присылают в окно, и с этого дня окно принимает такие заявки, проверяет, правильно ли они заполнены, и подшивает их в ту же картотеку. Исполнять заявки окно не будет, для этого нужен отдельный исполнитель.\n\nВ Kubernetes утверждённый образец — это [[deep.crd|CustomResourceDefinition]], или CRD. Это обычный [[deep.api-object|объект API]], в котором записаны группа, имя вида, версии и схема полей. Объект нового вида называют [[deep.custom-resource|пользовательским ресурсом]], и для API-сервера он ничем не хуже Pod: его можно создать, прочитать, изменить, удалить и подписаться на его изменения. Такие объекты вы уже встречали в шестом модуле: [[deep.volume-snapshot|снимок тома VolumeSnapshot]] тоже пользовательский ресурс, и его CRD ставит проект external-snapshotter. Тогда вы видели, что без контроллера снимков сервер проверяет и сохраняет объект, но снимок так и не становится готовым. Исполнитель, который читает такие бланки и что-то делает в кластере, — оператор, и о нём вторая половина модуля.',
      'In module 3 we compared the [[deep.apiserver|API server]] to a front desk in a government office: the window accepts forms of the templates it knows, checks them and files them in the cabinet. Imagine the office needs a new template, say an application for a website. Nobody rebuilds the building or hires a new clerk: the form template is approved and sent to the window, and from that day the window accepts such applications, checks that they are filled in correctly and files them in the same cabinet. The window will not carry the applications out; that takes a separate program.\n\nIn Kubernetes the approved template is a [[deep.crd|CustomResourceDefinition]], or CRD. It is an ordinary [[deep.api-object|API object]] that records the group, the name of the kind, the versions and the schema of the fields. An object of the new kind is called a [[deep.custom-resource|custom resource]], and to the API server it is as good as a Pod: you can create, read, change and delete it and watch its changes. You met such objects in module 6: a [[deep.volume-snapshot|VolumeSnapshot]] is a custom resource too, and its CRD comes from the external-snapshotter project. There you saw that without the snapshot controller the server checks and stores the object, but the snapshot never becomes ready. The program that reads such forms and acts on them in the cluster is an operator, and the second half of the module is about it.',
      'hook',
    ),
    figure(
      'form',
      `
  crd.yaml ──apply──▶ kube-apiserver: новый адрес /apis/web.example.com/v1/.../websites
                           │
  blog.yaml ──apply──▶ проверка по схеме ──▶ etcd: /registry/web.example.com/websites/default/blog
                           │
                      kubectl get websites, watch, RBAC — как у встроенных видов
`,
      `
  crd.yaml ──apply──▶ kube-apiserver: a new path /apis/web.example.com/v1/.../websites
                           │
  blog.yaml ──apply──▶ schema check ──▶ etcd: /registry/web.example.com/websites/default/blog
                           │
                      kubectl get websites, watch, RBAC — as for built-in kinds
`,
    ),
    text(
      'crd-file',
      'Откройте файл `crd.yaml`. Поле `group` задаёт [[deep.api-group|группу API]], `names` — как вид называется в единственном и множественном числе и как его сокращать в kubectl, `scope: Namespaced` говорит, что объекты принадлежат [[deep.k8s-namespace|пространствам имён]]. В списке `versions` одна версия `v1`: она обслуживается (`served: true`) и в ней объекты хранятся (`storage: true`). Под `schema` описано, какие поля бывают в `spec`. Имя самого CRD всегда складывается из множественного числа и группы: `websites.web.example.com`.',
      'Open the file `crd.yaml`. The `group` field sets the [[deep.api-group|API group]], `names` says what the kind is called in the singular and the plural and how kubectl may shorten it, and `scope: Namespaced` says the objects belong to [[deep.k8s-namespace|namespaces]]. The `versions` list has one version, `v1`: it is served (`served: true`) and objects are stored in it (`storage: true`). Under `schema` it says which fields `spec` may have. The name of the CRD itself is always the plural plus the group: `websites.web.example.com`.',
    ),
    step('crd-try', cluster({ files: { 'crd.yaml': CRD_V1, 'blog.yaml': BLOG } }), [
      {
        id: 'unknown',
        prompt: bi('Попросите у кластера список объектов `websites` и убедитесь, что такого вида он пока не знает.', 'Ask the cluster for the list of `websites` and make sure it does not know such a kind yet.'),
        check: { stdout: /doesn't have a resource type "websites"/ },
        chips: 'kubectl get websites',
        concepts: ['deep.crd'],
      },
      {
        id: 'register',
        prompt: bi('Утвердите новый образец: в кластере есть CRD `websites.web.example.com` из файла `crd.yaml`.', 'Approve the new template: the cluster has the CRD `websites.web.example.com` from the file `crd.yaml`.'),
        check: { when: 'k8s.objects[kind=CustomResourceDefinition][metadata.name=websites.web.example.com]#=1' },
        chips: 'kubectl apply -f crd.yaml',
        concepts: ['deep.crd'],
      },
      {
        id: 'discover',
        prompt: bi('Найдите новый вид в списке ресурсов API, который kubectl получает от сервера: строку `websites` с сокращением `ws`, группой и версией `web.example.com/v1` и видом `Website`.', 'Find the new kind in the list of API resources kubectl gets from the server: the `websites` line with the short name `ws`, the group and version `web.example.com/v1` and the kind `Website`.'),
        check: { stdout: /websites\s+ws\s+web\.example\.com\/v1\s+true\s+Website/ },
        chips: 'kubectl api-resources | grep web.example.com',
        hints: { H1: bi('Список всех видов печатает `kubectl api-resources`. Отфильтровать его по группе можно командой `grep`.', '`kubectl api-resources` prints the list of all kinds. You can filter it by group with `grep`.') },
        concepts: ['deep.crd'],
      },
      {
        id: 'create',
        prompt: bi('Подайте первую заявку: в пространстве имён `default` есть Website `blog` из файла `blog.yaml`.', 'File the first application: the namespace `default` has the Website `blog` from the file `blog.yaml`.'),
        check: { when: 'k8s.objects[kind=Website][metadata.name=blog]#=1' },
        chips: 'kubectl apply -f blog.yaml && kubectl get ws',
        concepts: ['deep.custom-resource'],
      },
    ]),
    text(
      'nothing-runs',
      'Посмотрите на кластер после этого: Website `blog` записан, но ни Deployment, ни пода с образом `trainer/web:1.0` не появилось. Так и должно быть. API-сервер не знает, что поле `image` означает образ контейнера, а `replicas` — число копий: для него это строка и целое число из схемы. Встроенным видам повезло, у них есть [[deep.k8s-controller|контроллеры]] в [[deep.kcm|kube-controller-manager]]. У нового вида такой программы пока нет.',
      'Look at the cluster now: Website `blog` is stored, but neither a Deployment nor a pod with the `trainer/web:1.0` image has appeared. That is how it should be. The API server does not know that the `image` field means a container image and `replicas` the number of copies: to it they are a string and an integer from the schema. The built-in kinds have their [[deep.k8s-controller|controllers]] in [[deep.kcm|kube-controller-manager]]. The new kind has no such program yet.',
    ),
    text(
      'pruning',
      'Схема в CRD не украшение. API-сервер хранит в объекте только поля, которые описаны в схеме, а остальные отбрасывает; это называется [[deep.pruning|отсечением полей]]. kubectl по умолчанию просит сервер проверять строго, и тогда опечатка в имени поля заканчивается ошибкой `unknown field`. Если строгую проверку выключить флагом `--validate=false`, сервер примет объект, но поле с опечаткой пропадёт, и сервер об этом не сообщит. Ту же схему читает `kubectl explain`, поэтому описание полей своего вида можно посмотреть так же, как у встроенных.',
      'The schema in a CRD is not decoration. The API server keeps in an object only the fields described in the schema and drops the rest; this is called [[deep.pruning|pruning]]. By default kubectl asks the server for a strict check, and then a misspelled field name ends with an `unknown field` error. If the strict check is turned off with `--validate=false`, the server accepts the object, but the misspelled field silently disappears. `kubectl explain` reads the same schema, so you can look up the fields of your own kind just as for the built-in ones.',
    ),
    step('prune-try', cluster({ files: { 'typo.yaml': TYPO }, manifests: [CRD_V1] }), [
      {
        id: 'typo',
        prompt: bi('Примените файл `typo.yaml`, в котором `replicas` написано с опечаткой, и найдите в ответе сервера имя неизвестного поля.', 'Apply the file `typo.yaml`, in which `replicas` is misspelled, and find the name of the unknown field in the server’s answer.'),
        check: { stdout: /unknown field "spec\.replcias"/, when: 'k8s.objects[kind=Website][metadata.name=typo]#=0' },
        chips: 'kubectl apply -f typo.yaml',
        concepts: ['deep.pruning'],
      },
      {
        id: 'pruned',
        prompt: bi('Примените тот же файл без строгой проверки. Website `typo` создан, но в его `spec` нет поля с опечаткой: сервер его отсёк.', 'Apply the same file without the strict check. Website `typo` is created, but its `spec` has no misspelled field: the server pruned it.'),
        check: { when: (f) => { const o = find(f, 'Website', 'typo'); return !!o && !!o.spec && !('replcias' in o.spec) && o.spec.image === 'trainer/web:1.0'; } },
        chips: "kubectl apply -f typo.yaml --validate=false && kubectl get ws typo -o jsonpath='{.spec}'",
        concepts: ['deep.pruning'],
      },
      {
        id: 'explain',
        prompt: bi('Прочитайте описание полей `spec` своего вида командой `kubectl explain` и найдите в нём поле `replicas` с типом `<integer>`.', 'Read the description of the `spec` fields of your kind with `kubectl explain` and find the `replicas` field with the type `<integer>` in it.'),
        check: { stdout: /replicas\s+<integer>/ },
        chips: 'kubectl explain website.spec',
        concepts: ['deep.crd'],
      },
    ]),
    text(
      'after',
      'Итак, CRD превращает ваш вид в часть API. Объекты Website хранятся в etcd по адресу `/registry/web.example.com/websites/default/blog`, на них действуют права RBAC, о них рассылаются события watch, их видно в `kubectl get`. Схема решает, какие поля в объекте вообще бывают. В следующем уроке схема станет строже: появятся пределы чисел, допустимые значения, правила на языке CEL, значения по умолчанию и отдельный отчёт в `status`.',
      'So a CRD turns your kind into part of the API. Website objects are stored in etcd at `/registry/web.example.com/websites/default/blog`, RBAC permissions apply to them, watch events are sent about them, and `kubectl get` shows them. The schema decides which fields an object can have at all. In the next lesson the schema gets stricter: number limits, allowed values, rules in the CEL language, defaults and a separate report in `status`.',
    ),
    quiz('check', 'deep.q.m08-crd-does', 'deep.q.m08-pruning'),
    summary(
      'CRD — утверждённый образец бланка: группа, вид, версии и схема полей. После его создания API-сервер принимает объекты нового вида, хранит их в etcd и отдаёт как встроенные, а поля, которых нет в схеме, отсекает. Сам он с объектами ничего не делает: читать бланки и действовать по ним будет оператор.',
      'A CRD is an approved form template: the group, the kind, the versions and the schema of the fields. Once it exists, the API server accepts objects of the new kind, stores them in etcd and serves them like built-in ones, and prunes the fields the schema lacks. By itself it does nothing with the objects: an operator will read the forms and act on them.',
    ),
  ],
};

