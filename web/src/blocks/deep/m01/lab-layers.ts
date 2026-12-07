// Homework 6 «Образ из слоёв руками» (text-3.ru.md, deep.hw.layers →
// deep.m01.lab-layers).
//
// Platform contract (scripts/lab-deep/setup.sh): the base layer /lab/img/base
// has BusyBox with its applet links, /etc/motd and /etc/issue; /c is tmpfs
// for upper and work directories (the root is 9p, which overlayfs cannot
// write to).
//
// The learner's layers stay in /root/layers as the condition says. The 9p
// root accepts `mknod c 0 0` and reports the device as 0:0, and overlayfs
// takes it as a whiteout in a lower layer: checked on the real machine by
// deep-reallab-v86.test.ts.
//
// The checks find the merged root by its lowerdir in /proc/self/mountinfo,
// `/root/layers/config:/root/layers/tools:/lab/img/base`, and run
// `chroot <merged> /usr/local/bin/hello` from the service channel.

import { bi, type Bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import type { LabProbe } from '../../linux/reallab/spec';
import { S, src } from '../sources';
import { HOST, deepLab, hostMachine, tag, tags, type DeepGoal } from '../lab';
import { lab, practiceLesson } from '../practice';

const BASE = '/lab/img/base';
const TOOLS = '/root/layers/tools';
const CONFIG = '/root/layers/config';
const LOWER = `${CONFIG}:${TOOLS}:${BASE}`;
const HELLO = 'hello from my layer';

const PROBE = `for l in $(awk '{ for (i = 7; i <= NF; i++) if ($i == "-") { if ($(i + 1) == "overlay") { n = split($(i + 3), o, ","); for (j = 1; j <= n; j++) if (o[j] ~ /^lowerdir=/) print $5 "|" substr(o[j], 10) } break } }' /proc/self/mountinfo); do
  echo "@lower \${l#*|}"
  [ "\${l#*|}" = "${LOWER}" ] && m=\${l%%|*}
done
[ -n "\${m:-}" ] || { echo "@nomerged"; m=; }
if [ -n "$m" ]; then
  echo "@merged $m"
  echo "@hello $(chroot $m /usr/local/bin/hello 2>&1 | head -n 1)"
  echo "@motd $(head -n 1 $m/etc/motd 2>/dev/null)"
  [ -e $m/etc/issue ] && echo "@issue yes" || echo "@issue no"
fi
echo "@basemotd $(head -n 1 ${BASE}/etc/motd 2>/dev/null)"
[ -f ${BASE}/etc/motd ] && [ -f ${BASE}/etc/issue ] && echo "@base ok" || echo "@base broken"
echo "@wh $(stat -c '%F %t %T' ${CONFIG}/etc/issue 2>/dev/null)"`;

const PROBES: LabProbe[] = [{ id: 'layers', on: HOST, cmd: PROBE }];

const L = 'layers';
const merged = (f: Facts) => tag(f, L, 'merged');
const say = (ru: string, en: string): Bi => bi(ru, en);

const NO_MERGED = {
  if: (f: Facts) => !merged(f),
  say: say(
    `Корня из трёх слоёв на машине нет: overlay с нижними слоями \`${LOWER}\` не смонтирован.`,
    `There is no root of three layers on the machine: no overlay with the lower layers \`${LOWER}\` is mounted.`,
  ),
};

export const LAYERS_TASKS: DeepGoal[] = [
  {
    id: 'overlay',
    prompt: bi('Корень смонтирован как overlay из трёх нижних слоёв: сверху лежит `config`, под ним `tools`, внизу `base`.', 'The root is mounted as an overlay of three lower layers: `config` on top, `tools` under it and `base` at the bottom.'),
    reads: [L],
    check: {
      when: (f) => !!merged(f),
      fail: [
        {
          if: (f) => !merged(f) && tags(f, L, 'lower').some((l) => l.split(':').sort().join(':') === LOWER.split(':').sort().join(':')),
          say: say(
            'Overlay из ваших трёх слоёв смонтирован, но слои перечислены не в том порядке: первым в `lowerdir` идёт верхний из нижних слоёв, последним — базовый.',
            'An overlay of your three layers is mounted, but the layers are listed in the wrong order: the topmost lower layer comes first in `lowerdir`, the base layer last.',
          ),
        },
        NO_MERGED,
      ],
    },
  },
  {
    id: 'hello',
    prompt: bi('В собранном корне команда `/usr/local/bin/hello` запускается и печатает `hello from my layer`.', 'In the assembled root, `/usr/local/bin/hello` runs and prints `hello from my layer`.'),
    reads: [L],
    check: {
      when: (f) => tag(f, L, 'hello') === HELLO,
      fail: [
        NO_MERGED,
        { if: (f) => /denied/i.test(tag(f, L, 'hello')), say: say('Файл `/usr/local/bin/hello` не исполняемый: дайте ему право на исполнение.', 'The file `/usr/local/bin/hello` is not executable: give it the execute permission.') },
      ],
    },
  },
  {
    id: 'motd',
    prompt: bi('В собранном корне файл `/etc/motd` содержит ваш текст, а не текст из слоя `base`.', 'In the assembled root, `/etc/motd` holds your text, not the text from the `base` layer.'),
    reads: [L],
    check: {
      when: (f) => !!merged(f) && tag(f, L, 'motd') !== '' && tag(f, L, 'motd') !== tag(f, L, 'basemotd'),
      fail: [NO_MERGED, { if: (f) => tag(f, L, 'motd') === tag(f, L, 'basemotd'), say: say('В корне по-прежнему `/etc/motd` из базового слоя.', 'The root still has `/etc/motd` from the base layer.') }],
    },
  },
  {
    id: 'issue',
    prompt: bi('В собранном корне файла `/etc/issue` нет.', 'There is no `/etc/issue` in the assembled root.'),
    reads: [L],
    after: true,
    check: { when: (f) => !!merged(f) && tag(f, L, 'issue') === 'no', fail: [NO_MERGED] },
  },
  {
    id: 'whiteout',
    prompt: bi('Файл `/etc/issue` удалён в слое `config` так же, как это делает overlayfs: на его месте лежит заглушка, символьное устройство с номерами 0, 0.', 'The file `/etc/issue` is deleted in the `config` layer the way overlayfs does it: in its place lies a whiteout, a character device with numbers 0, 0.'),
    reads: [L],
    check: {
      when: (f) => tag(f, L, 'wh') === 'character special file 0 0',
      fail: [
        { if: (f) => tag(f, L, 'wh') === '', say: say('В слое `/root/layers/config` нет файла `etc/issue`.', 'There is no file `etc/issue` in the layer `/root/layers/config`.') },
        { if: (f) => !/^character special file/.test(tag(f, L, 'wh')), say: say('`etc/issue` в слое config — не символьное устройство.', '`etc/issue` in the config layer is not a character device.') },
      ],
    },
    hints: { H1: bi('Заглушку создаёт команда `mknod <путь> c 0 0`.', 'The command `mknod <path> c 0 0` creates the whiteout.') },
  },
  {
    id: 'base',
    prompt: bi('Слой `base` не изменился: оба файла, `/etc/motd` и `/etc/issue`, в нём на месте.', 'The `base` layer is unchanged: both files, `/etc/motd` and `/etc/issue`, are still in it.'),
    reads: [L],
    after: true,
    check: {
      when: (f) => tag(f, L, 'base') === 'ok',
      fail: [{ if: (f) => tag(f, L, 'base') !== 'ok', say: say('В базовом слое `/lab/img/base` пропал `/etc/motd` или `/etc/issue`: базовый слой менять нельзя.', '`/etc/motd` or `/etc/issue` is gone from the base layer `/lab/img/base`: the base layer must not change.') }],
    },
  },
];

export const LAYERS_LAB = deepLab({
  id: 'hw.layers',
  machines: [hostMachine(bi('хост', 'the host'))],
  probes: PROBES,
  tasks: LAYERS_TASKS,
});

export const hwLayers = practiceLesson({
  id: 'deep.m01.lab-layers',
  summary: bi(
    'Корень контейнера из трёх слоёв, два из которых вы собираете сами: свой скрипт, заменённый файл и файл, удалённый заглушкой.',
    'A container root from three layers, two of which you build yourself: your own script, a replaced file and a file deleted with a whiteout.',
  ),
  title: bi('Лабораторная: собрать образ из слоёв вручную', 'Lab: build an image from layers by hand'),
  minutes: 40,
  theory: { slug: 'rootfs', title: bi('Своё дерево монтирования и корень из образа', 'The container’s own mount tree and its root filesystem') },
  intro: bi(
    'Соберите корень контейнера из трёх слоёв: `/lab/img/base`, своего слоя `/root/layers/tools`, в который вы положите скрипт `/usr/local/bin/hello`, печатающий `hello from my layer`, и своего слоя `/root/layers/config`, в котором файл `/etc/motd` заменён на ваш текст, а файл `/etc/issue` удалён. Удаление в слое делается так же, как его записывает overlayfs, то есть заглушкой. Смонтируйте корень с пустым верхним слоем и запустите в нём `hello`.',
    'Build a container root from three layers: `/lab/img/base`, your own layer `/root/layers/tools`, into which you put a script `/usr/local/bin/hello` that prints `hello from my layer`, and your own layer `/root/layers/config`, in which the file `/etc/motd` is replaced with your text and the file `/etc/issue` is deleted. A deletion in a layer is made the same way overlayfs records it, that is, with a whiteout. Mount the root with an empty upper layer and run `hello` in it.',
  ),
  sources: src([S.overlayfs, S.mountNs, S.chroot], [S.overlayfs, S.ruChrootWiki, S.mountNs]),
  sections: [lab('lab', LAYERS_LAB)],
});
