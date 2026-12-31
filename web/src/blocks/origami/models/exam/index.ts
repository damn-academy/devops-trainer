// The fifteen exam models of package P14. They are hidden from the catalogue
// (catalog.hidden) and reached only through the exams; roles.ts says which states
// of each model the exam tasks use.

import type { ModelDef } from '../../../../engine/fold/types';
import { examPenguin } from './exam-penguin';
import { examSailfish } from './exam-sailfish';
import { examHeron } from './exam-heron';
import { examCrestedTit } from './exam-crested-tit';
import { examHare } from './exam-hare';
import { examHouseCard } from './exam-house-card';
import { examSailboat } from './exam-sailboat';
import { examFirTree } from './exam-fir-tree';
import { examArrowhead } from './exam-arrowhead';
import { examLantern } from './exam-lantern';
import { examDiamondSink } from './exam-diamond-sink';
import { examCardTray } from './exam-card-tray';
import { examSnapper } from './exam-snapper';
import { examTwistTile } from './exam-twist-tile';
import { examFrameTile } from './exam-frame-tile';

export const EXAM_MODELS: ModelDef[] = [
  examPenguin, examSailfish, examHeron, examCrestedTit, examHare,
  examHouseCard, examSailboat, examFirTree, examArrowhead, examLantern,
  examDiamondSink, examCardTray, examSnapper, examTwistTile, examFrameTile,
];

export {
  examPenguin, examSailfish, examHeron, examCrestedTit, examHare,
  examHouseCard, examSailboat, examFirTree, examArrowhead, examLantern,
  examDiamondSink, examCardTray, examSnapper, examTwistTile, examFrameTile,
};
