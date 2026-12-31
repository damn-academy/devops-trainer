// Module 3, lesson 5 «Кусудама». Core idea: a kusudama is a paper ball of
// identical pieces; in old Japan it was a ball of incense or potpourri
// (kusuri «medicine» + tama «ball»). The traditional flower kusudama is
// glued from flowers of five petals and hung on a thread with a tassel;
// modern modular kusudamas lock by tabs and pockets (Wikipedia «Kusudama»).
// The course draws the modular kusudama of thirty Sonobe units; the flower
// kusudama waits for the kernel's squash of a two-layer flap (requests.md 20).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { M, src } from './sources';
import { mcq, options, quiz, summary, text, widget } from './shared';

export const KUSUDAMA_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m03-kusudama-name',
    bi('Для чего служила кусудама в старой Японии?', 'What was a kusudama for in old Japan?'),
    options(
      [bi('Её наполняли благовониями и смесью душистых трав, чтобы ароматизировать помещение.', 'It was filled with incense and fragrant herbs to scent a room.'), bi('Слово составлено из «кусури», то есть «лекарство», и «тама», то есть «шар», а сами шары наполняли благовониями и душистыми травами.', 'The word is made of kusuri, “medicine”, and tama, “ball”, and the balls themselves were filled with incense and fragrant herbs.')],
      [bi('Её дарили на Новый год как ёлочную игрушку.', 'It was given at New Year as a Christmas tree ornament.'), bi('Сегодня кусудаму складывают и как украшение, но в старой Японии её назначение было другим: она хранила благовония.', 'Today a kusudama is also folded as a decoration, but in old Japan it had another purpose: it held incense.')],
      [bi('Она служила задачей для учеников, по которой проверяли умение складывать модули.', 'It was a task for pupils that tested their skill in folding units.'), bi('Модульные кусудамы из клапанов и карманов появились гораздо позже. Старинная кусудама была шаром для благовоний.', 'Modular kusudamas with tabs and pockets came much later. The old kusudama was a ball for incense.')],
    ),
    ['origami.kusudama'],
  ),
  mcq(
    'origami.q.m03-ball-count',
    bi('Шар из модулей Сонобе стоит на икосаэдре: каждый модуль лежит на одном ребре, а на каждой грани стоит пирамида. У икосаэдра двадцать граней, двенадцать вершин и тридцать рёбер. Сколько модулей нужно сложить?', 'The ball of Sonobe units stands on an icosahedron: every unit lies on one edge, and a pyramid stands on every face. An icosahedron has twenty faces, twelve vertices and thirty edges. How many units must be folded?'),
    options(
      [bi('Тридцать.', 'Thirty.'), bi('Модуль занимает ребро, а рёбер у икосаэдра тридцать, поэтому модулей тоже тридцать.', 'A unit takes an edge, and an icosahedron has thirty edges, so there are thirty units too.')],
      [bi('Двадцать.', 'Twenty.'), bi('Двадцать — число граней, на которых стоят пирамиды. Каждую пирамиду складывают три модуля, и каждый модуль служит двум соседним пирамидам, поэтому считать нужно рёбра.', 'Twenty is the number of faces carrying the pyramids. Every pyramid is made of three units, and every unit serves two neighbouring pyramids, so the edges are what to count.')],
      [bi('Шестьдесят.', 'Sixty.'), bi('Шестьдесят модулей получилось бы, если бы у каждой пирамиды были свои три модуля, но соседние пирамиды делят модуль на общем ребре.', 'Sixty units would be needed if every pyramid had three units of its own, but neighbouring pyramids share the unit on their common edge.')],
    ),
    ['origami.kusudama', 'origami.polyhedron-edge-vertex-face'],
  ),
];

export const kusudama: Lesson = {
  id: 'origami.kusudama',
  block: 'origami',
  title: bi('Кусудама: шар из одинаковых деталей', 'Kusudama: a ball of identical pieces'),
  summary: bi(
    'Кусудамой в старой Японии называли душистый шар с благовониями, а сегодня так называют бумажный шар из одинаковых деталей. Традиционную кусудаму склеивают из цветков и вешают на нитке с кистью, а модульную собирают на клапанах и карманах, как звёзды прошлых уроков. Вы узнаете историю кусудамы и посмотрите, как из тридцати модулей Сонобе собирается шар.',
    'In old Japan a kusudama was a fragrant ball of incense, and today the name means a paper ball of identical pieces. A traditional kusudama is glued together from flowers and hung on a thread with a tassel, while a modular one locks by tabs and pockets, like the stars of the earlier lessons. You learn the history of the kusudama and watch a ball come together from thirty Sonobe units.',
  ),
  introduces: ['origami.kusudama'],
  uses: ['origami.unit', 'origami.sonobe-unit', 'origami.tab-pocket', 'origami.polyhedron-edge-vertex-face'],
  tier: 'core',
  minutes: 20,
  sources: src([M.kusudama, M.modular, M.euler], [M.ruKusudama, M.ruModular, M.euler]),
  sections: [
    text(
      'idea',
      'Под потолком висит бумажный шар на нитке, а внизу у него кисточка. Похожий шар вешали в японских домах сотни лет назад, только внутри него лежали благовония. Сегодня такой шар складывают из одинаковых деталей, и в конце урока вы увидите, как тридцать модулей Сонобе, которые вы уже умеете складывать, собираются в шар без капли клея.',
      'A paper ball hangs from the ceiling on a thread, with a tassel at the bottom. A similar ball hung in Japanese homes hundreds of years ago, except that it held incense inside. Today such a ball is folded from identical pieces, and at the end of the lesson you will see thirty Sonobe units, which you can already fold, come together into a ball without a drop of glue.',
      'hook',
    ),
    text(
      'history',
      'Слово [[origami.kusudama|кусудама]] составлено из двух японских слов: «кусури» означает «лекарство», а «тама» — «шар». В старой Японии кусудаму наполняли благовониями и смесью душистых трав, и шар ароматизировал помещение. Возможно, первые кусудамы были пучками цветов или трав. Сегодня кусудаму складывают в основном как украшение или подарок.\n\nТрадиционную кусудаму собирают из одинаковых цветков, которые сшивают или склеивают в шар, а снизу часто подвешивают кисть. Цветки для неё складывают разные, например традиционную лилию. Современные кусудамы чаще модульные: их детали держатся друг за друга клапанами в карманах, как звёзды из модулей Сонобе, и шары из прошлых уроков тоже называют кусудамами. Некоторые оригамисты считают клей и нитку отступлением от правил, но в раннем японском оригами бумагу тоже резали и клеили. Японская мастерица Томоко Фусэ придумала много кусудам, которым не нужны ни клей, ни нитка, кроме петли для подвешивания; её модели защищены авторским правом, и курс их не рисует, а отсылает к её книгам.',
      'The word [[origami.kusudama|kusudama]] is made of two Japanese words: kusuri means “medicine” and tama means “ball”. In old Japan a kusudama was filled with incense and fragrant herbs, and the ball scented the room. The first kusudamas may have been simply bunches of flowers or herbs. Today a kusudama is folded mostly as a decoration or a gift.\n\nA traditional kusudama is made from identical flowers that are sewn or glued into a ball, often with a tassel hanging below. The flowers vary, and one of them is the traditional lily. Modern kusudamas are more often modular: their pieces hold each other by tabs in pockets, like the stars of Sonobe units, and the balls of the earlier lessons are called kusudamas too. Some folders regard glue and thread as breaking the rules, but early Japanese origami also cut and glued paper. The Japanese folder Tomoko Fuse has designed many kusudamas that need neither glue nor thread, except for a loop to hang them; her models are protected by copyright, so the course does not draw them and refers to her books.',
    ),
    text(
      'modular-ball',
      'Модульная кусудама курса собрана из тридцати модулей Сонобе. Каждый модуль лежит на одном ребре икосаэдра, многогранника с двадцатью треугольными гранями, а на каждой грани три модуля образуют пирамиду. Клапан каждого модуля входит в карман соседа, поэтому шару не нужны ни клей, ни нитка, кроме петли для подвешивания. Модули раскрашивают в три цвета так, чтобы у каждой пирамиды все три ребра были разного цвета, по правилу из прошлого урока.',
      'The course’s modular kusudama is assembled from thirty Sonobe units. Each unit lies on one edge of an icosahedron, a polyhedron with twenty triangular faces, and on every face three units form a pyramid. The tab of each unit goes into a neighbour’s pocket, so the ball needs neither glue nor thread, apart from a loop to hang it by. The units are coloured in three colours so that the three edges of every pyramid differ, by the rule of the last lesson.',
    ),
    ...widget(
      'ball',
      'fold.assembly',
      { model: 'origami.model.kusudama-sonobe-30', mode: 'watch' },
      bi('Живая модель собирает шар из тридцати модулей: модули садятся на рёбра бледного икосаэдра по одному, а пирамиды вырастают на гранях одна за другой.', 'The living model assembles the ball of thirty units: the units settle on the edges of a pale icosahedron one at a time, and the pyramids grow on the faces one after another.'),
      bi('«Дальше» ставит следующий модуль, «Назад» убирает его. Модель вращается перетаскиванием, а переключатель «Многогранник» показывает или прячет икосаэдр.', '“Next” puts in the next unit, and “Back” takes it out. Drag to rotate the model, and the “Polyhedron” toggle shows or hides the icosahedron.'),
      bi('Настоящий шар удобнее собирать вокруг одной вершины: сначала пять пирамид вокруг неё, потом следующий ряд. Последние модули входят туго, и их клапаны помогает подвести тупой конец карандаша.', 'A real ball is easiest to assemble round one vertex: first the five pyramids round it, then the next row. The last units go in tightly, and the blunt end of a pencil helps to guide their tabs.'),
      { step: 'practice' },
    ),
    quiz('check', 'origami.q.m03-kusudama-name', 'origami.q.m03-ball-count'),
    summary(
      'Кусудама — бумажный шар из одинаковых деталей; её имя значит «лекарственный шар», потому что в старой Японии в ней хранили благовония. Традиционную кусудаму склеивают или сшивают из цветков и вешают на нитке с кистью, а модульные кусудамы держатся на клапанах и карманах. Кусудама курса собрана из тридцати модулей Сонобе на рёбрах икосаэдра. Дальше идёт практика модуля, где вы соберёте куб, звезду и, по желанию, шар.',
      'A kusudama is a paper ball of identical pieces; its name means “medicine ball”, because in old Japan it held incense. A traditional kusudama is glued or sewn from flowers and hung on a thread with a tassel, while modular kusudamas hold by tabs and pockets. The course’s kusudama is made of thirty Sonobe units on the edges of an icosahedron. Next comes the module’s practice, where you assemble a cube, a star and, if you like, the ball.',
    ),
  ],
};
