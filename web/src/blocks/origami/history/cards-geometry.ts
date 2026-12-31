// «Откуда она» cards of the geometric patterns and engineering models: who
// described the pattern and what engineers did with it. Each fact cites the
// pages it was checked against (sources.ts).

import { bi } from '../../../core/i18n';
import type { HistoryCard } from './types';

export const FLEXAGON: HistoryCard = {
  id: 'origami.history.flexagon',
  title: bi('Гексафлексагон', 'Hexaflexagon'),
  kind: 'mathematical',
  models: ['flexagon', 'hexaflexagon', 'trihexaflexagon', 'tetraflexagon'],
  year: 1939,
  when: bi('1939', '1939'),
  mapNode: 'math',
  lesson: 'origami.math-revolution',
  facts: [
    { text: bi(
      'Первый флексагон открыл в 1939 году английский студент Принстонского университета Артур Стоун: американская бумага не помещалась в его английскую папку, он обрезал края листов и стал складывать из обрезков полоски.',
      'The first flexagon was discovered in 1939 by Arthur Stone, an English student at Princeton: his American paper did not fit his English binder, so he cut off the ends of the sheets and began folding the strips.',
    ), src: ['en-flexagon', 'ru-flexagon'] },
    { text: bi(
      'Стоун и его друзья Брайант Такерман, Ричард Фейнман и Джон Тьюки образовали «Принстонский флексагонный комитет» и изучали, как устроены такие фигуры.',
      'Stone and his friends Bryant Tuckerman, Richard Feynman and John Tukey formed the Princeton Flexagon Committee to study how such figures work.',
    ), src: ['en-flexagon'] },
  ],
  result: { text: bi(
    'В декабре 1956 года Мартин Гарднер написал о флексагонах статью для Scientific American, и с неё началась его многолетняя колонка «Математические игры».',
    'In December 1956 Martin Gardner wrote an article about flexagons for Scientific American, and it launched his long-running “Mathematical Games” column.',
  ), src: ['en-flexagon'] },
};

export const MIURA: HistoryCard = {
  id: 'origami.history.miura-ori',
  title: bi('Складка Миуры', 'Miura fold'),
  proper: true,
  kind: 'engineering',
  models: ['miura-ori', 'miura', 'miura-fold', 'miura-panel', 'miura-map'],
  year: 1985,
  when: bi('1985', '1985'),
  mapNode: 'engineering',
  lesson: 'origami.math-revolution',
  facts: [
    { text: bi(
      'Узор из одинаковых параллелограммов назван по имени японского астрофизика Корё Миуры, родившегося в 1930 году. В 1985 году он описал этот узор в отчёте Института космических и астронавтических наук как способ упаковать большую плёнку для раскрытия в космосе.',
      'The pattern of identical parallelograms is named after the Japanese astrophysicist Kōryō Miura, born in 1930. In 1985 he described it in a report of the Institute of Space and Astronautical Science as a way to pack a large membrane for deployment in space.',
    ), src: ['en-miura-fold', 'en-miura', 'ru-miura-ori'] },
    { text: bi(
      'Лист, сложенный по этому узору, раскрывается одним движением, если потянуть его за противоположные края.',
      'A sheet folded in this pattern unpacks in one motion when it is pulled by its opposite ends.',
    ), src: ['en-miura-fold'] },
  ],
  result: { text: bi(
    'Японский аппарат Space Flyer Unit, запущенный 18 марта 1995 года и возвращённый на Землю в январе 1996 года, нёс эксперимент 2D Array. Википедия пишет, что его панель раскрывалась из сложенного по Миуре положения, хотя статья о самом аппарате Миуру не упоминает.',
    'The Japanese Space Flyer Unit, launched on 18 March 1995 and brought back to Earth in January 1996, carried the 2D Array experiment. Wikipedia says that its array deployed from a Miura-folded configuration, although the article on the spacecraft itself does not mention Miura.',
  ), src: ['en-sfu', 'en-miura-fold'] },
};

export const YOSHIMURA: HistoryCard = {
  id: 'origami.history.yoshimura',
  title: bi('Узор Ёсимуры', 'Yoshimura pattern'),
  proper: true,
  kind: 'mathematical',
  models: ['yoshimura', 'yoshimura-pattern', 'yoshimura-cylinder'],
  year: 1955,
  when: bi('1955', '1955'),
  mapNode: 'engineering',
  lesson: 'origami.math-revolution',
  facts: [
    { text: bi(
      'Ёсимару Ёсимура из Токийского университета изучал, почему тонкостенный цилиндр теряет устойчивость, когда его сжимают вдоль оси. Его работа вышла по-английски в 1955 году в серии технических переводов NACA, предшественницы NASA.',
      'Yoshimaru Yoshimura of the University of Tokyo studied why a thin-walled cylinder buckles when it is compressed along its axis. His work came out in English in 1955 in the technical memoranda of NACA, the predecessor of NASA.',
    ), src: ['nasa-yoshimura'] },
    { text: bi(
      'Сжатый цилиндр сминается в узор из ромбов, и этот узор называют узором Ёсимуры.',
      'The compressed cylinder crumples into a pattern of diamonds, and that pattern is called the Yoshimura pattern.',
    ), src: ['en-yoshimura'] },
  ],
  result: { text: bi(
    'Узор, найденный как форма разрушения металла, стал узором складок из равнобедренных треугольников, и по нему складывают из плоского листа так называемый фонарь Шварца. В отличие от складки Миуры, сложить такой цилиндр в компактное положение можно, только если грани слегка изгибаются.',
    'A pattern found as a way metal fails became a crease pattern of isosceles triangles, and a flat sheet folded along it makes the so-called Schwarz lantern. Unlike the Miura fold, such a cylinder reaches a compact state only if its panels bend slightly.',
  ), src: ['en-yoshimura'] },
};

export const KRESLING: HistoryCard = {
  id: 'origami.history.kresling',
  title: bi('Башня Кресслинг', 'Kresling tower'),
  proper: true,
  kind: 'engineering',
  models: ['kresling', 'kresling-tower', 'kresling-pattern'],
  year: 1994,
  when: bi('1990-е годы', 'the 1990s'),
  mapNode: 'engineering',
  lesson: 'origami.math-revolution',
  facts: [
    { text: bi(
      'Узор назван по имени исследовательницы Бируты Кресслинг, которая изучала, как складывается тонкостенный цилиндр, если его закручивать. Её работы об этом узоре выходят с 1990-х годов.',
      'The pattern is named after the researcher Biruta Kresling, who studied how a thin-walled cylinder folds when it is twisted. Her papers on the pattern have appeared since the 1990s.',
    ), src: ['kresling-2020'] },
    { text: bi(
      'В закрученном цилиндре нет ни растяжения, ни коробления: стенка только поворачивается, складываясь по прямым складкам.',
      'In the twisted cylinder there is neither stretching nor warping: the wall only twists, folding along straight creases.',
    ), src: ['kresling-2020'] },
  ],
  result: { text: bi(
    'Название «узор Кресслинг» ввёл Стюарт в 1999 году. В 2020 году Кресслинг описала пять форм этого узора, которые прежде считали невозможными для листа с прямыми складками.',
    'The name “Kresling pattern” was introduced by Stewart in 1999. In 2020 Kresling described five forms of the pattern that had been held impossible to make from a sheet with straight folds.',
  ), src: ['kresling-2020'] },
};

export const HYPAR: HistoryCard = {
  id: 'origami.history.hypar',
  title: bi('Гиперболический параболоид', 'Hyperbolic paraboloid'),
  kind: 'mathematical',
  models: ['hypar', 'hyperbolic-paraboloid'],
  year: 1927,
  when: bi('1927–1928', '1927–1928'),
  mapNode: 'europe',
  lesson: 'origami.europe-froebel',
  facts: [
    { text: bi(
      'В 1927–1928 годах на занятиях Йозефа Альберса в Баухаусе студенты сложили одни из самых ранних известных фигур из прямых складок, в том числе ранний гиперболический параболоид из концентрических квадратов.',
      'In 1927–1928 the students of Josef Albers’s class at the Bauhaus made some of the earliest known straight-crease foldings, including an early hyperbolic paraboloid from concentric squares.',
    ), src: ['demaine-curved-history', 'en-albers'] },
    { text: bi(
      'В 2011 году Эрик и Мартин Демейны, Ви Харт, Грегори Прайс и Томохиро Тати доказали, что из бумаги нулевой толщины эту фигуру по её обычному узору сложить нельзя, а с дополнительными складками можно.',
      'In 2011 Erik and Martin Demaine, Vi Hart, Gregory Price and Tomohiro Tachi proved that zero-thickness paper cannot be folded into this shape along its usual crease pattern, but can be with extra creases.',
    ), src: ['demaine-hypar'] },
  ],
  result: { text: bi(
    'Фигура, которую складывают почти сто лет, оказалась не тем, чем выглядит: настоящая бумага изгибается между складками или незаметно добавляет новые.',
    'A figure folded for almost a hundred years turned out not to be what it seems: real paper bends between the creases or adds new ones unnoticed.',
  ), src: ['demaine-hypar'] },
};

export const CURVED: HistoryCard = {
  id: 'origami.history.curved-crease',
  title: bi('Кривые складки', 'Curved creases'),
  kind: 'mathematical',
  models: ['curved-crease', 'concentric-circles', 'huffman-tower', 'curved-folding'],
  year: 1927,
  when: bi('1920-е годы', 'the 1920s'),
  mapNode: 'europe',
  lesson: 'origami.math-revolution',
  facts: [
    { text: bi(
      'Самое раннее известное складывание по кривым линиям — работа студента Баухауса 1920-х годов.',
      'The earliest known curved-crease sculpture is a student’s work at the Bauhaus in the 1920s.',
    ), src: ['demaine-curved-history'] },
    { text: bi(
      'Дэвид Хаффман (1925–1999), автор кода Хаффмана, с 1970-х годов складывал фигуры с кривыми складками и стал одним из первых исследователей математики оригами.',
      'David Huffman (1925–1999), the inventor of Huffman coding, folded curved-crease figures from the 1970s on and became one of the pioneers of mathematical origami.',
    ), src: ['en-huffman', 'demaine-huffman'] },
  ],
  result: { text: bi(
    'Хаффман придумал и сложил больше сотни тесселяций с прямыми складками. После его смерти Эрик Демейн с соавторами восстановили их узоры складок по сохранившимся моделям и наброскам и опубликовали разбор в 2013 году.',
    'Huffman designed and folded over a hundred straight-crease tessellations. After his death Erik Demaine and his co-authors reverse-engineered their crease patterns from his models and sketches and published the analysis in 2013.',
  ), src: ['demaine-huffman'] },
};

export const TWIST: HistoryCard = {
  id: 'origami.history.twist-tessellation',
  title: bi('Тесселяции из поворотов', 'Twist tessellations'),
  kind: 'mathematical',
  models: ['square-twist', 'twist-tessellation', 'square-twist-tessellation', 'triangle-twist', 'hexagon-twist'],
  year: 1960,
  when: bi('1960-е годы', 'the 1960s'),
  mapNode: 'math',
  lesson: 'origami.math-revolution',
  facts: [
    { text: bi(
      'В 1960-х годах японский мастер Сюдзо Фудзимото первым систематически изучил тесселяции из поворотных складок.',
      'In the 1960s the Japanese folder Shuzo Fujimoto was the first to explore twist-fold tessellations systematically.',
    ), src: ['en-origami'] },
    { text: bi(
      'В те же годы, с 1960 по 1966 год, американский художник и учёный Рон Реш исследовал, какие конструкции можно получить из сложенной бумаги, и запатентовал несколько узоров тесселяций.',
      'In the same years, from 1960 to 1966, the American artist and scientist Ron Resch investigated the structures obtainable from folded paper and patented several tessellation patterns.',
    ), src: ['en-resch', 'en-origami'] },
  ],
  result: { text: bi(
    'Тесселяции стали отдельным направлением оригами, где лист превращается не в фигуру, а в повторяющийся рельеф.',
    'Tessellations became a branch of origami of their own, in which the sheet becomes not a figure but a repeating relief.',
  ), src: ['en-origami'] },
};

export const FOLD_CUT: HistoryCard = {
  id: 'origami.history.fold-and-cut',
  title: bi('Один разрез', 'Fold and one cut'),
  kind: 'mathematical',
  models: ['fold-and-cut', 'one-cut-star', 'fold-and-cut-star'],
  year: 1721,
  when: bi('не позже 1721 года', 'by 1721'),
  mapNode: 'math',
  lesson: 'origami.math-revolution',
  facts: [
    { text: bi(
      'Самая ранняя известная задача «сложи и разрежь один раз» напечатана в японской книге головоломок «Вакоку тиэкураба» 1721 года.',
      'The earliest known fold-and-cut problem was printed in the Japanese puzzle book “Wakoku Chiyekurabe” in 1721.',
    ), src: ['en-fold-cut'] },
    { text: bi(
      'В 1922 году фокусник Гарри Гудини описал в книге «Бумажная магия Гудини», как вырезать пятиконечную звезду одним разрезом.',
      'In 1922 the magician Harry Houdini described in “Houdini’s Paper Magic” how to cut out a five-pointed star with one cut.',
    ), src: ['en-fold-cut'] },
  ],
  result: { text: bi(
    'В 1999 году Эрик Демейн, Мартин Демейн и Анна Любив опубликовали доказательство того, что одним прямым разрезом после складывания можно вырезать любую фигуру из прямых отрезков.',
    'In 1999 Erik Demaine, Martin Demaine and Anna Lubiw published the proof that after folding, one straight cut can produce any shape made of straight segments.',
  ), src: ['en-fold-cut'] },
};

export const STENT: HistoryCard = {
  id: 'origami.history.stent',
  title: bi('Оригами-стент', 'Origami stent'),
  kind: 'engineering',
  models: ['stent', 'origami-stent', 'stent-tube'],
  year: 2006,
  when: bi('2006', '2006'),
  mapNode: 'engineering',
  lesson: 'origami.math-revolution',
  facts: [
    { text: bi(
      'В 2006 году К. Курибаяси и шесть соавторов описали в журнале Materials Science and Engineering A самораскрывающийся стент-графт для медицины. Его складывали по принципу оригами из фольги сплава титана и никеля с памятью формы.',
      'In 2006 K. Kuribayashi and six co-authors described in Materials Science and Engineering A a self-deployable stent graft for biomedical use. It was folded on origami principles from a nickel-titanium shape-memory alloy foil.',
    ), src: ['doi-stent'] },
  ],
  result: { text: bi(
    'Стент из одного сложенного листа показал, что складку можно рассчитать так, чтобы сложенное изделие раскрывалось само.',
    'A stent from one folded sheet showed that a fold can be designed so that a folded device deploys by itself.',
  ), src: ['doi-stent'] },
};

export const DNA: HistoryCard = {
  id: 'origami.history.dna-origami',
  title: bi('ДНК-оригами', 'DNA origami'),
  kind: 'engineering',
  models: ['dna-origami', 'dna-smiley'],
  year: 2006,
  when: bi('2006', '2006'),
  mapNode: 'engineering',
  lesson: 'origami.math-revolution',
  facts: [
    { text: bi(
      'В 2006 году Пол Ротмунд опубликовал в Nature способ складывать из ДНК фигуры заданной формы: длинную одиночную нить около 7000 звеньев укладывают змейкой и скрепляют более чем двумя сотнями коротких нитей-скрепок.',
      'In 2006 Paul Rothemund published in Nature a way to fold DNA into shapes of a chosen form: a long single strand of about 7,000 bases is laid out in a raster and held by more than two hundred short staple strands.',
    ), src: ['doi-dna'] },
    { text: bi(
      'Фигуры получились размером около 100 нанометров, и среди них был смайлик.',
      'The shapes were roughly 100 nanometres across, and one of them was a smiley face.',
    ), src: ['doi-dna', 'en-dna-origami'] },
  ],
  result: { text: bi(
    'Название «оригами» здесь условно, ведь ДНК не сгибают руками, но мысль та же: длинную нить укладывают по заранее рассчитанному узору, и форма возникает из правил укладки.',
    'The name “origami” is a metaphor here, since nobody bends DNA by hand, but the idea is the same: a long strand is laid out along a pattern worked out in advance, and the shape arises from the rules of the layout.',
  ), src: ['doi-dna'] },
};

export const ROBOT: HistoryCard = {
  id: 'origami.history.self-folding-robot',
  title: bi('Робот, который складывается сам', 'Self-folding robot'),
  kind: 'engineering',
  models: ['self-folding-robot', 'self-folding'],
  year: 2014,
  when: bi('2014', '2014'),
  mapNode: 'engineering',
  lesson: 'origami.math-revolution',
  facts: [
    { text: bi(
      'В 2014 году Сэмюэл Фелтон, Майкл Толли, Эрик Демейн, Даниэла Рус и Роберт Вуд опубликовали в Science способ строить машины, которые складываются сами.',
      'In 2014 Samuel Felton, Michael Tolley, Erik Demaine, Daniela Rus and Robert Wood published in Science a method for building self-folding machines.',
    ), src: ['doi-robot'] },
  ],
  result: { text: bi(
    'Их робот, вдохновлённый оригами, складывался из плоского листа за четыре минуты и уходил своим ходом без помощи человека.',
    'Their origami-inspired robot folded itself from a flat sheet in four minutes and walked away without human help.',
  ), src: ['doi-robot'] },
};

export const GEOMETRY_CARDS: HistoryCard[] = [HYPAR, CURVED, FLEXAGON, YOSHIMURA, TWIST, FOLD_CUT, MIURA, KRESLING, STENT, DNA, ROBOT];
