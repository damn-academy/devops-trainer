// Module 10, lesson 4 «Образы и типы машин для клиентов». The field
// instanceProfile of VMInstance (packages/apps/vm-instance/values.yaml:71–75,
// default ubuntu) names a VirtualMachineClusterPreference, and the chart
// refuses a missing one with «Specified instanceProfile does not exist in the
// cluster: %s» (templates/vm.yaml:9–11, :58–59); the platform ships 54
// preferences from KubeVirt common-instancetypes, 20 of them for Windows
// (packages/system/kubevirt-instancetypes/templates/preferences.yaml); the
// preference windows.11: SATA disks, an e1000e network card, a persistent
// TPM, persistent EFI with Secure Boot, Hyper-V enlightenments, at least
// 2 CPUs and 4Gi (preferences.yaml:1334–1385); windows.11.virtio with virtio
// devices (:1404); no Windows image in the default image list
// (packages/system/vm-default-images/values.yaml). None of this was run live
// on 1.8.0, so the lesson teaches it from the charts (C2-DESIGN «Модуль 10»).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c2Link, mcq, options, quiz, src, summary, text } from '../shared';
import { OPS } from '../sources-ops';

export const PREFERENCES_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-pref-missing',
    bi('Клиент заказал VMInstance с `instanceProfile: windows11`, и HelmRelease машины не установился. Что напишет его сообщение?', 'A customer ordered a VMInstance with `instanceProfile: windows11`, and the machine’s HelmRelease failed. What does its message say?'),
    options(
      [bi('«Specified instanceProfile does not exist in the cluster: windows11»', '“Specified instanceProfile does not exist in the cluster: windows11”'), bi('Чарт ищет предпочтение с таким именем и отказывает, если его нет. Правильное имя предпочтения пишется с точкой, `windows.11`.', 'The chart looks for a preference of that name and refuses if there is none. The right name is `windows.11` with a dot.')],
      [bi('Отказ API-сервера при заказе', 'An API server refusal at the order'), bi('API-сервер принимает любое имя, а проверяет его чарт, когда Helm устанавливает релиз.', 'The API server accepts any name, while the chart makes the check at render time.')],
      [bi('Ничего, машина запустится с предпочтением `ubuntu` вместо отсутствующего', 'Nothing, the machine starts with the `ubuntu` preference in place of the missing one'), bi('Значение по умолчанию действует, только когда поле не задано, а заданное неверное имя приводит к отказу.', 'The default applies only when the field is not set, and a wrong name that is set leads to a refusal.')],
    ),
    ['cozy.vm-preference'],
  ),
  mcq(
    'cozy.q.c2-pref-windows',
    bi('Клиент просит машину с Windows Server 2022 и спрашивает, что платформа даёт для этого. Что верно для Cozystack 1.8.0?', 'A customer asks for a Windows Server 2022 machine and asks what the platform offers for it. What is true for Cozystack 1.8.0?'),
    options(
      [bi('Предпочтения `windows.2k22` и `windows.2k22.virtio` есть, а образ диска клиент приносит сам', 'The preferences `windows.2k22` and `windows.2k22.virtio` exist, and the customer brings the disk image'), bi('Предпочтения Windows входят в набор платформы, но в списке образов по умолчанию Windows нет, поэтому диск клиент загружает из своего образа.', 'The Windows preferences are part of the platform’s set, but there is no Windows in the default image list, so the customer loads the disk from its own image.')],
      [bi('Готовый образ Windows Server 2022 лежит в `cozy-public` среди образов по умолчанию', 'A ready Windows Server 2022 image is in `cozy-public` among the default images'), bi('Шестнадцать образов по умолчанию — дистрибутивы Linux, Windows среди них нет.', 'The sixteen default images are Linux distributions; Windows is not among them.')],
      [bi('Windows на платформе запустить нельзя, потому что KubeVirt её не поддерживает', 'Windows cannot run on the platform, because KubeVirt does not support it'), bi('Для Windows есть двадцать предпочтений с нужными ей настройками, так что машина с Windows заказывается обычным VMInstance.', 'There are twenty Windows preferences with the settings it needs, so a Windows machine is ordered as an ordinary VMInstance.')],
    ),
    ['cozy.vm-preference'],
  ),
];

export const vmPreferences: Lesson = {
  id: `${BLOCK}.vm-preferences`,
  block: BLOCK,
  title: bi('Предпочтения машин и Windows для клиентов', 'Machine preferences and Windows for customers'),
  summary: bi(
    'Поле `instanceProfile` машины называет предпочтение KubeVirt с настройками под гостевую систему. Урок показывает, какие предпочтения ставит платформа, чем отличаются предпочтения Windows и почему образ Windows клиент приносит сам.',
    'A machine’s `instanceProfile` field names a KubeVirt preference with settings for the guest system. The lesson shows which preferences the platform installs, how the Windows preferences differ and why the customer brings the Windows image itself.',
  ),
  introduces: ['cozy.vm-preference'],
  uses: ['cozy.vminstance', 'cozy.instance-type', 'cozy.kubevirt', 'cozy.vmdisk'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([OPS.vmInstanceValues, OPS.vmInstanceTpl, OPS.preferences, OPS.commonInstancetypes]),
  sections: [
    text(
      'hook',
      'Клиенты всё чаще приходят со старыми системами, которые нельзя пересобрать в контейнер: сервер на Windows, приложение под конкретную версию RHEL. Чтобы такая машина загрузилась и работала без сюрпризов, KubeVirt должен знать о гостевой системе больше, чем размер машины, и это знание хранят предпочтения.',
      'Customers increasingly come with old systems that cannot be rebuilt into a container: a Windows server, an application for a specific RHEL version. For such a machine to boot and run without surprises, KubeVirt has to know more about the guest system than the machine’s size, and the preferences hold that knowledge.',
      'hook',
    ),
    text(
      'what',
      `Размер машины задаёт [[cozy.instance-type|тип экземпляра]] (о типах шла речь в [уроке «Типы экземпляров машин и пресеты приложений»](${c2Link('instance-types')})). Всё остальное задаёт [[cozy.vm-preference|предпочтение]], объект VirtualMachineClusterPreference, который поле \`instanceProfile\` приложения VMInstance называет по имени. По умолчанию это \`ubuntu\`. Предпочтение выбирает шину дисков, модель сетевой карты, часы и таймеры, прошивку и устройство TPM, а также требует минимальные процессор и память. Платформа ставит 54 предпочтения из проекта KubeVirt common-instancetypes: Alpine, CirrOS, Debian, Ubuntu, Fedora, CentOS Stream, RHEL разных версий, openSUSE, SLES, Oracle Linux, универсальные \`linux\` и \`legacy\` и двадцать вариантов Windows. Имя предпочтения проверяет чарт VMInstance. Если такого объекта в кластере нет, HelmRelease машины завершается ошибкой с сообщением «Specified instanceProfile does not exist in the cluster» и именем, которое указал клиент. Чаще всего это опечатка вроде \`windows11\` вместо \`windows.11\`, и полный список имён оператор платформы получает командой \`kubectl get virtualmachineclusterpreferences\`.`,
      `A machine’s size is set by the [[cozy.instance-type|instance type]] (types were covered in [the lesson “Machine instance types and application presets”](${c2Link('instance-types')})). Everything else is set by the [[cozy.vm-preference|preference]], a VirtualMachineClusterPreference object that the \`instanceProfile\` field of the VMInstance application names. The default is \`ubuntu\`. A preference picks the disk bus, the network card model, the clock and timers, the firmware and the TPM device, and also requires a minimum CPU and memory. The platform installs 54 preferences from the KubeVirt common-instancetypes project: Alpine, CirrOS, Debian, Ubuntu, Fedora, CentOS Stream, several RHEL versions, openSUSE, SLES, Oracle Linux, the generic \`linux\` and \`legacy\` and twenty Windows variants. The preference name is checked by the VMInstance chart. If there is no such object in the cluster, the machine’s HelmRelease fails with the message “Specified instanceProfile does not exist in the cluster” and the name the customer gave. Most often it is a typo such as \`windows11\` instead of \`windows.11\`, and the platform operator gets the full list of names with \`kubectl get virtualmachineclusterpreferences\`.`,
    ),
    quiz('check-missing', 'cozy.q.c2-pref-missing'),
    text(
      'windows',
      'Предпочтения Windows заметно отличаются от Linux. Предпочтение `windows.11` подключает диски по шине SATA и даёт сетевую карту e1000e, потому что драйверы для них есть в самой Windows. Оно включает постоянный TPM и прошивку EFI с Secure Boot, которые нужны Windows 11, набор оптимизаций Hyper-V для работы под гипервизором и требует не меньше двух процессоров и 4\u00a0ГиБ памяти. Вариант `windows.11.virtio` даёт устройства virtio, которые быстрее, но требуют драйверов virtio внутри гостевой системы. Так устроены и остальные пары, от `windows.2k12` до `windows.2k25`.',
      'The Windows preferences differ noticeably from the Linux ones. The `windows.11` preference attaches disks over the SATA bus and gives an e1000e network card, because Windows itself has drivers for them. It turns on a persistent TPM and EFI firmware with Secure Boot, which Windows 11 needs, a set of Hyper-V enlightenments for running under a hypervisor, and requires at least two CPUs and 4 GiB of memory. The `windows.11.virtio` variant gives virtio devices, which are faster but need virtio drivers inside the guest system. The other pairs, from `windows.2k12` to `windows.2k25`, work the same way.',
    ),
    text(
      'image',
      'Образа Windows в списке образов по умолчанию нет: шестнадцать образов из пакета `vm-default-images` — дистрибутивы Linux. Поэтому диск с Windows клиент загружает из своего образа приложением VMDisk, а платформенная команда отвечает за предпочтения и за то, чтобы тип экземпляра удовлетворял их требованиям. Так то, что в VMware было одним шаблоном машины, на платформе складывается из трёх частей: типа экземпляра, который задаёт размер, предпочтения, которое задаёт настройки под гостевую систему, и образа диска из коллекции платформы или своего.',
      'There is no Windows image in the default image list: the sixteen images of the `vm-default-images` package are Linux distributions. So the customer loads a Windows disk from its own image with a VMDisk application, while the platform team is responsible for the preferences and for the instance type meeting their requirements. So what was a single machine template in VMware is made on the platform of three parts: the instance type, which sets the size, the preference, which sets the settings for the guest system, and the disk image, from the platform’s collection or the customer’s own.',
    ),
    quiz('check-windows', 'cozy.q.c2-pref-windows'),
    summary(
      'Тип экземпляра задаёт размер машины, а предпочтение VirtualMachineClusterPreference, которое называет поле `instanceProfile`, задаёт настройки под гостевую систему. Платформа ставит 54 предпочтения, из них двадцать для Windows, с шиной SATA, картой e1000e, TPM и Secure Boot, а варианты `.virtio` требуют драйверов virtio. Неверное имя предпочтения чарт отклоняет, когда Helm устанавливает релиз, а образ Windows клиент приносит сам.',
      'The instance type sets a machine’s size, and the VirtualMachineClusterPreference that the `instanceProfile` field names sets the settings for the guest system. The platform installs 54 preferences, twenty of them for Windows, with the SATA bus, the e1000e card, TPM and Secure Boot, while the `.virtio` variants need virtio drivers. The chart refuses a wrong preference name at render time, and the customer brings the Windows image itself.',
    ),
  ],
};
