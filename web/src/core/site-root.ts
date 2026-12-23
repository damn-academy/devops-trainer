// The address the site's own files are named from: the site root of the
// main build (base '/'), or the page's folder in a build with base './'
// (the standalone Time Machine). Pages of the main site live at nested
// addresses (/ru/lesson/<id>), so a file is never named from the page itself.

export function siteRoot(): string {
  const base = import.meta.env?.BASE_URL ?? '/';
  if (typeof location === 'undefined') return new URL(base, 'http://localhost/').href;
  return new URL(base, location.href).href;
}
