/**
 * Section outlines held to what their sections render (#283, scripts/outline-check.ts): for each section listed in
 * HELD, every case (its defaults, each variant option and each fixture) is rendered as the website renders it and read
 * as the site's Markdown copy reads it, through the outline its theme declares, and the two must agree: the same
 * words, in the same order, as the same headings, list items, quotes and links, inside the parts the outline names.
 * Studio's own check (studio/tests/unit/shipped-outlines.test.ts) reads only the releases committed to it.
 *
 * Between them the sections listed cover a heading level a property chooses, repeated lists with item headings,
 * conditional actions, a heading only the Markdown reads, words the outline holds itself, a panel a visitor reveals,
 * a block placed in a slot, and a part the placement hides, across the themes' markup. A section is listed once all its
 * cases agree, or differ only as ACCEPTED says, in the case it names, with the reason.
 *
 * To reproduce a failure, or to see how any other section reads:
 *
 *   npm run outlines -- --theme broadsheet --component hero.split [--case filled]
 *   npx vitest run tests/section-outlines.test.ts -t 'broadsheet hero.split'
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ComponentDefinition, InstanceNode, OutlineNode, ProjectState } from '@shared/types';
import type { ThemePack } from '@catalogue/pack';
import { createStarterState } from '@catalogue/starters';
import { documentMarkdown } from '@generator/llms';
import { THEMES } from '../themes/index';
import { componentProject, renderCases } from '../scripts/capture-project';
import { packOf } from '../shared/release';
import { keptReleases, listThemes, registerPacks } from '@catalogue/index';
import {
  asPublished,
  differences,
  fieldOf,
  findingLine,
  outlineFindings,
  outlineProject,
  outlineReads,
  outlinedComponents,
  pageReads,
  type OutlineFinding,
  type OutlineProject,
  type PageText,
  type Read
} from '../scripts/outline-check';
import { SOLWAY_ACCEPTED, SOLWAY_CLEARED } from './helpers/solway-outlines';

const root = process.cwd();

/** The sections held, by theme. */
const HELD: Record<string, string[]> = {
  // A heading level its placement chooses, two conditional buttons, a figure with its caption.
  broadsheet: ['hero.split'],
  // Steps as list items, each with a title the Markdown copy reads as a heading and the page does not. Then the
  // lists whose titles move up a level when an owner clears the section's heading, and that show nothing when emptied.
  cruet: [
    'content.steps-media',
    'content.events',
    'content.steps',
    'features.alternating',
    'features.bento',
    'features.grid',
    'pricing.drinks',
    'pricing.plans',
    'team.grid',
    'contact.details'
  ],
  // Plans repeated as list items, each titled one level below the section's heading, with its own button; and pictures
  // whose captions name a work, as a link where the work has a page.
  mullion: ['pricing.plans', 'hero.split', 'intro.page'],
  // Facts in rows. Then the lists that show nothing when emptied and whose titles move up a level when the heading is
  // cleared, a phone number and a choice that keep their words without a link, and a comparison told without pictures.
  purlin: [
    'block.facts',
    'block.callout',
    'block.download',
    'block.feature',
    'block.stat',
    'block.testimonial',
    'contact.callout',
    'contact.details',
    'content.checklist',
    'content.media',
    'content.routes',
    'content.steps',
    'content.text',
    'cta.banner',
    'faq.list',
    'features.alternating',
    'features.bento',
    'features.grid',
    'hero.centered',
    'hero.screenshot',
    'layout.job-sheet',
    'logos.strip',
    'media.annotated',
    'media.before-after',
    'media.carousel',
    'media.gallery',
    'media.jobs',
    'pricing.estimate',
    'pricing.plans',
    'stats.row',
    'team.grid',
    'testimonials.grid'
  ],
  // Every section Foundation has an outline for, since another theme starts from them: a guide whose panels a visitor
  // chooses, a block in a slot after two buttons, titles read with what they open, and the lists a store fills.
  foundation: [
    'hero.centered', 'hero.split', 'hero.screenshot', 'intro.page', 'logos.strip', 'features.grid',
    'features.bento', 'content.media', 'features.alternating', 'tabs.showcase', 'content.steps-media',
    'content.events', 'content.steps', 'content.roles', 'content.text', 'content.summary', 'stats.row',
    'testimonials.grid', 'team.grid', 'pricing.plans', 'pricing.toggle', 'faq.list', 'content.pages',
    'blog.featured', 'blog.posts', 'media.gallery', 'media.compare', 'media.guide', 'media.carousel',
    'cta.banner', 'contact.details', 'contact.visit', 'site.search', 'shop.collection-grid', 'shop.search', 'block.feature',
    'block.stat', 'block.testimonial', 'block.callout', 'block.download', 'block.facts', 'block.checklist'
  ],
  // Every outline Solway declares outside its shop sections, whose words wait for a shop. What an outline can't say of
  // them is listed in tests/helpers/solway-outlines.ts.
  solway: [
    'hero.centered', 'hero.split', 'hero.looks', 'hero.hand', 'hero.hands', 'hero.between', 'hero.quiet',
    'hero.sentence', 'hero.movement', 'hero.watching', 'hero.harder', 'hero.screenshot', 'intro.page', 'logos.strip',
    'features.grid', 'features.places', 'features.locks', 'features.bento', 'content.media', 'features.alternating',
    'tabs.showcase', 'content.steps-media', 'content.steps', 'content.schedule', 'content.letter', 'content.checklist',
    'content.visit', 'content.signal', 'content.pause', 'content.growing', 'content.rest', 'content.progress', 'content.text',
    'stats.row', 'testimonials.grid', 'team.grid', 'pricing.plans', 'pricing.toggle', 'pricing.pass',
    'pricing.visits', 'pricing.menu', 'pricing.walk', 'faq.list', 'content.pages', 'blog.featured', 'blog.posts',
    'media.gallery', 'media.carousel', 'cta.banner', 'contact.details', 'contact.locations', 'contact.booking', 'site.search',
    'block.feature', 'block.stat', 'block.testimonial', 'block.callout', 'block.download', 'block.facts'
  ],
  // The product demonstrations: a picture, a phone's screens, a terminal and a worked example, with what each says of
  // itself. Then the sections whose every case agrees, and two whose layouts move a part.
  stator: [
    'hero.screenshot',
    'hero.split',
    'hero.device',
    'hero.install',
    'demo.example',
    'hero.centered',
    'intro.page',
    'logos.strip',
    'features.grid',
    'features.bento',
    'features.alternating',
    'content.media',
    'content.steps',
    'content.text',
    'stats.row',
    'team.grid',
    'pricing.plans',
    'faq.list',
    'contact.details',
    'block.feature',
    'block.stat',
    'block.testimonial',
    'block.facts',
    'media.gallery',
    'media.carousel'
  ],
  // Every section Rondo reads through an outline but two whose words are grouped or switched as the page shows them
  // (pricing.menu, pricing.toggle: docs/studio-gaps.md) and those of the search form.
  rondo: [
    'hero.centered',
    'hero.split',
    'hero.screenshot',
    'hero.marks',
    'hero.cutout',
    'hero.fold',
    'hero.turn',
    'intro.page',
    'logos.strip',
    'features.grid',
    'features.bento',
    'features.alternating',
    'content.media',
    'content.steps-media',
    'content.steps',
    'content.text',
    'content.checklist',
    'tabs.showcase',
    'stats.row',
    'testimonials.grid',
    'team.grid',
    'team.focus',
    'pricing.plans',
    'pricing.tiers',
    'faq.list',
    'portfolio.index',
    'portfolio.brief',
    'portfolio.palette',
    'content.pages',
    'site.search',
    'media.gallery',
    'media.carousel',
    'media.sequence',
    'media.variants',
    'media.frames',
    'media.compare',
    'cta.banner',
    'contact.details',
    'blog.featured',
    'blog.posts',
    'block.feature',
    'block.stat',
    'block.testimonial',
    'block.callout',
    'block.facts',
    'block.download',
    'shop.search',
    'shop.collection-grid'
  ],
  // Events and the ways in to them: titles that move up a level when an owner clears the section's heading, words that
  // lead somewhere only while they have a destination, and a programme whose every session says its own day.
  pavilion: [
    'hero.centered',
    'hero.bands',
    'hero.activities',
    'hero.footprints',
    'hero.shelves',
    'hero.clock',
    'hero.mobile',
    'hero.handover',
    'hero.marked',
    'hero.stage',
    'hero.circle',
    'hero.screenshot',
    'hero.slide',
    'hero.credential',
    'hero.passes',
    'intro.page',
    'logos.strip',
    'features.grid',
    'features.bento',
    'features.alternating',
    'content.media',
    'content.schedule',
    'content.steps',
    'content.story',
    'content.text',
    'content.wall',
    'stats.row',
    'team.grid',
    'pricing.plans',
    'pricing.menu',
    'faq.list',
    'media.gallery',
    'media.carousel',
    'contact.arrival',
    'contact.details',
    'routes.audience',
    'routes.doors',
    'routes.growing',
    'info.panel',
    'block.callout',
    'block.feature',
    'block.stat',
    'block.testimonial'
  ],
  // The plans an owner edits, each with its name, area and download; the schedules, notices and calls to act; and the
  // sections whose every case agrees.
  waypost: [
    'floorplan.sheet',
    'listing.unit',
    'hero.plans',
    'hero.centered',
    'hero.ground',
    'hero.inset',
    'hero.split',
    'hero.screenshot',
    'content.text',
    'content.schedule',
    'content.pages',
    'features.alternating',
    'facts.band',
    'stats.row',
    'pricing.plans',
    'pricing.seasons',
    'blog.posts',
    'cta.banner',
    'logos.strip',
    'place.access',
    'site.search',
    'stay.beds',
    'stay.cutaway',
    'stay.shelf',
    'stay.welcome',
    'trip.checklist',
    'trip.departures',
    'trip.itinerary',
    'block.callout',
    'block.download',
    'block.feature',
    'block.stat',
    'block.testimonial'
  ]
};

/** The sections held that say nothing until the site has pictures, pages or entries for them, so whose defaults read nothing. */
const EMPTY_AT_FIRST = [
  'stator / media.gallery', 'stator / media.carousel', 'foundation / blog.featured', 'foundation / blog.posts',
  'purlin / media.gallery', 'purlin / media.carousel', 'purlin / media.before-after',
  'rondo / media.gallery', 'rondo / blog.featured', 'rondo / blog.posts',
  'pavilion / media.gallery', 'pavilion / media.carousel',
  'waypost / content.pages', 'waypost / blog.posts',
  'solway / media.gallery', 'solway / media.carousel', 'solway / blog.featured', 'solway / blog.posts', 'solway / content.pages'
];

/** How the sections held are cleared one thing at a time, by theme. */
interface Clearing {
  ids: string[];
  /** Each makes more cases than this. */
  over: number;
  /** Those with no Heading level, where every other must have one. */
  noLevel?: string[];
  /** Those whose heading levels differ as ACCEPTED says: a heading over each group, and one title in two parts. */
  levelsDiffer?: string[];
  /** The level its headings are cleared at, Heading 4 by default. */
  untitledAt?: 'h1';
}
const CLEARING: Record<string, Clearing> = {
  cruet: { ids: HELD.cruet, over: 6, noLevel: [] },
  foundation: { ids: HELD.foundation, over: 3 },
  purlin: {
    ids: [
      'block.facts', 'contact.callout', 'content.checklist', 'content.routes', 'content.steps', 'features.alternating',
      'features.bento', 'features.grid', 'media.annotated', 'pricing.plans', 'team.grid'
    ],
    over: 6,
    noLevel: []
  },
  rondo: { ids: HELD.rondo, over: 1 },
  pavilion: {
    ids: HELD.pavilion,
    over: 3,
    // A strip or a block whose title is no heading.
    noLevel: ['logos.strip', 'block.stat', 'block.testimonial'],
    levelsDiffer: ['content.schedule', 'pricing.menu', 'hero.handover', 'hero.marked']
  },
  // Solway reads a title under no heading as Heading 2, so its page titles are cleared instead (helpers/solway-outlines.ts).
  solway: { ids: HELD.solway, over: 1, untitledAt: 'h1' }
};

/** What a case's placement sets: its properties, and the option of each variant axis it chooses. */
type Settings = Record<string, unknown>;
const rows = (list: unknown) => (Array.isArray(list) ? (list as Settings[]) : []);
const linked = (link: unknown) => ((link as { type?: string } | undefined)?.type ?? 'none') !== 'none';
const pictured = (image: unknown) => Boolean((image as { assetId?: string | null } | undefined)?.assetId);
/** The tabs Foundation's Tabs section opens: those with something in their panel. */
const openable = (set: Settings) =>
  rows(set.tabs).filter((tab) => has(tab.heading) || rows(tab.copy).length > 0 || pictured(tab.image) || (has(tab.actionLabel) && linked(tab.actionLink)));

/** Whether a difference found on `keys` (`items.time#f1`) in a case set as `set` is the one accepted. */
type When = (set: Settings, keys: string[]) => boolean;

interface Reason {
  why: string;
  when: When;
}

/** `reason` for each text of `section` that a setting puts inside `part` too: by field, the parts it is always in. */
const alsoIn = (section: string, part: string, texts: Record<string, string[]>, reason: Reason): Record<string, Reason> =>
  Object.fromEntries(
    Object.entries(texts).map(([field, parts]) => [
      `${section} / * / ${field}: the outline puts it in ${[...parts].sort().join(', ')}, the page in ${[...parts, part].sort().join(', ')}`,
      reason
    ])
  );

/** The differences one setting of `section` makes, each accepted for every case set so. */
const whenSet = (section: string, why: string, when: When, lines: string[]): Record<string, Reason> =>
  Object.fromEntries(lines.map((line) => [`${section} / * / ${line}`, { why, when }]));
/** Whether the difference was found on rows of `list` alone, each of them as `test` says: no other row's is accepted. */
const onRows = (list: string, test: (row: Settings) => boolean): When => (set, keys) => {
  const byId = new Map(rows(set[list]).map((row) => [row.id, row]));
  return keys.length > 0 && keys.every((key) => {
    const row = byId.get(key.split('#')[1]);
    return row !== undefined && test(row);
  });
};
const both = (...tests: When[]): When => (set, keys) => tests.every((test) => test(set, keys));
/** A session under a day, and one whose day is a date and time written out as one. */
const daysNamed = onRows('items', (i) => has(i.day));
const datesNamed = onRows('items', (i) => /\p{Nd}{4}/u.test(String(i.day)) && /\p{Nd}[:.]\p{Nd}{2}/u.test(String(i.day)) && (!has(i.time) || i.time === i.day));

/** Rows kept with nothing that shows, which an outline takes for a list that shows something (docs/studio-gaps.md). */
const BLANK_ROWS = 'every row left holds nothing the page shows by itself, which an outline can’t tell from a list that shows something (docs/studio-gaps.md)';
/** Purlin's comparison and quotes: one part around each of two things. */
const SHARED_PART = 'one part styles it in both places, and an outline gives a part to one node';

/**
 * Differences that are the design's, not the outline's, each as the line it is found as, and why. `*` for the case is
 * every case whose settings make it (`when`), and those alone: found on any other, it is a mistake in the outline.
 */
const ACCEPTED: Record<string, string | Reason> = {
  ...SOLWAY_ACCEPTED,
  'purlin / hero.screenshot / * / frameTitle: the outline shows it, the page does not': {
    why: 'the plain frame leaves the picture’s title out, which an outline can’t test',
    when: (set) => set.frame === 'plain' && has(set.frameTitle)
  },
  'purlin / content.media / * / caption: the outline reads it before eyebrow, the page after': {
    why: 'a layout puts the picture last, which an outline can’t test: its caption is read where the picture first stands',
    when: (set) => set.layout === 'media-end'
  },
  'purlin / content.routes / cleared / heading: the outline shows it, the page does not': BLANK_ROWS,
  'purlin / faq.list / unfinished / items.question: the outline shows it, the page does not':
    'its answer is an empty paragraph, which an outline takes for an answer',
  'purlin / media.carousel / all-missing / heading: the outline shows it, the page does not': BLANK_ROWS,
  'purlin / media.gallery / all-missing / heading: the outline shows it, the page does not': BLANK_ROWS,
  'purlin / media.gallery / * / images.caption: the outline reads not a heading, a list item, the page not a heading, a list item, a link': {
    why: 'a picture that opens larger links to its own file, which is no page to read',
    when: (set) => Array.isArray(set.images) && set.images.some((i: Settings) => i.action === 'image' && has(i.caption))
  },
  'purlin / media.jobs / missing / items.place: the outline shows it, the page does not':
    'the job has a place and nothing else, and an outline can’t ask for any one of several fields',
  'purlin / pricing.plans / cleared / eyebrow: the outline shows it, the page does not': BLANK_ROWS,
  'purlin / pricing.plans / cleared / heading: the outline shows it, the page does not': BLANK_ROWS,
  'purlin / pricing.plans / cleared / lead: the outline shows it, the page does not': BLANK_ROWS,
  'purlin / pricing.estimate / * / items.rate: the outline shows it, the page does not': {
    why: 'the page writes the rate and its currency as one sum ($8.50), which the outline reads as the two fields',
    when: (set) => Array.isArray(set.items) && set.items.some((i: Settings) => typeof i.rate === 'number' && has(i.title))
  },
  'purlin / pricing.estimate / * / currency: the outline shows it, the page does not': {
    why: 'the page writes the rate and its currency as one sum ($8.50), which the outline reads as the two fields',
    when: (set) => has(set.currency)
  },
  'purlin / testimonials.grid / missing-quote / heading: the outline shows it, the page does not': BLANK_ROWS,
  'purlin / testimonials.grid / missing-quote / lead: the outline shows it, the page does not': BLANK_ROWS,
  'purlin / testimonials.grid / * / items.name: the outline puts it in container, featuredCard, grid, root, the page in container, featuredCard, grid, name, root': {
    why: SHARED_PART,
    when: (set) => Array.isArray(set.items) && set.items.some((i: Settings) => i.featured && has(i.quote) && has(i.name))
  },
  'purlin / testimonials.grid / * / items.role: the outline puts it in container, featuredCard, grid, root, the page in container, featuredCard, grid, role, root': {
    why: SHARED_PART,
    when: (set) => Array.isArray(set.items) && set.items.some((i: Settings) => i.featured && has(i.quote) && has(i.role))
  },
  'purlin / testimonials.grid / * / items.disclosure: the outline puts it in container, featuredCard, grid, root, the page in container, disclosure, featuredCard, grid, root': {
    why: SHARED_PART,
    when: (set) => Array.isArray(set.items) && set.items.some((i: Settings) => i.featured && has(i.quote) && has(i.disclosure))
  },
  'purlin / media.before-after / * / beforeLabel: the outline puts it in board, container, root, the page in board, container, label, root': {
    why: SHARED_PART,
    when: (set) => has(set.beforeLabel)
  },
  'purlin / media.before-after / * / afterLabel: the outline puts it in board, container, root, the page in board, container, label, root': {
    why: SHARED_PART,
    when: (set) => has(set.afterLabel)
  },
  'purlin / media.before-after / * / beforeNote: the outline puts it in board, container, root, the page in board, caption, container, root': {
    why: SHARED_PART,
    when: (set) => has(set.beforeNote)
  },
  'purlin / media.before-after / * / afterNote: the outline puts it in board, container, root, the page in board, caption, container, root': {
    why: SHARED_PART,
    when: (set) => has(set.afterNote)
  },
  'purlin / contact.details / * / actionLabel: the outline reads not a heading, a link, the page not a heading, a list item, a link': {
    why: 'on the call card the action follows the first method, which an outline can’t test: it is read after the opening words',
    when: (set) => set.layout === 'desk' && Array.isArray(set.items) && set.items.some((i: Settings) => has(i.value))
  },
  'purlin / contact.details / * / actionLabel: the outline puts it in action, container, content, root, the page in action, container, list, root': {
    why: 'on the call card the action follows the first method, which an outline can’t test: it is read after the opening words',
    when: (set) => set.layout === 'desk' && Array.isArray(set.items) && set.items.some((i: Settings) => has(i.value))
  },
  'purlin / contact.details / * / actionLabel: the outline reads it before items.label, the page after': {
    why: 'on the call card the action follows the first method, which an outline can’t test: it is read after the opening words',
    when: (set) => set.layout === 'desk' && Array.isArray(set.items) && set.items.some((i: Settings) => has(i.value))
  },
  'broadsheet / hero.split / wide-no-image / caption: the page shows it, the outline does not':
    'the stylesheet hides the figure, its caption with it, while it holds no picture, as the outline does',
  'mullion / hero.split / pair-after-switch / detailTitle: the outline shows it, the page does not':
    'the second picture is kept while a layout without one is chosen, and an outline cannot read the layout',
  'mullion / hero.split / pair-after-switch / detailCaption: the outline shows it, the page does not':
    'the second picture is kept while a layout without one is chosen, and an outline cannot read the layout',
  'mullion / intro.page / title-after-switch / captionTitle: the outline shows it, the page does not':
    'the picture is kept while a layout without one is chosen, and an outline cannot read the layout',
  'mullion / intro.page / title-after-switch / caption: the outline shows it, the page does not':
    'the picture is kept while a layout without one is chosen, and an outline cannot read the layout',
  'foundation / hero.screenshot / * / frameTitle: the page shows it, the outline does not': {
    why: 'the title of the window drawn around the picture is decoration, which an outline leaves out',
    when: (set) => set.frame !== 'plain' && set.frame !== 'edge'
  },
  ...Object.fromEntries(
    ['heading', 'caption'].map((field) => [
      `foundation / tabs.showcase / * / tabs.${field}: the outline reads it before tabs.label, the page after`,
      { why: 'the page lists every tab before its panels; the copy reads each label with what it opens', when: (set: Settings) => openable(set).length > 1 }
    ])
  ),
  'foundation / tabs.showcase / * / tabs.label: the outline puts it in container, list, root, showcase, tab, the page in container, panel, panels, root, showcase': {
    why: 'a tab alone has nothing to switch, so its label stands over its panel, which an outline can’t count',
    when: (set) => openable(set).length < 2
  },
  'foundation / tabs.showcase / * / tabs.label: the page shows it, the outline does not': {
    why: 'a tab left without a label is named by its heading or its number, and the copy reads what it opens instead',
    when: (set) => openable(set).some((tab) => !has(tab.label))
  },
  ...Object.fromEntries(
    ['monthlyLabel', 'annualLabel'].flatMap((label) =>
      [
        'the outline reads not a heading, a list item, the page not a heading',
        'the outline puts it in container, grid, plan, root, the page in container, option, root, switch'
      ].map((line) => [
        `foundation / pricing.toggle / * / ${label}: ${line}`,
        { why: 'the page names both periods once, in its switch; the copy has no switch, so each price is read with its period', when: () => true }
      ])
    )
  ),
  ...Object.fromEntries(
    [
      ['heading', 'heading, root'], ['lead', 'lead, root'], ['eyebrow', 'root']
    ].map(([field, parts]) => [
      `foundation / blog.posts / * / ${field}: the outline puts it in container, ${parts}, spread, the page in container, ${parts}`,
      { why: 'a page opening’s featured posts alone share a part with its words, and the site of these cases has no posts', when: () => true }
    ])
  ),
  'foundation / block.download / * / files.format: the outline reads not a heading, a list item, the page not a heading, a list item, a link': {
    why: 'the whole row is the link, and the copy gives it to the file’s name, which says more than its format',
    when: (set) => rows(set.files).some((file) => linked(file.file))
  },
  'foundation / media.gallery / * / images.caption: the outline reads not a heading, a list item, the page not a heading, a list item, a link': {
    why: 'a picture that opens larger links to its own file, which is no page to read',
    when: (set) => Array.isArray(set.images) && set.images.some((i: Settings) => i.action === 'image')
  },
  ...Object.fromEntries(
    ['shop.collection-grid', 'shop.search'].flatMap((id) =>
      ['heading', 'lead'].map((field) => [
        `foundation / ${id} / * / ${field}: the outline shows it, the page does not`,
        { why: 'it draws nothing until the site has a store, which an outline can’t ask', when: () => true }
      ])
    )
  ),
  ...Object.fromEntries(
    [
      ['items.label', 'label, list, root, row', 'label, root, row'],
      ['items.value', 'list, root, row, value', 'root, row, value']
    ].map(([field, outline, page]) => [
      `foundation / block.facts / * / ${field}: the outline puts it in ${outline}, the page in ${page}`,
      { why: 'only the grid has columns, so only there is the list a part, for the gap between them', when: (set: Settings) => set.layout !== 'grid' }
    ])
  ),
  'stator / hero.screenshot / * / frameTitle: the page shows it, the outline does not': {
    why: 'the title of the window drawn around the picture is decoration, which an outline leaves out',
    when: (set) => set.frame !== 'plain'
  },
  'stator / hero.screenshot / * / secondaryNote: the outline puts it in actions, container, content, copy, root, the page in container, content, copy, root': {
    why: 'read before its action, wherever that is read',
    when: (set) => set.secondaryPlace === 'note'
  },
  'stator / hero.screenshot / * / secondaryLabel: the outline puts it in actions, container, content, copy, root, secondaryAction, the page in container, content, copy, root, secondaryAction': {
    why: 'a setting moves the action, which an outline can’t test (docs/studio-gaps.md): it is read where it first stands, with the other action',
    when: (set) => set.secondaryPlace === 'note'
  },
  'stator / hero.split / * / secondaryLabel: the outline puts it in actions, container, content, root, secondaryAction, the page in container, figure, root, secondaryAction': {
    why: 'a setting moves the action, which an outline can’t test (docs/studio-gaps.md): it is read where it first stands, with the other action',
    when: (set) => set.secondaryPlace === 'picture'
  },
  'stator / hero.install / * / secondaryLabel: the outline puts it in actions, container, content, installColumn, opening, root, secondaryAction, the page in container, figure, frame, root, secondaryAction': {
    why: 'a setting moves the action, which an outline can’t test (docs/studio-gaps.md): it is read where it first stands, with the other action',
    when: (set) => set.secondaryPlace === 'output'
  },
  'stator / hero.install / * / secondaryLabel: the outline reads it before frameTitle, the page after': {
    why: 'a setting moves the action, which an outline can’t test (docs/studio-gaps.md): it is read where it first stands, with the other action',
    when: (set) => set.secondaryPlace === 'output'
  },
  'stator / hero.install / one-command / commands.label: the outline shows it, the page does not':
    'a command alone has no tab to name it; the Markdown copy says what installs it',
  'stator / hero.device / no-links / storesNote: the outline shows it, the page does not':
    'no store has a link yet, which an outline can’t tell from a list with one (docs/studio-gaps.md)',
  'stator / hero.device / unlinked-only / storesNote: the outline shows it, the page does not':
    'no store has a link yet, which an outline can’t tell from a list with one (docs/studio-gaps.md)',
  'stator / demo.example / * / inputLabel: the outline puts it in body, container, frame, inputColumn, inputLabel, inputPanel, root, the page in body, container, frame, inputLabel, inputPanel, root': {
    why: 'beside a check the canvas offers no divider between the columns, so they are not parts there',
    when: (set) => has(set.check) || has(set.checkQuote)
  },
  'stator / demo.example / * / input: the outline puts it in body, container, frame, input, inputColumn, inputPanel, root, the page in body, container, frame, input, inputPanel, root': {
    why: 'beside a check the canvas offers no divider between the columns, so they are not parts there',
    when: (set) => has(set.check) || has(set.checkQuote)
  },
  'stator / demo.example / * / outputLabel: the outline puts it in body, container, frame, outputColumn, outputLabel, outputPanel, root, the page in body, container, frame, outputLabel, outputPanel, root': {
    why: 'beside a check the canvas offers no divider between the columns, so they are not parts there',
    when: (set) => has(set.check) || has(set.checkQuote)
  },
  'stator / demo.example / * / output: the outline puts it in body, container, frame, output, outputColumn, outputPanel, root, the page in body, container, frame, output, outputPanel, root': {
    why: 'beside a check the canvas offers no divider between the columns, so they are not parts there',
    when: (set) => has(set.check) || has(set.checkQuote)
  },
  'stator / demo.example / * / moreLabel: the outline puts it in body, container, frame, more, root, the page in body, container, frame, more, outputColumn, outputPanel, root': {
    why: 'it ends the check where there is one and the output where there is none: it is read after both',
    when: (set) => !has(set.check) && !has(set.checkQuote)
  },
  'stator / demo.example / home-changed-draft / moreLabel: the outline puts it in body, container, frame, more, root, the page in body, checkPanel, container, frame, more, root':
    'the same link, ending the check',
  'stator / pricing.plans / * / plans.badge: the outline puts it in badge, container, grid, plan, planLayout, plansColumn, root, the page in badge, container, grid, plan, planLayout, plansColumn, root, terms': {
    why: 'the Statement layout alone groups a plan’s terms in a part of their own',
    when: (set) => set.layout === 'statement'
  },
  'stator / pricing.plans / * / plans.description: the outline puts it in container, description, grid, plan, planLayout, plansColumn, root, the page in container, description, grid, plan, planLayout, plansColumn, root, terms': {
    why: 'the Statement layout alone groups a plan’s terms in a part of their own',
    when: (set) => set.layout === 'statement'
  },
  'stator / pricing.plans / * / plans.features: the outline puts it in container, features, grid, plan, planLayout, plansColumn, root, the page in container, features, grid, plan, planLayout, plansColumn, root, terms': {
    why: 'the Statement layout alone groups a plan’s terms in a part of their own',
    when: (set) => set.layout === 'statement'
  },
  'stator / pricing.plans / * / plans.actionLabel: the outline puts it in action, container, grid, plan, planLayout, plansColumn, root, the page in action, container, grid, plan, planLayout, plansColumn, root, terms': {
    why: 'the Statement layout alone groups a plan’s terms in a part of their own',
    when: (set) => set.layout === 'statement'
  },
  'stator / media.gallery / * / images.caption: the outline reads not a heading, a list item, the page not a heading, a list item, a link': {
    why: 'a picture that opens larger links to its own file, which is no page to read',
    when: (set) => Array.isArray(set.images) && set.images.some((i: Settings) => i.action === 'image' && has(i.caption))
  },
  'stator / media.gallery / * / images.caption: the outline puts it in caption, container, grid, item, root, the page in caption, container, grid, item, root, strip': {
    why: 'the scrolling strip alone wraps the pictures in a part that scrolls them',
    when: (set) => set.arrangement === 'strip'
  },
  'stator / faq.list / * / items.question: the outline puts it in container, item, list, question, root, summary, the page in container, item, list, question, root': {
    why: 'the Open layout shows every answer, so its questions open nothing',
    when: (set) => set.layout === 'open'
  },
  'rondo / hero.screenshot / * / frameTitle: the page shows it, the outline does not': {
    why: 'the title of the window drawn around the picture is decoration, which an outline leaves out',
    when: (set) => set.frame !== 'plain' && set.frame !== 'full'
  },
  'rondo / hero.marks / * / note: the outline puts it in note, root, strip, the page in container, note, root, strip, words': {
    why: 'Standing alone closes the words with the strip, which the other layouts run under the picture',
    when: (set) => set.layout === 'standing'
  },
  'rondo / hero.marks / * / actionLabel: the outline puts it in action, root, strip, the page in action, container, root, strip, words': {
    why: 'Standing alone closes the words with the strip, which the other layouts run under the picture',
    when: (set) => set.layout === 'standing'
  },
  'rondo / hero.marks / * / marks.label: the outline shows it, the page does not': {
    why: 'a mark is a picture whose link is named by its project, for a screen reader: the Markdown copy, which has no pictures, links the name',
    when: (set) => rows(set.marks).some((mark) => pictured(mark.image) && !['none', undefined].includes((mark.link as { type?: string } | undefined)?.type))
  },
  ...alsoIn('rondo / intro.page', 'copy', { eyebrow: ['container', 'content', 'eyebrow', 'root'], heading: ['container', 'content', 'heading', 'root'], lead: ['container', 'content', 'lead', 'root'] }, {
    why: 'the canvas offers a divider only beside a picture, so the words are a column of their own there alone',
    when: (set) => set.layout === 'default' && pictured(set.image)
  }),
  ...alsoIn('rondo / intro.page', 'sideCopy', { eyebrow: ['container', 'content', 'eyebrow', 'root'], heading: ['container', 'content', 'heading', 'root'], lead: ['container', 'content', 'lead', 'root'] }, {
    why: 'the canvas offers a divider only beside a picture, so the words are a column of their own there alone',
    when: (set) => set.layout === 'side' && pictured(set.image)
  }),
  ...alsoIn('rondo / content.steps', 'rail', { eyebrow: ['container', 'intro', 'root'], heading: ['container', 'heading', 'intro', 'root'], lead: ['container', 'intro', 'lead', 'root'] }, {
    why: 'the Split layout alone sets the introduction in a rail, with a divider on the canvas',
    when: (set) => set.layout === 'split'
  }),
  ...alsoIn(
    'rondo / cta.banner',
    'field',
    {
      eyebrow: ['container', 'content', 'panel', 'root'],
      heading: ['container', 'content', 'heading', 'panel', 'root'],
      lead: ['container', 'content', 'lead', 'panel', 'root'],
      primaryLabel: ['action', 'actions', 'container', 'panel', 'root']
    },
    { why: 'the canvas offers a divider only beside a picture, so the panel is a column of its own there alone', when: (set) => set.layout === 'picture' && pictured(set.image) }
  ),
  ...alsoIn('rondo / testimonials.grid', 'name', { 'items.name': ['container', 'featuredCard', 'grid', 'root'] }, {
    why: 'a part names one node of an outline, here the name on an ordinary card: a featured card’s is read outside it',
    when: (set) => rows(set.items).some((item) => item.featured === true)
  }),
  ...alsoIn('rondo / testimonials.grid', 'source', { 'items.source': ['container', 'featuredCard', 'grid', 'root'] }, {
    why: 'a part names one node of an outline, here the source on an ordinary card: a featured card’s is read outside it',
    when: (set) => rows(set.items).some((item) => item.featured === true)
  }),
  'rondo / content.steps-media / * / steps.title: the page shows it, the outline does not': {
    why: 'a step with no title is called by its place in the list, which an outline can’t count',
    when: (set) => rows(set.steps).some((step) => !has(step.title))
  },
  'rondo / content.checklist / * / countLabel: the page shows it, the outline does not': {
    why: 'the count is a control’s, which starts at none and changes as the visitor ticks',
    when: (set) => set.mode !== 'numbers'
  },
  'rondo / content.checklist / * / resetLabel: the page shows it, the outline does not': {
    why: 'a control for what the visitor has ticked, which an outline leaves out',
    when: (set) => set.mode !== 'numbers'
  },
  'rondo / portfolio.index / * / items.title: the outline reads not a heading, a list item, a link, the page not a heading, a list item': {
    why: 'the row’s arrow is the link, named by the title: the Markdown copy links the title itself',
    when: (set) => rows(set.items).some((item) => !['none', undefined].includes((item.link as { type?: string } | undefined)?.type))
  },
  'rondo / media.gallery / * / images.caption: the outline reads not a heading, a list item, the page not a heading, a list item, a link': {
    why: 'a picture that opens larger links to its own file, which is no page to read',
    when: (set) => rows(set.images).some((item) => item.action === 'image')
  },
  'rondo / media.gallery / unfilled / eyebrow: the outline shows it, the page does not':
    'no picture is chosen yet, which an outline can’t tell from a list with one (docs/studio-gaps.md)',
  'rondo / media.gallery / unfilled / heading: the outline shows it, the page does not':
    'no picture is chosen yet, which an outline can’t tell from a list with one (docs/studio-gaps.md)',
  'rondo / media.carousel / * / slides.caption: the outline reads not a heading, a list item, the page not a heading, a list item, a link': {
    why: 'a picture that opens larger links to its own file, which is no page to read',
    when: (set) => rows(set.slides).some((item) => item.action === 'image')
  },
  'rondo / media.variants / single / items.label: the outline puts it in choices, root, sheet, tab, the page in root, sheet':
    'one picture has nothing to choose between, so its name is its caption',
  'rondo / media.variants / lineup / items.label: the outline puts it in choices, root, sheet, tab, the page in root, sheet':
    'Line-up shows every picture with its caption, and no choices',
  'rondo / media.variants / unnamed / items.label: the page shows it, the outline does not':
    'a picture with no name is called by its place in the list, which an outline can’t count',
  'rondo / block.testimonial / * / initials: the page shows it, the outline does not': {
    why: 'the initials stand where a portrait would, beside the name the outline reads',
    when: (set) => !pictured(set.portrait) && has(set.initials)
  },
  'rondo / block.download / * / files.format: the page shows it, the outline does not': {
    why: 'a file with no title is hidden with its row, which this check does not see',
    when: (set) => rows(set.files).some((file) => !has(file.title))
  },
  'rondo / block.download / * / files.size: the page shows it, the outline does not': {
    why: 'a file with no title is hidden with its row, which this check does not see',
    when: (set) => rows(set.files).some((file) => !has(file.title))
  },
  'rondo / block.download / * / files.description: the page shows it, the outline does not': {
    why: 'a file with no title is hidden with its row, which this check does not see',
    when: (set) => rows(set.files).some((file) => !has(file.title))
  },
  'rondo / block.download / empty / files.title: the outline shows it, the page does not':
    'a setting hides the files with nothing to download, which an outline can’t test (docs/studio-gaps.md)',
  'rondo / block.download / empty / files.format: the outline shows it, the page does not':
    'a setting hides the files with nothing to download, which an outline can’t test (docs/studio-gaps.md)',
  'rondo / block.download / empty / files.size: the outline shows it, the page does not':
    'a setting hides the files with nothing to download, which an outline can’t test (docs/studio-gaps.md)',
  'rondo / block.facts / * / items.value: the page shows it, the outline does not': {
    why: 'a value with no label is hidden with its row, which this check does not see',
    when: (set) => rows(set.items).some((item) => !has(item.label))
  },
  ...Object.assign({}, ...([['hero.handover', 'headingEnd'], ['hero.marked', 'addition']] as const).map(([id, part]) =>
    whenSet(`pavilion / ${id}`, 'the title is one heading in two parts, and an outline’s heading holds one: as two, Project health would count two page titles, so the second is read after it as words (docs/studio-gaps.md)', (set) => has(set.heading) && has(set[part]), [
      `${part}: the outline reads not a heading, the page h1`
    ]))),
  ...whenSet('pavilion / hero.screenshot', 'the title of the window drawn around the picture is decoration, which an outline leaves out', (set) => (set.frame ?? 'window') === 'window' && has((set.image as Settings | undefined)?.assetId), [
    'frameTitle: the page shows it, the outline does not'
  ]),
  ...whenSet('pavilion / hero.slide', 'the page draws the directory’s cards for the speakers the session links to; an outline can’t match the two lists, so it reads the session’s own links to them (docs/studio-gaps.md)', (set) => set.onlyListed === true && rows(set.speakers).some((p) => namesPerson(set.speakerLinks, p)), [
    'speakerLinks: the outline shows it, the page does not'
  ]),
  ...whenSet('pavilion / hero.slide', 'the page draws the directory’s cards for the speakers the session links to; an outline can’t match the two lists (docs/studio-gaps.md)', both((set) => set.onlyListed === true, (set, keys) => onRows('speakers', (p) => namesPerson(set.speakerLinks, p))(set, keys)), [
    'speakers.name: the page shows it, the outline does not',
    'speakers.role: the page shows it, the outline does not',
    'speakers.organisation: the page shows it, the outline does not'
  ]),
  'pavilion / hero.slide / no-profile / speakerLinks: the outline shows it, the page does not': 'a speaker with no page of their own has no card, and an outline can’t look for one: the copy still names them (docs/studio-gaps.md)',
  ...whenSet('pavilion / hero.credential', 'the page keeps the sessions that name this speaker, which an outline can’t match (docs/studio-gaps.md): it leaves them out rather than list every session', (set) => has(set.speakerSlug), [
    'talksLabel: the page shows it, the outline does not'
  ]),
  ...whenSet('pavilion / hero.credential', 'the page keeps the sessions that name this speaker, which an outline can’t match (docs/studio-gaps.md): it leaves them out rather than list every session', (set, keys) => has(set.speakerSlug) && onRows('talks', (t) => new RegExp(`/${String(set.speakerSlug).trim()}/?["?#]`).test(JSON.stringify(t.speakers ?? '')))(set, keys), [
    'talks.title: the page shows it, the outline does not',
    'talks.when: the page shows it, the outline does not',
    'talks.room: the page shows it, the outline does not'
  ]),
  'pavilion / hero.credential / way-back-only / label: the outline shows it, the page does not': 'a badge with no speaker, picture or session is not drawn, which an outline can’t tell from one with any of them',
  'pavilion / hero.passes / partial / passes.month: the outline shows it, the page does not': 'a pass with neither a day nor a date is not drawn, and an outline can test one of them alone',
  'pavilion / hero.passes / partial / passes.time: the outline shows it, the page does not': 'a pass with neither a day nor a date is not drawn, and an outline can test one of them alone',
  ...whenSet('pavilion / content.media', 'the picture and its caption follow the words in this layout, and an outline cannot read the layout', (set) => set.layout === 'media-end', [
    'caption: the outline reads it before heading, the page after'
  ]),
  ...whenSet('pavilion / content.schedule', 'the page heads each run of sessions with its day once; the Markdown copy says the day with every session, so none loses it', daysNamed, [
    'items.day: the outline puts it in body, container, day, item, panel, root, the page in body, container, day, panel, root',
    'items.day: the outline shows it, the page does not'
  ]),
  ...whenSet('pavilion / content.schedule', 'the page’s day is a heading over its sessions, whose titles stand a level below it', both(daysNamed, (set) => has(set.heading)), [
    'items.day: the outline reads not a heading, a list item, the page h3',
    'items.title: the outline reads h3, a list item, the page h4, a list item',
    'items.title: the outline reads h3, a list item, a link, the page h4, a list item, a link'
  ]),
  ...whenSet('pavilion / content.schedule', 'the page’s day is a heading over its sessions, whose titles stand a level below it', both(daysNamed, (set) => !has(set.heading)), [
    'items.day: the outline reads not a heading, a list item, the page h2',
    'items.title: the outline reads h2, a list item, the page h3, a list item',
    'items.title: the outline reads h2, a list item, a link, the page h3, a list item, a link'
  ]),
  ...whenSet('pavilion / content.schedule', 'the buttons that filter the days are controls, which say nothing of the programme', (set) => set.filterDays === true && new Set(rows(set.items).map((i) => i.day).filter(has)).size > 1, [
    'allDaysLabel: the page shows it, the outline does not',
    'items.day: the outline puts it in body, container, day, item, panel, root, the page in body, container, filters, root',
    'items.day: the outline reads not a heading, a list item, the page not a heading'
  ]),
  ...whenSet('pavilion / content.schedule', 'a date and time written as one is split into the day’s heading and the time of day; the Markdown copy keeps it whole', datesNamed, [
    'items.time: the outline reads other words than the page',
    'items.time: the page shows it, the outline does not'
  ]),
  'pavilion / stats.row / all-blank-values / eyebrow: the outline shows it, the page does not': 'no figure has a value yet, which an outline can’t tell from a list with one (docs/studio-gaps.md)',
  'pavilion / stats.row / all-blank-values / heading: the outline shows it, the page does not': 'no figure has a value yet, which an outline can’t tell from a list with one (docs/studio-gaps.md)',
  'pavilion / stats.row / all-blank-values / note: the outline shows it, the page does not': 'no figure has a value yet, which an outline can’t tell from a list with one (docs/studio-gaps.md)',
  ...whenSet('pavilion / team.grid', 'one person alone stands beside the introduction, in columns of their own', (set) => rows(set.people).filter((p) => has(p.name)).length === 1 && [set.eyebrow, set.heading, set.lead].some(has), [
    'heading: the outline puts it in container, heading, intro, root, the page in container, heading, intro, introColumn, profile, root',
    'lead: the outline puts it in container, intro, lead, root, the page in container, intro, introColumn, lead, profile, root',
    'people.name: the outline puts it in card, container, grid, name, root, the page in card, container, grid, name, profile, profileColumn, root',
    'people.role: the outline puts it in card, container, grid, role, root, the page in card, container, grid, profile, profileColumn, role, root',
    'people.bio: the outline puts it in bio, card, container, grid, root, the page in bio, card, container, grid, profile, profileColumn, root'
  ]),
  ...whenSet('pavilion / pricing.menu', 'the page gathers the items under each category once; the Markdown copy says it with every item', onRows('items', (i) => has(i.category)), [
    'items.category: the outline puts it in board, category, container, group, item, root, the page in category, container, group, root',
    'items.category: the outline shows it, the page does not',
    'items.category: the outline reads not a heading, a list item, the page h3',
    'items.category: the outline reads not a heading, a list item, the page h2'
  ]),
  ...whenSet('pavilion / pricing.menu', 'the page takes an item’s badges apart at the commas between them; the Markdown copy keeps the words whole', onRows('items', (i) => /[,،，、]/.test(String(i.tags))), [
    'items.tags: the outline shows it, the page does not'
  ]),
  'pavilion / pricing.menu / mixed-categories / items.name: the outline reads it before items.name, the page after': 'items of one category stand together on the page wherever the list has them',
  ...whenSet('pavilion / media.gallery', 'a picture that opens larger links to its own file, which is no page to read', onRows('images', (i) => i.action === 'image'), [
    'images.caption: the outline reads not a heading, a list item, the page not a heading, a list item, a link'
  ]),
  'pavilion / media.gallery / no-images / heading: the outline shows it, the page does not': 'no row has a picture yet, which an outline can’t tell from a list with one (docs/studio-gaps.md)',
  ...whenSet('pavilion / media.carousel', 'a picture that opens larger links to its own file, which is no page to read', both((set) => set.expand !== false, onRows('slides', (i) => !leads(i.link))), [
    'slides.caption: the outline reads not a heading, a list item, the page not a heading, a list item, a link'
  ]),
  'pavilion / media.carousel / no-images / heading: the outline shows it, the page does not': 'no row has a picture yet, which an outline can’t tell from a list with one (docs/studio-gaps.md)',
  ...whenSet('pavilion / routes.audience', 'the Things layout alone gives its routes a part of their own, for the space between them', (set) => set.layout === 'things', [
    'items.title: the outline puts it in container, list, root, route, routeTitle, the page in container, list, root, route, routeTitle, thingsList',
    'items.audience: the outline puts it in container, list, root, route, routeAudience, the page in container, list, root, route, routeAudience, thingsList',
    'items.description: the outline puts it in container, list, root, route, routeText, the page in container, list, root, route, routeText, thingsList',
    'items.day: the outline puts it in container, list, root, route, routeFacts, routeWhen, the page in container, list, root, route, routeFacts, routeWhen, thingsList',
    'items.schedule: the outline puts it in container, list, root, route, routeFacts, routeWhen, the page in container, list, root, route, routeFacts, routeWhen, thingsList',
    'items.joining: the outline puts it in container, list, root, route, routeFacts, the page in container, list, root, route, routeFacts, thingsList',
    'items.linkLabel: the outline puts it in container, list, root, route, routeAction, the page in container, list, root, route, routeAction, thingsList'
  ]),
  ...whenSet('pavilion / routes.doors', 'the page sets a day and its hours apart at the comma between them; the Markdown copy keeps the words whole', onRows('items', (i) => /[,\n،、，]/.test(String(i.when))), [
    'items.when: the outline shows it, the page does not',
    'items.when: the outline reads not a heading, a list item, a link, the page not a heading, a list item'
  ]),
  ...whenSet('pavilion / info.panel', 'one fact without a label turns the pairs into a plain list, and an outline can test each fact alone', (set) => rows(set.items).some((i) => has(i.value) && !has(i.label)), [
    'items.label: the outline reads not a heading, the page not a heading, a list item',
    'items.value: the outline reads not a heading, the page not a heading, a list item',
    'items.value: the outline reads not a heading, a link, the page not a heading, a list item, a link'
  ]),
  'waypost / hero.screenshot / * / frameTitle: the page shows it, the outline does not': {
    why: 'the title of the window drawn around the picture is decoration, which an outline leaves out',
    when: (set) => has(set.frameTitle) && (set.frame ?? 'window') === 'window'
  },
  'waypost / site.search / * / suggestions.terms: the page shows it, the outline does not': {
    why: 'a suggestion is a button that runs a search on this page, which a copy of the page can’t',
    when: (set) => rows(set.suggestions).some((r) => has(r.terms))
  },
  'waypost / block.testimonial / * / initials: the page shows it, the outline does not': {
    why: 'the initials stand in for a portrait, which is decoration',
    when: (set) => has(set.initials) && !has((set.portrait as { assetId?: string } | null)?.assetId)
  },
  'waypost / block.stat / value-only / value: the outline puts it in figure, root, the page in figure, root, value':
    'with no label the figure is a paragraph and not a term with its value; a part can be named once, and the section’s usual arrangement names it',
  'waypost / block.stat / value-only / unit: the outline puts it in figure, root, the page in figure, root, unit':
    'with no label the figure is a paragraph and not a term with its value; a part can be named once, and the section’s usual arrangement names it',
  'waypost / pricing.seasons / * / arrivalLabel: the outline puts it in container, facts, item, list, root, the page in container, facts, item, label, list, root': {
    why: 'every figure carries a label; a part can be named once, and the section’s usual arrangement names it',
    when: (set) => has(set.arrivalLabel) && rows(set.items).some((r) => has(r.name) && has(r.arrival))
  },
  'waypost / pricing.seasons / * / rateLabel: the outline puts it in container, facts, item, list, root, the page in container, facts, item, label, list, root': {
    why: 'every figure carries a label; a part can be named once, and the section’s usual arrangement names it',
    when: (set) => has(set.rateLabel) && rows(set.items).some((r) => has(r.name) && has(r.rate))
  },
  'waypost / pricing.seasons / * / secondLabel: the outline puts it in container, facts, item, list, root, the page in container, facts, item, label, list, root': {
    why: 'every figure carries a label; a part can be named once, and the section’s usual arrangement names it',
    when: (set) => has(set.secondLabel) && rows(set.items).some((r) => has(r.name) && has(r.second))
  },
  'waypost / trip.checklist / * / items.group: the outline shows it, the page does not': {
    why: 'a group heads its rows on the page; an outline can’t group a list, so each row says its group (docs/studio-gaps.md)',
    when: (set) => repeated(set.items, 'group', (r) => has(r.name))
  },
  'waypost / trip.departures / * / endLabel: the outline puts it in container, item, list, root, times, the page in container, item, label, list, root, times': {
    why: 'both times carry a label; a part can be named once, and the section’s usual arrangement names it',
    when: (set) => has(set.endLabel) && rows(set.items).some((r) => has(r.name) && has(r.end))
  },
  'waypost / content.schedule / * / items.day: the outline reads h3, a list item, the page h3': {
    why: 'a day heads its run of rows on the page; an outline can’t group a list, so each row says its day (docs/studio-gaps.md)',
    when: (set) => has(set.heading)
  },
  'waypost / content.schedule / * / items.day: the outline shows it, the page does not': {
    why: 'a day heads its run of rows on the page; an outline can’t group a list, so each row says its day (docs/studio-gaps.md)',
    when: (set) => repeated(set.items, 'day', (r) => has(r.time) || has(r.title) || has(r.details) || (set.showPlaces !== false && has(r.place)), (day) => day.toLowerCase())
  },
  'waypost / content.schedule / activities-only / items.day: the outline reads h2, a list item, the page h2':
    'a day heads its run of rows on the page; an outline can’t group a list, so each row says its day (docs/studio-gaps.md)',
  'waypost / hero.plans / * / homes.text: the outline reads it before homes.name, the page after': {
    why: 'the page names every home in its tabs before any plan; the Markdown copy reads each home with its own plan',
    when: (set) => rows(set.homes).filter((r) => pictured(r.plan)).length > 1
  },
  'waypost / hero.plans / unnamed / homes.text: the outline reads it before homes.size, the page after':
    'the page names every home in its tabs before any plan; the Markdown copy reads each home with its own plan',
  'waypost / hero.plans / unnamed / homes.name: the page shows it, the outline does not':
    'a home with no name is called Home and its number, which only the page counts',
  'waypost / hero.plans / one-home / homes.name: the outline puts it in container, name, names, root, stage, the page in container, root, stage':
    'one home has no tab to choose it by, and its name stands under its drawing',
  'waypost / hero.plans / one-home / homes.size: the outline puts it in container, name, names, root, stage, the page in container, root, stage':
    'one home has no tab to choose it by, and its name stands under its drawing',
  'waypost / hero.plans / only-drawing / homes.name: the outline puts it in container, name, names, root, stage, the page in container, root, stage':
    'one home has no tab to choose it by, and its name stands under its drawing',
  'waypost / hero.plans / only-drawing / homes.size: the outline puts it in container, name, names, root, stage, the page in container, root, stage':
    'one home has no tab to choose it by, and its name stands under its drawing',
  'waypost / floorplan.sheet / * / heading: the outline shows it, the page does not': {
    why: 'an outline can’t tell a list whose every row is unfinished from one with something to show (docs/studio-gaps.md)',
    when: (set) => !drawn(set)
  },
  'waypost / floorplan.sheet / * / note: the outline shows it, the page does not': {
    why: 'an outline can’t tell a list whose every row is unfinished from one with something to show (docs/studio-gaps.md)',
    when: (set) => !drawn(set)
  },
  'waypost / floorplan.sheet / empty / eyebrow: the outline shows it, the page does not':
    'an outline can’t tell a list whose every row is unfinished from one with something to show (docs/studio-gaps.md)',
  'waypost / floorplan.sheet / empty / lead: the outline shows it, the page does not':
    'an outline can’t tell a list whose every row is unfinished from one with something to show (docs/studio-gaps.md)',
  'waypost / floorplan.sheet / * / items.label: the outline puts it in container, figure, name, panel, root, the page in container, root, tab, tabs': {
    why: 'the page names every plan in its tabs before any plan; the Markdown copy reads each plan with its own area, words and download',
    when: (set) => (set.layout ?? 'tabs') === 'tabs' && drawn(set) > 1
  },
  'waypost / floorplan.sheet / * / items.area: the outline reads it before items.label, the page after': {
    why: 'the page names every plan in its tabs before any plan; the Markdown copy reads each plan with its own area, words and download',
    when: (set) => (set.layout ?? 'tabs') === 'tabs' && drawn(set) > 1
  },
  'waypost / floorplan.sheet / * / items.caption: the outline reads it before items.label, the page after': {
    why: 'the page names every plan in its tabs before any plan; the Markdown copy reads each plan with its own area, words and download',
    when: (set) => (set.layout ?? 'tabs') === 'tabs' && drawn(set) > 1
  },
  'waypost / floorplan.sheet / picture-download / downloadLabel: the outline reads not a heading, the page not a heading, a link':
    'a picture that opens larger links to its own file, which is no page to read',
  'waypost / floorplan.sheet / no-captions / heading: the outline puts it in container, heading, intro, introLayout, root, titleColumn, the page in container, heading, intro, introLayout, root':
    'with nothing beside it the heading takes the whole width, so the canvas offers no divider there',
  'waypost / floorplan.sheet / file-uses-label / heading: the outline puts it in container, heading, intro, introLayout, root, titleColumn, the page in container, heading, intro, introLayout, root':
    'with nothing beside it the heading takes the whole width, so the canvas offers no divider there',
  'waypost / floorplan.sheet / compare-mixed / heading: the outline puts it in container, heading, intro, introLayout, root, titleColumn, the page in container, heading, intro, introLayout, root':
    'with nothing beside it the heading takes the whole width, so the canvas offers no divider there',
  'waypost / content.pages / pictures-off / items.group: the outline reads not a heading, a list item, the page not a heading':
    'the page first lists its categories as buttons that filter it, which a copy of the page can’t',
  'waypost / content.pages / pictures-off / items.group: the outline puts it in card, category, container, grid, main, root, the page in container, main, root':
    'the page first lists its categories as buttons that filter it, which a copy of the page can’t',
  'waypost / content.pages / plans / items.group: the outline reads not a heading, a list item, the page not a heading':
    'the page first lists its categories as buttons that filter it, which a copy of the page can’t',
  'waypost / content.pages / plans / items.group: the outline puts it in card, category, container, grid, main, root, the page in container, main, root':
    'the page first lists its categories as buttons that filter it, which a copy of the page can’t',
  'waypost / content.pages / long-categories / items.group: the outline reads not a heading, a list item, the page not a heading':
    'the page first lists its categories as buttons that filter it, which a copy of the page can’t',
  'waypost / content.pages / long-categories / items.group: the outline puts it in card, category, container, grid, main, root, the page in container, main, root':
    'the page first lists its categories as buttons that filter it, which a copy of the page can’t',
  'waypost / listing.unit / * / plans.label: the outline reads it 2 times, the page shows it 1': {
    why: 'the page names a plan again beside its description, without an editing mark, when there are several; an outline can’t count a list, so it names the plan there every time',
    when: (set) => rows(set.plans).some((r) => has(r.label) && has(r.caption) && (pictured(r.image) || (set.showDownloads !== false && filed(r) && (has(r.downloadLabel) || has(set.downloadLabel ?? 'Download plan')))))
  },
  'waypost / listing.unit / drawing-removed / plans.label: the outline reads it before details.title, the page after':
    'with several plans the page reads each with its own details; a list can’t be read inside another, so the Markdown copy reads the plans and then the details',
  'waypost / listing.unit / drawing-removed / details.title: the outline shows it, the page does not':
    'a detail of a plan whose drawing is gone shows on none, which an outline can’t tell',
  'waypost / listing.unit / drawing-removed / details.text: the outline shows it, the page does not':
    'a detail of a plan whose drawing is gone shows on none, which an outline can’t tell',
  'waypost / listing.unit / * / plans.label: the outline reads not a heading, the page not a heading, a link': {
    why: 'a picture that opens larger links to its own file, which is no page to read',
    when: (set) => set.openPlans !== false && rows(set.plans).some((r) => pictured(r.image) && has(r.label))
  },
  'waypost / listing.unit / * / plans.area: the outline reads not a heading, the page not a heading, a link': {
    why: 'a picture that opens larger links to its own file, which is no page to read',
    when: (set) => set.openPlans !== false && rows(set.plans).some((r) => pictured(r.image) && has(r.area))
  },
  'waypost / listing.unit / * / downloadLabel: the outline reads not a heading, the page not a heading, a link': {
    why: 'a plan with no file of its own saves its picture, whose address an outline can’t give (docs/studio-gaps.md)',
    when: (set) => set.showDownloads !== false && has(set.downloadLabel ?? 'Download plan') && rows(set.plans).some((r) => pictured(r.image) && !filed(r))
  },
  'waypost / listing.unit / * / images.caption: the outline reads not a heading, the page not a heading, a link': {
    why: 'a picture that opens larger links to its own file, which is no page to read',
    when: (set) => set.openPhotos !== false && rows(set.images).some((r) => pictured(r.image) && has(r.caption))
  },
  'waypost / listing.unit / * / downloadLabel: the outline puts it in container, download, root, the page in container, decision, download, root': {
    why: 'one plan’s download stands with the note under it, and several stand each under its own; an outline can’t count a list, so it is read with its plan',
    when: (set) => set.showDownloads !== false && has(set.downloadLabel ?? 'Download plan') && rows(set.plans).filter((r) => pictured(r.image) || filed(r)).length === 1
  },
  'waypost / listing.unit / * / downloadLabel: the outline reads it before details.title, the page after': {
    why: 'one plan’s download stands with the note under it, and several stand each under its own; an outline can’t count a list, so it is read with its plan',
    when: (set) => set.showDownloads !== false && has(set.downloadLabel ?? 'Download plan') && rows(set.plans).filter((r) => pictured(r.image) || filed(r)).length === 1 && rows(set.details).some((r) => has(r.title))
  },
  'waypost / listing.unit / no-detail / downloadLabel: the outline reads it before planNote, the page after':
    'one plan’s download stands with the note under it, and several stand each under its own; an outline can’t count a list, so it is read with its plan',
  'waypost / listing.unit / all-plans / plans.label: the outline reads it before details.title, the page after':
    'with several plans the page reads each with its own details; a list can’t be read inside another, so the Markdown copy reads the plans and then the details',
  'waypost / listing.unit / moved-plans / plans.label: the outline reads it before details.title, the page after':
    'with several plans the page reads each with its own details; a list can’t be read inside another, so the Markdown copy reads the plans and then the details',
  'waypost / listing.unit / plan-files / plans.label: the outline reads it before details.title, the page after':
    'with several plans the page reads each with its own details; a list can’t be read inside another, so the Markdown copy reads the plans and then the details',
  'waypost / listing.unit / one-picture / items.group: the outline reads h2, a list item, the page h2':
    'a group heads its rows on the page; an outline can’t group a list, so each row says its group (docs/studio-gaps.md)',
  'waypost / listing.unit / full-list / items.group: the outline reads h2, a list item, the page h2':
    'a group heads its rows on the page; an outline can’t group a list, so each row says its group (docs/studio-gaps.md)',
  'waypost / listing.unit / full-list / items.group: the outline shows it, the page does not':
    'a group heads its rows on the page; an outline can’t group a list, so each row says its group (docs/studio-gaps.md)',
  'waypost / listing.unit / incomplete / details.title: the outline shows it, the page does not':
    'a detail whose reference no drawing gives shows on none, which an outline can’t tell',
  'waypost / listing.unit / incomplete / details.text: the outline shows it, the page does not':
    'a detail whose reference no drawing gives shows on none, which an outline can’t tell',
  'waypost / listing.unit / incomplete / plans.label: the page shows it, the outline does not':
    'a plan with no name is called Plan and its number, which only the page counts'
};

/** Differences only a cleared field makes, each as the line it is found as, and why. */
const CLEARED: Record<string, string> = {
  ...SOLWAY_CLEARED,
  'foundation / tabs.showcase / tabs.heading cleared / tabs.copy: the outline reads it before tabs.label, the page after':
    'the page lists every tab before its panels; the copy reads each label with what it opens',
  // All three show only while the words are the switch's own: another word would be one the page never shows.
  ...Object.fromEntries(
    ['monthly', 'annual'].flatMap((period) =>
      [
        'the outline reads not a heading, a list item, the page not a heading',
        'the outline puts it in container, grid, plan, root, the page in container, option, root, switch',
        'the outline shows it, the page does not'
      ].map((line) => [
        `foundation / pricing.toggle / ${period}Label cleared / @md-${period}-name-fallback: ${line}`,
        'the switch names the period once; the copy names it with each price'
      ])
    )
  ),
  'foundation / block.facts / items.value cleared / @md-none: the outline puts it in list, root, row, the page in root, row':
    'only the grid has columns, so only there is the list a part'
};

/** What Foundation's lists of posts show unlike their outlines once a site has posts, and why. Each needs `when`. */
const GROUPS = ['spread', 'leadStory', 'indexSide', 'list'];
const withoutGroups = (parts: string) => parts.split(', ').filter((part) => !GROUPS.includes(part)).join();
const opening = (set: Settings) => set.layout === 'featured' && set.headingLevel === 'h1';
const WITH_POSTS: { why: string; is: (problem: string) => boolean; when: (set: Settings) => boolean }[] = [
  {
    why: 'a page opening on its newest post groups its words, that post and the rest in parts no other layout has',
    is: (problem) => {
      const [, outline, page] = /: the outline puts it in (.*), the page in (.*)$/.exec(problem) ?? [];
      return outline !== undefined && withoutGroups(outline) === withoutGroups(page);
    },
    when: () => true
  },
  { why: 'the newest post opens that page by itself, outside the list', is: (problem) => /^items\.\w+: the outline reads (.*), a list item(.*), the page \1\2$/.test(problem), when: opening },
  {
    why: 'Featured first lists the posts after the newest by their titles, which an outline can’t ask of a layout',
    is: (problem) => problem === 'items.excerpt: the outline shows it, the page does not',
    when: (set) => set.layout === 'featured'
  }
];

const previous = { packs: listThemes(), kept: keptReleases() };
const packs = new Map<string, ThemePack>();
beforeAll(() => {
  for (const t of THEMES.filter((t) => Object.hasOwn(HELD, t.id))) packs.set(t.id, asPublished(packOf(t, root).pack));
  registerPacks([...packs.values()]);
});
afterAll(() => registerPacks(previous.packs, previous.kept));

const has = (value: unknown) => typeof value === 'string' && value.trim() !== '';
/** Whether a link goes somewhere, and whether a session's links hold a person's own page. */
const leads = (link: unknown) => has((link as { target?: unknown } | undefined)?.target);
const namesPerson = (links: unknown, person: Settings) => leads(person.link) && JSON.stringify(links ?? '').includes(JSON.stringify((person.link as Settings).target));

const filed = (r: Settings) => leads(r.downloadLink);
/** How many plans the plan sheet draws: one with a drawing, or a file with words for its link. */
const drawn = (set: Settings) =>
  rows(set.items).filter((r) => pictured(r.image) || (filed(r) && (has(r.downloadLabel) || has(set.downloadLabel ?? 'Download plan')))).length;
/** Whether two rows that show, one after the other, name the same day or group, so the page names it once. */
const repeated = (value: unknown, key: string, shows: (r: Settings) => boolean, name = (words: string) => words) =>
  rows(value).filter(shows).some((r, i, all) => i > 0 && has(r[key]) && name(String(r[key]).trim()) === name(String(all[i - 1][key] ?? '').trim()));

/** What the placement of the case `name` of `component` sets. */
function settingsOf(project: OutlineProject, component: string, name: string): Settings {
  const page = project.state.pages[project.cases.find((c) => c.component === component && c.name === name)!.pageId];
  const node = page.nodes[page.rootIds[0]] as { props: Settings; variants?: Settings; slots?: Settings };
  // `$props` keeps a property a variant shares its name with.
  return { ...node.props, ...node.variants, slots: node.slots, $props: node.props };
}

/** The line `f` is accepted as: its own, or its section's for every case set as its case in `project` is. */
const acceptedAs = (f: OutlineFinding, project: OutlineProject) =>
  [findingLine(f), findingLine({ ...f, case: '*' })].find((line) => {
    const accepted = Object.hasOwn(ACCEPTED, line) ? ACCEPTED[line] : undefined;
    return accepted !== undefined && (typeof accepted === 'string' || accepted.when(settingsOf(project, f.component, f.case), f.keys));
  });

/** The findings for `project`, not accepted, as lines. */
async function check(theme: string, project: OutlineProject): Promise<string[]> {
  return (await outlineFindings(theme, project)).filter((f) => !acceptedAs(f, project)).map(findingLine);
}

/** Solway's `id` as it comes, placed once for each of `cases` with those rows in its list `prop`, blank but for what they say, and what `more` adds. */
function withRows(id: string, prop: string, cases: Record<string, Settings[]>, more: (name: string) => { props?: Settings; variants?: Record<string, string> } = () => ({})): OutlineProject {
  const project = outlineProject(root, packs.get('solway')!, [id], { [id]: ['default'] });
  const [first] = project.cases.splice(0);
  const list = packs.get('solway')!.components.find((c) => c.componentId === id)!.properties[prop] as { fields: Record<string, { type: string }> };
  const blank = Object.fromEntries(Object.entries(list.fields).flatMap(([field, { type }]) => (Object.hasOwn(EMPTY, type) ? [[field, EMPTY[type]]] : [])));
  for (const [name, rows] of Object.entries(cases)) {
    const pageId = `${first.pageId}${name}`;
    const page = structuredClone(project.state.pages[first.pageId]);
    const node = page.nodes[page.rootIds[0]] as InstanceNode;
    node.props = { ...node.props, ...more(name).props, [prop]: rows.map((row) => ({ ...blank, ...row })) };
    node.variants = { ...node.variants, ...more(name).variants };
    project.state.pages[pageId] = { ...page, id: pageId, route: `/${pageId.toLowerCase()}/` };
    project.state.site.pageOrder.push(pageId);
    project.cases.push({ ...first, name, pageId });
  }
  return project;
}

/** `theme`, Broadsheet by default, with its Split hero changed by `change`, registered as published in its place for `run`. */
async function withHero(change: (def: ComponentDefinition) => void, run: (pack: ThemePack) => Promise<void>, theme = 'broadsheet') {
  const original = packs.get(theme)!;
  const pack: ThemePack = {
    ...original,
    components: original.components.map((c) => {
      if (c.componentId !== 'hero.split') return c;
      const def = structuredClone(c);
      change(def);
      return def;
    })
  };
  registerPacks([...[...packs.values()].filter((p) => p !== original), pack]);
  try {
    await run(pack);
  } finally {
    registerPacks([...packs.values()]);
  }
}

/** The outline node with `id`, and the list of children it is in. */
function nodeOf(def: ComponentDefinition, id: string): { node: OutlineNode; siblings: OutlineNode[] } {
  const find = (n: OutlineNode, siblings: OutlineNode[]): ReturnType<typeof nodeOf> | undefined =>
    n.id === id ? { node: n, siblings } : 'children' in n ? n.children.map((c) => find(c, n.children)).find(Boolean) : undefined;
  const found = find(def.outline!.root, []);
  if (!found) throw new Error(`${def.componentId}'s outline has no node ${id}.`);
  return found;
}

/** A copy of the case `name` in `project`, its placement hiding the part `part` at every size: added to the project. */
function hidingPart(project: OutlineProject, name: string, part: string): string {
  const c = project.cases.find((x) => x.name === name)!;
  const page = structuredClone(project.state.pages[c.pageId]);
  const node = page.nodes[page.rootIds[0]] as { overrides?: Record<string, unknown> };
  node.overrides = { ...node.overrides, [part]: { base: { hidden: true } } };
  const pageId = `${c.pageId}hidden`;
  project.state.pages[pageId] = { ...page, id: pageId, route: `${page.route}hidden/` };
  project.state.site.pageOrder.push(pageId);
  project.cases.push({ ...c, name: `${name}-${part}-hidden`, pageId });
  return pageId;
}

/** The section placed alone on `pageId`. */
function instanceOf(project: OutlineProject, pageId: string): InstanceNode {
  const page = project.state.pages[pageId];
  return page.nodes[page.rootIds[0]] as InstanceNode;
}

/** Adds a copy of the project's first case with `props` changed. */
function addCase(project: OutlineProject, name: string, props: (now: Settings) => Settings): string {
  const [first] = project.cases;
  const pageId = `${first.pageId}x${project.cases.length}`;
  const page = structuredClone(project.state.pages[first.pageId]);
  const node = page.nodes[page.rootIds[0]] as InstanceNode;
  node.props = { ...node.props, ...props(node.props) } as InstanceNode['props'];
  project.state.pages[pageId] = { ...page, id: pageId, route: `/${pageId.toLowerCase()}/` };
  project.state.site.pageOrder.push(pageId);
  project.cases.push({ ...first, name, pageId });
  return pageId;
}

/** What an owner leaves of a property or a field by clearing it. */
const EMPTY: Settings = { string: '', text: '', richtext: [], link: { type: 'none', target: '' }, list: [] };

/** A section's defaults, and again with each one thing cleared, and at another heading level where it has one. */
function cleared(theme: string, id: string): OutlineProject {
  const names = outlineProject(root, packs.get(theme)!, [id]).cases.map((c) => c.name);
  const project = outlineProject(root, packs.get(theme)!, [id], { [id]: [names.includes('default') ? 'default' : names[0]] });
  const def = packs.get(theme)!.components.find((c) => c.componentId === id)!;
  const { props } = instanceOf(project, project.cases[0].pageId);
  for (const [key, schema] of Object.entries(def.properties)) {
    if (Object.hasOwn(EMPTY, schema.type)) addCase(project, `${key} cleared`, () => ({ [key]: structuredClone(EMPTY[schema.type]) }));
    // A list the site's entries fill holds no rows of its own to clear.
    if (schema.type !== 'list' || !Array.isArray(props[key])) continue;
    for (const [field, { type }] of Object.entries(schema.fields))
      if (Object.hasOwn(EMPTY, type)) addCase(project, `${key}.${field} cleared`, (now) => ({ [key]: rows(now[key]).map((row, i) => (i ? row : { ...row, [field]: structuredClone(EMPTY[type]) })) }));
  }
  if (def.properties.headingLevel) {
    addCase(project, 'at Heading 4', () => ({ headingLevel: 'h4' }));
    const untitledAt = CLEARING[theme].untitledAt ?? 'h4';
    addCase(project, `at Heading ${untitledAt.slice(1)} with no heading`, () => ({ headingLevel: untitledAt, heading: '' }));
  }
  return project;
}

describe('section outlines read as their sections render', () => {
  it('lists only sections their themes read through an outline', () => {
    for (const [theme, ids] of Object.entries(HELD)) {
      const outlined = outlinedComponents(packs.get(theme)!).map((c) => c.componentId);
      expect(ids.filter((id) => !outlined.includes(id)), theme).toEqual([]);
    }
    const held = Object.entries(HELD).flatMap(([theme, ids]) => ids.map((id) => `${theme} / ${id} / `));
    expect(new Set(held).size).toBe(held.length);
    expect(Object.keys(ACCEPTED).filter((k) => !held.some((h) => k.startsWith(h)))).toEqual([]);
    // Every section of Solway's with an outline is held, its store's aside.
    expect([...HELD.solway].sort()).toEqual(outlinedComponents(packs.get('solway')!).map((c) => c.componentId).filter((id) => !id.startsWith('shop.')).sort());
    // An outline of a section's buttons alone is not read as its outline.
    expect(outlinedComponents(packs.get('broadsheet')!).map((c) => c.componentId)).not.toContain('pricing.compare');
  });

  it.each(Object.entries(HELD).flatMap(([theme, ids]) => ids.map((id) => ({ theme, id }))))('$theme $id', async ({ theme, id }) => {
    const project = outlineProject(root, packs.get(theme)!, [id]);
    expect(project.cases.length).toBeGreaterThan(1);
    // Every case is read through its outline, and its defaults read something.
    for (const c of project.cases) expect(outlineReads(project.state, c.pageId), c.name).toBeDefined();
    const first = outlineReads(project.state, project.cases.find((c) => c.name === 'default')!.pageId)!;
    if (EMPTY_AT_FIRST.includes(`${theme} / ${id}`)) expect(first).toEqual([]);
    else expect(first.length).toBeGreaterThan(0);
    const found = await outlineFindings(theme, project);
    expect(found.filter((f) => !acceptedAs(f, project)).map(findingLine)).toEqual([]);
    // An accepted difference that no longer shows is taken out.
    const used = new Set(found.map((f) => acceptedAs(f, project)));
    for (const key of Object.keys(ACCEPTED).filter((k) => k.startsWith(`${theme} / ${id} / `))) expect(used, key).toContain(key);
  });

  // An owner clears one thing at a time: a property, a list, a field of the first row. And a section stands at another
  // heading level, with its heading and without, where a title's level is told from one written into the outline.
  it.each(Object.entries(CLEARING).flatMap(([theme, { ids }]) => ids.map((id) => ({ theme, id }))))('$theme $id still reads alike with any one thing cleared, at any heading level', async ({ theme, id }) => {
    const { over, noLevel, levelsDiffer } = CLEARING[theme];
    const project = cleared(theme, id);
    const { properties } = packs.get(theme)!.components.find((c) => c.componentId === id)!;
    if (noLevel) expect(Object.hasOwn(properties, 'headingLevel')).toBe(!noLevel.includes(id));
    expect(project.cases.length).toBeGreaterThan(over);
    let found = await outlineFindings(theme, project);
    if (levelsDiffer?.includes(id)) {
      // Its differences at Heading 4 are those it has at its own level, as many levels further down.
      const down = 4 - Number(String(settingsOf(project, id, 'default').headingLevel).slice(1));
      const problems = (name: string, by = 0) => found.filter((f) => f.case === name).map((f) => f.problem.replace(/\bh([1-6])\b/g, (_, l) => `h${Number(l) + by}`)).sort();
      expect(problems('default').length).toBeGreaterThan(0);
      expect(problems('at Heading 4')).toEqual(problems('default', down));
      expect(problems('at Heading 4 with no heading')).toEqual(problems('heading cleared', down));
      found = found.filter((f) => !f.case.startsWith('at Heading 4'));
    }
    // What CLEARED lists for it, all of it, and nothing else.
    const known = Object.keys(CLEARED).filter((line) => line.startsWith(`${theme} / ${id} / `));
    expect(found.filter((f) => !acceptedAs(f, project)).map(findingLine).sort()).toEqual(known.sort());
  });

  it('reads a blog’s cards as the page draws them, on a site that has entries', async () => {
    // The project above has no entries, so its blog sections draw none. This one is a kit's, each section on a page alone.
    const pack = packs.get('solway')!;
    const state = createStarterState('solway-salon', 'Mill Yard', false, pack.id);
    const project: OutlineProject = { state, cases: [] };
    const everything = { showDate: true, showAuthor: true, showCategories: true, showExcerpt: true, archiveLabel: 'All notes', archiveLink: { type: 'url', target: 'https://example.com/notes' } };
    for (const component of ['blog.posts', 'blog.featured']) {
      const page = Object.values(state.pages).find((p) => Object.values(p.nodes).some((n) => n.kind === 'instance' && n.definitionId === `solway.${component}`))!;
      const node = Object.values(page.nodes).find((n): n is InstanceNode => n.kind === 'instance' && n.definitionId === `solway.${component}`)!;
      for (const [name, props] of Object.entries({ titled: { heading: 'From the chair' }, untitled: { heading: '' } })) {
        const pageId = `${component.replace('.', '')}${name}`;
        state.pages[pageId] = { ...structuredClone(page), id: pageId, route: `/${pageId}/`, rootIds: [node.id], nodes: { [node.id]: { ...structuredClone(node), props: { ...node.props, ...everything, ...props } } } };
        state.site.pageOrder.push(pageId);
        project.cases.push({ component, name, pageId });
        const read = new Set(outlineReads(state, pageId)!.map((r) => fieldOf(r.key)));
        expect([...read], name).toEqual(expect.arrayContaining(['items.category', 'items.title', 'items.dateLabel', 'items.byline', 'items.excerpt']));
      }
    }
    // The whole card is the page's link; the copy links its title.
    const findings = (await outlineFindings('solway', project)).filter((f) => !/^items\.(category|dateLabel|byline|excerpt): the outline reads (not a heading.*), the page \2, a link$/.test(f.problem));
    expect(findings.map(findingLine)).toEqual([]);
    // The posts, each to its own page, then the way to them all.
    const { pageId } = project.cases[0];
    const targets = [...documentMarkdown(state, { kind: 'page', pageId }, '/').matchAll(/\]\(([^)]*)\)/g)].map((m) => m[1]);
    expect(targets).toEqual(['./notes/how-short-is-a-trim/', './notes/two-pictures-of-your-colour/', './notes/planning-occasion-hair/', 'https://example.com/notes']);
  });

  it.each([
    ['content.schedule', ['time', 'title', 'details', 'place', 'level', 'format']],
    ['pricing.menu', ['name', 'price', 'duration', 'tags', 'description']]
  ])('solway %s reads a row’s link while any one of its words is left, as the page draws it', async (id, fields) => {
    const link = { linkLabel: 'Ask about it', link: { type: 'url', target: 'https://example.com/ask' } };
    const project = withRows(id, 'items', Object.fromEntries([...fields, ''].map((field) => [field || 'nothing', [{ id: 'kept', ...link, ...(field ? { [field]: 'Ten' } : {}) }]])));
    for (const c of project.cases) expect(outlineReads(project.state, c.pageId)!.filter((r) => r.words === link.linkLabel).length, c.name).toBe(c.name === 'nothing' ? 0 : 1);
    expect((await check('solway', project)).filter((line) => !line.includes(' / nothing / '))).toEqual([]);
  });

  it('solway pricing.toggle names the period of a price given in a note alone', async () => {
    const plans = [{ id: 'one', name: 'One to one', monthlyPrice: '', monthlyNote: 'Ask for a price.', annualPrice: '', annualNote: 'Paid in two parts.' }];
    const project = withRows('pricing.toggle', 'plans', { named: plans, unnamed: plans }, (name) => ({ props: name === 'named' ? { monthlyLabel: 'Each month', annualLabel: 'Each year' } : { monthlyLabel: '', annualLabel: '' }, variants: { period: 'both' } }));
    const said = project.cases.map((c) => outlineReads(project.state, c.pageId)!.map((r) => r.words).slice(-4));
    expect(said).toEqual([['Each month', 'Ask for a price.', 'Each year', 'Paid in two parts.'], ['Monthly', 'Ask for a price.', 'Annual', 'Paid in two parts.']]);
    expect(await check('solway', project)).toEqual([]);
  });

  // The cases above stand on a site with no posts. The journal's own are what an owner's list shows.
  it.each(['blog.featured', 'blog.posts'])('foundation %s reads a site’s posts as it shows them, their titles at the level drawn', async (id) => {
    const state = createStarterState('journal', 'Millbrook Interiors', false, 'foundation');
    const { cases } = componentProject(root, packs.get('foundation')!, 'foundation', id, { state });
    const project: OutlineProject = { state, cases: cases.map((c) => ({ ...c, component: id })) };
    const first = outlineReads(state, project.cases.find((c) => c.name === 'default')!.pageId)!;
    expect(first.length).toBeGreaterThan(3);
    const found = await outlineFindings('foundation', project);
    const kept = (f: OutlineFinding) => WITH_POSTS.some(({ is, when }) => is(f.problem) && when(settingsOf(project, id, f.case)));
    expect(found.filter((f) => !kept(f)).map(findingLine)).toEqual([]);
  });

  it('says when the outline reads the same words more often than the page shows them', () => {
    const page = pageReads('<section><p data-so-text="plans.badge#a">Most asked for</p></section>');
    const [once] = page.marked;
    expect(differences([once], page)).toEqual([]);
    expect(differences([once, once], page)).toEqual(['plans.badge: the outline reads it 2 times, the page shows it 1']);
  });

  it('reads nothing in a section that hides itself, and all of one that hides only a panel', () => {
    const page = (root: string, panel: string) => pageReads(`<section class="so-part--root x"${root}><h2 data-so-text="heading">Menus</h2><div class="so-part--panel"${panel}><p data-so-text="lead">Dinner</p></div></section>`);
    expect([...page('', '').fields]).toEqual(['heading', 'lead']);
    expect([...page('', ' hidden=""').fields]).toEqual(['heading', 'lead']);
    expect(page(' hidden=""', '')).toMatchObject({ marked: [], runs: [] });
  });

  // Sections whose other cases differ in ways the outline cannot say, held for what each of these cases hides.
  it.each([
    ['content.pages', 'whole-prints', 'items.description', 'its descriptions are turned off'],
    ['media.detail', 'missing-image', 'caption', 'there is no picture for it'],
    ['faq.list', 'unfinished-answers', 'items.question', 'an answer or a question is not written yet'],
    ['blog.posts', 'no-matches', 'lead', 'the empty note stands in its place'],
    ['hero.screenshot', 'named-caption', 'captionTitle', 'the work has no page, and its name still shows']
  ])('mullion %s %s leaves %s as the page has it: %s', async (id, name, field) => {
    const project = outlineProject(root, packs.get('mullion')!, [id]);
    expect(project.cases.map((c) => c.name)).toContain(name);
    const lines = (await outlineFindings('mullion', project)).map(findingLine);
    expect(lines.filter((l) => l.startsWith(`mullion / ${id} / ${name} / ${field}: the `) && !l.includes('puts it in'))).toEqual([]);
  });

  // Sections whose layouts name other parts around the same words, held for everything but those names.
  it.each<[string, Record<string, string>]>([
    ['intro.page', {}],
    ['hero.split', {}],
    ['contact.areas', {}],
    ['content.scope', { 'purlin / content.scope / cleared-rows / excludedHeading: the outline shows it, the page does not': BLANK_ROWS }],
    ['tabs.showcase', { 'purlin / tabs.showcase / single-title / tabs.label: the outline shows it, the page does not': 'a tab alone that repeats its panel’s title shows it once' }]
  ])('purlin %s reads the words the page shows, as the same headings and links, whatever its layout', async (id, known) => {
    expect(packs.get('purlin')!.components.find((c) => c.componentId === id)!.properties).toHaveProperty('headingLevel');
    const project = outlineProject(root, packs.get('purlin')!, [id]);
    const lines = async (p: typeof project) => (await outlineFindings('purlin', p)).map(findingLine).filter((l) => !l.includes(': the outline puts it in '));
    expect(await lines(project)).toEqual(Object.keys(known));
    // Its defaults with one thing cleared: a list left with one blank row is the limit already named.
    const blank = 'purlin / content.scope / excluded.text cleared / excludedHeading: the outline shows it, the page does not';
    expect((await lines(cleared('purlin', id))).filter((l) => l !== blank)).toEqual([]);
  });

  // What an owner leaves when the rest of a row, or of a section, is cleared. Each reads the same on the page.
  const NONE = { type: 'none', target: '' };
  it.each<[id: string, what: string, props: Settings, says: string[], leaves: string[]]>([
    ['pricing.toggle', 'keeps the badge of a package with one yearly price and no name', { plans: [{ id: 'a', name: '', monthlyPrice: '', annualPrice: '$880', badge: 'For the summer', features: [] }] }, ['For the summer', '$880'], []],
    ['pricing.plans', 'keeps the badge of a package that only has a description', { plans: [{ id: 'a', name: '', price: '', badge: 'Ask first', description: 'Priced once seen.', features: [] }] }, ['Ask first', 'Priced once seen.'], []],
    ['features.bento', 'keeps its heading over a lead card with a description alone', { heading: 'What we do', items: [], featuredTitle: '', featuredDescription: 'Every repair is tested.' }, ['What we do', 'Every repair is tested.'], []],
    ['pricing.plans', 'keeps the badge of a package that only has features', { plans: [{ id: 'a', name: '', price: '', badge: 'Ask first', features: [{ type: 'p', spans: [{ text: 'Every tap checked.' }] }] }] }, ['Ask first', 'Every tap checked.'], []],
    ['pricing.plans', 'keeps the badge of a package that only has a price note', { plans: [{ id: 'a', name: '', price: '', badge: 'Ask first', priceNote: 'Agreed on the day.', features: [] }] }, ['Ask first', 'Agreed on the day.'], []],
    ['pricing.plans', 'keeps the badge of a package that only has an action', { plans: [{ id: 'a', name: '', price: '', features: [], badge: 'By appointment', actionLabel: 'Ask for a day', actionLink: { type: 'url', target: 'https://example.com/book' } }] }, ['By appointment', '[Ask for a day](https://example.com/book)'], []],
    ['pricing.toggle', 'keeps the badge of a package that only has an action', { plans: [{ id: 'a', name: '', monthlyPrice: '', annualPrice: '', features: [], badge: 'By appointment', actionLabel: 'Ask for a day', actionLink: { type: 'url', target: 'https://example.com/book' } }] }, ['By appointment', '[Ask for a day](https://example.com/book)'], []],
    ['pricing.toggle', 'drops the badge of a package whose action leads nowhere', { plans: [{ id: 'a', name: 'Yearly check', badge: '' }, { id: 'b', name: '', monthlyPrice: '', annualPrice: '', features: [], badge: 'By appointment', actionLabel: 'Ask for a day', actionLink: NONE }] }, ['Yearly check'], ['By appointment']],
    ['features.bento', 'keeps its heading over a lead card with an action alone', { heading: 'What we do', eyebrow: 'On the van', lead: 'Most jobs in one visit.', items: [], featuredTitle: '', featuredDescription: '', featuredLinkLabel: 'Ask for a day', featuredLink: { type: 'url', target: 'https://example.com/book' } }, ['What we do', 'On the van', 'Most jobs in one visit.', '[Ask for a day](https://example.com/book)'], []],
    ['features.bento', 'drops its heading with a lead card whose action leads nowhere', { heading: 'What we do', items: [], featuredTitle: '', featuredDescription: '', featuredLinkLabel: 'Ask for a day', featuredLink: NONE }, [], ['What we do']],
    ['pricing.plans', 'drops a badge beside an address with no label', { plans: [{ id: 'a', name: 'Yearly check', badge: '' }, { id: 'b', name: '', price: '', features: [], badge: 'By appointment', actionLabel: '', actionLink: { type: 'url', target: 'https://example.com/book' } }] }, ['Yearly check'], ['By appointment']],
    ['media.before-after', 'drops its action with the comparison', { before: { assetId: null, alt: '' }, after: { assetId: null, alt: '' }, beforeNote: 'Bare boards.', afterNote: '', actionLabel: 'See the loft', actionLink: { type: 'url', target: 'https://example.com/loft' } }, [], ['See the loft', 'Bare boards.']],
    ['media.before-after', 'keeps its action beside two descriptions', { before: { assetId: null, alt: '' }, after: { assetId: null, alt: '' }, beforeNote: 'Bare boards.', afterNote: 'A bedroom.', actionLabel: 'See the loft', actionLink: { type: 'url', target: 'https://example.com/loft' } }, ['Bare boards.', 'A bedroom.', '[See the loft](https://example.com/loft)'], []],
    ['block.download', 'drops its heading with its last file', { heading: 'Price lists', files: [] }, [], ['Price lists']],
    ['pricing.menu', 'names no category for a row with nothing else in it', { items: [{ id: 'a', category: 'Drains', name: '', price: '', description: '', tags: '' }, { id: 'b', category: 'Hot water', name: '', price: '$90', description: '', tags: '' }] }, ['Hot water', '$90'], ['Drains']],
    ['content.schedule', 'names no day for a row with nothing else in it', { items: [{ id: 'a', day: 'Sunday', time: '', title: '', details: '', place: '', link: NONE }, { id: 'b', day: 'Monday', time: '', title: '', details: '', place: 'The yard', link: NONE }] }, ['Monday', 'The yard'], ['Sunday']],
    ['tabs.showcase', 'names no tab with nothing to open', { tabs: [{ id: 'a', label: 'Kitchen', heading: '', copy: [], image: { assetId: null, alt: '' }, actionLabel: '', actionLink: NONE }, { id: 'b', label: 'Bathroom', heading: 'Taps and tiles', copy: [], image: { assetId: null, alt: '' }, actionLabel: '', actionLink: NONE }] }, ['Taps and tiles'], ['Kitchen']],
    ['tabs.showcase', 'names a tab that only has an action', { tabs: [{ id: 'a', label: 'Kitchen', heading: 'Taps and tiles', copy: [], image: { assetId: null, alt: '' }, actionLabel: '', actionLink: NONE }, { id: 'b', label: 'Book', heading: '', copy: [], image: { assetId: null, alt: '' }, actionLabel: 'Call us', actionLink: { type: 'tel', target: '+15550100142' } }] }, ['Kitchen', 'Book', '[Call us](tel:+15550100142)'], []]
  ])('purlin %s %s', async (id, _what, props, says, leaves) => {
    const project = outlineProject(root, packs.get('purlin')!, [id], { [id]: ['default'] });
    const pageId = addCase(project, 'left', () => props);
    const md = documentMarkdown(project.state, { kind: 'page', pageId }, '/');
    const rendered = await renderCases({ state: project.state, cases: [{ name: 'left', pageId }] });
    try {
      const html = rendered.html(0);
      const page = html.slice(html.indexOf('<main')).replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]*>/g, ' ');
      for (const copy of says) {
        expect(md).toContain(copy);
        expect(page).toContain(/^\[(.*)\]\(/.exec(copy)?.[1] ?? copy);
      }
      for (const copy of leaves) for (const where of [md, page]) expect(where).not.toContain(copy);
    } finally {
      rendered.dispose();
    }
  });

  it('purlin writes every line of its prices and hours into the Markdown copy, each with its category or day', () => {
    const project = outlineProject(root, packs.get('purlin')!, ['pricing.menu', 'content.schedule'], { 'pricing.menu': ['default'], 'content.schedule': ['default'] });
    for (const [i, group, fields] of [[0, 'category', ['name', 'price', 'description', 'tags']], [1, 'day', ['time', 'title', 'details', 'place']]] as const) {
      const { pageId } = project.cases[i];
      const page = project.state.pages[pageId];
      const md = documentMarkdown(project.state, { kind: 'page', pageId }, '/');
      const items = (page.nodes[page.rootIds[0]] as InstanceNode).props.items as Array<Record<string, string>>;
      expect(items.length).toBeGreaterThan(1);
      const lines = md.split('\n').map((l) => l.replace(/^\s*(?:-|\d+\.)?\s+/, ''));
      let at = -1;
      for (const item of items)
        for (const words of [`**${item[group]}**`, ...fields.map((f) => item[f])].filter(Boolean)) {
          at = lines.indexOf(words, at + 1);
          expect(at, words).toBeGreaterThan(-1);
        }
    }
  });

  it('reads the words the Markdown copy writes, in its order', () => {
    let read = 0;
    // Its escapes, which are of punctuation alone, and the backslash it breaks a line with.
    const squeeze = (s: string) => s.replace(/\\(?=[!-/:-@[-`{-~]|\n)/g, '').replace(/\s+/g, '');
    // The Markdown's own marks at the start of a line (headings, list and checklist items, quotes, nested) and its bold
    // item titles.
    const unmarked = (md: string) => md.replace(/^(?:[ \t]*(?:#{1,6}|[-*+](?:[ \t]+\[[ xX]\])?|\d+[.)]|>)[ \t]+)+/gm, '').replace(/\*\*/g, '');
    const words = (state: ProjectState, pageId: string) => {
      // The page's body: past its title, which a section's heading could otherwise be found in.
      const md = squeeze(unmarked(documentMarkdown(state, { kind: 'page', pageId }, '/').replace(/^# [^\n]*\n/, '')));
      let at = 0;
      const reads = outlineReads(state, pageId)!;
      read += reads.length;
      // Rich text is the author's, written with Markdown's marks inside it: the outline's own words are what it holds in place.
      return reads.flatMap((r) => {
        if (r.rich) return [];
        const found = md.indexOf(squeeze(r.words), at);
        if (found < 0) return [`${r.key} after ${md.slice(Math.max(0, at - 30), at)}`];
        at = found + squeeze(r.words).length;
        return [];
      });
    };
    for (const [theme, ids] of Object.entries(HELD)) {
      const project = outlineProject(root, packs.get(theme)!, ids);
      for (const c of project.cases) expect(words(project.state, c.pageId), `${theme} / ${c.component} / ${c.name}`).toEqual([]);
    }
    expect(read).toBeGreaterThan(100);
  });

  it('leaves out what a part the placement hides holds, on the page and in the outline', async () => {
    const project = outlineProject(root, packs.get('broadsheet')!, ['hero.split'], { 'hero.split': ['editorial-label'] });
    const pageId = hidingPart(project, 'editorial-label', 'content');
    expect(outlineReads(project.state, pageId)!.map((r) => r.key)).toEqual(['caption']);
    expect(await check('broadsheet', project)).toEqual([]);
  });

  // Foundation's Visit section moves its address over the hours once a picture or map fills its location. It is still
  // the Location part there, so hiding either part takes the same words off the page and out of the Markdown copy.
  it.each([
    { name: 'default', part: 'place', kept: ['hoursHeading'], gone: ['heading', 'address', 'access'] },
    { name: 'default', part: 'schedule', kept: ['heading', 'address', 'access'], gone: ['hoursHeading'] },
    { name: 'entrance', part: 'place', kept: ['hoursHeading'], gone: ['heading', 'address', 'access'] },
    { name: 'entrance', part: 'schedule', kept: ['heading', 'address', 'access'], gone: ['hoursHeading'] }
  ])('hides the address of a visit with its location, never with its hours: $name without its $part', async ({ name, part, kept, gone }) => {
    const project = outlineProject(root, packs.get('foundation')!, ['contact.visit'], { 'contact.visit': [name] });
    const read = outlineReads(project.state, hidingPart(project, name, part))!.map((r) => r.key);
    expect(read).toEqual(expect.arrayContaining(kept));
    expect(read.filter((key) => gone.includes(key))).toEqual([]);
    expect(await check('foundation', project)).toEqual([]);
  });

  it('reads a button only while it leads somewhere', () => {
    const project = outlineProject(root, packs.get('broadsheet')!, ['hero.split'], { 'hero.split': ['filled', 'no-link'] });
    const keys = (name: string) => outlineReads(project.state, project.cases.find((c) => c.name === name)!.pageId)!.map((r) => r.key);
    expect(keys('filled')).toContain('primaryLabel');
    expect(keys('no-link')).not.toContain('primaryLabel');
    expect(keys('no-link')).not.toContain('secondaryLabel');
  });

  it('reads where a picture leads beside pictures that open larger', () => {
    const project = outlineProject(root, packs.get('stator')!, ['media.gallery'], { 'media.gallery': ['mixed-actions'] });
    const [c] = project.cases;
    const { images } = settingsOf(project, 'media.gallery', c.name) as { images: Array<{ id: string; action?: string; link?: { target?: string }; caption?: string }> };
    const reads = new Map(outlineReads(project.state, c.pageId)!.map((r) => [r.key, r.link]));
    const leads = images.filter((i) => i.action === 'link' && has(i.link?.target)).map((i) => `images.caption#${i.id}`);
    expect(leads.length).toBeGreaterThan(0);
    expect([...reads].filter(([, link]) => link).map(([key]) => key)).toEqual(leads);
  });

  it("reads an example's label and link only while the example holds something they are for", () => {
    const project = outlineProject(root, packs.get('stator')!, ['demo.example'], { 'demo.example': ['default'] });
    const [c] = project.cases;
    const page = project.state.pages[c.pageId];
    const node = page.nodes[page.rootIds[0]] as { props: Settings };
    const link = { type: 'url', target: 'https://example.com/' };
    const filled: Settings = { ...node.props, exampleLabel: 'Example', provenance: 'Written by hand.', moreLabel: 'More', moreLink: link };
    const reads = (set: Settings) => {
      node.props = { ...filled, input: '', output: [], transcript: '', check: '', checkQuote: '', ...set };
      return outlineReads(project.state, c.pageId)!.map((r) => r.key).filter((k) => ['exampleLabel', 'provenance', 'moreLabel'].includes(k));
    };
    expect(reads({})).toEqual([]);
    expect(reads({ input: 'A brief' })).toEqual(['exampleLabel', 'provenance']);
    for (const set of [{ transcript: 'A line' }, { output: filled.output }, { check: 'Check it' }, { checkQuote: 'A claim' }, { check: 'Check it', checkQuote: 'A claim', transcript: 'A line' }]) expect(reads(set), Object.keys(set)[0]).toEqual(['exampleLabel', 'provenance', 'moreLabel']);
  });

  it('reads a block placed in a slot after the section’s own words, inside the parts around the slot', () => {
    const project = outlineProject(root, packs.get('foundation')!, ['hero.split'], { 'hero.split': ['supporting-facts', 'photo'] });
    const reads = (name: string) => outlineReads(project.state, project.cases.find((c) => c.name === name)!.pageId)!;
    const filled = reads('supporting-facts');
    const placed = filled.filter((r) => r.slot === 'supplement');
    const { nodes } = project.state.pages[project.cases.find((c) => c.name === 'supporting-facts')!.pageId];
    const block = Object.values(nodes).find((n) => n.kind === 'instance' && Array.isArray(n.props.items)) as InstanceNode;
    const facts = (block.props.items as { id: string }[]).map((f) => f.id);
    expect(new Set(facts).size).toBe(3);
    // Every text once, the hero's heading and the block's apart, each fact by its own ID.
    expect(filled.map((r) => r.key)).toEqual([
      ...['eyebrow', 'heading', 'lead', 'primaryLabel', 'secondaryLabel', 'supplement/heading'],
      ...facts.flatMap((id) => [`supplement/items.label#${id}`, `supplement/items.value#${id}`])
    ]);
    expect(placed.map((r) => r.words)).toEqual([
      ...['A first visit at a glance', 'Fee', '$350, fixed', 'Time in your home', 'Two hours'],
      ...['Studio', '14 Mill Lane, Tuesday to Saturday']
    ]);
    expect(placed.filter((r) => r.link).map((r) => r.key)).toEqual([`supplement/items.value#${facts[2]}`]);
    expect(placed.map((r) => r.heading)).toEqual([2, 0, 0, 0, 0, 0, 0]);
    for (const r of placed) expect(r.parts, r.key).toEqual(['container', 'content', 'root']);
    expect(reads('photo').filter((r) => r.slot !== undefined)).toEqual([]);
  });

  it('tells two blocks placed in one slot apart', () => {
    const project = outlineProject(root, packs.get('foundation')!, ['hero.split'], { 'hero.split': ['supporting-facts'] });
    const { pageId } = project.cases.find((c) => c.name === 'supporting-facts')!;
    const { nodes, rootIds } = project.state.pages[pageId];
    const slots = (nodes[rootIds[0]] as { slots: Record<string, string[]> }).slots;
    // One more than the slot takes, as a slot with room for several would hold them.
    nodes.second = { ...structuredClone(nodes[slots.supplement[0]]), id: 'second' };
    slots.supplement.push('second');
    const keys = outlineReads(project.state, pageId)!.flatMap((r) => (r.slot ? [r.key] : []));
    const first = keys.slice(0, keys.length / 2);
    expect(first).toContain('supplement/heading');
    expect(keys.slice(first.length)).toEqual(first.map((k) => k.replace('supplement/', 'supplement(2)/')));
  });

  it('knows each panel a visitor reveals', () => {
    const project = outlineProject(root, packs.get('foundation')!, ['media.guide'], { 'media.guide': ['default'] });
    const reads = outlineReads(project.state, project.cases[0].pageId)!.filter((r) => r.key.startsWith('notes.description#'));
    expect(reads.length).toBeGreaterThan(1);
    expect(reads.map((r) => r.panel)).toEqual(reads.map((r) => `notes#${r.key.split('#')[1]}`));
  });
});

describe('comparing a reading with a page', () => {
  const read = (key: string, words: string, more: Partial<Read> = {}): Read => ({
    key,
    words,
    heading: 0,
    list: false,
    quote: false,
    link: false,
    parts: ['root'],
    ...more
  });
  const page = (marked: Read[], runs: PageText['runs'] = marked.map(({ key, ...r }) => ({ ...r, key }))): PageText => ({
    marked,
    runs,
    fields: new Set(marked.map((r) => r.key.split('#')[0]))
  });

  it('agrees with itself', () => {
    const texts = [read('heading', 'Hello', { heading: 2 }), read('items.title#a', 'One', { list: true, link: true })];
    expect(differences(texts, page(texts))).toEqual([]);
  });

  it('names other words, another kind of text, and other parts', () => {
    expect(differences([read('lead', 'One')], page([read('lead', 'Two')]))).toEqual(['lead: the outline reads other words than the page']);
    expect(differences([read('heading', 'A', { heading: 3 })], page([read('heading', 'A', { heading: 2 })]))).toEqual([
      'heading: the outline reads h3, the page h2'
    ]);
    for (const [kind, said] of [
      ['list', 'a list item'],
      ['quote', 'a quote'],
      ['link', 'a link']
    ] as const)
      expect(differences([read('x', 'A')], page([read('x', 'A', { [kind]: true })]))).toEqual([`x: the outline reads not a heading, the page not a heading, ${said}`]);
    expect(differences([read('x', 'A')], page([read('x', 'A', { parts: ['container', 'root'] })]))).toEqual([
      'x: the outline puts it in root, the page in container, root'
    ]);
  });

  it('compares the words of a panel a visitor reveals where the page shows them', () => {
    const panel = (item: string, field: string) => read(`notes.${field}#${item}`, `${field} ${item}`, { panel: `notes#${item}` });
    const outline = [panel('a', 'title'), panel('a', 'text'), panel('b', 'title'), panel('b', 'caption')];
    // The page opens on any panel, or keeps them all out until one is chosen.
    expect(differences(outline, page(outline.slice(2)))).toEqual([]);
    expect(differences(outline, page([]))).toEqual([]);
    // Words it shows are compared, marked or not, though the page marks the field elsewhere.
    expect(differences(outline, page([{ ...outline[2], heading: 3 }]))).toEqual(['notes.title: the outline reads not a heading, the page h3']);
    const unmarkedA = { ...read('', 'title a', { heading: 3 }), key: undefined };
    expect(differences([outline[0], read('notes.title#b', 'title b')], page([read('notes.title#b', 'title b')], [unmarkedA]))).toEqual([
      'notes.title: the outline reads not a heading, the page h3'
    ]);
    // A panel's words never take words another text needs.
    const details = { ...read('', 'Details'), key: undefined };
    expect(differences([{ ...panel('a', 'title'), words: 'Details' }, read('label', 'Details')], page([], [details]))).toEqual([]);
    // Words read in a panel and outside it too go first as well, whichever is read first.
    const t = { ...read('', 'T'), key: undefined };
    expect(differences([{ ...panel('a', 'x'), words: 'T' }, { ...panel('b', 'k'), words: 'T' }, read('notes.k#b', 'T')], page([], [t]))).toEqual([]);
    // Words read in a panel and outside it too are looked for as any other, by the field.
    const marked = read('notes.title#b', 'title b');
    expect(differences([outline[0], read('notes.title#a', 'title a'), marked], page([marked], [unmarkedA]))).toEqual([
      'notes.title: the outline shows it, the page does not'
    ]);
    // The same words read outside the panels too (a tab's title) are held there, whichever is read first.
    const tab = read('notes.title#a', 'title a');
    expect(differences([tab, outline[0]], page([]))).toEqual(['notes.title: the outline shows it, the page does not']);
    expect(differences([outline[0], tab], page([]))).toEqual(['notes.title: the outline shows it, the page does not']);
  });

  it('finds words the page does not mark only as a whole text of their own', () => {
    const free = (words: string, more: Partial<Read> = {}) => ({ ...read('', words, more), key: undefined });
    // Inside a longer text, or in a text another field marks, they are not found.
    expect(differences([read('label', 'Car')], page([], [free('Carpet')]))).toEqual(['label: the outline shows it, the page does not']);
    expect(differences([read('label', 'Car')], page([], [{ ...free('Car'), key: 'title' }]))).toEqual(['label: the outline shows it, the page does not']);
    // A text of their own, across the runs the markup splits it into in one block, is.
    expect(differences([read('label', 'Big car', { link: true })], page([], [free('Big', { link: true }), free(' car', { link: true })]))).toEqual([]);
    // Not across blocks, nor around another field's text.
    const missing = ['label: the outline shows it, the page does not'];
    expect(differences([read('label', 'Big car')], page([], [{ ...free('Big'), block: 1 }, { ...free('car'), block: 2 }]))).toEqual(missing);
    expect(differences([read('label', 'Big car')], page([], [free('Big '), { ...free('red'), key: 'size' }, free(' car')]))).toEqual(missing);
    // A run found for one text is not part of another.
    expect(differences([read('a', 'now'), read('b', 'Buy now')], page([], [free('Buy '), free('now')]))).toEqual(['b: the outline shows it, the page does not']);
    expect(differences([read('a', 'Buy now'), read('b', 'Buy')], page([], [free('Buy '), free('now')]))).toEqual(['b: the outline shows it, the page does not']);
    expect(differences([read('a', 'Buy now'), read('b', 'now')], page([], [free('Buy '), free('now')]))).toEqual(['b: the outline shows it, the page does not']);
    // Each text is found once, and an item's words only in that item.
    expect(differences([read('@none#a', '—'), read('@none#b', '—')], page([], [free('—')]))).toEqual(['@none: the outline shows it, the page does not']);
    expect(differences([read('@none#a', '—')], page([], [free('—', { item: 'b' })]))).toEqual(['@none: the outline shows it, the page does not']);
    // In their own item, or where the markup names no item, wherever the section shows them.
    expect(differences([read('@none#a', '—')], page([], [free('—', { item: 'a' })]))).toEqual([]);
    expect(differences([read('@none#a', '—')], page([], [free('—')]))).toEqual([]);
    // Each run found is read as the outline reads the words: a link in part of them is named, wherever it is.
    for (const runs of [
      [free('Buy'), free(' now', { link: true })],
      [free('Buy', { link: true }), free(' now')]
    ])
      expect(differences([read('label', 'Buy now')], page([], runs))).toEqual(['label: the outline reads not a heading, the page not a heading, a link']);
    // But not in rich text, whose links are the author's: there only a link around all of it is, and every part is.
    expect(differences([read('body', 'Buy now', { rich: true })], page([], [free('Buy '), free('now', { link: true })]))).toEqual([]);
    expect(differences([read('body', 'Buy now', { rich: true })], page([], [free('Buy ', { link: true }), free('now', { link: true })]))).toEqual([
      'body: the outline reads not a heading, the page not a heading, a link'
    ]);
    expect(differences([read('body', 'Buy now', { rich: true })], page([], [free('Buy '), free('now', { parts: ['action', 'root'] })]))).toEqual([
      'body: the outline puts it in root, the page in action, root'
    ]);
    // A run with no words between them (a zero-width space for the eye) does not part them, unless another field marks it.
    expect(differences([read('label', 'Buy now')], page([], [free('Buy'), free('\u200b', { decorative: true }), free(' now')]))).toEqual([]);
    expect(differences([read('label', 'Buy now')], page([], [free('Buy'), { ...free('\u200b'), key: 'spacer' }, free(' now')]))).toEqual([
      'label: the outline shows it, the page does not'
    ]);
    // A link around the first run of rich text alone is the author's too.
    expect(differences([read('body', 'Buy now', { rich: true })], page([], [free('Buy ', { link: true }), free('now')]))).toEqual([]);
  });

  it('holds a slot’s words to their place among the section’s own', () => {
    const placed = read('aside/heading', 'Hours', { heading: 3, slot: 'aside' });
    const onPage = { ...read('', 'Hours', { heading: 3 }), key: undefined };
    const [title, lead] = [read('heading', 'Hello', { heading: 2 }), read('lead', 'One')];
    expect(differences([title, lead, placed], page([title, lead], [title, lead, onPage]))).toEqual([]);
    expect(differences([title, placed, lead], page([title, lead], [title, onPage, lead]))).toEqual([]);
    expect(differences([title, placed, lead], page([title, lead], [title, lead, onPage]))).toEqual([
      'aside/heading: the outline reads it before lead, the page after'
    ]);
    expect(differences([title, lead, placed], page([title, lead], [title, onPage, lead]))).toEqual([
      'aside/heading: the outline reads it after lead, the page before'
    ]);
    // Its own words are held to their order too.
    const [fee, time] = [read('aside/label#a', 'Fee', { slot: 'aside' }), read('aside/label#b', 'Time', { slot: 'aside' })];
    const shown = (words: string) => ({ ...read('', words), key: undefined });
    expect(differences([title, fee, time], page([title], [title, shown('Fee'), shown('Time')]))).toEqual([]);
    expect(differences([title, fee, time], page([title], [title, shown('Time'), shown('Fee')]))).toEqual([
      'aside/label: the outline reads it before aside/label, the page after',
      'aside/label: the outline reads it after aside/label, the page before'
    ]);
    // A copy of the section's words for the eye alone is not where a reader meets them.
    const copy = { ...title, decorative: true };
    expect(differences([placed, title], page([copy, title], [copy, onPage, title]))).toEqual([]);
    // The section's own heading, in the same words, is not the slot's.
    const same = { ...title, words: 'Hours' };
    expect(differences([same, placed], page([same]))).toEqual(['aside/heading: the outline shows it, the page does not']);
  });

  it('reads a heading whose words are one link inside it as linked, and no other', () => {
    const linked = (inside: string) => pageReads(`<h3 data-so-text="items.title#a">${inside}</h3>`).marked[0].link;
    expect(linked('<a href="/one/">Operating review</a>')).toBe(true);
    expect(linked('<a href="/one/">Operating review</a>&nbsp; ')).toBe(true);
    expect(linked('<a href="/one/">Operating</a> <a href="/two/">review</a>')).toBe(false);
    expect(linked('<a href="/one/">Operating</a> review')).toBe(false);
    expect(linked('Operating review')).toBe(false);
  });

  it('names a part on either side alone, and a heading read as plain words', () => {
    expect(differences([read('x', 'A', { parts: ['container', 'root'] })], page([read('x', 'A')]))).toEqual([
      'x: the outline puts it in container, root, the page in root'
    ]);
    expect(differences([read('x', 'A', { heading: 2 })], page([read('x', 'A')]))).toEqual(['x: the outline reads h2, the page not a heading']);
    expect(differences([read('x', 'A', { parts: ['a', 'root'] })], page([read('x', 'A', { parts: ['b', 'root'] })]))).toEqual([
      'x: the outline puts it in a, root, the page in b, root'
    ]);
    expect(differences([read('x', 'A', { parts: ['a', 'root'] })], page([read('x', 'A', { parts: ['a', 'body'] })]))).toEqual([
      'x: the outline puts it in a, root, the page in a, body'
    ]);
  });
});

describe('a section changed without its outline', () => {
  const only = { 'hero.split': ['filled', 'editorial-label', 'no-link'] };
  const findings = async (pack: ThemePack, hide?: string) => {
    const project = outlineProject(root, pack, ['hero.split'], only);
    if (hide) hidingPart(project, 'editorial-label', hide);
    return check('broadsheet', project);
  };

  it('agrees before it is changed', async () => {
    await withHero(
      () => {},
      async (pack) => expect(await findings(pack, 'content')).toEqual([])
    );
  });

  it('names a heading the markup moves into another part', async () => {
    const heading = /\t\t\t\{#if has\(heading\)\}[\s\S]*?\{\/if\}\n/;
    await withHero(
      (def) => {
        const block = heading.exec(def.source!)![0];
        def.source = def.source!.replace(block, '').replace('\t\t\t{#if has(caption)}', `${block}\t\t\t{#if has(caption)}`);
      },
      async (pack) => {
        const found = await findings(pack);
        expect(found).toContain(
          'broadsheet / hero.split / editorial-label / heading: the outline puts it in container, content, heading, root, the page in container, figure, heading, root'
        );
        expect(found).toContain('broadsheet / hero.split / editorial-label / heading: the outline reads it before lead, the page after');
      }
    );
  });

  it('names words the markup shows under another condition', async () => {
    await withHero(
      (def) => (def.source = def.source!.replace('{#if has(lead)}', '{#if has(lead) && has(eyebrow)}')),
      async (pack) => {
        const found = await findings(pack);
        expect(found).toContain('broadsheet / hero.split / filled / lead: the outline shows it, the page does not');
        // The case with an eyebrow still shows its lead.
        expect(found.filter((f) => f.includes('/ editorial-label / lead:'))).toEqual([]);
      }
    );
  });

  it('names words the outline shows under another condition', async () => {
    await withHero(
      (def) => (nodeOf(def, 'heading').node.when = { $prop: 'eyebrow' }),
      async (pack) => expect(await findings(pack)).toContain('broadsheet / hero.split / filled / heading: the page shows it, the outline does not')
    );
  });

  it('names a heading the outline puts at another level or in another part', async () => {
    await withHero(
      (def) => {
        const { node } = nodeOf(def, 'heading');
        (node as { tag: unknown }).tag = 'h3';
      },
      async (pack) => expect(await findings(pack)).toContain('broadsheet / hero.split / editorial-label / heading: the outline reads h3, the page h2')
    );
    await withHero(
      (def) => {
        const { node, siblings } = nodeOf(def, 'heading');
        siblings.splice(siblings.indexOf(node), 1);
        (nodeOf(def, 'figure').node as { children: OutlineNode[] }).children.unshift(node);
      },
      async (pack) => {
        const found = await findings(pack);
        expect(found).toContain(
          'broadsheet / hero.split / editorial-label / heading: the outline puts it in container, figure, heading, root, the page in container, content, heading, root'
        );
      }
    );
  });

  it('names a slot the outline places before the words it follows, or outside the part it is in', async () => {
    const cases = { 'hero.split': ['supporting-facts'] };
    const found = async (pack: ThemePack) => check('foundation', outlineProject(root, pack, ['hero.split'], cases));
    /** Takes the slot's node out of the copy column. */
    const take = (def: ComponentDefinition) => {
      const { node, siblings } = nodeOf(def, 'supporting-block');
      siblings.splice(siblings.indexOf(node), 1);
      return node;
    };
    const at = 'foundation / hero.split / supporting-facts / supplement/heading';
    await withHero(
      (def) => {
        const node = take(def);
        const { node: actions, siblings } = nodeOf(def, 'actions');
        siblings.splice(siblings.indexOf(actions), 0, node);
      },
      async (pack) => expect(await found(pack)).toContain(`${at}: the outline reads it before primaryLabel, the page after`),
      'foundation'
    );
    await withHero(
      (def) => (nodeOf(def, 'container').node as { children: OutlineNode[] }).children.push(take(def)),
      async (pack) => expect(await found(pack)).toContain(`${at}: the outline puts it in container, root, the page in container, content, root`),
      'foundation'
    );
  });

  it('names words a hidden part hides on the page that the outline still shows', async () => {
    await withHero(
      (def) => {
        // The outline without the content part: its words directly in the container.
        const { node, siblings } = nodeOf(def, 'content');
        siblings.splice(siblings.indexOf(node), 1, ...(node as { children: OutlineNode[] }).children);
      },
      async (pack) => {
        const found = await findings(pack, 'content');
        expect(found).toContain('broadsheet / hero.split / editorial-label-content-hidden / heading: the outline shows it, the page does not');
        expect(found).toContain('broadsheet / hero.split / editorial-label-content-hidden / lead: the outline shows it, the page does not');
      }
    );
  });
});
