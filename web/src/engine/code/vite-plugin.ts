// Pyodide for the code runner. The runtime is served under the site's own
// address, /pyodide/<version>/, so the worker loads it without a network
// beyond the site (and the service worker can keep it offline): in
// development from node_modules, in the build copied into dist with the
// text of its licence (MPL-2.0; the npm package carries no licence file).

import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { PYODIDE_VERSION } from './version.ts';

export const PYODIDE_FILES = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'];
const TYPES: Record<string, string> = { mjs: 'text/javascript', wasm: 'application/wasm', zip: 'application/zip', json: 'application/json', txt: 'text/plain; charset=utf-8' };
const here = dirname(fileURLToPath(import.meta.url));
const LICENSE = join(here, 'licenses', 'MPL-2.0.txt');

function pyodideDir(): string {
  const req = createRequire(import.meta.url);
  return dirname(req.resolve('pyodide/package.json'));
}

export function pyodidePlugin(): Plugin {
  const prefix = `pyodide/${PYODIDE_VERSION}/`;
  return {
    name: 'dt-pyodide',
    configureServer(server) {
      const dir = pyodideDir();
      server.middlewares.use((req, res, next) => {
        const base = server.config.base ?? '/';
        const url = (req.url ?? '').split('?')[0];
        if (!url.startsWith(base + prefix)) return next();
        const name = url.slice((base + prefix).length);
        const file = name === 'LICENSE.txt' ? LICENSE : PYODIDE_FILES.includes(name) ? join(dir, name) : '';
        if (!file || !existsSync(file)) return next();
        res.setHeader('Content-Type', TYPES[name.split('.').pop() ?? ''] ?? 'application/octet-stream');
        res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
        res.end(readFileSync(file));
      });
    },
    generateBundle() {
      if (this.environment && this.environment.name !== 'client') return;
      const dir = pyodideDir();
      for (const f of PYODIDE_FILES) this.emitFile({ type: 'asset', fileName: prefix + f, source: readFileSync(join(dir, f)) });
      this.emitFile({ type: 'asset', fileName: prefix + 'LICENSE.txt', source: readFileSync(LICENSE) });
    },
  };
}
