// The labs of the course «Оператор платформы Cozystack», keyed by id
// (c2.<slug>); the widget cozystack.lab looks them up together with C0's and
// C1's. The module tests list the lab ids of lessons whose lab is not yet
// registered here as pending.

import type { CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { LABS_A } from './labs-a';
import { LABS_B } from './labs-b';
import { ticketsLab } from './tickets-lab';
import { examLab } from './exam-lab';
import { capstoneLab } from './capstone';

export const C2_LABS: Record<string, CozyLab> = Object.fromEntries([...LABS_A, ...LABS_B, ticketsLab, capstoneLab, examLab].map((l) => [l.id, l]));
