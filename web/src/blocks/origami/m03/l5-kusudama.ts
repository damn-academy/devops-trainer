// Module 3, lesson 5 «Кусудама». Core idea: a kusudama is a paper ball of
// identical pieces; in old Japan it was a ball of incense or potpourri
// (kusuri «medicine» + tama «ball»). The traditional flower kusudama is
// glued from flowers of five petals and hung on a thread with a tassel;
// modern modular kusudamas lock by tabs and pockets (Wikipedia «Kusudama»).
// Paper practice: one flower of five petals, then the whole ball as an option.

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
    'origami.q.m03-flower-count',
    bi('Цветочную кусудаму собирают из цветков по пять лепестков, и цветки садятся на грани додекаэдра. У додекаэдра двенадцать граней, двадцать вершин и тридцать рёбер. Сколько лепестков нужно сложить?', 'A flower kusudama is assembled from flowers of five petals, and the flowers sit on the faces of a dodecahedron. A dodecahedron has twelve faces, twenty vertices and thirty edges. How many petals must be folded?'),
    options(
      [bi('Шестьдесят.', 'Sixty.'), bi('Цветок занимает грань, граней двенадцать, в каждом цветке пять лепестков: 12 × 5 = 60.', 'A flower takes a face, there are twelve faces, and each flower has five petals: 12 × 5 = 60.')],
      [bi('Тридцать.', 'Thirty.'), bi('Тридцать — число рёбер додекаэдра. Лепестки собираются в цветки на гранях, поэтому считать нужно грани.', 'Thirty is the number of the dodecahedron’s edges. The petals gather into flowers on the faces, so the faces are what to count.')],
      [bi('Сто.', 'A hundred.'), bi('Сто лепестков дали бы двадцать цветков по числу вершин, но цветки садятся на грани, а их двенадцать.', 'A hundred petals would give twenty flowers, one per vertex, but the flowers sit on the faces, and there are twelve.')],
    ),
    ['origami.kusudama', 'origami.polyhedron-edge-vertex-face'],
  ),
];

export const kusudama: Lesson = {
  id: 'origami.kusudama',
  block: 'origami',
  title: bi('Кусудама: шар из бумажных цветов', 'Kusudama: a ball of paper flowers'),
  summary: bi(
    'Кусудамой в старой Японии называли душистый шар с благовониями, а сегодня так называют бумажный шар из одинаковых деталей. Традиционную кусудаму склеивают из цветков и вешают на нитке с кистью, а модульную собирают на клапанах и карманах, как звёзды прошлых уроков. Вы узнаете историю кусудамы и сложите один цветок из пяти лепестков.',
    'In old Japan a kusudama was a fragrant ball of incense, and today the name means a paper ball of identical pieces. A traditional kusudama is glued together from flowers and hung on a thread with a tassel, while a modular one locks by tabs and pockets, like the stars of the earlier lessons. You learn the history of the kusudama and fold one flower of five petals.',
  ),
  introduces: ['origami.kusudama'],
  uses: ['origami.unit', 'origami.polyhedron-edge-vertex-face', 'origami.squash', 'origami.valley', 'origami.mountain'],
  tier: 'core',
  minutes: 30,
  sources: src([M.kusudama, M.modular, M.euler], [M.ruKusudama, M.ruModular, M.euler]),
  sections: [
    text(
      'idea',
      'Под потолком висит шар из бумажных цветов, внизу у него кисточка, а наверху нитка. Похожий шар вешали в японских домах сотни лет назад, только внутри него лежали благовония. Сложить такой шар целиком можно за несколько вечеров, а один цветок для него — за полчаса, и этот цветок вы сложите в конце урока.',
      'A ball of paper flowers hangs from the ceiling, with a tassel at the bottom and a thread at the top. A similar ball hung in Japanese homes hundreds of years ago, except that it held incense inside. The whole ball takes a few evenings to fold, while one flower for it takes half an hour, and you will fold that flower at the end of the lesson.',
      'hook',
    ),
    text(
      'history',
      'Слово [[origami.kusudama|кусудама]] составлено из двух японских слов: «кусури» означает «лекарство», а «тама» — «шар». В старой Японии кусудаму наполняли благовониями и смесью душистых трав, и шар ароматизировал помещение. Возможно, первые кусудамы были пучками цветов или трав. Сегодня кусудаму складывают в основном как украшение или подарок.\n\nТрадиционную кусудаму собирают из одинаковых цветков, которые сшивают или склеивают в шар, а снизу часто подвешивают кисть. Цветки для неё складывают разные, например традиционную лилию. Современные кусудамы чаще модульные: их детали держатся друг за друга клапанами в карманах, как звёзды из модулей Сонобе, и шары из прошлых уроков тоже называют кусудамами. Некоторые оригамисты считают клей и нитку отступлением от правил, но в раннем японском оригами бумагу тоже резали и клеили. Японская мастерица Томоко Фусэ придумала много кусудам, которым не нужны ни клей, ни нитка, кроме петли для подвешивания; её модели защищены авторским правом, и курс их не рисует, а отсылает к её книгам.',
      'The word [[origami.kusudama|kusudama]] is made of two Japanese words: kusuri means “medicine” and tama means “ball”. In old Japan a kusudama was filled with incense and fragrant herbs, and the ball scented the room. The first kusudamas may have been simply bunches of flowers or herbs. Today a kusudama is folded mostly as a decoration or a gift.\n\nA traditional kusudama is made from identical flowers that are sewn or glued into a ball, often with a tassel hanging below. The flowers vary, and one of them is the traditional lily. Modern kusudamas are more often modular: their pieces hold each other by tabs in pockets, like the stars of Sonobe units, and the balls of the earlier lessons are called kusudamas too. Some folders regard glue and thread as breaking the rules, but early Japanese origami also cut and glued paper. The Japanese folder Tomoko Fuse has designed many kusudamas that need neither glue nor thread, except for a loop to hang them; her models are protected by copyright, so the course does not draw them and refers to her books.',
    ),
    text(
      'flower-ball',
      'Кусудама курса собрана из цветков по пять лепестков. Каждый лепесток складывают из своего квадрата, а пять лепестков склеивают в цветок. Цветок садится на одну грань додекаэдра, многогранника с двенадцатью пятиугольными гранями, поэтому для целого шара нужно двенадцать цветков, то есть шестьдесят лепестков. Есть и малая кусудама из шести цветков, которые садятся на грани куба: на неё уходит тридцать лепестков. Цветки склеивают краями лепестков, а через два противоположных цветка продевают нитку с кистью.',
      'The course’s kusudama is assembled from flowers of five petals. Each petal is folded from its own square, and five petals are glued into a flower. A flower sits on one face of a dodecahedron, a polyhedron with twelve pentagonal faces, so the whole ball needs twelve flowers, that is, sixty petals. There is also a small kusudama of six flowers that sit on the faces of a cube: it takes thirty petals. The flowers are glued at the edges of their petals, and a thread with a tassel goes through two opposite flowers.',
    ),
    ...widget(
      'petal',
      'fold.player',
      { model: 'origami.unit.kusudama-flower-petal', mode: 'learn' },
      bi('Схема лепестка опирается на приёмы второго модуля: складки долиной и горой, предварительные складки и расплющивание. В конце лепесток сворачивают конусом и склеивают его края. Возьмите пять квадратов одного цвета со стороной около 7,5 см и клей-карандаш.', 'The petal’s diagram relies on the moves of module 2: valley and mountain folds, precreases and the squash fold. At the end the petal is rolled into a cone and its edges are glued. Take five squares of one colour with a side of about 7.5 cm and a glue stick.'),
      bi('«Смотреть сборку» показывает каждый шаг в 3D, «Дальше» и «Назад» листают шаги. На шаге с конусом модель можно повернуть, чтобы увидеть, какой край ложится на какой. После каждого шага сверьтесь с эталоном.', '“Watch the fold” shows every step in 3D, and “Next” and “Back” turn the steps. At the cone step you can rotate the model to see which edge lies on which. After each step check against the reference.'),
      bi('Когда пять лепестков готовы, склейте их боковыми сторонами в цветок, чтобы острые концы конусов сошлись в середине. Цветок готов, и если вам понравилось, в практике модуля вы соберёте из таких цветков целый шар.', 'When the five petals are ready, glue them together side by side into a flower, with the sharp tips of the cones meeting in the middle. The flower is done, and if you liked it, the module’s practice shows how to make a whole ball from such flowers.'),
      { step: 'practice' },
    ),
    ...widget(
      'ball',
      'fold.assembly',
      { model: 'origami.model.kusudama-flower-12', mode: 'watch' },
      bi('Живая модель собирает цветочную кусудаму: двенадцать цветков садятся на грани бледного додекаэдра по одному, а в конце сквозь два противоположных цветка проходит нитка с кистью.', 'The living model assembles the flower kusudama: twelve flowers sit on the faces of a pale dodecahedron one at a time, and at the end a thread with a tassel passes through two opposite flowers.'),
      bi('«Дальше» добавляет следующий цветок, «Назад» убирает его. Модель вращается перетаскиванием, а переключатель «Многогранник» показывает или прячет додекаэдр.', '“Next” adds the next flower, and “Back” takes it away. Drag to rotate the model, and the “Polyhedron” toggle shows or hides the dodecahedron.'),
      bi('Настоящий шар удобнее собирать по половинам: сначала склеить шесть цветков в одну половину шара, потом шесть цветков во вторую и только затем соединить половинки. Так клей успевает схватиться, и шар не разваливается в руках.', 'A real ball is easier to assemble in halves: first glue six flowers into one half, then six flowers into the other, and only then join the halves. That way the glue has time to set, and the ball does not fall apart in your hands.'),
    ),
    quiz('check', 'origami.q.m03-kusudama-name', 'origami.q.m03-flower-count'),
    summary(
      'Кусудама — бумажный шар из одинаковых деталей; её имя значит «лекарственный шар», потому что в старой Японии в ней хранили благовония. Традиционную кусудаму склеивают или сшивают из цветков и вешают на нитке с кистью, а модульные кусудамы держатся на клапанах и карманах. Кусудама курса собрана из двенадцати цветков по пять лепестков на гранях додекаэдра. Дальше идёт практика модуля, где вы соберёте куб, звезду и, по желанию, шар и кусудаму.',
      'A kusudama is a paper ball of identical pieces; its name means “medicine ball”, because in old Japan it held incense. A traditional kusudama is glued or sewn from flowers and hung on a thread with a tassel, while modular kusudamas hold by tabs and pockets. The course’s kusudama is made of twelve flowers of five petals on the faces of a dodecahedron. Next comes the module’s practice, where you assemble a cube, a star and, if you like, the ball and the kusudama.',
    ),
  ],
};
