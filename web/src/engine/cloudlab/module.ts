// cloudlab: the stage of the workshop "Build and break a cloud in 90 minutes", a lab on a real
// Kubernetes control plane in the tab (kube.wasm) with CNCF projects around
// it. It registers the widget `lab:build-and-break-a-cloud`, shown by the route
// #/workshop/build-and-break-a-cloud/run. See README.md.

import { defineModule } from '../../core/define';
import { lazyWidget } from '../v86/lazy';

export default defineModule({
  widgets: [lazyWidget('lab:build-and-break-a-cloud', async () => (await import('./widget')).mountCloud90)],
});
