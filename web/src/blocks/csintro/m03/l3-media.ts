// Lesson 3.3 «Изображения и звук» (csintro.media-encoding): pixels and RGB
// under the loupe, the size of an uncompressed picture, sampling and
// quantization of a synthesised tone, and two size calculations.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, options, predict, quiz, text, type CsTask } from '../shared';
import { S, both } from '../sources';
import { IMAGE_SIZE, SOUND_SIZE } from './tasks';

const ask = bi('Что напечатает эта программа?', 'What will this program print?');

export const L3_QUIZ: QuizItem[] = [
  predict('csintro.m03.p-bytes', ask, 'width = 100\nheight = 50\nprint(width * height * 3)\nprint(width * height * 3 * 8)\n', {
    options: options('15000\n120000',
      ['5000\n40000', bi('Каждый пиксель RGB занимает три байта, по одному на канал, поэтому число пикселей умножают на 3.', 'Each RGB pixel takes three bytes, one per channel, so the number of pixels is multiplied by 3.')],
      ['15000\n1875', bi('Чтобы перевести байты в биты, умножают на 8, а не делят: битов всегда в восемь раз больше, чем байтов.', 'To turn bytes into bits you multiply by 8, not divide: there are always eight times more bits than bytes.')]),
    concepts: ['csintro.image-size'],
  }),
  mcq('csintro.m03.q-bits-channel', bi('Картинку 1000 на 1000 пикселей сохранили с 8 битами на каждый канал RGB, а потом с 4 битами на канал. Что произошло с размером без сжатия и с самой картинкой?', 'A picture of 1000 by 1000 pixels was saved with 8 bits per RGB channel and then with 4 bits per channel. What happened to the size without compression and to the picture itself?'),
    options(bi('Размер уменьшился вдвое, а плавные переходы цвета превратились в пятна, потому что у каждого канала осталось 16 ступеней яркости вместо 256', 'The size halved, and smooth colour transitions turned into patches, because each channel has 16 levels of brightness instead of 256'),
      [bi('Размер уменьшился в 16 раз, а картинка не изменилась', 'The size fell sixteenfold and the picture did not change'), bi('Размер пропорционален числу битов: 4 бита вместо 8 дают вдвое меньший размер. Ступеней яркости стало в 16 раз меньше, и это видно глазом.', 'The size is proportional to the number of bits: 4 bits instead of 8 give half as much. There are 16 times fewer levels of brightness, and the eye sees it.')],
      [bi('Число пикселей уменьшилось вдвое, и картинка стала меньше по ширине', 'The number of pixels halved, and the picture became narrower'), bi('Число пикселей не изменилось: меньше стало битов в каждом из них.', 'The number of pixels did not change: each of them has fewer bits.')]),
    { concepts: ['csintro.rgb', 'csintro.image-size'] }),
  mcq('csintro.m03.q-alias', bi('Тон 1000 Гц записали с частотой дискретизации 1500 Гц. Что услышат при воспроизведении?', 'A 1000 Hz tone was recorded at a sample rate of 1500 Hz. What will be heard on playback?'),
    options(bi('Более низкий тон: отсчётов меньше двух на колебание, и через них проходит более медленная волна', 'A lower tone: there are fewer than two samples per swing, and a slower wave passes through them'),
      [bi('Тот же тон 1000 Гц, только с треском', 'The same 1000 Hz tone, only with crackle'), bi('Треск даёт грубое квантование, когда битов на отсчёт мало. Здесь причина в частоте дискретизации: она меньше удвоенной частоты тона.', 'Crackle comes from coarse quantization when a sample has few bits. Here the cause is the sample rate: it is less than twice the tone frequency.')],
      [bi('Более высокий тон', 'A higher tone'), bi('Отсчёты, взятые слишком редко, описывают волну медленнее настоящей, а не быстрее: 1500 − 1000 = 500 Гц.', 'Samples taken too rarely describe a wave slower than the real one, not faster: 1500 − 1000 = 500 Hz.')]),
    { concepts: ['csintro.sampling'] }),
];

export const L3_TASKS: CsTask[] = [IMAGE_SIZE, SOUND_SIZE];

export const L3: Lesson = {
  id: 'csintro.media-encoding',
  block: 'csintro',
  title: bi('Изображения и звук', 'Pictures and sound'),
  summary: bi(
    'Урок показывает, как фотография становится сеткой пикселей по три байта, а голос превращается в ряд чисел, почему фотографии архива не помещаются на диск и что теряется при записи.',
    'The lesson shows how a photograph becomes a grid of pixels of three bytes each and a voice turns into a row of numbers, why the archive’s photographs do not fit on the disk and what is lost in recording.'),
  introduces: ['csintro.pixel', 'csintro.rgb', 'csintro.image-size', 'csintro.sampling', 'csintro.quantization'],
  uses: ['csintro.encoding', 'csintro.bit', 'csintro.byte', 'csintro.binary', 'csintro.unsigned-range'],
  tier: 'core',
  minutes: 35,
  sources: both(S.pythonIntro),
  sections: [
    text('hook',
      'Вторая беда архива Брегенца случилась с диском. Диск купили с запасом, а фотографии старого города заполнили его за неделю. Чтобы понять, сколько места нужно на самом деле, надо знать, как картинка и звук превращаются в числа. Принцип здесь тот же, что и у текста: всё держится на договорённости о том, какое число что означает, только вместо букв числа теперь обозначают цвета и громкость.',
      'The second trouble of the Bregenz archive is the disk. It was bought with room to spare, and the photographs of the old town filled it in a week. To understand how much space is really needed, you have to know how a picture and a sound turn into numbers. The principle is the same as for text: everything rests on an agreement about what each number means, only now the numbers stand for colours and loudness instead of letters.',
      'hook'),
    text('pixels',
      'Экран и фотография состоят из сетки маленьких квадратов одного цвета. Каждый такой квадрат называется пикселем. Цвет пикселя чаще всего записывают тремя числами — яркостями красного, зелёного и синего света, по одному байту на каждый, от 0 до 255. Эта запись называется RGB, по первым буквам английских слов red, green и blue. Так, тройка (255, 0, 0) означает чистый красный цвет, тройка (255, 255, 255) означает белый, а тройка (0, 0, 0) означает чёрный. Всего три байта дают 256³, то есть больше шестнадцати миллионов оттенков.',
      'A screen and a photograph are made of a grid of small squares of one colour. Each such square is called a pixel. The colour of a pixel is most often written as three numbers, the brightness of red, green and blue light, one byte each, from 0 to 255. This form is called RGB, after the first letters of the words red, green and blue. The pixel (255, 0, 0) is pure red, (255, 255, 255) white and (0, 0, 0) black, and three bytes give 256³, more than sixteen million shades in all.'),
    {
      id: 'loupe',
      kind: 'explainer',
      explainer: 'csintro.pixels',
      step: 'look',
      howto: bi(
        'Нажимайте «Шаг вперёд»: лупа приближает трамвай, потом показывает один пиксель и три его байта лампами. Ручки «Столбец пикселя» и «Строка пикселя» выбирают пиксель, ручка «Битов на канал» оставляет от каждого байта только старшие биты. Щёлкните по любому элементу, чтобы открыть его объяснение.',
        'Press Step forward: the loupe zooms into the tram, then shows one pixel and its three bytes as lamps. The Pixel column and Pixel row knobs choose the pixel, and the Bits per channel knob keeps only the high bits of each byte. Click any element to open its explanation.'),
    },
    text('size',
      'Размер картинки без сжатия считается умножением: ширина в пикселях, умноженная на высоту и на число байтов на пиксель. Картинка с трамваем в лупе занимает 32 × 32 × 3 = 3072 байта. Фотография с телефона размером 4000 на 3000 пикселей занимает 4000 × 3000 × 3 = 36 000 000 байт, то есть около 36 мегабайт. Тысяча таких снимков занимает уже 36 гигабайт, и так диск архива и заполнился. Если уменьшить число битов на канал, размер уменьшится в той же пропорции, но картинка заметно испортится: в лупе при 2 битах на канал небо и борт трамвая становятся плоскими пятнами.',
      'The size of a picture without compression is computed by multiplication: the width in pixels times the height times the number of bytes per pixel. The picture of the tram in the loupe takes 32 × 32 × 3 = 3072 bytes. A phone photograph of 4000 by 3000 pixels takes 4000 × 3000 × 3 = 36,000,000 bytes, about 36 megabytes. A thousand such photos are already 36 gigabytes, and that is how the archive’s disk filled up. If you cut the number of bits per channel, the size falls in the same proportion, but the picture is visibly spoilt: in the loupe at 2 bits per channel the sky and the side of the tram become flat patches.'),
    code('image-size', IMAGE_SIZE, { step: 'practice' }),
    text('sound',
      'Со звуком сложнее, потому что звук — не сетка, а плавное колебание давления воздуха. Чтобы записать его числами, микрофон измеряет давление через равные промежутки времени, например 8000 раз в секунду. Такое измерение называется дискретизацией, а каждое отдельное измерение — отсчётом. Затем каждый отсчёт округляют до ближайшего из конечного набора уровней, чтобы записать его числом из заданного числа битов: при 8 битах уровней 256, а при 16 битах их уже 65 536. Это округление называется квантованием. Обе операции что-то теряют: дискретизация теряет всё, что происходит между отсчётами, а квантование теряет точное значение каждого отсчёта.',
      'Sound is harder, because sound is not a grid but a smooth swinging of air pressure. To write it as numbers, a microphone measures the pressure at equal intervals of time, for example 8000 times a second. Such measuring is called sampling, and each single measurement is a sample. Then each sample is rounded to the nearest of a finite set of levels so that it can be written as a number of a given number of bits: with 8 bits there are 256 levels, with 16 bits 65,536. This rounding is called quantization. Both operations lose something: sampling loses whatever happens between the samples, and quantization loses the exact value of each sample.'),
    {
      id: 'sound-model',
      kind: 'explainer',
      explainer: 'csintro.sampling',
      step: 'look',
      howto: bi(
        'Волна на схеме синтезирована: это чистый тон, а не запись голоса. Нажимайте «Шаг вперёд»: на волну ложатся отсчёты, потом уровни квантования, потом восстановленный сигнал ступеньками. Кнопки под схемой проигрывают исходный и восстановленный звук, а рядом написано словами, что слышно. Ручка «Отсчётов в секунду» меняет частоту дискретизации, а ручка «Бит на отсчёт» меняет число уровней.',
        'The wave in the diagram is synthesised: it is a pure tone, not a recording of a voice. Press Step forward: samples are laid on the wave, then the levels of quantization, then the rebuilt signal as steps. The buttons under the diagram play the original and the rebuilt sound, and next to them it says in words what can be heard. The Samples per second knob changes the sample rate, and the Bits per sample knob changes the number of levels.'),
    },
    text('after-sound',
      'Сравните на схеме три настройки. Сначала поставьте 8000 отсчётов в секунду и 8 бит: при 8000 отсчётах в секунду и 8 битах восстановленный тон звучит почти как исходный. Уменьшите число битов до 3, и ступеньки станут грубыми: к тону добавится треск квантования. Теперь верните 8 бит и уменьшите частоту дискретизации до 600 Гц при тоне 440 Гц: восстановленная волна пойдёт медленнее исходной, и звук станет ниже. Такое искажение называется наложением частот. Теорема отсчётов, которую мы приводим без доказательства и в упрощённом виде, говорит, что отсчётов должно быть больше двух на каждое колебание самого высокого тона в записи.',
      'Compare three settings. At 8000 samples a second and 8 bits the rebuilt tone sounds almost like the original. Cut the number of bits to 3, and the steps become coarse: the crackle of quantization joins the tone. Now go back to 8 bits and cut the sample rate to 600 Hz for a 440 Hz tone: the rebuilt wave runs slower than the original, and the sound gets lower. This distortion is called the folding of frequencies. The sampling theorem, which we give without proof and in a simplified form, says that there must be more than two samples for every swing of the highest tone in the recording.'),
    text('sound-size',
      'Размер звука без сжатия считается так же, как размер картинки: число отсчётов, умноженное на число битов на отсчёт. Три минуты голоса при 44 100 отсчётах в секунду и 16 битах на отсчёт занимают 3 × 60 × 44 100 × 16 бит, то есть 15 876 000 байт, почти 16 мегабайт на один канал.',
      'The size of a sound without compression is computed in the same way as that of a picture: the number of samples times the number of bits per sample. Three minutes of voice at 44,100 samples a second and 16 bits per sample is 3 × 60 × 44,100 × 16 bits, that is 15,876,000 bytes, almost 16 megabytes for one channel.'),
    code('sound-size-task', SOUND_SIZE, { step: 'practice' }),
    quiz('exit', ['csintro.m03.p-bytes', 'csintro.m03.q-bits-channel', 'csintro.m03.q-alias'], bi('Проверьте себя', 'Check yourself')),
  ],
};
