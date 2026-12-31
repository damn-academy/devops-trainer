// Module 17, lesson 3 «Телескопы и звёздные экраны». The Lawrence Livermore
// space telescope with a 100 m folding lens (Eyeglass) after Robert Lang's
// design, NASA JPL's starshade, and the BYU/JPL solar array. Living model:
// origami.x.eng-disk (petals wound round the body, the thickness that sets
// the bundle's size). Modern designs are described in words only.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { look, mcq, note, options, quiz, src, text } from './kit';
import { M17_SOURCES as S } from './sources';

export const TELESCOPE_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m17-disk-thickness',
    bi(
      'Экран из 16 лепестков намотан на корпус и едва помещается в обтекатель. Конструкторы хотят сделать лепестки из материала вдвое толще. Что предложить, чтобы свёрток по-прежнему поместился?',
      'A shade of 16 petals is wound round the body and barely fits the fairing. The designers want to make the petals from a material twice as thick. What should be proposed so the bundle still fits?',
    ),
    options(
      [bi('Уменьшить число лепестков или их длину, чтобы суммарное сечение пакета не выросло.', 'Reduce the number of petals or their length, so that the total cross-section of the pack does not grow.'), bi('Площадь кольца из витков равна суммарному сечению лепестков, то есть числу лепестков, умноженному на их длину и толщину. Если толщина выросла вдвое, вдвое меньше должно стать произведение числа лепестков на длину.', 'The ring of turns has the same area as the total cross-section of the petals, the number of petals times their length times their thickness. If the thickness doubles, the number of petals times the length has to halve.')],
      [bi('Намотать лепестки туже, тогда толщина не важна.', 'Wind the petals tighter; then the thickness does not matter.'), bi('Даже без зазоров между витками каждый виток добавляет к радиусу толщину пакета. Туже намотать можно, но тоньше от этого материал не станет.', 'Even with no gaps between the turns, every turn adds the pack thickness to the radius. One can wind tighter, but the material does not get thinner.')],
      [bi('Ничего не менять, потому что толщина влияет только на вес, а не на размер свёртка.', 'Nothing, because thickness affects only the weight, not the size of the bundle.'), bi('Толщина накапливается с каждым витком, поэтому от неё прямо зависит диаметр свёртка. Об этом же говорил инженер JPL Брайан Триз о складной солнечной батарее.', 'Thickness accumulates with every turn, so the bundle’s diameter depends on it directly. The JPL engineer Brian Trease said the same about the folding solar array.')],
    ),
    ['origami.deployable-structure'],
  ),
];

export const telescopesLesson: Lesson = {
  id: 'origami.telescopes',
  block: 'origami',
  title: bi('Телескопы и звёздные экраны', 'Telescopes and starshades'),
  summary: bi(
    'Чтобы увидеть планеты у далёких звёзд, нужны линзы и экраны в десятки метров, а ракета выводит на орбиту груз шириной лишь в несколько метров. Урок рассказывает о складной линзе Ливерморской лаборатории по проекту Роберта Лэнга и о звёздном экране NASA, а живая модель показывает, как лепестки большого диска наматывают на корпус аппарата.',
    'To see planets around distant stars, lenses and shades tens of metres across are needed, while a rocket carries a payload a few metres wide. The lesson tells about the folding lens of the Livermore laboratory after Robert Lang’s design and about NASA’s starshade, and a living model shows how the petals of a big disk are wound round a spacecraft.',
  ),
  introduces: [],
  uses: ['origami.deployable-structure', 'origami.miura-ori', 'origami.tree', 'origami.crease-pattern'],
  tier: 'core',
  minutes: 25,
  sources: src([S.cabinet, S.langWiki, S.spinoffLang, S.jplStarshade, S.nasaStarshade, S.jplSolar]),
  sections: [
    text(
      'hook',
      'Чем больше диаметр телескопа, тем более мелкие и тусклые объекты он различает. Но зеркало или линзу в сто метров не построить на Земле и не вывести на орбиту целиком, потому что под обтекателем всего несколько метров. Поэтому инженеры предлагают делать оптику из тонкой плёнки, складывать её для запуска и раскрывать на орбите. В этом уроке вы увидите два таких проекта и поймёте, что на самом деле ограничивает размер сложенного свёртка.',
      'The larger a telescope’s diameter, the smaller and fainter the objects it can resolve. But a mirror or a lens a hundred metres across cannot be built on Earth and lifted on a rocket in one piece: there are only a few metres under the fairing. So engineers propose making optics from thin film, folding it for launch and opening it in orbit. In this lesson you will see two such projects and understand what really limits the size of the folded bundle.',
      'hook',
    ),
    text(
      'eyeglass',
      'Роберт Лэнг, автор алгоритмов проектирования оригами, о которых вы читали в модуле о дереве и молекулах, по образованию физик и с 1988 года работал в Лаборатории реактивного движения NASA. В интервью журналу Cabinet в 2005 году он рассказал о проекте Ливерморской национальной лаборатории имени Лоуренса: космическом телескопе с апертурой 100\u00a0м, длиной с футбольное поле. Главной линзой должна была служить дифракционная линза, рисунок канавок на тонком пластике вроде плёнки для проектора. Стометровую плёнку нужно было отправить на ракете шириной в несколько метров, и, по словам Лэнга, это почти неизбежно требует складывания. Лаборатория построила по его проекту прототип диаметром 5\u00a0м, и он хорошо показал себя на испытаниях. В статье о Лэнге в Википедии этот телескоп называется Eyeglass.',
      'Robert Lang, author of the origami design algorithms you read about in the module on trees and molecules, is a physicist by training and worked at NASA’s Jet Propulsion Laboratory from 1988. In a 2005 interview with Cabinet magazine he described a project of the Lawrence Livermore National Laboratory: a space telescope with a 100\u00a0m aperture, the length of a football field. The main lens was to be a diffractive lens, a pattern of grooves on thin plastic like overhead projector film. The hundred-metre film had to go up on a rocket a few metres wide, and, as Lang put it, that pretty much stipulates some form of folding. The laboratory built a prototype 5\u00a0m across after his design, and it performed well in tests. The Wikipedia article on Lang calls this telescope Eyeglass.',
    ),
    text(
      'starshade',
      'Второй проект, о котором пойдёт речь, — звёздный экран NASA. Планета у далёкой звезды гораздо тусклее самой звезды, и в её свете планету не разглядеть. Экран летит перед телескопом и закрывает звезду, так что телескоп видит свет планет рядом с ней. По сообщению JPL 2017 года, экран должен раскрываться в космосе до диаметра около 26\u00a0м, примерно с бейсбольное поле. Узор его складывания проектировали технолог JPL Манан Арья, которого в JPL называют главным оригамистом проекта, и стажёр Роберт Саласар. На странице программы NASA описаны центральный диск экрана и отдельная система, которая разворачивает его лепестки после запуска. Сами узоры складок экрана принадлежат их авторам, поэтому живая модель ниже показывает только принцип: лепестки большого диска для запуска наматываются на корпус и разматываются на орбите.',
      'The second project is NASA’s starshade. A planet around a distant star is far fainter than the star, and in its glare the planet cannot be seen. The shade flies in front of the telescope and blocks the star, so the telescope sees the light of planets close to it. According to a 2017 JPL story, the shade is to open in space to a diameter of about 26\u00a0m, roughly the size of a baseball diamond. Its folding pattern was designed by the JPL technologist Manan Arya, whom JPL calls the project’s origamist in chief, and the intern Robert Salazar. NASA’s programme page describes the shade’s inner disk and a separate subsystem that unfurls its petals after launch. The crease patterns of the shade belong to their authors, so the living model below shows only the principle: the petals of a big disk are wound round the body for launch and unwound in orbit.',
    ),
    ...look(
      'disk',
      'origami.x.eng-disk',
      bi(
        'На модели вид сверху на аппарат с большим диском из лепестков. Сначала лепестки намотаны на корпус и лежат внутри круга обтекателя, потом разматываются, а в конце диск сворачивается обратно. Следите за строками справа: какого диаметра раскрытый диск, какого свёрток и помещается ли свёрток в обтекатель.',
        'The model is a top view of a spacecraft with a big disk of petals. First the petals are wound round the body inside the fairing circle, then they unwind, and at the end the disk wraps back. Watch the lines on the right: how wide the open disk is, how wide the bundle is, and whether the bundle fits the fairing.',
      ),
      bi(
        'Кнопки над рисунком переключают шаги. Ручки «Диаметр диска», «Число лепестков» и «Толщина пакета лепестка» меняют конструкцию; отрезок внизу показывает масштаб, потому что свёрнутый диск нарисован крупнее раскрытого. В разделе «Сломать» материал можно сделать в пять раз толще расчётного.',
        'The buttons above the drawing switch steps. The «Disk diameter», «Number of petals» and «Petal pack thickness» knobs change the design; the bar at the bottom shows the scale, because the wound disk is drawn larger than the open one. In the «Break» section the material can be made five times thicker than designed.',
      ),
    ),
    text(
      'after-model',
      'Модель показывает то, о чём говорил Брайан Триз из JPL: каждый виток добавляет к свёртку толщину материала, и при толстом материале свёрток перестаёт помещаться, как бы ловко ни был придуман узор. Площадь кольца, которое занимают витки, равна суммарному сечению всех лепестков, поэтому диаметр свёртка задают корпус, число и длина лепестков и толщина пакета. Группа Университета Бригама Янга и JPL, в которую входил Лэнг, учла это в солнечной батарее 2013 года, которая раскрывается с 2,7 до 25\u00a0м, то есть больше чем в девять раз.',
      'The model shows what Brian Trease of JPL was talking about: every turn adds the material’s thickness to the bundle, and with a thick material the bundle stops fitting, however cleverly the pattern is designed. The ring the turns occupy has the same area as the total cross-section of all the petals, so the bundle’s diameter is set by the body, the number and length of the petals and the pack thickness. The group from Brigham Young University and JPL that included Lang took this into account in their 2013 solar array, which opens from 2.7 to 25\u00a0m, more than nine times.',
    ),
    quiz('quiz-1', 'origami.q.m17-disk-thickness'),
    note(
      'summary',
      'Большую оптику для космоса делают из тонкой плёнки и складывают для запуска: так задумана стометровая линза Ливерморской лаборатории по проекту Лэнга и 26-метровый звёздный экран NASA. Размер свёртка ограничивает толщина материала, потому что каждый виток или слой добавляет её к размеру.',
      'Large optics for space are made of thin film and folded for launch: this is the idea of the hundred-metre Livermore lens after Lang’s design and of NASA’s 26-metre starshade. The size of the bundle is limited by the material’s thickness, because every turn or layer adds it to the size.',
    ),
  ],
};
