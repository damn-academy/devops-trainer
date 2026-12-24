// Module 8, the lab lessons «Машина с программой расчёта счетов» (lab
// c1.billing-vm) and «Машина отвечает снаружи» (lab c1.billing-external).
// The labs are ../labs/billing-vm.ts (c1.billing-vm and c1.billing-external),
// built on the engine's VM facts
// (stream E5: a real Linux guest in the tab, Alpine with nginx, whatever image
// the disk names; `lsblk`; `curl` to the VMI address and the external
// address; the VMI's instance type after LiveUpdate). Enabling `external`
// makes the upgrade hook delete the Service and Helm create it again as a
// LoadBalancer (vm-update-hook.yaml:41-44, 133-135). Memory changes live by a
// workload-update migration between the boot size and maxGuest, and a guest
// without virtio_mem keeps its MemTotal (goldens/1.8.0/live-2026-12-17/
// claim2-vm-memory-growth.txt; the tab's guest, like CirrOS there).

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, S, VERIFIED, after, lab, src, text } from '../m7/shared';

export const labBillingVm: Lesson = {
  id: 'cozystack-app-teams.lab-billing-vm',
  block: BLOCK,
  title: bi('Лабораторная работа «Машина с программой расчёта счетов»', 'Lab: a machine with the invoicing program'),
  summary: bi(
    'От имени администратора тенанта `academy` вы заказываете системный диск из коллекции образов и пустой диск данных, собираете из них машину `billing` с описанием cloud-init, входите в гостевую систему через последовательную консоль, находите оба диска и запускаете веб-сервис программы на порту 8080.',
    'As the administrator of the `academy` tenant you order a system disk from the image collection and an empty data disk, build the `billing` machine from them with a cloud-init description, log in to the guest through the serial console, find both disks and start the program’s web service on port 8080.',
  ),
  introduces: [],
  uses: ['cozy.vmdisk', 'cozy.vminstance', 'cozy.vm-image-collection', 'cozy.cloud-init', 'cozy.instance-type', 'cozy.cdi', 'cozy.virt-launcher'],
  tier: 'core',
  minutes: 40,
  verifiedVersion: VERIFIED,
  sources: src([S.vmDisk, S.vmInstance, S.vmImage, S.srcVmDisk, S.srcVmInstance, S.cloudInit]),
  sections: [
    text(
      'why',
      'Программу расчёта счетов нужно перенести в тенант `academy` до конца месяца, когда бухгалтерия выставит счета всем клиентам. Команде нужна машина, которая после создания уже настроена: пользователь заведён, файлы на месте, а данные лежат на отдельном диске, чтобы систему можно было обновлять без риска для них. В этой лабораторной вы соберёте такую машину и проверите её изнутри.',
      'The invoicing program has to move into the `academy` tenant before the end of the month, when accounting bills every customer. The team needs a machine that is already set up once it is created: the user exists, the files are in place, and the data sits on a separate disk so that the system can be upgraded without risking it. In this lab you will build such a machine and check it from the inside.',
      'hook',
    ),
    text(
      'what',
      'В этой лабораторной вы работаете как администратор тенанта `academy`. Сначала вы заполните заготовки двух дисков: системного `system` из образа `ubuntu-24.04` и пустого `data` на 3 ГиБ, и проследите, как CDI наполняет системный диск. Потом допишете заготовку машины `billing`: тип `u1.small`, оба диска и описание cloud-init, которое создаёт пользователя `learner`, кладёт страницу и файл настроек веб-сервера. Когда машина заработает, вы откроете её последовательную консоль командой `virtctl console`, войдёте как `learner`, найдёте отметку cloud-init и оба диска в выводе `lsblk`. В последней части вы без подсказки запустите в гостевой системе веб-сервер на порту 8080 и проверите его ответ изнутри машины. В учебной среде лабораторной гостевая система — небольшой Linux на основе Alpine, какой бы образ ни был указан у диска, поэтому в консоли работают команды Alpine. Шаги и цели ждут вас в панели лабораторной слева.',
      'In this lab you work as the administrator of the `academy` tenant. First you will fill in the drafts of two disks, the system disk `system` from the `ubuntu-24.04` image and an empty `data` of 3 GiB, and watch CDI fill the system disk. Then you will complete the draft of the `billing` machine: the `u1.small` type, both disks and a cloud-init description that creates the `learner` user and puts a page and a web server config file in place. Once the machine is running, you will open its serial console with `virtctl console`, log in as `learner`, and find the cloud-init mark and both disks in the output of `lsblk`. In the last part you will start, on your own, a web server on port 8080 in the guest and check its response from inside the machine. In the lab environment the guest is a small Alpine-based Linux whatever image the disk names, so the console takes Alpine commands. You will find the steps and goals in the lab panel on the left; goals are checked off automatically.',
    ),
    lab('c1.billing-vm'),
    ...after(
      text(
        'saw',
        'Платформа создала машину из трёх приложений: двух дисков и самой машины, и каждый диск стал отдельным томом. Системный диск получил копию образа из коллекции, а диск данных остался пустым, и в `lsblk` вы видели два устройства с размерами, которые заказали. Отметка в `/tmp/cloud-init-ran` и пользователь `learner` появились без вашего участия: cloud-init выполнил описание при первом запуске машины. Если в следующий раз вы поменяете описание, гостевая система применит его, только когда сменится `cloudInitSeed`.',
        'The platform created the machine from three applications: two disks and the machine itself, and each disk became a volume of its own. The system disk got a copy of the collection image, while the data disk stayed empty, and in `lsblk` you saw two devices of the sizes you ordered. The mark in `/tmp/cloud-init-ran` and the `learner` user appeared without your help: cloud-init carried out the description on the machine’s first boot. If you change the description next time, the guest applies it only when `cloudInitSeed` changes.',
        'review',
      ),
      text(
        'saw-web',
        'Веб-сервер, который вы запустили, слушает порт 8080 внутри гостевой системы. Изнутри кластера к нему можно обратиться по адресу VMI, а снаружи машина пока недоступна: у неё есть только Service без собственного адреса. Внешний адрес вы откроете в следующей лабораторной.',
        'The web server you started listens on port 8080 inside the guest. From inside the cluster it can be reached at the VMI’s address, while from outside the machine is not reachable yet: it has only a Service with no address of its own. You will open an external address in the next lab.',
        'review',
      ),
    ),
  ],
};

export const labBillingExternal: Lesson = {
  id: 'cozystack-app-teams.lab-billing-external',
  block: BLOCK,
  title: bi('Лабораторная работа «Машина отвечает снаружи»', 'Lab: the machine responds from outside'),
  summary: bi(
    'От имени администратора тенанта `academy` вы открываете машине `billing` внешний адрес с портом 8080, получаете ответ веб-сервиса по этому адресу командой `curl`, а затем добавляете машине памяти сменой типа экземпляра и убеждаетесь, что изменение дошло до работающей машины без перезапуска.',
    'As the administrator of the `academy` tenant you give the `billing` machine an external address with port 8080, get the web service’s response at that address with `curl`, and then add memory to the machine by changing its instance type and make sure the change reached the running machine without a restart.',
  ),
  introduces: [],
  uses: ['cozy.vm-external', 'cozy.live-update', 'cozy.restart-required', 'cozy.live-migration', 'cozy.instance-type', 'cozy.metallb', 'k8s.service'],
  tier: 'core',
  minutes: 30,
  verifiedVersion: VERIFIED,
  sources: src([S.vmInstance, S.srcVmInstance, S.srcKubevirt, S.kubevirtLiveUpdate]),
  sections: [
    text(
      'why',
      'Бухгалтерия в другом офисе открывает отчёты программы расчёта счетов в браузере, поэтому машине `billing` нужен адрес, доступный снаружи кластера. Заодно команда готовится к концу месяца, когда программе не хватает памяти, и хочет добавить её так, чтобы бухгалтерия этого не заметила.',
      'Accounting in another office opens the invoicing program’s reports in a browser, so the `billing` machine needs an address reachable from outside the cluster. At the same time the team is getting ready for the end of the month, when the program runs short of memory, and wants to add memory without accounting noticing.',
      'hook',
    ),
    text(
      'what',
      'В этой лабораторной вы работаете как администратор тенанта `academy`, и она продолжает предыдущую: машина `billing` работает, а веб-сервер в ней слушает порт 8080; если вы открыли лабораторную по прямой ссылке, лабораторная сама подготовит такую машину. Сначала вы допишете в манифест машины поля `external` и `externalPorts`, примените его и дождётесь, пока Service `vm-instance-billing` получит внешний адрес. Потом обратитесь к этому адресу командой `curl` из терминала и получите страницу из гостевой системы. В последней части вы без подсказки смените тип машины на `u1.medium`, найдёте новый тип у объекта VirtualMachine и убедитесь, что условия RestartRequired у машины нет. Шаги и цели ждут вас в панели лабораторной слева.',
      'In this lab you work as the administrator of the `academy` tenant, and it continues the previous one: the `billing` machine is running, and its web server listens on port 8080; if you opened the lab by a direct link, the lab prepares such a machine itself. First you will add the `external` and `externalPorts` fields to the machine’s manifest, apply it and wait until the `vm-instance-billing` Service gets an external address. Then you will call that address with `curl` from the terminal and get the page from the guest. In the last part you will change the machine’s type to `u1.medium` on your own, find the new type on the VirtualMachine object and make sure the machine has no RestartRequired condition. You will find the steps and goals in the lab panel on the left; goals are checked off automatically.',
    ),
    lab('c1.billing-external'),
    ...after(
      text(
        'saw',
        'Платформа заменила Service `vm-instance-billing`: хук обновления удалил прежний, без собственного адреса, и Helm создал новый типа LoadBalancer, который получил адрес из пула MetalLB. Поэтому возраст у Service всего несколько секунд. `curl` по этому адресу вернул страницу, которую положил cloud-init. Порт 22 после этого снаружи закрыт, потому что ваш список `[8080]` заменил список по умолчанию. Если команде нужен и SSH, она перечисляет оба порта. Страница отчётов теперь видна всем, кто может достучаться до этого адреса, и идёт по HTTP открытым текстом, поэтому в рабочей сети такой адрес оставляют только внутри закрытой сети компании или ставят перед программой TLS и ограничение сетей, о котором рассказывает модуль 10.',
        'The platform replaced the `vm-instance-billing` Service: the upgrade hook deleted the old one, which had no address of its own, and Helm created a new one of type LoadBalancer, which got an address from the MetalLB pool. That is why the Service is only a few seconds old. `curl` at that address returned the page cloud-init had put in place. Port 22 is closed from outside after that: your list `[8080]` replaced the default one. If the team needs SSH as well, it lists both ports. The reports page is now open to anyone who can reach this address and travels over HTTP in plain text, so at work such an address stays inside the company’s closed network, or TLS and a network restriction, covered in module 10, are put in front of the program.',
        'review',
      ),
      text(
        'saw-grow',
        'Когда вы сменили тип на `u1.medium`, объект VMI, который видит администратор платформы, сохранил имя и получил 4 ГиБ, а машина переехала на новый под `virt-launcher` миграцией `kubevirt-workload-update-…`: так режим LiveUpdate доносит изменение памяти. Машина загрузилась с 2 ГиБ, поэтому её потолок `maxGuest` равен 8 ГиБ, а в учебной среде нашлось место для второго пода, так что перезапуск не понадобился, и веб-сервер всё это время отвечал. Гостевая система учебной среды новой памяти при этом не увидела, как не увидела её CirrOS на настоящем стенде с Cozystack 1.8.0, где в ядре нет драйвера `virtio_mem`. KubeVirt записывает это в `status.memory` объекта VMI: поле `guestRequested` равно 4Gi, а `guestCurrent` остался 2Gi. Если бы вы вернули тип `u1.small`, память так же на ходу вернулась бы к 2 ГиБ, а условие RestartRequired появилось бы только для памяти меньше 2 ГиБ, с которыми машина загрузилась, или больше потолка.',
        'When you changed the type to `u1.medium`, the VMI object, which the platform administrator can see, kept its name and got 4 GiB, and the machine moved to a new `virt-launcher` pod by the migration `kubevirt-workload-update-…`: that is how LiveUpdate mode carries a memory change. The machine booted with 2 GiB, so its ceiling `maxGuest` is 8 GiB, and the lab environment had room for a second pod, so no restart was needed, and the web server kept responding all the while. The guest of the lab environment did not see the new memory, just as CirrOS did not see it on a test installation of Cozystack 1.8.0, where the kernel has no `virtio_mem` driver. KubeVirt records this in the `status.memory` of the VMI object: `guestRequested` is 4Gi, while `guestCurrent` stayed at 2Gi. Had you set the type back to `u1.small`, the memory would have returned to 2 GiB on the fly in the same way, and the RestartRequired condition would appear only for memory below the 2 GiB the machine booted with or above the ceiling.',
        'review',
      ),
    ),
  ],
};
