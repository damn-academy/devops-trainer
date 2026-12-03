// The presenter layer of module 1, kept beside the lessons rather than in
// them so that the lesson files stay the lead's text: per lesson, per section
// id, the minutes, what the presenter shows, the expected answer and what to
// drop when short of time. The block index puts it onto the sections; the
// lesson page shows it in presenter mode, and the session plan gathers it.
import type { LessonId, PresenterNote } from '../../../core/types';
import { INTRO_PRESENTER } from './intro';
import { NS_PRESENTER } from './ns';
import { PID1_PRESENTER } from './pid1';
import { ROOTFS_PRESENTER } from './rootfs';
import { CGROUPS_PRESENTER } from './cgroups';
import { NET_PRESENTER } from './net';
import { BOUNDARIES_PRESENTER } from './boundaries';
import { RUNTIME_PRESENTER } from './runtime';
import { HARDENING_PRESENTER } from './hardening';
import { BY_HAND_PRESENTER } from './by-hand';

export const PRESENTER: Record<LessonId, Record<string, PresenterNote>> = {
  'deep.intro': INTRO_PRESENTER,
  'deep.ns': NS_PRESENTER,
  'deep.pid1': PID1_PRESENTER,
  'deep.rootfs': ROOTFS_PRESENTER,
  'deep.cgroups': CGROUPS_PRESENTER,
  'deep.net': NET_PRESENTER,
  'deep.boundaries': BOUNDARIES_PRESENTER,
  'deep.runtime': RUNTIME_PRESENTER,
  'deep.hardening': HARDENING_PRESENTER,
  'deep.by-hand': BY_HAND_PRESENTER,
};
