/**
 * Foundation's Split hero takes one Supporting block, Key facts or a Feature card, in its copy column under the words
 * and buttons (#282). An empty slot leaves no wrapper behind, a block alone keeps the hero on the page, the block is
 * edited, reordered, removed and replaced like any placement and survives a switch to the development fixture, a page
 * whose hero holds a block is served as plain HTML only while that block needs no scripts, and the hero's outline reads
 * its own words and then the block's (tests/section-outlines.test.ts holds every fixture to it). The fixtures are also
 * opened in Chromium, where the block must sit inside the copy column, after the buttons in reading and focus order,
 * and below them on the screen, at a phone's, a tablet's and a desktop's width. Last, one owner's whole task on Business
 * Home (#286): facts in, a portrait for the photograph, the picture on the other side, the picture out, the fixture's
 * theme and back, with the block, the reading order and every other section checked at each step.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Browser } from 'playwright';
import type { InstanceNode, ProjectState } from '@shared/types';
import type { ThemePack } from '@catalogue/pack';
import { examplesFor } from '@agent/examples';
import { listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { applyOperations } from '@pipeline/apply';
import { provisionalSamples } from '@pipeline/site-kits';
import { validateState } from '@pipeline/validate';
import { staticHtmlVerdict } from '@generator/static-pages';
import { documentMarkdown } from '@generator/llms';
import { pageHeadings, unlinkedButtons } from '@generator/checks';
import { FOUNDATION_PACK } from '../themes/foundation';
import { FOUNDATION_ALT_PACK } from '../themes/foundation-alt';
import { componentProject, renderCases, type Rendered } from '../scripts/capture-project';
import { packOf } from '../shared/release';
import { attest, themeAttestations } from '../shared/static-html';
import { loadedRelease } from './helpers/release';
import { splitLine } from '../studio/src/renderer/src/lib/variable-split';

// Releases encode their sample pictures with sharp; the stand-in makes the same files without the native library.
vi.mock('sharp', () => import('./helpers/sharp-stand-in'));

const SLOT = 'supplement';
const NONE = { type: 'none', target: '' };
const BLANK = { eyebrow: '', heading: '', lead: '', primaryLabel: '', secondaryLabel: '', image: { assetId: null, alt: '' } };
const ACTIONS = {
  primaryLabel: 'Book a visit',
  primaryLink: { type: 'url', target: 'https://example.com/book' },
  secondaryLabel: 'See the studio',
  secondaryLink: { type: 'url', target: 'https://example.com/studio' }
};
const FACTS = {
  heading: 'A first visit at a glance',
  headingLevel: 'h2',
  items: [
    { id: 'fact-1', label: 'Fee', value: '$350, fixed', link: NONE },
    { id: 'fact-2', label: 'Time in your home', value: 'Two hours', link: NONE }
  ]
};

/** Whether the hero's own section element carries the `hidden` attribute (not merely the word in a value). */
const heroHidden = (html: string) => {
  const tag = /<section\b[^>]*\bclass="hero\b[^>]*>/.exec(html)?.[0];
  expect(tag, 'the hero section').toBeDefined();
  return /\shidden(?=[\s>=])/.test(tag!.replace(/"[^"]*"/g, '""'));
};

describe('the Supporting block in Foundation’s Split hero', () => {
  const previous = listThemes();
  const root = mkdtempSync(join(tmpdir(), 'so-hero-slot-'));
  let foundation: ThemePack;
  beforeAll(async () => {
    foundation = await loadedRelease(FOUNDATION_PACK, root);
    registerPacks([foundation, await loadedRelease(FOUNDATION_ALT_PACK, root)]);
  });
  afterAll(() => {
    registerPacks(previous);
    rmSync(root, { recursive: true, force: true });
  });

  /** A blank Foundation site whose Home holds one Split hero with these properties. */
  function hero(props: Record<string, unknown> = {}) {
    const blank = createStarterState('blank', 'Hero slot', false, 'foundation');
    const owner = { kind: 'page' as const, id: blank.site.homePageId };
    const r = applyOperations(blank, [{ type: 'node.insert', owner, componentId: 'hero.split' }]);
    const heroId = r.results[0].nodeId as string;
    const set = Object.entries(props).map(([prop, value]) => ({ type: 'instance.setProp' as const, owner, nodeId: heroId, prop, value }));
    return { state: set.length ? applyOperations(r.state, set).state : r.state, owner, heroId };
  }
  const node = (s: ProjectState, pageId: string, id: string) => s.pages[pageId].nodes[id] as InstanceNode;
  const errors = (s: ProjectState) => validateState(s).filter((d) => d.severity === 'error');
  /** The page's markup as the site serves it, without its stylesheets and Svelte's hydration comments. */
  const html = async (state: ProjectState, pageId: string) => {
    const rendered = await renderCases({ state, cases: [{ name: 'home', pageId }] });
    try {
      return rendered.html(0).replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '');
    } finally {
      rendered.dispose();
    }
  };

  it('declares one slot that takes Key facts or a Feature card and nothing else, and the fixture adopts it', () => {
    const def = foundation.components.find((c) => c.componentId === 'hero.split')!;
    expect(def.slots).toEqual({
      [SLOT]: {
        label: 'Supporting block',
        description: expect.any(String),
        componentIds: ['block.facts', 'block.feature'],
        max: 1
      }
    });
    const alt = listThemes().find((t) => t.id === 'foundation-alt')!.components.find((c) => c.componentId === 'hero.split')!;
    expect(alt.slots).toEqual(def.slots);
  });

  it('takes one block, refuses anything else, and gives the slot back when it is removed', async () => {
    const { state, owner, heroId } = hero();
    const insert = (s: ProjectState, extra: Record<string, unknown>) =>
      applyOperations(s, [{ type: 'node.insert', owner, parentId: heroId, slot: SLOT, ...extra } as never]);
    // Sections, other blocks and loose elements would break the copy column.
    for (const componentId of ['layout.section', 'features.grid', 'block.callout'])
      expect(() => insert(state, { componentId }), componentId).toThrow(/Supporting block.* takes .*block\.facts.*block\.feature/);
    expect(() => insert(state, { primitive: 'paragraph', text: 'Loose words' })).toThrow(/Supporting block/);

    const filled = insert(state, { componentId: 'block.facts', props: FACTS });
    const factsId = filled.results[0].nodeId as string;
    expect(node(filled.state, owner.id, heroId).slots).toEqual({ [SLOT]: [factsId] });
    expect(errors(filled.state)).toEqual([]);
    // The slot holds one block.
    expect(() => insert(filled.state, { componentId: 'block.feature' })).toThrow(/holds at most one item/);

    // An owner edits a fact and moves it first: the page shows the new words in the new order.
    const edited = applyOperations(filled.state, [
      { type: 'instance.setProp', owner, nodeId: factsId, prop: 'items', itemId: 'fact-2', field: 'value', value: 'Two and a half hours' },
      { type: 'instance.listMove', owner, nodeId: factsId, prop: 'items', itemId: 'fact-2', index: 0 }
    ]).state;
    const page = await html(edited, owner.id);
    expect(page.indexOf('Two and a half hours')).toBeGreaterThan(0);
    expect(page.indexOf('Two and a half hours')).toBeLessThan(page.indexOf('$350, fixed'));

    const removed = applyOperations(edited, [{ type: 'node.remove', owner, nodeId: factsId }]).state;
    expect(node(removed, owner.id, heroId).slots?.[SLOT] ?? []).toEqual([]);
    expect(removed.pages[owner.id].nodes[factsId]).toBeUndefined();
    const emptied = await html(removed, owner.id);
    expect(emptied).not.toContain('hero__supplement');
    expect(emptied).not.toContain('Two and a half hours');

    const card = insert(removed, { componentId: 'block.feature', props: { title: 'A reading room under the stairs', headingLevel: 'h2' } });
    expect(node(card.state, owner.id, heroId).slots?.[SLOT]).toEqual([card.results[0].nodeId]);
    expect(await html(card.state, owner.id)).toMatch(/class="hero__supplement[^"]*">[\s\S]*A reading room under the stairs/);
  });

  it('leaves no wrapper for an empty slot, and keeps a hero that holds only a block on the page', async () => {
    const { state, owner } = hero(ACTIONS);
    const empty = await html(state, owner.id);
    expect(empty).toContain('class="hero__content');
    expect(empty).not.toContain('hero__supplement');
    expect(empty).not.toContain('so-slot-empty');

    const bare = hero(BLANK);
    // With no words, buttons or picture the hero is left out, as before.
    expect(heroHidden(await html(bare.state, bare.owner.id))).toBe(true);
    const alone = applyOperations(bare.state, [{ type: 'node.insert', owner: bare.owner, parentId: bare.heroId, slot: SLOT, componentId: 'block.facts', props: FACTS }]).state;
    const page = await html(alone, bare.owner.id);
    expect(heroHidden(page)).toBe(false);
    expect(page).toMatch(/class="hero__content[^"]*">\s*<div class="hero__supplement[^"]*">[\s\S]*Time in your home/);
  });

  it('keeps the block, its edited facts and their order through a switch to the development fixture', async () => {
    const { state, owner, heroId } = hero(ACTIONS);
    let s = applyOperations(state, [{ type: 'node.insert', owner, parentId: heroId, slot: SLOT, componentId: 'block.facts', props: FACTS }]).state;
    const factsId = node(s, owner.id, heroId).slots![SLOT][0];
    s = applyOperations(s, [
      { type: 'instance.setProp', owner, nodeId: factsId, prop: 'items', itemId: 'fact-1', field: 'label', value: 'Fixed fee' },
      { type: 'instance.listMove', owner, nodeId: factsId, prop: 'items', itemId: 'fact-2', index: 0 }
    ]).state;
    const switched = applyOperations(s, [{ type: 'theme.apply', themeId: 'foundation-alt' }]).state;
    expect(switched.site.themeId).toBe('foundation-alt');
    expect(errors(switched)).toEqual([]);
    expect(node(switched, owner.id, heroId).slots).toEqual({ [SLOT]: [factsId] });
    // Both placements now draw from the fixture's own definitions.
    const alt = listThemes().find((t) => t.id === 'foundation-alt')!;
    const foundationIds = new Set(foundation.components.map((c) => c.id));
    for (const [id, componentId] of [[heroId, 'hero.split'], [factsId, 'block.facts']]) {
      const defId = node(switched, owner.id, id).definitionId;
      expect(defId, id).toBe(alt.components.find((c) => c.componentId === componentId)!.id);
      expect(foundationIds.has(defId), id).toBe(false);
    }
    expect((node(switched, owner.id, factsId).props.items as { id: string }[]).map((i) => i.id)).toEqual(['fact-2', 'fact-1']);
    const page = await html(switched, owner.id);
    // The block is the buttons' next sibling, so inside the copy column, after both of them, without a browser.
    const actions = /<div class="hero__actions[^"]*">((?:(?!<\/?div\b)[\s\S])*)<\/div>\s*<div class="hero__supplement[^"]*">/.exec(page);
    expect(actions, 'the block straight after the buttons').not.toBeNull();
    expect(actions![1]).toMatch(/href="https:\/\/example\.com\/book"[\s\S]*Book a visit[\s\S]*href="https:\/\/example\.com\/studio"[\s\S]*See the studio/);
    expect(page.slice(page.indexOf('class="hero__supplement'))).toMatch(/Two hours[\s\S]*Fixed fee[\s\S]*\$350, fixed/);
  });

  it('reads the hero’s words, then the block’s, in the Markdown copy, the heading outline and the buttons going nowhere', () => {
    const { state, owner, heroId } = hero({
      eyebrow: 'Interior design',
      heading: 'Rooms that work',
      lead: 'We plan and furnish homes.',
      ...ACTIONS,
      // Labelled, and leading nowhere yet.
      secondaryLink: NONE
    });
    const insert = (componentId: string, props: Record<string, unknown>) =>
      applyOperations(state, [{ type: 'node.insert', owner, parentId: heroId, slot: SLOT, componentId, props }]).state;
    const read = (s: ProjectState) => ({
      markdown: documentMarkdown(s, { kind: 'page', pageId: owner.id }, '/'),
      headings: pageHeadings(s, owner.id)
        .outline.filter((h) => h.owner.kind === 'page')
        .map((h) => [h.level, h.text]),
      buttons: unlinkedButtons(s, s.pages[owner.id]).map((b) => b.label)
    });
    /** Each of `words` once in `markdown`, in that order. */
    const inOrder = (markdown: string, words: string[]) => {
      for (const w of words) expect(markdown.split(w), w).toHaveLength(2);
      const at = words.map((w) => markdown.indexOf(w));
      expect(at).toEqual([...at].sort((a, b) => a - b));
    };
    const OWN = ['Interior design', 'Rooms that work', 'We plan and furnish homes.', '[Book a visit](https://example.com/book)'];

    const empty = read(state);
    inOrder(empty.markdown, OWN);
    expect(empty.headings).toEqual([[1, 'Rooms that work']]);
    expect(empty.buttons).toEqual(['See the studio']);

    const facts = insert('block.facts', FACTS);
    const filled = read(facts);
    inOrder(filled.markdown, [...OWN, 'A first visit at a glance', 'Fee', '$350, fixed', 'Time in your home', 'Two hours']);
    expect(filled.headings).toEqual([[1, 'Rooms that work'], [2, 'A first visit at a glance']]);
    expect(filled.buttons).toEqual(['See the studio']);

    // Hidden at every size, the block leaves the hero read as if the slot were empty.
    const hidden = structuredClone(facts);
    node(hidden, owner.id, node(hidden, owner.id, heroId).slots![SLOT][0]).overrides = { root: { base: { hidden: true } } };
    expect(read(hidden)).toEqual(empty);

    // A project card's words and its link follow the hero's too.
    const project = { type: 'url', target: 'https://example.com/reading-room' };
    const card = read(insert('block.feature', { title: 'A reading room', headingLevel: 'h2', badge: 'Built', description: 'Under the stairs.', linkLabel: 'See the project', link: project }));
    inOrder(card.markdown, [...OWN, 'A reading room', 'Built', 'Under the stairs.', '[See the project](https://example.com/reading-room)']);
    expect(card.headings).toEqual([[1, 'Rooms that work'], [2, 'A reading room']]);
    expect(card.buttons).toEqual(['See the studio']);
  });

  it('serves a page as plain HTML with a block that needs no scripts, and keeps the scripts one needs', async () => {
    const declared = themeAttestations('foundation', process.cwd()).declared;
    const signed: ThemePack = { ...foundation, signed: true, staticHtml: await attest(foundation, declared) };
    const before = listThemes();
    registerPacks([signed]);
    try {
      const page = (child: string | null, props: Record<string, unknown> = {}, widen = false) => {
        const { state, owner, heroId } = hero();
        let s = applyOperations(state, [{ type: 'page.update', pageId: owner.id, showHeader: false, showFooter: false, preferStaticHtml: true }]).state;
        if (!child) return staticHtmlVerdict(s, owner.id);
        if (widen) {
          // Checklist is not one of the slot's blocks. Placed there anyway, through a copy of the definition that
          // allows it, it stands for an interactive child that the page needs scripts for.
          s = structuredClone(s);
          s.components[node(s, owner.id, heroId).definitionId].slots![SLOT].componentIds!.push('block.checklist');
        }
        s = applyOperations(s, [{ type: 'node.insert', owner, parentId: heroId, slot: SLOT, componentId: child, props }]).state;
        expect(node(s, owner.id, heroId).slots?.[SLOT]).toHaveLength(1);
        return staticHtmlVerdict(s, owner.id);
      };
      expect(page(null)).toEqual({ static: true });
      expect(page('block.facts', FACTS)).toEqual({ static: true });
      expect(page('block.feature')).toEqual({ static: true });
      expect(page('block.checklist', {}, true)).toEqual({ static: false, blocker: 'code', name: 'Checklist' });
    } finally {
      registerPacks(before);
    }
  });
});

describe('the Supporting block in the browser', () => {
  const ORIGIN = 'http://hero-slot.local';
  const previous = listThemes();
  const { pack } = packOf(FOUNDATION_PACK, process.cwd());
  const CASES = [
    'supporting-facts',
    'supporting-project-picture-first',
    'supporting-long-copy-wide-start',
    'supporting-facts-no-image',
    'supporting-heading-no-image',
    'supporting-project-panorama',
    'supporting-portrait-inverse',
    'supporting-portrait-long-facts',
    'supporting-block-alone',
    'photo'
  ];
  /** The cases whose buttons the block must follow; the others have none. */
  const WITH_ACTIONS = new Set(CASES.filter((c) => !['supporting-heading-no-image', 'supporting-block-alone', 'photo'].includes(c)));
  /** The hero's own classes that make a case what its name says. */
  const LOOKS: Record<string, string[]> = {
    'supporting-project-picture-first': ['hero--layout-media-start', 'hero--pictured'],
    'supporting-long-copy-wide-start': ['hero--layout-wide-start', 'hero--pictured'],
    'supporting-facts-no-image': ['hero--grounded'],
    'supporting-heading-no-image': ['hero--grounded'],
    'supporting-project-panorama': ['hero--format-panorama', 'hero--pictured'],
    'supporting-portrait-inverse': ['hero--format-portrait', 'hero--tone-inverse', 'hero--pictured'],
    'supporting-portrait-long-facts': ['hero--format-portrait', 'hero--layout-media-start', 'hero--tone-inverse', 'hero--pictured'],
    'supporting-block-alone': ['hero--grounded']
  };
  let browser: Browser | undefined;
  let rendered: Rendered | undefined;
  const names: string[] = [];

  beforeAll(async () => {
    registerPacks([pack]);
    const { chromium } = await import('playwright');
    try {
      browser = await chromium.launch();
    } catch (err) {
      // Skipped where Chromium is not installed, as in the first run of pull request CI: a later step installs it and
      // runs this file with SUPPORTING_BLOCK_REQUIRE_BROWSER.
      if (!String(err).includes("Executable doesn't exist") || process.env.SUPPORTING_BLOCK_REQUIRE_BROWSER) throw err;
      return;
    }
    const project = componentProject(process.cwd(), pack, 'foundation', 'hero.split', { only: CASES });
    names.push(...project.cases.map((c) => c.name));
    rendered = await renderCases(project);
  });
  afterAll(async () => {
    await browser?.close();
    rendered?.dispose();
    registerPacks(previous);
  });

  /** One case at one width: where the block sits, and what Tab reaches, in order. */
  async function measure(name: string, width: number) {
    const context = await browser!.newContext({ viewport: { width, height: 900 } });
    try {
      const page = await context.newPage();
      await page.route('**/*', (route) => {
        const url = new URL(route.request().url());
        if (url.origin === ORIGIN && url.pathname === '/page.html') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: rendered!.html(names.indexOf(name)) });
        // Pictures and fonts are not needed to place the block.
        return route.abort();
      });
      await page.goto(`${ORIGIN}/page.html`, { waitUntil: 'load' });
      const layout = await page.evaluate(() => {
        const box = (el: Element | null) => (el ? (el.getBoundingClientRect().toJSON() as { top: number; bottom: number; left: number; right: number; height: number }) : null);
        const block = document.querySelector('.hero__supplement');
        const text = (el: Element) => (el as HTMLElement).innerText.trim();
        return {
          section: box(document.querySelector('section.hero')),
          classes: [...document.querySelector('section.hero')!.classList],
          block: box(block),
          inContent: block?.parentElement?.classList.contains('hero__content') ?? null,
          actions: box(document.querySelector('.hero__actions')),
          lead: box(document.querySelector('.hero__lead')),
          heading: box(document.querySelector('.hero__heading')),
          figure: box(document.querySelector('.hero__figure')),
          content: box(document.querySelector('.hero__content')),
          // Everything focusable in the hero, in document order, and what of it is the block's.
          focusable: [...document.querySelectorAll('section.hero a[href], section.hero button')].map(text),
          inBlock: [...document.querySelectorAll('.hero__supplement a[href]')].map(text)
        };
      });
      // Tab from the top of the page through the hero.
      const tabbed: string[] = [];
      for (let i = 0; i < layout.focusable.length; i++) {
        await page.keyboard.press('Tab');
        tabbed.push(await page.evaluate(() => (document.activeElement as HTMLElement | null)?.innerText.trim() ?? ''));
      }
      return { ...layout, tabbed };
    } finally {
      await context.close();
    }
  }

  it.each([360, 768, 1280])('places the block in the copy column, after the buttons, at %ipx', async (width) => {
    if (!browser) return;
    expect([...names].sort()).toEqual([...CASES].sort());
    for (const name of CASES) {
      const m = await measure(name, width);
      const where = `${name} at ${width}`;
      expect(m.section!.height, where).toBeGreaterThan(0);
      expect(m.classes, where).toEqual(expect.arrayContaining(LOOKS[name] ?? []));
      if (name === 'photo') {
        // An existing placement with nothing in the slot has no wrapper for it.
        expect(m.block, where).toBeNull();
        continue;
      }
      expect(m.inContent, where).toBe(true);
      expect(m.block!.height, where).toBeGreaterThan(40);
      // Inside the copy column's width, and below the buttons.
      expect(m.block!.left, where).toBeGreaterThanOrEqual(m.content!.left - 1);
      expect(m.block!.right, where).toBeLessThanOrEqual(m.content!.right + 1);
      // A case that has buttons still renders them, so the block is held below them rather than the check skipped.
      expect(!!m.actions, where).toBe(WITH_ACTIONS.has(name));
      if (m.actions) expect(m.block!.top, where).toBeGreaterThanOrEqual(m.actions.bottom);
      // On a pictureless desktop hero the block follows the supporting words on their columns.
      if (name === 'supporting-facts-no-image' && width >= 1024) expect(Math.abs(m.block!.left - m.lead!.left), where).toBeLessThan(2);
      // With only a title beside it, the block still takes those columns, past the title's end and below it.
      if (name === 'supporting-heading-no-image') {
        // A title and a block, nothing else: a lead or a button would turn the grid on without the block's help.
        expect([!!m.heading, !!m.lead, !!m.actions, !!m.figure], where).toEqual([true, false, false, false]);
      }
      if (name === 'supporting-heading-no-image' && width >= 1024) {
        expect(m.block!.left, where).toBeGreaterThanOrEqual(m.heading!.right - 1);
        expect(m.block!.top, where).toBeGreaterThanOrEqual(m.heading!.bottom - 1);
      }
      // Focus reaches the buttons, then what the block links to, as the page reads.
      expect(m.tabbed, where).toEqual(m.focusable);
      // Every block here holds one link, reached last.
      expect(m.inBlock, where).toHaveLength(1);
      expect(m.focusable.slice(-1), where).toEqual(m.inBlock);
    }
  });
});

describe('the divider an owner drags between a visit’s location and its hours', () => {
  const previous = listThemes();
  const pack = packOf(FOUNDATION_PACK, process.cwd()).pack;
  let browser: Browser | undefined;
  beforeAll(async () => {
    registerPacks([pack]);
    const { chromium } = await import('playwright');
    try {
      browser = await chromium.launch();
    } catch (err) {
      if (!String(err).includes("Executable doesn't exist") || process.env.SUPPORTING_BLOCK_REQUIRE_BROWSER) throw err;
    }
  });
  afterAll(async () => {
    await browser?.close();
    registerPacks(previous);
  });

  // Beside a picture the address stands over the hours, so long arrival notes push the hours past the picture's end.
  // The editor draws the divider only where the two parts stand side by side, from where each first shows.
  it.each(['default', 'hours-first'])('stands however far the arrival notes push the hours down: %s', async (layout) => {
    if (!browser) return;
    const project = componentProject(process.cwd(), pack, 'foundation', 'contact.visit', { only: ['entrance'] });
    const page = project.state.pages[project.cases[0].pageId];
    const visit = page.nodes[page.rootIds[0]] as InstanceNode;
    visit.props = { ...visit.props, access: Array.from({ length: 24 }, () => 'Take the path along the right side of the building.').join('\n') };
    visit.variants = { ...visit.variants, layout };
    const rendered = await renderCases(project);
    const tab = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    try {
      await tab.route('**/*', (route) => (route.request().url().endsWith('/page.html') ? route.fulfill({ contentType: 'text/html; charset=utf-8', body: rendered.html(0) }) : route.abort()));
      await tab.goto('http://visit.local/page.html', { waitUntil: 'load' });
      const [place, schedule, picture] = await tab.evaluate(() =>
        ['.visit__place', '.visit__schedule', '.visit__location'].map((selector) => {
          const { x, y, width, height } = document.querySelector(selector)!.getBoundingClientRect();
          return { x, y, width, height };
        })
      );
      expect(schedule.y).toBeGreaterThan(picture.y + picture.height);
      expect(splitLine(place, schedule)).toMatchObject({ dir: layout === 'default' ? 1 : -1 });
    } finally {
      await tab.close();
      rendered.dispose();
    }
  });
});

describe('an owner’s facts on Business Home while its hero changes', () => {
  const previous = listThemes();
  const packs = [FOUNDATION_PACK, FOUNDATION_ALT_PACK].map((theme) => packOf(theme, process.cwd()).pack);
  let browser: Browser | undefined;
  beforeAll(async () => {
    registerPacks(packs);
    const { chromium } = await import('playwright');
    try {
      browser = await chromium.launch();
    } catch (err) {
      if (!String(err).includes("Executable doesn't exist") || process.env.SUPPORTING_BLOCK_REQUIRE_BROWSER) throw err;
    }
  });
  afterAll(async () => {
    await browser?.close();
    registerPacks(previous);
  });

  const componentOf = (s: ProjectState, n: InstanceNode) => s.components[n.definitionId]?.componentId;
  /** The room the block keeps above it: its own large space and the copy's small one (`space.lg` and `space.sm`). */
  const ROOM = 24 + 12;
  const LINKED = { id: 'fact-3', label: 'Book by phone', value: '+1 555 0134', link: { type: 'tel', target: '+15550134' } };

  /** Home after each of the owner's edits, each saved and reopened (a round trip through JSON) before the next. */
  function task() {
    let state = createStarterState('business', 'Millbrook Interiors', true, 'foundation');
    provisionalSamples(state, packs[0], packs[0].media!.map((m) => m.id));
    const owner = { kind: 'page' as const, id: state.site.homePageId };
    const nodes = () => state.pages[owner.id].nodes as Record<string, InstanceNode>;
    const heroId = Object.keys(nodes()).find((id) => componentOf(state, nodes()[id]) === 'hero.split')!;
    const portrait = Object.values(state.assets.assets).find((a) => (a.height ?? 0) > (a.width ?? 0))!;
    const kit = structuredClone(state);
    const steps: { name: string; state: ProjectState }[] = [];
    const edit = (name: string, ...operations: Record<string, unknown>[]) => {
      state = JSON.parse(JSON.stringify(applyOperations(state, operations as never).state)) as ProjectState;
      steps.push({ name, state });
    };
    const set = (prop: string, value: unknown) => ({ type: 'instance.setProp', owner, nodeId: heroId, prop, value });
    const props = { ...FACTS, items: [...FACTS.items, LINKED] };
    edit('facts', { type: 'node.insert', owner, parentId: heroId, slot: SLOT, componentId: 'block.facts', props });
    const factsId = nodes()[heroId].slots![SLOT][0];
    edit('portrait', set('image', { assetId: portrait.id, alt: 'A living room' }), set('pictureFormat', 'portrait'));
    edit('other-side', { type: 'instance.setVariant', owner, nodeId: heroId, axis: 'layout', variant: 'default' });
    edit('no-picture', set('image', { assetId: null, alt: '' }));
    edit('fixture', { type: 'theme.apply', themeId: 'foundation-alt' });
    edit('back', { type: 'theme.apply', themeId: 'foundation' });
    return { kit, owner, heroId, factsId, portrait, steps };
  }

  it('keeps the block, its values and every other section through the whole task, and through the fixture’s theme and back', () => {
    const { kit, owner, heroId, factsId, portrait, steps } = task();
    const home = (s: ProjectState) => s.pages[owner.id].nodes as Record<string, InstanceNode>;
    const facts = home(steps[0].state)[factsId];
    for (const { name, state } of steps) {
      expect(validateState(state).filter((d) => d.severity === 'error'), name).toEqual([]);
      const now = home(state);
      // Both are drawn by the theme the site is on.
      const theme = name === 'fixture' ? 'foundation-alt' : 'foundation';
      expect(state.site.themeId, name).toBe(theme);
      for (const id of [heroId, factsId]) expect(state.components[now[id].definitionId].id, name).toMatch(new RegExp(`^${theme}\\.(hero\\.split|block\\.facts)$`));
      expect(state.pages[owner.id].rootIds, name).toEqual(kit.pages[owner.id].rootIds);
      const picture = name === 'facts' ? home(kit)[heroId].props.image : name === 'portrait' || name === 'other-side' ? { assetId: portrait.id, alt: 'A living room' } : { assetId: null, alt: '' };
      expect(now[heroId].props.image, name).toMatchObject(picture as object);
      expect(now[heroId].props.pictureFormat, name).toBe(name === 'facts' ? home(kit)[heroId].props.pictureFormat : 'portrait');
      expect(now[heroId].slots, name).toEqual({ [SLOT]: [factsId] });
      expect(componentOf(state, now[factsId]), name).toBe('block.facts');
      expect(now[factsId].props, name).toEqual(facts.props);
      // The kit's words, action and own styles stay on the hero.
      expect(now[heroId].overrides, name).toEqual(home(kit)[heroId].overrides);
      for (const prop of ['heading', 'lead', 'primaryLabel', 'primaryLink']) expect(now[heroId].props[prop], `${name} ${prop}`).toEqual(home(kit)[heroId].props[prop]);
      // Nothing else on the page is touched, but for whose definition it draws from while the fixture's theme is on.
      const rest = (s: ProjectState) =>
        Object.fromEntries(Object.entries(home(s)).filter(([id]) => id !== heroId && id !== factsId).map(([id, n]) => [id, name === 'fixture' ? { ...n, definitionId: componentOf(s, n) } : n]));
      expect(rest(state), name).toEqual(rest(kit));
      // The hero's words, its action, then the facts in their order.
      const markdown = documentMarkdown(state, { kind: 'page', pageId: owner.id }, '/');
      const at = [String(now[heroId].props.heading), `[${String(now[heroId].props.primaryLabel)}]`, FACTS.heading, 'Fee', '$350, fixed', 'Time in your home', 'Book by phone', '+1 555 0134'].map((w) => markdown.indexOf(w));
      expect(at.every((i) => i >= 0), name).toBe(true);
      expect(at, name).toEqual([...at].sort((a, b) => a - b));
    }
    const [before, , after] = steps.slice(-3).map((s) => home(s.state));
    expect(after[heroId]).toEqual(before[heroId]);
    expect(after[factsId]).toEqual(before[factsId]);
  });

  it('keeps the block under the action, in the words’ column, with no gap left for a picture taken out', async () => {
    if (!browser) return;
    const { owner, steps } = task();
    // Every step but the fixture's as a page of one project, so they are built once.
    const shown = steps.filter((s) => s.name !== 'fixture');
    const project = structuredClone(shown.at(-1)!.state);
    const cases = shown.map(({ name, state }) => {
      const pageId = `pg_${name.replace('-', '')}`;
      project.pages[pageId] = { ...structuredClone(state.pages[owner.id]), id: pageId, route: `/${name}/` };
      project.site.pageOrder.push(pageId);
      return { name, pageId };
    });
    const rendered = await renderCases({ state: project, cases });
    try {
      await Promise.all(
        [390, 768, 1280].map(async (width) => {
          const page = await browser!.newPage({ viewport: { width, height: 900 } });
          const heights: Record<string, number> = {};
          const rooms: Record<string, number> = {};
          for (const [i, { name }] of cases.entries()) {
            const where = `${name} at ${width}`;
            // Pictures and fonts are not needed to place the block.
            await page.route('**/*', (route) =>
              route.request().url().endsWith('/page.html') ? route.fulfill({ contentType: 'text/html; charset=utf-8', body: rendered.html(i) }) : route.abort()
            );
            await page.goto('http://home-hero.local/page.html', { waitUntil: 'load' });
            const m = await page.evaluate(() => {
              const box = (selector: string) => document.querySelector('section.hero')!.querySelector(selector)?.getBoundingClientRect().toJSON() as { top: number; bottom: number; left: number; right: number } | undefined;
              const block = document.querySelector('.hero__supplement')!;
              return {
                section: document.querySelector('section.hero')!.getBoundingClientRect().height,
                content: box('.hero__content')!,
                lead: box('.hero__lead')!,
                actions: box('.hero__actions')!,
                block: box('.hero__supplement')!,
                figure: box('.hero__figure'),
                words: [...block.querySelectorAll('.facts__heading, .facts__row')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => (e as HTMLElement).innerText.replace(/\s+/g, ' ')),
                call: block.querySelector('a[href]')?.getAttribute('href'),
                alt: document.querySelector('section.hero .hero__figure img')?.getAttribute('alt'),
                afterActions: block.previousElementSibling?.classList.contains('hero__actions'),
                wider: document.documentElement.scrollWidth - window.innerWidth
              };
            });
            await page.unroute('**/*');
            heights[name] = m.section;
            rooms[name] = m.block.top - Math.max(m.lead.bottom, m.actions.bottom);
            // The whole block shows, its phone number still a link, and the picture is the one chosen.
            expect(m.words, where).toEqual([FACTS.heading, ...[...FACTS.items, LINKED].map((f) => `${f.label} ${f.value}`)]);
            expect(m.call, where).toBe('tel:+15550134');
            if (name === 'portrait' || name === 'other-side') expect(m.alt, where).toBe('A living room');
            expect(m.afterActions, where).toBe(true);
            expect(m.wider, where).toBeLessThanOrEqual(0);
            expect(m.block.left, where).toBeGreaterThanOrEqual(m.content.left - 1);
            expect(m.block.right, where).toBeLessThanOrEqual(m.content.right + 1);
            if (name === 'no-picture' || name === 'back') {
              expect(m.figure, where).toBeUndefined();
              continue;
            }
            // Beside the words from a desktop's width, on the side the owner chose; over or under them below it.
            const { figure, content } = m;
            if (name === 'other-side') expect(width >= 1024 ? figure!.left - content.right : figure!.top - content.bottom, where).toBeGreaterThanOrEqual(-1);
            else if (name === 'portrait' && width >= 1024) expect(figure!.right, where).toBeLessThanOrEqual(content.left + 1);
            else expect(figure!.bottom, where).toBeLessThanOrEqual(content.top + 1);
          }
          // The same room above it at every step, under whichever of the words and the action ends lower.
          for (const [name, room] of Object.entries(rooms)) expect(room, `${name} at ${width}`).toBeCloseTo(ROOM, 0);
          expect(heights['no-picture'], `at ${width}`).toBeLessThan(heights['other-side']);
          expect(heights.back, `at ${width}`).toBe(heights['no-picture']);
          await page.close();
        })
      );
    } finally {
      rendered.dispose();
    }
  });

  it('stacks where its own width is a tablet’s or less, whichever format and side the owner chose, and splits across the page', async () => {
    if (!browser) return;
    let state = createStarterState('business', 'Millbrook Interiors', true, 'foundation');
    provisionalSamples(state, packs[0], packs[0].media!.map((m) => m.id));
    const owner = { kind: 'page' as const, id: state.site.homePageId };
    const image = { assetId: Object.values(state.assets.assets).find((a) => (a.height ?? 0) > (a.width ?? 0))!.id, alt: 'A living room' };
    const cases: { name: string; pageId: string }[] = [];
    const COLUMN = { in: 'layout.split', slot: 'primary' };
    /** Styles the owner puts on the Container of the hero, or of the section around it. */
    type Set = Record<string, unknown>;
    const place = (name: string, host: { in?: string; slot?: string; styles?: Set; hero?: Set; alone?: boolean }, pictureFormat: string, layout: string, picture: unknown = image) => {
      const base = structuredClone(state);
      base.pages[owner.id].rootIds = [];
      base.pages[owner.id].nodes = {};
      const insert = (from: ProjectState, op: Record<string, unknown>) => applyOperations(from, [{ type: 'node.insert', owner, ...op }] as never);
      const style = (from: ProjectState, nodeId: unknown, styles: Set = {}) =>
        applyOperations(from, Object.entries(styles).map(([property, value]) => ({ type: 'node.setStyle', owner, nodeId, partId: 'container', scope: 'base', property, value })) as never).state;
      const around = host.in ? insert(base, { componentId: host.in }) : undefined;
      const hero = insert(around ? style(around.state, around.results[0].nodeId, host.styles) : base, {
        ...(around ? { parentId: around.results[0].nodeId, slot: host.slot } : {}),
        componentId: 'hero.split',
        variants: { layout },
        props: { heading: 'Try the room before we build it', lead: 'We design homes in Millbrook.', primaryLabel: 'Start a project', primaryLink: { type: 'url', target: 'https://example.com/start' }, ...(host.alone ? BLANK : {}), image: picture, pictureFormat }
      });
      const styled = style(hero.state, hero.results[0].nodeId, host.hero);
      const done = host.alone ? styled : insert(styled, { parentId: hero.results[0].nodeId, slot: SLOT, componentId: 'block.facts', props: FACTS }).state;
      const pageId = `pg_case${cases.length}`;
      state = { ...state, components: { ...state.components, ...done.components }, pages: { ...state.pages, [pageId]: { ...done.pages[owner.id], id: pageId, route: `/${pageId}/` } } };
      state.site.pageOrder.push(pageId);
      cases.push({ name, pageId });
    };
    for (const format of ['edge', 'inset', 'portrait', 'natural', 'panorama'])
      for (const layout of ['default', 'wide-start', 'media-start']) place(`${format} ${layout}`, COLUMN, format, layout);
    place('no picture', COLUMN, 'edge', 'default', { assetId: null, alt: '' });
    place('a quarter of the page', { ...COLUMN, styles: { 'var:primaryShare': 3 } }, 'portrait', 'default');
    for (const share of [4, 8]) place(`a narrow Container, ${share} columns of words`, { hero: { maxWidth: '22rem', 'var:copyShare': share } }, 'edge', 'default');
    place('no gap', { ...COLUMN, hero: { rowGap: '0px' } }, 'portrait', 'default');
    place('the picture alone', { ...COLUMN, alone: true }, 'edge', 'default');
    place('across the page', {}, 'edge', 'default');
    place('across the page, in a centred section', { in: 'layout.section', slot: 'content', styles: { align: 'center' } }, 'edge', 'default');
    // The same pages on a wider screen, and on a site with the most columns a theme may have. Then a hero across the
    // page of a site with one column and a gutter as wide as the page, which still leaves its two sides some room.
    const grid = (columns: string, gutter?: string) =>
      applyOperations(state, [{ type: 'token.set', tokenId: 'grid.columns', value: columns }, ...(gutter ? [{ type: 'token.set', tokenId: 'grid.gutter', value: gutter }] : [])] as never).state;
    const across = cases.filter((c) => c.name.startsWith('across the page'));
    expect(across).toHaveLength(2);
    await Promise.all(
      [
        { on: '', site: state, widths: [1280, 1920], cases },
        { on: ' on 24 columns', site: grid('24'), widths: [1280], cases },
        { on: ' on one column', site: grid('1', '100%'), widths: [1280], cases: across }
      ].map(async ({ on, site, widths, cases }) => {
        const rendered = await renderCases({ state: site, cases });
        const page = await browser!.newPage();
        try {
          for (const width of widths)
            for (const [i, { name }] of cases.entries()) {
              const where = `${name} at ${width}${on}`;
              await page.setViewportSize({ width, height: 900 });
              await page.route('**/*', (route) => (route.request().url().endsWith('/page.html') ? route.fulfill({ contentType: 'text/html; charset=utf-8', body: rendered.html(i) }) : route.abort()));
              await page.goto('http://narrow-hero.local/page.html', { waitUntil: 'load' });
              const m = await page.evaluate(() => {
                const box = (selector: string) => document.querySelector(`section.hero${selector}`)?.getBoundingClientRect().toJSON() as { top: number; bottom: number; left: number; right: number; width: number } | undefined;
                return { hero: box('')!, room: box(' .hero__inner')!.width, wider: document.documentElement.scrollWidth - window.innerWidth, copy: box(' .hero__content')!, heading: box(' .hero__heading')!, lead: box(' .hero__lead')!, actions: box(' .hero__actions')!, block: box(' .hero__supplement')!, figure: box(' .hero__figure') };
              });
              await page.unroute('**/*');
              expect(m.wider, where).toBeLessThanOrEqual(0);
              if (name.startsWith('across the page')) {
                expect(m.room, where).toBeGreaterThan(1000);
                expect(m.figure!.left, where).toBeGreaterThanOrEqual(m.copy.right - 1);
                expect(m.copy.width, where).toBeGreaterThan(m.room / 5);
                continue;
              }
              // The picture reaches the section's edges at most, and none of it is cut off there.
              if (m.figure) expect(m.figure.width, where).toBeLessThanOrEqual(m.hero.width + 1);
              if (name === 'the picture alone') continue;
              // The words have the Container's whole width, one under another from its start.
              expect(m.copy.width, where).toBeCloseTo(m.room, 0);
              for (const [above, below] of [[m.heading, m.lead], [m.lead, m.actions], [m.actions, m.block]]) {
                expect(below.top, where).toBeGreaterThanOrEqual(above.bottom);
                expect(below.left, where).toBeCloseTo(above.left, 0);
              }
              if (name === 'no picture') continue;
              const between = name.endsWith('media-start') ? m.copy.top - m.figure!.bottom : m.figure!.top - m.copy.bottom;
              if (name === 'no gap') expect(between, where).toBeCloseTo(0, 0);
              else expect(between, where).toBeGreaterThanOrEqual(-1);
            }
        } finally {
          await page.close();
          rendered.dispose();
        }
      })
    );
  });

  it('gives the assistant an example of each, which together make a hero with its facts', () => {
    const state = createStarterState('business', 'Millbrook Interiors', false, 'foundation');
    const owner = { kind: 'page' as const, id: state.site.homePageId };
    const example = (componentId: string, id: string) => {
      const found = examplesFor(state, componentId).find((e) => e.id === id);
      expect(found, id).toBeDefined();
      return found!;
    };
    const opening = example('hero.split', 'hero-split-studio');
    const hours = example('block.facts', 'block-facts-hours');
    const placed = applyOperations(state, [{ type: 'node.insert', owner, componentId: 'hero.split', props: opening.props, variants: opening.variants } as never]);
    const heroId = placed.results[0].nodeId as string;
    const filled = applyOperations(placed.state, [
      { type: 'node.insert', owner, parentId: heroId, slot: SLOT, componentId: 'block.facts', props: { ...hours.props, headingLevel: 'h2' } } as never
    ]).state;
    expect(validateState(filled).filter((d) => d.severity === 'error')).toEqual([]);
    const markdown = documentMarkdown(filled, { kind: 'page', pageId: owner.id }, '/');
    const at = [String(opening.props.heading), `[${String(opening.props.primaryLabel)}]`, 'Opening hours', 'Saturday', '9am – 1pm'].map((w) => markdown.indexOf(w));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect(at).toEqual([...at].sort((x, y) => x - y));
  });

  it('styles a linked fact as the others, and by itself', async () => {
    const { owner, factsId, steps } = task();
    const colour = (token: string, itemId?: string) => ({ type: 'node.setStyle', owner, nodeId: factsId, partId: 'value', ...(itemId ? { itemId } : {}), scope: 'base', property: 'color', value: { token } });
    /** The classes the owner's styles put on the value reading `words`, once `edits` are made. */
    const added = async (edits: unknown[], words: string) => {
      const { state } = applyOperations(steps[0].state, edits as never);
      const rendered = await renderCases({ state, cases: [{ name: 'home', pageId: owner.id }] });
      const html = rendered.html(0).replace(/<style[\s\S]*?<\/style>/g, '');
      rendered.dispose();
      const classes = new RegExp(`<(?:a|span)[^>]*class="([^"]*facts__value[^"]*)"[^>]*>(?:<!--[^>]*-->)*${words}`).exec(html)?.[1].split(' ');
      expect(classes, words).toBeDefined();
      return classes!.filter((c) => c.startsWith('so-p') || c.startsWith('so-i') || c.startsWith('so-o'));
    };
    const PHONE = '\\+1 555 0134';
    const all = [colour('color.brand')];
    const own = await added(all, 'Two hours');
    expect(own.length).toBeGreaterThan(0);
    expect(await added(all, PHONE)).toEqual(own);
    // A colour of its own reaches the linked row's value, and no other row's.
    const one = [...all, colour('color.muted', LINKED.id)];
    expect(await added(one, 'Two hours')).toEqual(own);
    const linked = await added(one, PHONE);
    expect(linked).toEqual(expect.arrayContaining(own));
    expect(linked.length).toBeGreaterThan(own.length);
  });
});
