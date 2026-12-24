// Lab c1.bucket-exports «Бакет для выгрузок» (module 6, lesson
// cozystack-app-teams.lab-bucket). Facts: golden 06-bucket.txt (a bucket in a
// tenant without SeaweedFS: Ready=True, WorkloadsReady=False
// BucketClaimNotReady, event FailedCreateBucket `bucketclasses… "tenant-root"
// not found`), packages/apps/bucket and packages/system/bucket of v1.8.0
// (BucketClaim class from the namespace's seaweedfs label, per-user
// BucketAccess with the class <store> or <store>-readonly, the Secret
// bucket-<name>-<user>-credentials rendered by the release bucket-<name>-system
// only when the COSI Secret exists at render time), tenant roles (no
// objectstorage.k8s.io rights; the Tenant academy lives in tenant-root, so
// its spec.seaweedfs is changed by a super-admin of the parent tenant: the
// admin role has no rights on tenants). The bucket chart takes the claim's
// class from cozystack-values on every render and Flux upgrades the release
// when those values change, so after the store is turned on the claim may be
// moved to tenant-academy without a new order; whether COSI then provisions
// a claim that had already failed needs a live run, so the lab asks to order
// again only if WorkloadsReady stays False, and the goal does not demand a
// delete (review round 23.12.2026, ФАК-1/15).

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { NS, ACADEMY, app, connections, isTrue, ran, typedOk, BROKERS_QUOTA, ensureQuotaAtLeast } from './apps-common';
import { typedEvents } from '../../labs/cmd';

const BUCKET_BLANK = bi(`apiVersion: apps.cozystack.io/v1alpha1
kind: Bucket
metadata:
  name: exports
  namespace: tenant-academy
spec:
  users:
    uploader: {}        # пользователь, который загружает выгрузки
    auditor:
      readonly: ""      # впишите: true, этот пользователь только читает
`, `apiVersion: apps.cozystack.io/v1alpha1
kind: Bucket
metadata:
  name: exports
  namespace: tenant-academy
spec:
  users:
    uploader: {}        # the user who uploads exports
    auditor:
      readonly: ""      # fill in: true, this user only reads
`);

const EXPORT = 'orders-2026-12-14.csv';
const EXPORT_CSV = 'id,item,total\n1040,notebook,12.50\n1041,pen,1.20\n1042,stapler,7.90\n';

type Users = Record<string, { readonly?: unknown } | null>;
const usersOk = (c: CozyFacts) => {
  const u = (app(c, 'Bucket', 'exports')?.spec.users ?? {}) as Users;
  return !!u.uploader && !u.uploader?.readonly && String(u.auditor?.readonly) === 'true';
};
const academy = (c: CozyFacts) => app(c, 'Tenant', 'academy', 'tenant-root');
const store = (c: CozyFacts) => c.releases.find((r) => r.ns === NS && r.name === 'seaweedfs');

/**
 * Whether a store already served academy when the lab started: the labs of
 * module 7 turn on the root tenant's SeaweedFS, and then the bucket is created
 * at once, with no refusal for parts 1 and 2 to find (review round
 * 24.12.2026, ПРА-8/2). The setup says so and offers a clean platform; on
 * this platform the first two goals tick by the bucket that became ready.
 */
let storeAtStart = false;
const STORE_NOTICE = bi(
  'На этой платформе хранилище уже работает: корневому тенанту его включила лабораторная модуля 7 о резервных копиях. Поэтому бакет `exports` создастся сразу, и отказа, который ищут первые две части, не будет. Чтобы увидеть этот отказ, начните с чистой платформы кнопкой «Начать с чистой платформы». Если продолжаете эту платформу, первые две цели засчитаются, когда вы увидите готовый бакет и прочитаете его условия, а остальные части проходятся как обычно.',
  'A store already works on this platform: the backup lab of module 7 turned it on for the root tenant. So the `exports` bucket is created at once, and the refusal the first two parts look for will not happen. To see that refusal, start over with “Start from a clean platform”. If you go on with this platform, the first two goals tick once you see the bucket ready and read its conditions, and the other parts go as usual.',
);

export const bucketExports: CozyLab = {
  id: 'c1.bucket-exports',
  title: bi('Бакет для выгрузок', 'A bucket for exports'),
  intro: bi(
    'Партнёры ждут ночные выгрузки заказов. Вы закажете бакет `exports` в тенанте, где хранилище ещё не включено, найдёте причину, по которой бакет не создаётся, включите тенанту хранилище от имени администратора платформы, добьётесь, чтобы бакет создался в новом хранилище, загрузите файл выгрузки и проверите, что только читающий пользователь загрузить файл не может.',
    'Partners are waiting for the nightly order exports. You will order the `exports` bucket in a tenant where the store is not turned on yet, find the reason the bucket is not created, turn on the store for the tenant as the platform administrator, get the bucket created in the new store, upload an export file and check that the read-only user cannot upload.',
  ),
  identity: 'academy-admin',
  panel: 'terminal',
  prepare: [...ACADEMY],
  // From module 5 on, the quota the platform team raised before the module (apps-common.ts BROKERS_QUOTA).
  async setup(s) {
    await ensureQuotaAtLeast(s, BROKERS_QUOTA);
    const r = await s.kubectl(['get', 'bucketclasses.objectstorage.k8s.io', '-o', 'jsonpath={.items[*].metadata.name}']);
    const classes = r.code === 0 ? r.stdout.split(/\s+/) : [];
    storeAtStart = classes.includes('tenant-root') || classes.includes('tenant-academy');
    if (storeAtStart && !s.reached.includes('cause')) s.notice(STORE_NOTICE);
  },
  files: { 'bucket-exports.yaml': BUCKET_BLANK, [EXPORT]: EXPORT_CSV },
  sample: {
    command: "kubectl get buckets.apps.cozystack.io -n tenant-academy exports -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}{\"\\n\"}{end}'",
    output: 'Ready=True InstallSucceeded\nReleased=True InstallSucceeded\nWorkloadsReady=False BucketClaimNotReady',
  },
  parts: [
    {
      id: 'order',
      title: bi('Первый заказ', 'The first order'),
      minutes: '0–8',
      body: [
        bi(
          'Вы работаете как `erin@example.org`, администратор тенанта academy. В заготовке `bucket-exports.yaml` два пользователя бакета: `uploader` будет загружать выгрузки, а `auditor` должен только читать. Откройте её командой `nano bucket-exports.yaml`, впишите у `auditor` значение `readonly: true` и отправьте заказ командой `kubectl apply -f bucket-exports.yaml`.',
          'You work as `erin@example.org`, the administrator of the academy tenant. The draft `bucket-exports.yaml` has two bucket users: `uploader` will upload the exports, and `auditor` must only read. Open it with `nano bucket-exports.yaml`, set `readonly: true` for `auditor`, and send the order with `kubectl apply -f bucket-exports.yaml`.',
        ),
        bi(
          'Посмотрите на бакет командой `kubectl get buckets.apps.cozystack.io -n tenant-academy exports`. Через несколько секунд READY станет True, а WORKLOADS останется False. Эти столбцы говорят о разном: READY значит, что Flux установил чарт бакета, а WORKLOADS — что сам бакет создан в хранилище и работает.',
          'Look at the bucket with `kubectl get buckets.apps.cozystack.io -n tenant-academy exports`. In a few seconds READY becomes True, while WORKLOADS stays False. The two columns speak about different things: READY means that Flux installed the bucket’s chart, and WORKLOADS that the bucket itself is created in the store and works.',
        ),
      ],
      goals: [
        {
          id: 'ordered',
          text: bi('Бакет exports заказан: uploader пишет, auditor только читает', 'The `exports` bucket is ordered: `uploader` writes, `auditor` only reads'),
          hint: bi('Впишите `readonly: true` у `auditor` в `bucket-exports.yaml` и наберите `kubectl apply -f bucket-exports.yaml`.', 'Set `readonly: true` for `auditor` in `bucket-exports.yaml` and type `kubectl apply -f bucket-exports.yaml`.'),
          check: (f) => usersOk(f.c),
        },
        {
          id: 'not-ready-seen',
          text: bi('Бакет найден в списке с READY True и WORKLOADS False', 'You saw the bucket with READY True and WORKLOADS False'),
          hint: bi('Наберите `kubectl get buckets.apps.cozystack.io -n tenant-academy exports`.', 'Type `kubectl get buckets.apps.cozystack.io -n tenant-academy exports`.'),
          check: (f) => f.c.typed.some((t) => ran(t) && /\bget\s+buckets?(\.apps\.cozystack\.io)?\b/.test(t.line) && (/^exports\s+True\s+False\s/m.test(t.out) || (storeAtStart && /^exports\s+True\s+True\s/m.test(t.out)))),
        },
      ],
    },
    {
      id: 'cause',
      title: bi('Что видит тенант', 'What the tenant sees'),
      minutes: '8–14',
      body: [
        bi(
          'Выведите условия бакета так же, как в модуле 2 выводили условия базы: `kubectl get buckets.apps.cozystack.io -n tenant-academy exports -o jsonpath=\'{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}\'`. Условие WorkloadsReady с причиной BucketClaimNotReady скажет, что заявка на бакет BucketClaim не исполнена, и назовёт класс хранилища, которого она ждёт.',
          'Print the bucket’s conditions the way you printed the conditions of a database in module 2: `kubectl get buckets.apps.cozystack.io -n tenant-academy exports -o jsonpath=\'{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}\'`. The WorkloadsReady condition with the reason BucketClaimNotReady says that the bucket claim, a BucketClaim, is not fulfilled, and names the store class it waits for.',
        ),
        bi(
          'Саму заявку тенанту читать нельзя: команда `kubectl get bucketclaims.objectstorage.k8s.io -n tenant-academy` получит отказ Forbidden. Зато события пространства имён видны на любом уровне доступа: `kubectl get events -n tenant-academy`. Найдите событие FailedCreateBucket от `cosi-controller-manager`: оно говорит, что класса `tenant-root` на платформе нет. Метка пространства имён отправляет academy к хранилищу корневого тенанта, а в корневом тенанте хранилище тоже не включено.',
          'The tenant may not read the claim itself: `kubectl get bucketclaims.objectstorage.k8s.io -n tenant-academy` gets a Forbidden error. The namespace events, however, are visible at every access level: `kubectl get events -n tenant-academy`. Find the event FailedCreateBucket from `cosi-controller-manager`: it says that the platform has no `tenant-root` class. The namespace label sends academy to the root tenant’s store, and the root tenant has no store turned on either.',
        ),
      ],
      goals: [
        {
          id: 'cause',
          text: bi('Найдены условие BucketClaimNotReady и событие FailedCreateBucket', 'You found the condition BucketClaimNotReady and the event FailedCreateBucket'),
          hint: bi('Выведите условия бакета командой с `-o jsonpath` из текста шага, затем наберите `kubectl get events -n tenant-academy`.', 'Print the bucket’s conditions with the `-o jsonpath` command of the step’s text, then type `kubectl get events -n tenant-academy`.'),
          check: (f) => (!!typedOk(f.c, /\bbuckets?(\.apps\.cozystack\.io)?\b/, ['BucketClaimNotReady']) && typedEvents(f.c, ['FailedCreateBucket', '"tenant-root" not found']).length > 0)
            || (storeAtStart && f.done.has('not-ready-seen') && !!typedOk(f.c, /\bbuckets?(\.apps\.cozystack\.io)?\b/, ['WorkloadsReady'])),
        },
      ],
    },
    {
      id: 'store',
      title: bi('Хранилище для тенанта', 'A store for the tenant'),
      minutes: '14–20',
      body: [
        bi(
          'Объект Tenant тенанта academy лежит в пространстве имён `tenant-root`, поэтому включить ему хранилище может только пользователь с уровнем доступа `super-admin` в корневом тенанте. На платформе «Веллума» такой доступ есть у администратора платформы `admin` и у суперадминистратора корневого тенанта `carol@example.org`. Выберите одного из них в строке «Работать как» над терминалом и включите тенанту academy собственный SeaweedFS: `kubectl patch tenants.apps.cozystack.io academy -n tenant-root --type=merge -p \'{"spec":{"seaweedfs":true}}\'`.',
          'The Tenant object of the academy tenant lives in the `tenant-root` namespace, so only a user with the `super-admin` access level in the root tenant can turn on a store for it. On Vellum’s platform that access belongs to the platform administrator `admin` and to the root tenant’s super-admin `carol@example.org`. Choose one of them in the “Act as” bar above the terminal and turn on a SeaweedFS of academy’s own: `kubectl patch tenants.apps.cozystack.io academy -n tenant-root --type=merge -p \'{"spec":{"seaweedfs":true}}\'`.',
        ),
        bi(
          'Платформа развернёт SeaweedFS в пространстве имён `tenant-academy`, создаст классы `tenant-academy` и `tenant-academy-readonly` и поменяет метку пространства имён. Дождитесь, пока команда `kubectl get hr -n tenant-academy seaweedfs` покажет READY True, и снова выберите в той же строке erin. Объекты HelmRelease читает только администратор платформы, а `carol@example.org` получит на эту команду отказ Forbidden, поэтому, если вы включали хранилище от её имени, для наблюдения выберите `admin`.',
          'The platform deploys SeaweedFS in the `tenant-academy` namespace, creates the classes `tenant-academy` and `tenant-academy-readonly` and changes the namespace label. Wait until `kubectl get hr -n tenant-academy seaweedfs` shows READY True, and choose erin in the same bar again. Only the platform administrator reads HelmRelease objects, and `carol@example.org` gets Forbidden for this command, so if you turned the store on as her, choose `admin` to watch it.',
        ),
      ],
      goals: [
        {
          id: 'seaweedfs',
          text: bi('У тенанта academy включён свой SeaweedFS, и он готов', 'The academy tenant has its own SeaweedFS turned on, and it is ready'),
          hint: bi('Выберите роль администратора платформы и наберите команду `kubectl patch` из текста шага.', 'Choose the platform administrator’s role and type the `kubectl patch` command of the step’s text.'),
          check: (f) => String(academy(f.c)?.spec.seaweedfs) === 'true' && store(f.c)?.ready?.status === 'True',
        },
      ],
    },
    {
      id: 'reorder',
      title: bi('Бакет в новом хранилище и ключи', 'The bucket in the new store and the keys'),
      minutes: '20–28',
      body: [
        bi(
          'От имени erin снова посмотрите на бакет командой `kubectl get buckets.apps.cozystack.io -n tenant-academy exports` и на события пространства имён. Чарт бакета берёт имя класса из значений тенанта, поэтому после включения хранилища Flux обновит релиз `bucket-exports`, и чарт перепишет класс в заявке на `tenant-academy`. Если через пару минут WORKLOADS стал True, заявка выполнена в новом хранилище. Если он так и остался False, а предупреждения FailedCreateBucket продолжают появляться, удалите бакет командой `kubectl delete buckets.apps.cozystack.io -n tenant-academy exports` и закажите его заново командой `kubectl apply -f bucket-exports.yaml`. Файлов в бакете не было, потому что он так и не был создан, поэтому удалять его безопасно. В обоих случаях дождитесь, пока READY и WORKLOADS станут True.',
          'As erin, look at the bucket again with `kubectl get buckets.apps.cozystack.io -n tenant-academy exports` and at the namespace events. The bucket chart takes the class name from the tenant’s values, so once the store is on, Flux upgrades the release `bucket-exports`, and the chart rewrites the class in the claim to `tenant-academy`. If WORKLOADS turns True within a couple of minutes, the claim is fulfilled in the new store. If it stays False and FailedCreateBucket warnings keep appearing, delete the bucket with `kubectl delete buckets.apps.cozystack.io -n tenant-academy exports` and order it again with `kubectl apply -f bucket-exports.yaml`. The bucket held no files, since it was never created, so the team loses nothing. Either way, wait until READY and WORKLOADS are True.',
        ),
        bi(
          'Прочитайте ключи `uploader` через `tenantsecrets`: `kubectl get tenantsecret -n tenant-academy bucket-exports-uploader-credentials -o yaml`. Значения в разделе `data` закодированы в base64; cozystack-api 1.8.0 повторяет их в том же виде в разделе `stringData`, но читать стоит `data`, как и у обычного Secret. Каждое из полей `accessKey`, `secretKey`, `endpoint` и `bucketName` можно раскодировать командой с `-o jsonpath=\'{.data.accessKey}\' | base64 -d`. Если секрета нет и через минуту после того, как бакет стал готов, релиз `bucket-exports-system` установился раньше, чем драйвер выдал ключи. Тогда, как советовал прошлый урок, измените заказ так, чтобы значения релиза поменялись, например добавьте в `users` ещё одного пользователя и снова примените файл. Секрета самого нового пользователя после этого может не оказаться по той же причине: релиз установился раньше, чем драйвер выдал ему ключи, и секрет появится только при следующем изменении заказа. Другой путь есть у платформенной команды: администратор платформы ставит релизу `bucket-exports-system` аннотации `reconcile.fluxcd.io/requestedAt` и `reconcile.fluxcd.io/forceAt` с одним и тем же значением, и Flux устанавливает его заново.',
          'Read the keys of `uploader` through `tenantsecrets`: `kubectl get tenantsecret -n tenant-academy bucket-exports-uploader-credentials -o yaml`. The values in the `data` section are base64-encoded; cozystack-api 1.8.0 repeats them in the same form in the `stringData` section, but `data` is the one to read, as with an ordinary Secret. Each of the fields `accessKey`, `secretKey`, `endpoint` and `bucketName` can be decoded with `-o jsonpath=\'{.data.accessKey}\' | base64 -d`. If the secret is still missing a minute after the bucket became ready, the release `bucket-exports-system` was installed before the driver issued the keys. Then, as the previous lesson advised, change the order so that the release’s values change, for example add one more user to `users`, and apply the file again. The newly added user itself may then have no secret for the same reason: the release was installed before the driver issued its keys, and its secret appears only at the next change of the order. The platform team has another way: the platform administrator gives the release `bucket-exports-system` the annotations `reconcile.fluxcd.io/requestedAt` and `reconcile.fluxcd.io/forceAt` with the same value, and Flux installs it again.',
        ),
      ],
      goals: [
        {
          id: 'reordered',
          text: bi('Бакет exports создан в хранилище academy и готов', 'The `exports` bucket is created in academy’s store and is ready'),
          hint: bi('Наберите `kubectl get buckets.apps.cozystack.io -n tenant-academy exports`. Если WORKLOADS через пару минут так и остался False, наберите `kubectl delete buckets.apps.cozystack.io -n tenant-academy exports`, затем `kubectl apply -f bucket-exports.yaml`, и дождитесь True в столбцах READY и WORKLOADS.', 'Type `kubectl get buckets.apps.cozystack.io -n tenant-academy exports`. If WORKLOADS is still False after a couple of minutes, type `kubectl delete buckets.apps.cozystack.io -n tenant-academy exports`, then `kubectl apply -f bucket-exports.yaml`, and wait for True under READY and WORKLOADS.'),
          // No delete is demanded: the claim may move to the new class with the release upgrade (ФАК-1/15).
          check: (f) => {
            const a = app(f.c, 'Bucket', 'exports');
            return f.done.has('seaweedfs') && usersOk(f.c) && isTrue(a) && isTrue(a, 'workloadsReady');
          },
        },
        {
          id: 'keys',
          text: bi('Ключи uploader прочитаны через tenantsecrets', 'You read the keys of `uploader` through `tenantsecrets`'),
          hint: bi('Наберите `kubectl get tenantsecret -n tenant-academy bucket-exports-uploader-credentials -o yaml`. Если команда отвечает NotFound и через минуту после того, как бакет стал готов, релиз бакета установился раньше, чем драйвер выдал ключи: добавьте в `users` файла `bucket-exports.yaml` ещё одного пользователя, примените файл и повторите команду.', 'Type `kubectl get tenantsecret -n tenant-academy bucket-exports-uploader-credentials -o yaml`. If it still answers NotFound a minute after the bucket became ready, the bucket’s release was installed before the driver issued the keys: add one more user to `users` in `bucket-exports.yaml`, apply the file and repeat the command.'),
          check: (f) => !!typedOk(f.c, /\bget\s+tenantsecrets?(\.core\.cozystack\.io)?\b.*bucket-exports-uploader-credentials/),
        },
      ],
    },
    {
      id: 'upload',
      title: bi('Загрузка выгрузки', 'Uploading the export'),
      minutes: '28–32',
      body: [
        bi(
          'Передайте ключи клиенту через переменные окружения: `export AWS_ACCESS_KEY_ID=<accessKey>` и `export AWS_SECRET_ACCESS_KEY=<secretKey>`, подставив раскодированные значения. Загрузите файл командой `aws s3 cp orders-2026-12-14.csv s3://<bucketName>/ --endpoint-url https://<endpoint>`. Имя бакета берите из поля `bucketName`: драйвер назначил бакету своё имя, и с именем `exports` хранилище ответит отказом, потому что ключам `uploader` такой бакет не принадлежит.',
          'Hand the keys to the client through environment variables: `export AWS_ACCESS_KEY_ID=<accessKey>` and `export AWS_SECRET_ACCESS_KEY=<secretKey>`, with the decoded values filled in. Upload the file: `aws s3 cp orders-2026-12-14.csv s3://<bucketName>/ --endpoint-url https://<endpoint>`. Take the bucket’s name from the `bucketName` field: the driver gave the bucket a name of its own, and with the name `exports` the store responds with a rejection, because no such bucket belongs to the keys of `uploader`.',
        ),
        bi(
          'Выведите содержимое бакета командой `aws s3 ls s3://<bucketName>/ --endpoint-url https://<endpoint>`. В списке будет файл выгрузки с его размером.',
          'List the bucket: `aws s3 ls s3://<bucketName>/ --endpoint-url https://<endpoint>`. The list shows the export file with its size.',
        ),
      ],
      goals: [
        {
          id: 'uploaded',
          text: bi('Файл выгрузки загружен в бакет с ключами uploader', 'The export file is uploaded to the bucket with the keys of `uploader`'),
          hint: bi('Задайте `AWS_ACCESS_KEY_ID` и `AWS_SECRET_ACCESS_KEY` командой `export`, затем наберите `aws s3 cp` с `--endpoint-url`, как в тексте шага.', 'Set `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` with `export`, then type `aws s3 cp` with `--endpoint-url`, as in the step’s text.'),
          check: (f) => Object.values(f.c.clients?.buckets ?? {}).some((objs) => objs.some((o) => o.key === EXPORT)) && connections(f.c).some((x) => x.app === 'exports' && x.user === 'uploader' && x.result === 'ok'),
        },
        {
          id: 'listed',
          text: bi('Список бакета показал файл выгрузки', 'The bucket listing shows the export file'),
          hint: bi('Наберите `aws s3 ls` с адресом бакета и `--endpoint-url`.', 'Type `aws s3 ls` with the bucket’s address and `--endpoint-url`.'),
          check: (f) => !!typedOk(f.c, /^aws\b.*\bs3\s+ls\b/, [EXPORT]),
        },
      ],
    },
    {
      id: 'readonly',
      title: bi('Аудитор только читает', 'The auditor only reads'),
      minutes: '32–35',
      body: [
        bi(
          'Сами, без подсказки команды, проверьте, что аудитор может только читать: возьмите его ключи и попробуйте загрузить в бакет любой файл.',
          'On your own, with no command given, check that the auditor can only read: take its keys and try to upload any file to the bucket.',
        ),
      ],
      goals: [
        {
          id: 'readonly-refused',
          text: bi('Загрузка с ключами auditor получила AccessDenied', 'An upload with the keys of `auditor` got AccessDenied'),
          hint: bi('Ключи аудитора лежат в секрете с его именем рядом с секретом `uploader`. Замените ими обе переменные окружения и повторите загрузку тем же клиентом в тот же бакет с настоящим именем из ключей. Отказ при загрузке в бакет, для которого ключи не выданы, не показывает, что аудитор только читает, и не засчитывается.', 'The auditor’s keys are in the secret with its name next to the secret of `uploader`. Put them into both environment variables and repeat the upload with the same client into the same bucket, by the real name from the keys. A rejection for a bucket the keys were not issued for does not show that the auditor only reads, and it does not count.'),
          check: (f) => connections(f.c).some((x) => x.ns === NS && x.app === 'exports' && x.user === 'auditor' && /AccessDenied.*PutObject/.test(String(x.result)) && !/\[bucket /.test(String(x.result))),
        },
      ],
    },
  ],
};
