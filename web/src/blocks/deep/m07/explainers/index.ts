// The living models of module 7 «Доступ, идентичность и admission». Each scene
// uses the module-1 kit (../../explainers/kit); the texts before each model and
// its how-to panel are in ~/projects/damn-academy/deep/module-07/explainer-intros.ru.md.
// The block index of `deep` appends this list to defineModule({ explainers }).
import './m07.css';
import type { ExplainerReg } from '../../../../core/types';
import { register } from '../../explainers/kit';
import { passportScene } from './passport';
import { gridScene } from './grid';
import { sieveScene } from './sieve';
import { psaScene } from './psa';
import { auditScene } from './audit';

export const m07Explainers: ExplainerReg[] = [
  register(passportScene, ['deep.authn', 'deep.x509-client', 'deep.bearer-token', 'deep.oidc', 'deep.authn-config']),
  register(gridScene, ['deep.rbac', 'deep.role', 'deep.role-binding', 'deep.can-i', 'deep.rbac-escalation']),
  register(sieveScene, ['deep.admission', 'deep.vap', 'deep.cel', 'deep.map', 'deep.webhook', 'deep.failure-policy']),
  register(psaScene, ['deep.psa', 'deep.pss-levels']),
  register(auditScene, ['deep.audit', 'deep.audit-policy', 'deep.impersonation']),
];
