// rvlab as a platform module: it registers the learner's view `rvlab.view`,
// whose code loads on first use (ui/index.ts).

import { defineModule } from '../../core/define';
import { rvlabViewWidget } from './ui';

export default defineModule({ widgets: [rvlabViewWidget] });
