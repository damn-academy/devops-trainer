// Presenter layer of lesson deep.rootfs (session 2, with deep.pid1).

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const ROOTFS_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  halves: {
    minutes: 1,
    note: bi(
      'Нарисуйте на доске две половины урока: слева «слои образа → один каталог», справа «каталог → корень процесса». К этой картинке удобно возвращаться при переходе ко второй половине.',
      'Draw the two halves of the lesson on the board: on the left “image layers → one directory”, on the right “directory → the process’s root”. It helps to come back to this picture when you move to the second half.',
    ),
  },
  overlay: {
    minutes: 3,
    note: bi(
      'Аналогию с плёнками на проекторе удобно показать руками: положите друг на друга два листа, на верхнем часть текста закрашена. Так видно, почему верхний слой закрывает нижний.',
      'The overhead-projector analogy is easy to show by hand: lay two sheets on top of each other, with part of the text painted over on the top one. This shows why the upper layer hides the lower one.',
    ),
  },
  'try-layers': {
    minutes: 4,
    note: bi('Сюда входит загрузка машины урока, около минуты.', 'This includes booting the lesson machine, about a minute.'),
  },
  'try-mount': {
    minutes: 4,
    note: bi(
      'Частая ошибка — порядок слоёв в `lowerdir`: первым пишут верхний из нижних слоёв, то есть `/lab/img/app`, и только потом `/lab/img/base`.',
      'A common mistake is the order of layers in `lowerdir`: the topmost lower layer comes first, that is `/lab/img/app`, and only then `/lab/img/base`.',
    ),
  },
  cow: {
    minutes: 2,
    note: bi(
      'Свяжите копирование при записи с практикой: первая запись в большой файл образа, например в базу данных, лежащую в образе, медленная. Поэтому такие данные хранят в томах.',
      'Tie copy-on-write to practice: the first write to a large file of the image, such as a database shipped inside the image, is slow. This is why such data is kept in volumes.',
    ),
  },
  'try-cow': {
    minutes: 3,
    answer: bi(
      'В `/c/upper/etc` появились обычный файл `motd`, скопированный целиком, и заглушка `issue`: символьное устройство с номерами 0, 0. В `/lab/img/base/etc` оба файла остались прежними.',
      'In `/c/upper/etc` there is now a regular file `motd`, copied in full, and a placeholder `issue`: a character device with numbers 0, 0. Both files in `/lab/img/base/etc` stay unchanged.',
    ),
  },
  'look-intro': { minutes: 1 },
  look: {
    minutes: 3,
    note: bi(
      'Покажите на модели три действия: изменение файла из нижнего слоя (копия наверх), удаление (заглушка в верхнем слое) и кнопку «Пересоздать контейнер», после которой верхний слой пуст.',
      'Show three actions on the model: changing a file from a lower layer (a copy goes up), deleting one (a placeholder in the upper layer) and the “Recreate the container” button, after which the upper layer is empty.',
    ),
    skip: bi(
      'Пропустите модель: задание `try-cow` показало то же самое на настоящей машине.',
      'If short of time, skip the model: the `try-cow` task showed the same on a real machine.',
    ),
  },
  'quiz-overlay': {
    minutes: 2,
    answer: bi(
      'Удалённый файл остался в нижнем слое, а в верхнем слое появилась заглушка, которая скрывает его в `merged`. Первая запись в большой файл медленная, потому что overlayfs сначала копирует его наверх целиком.',
      'The deleted file stayed in the lower layer, and a placeholder appeared in the upper layer that hides it in `merged`. The first write to a large file is slow because overlayfs first copies the whole file up.',
    ),
  },
  mnt: {
    minutes: 3,
    note: bi(
      'Попросите слушателей выполнить `findmnt` на машине урока и найти в выводе корень `/` и `/proc`: так понятие точки монтирования ляжет на настоящий вывод.',
      'Ask the learners to run `findmnt` on the lesson machine and find the root `/` and `/proc` in the output: that way the idea of a mount point lands on real output.',
    ),
  },
  rootfs: {
    minutes: 2,
    note: bi(
      'Это переход ко второй половине урока. Вернитесь к картинке на доске и покажите правую половину: каталог, собранный overlayfs, становится корнем процесса.',
      'This is the turn to the second half of the lesson. Go back to the picture on the board and show its right half: the directory overlayfs assembled becomes the process’s root.',
    ),
  },
  'pivot-conditions': {
    minutes: 1,
    note: bi(
      'Три условия pivot_root понадобятся в следующем задании. Попросите слушателей записать их или держать порцию открытой.',
      'The three conditions of pivot_root are needed in the next task. Ask learners to write them down or keep the portion open.',
    ),
  },
  'look-mounts-intro': { minutes: 1 },
  'look-mounts': {
    minutes: 3,
    note: bi(
      'Проиграйте pivot_root до конца, затем переключите на chroot и покажите, что побег через `/proc/1/root` удаётся. Режимы распространения не разбирайте: они в части «Подробнее».',
      'Play pivot_root to the end, then switch to chroot and show that the escape through `/proc/1/root` works. Do not go into the propagation modes: they are in the “More detail” part.',
    ),
  },
  'try-pivot': {
    minutes: 6,
    note: bi(
      'Самое длинное задание занятия. Если зал отстаёт, покажите на проекторе команды из второй подсказки и разберите порядок шагов по следующему вопросу.',
      'The longest task of the session. If the room falls behind, show the commands from the second hint on the projector and go through the order of the steps with the next question.',
    ),
    answer: bi(
      'После смены корня `cat /etc/os-release` печатает систему образа, а не хоста, и в `findmnt` внутри нет `/.oldroot`.',
      'After the root changes, `cat /etc/os-release` prints the image’s system, not the host’s, and `findmnt` inside shows no `/.oldroot`.',
    ),
  },
  'quiz-pivot': {
    minutes: 2,
    answer: bi(
      'Порядок: новое пространство имён монтирования, `mount --bind` нового корня самого на себя, каталог для старого корня внутри него, `pivot_root`, переход в `/` и `umount -l`. Вызов pivot_root лучше chroot, потому что меняет корень у всего пространства имён, и после отмонтирования старого корня путей к файлам хоста не остаётся.',
      'The order: a new mount namespace, `mount --bind` of the new root onto itself, a directory for the old root inside it, `pivot_root`, a change to `/` and `umount -l`. The pivot_root call is better than chroot because it changes the root of the whole namespace, and once the old root is unmounted no paths to the host’s files remain.',
    ),
  },
  'try-escape': {
    minutes: 3,
    answer: bi(
      'В `/proc/1/root/` видна корневая файловая система хоста, в том числе каталог `/lab`, которого в образе нет.',
      'In `/proc/1/root/` you see the host’s root filesystem, including the `/lab` directory, which the image does not have.',
    ),
    skip: bi(
      'Задание только для уровня «Опытный», поэтому скажите одной фразой, что из chroot процесс с правами root выходит через `/proc/1/root`, а после pivot_root такого пути нет.',
      'The task is for the Experienced level only. If short of time, say in one sentence that a process running as root gets out of a chroot through `/proc/1/root`, while after pivot_root there is no such path.',
    ),
  },
  summary: { minutes: 1 },
  'mnt-propagation': { minutes: 2 },
  'chroot-escape': { minutes: 1 },
  'd-overlay-intro': { minutes: 1 },
  'd-overlay': { minutes: 2 },
  'd-mount-ns-intro': { minutes: 1 },
  'd-mount-ns': { minutes: 3 },
};
