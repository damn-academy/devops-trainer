// The pinned Pyodide version. It must equal the `pyodide` version in
// web/package.json (a test checks it); the site serves the files at
// /pyodide/<version>/ (vite-plugin.ts), so a new version gets a new address
// and the cached files of the old one are never mixed with it.
export const PYODIDE_VERSION = '314.0.8';
