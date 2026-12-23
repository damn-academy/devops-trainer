// The level check of «Основы Cozystack» (review round 2026-12-23, МЕТ-12/1):
// an engineer who already runs Kubernetes or a virtualization platform claims
// a level, answers the questions of the module quizzes without feedback, and
// a passed check credits every lesson except those on the concepts of the
// questions they missed (app/status.ts placementDisposition).
//
// The check is made of questions only. Practical placement tasks run on the
// terminal simulator (kind 'task') or on a kubeadm machine (realEvidence of a
// real exam); the in-tab Cozystack platform is not available to the placement
// page yet, so the course's practice is checked by the labs and the exam.

import type { Level, PlacementTask, QuizItem } from '../../../core/types';
import { M1_QUIZ } from './m1';
import { M2_QUIZ } from './m2';
import { M3_QUIZ } from './m3';
import { M4_QUIZ } from './m4';
import { M5_QUIZ } from './m5';
import { M6_QUIZ } from './m6';

const BANK: QuizItem[] = [...M1_QUIZ, ...M2_QUIZ, ...M3_QUIZ, ...M4_QUIZ, ...M5_QUIZ, ...M6_QUIZ];

const task = (level: Level, id: string, key = false): PlacementTask => {
  const item = BANK.find((q) => q.id === id);
  if (!item) throw new Error(`c0 placement: no quiz item ${id}`);
  return { id: `cozy.place.${level}.${id.replace('cozy.q.', '')}`, level, key, concepts: item.concepts ?? [], kind: 'quiz', item };
};

/**
 * Intermediate: knows Kubernetes or virtualization, new to Cozystack; one or
 * two questions per module. Experienced: runs platforms on Kubernetes; the
 * harder questions of the same modules (bug hunts, order of steps).
 */
export const C0_PLACEMENT: PlacementTask[] = [
  task('intermediate', 'cozy.q.m1f-properties'),
  task('intermediate', 'cozy.q.m1f-k8s-why'),
  task('intermediate', 'cozy.q.m2f-symptoms'),
  task('intermediate', 'cozy.q.m3f-allocated', true),
  task('intermediate', 'cozy.q.m3f-use'),
  task('intermediate', 'cozy.q.m4f-conditions', true),
  task('intermediate', 'cozy.q.m5f-drain-vm'),
  task('intermediate', 'cozy.q.m6f-where-store'),
  task('experienced', 'cozy.q.m2f-depends'),
  task('experienced', 'cozy.q.m2f-package-bug'),
  task('experienced', 'cozy.q.m3f-labels'),
  task('experienced', 'cozy.q.m4f-path'),
  task('experienced', 'cozy.q.m4f-bug', true),
  task('experienced', 'cozy.q.m5f-tenant-k8s'),
  task('experienced', 'cozy.q.m6f-failover-order', true),
  task('experienced', 'cozy.q.m6f-maintenance-bug'),
];
