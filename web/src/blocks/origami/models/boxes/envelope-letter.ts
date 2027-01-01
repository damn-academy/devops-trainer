import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O1, O3, O4, O5 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// The letter that is its own envelope. A4 lies landscape ([0, √2] × [0, 1]),
// written side down. The left end becomes a pointed flap (both corners to the
// centre line), the right edge folds to the base of the flap and makes the
// body, the flap folds over, and its tip, which reaches 1 − (√2 + ½)/2 ≈ 0.043
// of the short side (about 9 mm on A4) past the body, wraps round the edge.

const flapBase = () => O4(P.corner('tl'), L.crease('axis'));

export const envelopeLetter: ModelDef = {
  id: 'origami.model.envelope-letter',
  title: bi('Письмо-конверт', 'Letter that folds into its own envelope'),
  blurb: bi(
    'Лист A4 с вашим письмом складывается в длинный конверт, который держится закрытым без клея и марки-наклейки.',
    'An A4 sheet with your letter on it folds into a long envelope that stays shut without glue or a sticker.',
  ),
  origin: {
    kind: 'course',
    note: bi('Конверт из листа A4 придуман для курса: острый клапан складывается как нос бумажного самолёта и сам запирает конверт.', 'The A4 envelope was designed for the course: its pointed flap is folded like the nose of a paper plane and locks the envelope by itself.'),
    sources: ['gilad-envelope'],
  },
  designNote: bi(
    'Острый клапан складывается так же, как нос бумажного самолёта, корпус получается, когда правый край сгибают к основанию клапана, а замок возникает сам: кончик клапана заходит за край корпуса примерно на девять миллиметров и обхватывает его. Мы проверили, что этот запас зависит только от пропорций листа A4 (1 : √2), поэтому замок работает на любом листе этого формата. Письма-конверты известны давно. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com): в ней десятки складных писем, но модели с таким замком среди них не нашли. На объёмной картинке конверт сложен из листа, цветного с обратной стороны, и показан приоткрытым: острый клапан приподнят над корпусом, и под ним видна белая сторона листа.',
    'The pointed flap is folded like the nose of a paper plane, the body is formed by folding the right edge to the base of the flap, and the lock comes by itself: the tip of the flap reaches about nine millimetres past the edge of the body and wraps round it. We checked that this margin depends only on the proportions of A4 (1 : √2), so the lock works on any sheet of this format. Letters that fold into envelopes are old. Before publication the model was checked against Gilad Aharoni’s origami database (giladorigami.com): it lists dozens of letter folds, but no model with this lock was found among them. In 3D the envelope is folded from a sheet coloured on the back and shown slightly open: the pointed flap is lifted above the body, and the white side of the sheet shows beneath it.',
  ),
  catalog: { category: 'boxes', tags: ['envelope', 'letter', 'a4'], occasions: ['birthday', 'valentine', 'new-year'], sheets: 1, bases: [], techniques: ['origami.precrease', 'origami.valley', 'origami.mountain', 'origami.lock'] },
  paper: { shape: 'rect', ratio: Math.SQRT2, sizeCm: [21, 30], front: 'paper.white', back: 'paper.blue', kinds: ['printer', 'kami'] },
  difficulty: 2,
  minutes: 5,
  steps: [
    {
      do: [foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), name: 'axis' })],
      say: bi(
        'Положите лист горизонтально, текстом письма вниз. Сложите его пополам вдоль, совместив верхний край с нижним, прогладьте и разверните.',
        'Lay the sheet landscape with the letter face down. Fold it in half lengthwise, bringing the top edge to the bottom edge, crease and unfold.',
      ),
      check: bi('Вдоль листа посередине проходит прямая линия сгиба.', 'A straight crease runs along the middle of the sheet.'),
    },
    {
      do: [
        valley({ line: O5(P.corner('tl'), L.crease('axis'), P.mid('left'), 0), moving: P.corner('tl'), name: 'flap-t' }),
        valley({ line: O5(P.corner('bl'), L.crease('axis'), P.mid('left'), 1), moving: P.corner('bl'), name: 'flap-b' }),
      ],
      say: bi(
        'Загните левый верхний угол к средней линии сгиба так, чтобы линия сгиба прошла через середину левого края, затем так же левый нижний угол. Левый конец листа стал острым клапаном.',
        'Fold the top left corner to the centre crease so that the fold line passes through the middle of the left edge, then the bottom left corner in the same way. The left end of the sheet has become a pointed flap.',
      ),
      check: bi('Оба угла сошлись на средней линии сгиба, а левый конец листа стал прямым углом.', 'Both corners meet on the centre crease, and the left end of the sheet is now a right angle.'),
    },
    {
      do: [valley({ line: O3(L.edge('right'), flapBase()), moving: P.corner('tr'), name: 'body' })],
      say: bi(
        'Сложите правый край листа влево так, чтобы он лёг на вертикальную линию, где встретились загнутые углы, то есть на основание клапана, и прогладьте сгиб.',
        'Fold the right edge of the sheet to the left so that it lies on the vertical line where the folded corners meet, that is on the base of the flap. Crease.',
      ),
      check: bi('Правый край лёг точно на линию, проходящую через острия загнутых углов.', 'The right edge lies on the line through the tips of the folded corners.'),
      mistakes: [
        {
          do: [valley({ line: O3(L.edge('right'), L.edge('left')), moving: P.corner('tr') })],
          why: bi(
            'Лист сложили пополам, и корпус вышел слишком широким: клапан не достанет до его края и не закроет конверт. Разверните и положите правый край на основание клапана.',
            'The sheet was folded in half and the body came out too wide: the flap will not reach its edge and will not close the envelope. Unfold and lay the right edge on the base of the flap.',
          ),
        },
      ],
    },
    {
      do: [valley({ line: flapBase(), moving: P.mid('left'), layers: 'all' })],
      say: bi(
        'Сложите острый клапан вправо по его основанию, поверх корпуса. Кончик клапана немного выйдет за правый край.',
        'Fold the pointed flap to the right along its base, over the body. The tip of the flap reaches a little past the right edge.',
      ),
      check: bi('Кончик клапана выступает за правый край корпуса примерно на сантиметр.', 'The tip of the flap sticks out past the right edge of the body by about a centimetre.'),
    },
    {
      do: [mountain({ line: L.crease('body'), moving: P.mid('left'), layers: 'all' })],
      say: bi(
        'Загните выступающий кончик горой назад вокруг правого края и плотно прогладьте: он обхватит край и не даст конверту раскрыться.',
        'Mountain-fold the protruding tip back round the right edge and crease it firmly: it wraps the edge and keeps the envelope from opening.',
      ),
      check: bi('Получился узкий прямоугольный конверт высотой во всю короткую сторону листа, а кончик клапана лежит на обороте.', 'You have a narrow rectangular envelope as tall as the short side of the sheet, and the tip of the flap lies on the back.'),
    },
  ],
  final: {
    // The 3D picture shows the envelope slightly open: the pointed flap is lifted about its
    // base, and the white inside shows under the coloured outside.
    shaping: [{ kind: 'hinge', crease: { from: P.paper(0.5 / Math.SQRT2, 0), to: P.paper(0.5 / Math.SQRT2, 1 / Math.SQRT2) }, angle: 150 }],
    view: { yaw: 90, pitch: 20 },
  },
  expect: {
    // Hand check: the flap base is x = 1/2 (the corners land half the short
    // side from the left edge); the right edge folds onto it, so the body's
    // right edge is x = (√2 + 1/2)/2 ≈ 0.9571; the envelope is the rectangle
    // [1/2, 0.9571] × [0, 1].
    flat: { silhouette: [[0.3536, 0], [0.3536, 0.7071], [0.6768, 0.7071], [0.6768, 0]], tol: 0.01 },
  },
};
