// The labs of the course «Оператор платформы Cozystack», keyed by id
// (c2.<slug>); the widget cozystack.lab looks them up together with C0's and
// C1's. The labs are built on the C2 engine by a separate task: until then
// this registry is empty, and the module tests list the lab ids of the
// lessons as pending.

import type { CozyLab } from '../../../../engine/cozystack-kw/lab-types';

export const C2_LABS: Record<string, CozyLab> = {};
