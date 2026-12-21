/**
 * Make it my own's reviews (docs/CREATION.md, "Prove each component"): a section says in its manifest whether a design
 * of the owner's own can reproduce it, for the code it had when someone read it. Studio stops offering a section whose
 * code has moved on, and won't package a release with one, so a review left behind is found here.
 */
import { describe, expect, it } from 'vitest';
import type { ComponentDefinition } from '@shared/types';
import { rebuildExclusion } from '@engine/theme-rebuild';
import { rebuildReviewStops, rebuildRows } from '@builder-scripts/packs/rebuild-reviews';
import { packOf } from '../shared/release';
import { THEMES } from '../themes/index';

const root = process.cwd();
/**
 * The themes whose every section has been read, with the sections each offers: every other one Studio can offer is
 * refused, with its reason. A new section is read before it joins them.
 */
const OFFERED: Record<string, string[]> = {
  mullion: [
    'hero.centered', 'hero.screenshot', 'logos.strip', 'features.grid', 'features.bento', 'content.media', 'features.alternating',
    'tabs.showcase', 'content.steps', 'content.text', 'stats.row', 'team.grid', 'data.table', 'media.carousel', 'media.map',
    'media.embed', 'cta.banner', 'contact.details', 'layout.section', 'layout.split', 'media.room'
  ]
};

const packs = THEMES.map((t) => packOf(t, root).pack);

describe('the reviews for Make it my own', () => {
  it.each(packs.map((p) => [p.id, p] as const))('hold for the code %s has now', (_id, pack) => {
    expect(rebuildReviewStops(pack)).toEqual([]);
  });

  it.each(Object.entries(OFFERED))('say of every section of %s whether it is offered', (id, offered) => {
    const pack = packs.find((p) => p.id === id)!;
    const said = new Map(rebuildRows(pack).map((r) => [r.componentId, r]));
    expect([...said.keys()]).toEqual(pack.components.map((c) => c.componentId));
    for (const def of pack.components) {
      const row = said.get(def.componentId)!;
      const review = def.rebuildReview;
      // A section Studio never offers says nothing.
      if (rebuildExclusion(def)) expect([row.state, review], def.componentId).toEqual(['excluded', undefined]);
      else if (offered.includes(def.componentId)) expect([row.state, review?.refused], def.componentId).toEqual(['offered', undefined]);
      else {
        // A refusal is read after the section's name, as one sentence.
        expect(review?.refused, def.componentId).toMatch(/^[a-z][^.!?\n]*\.$/);
        expect([row.state, row.reason], def.componentId).toEqual(['refused', `“${def.name}” ${review!.refused}`]);
      }
    }
  });

  it('names a section that changed after it was read, and one that can never be offered', () => {
    const pack = packs.find((p) => p.id === 'mullion')!;
    const change = (id: string, to: (def: ComponentDefinition) => ComponentDefinition) => ({ ...pack, components: pack.components.map((c) => (c.componentId === id ? to(c) : c)) });
    const source = change('cta.banner', (c) => ({ ...c, source: `${c.source}\n<!-- changed -->` }));
    expect(rebuildReviewStops(source)).toEqual([expect.stringContaining("mullion's cta.banner changed since its rebuildReview")]);
    const header = pack.components.find((c) => c.componentId === 'shell.header')!;
    const excluded = change('shell.header', (c) => ({ ...c, rebuildReview: { implementation: rebuildRows({ components: [header] })[0].implementation } }));
    expect(rebuildReviewStops(excluded)).toEqual([expect.stringContaining("mullion's shell.header declares a rebuildReview that can't apply")]);
    const contract = change('content.text', (c) => ({ ...c, properties: { ...c.properties, added: { type: 'string', label: 'Added', default: '' } } }));
    expect(rebuildReviewStops(contract)).toEqual([expect.stringContaining("mullion's content.text changed since its rebuildReview")]);
  });
});
