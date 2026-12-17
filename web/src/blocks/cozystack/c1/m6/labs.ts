// Module 6, the lab lesson «Бакет для выгрузок» (lab c1.bucket-exports), after
// the lesson bucket-not-created that teaches its main step (review-01, item 4): the
// bucket ordered in a tenant without SeaweedFS and the cause found in the
// application's conditions and the namespace events; the platform administrator
// turns on seaweedfs for academy; the bucket ordered again becomes Ready and
// WorkloadsReady; the keys read through tenantsecrets, an object uploaded and
// listed with `aws s3`, and the read-only user refused on upload. Drafted in
// ../labs/bucket-exports.draft.md, code in phase 2. Facts: golden
// 06-bucket.txt, packages/apps/bucket, packages/system/bucket.

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, lab, S, src, text } from '../m4/shared';

export const labBucket: Lesson = {
  id: 'cozystack-app-teams.lab-bucket',
  block: BLOCK,
  title: bi('Лабораторная работа «Бакет для выгрузок»', 'Lab: a bucket for exports'),
  summary: bi(
    'От имени администратора тенанта academy вы заказываете бакет `exports` в тенанте без хранилища и находите причину, по которой он не создаётся. Администратор платформы включает тенанту SeaweedFS, вы заказываете бакет заново, берёте ключи через `tenantsecrets`, загружаете файл выгрузки и выводите список, а пользователь с правом только на чтение получает отказ при загрузке.',
    'As the administrator of tenant academy you order the bucket `exports` in a tenant without a store and find the reason it is not created. The platform administrator turns on SeaweedFS for the tenant, you order the bucket again, take the keys through `tenantsecrets`, upload an export file and list the bucket, and the read-only user is refused on upload.',
  ),
  introduces: [],
  uses: ['cozy.bucket', 'cozy.cosi', 'cozy.bucket-keys', 'cozy.seaweedfs', 'cozy.inherited-service', 'cozy.app-conditions', 'cozy.access-level'],
  tier: 'core',
  minutes: 35,
  verifiedVersion: VERIFIED,
  sources: src([S.bucket, S.bucketChart, S.bucketSystemChart, S.awsS3]),
  sections: [
    text(
      'why',
      'Партнёры «Веллума» ждут ночные выгрузки заказов, и команде нужен бакет, в который задание выгрузки пишет файлы, а партнёр с отдельными ключами их только читает. На платформе «Веллума» хранилище в тенанте academy пока не включено, и команда об этом не знает. В этой лабораторной вы пройдёте путь, который проходит любая команда при первом заказе бакета: увидите, что бакет не создаётся, найдёте причину по тому, что видно тенанту, получите хранилище от платформенной команды и проверите права двух пользователей на деле.',
      'Vellum’s partners are waiting for the nightly order exports, and the team needs a bucket into which the export job writes files while a partner with separate keys only reads them. On Vellum’s platform the store is not yet turned on in tenant academy, and the team does not know it. In this lab you will go the way any team goes on its first bucket order: see that the bucket is not created, find the cause from what the tenant can see, get a store from the platform team and test the rights of two users in practice.',
      'hook',
    ),
    text(
      'what',
      'Лабораторная начинается от имени `erin@example.org`, администратора тенанта academy. В заготовке заказа бакета `exports` вы впишете двух пользователей: `uploader`, который пишет, и `auditor`, который только читает, и отправите заказ. Когда консоль покажет бакет готовым, вы прочитаете его условия и события пространства имён и найдёте, какого хранилища бакет ждёт. Объект Tenant тенанта academy лежит в пространстве имён `tenant-root`, и менять его может только тот, у кого есть права `super-admin` в родительском тенанте, здесь — администратор платформы, поэтому затем вы переключитесь на эту роль в строке над консолью, включите тенанту academy `seaweedfs: true` и вернётесь к роли erin. Заявка первого бакета по-прежнему ждёт класса `tenant-root`, поэтому этот бакет вы удалите и закажете заново, дождётесь Ready и WorkloadsReady и прочитаете ключи `uploader` из секрета `bucket-exports-uploader-credentials` через `tenantsecrets`; если этого секрета ещё нет, вы измените заказ бакета, как советовал прошлый урок. Клиентом `aws s3` вы загрузите файл выгрузки и выведете список бакета. В последней части вы без подсказки попробуете загрузить файл с ключами `auditor` и прочитаете отказ. Шаги и цели ждут вас в панели лабораторной слева.',
      'The lab starts as `erin@example.org`, the administrator of tenant academy. In the draft order of the bucket `exports` you will fill in two users: `uploader`, who writes, and `auditor`, who only reads, and send the order. When the console shows the bucket ready, you will read its conditions and the namespace events and find which store the bucket is waiting for. The Tenant object of tenant academy lives in the namespace `tenant-root`, and only someone with `super-admin` rights in the parent tenant may change it, here the platform administrator, so you will then switch to that role in the bar above the console, turn on `seaweedfs: true` for tenant academy and go back to erin’s role. The first bucket’s claim still waits for the class `tenant-root`, so you will delete this bucket and order it again, wait for Ready and WorkloadsReady, and read the keys of `uploader` from the secret `bucket-exports-uploader-credentials` through `tenantsecrets`; if this secret is not there yet, you will change the bucket order, as the previous lesson advised. With the `aws s3` client you will upload an export file and list the bucket. In the last part you will try, with no hint, to upload a file with the keys of `auditor` and read the refusal. The steps and the goals wait for you in the lab panel on the left.',
    ),
    lab('c1.bucket-exports'),
    ...after(
      text(
        'saw',
        'Первый заказ прошёл тот же путь, что и бакет `artifacts` в эталоне: чарт установился, консоль показала Ready, а WorkloadsReady остался False, потому что заявка BucketClaim ждала класса хранилища, которого на платформе не было. Саму заявку вы не видели, но событие FailedCreateBucket в пространстве имён тенанта назвало недостающий класс. Когда администратор платформы включил academy своё хранилище, метка пространства имён стала указывать на `tenant-academy`, и бакет, заказанный заново, получил класс этого хранилища.',
        'The first order took the same path as the bucket `artifacts` in the reference: the chart installed, the console showed Ready, and WorkloadsReady stayed False, because the BucketClaim waited for a store class the platform did not have. You did not see the claim itself, but the FailedCreateBucket event in the tenant’s namespace named the missing class. When the platform administrator turned on a store of academy’s own, the namespace label started pointing to `tenant-academy`, and the bucket ordered again got this store’s class.',
        'review',
      ),
      text(
        'saw-keys',
        'В секрете ключей вы нашли не только `accessKey` и `secretKey`, но и `bucketName` с настоящим именем бакета, которое назначил драйвер, поэтому в команде `aws s3` стояло это имя, а не `exports`. Ключи `auditor` выданы по классу доступа `-readonly`, и хранилище отказало в загрузке с ошибкой AccessDenied, хотя список бакета с теми же ключами выводится. Первый бакет пришлось заказать заново по причине, которую разбирал прошлый урок: имя класса записано в заявке при установке бакета, а хранилище получил сам academy, и класс `tenant-root` так и не появился.',
        'In the keys secret you found not only `accessKey` and `secretKey` but also `bucketName` with the bucket’s real name assigned by the driver, so the `aws s3` command used that name and not `exports`. The keys of `auditor` were issued with the `-readonly` access class, and the store refused the upload with an AccessDenied error, although listing the bucket with the same keys works. The first bucket had to be ordered again for the reason the previous lesson covered: the class name is written into the claim when the bucket is installed, academy itself got the store, and the class `tenant-root` never appeared.',
        'review',
      ),
    ),
  ],
};
