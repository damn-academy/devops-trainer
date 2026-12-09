// cozystack-kw: Cozystack in the browser tab on kube.wasm (an experiment,
// layer 2 of the Cozystack course plan). It registers one widget, shown by
// the hidden Sandbox route #/sandbox/cozystack. See README.md.

import { defineModule } from '../../core/define';
import { cozystackWidget } from './widget';

export default defineModule({ widgets: [cozystackWidget] });
