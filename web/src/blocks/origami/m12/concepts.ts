// Concepts introduced in module 12 «Почему складывается: плоская
// складываемость» (plan §6, row М12). The words «узор», «гора», «долина» and
// «слой» are everyday words that earlier modules use in their plain sense,
// so the prose scan is off; the order is still checked through `introduces`,
// `uses` and [[links]].

import { bi } from '../../../core/i18n';
import type { Concept } from '../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string]): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn,
  scan: false,
});

export const M12_CONCEPTS: Concept[] = [
  c('origami.crease-pattern', 'origami.cp-reading', ['схема сгибов', 'crease pattern'], [
    'Развёрнутый лист со всеми сгибами готовой модели; другое название схемы сгибов — развёртка. По схеме видно, какие линии сложены и куда, но не видно порядка, в котором их складывали.',
    'The unfolded sheet with every crease of the finished model. The pattern shows which lines are folded and which way, but not the order in which they were folded.',
  ]),
  c('origami.mv-assignment', 'origami.cp-reading', ['назначение гор и долин', 'mountain–valley assignment'], [
    'Решение для каждой линии узора, гора она или долина. Одни и те же линии с разным назначением складываются в разные формы или не складываются вовсе.',
    'The choice, for each line of a pattern, of mountain or valley. The same lines with different assignments fold into different shapes or do not fold at all.',
  ]),
  c('origami.single-vertex', 'origami.maekawa', ['вершина узора', 'vertex of a crease pattern'], [
    'Точка внутри листа, где сходятся несколько сгибов. Вершины проверяют по одной: если не складывается хотя бы одна, не складывается и весь лист.',
    'A point inside the sheet where several creases meet. Vertices are checked one by one: if even one does not fold, the whole sheet does not.',
  ]),
  c('origami.maekawa', 'origami.maekawa', ['теорема Маэкавы', 'Maekawa’s theorem'], [
    'В плоско сложенной вершине число гор и число долин отличаются на два сгиба. Отсюда следует, что сгибов в такой вершине чётное число.',
    'At a flat-folded vertex the numbers of mountains and valleys differ by two. It follows that such a vertex has an even number of creases.',
  ]),
  c('origami.kawasaki', 'origami.kawasaki', ['теорема Кавасаки', 'Kawasaki’s theorem'], [
    'Вершина с чётным числом сгибов складывается плоско, только если углы между сгибами, взятые через один, в сумме дают 180°. Для вершины без назначения гор и долин это условие и необходимое, и достаточное.',
    'A vertex with an even number of creases folds flat only if the angles between its creases, taken alternately, add up to 180°. For a vertex without an assignment this condition is both necessary and sufficient.',
  ]),
  c('origami.big-little-big', 'origami.big-little-big', ['правило «большой — маленький — большой»', 'big–little–big rule'], [
    'Если угол вершины строго меньше обоих соседних, сгибы по его краям должны быть разного вида: одна гора и одна долина. Такой угол можно сжать вместе с его сгибами и проверять меньшую вершину.',
    'If an angle of a vertex is strictly smaller than both neighbours, the creases at its sides must differ: one mountain and one valley. Such an angle can be crimped away with its creases, and the smaller vertex checked instead.',
  ]),
  c('origami.two-colourability', 'origami.two-colour', ['раскраска граней в два цвета', 'two-colouring of faces'], [
    'Грани плоско складываемого узора можно раскрасить в два цвета так, что соседние через сгиб грани разного цвета: один цвет у граней, лежащих лицом вверх, другой у перевёрнутых.',
    'The faces of a flat-foldable pattern can be coloured in two colours so that faces across a crease differ: one colour for faces lying face up, the other for flipped ones.',
  ]),
  c('origami.layer-order', 'origami.two-colour', ['порядок слоёв', 'layer order'], [
    'Какой слой бумаги лежит над каким там, где сложенная модель перекрывает саму себя. Назначение гор и долин говорит, куда повернуть каждый сгиб, а порядок слоёв — как уложить всё вместе, не проткнув бумагу.',
    'Which layer of paper lies above which wherever the folded model overlaps itself. The assignment tells which way each crease turns; the layer order tells how everything stacks without the paper passing through itself.',
  ]),
  c('origami.local-vs-global', 'origami.global', ['локальная и глобальная складываемость', 'local and global flat-foldability'], [
    'Узор складывается локально, если по отдельности складывается каждая вершина, и глобально, если складывается весь лист сразу. Второе не следует из первого: слои далёких вершин могут мешать друг другу.',
    'A pattern is locally flat-foldable if each vertex folds on its own, and globally if the whole sheet folds at once. The second does not follow from the first: layers of distant vertices can get in each other’s way.',
  ]),
  c('origami.np-hard-flat-folding', 'origami.global', ['NP-трудность складывания', 'NP-hardness of flat folding'], [
    'Маршалл Берн и Барри Хейс в 1996 году доказали, что в общем случае задача о том, складывается ли узор плоско, NP-трудна: быстрого способа, который годился бы для любого узора, по-видимому, нет.',
    'Marshall Bern and Barry Hayes proved in 1996 that deciding whether a crease pattern folds flat is NP-hard in general: there is, as far as anyone knows, no fast method that works for every pattern.',
  ]),
];
