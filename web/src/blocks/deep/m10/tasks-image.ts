// Tasks of lesson 1 «Из чего состоит образ: манифест, конфиг и дайджест»
// (deep.oci-image). The image shop/web:1.4 lies on disk as an OCI layout in
// /root/web (index.json and blobs/sha256), pulled from registry.lab by the
// setup; its layers are the layers /lab/img/base and /lab/img/app of module 1.
// The learner walks index → manifest → config and layers with cat, jq, tar and
// sha256sum, then changes one byte of a copy of the manifest.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { anyOut, deepLab, tag, tags, type DeepGoal } from '../lab';
import { hex, ociMachine, printed } from './machine';

const P = 'img';
const m = (f: Facts) => hex(tag(f, P, 'm'));
const cfg = (f: Facts) => hex(tag(f, P, 'c'));
const layers = (f: Facts) => tags(f, P, 'l').map(hex);
/** `@copy <sha256> <bytes that differ> <size> <size of the original>` of /root/m.json. */
const copy = (f: Facts) => tag(f, P, 'copy').split(' ');

export const IMAGE_TASKS: DeepGoal[] = [
  {
    id: 'walk',
    prompt: bi(
      'В каталоге `/root/web` лежит образ `shop/web:1.4` в формате OCI. Прочитайте `index.json` и по дайджесту из него выведите манифест образа: это файл в `blobs/sha256` с тем же именем.',
      'The directory `/root/web` holds the image `shop/web:1.4` in the OCI format. Read `index.json` and, by the digest in it, print the image manifest: it is the file in `blobs/sha256` with the same name.',
    ),
    concepts: ['deep.oci-manifest'],
    reads: [P],
    term: true,
    check: {
      // The manifest was printed: its config digest and its layer list appear only there.
      when: (f) => !!cfg(f) && printed(f, cfg(f)) && anyOut(f, /"layers"/),
      fail: [{ if: (f) => anyOut(f, /"manifests"/) && !anyOut(f, /"layers"/), say: bi('Это `index.json`: он только указывает на манифест. Возьмите дайджест из поля `digest` без приставки `sha256:` и выведите файл `blobs/sha256/<эти знаки>`.', 'This is `index.json`: it only points at the manifest. Take the digest from the `digest` field without the `sha256:` prefix and print the file `blobs/sha256/<those characters>`.') }],
    },
    hints: {
      H1: bi('Файлы в `blobs/sha256` называются по шестнадцатеричной части дайджеста.', 'The files in `blobs/sha256` are named by the hexadecimal part of the digest.'),
      H2: bi('`cd /root/web && jq . index.json`, затем `jq . blobs/sha256/<дайджест манифеста без sha256:>`', '`cd /root/web && jq . index.json`, then `jq . blobs/sha256/<manifest digest without sha256:>`'),
    },
  },
  {
    id: 'config',
    prompt: bi(
      'По манифесту найдите конфиг образа и выясните из него две вещи: какую программу запустит контейнер и для какой архитектуры процессора собран образ.',
      'Find the image config through the manifest and learn two things from it: which program the container will start and which processor architecture the image is built for.',
    ),
    concepts: ['deep.oci-manifest'],
    reads: [P],
    term: true,
    check: { when: (f) => anyOut(f, /"Entrypoint":\s*\[\s*"\/app\/server"/) && anyOut(f, /"architecture":\s*"386"/) },
    hints: {
      H1: bi('Дайджест конфига записан в манифесте в поле `config.digest`.', 'The config digest is in the manifest’s `config.digest` field.'),
      H2: bi('`jq . blobs/sha256/<дайджест конфига без sha256:>`: смотрите поля `architecture` и `config.Entrypoint`.', '`jq . blobs/sha256/<config digest without sha256:>`: look at the fields `architecture` and `config.Entrypoint`.'),
    },
  },
  {
    id: 'layer',
    prompt: bi(
      'Слой образа представляет собой архив tar, сжатый gzip. Выведите список файлов верхнего слоя, последнего в списке `layers`, и сравните его с каталогом `/lab/img/app` из первого модуля.',
      'An image layer is a tar archive compressed with gzip. List the files of the top layer, the last one in the `layers` list, and compare it with the directory `/lab/img/app` from module 1.',
    ),
    concepts: ['deep.layer'],
    reads: [P],
    term: true,
    check: { when: (f) => layers(f).length > 0 && anyOut(f, /(^|\s)\.?\/?www\/index\.html/m) && anyOut(f, /(^|\s)\.?\/?app\/server/m) && anyOut(f, /(^|\s)\.?\/?etc\/motd/m) },
    hints: { H1: bi('`tar -tzf` выводит список файлов сжатого архива.', '`tar -tzf` lists the files of a compressed archive.') },
  },
  {
    id: 'digest',
    prompt: bi(
      'Проверьте, что имя файла манифеста и есть хеш SHA-256 его байтов: посчитайте хеш файла манифеста.',
      'Check that the manifest file’s name is the SHA-256 hash of its bytes: compute the hash of the manifest file.',
    ),
    concepts: ['deep.digest'],
    reads: [P],
    term: true,
    check: { when: (f) => !!m(f) && anyOut(f, new RegExp(`^${m(f)}\\s`, 'm')) },
    hints: { H1: bi('`sha256sum <файл>` печатает хеш и имя файла.', '`sha256sum <file>` prints the hash and the file name.') },
  },
  {
    id: 'avalanche',
    prompt: bi(
      'Скопируйте манифест в `/root/m.json`, замените в копии одну цифру в поле `size` любого слоя другой цифрой и посчитайте хеш копии. Сравните его с дайджестом манифеста.',
      'Copy the manifest to `/root/m.json`, replace one digit in the `size` field of any layer with another digit in the copy, and compute the copy’s hash. Compare it with the manifest’s digest.',
    ),
    concepts: ['deep.digest'],
    reads: [P],
    term: true,
    check: {
      when: (f) => {
        const [h, diff, size, orig] = copy(f);
        return !!h && Number(diff) >= 1 && Number(diff) <= 2 && size === orig && printed(f, h);
      },
      fail: [
        { if: (f) => !tag(f, P, 'copy'), say: bi('Файла `/root/m.json` ещё нет.', 'There is no file `/root/m.json` yet.') },
        { if: (f) => copy(f)[1] === '0', say: bi('Копия совпадает с манифестом байт в байт: поменяйте одну цифру.', 'The copy matches the manifest byte for byte: change one digit.') },
        { if: (f) => Number(copy(f)[1]) > 2 || copy(f)[2] !== copy(f)[3], say: bi('Копия отличается от манифеста больше чем одной цифрой. Скопируйте манифест заново и замените одну цифру, не меняя длину файла.', 'The copy differs from the manifest by more than one digit. Copy the manifest again and replace exactly one digit without changing the file’s length.') },
        { if: (f) => !printed(f, copy(f)[0]), say: bi('Копия изменена, теперь посчитайте её хеш.', 'The copy is changed; now compute its hash.') },
      ],
    },
    hints: { H1: bi('Одну цифру удобно заменить в редакторе (`vi` или `nano`) или командой `sed` с номером вхождения.', 'One digit is easy to replace in an editor (`vi` or `nano`) or with `sed` and an occurrence number.') },
    explain: bi(
      'Один изменённый байт дал хеш, в котором не совпадает почти ни один знак с прежним. Реестр, получив такой манифест под старым дайджестом, отверг бы его, а под новым дайджестом это уже другой образ. Поэтому дайджест одновременно и имя образа, и проверка того, что образ не подменили по дороге.',
      'One changed byte gave a hash in which almost no character matches the old one. A registry given such a manifest under the old digest would reject it, and under a new digest it is already another image. That is why the digest is both the image’s name and the check that the image was not swapped on the way.',
    ),
  },
];

export const IMAGE_LAB = deepLab({
  id: 'oci-image',
  machines: [ociMachine(['web', 'layout'])],
  probes: [
    {
      id: P,
      on: 'host',
      cmd: [
        'cd /root/web 2>/dev/null || exit 0',
        'b() { cat blobs/sha256/${1#sha256:}; }',
        'm=$(jq -r ".manifests[0].digest" index.json); echo "@m $m"',
        'echo "@c $(b $m | jq -r .config.digest)"',
        'b $m | jq -r ".layers[].digest" | sed "s/^/@l /"',
        'if [ -s /root/m.json ]; then o=blobs/sha256/${m#sha256:}; echo "@copy $(sha256sum < /root/m.json | cut -d" " -f1) $(cmp -l $o /root/m.json 2>/dev/null | wc -l) $(wc -c < /root/m.json) $(wc -c < $o)"; fi',
      ].join('\n'),
    },
  ],
  tasks: IMAGE_TASKS,
});
