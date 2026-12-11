// Module 5, lab lesson «Лабораторная: виртуальная машина» (lab c0.vm): the
// learner orders the VMDisk `cirros` (HTTP source, class `replicated`) and
// the VMInstance `demo` (u1.small) in tenant `academy`, follows the
// DataVolume, the PVC and its replicas, finds the VMI's node and logs in to
// the guest over the serial console. Outputs: goldens 07-vm.txt.

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, S, VERIFIED, callout, lab, src, text } from './shared';

export const labVm: Lesson = {
  id: 'cozystack-fundamentals.lab-vm',
  block: BLOCK,
  title: bi('Лабораторная: виртуальная машина', 'Lab: a virtual machine'),
  summary: bi(
    'Вы заказываете в тенанте `academy` диск из образа CirrOS и машину с этим диском, следите, как CDI наполняет том и куда планировщик ставит машину, и входите в гостевую систему через последовательную консоль.',
    'In tenant `academy` you order a disk from the CirrOS image and a machine with that disk, watch CDI fill the volume and the scheduler place the machine, and log in to the guest system over the serial console.',
  ),
  introduces: [],
  uses: ['cozy.vmdisk', 'cozy.vminstance', 'cozy.instance-type', 'cozy.cdi', 'cozy.virt-launcher', 'cozy.tenant', 'cozy.app-conditions', 'cozy.storage-class-local-replicated', 'k8s.pvc', 'k8s.node'],
  tier: 'core',
  minutes: 35,
  verifiedVersion: VERIFIED,
  sources: src([S.vmDisk, S.vmInstance, S.srcVmDisk, S.srcVmInstance]),
  sections: [
    text(
      'why',
      'Клиенту, который переезжает к вашему хостинг-провайдеру, нужна виртуальная машина для старой программы расчёта счетов. Прежде чем заказывать её для клиента, вы делаете то же самое в учебном [[cozy.tenant|тенанте]] `academy`, чтобы своими глазами увидеть каждый объект, о котором шла речь в прошлом уроке. Когда машина однажды не запустится у клиента, вы будете знать, на каком шаге искать причину: в загрузке образа, в томе, в планировании пода или в самой гостевой системе.',
      'The client moving to your hosting provider needs a virtual machine for its old billing program. Before ordering it for the client, you do the same in the training [[cozy.tenant|tenant]] `academy`, to see with your own eyes every object the previous lesson talked about. When a machine one day fails to start for the client, you will know at which step to look for the cause: the image download, the volume, the pod placement or the guest system itself.',
      'hook',
    ),
    text(
      'plan',
      'Сначала вы создаёте диск `cirros` с источником `http` в классе `replicated` и следите, как DataVolume проходит фазы до `Succeeded`, а PVC становится `Bound`. На панели узлов при этом видно, на каких серверах появились копии тома. Затем вы заказываете машину `demo` с типом `u1.small` и профилем `cirros`, ждёте, пока приложение станет Ready, и находите узел, на котором работает её под virt-launcher. В конце вы открываете последовательную консоль машины командой `virtctl console` и входите в CirrOS пользователем `cirros`: пароль гостевая система сама печатает над приглашением входа. Команды и цели лабораторной ждут вас на панели шагов слева, и каждая цель отмечается сама, когда платформа приходит в нужное состояние.',
      'First you create the disk `cirros` with an `http` source in the `replicated` class and watch the DataVolume pass its phases up to `Succeeded` while the PVC becomes `Bound`. The nodes panel shows on which servers the volume’s copies appeared. Then you order the machine `demo` with type `u1.small` and profile `cirros`, wait for the application to become Ready, and find the node its virt-launcher pod runs on. Finally you open the machine’s serial console with `virtctl console` and log in to CirrOS as user `cirros`: the guest system prints the password above its login prompt. The lab’s commands and goals are in the steps panel on the left, and each goal is ticked by itself when the platform reaches the state it describes.',
    ),
    lab('c0.vm'),
    text(
      'seen',
      'Диск прошёл тот же путь, что и в записи настоящей установки Cozystack 1.8.0: CDI скачал образ, DataVolume дошёл до фазы `Succeeded` со значением `100.0%`, а PVC `vm-disk-cirros` получил режим `RWX` в классе `replicated`. Копии этого тома легли на разные узлы, и поэтому машина сможет переехать на другой сервер, не останавливаясь. Машина `demo` превратилась в VirtualMachine и VirtualMachineInstance `vm-instance-demo`, а её процесс заработал в поде `virt-launcher-vm-instance-demo-…` на том узле, который выбрал планировщик. Последовательная консоль показала то же, что и на настоящей установке:\n\n```\n$ virtctl console -n tenant-academy vm-instance-demo\nSuccessfully connected to vm-instance-demo console. Press Ctrl+] or Ctrl+5 to exit console.\n\nlogin as \'cirros\' user. default password: \'gocubsgo\'. use \'sudo\' for root.\ncirros login:\n```\n\nВход в гостевую систему доказывает, что машина работает целиком, от тома до операционной системы. Условие `Ready` на этот вопрос не отвечает: оно говорит только о том, что платформа выполнила заказ. В следующем модуле вы выведете на обслуживание узел, на котором работает эта машина, и увидите живую миграцию своими глазами.',
      'The disk went the same way as in the recording of a real Cozystack 1.8.0 installation: CDI downloaded the image, the DataVolume reached phase `Succeeded` with `100.0%`, and the PVC `vm-disk-cirros` got mode `RWX` in the `replicated` class. The copies of this volume landed on different nodes, which is why the machine can move to another server without stopping. The machine `demo` became the VirtualMachine and VirtualMachineInstance `vm-instance-demo`, and its process started in the pod `virt-launcher-vm-instance-demo-…` on the node the scheduler picked. The serial console showed the same as on the real installation:\n\n```\n$ virtctl console -n tenant-academy vm-instance-demo\nSuccessfully connected to vm-instance-demo console. Press Ctrl+] or Ctrl+5 to exit console.\n\nlogin as \'cirros\' user. default password: \'gocubsgo\'. use \'sudo\' for root.\ncirros login:\n```\n\nLogging in to the guest proves that the whole machine works, from the volume to the operating system. The `Ready` condition does not answer that question: it only says that the platform carried out the order. In the next module you will drain the node this machine runs on and see live migration with your own eyes.',
      'review',
    ),
    callout(
      'console-exit',
      'note',
      bi('Как выйти из консоли машины', 'How to leave the machine’s console'),
      'Последовательная консоль перехватывает все нажатия клавиш, поэтому `exit` завершит сеанс в гостевой системе, но не саму консоль. Чтобы вернуться в терминал, нажмите Ctrl+]. Машина при этом продолжает работать.',
      'The serial console captures every key press, so `exit` ends the session in the guest system but not the console itself. To get back to the terminal, press Ctrl+]. The machine keeps running.',
    ),
  ],
};
