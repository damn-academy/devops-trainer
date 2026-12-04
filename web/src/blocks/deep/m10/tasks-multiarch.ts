// Tasks of lesson 3 «Один тег для разных процессоров» (deep.multiarch). The
// registry holds shop/tool:1.0, an index of three images (linux/386, amd64,
// arm64), each with one tiny static program `/hello` that prints `hello from
// linux/<arch>`. The lab machine is 32-bit x86 (uname -m: i686), so linux/386
// is its platform: the amd64 and arm64 programs do not run on it.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { anyOut, deepLab, tag, tags, type DeepGoal } from '../lab';
import { ansLine, ociMachine, printed } from './machine';

const P = 'tool';
const plat = (f: Facts, a: string) => (tags(f, P, 'p').find((l) => l.startsWith(`${a} `)) ?? '').split(' ')[1] ?? '';
const prog = (f: Facts, a: string) => tag(f, P, `h${a}`);
const got = (f: Facts) => tags(f, P, 'got');

export const MULTIARCH_TASKS: DeepGoal[] = [
  {
    id: 'index',
    prompt: bi(
      'Посмотрите, что реестр отдаёт по тегу `registry.lab/shop/tool:1.0`: выведите манифест командой `crane manifest`.',
      'See what the registry returns for the tag `registry.lab/shop/tool:1.0`: print the manifest with `crane manifest`.',
    ),
    concepts: ['deep.image-index'],
    reads: [P],
    term: true,
    check: { when: (f) => !!plat(f, 'arm64') && printed(f, plat(f, 'arm64')) && anyOut(f, /"manifests"/) },
  },
  {
    id: 'which',
    prompt: bi(
      'Выясните, какая архитектура у процессора учебной машины, и запишите в файл `/root/tool.digest` дайджест того образа из индекса, который containerd выбрал бы на этой машине.',
      'Find out the processor architecture of the lab machine and write into the file `/root/tool.digest` the digest of the image from the index that containerd would pick on this machine.',
    ),
    concepts: ['deep.image-index'],
    reads: [P],
    check: {
      when: (f) => !!plat(f, '386') && tag(f, P, 'ans') === plat(f, '386'),
      fail: [
        { if: (f) => tag(f, P, 'ans') === plat(f, 'amd64'), say: bi('Это образ для amd64, а учебная машина 32-разрядная: `uname -m` показывает `i686`, и её платформа в индексе называется `linux/386`.', 'This is the image for amd64, while the lab machine is 32-bit: `uname -m` shows `i686`, and its platform in the index is called `linux/386`.') },
        { if: (f) => !!tag(f, P, 'ans') && !tag(f, P, 'ans').startsWith('sha256:'), say: bi('В файле должен быть дайджест вида `sha256:…` целиком.', 'The file must hold a whole digest of the form `sha256:…`.') },
      ],
    },
    hints: {
      H1: bi('`uname -m` называет архитектуру ядра. Платформы в индексе записаны так же, как в Go: `386`, `amd64`, `arm64`.', '`uname -m` names the kernel’s architecture. Platforms in the index are written the Go way: `386`, `amd64`, `arm64`.'),
      H2: bi('`crane digest --platform linux/386 registry.lab/shop/tool:1.0 > /root/tool.digest`', '`crane digest --platform linux/386 registry.lab/shop/tool:1.0 > /root/tool.digest`'),
    },
  },
  {
    id: 'foreign',
    prompt: bi(
      'Распакуйте файловую систему образа для `linux/arm64` в каталог `/root/arm64` и запустите из него программу `/root/arm64/hello`.',
      'Unpack the filesystem of the `linux/arm64` image into the directory `/root/arm64` and run the program `/root/arm64/hello` from it.',
    ),
    concepts: ['deep.image-index'],
    reads: [P],
    term: true,
    check: {
      when: (f) => !!prog(f, 'arm64') && got(f).includes(prog(f, 'arm64')) && anyOut(f, /Exec format error|cannot execute binary file/),
      fail: [{ if: (f) => !got(f).includes(prog(f, 'arm64')), say: bi('Программы из образа для arm64 в `/root` ещё нет.', 'The program from the arm64 image is not in `/root` yet.') }],
    },
    hints: {
      H1: bi('`crane export` с флагом `--platform` выгружает файлы образа нужной платформы одним архивом tar.', '`crane export` with the `--platform` flag writes the files of the image for a given platform as one tar archive.'),
      H2: bi('`mkdir -p /root/arm64 && crane export --platform linux/arm64 registry.lab/shop/tool:1.0 - | tar -x -C /root/arm64`', '`mkdir -p /root/arm64 && crane export --platform linux/arm64 registry.lab/shop/tool:1.0 - | tar -x -C /root/arm64`'),
    },
  },
  {
    id: 'native',
    prompt: bi(
      'Сделайте то же с образом для платформы учебной машины: распакуйте его в `/root/native` и запустите `hello`.',
      'Do the same with the image for the lab machine’s platform: unpack it into `/root/native` and run `hello`.',
    ),
    concepts: ['deep.image-index'],
    reads: [P],
    term: true,
    check: { when: (f) => !!prog(f, '386') && got(f).includes(prog(f, '386')) && anyOut(f, /hello from linux\/386/) },
    explain: bi(
      'Ядро запускает только программы в машинном коде своего процессора, а контейнер — обычный процесс на этом ядре. Поэтому один тег для разных процессоров держит индекс, а не одна универсальная программа: containerd выбирает из индекса образ своей платформы, и узел arm64 скачивает только слои для arm64.',
      'The kernel runs only programs in its own processor’s machine code, and a container is an ordinary process on that kernel. That is why one tag for different processors is carried by an index and not by one universal program: containerd picks the image of its own platform from the index, and an arm64 node downloads only the arm64 layers.',
    ),
  },
];

export const MULTIARCH_LAB = deepLab({
  id: 'multiarch',
  machines: [ociMachine(['tool'])],
  probes: [
    {
      id: P,
      on: 'host',
      cmd: [
        'i=$(lab-oci tag shop/tool 1.0); echo "@index $i"',
        '[ -n "$i" ] && lab-oci blob $i | jq -r \'.manifests[] | "@p \\(.platform.architecture) \\(.digest)"\'',
        ansLine('ans', '/root/tool.digest'),
        'for a in 386 amd64 arm64; do echo "@h$a $(sha256sum < /usr/libexec/dt/m10/hello-$a | cut -d" " -f1)"; done',
        'find /root -name hello -type f 2>/dev/null | while read f; do echo "@got $(sha256sum < "$f" | cut -d" " -f1)"; done',
      ].join('\n'),
    },
  ],
  tasks: MULTIARCH_TASKS,
});

