// A hidden showcase of the proof engine `proofsteps` (engine/proofsteps): a
// proof from shuffled blocks with distractors, numbered steps with
// justifications, the induction template, natural deduction in Fitch style
// and a wrong proof to find the error in. It is not on the route map; the
// mathematics course builds its own lessons on the same widget. Open it at
// /ru/lesson/proofsteps-demo.tour or /en/lesson/proofsteps-demo.tour.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, Lesson, Sources } from '../../core/types';
import type { ProofstepsProps } from '../../engine/proofsteps/widget';
import { ALL_FITCH, DIV_STEPS, HORSES, HS_FITCH, ODD_BLOCKS, SUM_INDUCTION } from './tasks';

const sources: Sources = {
  en: [
    { title: 'P. D. Magnus, Tim Button, Robert Trueman, Aaron Thomas-Bolduc, Richard Zach. forall x: Calgary. An Introduction to Formal Logic (CC BY 4.0)', url: 'https://forallx.openlogicproject.org/' },
    { title: 'Seth Poulsen, Mahesh Viswanathan, Geoffrey L. Herman, Matthew West. Proof Blocks: Autogradable Scaffolding Activities for Learning to Write Proofs. ITiCSE 2022', url: 'https://doi.org/10.1145/3502718.3524774' },
    { title: 'Seth Poulsen, Shubhang Kulkarni, Geoffrey Herman, Matthew West. Efficient Feedback and Partial Credit Grading for Proof Blocks Problems. AIED 2023', url: 'https://arxiv.org/abs/2204.04196' },
    { title: 'Leslie Lamport. How to Write a 21st Century Proof. Journal of Fixed Point Theory and Applications, 2012', url: 'https://lamport.azurewebsites.net/pubs/proof.pdf' },
    { title: 'Stanford CS103. Guide to Induction', url: 'https://web.stanford.edu/class/archive/cs/cs103/cs103.1248/guide_to_induction' },
  ],
  ru: [
    { title: 'P. D. Magnus и др. forall x: Calgary. An Introduction to Formal Logic (CC BY 4.0), англ.', url: 'https://forallx.openlogicproject.org/' },
    { title: 'S. Poulsen и др. Proof Blocks: Autogradable Scaffolding Activities for Learning to Write Proofs. ITiCSE 2022, англ.', url: 'https://doi.org/10.1145/3502718.3524774' },
    { title: 'S. Poulsen и др. Efficient Feedback and Partial Credit Grading for Proof Blocks Problems. AIED 2023, англ.', url: 'https://arxiv.org/abs/2204.04196' },
    { title: 'Leslie Lamport. How to Write a 21st Century Proof (2012), англ.', url: 'https://lamport.azurewebsites.net/pubs/proof.pdf' },
    { title: 'Stanford CS103. Guide to Induction, англ.', url: 'https://web.stanford.edu/class/archive/cs/cs103/cs103.1248/guide_to_induction' },
  ],
};

const lesson: Lesson = {
  id: 'proofsteps-demo.tour',
  block: 'proofsteps-demo',
  title: bi('Витрина доказательств: пять способов собрать доказательство', 'Proof showcase: five ways to build a proof'),
  summary: bi('Скрытый урок ядра: доказательство из блоков с лишними строками, шаги с обоснованиями, шаблон индукции, естественный вывод и поиск ошибки в неверном доказательстве.', 'A hidden lesson of the core: a proof from blocks with extra lines, steps with justifications, the induction template, natural deduction and finding the error in a wrong proof.'),
  introduces: [],
  uses: [],
  tier: 'core',
  minutes: 40,
  sources,
  sections: [
    {
      id: 'intro',
      kind: 'text',
      body: bi(
        'Доказательство — это цепочка утверждений, в которой каждое следует из предыдущих по понятной причине. Движок доказательств проверяет такую цепочку сам, не полагаясь на чужую оценку: он знает, на какие строки опирается каждая строка, и поэтому принимает любой верный порядок, а не только тот, который записал автор задачи. Первое упражнение собирает доказательство из готовых строк, и две из них лишние.',
        'A proof is a chain of statements in which each follows from the earlier ones for a clear reason. The proof engine checks such a chain itself, without relying on anyone’s judgement: it knows which lines each line rests on, and so it accepts any correct order, not only the one the author of the problem wrote down. The first exercise builds a proof from ready-made lines, and two of them do not belong.',
      ),
    },
    {
      id: 'howto',
      kind: 'text',
      role: 'howto',
      title: bi('Как пользоваться упражнениями', 'How to use the exercises'),
      body: bi(
        'В доказательстве из блоков кнопка «В доказательство» переносит строку вниз, в собираемое доказательство, а стрелки ↑ и ↓ или сочетания Alt со стрелками на клавиатуре меняют её место. В шагах с обоснованиями выберите утверждение шага, обоснование и номера шагов, на которые он опирается. В шаблоне индукции заполните пять частей по порядку; равенства пишутся обычной записью вроде k(k+1)/2. В естественном выводе каждая строка — формула, правило и ссылки вида «1, 3–5», а кнопка «Открыть подвывод» добавляет допущение уровнем глубже. Кнопка «Проверить» показывает первую неверную строку и объясняет, что с ней не так.',
        'In the proof from blocks, the button “Add to the proof” moves a line down into the proof being built, and the arrows ↑ and ↓ or Alt with the arrow keys change its place. In steps with justifications, choose the statement of a step, its justification and the numbers of the steps it rests on. In the induction template, fill in the five parts in order; equations are written in plain notation such as k(k+1)/2. In natural deduction, each line is a formula, a rule and citations such as “1, 3–5”, and the button “Open a subproof” adds an assumption one level deeper. The button “Check” shows the first wrong line and explains what is wrong with it.',
      ),
    },
    {
      id: 'blocks',
      kind: 'widget',
      widget: 'proofsteps',
      props: { id: 'blocks', mode: 'blocks', problem: ODD_BLOCKS, title: bi('Доказательство из блоков', 'A proof from blocks'), prompt: bi('Докажите, что сумма двух нечётных целых чисел чётна. Две строки в списке ошибочны, и в доказательство они не входят.', 'Prove that the sum of two odd integers is even. Two lines in the list are wrong and do not belong to the proof.') } satisfies ProofstepsProps,
    },
    {
      id: 'steps-text',
      kind: 'text',
      body: bi(
        'Лесли Лэмпорт предложил записывать доказательство пронумерованными шагами, у каждого из которых указано, на что он опирается: на определение, на предположение, на лемму или на номера предыдущих шагов. Такая запись не даёт пропустить звено, потому что пропуск сразу виден как шаг без обоснования. Ниже так доказано, что делимость транзитивна.',
        'Leslie Lamport proposed writing a proof as numbered steps, each of which says what it rests on: a definition, an assumption, a lemma or the numbers of earlier steps. This notation does not let a link slip by, because a gap shows at once as a step without a justification. Below, this is how transitivity of divisibility is proved.',
      ),
    },
    {
      id: 'steps',
      kind: 'widget',
      widget: 'proofsteps',
      props: { id: 'steps', mode: 'steps', problem: DIV_STEPS, title: bi('Шаги с обоснованиями', 'Steps with justifications'), prompt: bi('Соберите доказательство по шагам: начните с двух предположений, раскройте определение делимости и закончите утверждением a | c.', 'Build the proof step by step: start with the two assumptions, unfold the definition of divisibility and finish with the statement a | c.') } satisfies ProofstepsProps,
    },
    {
      id: 'induction-text',
      kind: 'text',
      body: bi(
        'Доказательство по индукции состоит из пяти частей: утверждение P(n), указание, по какой переменной и с какого значения идёт индукция, база, шаг и заключение. В шаге предполагается P(k) и доказывается P(k + 1), и самая частая ошибка — сделать наоборот. Движок проверяет и это, и то, что шаг действительно опирается на предположение индукции: без него сумма S(k) остаётся для проверки неизвестным числом, и цепочка равенств не сходится.',
        'A proof by induction has five parts: the statement P(n), saying on which variable and from which value the induction runs, the base case, the inductive step and the conclusion. In the step one assumes P(k) and proves P(k + 1), and the most common error is to do it the other way round. The engine checks this, and also that the step really rests on the induction hypothesis: without it the sum S(k) stays an unknown number for the check, and the chain of equalities does not close.',
      ),
    },
    {
      id: 'induction',
      kind: 'widget',
      widget: 'proofsteps',
      props: { id: 'induction', mode: 'induction', problem: SUM_INDUCTION, title: bi('Шаблон индукции', 'The induction template'), prompt: bi('Докажите формулу суммы первых n натуральных чисел. Пишите S(k) для суммы 1 + 2 + … + k.', 'Prove the formula for the sum of the first n natural numbers. Write S(k) for the sum 1 + 2 + … + k.') } satisfies ProofstepsProps,
    },
    {
      id: 'fitch-text',
      kind: 'text',
      body: bi(
        'Естественный вывод доказывает формулы логики по правилам, у каждой связки по два: правило введения и правило удаления. Подвывод открывается допущением и закрывается, когда из допущения получено нужное; после закрытия на его строки ссылаться нельзя, можно сослаться только на подвывод целиком. Правила здесь взяты из учебника «forall x: Calgary», который распространяется по лицензии CC BY 4.0.',
        'Natural deduction proves formulas of logic by rules, two for each connective: an introduction rule and an elimination rule. A subproof opens with an assumption and closes once the needed result has been obtained from it; after it closes its lines cannot be cited, only the subproof as a whole. The rules here are those of the textbook “forall x: Calgary”, which is distributed under the CC BY 4.0 licence.',
      ),
    },
    {
      id: 'fitch',
      kind: 'widget',
      widget: 'proofsteps',
      props: { id: 'fitch', mode: 'fitch', problem: HS_FITCH, title: bi('Естественный вывод: цепочка импликаций', 'Natural deduction: a chain of conditionals'), prompt: bi('Из P → Q и Q → R выведите P → R. Откройте подвывод с допущением P и дважды примените →E.', 'From P → Q and Q → R derive P → R. Open a subproof with the assumption P and apply →E twice.') } satisfies ProofstepsProps,
    },
    {
      id: 'fitch-fol',
      kind: 'widget',
      widget: 'proofsteps',
      props: { id: 'fitch-fol', mode: 'fitch', problem: ALL_FITCH, title: bi('Естественный вывод с кванторами', 'Natural deduction with quantifiers'), prompt: bi('Из ∀x(Fx → Gx) и ∀x Fx выведите ∀x Gx. Правило ∀I применимо к имени, которого нет ни в посылках, ни в действующих допущениях.', 'From ∀x(Fx → Gx) and ∀x Fx derive ∀x Gx. The rule ∀I applies to a name that occurs neither in the premises nor in assumptions in force.') } satisfies ProofstepsProps,
    },
    {
      id: 'error-text',
      kind: 'text',
      body: bi(
        'Последнее упражнение устроено наоборот: доказательство уже написано, но его вывод заведомо ложен, ведь лошади бывают разной масти. Найдите шаг, на котором рассуждение ломается, и объясните, почему.',
        'The last exercise works the other way round: the proof is already written, but its conclusion is plainly false, since horses come in different colours. Find the step where the reasoning breaks and explain why.',
      ),
    },
    {
      id: 'error',
      kind: 'widget',
      widget: 'proofsteps',
      props: { id: 'error', mode: 'finderror', problem: HORSES, title: bi('Найдите ошибку', 'Find the error') } satisfies ProofstepsProps,
    },
  ],
};

const block: Block = {
  id: 'proofsteps-demo',
  order: 906,
  hidden: true,
  title: bi('Витрина доказательств', 'Proof showcase'),
  summary: bi('Скрытый блок ядра платформы: доказательства из шагов в пяти режимах с автоматической проверкой.', 'A hidden block of the platform core: proofs built from steps in five modes with automatic checking.'),
  checklistStep: null,
  levels: {
    beginner: bi('Не писал доказательств', 'Has not written proofs'),
    intermediate: bi('Доказывал в школе или в вузе', 'Wrote proofs at school or university'),
    experienced: bi('Знает логику и индукцию', 'Knows logic and induction'),
  },
  hours: { beginner: 0.9, intermediate: 0.7, experienced: 0.4 },
  lessons: ['proofsteps-demo.tour'],
  sources,
  placement: [],
};

export default defineModule({ blocks: [block], lessons: [lesson] });
