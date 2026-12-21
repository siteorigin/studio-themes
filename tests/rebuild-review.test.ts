/**
 * What each theme says of its sections for Studio's Make it my own (`rebuildReview`, siteorigin/studio#6330), held to
 * the code beside it by the pinned Studio's own reading: a section changed since someone read it, or one no design can
 * be, says something that is not so. To see where a built theme stands, and the review to declare for a section once it
 * has been read:
 *
 *   npm run build:fast -- --only octavo
 *   npm run check:rebuild -- dist/packs/octavo [componentId …]
 */
import { describe, expect, it, vi } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ComponentDefinition } from '@shared/types';
import { PACK_MANIFEST, type PackManifest } from '@catalogue/pack';
import { rebuildRows } from '@builder-scripts/packs/rebuild-reviews';
import { rebuildImplementation } from '@engine/rebuild-review';
import { rebuildExclusion } from '@engine/theme-rebuild';
import { THEMES } from '@themes/index';
import { OCTAVO_PACK } from '@themes/octavo';
import { packOf } from '../shared/release';
import { rebuildReviewsUnheld } from '../shared/rebuild-review';
import { loadedRelease } from './helpers/release';

// Releases encode their sample pictures with sharp; the stand-in makes the same files without the native library.
vi.mock('sharp', () => import('./helpers/sharp-stand-in'));

const released = (theme: (typeof THEMES)[number]) => packOf(theme, process.cwd()).pack;

describe('Make it my own reviews', () => {
  it.each(THEMES.map((t) => [t.id, t] as const))('hold for every section %s has read', (_id, theme) => {
    expect(rebuildReviewsUnheld(released(theme))).toEqual([]);
  });

  it('say of every Octavo section it could be offered for whether a design can be it', () => {
    const states = rebuildRows(released(OCTAVO_PACK)).reduce<Record<string, string[]>>((by, row) => {
      (by[row.state] ??= []).push(row.componentId);
      return by;
    }, {});
    expect(states.unreviewed).toBeUndefined();
    expect(states.offered).toContain('hero.centered');
    expect(states.refused).toContain('book.excerpt');
  });

  it('hold as well in the release’s own pack.json, which is what is signed, as in the theme the app loads from it', async () => {
    const root = mkdtempSync(join(tmpdir(), 'so-rebuild-review-'));
    try {
      const loaded = await loadedRelease(OCTAVO_PACK, root);
      const manifest = JSON.parse(readFileSync(join(root, 'octavo', PACK_MANIFEST), 'utf8')) as PackManifest;
      expect(rebuildReviewsUnheld(manifest)).toEqual([]);
      expect(rebuildRows(loaded)).toEqual(rebuildRows(manifest));
      const hashes = (components: readonly ComponentDefinition[]) => Object.fromEntries(components.map((c) => [c.componentId, rebuildImplementation(c)]));
      expect(hashes(manifest.components)).toEqual(hashes(loaded.components));
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('stop holding once the section changes, or for one that no design can be', () => {
    const pack = released(OCTAVO_PACK);
    const unheld = (id: string, edit: (def: ComponentDefinition) => Partial<ComponentDefinition>) =>
      rebuildReviewsUnheld({ id: 'octavo', components: pack.components.filter((c) => c.componentId === id).map((c) => ({ ...c, ...edit(c) })) });
    expect(unheld('hero.centered', () => ({}))).toEqual([]);
    // Its words for a person are no part of what was read; its code and its contract are.
    expect(unheld('hero.centered', () => ({ name: 'Opening', description: 'Another line.' }))).toEqual([]);
    const outgrown = [expect.stringMatching(/^octavo's hero\.centered changed since its rebuildReview: .* declare [0-9a-f]{64}\.$/)];
    expect(unheld('hero.centered', (c) => ({ source: `${c.source}<!-- changed -->` }))).toEqual(outgrown);
    expect(unheld('hero.centered', (c) => ({ properties: { ...c.properties, added: { type: 'boolean', label: 'Added', default: false } } }))).toEqual(outgrown);
    expect(unheld('hero.centered', (c) => ({ rebuildReview: { ...c.rebuildReview!, refused: '' } }))).toEqual([expect.stringContaining('must be one line')]);
    // A live list is excluded for what it is, whatever its review says.
    const posts = pack.components.find((c) => c.componentId === 'blog.posts')!;
    expect(rebuildExclusion(posts)).toBeTruthy();
    expect(unheld('blog.posts', (c) => ({ rebuildReview: { implementation: rebuildImplementation(c) } }))).toEqual([
      expect.stringContaining("octavo's blog.posts declares a rebuildReview that can't apply")
    ]);
  });
});
