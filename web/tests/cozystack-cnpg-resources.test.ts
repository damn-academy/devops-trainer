import { describe, expect, it } from 'vitest';
import { sameResources } from '../src/engine/cozystack-kw/cnpg';

describe('CNPG pod resources', () => {
  it('compares quantities by value, as the API server canonicalizes them in a Pod', () => {
    expect(sameResources({ requests: { cpu: '500m', memory: '1Gi' }, limits: { cpu: '1', memory: '1Gi' } }, { requests: { cpu: 0.5, memory: '1024Mi' }, limits: { cpu: '1000m', memory: '1Gi' } })).toBe(true);
    expect(sameResources({ requests: { cpu: '500m' } }, { requests: { cpu: '1' } })).toBe(false);
    expect(sameResources({ requests: { cpu: '500m' } }, { requests: { cpu: '500m', memory: '1Gi' } })).toBe(false);
  });
});
