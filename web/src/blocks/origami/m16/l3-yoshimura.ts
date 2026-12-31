// Module 16, lesson 3 «Паттерн Ёсимуры». A crushed can shows diamonds: the
// pattern a thin cylinder takes under axial compression. Why it appears with
// a jump (buckling) and not smoothly: the pattern is not rigidly foldable,
// the faces would have to stretch. Living model: fold.design in mode
// yoshimura, with strain shown on the faces.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { design, mcq, note, options, quiz, src, text } from '../m14/kit';
import { M16_SOURCES as S } from './sources';

export const YOSHIMURA_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m16-yoshimura-jump',
    bi(
      'Вы медленно и равномерно сжимаете бумажный цилиндр вдоль оси. Долгое время ничего не видно, а потом стенка вдруг проваливается ромбами. Почему ромбы появляются рывком, а не постепенно?',
      'You compress a paper cylinder along its axis slowly and evenly. For a long time nothing shows, and then the wall suddenly caves in in rhombi. Why do the rhombi appear with a jump rather than gradually?',
    ),
    options(
      [bi('Узор Ёсимуры жёстко не складывается: чтобы перейти в него плавно, граням пришлось бы растянуться, поэтому стенка держит форму, пока не потеряет устойчивость.', 'The Yoshimura pattern does not fold rigidly: to pass into it smoothly the faces would have to stretch, so the wall keeps its shape until it loses stability.'), bi('По дороге от гладкого цилиндра к ромбам треугольники должны менять длины сторон. Бумага сопротивляется растяжению, копит напряжение и при потере устойчивости сразу перескакивает в форму, где напряжения мало.', 'On the way from the smooth cylinder to the rhombi the triangles would have to change the lengths of their sides. Paper resists stretching, stores stress and, when it loses stability, jumps at once into the shape where stress is low.')],
      [bi('Бумага неоднородна, и ромбы появляются там, где она тоньше.', 'Paper is uneven, and rhombi appear where it is thinner.'), bi('Неоднородность решает, где начнётся провал, но не объясняет рывка и правильного узора: ромбы одинаковы по всей окружности.', 'Unevenness decides where the collapse starts but does not explain the jump or the regular pattern: the rhombi are identical all round.')],
      [bi('Узор складывается жёстко, но у него много степеней свободы, и он выбирает момент сам.', 'The pattern folds rigidly but has many degrees of freedom and picks the moment itself.'), bi('Если бы узор складывался жёстко, стенка уходила бы в ромбы плавно, как лист Миуры, без накопленного напряжения и без рывка.', 'If the pattern folded rigidly, the wall would go into rhombi smoothly, like a Miura sheet, with no stored stress and no jump.')],
    ),
    ['origami.yoshimura-pattern', 'origami.rigid-origami'],
  ),
];

export const yoshimuraLesson: Lesson = {
  id: 'origami.yoshimura',
  block: 'origami',
  title: bi('Паттерн Ёсимуры', 'The Yoshimura pattern'),
  summary: bi(
    'Тонкая банка, которую сжимают вдоль оси, сминается правильными ромбами. Этот узор описал японский инженер Ёсимару Ёсимура, и его можно сложить из бумаги. Урок показывает, почему цилиндр переходит в ромбы рывком: узор жёстко не складывается, и по дороге грани должны были бы растянуться.',
    'A thin can compressed along its axis crumples into regular rhombi. The Japanese engineer Yoshimaru Yoshimura described this pattern, and it can be folded from paper. The lesson shows why the cylinder passes into rhombi with a jump: the pattern does not fold rigidly, and on the way the faces would have to stretch.',
  ),
  introduces: ['origami.yoshimura-pattern'],
  uses: ['origami.rigid-origami', 'origami.developable-surface', 'origami.tessellation', 'origami.miura-ori', 'origami.crease-pattern'],
  tier: 'core',
  minutes: 20,
  sources: src([S.yoshimuraNaca, S.yoshimuraWiki, S.gfa], [S.yoshimuraNaca, S.yoshimuraWiki]),
  sections: [
    text(
      'hook',
      'Поставьте пустую тонкую банку из-под газировки на пол и аккуратно надавите сверху ладонью. Банка какое-то время держит вес, а потом стенка с хрустом проваливается, и на ней проступают ромбы, сложенные один к другому. Тот же узор возникает на бумажной трубке и на тонкостенных конструкциях самолётов и ракет, если их сжать вдоль оси. Инженеры изучали этот узор, потому что он определяет, какую нагрузку выдерживает стенка, а мастера оригами складывают его нарочно, потому что он красив.',
      'Stand an empty thin soda can on the floor and press down on it gently with your palm. The can holds the weight for a while, then the wall caves in with a crunch, and rhombi fitted one to the next show on it. The same pattern appears on a paper tube and on the thin-walled structures of aircraft and rockets when they are compressed along their axis. Engineers studied the pattern because it decides what load the wall can carry, and origami folders fold it on purpose because it is beautiful.',
      'hook',
    ),
    text(
      'idea',
      '[[origami.yoshimura-pattern|Паттерн Ёсимуры]] состоит из одинаковых ромбов, расположенных рядами со сдвигом на половину ромба, и каждый ромб разделён горизонтальной складкой на два треугольника. Если сложить такой узор на полоске бумаги и свернуть её в трубку, получится многогранный цилиндр: каждое кольцо треугольников по очереди смотрит вершинами внутрь и наружу. Японский инженер Ёсимару Ёсимура описал эту форму математически, изучая, как сминаются тонкие цилиндрические оболочки; английский перевод его работы вышел в 1955 году в серии технических записок NACA, предшественницы NASA. Ёсимура показал, что стенка, смятая ромбами, почти не растягивается: её поверхность близка к [[origami.developable-surface|развёртывающейся]], то есть её можно получить изгибом листа без растяжения.',
      'The [[origami.yoshimura-pattern|Yoshimura pattern]] consists of identical rhombi set in rows offset by half a rhombus, and each rhombus is divided by a horizontal crease into two triangles. If this pattern is folded on a strip of paper and the strip is rolled into a tube, the result is a polyhedral cylinder: each ring of triangles points its vertices inwards and outwards in turn. The Japanese engineer Yoshimaru Yoshimura described this shape mathematically while studying how thin cylindrical shells crumple; the English translation of his work came out in 1955 in the series of technical memoranda of NACA, the predecessor of NASA. Yoshimura showed that a wall crumpled in rhombi hardly stretches: its surface is close to [[origami.developable-surface|developable]], that is, it can be made by bending a sheet without stretching it.',
    ),
    text(
      'not-rigid',
      'Почему же банка проваливается рывком? Сравните узор Ёсимуры с листом Миуры из прошлого урока. Лист Миуры складывается [[origami.rigid-origami|жёстко]]: на всём пути его грани плоские и сохраняют размеры, поэтому он сжимается плавно и без сопротивления. Узор Ёсимуры так сложиться не может, и причина в его геометрии. Гладкий цилиндр и полностью сложенный многогранник — два состояния, в которых грани не растянуты, но между ними нет пути, на котором треугольники сохраняли бы длины своих сторон. Чтобы плавно перейти от одного к другому, треугольникам пришлось бы растягиваться и сжиматься.\n\nПоэтому стенка сначала сопротивляется и копит напряжение, а когда нагрузка становится слишком большой, теряет устойчивость и перескакивает сразу в состояние ромбов, где напряжения снова мало. Инженеры называют такой перескок потерей устойчивости, по-английски buckling. Сложенный из бумаги цилиндр Ёсимуры ведёт себя похоже: его можно сжать и растянуть, но в середине пути бумага заметно пружинит.',
      'Why, then, does the can cave in with a jump? Compare the Yoshimura pattern with the Miura sheet of the previous lesson. The Miura sheet folds [[origami.rigid-origami|rigidly]]: all the way, its faces are flat and keep their size, so it contracts smoothly and without resistance. The Yoshimura pattern cannot fold that way, and the reason lies in its geometry. The smooth cylinder and the fully folded polyhedron are two states in which the faces are not stretched, but there is no path between them along which the triangles keep the lengths of their sides. To pass smoothly from one to the other, the triangles would have to stretch and shrink.\n\nSo the wall first resists and stores stress, and when the load becomes too large, it loses stability and jumps at once into the state of rhombi, where stress is low again. Engineers call such a jump buckling. A Yoshimura cylinder folded from paper behaves in a similar way: it can be compressed and stretched, but in the middle of the path the paper springs back noticeably.',
    ),
    ...design(
      'try-yoshimura',
      { mode: 'yoshimura' },
      bi(
        'На модели бумажный цилиндр с узором Ёсимуры. Начните с гладкого цилиндра и сжимайте его ползунком, следя за цветом граней: синий значит, что грань сжата, красный — что растянута, белый — что её размеры не изменились. Обратите внимание, что в начале и в конце пути все грани белые, а в середине они окрашиваются: так видно, что жёсткого пути между двумя состояниями нет.',
        'The model shows a paper cylinder with the Yoshimura pattern. Start with the smooth cylinder and compress it with the slider, watching the colour of the faces: blue means a face is compressed, red that it is stretched, white that its size has not changed. Notice that at the start and at the end of the path all faces are white, while in the middle they take colour: this shows that there is no rigid path between the two states.',
      ),
      bi(
        'Ползунок «Сжатие» ведёт цилиндр от гладкого состояния к полностью сложенному. Ползунок «Граней по кругу» меняет число ромбов в кольце. Переключатель «Показать узор» разворачивает цилиндр в плоский узор складок с горами и долинами; перетаскивание вращает модель.',
        'The “Compression” slider takes the cylinder from the smooth state to the fully folded one. The “Faces round” slider changes the number of rhombi in a ring. The “Show the pattern” switch unrolls the cylinder into the flat crease pattern with mountains and valleys; dragging rotates the model.',
      ),
    ),
    text(
      'after-model',
      'Модель отвечает на вопрос, с которого начался урок: цилиндр не может сжиматься постепенно, потому что на промежуточных шагах грани напряжены, и он ждёт, пока напряжение не станет больше, чем стенка способна выдержать. В модуле об инженерии вы встретите родственный узор, который складывается из цилиндра с поворотом.',
      'The model answers the question the lesson began with: the cylinder cannot compress gradually because on the intermediate steps the faces are under stress, so it waits until the stress is greater than the wall can bear. In the module on engineering you will meet a related pattern that folds from a cylinder with a twist.',
    ),
    quiz('quiz-1', 'origami.q.m16-yoshimura-jump'),
    note(
      'summary',
      'Паттерн Ёсимуры — ряды ромбов, каждый разделён складкой на два треугольника; в него сминается тонкий цилиндр при сжатии вдоль оси. Узор жёстко не складывается: между гладким цилиндром и сложенным многогранником треугольникам пришлось бы растягиваться, поэтому стенка копит напряжение и переходит в ромбы рывком, при потере устойчивости. Лист Миуры, наоборот, складывается плавно.',
      'The Yoshimura pattern is rows of rhombi, each divided by a crease into two triangles; a thin cylinder crumples into it when compressed along its axis. The pattern does not fold rigidly: between the smooth cylinder and the folded polyhedron the triangles would have to stretch, so the wall stores stress and passes into rhombi with a jump, when it buckles. The Miura sheet, by contrast, folds smoothly.',
    ),
  ],
};
