// Module 7, lesson 2 «Пропуск для программы: ServiceAccount и токены»
// (text.ru.md, Урок 2). Core idea: people are not stored in the cluster, but
// programs are. A ServiceAccount is a pass office record for a program; the
// API server issues short-lived signed passes (tokens) bound to that record,
// and the kubelet hands every pod a fresh pass through a projected volume.
// Delete the record and every pass issued for it stops working.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { cluster, figure, obj, quiz, step, summary, text } from './shared';

export const SA_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m07-sa-deleted',
    bi('Конвейер выкладки входил в кластер с токеном ServiceAccount `shop/ci`. Коллега удалил этот ServiceAccount и сразу создал заново с тем же именем. Что ответит сервер на старый токен конвейера?', 'A deployment pipeline signed in to the cluster with a token of the ServiceAccount `shop/ci`. A colleague deleted this ServiceAccount and at once created it again under the same name. What will the server answer to the pipeline’s old token?'),
    options(
      [bi('401 Unauthorized: токен выписан на прежнюю учётную запись, а у новой другой UID.', '401 Unauthorized: the token was issued for the previous account, and the new one has another UID.'), bi('В токене записан UID учётной записи, и сервер сверяет его при каждом запросе. Новый объект с тем же именем получил новый UID, поэтому старый токен ему не подходит; конвейеру нужен новый токен.', 'The token holds the account’s UID, and the server compares it on every request. The new object with the same name got a new UID, so the old token does not fit it; the pipeline needs a new token.')],
      [bi('Запрос пройдёт: имя учётной записи осталось прежним.', 'The request goes through: the account’s name is the same.'), bi('Сервер сверяет не только имя, но и UID из токена, а UID у нового объекта другой.', 'The server compares not only the name but also the UID from the token, and the new object’s UID is different.')],
      [bi('403 Forbidden: сервер узнает учётную запись по имени, но у только что созданной копии ещё нет ни одной привязки с правами.', '403 Forbidden: the server recognises the account by its name, but the freshly created copy has no binding with permissions yet.'), bi('До проверки прав запрос не дойдёт: сервер не узнает отправителя и ответит 401.', 'The request does not get to the permission check: the server does not recognise the sender and answers 401.')],
    ),
    ['deep.sa-token'],
  ),
  mcq(
    'deep.q.m07-sa-file',
    bi('Программа в поде обращается к API Kubernetes. Откуда она берёт токен?', 'A program in a pod calls the Kubernetes API. Where does it get the token?'),
    options(
      [bi('Из файла `/var/run/secrets/kubernetes.io/serviceaccount/token`, который kubelet кладёт в под через проецируемый том и обновляет до истечения срока.', 'From the file `/var/run/secrets/kubernetes.io/serviceaccount/token`, which the kubelet puts into the pod through a projected volume and renews before it expires.'), bi('Сервер при создании пода дописывает том `kube-api-access-…`, а kubelet запрашивает для пода токен и кладёт его в файл. Клиентские библиотеки Kubernetes читают этот файл сами.', 'When the pod is created, the server adds the volume `kube-api-access-…`, and the kubelet requests a token for the pod and puts it into the file. The Kubernetes client libraries read the file by themselves.')],
      [bi('Из переменной окружения `KUBE_TOKEN`, которую задаёт автор манифеста.', 'From the environment variable `KUBE_TOKEN` that the manifest’s author sets.'), bi('Такой переменной Kubernetes не задаёт. Токен приходит файлом, и автору манифеста ничего делать не нужно.', 'Kubernetes sets no such variable. The token arrives as a file, and the manifest’s author need not do anything.')],
      [bi('Из объекта Secret, который кластер создаёт для каждого ServiceAccount.', 'From a Secret the cluster creates for every ServiceAccount.'), bi('Так было до версии 1.24. Теперь кластер таких Secret не создаёт: под получает короткоживущий токен через проецируемый том.', 'That was so before version 1.24. Now the cluster creates no such Secrets: a pod gets a short-lived token through a projected volume.')],
    ),
    ['deep.sa-token', 'deep.service-account'],
  ),
];


const TLS = 'kubectl config set-cluster tls --server=https://127.0.0.1:6443 --insecure-skip-tls-verify=true';

const PAYLOAD = `{
  "aud": ["https://kubernetes.default.svc.cluster.local"],
  "exp": 1796332471,
  "iat": 1796331871,
  "iss": "https://kubernetes.default.svc.cluster.local",
  "jti": "9f1cc64c-62ec-45c9-ba60-836a3d13b98b",
  "kubernetes.io": {
    "namespace": "shop",
    "serviceaccount": { "name": "ci", "uid": "4a5906c8-7fa0-438a-ae06-a400563940d8" }
  },
  "nbf": 1796331871,
  "sub": "system:serviceaccount:shop:ci"
}`;

export const serviceAccounts: Lesson = {
  id: 'deep.service-accounts',
  block: 'deep',
  title: bi('Пропуск для программы: ServiceAccount и его токены', 'A pass for programs: ServiceAccounts and their tokens'),
  summary: bi(
    'Людей кластер не хранит, а программы хранит: ServiceAccount — объект в пространстве имён, от имени которого работают поды, контроллеры и конвейеры выкладки. API-сервер выписывает на него короткоживущие токены JWT, в которых записаны имя, UID учётной записи, аудитория и срок. Каждый под получает такой токен файлом через проецируемый том, а kubelet обновляет его до истечения срока. Удаление ServiceAccount отменяет все выписанные на него токены.',
    'The cluster does not store people, but it does store programs: a ServiceAccount is an object in a namespace that pods, controllers and deployment pipelines act as. The API server issues short-lived JWTs for it that hold the name, the account’s UID, the audience and the expiry. Every pod gets such a token as a file through a projected volume, and the kubelet renews it before it expires. Deleting the ServiceAccount cancels every token issued for it.',
  ),
  introduces: ['deep.service-account', 'deep.sa-token'],
  uses: ['deep.authn', 'deep.bearer-token', 'deep.secret', 'deep.pod-spec'],
  tier: 'core',
  minutes: 40,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.saConcept, M.saAdmin, M.saTask, M.projected]),
  sections: [
    text(
      'idea',
      'Конвейеру выкладки, контроллеру или программе в поде тоже нужно входить в кластер, а паспорта от поставщика учётных записей у них нет: сотрудник отдела кадров не заводит учётную запись на каждую сборку. Для программ в Kubernetes есть свой отдел пропусков. Учётная запись программы, [[deep.service-account|ServiceAccount]], хранится в самом кластере как обычный объект в пространстве имён. По этой записи API-сервер выписывает пропуска: [[deep.sa-token|токены]] со сроком действия, на которых стоит его собственная подпись.\n\nУ пропуска на завод есть три свойства, и токен ServiceAccount повторяет их все. На пропуске записано, кому он выдан, и проверить это может любой охранник, не звоня в отдел кадров: подпись сервера проверяется его открытым ключом. У пропуска есть срок, после которого охрана его не примет. И пропуск теряет силу, когда сотрудника увольняют, даже если срок ещё не вышел: сервер при каждом запросе сверяется, существует ли ещё учётная запись, на которую выписан токен.',
      'A deployment pipeline, a controller or a program in a pod also needs to sign in to the cluster, and they have no passport from the identity provider: HR does not create an account for every build. Kubernetes has its own pass office for programs. A program’s account, the [[deep.service-account|ServiceAccount]], is kept in the cluster itself as an ordinary object in a namespace. On the strength of this record the API server issues passes: [[deep.sa-token|tokens]] with an expiry that carry its own signature.\n\nA factory pass has three properties, and a ServiceAccount token repeats them all. The pass says whom it was issued to, and any guard can check that without calling HR: the server’s signature is checked with its public key. The pass has an expiry after which the guard will not accept it. And the pass loses force when the employee leaves, even before it expires: on every request the server checks that the account the token was issued for still exists.',
      'hook',
    ),
    text(
      'name',
      'Для API-сервера ServiceAccount `ci` из пространства имён `shop` — пользователь с длинным именем `system:serviceaccount:shop:ci`. Он состоит в группах `system:serviceaccounts` (все программы кластера) и `system:serviceaccounts:shop` (все программы пространства имён `shop`), и по этим именам ему потом выдают права. В каждом пространстве имён кластер сам создаёт ServiceAccount `default`, и под без явного указания работает от его имени.\n\nТокен выписывает запрос TokenRequest, а в kubectl — команда `kubectl create token`. Флаг `--duration` задаёт срок, по умолчанию час. Токен печатается одной строкой, и ни в каком объекте кластер его не сохраняет: потерянный токен не найти, можно только выписать новый.',
      'To the API server the ServiceAccount `ci` from the namespace `shop` is a user with the long name `system:serviceaccount:shop:ci`. It belongs to the groups `system:serviceaccounts` (all programs of the cluster) and `system:serviceaccounts:shop` (all programs of the namespace `shop`), and these are the names permissions are given to later. The cluster creates a ServiceAccount `default` in every namespace by itself, and a pod that names none runs as it.\n\nA token is issued by a TokenRequest, which in kubectl is `kubectl create token`. The `--duration` flag sets the expiry, an hour by default. The token is printed as one line, and the cluster keeps it in no object: a lost token cannot be found, only a new one issued.',
    ),
    step('sa-try', cluster({ namespaces: ['shop'], kubectl: [TLS], namespace: 'shop' }), [
      {
        id: 'create',
        prompt: bi('Попробуйте выписать токен для ServiceAccount `ci` в пространстве имён `shop`, а когда сервер откажет, создайте эту учётную запись и выпишите токен ещё раз.', 'Try to issue a token for the ServiceAccount `ci` in the namespace `shop`, and when the server refuses, create the account and issue the token again.'),
        check: { when: (f) => !!obj(f, 'ServiceAccount', 'ci', 'shop'), stdout: /^eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+\s*$/m },
        chips: 'kubectl create token ci; kubectl create serviceaccount ci; kubectl create token ci',
        concepts: ['deep.service-account', 'deep.sa-token'],
      },
      {
        id: 'login',
        prompt: bi('Заведите в kubeconfig пользователя `ci` со свежим токеном этой учётной записи и контекст `ci` на кластер `tls`. Спросите сервер через контекст `ci`, кем он вас считает, и найдите строку с UID учётной записи.', 'Add to kubeconfig the user `ci` with a fresh token of this account and the context `ci` for the cluster `tls`. Ask the server through the context `ci` who it thinks you are, and find the line with the account’s UID.'),
        check: { stdout: /Username\s+system:serviceaccount:shop:ci[\s\S]*UID\s+\S+[\s\S]*credential-id\s+\[JTI=/ },
        chips: 'kubectl config set-credentials ci --token=$(kubectl create token ci); kubectl config set-context ci --cluster=tls --user=ci --namespace=shop; kubectl --context=ci auth whoami',
        hints: { H1: bi('Запись `$(kubectl create token ci)` подставляет в команду вывод другой команды, то есть сам токен.', 'The form `$(kubectl create token ci)` puts the output of another command, the token itself, into the command.') },
        concepts: ['deep.sa-token', 'deep.bearer-token'],
      },
      {
        id: 'revoke',
        prompt: bi('Удалите ServiceAccount `ci` и убедитесь, что его токен в контексте `ci` больше не действует. Сервер помнит удачные проверки токенов около десяти секунд, поэтому повторите вопрос, если с первого раза он ещё узнаёт `ci`. В симуляторе отказ приходит сразу.', 'Delete the ServiceAccount `ci` and make sure its token in the context `ci` no longer works. The server remembers successful token checks for about ten seconds, so ask again if it still recognises `ci` the first time. In the simulator the refusal comes at once.'),
        check: { when: (f) => !obj(f, 'ServiceAccount', 'ci', 'shop'), stdout: /You must be logged in to the server \(Unauthorized\)/ },
        chips: 'kubectl delete serviceaccount ci; kubectl --context=ci auth whoami',
        concepts: ['deep.sa-token'],
      },
    ]),
    text(
      'inside',
      'Токен состоит из трёх частей, разделённых точками: заголовка, полей и подписи. Первые две части — JSON в кодировке base64url, их может прочитать кто угодно, а подделать нельзя из-за третьей части. Вот поля токена, выписанного в упражнении. В `sub` стоит имя пользователя, в `kubernetes.io` — пространство имён, имя и UID учётной записи, в `aud` — для кого токен выписан, а `exp` и `iat` указывают время истечения и выписки в секундах от 1 января 1970 года. Разница между ними здесь 600 секунд, потому что при выписке был задан флаг `--duration=10m`.',
      'A token consists of three parts separated by dots: the header, the claims and the signature. The first two parts are JSON in base64url, which anyone can read, but nobody can forge because of the third part. Here are the claims of a token issued in the exercise. `sub` holds the user name, `kubernetes.io` the account’s namespace, name and UID, `aud` whom the token was issued for, and `exp` and `iat` the times of expiry and issue in seconds since 1 January 1970. They differ by 600 seconds here because the token was issued with `--duration=10m`.',
    ),
    figure('payload', PAYLOAD),
    text(
      'pod',
      'Программе в поде токен выписывать не нужно: его приносит kubelet. Когда вы создаёте под, встроенное правило допуска ServiceAccount на API-сервере (о правилах допуска подробно расскажет урок 4) дописывает в [[deep.manifest|манифест]] имя учётной записи (`default`, если вы не указали другую) и том с именем `kube-api-access-` и случайным окончанием. Этот [[deep.ephemeral-volume|том]] проецируемый: kubelet собирает его из трёх источников и монтирует в `/var/run/secrets/kubernetes.io/serviceaccount`. Там лежит токен пода, сертификат удостоверяющего центра кластера `ca.crt`, чтобы программа могла проверить сервер, и имя пространства имён. kubelet просит токен на 3607 секунд, то есть на час и семь секунд. Это число служит условным знаком для сервера: ради старых программ, которые не умеют перечитывать файл, сервер по умолчанию ставит в такой токен срок в один год и запоминает, после какого времени предупреждать о его использовании. kubelet при этом заменяет файл примерно каждые 48 минут, поэтому программа, которая читает токен заново, всегда держит свежий. Клиентские библиотеки Kubernetes находят этот каталог сами.\n\nДо версии 1.24 кластер хранил бессрочный токен каждой учётной записи в объекте [[deep.secret|Secret]]. Такие токены не истекали и попадали в резервные копии и журналы, поэтому их больше не создают. Если программе в поде API не нужен, монтирование отключают полем `automountServiceAccountToken: false`.',
      'A program in a pod need not issue a token: the kubelet brings it. When you create a pod, the built-in ServiceAccount admission rule on the API server (lesson 4 covers admission rules in detail) adds to the [[deep.manifest|manifest]] the account’s name (`default` unless you named another) and a volume named `kube-api-access-` with a random suffix. This [[deep.volume|volume]] is projected: the kubelet assembles it from three sources and mounts it at `/var/run/secrets/kubernetes.io/serviceaccount`. It holds the pod’s token, the cluster’s certificate authority `ca.crt` so the program can verify the server, and the namespace name. The kubelet asks for a token of 3607 seconds, an hour and seven seconds. The number is a sign for the server: for the sake of old programs that cannot re-read the file, the server by default puts a lifetime of one year into such a token and remembers after which time to warn about its use. The kubelet still replaces the file about every 48 minutes, so a program that reads the token again always holds a fresh one. The Kubernetes client libraries find this directory by themselves.\n\nBefore version 1.24 the cluster kept a non-expiring token of every account in a [[deep.secret|Secret]]. Such tokens never expired and ended up in backups and logs, so they are no longer created. If a program in a pod does not need the API, mounting is turned off with `automountServiceAccountToken: false`.',
    ),
    step('pod-try', cluster({ namespaces: ['shop'], namespace: 'shop' }), [
      {
        id: 'mounted',
        prompt: bi('Проведите под `app` из образа `trainer/web:1.0` через сервер без записи и выведите его в YAML. Найдите том `kube-api-access-…` и строку с запрошенным сроком токена в секундах. Под создаваться не должен.', 'Take the pod `app` from the image `trainer/web:1.0` through the server without a write and print it as YAML. Find the volume `kube-api-access-…` and the line with the token’s requested lifetime in seconds. The pod must not be created.'),
        check: {
          when: 'k8s.pods[name=app]#=0',
          stdout: /name: kube-api-access-[a-z0-9]+\s+projected:[\s\S]*serviceAccountToken:\s+expirationSeconds: 3607/,
          fail: [{ if: 'k8s.pods[name=app]#>=1', say: bi('Под `app` записан в кластер. Удалите его командой `kubectl delete pod app` и повторите с флагом `--dry-run=server`.', 'The pod `app` has been written into the cluster. Delete it with `kubectl delete pod app` and repeat with `--dry-run=server`.') }],
        },
        chips: 'kubectl run app --image=trainer/web:1.0 --dry-run=server -o yaml',
        concepts: ['deep.sa-token'],
      },
      {
        id: 'ghost',
        prompt: bi('Попробуйте создать под `app` от имени несуществующего ServiceAccount `ghost` и прочитайте, кто отклонил запрос.', 'Try to create the pod `app` as the non-existent ServiceAccount `ghost` and read who rejected the request.'),
        check: { when: 'k8s.pods[name=app]#=0', stdout: /error looking up service account shop\/ghost: serviceaccount "ghost" not found/ },
        chips: `kubectl run app --image=trainer/web:1.0 --overrides='{"spec":{"serviceAccountName":"ghost"}}'`,
        concepts: ['deep.service-account'],
      },
    ]),
    quiz('check', 'deep.q.m07-sa-deleted', 'deep.q.m07-sa-file'),
    summary(
      'ServiceAccount — учётная запись программы, объект в пространстве имён; для сервера это пользователь `system:serviceaccount:<пространство>:<имя>`. Токены на него выписывает сам API-сервер: короткоживущие, подписанные, с именем и UID учётной записи. Под получает токен файлом через проецируемый том `kube-api-access-…`, а удаление ServiceAccount отменяет все его токены. Пока ни у alice, ни у `ci` нет прав; в следующем уроке мы их выдадим.',
      'A ServiceAccount is a program’s account, an object in a namespace; to the server it is the user `system:serviceaccount:<namespace>:<name>`. The API server itself issues its tokens: short-lived, signed, with the account’s name and UID. A pod gets a token as a file through the projected volume `kube-api-access-…`, and deleting the ServiceAccount cancels all its tokens. So far neither alice nor `ci` has any permissions; in the next lesson we give them some.',
    ),
  ],
};
