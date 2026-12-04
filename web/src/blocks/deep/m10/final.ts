// The last lesson of module 10: the module quiz (five items of four kinds,
// mixing the lessons: how the parts of the supply chain fit together) and the
// way to the module exam deep.exam.m10.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, src } from './sources';

export const FINAL_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.m10-parts',
    kind: 'match',
    prompt: bi('Сопоставьте часть цепочки поставок с вопросом, на который она отвечает', 'Match each part of the supply chain with the question it answers'),
    pairs: [
      { id: 'digest', left: bi('дайджест манифеста', 'the manifest digest'), right: bi('те ли это байты', 'are these the same bytes') },
      { id: 'index', left: bi('индекс образа', 'the image index'), right: bi('какой образ взять этому процессору', 'which image fits this processor') },
      { id: 'sig', left: bi('подпись', 'the signature'), right: bi('кто выпустил этот дайджест', 'who released this digest') },
      { id: 'sbom', left: 'SBOM', right: bi('что внутри образа', 'what is inside the image') },
      { id: 'policy', left: bi('политика допуска', 'the admission policy'), right: bi('можно ли запустить это в кластере', 'may this run in the cluster') },
    ],
    concepts: ['deep.digest', 'deep.image-index', 'deep.cosign', 'deep.sbom', 'deep.image-policy'],
  },
  {
    id: 'deep.q.m10-verify-cmd',
    kind: 'fill-command',
    prompt: bi(
      'Допишите команду так, чтобы она проверила, что образ подписан ключом из файла `ci.pub`. Журнала прозрачности нет.',
      'Complete the command so that it checks that the image is signed with the key in the file `ci.pub`. There is no transparency log.',
    ),
    template: 'cosign verify ___ registry.lab/shop/web@sha256:1a50…',
    answers: [
      'cosign verify --key ci.pub --insecure-ignore-tlog=true registry.lab/shop/web@sha256:1a50…',
      'cosign verify --key ci.pub --insecure-ignore-tlog registry.lab/shop/web@sha256:1a50…',
      'cosign verify --insecure-ignore-tlog=true --key ci.pub registry.lab/shop/web@sha256:1a50…',
      'cosign verify --insecure-ignore-tlog --key ci.pub registry.lab/shop/web@sha256:1a50…',
      'cosign verify --key=ci.pub --insecure-ignore-tlog=true registry.lab/shop/web@sha256:1a50…',
    ],
    misconceptions: [
      { match: 'cosign\\.key', why: bi('Проверяют открытым ключом. Закрытый ключ остаётся у того, кто подписывает.', 'Verification uses the public key. The private key stays with whoever signs.') },
      { match: '^cosign verify(?!.*insecure-ignore-tlog)', why: bi('Без `--insecure-ignore-tlog` cosign потребует запись в журнале прозрачности Rekor, которого здесь нет.', 'Without `--insecure-ignore-tlog` cosign requires an entry in the Rekor transparency log, which is not here.') },
    ],
    explain: bi(
      '`cosign verify --key` находит подписи образа среди ссылающихся на него артефактов, проверяет каждую открытым ключом и печатает утверждения, которые прошли проверку. Флаг `--insecure-ignore-tlog` нужен, когда подпись создана без записи в Rekor.',
      '`cosign verify --key` finds the image’s signatures among the artifacts that point at it, checks each with the public key and prints the statements that passed. The `--insecure-ignore-tlog` flag is needed when a signature was made without a Rekor entry.',
    ),
    concepts: ['deep.cosign'],
  },
  {
    id: 'deep.q.m10-ci-order',
    kind: 'bugfind',
    prompt: bi(
      'Задание CI собирает образ, подписывает его и выкатывает. После выката в кластере то и дело оказываются неподписанные сборки. В какой строке ошибка?',
      'A CI job builds an image, signs it and rolls it out. After rollouts unsigned builds keep turning up in the cluster. Which line has the bug?',
    ),
    code: 'docker build -t registry.lab/shop/web:1.4 .\ndocker push registry.lab/shop/web:1.4\ncosign sign --key env://COSIGN_KEY registry.lab/shop/web:1.4\nkubectl set image deploy/web web=registry.lab/shop/web:1.4',
    lang: 'sh',
    bug: [4],
    why: {
      1: bi('Сборка с тегом — обычный шаг, ошибка не в нём.', 'Building with a tag is an ordinary step; the bug is not here.'),
      2: bi('Отправка под тегом тоже обычный шаг. Дальше важно, чем называть результат.', 'Pushing under a tag is ordinary too. What matters next is how the result is named.'),
      3: bi('cosign превратит тег в дайджест и подпишет тот дайджест, на который тег указывает сейчас, предупредив об этом. Лучше подписывать по дайджесту, но подпись будет на правильной сборке, если тег не переехал за эти секунды.', 'cosign turns the tag into a digest and signs the digest the tag points at now, with a warning. Signing by digest is better, but the signature lands on the right build unless the tag moved during these seconds.'),
      4: bi('Под получает ссылку по тегу. Узел скачает то, на что тег укажет в момент скачивания, а это может быть уже следующая, неподписанная сборка. Выкатывать надо по дайджесту, который вернул `docker push` или `crane digest`.', 'The pod gets a reference by tag. The node pulls whatever the tag points at at pull time, and that may already be the next, unsigned build. Roll out by the digest that `docker push` or `crane digest` returned.'),
    },
    concepts: ['deep.digest', 'deep.cosign'],
  },
  mcq(
    'deep.q.m10-rebuild-verify',
    bi(
      'Образ `shop/web:1.4` подписан ключом CI. Потом CI пересобрал `1.4` и не подписал. Что покажет `cosign verify --key ci.pub registry.lab/shop/web:1.4`?',
      'The image `shop/web:1.4` is signed with the CI key. Then CI rebuilt `1.4` and did not sign it. What does `cosign verify --key ci.pub registry.lab/shop/web:1.4` show?',
    ),
    options(
      bi('Ошибку `no signatures found`: тег указывает на новую сборку, а подпись осталась у старого дайджеста.', 'The error `no signatures found`: the tag points at the new build, and the signature stayed with the old digest.'),
      [bi('Успешную проверку: подпись относится к тегу `1.4`.', 'A successful check: the signature belongs to the tag `1.4`.'), bi('Подпись относится к дайджесту. Тег cosign превращает в дайджест перед проверкой, а у новой сборки подписей нет.', 'A signature belongs to a digest. cosign turns the tag into a digest before checking, and the new build has no signatures.')],
      [bi('Предупреждение, что подпись устарела, и успешную проверку.', 'A warning that the signature is outdated, and a successful check.'), bi('Устаревших подписей у cosign нет: подпись либо есть у этого дайджеста, либо её нет.', 'cosign has no notion of an outdated signature: the digest either has a signature or it does not.')],
    ),
    ['deep.cosign', 'deep.registry'],
  ),
  mcq(
    'deep.q.m10-gate-pin',
    bi('Зачем вебхук проверки подписей вписывает в под дайджест, а не ограничивается ответом `allowed: true`?', 'Why does a signature-checking webhook write the digest into the pod instead of just answering `allowed: true`?'),
    options(
      bi('Чтобы узел скачал тот образ, подпись которого проверена, даже если тег переедет до скачивания.', 'So that the node pulls the image whose signature was checked, even if the tag moves before the pull.'),
      [bi('Чтобы образ скачивался быстрее.', 'So that the image downloads faster.'), bi('Скорость скачивания от этого не зависит: и по тегу, и по дайджесту узел качает те же слои.', 'Download speed does not depend on it: by tag or by digest the node pulls the same layers.')],
      [bi('Потому что API-сервер не сохраняет поды с тегами.', 'Because the API server does not store pods with tags.'), bi('Поды с тегами API-сервер сохраняет без вопросов. Дайджест нужен узлу, а не API-серверу.', 'The API server stores pods with tags without any question. The node needs the digest, not the API server.')],
    ),
    ['deep.image-policy', 'deep.digest'],
  ),
];

export const final: Lesson = {
  id: 'deep.m10.final',
  block: 'deep',
  title: bi('Итоги модуля: квиз и экзамен', 'Module review: quiz and exam'),
  summary: bi(
    'Квиз модуля проверяет, как дайджест, индекс, подпись, SBOM и политика допуска складываются в одну цепочку от сборки до узла, а экзамен — что вы умеете восстановить её на настоящей машине после тяжёлой ночи.',
    'The module quiz checks how the digest, the index, the signature, the SBOM and the admission policy add up to one chain from the build to the node, and the exam checks that you can restore it on a real machine after a rough night.',
  ),
  introduces: [],
  uses: ['deep.digest', 'deep.image-index', 'deep.cosign', 'deep.sbom', 'deep.image-policy', 'deep.registry'],
  tier: 'core',
  minutes: 10,
  sources: src([M.manifest, M.cosignVerify, M.webhooks]),
  sections: [
    {
      id: 'intro',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Модуль закончен. Квиз ниже состоит из пяти заданий и занимает около десяти минут. Он проверяет не отдельный урок, а цепочку целиком: на какой вопрос отвечает каждая её часть, как проверить подпись одной командой, где ошибается задание CI, что станет с подписью после пересборки и зачем вебхук вписывает дайджест в под.',
        'The module is done. The quiz below has five items and takes about ten minutes. It checks not a single lesson but the whole chain: which question each part answers, how to verify a signature with one command, where a CI job goes wrong, what happens to a signature after a rebuild and why the webhook writes the digest into the pod.',
      ),
    },
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Квиз модуля', 'Module quiz'), items: FINAL_QUIZ.map((q) => q.id) },
    {
      id: 'exam',
      kind: 'callout',
      step: 'review',
      tone: 'note',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'На [экзамене модуля](#/exam/deep.exam.m10) вы приводите в порядок реестр после тяжёлой ночи: кто-то перезаписал тег, ключ CI мог утечь, а команда тем временем выпускает новый сервис. Задачи решаются на настоящей машине Linux в браузере с реестром, cosign, crane и вебхуком допуска. На экзамен отведено 45 минут, и время только записывается в протокол. Экзамен засчитан, если набрано 70 баллов из 100 и решены обе обязательные задачи. Подсказок нет, справка открыта, а пересдача с другими вариантами открывается через сутки.',
        'In [the module exam](#/exam/deep.exam.m10) you put a registry in order after a rough night: someone overwrote a tag, the CI key may have leaked, and the team meanwhile is releasing a new service. The tasks are solved on a real Linux machine in the browser with a registry, cosign, crane and an admission webhook. The exam takes 45 minutes, and the time only goes into the record. It passes with 70 points of 100 and both required tasks solved. There are no hints, the help is open, and a retake with other variants opens after a day.',
      ),
    },
  ],
};
