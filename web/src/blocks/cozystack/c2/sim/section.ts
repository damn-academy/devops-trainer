// The lesson section that shows a simulator lab of course C2 (widget cozystack.sim).

import type { Section } from '../../../../core/types';

export const simLab = (id: string): Section => ({ id: 'lab', kind: 'widget', step: 'try', widget: 'cozystack.sim', props: { lab: id } });
