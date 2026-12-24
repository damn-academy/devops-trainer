// Concepts of module 4 «Как заказать базу данных из каталога»: the application, its
// conditions, the WorkloadMonitor, the CloudNativePG operator, the three doors
// to one API and the order of diagnosis. Checked on Cozystack 1.8.0
// (cozystack/goldens/1.8.0, transcripts 03, 06, 08 and 10).

import { bi } from '../../../../core/i18n';
import type { Concept } from '../../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string], forms?: Concept['forms']): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn: `cozystack-fundamentals.${introducedIn}`,
  scan: false,
  ...(forms ? { forms } : {}),
});

export const M4_CONCEPTS: Concept[] = [
  c('cozy.application', 'order-path', ['приложение Cozystack', 'Cozystack application'], [
    'Приложение Cozystack — всё, что тенант заказывает в каталоге: база данных, виртуальная машина, кластер Kubernetes, сам тенант. Это объект API `apps.cozystack.io` вида `Postgres`, `VMInstance`, `Tenant` и других; `cozystack-api` хранит его как HelmRelease с именем `<префикс>-<имя>`, например `postgres-orders`, где префикс задаёт ApplicationDefinition, а поля `spec` становятся значениями чарта.',
    'A Cozystack application is anything a tenant orders in the catalog: a database, a virtual machine, a Kubernetes cluster, the tenant itself. It is an object of the `apps.cozystack.io` API of a kind such as `Postgres`, `VMInstance` or `Tenant`; `cozystack-api` keeps it as a HelmRelease named `<prefix>-<name>`, for example `postgres-orders`, where the ApplicationDefinition sets the prefix, and the `spec` fields become the chart’s values.',
  ], { ru: ['приложения Cozystack', 'приложением Cozystack', 'приложений Cozystack'], en: ['Cozystack applications'] }),
  c('cozy.app-conditions', 'order-path', ['условия приложения', 'application conditions'], [
    'Условия приложения — три поля статуса, по которым видно, как идёт заказ. `Ready` и `Released` повторяют условие HelmRelease: установлен ли чарт и чем кончилась последняя установка или обновление. `WorkloadsReady` берётся у WorkloadMonitor и говорит, работают ли поды и другие рабочие нагрузки приложения; оно может быть False при `Ready=True`.',
    'Application conditions are three status fields that show how an order is going. `Ready` and `Released` repeat the HelmRelease condition: whether the chart is installed and how the last install or upgrade ended. `WorkloadsReady` comes from the WorkloadMonitor and says whether the application’s pods and other workloads are running; it can be False while `Ready=True`.',
  ], { ru: ['условий приложения', 'условиях приложения', 'условиями приложения'], en: ['application condition'] }),
  c('cozy.cloudnative-pg', 'order-path', ['CloudNativePG', 'CloudNativePG'], [
    'CloudNativePG — оператор PostgreSQL для Kubernetes, на котором построено приложение Postgres в Cozystack. По объекту Cluster группы `postgresql.cnpg.io` он создаёт экземпляры, их тома и Service `-rw`, `-ro` и `-r`, назначает основной экземпляр, а когда тот пропадает, делает основным экземпляром одну из реплик; его admission webhook проверяет каждый Cluster.',
    'CloudNativePG is the PostgreSQL operator for Kubernetes on which Cozystack’s Postgres application is built. From a Cluster object of the `postgresql.cnpg.io` group it creates the instances, their volumes and the Services `-rw`, `-ro` and `-r`, picks the primary and fails over to a replica when the primary is lost; its admission webhook checks every Cluster.',
  ], { en: ['CNPG'] }),
  c('cozy.three-doors', 'order-path', ['три двери к API', 'three doors to the API'], [
    'Три двери к API — консоль Cozystack, kubectl и Terraform. Все три отправляют один и тот же объект в API `apps.cozystack.io`, поэтому приложение, заказанное в консоли, видно в kubectl и наоборот. По объекту в API нельзя узнать, через какую дверь его подали: `cozystack-api` хранит заказ как HelmRelease и не запоминает, откуда он пришёл.',
    'The three doors to the API are the Cozystack console, kubectl and Terraform. All three send the same object to the `apps.cozystack.io` API, so an application ordered in the console shows in kubectl and the other way round. The object in the API does not tell which door it came through: `cozystack-api` keeps the order as a HelmRelease and does not remember where it came from.',
  ], { ru: ['трёх дверей', 'три двери'], en: ['three doors'] }),
  c('cozy.workload-monitor', 'app-status', ['WorkloadMonitor', 'WorkloadMonitor'], [
    'WorkloadMonitor — объект, который чарт приложения обычно создаёт рядом с ним, чтобы считать его рабочие нагрузки: поды, тома, заявки на хранилище. Он сравнивает число работающих нагрузок с минимально нужным и пишет `OPERATIONAL true` или `false`, а из этого вычисляется условие `WorkloadsReady` приложения.',
    'A WorkloadMonitor is an object an application’s chart usually creates next to it to count its workloads: pods, volumes, storage claims. It compares the number of working ones with the minimum needed and writes `OPERATIONAL true` or `false`, and the application’s `WorkloadsReady` condition is computed from that.',
  ], { en: ['WorkloadMonitors', 'workload monitor'] }),
  c('cozy.app-diagnosis', 'app-status', ['порядок диагностики приложения', 'order of application diagnosis'], [
    'Порядок диагностики приложения — путь сверху вниз, по которому ищут причину, если приложение не готово: условия приложения, HelmRelease и его события, объекты чарта и их события (Cluster, Job), поды, а затем квоты тенанта и общие сервисы, от которых приложение зависит.',
    'The order of application diagnosis is the top-down path for finding the cause when an application is not ready: the application’s conditions, the HelmRelease and its events, the chart’s objects and their events (Cluster, Job), the pods, and then the tenant’s quotas and the shared services the application depends on.',
  ], { ru: ['порядка диагностики', 'порядку диагностики'] }),
];
