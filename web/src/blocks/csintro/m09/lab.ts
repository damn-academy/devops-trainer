// Lab 9.L «Сверка остатков» (csintro.m09.lab-reconcile): the reconciliation
// from the module's situation rewritten in one pass (goal 1: the same result
// as the reference on hidden tests; goal 2: operations grow at most 2.3
// times per doubling on 1000…8000 items), then the growth rate of three
// given functions named and confirmed by measurement (goal 3).

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { code, more, text } from '../shared';
import { R } from './refs';
import { LAB_GROWTH, LAB_RECONCILE } from './tasks';
import { uses } from './uses';

export const LAB: Lesson = {
  id: 'csintro.m09.lab-reconcile',
  block: 'csintro',
  title: bi('Лабораторная: сверка остатков', 'Lab: stock reconciliation'),
  summary: bi('В лабораторной вы перепишете сверку остатков, которая работала больше суток, так, чтобы число её операций росло линейно, а затем определите по коду порядок роста трёх функций складского отчёта и подтвердите его замером.', 'In this lab you rewrite the stock reconciliation that ran for more than a day so that its operation count grows linearly, then find the growth rate of three functions of the warehouse report from the code and confirm it by measurement.'),
  introduces: [],
  uses: uses('step-count', 'input-size', 'worst-case', 'growth-rate', 'big-o', 'benchmark', 'logarithm', 'linear-search', 'for-loop', 'while-loop', 'function', 'list', 'dictionary', 'tuple'),
  tier: 'core',
  minutes: 40,
  sources: { ru: [R.pyDict, R.pySeqOps], en: [R.pyDict, R.pySeqOps] },
  sections: [
    text('situation',
      'Вернёмся к складу из начала модуля. Скрипт сверки получает учётную книгу — список пар «код, количество» — и список сканов, по одному на каждую найденную единицу товара. Для каждого кода книги он вызывает `counted.count(code)`, а метод `count` просматривает весь список сканов. Получается цикл внутри цикла, то есть n · n операций, и на ста тысячах товаров сверка не заканчивается за сутки.\n\nКладовщики ждут от вас двух результатов. Во-первых, им нужна сверка, которая даёт тот же список расхождений, но считает сканы за один проход. Во-вторых, им нужно заключение о трёх функциях складского отчёта: как растёт время их работы, если товаров станет больше.',
      'Let us return to the warehouse from the start of the module. The reconciliation script gets the ledger, a list of pairs “code, quantity”, and the list of scans, one for each unit of goods found. For each code of the ledger it calls `counted.count(code)`, and the method `count` looks through the whole list of scans. This makes a loop inside a loop, n · n operations, and on a hundred thousand items the reconciliation does not finish within a day.\n\nThe storekeepers expect two things from you. The first is a reconciliation that gives the same list of mismatches but counts the scans in one pass. The second is a verdict on three functions of the warehouse report: how their time grows if there are more items.',
      'hook'),
    ...more(text('howto-goals',
      'В лабораторной три цели. Первая засчитывается, когда новая сверка даёт те же ответы, что и эталон, на 80 случайных складах, среди которых пустой, склад с товаром без сканов и склад с лишними сканами. Вторая засчитывается, когда на 1000, 2000, 4000 и 8000 товарах число операций при каждом удвоении растёт не больше чем в 2,3 раза; операции считаются так же, как в уроке 9.4, вместе с элементами, которые просматривают `in`, `count` и `index` по списку. Третья засчитывается, когда порядок роста всех трёх функций назван верно: проверка замерит их шаги и покажет замер рядом с вашим ответом.',
      'The lab has three goals. The first counts when the new reconciliation gives the same answers as the reference on 80 random warehouses, among them an empty one, one with an item that has no scans and one with extra scans. The second counts when on 1000, 2000, 4000 and 8000 items the operation count grows at most 2.3 times with each doubling; operations are counted as in lesson 9.4, together with the elements that `in`, `count` and `index` look at in a list. The third counts when the growth rate of all three functions is named correctly: the check measures their steps and shows the measurement next to your answer.')),
    code('reconcile', LAB_RECONCILE, { step: 'practice' }),
    text('growth-intro',
      'Теперь перейдём к складскому отчёту. Прочитайте три функции и подумайте, сколько раз повторяется самый частый цикл в каждой из них при входе размера n. Порядок роста записывается строкой: `"1"`, `"log n"`, `"n"`, `"n log n"`, `"n^2"` или `"2^n"`.',
      'Now turn to the warehouse report. Read the three functions and think about how many times the most frequent loop in each of them repeats for an input of size n. The growth rate is written as a string: `"1"`, `"log n"`, `"n"`, `"n log n"`, `"n^2"` or `"2^n"`.',
      'practice'),
    code('growth', LAB_GROWTH, { step: 'practice' }),
  ],
};
