// The registry of machine profiles. A course adds a profile by appending one
// line here (or by calling registerProfile from its own module), and the
// widget, the assembler and the checks pick it up by id.

import type { Profile } from '../core';
import { ssem } from './ssem';
import { toycpu } from './toycpu';

export const PROFILES: Record<string, Profile> = {
  toycpu,
  ssem,
};

export function registerProfile(p: Profile): void {
  PROFILES[p.id] = p;
}

export function profileById(id: string): Profile {
  const p = PROFILES[id];
  if (!p) throw new Error(`machine: unknown profile ${id}`);
  return p;
}
