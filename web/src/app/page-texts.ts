// Opening texts of app pages, kept apart from the pages (which need a DOM) so
// core/share.ts can use them in Node for the pages' share previews.

import { bi } from '../core/i18n';

/** The opening line of the courses page. */
export const COURSES_LEDE = bi('Курс учит отдельному навыку или области работы, которую можно освоить без смены профессии.', 'A course teaches one skill or area of work you can learn without changing your profession.');

/** The opening line of the professions page. */
export const PROFESSIONS_LEDE = bi('Профессия — долгий путь к новой работе: теория, практика, проверки уровня и экзамены.', 'A profession is a long road to a new job: theory, practice, level checks and exams.');

/** The opening line of the projects page and of the Projects section on home. */
export const PROJECTS_LEDE = bi('Открытые проекты академии — это не курсы, а инструменты, с которыми можно работать самостоятельно: их код открыт, а сами они работают прямо в браузере.', 'The academy’s open projects are not courses but tools you can work with on your own: their code is open, and they run right in your browser.');

/** The opening line of the workshops page. */
export const WORKSHOPS_LEDE = bi('Воркшоп — занятие на одну тему, которое проходят за один присест. Его можно пройти самому прямо во вкладке браузера или провести для своей группы: у каждого воркшопа есть страница для ведущего.', 'A workshop is a session on one topic that you finish in one sitting. Take it yourself right in your browser tab, or run it for your own group: every workshop has a page for the host.');

/** The opening of the local lab page (#/local-lab). */
export const LOCAL_LAB_INTRO = bi(
  'Начинать курс без лаборатории можно. Уроки и экзамены до блока «Kubernetes, этап 2: настоящие машины» идут прямо в браузере, а у экзаменов по Linux и сетям, которые сдают на своих машинах, есть варианты во вкладке: в них настоящий Linux работает в браузере, и ничего ставить не нужно.\n\nЛаборатория впервые понадобится на этапе 2 блока Kubernetes, где кластер собирают своими руками через kubeadm, а потом в блоках о выкладке, GitOps и мониторинге, которым нужен работающий кластер. Такие машины можно арендовать в облаке, но там за каждую машину платят каждый час, пока она не удалена. Программа dtlab даёт другой путь: она бесплатно запускает те же машины на вашем компьютере, а когда они больше не нужны, одной командой убирает их за собой. На ней же можно сдать и экзамены по Linux и сетям на настоящих машинах.',
  'You can start the course without the lab. The lessons and exams up to the block “Kubernetes, stage 2: real machines” run right in the browser, and the Linux and Networks exams taken on your own machines have in-tab variants, where real Linux runs in the browser and nothing needs installing.\n\nThe lab is first needed at stage 2 of the Kubernetes block, where you assemble a cluster by hand with kubeadm, and then in the blocks about deploys, GitOps and monitoring, which need a running cluster. Such machines can be rented in a cloud, but there every machine is paid for every hour until it is deleted. The dtlab program offers another way: it runs the same machines on your computer for free, and when they are no longer needed, removes them with one command. The Linux and Networks exams on real machines can be taken on it too.',
);

/** The opening of the help page (#/about). */
export const ABOUT_LEDE = bi(
  'Здесь собрана вся справка о платформе: как проходить профессии и курсы и где хранится прогресс, как устроены симуляторы и настоящие машины, как развернуть платформу в своей компании или школе и как предложить в неё исправление.',
  'All the help about the platform is gathered here: how to take professions and courses and where progress is kept, how the simulators and real machines are built, how to run the platform in your own company or school, and how to propose a fix to it.',
);
