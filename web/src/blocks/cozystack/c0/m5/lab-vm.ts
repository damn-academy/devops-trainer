// Module 5, lab lesson «Лабораторная: виртуальная машина» (lab c0.vm): as the
// administrator of tenant `academy` the learner fills in the blanks of the
// VMDisk `cirros` (1Gi, class `replicated`) and the VMInstance `demo`
// (u1.small, disk `cirros`) or orders the machine in the console, follows the
// disk's WORKLOADS and the PVC, finds the virt-launcher pod's node, logs in
// to the guest over the serial console and orders a second machine without
// steps. Outputs: goldens 07-vm.txt.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, S, VERIFIED, afterLab, callout, lab, mcq, options, quiz, src, text } from './shared';

export const LAB_VM_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.m5-lab-login',
    bi(
      'Приложения `cirros` и `demo` показывают `READY True` и `WORKLOADS True`. Что вход в гостевую систему через последовательную консоль доказывает сверх этого?',
      'The applications `cirros` and `demo` show `READY True` and `WORKLOADS True`. What does logging in to the guest over the serial console prove beyond that?',
    ),
    options(
      [bi('Что гостевая система загрузилась с диска и принимает вход', 'That the guest system has booted from the disk and accepts a login'), bi('Условия говорят, что платформа выполнила заказ, диск наполнен, а под машины работает. Работает ли операционная система внутри машины, показывает только сама машина.', 'The conditions say that the platform carried out the order, the disk is filled and the machine’s pod runs. Only the machine itself shows whether the operating system inside it is running.')],
      [bi('Что копии тома лежат на трёх узлах', 'That the volume’s copies sit on three nodes'), bi('Размещение копий видно в томе PVC и на панели серверов, а консоль машины о нём ничего не говорит.', 'The placement of the copies shows in the PVC and on the Servers panel, and the machine’s console says nothing about it.')],
      [bi('Что машина сможет переехать на другой узел живой миграцией', 'That the machine can move to another node by live migration'), bi('Переезд зависит от класса и режима доступа тома, а вход в систему этого не проверяет.', 'Moving depends on the volume’s class and access mode, and a login does not check them.')],
    ),
    ['cozy.vminstance', 'cozy.app-conditions'],
  ),
];

export const labVm: Lesson = {
  id: 'cozystack-fundamentals.lab-vm',
  block: BLOCK,
  title: bi('Лабораторная работа «Виртуальная машина»', 'Lab: a virtual machine'),
  summary: bi(
    'От имени администратора тенанта `academy` вы дописываете манифесты диска из образа CirrOS и машины с этим диском, следите, как наполняется том и куда скедулер ставит машину, входите в гостевую систему через последовательную консоль, а затем сами заказываете вторую машину.',
    'As the administrator of the `academy` tenant you finish the manifests of a disk from the CirrOS image and of a machine with that disk, watch the volume fill and the scheduler place the machine, log in to the guest system over the serial console, and then order a second machine on your own.',
  ),
  introduces: [],
  uses: ['cozy.vmdisk', 'cozy.vminstance', 'cozy.instance-type', 'cozy.cdi', 'cozy.virt-launcher', 'cozy.tenant', 'cozy.access-level', 'cozy.console', 'cozy.app-conditions', 'cozy.storage-class-local-replicated', 'k8s.pvc', 'k8s.node'],
  tier: 'core',
  minutes: 40,
  verifiedVersion: VERIFIED,
  sources: src([S.vmDisk, S.vmInstance, S.srcVmDisk, S.srcVmInstance]),
  sections: [
    text(
      'why',
      'Финансовой команде «Веллума» нужна виртуальная машина, и заказывать её команда будет сама, в своём [[cozy.tenant|тенанте]]. Прежде чем помогать ей, вы проходите тот же путь в тенанте `academy`, где учебная команда «Веллума» готовит новых инженеров, и делаете это с правами администратора тенанта, то есть с теми же, что будут у финансовой команды. Так вы своими глазами увидите каждый объект, о котором шла речь в двух прошлых уроках, и узнаете, какие из них видит сама команда. Если машина когда-нибудь не запустится у финансовой команды, вы будете знать, на каком шаге искать причину: в импорте образа, в томе, в планировании пода или в самой гостевой системе.',
      'Vellum’s finance team needs a virtual machine, and the team will order it itself, in its own [[cozy.tenant|tenant]]. Before helping the team, you go the same way in the `academy` tenant, where Vellum’s training team trains new engineers, and you do it with the permissions of a tenant administrator, the same permissions the finance team will have. This way you see with your own eyes every object the two previous lessons talked about and learn which of them the team itself sees. If a machine ever fails to start for the finance team, you will know at which step to look for the cause: the image import, the volume, the pod placement or the guest system itself.',
      'hook',
    ),
    text(
      'plan',
      'Лабораторная работает от имени `erin@example.org`, администратора тенанта `academy`. В домашней папке лежат две заготовки манифестов с пропусками. В манифест диска `cirros` с источником `http` вы впишете размер и класс хранения, который хранит копии тома на трёх узлах, отправите его и будете следить за столбцом `WORKLOADS` диска, пока CDI импортирует образ, а потом посмотрите на том PVC. На панели серверов при этом видно, на каких серверах появились копии тома. В манифест машины `demo` с профилем `cirros` вы впишете тип `u1.small` и имя диска; ту же машину можно заказать и в консоли. Объекты DataVolume и VirtualMachineInstance администратору тенанта не видны, поэтому за машиной вы будете следить через VirtualMachine и под virt-launcher, в котором она работает. Затем вы откроете последовательную консоль машины командой `virtctl console` и войдёте в CirrOS пользователем `cirros` с паролем `gocubsgo`: настоящий образ CirrOS печатает их над приглашением входа, а система вкладки этой строки не показывает, поэтому пароль назван в шаге. Последнюю часть, вторую машину с собственным диском, вы закажете без подсказок, как на экзамене. Команды и цели лабораторной ждут вас на панели шагов слева, и каждая цель отмечается сама, когда платформа приходит в нужное состояние.',
      'The lab acts as `erin@example.org`, the administrator of the `academy` tenant. Your home directory holds two draft manifests with blanks. In the manifest of the `cirros` disk with an `http` source you fill in the size and the storage class that keeps copies of the volume on three nodes, send it and watch the disk’s `WORKLOADS` column while CDI imports the image, and then look at the PVC. The Servers panel shows on which servers the volume’s copies appeared. In the manifest of the `demo` machine with the `cirros` profile you fill in the `u1.small` type and the disk name; you can also order the same machine in the console. A tenant administrator cannot see DataVolume and VirtualMachineInstance objects, so you follow the machine through its VirtualMachine and the virt-launcher pod it runs in. Then you open the machine’s serial console with `virtctl console` and log in to CirrOS as user `cirros` with the password `gocubsgo`: the real CirrOS image prints them above its login prompt, while the system in the tab does not show that line, so the step gives the password. The last part, a second machine with a disk of its own, you order without hints, as in the exam. The lab’s commands and goals are in the steps panel on the left, and each goal is ticked by itself when the platform reaches the state it describes.',
    ),
    lab('c0.vm'),
    afterLab(
      'seen',
      'Диск проходит тот же путь, что и в записи настоящей установки Cozystack 1.8.0: CDI импортирует образ, у приложения `cirros` условие `WorkloadsReady` становится `True`, а PVC `vm-disk-cirros` получает режим `RWX` в классе `replicated`. Копии этого тома лежат на разных узлах, и поэтому машина сможет переехать на другой сервер, не останавливаясь. Машина `demo` превращается в VirtualMachine `vm-instance-demo`, а её процесс работает в поде `virt-launcher-vm-instance-demo-…` на том узле, который выбрал скедулер. Администратор тенанта видит машину так:\n\n```\n$ kubectl get virtualmachines.kubevirt.io -n tenant-academy\nNAME               AGE     STATUS    READY\nvm-instance-demo   6m53s   Running   True\n```\n\nПоследовательная консоль показывает то же, что и на настоящей установке:\n\n```\n$ virtctl console -n tenant-academy vm-instance-demo\nSuccessfully connected to vm-instance-demo console. Press Ctrl+] or Ctrl+5 to exit console.\n\nlogin as \'cirros\' user. default password: \'gocubsgo\'. use \'sudo\' for root.\ncirros login:\n```\n\nВход в гостевую систему доказывает, что машина работает целиком, от тома до операционной системы. Условие `Ready` на этот вопрос не отвечает: оно говорит только о том, что платформа выполнила заказ. В следующем модуле вы выведете на обслуживание узел, на котором работает такая машина, и увидите живую миграцию своими глазами.',
      'The disk goes the same way as in the recording of a real Cozystack 1.8.0 installation: CDI imports the image, the `WorkloadsReady` condition of the `cirros` application becomes `True`, and the `vm-disk-cirros` PVC gets mode `RWX` in the `replicated` class. The copies of this volume sit on different nodes, which is why the machine can move to another server without stopping. The `demo` machine becomes the VirtualMachine `vm-instance-demo`, and its process runs in the `virt-launcher-vm-instance-demo-…` pod on the node the scheduler picked. A tenant administrator sees the machine like this:\n\n```\n$ kubectl get virtualmachines.kubevirt.io -n tenant-academy\nNAME               AGE     STATUS    READY\nvm-instance-demo   6m53s   Running   True\n```\n\nThe serial console shows the same as on the real installation:\n\n```\n$ virtctl console -n tenant-academy vm-instance-demo\nSuccessfully connected to vm-instance-demo console. Press Ctrl+] or Ctrl+5 to exit console.\n\nlogin as \'cirros\' user. default password: \'gocubsgo\'. use \'sudo\' for root.\ncirros login:\n```\n\nLogging in to the guest proves that the whole machine works, from the volume to the operating system. The `Ready` condition does not answer that question: it only says that the platform carried out the order. In the next module you will drain the node such a machine runs on and see live migration with your own eyes.',
    ),
    quiz('q-lab', 'cozy.q.m5-lab-login'),
    callout(
      'console-exit',
      'note',
      bi('Как выйти из консоли машины', 'How to leave the machine’s console'),
      'Последовательная консоль перехватывает все нажатия клавиш, поэтому `exit` завершит сеанс в гостевой системе, но не саму консоль. Чтобы вернуться в терминал, нажмите Ctrl+]. Машина при этом продолжает работать.',
      'The serial console captures every key press, so `exit` ends the session in the guest system but not the console itself. To get back to the terminal, press Ctrl+]. The machine keeps running.',
    ),
  ],
};
