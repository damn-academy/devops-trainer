// Course `deep`. This file only registers the structural diagrams so they open
// at #/explainer/deep.d.*; the lessons branch replaces it with the full module
// and keeps `...diagrams` in its explainers.
import { defineModule } from '../../core/define';
import { diagrams } from './diagrams';

export default defineModule({ explainers: diagrams });
