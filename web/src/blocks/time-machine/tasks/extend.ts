// Task "extend": teach the cluster a new kind of object, a backup schedule.
// From ThirdPartyResource (v1.2) to CustomResourceDefinition, its stable v1
// with a structural schema and CEL validation rules (v1.29). The recorded
// errors come from the native drivers of v1.6, v1.7 and v1.20 (AUTHORING.md).

import { bi } from '../../../core/i18n';
import type { Goal, Task, TaskFile } from './types';

const K = 'https://github.com/kubernetes/kubernetes';
const KB = (tag: string, path: string) => `${K}/blob/${tag}/${path}`;
const CL = (minor: number) => `${K}/blob/master/CHANGELOG/CHANGELOG-1.${minor}.md`;
const W = (branch: string, path: string) => `https://github.com/kubernetes/website/blob/${branch}/${path}`;

const tpr: TaskFile = {
  name: 'type.yaml',
  body: `apiVersion: extensions/v1beta1
kind: ThirdPartyResource
metadata:
  name: backup-schedule.example.com
description: "A backup schedule of a database"
versions:
- name: v1
`,
};

const crdBeta: TaskFile = {
  name: 'type.yaml',
  body: `apiVersion: apiextensions.k8s.io/v1beta1
kind: CustomResourceDefinition
metadata:
  name: backupschedules.example.com
spec:
  group: example.com
  version: v1
  scope: Namespaced
  names:
    plural: backupschedules
    singular: backupschedule
    kind: BackupSchedule
`,
};

const crdV1 = (cel: boolean): TaskFile => ({
  name: 'type.yaml',
  body: `apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: backupschedules.example.com
spec:
  group: example.com
  scope: Namespaced
  names:
    plural: backupschedules
    singular: backupschedule
    kind: BackupSchedule
  versions:
  - name: v1
    served: true
    storage: true
    schema:
      openAPIV3Schema:
        type: object
        properties:
          spec:
            type: object
${cel ? `            x-kubernetes-validations:
            - rule: "self.keepDays <= 30"
              message: "keepDays must not exceed 30"
` : ''}            properties:
              schedule:
                type: string
              keepDays:
                type: integer
`,
});

const schedule = (name: string, keepDays: number): string => `apiVersion: example.com/v1
kind: BackupSchedule
metadata:
  name: ${name}
spec:
  schedule: "0 3 * * *"
  keepDays: ${keepDays}
`;
const nightly: TaskFile = { name: 'nightly.yaml', body: schedule('nightly', 7) };
const forever: TaskFile = { name: 'forever.yaml', body: schedule('forever', 90) };

const objectGoal: Goal = { id: 'object', text: bi('В кластере есть объект BackupSchedule с именем nightly.', 'The cluster has a BackupSchedule named nightly.'), check: { type: 'exists', kind: 'BackupSchedule', name: 'nightly' } };
const tprGoals: Goal[] = [
  { id: 'type', text: bi('ThirdPartyResource backup-schedule.example.com зарегистрирован.', 'The ThirdPartyResource backup-schedule.example.com is registered.'), check: { type: 'exists', kind: 'ThirdPartyResource', name: 'backup-schedule.example.com' } },
  objectGoal,
];
const crdGoals: Goal[] = [
  { id: 'type', text: bi('CustomResourceDefinition backupschedules.example.com зарегистрирован.', 'The CustomResourceDefinition backupschedules.example.com is registered.'), check: { type: 'exists', kind: 'CustomResourceDefinition', name: 'backupschedules.example.com' } },
  objectGoal,
];

const tprCreate = { cmd: 'kubectl create --validate=false -f ~/nightly.yaml', goal: 'object', note: bi('создаёт расписание nightly нового типа; флаг --validate=false нужен потому, что kubectl тех лет сверяет объект со схемой API-сервера, а для ThirdPartyResource схемы нет. Если kubectl ответит «no matches», подождите несколько секунд: API-сервер включает новую группу не сразу', 'creates the nightly schedule of the new type; the --validate=false flag is needed because the kubectl of that time checks an object against the API server’s schema, and a ThirdPartyResource has none. If kubectl answers “no matches”, wait a few seconds: the API server turns the new group on with a short delay') };

const commands = (list: string) => [
  { cmd: 'kubectl create -f ~/type.yaml', goal: 'type', note: bi('регистрирует новый тип объекта', 'registers the new type of object') },
  { cmd: list, note: bi('показывает зарегистрированные типы', 'lists the registered types') },
  list.includes('thirdparty') ? tprCreate : { cmd: 'kubectl create -f ~/nightly.yaml', goal: 'object', note: bi('создаёт расписание nightly нового типа; если kubectl ответит «no matches», подождите несколько секунд: API-сервер включает новую группу не сразу', 'creates the nightly schedule of the new type; if kubectl answers “no matches”, wait a few seconds: the API server turns the new group on with a short delay') },
  { cmd: 'kubectl get backupschedules', note: bi('kubectl работает с новым типом, как со встроенным', 'kubectl handles the new type like a built-in one') },
];

export const EXTEND: Task = {
  id: 'extend',
  title: bi('Добавить в кластер свой тип объекта', 'Add your own object type to the cluster'),
  situation: bi(
    'Команда базы данных хочет описывать расписания резервного копирования так же, как Deployment: манифестом, который хранится в кластере и читается командой kubectl get. Нужно научить API-сервер новому типу объекта BackupSchedule и запретить сохранять расписание, по которому копии хранятся дольше тридцати дней.',
    'The database team wants to describe backup schedules the way it describes Deployments: as a manifest stored in the cluster and read with kubectl get. The API server has to accept a new object type, BackupSchedule, and must refuse a schedule that keeps copies longer than thirty days.',
  ),
  features: ['thirdpartyresource', 'crd', 'crd-validation-openapi', 'crd-validation-cel'],
  stops: [
    {
      version: 'v1.2',
      title: bi('ThirdPartyResource, включаемый флагом', 'ThirdPartyResource, turned on by a flag'),
      explain: bi(
        'До v1.1 новый тип объекта появлялся в API только вместе с изменённым кодом API-сервера, то есть с его собственной сборкой. Объект ThirdPartyResource появился в v1.1, а в v1.2 его описали в документации: его имя backup-schedule.example.com превращается в ресурс backupschedules группы example.com, и API-сервер хранит такие объекты без всякой схемы. И в v1.1, и в v1.2 ресурс по умолчанию выключен, и включает его флаг --runtime-config=extensions/v1beta1/thirdpartyresources=true; сборки v1.2 с этим флагом в песочнице нет.',
        'Before v1.1 a new type of object reached the API only with modified API server code, that is, a build of your own. The ThirdPartyResource object appeared in v1.1, and v1.2 documented it: its name backup-schedule.example.com becomes the resource backupschedules of the example.com group, and the API server stores such objects without any schema. In both v1.1 and v1.2 the resource is off by default and is turned on by the flag --runtime-config=extensions/v1beta1/thirdpartyresources=true; the sandbox has no v1.2 build started with that flag.',
      ),
      files: [tpr, nightly],
      commands: commands('kubectl get thirdpartyresources'),
      goals: tprGoals,
      needsFlag: '--runtime-config=extensions/v1beta1/thirdpartyresources=true',
      easier: bi(
        'Новый тип объекта больше не требует своей сборки API-сервера: его регистрирует обычный объект в API.',
        'A new type of object no longer needs your own build of the API server: an ordinary API object registers it.',
      ),
      docs: [
        { label: bi('Расширение API в документации v1.2', 'Extending the API in the v1.2 docs'), url: KB('v1.2.0', 'docs/design/extending-api.md') },
        { label: bi('Список изменений v1.2', 'The v1.2 changelog'), url: CL(2) },
      ],
    },
    {
      version: 'v1.3',
      title: bi('ThirdPartyResource включён по умолчанию', 'ThirdPartyResource on by default'),
      explain: bi(
        'В v1.3 ресурс thirdpartyresources включён по умолчанию, и новый тип регистрируется в любом кластере без флагов API-сервера. Схемы у типа по-прежнему нет: API-сервер примет расписание с любыми полями, в том числе с ошибкой в имени поля или со сроком хранения в девяносто дней.',
        'In v1.3 the thirdpartyresources resource is on by default, so a new type is registered in any cluster without API server flags. The type still has no schema: the API server accepts a schedule with any fields, including a misspelt field name or a retention of ninety days.',
      ),
      files: [tpr, nightly],
      commands: commands('kubectl get thirdpartyresources'),
      goals: tprGoals,
      easier: bi(
        'Зарегистрировать тип может любой пользователь с правом создавать ThirdPartyResource, без доступа к флагам API-сервера.',
        'Any user allowed to create a ThirdPartyResource can register a type, without access to the API server flags.',
      ),
      docs: [
        { label: bi('Расширение API в документации v1.3', 'Extending the API in the v1.3 docs'), url: KB('v1.3.0', 'docs/design/extending-api.md') },
        { label: bi('Список изменений v1.3', 'The v1.3 changelog'), url: CL(3) },
      ],
    },
    {
      version: 'v1.7',
      title: bi('CustomResourceDefinition в бета-версии', 'CustomResourceDefinition in beta'),
      explain: bi(
        'В v1.7 на смену ThirdPartyResource пришёл объект CustomResourceDefinition (CRD) в группе apiextensions.k8s.io/v1beta1, а в v1.8 ThirdPartyResource удалили. В CRD имя типа, его группа, версия и область действия заданы отдельными полями, а не выводятся из имени объекта, поэтому имя CRD равно имени ресурса во множественном числе с группой: backupschedules.example.com.',
        'In v1.7 the CustomResourceDefinition (CRD) object in the apiextensions.k8s.io/v1beta1 group replaced ThirdPartyResource, which was removed in v1.8. A CRD sets the type’s name, group, version and scope in separate fields instead of deriving them from the object’s name, so the CRD is named after the plural resource and its group: backupschedules.example.com.',
      ),
      files: [crdBeta, nightly],
      commands: commands('kubectl get customresourcedefinitions'),
      goals: crdGoals,
      failsBefore: {
        version: 'v1.6',
        cmd: 'kubectl create -f ~/type.yaml',
        expect: 'no matches for apiextensions\\.k8s\\.io/, Kind=CustomResourceDefinition',
        explain: bi(
          'В v1.6 группы apiextensions.k8s.io ещё нет. kubectl не находит её среди групп, которые обслуживает API-сервер, и не отправляет запрос, так что тип не регистрируется.',
          'v1.6 has no apiextensions.k8s.io group yet. kubectl does not find it among the groups the API server serves and does not send the request, so the type is not registered.',
        ),
      },
      easier: bi(
        'Имена типа и ресурса задаются явно и не зависят от правил разбора имени ThirdPartyResource, а при обновлении кластера объекты нового типа сохраняются.',
        'The type and resource names are set explicitly instead of depending on how a ThirdPartyResource name is parsed, and objects of the new type survive a cluster upgrade.',
      ),
      docs: [
        { label: bi('Custom Resources в документации v1.7', 'Custom Resources in the v1.7 docs'), url: W('release-1.7', 'docs/concepts/api-extension/custom-resources.md') },
        { label: bi('Список изменений v1.7', 'The v1.7 changelog'), url: CL(7) },
      ],
    },
    {
      version: 'v1.16',
      title: bi('Стабильный CRD со структурной схемой', 'A stable CRD with a structural schema'),
      explain: bi(
        'В v1.16 CRD стал стабильным в группе apiextensions.k8s.io/v1, и у каждой версии типа обязательна структурная схема OpenAPI: для каждого поля указан тип. Поля, которых нет в схеме, API-сервер отбрасывает при сохранении, так что ошибка в имени поля больше не попадает в хранилище. Версий у типа может быть несколько, поэтому вместо поля version теперь список versions.',
        'In v1.16 CRD became stable in the apiextensions.k8s.io/v1 group, and every version of a type must have a structural OpenAPI schema that gives a type for every field. The API server drops fields the schema does not list when it stores an object, so a misspelt field no longer reaches storage. A type can have several versions, so the version field became the versions list.',
      ),
      files: [crdV1(false), nightly],
      commands: commands('kubectl get customresourcedefinitions'),
      goals: [
        ...crdGoals,
        { id: 'schema', text: bi('Схема версии v1 описывает объект типа object.', 'The schema of version v1 describes an object of type object.'), check: { type: 'field', kind: 'CustomResourceDefinition', name: 'backupschedules.example.com', path: 'spec.versions.0.schema.openAPIV3Schema.type', equals: 'object' } },
      ],
      failsBefore: {
        version: 'v1.7',
        cmd: 'kubectl create -f ~/type.yaml',
        expect: 'no kind "CustomResourceDefinition" is registered for version "apiextensions\\.k8s\\.io/v1"',
        explain: bi(
          'В v1.7 CRD есть только в бета-версии v1beta1, поэтому API-сервер отвечает, что не знает объекта CustomResourceDefinition в версии v1.',
          'In v1.7 CRD exists only in beta, v1beta1, so the API server answers that it does not know a CustomResourceDefinition in version v1.',
        ),
      },
      easier: bi(
        'Типы полей проверяет API-сервер, и клиентам не нужно защищаться от объектов с произвольными полями.',
        'The API server checks the field types, so clients no longer need to guard against objects with arbitrary fields.',
      ),
      docs: [
        { label: bi('CRD в документации v1.16', 'CRDs in the v1.16 docs'), url: W('release-1.16', 'content/en/docs/tasks/access-kubernetes-api/custom-resources/custom-resource-definitions.md') },
        { label: bi('Анонс v1.16', 'The v1.16 release announcement'), url: 'https://kubernetes.io/blog/2019/09/18/kubernetes-1-16-release-announcement/' },
      ],
    },
    {
      version: 'v1.29',
      title: bi('Правила проверки на языке CEL', 'Validation rules in CEL'),
      explain: bi(
        'Предел одного поля схема умеет задавать и раньше: ключевое слово maximum в схеме CRD действует с v1.9. Но условие, которое связывает несколько полей или вычисляется по ним, схемой не выразить. В v1.29 стали стабильными правила x-kubernetes-validations на языке выражений CEL: API-сервер сам вычисляет правило для каждого объекта и отклоняет его с сообщением из поля message. Здесь показано простейшее правило self.keepDays <= 30, а в нём же можно сравнивать поля между собой. Раньше такие условия проверял отдельный сервис (admission webhook), который приходилось держать в кластере.',
        'A schema could limit a single field before: the maximum keyword works in a CRD schema since v1.9. A condition that ties several fields together or is computed from them cannot be written in a schema, though. In v1.29 the x-kubernetes-validations rules in the CEL expression language became stable: the API server evaluates the rule for every object and rejects it with the text of the message field. The simplest rule, self.keepDays <= 30, is shown here, and the same rule can compare fields with each other. Such conditions used to be checked by a separate service (an admission webhook) that had to run in the cluster.',
      ),
      files: [crdV1(true), nightly, forever],
      commands: [
        ...commands('kubectl get customresourcedefinitions'),
        { cmd: 'kubectl create -f ~/forever.yaml', goal: 'rule', note: bi('пытается создать расписание со сроком хранения копий 90 дней', 'tries to create a schedule that keeps copies for 90 days') },
      ],
      goals: [
        ...crdGoals,
        { id: 'rule', text: bi('Расписание с keepDays: 90 отклонено правилом CEL.', 'The schedule with keepDays: 90 is rejected by the CEL rule.'), check: { type: 'output', cmd: 'kubectl create -f ~/forever.yaml', matches: 'keepDays must not exceed 30' } },
      ],
      failsBefore: {
        version: 'v1.20',
        cmd: 'kubectl create -f ~/type.yaml',
        expect: 'unknown field "x-kubernetes-validations"',
        explain: bi(
          'В v1.20 в схеме CRD нет поля x-kubernetes-validations: оно появилось в альфа-версии в v1.23. Перед отправкой kubectl сверяет манифест со схемой API-сервера и отказывается регистрировать тип с незнакомым полем.',
          'In v1.20 a CRD schema has no x-kubernetes-validations field: it appeared in alpha in v1.23. Before sending, kubectl checks the manifest against the API server’s schema and refuses to register a type with an unknown field.',
        ),
      },
      easier: bi(
        'Проверку значений больше не нужно писать сервисом и держать в кластере: правило из одной строки хранится в самом CRD.',
        'Value checks no longer need a service of their own running in the cluster: a one-line rule is stored in the CRD itself.',
      ),
      docs: [
        { label: bi('Правила проверки CRD в документации v1.29', 'CRDs in the v1.29 docs: validation rules'), url: W('release-1.29', 'content/en/docs/tasks/extend-kubernetes/custom-resources/custom-resource-definitions.md') },
        { label: bi('Список изменений v1.29', 'The v1.29 changelog'), url: CL(29) },
      ],
    },
  ],
};
