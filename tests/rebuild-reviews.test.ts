/**
 * What each published theme says of its sections for Studio's Make it my own (`rebuildReview`, docs/SVELTE.md): that
 * someone read the section's code and a managed design can reproduce it, or what one would lose. Studio offers only a
 * section reviewed in the code it ships, so a change to a reviewed section fails here until it is read again.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { ComponentDefinition } from '@shared/types';
import type { ThemePack } from '@catalogue/pack';
import { listThemes, registerPacks } from '@catalogue/index';
import { rebuildImplementation } from '@engine/rebuild-review';
import { rebuildApplies, rebuildRefusal } from '@engine/theme-rebuild';
import { rebuildReviewStops, rebuildRows } from '@builder-scripts/packs/rebuild-reviews';
import { PUBLISHED_THEMES } from '@themes/index';
import { asPublished } from '../scripts/outline-check';
import { packOf } from '../shared/release';

vi.mock('sharp', () => import('./helpers/sharp-stand-in'));

/**
 * The themes with every section reviewed, and what each review found, so neither a section nor its verdict changes
 * unseen: a review's hash is of the section, not of the verdict. The other published themes join as each is read
 * (#285); until then Studio offers none of their sections.
 */
const REVIEWED: Record<string, { offered: string[]; refused: string[] }> = {
  cruet: {
    offered: [
      'hero.centered', 'hero.screenshot', 'logos.strip', 'features.grid', 'features.bento', 'content.media', 'features.alternating',
      'tabs.showcase', 'content.steps-media', 'content.events', 'content.steps', 'content.text', 'stats.row', 'pricing.plans',
      'pricing.drinks', 'pricing.special', 'media.carousel', 'media.map', 'media.embed', 'cta.banner', 'contact.details',
      'layout.section', 'layout.split', 'layout.counter', 'visit.strip'
    ],
    refused: [
      'hero.split', 'intro.page', 'content.schedule', 'testimonials.grid', 'team.grid', 'pricing.toggle', 'pricing.compare',
      'pricing.menu', 'services.compare', 'data.table', 'faq.list', 'media.gallery', 'site.search'
    ]
  }
};

type Pack = Pick<ThemePack, 'id' | 'components'>;
const packs = new Map<string, Pack>();
beforeAll(() => {
  for (const theme of PUBLISHED_THEMES) packs.set(theme.id, packOf(theme, process.cwd()).pack);
});

const inState = (pack: Pack, state: string) => rebuildRows(pack).filter((r) => r.state === state).map((r) => r.componentId);
/** The pack with one of its sections changed. */
const changed = (pack: Pack, componentId: string, change: (def: ComponentDefinition) => ComponentDefinition): Pack => ({
  ...pack,
  components: pack.components.map((c) => (c.componentId === componentId ? change(structuredClone(c)) : c))
});

describe('Make it my own', () => {
  it.each(PUBLISHED_THEMES.map((t) => t.id))('%s declares only reviews of the code it ships', (id) => {
    expect(rebuildReviewStops(packs.get(id)!)).toEqual([]);
  });

  it.each(Object.keys(REVIEWED))('%s has every section reviewed, as listed, and every refusal says what would be lost', (id) => {
    const pack = packs.get(id)!;
    expect(inState(pack, 'unreviewed')).toEqual([]);
    expect(inState(pack, 'offered').sort()).toEqual([...REVIEWED[id].offered].sort());
    expect(inState(pack, 'refused').sort()).toEqual([...REVIEWED[id].refused].sort());
    // A sentence that follows the section's name, as the editor shows it: “Menu” groups its dishes…
    for (const c of pack.components.filter((c) => c.rebuildReview?.refused)) expect(c.rebuildReview!.refused, c.componentId).toMatch(/^[a-z].*, which a design of your own can’t.*\.$/);
  });

  it('is what Studio itself answers for a section of the release', () => {
    const previous = listThemes();
    const cruet = asPublished(packs.get('cruet') as ThemePack);
    registerPacks([cruet]);
    try {
      const code = cruet.components.filter(rebuildApplies);
      expect(code.filter((c) => rebuildRefusal(c) === null).map((c) => c.componentId).sort()).toEqual([...REVIEWED.cruet.offered].sort());
      const menu = code.find((c) => c.componentId === 'pricing.menu')!;
      expect(rebuildRefusal(menu)).toBe(`“${menu.name}” ${menu.rebuildReview!.refused}`);
    } finally {
      registerPacks(previous);
    }
  });

  it('ends a review when the section’s code, or what it lets an owner change, does', () => {
    const cruet = packs.get('cruet')!;
    const code = changed(cruet, 'hero.centered', (c) => ({ ...c, source: `${c.source}\n<!-- changed -->` }));
    const contract = changed(cruet, 'layout.counter', (c) => ({ ...c, parts: Object.fromEntries(Object.entries(c.parts ?? {}).slice(1)) }));
    expect(rebuildReviewStops(code)).toEqual([expect.stringMatching(/^cruet's hero\.centered changed since its rebuildReview: read it again/)]);
    expect(rebuildReviewStops(contract)).toEqual([expect.stringMatching(/^cruet's layout\.counter changed since its rebuildReview/)]);
    // A refusal ends as an offer does, and a section Studio never offers can't be declared one it does.
    expect(rebuildReviewStops(changed(cruet, 'pricing.menu', (c) => ({ ...c, source: `${c.source}\n` })))).toEqual([expect.stringMatching(/^cruet's pricing\.menu changed since its rebuildReview/)]);
    const form = changed(cruet, 'contact.form', (c) => ({ ...c, rebuildReview: { implementation: rebuildImplementation(c) } }));
    expect(rebuildReviewStops(form)).toEqual([expect.stringMatching(/^cruet's contact\.form declares a rebuildReview that can't apply: /)]);
    // A name or a description is no part of what was read.
    expect(rebuildReviewStops(changed(cruet, 'hero.centered', (c) => ({ ...c, name: 'Title page' })))).toEqual([]);
    // One taken away leaves the section unreviewed, which the check above names.
    expect(inState(changed(cruet, 'cta.banner', ({ rebuildReview: _, ...c }) => c), 'unreviewed')).toEqual(['cta.banner']);
  });
});
