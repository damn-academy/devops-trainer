// Lab 11.L «Структуры данных склада» (csintro.m11.lab-warehouse-ds): the
// returns pile and the order queue by specification on random event
// sequences (goal 1), a growing hash table of article codes checked against
// a dict on random operations and within three key comparisons per lookup on
// average over 10 000 keys, counted by the layer csintro.ds (goal 2), and a
// binary search tree that lists the codes in order (goal 3).

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { code, howto, text } from '../shared';
import { uses } from '../m09/uses';
import { R } from './refs';
import { LAB_DESK, LAB_TABLE, LAB_TREE } from './tasks';

export const LAB: Lesson = {
  id: 'csintro.m11.lab-warehouse-ds',
  block: 'csintro',
  title: bi('Лабораторная: структуры данных склада', 'Lab: the warehouse’s data structures'),
  summary: bi('Складу нужны три структуры данных: стопка возвратов и очередь заказов, хеш-таблица для поиска по артикулу, которая сама расширяется и находит любой из 10 000 артикулов в среднем за три сравнения, и дерево поиска для каталога по порядку. Каждую проверяют на случайных данных.', 'The warehouse needs three data structures: a returns pile and an order queue, a hash table for lookup by article code that expands by itself and finds any of 10,000 codes in three comparisons on average, and a search tree for the catalogue in order. Each is checked on random data.'),
  introduces: [],
  uses: uses('stack', 'queue', 'hash-function', 'hash-table', 'collision', 'load-factor', 'binary-search-tree', 'tree', 'abstract-data-type', 'data-structure', 'recursion', 'average-case', 'list', 'dictionary'),
  tier: 'core',
  minutes: 60,
  sources: { ru: [R.pyDeque, R.pyFaqDict], en: [R.pyDeque, R.pyFaqDict] },
  sections: [
    text('situation',
      'Склад переводит учёт со старой программы на новую, и вам поручили самую важную её часть, структуры данных. У стойки возвратов вещи обрабатывают начиная с последней принесённой, а заказы обрабатывают строго в порядке поступления. Покупатели и сборщики ищут товар по артикулу, и поиск должен оставаться быстрым, сколько бы товаров ни добавилось. А каталогу нужен список артикулов по возрастанию, который обновляется с каждым новым товаром.\n\nСловарями Python для хеш-таблицы пользоваться нельзя: новая программа должна работать там, где словаря нет, поэтому таблицу вы строите сами. Зато всё остальное, что вы узнали в модуле, можно и нужно применять.',
      'The warehouse is moving its records from an old program to a new one, and you have been put in charge of its most important part, the data structures. At the returns desk items are processed starting from the last one brought, and orders are processed strictly in the order of arrival. Customers and pickers look up a product by article code, and the lookup must stay fast however many products are added. And the catalogue needs the list of codes in ascending order, updated with every new product.\n\nPython dictionaries may not be used for the hash table: the new program must work where there is no dictionary, so you build the table yourself. Everything else you learned in the module, on the other hand, can and should be applied.',
      'hook'),
    howto('howto-goals',
      'В лабораторной три цели, и каждая засчитывается проверкой своего редактора. Первая цель засчитывается, когда стопка возвратов и очередь заказов дают те же ответы, что эталон, на сотне случайных последовательностей событий. Вторая засчитывается, когда хеш-таблица на 80 случайных последовательностях вставок, поисков и удалений отвечает так же, как словарь Python, а на 10 000 артикулах поиск в среднем сравнивает искомый ключ не больше чем с тремя ключами таблицы. Сравнения считает сама проверка: она подаёт в таблицу ключи, которые отмечают каждое сравнение `==`. Третья засчитывается, когда дерево поиска выдаёт ключи случайных наборов по возрастанию без повторов.',
      'The lab has three goals, and each counts by the check of its own editor. The first counts when the returns pile and the order queue give the same answers as a reference on a hundred random sequences of events. The second counts when the hash table answers as a Python dictionary does on 80 random sequences of insertions, lookups and deletions, and on 10,000 article codes a lookup compares the key with at most three keys of the table on average. The check counts the comparisons itself: it feeds the table keys that note every `==` comparison. The third counts when the search tree gives the keys of random sets in ascending order without repeats.'),
    text('desk-intro',
      'Начните со стойки возвратов и ленты заказов. Обе функции получают один и тот же список событий, а отличаются тем, какую вещь берут.',
      'Start with the returns desk and the order belt. Both functions get the same list of events and differ in which item they take.',
      'practice'),
    code('desk', LAB_DESK, { step: 'practice' }),
    text('table-intro',
      'Теперь займитесь поиском по артикулу. Таблица из урока 11.3 имела постоянный размер, и на 10 000 ключах её цепочки вырастут до сотен ключей. Вспомните модель «Хеш-шкаф»: что нужно делать, когда ключей становится больше, чем ячеек, и что при этом происходит с уже положенными ключами. Подумайте и об удалении: ключ нужно убрать из его цепочки так, чтобы следующий поиск его не нашёл.',
      'Now turn to the lookup by article code. The table of lesson 11.3 had a fixed size, and on 10,000 keys its chains would grow to hundreds of keys. Recall the model “The hash cabinet”: what has to be done when there get to be more keys than slots, and what happens then to the keys already put in. Think about deletion too: a key has to be removed from its chain so that the next lookup does not find it.',
      'practice'),
    code('table', LAB_TABLE, { step: 'practice' }),
    text('tree-intro',
      'Последняя часть лабораторной посвящена каталогу по порядку. Дерево поиска можно построить по уроку 11.4, а проверка вставит случайные наборы ключей с повторами.',
      'The last part of the lab is the catalogue in order. The search tree can be built as in lesson 11.4, and the check inserts random sets of keys with repeats.',
      'practice'),
    code('tree', LAB_TREE, { step: 'practice' }),
  ],
};
