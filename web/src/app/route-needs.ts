// What a page needs downloaded before it can render. The route map, the
// professions, a profession and the course list paint from the manifest; a
// course, a lesson, a level check or an exam needs only its own block (and
// the blocks it refers to); pages that work across the whole course (review,
// settings, the sandbox) need every block.

import { href, type Route } from '../core/router';
import { PRODUCTS, productById } from '../core/products';

export type Need =
  /** Rendered by the shell from the manifest, without the content pages chunk. */
  | { kind: 'manifest' }
  /** The content pages chunk, no course content (the platform pages, messages, not found). */
  | { kind: 'pages' }
  /** The content pages chunk, the engines and these blocks with what they refer to. */
  | { kind: 'blocks'; blocks: string[] }
  /** The content pages chunk, the engines and what the page of this explainer, exam or lab (`lab:<id>`) refers to. */
  | { kind: 'item'; id: string }
  /** The content pages chunk and every module. */
  | { kind: 'all' };

export interface NeedLookup {
  /** The block of a lesson, from the manifest stubs. */
  lessonBlock(id: string): string | undefined;
}

/**
 * Where an old address now lives: #/lab/<id> of a workshop (its own id or a
 * former lab id, e.g. #/lab/cloud-90 on printed QR codes) moved to
 * #/workshop/<id>/run, and a workshop's former id moves to its current one.
 * The query after the route (autostart=1) carries over.
 */
export function movedHash(r: Route, hash: string): string | null {
  if (r.name === 'workshop') {
    // A renamed workshop: #/workshop/<old id>[/run|/host] keeps working.
    const renamed = PRODUCTS.find((p) => p.kind === 'workshop' && p.workshop?.formerIds?.includes(r.id));
    if (!renamed) return null;
    const q = hash.indexOf('?');
    return href({ ...r, id: renamed.id }) + (q >= 0 ? hash.slice(q) : '');
  }
  if (r.name !== 'lab') return null;
  const w = PRODUCTS.find((p) => p.kind === 'workshop' && (p.id === r.id || p.workshop?.formerLabIds?.includes(r.id)));
  if (!w) return null;
  const q = hash.indexOf('?');
  return href({ name: 'workshop', id: w.id, part: 'run' }) + (q >= 0 ? hash.slice(q) : '');
}

export function routeNeeds(r: Route, lookup: NeedLookup): Need {
  switch (r.name) {
    case 'profession':
      // DevOps and professions built from courses are drawn from the manifest;
      // another profession is one block drawn like a course.
      return r.id === 'devops' || productById(r.id)?.courses ? { kind: 'manifest' } : { kind: 'blocks', blocks: [r.id] };
    case 'home':
    case 'professions':
    case 'projects':
    case 'workshops':
    case 'track':
    case 'courses':
      return { kind: 'manifest' };
    case 'about':
    case 'messages':
    case 'notfound':
    case 'time-machine':
      return { kind: 'pages' };
    case 'plan':
      if (!r.n) {
        const block = lookup.lessonBlock(r.id);
        return block ? { kind: 'blocks', blocks: [block] } : { kind: 'all' };
      }
      return { kind: 'blocks', blocks: [r.id] };
    case 'course':
    case 'block':
    case 'placement':
      return { kind: 'blocks', blocks: [r.id] };
    case 'origami':
      // The catalogue and the model pages need the course block, which brings the fold widgets.
      return { kind: 'blocks', blocks: ['origami'] };
    case 'lesson': {
      const block = lookup.lessonBlock(r.id);
      return block ? { kind: 'blocks', blocks: [block] } : { kind: 'all' };
    }
    case 'explainer':
    case 'exam':
      return { kind: 'item', id: r.id };
    case 'lab':
      return { kind: 'item', id: `lab:${r.id}` };
    case 'workshop':
      return r.part === 'run' ? { kind: 'item', id: `lab:${r.id}` } : { kind: 'pages' };
    case 'review':
    case 'settings':
    case 'transfer':
    case 'sandbox':
    case 'local-lab':
      return { kind: 'all' };
  }
}
