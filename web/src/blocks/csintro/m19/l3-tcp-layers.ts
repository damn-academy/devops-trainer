// Lesson 19.3 «Надёжная доставка и уровни» (csintro.tcp-layers): IP
// delivers each packet without promises, TCP on top numbers the bytes,
// acknowledges and resends (RFC 9293 §3.4, §3.8) and drops damaged segments
// by the checksum (§3.1); the scene «Потерянный пакет», whose segments are
// drawn as envelopes inside envelopes, introduces protocol layers; the
// acknowledgement number in Python.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, options, quiz, text } from '../shared';
import { R } from '../m17/refs';
import { ACK } from './tasks';

export const L3_QUIZ: QuizItem[] = [
  mcq('csintro.m19.q3-resend', bi('Станция отправила сегменты 1–5, а сервер прислал подтверждения «жду № 2», «жду № 3», «жду № 3», «жду № 3». Что станция отправит ещё раз, когда истечёт таймер?', 'The station sent segments 1–5, and the server sent the acknowledgements “waiting for no. 2”, “waiting for no. 3”, “waiting for no. 3”, “waiting for no. 3”. What will the station send again when the timer runs out?'),
    options(
      [bi('Сегмент 3', 'Segment 3'), bi('Сервер трижды сказал, что ждёт № 3: сегменты 4 и 5 у него есть, а третьего нет.', 'The server said three times that it waits for no. 3: it has segments 4 and 5 but not the third.')],
      [bi('Сегменты 3, 4 и 5', 'Segments 3, 4 and 5'), bi('Подтверждение на каждый пришедший сегмент говорит, что 4 и 5 дошли; повторять нужно только пропавший.', 'An acknowledgement for every arriving segment says that 4 and 5 arrived; only the missing one has to be repeated.')],
      [bi('Все пять сегментов', 'All five segments'), bi('Первые два подтверждены, а 4 и 5 дошли: повторять их незачем.', 'The first two are acknowledged, and 4 and 5 arrived: there is no point repeating them.')],
    ), { concepts: ['csintro.tcp-reliability'] }),
  mcq('csintro.m19.q3-damaged', bi('По дороге в сегменте изменился один байт. Что сделает получатель?', 'On the way one byte in a segment changed. What will the receiver do?'),
    options(
      [bi('Пересчитает контрольную сумму, увидит несовпадение и выбросит сегмент, а отправитель повторит его по таймеру', 'Recompute the checksum, see the mismatch and drop the segment, and the sender will repeat it by the timer'), bi('Для TCP повреждённый сегмент всё равно что потерянный.', 'To TCP a damaged segment is the same as a lost one.')],
      [bi('Исправит байт сам по контрольной сумме', 'Fix the byte itself by the checksum'), bi('Контрольная сумма позволяет заметить повреждение, но не показывает, какой байт исправлять.', 'The checksum lets the damage be noticed, but does not show which byte to fix.')],
      [bi('Передаст программе как есть', 'Pass it to the program as it is'), bi('Тогда программа получила бы испорченные данные; проверка суммы для того и нужна.', 'Then the program would get spoiled data; this is what the checksum check is for.')],
    ), { concepts: ['csintro.tcp-reliability'] }),
  mcq('csintro.m19.q3-layers', bi('Какой заголовок в пакете со сводкой погоды читает маршрутизатор r1, чтобы решить, куда передать пакет?', 'Which header in the packet with the weather report does the router r1 read to decide where to pass the packet?'),
    options(
      [bi('Внешний, IP-заголовок с адресом получателя', 'The outer one, the IP header with the receiver’s address'), bi('Маршрутизатору нужен только адрес: что лежит внутри конверта, ему неважно.', 'The router needs only the address: what lies inside the envelope does not matter to it.')],
      [bi('TCP-заголовок с номером сегмента', 'The TCP header with the segment number'), bi('Номера сегментов нужны отправителю и получателю, маршрутизатор их не смотрит.', 'Segment numbers are for the sender and the receiver; the router does not look at them.')],
      [bi('Саму сводку', 'The report itself'), bi('Содержимое пакета маршрутизатору не нужно.', 'The router does not need the packet’s contents.')],
    ), { concepts: ['csintro.protocol-layers'] }),
];

export const L3: Lesson = {
  id: 'csintro.tcp-layers',
  block: 'csintro',
  title: bi('Надёжная доставка и уровни протоколов', 'Reliable delivery and protocol layers'),
  summary: bi(
    'Сеть доставляет пакеты без всяких обещаний: пакет может потеряться или прийти повреждённым. Урок показывает, как протокол TCP поверх неё добивается того, чтобы данные пришли целиком и по порядку, и почему сетевые протоколы складываются уровнями, как конверт в конверт. Вы потеряете и повредите сегмент в модели и напишете на Python, какой номер подтверждает получатель.',
    'The network delivers packets with no promises: a packet may be lost or arrive damaged. The lesson shows how the TCP protocol on top of it makes sure data arrives whole and in order, and why network protocols stack in layers, like an envelope inside an envelope. You will lose and damage a segment in the model and write in Python which number the receiver acknowledges.'),
  introduces: ['csintro.tcp-reliability', 'csintro.protocol-layers'],
  uses: ['csintro.packet', 'csintro.protocol', 'csintro.ip-address', 'csintro.routing', 'csintro.kernel', 'csintro.set', 'csintro.tuple'],
  tier: 'core',
  minutes: 35,
  sources: { ru: [R.rfc9293, R.rfc1122, R.rfc791], en: [R.rfc9293, R.rfc1122, R.rfc791] },
  sections: [
    text('hook',
      'Сводка погоды из нескольких пакетов бесполезна, если один из них пропал, а программа на сервере не должна сама следить за номерами и пропусками. Эту работу берёт на себя протокол TCP в ядре.',
      'A weather report of several packets is useless if one of them is gone, and the server program should not have to watch numbers and gaps by itself. The TCP protocol in the kernel takes on this work.',
      'hook'),
    text('tcp',
      'Протокол IP, который доставлял пакеты в прошлых уроках, ничего не обещает: пакет может потеряться, прийти повреждённым или позже следующего. Поверх IP работает TCP, и его механизм **надёжной доставки** устроен так, как описывает RFC 9293. TCP режет поток байтов на сегменты и нумерует их, получатель подтверждает, какой номер ждёт следующим, а отправитель держит таймер и повторяет то, что не подтверждено вовремя. В заголовке каждого сегмента записана контрольная сумма, и сегмент, у которого она не сошлась, получатель выбрасывает.',
      'The IP protocol, which delivered packets in the previous lessons, promises nothing: a packet may be lost, arrive damaged or come later than the next one. TCP runs on top of IP, and its mechanism of **reliable delivery** works as RFC 9293 describes. TCP cuts the stream of bytes into segments and numbers them, the receiver acknowledges which number it waits for next, and the sender keeps a timer and repeats what was not acknowledged in time. The header of every segment records a checksum, and the receiver drops a segment whose checksum does not match.',
      'explain'),
    text('lossy-intro',
      'В модели станция уже отправляет сводку пятью сегментами. Под каналом показан последний отправленный сегмент в разрезе. Пройдите доставку до конца, а потом потеряйте сегмент 3 и проследите, как станция это заметит.',
      'In the model the station is already sending the report in five segments. Under the channel the last segment sent is shown opened up. Go through the delivery to the end, then lose segment 3 and watch how the station notices.',
      'look'),
    { id: 'lossy', kind: 'explainer', step: 'look', explainer: 'csintro.lossy' },
    text('layers',
      'Посмотрите ещё раз на сегмент в разрезе: снаружи IP-заголовок с адресами, внутри TCP-заголовок с номером и контрольной суммой, а в середине данные программы. Маршрутизатор читает только внешний конверт, а TCP на сервере вскрывает внутренний. Такое деление сетевой работы называют **уровнями протоколов**: каждый уровень решает свою задачу и пользуется уровнем ниже, не вникая в его устройство, как программа пользовалась ядром в модуле 18. Ниже IP лежит ещё уровень линии связи со своим конвертом, а над TCP лежит протокол самой программы, и о протоколе веба расскажет следующий урок.',
      'Look again at the opened segment: outside is the IP header with the addresses, inside the TCP header with the number and the checksum, and in the middle the program’s data. A router reads only the outer envelope, while TCP on the server opens the inner one. This division of network work is called **protocol layers**: each layer solves its own problem and uses the layer below without going into how it is built, as a program used the kernel in module 18. Below IP lies one more layer, the link, with its own envelope, and above TCP lies the program’s own protocol, and the next lesson tells about the protocol of the web.',
      'explain'),
    text('ack-intro',
      'Напишите на Python работу получателя из модели: какой номер он поставит в подтверждении, если часть сегментов потерялась или пришла повреждённой.',
      'Write the receiver’s work from the model in Python: which number it puts in its acknowledgement if some segments were lost or arrived damaged.',
      'practice'),
    code('ack', ACK, { step: 'practice' }),
    quiz('exit', L3_QUIZ.map((q) => q.id)),
  ],
};
