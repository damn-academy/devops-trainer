// The lab's own kernels: the lock is consistent with the image lock, the
// store tag follows the recipe, and the config check lets through only the
// recipe's fragment (scripts/lab-kernel/kernels.mjs).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain ES module of the build scripts, no declarations
import { configDiff, loadKernelsLock, parseConfig, recipeTag } from '../scripts/lab-kernel/kernels.mjs';

const imageLock = JSON.parse(readFileSync(new URL('../scripts/lab-image.lock.json', import.meta.url), 'utf8'));

describe('lab kernels', () => {
  const lock = loadKernelsLock();

  it('every recipe rebuilds the linux-virt that the image lock pins', () => {
    for (const [id, k] of Object.entries<{ recipe: { base: { name: string; version: string } }; tag: string | null }>(lock.kernels)) {
      const stock = imageLock.packages.find((p: { name: string }) => p.name === k.recipe.base.name);
      expect(`${id} ${stock?.version}`).toBe(`${id} ${k.recipe.base.version}`);
      if (k.tag) expect(k.tag).toBe(recipeTag(id, k.recipe));
    }
  });

  it('a changed recipe is a new store tag', () => {
    const r = lock.kernels['cfs-bandwidth'].recipe;
    expect(recipeTag('cfs-bandwidth', r)).toBe(recipeTag('cfs-bandwidth', structuredClone(r)));
    expect(recipeTag('cfs-bandwidth', { ...r, fragment: [...r.fragment, 'CONFIG_X=y'] })).not.toBe(recipeTag('cfs-bandwidth', r));
    // What the check lets olddefconfig add is not a build input.
    expect(recipeTag('cfs-bandwidth', { ...r, derived: ['CONFIG_Y'] })).toBe(recipeTag('cfs-bandwidth', r));
  });

  it('reads set and unset options of a kernel config', () => {
    const a = parseConfig('CONFIG_A=y\n# CONFIG_B is not set\nCONFIG_C="x"\n');
    const b = parseConfig('CONFIG_A=y\nCONFIG_B=y\nCONFIG_C="y"\nCONFIG_D=m\n');
    expect(configDiff(a, b)).toEqual([
      { key: 'CONFIG_B', stock: 'n', built: 'y' },
      { key: 'CONFIG_C', stock: '"x"', built: '"y"' },
      { key: 'CONFIG_D', stock: 'n', built: 'm' },
    ]);
  });
});
