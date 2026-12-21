/**
 * What each theme's sections declare about Make it my own (`rebuildReview`, docs/CREATION.md "Prepare it for editing"),
 * read by the pinned Studio's own check (studio/scripts/packs/rebuild-reviews.ts). A declaration names the code someone
 * read, by its hash, so an edit to a reviewed section ends it: the app stops offering the section, or stops saying why
 * it can't, without a word to anyone. Here that fails until the section is read again. tests/ship-readiness.test.ts and
 * `npm run sopack` hold the published themes to the same.
 *
 * When a section here is stale: read its code and every option again against `studio/docs/themes.md` ("Make it my
 * own"), then declare the hash the failure names (or `npm run check:rebuild -- dist/packs/<id> <componentId>` prints).
 */
import { describe, expect, it } from 'vitest';
import type { ComponentDefinition } from '@shared/types';
import { rebuildImplementation, rebuildReviewProblems } from '@engine/rebuild-review';
import { rebuildReviewStops, rebuildRows } from '@builder-scripts/packs/rebuild-reviews';
import { THEMES } from '../themes/index';
import { packOf } from '../shared/release';

/**
 * The themes whose every section has been read, and what was decided for each: one added later needs a verdict too, and
 * a decision changes here as well as in the manifest.
 */
const VERDICTS: Record<string, { offered: string[]; refused: string[] }> = {
  stator: {
    offered: [
    'content.media', 'content.steps', 'content.text', 'cta.banner', 'features.alternating', 'features.bento',
    'features.grid', 'hero.centered', 'hero.device', 'hero.screenshot', 'hero.split', 'layout.section',
    'layout.split', 'media.carousel', 'media.embed', 'media.map', 'pricing.plans', 'stats.row', 'tabs.showcase',
    'testimonials.grid'
    ],
    refused: [
    'contact.details', 'content.changelog', 'content.schedule', 'content.steps-media', 'data.table', 'demo.example',
    'demo.revision', 'docs.reference', 'docs.shortcuts', 'faq.list', 'features.integrations', 'hero.install',
    'intro.page', 'logos.strip', 'media.gallery', 'pricing.compare', 'pricing.menu', 'pricing.toggle', 'site.search',
    'team.grid'
    ]
  }
};

const themes = THEMES.map((t) => [t.id, t] as const);
const complete = themes.filter(([id]) => Object.hasOwn(VERDICTS, id));
type Theme = (typeof THEMES)[number];

/** The sections of `theme` that Make it my own could apply to, with no verdict on the code they have now. */
const unread = (theme: Pick<Theme, 'components'>) =>
  rebuildRows(theme)
    .filter((r) => !r.depends && (r.state === 'unreviewed' || r.state === 'stale'))
    .map((r) => r.componentId);

/** `theme` with its section `componentId` changed by `change`. */
const withSection = (theme: Theme, componentId: string, change: (def: ComponentDefinition) => void) => ({
  ...theme,
  components: theme.components.map((c) => {
    if (c.componentId !== componentId) return c;
    const def = structuredClone(c);
    change(def);
    return def;
  })
});

describe('what a section says of Make it my own', () => {
  it.each(themes)('%s declares only reviews of the code it has', (_id, theme) => {
    expect(theme.components.flatMap((c) => rebuildReviewProblems(c).map((p) => `${c.componentId}: ${p}`))).toEqual([]);
    expect(rebuildReviewStops(theme)).toEqual([]);
  });

  it.each(complete)('%s has a verdict on every section it could be offered for, and none on the rest', (_id, theme) => {
    expect(unread(theme)).toEqual([]);
    expect(rebuildRows(theme).filter((r) => r.state === 'excluded' && r.declared).map((r) => r.componentId)).toEqual([]);
  });

  it.each(complete)('%s offers and refuses the sections decided for it', (id, theme) => {
    const rows = rebuildRows(theme);
    const ids = (state: string) => rows.filter((r) => r.state === state).map((r) => r.componentId).sort();
    expect({ offered: ids('offered'), refused: ids('refused') }).toEqual(VERDICTS[id]);
  });

  it.each(complete)('%s says why it refuses a section in words that follow its name', (_id, theme) => {
    const reasons = rebuildRows(theme).flatMap((r) => (r.refused === undefined ? [] : [r.refused]));
    expect(reasons.length).toBeGreaterThan(0);
    // “Install hero” copies the command…: lower case, one sentence, ended.
    expect(reasons.filter((r) => !/^\p{Ll}[^.!?]*\.$/u.test(r))).toEqual([]);
    expect(new Set(reasons).size).toBe(reasons.length);
  });

  it.each(complete)('%s ships each declaration, for the code it ships', (_id, theme) => {
    const shipped = new Map(packOf(theme, process.cwd()).pack.components.map((c) => [c.componentId, c]));
    for (const c of theme.components.filter((c) => c.rebuildReview)) {
      const ships = shipped.get(c.componentId)!;
      expect(ships.rebuildReview, c.componentId).toEqual(c.rebuildReview);
      expect(rebuildImplementation(ships), c.componentId).toBe(c.rebuildReview!.implementation);
    }
  });

  it('is ended by a change to the section, whatever changed, and by nothing else', () => {
    const stator = THEMES.find((t) => t.id === 'stator')!;
    const stops = (change: (def: ComponentDefinition) => void) => rebuildReviewStops(withSection(stator, 'hero.split', change));
    const stale = [expect.stringMatching(/^stator's hero\.split changed since its rebuildReview: read it again, then declare [0-9a-f]{64}\.$/)];
    expect(stops((def) => void (def.source = def.source!.replace('</section>', '</section> ')))).toEqual(stale);
    expect(stops((def) => void ((def.properties.heading as { default?: unknown }).default = 'Another heading'))).toEqual(stale);
    expect(stops((def) => void (def.outline = undefined))).toEqual(stale);
    expect(stops((def) => void (def.description = 'Listed in other words.'))).toEqual([]);
    // A refusal is of the code that was read too.
    const refusal = withSection(stator, 'hero.install', (def) => void (def.source = `${def.source} `));
    expect(rebuildReviewStops(refusal)).toEqual([expect.stringMatching(/^stator's hero\.install changed since its rebuildReview: /)]);
    // One taken out is a section nobody has read.
    expect(unread(withSection(stator, 'hero.split', (def) => void delete def.rebuildReview))).toEqual(['hero.split']);
    // A shared header is never offered, so it can't say it is.
    const header = withSection(stator, 'shell.header', (def) => void (def.rebuildReview = { implementation: rebuildImplementation(def) }));
    expect(rebuildReviewStops(header)).toEqual([expect.stringMatching(/^stator's shell\.header declares a rebuildReview that can't apply: /)]);
  });
});
