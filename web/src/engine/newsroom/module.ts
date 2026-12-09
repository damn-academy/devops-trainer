import { defineModule } from '../../core/define';
import { chemFire } from '../../newsroom/chem-fire';
import { registerNewsScenarios } from './registry';
import { trainerWidgets } from './trainer-widgets';
import { newsroomWidget } from './widget';

registerNewsScenarios([chemFire]);
export default defineModule({ widgets: [newsroomWidget, ...trainerWidgets] });
