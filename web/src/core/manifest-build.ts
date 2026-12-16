// Run at build time in Node by manifest-plugin.ts: loads the full registry and
// reduces it to the manifest the app paints the route map from. The work is
// done at the top level because Vite closes its module runner once this
// module has been imported (later dynamic imports would fail).

import { loadPlan } from './load-plan';
import { toManifest, type Manifest } from './manifest';
import { loadRegistry } from './registry';
import { shareEntries, shareFiles, shareProblems, shareShots, type ShareFile, type ShareShot } from './share';

const r = await loadRegistry();
if (r.errors.length) throw new Error(`registry errors:\n${r.errors.join('\n')}`);

export const manifest: Manifest = { ...toManifest(r), load: loadPlan(r) };

// The share pages of every page of the site (core/share.ts): their HTML and
// the list of pictures scripts/build-share.mjs takes. A page without its own
// title and description in both languages stops the build.
const entries = shareEntries(r);
const problems = shareProblems(entries);
if (problems.length) throw new Error(`share pages:\n${problems.join('\n')}`);
export const share: { files: ShareFile[]; shots: ShareShot[] } = { files: shareFiles(entries), shots: shareShots(entries) };
