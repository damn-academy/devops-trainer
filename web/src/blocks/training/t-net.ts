// Trainer lesson for lesson 6: the network of red and blue on a fresh machine,
// and the conntrack task of the experienced level on a machine where that
// network is already built.

import { bi } from '../../core/i18n';
import { NET_INTRO } from '../deep/l6-net';
import { S, src } from '../deep/sources';
import { CONNTRACK_LAB, NET_MAIN } from './tasks-net';
import { explanations, lab, trainerLesson } from './shared';

export const tNet = trainerLesson({
  slug: 'net',
  title: bi('Сеть контейнера: пара veth, мост и NAT', 'The container’s network: a veth pair, a bridge and NAT'),
  minutes: 35,
  intro: NET_INTRO,
  uses: ['deep.veth', 'deep.bridge', 'deep.nat', 'deep.conntrack'],
  sources: src([S.veth, S.ipNetns, S.conntrack, S.tcNetem], [S.ruNatWiki, S.veth, S.ipNetns]),
  sections: [lab('lab', NET_MAIN), lab('lab-conntrack', CONNTRACK_LAB, ['experienced']), ...explanations('after', NET_MAIN.tasks)],
});
