import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { pleat, rotate, tag, use, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

// Talking fish from a kite base. The sharp point of the kite is pleated into a
// tail that sticks out from behind a step, and the wide corner is folded in
// over the head: the coloured back of that corner is the fish's open mouth, a
// wedge cut into the white head. In the action the folded corner lifts off the
// head and drops back, so the fish opens and shuts its mouth.

export const talkingFish: ModelDef = {
  id: 'origami.model.talking-fish',
  title: bi('Говорящая рыба', 'Talking fish'),
  blurb: bi(
    'Рыба с хвостом-ступенькой и белой головой, в которую врезан цветной открытый рот; если поднимать и опускать уголок рта, рыба разговаривает.',
    'A fish with a stepped tail and a white head with a coloured open mouth cut into it; lift and lower the corner of the mouth and the fish talks.',
  ),
  origin: {
    kind: 'course',
    note: bi('Модель придумана для курса на основе базовой формы «воздушный змей».', 'Designed for the course from the kite base.'),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Тело и хвост — обычная рыбка из «воздушного змея»: острый конец складывается ступенькой, и кончик выглядывает из-за неё хвостом. Такой же контур у рыбки из каталога животных, но там широкий угол уходит назад и голова получается тупой. Здесь угол загибается вперёд, на голову: его цветная изнанка ложится клином на белую голову и читается как открытый рот, а когда угол поднимают и опускают, рот открывается и закрывается. Схем других авторов мы не использовали. В базе Гилада Аарони (giladorigami.com) есть традиционная «говорящая рыба» из книги Рэндлетта; её схему мы не видели, и наша модель устроена иначе, потому что рот у неё — загнутый угол, а не раскрывающийся карман. Полного поиска по базе для этой последовательности в этом проходе мы не делали.',
    'The body and tail are the usual kite fish: the sharp point is pleated into a step, and its tip peeks out from behind it as the tail. The fish in the animal catalogue has the same outline, but there the wide corner goes behind and the head comes out blunt. Here the corner folds forward onto the head: its coloured back lies on the white head as a wedge and reads as an open mouth, and when the corner is lifted and lowered the mouth opens and shuts. We used no other author’s diagram. The Gilad Aharoni database (giladorigami.com) lists a traditional talking fish from Randlett’s book; we have not seen its diagram, and our model works differently, because its mouth is a folded corner rather than a pocket that opens. We did not run a full search of the database for this sequence in this pass.',
  ),
  catalog: { category: 'action', tags: ['fish', 'puppet', 'talking', 'toy'], occasions: ['children', 'party'], sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.valley', 'origami.pleat', 'origami.action-model'] },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.orange', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 7,
  steps: [
    use('origami.base.kite'),
    {
      do: [pleat({ moving: P.corner('bl'), lineA: O1(P.paper(0.1305, 0.45), P.paper(0.45, 0.1305)), lineB: O1(P.paper(0.0812, 0.28), P.paper(0.28, 0.0812)), layers: 'all' }), rotate({ deg: -45 })],
      say: bi(
        'Сложите острый конец «воздушного змея» ступенькой через все слои: сначала долиной к широкому концу по дальней линии, затем горой обратно по ближней. Кончик, который выглядывает из-за ступеньки, станет хвостом. Поверните фигуру так, чтобы хвост оказался слева.',
        'Pleat the sharp end of the kite through all layers: first valley-fold it towards the wide end along the farther line, then mountain-fold it back along the nearer one. The tip that peeks out from behind the step becomes the tail. Turn the shape so that the tail is on the left.',
      ),
      check: bi('Слева из-за ступеньки выглядывает острый хвост, а справа широкий белый конец.', 'On the left a pointed tail peeks out from behind the step, and on the right is the wide white end.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.paper(0.1305, 0.45), P.paper(0.45, 0.1305)), moving: P.corner('bl'), layers: 'all' }), rotate({ deg: -45 })],
          why: bi(
            'Острый конец только загнули к широкому, а обратно не вывели, поэтому хвоста нет. Отогните кончик назад по второй, ближней линии.',
            'The sharp end was only folded towards the wide one and not brought back out, so there is no tail. Fold the tip back along the second, nearer line.',
          ),
        },
      ],
    },
    {
      do: [valley({ line: O1(P.paper(0.7666, 0.9588), P.paper(0.9588, 0.7666)), moving: P.corner('tr'), layers: 'all' }), tag('mouth', { flapAt: P.corner('tr') })],
      say: bi(
        'Загните правый угол головы к себе, на голову, по линии поперёк оси, так чтобы кончик угла почти дошёл до точки, где на оси сходятся уголки боковых клапанов. Цветной треугольник на белой голове — это открытый рот рыбы. Чтобы рыба заговорила, поднимайте и опускайте этот уголок.',
        'Fold the right corner of the head towards you, onto the head, along a line across the axis, so that the tip of the corner almost reaches the point where the corners of the side flaps meet on the axis. The coloured triangle on the white head is the fish’s open mouth. To make the fish talk, lift and lower this corner.',
      ),
      check: bi('Голова спереди стала прямой, а на ней лежит цветной треугольник рта, остриём к хвосту.', 'The front of the head has become straight, and the coloured triangle of the mouth lies on it, pointing towards the tail.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.paper(0.6, 0.9588), P.paper(0.9588, 0.6)), moving: P.corner('tr'), layers: 'all' })],
          why: bi(
            'Угол загнули слишком глубоко: рот закрыл почти всю голову, и рыба стала похожа на лодку. Отогните угол и загните его ближе к кончику.',
            'The corner was folded too far in: the mouth covers almost the whole head, and the fish looks like a boat. Unfold the corner and fold it nearer the tip.',
          ),
        },
      ],
    },
  ],
  final: {
    // No shaped ending: the solver's start pose of the pleated tail stack already
    // touches itself (faces 5 and 10), so any shaping fails the collision test.
    view: { yaw: 0, pitch: 10 },
    action: { kind: 'talk', frames: [[{ kind: 'spread', flap: 'mouth', angle: 10 }], [{ kind: 'spread', flap: 'mouth', angle: 60 }]] },
  },
  expect: {
    // Hand check in paper coordinates: the head fold is the line x + y = 1.7254,
    // 0.194 from the corner (1, 1) along the diagonal, so the corner lands on
    // x + y = 1.4508, just past the flap corners at (0.707, 0.707); the pleat lines
    // x + y = 0.58 and 0.36 leave the tail tip 0.11 outside the step. In the engine
    // frame after the turn the axis is y = 0.5932 and the outline is symmetric about it.
    flat: { silhouette: [[0.9743, 0.7874], [0.7543, 1.0074], [0.2043, 0.7796], [0.2043, 0.6388], [0.0943, 0.5932], [0.2043, 0.5476], [0.2043, 0.4068], [0.7543, 0.179], [0.9743, 0.399]], tol: 0.01 },
  },
};
