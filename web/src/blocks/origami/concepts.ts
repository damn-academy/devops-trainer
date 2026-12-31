// The concept list of the origami course (plan §6): every concept id with
// its term in both languages and the module that introduces it. The full
// concept entries (the glossary sentence and the lesson that introduces the
// concept) are written by the package that builds that module, in
// m<NN>/concepts.ts, because `introducedIn` must name a lesson that exists;
// blocks/origami/index.ts registers those. This list is what the rest of the
// course can rely on before the modules land: the catalogue names the
// techniques and bases of a model with these terms, and the model test
// checks that a model's `catalog.techniques` and `catalog.bases` use known ids.

import { bi, type Bi } from '../../core/i18n';

export interface OrigamiTerm {
  id: string;
  /** The module (1–18) whose lessons introduce the concept. */
  module: number;
  term: Bi;
}

const T = (module: number, id: string, ru: string, en: string): OrigamiTerm => ({ id: `origami.${id}`, module, term: bi(ru, en) });

export const ORIGAMI_TERMS: OrigamiTerm[] = [
  // Module 1: the language of diagrams and first models.
  T(1, 'sheet', 'лист', 'sheet'),
  T(1, 'valley', 'складка долиной', 'valley fold'),
  T(1, 'mountain', 'складка горой', 'mountain fold'),
  T(1, 'crease', 'линия складки', 'crease'),
  T(1, 'precrease', 'предварительная складка', 'precrease'),
  T(1, 'notation', 'нотация Ёсидзавы — Рэндлетта', 'Yoshizawa–Randlett notation'),
  T(1, 'arrow-valley', 'стрелка долины', 'valley arrow'),
  T(1, 'arrow-mountain', 'стрелка горы', 'mountain arrow'),
  T(1, 'turn-over', 'переворот', 'turn over'),
  T(1, 'rotate', 'поворот', 'rotate'),
  T(1, 'landmark', 'опорная точка', 'reference point'),
  T(1, 'square-from-rect', 'квадрат из прямоугольника', 'square from a rectangle'),
  T(1, 'diagram-step', 'шаг схемы', 'diagram step'),
  // Module 2: bases and the crane.
  T(2, 'base', 'базовая форма', 'base'),
  T(2, 'kite-base', 'базовая форма «воздушный змей»', 'kite base'),
  T(2, 'fish-base', 'базовая форма «рыба»', 'fish base'),
  T(2, 'preliminary-base', 'предварительная базовая форма', 'preliminary base'),
  T(2, 'waterbomb-base', 'базовая форма «водяная бомбочка»', 'waterbomb base'),
  T(2, 'bird-base', 'базовая форма «птица»', 'bird base'),
  T(2, 'frog-base', 'базовая форма «лягушка»', 'frog base'),
  T(2, 'flap', 'клапан', 'flap'),
  T(2, 'layer', 'слой', 'layer'),
  T(2, 'inside-reverse', 'внутренняя обратная складка', 'inside reverse fold'),
  T(2, 'outside-reverse', 'внешняя обратная складка', 'outside reverse fold'),
  T(2, 'squash', 'расплющивание', 'squash fold'),
  T(2, 'petal-fold', 'складка «лепесток»', 'petal fold'),
  T(2, 'xray', 'вид на просвет', 'x-ray view'),
  T(2, 'repeat-symbol', 'знак повтора', 'repeat symbol'),
  T(2, 'inflate', 'надувание', 'inflate'),
  // Module 3: units, Sonobe and kusudama.
  T(3, 'unit', 'модуль', 'unit'),
  T(3, 'tab-pocket', 'клапан и карман', 'tab and pocket'),
  T(3, 'sonobe-unit', 'модуль Сонобе', 'Sonobe unit'),
  T(3, 'polyhedron-edge-vertex-face', 'вершины, рёбра и грани', 'vertices, edges and faces'),
  T(3, 'assembly-map', 'карта сборки', 'assembly map'),
  T(3, 'colouring-rule', 'правило раскраски', 'colouring rule'),
  T(3, 'kusudama', 'кусудама', 'kusudama'),
  // Module 4: the New Year workshop.
  T(4, 'pentagon-from-square', 'пятиугольник из квадрата', 'pentagon from a square'),
  T(4, 'hexagon-from-square', 'шестиугольник из квадрата', 'hexagon from a square'),
  T(4, 'strip-folding', 'складывание полосок', 'strip folding'),
  T(4, 'paper-weaving', 'плетение из бумаги', 'paper weaving'),
  T(4, 'fold-and-cut-practice', 'складывание с одним разрезом', 'fold and cut'),
  T(4, 'lock', 'замок модели', 'lock'),
  T(4, 'garland', 'соединение без клея', 'joining without glue'),
  // Module 5: technique.
  T(5, 'reference-point', 'система опорных точек', 'reference points'),
  T(5, 'accuracy', 'точность складывания', 'accuracy'),
  T(5, 'blintz-base', 'базовая форма «блинчик»', 'blintz base'),
  T(5, 'windmill-base', 'базовая форма «мельница»', 'windmill base'),
  T(5, 'cupboard-base', 'базовая форма «шкаф»', 'cupboard base'),
  T(5, 'rabbit-ear', 'складка «заячье ухо»', 'rabbit-ear fold'),
  T(5, 'open-sink', 'открытое утапливание', 'open sink'),
  T(5, 'closed-sink', 'закрытое утапливание', 'closed sink'),
  T(5, 'pleat', 'складка-гармошка', 'pleat'),
  T(5, 'crimp', 'складка-ступенька', 'crimp'),
  T(5, 'swivel', 'складка с поворотом', 'swivel fold'),
  T(5, 'haga-thirds', 'деление на трети по Хаге', 'Haga’s thirds'),
  T(5, 'collapse', 'складывание по заготовленным складкам', 'collapse'),
  // Module 6: boxes.
  T(6, 'masu', 'коробка масу', 'masu box'),
  T(6, 'box-lid-scaling', 'крышка к коробке', 'box lid scaling'),
  T(6, 'tato', 'тато', 'tato'),
  T(6, 'divider', 'перегородка', 'divider'),
  T(6, 'box-size-formula', 'размер коробки по листу', 'box size from the sheet'),
  // Module 7: action models, planes and flexagons.
  T(7, 'action-model', 'модель с действием', 'action model'),
  T(7, 'mechanism-hinge', 'бумажный шарнир', 'paper hinge'),
  T(7, 'paper-airplane-cg', 'центр тяжести и центр давления', 'centre of gravity and centre of pressure'),
  T(7, 'flexagon', 'флексагон', 'flexagon'),
  // Module 8: modular polyhedra.
  T(8, 'platonic-solids', 'правильные многогранники', 'Platonic solids'),
  T(8, 'euler-formula', 'формула Эйлера', 'Euler’s formula'),
  T(8, 'dual-polyhedron', 'двойственный многогранник', 'dual polyhedron'),
  T(8, 'business-card-cube', 'куб из визитных карточек', 'business-card cube'),
  T(8, 'three-colouring', 'раскраска в три цвета', 'three-colouring'),
  T(8, 'stellation', 'звёздчатая форма', 'stellation'),
  // Module 9: wet folding, paper and shape.
  T(9, 'paper-grain', 'направление волокна', 'paper grain'),
  T(9, 'paper-weight-gsm', 'плотность бумаги', 'paper weight'),
  T(9, 'sizing', 'проклейка', 'sizing'),
  T(9, 'wet-folding', 'мокрое складывание', 'wet folding'),
  T(9, 'shaping', 'лепка формы', 'shaping'),
  T(9, 'tissue-foil', 'фольга с папиросной бумагой', 'tissue foil'),
  // Module 10: tessellations.
  T(10, 'grid', 'сетка складок', 'grid'),
  T(10, 'twist-fold', 'складка-поворот', 'twist fold'),
  T(10, 'square-twist', 'квадратный поворот', 'square twist'),
  T(10, 'tessellation', 'тесселяция', 'tessellation'),
  T(10, 'miura-ori', 'складка Миуры', 'Miura fold'),
  T(10, 'waterbomb-tessellation', 'бомбочковая тесселяция', 'waterbomb tessellation'),
  T(10, 'flat-vs-3d-tessellation', 'плоские и объёмные тесселяции', 'flat and 3D tessellations'),
  // Module 11: curved creases.
  T(11, 'curved-crease', 'криволинейная складка', 'curved crease'),
  T(11, 'hypar', 'гиперболический параболоид', 'hyperbolic paraboloid'),
  T(11, 'ruling', 'прямые на изогнутой поверхности', 'rulings'),
  T(11, 'developable-surface', 'развёртывающаяся поверхность', 'developable surface'),
  // Module 12: flat foldability.
  T(12, 'crease-pattern', 'узор складок', 'crease pattern'),
  T(12, 'mv-assignment', 'расстановка гор и долин', 'mountain–valley assignment'),
  T(12, 'single-vertex', 'одна вершина', 'single vertex'),
  T(12, 'maekawa', 'теорема Маэкавы', 'Maekawa’s theorem'),
  T(12, 'kawasaki', 'теорема Кавасаки', 'Kawasaki’s theorem'),
  T(12, 'big-little-big', 'правило «большой — маленький — большой»', 'big–little–big rule'),
  T(12, 'two-colourability', 'раскраска граней в два цвета', 'two-colourability'),
  T(12, 'layer-order', 'порядок слоёв', 'layer order'),
  T(12, 'local-vs-global', 'местная и общая складываемость', 'local and global flat foldability'),
  T(12, 'np-hard-flat-folding', 'NP-трудность плоского складывания', 'NP-hardness of flat folding'),
  // Module 13: constructions by folding.
  T(13, 'huzita-justin', 'аксиомы Хузиты — Жюстина', 'Huzita–Justin axioms'),
  T(13, 'o1', 'операция O1', 'operation O1'),
  T(13, 'o2', 'операция O2', 'operation O2'),
  T(13, 'o3', 'операция O3', 'operation O3'),
  T(13, 'o4', 'операция O4', 'operation O4'),
  T(13, 'o5', 'операция O5', 'operation O5'),
  T(13, 'o6', 'операция O6', 'operation O6'),
  T(13, 'o7', 'операция O7', 'operation O7'),
  T(13, 'haga-theorems', 'теоремы Хаги', 'Haga’s theorems'),
  T(13, 'ruler-compass-limits', 'пределы циркуля и линейки', 'limits of ruler and compass'),
  T(13, 'angle-trisection', 'трисекция угла', 'angle trisection'),
  T(13, 'doubling-cube', 'удвоение куба', 'doubling the cube'),
  T(13, 'beloch-fold', 'складка Белох', 'Beloch fold'),
  T(13, 'cubic-equation', 'кубическое уравнение', 'cubic equation'),
  T(13, 'lill-method', 'метод Лилля', 'Lill’s method'),
  T(13, 'heptagon', 'правильный семиугольник', 'regular heptagon'),
  // Module 14: tree method.
  T(14, 'tree', 'дерево модели', 'tree of a model'),
  T(14, 'uniaxial-base', 'одноосная база', 'uniaxial base'),
  T(14, 'circle-packing', 'упаковка кругов', 'circle packing'),
  T(14, 'river', 'река', 'river'),
  T(14, 'active-path', 'активный путь', 'active path'),
  T(14, 'molecule', 'молекула складок', 'crease molecule'),
  T(14, 'scale-of-base', 'масштаб базы', 'scale of a base'),
  // Module 15: box pleating.
  T(15, 'box-pleating', 'коробчатое складывание', 'box pleating'),
  T(15, '22-5-grid', 'сетка 22,5°', '22.5° grid'),
  T(15, 'pleat-flap', 'клапан из полос', 'pleated flap'),
  T(15, 'grafting', 'вставка полос', 'grafting'),
  T(15, 'colour-change', 'смена цвета', 'colour change'),
  // Module 16: one cut, rigid origami, kirigami.
  T(16, 'fold-and-cut-theorem', 'теорема об одном разрезе', 'fold-and-cut theorem'),
  T(16, 'straight-skeleton', 'прямой скелет', 'straight skeleton'),
  T(16, 'rigid-origami', 'жёсткое оригами', 'rigid origami'),
  T(16, 'yoshimura-pattern', 'паттерн Ёсимуры', 'Yoshimura pattern'),
  T(16, 'kirigami', 'киригами', 'kirigami'),
  // Module 17: origami in engineering.
  T(17, 'deployable-structure', 'развёртываемая конструкция', 'deployable structure'),
  T(17, 'kresling', 'паттерн Креслинг', 'Kresling pattern'),
  T(17, 'stent', 'стент', 'stent'),
  T(17, 'dna-origami', 'ДНК-оригами', 'DNA origami'),
  T(17, 'self-folding', 'самоскладывание', 'self-folding'),
  T(17, 'metamaterial', 'метаматериал', 'metamaterial'),
  // Module 18: history.
  T(18, 'orikata', 'церемониальное складывание', 'ceremonial folding'),
  T(18, 'senbazuru', 'сэмбадзуру', 'senbazuru'),
  T(18, 'froebel-gifts', 'дары Фрёбеля', 'Fröbel’s gifts'),
  T(18, 'creative-origami', 'творческое оригами', 'creative origami'),
  T(18, 'yoshizawa-randlett', 'система Ёсидзавы — Рэндлетта', 'Yoshizawa–Randlett system'),
  T(18, 'design-revolution', 'революция в проектировании', 'design revolution'),
];

const BY_ID = new Map(ORIGAMI_TERMS.map((x) => [x.id, x]));

/** The term of a concept id, or undefined when the id is not in the plan. */
export const origamiTerm = (id: string): OrigamiTerm | undefined => BY_ID.get(id);

/** The base concept of a base model id: 'origami.base.bird' → 'origami.bird-base'. */
export const baseConcept = (baseId: string): string => `origami.${baseId.split('.').pop()}-base`;
