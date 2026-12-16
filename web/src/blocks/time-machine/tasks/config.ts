// Task "config": hand an application its settings and a password without
// baking them into the image, from env in the 2014 manifest to immutable
// ConfigMaps and Secrets. Stops and sources: data/tasks-stops.ts. Errors
// recorded on builds: v0.4 (kubecfg knows no secrets) and v1.16 (no
// immutable field); see the test "the recorded errors match what the
// builds printed".

import { bi } from '../../../core/i18n';
import type { Goal, Task, TaskFile } from './types';

const K = 'https://github.com/kubernetes/kubernetes';
const W = 'https://github.com/kubernetes/website/blob';
const web = { app: 'web' };

const podV1beta1 = (secretVolume: boolean): TaskFile => ({
  name: 'pod.json',
  body: JSON.stringify({
    kind: 'Pod', apiVersion: 'v1beta1', id: 'web', labels: web,
    desiredState: {
      manifest: {
        version: 'v1beta1', id: 'web',
        ...(secretVolume ? { volumes: [{ name: 'db-password', source: { secret: { target: { kind: 'Secret', namespace: 'default', name: 'db-password' } } } }] } : {}),
        containers: [{
          name: 'web', image: 'nginx',
          env: secretVolume
            ? [{ name: 'MODE', value: 'production' }]
            : [{ name: 'MODE', value: 'production' }, { name: 'DB_PASSWORD', value: 's3cr3t' }],
          ...(secretVolume ? { volumeMounts: [{ name: 'db-password', mountPath: '/etc/db', readOnly: true }] } : {}),
        }],
      },
    },
  }, null, 2) + '\n',
});

// "s3cr3t" in base64: Secret data is always base64-encoded in the API.
const secretV1beta1: TaskFile = {
  name: 'secret.json',
  body: JSON.stringify({ kind: 'Secret', apiVersion: 'v1beta1', id: 'db-password', data: { password: 'czNjcjN0' } }, null, 2) + '\n',
};

const podV1: TaskFile = {
  name: 'web.yaml',
  body: `apiVersion: v1
kind: Pod
metadata:
  name: web
  labels:
    app: web
spec:
  containers:
  - name: web
    image: nginx
    env:
    - name: MODE
      valueFrom:
        configMapKeyRef:
          name: web-config
          key: mode
    - name: DB_PASSWORD
      valueFrom:
        secretKeyRef:
          name: db-password
          key: password
`,
};

const configImmutable: TaskFile = {
  name: 'config.yaml',
  body: `apiVersion: v1
kind: ConfigMap
metadata:
  name: web-config
data:
  mode: production
immutable: true
---
apiVersion: v1
kind: Secret
metadata:
  name: db-password
stringData:
  password: s3cr3t
immutable: true
`,
};

const runningGoal: Goal = { id: 'running', text: bi('Под web с меткой app=web работает.', 'The web pod labelled app=web is running.'), check: { type: 'running', labels: web, count: 1 } };
const cmGoal: Goal = { id: 'configmap', text: bi('В кластере есть ConfigMap web-config с настройками.', 'The cluster has a ConfigMap named web-config with the settings.'), check: { type: 'exists', kind: 'ConfigMap', name: 'web-config' } };
const secretGoal: Goal = { id: 'secret', text: bi('В кластере есть Secret db-password с паролем.', 'The cluster has a Secret named db-password with the password.'), check: { type: 'exists', kind: 'Secret', name: 'db-password' } };

export const CONFIG: Task = {
  id: 'config',
  title: bi('Передать приложению настройки и пароль', 'Hand an application its settings and a password'),
  situation: bi(
    'Веб-сервер читает режим работы и пароль базы данных из переменных окружения. Один и тот же образ должен запускаться с разными настройками в разных кластерах, а пароль не должен лежать в манифесте, который хранится в репозитории и виден всем, кто читает объект пода.',
    'A web server reads its mode and the database password from environment variables. The same image has to start with different settings in different clusters, and the password must not sit in a manifest that is kept in a repository and visible to everyone who reads the pod object.',
  ),
  features: ['pod', 'secret', 'config-map', 'immutable-configmap-secret'],
  stops: [
    {
      version: 'v0.2',
      title: bi('Переменные окружения прямо в манифесте', 'Environment variables right in the manifest'),
      explain: bi(
        'В 2014 году у API нет отдельного объекта для настроек, поэтому их пишут в список env контейнера в манифесте пода формата v1beta1. Пароль оказывается там же открытым текстом: его видит каждый, кто читает объект пода через API или открывает файл манифеста, а чтобы сменить пароль, приходится пересоздавать под.',
        'In 2014 the API has no separate object for settings, so they go into the container’s env list in the v1beta1 pod manifest. The password ends up there in plain text: everyone who reads the pod object through the API or opens the manifest file sees it, and changing the password means recreating the pod.',
      ),
      files: [podV1beta1(false)],
      commands: [
        { cmd: 'kubecfg -c ~/pod.json create pods', goal: 'running', note: bi('создаёт под с переменными MODE и DB_PASSWORD', 'creates the pod with the MODE and DB_PASSWORD variables') },
        { cmd: 'kubecfg list pods', note: bi('показывает поды и их состояние', 'shows the pods and their state') },
        { cmd: 'kubecfg get pods/web', note: bi('показывает под целиком, вместе с паролем в env', 'shows the whole pod, the password in env included') },
      ],
      goals: [runningGoal],
      easier: bi(
        'В отличие от настроек, зашитых в образ, эти значения лежат в манифесте, поэтому один образ запускается с разными настройками и его не пересобирают.',
        'Unlike settings baked into the image, these values live in the manifest, so one image runs with different settings and is never rebuilt.',
      ),
      docs: [
        { label: bi('Поле env контейнера в API v1beta1 (v0.4)', 'The container env field in the v1beta1 API (v0.4)'), url: `${K}/blob/v0.4/pkg/api/v1beta1/types.go` },
      ],
    },
    {
      version: 'v0.12',
      title: bi('Secret и том secret', 'A Secret and a secret volume'),
      explain: bi(
        'С v0.12 API-сервер хранит пароли отдельным объектом Secret, значения которого записаны в base64. Под не держит пароль в своём манифесте, а подключает Secret томом secret: kubelet кладёт каждое значение в отдельный файл каталога /etc/db, и приложение читает пароль из файла /etc/db/password. Объект Secret и манифест пода можно хранить и раздавать по отдельности.',
        'From v0.12 the API server keeps passwords in a separate Secret object whose values are base64-encoded. The pod does not hold the password in its manifest but mounts the Secret as a secret volume: the kubelet puts every value into its own file under /etc/db, and the application reads the password from /etc/db/password. The Secret object and the pod manifest can be stored and handed out separately.',
      ),
      files: [secretV1beta1, podV1beta1(true)],
      commands: [
        { cmd: 'kubectl create -f ~/secret.json', goal: 'secret', note: bi('создаёт Secret с паролем', 'creates the Secret with the password') },
        { cmd: 'kubectl create -f ~/pod.json', goal: 'running', note: bi('создаёт под, который подключает Secret томом', 'creates the pod that mounts the Secret as a volume') },
        { cmd: 'kubectl get secrets', goal: 'secret', note: bi('показывает секреты и число значений в каждом', 'shows the secrets and the number of values in each') },
      ],
      // Solved on its build by the e2e run of 2026-12-16. The volume source comes from
      // the tag's SecretVolumeSource (target, an ObjectReference) and the
      // secrets printer columns from pkg/kubectl/resource_printer.go.
      goals: [
        { id: 'secret', text: bi('В кластере есть Secret db-password.', 'The cluster has a Secret named db-password.'), check: { type: 'output', cmd: 'kubectl get secrets', matches: 'db-password' } },
        runningGoal,
      ],
      failsBefore: {
        version: 'v0.4',
        cmd: 'kubecfg -c ~/secret.json create secrets',
        expect: 'usage: kubecfg \\[OPTIONS\\] create <minions\\|pods\\|replicationControllers\\|services>',
        explain: bi(
          'В v0.4 API не знает объекта Secret, и утилита kubecfg умеет создавать только узлы, поды, контроллеры репликации и сервисы. Она отвечает подсказкой со списком этих типов и ничего не создаёт.',
          'In v0.4 the API has no Secret object, and the kubecfg tool can create only nodes, pods, replication controllers and services. It answers with a usage line listing these kinds and creates nothing.',
        ),
      },
      easier: bi(
        'Пароль ушёл из манифеста пода: манифест можно хранить в репозитории, а доступ к Secret выдавать отдельно.',
        'The password left the pod manifest: the manifest can be kept in a repository, and access to the Secret is granted separately.',
      ),
      docs: [
        { label: bi('Secret в API v1beta1 (v0.12)', 'Secret in the v1beta1 API (v0.12)'), url: `${K}/blob/v0.12.0/pkg/api/v1beta1/types.go` },
        { label: bi('Ресурс secrets в API-сервере v0.12', 'The secrets resource in the v0.12 API server'), url: `${K}/blob/v0.12.0/pkg/master/master.go` },
      ],
    },
    {
      version: 'v1.2',
      title: bi('ConfigMap и команды kubectl create configmap и secret', 'ConfigMap and the kubectl create configmap and secret commands'),
      explain: bi(
        'В v1.2 появился ConfigMap, отдельный объект для настроек, которые не нужно прятать, а kubectl научился собирать ConfigMap и Secret из литералов и файлов одной командой, без манифеста и без ручного кодирования в base64. Контейнер получает отдельные значения как переменные окружения через поле valueFrom: configMapKeyRef для настроек и secretKeyRef для пароля.',
        'v1.2 added ConfigMap, a separate object for settings that need no hiding, and kubectl gained a way to build a ConfigMap or a Secret from literals and files in one command, without a manifest and without encoding values in base64 by hand. The container gets single values as environment variables through the valueFrom field: configMapKeyRef for the settings and secretKeyRef for the password.',
      ),
      files: [podV1],
      commands: [
        { cmd: 'kubectl create configmap web-config --from-literal=mode=production', goal: 'configmap', note: bi('создаёт ConfigMap с ключом mode', 'creates a ConfigMap with the mode key') },
        { cmd: 'kubectl create secret generic db-password --from-literal=password=s3cr3t', goal: 'secret', note: bi('создаёт Secret и сам кодирует значение в base64', 'creates a Secret and encodes the value in base64 itself') },
        { cmd: 'kubectl create -f ~/web.yaml', goal: 'running', note: bi('создаёт под, который берёт переменные из ConfigMap и Secret', 'creates the pod that takes its variables from the ConfigMap and the Secret') },
        { cmd: 'kubectl get configmaps,secrets', note: bi('показывает настройки и секреты', 'shows the settings and the secrets') },
      ],
      goals: [cmGoal, secretGoal, runningGoal],
      // Reproduced on the v1.1 build (e2e, 2026-12-16): v1.1 kubectl create has no
      // subcommands (pkg/kubectl/cmd/create.go at v1.1.0), so cobra rejects
      // the flag before anything runs.
      failsBefore: {
        version: 'v1.1',
        cmd: 'kubectl create configmap web-config --from-literal=mode=production',
        files: [],
        expect: 'unknown flag: --from-literal',
        explain: bi(
          'В v1.1 у команды kubectl create ещё нет подкоманд configmap и secret, она принимает только файл, поэтому на флаг --from-literal kubectl отвечает, что не знает такого флага. Объекта ConfigMap в этой версии тоже нет.',
          'In v1.1 kubectl create has no configmap or secret subcommands yet and accepts only a file, so kubectl answers that it does not know the --from-literal flag. This version has no ConfigMap object either.',
        ),
      },
      easier: bi(
        'Настройки отделены от паролей и тоже вынесены из манифеста, а объекты для них создаются одной строкой: не нужно писать JSON и кодировать значения вручную.',
        'The settings are separated from the passwords and also moved out of the manifest, and their objects are created in one line: no JSON to write and no values to encode by hand.',
      ),
      docs: [
        { label: bi('ConfigMap в документации v1.2', 'ConfigMap in the v1.2 docs'), url: `${K}/blob/v1.2.0/docs/user-guide/configmap.md` },
        { label: bi('Команда kubectl create configmap в v1.2', 'The kubectl create configmap command in v1.2'), url: `${K}/blob/v1.2.0/pkg/kubectl/cmd/create_configmap.go` },
      ],
    },
    {
      version: 'v1.21',
      title: bi('Неизменяемые ConfigMap и Secret', 'Immutable ConfigMaps and Secrets'),
      explain: bi(
        'В v1.21 стало стабильным поле immutable у ConfigMap и Secret. Объект с immutable: true нельзя изменить, его можно только удалить и создать заново под новым именем, поэтому случайная правка не доберётся до работающих подов. Kubelet перестаёт следить за такими объектами, и при тысячах подов это заметно разгружает API-сервер.',
        'In v1.21 the immutable field of ConfigMap and Secret became stable. An object with immutable: true cannot be changed, only deleted and created again under a new name, so an accidental edit cannot reach running pods. The kubelet stops watching such objects, which noticeably reduces the load on the API server when there are thousands of pods.',
      ),
      files: [configImmutable, podV1],
      commands: [
        { cmd: 'kubectl create -f ~/config.yaml', goal: 'configmap', note: bi('создаёт неизменяемые ConfigMap и Secret', 'creates the immutable ConfigMap and Secret') },
        { cmd: 'kubectl create -f ~/web.yaml', goal: 'running', note: bi('создаёт под, который берёт из них переменные', 'creates the pod that takes its variables from them') },
        { cmd: 'kubectl patch configmap web-config -p \'{"data":{"mode":"debug"}}\'', goal: 'refused', note: bi('пробует поменять настройку; API-сервер отказывает', 'tries to change the setting; the API server refuses') },
      ],
      goals: [
        cmGoal, secretGoal, runningGoal,
        { id: 'immutable', text: bi('ConfigMap web-config помечен неизменяемым.', 'The web-config ConfigMap is marked immutable.'), check: { type: 'field', kind: 'ConfigMap', name: 'web-config', namespace: 'default', path: 'immutable', equals: true } },
        { id: 'refused', text: bi('API-сервер отказывается менять web-config.', 'The API server refuses to change web-config.'), check: { type: 'output', cmd: 'kubectl patch configmap web-config -p \'{"data":{"mode":"debug"}}\'', matches: 'field is immutable when `immutable` is set' } },
      ],
      failsBefore: {
        version: 'v1.16',
        cmd: 'kubectl create -f ~/config.yaml',
        expect: 'unknown field "immutable" in io\\.k8s\\.api\\.core\\.v1\\.ConfigMap',
        explain: bi(
          'В v1.16 у ConfigMap нет поля immutable: оно появилось в альфа-версии только в v1.18. kubectl сверяет манифест со схемой API-сервера, находит незнакомое поле и ничего не создаёт.',
          'In v1.16 a ConfigMap has no immutable field: it appeared, in alpha, only in v1.18. kubectl checks the manifest against the API server’s schema, finds an unknown field and creates nothing.',
        ),
      },
      easier: bi(
        'Защиту от случайной правки даёт сам API-сервер, а не договорённость в команде, и kubelet больше не следит за каждым таким объектом.',
        'The API server itself protects against an accidental edit, not an agreement within the team, and the kubelet no longer watches every such object.',
      ),
      docs: [
        { label: bi('Неизменяемые ConfigMap в документации v1.21', 'Immutable ConfigMaps in the v1.21 docs'), url: `${W}/release-1.21/content/en/docs/concepts/configuration/configmap.md` },
        { label: bi('Список изменений v1.21', 'The v1.21 changelog'), url: `${K}/blob/master/CHANGELOG/CHANGELOG-1.21.md` },
      ],
    },
  ],
};
