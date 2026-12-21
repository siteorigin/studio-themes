/**
 * Make it my own's reviews (docs/CREATION.md, "Prove each component"): a section says in its manifest whether a design
 * of the owner's own can reproduce it, for the code it had when someone read it. Studio stops offering a section whose
 * code has moved on, and won't package a release with one, so a review left behind is found here.
 */
import { describe, expect, it } from 'vitest';
import type { ComponentDefinition } from '@shared/types';
import { rebuildReviewStops, rebuildRows } from '@builder-scripts/packs/rebuild-reviews';
import { packOf } from '../shared/release';
import { THEMES } from '../themes/index';

const root = process.cwd();
/** The themes whose every section has been read: a new section is read before it joins them. */
const REVIEWED = ['mullion'];

const packs = THEMES.map((t) => packOf(t, root).pack);

describe('the reviews for Make it my own', () => {
  it.each(packs.map((p) => [p.id, p] as const))('hold for the code %s has now', (_id, pack) => {
    expect(rebuildReviewStops(pack)).toEqual([]);
  });

  it.each(REVIEWED)('cover every section of %s that Studio can offer', (id) => {
    const rows = rebuildRows(packs.find((p) => p.id === id)!);
    expect(rows.filter((r) => r.state === 'unreviewed').map((r) => r.componentId)).toEqual([]);
    // A section Studio never offers says nothing.
    expect(rows.filter((r) => r.state === 'excluded' && r.declared).map((r) => r.componentId)).toEqual([]);
    expect(rows.some((r) => r.state === 'offered')).toBe(true);
    // A refusal is read after the section's name, as one sentence.
    for (const r of rows.filter((r) => r.state === 'refused')) expect(r.reason, r.componentId).toMatch(/^“[^”]+” [a-z][^\n]*\.$/);
  });

  it('names a section whose code or contract changed after it was read', () => {
    const pack = packs.find((p) => p.id === 'mullion')!;
    const change = (id: string, to: (def: ComponentDefinition) => ComponentDefinition) => ({ ...pack, components: pack.components.map((c) => (c.componentId === id ? to(c) : c)) });
    const source = change('cta.banner', (c) => ({ ...c, source: `${c.source}\n<!-- changed -->` }));
    expect(rebuildReviewStops(source)).toEqual([expect.stringContaining("mullion's cta.banner changed since its rebuildReview")]);
    const contract = change('content.text', (c) => ({ ...c, properties: { ...c.properties, added: { type: 'string', label: 'Added', default: '' } } }));
    expect(rebuildReviewStops(contract)).toEqual([expect.stringContaining("mullion's content.text changed since its rebuildReview")]);
  });
});
