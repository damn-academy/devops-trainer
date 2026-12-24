// Concepts of module 6 «Бакеты»: COSI with its BucketClaim, BucketAccess and
// classes, the per-user bucket keys Secret, and object lock. The bucket and
// SeaweedFS themselves are C0's concepts cozy.bucket and cozy.seaweedfs.
// Checked on Cozystack 1.8.0: packages/apps/bucket (values.yaml,
// templates/bucketclaim.yaml), packages/system/bucket/templates/
// user-credentials.yaml and packages/system/bucket-rd/cozyrds/bucket.yaml.

import { bi } from '../../../../core/i18n';
import type { Concept } from '../../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string], forms?: Concept['forms']): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn: `cozystack-app-teams.${introducedIn}`,
  scan: false,
  ...(forms ? { forms } : {}),
});

export const M6_CONCEPTS: Concept[] = [
  c('cozy.cosi', 'object-storage', ['COSI', 'COSI'], [
    'COSI (Container Object Storage Interface) — стандарт Kubernetes для заказа бакетов, как CSI для томов. Чарт приложения Bucket создаёт заявку BucketClaim на сам бакет и по заявке BucketAccess на каждого пользователя; классы BucketClass и BucketAccessClass с именем пространства имён тенанта, в котором работает SeaweedFS (например, `tenant-root`), говорят, какое хранилище их выполнит. Драйвер этого хранилища создаёт бакет и ключи и записывает их в Secret.',
    'COSI (Container Object Storage Interface) is the Kubernetes standard for ordering buckets, as CSI is for volumes. The chart of the Bucket application creates a BucketClaim for the bucket itself and a BucketAccess for each user; the BucketClass and BucketAccessClass classes, named after the namespace of the tenant that runs SeaweedFS (for example, `tenant-root`), say which store fulfills them. That store’s driver creates the bucket and the keys and writes them into a Secret.',
  ], { en: ['Container Object Storage Interface'], ru: ['BucketClaim', 'BucketAccess'] }),
  c('cozy.bucket-keys', 'object-storage', ['ключи бакета', 'bucket keys'], [
    'Ключи бакета — Secret `bucket-<имя>-<пользователь>-credentials`, который HelmRelease `bucket-<имя>-system` создаёт для каждого пользователя из `spec.users` приложения Bucket, если драйвер к этому моменту уже выдал ему ключи. В нём четыре ключа: `accessKey` и `secretKey` для подписи запросов S3, `endpoint` с адресом хранилища и `bucketName` с настоящим именем бакета, которое назначил драйвер. Тенант читает этот секрет через `tenantsecrets`.',
    'Bucket keys are the `bucket-<name>-<user>-credentials` Secret that the `bucket-<name>-system` HelmRelease creates for each user in `spec.users` of the Bucket application, if the driver has issued that user’s keys by then. It has four keys: `accessKey` and `secretKey` to sign S3 requests, `endpoint` with the store’s address, and `bucketName` with the bucket’s real name assigned by the driver. The tenant reads this secret through `tenantsecrets`.',
  ], { ru: ['ключи бакета', 'ключей бакета', 'ключами бакета'], en: ['bucket credentials'] }),
  c('cozy.object-lock', 'object-storage', ['блокировка объектов', 'object lock'], [
    'Блокировка объектов (object lock) — режим бакета с версиями объектов, в котором сохранённую версию объекта нельзя удалить или изменить до конца срока хранения: новая загрузка под тем же именем создаёт новую версию, а прежняя остаётся. Бакет с `locking: true` создаётся из класса `<хранилище>-lock` со сроком по умолчанию 365 дней в режиме COMPLIANCE, когда удалить сохранённую версию раньше срока не может никто. Режим задают только при создании бакета.',
    'Object lock is a bucket mode with object versioning in which a stored version of an object cannot be deleted or changed until its retention period ends: a new upload under the same name creates a new version, and the earlier one stays. A bucket with `locking: true` is created from the `<store>-lock` class with a default retention of 365 days in COMPLIANCE mode, in which no one can delete a stored version before its retention period ends. The mode is set only when the bucket is created.',
  ], { ru: ['блокировкой объектов', 'блокировки объектов'], en: ['Object Lock'] }),
];
