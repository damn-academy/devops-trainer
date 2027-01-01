// Lesson 11.4 «Деревья поиска» (csintro.bst): a catalogue that must stay
// sorted while products keep arriving, trees and binary trees (the recursion
// trees of module 7 were trees), the binary search tree and its lookup as
// binary search without an array, the model «Дерево поиска» with the
// «сломай» of sorted insertion turning the tree into a chain, balanced trees
// named, the in-order walk giving the keys sorted, and the tree task.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, options, predict, quiz, text } from '../shared';
import { uses } from '../m09/uses';
import { R } from './refs';
import { TREE_SORT_TASK } from './tasks';

export const L4_QUIZ: QuizItem[] = [
  mcq('csintro.m11.q4-where', bi('В двоичное дерево поиска с корнем 50, левым ребёнком 30 и правым ребёнком 70 вставляют ключ 40. Где он окажется?', 'Key 40 is inserted into a binary search tree with root 50, left child 30 and right child 70. Where will it end up?'),
    options(
      [bi('Правым ребёнком узла 30', 'As the right child of node 30'), bi('40 меньше 50, поэтому ключ уходит налево, к 30; 40 больше 30, поэтому он становится правым ребёнком 30.', '40 is smaller than 50, so the key goes left, to 30; 40 is larger than 30, so it becomes the right child of 30.')],
      [bi('Левым ребёнком узла 70', 'As the left child of node 70'), bi('В правое поддерево корня попадают только ключи больше 50.', 'Only keys larger than 50 go into the right subtree of the root.')],
      [bi('Новым корнем', 'As the new root'), bi('Вставка не меняет корень: новый ключ всегда становится листом.', 'An insertion does not change the root: a new key always becomes a leaf.')],
    ), { concepts: ['csintro.binary-search-tree'] }),
  predict('csintro.m11.q4-inorder', bi('Функция обходит дерево по порядку. Что напечатает программа?', 'The function walks the tree in order. What will the program print?'),
    'def walk(node):\n    if node is None:\n        return []\n    return walk(node["left"]) + [node["key"]] + walk(node["right"])\n\nleaf = lambda k: {"key": k, "left": None, "right": None}\nroot = {"key": 8, "left": {"key": 3, "left": leaf(1), "right": leaf(6)}, "right": leaf(10)}\nprint(walk(root))\n',
    {
      options: options(
        ['[1, 3, 6, 8, 10]', bi('Обход «левое поддерево, узел, правое поддерево» выдаёт ключи двоичного дерева поиска по возрастанию.', 'The walk “left subtree, node, right subtree” gives the keys of a binary search tree in ascending order.')],
        ['[8, 3, 1, 6, 10]', bi('Так вышло бы, если бы узел выписывался раньше своих поддеревьев.', 'That would happen if the node were written out before its subtrees.')],
        ['[1, 6, 3, 10, 8]', bi('Так вышло бы, если бы узел выписывался после обоих поддеревьев.', 'That would happen if the node were written out after both subtrees.')],
      ),
      concepts: ['csintro.binary-search-tree'],
    }),
  mcq('csintro.m11.q4-sorted', bi('В пустое двоичное дерево поиска вставили 1000 артикулов по возрастанию. Сколько сравнений сделает поиск самого большого артикула?', 'A thousand article codes were inserted into an empty binary search tree in ascending order. How many comparisons will the lookup of the largest code make?'),
    options(
      [bi('1000', '1000'), bi('Каждый новый ключ больше всех прежних и уходит направо, поэтому дерево вытянулось в цепочку высотой 1000, и поиск проходит её всю.', 'Each new key is larger than all the earlier ones and goes right, so the tree has stretched into a chain of height 1000, and the lookup walks all of it.')],
      [bi('Около 10', 'About 10'), bi('Так было бы в сбалансированном дереве, высота которого около log₂ 1000 ≈ 10. Простое дерево поиска себя не балансирует.', 'That would be the case in a balanced tree, whose height is about log₂ 1000 ≈ 10. A plain search tree does not balance itself.')],
      [bi('Одно', 'One'), bi('Поиск начинается с корня, а корнем стал самый маленький артикул.', 'A lookup starts at the root, and the root is the smallest code.')],
    ), { concepts: ['csintro.binary-search-tree'] }),
];

export const L4: Lesson = {
  id: 'csintro.bst',
  block: 'csintro',
  title: bi('Деревья поиска', 'Search trees'),
  summary: bi(
    'Хеш-таблица находит артикул быстро, но не может выдать артикулы по порядку. Двоичное дерево поиска справляется с обеими задачами: поиск в нём устроен как двоичный поиск из модуля 9, только без массива, а обход по порядку выдаёт ключи отсортированными. На модели «Дерево поиска» вы увидите, как ключи спускаются от корня, и сломаете дерево, вставив ключи по возрастанию. Потом вы напишете вставку и обход сами.',
    'A hash table finds an article code fast but cannot list the codes in order. A binary search tree can do both: a lookup in it works like binary search from module 9, only without an array, and an in-order walk gives the keys sorted. On the model “The search tree” you will see keys go down from the root and break the tree by inserting keys in ascending order. Then you will write the insertion and the walk yourself.'),
  introduces: ['csintro.tree', 'csintro.binary-tree', 'csintro.binary-search-tree'],
  uses: uses('hash-table', 'binary-search', 'logarithm', 'linked-list', 'array', 'recursion', 'base-case', 'tree-recursion', 'structural-recursion', 'dictionary', 'big-o', 'worst-case', 'insertion-sort'),
  tier: 'core',
  minutes: 40,
  sources: { ru: [R.pyFaqDict], en: [R.pyFaqDict] },
  sections: [
    text('hook',
      'Каталогу склада нужен список артикулов по возрастанию, и он должен оставаться упорядоченным, пока каждый день приходят новые товары. Хеш-таблица здесь не помогает: она раскладывает ключи по ячейкам вразброс, и порядка в ней нет. Упорядоченный массив позволяет искать двоичным поиском, но каждая вставка сдвигает в среднем половину элементов. Нужна структура, в которой и искать, и вставлять можно примерно за log n шагов.',
      'The warehouse catalogue needs the list of article codes in ascending order, and it has to stay sorted while new products arrive every day. A hash table does not help here: it scatters the keys over its slots, and there is no order in it. A sorted array allows binary search, but every insertion shifts half the elements on average. What is needed is a structure in which both lookup and insertion take about log n steps.',
      'hook'),
    text('trees',
      'Такой структурой будет дерево. **Дерево** — структура из узлов, в которой у каждого узла, кроме одного, корня, ровно один родитель, а циклов нет. Деревья уже встречались в модуле 7: вызовы рекурсивной функции, которая вызывает себя дважды, образуют дерево. Узлы без детей называют листьями. Если у каждого узла не больше двух детей, левого и правого, дерево называют **двоичным деревом**.\n\n**Двоичное дерево поиска** — двоичное дерево с одним правилом: все ключи в левом поддереве узла меньше его ключа, а все ключи в правом поддереве больше. Чтобы найти ключ, поиск начинает с корня и на каждом узле выбирает сторону: если искомый ключ меньше ключа узла, поиск идёт налево, а если больше, направо. Так на каждом шаге отбрасывается целое поддерево, как в двоичном поиске отбрасывается половина массива. Вставка идёт тем же путём и ставит новый ключ на первое свободное место, поэтому ничего не сдвигает. Обе операции делают не больше сравнений, чем высота дерева, то есть число узлов на самом длинном пути от корня до листа.',
      'Such a structure is a tree. A **tree** is a structure of nodes in which every node except one, the root, has exactly one parent, and there are no cycles. Trees already appeared in module 7: the calls of a recursive function that calls itself twice form a tree. Nodes without children are called leaves. If every node has at most two children, a left one and a right one, the tree is called a **binary tree**.\n\nA **binary search tree** is a binary tree with one rule: all keys in the left subtree of a node are smaller than its key, and all keys in the right subtree are larger. To find a key, the lookup starts at the root and at every node chooses a side: if the key sought is smaller, it goes left, if larger, right. So at each step a whole subtree is discarded, as binary search discards half of the array. An insertion takes the same path and puts the new key into the first free place, so it shifts nothing. Both operations make at most as many comparisons as the height of the tree, that is, the number of nodes on the longest path from the root to a leaf.',
      'explain'),
    text('model-intro',
      'В модели ниже девять ключей приходят по одному. Пройдите вставки по шагам и следите, какие узлы сравнивает каждый новый ключ, а после поиска ключа 65 посмотрите на обход по порядку. Затем включите поломку «Ключи приходят по возрастанию»: до перестройки модель спросит, какой высоты получится дерево.',
      'In the model below nine keys arrive one by one. Go through the insertions step by step and watch which nodes each new key compares with, and after the lookup of key 65 look at the in-order walk. Then turn on the break “The keys arrive in ascending order”: before rebuilding, the model will ask how tall the tree will be.',
      'look'),
    { id: 'bst', kind: 'explainer', step: 'look', explainer: 'csintro.bst',
      howto: bi('Кнопка «Шаг вперёд» вставляет следующий ключ, а подпись объясняет, куда он свернул на каждом узле. Ряд наверху показывает ключи в порядке прихода, и уже вставленные ключи в нём становятся серыми. Жёлтым выделены узлы, с которыми сравнивался ключ, а зелёным выделен новый или найденный узел. Внизу показаны число сравнений последней операции и высота дерева, а в последнем кадре появляются ключи, собранные обходом по порядку. Поломка «Ключи приходят по возрастанию» меняет порядок прихода.', 'The “Step forward” button inserts the next key, and the caption explains where it turned at every node. The row at the top is the keys in the order they arrive; those already inserted are greyed out. Yellow marks the nodes the key was compared with, and green marks the new or found node. At the bottom are the comparisons of the last operation and the height of the tree, and in the last frame the keys collected by the in-order walk. The break “The keys arrive in ascending order” changes the order of arrival.') },
    text('model-meaning',
      'В обычном порядке девять ключей дают дерево высотой 4, и поиск ключа 65 сравнивает его всего с четырьмя ключами. Если ключи приходят по возрастанию, каждый новый ключ оказывается больше всех прежних и уходит направо, дерево вытягивается в цепочку высотой 9, а поиск сравнивает 65 почти со всеми ключами. Такое дерево ничем не лучше связного списка: поиск в нём стоит O(n). Высота дерева из n ключей лежит между log₂ n и n и зависит от порядка вставки, а упорядоченные данные на практике встречаются постоянно.\n\nПоэтому в настоящих программах берут сбалансированные деревья поиска. Они после каждой вставки поворачивают несколько узлов так, чтобы высота оставалась порядка log n при любом порядке ключей. Как устроены повороты, в этом курсе не разбирается, но обещание важно знать: в сбалансированном дереве поиск, вставка и удаление стоят O(log n) в худшем случае.\n\nПоследний кадр модели показывает второе достоинство дерева поиска. Обход по порядку, сначала левое поддерево, потом узел, потом правое, выдаёт ключи отсортированными, потому что всё левее узла меньше его, а всё правее больше. Обход посещает каждый узел один раз, то есть стоит O(n). Хеш-таблица на это не способна: чтобы выдать её ключи по порядку, их пришлось бы сортировать.',
      'In the usual order nine keys give a tree of height 4, and the lookup of key 65 compares it with only four keys. If the keys arrive in ascending order, each new one is larger than all the earlier ones and goes right, the tree stretches into a chain of height 9, and the lookup compares 65 with almost all the keys. Such a tree is no better than a linked list: a lookup in it costs O(n). The height of a tree of n keys lies between log₂ n and n and depends on the order of insertion, and sorted data turns up all the time in practice.\n\nThat is why real programs use balanced search trees. After every insertion they rotate a few nodes so that the height stays of the order of log n for any order of keys. How the rotations work is not covered in this course, but the promise is worth knowing: in a balanced tree lookup, insertion and deletion cost O(log n) in the worst case.\n\nThe last frame of the model shows the second virtue of a search tree. An in-order walk, first the left subtree, then the node, then the right subtree, gives the keys sorted, because everything to the left of a node is smaller than it and everything to the right is larger. The walk visits every node once, that is, it costs O(n). A hash table cannot do this: to list its keys in order, they would have to be sorted.',
      'explain'),
    text('task-intro',
      'Напишите вставку и обход по порядку. Узел дерева, как и узел связного списка из урока 11.1, хранится в словаре, только ссылок в нём две. Дерево определено рекурсивно, через меньшие деревья, поэтому обе функции удобно писать рекурсией по структуре, как в модуле 7, и базовым случаем служит пустое поддерево. Проверка вставит случайные наборы ключей, в том числе с повторами, и сравнит обход с упорядоченным списком различных ключей.',
      'Write the insertion and the in-order walk. A node is a dictionary, like a node of the linked list from lesson 11.1, only with two references. A tree is defined recursively, through smaller trees, so both functions are convenient to write as structural recursion, as in module 7: an empty subtree is the base case. The check inserts random sets of keys, including repeats, and compares the walk with the sorted list of distinct keys.',
      'practice'),
    code('tree', TREE_SORT_TASK, { step: 'practice' }),
    quiz('exit', L4_QUIZ.map((q) => q.id)),
  ],
};
