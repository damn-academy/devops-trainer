// Structural diagrams of module 9. Listed by hand: the shared glob in
// ../../diagrams/index.ts reads only its own folder.
import { diagramExplainer } from '../../diagrams/engine/render';
import { spec as node } from './node';

export const M09_DIAGRAM_SPECS = [node];
export const M09_DIAGRAMS = M09_DIAGRAM_SPECS.map((s) => diagramExplainer(s));
