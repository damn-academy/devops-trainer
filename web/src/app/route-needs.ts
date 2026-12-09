// What a page needs downloaded before it can render. The route map, the
// professions, a profession and the course list paint from the manifest; a
// course, a lesson, a level check or an exam needs only its own block (and
// the blocks it refers to); pages that work across the whole course (review,
// settings, the sandbox) need every block.

import type { Route } from '../core/router';
import { productById } from '../core/products';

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

export function routeNeeds(r: Route, lookup: NeedLookup): Need {
  switch (r.name) {
    case 'profession':
      // DevOps and professions built from courses are drawn from the manifest;
      // another profession is one block drawn like a course.
      return r.id === 'devops' || productById(r.id)?.courses ? { kind: 'manifest' } : { kind: 'blocks', blocks: [r.id] };
    case 'home':
    case 'professions':
    case 'track':
    case 'courses':
      return { kind: 'manifest' };
    case 'about':
    case 'messages':
    case 'notfound':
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
    case 'lesson': {
      const block = lookup.lessonBlock(r.id);
      return block ? { kind: 'blocks', blocks: [block] } : { kind: 'all' };
    }
    case 'explainer':
    case 'exam':
      return { kind: 'item', id: r.id };
    case 'lab':
      return { kind: 'item', id: `lab:${r.id}` };
    case 'review':
    case 'settings':
    case 'transfer':
    case 'sandbox':
    case 'local-lab':
      return { kind: 'all' };
  }
}
