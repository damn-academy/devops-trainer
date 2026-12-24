// The last lesson of the course «Основы Cozystack»: the course in one
// picture, what the learner can now do, where to go next (the course for
// application teams, and the planned course for platform administrators), how
// to bring the course into the learner's own company, and the way to the
// course exam.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, S, VERIFIED, src, text } from './m5/shared';
import { DECISION_QUIZ, choosingPlatform } from './decision';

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
      'Курс начался с вопроса, что продаёт облако, и с решения «Веллума» построить внутреннее облако для своих команд, а закончился тем, что вы вывели на обслуживание сервер с работающей машиной и провели базу данных через отказ узла. Если сложить всё пройденное в одну картину, получится стопка слоёв, где каждый слой опирается на нижний. Внизу стоят серверы с [[cozy.talos|Talos Linux]], которыми управляют через API, а на них работает [[cozy.management-cluster|кластер платформы]], кластер Kubernetes с хранилищем LINSTOR, сетью Kube-OVN и Cilium и виртуализацией KubeVirt. Платформа ставит саму себя пакетами через Flux. Выше стоят [[cozy.tenant|тенанты]], дерево изолированных пространств с квотами, уровнями доступа и наследуемыми сервисами. В тенантах команды заказывают [[cozy.application|приложения]] каталога через одну из трёх дверей, консоль, kubectl или Terraform, и все три двери ведут к одному API. Приложение проходит путь от карточки каталога до релиза Helm, оператора и подов, а его условия `Ready` и `WorkloadsReady` говорят, где этот путь остановился. Виртуальная машина и кластер тенанта — такие же приложения, только собранные из дисков, подов virt-launcher и машин Talos. Надёжность всей стопки обеспечивают копии томов в DRBD, реплики баз данных, сетевые политики между тенантами и контроллеры, которые возвращают систему к желаемому состоянию, когда узел уходит на обслуживание или выключается.',
      'The course started with the question of what a cloud sells and with Vellum’s decision to build an internal cloud for its teams, and it ended with you draining a server that ran a machine and taking a database through the failure of a node. Put together, everything you went through makes a stack of layers, each resting on the one below. At the bottom are the servers with [[cozy.talos|Talos Linux]], managed through an API, and on them runs the [[cozy.management-cluster|platform cluster]], a Kubernetes cluster with LINSTOR storage, Kube-OVN and Cilium networking and KubeVirt virtualization. The platform installs itself as packages through Flux. Above them are the [[cozy.tenant|tenants]], a tree of isolated spaces with quotas, access levels and inherited services. In the tenants, teams order catalog [[cozy.application|applications]] through one of three doors, the console, kubectl or Terraform, and all three doors lead to the same API. An application goes from the catalog card to a Helm release, an operator and pods, and its `Ready` and `WorkloadsReady` conditions tell where that path stopped. A virtual machine and a tenant cluster are applications of the same kind, built from disks, virt-launcher pods and Talos machines. The reliability of the whole stack rests on the volume copies in DRBD, the database replicas, the network policies between tenants and the controllers that bring the system back to its desired state when a node goes down for maintenance or powers off.',
      'review',
    ),
    text(
      'can-do',
      'Теперь вы можете объяснить руководителю или коллеге, что Cozystack — [[cozy.cloud-platform|платформа для построения облаков]], а не облако, из каких слоёв она состоит, кто какой слой обслуживает и как устроены тенанты и каталог приложений. Вы умеете завести тенант для команды с квотой и правильными уровнями доступа, заказать в нём базу данных и виртуальную машину в консоли и манифестом через kubectl и прочитать состояние приложения, когда оно не стало готовым. Кроме того, вы знаете, какой класс хранения выбрать для базы и для машины и как вывести узел на обслуживание так, чтобы машина на нём не остановилась. Это те же умения, которые обещал первый урок и которые проверяет экзамен. Их достаточно, чтобы вести учебный стенд Cozystack, отвечать на вопросы команд о платформе и выбрать, какой курс брать дальше.',
      'You can now explain to a manager or a colleague that Cozystack is [[cozy.cloud-platform|a platform for building clouds]] rather than a cloud, which layers it is made of, who looks after each layer, and how tenants and the application catalog work. You can set up a tenant for a team with a quota and the right access levels, order a database and a virtual machine in it, in the console and from a manifest with kubectl, and read an application’s state when it did not become ready. You also know which storage class to pick for a database and for a machine, and how to drain a node so that the machine on it keeps running. These are the skills the first lesson promised and the exam checks. They are enough to run a training Cozystack installation, answer teams’ questions about the platform and choose which course to take next.',
    ),
    text(
      'next',
      'Курс «Основы Cozystack» открывает линейку, и следующие курсы делятся по ролям. Курс [«Cozystack для команд приложений»](/ru/course/cozystack-app-teams) уже открыт. Он написан для разработчиков и инженеров, которые работают внутри своего тенанта: в нём вы заказываете и меняете базы данных, очереди, бакеты и кластеры тенанта, публикуете сервисы по HTTPS, работаете с паролями, резервными копиями и мониторингом своих приложений и в итоговом проекте собираете сервис целиком. Курс для администраторов платформы готовится для её команды: в нём вы будете заводить тенанты и пользователей для чужих команд, распределять квоты, обслуживать виртуальные машины клиентов и разбирать сбои на уровне платформы. Оба курса начинаются там, где закончился этот, и опираются на всё, что вы здесь прошли.',
      'The course “Cozystack Fundamentals” is the first course in a series, and the next ones are split by role. The course [“Cozystack for Application Teams”](/en/course/cozystack-app-teams) is already open. It is written for developers and engineers who work inside their own tenant: in it you order and change databases, queues, buckets and tenant clusters, publish services over HTTPS, work with passwords, backups and the monitoring of your applications, and build a whole service in the capstone project. A course for platform administrators is being prepared for the platform team: in it you will set up tenants and users for other teams, share out quotas, look after clients’ virtual machines and investigate failures at the platform level. Both courses start where this one ends and rest on everything you went through here.',
    ),
    text(
      'transfer',
      'Прежде чем идти на экзамен, приложите курс к своей компании. Ответьте себе на три вопроса, записывать ответы никуда не нужно:\n\n1. На каких трёх серверах вы поставили бы пробную установку Cozystack и какой вариант выбрали бы: серверы, на которые вы сами поставите Talos, или уже работающий кластер Kubernetes?\n2. Какая команда стала бы первым тенантом, какую квоту и какие уровни доступа вы бы ей дали и какое первое приложение она заказала бы?\n3. Что из нынешней инфраструктуры компании, виртуальные машины, базы данных или кластеры, перешло бы на платформу первым, а что осталось бы как есть, и почему?',
      'Before you go to the exam, apply the course to your own company. Answer three questions for yourself; there is no need to write the answers down:\n\n1. On which three servers would you put a trial Cozystack installation, and which variant would you pick: servers with Talos installed from scratch, or a Kubernetes cluster you already run?\n2. Which team would become the first tenant, which quota and access levels would you give it, and which application would it order first?\n3. What of the company’s current infrastructure, virtual machines, databases or clusters, would move to the platform first, what would stay as it is, and why?',
      'review',
      ['Как это выглядит у вас', 'In your own work'],
    ),
    {
      id: 'exam',
      kind: 'callout',
      step: 'review',
      tone: 'note',
      title: bi('Экзамен курса', 'The course exam'),
      // A button as well as the link in the text: the closing lesson leads to the exam (persona round 24.12.2026).
      action: { label: bi('Перейти к экзамену курса', 'Go to the course exam'), href: '#/exam/cozystack-fundamentals.exam' },
      body: bi(
        'На [экзамене курса](/ru/exam/cozystack-fundamentals.exam) вы работаете на свежей платформе Cozystack в этой вкладке, как в лабораторных, только без подсказок. Нужно завести тенант с квотой, написать манифест базы данных с заданными параметрами и заказать её через kubectl, создать виртуальную машину из диска и вывести её узел на обслуживание так, чтобы машина не остановилась. Пятая задача выходит за рамки уроков, в шестой нужно найти, почему заказ не стал готовым, и исправить его, а восемь вопросов по всем шести модулям, которых не было в уроках, проверяют, как вы понимаете платформу. Засчитывается состояние платформы, а не набранные команды. Экзамен сдан, если вы набрали не меньше 70 баллов из 100 и решили все четыре обязательные задачи. В конце два вопроса «объясните» в баллы не входят: вы отвечаете своими словами, сверяете ответ с ключевыми пунктами и отмечаете те, что назвали, а результат даёт отдельную отметку готовности к собеседованию. Пересдача открывается через сутки, и в ней будут другие имена и параметры.',
        'In [the course exam](/en/exam/cozystack-fundamentals.exam) you work on a fresh Cozystack platform in this tab, as in the labs, but without hints. You set up a tenant with a quota, write a database manifest with the given parameters and order it with kubectl, create a virtual machine from a disk, and drain its node so that the machine does not stop. The fifth task goes beyond the lessons, the sixth asks you to find why an order did not become ready and fix it, and eight questions on all six modules, which the lessons did not show, check how you understand the platform. What counts is the state of the platform, not the commands you typed. You pass the exam with at least 70 points of 100 and all four required tasks solved. The two “explain” questions at the end do not count toward the points: you answer in your own words, compare your answer with the key points and tick the ones you covered, and the result adds a separate mark to your exam report saying that you are ready for an interview. You can retake the exam after 24 hours, with different names and parameters.',
      ),
    },
  ],
};

// The lesson for a decision-maker stands before the closing lesson: the manager route of lesson 1 and of the course page leads to it.
export const FINAL_LESSONS: Lesson[] = [choosingPlatform, courseFinal];
export const FINAL_QUIZ: QuizItem[] = [...DECISION_QUIZ];
