// The simulator labs of course C2, keyed by id (c2.<slug>); the widget
// cozystack.sim (registered in ../../index.ts) looks them up here.

import type { GoalFacts } from '../../../../engine/workshop/types';
import { ALERT_STORM } from './alert-storm';
import { CAPACITY } from './capacity';
import { CUSTOMER_NOTE } from './customer-note';
import type { SimLab } from './types';

export const C2_SIM_LABS: Record<string, SimLab<GoalFacts>> = {
  [ALERT_STORM.id]: ALERT_STORM as unknown as SimLab<GoalFacts>,
  [CAPACITY.id]: CAPACITY as unknown as SimLab<GoalFacts>,
  [CUSTOMER_NOTE.id]: CUSTOMER_NOTE as unknown as SimLab<GoalFacts>,
};

export { mountSimLab } from './widget';
