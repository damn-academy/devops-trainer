// The texts of the Sandbox pages, kept apart from the pages (which need a DOM)
// so core/share.ts can use them in Node for the pages' share previews.

import { bi, type Bi } from '../../core/i18n';
import { drillName } from '../../engine/editor-drill/naming';
import type { SandboxEmulator } from './registry';

/** The title of an emulator; the drills are named by the input the learner has. */
export const titleOf = (e: SandboxEmulator): Bi => (e.id === 'editor-drill' ? drillName() : e.title);

export const L = {
  title: bi('Песочница', 'Sandbox'),
  lede: bi(
    'Здесь собраны все эмуляторы и симуляторы платформы, и каждый из них можно запустить сам по себе, без урока и заданий. Лёгкие симуляторы открываются мгновенно на любом устройстве, а настоящие машины и кластер ничего не загружают, пока вы не нажмёте кнопку запуска на их странице. Заданий и проверок в песочнице нет, поэтому то, что вы в ней делаете, в прогресс курсов не засчитывается.',
    'All the emulators and simulators of the platform are gathered here, and each of them runs on its own, without a lesson or tasks. The light simulators open at once on any device, while the real machines and the cluster download nothing until you press the start button on their page. The Sandbox has no tasks or checks, so what you do here does not count towards course progress.',
  ),
  open: bi('Весь код платформы открыт под лицензией Apache 2.0 и лежит на GitHub.', 'All the platform’s code is open source under Apache 2.0 and lives on GitHub.'),
  limits: bi('Ограничения', 'Limits'),
  needs: bi('Что понадобится', 'What it needs'),
  start: bi('Запустить', 'Start'),
  reset: bi('Начать заново', 'Start over'),
  variant: bi('Вариант', 'Variant'),
  source: bi('Исходный код', 'Source code'),
  license: bi('Эмулятор открыт под лицензией Apache 2.0, как и вся платформа.', 'The emulator is open source under Apache 2.0, like the whole platform.'),
  back: bi('Все эмуляторы', 'All emulators'),
  noDownload: bi('Ничего дополнительно скачивать не нужно: всё приходит вместе со страницей и занимает около {ram} памяти вкладки.', 'Nothing extra to download: everything comes with the page and takes about {ram} of tab memory.'),
  download: bi('При первом запуске загрузится около {mb} МБ, а вкладка займёт около {ram} памяти. В следующий раз почти всё возьмётся из кэша браузера.', 'The first start downloads about {mb} MB, and the tab takes about {ram} of memory. Next time almost everything comes from the browser cache.'),
  any: bi('Подойдёт любое устройство, в том числе телефон.', 'Any device will do, a phone included.'),
  computer: bi('Нужен компьютер: телефону не хватит памяти или клавиатуры.', 'It needs a computer: a phone lacks the memory or the keyboard.'),
  cardFree: bi('без загрузки', 'no download'),
  cardMb: bi('{mb} МБ загрузки', '{mb} MB download'),
  cardRam: bi('{ram} памяти', '{ram} of memory'),
  cardAny: bi('любое устройство', 'any device'),
  cardComputer: bi('компьютер', 'a computer'),
  k8sHow: bi('Как работать с кластером', 'Working with the cluster'),
  k8sImages: bi('Образы на узле', 'Images on the node'),
  where: bi('Где это работает', 'Where it works'),
  explainer: bi('Объяснялка', 'Explainer'),
};
