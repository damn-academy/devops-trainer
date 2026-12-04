// The final lesson of module 8, deep.m08.final: the module quiz (design/10
// §4.1: 4–6 items of at least two types, an application item) and the link
// to the module exam (exam.ts).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { text } from './shared';

export const FINAL_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.m08-who-writes',
    kind: 'match',
    prompt: bi('Сопоставьте поле объекта Website с тем, кто его пишет.', 'Match each field of a Website object with who writes it.'),
    pairs: [
      { id: 'spec', left: '`spec.replicas`', right: bi('человек или конвейер', 'a person or a pipeline') },
      { id: 'gen', left: '`metadata.generation`', right: bi('API-сервер при правке spec', 'the API server on a spec change') },
      { id: 'cond', left: '`status.conditions`', right: bi('оператор через подресурс status', 'the operator through the status subresource') },
      { id: 'del', left: '`metadata.deletionTimestamp`', right: bi('API-сервер при удалении объекта с finalizer', 'the API server on deleting an object with a finalizer') },
    ],
    concepts: ['deep.status-subresource', 'deep.observed-generation', 'deep.finalizer'],
  },
  {
    id: 'deep.q.m08-lift-finalizer',
    kind: 'fill-command',
    prompt: bi('Оператора больше нет, а внешнюю запись уже убрали руками. Снимите все finalizer с Website `blog`, чтобы он удалился.', 'The operator is gone, and the external record has already been removed by hand. Remove all finalizers from Website `blog` so that it is deleted.'),
    template: "kubectl patch website blog --type=merge -p '___'",
    answers: ['{"metadata":{"finalizers":null}}', '{"metadata":{"finalizers":[]}}'],
    misconceptions: [
      { match: '{"metadata":{"deletionTimestamp":null}}', why: bi('Отметку об удалении ставит и снимает только сервер. Объект держит список finalizers, его и нужно опустошить.', 'Only the server sets and clears the deletion mark. The object is held by the finalizers list, and that list must be emptied.') },
    ],
    concepts: ['deep.finalizer'],
  },
  mcq(
    'deep.q.m08-wait-generation',
    bi('Конвейер меняет образ в Website `blog` и сразу выполняет `kubectl wait website/blog --for=condition=Ready`. Команда возвращается мгновенно, а сайт ещё на старом образе. Что поправить?', 'A pipeline changes the image in Website `blog` and immediately runs `kubectl wait website/blog --for=condition=Ready`. The command returns at once, while the site is still on the old image. What should be fixed?'),
    options(
      [bi('Оператору писать observedGeneration в условие: тогда `kubectl wait` не засчитает Ready, оставшееся от прошлого поколения.', 'Have the operator write observedGeneration into the condition: then `kubectl wait` does not count a Ready left over from the previous generation.'), bi('Ready=True осталось от прошлого поколения spec. `kubectl wait` сам сравнивает observedGeneration условия с generation объекта, но только если оператор это поле пишет.', 'Ready=True is left over from the previous spec generation. `kubectl wait` itself compares the condition’s observedGeneration with the object’s generation, but only if the operator writes that field.')],
      [bi('Добавить `sleep 30` перед `kubectl wait`, чтобы оператор успел обработать правку.', 'Add `sleep 30` before `kubectl wait` so that the operator has time to process the edit.'), bi('Пауза угадывает время и ломается, как только оператор задержится дольше.', 'A pause guesses the time and breaks as soon as the operator takes longer.')],
      [bi('Перезапускать оператор после каждой правки.', 'Restart the operator after every edit.'), bi('Оператор и так получит событие о правке; дело в том, что конвейер читает старый отчёт.', 'The operator gets the edit event anyway; the problem is that the pipeline reads an old report.')],
    ),
    ['deep.observed-generation', 'deep.condition'],
  ),
  mcq(
    'deep.q.m08-rename-field',
    bi('В новой версии `v1` поле `host` переименовали в `domain`, хранение переключили на `v1`, а `spec.conversion.strategy` оставили `None`. Что увидит клиент, который читает старые объекты в `v1`?', 'In the new version `v1` the field `host` was renamed to `domain`, storage was switched to `v1`, and `spec.conversion.strategy` was left `None`. What does a client see when it reads old objects in `v1`?'),
    options(
      [bi('Ни `host`, ни `domain`: сервер поменял только apiVersion, а `host` отсёк по схеме `v1`.', 'Neither `host` nor `domain`: the server changed only apiVersion and pruned `host` by the `v1` schema.'), bi('Без вебхука преобразования сервер не знает, что поля означают одно и то же. Переименование полей требует вебхука.', 'Without a conversion webhook the server does not know the fields mean the same. Renaming fields requires a webhook.')],
      [bi('`domain` со значением из `host`.', '`domain` with the value from `host`.'), bi('Так было бы с вебхуком преобразования; стратегия None значения не переносит.', 'That would happen with a conversion webhook; the None strategy carries no values over.')],
      [bi('Ошибку: объект, записанный в `v1alpha1`, сервер не может прочитать в другой версии.', 'An error: an object written in `v1alpha1` cannot be read by the server in any other version at all.'), bi('Обслуживаемую версию читать можно всегда; сервер только меняет apiVersion.', 'A served version can always be read; the server just changes apiVersion.')],
    ),
    ['deep.crd-version', 'deep.conversion-webhook'],
  ),
  mcq(
    'deep.q.m08-helm-crds',
    bi('Оператор поставлен Helm, его CRD лежит в каталоге `crds/` чарта. В новой версии чарта в CRD добавили поле `spec.tier`. После `helm upgrade` новые Website с `tier` теряют это поле. Почему?', 'An operator is installed with Helm, its CRD sits in the chart’s `crds/` directory. The new chart version adds the field `spec.tier` to the CRD. After `helm upgrade` new Websites with `tier` lose this field. Why?'),
    options(
      [bi('Helm применяет `crds/` только при первой установке, и в кластере осталась старая схема.', 'Helm applies `crds/` only on the first install, so the cluster kept the old schema.'), bi('Новую схему CRD применяют отдельным шагом, например `kubectl apply -f crds/`, до обновления релиза.', 'The new CRD schema is applied as a separate step, say `kubectl apply -f crds/`, before the release upgrade.')],
      [bi('Оператор стирает неизвестные ему поля.', 'The operator erases fields it does not know.'), bi('Отсекает поля API-сервер по схеме CRD, а не оператор.', 'Fields are pruned by the API server by the CRD schema, not by the operator.')],
      [bi('Нужно было удалить релиз и установить его заново: тогда Helm применит новую схему CRD без последствий.', 'The release should have been uninstalled and installed again; then Helm applies the new CRD schema without consequences.'), bi('`helm uninstall` тоже не трогает `crds/`, а ручное удаление CRD удаляет и все объекты вида.', '`helm uninstall` does not touch `crds/` either, and deleting a CRD by hand deletes all objects of the kind.')],
    ),
    ['deep.helm', 'deep.pruning'],
  ),
];

export const final: Lesson = {
  id: 'deep.m08.final',
  block: 'deep',
  title: bi('Итоги модуля 8: проверка и экзамен', 'Module 8 wrap-up: quiz and exam'),
  summary: bi(
    'Короткая проверка по всему модулю: кто пишет какие поля своего вида, как снять finalizer, почему ждать нужно observedGeneration, что теряется без вебхука преобразования и чего Helm не делает с CRD. В конце ссылка на экзамен модуля.',
    'A short check over the whole module: who writes which fields of your kind, how to remove a finalizer, why an operator writes observedGeneration, what is lost without a conversion webhook and what Helm does not do with CRDs. At the end, a link to the module exam.',
  ),
  introduces: [],
  uses: ['deep.status-subresource', 'deep.observed-generation', 'deep.finalizer', 'deep.crd-version', 'deep.helm'],
  tier: 'core',
  minutes: 10,
  verifiedVersion: 'Kubernetes 1.37; controller-runtime 0.25; Helm 3 and 4',
  sources: src([M.crdTask, M.crdVersions, M.finalizers, M.helmCrds]),
  sections: [
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Проверка по модулю', 'Module quiz'), items: FINAL_QUIZ.map((q) => q.id) },
    text(
      'exam',
      'Проверка из пяти вопросов занимает около десяти минут и показывает, понимаете ли вы, кто пишет какие поля своего вида, как снимают finalizer, зачем оператор пишет observedGeneration, что пропадает без вебхука преобразования и чего Helm не делает с CRD. Когда проверка пройдена, переходите к [экзамену модуля](#/exam/deep.exam.m08). На экзамене семь карточек от команд, которые пользуются оператором сайтов: пять задач, каждая на своём кластере, и два вопроса. Соседи по группе получают разные варианты карточек, а одна карточка требует того, чего в курсе не было, и решается по справке `kubectl explain`. На экзамен отведено 45 минут. Он засчитан, если решены обе обязательные карточки и набрано не меньше 70 баллов из 100. Если экзамен не сдан, через сутки откроется пересдача с другим вариантом карточек.',
      'The check has five questions, takes about ten minutes and shows whether you understand who writes which fields of your kind, how a finalizer is removed, why an operator writes observedGeneration, what is lost without a conversion webhook and what Helm does not do with CRDs. Once the check is passed, go on to the [module exam](#/exam/deep.exam.m08). The exam has seven cards from teams that use the site operator: five tasks, each on its own cluster, and two questions. Neighbours in a group get different variants of the cards, and one card asks for something the course did not show and is solved with the `kubectl explain` help. The exam takes 45 minutes. It passes when both mandatory cards are solved and the score reaches 70 points of 100. If it is not passed, a retake with another variant of the cards opens after a day.',
      'review',
    ),
  ],
};
