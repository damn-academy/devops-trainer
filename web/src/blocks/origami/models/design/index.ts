// The models of the `design` category (package P10).

import type { ModelDef } from '../../../../engine/fold/types';
import { designBpBeetle } from './design-bp-beetle';
import { designBpCentipede } from './design-bp-centipede';
import { designLizard } from './design-lizard';
import { designSeaTurtle } from './design-sea-turtle';
import { designStar8 } from './design-star8';
import { designWaterStrider } from './design-water-strider';

export const DESIGN_MODELS: ModelDef[] = [designLizard, designStar8, designWaterStrider, designSeaTurtle, designBpBeetle, designBpCentipede];
