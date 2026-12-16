// Module 11 of «Cozystack для команд приложений» (GitOps in the tenant): the
// module shape, the order of its lessons and the facts the lessons rest on.

import { expect, it } from 'vitest';
import { M11_CONCEPTS, M11_EXPLAINERS, M11_LESSONS, M11_MODULE, M11_QUIZ } from '../src/blocks/cozystack/c1/m11';
import { checkModule } from './cozystack-c1-shape';

/** Labs of this module drafted in c1/labs/*.draft.md; phase 2 registers them and empties this list. */
export const PENDING_C1_LABS = ['c1.front-git', 'c1.db-git'] as const;

checkModule('C1 module 11', M11_LESSONS, M11_CONCEPTS, M11_QUIZ, { 'cozystack-app-teams.lab-front-git': 'c1.front-git', 'cozystack-app-teams.lab-db-git': 'c1.db-git' }, 'cozystack-app-teams.m11-final', PENDING_C1_LABS);

it('lists the module 11 lessons in order with the minutes of the design', () => {
  expect(M11_MODULE.lessons).toEqual(['cozystack-app-teams.git-source', 'cozystack-app-teams.lab-front-git', 'cozystack-app-teams.lab-db-git', 'cozystack-app-teams.m11-final']);
  expect(M11_MODULE.title.ru).toBe('Модуль 11. GitOps в тенанте');
  expect(M11_LESSONS.map((l) => l.minutes)).toEqual([25, 35, 30, 15]);
  expect(M11_EXPLAINERS).toEqual([]);
});

it('names the Flux objects and fields as Flux v2 does', () => {
  const all = JSON.stringify(M11_LESSONS);
  for (const name of ['source.toolkit.fluxcd.io/v1', 'kustomize.toolkit.fluxcd.io/v1', 'flux install --components=source-controller,kustomize-controller', 'kubeConfig', 'secretRef', 'targetNamespace', 'kustomize.toolkit.fluxcd.io/prune: disabled', 'http://git.lab/team.git']) expect(all, name).toContain(name);
  // Flux reaches the platform with the rights of the tenant level admin: no HelmRelease and no child tenant from Git.
  expect(JSON.stringify(M11_QUIZ)).toContain('super-admin');
});
