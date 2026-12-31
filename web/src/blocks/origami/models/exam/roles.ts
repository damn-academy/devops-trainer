// Roles of the exam models in the exams. A state number k means the model as it
// lies after its first k steps (k = 0 is the flat sheet); the preliminary-base
// models count the five steps of shared-preliminary.ts and the three steps of
// each petalSteps().
//
// predict3   the learner sees state k and predicts, one by one, the results of
//            steps k+1, k+2 and k+3 (the exam shows the candidate renders and the
//            steps' mistakes as distractors).
// technique  the learner performs the named operation op on a model they have not
//            seen: the exam starts from state start and accepts the state goal.
// task       virtual folding: the learner folds from state start to state goal in
//            the fold widget; any sequence that reaches the goal's silhouette counts.

export type ExamRole = {
  predict3?: number;
  technique?: { op: string; start: number; goal: number }[];
  task?: { start: number; goal: number }[];
};

export const EXAM_ROLES: Record<string, ExamRole> = {
  'origami.model.exam-penguin': { predict3: 1 },
  'origami.model.exam-sailfish': { predict3: 1 },
  'origami.model.exam-heron': { predict3: 1, technique: [{ op: 'insideReverse', start: 3, goal: 4 }] },
  'origami.model.exam-crested-tit': { technique: [{ op: 'petal', start: 7, goal: 8 }] },
  'origami.model.exam-hare': {
    technique: [
      { op: 'petal', start: 7, goal: 8 },
      { op: 'insideReverse', start: 13, goal: 14 },
    ],
  },
  'origami.model.exam-house-card': { predict3: 1, task: [{ start: 1, goal: 2 }, { start: 2, goal: 4 }] },
  'origami.model.exam-sailboat': { predict3: 0, task: [{ start: 0, goal: 1 }, { start: 1, goal: 3 }] },
  'origami.model.exam-fir-tree': { task: [{ start: 0, goal: 1 }, { start: 1, goal: 3 }] },
  'origami.model.exam-arrowhead': { technique: [{ op: 'rabbitEar', start: 1, goal: 2 }] },
  'origami.model.exam-lantern': {
    technique: [
      { op: 'insideReverse', start: 2, goal: 3 },
      { op: 'insideReverse', start: 3, goal: 4 },
    ],
  },
  'origami.model.exam-diamond-sink': { technique: [{ op: 'sink', start: 5, goal: 6 }] },
  'origami.model.exam-card-tray': { predict3: 2, task: [{ start: 1, goal: 3 }, { start: 3, goal: 5 }] },
  'origami.model.exam-snapper': { predict3: 1 },
  'origami.model.exam-twist-tile': { technique: [{ op: 'collapse', start: 4, goal: 5 }] },
  'origami.model.exam-frame-tile': { predict3: 2, task: [{ start: 3, goal: 5 }] },
};
