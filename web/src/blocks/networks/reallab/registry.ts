// Every network lab the widget `net.reallab` can start, by id: the lesson
// labs, the machines of the in-browser exam and the Sandbox lab.

import { examLab } from './exam-lab';
import { LABS } from './labs';
import { SANDBOX_VLAN_LAB } from './sandbox';
import type { NetLabSpec } from './spec';

const ALL: Record<string, NetLabSpec> = { ...LABS, [examLab.id]: examLab, [SANDBOX_VLAN_LAB.id]: SANDBOX_VLAN_LAB };

export function labSpec(id: string): NetLabSpec | undefined {
  return ALL[id];
}

export function allLabs(): NetLabSpec[] {
  return Object.values(ALL);
}
