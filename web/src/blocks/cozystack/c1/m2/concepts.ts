// Concepts of module 2 «Заказ и изменение приложений» of course C1: the size
// preset of an application instance and the upgrade jobs of the Postgres
// chart. Checked on Cozystack 1.8.0 (cozy-lib _resourcepresets.tpl and
// _resources.tpl, the postgres chart's hooks, goldens transcript 10).

import type { Concept } from '../../../../core/types';
import { concept as c } from '../m1/shared';

export const M2_CONCEPTS: Concept[] = [
  c('cozy.resources-preset', 'presets-resources', ['пресет ресурсов', 'resource preset'], [
    'Пресет ресурсов — готовый размер экземпляра приложения, который задают полем `resourcesPreset` в виде `<серия>.<размер>`, например `t1.small`. Серия задаёт, сколько памяти приходится на процессор (t1, c1, s1, u1, m1 дают 0,5, 1, 2, 4 и 8 ГиБ), размер задаёт число процессоров (от nano, 250m, до 4xlarge, 32). Значения становятся лимитами контейнера, запрос процессора равен десятой части лимита, запрос памяти равен лимиту. Явное поле `resources` переопределяет пресет по ключам: заданные в нём `cpu` и `memory` берутся из него, а незаданные из `resourcesPreset`.',
    'A resource preset is a predefined size of an application instance, set in the `resourcesPreset` field as `<series>.<size>`, for example `t1.small`. The series sets the memory per CPU (t1, c1, s1, u1, m1 give 0.5, 1, 2, 4 and 8 GiB), the size sets the number of CPUs (from nano, 250m, to 4xlarge, 32). The values become the container’s limits, the CPU request is a tenth of the limit, and the memory request equals the limit. An explicit `resources` field overrides the preset key by key: the `cpu` and `memory` set in it come from it, and the missing ones from `resourcesPreset`.',
  ], { ru: ['пресета ресурсов', 'пресет', 'пресета', 'пресетом', 'пресеты'], en: ['resource presets', 'preset', 'presets'] }),
  c('cozy.upgrade-hooks', 'presets-resources', ['задания обновления', 'upgrade jobs'], [
    'Задания обновления — задания Kubernetes, которые Helm запускает до и после обновления приложения (их называют хуками Helm). Перед обновлением чарт Postgres запускает задание preflight, если в заказе описаны пользователи или базы данных, а у базы, которая ещё работает на старом образе Debian bullseye, ещё и проверку локали; после установки и после каждого обновления он запускает задание начальной настройки `init-job` и проверку сортировки строк (collation repair). Они выполняются по одному, и каждому нужен целый процессор лимитов сверх экземпляров базы, и если квота его не пропускает, обновление останавливается, а HelmRelease повторяет его сам, пока место не появится.',
    'Upgrade jobs are the Kubernetes jobs Helm runs before and after an application upgrade (they are called Helm hooks). Before an upgrade the Postgres chart runs the preflight job if the order describes users or databases, and for a database still on the old Debian bullseye image also the locale check; after the install and after every upgrade it runs the setup job `init-job` and collation repair. They run one at a time, and each needs a whole CPU in limits on top of the database instances, and if the quota does not let it in, the upgrade stops, and the HelmRelease retries it on its own until there is room.',
  ], { ru: ['заданий обновления', 'заданиям обновления', 'задание обновления'], en: ['upgrade job'] }),
];
