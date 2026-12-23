// Run at build time in Node by manifest-plugin.ts: loads the full registry and
// reduces it to the manifest the app paints the route map from. The work is
// done at the top level because Vite closes its module runner once this
// module has been imported (later dynamic imports would fail).

import { loadPlan } from './load-plan';
import { toManifest, type Manifest } from './manifest';
import { loadRegistry } from './registry';
import { shareEntries, shareFiles, shareProblems, sitemapXml, type ShareFile } from './share';

const r = await loadRegistry();
if (r.errors.length) throw new Error(`registry errors:\n${r.errors.join('\n')}`);

export const manifest: Manifest = { ...toManifest(r), load: loadPlan(r) };

// The pages of every route in every language (core/share.ts). A page without its own
// title and description in every language stops the build. The files are made
// from the built index.html, which the plugin passes in.
const entries = shareEntries(r);
const problems = shareProblems(entries);
if (problems.length) throw new Error(`share pages:\n${problems.join('\n')}`);
export const share: { files: (shell: string) => ShareFile[]; sitemap: string } = { files: (shell) => shareFiles(entries, shell), sitemap: sitemapXml(entries) };
