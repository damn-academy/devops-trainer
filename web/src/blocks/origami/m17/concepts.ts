// Concepts of module 17 «Оригами в инженерии» (course plan §6, row М17). Each
// is introduced in exactly one lesson of the module. The route-wide glossary
// scan is off, as in the neighbouring modules: the order inside the course is
// checked by the lessons' introduces/uses.

import { bi } from '../../../core/i18n';
import type { Concept } from '../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string], forms?: Concept['forms']): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn,
  scan: false,
  ...(forms ? { forms } : {}),
});

export const M17_CONCEPTS: Concept[] = [
  c('origami.deployable-structure', 'origami.deployables', ['раскрываемая конструкция', 'deployable structure'], [
    'Раскрываемая конструкция — изделие, которое хранят и перевозят сложенным, а в работе раскрывают до размера во много раз больше. Так устроены солнечные батареи и антенны спутников, экраны телескопов, подушки безопасности и стенты. Инженеру важны три вещи: насколько плотно конструкция складывается, сколькими движениями раскрывается и не мешает ли толщина материала, которая растёт с каждым сгибом.',
    'A deployable structure is a product stored and carried folded and opened in service to a size many times larger. Satellite solar arrays and antennas, telescope shades, airbags and stents work this way. An engineer cares about three things: how compactly the structure folds, how many motions it takes to open, and whether the material’s thickness, which grows with every bend, gets in the way.',
  ], { ru: ['раскрываемой конструкции', 'раскрываемую конструкцию', 'раскрываемой конструкцией', 'раскрываемые конструкции', 'раскрываемых конструкций'], en: ['deployable structures'] }),
  c('origami.stent', 'origami.stents', ['стент', 'stent'], [
    'Стент — трубка, которую вводят в сузившийся сосуд или пищевод и раскрывают там, чтобы она изнутри держала стенки. В сложенном виде стент должен быть тоньше катетера, а раскрытым — достаточно жёстким. Курибаяси и соавторы в 2006 году сделали стент из одного листа фольги сплава никеля и титана с памятью формы: лист сложен по узору гор и долин и раскрывается при температуре тела.',
    'A stent is a tube placed in a narrowed blood vessel or oesophagus and opened there to hold the walls from inside. Folded, a stent must be thinner than the catheter; open, it must be stiff enough. In 2006 Kuribayashi and colleagues made a stent from a single foil of nickel–titanium shape-memory alloy: the foil is folded on a pattern of mountains and valleys and opens at body temperature.',
  ], { ru: ['стента', 'стенту', 'стентом', 'стенте', 'стенты', 'стентов'], en: ['stents'] }),
  c('origami.dna-origami', 'origami.dna', ['ДНК-оригами', 'DNA origami'], [
    'ДНК-оригами — способ складывать фигуры размером около ста нанометров из молекул ДНК. Длинную одиночную нить проводят по фигуре змейкой, а сотни коротких нитей-скрепок, каждая из которых комплементарна двум участкам длинной нити, при медленном охлаждении стягивают её ряды. Способ предложил Пол Ротмунд в 2006 году; фигура собирается сама, без инструмента, который бы её укладывал.',
    'DNA origami is a way to fold shapes about a hundred nanometres across out of DNA molecules. A long single strand is routed through the shape as a snake, and hundreds of short staple strands, each matching two pieces of the long strand, pull its rows together as the mix slowly cools. Paul Rothemund proposed the method in 2006; the shape assembles itself, with no tool to lay it out.',
  ], { ru: [], en: [] }),
  c('origami.self-folding', 'origami.robots', ['самосборка складыванием', 'self-folding'], [
    'Самосборка складыванием — способ, при котором плоский лист складывается сам, без рук и инструментов, под действием тепла, света, влаги или тока. В работе Фелтона и соавторов 2014 года лист из полистирола, бумаги и гибкой платы нагревается, полистирол сжимается на шарнирах, и за четыре минуты лист складывается в шагающего робота. Угол каждого сгиба задают заранее, шириной зазора в бумаге.',
    'Self-folding is a way in which a flat sheet folds itself, with no hands or tools, driven by heat, light, moisture or current. In the 2014 work of Felton and colleagues a sheet of polystyrene, paper and a flexible circuit heats up, the polystyrene shrinks at the hinges, and in four minutes the sheet folds itself into a walking robot. The angle of each fold is set in advance by the width of a gap in the paper.',
  ], { ru: ['самосборки складыванием', 'самосборку складыванием'], en: [] }),
  c('origami.kresling', 'origami.metamaterials', ['узор Креслинга', 'Kresling pattern'], [
    'Узор Креслинга — узор из косых треугольников на цилиндре, по которому цилиндр складывается, поворачиваясь вокруг оси. Такой же узор возникает, когда тонкий цилиндр закручивают до потери устойчивости; Бирута Креслинг описала его, изучая складчатые структуры в природе. Башенка, сложенная по узору, жёстко не складывается: на полпути грани деформируются, и поэтому у неё два устойчивых состояния, раскрытое и сложенное.',
    'The Kresling pattern is a pattern of slanted triangles on a cylinder along which the cylinder folds while turning about its axis. The same pattern appears when a thin cylinder is twisted until it buckles; Biruta Kresling described it while studying folded structures in nature. A tower folded on the pattern does not fold rigidly: halfway the facets deform, and so it has two stable states, open and folded.',
  ], { ru: ['узора Креслинга', 'узору Креслинга', 'узором Креслинга', 'узоре Креслинга'], en: [] }),
  c('origami.metamaterial', 'origami.metamaterials', ['механический метаматериал', 'mechanical metamaterial'], [
    'Механический метаматериал — материал, свойства которого задаёт не вещество, а геометрия его ячеек. Лист Миуры при растяжении расширяется сразу в обе стороны, тогда как обычный материал сужается поперёк; ячейки Креслинга имеют два устойчивых состояния и служат механической памятью. Такие материалы проектируют, подбирая узор складок, а не состав.',
    'A mechanical metamaterial is a material whose properties are set not by its substance but by the geometry of its cells. A Miura sheet pulled one way expands both ways at once, while an ordinary material narrows crosswise; Kresling cells have two stable states and serve as mechanical memory. Such materials are designed by choosing a crease pattern, not a composition.',
  ], { ru: ['механического метаматериала', 'механические метаматериалы', 'механических метаматериалов', 'метаматериал', 'метаматериалы', 'метаматериалов'], en: ['mechanical metamaterials', 'metamaterials'] }),
];
