// The network lab of the Sandbox (#/sandbox/vlan): the machines of the VLAN
// lesson without its goals, with the switch tap and the line knobs on.

import { bi } from '../../../core/i18n';
import type { NetLabSpec } from './spec';

export const SANDBOX_VLAN_LAB: NetLabSpec = {
  id: 'sandbox-vlan',
  title: bi('Сеть с VLAN', 'A network with VLANs'),
  intro: bi(
    'Машины `a` (10.0.0.21) и `b` (10.0.0.22) находятся в одной подсети, но коммутатор держит их в разных VLAN, поэтому друг друга они не видят. Машина `sw` (10.0.0.23) подключена к транку и получает кадры обоих VLAN с метками 802.1Q. Целей здесь нет: соберите на этих машинах ту сеть, какую захотите.',
    'Machines `a` (10.0.0.21) and `b` (10.0.0.22) are in one subnet, but the switch keeps them in different VLANs, so they cannot see each other. Machine `sw` (10.0.0.23) is on a trunk and receives the frames of both VLANs with 802.1Q tags. There are no goals here: build whatever network you like on these machines.',
  ),
  machines: [
    { name: 'a', ip: '10.0.0.21/24', port: { mode: 'access', vlan: 10 }, role: bi('порт VLAN 10', 'a VLAN 10 port') },
    { name: 'b', ip: '10.0.0.22/24', port: { mode: 'access', vlan: 20 }, role: bi('порт VLAN 20', 'a VLAN 20 port') },
    { name: 'sw', ip: '10.0.0.23/24', port: { mode: 'trunk', vlan: 1, vlans: [10, 20] }, role: bi('транк: VLAN 10 и 20 передаются с метками', 'a trunk: VLANs 10 and 20 tagged') },
  ],
  capture: true,
  line: true,
  probes: [],
  tasks: [],
};
