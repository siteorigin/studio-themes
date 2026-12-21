/**
 * What each theme says of its sections for Studio's Make it my own (`rebuildReview`, docs/SVELTE.md "Say what Make it my
 * own can do"), held to the code beside it by the pinned Studio's own reading. A review names the code someone read by
 * its hash, so an edit to a reviewed section ends it: the app stops offering the section, or stops saying why it can't,
 * without a word to anyone. Here that fails until the section is read again. tests/ship-readiness.test.ts and
 * `npm run sopack` hold the published themes to the same.
 *
 * To see where a built theme stands, and the review to declare for a section once it has been read:
 *
 *   npm run build:fast -- --only octavo
 *   npm run check:rebuild -- dist/packs/octavo [componentId …]
 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ComponentDefinition } from '@shared/types';
import { PACK_MANIFEST, type PackManifest, type ThemePack } from '@catalogue/pack';
import { listThemes, registerPacks } from '@catalogue/index';
import { rebuildRows } from '@builder-scripts/packs/rebuild-reviews';
import { rebuildImplementation } from '@engine/rebuild-review';
import { rebuildApplies, rebuildExclusion, rebuildRefusal } from '@engine/theme-rebuild';
import { THEMES } from '@themes/index';
import { OCTAVO_PACK } from '@themes/octavo';
import { asPublished } from '../scripts/outline-check';
import { packOf } from '../shared/release';
import { rebuildReviewsUnheld } from '../shared/rebuild-review';
import { loadedRelease } from './helpers/release';

// Releases encode their sample pictures with sharp; the stand-in makes the same files without the native library.
vi.mock('sharp', () => import('./helpers/sharp-stand-in'));

/**
 * The themes whose every section has been read, and what was decided for each. A section added to one of them needs a
 * verdict too, and a decision changes here as well as in the manifest: a review's hash is of the section, not of the
 * verdict. The other themes join as each is read (#285); until then Studio offers none of their sections.
 */
const VERDICTS: Record<string, { offered: string[]; refused: string[] }> = {
  foundation: {
    offered: [
      'hero.centered', 'hero.split', 'hero.screenshot', 'features.grid', 'features.bento', 'content.media',
      'features.alternating', 'tabs.showcase', 'content.steps', 'content.roles', 'content.text',
      'content.summary', 'stats.row', 'testimonials.grid', 'team.grid', 'pricing.plans', 'pricing.toggle',
      'data.table', 'media.carousel', 'media.map', 'media.embed', 'cta.banner', 'layout.section', 'layout.split'
    ],
    refused: [
      'intro.page', 'logos.strip', 'content.steps-media', 'content.schedule', 'content.events', 'pricing.compare',
      'pricing.menu', 'faq.list', 'media.gallery', 'media.compare', 'media.guide', 'contact.details',
      'contact.visit', 'site.search'
    ]
  },
  octavo: {
    offered: [
      'hero.centered', 'hero.screenshot', 'features.grid', 'tabs.showcase', 'stats.row', 'pricing.plans',
      'data.table', 'media.gallery', 'media.carousel', 'media.map', 'media.embed', 'cta.banner', 'layout.section',
      'layout.split', 'issue.contents'
    ],
    refused: [
      'hero.split', 'intro.page', 'logos.strip', 'features.bento', 'content.media', 'features.alternating',
      'content.steps-media', 'content.schedule', 'content.steps', 'content.text', 'testimonials.grid', 'team.grid',
      'pricing.toggle', 'pricing.compare', 'pricing.menu', 'faq.list', 'media.compare', 'contact.details',
      'site.search', 'nav.topics', 'book.feature', 'book.shelf', 'book.excerpt'
    ]
  },
  cruet: {
    offered: [
      'hero.centered', 'hero.screenshot', 'logos.strip', 'features.grid', 'features.bento', 'content.media',
      'features.alternating', 'tabs.showcase', 'content.steps-media', 'content.events', 'content.steps',
      'content.text', 'stats.row', 'pricing.plans', 'pricing.drinks', 'pricing.special', 'media.carousel',
      'media.map', 'media.embed', 'cta.banner', 'contact.details', 'layout.section', 'layout.split', 'layout.counter',
      'visit.strip'
    ],
    refused: [
      'hero.split', 'intro.page', 'content.schedule', 'testimonials.grid', 'team.grid', 'pricing.toggle',
      'pricing.compare', 'pricing.menu', 'services.compare', 'data.table', 'faq.list', 'media.gallery', 'site.search'
    ]
  },
  barrow: {
    offered: [
      'content.text'
    ],
    refused: [
      'hero.centered', 'hero.split', 'hero.screenshot', 'intro.page', 'logos.strip', 'features.grid',
      'features.bento', 'content.media', 'features.alternating', 'tabs.showcase', 'content.steps-media',
      'content.schedule', 'content.steps', 'content.ratio', 'content.guide', 'stats.row', 'testimonials.grid',
      'team.grid', 'pricing.plans', 'pricing.toggle', 'pricing.compare', 'pricing.menu', 'data.table', 'faq.list',
      'media.gallery', 'media.carousel', 'media.map', 'media.embed', 'cta.banner', 'contact.details', 'site.search',
      'layout.section', 'layout.split'
    ]
  },
  stator: {
    offered: [
      'hero.centered', 'hero.split', 'hero.screenshot', 'hero.device', 'features.grid', 'features.bento',
      'content.media', 'features.alternating', 'tabs.showcase', 'content.steps', 'content.text', 'stats.row',
      'testimonials.grid', 'pricing.plans', 'media.carousel', 'media.map', 'media.embed', 'cta.banner',
      'layout.section', 'layout.split'
    ],
    refused: [
      'hero.install', 'intro.page', 'logos.strip', 'features.integrations', 'demo.example', 'demo.revision',
      'content.steps-media', 'content.schedule', 'docs.reference', 'docs.shortcuts', 'team.grid', 'pricing.toggle',
      'pricing.compare', 'pricing.menu', 'data.table', 'faq.list', 'content.changelog', 'media.gallery',
      'contact.details', 'site.search'
    ]
  },
  mullion: {
    offered: [
      'hero.centered', 'hero.screenshot', 'logos.strip', 'features.grid', 'features.bento', 'content.media',
      'features.alternating', 'tabs.showcase', 'content.steps', 'content.text', 'stats.row', 'team.grid',
      'data.table', 'media.carousel', 'media.map', 'media.embed', 'cta.banner', 'contact.details', 'layout.section',
      'layout.split', 'media.room'
    ],
    refused: [
      'hero.split', 'hero.strip', 'intro.page', 'content.steps-media', 'content.schedule', 'content.checklist',
      'testimonials.grid', 'pricing.plans', 'pricing.toggle', 'pricing.compare', 'pricing.menu', 'pricing.editions',
      'faq.list', 'media.gallery', 'media.proofs', 'media.detail', 'media.mount', 'site.search', 'media.wall',
      'media.finishes', 'media.work', 'media.sequel'
    ]
  },
  purlin: {
    offered: [
      'hero.centered', 'hero.screenshot', 'features.grid', 'features.bento', 'content.media',
      'features.alternating', 'content.steps', 'content.text', 'content.scope', 'stats.row', 'testimonials.grid',
      'pricing.plans', 'media.gallery', 'media.carousel', 'media.map', 'media.embed', 'cta.banner',
      'contact.callout', 'layout.section', 'layout.split', 'layout.job-sheet'
    ],
    refused: [
      'hero.split', 'intro.page', 'logos.strip', 'content.routes', 'tabs.showcase', 'content.steps-media',
      'content.schedule', 'content.checklist', 'team.grid', 'pricing.toggle', 'pricing.compare', 'pricing.menu',
      'pricing.estimate', 'data.table', 'faq.list', 'media.jobs', 'media.annotated', 'media.before-after',
      'contact.details', 'contact.areas', 'site.search'
    ]
  },
  rondo: {
    offered: [
      'content.media', 'tabs.showcase', 'content.text', 'data.table', 'portfolio.brief', 'media.map', 'media.embed',
      'cta.banner'
    ],
    refused: [
      'hero.centered', 'hero.split', 'hero.screenshot', 'hero.marks', 'hero.cutout', 'hero.fold', 'hero.turn',
      'intro.page', 'logos.strip', 'features.grid', 'features.bento', 'features.alternating', 'content.steps-media',
      'content.schedule', 'content.checklist', 'content.steps', 'stats.row', 'testimonials.grid', 'team.grid',
      'team.focus', 'pricing.plans', 'pricing.tiers', 'pricing.toggle', 'pricing.compare', 'pricing.menu', 'faq.list',
      'portfolio.index', 'portfolio.palette', 'media.gallery', 'media.sequence', 'media.frames', 'media.variants',
      'media.compare', 'media.carousel', 'contact.details', 'site.search', 'layout.section', 'layout.split'
    ]
  },
  // Its drawings take their colours from the theme, which a design's pictures and one-colour icons can't: those are refused.
  pavilion: {
    offered: [
      'hero.centered', 'hero.screenshot', 'features.grid', 'content.media',
      'features.alternating', 'tabs.showcase', 'content.text', 'stats.row',
      'media.gallery', 'media.carousel', 'media.map', 'media.embed', 'contact.details', 'info.panel'
    ],
    refused: [
      'hero.split', 'hero.bands', 'hero.activities', 'hero.footprints', 'hero.shelves', 'hero.clock',
      'hero.mobile', 'hero.handover', 'hero.marked', 'hero.notice', 'hero.slide', 'hero.credential', 'hero.stage', 'hero.passes',
      'hero.circle', 'intro.page', 'logos.strip', 'features.bento', 'content.steps-media', 'content.schedule',
      'content.steps', 'content.checklist', 'content.story', 'content.wall', 'content.worked', 'testimonials.grid', 'team.grid',
      'pricing.plans', 'pricing.toggle', 'pricing.compare', 'pricing.menu', 'data.table', 'faq.list', 'cta.banner',
      'contact.arrival', 'contact.hours', 'site.search', 'layout.section', 'layout.split', 'routes.audience', 'routes.doors', 'routes.growing'
    ]
  },
  waypost: {
    offered: [
      'facts.band', 'hero.centered', 'hero.split', 'hero.screenshot', 'logos.strip', 'stay.welcome',
      'features.bento', 'content.media', 'place.access', 'content.text', 'stats.row', 'testimonials.grid', 'pricing.plans',
      'media.carousel', 'media.map', 'media.embed', 'cta.banner', 'contact.details', 'layout.section',
      'layout.split'
    ],
    refused: [
      'hero.panorama', 'hero.plans', 'hero.town', 'hero.ground', 'hero.inset', 'intro.page', 'notice.status',
      'features.grid', 'listing.cards', 'listing.compare', 'listing.room', 'listing.house', 'listing.unit',
      'stay.cutaway', 'stay.beds', 'stay.shelf', 'features.alternating', 'tabs.showcase', 'content.steps-media',
      'content.schedule', 'content.steps', 'trip.itinerary', 'trip.route', 'trip.departures', 'trip.checklist',
      'area.guide', 'place.arrival', 'team.grid', 'pricing.toggle', 'pricing.compare', 'pricing.menu',
      'pricing.seasons', 'data.table', 'faq.list', 'media.gallery', 'floorplan.sheet', 'booking.panel',
      'site.search'
    ]
  },
  solway: {
    offered: [
      'hero.centered', 'hero.sentence', 'hero.screenshot', 'features.bento', 'content.media', 'features.alternating',
      'tabs.showcase', 'content.steps', 'content.pause', 'content.letter', 'content.text', 'stats.row',
      'testimonials.grid', 'pricing.plans', 'media.carousel', 'media.map', 'media.embed', 'contact.booking',
      'layout.section', 'layout.split'
    ],
    refused: [
      'hero.split', 'hero.looks', 'hero.hand', 'hero.hands', 'hero.between', 'hero.quiet', 'hero.movement',
      'hero.watching', 'hero.harder', 'intro.page', 'logos.strip', 'features.grid', 'features.places', 'features.locks',
      'content.steps-media', 'content.schedule', 'content.checklist', 'content.visit', 'content.signal',
      'content.growing', 'content.rest', 'content.progress', 'team.grid', 'pricing.toggle', 'pricing.pass',
      'pricing.visits', 'pricing.compare', 'pricing.menu', 'pricing.walk', 'data.table', 'faq.list', 'media.gallery',
      'cta.banner', 'contact.details', 'contact.locations', 'site.search'
    ]
  }
};
const READ = Object.keys(VERDICTS);

type Pack = Pick<ThemePack, 'id' | 'components'>;
const packs = new Map<string, ThemePack>();
beforeAll(() => {
  for (const theme of THEMES) packs.set(theme.id, packOf(theme, process.cwd()).pack);
});

const inState = (pack: Pack, state: string) => rebuildRows(pack).filter((r) => r.state === state).map((r) => r.componentId).sort();
/** The theme `id` as released, with its section `componentId` changed. */
const changed = (id: string, componentId: string, change: (def: ComponentDefinition) => Partial<ComponentDefinition>): Pack => {
  const { components } = packs.get(id)!;
  expect(components.map((c) => c.componentId)).toContain(componentId);
  return { id, components: components.map((c) => (c.componentId === componentId ? { ...c, ...change(structuredClone(c)) } : c)) };
};

describe('Make it my own reviews', () => {
  it.each(THEMES.map((t) => t.id))('hold for every section %s has read', (id) => {
    expect(rebuildReviewsUnheld(packs.get(id)!)).toEqual([]);
  });

  it.each(READ)('say of every section of %s whether a design can be it, as decided', (id) => {
    const pack = packs.get(id)!;
    const rows = rebuildRows(pack);
    expect(rows.map((r) => r.componentId)).toEqual(pack.components.map((c) => c.componentId));
    expect(inState(pack, 'unreviewed')).toEqual([]);
    expect({ offered: inState(pack, 'offered'), refused: inState(pack, 'refused') }).toEqual({
      offered: [...VERDICTS[id].offered].sort(),
      refused: [...VERDICTS[id].refused].sort()
    });
    // A section Studio never offers says nothing.
    for (const def of pack.components) if (rebuildExclusion(def)) expect(def.rebuildReview, def.componentId).toBeUndefined();
    expect(rows.filter((r) => r.state === 'excluded' && r.declared)).toEqual([]);
  });

  it.each(READ)('say why %s refuses a section in one sentence that follows its name, and is its own', (id) => {
    const reasons: string[] = [];
    for (const row of rebuildRows(packs.get(id)!).filter((r) => r.state === 'refused')) {
      // “Menu” groups its dishes…: lower case, one line, ended.
      expect(row.refused, row.componentId).toMatch(/^\p{Ll}[^.!?\n]*\.$/u);
      expect(row.refused, row.componentId).toContain('a design of your own can');
      expect(row.reason, row.componentId).toBe(`“${row.name}” ${row.refused}`);
      if (id === 'cruet') expect(row.refused, row.componentId).toContain(', which a design of your own can’t');
      reasons.push(row.refused!);
    }
    expect(reasons.length).toBeGreaterThan(0);
    expect(new Set(reasons).size).toBe(reasons.length);
  });

  it.each(READ)('ship with %s as declared, for the code it ships', (id) => {
    const shipped = new Map(packs.get(id)!.components.map((c) => [c.componentId, c]));
    for (const c of THEMES.find((t) => t.id === id)!.components.filter((c) => c.rebuildReview)) {
      const ships = shipped.get(c.componentId)!;
      expect(ships.rebuildReview, c.componentId).toEqual(c.rebuildReview);
      expect(rebuildImplementation(ships), c.componentId).toBe(c.rebuildReview!.implementation);
    }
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

  it('are what Studio itself answers for a section of a published release', () => {
    const previous = listThemes();
    const cruet = asPublished(packs.get('cruet')!);
    registerPacks([cruet]);
    try {
      const code = cruet.components.filter(rebuildApplies);
      expect(code.filter((c) => rebuildRefusal(c) === null).map((c) => c.componentId).sort()).toEqual([...VERDICTS.cruet.offered].sort());
      const menu = code.find((c) => c.componentId === 'pricing.menu')!;
      expect(rebuildRefusal(menu)).toBe(`“${menu.name}” ${menu.rebuildReview!.refused}`);
    } finally {
      registerPacks(previous);
    }
  });

  // Its code, and every part of its contract: an offer and a refusal end alike.
  it.each<[string, string, string, (def: ComponentDefinition) => Partial<ComponentDefinition>]>([
    ['octavo', 'hero.centered', 'other code', (c) => ({ source: `${c.source}<!-- changed -->` })],
    ['octavo', 'hero.centered', 'another property', (c) => ({ properties: { ...c.properties, added: { type: 'boolean', label: 'Added', default: false } } })],
    ['cruet', 'hero.centered', 'other code', (c) => ({ source: `${c.source}\n<!-- changed -->` })],
    ['cruet', 'layout.counter', 'a part fewer', (c) => ({ parts: Object.fromEntries(Object.entries(c.parts ?? {}).slice(1)) })],
    ['cruet', 'pricing.menu', 'a line more, though it is refused', (c) => ({ source: `${c.source}\n` })],
    ['stator', 'hero.split', 'a space more in its markup', (c) => ({ source: c.source!.replace('</section>', '</section> ') })],
    ['stator', 'hero.split', 'another default', (c) => ({ properties: { ...c.properties, heading: { ...c.properties.heading, default: 'Another heading' } as ComponentDefinition['properties'][string] } })],
    ['stator', 'hero.split', 'no outline', () => ({ outline: undefined })],
    ['stator', 'hero.install', 'a space more, though it is refused', (c) => ({ source: `${c.source} ` })],
    ['mullion', 'cta.banner', 'other code', (c) => ({ source: `${c.source}\n<!-- changed -->` })],
    ['mullion', 'content.text', 'another property', (c) => ({ properties: { ...c.properties, added: { type: 'string', label: 'Added', default: '' } } })]
  ])('stop holding once %s %s has %s', (id, componentId, _what, change) => {
    const pack = changed(id, componentId, change);
    const now = rebuildRows(pack).find((r) => r.componentId === componentId)!;
    expect(now.state).toBe('stale');
    expect(rebuildReviewsUnheld(pack)).toEqual([`${id}'s ${componentId} changed since its rebuildReview: read it again, then declare ${now.implementation}.`]);
    expect(now.implementation).toMatch(/^[0-9a-f]{64}$/);
  });

  it('hold through a change to how the section is listed, which is no part of what was read', () => {
    expect(rebuildReviewsUnheld(changed('octavo', 'hero.centered', () => ({ name: 'Opening', description: 'Another line.' })))).toEqual([]);
    expect(rebuildReviewsUnheld(changed('cruet', 'hero.centered', () => ({ name: 'Title page' })))).toEqual([]);
    expect(rebuildReviewsUnheld(changed('stator', 'hero.split', () => ({ description: 'Listed in other words.' })))).toEqual([]);
  });

  it('leave a section unread once taken out, and say when one is malformed', () => {
    expect(inState(changed('cruet', 'cta.banner', () => ({ rebuildReview: undefined })), 'unreviewed')).toEqual(['cta.banner']);
    expect(inState(changed('stator', 'hero.split', () => ({ rebuildReview: undefined })), 'unreviewed')).toEqual(['hero.split']);
    expect(rebuildReviewsUnheld(changed('octavo', 'hero.centered', (c) => ({ rebuildReview: { ...c.rebuildReview!, refused: '' } })))).toEqual([
      expect.stringMatching(/^octavo's hero\.centered: .*must be one line/)
    ]);
  });

  // A live list, a form and a shared header are excluded for what they are, whatever their review says.
  it.each([
    ['octavo', 'blog.posts'],
    ['cruet', 'contact.form'],
    ['stator', 'shell.header'],
    ['mullion', 'shell.header']
  ])('can’t say that %s offers %s', (id, componentId) => {
    expect(rebuildExclusion(packs.get(id)!.components.find((c) => c.componentId === componentId)!)).toBeTruthy();
    expect(rebuildReviewsUnheld(changed(id, componentId, (c) => ({ rebuildReview: { implementation: rebuildImplementation(c) } })))).toEqual([
      expect.stringContaining(`${id}'s ${componentId} declares a rebuildReview that can't apply: `)
    ]);
  });
});
