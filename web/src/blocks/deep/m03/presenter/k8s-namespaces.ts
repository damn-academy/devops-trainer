// Presenter layer of deep.k8s-namespaces (module 3).
import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const NAMESPACES_PRESENTER: Record<string, PresenterNote> = {
  "idea": { minutes: 5, note: bi("Спросите группу: «Чем это похоже на пространство имён ядра из первого модуля?» Добейтесь ответа «ничем, кроме названия».", "Ask the group: “How is this like the kernel namespace of module one?” Get to the answer “nothing but the name”.") },
  "folders": { minutes: 8, answer: bi("В разных папках живут два ConfigMap `settings` с одним именем; узлы и сами пространства имён лежат вне папок.", "Two ConfigMaps `settings` with the same name live in different folders; nodes and the namespaces themselves are outside any folder.") },
  "contrast": { minutes: 5, note: bi("Пройдите по строкам таблицы вслух.", "Go through the rows of the table out loud.") },
  "labels": { minutes: 5, note: bi("Нарисуйте на доске четыре пода с наклейками и выберите их селектором вместе с группой.", "Draw four pods with stickers on the board and pick them with a selector together with the group.") },
  "labels-how": { minutes: 1, note: bi("Предупредите про одинарные кавычки вокруг селектора с `!`: иначе оболочка поймёт его по-своему.", "Warn about single quotes around a selector with `!`: otherwise the shell reads it its own way.") },
  "stickers": { minutes: 9, answer: bi("Селектор `'tier in (front,back),!canary'` выдаёт `shop-front`, `shop-back` и `blog-front`.", "The selector `'tier in (front,back),!canary'` gives `shop-front`, `shop-back` and `blog-front`.") },
  "check": { minutes: 3, answer: bi("Поды разделяют пространства имён ядра и контрольные группы, папки на процессы не влияют. Селектор `app=shop,tier=front,!canary` выбирает только `p1`.", "The kernel namespaces and cgroups separate the pods; folders do not affect processes. The selector `app=shop,tier=front,!canary` picks only `p1`.") },
  "summary": { minutes: 2 },
};
