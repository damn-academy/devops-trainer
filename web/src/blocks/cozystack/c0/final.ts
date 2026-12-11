// The last lesson of the course «Основы Cozystack»: the course in one
// picture, what the learner can now do, where to go next (the planned
// courses for application teams and for platform administrators) and the
// way to the course exam.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, S, VERIFIED, src, text } from './m5/shared';

const courseFinal: Lesson = {
  id: 'cozystack-fundamentals.course-final',
  block: BLOCK,
  title: bi('Курс в одной картине и экзамен', 'The course in one picture and the exam'),
  summary: bi(
    'Итоговый урок собирает курс в одну картину, от серверов до отказа узла, называет, что вы теперь умеете, и ведёт на экзамен курса и к следующим курсам линейки.',
    'The final lesson puts the course together in one picture, from the servers to a node failure, names what you can now do, and leads to the course exam and to the next courses of the line.',
  ),
  introduces: [],
  uses: [
    'cozy.cloud-platform',
    'cozy.talos',
    'cozy.management-cluster',
    'cozy.package',
    'cozy.tenant',
    'cozy.tenant-quota',
    'cozy.access-level',
    'cozy.catalog',
    'cozy.application',
    'cozy.app-conditions',
    'cozy.three-doors',
    'cozy.vmdisk',
    'cozy.vminstance',
    'cozy.live-migration',
    'cozy.tenant-kubernetes',
    'cozy.drbd',
    'cozy.tenant-isolation',
    'cozy.failover',
  ],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.guides, S.concepts, S.changelog]),
  sections: [
    text(
      'picture',
      'Курс начался с вопроса, что продаёт облако, и с решения «Веллума» построить внутреннее облако для своих команд, а закончился тем, что вы вывели на обслуживание сервер с работающей машиной и пережили отказ узла с базой данных. Если сложить всё пройденное в одну картину, получится стопка слоёв, где каждый слой опирается на нижний. Внизу стоят серверы с [[cozy.talos|Talos Linux]], которыми управляют через API, а на них работает [[cozy.management-cluster|управляющий кластер]] Kubernetes с хранилищем LINSTOR, сетью Kube-OVN и Cilium и виртуализацией KubeVirt. Платформа ставит саму себя пакетами через Flux. Выше стоят [[cozy.tenant|тенанты]], дерево изолированных пространств с квотами, уровнями доступа и наследуемыми сервисами. В тенантах команды заказывают [[cozy.application|приложения]] каталога через одну из трёх дверей, консоль, kubectl или Terraform, и все три двери ведут к одному API. Приложение проходит путь от карточки каталога до релиза Helm, оператора и подов, а его условия `Ready` и `WorkloadsReady` говорят, где этот путь остановился. Виртуальная машина и кластер тенанта — такие же приложения, только собранные из дисков, подов virt-launcher и машин Talos. Надёжность всей стопки обеспечивают копии томов в DRBD, реплики баз данных, сетевые политики между тенантами и контроллеры, которые возвращают систему к желаемому состоянию, когда узел уходит на обслуживание или выключается.',
      'The course started with the question of what a cloud sells and with Vellum’s decision to build an internal cloud for its teams, and it ended with you draining a server that ran a machine and living through the failure of a node with a database. Put together, everything you went through makes a stack of layers, each resting on the one below. At the bottom are the servers with [[cozy.talos|Talos Linux]], managed through an API, and on them runs the Kubernetes [[cozy.management-cluster|management cluster]] with LINSTOR storage, Kube-OVN and Cilium networking and KubeVirt virtualization. The platform installs itself as packages through Flux. Above them are the [[cozy.tenant|tenants]], a tree of isolated spaces with quotas, access levels and inherited services. In the tenants, teams order catalog [[cozy.application|applications]] through one of three doors, the console, kubectl or Terraform, and all three doors lead to the same API. An application goes from the catalog card to a Helm release, an operator and pods, and its `Ready` and `WorkloadsReady` conditions tell where that path stopped. A virtual machine and a tenant cluster are applications of the same kind, built from disks, virt-launcher pods and Talos machines. The reliability of the whole stack rests on the volume copies in DRBD, the database replicas, the network policies between tenants and the controllers that bring the system back to its desired state when a node goes down for maintenance or powers off.',
      'review',
    ),
    text(
      'can-do',
      'Теперь вы можете объяснить руководителю или коллеге, что Cozystack — [[cozy.cloud-platform|платформа для построения облаков]], а не облако, из каких слоёв она состоит, кто какой слой обслуживает и как устроены тенанты и каталог приложений. Вы умеете завести тенант для команды с квотой и правильными уровнями доступа, заказать в нём базу данных и виртуальную машину в консоли и манифестом через kubectl и прочитать состояние приложения, когда оно не стало готовым. Кроме того, вы знаете, какой класс хранения выбрать для базы и для машины и как вывести узел на обслуживание так, чтобы машина на нём не остановилась. Это те же умения, которые обещал первый урок и которые проверяет экзамен. Их достаточно, чтобы вести учебный стенд Cozystack, отвечать на вопросы команд о платформе и выбрать, какой курс брать дальше.',
      'You can now explain to a manager or a colleague that Cozystack is [[cozy.cloud-platform|a platform for building clouds]] rather than a cloud, which layers it is made of, who looks after each layer, and how tenants and the application catalog work. You can set up a tenant for a team with a quota and the right access levels, order a database and a virtual machine in it, in the console and from a manifest with kubectl, and read an application’s state when it did not become ready. You also know which storage class to pick for a database and for a machine, and how to drain a node so that the machine on it keeps running. These are the skills the first lesson promised and the exam checks. They are enough to run a training Cozystack installation, answer teams’ questions about the platform and choose which course to take next.',
    ),
    text(
      'next',
      'Курс «Основы Cozystack» открывает линейку, и следующие курсы делятся по ролям. Курс «Cozystack для команд приложений» готовится для разработчиков и инженеров, которые работают внутри своего тенанта: в нём вы будете заказывать и менять базы данных, очереди, бакеты и кластеры тенанта, публиковать сервисы по HTTPS, работать с учётными данными, резервными копиями и мониторингом своих приложений. Курс для администраторов платформы готовится для её команды: в нём вы будете заводить тенанты и пользователей для чужих команд, распределять квоты, обслуживать виртуальные машины клиентов и разбирать сбои на уровне платформы. Оба курса начинаются там, где закончился этот, и опираются на всё, что вы здесь прошли.',
      'The course “Cozystack Fundamentals” is the first course in a series, and the next ones are split by role. The course “Cozystack for application teams” is being prepared for developers and engineers who work inside their own tenant: in it you will order and change databases, queues, buckets and tenant clusters, publish services over HTTPS, and work with credentials, backups and the monitoring of your applications. A course for platform administrators is being prepared for the platform team: in it you will set up tenants and users for other teams, share out quotas, look after clients’ virtual machines and investigate failures at the platform level. Both courses start where this one ends and rest on everything you went through here.',
    ),
    {
      id: 'exam',
      kind: 'callout',
      step: 'review',
      tone: 'note',
      title: bi('Экзамен курса', 'The course exam'),
      body: bi(
        'На [экзамене курса](#/exam/cozystack-fundamentals.exam) вы работаете на свежей платформе Cozystack в этой вкладке, как в лабораторных, только без подсказок. Нужно завести тенант с квотой, написать манифест базы данных с заданными параметрами и заказать её через kubectl, создать виртуальную машину из диска и вывести её узел на обслуживание так, чтобы машина не остановилась. Ещё одна задача выходит за рамки уроков, а десять вопросов из тестов всех шести модулей проверяют, как вы понимаете платформу. Засчитывается состояние платформы, а не набранные команды. Экзамен сдан, если вы набрали не меньше 70 баллов из 100 и решили все четыре обязательные задачи. В конце два вопроса «объясните» в баллы не входят: вы отвечаете своими словами, сверяете ответ с ключевыми пунктами и отмечаете те, что назвали, а результат даёт отдельную отметку готовности к собеседованию. Пересдача открывается через сутки, и в ней будут другие имена и параметры.',
        'In [the course exam](#/exam/cozystack-fundamentals.exam) you work on a fresh Cozystack platform in this tab, as in the labs, but without hints. You set up a tenant with a quota, write a database manifest with the given parameters and order it with kubectl, create a virtual machine from a disk, and drain its node so that the machine does not stop. One more task goes beyond the lessons, and ten questions from the quizzes of all six modules check how you understand the platform. What counts is the state of the platform, not the commands you typed. You pass the exam with at least 70 points of 100 and all four required tasks solved. The two “explain” questions at the end do not count towards the points: you answer in your own words, compare your answer with the key points and tick the ones you covered, and the result gives a separate interview-readiness mark. You can retake the exam after 24 hours, with different names and parameters.',
      ),
    },
  ],
};

export const FINAL_LESSONS: Lesson[] = [courseFinal];
export const FINAL_QUIZ: QuizItem[] = [];
