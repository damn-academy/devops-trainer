// The 3D stage of the fold player: WebGL2 with a Canvas2D fallback.
export { Stage, type StageOptions } from './stage';
export { buildScene, buildCreaseView, stepEdges, triangleCount, type SceneBuffers, type Paint } from './scene';
export { paperRgb, type RGB } from './colors';
