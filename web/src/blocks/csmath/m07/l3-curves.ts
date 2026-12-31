// Lessons 7.5 «Эллиптические кривые» and 7.6 «Решётки и постквантовая
// криптография». 7.5 ends with the WebCrypto demo (X25519 or P-256 and
// AES-GCM in the learner's own browser); 7.6 previews vectors and bases of
// module 13 and carries verifiedVersion for the NIST standards it names.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { both } from '../sources';
import { check } from '../m05/kit';
import { history, math, mcq, model, options, proof, quiz, task, text } from '../shared';
import { CR } from './kit';
import * as G from './problems/gen';
import { CHORD } from './proofs';
import { webcryptoSection } from './webcrypto';

export const ELLIPTIC: Lesson = {
  id: 'csmath.elliptic-curves',
  block: 'csmath',
  title: bi('Эллиптические кривые', 'Elliptic curves'),
  summary: bi(
    'Вы складываете точки кривой y² = x³ + ax + b прямой и отражением, видите, как та же операция над полем вычетов превращает кривую в облако точек, и узнаёте, почему ключ из 256 битов на кривой так же стоек, как ключ RSA из 3072 битов. В конце ваш браузер сам выполняет обмен ключами на кривой и шифрует сообщение.',
    'You add points of the curve y² = x³ + ax + b with a line and a reflection, see how the same operation over the field of remainders turns the curve into a cloud of points, and learn why a 256-bit key on a curve is as strong as a 3072-bit RSA key. At the end your browser itself performs a key exchange on a curve and encrypts a message.',
  ),
  introduces: ['csmath.elliptic-curve'],
  uses: ['csmath.diffie-hellman', 'csmath.discrete-log', 'csmath.field-zp', 'csmath.modular-inverse', 'csmath.fast-exponentiation', 'csmath.rsa'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(CR.koblitz, CR.miller, CR.nist57, CR.rfc7748, CR.webcrypto),
  sections: [
    text(
      'hook',
      'Ключ RSA, который сегодня считают надёжным, занимает 3072 бита, и его длина растёт: чем быстрее компьютеры раскладывают числа, тем длиннее приходится брать n. Для телефона, банковской карты и защищённого соединения, которое браузер открывает десятки раз в минуту, это дорого. Обмен Диффи — Хеллмана из урока 7.2 можно перенести с остатков на другой объект, где для дискретного логарифма не известно никаких обходных путей, и тогда хватает ключа в 256 битов. Этот объект — точки особой кривой, которые умеют складываться.',
      'An RSA key considered safe today takes 3072 bits, and its length keeps growing: the faster computers factor numbers, the longer n has to be. For a phone, a bank card and a protected connection that a browser opens dozens of times a minute this is costly. The Diffie–Hellman exchange of lesson 7.2 can be moved from remainders to another object where no shortcuts for the discrete logarithm are known, and then a 256-bit key is enough. This object is the set of points of a special curve, which can be added together.',
      'hook',
    ),
    text(
      'what',
      '**[[csmath.elliptic-curve|Эллиптическая кривая]]** — это множество точек (x, y), для которых y² = x³ + ax + b, плюс ещё одна точка O, «точка на бесконечности». Коэффициенты выбирают так, чтобы 4a³ + 27b² ≠ 0: иначе у кривой есть острие или самопересечение, и сложение на ней ломается.\n\nСложение точек определяют геометрически. Проведите прямую через P и Q. Если подставить уравнение прямой в уравнение кривой, получится уравнение третьей степени, у которого уже есть два корня — x-координаты P и Q. Значит, есть и третий корень, то есть третья точка пересечения R. Отразите R относительно оси x: это и есть P + Q. Если P = Q, вместо прямой через две точки берут касательную в P. Если прямая вертикальна, третьей точки на кривой нет, и сумма равна O; точка O играет роль нуля: P + O = P.\n\nВ координатах это формулы. Наклон s = (y₂ − y₁)/(x₂ − x₁), а при P = Q наклон касательной s = (3x₁² + a)/(2y₁). Тогда x₃ = s² − x₁ − x₂ и y₃ = s·(x₁ − x₃) − y₁.',
      'An **[[csmath.elliptic-curve|elliptic curve]]** is the set of points (x, y) with y² = x³ + ax + b, plus one more point O, the “point at infinity”. The coefficients are chosen so that 4a³ + 27b² ≠ 0: otherwise the curve has a cusp or crosses itself, and addition on it breaks.\n\nAddition of points is defined geometrically. Draw the line through P and Q. Substituting the equation of the line into the equation of the curve gives a cubic equation that already has two roots, the x-coordinates of P and Q. So there is a third root as well, that is, a third intersection point R. Reflect R in the x-axis: this is P + Q. If P = Q, the tangent at P is taken instead of the line through two points. If the line is vertical, there is no third point on the curve, and the sum is O; the point O plays the role of zero: P + O = P.\n\nIn coordinates these are formulas. The slope is s = (y₂ − y₁)/(x₂ − x₁), and when P = Q the slope of the tangent is s = (3x₁² + a)/(2y₁). Then x₃ = s² − x₁ − x₂ and y₃ = s·(x₁ − x₃) − y₁.',
    ),
    model(
      'ec',
      'csmath.m07.ec-add',
      bi(
        'На плоскости нарисована кривая y² = x³ + ax + b. Ручки «Коэффициент a» и «Коэффициент b» меняют её форму; если кривая вырождается, на ней появляется красная особая точка. Ручки «Где точка P» и «Где точка Q» двигают янтарные точки вдоль кривой, а ручки «на ветви» переносят точку с верхней половины на нижнюю. Серая прямая проходит через P и Q и пересекает кривую в третьей точке, а тёмная точка под или над ней — сумма P + Q. Сдвиньте Q вплотную к P и посмотрите, во что превращается прямая; в этот момент модель спросит, какую прямую она возьмёт для P + P. Ручка «Над чем» переключает на поле из 97 элементов: там ручка «Сколько раз прибавить P» показывает P, 2P, 3P, … ломаной.',
        'The plane shows the curve y² = x³ + ax + b. The Coefficient a and Coefficient b knobs change its shape; if the curve degenerates, a red singular point appears on it. The Where P is and Where Q is knobs move the amber points along the curve, and the on the branch knobs move a point from the upper half to the lower one. The grey line goes through P and Q and meets the curve at a third point, and the dark point below or above it is the sum P + Q. Move Q right up to P and watch what the line turns into; at that moment the model asks which line it will take for P + P. The Over what knob switches to the field of 97 elements: there the How many times to add P knob shows P, 2P, 3P, … as a broken line.',
      ),
    ),
    proof('prove-chord', CHORD.blocks, bi('Третья точка прямой', 'The third point of a line'), bi('Соберите из блоков доказательство того, что прямая через P и Q пересекает кривую ещё в одной точке с x₃ = s² − x₁ − x₂.', 'Assemble from the blocks a proof that the line through P and Q meets the curve at one more point with x₃ = s² − x₁ − x₂.')),
    text(
      'field',
      'Для шифрования вещественные числа не годятся: они бесконечны и округляются. Поэтому те же формулы считают по модулю простого p, в поле из урока 6.2. Деление в формуле наклона заменяют умножением на обратный по модулю p. Кривая при этом рассыпается в облако точек, в котором не видно никакой прямой, но правило сложения остаётся тем же, и сумма двух точек облака снова лежит в облаке.\n\nПример: кривая y² = x³ + 2x + 2 над полем из 17 элементов, точка P = (5, 1). Удвоим её: s = (3·25 + 2)/(2·1) = 77/2. 77 mod 17 = 9, обратный к 2 по модулю 17 равен 9, поэтому s = 9·9 = 81 ≡ 13. Тогда x₃ = 169 − 10 = 159 ≡ 6 и y₃ = 13·(5 − 6) − 1 = −14 ≡ 3. Получаем 2P = (6, 3). Проверка: 3² = 9, а 6³ + 2·6 + 2 = 230 = 13·17 + 9, тоже 9.\n\nОбмен ключами переносится дословно. Вместо gᵃ берут k·G = G + G + … + G (k раз) для открытой точки G; считают её удвоениями и сложениями по битам k, как быстрое возведение из урока 6.4. Алиса отправляет a·G, Боб отправляет b·G, и оба получают a·b·G. Ева должна по точке k·G найти k: это дискретный логарифм на кривой, и для хорошо выбранных кривых лучшие известные алгоритмы тратят около √(число точек) шагов, то есть 2¹²⁸ для кривой из 256 битов. Поэтому по рекомендации NIST SP 800-57 кривая из 256 битов даёт ту же стойкость в 128 битов, что RSA с модулем из 3072 битов.',
      'Real numbers will not do for encryption: they are infinite and get rounded. So the same formulas are computed modulo a prime p, in the field of lesson 6.2. Division in the slope formula is replaced by multiplication by the inverse modulo p. The curve then scatters into a cloud of points where no line is visible, but the addition rule stays the same, and the sum of two points of the cloud again lies in the cloud.\n\nAn example: the curve y² = x³ + 2x + 2 over the field of 17 elements, the point P = (5, 1). Let us double it: s = (3·25 + 2)/(2·1) = 77/2. 77 mod 17 = 9, the inverse of 2 modulo 17 is 9, so s = 9·9 = 81 ≡ 13. Then x₃ = 169 − 10 = 159 ≡ 6 and y₃ = 13·(5 − 6) − 1 = −14 ≡ 3. We get 2P = (6, 3). Check: 3² = 9, and 6³ + 2·6 + 2 = 230 = 13·17 + 9, also 9.\n\nThe key exchange carries over word for word. Instead of gᵃ one takes k·G = G + G + … + G (k times) for a public point G; it is computed by doublings and additions along the bits of k, like the fast exponentiation of lesson 6.4. Alice sends a·G, Bob sends b·G, and both get a·b·G. Eve has to find k from the point k·G: this is the discrete logarithm on a curve, and for well-chosen curves the best known algorithms spend about √(number of points) steps, that is, 2¹²⁸ for a 256-bit curve. This is why, by the recommendation NIST SP 800-57, a 256-bit curve gives the same 128-bit security as RSA with a 3072-bit modulus.',
    ),
    task({ id: 'ec-add', title: bi('Сложить две точки', 'Add two points'), prompt: bi('Кривая y² = x³ + 2x + 2 над полем из 17 элементов. Найдите P + Q для P = ({px}, {py}) и Q = ({qx}, {qy}). Ответ запишите парой (x, y).', 'The curve y² = x³ + 2x + 2 over the field of 17 elements. Find P + Q for P = ({px}, {py}) and Q = ({qx}, {qy}). Write the answer as a pair (x, y).'), gen: G.ecAdd }),
    task({ id: 'ec-double', title: bi('Удвоить точку', 'Double a point'), prompt: bi('Кривая y² = x³ + 2x + 2 над полем из 17 элементов. Найдите 2P для P = ({px}, {py}). Ответ запишите парой (x, y).', 'The curve y² = x³ + 2x + 2 over the field of 17 elements. Find 2P for P = ({px}, {py}). Write the answer as a pair (x, y).'), gen: G.ecDouble }),
    check('tries', [
      mcq(
        'csmath.elliptic-curves.s0',
        bi('Точки P = (x, y) и Q = (x, −y) лежат на кривой. Чему равна P + Q?', 'The points P = (x, y) and Q = (x, −y) lie on the curve. What is P + Q?'),
        options(
          [bi('Точке O', 'The point O'), bi('Прямая через P и Q вертикальна и третьей точки на кривой не имеет, поэтому сумма равна O.', 'The line through P and Q is vertical and has no third point on the curve, so the sum is O.')],
          [bi('Точке (x, 0)', 'The point (x, 0)'), bi('(x, 0) лежит на той же вертикали, но обычно не на кривой; сложение — не середина отрезка.', '(x, 0) lies on the same vertical but usually not on the curve; addition is not the midpoint of a segment.')],
          [bi('Точке (2x, 0)', 'The point (2x, 0)'), bi('Точки не складывают покоординатно: сумму даёт третье пересечение прямой и отражение.', 'Points are not added coordinate by coordinate: the sum comes from the third intersection of the line and a reflection.')],
        ),
        { concepts: ['csmath.elliptic-curve'] },
      ),
    ]),
    text(
      'browser',
      'Обмен на кривой выполняет и ваш браузер, каждый раз, когда открывает сайт по адресу https. Ниже его можно запустить вручную. Браузер создаёт две пары ключей на кривой X25519, описанной в RFC 7748 (если браузер её не поддерживает, берётся кривая P-256), выполняет обмен за Алису и за Боба, получает общий секрет и шифрует ваше сообщение шифром AES-GCM с этим секретом в роли ключа. Обратите внимание на длины: открытый ключ на кривой занимает 32 байта, а модуль RSA той же стойкости — 384 байта.',
      'Your browser performs an exchange on a curve too, every time it opens a site at an https address. Below you can run it by hand. The browser creates two key pairs on the curve X25519 described in RFC 7748 (if the browser does not support it, the curve P-256 is used), performs the exchange for Alice and for Bob, gets the shared secret and encrypts your message with the AES-GCM cipher, with that secret as the key. Note the lengths: a public key on the curve takes 32 bytes, while an RSA modulus of the same strength takes 384 bytes.',
    ),
    webcryptoSection('webcrypto'),
    ...history(
      'history',
      bi('Коблиц и Миллер', 'Koblitz and Miller'),
      bi('Шифрование на эллиптических кривых предложили независимо друг от друга Нил Коблиц и Виктор Миллер в 1985 году; кривые к тому времени изучали в теории чисел больше полутора веков.', 'Cryptography on elliptic curves was proposed independently by Neal Koblitz and Victor Miller in 1985; by then number theorists had studied the curves for more than a century and a half.'),
      bi(
        'Название «эллиптические» досталось кривым от задачи о длине дуги эллипса, которую в XIX веке решали с помощью функций, связанных с этими кривыми: сами кривые на эллипс не похожи. Виктор Миллер из исследовательского центра IBM выступил с докладом об их использовании в криптографии на конференции CRYPTO в 1985 году, а Нил Коблиц из Вашингтонского университета пришёл к той же идее в том же году, и его статья вышла в журнале Mathematics of Computation в 1987 году. Долгие годы кривые считали экзотикой. Сегодня кривая Curve25519, на которой построен обмен X25519, используется в протоколе TLS 1.3, в мессенджерах и в SSH.',
        'The name “elliptic” came to the curves from the problem of the arc length of an ellipse, which was solved in the nineteenth century with functions tied to these curves: the curves themselves look nothing like an ellipse. Victor Miller of the IBM research centre gave a talk on using them in cryptography at the CRYPTO conference in 1985, and Neal Koblitz of the University of Washington arrived at the same idea the same year; his paper appeared in Mathematics of Computation in 1987. For years curves were considered exotic. Today Curve25519, on which the X25519 exchange is built, is used in the TLS 1.3 protocol, in messengers and in SSH.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.elliptic-curves.exit',
        bi('Почему на кривой хватает ключа из 256 битов, а модуль RSA той же стойкости занимает 3072 бита?', 'Why is a 256-bit key enough on a curve, while an RSA modulus of the same strength takes 3072 bits?'),
        options(
          [bi('Для логарифма на кривой не известно обходных путей быстрее √(число точек)', 'For the logarithm on a curve no shortcuts faster than √(number of points) are known'), bi('Разложение чисел ускоряют решета, которые работают заметно быстрее перебора, а для хороших кривых лучшие алгоритмы тратят около 2¹²⁸ шагов при 256 битах.', 'Factoring is sped up by sieves that work much faster than trying divisors, while for good curves the best algorithms spend about 2¹²⁸ steps at 256 bits.')],
          [bi('Кривая сжимает ключ', 'The curve compresses the key'), bi('Ключ на кривой — просто число k и точка k·G; никакого сжатия нет, дело в трудности задачи.', 'A key on a curve is just a number k and the point k·G; there is no compression, it is about how hard the problem is.')],
          [bi('Точки кривой складываются быстрее, чем числа перемножаются', 'Curve points add faster than numbers multiply'), bi('Скорость операции влияет на удобство, а не на стойкость: стойкость определяет лучший известный алгоритм взлома.', 'The speed of the operation affects convenience, not strength: strength is set by the best known attack.')],
        ),
        { concepts: ['csmath.elliptic-curve'] },
      ),
    ]),
  ],
};

export const LATTICES: Lesson = {
  id: 'csmath.lattices-pq',
  block: 'csmath',
  title: bi('Решётки и постквантовая криптография', 'Lattices and post-quantum cryptography'),
  summary: bi(
    'Квантовый компьютер, если его построят достаточно большим, сломает и RSA, и кривые. Вы ищете ближайшую точку решётки в хорошем и плохом базисе, видите, как шум превращает простую систему уравнений в трудную задачу, и узнаёте, какие шифры NIST утвердил на смену RSA и кривым.',
    'A quantum computer, if one is built large enough, will break both RSA and curves. You look for the nearest lattice point in a good and a bad basis, see how noise turns a simple system of equations into a hard problem, and learn which ciphers NIST has approved to replace RSA and curves.',
  ),
  introduces: ['csmath.lattice', 'csmath.lwe', 'csmath.post-quantum'],
  uses: ['csmath.rsa', 'csmath.elliptic-curve', 'csmath.discrete-log', 'csmath.modular-arithmetic', 'csmath.root'],
  previews: ['csmath.vector', 'csmath.basis'],
  tier: 'core',
  minutes: 35,
  math: true,
  verifiedVersion: 'FIPS 203, FIPS 204, FIPS 205 (13.08.2024); NIST IR 8545 (03.2025)',
  sources: both(CR.shor, CR.regev, CR.fips203, CR.hqc),
  sections: [
    text(
      'hook',
      'В 1994 году Питер Шор показал, что квантовый компьютер мог бы раскладывать числа на множители и находить дискретные логарифмы, в том числе на кривых, за время, которое растёт как многочлен от длины числа. Значит, достаточно большой квантовый компьютер вскроет и RSA, и обмен Диффи — Хеллмана, и кривые. Такого компьютера пока нет, но перехваченный сегодня шифротекст можно сохранить и прочесть, когда он появится. Поэтому замену ищут уже сейчас, и строят её на задаче, которую не умеет решать быстро и квантовый компьютер: на поиске ближайшей точки решётки.',
      'In 1994 Peter Shor showed that a quantum computer could factor numbers and find discrete logarithms, including on curves, in time that grows as a polynomial in the length of the number. So a large enough quantum computer will open RSA, the Diffie–Hellman exchange and curves. No such computer exists yet, but a ciphertext intercepted today can be stored and read once one appears. So a replacement is being sought already, and it is built on a problem that even a quantum computer cannot solve fast: finding the nearest point of a lattice.',
      'hook',
    ),
    text(
      'what',
      'Возьмите на плоскости две стрелки из начала координат, b₁ и b₂, не лежащие на одной прямой. Точки u·b₁ + v·b₂ для всех целых u и v образуют **[[csmath.lattice|решётку]]**: правильный узор из точек, как узлы косоугольной клетчатой бумаги. Пару b₁, b₂ называют базисом решётки, а сами стрелки — векторами; подробно о них пойдёт речь в модуле 13.\n\nОдну и ту же решётку дают разные пары стрелок. Пара (3, 1) и (−1, 2) почти перпендикулярна, и клетка у неё похожа на квадрат. Пара (3, 1) и (8, 5) порождает те же точки, но клетка у неё — длинный узкий параллелограмм. Задача: дана точка T, найти ближайшую к ней точку решётки. Простой способ — записать T как u·b₁ + v·b₂ с дробными u и v и округлить u и v до целых. В хорошем базисе это почти всегда даёт ближайшую точку, в плохом — часто промахивается далеко.',
      'Take two arrows on the plane from the origin, b₁ and b₂, not lying on one line. The points u·b₁ + v·b₂ for all integers u and v form a **[[csmath.lattice|lattice]]**: a regular pattern of points, like the nodes of slanted squared paper. The pair b₁, b₂ is called a basis of the lattice, and the arrows themselves are vectors; module 13 covers them in detail.\n\nOne and the same lattice is given by different pairs of arrows. The pair (3, 1) and (−1, 2) is nearly perpendicular, and its cell looks like a square. The pair (3, 1) and (8, 5) generates the same points, but its cell is a long narrow parallelogram. The problem: given a point T, find the nearest lattice point. A simple way is to write T as u·b₁ + v·b₂ with fractional u and v and round u and v to integers. In a good basis this almost always gives the nearest point, and in a bad one it often misses by far.',
    ),
    model(
      'lattice',
      'csmath.m07.lattice',
      bi(
        'Серые точки — решётка, две стрелки из начала координат — её базис, параллелограмм — клетка базиса, в которой лежит цель. Янтарную точку T можно тащить мышью или пальцем; ручки «Цель T: x» и «Цель T: y» делают то же самое точно. Тёмная точка — ответ округления, бирюзовая — настоящая ближайшая точка решётки. Ручка «Базис той же решётки» переключает хорошую и плохую пару стрелок: точки решётки остаются на месте, меняется только клетка. Модель спросит, что случится с ответом округления при плохом базисе. Ручка «Шум» сдвигает каждую точку решётки на малую случайную величину: так выглядит задача, на которой держатся постквантовые шифры.',
        'The grey dots are the lattice, the two arrows from the origin are its basis, and the parallelogram is the cell of the basis that contains the target. You can drag the amber point T with the mouse or a finger; the Target T: x and Target T: y knobs do the same precisely. The dark point is the answer of rounding, and the teal one is the true nearest lattice point. The Basis of the same lattice knob switches between the good and the bad pair of arrows: the lattice points stay in place, and only the cell changes. The model asks what will happen to the answer of rounding in the bad basis. The Noise knob moves every lattice point by a small random amount: this is what the problem behind post-quantum ciphers looks like.',
      ),
    ),
    text(
      'pq',
      'На плоскости ближайшую точку найдёт и перебор. Но точки решёток в шифрах имеют сотни координат, и тогда разница между базисами становится пропастью. Хороший базис — закрытый ключ: с ним округление находит ближайшую точку. Плохой базис той же решётки — открытый ключ: он описывает те же точки, но округление в нём даёт мусор, а лучшие известные алгоритмы, и обычные, и квантовые, тратят на поиск время, растущее экспоненциально с числом координат.\n\nНа практике задачу записывают уравнениями. В задаче **[[csmath.lwe|обучения с ошибками]]** (LWE) есть секретный набор чисел s и много уравнений a₁s₁ + … + aₙsₙ + e ≡ b (mod q), где каждое e — малая ошибка, например −1, 0 или 1. Без ошибок такую систему решает метод исключения неизвестных за доли секунды. С ошибками она становится задачей о ближайшей точке решётки: правые части b — это точки решётки, сдвинутые шумом, как на модели при включённом шуме.\n\nУчебный пример: q = 13, секрет s = (3, 5). Уравнение с коэффициентами (2, 7) без ошибки даёт 2·3 + 7·5 = 41 ≡ 2 (mod 13); с ошибкой +1 Ева видит 3. Перебрать 13² = 169 вариантов секрета нетрудно, но при n = 512 и q = 3329, как в настоящем шифре, вариантов больше 10¹⁸⁰⁰.',
      'On a plane a search will find the nearest point too. But lattices in ciphers have hundreds of coordinates, and then the difference between bases becomes a gulf. A good basis is the private key: with it rounding finds the nearest point. A bad basis of the same lattice is the public key: it describes the same points, but rounding in it gives garbage, and the best known algorithms, ordinary and quantum alike, spend time growing exponentially with the number of coordinates.\n\nIn practice the problem is written as equations. In the **[[csmath.lwe|learning with errors]]** (LWE) problem there is a secret set of numbers s and many equations a₁s₁ + … + aₙsₙ + e ≡ b (mod q), where each e is a small error, such as −1, 0 or 1. Without errors such a system is solved by eliminating unknowns in a fraction of a second. With errors it becomes a nearest-lattice-point problem: the right-hand sides b are lattice points moved by noise, as on the model with noise turned on.\n\nA toy example: q = 13, the secret s = (3, 5). The equation with coefficients (2, 7) without error gives 2·3 + 7·5 = 41 ≡ 2 (mod 13); with the error +1 Eve sees 3. Trying all 13² = 169 secrets is easy, but with n = 512 and q = 3329, as in a real cipher, there are more than 10¹⁸⁰⁰ of them.',
    ),
    check('tries', [
      math('csmath.lattices-pq.s0', bi('q = 13, секрет s = (4, 9). Какую правую часть b даст уравнение с коэффициентами (5, 3) и ошибкой e = −1?', 'q = 13, the secret is s = (4, 9). Which right-hand side b does the equation with coefficients (5, 3) and error e = −1 give?'), { type: 'number', value: '7', exact: true, mistakes: [{ id: 'noerr', answer: '8', why: bi('5·4 + 3·9 = 47 ≡ 8 (mod 13) — это без ошибки. С ошибкой −1 получится 7.', '5·4 + 3·9 = 47 ≡ 8 (mod 13) is without the error. With the error −1 it gives 7.') }, { id: 'nomod', answer: '46', why: bi('46 нужно ещё привести по модулю 13: 46 = 3·13 + 7.', '46 still has to be reduced modulo 13: 46 = 3·13 + 7.') }] }, { concepts: ['csmath.lwe'] }),
      mcq(
        'csmath.lattices-pq.s1',
        bi('Что в решёточном шифре служит закрытым ключом?', 'What serves as the private key in a lattice cipher?'),
        options(
          [bi('Хороший, почти перпендикулярный базис решётки', 'A good, nearly perpendicular basis of the lattice'), bi('С ним округление находит ближайшую точку, а открытый плохой базис описывает те же точки, но не помогает их найти.', 'With it rounding finds the nearest point, while the public bad basis describes the same points but does not help find them.')],
          [bi('Сама решётка', 'The lattice itself'), bi('Решётку знают все: её описывает открытый ключ. Секретно лишь удобное описание.', 'Everyone knows the lattice: the public key describes it. Only a convenient description is secret.')],
          [bi('Число точек решётки', 'The number of lattice points'), bi('Точек решётки бесконечно много, и это число ничего не скрывает.', 'A lattice has infinitely many points, and that number hides nothing.')],
        ),
        { concepts: ['csmath.lattice'] },
      ),
    ]),
    text(
      'standards',
      '**[[csmath.post-quantum|Постквантовая криптография]]** — это шифры и подписи, которые остаются стойкими и при наличии квантового компьютера. 13 августа 2024 года NIST утвердил три стандарта. FIPS 203 описывает ML-KEM — обмен ключами на решётках, бывший Kyber, с q = 3329. FIPS 204 описывает ML-DSA — подпись на решётках, бывшую Dilithium. FIPS 205 описывает SLH-DSA — подпись на одних хеш-функциях, бывшую SPHINCS+, запасной вариант на случай, если в решётках найдут слабость. В марте 2025 года NIST выбрал для стандартизации ещё один обмен ключами, HQC, построенный на кодах, исправляющих ошибки, а не на решётках. Браузеры и мессенджеры уже сочетают X25519 из урока 7.5 с ML-KEM: соединение остаётся стойким, пока не сломан хотя бы один из двух.',
      '**[[csmath.post-quantum|Post-quantum cryptography]]** means ciphers and signatures that stay strong even when a quantum computer exists. On 13 August 2024 NIST approved three standards. FIPS 203 describes ML-KEM, a lattice key exchange formerly called Kyber, with q = 3329. FIPS 204 describes ML-DSA, a lattice signature formerly called Dilithium. FIPS 205 describes SLH-DSA, a signature built on hash functions alone, formerly SPHINCS+, kept as a fallback in case lattices turn out to have a weakness. In March 2025 NIST selected one more key exchange for standardization, HQC, built on error-correcting codes rather than lattices. Browsers and messengers already combine X25519 of lesson 7.5 with ML-KEM: the connection stays strong as long as at least one of the two is unbroken.',
    ),
    ...history(
      'history',
      bi('Шор и Регев', 'Shor and Regev'),
      bi('Алгоритм Шора 1994 года поставил под удар RSA и кривые, а задача LWE, предложенная Одедом Регевом в 2005 году, дала основу шифрам, которые пришли им на смену.', 'Shor’s algorithm of 1994 put RSA and curves at risk, and the LWE problem, proposed by Oded Regev in 2005, gave the basis for the ciphers that replaced them.'),
      bi(
        'Питер Шор работал в Bell Labs, когда в 1994 году показал, что квантовый компьютер находит период функции x ↦ aˣ mod n, а по периоду легко получить делитель n; полная версия статьи вышла в SIAM Journal on Computing в 1997 году. Одед Регев в 2005 году предложил задачу обучения с ошибками и доказал, что взломать шифр на её основе не легче, чем решить в худшем случае трудные задачи на решётках; журнальная версия вышла в Journal of the ACM в 2009 году, а в 2018 году Регев получил за эту работу премию Гёделя. Конкурс NIST на постквантовые стандарты шёл с 2016 года и собрал 82 заявки со всего мира.',
        'Peter Shor was at Bell Labs when in 1994 he showed that a quantum computer finds the period of the function x ↦ aˣ mod n, and a divisor of n is easily obtained from the period; the full version of the paper appeared in SIAM Journal on Computing in 1997. In 2005 Oded Regev proposed the learning with errors problem and proved that breaking a cipher based on it is no easier than solving lattice problems that are hard in the worst case; the journal version appeared in the Journal of the ACM in 2009, and in 2018 Regev received the Gödel Prize for this work. The NIST competition for post-quantum standards ran from 2016 and gathered 82 submissions from around the world.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.lattices-pq.exit',
        bi('Почему систему уравнений LWE не решают методом исключения неизвестных, как обычную систему?', 'Why is an LWE system of equations not solved by eliminating unknowns like an ordinary system?'),
        options(
          [bi('Малые ошибки при исключении складываются и растут', 'The small errors add up and grow during elimination'), bi('Каждое вычитание уравнений, умноженных на числа, складывает и их ошибки, и через несколько шагов ошибка становится сравнима с q, так что ответ теряется.', 'Each subtraction of equations multiplied by numbers adds their errors too, and after a few steps the error becomes comparable to q, so the answer is lost.')],
          [bi('Уравнений меньше, чем неизвестных', 'There are fewer equations than unknowns'), bi('Уравнений в LWE обычно больше, чем неизвестных; трудность создаёт шум.', 'LWE usually has more equations than unknowns; the difficulty comes from the noise.')],
          [bi('Вычисления по модулю q не допускают деления', 'Computations modulo q allow no division'), bi('По простому модулю делить можно, умножая на обратный, как в уроке 6.2.', 'Modulo a prime one can divide by multiplying by the inverse, as in lesson 6.2.')],
        ),
        { concepts: ['csmath.lwe', 'csmath.post-quantum'] },
      ),
    ]),
  ],
};
