// Lesson 16.2 «Бета-редукция» (csintro.beta-reduction): the reducer with a
// redex clicked by hand, renaming before a capture, Ω that reduces to
// itself, normal form, and the two evaluation orders on K I Ω (normal
// order: 2 steps to I; applicative order: loops; counts checked in
// tests/csintro-m16-lambda.test.ts).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { howto, mcq, options, quiz, text } from '../shared';
import { R } from '../m14/refs';
import { lam } from '../m14/tm';
import { uses } from '../m14/uses';

export const L2_QUIZ: QuizItem[] = [
  mcq('csintro.m16.q2-step', bi('Какой терм получится после одного шага бета-редукции терма `(λx.x x) (λy.y)`?', 'What term results from one step of beta reduction of the term `(λx.x x) (λy.y)`?'),
    options(
      [bi('`(λy.y) (λy.y)`', '`(λy.y) (λy.y)`'), bi('Оба вхождения x в теле `x x` заменяются аргументом, а λx исчезает.', 'Both occurrences of x in the body `x x` are replaced by the argument, and λx disappears.')],
      [bi('`λy.y`', '`λy.y`'), bi('Терм `λy.y` — нормальная форма, но до неё нужен ещё один шаг.', 'That is the normal form, but it takes one more step to get there.')],
      [bi('`x x`', '`x x`'), bi('При шаге бета-редукции вместо x подставляется аргумент, а λ не исчезает без подстановки.', 'In a step of beta reduction the argument is substituted for x; the λ does not disappear without a substitution.')],
    ), { concepts: ['csintro.beta-reduction'] }),
  mcq('csintro.m16.q2-order', bi('Дан терм `(λx.λy.y) Ω`, где Ω = `(λx.x x) (λx.x x)`. Что сделают с ним два порядка вычисления?', 'Take the term `(λx.λy.y) Ω`, where Ω = `(λx.x x) (λx.x x)`. What will the two evaluation orders do with it?'),
    options(
      [bi('Нормальный порядок за один шаг получит `λy.y`, аппликативный будет бесконечно вычислять Ω', 'Normal order gets `λy.y` in one step, applicative order computes Ω forever'), bi('Функция не использует свой аргумент. Нормальный порядок подставляет его, не вычисляя, а аппликативный порядок сначала пытается вычислить аргумент.', 'The function does not use its argument; normal order substitutes it without computing it, while applicative order first tries to compute the argument.')],
      [bi('Оба порядка получат `λy.y`', 'Both orders get `λy.y`'), bi('Аппликативный порядок сначала сокращает аргумент, а Ω никогда не заканчивается.', 'Applicative order reduces the argument first, and Ω never finishes.')],
      [bi('Оба порядка зациклятся', 'Both orders loop'), bi('Нормальный порядок сокращает самый внешний редекс первым и отбрасывает Ω.', 'Normal order reduces the outermost redex first and throws Ω away.')],
    ), { concepts: ['csintro.evaluation-order', 'csintro.normal-form'] }),
];

export const L2: Lesson = {
  id: 'csintro.beta-reduction',
  block: 'csintro',
  title: bi('Бета-редукция', 'Beta reduction'),
  summary: bi(
    'В лямбда-исчислении есть всего одно действие: применить функцию к аргументу, подставив аргумент вместо параметра. Вы будете выполнять это действие в редукторе своими руками, увидите, почему иногда приходится переименовывать переменную, встретите терм, который вычисляется бесконечно, и узнаете, что от порядка шагов зависит, получится ли ответ.',
    'The lambda calculus has only one action: apply a function to an argument by substituting the argument for the parameter. You will perform this action in the reducer with your own hands, see why a variable sometimes has to be renamed, meet a term that computes forever and learn that whether an answer comes out depends on the order of the steps.'),
  introduces: ['csintro.beta-reduction', 'csintro.alpha-conversion', 'csintro.normal-form', 'csintro.evaluation-order'],
  uses: uses('lambda-term', 'abstraction-lambda', 'application', 'free-bound-variable', 'infinite-loop', 'halting-problem', 'function'),
  tier: 'core',
  minutes: 45,
  sources: { ru: [R.sepLambda, R.churchRosser], en: [R.sepLambda, R.churchRosser] },
  sections: [
    text('hook',
      'Что значит вычислить терм? В Python вызов `(lambda x: x * 2)(21)` даёт 42, потому что интерпретатор подставляет 21 вместо `x` и выполняет тело. В лямбда-исчислении нет ни чисел, ни умножения, но подстановка та же самая, и это единственный способ что-то вычислить.',
      'What does it mean to compute a term? In Python the call `(lambda x: x * 2)(21)` gives 42, because the interpreter substitutes 21 for `x` and runs the body. The lambda calculus has no numbers and no multiplication, but the substitution is the same, and it is the only way to compute anything.',
      'hook'),
    text('beta',
      'Место в терме, где абстракция `λx.M` стоит слева от аргумента `N`, то есть применение `(λx.M) N`, называют **редексом**. Шаг **бета-редукции** заменяет редекс телом `M`, в котором каждое свободное вхождение `x` заменено на `N`. Например, `(λx.λy.x) z` за один шаг становится `λy.z`: параметр `x` исчез, а на его месте стоит аргумент.',
      'A place in a term where an abstraction `λx.M` stands to the left of an argument `N`, that is, an application `(λx.M) N`, is called a **redex**. A step of **beta reduction** replaces the redex with the body `M` in which every free occurrence of `x` is replaced by `N`. For example, `(λx.λy.x) z` becomes `λy.z` in one step: the parameter `x` has gone, and the argument stands in its place.',
      'explain'),
    howto('reducer-howto',
      'Редексы в строке терма подсвечены; щелчок по редексу сокращает этот редекс, и аргумент встаёт на места параметра в теле. Кнопка «Шаг» сокращает редекс, который выбирает включённый порядок вычисления, кнопка «До нормальной формы» повторяет шаги, пока редексы не кончатся, а кнопка «Назад» отменяет последний шаг. Имена из библиотеки, например `K` или `OMEGA`, тоже работают как кнопки: щелчок разворачивает определение, и на месте имени встаёт его терм. Подпись под строкой объясняет, что произошло на последнем шаге. Начните с `(λx.λy.x) z`, затем введите `(λx.λy.x y) y`.',
      'The redexes in the line of the term are highlighted; a click on a redex reduces exactly that one, and the argument takes the places of the parameter in the body. The “Step” button reduces the redex chosen by the evaluation order that is switched on, the “To normal form” button repeats steps until no redexes are left, and the “Back” button undoes the last step. Names from the library, such as `K` or `OMEGA`, are buttons too: a click unfolds the definition, and its term takes the place of the name. The caption under the line explains what happened at the last step. Start with `(λx.λy.x) z`, then enter `(λx.λy.x y) y`.'),
    lam('reducer', { title: bi('Редуктор', 'The reducer'), term: '(λx.λy.x) z', strategy: 'normal' }),
    text('alpha',
      'Во втором терме, `(λx.λy.x y) y`, прямая подстановка дала бы `λy.y y`, и свободная переменная `y` из аргумента оказалась бы захвачена внутренней `λy`: смысл терма изменился бы. Поэтому перед подстановкой редуктор переименовывает связанную переменную, например в `y1`, и только потом подставляет. Получается `λy1.y y1`. Переименование связанной переменной, которое не меняет смысла терма, называют **альфа-преобразованием**: `λy.y` и `λz.z` — одна и та же функция.',
      'In the second term, `(λx.λy.x y) y`, a direct substitution would give `λy.y y`, and the free variable `y` from the argument would be captured by the inner `λy`: the meaning of the term would change. So before substituting, the reducer renames the bound variable, for example to `y1`, and only then substitutes. The result is `λy1.y y1`. Renaming a bound variable, which does not change the meaning of the term, is called **alpha conversion**: `λy.y` and `λz.z` are the same function.',
      'explain'),
    text('omega',
      'Когда в терме не осталось ни одного редекса, вычисление закончено, и такой терм называют **нормальной формой**. Но у некоторых термов нормальной формы нет. Введите в редуктор `OMEGA`, то есть `(λx.x x) (λx.x x)`, и сделайте шаг: функция подставляет свой аргумент в `x x`, и получается тот же самый терм. Ω сводится к себе бесконечно и служит в лямбда-исчислении аналогом бесконечного цикла. После модуля 15 вы знаете, что заранее определить по любому терму, есть ли у него нормальная форма, невозможно: эта задача неразрешима, как и проблема остановки.',
      'When no redex is left in a term, the computation is over, and such a term is called a **normal form**. But some terms have no normal form. Enter `OMEGA` into the reducer, that is, `(λx.x x) (λx.x x)`, and take a step: the function substitutes its argument into `x x`, and the result is the same term. Ω reduces to itself forever and plays the part of an endless loop in the lambda calculus. After module 15 you know that telling in advance for any term whether it has a normal form is impossible: this problem is undecidable, like the halting problem.',
      'explain'),
    text('order-intro',
      'Если в терме несколько редексов, какой сокращать первым? Правило выбора называют **порядком вычисления**. Нормальный порядок всегда сокращает самый левый внешний редекс, то есть сначала применяет функцию, а аргументы вычисляет, только когда они понадобились. Аппликативный порядок, как Python, сначала вычисляет аргументы, а потом применяет к ним функцию. Введите `K I OMEGA` (K = `λx.λy.x` отбрасывает второй аргумент, I = `λx.x`) и вычислите его до нормальной формы в обоих порядках, переключая ручку «Порядок вычисления».',
      'If a term has several redexes, which one is reduced first? The rule of choice is called the **evaluation order**. Normal order always reduces the leftmost outermost redex, that is, it applies the function first and computes the arguments only when they are needed. Applicative order, like Python, computes the arguments first and then applies the function to them. Enter `K I OMEGA` (K = `λx.λy.x` throws away its second argument, I = `λx.x`) and compute it to normal form in both orders, switching the knob “Evaluation order”.',
      'practice'),
    lam('orders', { title: bi('Два порядка вычисления', 'Two evaluation orders'), term: 'K I OMEGA', strategy: 'applicative' }),
    text('order-meaning',
      'Нормальный порядок за два шага получает `I`: функция K отбрасывает Ω, даже не заглянув в него. Аппликативный порядок начинает с аргумента Ω и вычисляет его бесконечно, а редуктор прекращает вычисление, заметив повторение. Отсюда важное свойство нормального порядка: если нормальная форма у терма существует, нормальный порядок её найдёт. А в какой бы последовательности ни сокращались редексы, нормальная форма, если её удалось получить, всегда одна и та же с точностью до переименования. Единственность нормальной формы следует из теоремы Чёрча — Россера 1936 года.',
      'Normal order gets `I` in two steps: the function K throws Ω away without even looking into it. Applicative order starts with the argument Ω and computes it forever, and the reducer stops it when it notices the repetition. Hence an important property of normal order: if a term has a normal form at all, normal order finds it. And whatever sequence the redexes are reduced in, the normal form, if it was reached, is always the same up to renaming. The uniqueness of the normal form follows from the Church–Rosser theorem of 1936.',
      'explain'),
    quiz('exit', L2_QUIZ.map((q) => q.id)),
  ],
};
