import { defineModule } from '../../core/define';
import { chemFire, chemFireEn } from '../../newsroom/chem-fire';
import { registerNewsScenarios } from './registry';
import { trainerWidgets } from './trainer-widgets';
import { drillWidgets } from './drill-widgets';
import { newsroomWidget } from './widget';

registerNewsScenarios([chemFire, chemFireEn]);
export default defineModule({ widgets: [newsroomWidget, ...trainerWidgets, ...drillWidgets] });
