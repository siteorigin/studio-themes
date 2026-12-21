/**
 * Section outlines held to what their sections render (#283, scripts/outline-check.ts): for each section listed in
 * HELD, every case (its defaults, each variant option and each fixture) is rendered as the website renders it and read
 * as the site's Markdown copy reads it, through the outline its theme declares, and the two must agree: the same
 * words, in the same order, as the same headings, list items, quotes and links, inside the parts the outline names.
 * Studio's own check (studio/tests/unit/shipped-outlines.test.ts) reads only the releases committed to it.
 *
 * Between them the sections listed cover a heading level a property chooses, repeated lists with item headings,
 * conditional actions, a heading only the Markdown reads, words the outline holds itself, a panel a visitor reveals,
 * a block placed in a slot, and a part the placement hides, in six themes' markup. A section is listed once all its cases agree, or differ only
 * as ACCEPTED says, in the case it names, with the reason.
 *
 * To reproduce a failure, or to see how any other section reads:
 *
 *   npm run outlines -- --theme broadsheet --component hero.split [--case filled]
 *   npx vitest run tests/section-outlines.test.ts -t 'broadsheet hero.split'
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ComponentDefinition, InstanceNode, OutlineNode, ProjectState } from '@shared/types';
import type { ThemePack } from '@catalogue/pack';
import { documentMarkdown } from '@generator/llms';
import { THEMES } from '../themes/index';
import { packOf } from '../shared/release';
import { keptReleases, listThemes, registerPacks } from '@catalogue/index';
import {
  asPublished,
  differences,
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
  // Facts in rows, and the words the outline holds itself for a fact with no value.
  purlin: ['block.facts'],
  // A guide whose panels a visitor chooses, the first shown as the page opens; a block in a slot, after two buttons.
  foundation: ['media.guide', 'hero.split'],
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
    'pricing.compare',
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

/** The sections held that say nothing until the owner adds pictures, pages or posts, so whose defaults read nothing. */
const EMPTY_AT_FIRST = ['stator / media.gallery', 'stator / media.carousel', 'waypost / content.pages', 'waypost / blog.posts'];

/** What a case's placement sets: its properties, and the option of each variant axis it chooses. */
type Settings = Record<string, unknown>;

/**
 * Differences that are the design's, not the outline's, each as the line it is found as, and why. `*` for the case is
 * every case whose settings make it (`when`), and those alone: found on any other, it is a mistake in the outline.
 */
const ACCEPTED: Record<string, string | { why: string; when: (set: Settings) => boolean }> = {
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
    when: (set) => Array.isArray(set.images) && set.images.some((i: Settings) => i.action === 'image')
  },
  'stator / media.gallery / * / images.caption: the outline puts it in caption, container, grid, item, root, the page in caption, container, grid, item, root, strip': {
    why: 'the scrolling strip alone wraps the pictures in a part that scrolls them',
    when: (set) => set.arrangement === 'strip'
  },
  'stator / faq.list / * / items.question: the outline puts it in container, item, list, question, root, summary, the page in container, item, list, question, root': {
    why: 'the Open layout shows every answer, so its questions open nothing',
    when: (set) => set.layout === 'open'
  },
  'waypost / hero.screenshot / * / frameTitle: the page shows it, the outline does not': {
    why: 'the title of the window drawn around the picture is decoration, which an outline leaves out',
    when: (set) => has(set.frameTitle)
  },
  'waypost / site.search / * / suggestions.terms: the page shows it, the outline does not': {
    why: 'a suggestion is a button that runs a search on this page, which a copy of the page can’t',
    when: (set) => rows(set.suggestions) && set.suggestions.some((r) => has(r.terms))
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
    when: (set) => has(set.arrivalLabel) && rows(set.items) && set.items.some((r) => has(r.name) && has(r.arrival))
  },
  'waypost / pricing.seasons / * / rateLabel: the outline puts it in container, facts, item, list, root, the page in container, facts, item, label, list, root': {
    why: 'every figure carries a label; a part can be named once, and the section’s usual arrangement names it',
    when: (set) => has(set.rateLabel) && rows(set.items) && set.items.some((r) => has(r.name) && has(r.rate))
  },
  'waypost / pricing.seasons / * / secondLabel: the outline puts it in container, facts, item, list, root, the page in container, facts, item, label, list, root': {
    why: 'every figure carries a label; a part can be named once, and the section’s usual arrangement names it',
    when: (set) => has(set.secondLabel) && rows(set.items) && set.items.some((r) => has(r.name) && has(r.second))
  },
  'waypost / trip.checklist / * / items.group: the outline shows it, the page does not': {
    why: 'a group heads its rows on the page; an outline can’t group a list, so each row says its group (docs/studio-gaps.md)',
    when: (set) => repeated(set.items, 'group', (r) => has(r.name))
  },
  'waypost / trip.departures / * / endLabel: the outline puts it in container, item, list, root, times, the page in container, item, label, list, root, times': {
    why: 'both times carry a label; a part can be named once, and the section’s usual arrangement names it',
    when: (set) => has(set.endLabel) && rows(set.items) && set.items.some((r) => has(r.name) && has(r.end))
  },
  'waypost / content.schedule / * / items.day: the outline reads h3, a list item, the page h3': {
    why: 'a day heads its run of rows on the page; an outline can’t group a list, so each row says its day (docs/studio-gaps.md)',
    when: (set) => has(set.heading)
  },
  'waypost / content.schedule / * / items.day: the outline shows it, the page does not': {
    why: 'a day heads its run of rows on the page; an outline can’t group a list, so each row says its day (docs/studio-gaps.md)',
    when: (set) => repeated(set.items, 'day', (r) => has(r.time) || has(r.title) || has(r.details) || has(r.place))
  },
  'waypost / content.schedule / activities-only / items.day: the outline reads h2, a list item, the page h2':
    'a day heads its run of rows on the page; an outline can’t group a list, so each row says its day (docs/studio-gaps.md)',
  'waypost / hero.plans / * / homes.text: the outline reads it before homes.name, the page after': {
    why: 'the page names every home in its tabs before any plan; the Markdown copy reads each home with its own plan',
    when: (set) => rows(set.homes) && set.homes.filter((r) => pictured(r.plan)).length > 1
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
  'waypost / pricing.compare / * / planTwo.name: the outline puts it in container, plans, root, the page in container, plan, planName, plans, root':
    'four plans are drawn by one part each, and an outline names a part once, so the first plan carries it',
  'waypost / pricing.compare / * / planTwo.price: the outline puts it in container, plans, root, the page in container, plan, plans, price, root':
    'four plans are drawn by one part each, and an outline names a part once, so the first plan carries it',
  'waypost / pricing.compare / * / planTwo.period: the outline puts it in container, plans, root, the page in container, plan, plans, root':
    'four plans are drawn by one part each, and an outline names a part once, so the first plan carries it',
  'waypost / pricing.compare / * / planTwo.actionLabel: the outline puts it in container, plans, root, the page in action, container, root':
    'the table’s last row holds the buttons; the Markdown copy reads each under its own plan',
  'waypost / pricing.compare / * / planThree.name: the outline puts it in container, plans, root, the page in container, plan, planName, plans, root':
    'four plans are drawn by one part each, and an outline names a part once, so the first plan carries it',
  'waypost / pricing.compare / * / planThree.price: the outline puts it in container, plans, root, the page in container, plan, plans, price, root':
    'four plans are drawn by one part each, and an outline names a part once, so the first plan carries it',
  'waypost / pricing.compare / * / planThree.period: the outline puts it in container, plans, root, the page in container, plan, plans, root':
    'four plans are drawn by one part each, and an outline names a part once, so the first plan carries it',
  'waypost / pricing.compare / * / planThree.actionLabel: the outline puts it in container, plans, root, the page in action, container, root':
    'the table’s last row holds the buttons; the Markdown copy reads each under its own plan',
  'waypost / pricing.compare / * / planFour.name: the outline puts it in container, plans, root, the page in container, plan, planName, plans, root':
    'four plans are drawn by one part each, and an outline names a part once, so the first plan carries it',
  'waypost / pricing.compare / * / planFour.price: the outline puts it in container, plans, root, the page in container, plan, plans, price, root':
    'four plans are drawn by one part each, and an outline names a part once, so the first plan carries it',
  'waypost / pricing.compare / * / planFour.period: the outline puts it in container, plans, root, the page in container, plan, plans, root':
    'four plans are drawn by one part each, and an outline names a part once, so the first plan carries it',
  'waypost / pricing.compare / * / planFour.actionLabel: the outline puts it in container, plans, root, the page in action, container, root':
    'the table’s last row holds the buttons; the Markdown copy reads each under its own plan',
  'waypost / pricing.compare / * / planOne.actionLabel: the outline puts it in action, container, plan, plans, root, the page in action, container, root':
    'the table’s last row holds the buttons; the Markdown copy reads each under its own plan',
  'waypost / pricing.compare / * / features.feature: the page shows it, the outline does not':
    'an outline can’t draw a table, and a row read without its columns would lose which plan it is about (docs/studio-gaps.md)',
  'waypost / pricing.compare / * / features.detail: the page shows it, the outline does not':
    'an outline can’t draw a table, and a row read without its columns would lose which plan it is about (docs/studio-gaps.md)',
  'waypost / pricing.compare / * / highlightLabel: the page shows it, the outline does not': {
    why: 'the flag stands over the plan the Highlight variant picks, which an outline can’t ask',
    when: (set) => has(set.highlightLabel ?? 'Recommended') && has(set.highlight) && set.highlight !== 'none'
  },
  'waypost / pricing.compare / * / note: the outline shows it, the page does not': {
    why: 'the note goes with the plans; an outline can’t ask whether any of four has a name',
    when: (set) => ![set.planOne, set.planTwo, set.planThree, set.planFour].some((plan) => has((plan as Settings | undefined)?.name))
  },
  'waypost / listing.unit / * / plans.label: the outline reads it 2 times, the page shows it 1': {
    why: 'the page names a plan again beside its description, without an editing mark, when there are several; an outline can’t count a list, so it names the plan there every time',
    when: (set) => rows(set.plans) && set.plans.some((r) => has(r.label) && has(r.caption) && (pictured(r.image) || has((r.downloadLink as { target?: string } | null)?.target)))
  },
  'waypost / listing.unit / drawing-removed / plans.label: the outline reads it before details.title, the page after':
    'with several plans the page reads each with its own details; a list can’t be read inside another, so the Markdown copy reads the plans and then the details',
  'waypost / listing.unit / drawing-removed / details.title: the outline shows it, the page does not':
    'a detail of a plan whose drawing is gone shows on none, which an outline can’t tell',
  'waypost / listing.unit / drawing-removed / details.text: the outline shows it, the page does not':
    'a detail of a plan whose drawing is gone shows on none, which an outline can’t tell',
  'waypost / listing.unit / * / plans.label: the outline reads not a heading, the page not a heading, a link': {
    why: 'a picture that opens larger links to its own file, which is no page to read',
    when: (set) => rows(set.plans)
  },
  'waypost / listing.unit / * / plans.area: the outline reads not a heading, the page not a heading, a link': {
    why: 'a picture that opens larger links to its own file, which is no page to read',
    when: (set) => rows(set.plans)
  },
  'waypost / listing.unit / * / downloadLabel: the outline reads not a heading, the page not a heading, a link': {
    why: 'a picture that opens larger links to its own file, which is no page to read',
    when: (set) => rows(set.plans)
  },
  'waypost / listing.unit / * / images.caption: the outline reads not a heading, the page not a heading, a link': {
    why: 'a picture that opens larger links to its own file, which is no page to read',
    when: (set) => rows(set.images)
  },
  'waypost / listing.unit / * / downloadLabel: the outline puts it in container, download, root, the page in container, decision, download, root': {
    why: 'one plan’s download stands with the note under it, and several stand each under its own; an outline can’t count a list, so it is read with its plan',
    when: (set) => rows(set.plans)
  },
  'waypost / listing.unit / * / downloadLabel: the outline reads it before details.title, the page after': {
    why: 'one plan’s download stands with the note under it, and several stand each under its own; an outline can’t count a list, so it is read with its plan',
    when: (set) => rows(set.plans)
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

const previous = { packs: listThemes(), kept: keptReleases() };
const packs = new Map<string, ThemePack>();
beforeAll(() => {
  for (const t of THEMES.filter((t) => Object.hasOwn(HELD, t.id))) packs.set(t.id, asPublished(packOf(t, root).pack));
  registerPacks([...packs.values()]);
});
afterAll(() => registerPacks(previous.packs, previous.kept));

const has = (value: unknown) => typeof value === 'string' && value.trim() !== '';
const rows = (value: unknown): value is Settings[] => Array.isArray(value) && value.length > 0;
const pictured = (value: unknown) => has((value as { assetId?: string } | null)?.assetId);
/** How many plans the plan sheet draws: one with a drawing, or a file with words for its link. */
const drawn = (set: Settings) =>
  rows(set.items) ? set.items.filter((r) => pictured(r.image) || (has((r.downloadLink as { target?: string } | null)?.target) && (has(r.downloadLabel) || has(set.downloadLabel ?? 'Download plan')))).length : 0;
/** Whether two rows that show, one after the other, name the same day or group, so the page names it once. */
const repeated = (value: unknown, key: string, shows: (r: Settings) => boolean) =>
  rows(value) && value.filter(shows).some((r, i, all) => i > 0 && has(r[key]) && String(r[key]).trim().toLowerCase() === String(all[i - 1][key] ?? '').trim().toLowerCase());

/** What the placement of the case `name` of `component` sets. */
function settingsOf(project: OutlineProject, component: string, name: string): Settings {
  const page = project.state.pages[project.cases.find((c) => c.component === component && c.name === name)!.pageId];
  const node = page.nodes[page.rootIds[0]] as { props: Settings; variants?: Settings };
  return { ...node.props, ...node.variants };
}

/** The line `f` is accepted as: its own, or its section's for every case set as its case in `project` is. */
const acceptedAs = (f: OutlineFinding, project: OutlineProject) =>
  [findingLine(f), findingLine({ ...f, case: '*' })].find((line) => {
    const accepted = Object.hasOwn(ACCEPTED, line) ? ACCEPTED[line] : undefined;
    return accepted !== undefined && (typeof accepted === 'string' || accepted.when(settingsOf(project, f.component, f.case)));
  });

/** The findings for `project`, not accepted, as lines. */
async function check(theme: string, project: OutlineProject): Promise<string[]> {
  return (await outlineFindings(theme, project)).filter((f) => !acceptedAs(f, project)).map(findingLine);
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

describe('section outlines read as their sections render', () => {
  it('lists only sections their themes read through an outline', () => {
    for (const [theme, ids] of Object.entries(HELD)) {
      const outlined = outlinedComponents(packs.get(theme)!).map((c) => c.componentId);
      expect(ids.filter((id) => !outlined.includes(id)), theme).toEqual([]);
    }
    const held = Object.entries(HELD).flatMap(([theme, ids]) => ids.map((id) => `${theme} / ${id} / `));
    expect(new Set(held).size).toBe(held.length);
    expect(Object.keys(ACCEPTED).filter((k) => !held.some((h) => k.startsWith(h)))).toEqual([]);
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
  it.each(HELD.cruet)('cruet %s still reads alike with any one thing cleared, at any heading level', async (id) => {
    const project = outlineProject(root, packs.get('cruet')!, [id], { [id]: ['default'] });
    const def = packs.get('cruet')!.components.find((c) => c.componentId === id)!;
    const [first] = project.cases;
    const add = (name: string, props: (now: Record<string, unknown>) => Record<string, unknown>) => {
      const pageId = `${first.pageId}x${project.cases.length}`;
      const page = structuredClone(project.state.pages[first.pageId]);
      const node = page.nodes[page.rootIds[0]] as InstanceNode;
      node.props = { ...node.props, ...props(node.props) };
      project.state.pages[pageId] = { ...page, id: pageId, route: `/${pageId.toLowerCase()}/` };
      project.state.site.pageOrder.push(pageId);
      project.cases.push({ ...first, name, pageId });
    };
    const EMPTY: Record<string, unknown> = { string: '', text: '', richtext: [], link: { type: 'none', target: '' }, list: [] };
    for (const [key, schema] of Object.entries(def.properties)) {
      if (Object.hasOwn(EMPTY, schema.type)) add(`${key} cleared`, () => ({ [key]: structuredClone(EMPTY[schema.type]) }));
      if (schema.type !== 'list') continue;
      for (const [field, { type }] of Object.entries(schema.fields))
        if (Object.hasOwn(EMPTY, type)) add(`${key}.${field} cleared`, (now) => ({ [key]: (now[key] as unknown[]).map((row, i) => (i ? row : { ...(row as object), [field]: structuredClone(EMPTY[type]) })) }));
    }
    expect(def.properties).toHaveProperty('headingLevel');
    add('at Heading 4', () => ({ headingLevel: 'h4' }));
    add('at Heading 4 with no heading', () => ({ headingLevel: 'h4', heading: '' }));
    expect(project.cases.length).toBeGreaterThan(6);
    expect((await outlineFindings('cruet', project)).map(findingLine)).toEqual([]);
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
