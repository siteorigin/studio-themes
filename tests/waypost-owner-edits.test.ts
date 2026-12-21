/**
 * Waypost's plans after the owner edits #299 names: a drawing changed, its area given, plans moved and removed, the
 * sheet switched between tabs, comparison and stack, and its heading column narrowed on desktop. Through all of it each
 * drawing keeps its own name, area, enlarged details, full-size view and download, on Waypost's site and on another
 * theme's.
 *
 * Harbour & Hill after the owner edit #338 names: a property's asking price is its entry's Price line, and every page
 * that quotes it reads it from there: the homes standing on the town on Home, the Properties list and the property's
 * own page. The map keeps each home's place on the picture and its link, and a home can show its status (Under offer)
 * in place of its price.
 *
 * A new Listing cards section connected to a kit's collection (#340): each entry's facts stand under what that
 * collection calls them, a label the owner writes on the section wins, and a fact nobody has named is not shown.
 *
 * Every edit goes through Studio's operations and the project is reloaded from its saved JSON before it is drawn. Each
 * check reads one drawing's own markup (its paper, panel or row), so a name, file or detail that moved to another
 * drawing fails it.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { listThemes, registerPacks } from '@catalogue/index';
import { renderSitePages } from '@builder-scripts/packs/previews';
import { generateProject } from '@generator/index';
import { entryFile } from '@generator/routes';
import { applyOperations } from '@pipeline/apply';
import { validateState } from '@pipeline/validate';
import type { EditOperation } from '@shared/ops';
import type { Collection, InstanceNode, ListProp, ProjectState } from '@shared/types';
import { fieldFitProblem, rowFieldSchemas } from '@shared/collection-rows';
import { entryRoute } from '@shared/collections';
import { recordFacts } from '@shared/entry-feed';
import { THEMES } from '@themes/index';
import { packOf } from '../shared/release';
import { componentProject, renderCases, starterProject, type Case } from '../scripts/capture-project';
import { outlineReads } from '../scripts/outline-check';

const root = process.cwd();
const previous = listThemes();
const pack = (id: string) => packOf(THEMES.find((t) => t.id === id)!, root).pack;
const waypost = pack('waypost');

beforeAll(() => registerPacks([waypost, pack('broadsheet')]));
afterAll(() => registerPacks(previous));

type Row = Record<string, unknown> & { id: string };
type Picture = { assetId: string; alt?: string };

/** The project as Studio saves it and opens it again. */
const reopened = (state: ProjectState): ProjectState => JSON.parse(JSON.stringify(state));
const errors = (state: ProjectState) => validateState(state).filter((d) => d.severity === 'error').map((d) => `${d.code} ${d.message}`);

function edit(state: ProjectState, ops: EditOperation[]): ProjectState {
  // A refused operation throws, so a batch that applies here was accepted whole.
  return reopened(applyOperations(state, ops).state);
}

/** Each case's whole page, drawn once. */
async function drawn(state: ProjectState, cases: Case[]): Promise<string[]> {
  const rendered = await renderCases({ state, cases });
  try {
    return cases.map((_, i) => rendered.html(i));
  } finally {
    rendered.dispose();
  }
}

/** Where a published page shows a picture: the asset's file, from the site's root. */
const urlOf = (state: ProjectState, image: unknown) => `/${state.assets.assets[(image as Picture).assetId].file.replace(/^static\//, '')}`;
const rowsOf = (state: ProjectState, pageId: string, nodeId: string, prop: string) =>
  (state.pages[pageId].nodes[nodeId] as unknown as { props: Record<string, Row[]> }).props[prop];

// What the page shows, without its stylesheets (whose selectors name the same classes).
const body = (html: string) => html.replace(/<style\b[\s\S]*?<\/style>/g, '').replace(/<script\b[\s\S]*?<\/script>/g, '');
const decode = (s: string) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&amp;/g, '&');
const attr = (tag: string, name: string) => {
  const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
  return m ? decode(m[1]) : undefined;
};
const has = (cls: string) => `\\sclass="(?:[^"]*\\s)?${cls}(?:\\s[^"]*)?"`;
/** Every opening tag of `name` in `html` that carries the class `cls`. */
const tags = (html: string, name: string, cls?: string) =>
  [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'g'))].map(([t]) => t).filter((t) => !cls || new RegExp(has(cls)).test(t));
/** The text inside each element with the class `cls` (whose content holds no element of the same tag). */
const texts = (html: string, cls: string) =>
  [...html.matchAll(new RegExp(`<([a-z0-9]+)\\b[^>]*${has(cls)}[^>]*>([\\s\\S]*?)</\\1>`, 'g'))].map((m) => decode(m[2].replace(/<[^>]*>/g, '')).trim());
const textOf = (html: string, cls: string) => texts(html, cls)[0];
/** The markup from each element with the class `cls` to the next, or to the first of `ends`. */
function pieces(html: string, cls: string, ends: string[] = []): string[] {
  return html
    .split(new RegExp(`(?=<[a-z]+\\b[^>]*${has(cls)})`))
    .slice(1)
    .map((piece) => ends.reduce((p, end) => p.split(new RegExp(`(?=<[a-z]+\\b[^>]*${has(end)})`))[0], piece));
}
/** The image link that opens a drawing full size: the file it opens and what the viewer calls it. */
const opener = (html: string) => {
  const links = tags(html, 'a', 'so-action--image');
  expect(links).toHaveLength(1);
  return { opens: attr(links[0], 'href'), named: attr(links[0], 'data-alt') };
};

/** Each drawing of a home's own page, read from its own paper. */
function papers(html: string) {
  return pieces(body(html), 'unit__paper', ['unit__decision', 'unit__account', 'unit__stray']).map((paper) => {
    const [drawing] = tags(paper, 'img', 'unit__plan');
    const [download] = tags(paper, 'a', 'unit__download');
    return {
      name: textOf(paper, 'unit__name')?.replace(textOf(paper, 'unit__plan-area') ?? '\u0000', '').trim(),
      area: textOf(paper, 'unit__plan-area'),
      drawing: attr(drawing, 'src'),
      alt: attr(drawing, 'alt'),
      ...opener(paper),
      download: download && { href: attr(download, 'href'), file: attr(download, 'download') },
      details: pieces(paper, 'unit__detail').map((detail) => ({
        title: textOf(detail, 'unit__subject'),
        crop: /--unit-x:\s*([\d.]+);\s*--unit-y:\s*([\d.]+);\s*--unit-w:\s*([\d.]+);\s*--unit-h:\s*([\d.]+)/.exec(attr(tags(detail, 'div', 'unit__detail')[0], 'style') ?? '')?.slice(1).map(Number),
        enlarges: tags(detail, 'img', 'unit__enlargement').map((t) => attr(t, 'src'))
      }))
    };
  });
}

/** Each plan of a floorplan sheet, read from its own panel. */
function panels(html: string) {
  return pieces(body(html), 'floorplan__panel', ['floorplan__note']).map((panel) => {
    const [drawing] = tags(panel, 'img', 'floorplan__image');
    const [link] = tags(panel, 'a', 'floorplan__download');
    const [root] = tags(panel, 'div', 'floorplan__panel');
    return {
      id: attr(root, 'id'),
      labelledBy: attr(root, 'aria-labelledby'),
      name: textOf(panel, 'floorplan__name'),
      area: textOf(panel, 'floorplan__area'),
      drawing: attr(drawing, 'src'),
      alt: attr(drawing, 'alt'),
      ...opener(panel),
      href: link && attr(link, 'href'),
      file: link && attr(link, 'download')
    };
  });
}
/** Each tab of a tabbed sheet: its words, its own ID and the panel it opens. */
const tabsOf = (html: string) =>
  pieces(body(html), 'floorplan__tab', ['floorplan__panel']).map((tab) => {
    const [button] = tags(tab, '[a-z]+', 'floorplan__tab');
    return { label: textOf(tab, 'floorplan__tab-label'), id: attr(button, 'id'), controls: attr(button, 'aria-controls'), selected: attr(button, 'aria-selected') };
  });
const layoutOf = (html: string) => /<section\b[^>]*\sclass="floorplan\b[^"]*\sfloorplan--layout-([a-z]+)/.exec(body(html))?.[1];

describe('a home’s enlarged details', () => {
  const page = () => {
    const { state, cases } = componentProject(root, waypost, 'waypost', 'listing.unit', { only: ['moved-plans'] });
    const pageId = cases[0].pageId;
    const nodeId = state.pages[pageId].rootIds[0];
    // Placing a component gives its rows IDs of their own: find each plan by its reference.
    const rows = rowsOf(state, pageId, nodeId, 'plans');
    const row = (reference: string) => rows.find((p) => p.reference === reference)!;
    const url = (reference: string) => urlOf(state, row(reference).image);
    return { state, cases, owner: { kind: 'page' as const, id: pageId }, nodeId, quay: row('Q').id, terrace: row('T').id, url };
  };
  const QUAY = { title: 'Two doors off the main bedroom', crop: [59, 30, 37.5, 26.5] };
  const TERRACE = { title: 'Kitchen and garden terrace', crop: [0.5, 59, 29.5, 40.5] };

  it('stay on the drawing whose reference they give, wherever its plan moves', async () => {
    const { state, cases, owner, nodeId, quay, url } = page();
    const moved = edit(state, [{ type: 'instance.listMove', owner, nodeId, prop: 'plans', itemId: quay, index: 0 }]);
    const [before] = await drawn(state, cases);
    const [after] = await drawn(moved, cases);
    const terrace = { name: 'Terrace Three, both floors', area: '104 m²', drawing: url('T'), opens: url('T'), named: 'Terrace Three, both floors, 104 m²' };
    const quayTwo = { name: 'Quay Two, one floor', area: '76 m²', drawing: url('Q'), opens: url('Q'), named: 'Quay Two, one floor, 76 m²' };
    expect(url('T')).not.toBe(url('Q'));
    expect(papers(before)).toMatchObject([
      { ...terrace, details: [{ ...TERRACE, enlarges: [url('T')] }], download: { href: url('T'), file: 'quay-two-terrace-three-both-floors.webp' } },
      { ...quayTwo, details: [{ ...QUAY, enlarges: [url('Q')] }], download: { href: url('Q'), file: 'quay-two-one-floor.webp' } }
    ]);
    expect(papers(after)).toMatchObject([
      { ...quayTwo, details: [{ ...QUAY, enlarges: [url('Q')] }], download: { href: url('Q'), file: 'quay-two-one-floor.webp' } },
      { ...terrace, details: [{ ...TERRACE, enlarges: [url('T')] }], download: { href: url('T'), file: 'quay-two-terrace-three-both-floors.webp' } }
    ]);
  });

  it('go with their drawing when another plan is removed, and show nowhere when their reference is lost or shared', async () => {
    const { state, cases, owner, nodeId, quay, terrace, url } = page();
    const set = (itemId: string, value: string): EditOperation => ({ type: 'instance.setProp', owner, nodeId, prop: 'plans', itemId, field: 'reference', value });
    const removed = edit(state, [{ type: 'instance.listRemove', owner, nodeId, prop: 'plans', itemId: terrace }]);
    const shared = edit(state, [set(terrace, 'Q')]);
    const lost = edit(state, [set(quay, 'Quay')]);
    // Spaces around a reference don't count; a capital does.
    const spaced = edit(state, [set(quay, ' Q ')]);
    const lower = edit(state, [set(quay, 'q')]);
    const [one, both, gone, same, other] = await Promise.all([removed, shared, lost, spaced, lower].map(async (s) => (await drawn(s, cases))[0]));
    expect(papers(one)).toMatchObject([{ name: 'Quay Two, one floor', drawing: url('Q'), details: [{ ...QUAY, enlarges: [url('Q')] }] }]);
    // Both plans now give Q: the Quay Two detail can't tell which it enlarges, and no plan gives the terrace's T.
    expect(papers(both).map((p) => p.details)).toEqual([[], []]);
    expect(papers(gone).map((p) => p.details.map((d) => d.title))).toEqual([[TERRACE.title], []]);
    expect(papers(same).map((p) => p.details.map((d) => d.title))).toEqual([[TERRACE.title], [QUAY.title]]);
    expect(papers(other).map((p) => p.details.map((d) => d.title))).toEqual([[TERRACE.title], []]);
    for (const html of [both, gone]) expect(body(html)).not.toContain(QUAY.title);
  });

  it('tell the owner in Edit, and only in Edit, which details reach no drawing', async () => {
    const { state, owner, nodeId, quay, terrace } = page();
    const set = (itemId: string): EditOperation => ({ type: 'instance.setProp', owner, nodeId, prop: 'plans', itemId, field: 'reference', value: '' });
    /** The page as published, then as the editor's preview draws it, where the placement passes `so_editing` true. */
    const views = async (s: ProjectState) => {
      const files = generateProject(s);
      const own = [...files].filter(([, code]) => code.includes("'unit',") && /^\t\tso_editing,$/m.test(code));
      expect(own).toHaveLength(1);
      const [visitor] = await renderSitePages(files, s, [owner.id]);
      files.set(own[0][0], own[0][1].replace(/^\t\tso_editing,$/m, '\t\tso_editing = true,'));
      const [owned] = await renderSitePages(files, s, [owner.id]);
      return { visitor: tags(body(visitor), 'p', 'unit__stray').length, note: textOf(body(owned), 'unit__stray') };
    };
    expect(await views(state)).toEqual({ visitor: 0, note: undefined });
    expect(await views(edit(state, [set(quay)]))).toEqual({ visitor: 0, note: `Not shown on any drawing: ${QUAY.title}. Give each detail the reference of exactly one plan with a picture.` });
    expect(await views(edit(state, [set(terrace)]))).toMatchObject({ visitor: 0, note: expect.stringMatching(new RegExp(`^Not shown on any drawing: ${TERRACE.title}\\.`)) });
  });
});

describe('Stonewater’s home pages', () => {
  it('keep each plan’s details, area and download with it as the owner adds, moves and removes plans', async () => {
    const { state } = starterProject('waypost', 'stonewater');
    const homes = Object.values(state.collections).find((c) => c.settings.name === 'Homes')!;
    const entry = (title: string) => Object.values(homes.entries).find((e) => e.title === title)!;
    const terrace = entry('Terrace Three');
    const values = terrace.values as { plans: Row[]; planDetails: Row[] };
    const [first] = values.plans;
    const otherDrawing = (entry('Quay Two').values as { plans: Row[] }).plans[0].image;
    const upper = { id: 'p2', image: otherDrawing, caption: 'First floor', area: '48 m²', reference: 'F', description: 'Three bedrooms off the landing.' };
    const landing = { id: 'd2', plan: 'F', x: 10, y: 12, width: 30, height: 25, title: 'The landing', text: '' };
    const update = (v: Record<string, unknown>): EditOperation => ({ type: 'entry.update', collectionId: homes.settings.id, entryId: terrace.id, values: v });

    const added = edit(state, [update({ plans: [first, upper], planDetails: [...values.planDetails, landing] })]);
    const moved = edit(added, [update({ plans: [upper, first] })]);
    const removed = edit(moved, [update({ plans: [upper] })]);
    for (const s of [added, moved, removed]) expect(errors(s)).toEqual([]);

    const cases: Case[] = [{ name: 'terrace-three', pageId: state.site.homePageId, entry: { collectionId: homes.settings.id, entryId: terrace.id } }];
    const [a, m, r] = await Promise.all([added, moved, removed].map(async (s) => (await drawn(s, cases))[0]));
    const [ground, top] = [urlOf(state, first.image), urlOf(state, otherDrawing)];
    expect(ground).not.toBe(top);
    const kitchen = {
      name: 'Terrace Three, both floors', drawing: ground, opens: ground, named: 'Terrace Three, both floors',
      details: [{ title: 'Kitchen and garden terrace', crop: [0.5, 59, 29.5, 40.5], enlarges: [ground] }],
      download: { href: ground, file: 'terrace-three-both-floors.webp' }
    };
    const upstairs = {
      name: 'First floor', area: '48 m²', drawing: top, opens: top, named: 'First floor, 48 m²',
      details: [{ title: 'The landing', crop: [10, 12, 30, 25], enlarges: [top] }],
      download: { href: top, file: 'terrace-three-first-floor.webp' }
    };
    expect(papers(a)).toMatchObject([kitchen, upstairs]);
    expect(papers(m)).toMatchObject([upstairs, kitchen]);
    // With two drawings, each plan's description is named for its plan, in the plans' order.
    const described = (html: string) =>
      [...body(html).matchAll(/<span class="unit__described[^"]*">([^<]*)<\/span>(?:\s|<!--[^>]*-->)*<span\b[^>]*>([^<]*)<\/span>/g)].map((m) => [decode(m[1]), decode(m[2])]);
    const kitchenWords: [string, string] = ['Terrace Three, both floors', String(first.description)];
    const upstairsWords: [string, string] = ['First floor', 'Three bedrooms off the landing.'];
    expect(described(a)).toEqual([kitchenWords, upstairsWords]);
    expect(described(m)).toEqual([upstairsWords, kitchenWords]);
    // With one drawing left, its download moves to the plan's key beside the decision line, and still saves that drawing.
    const { download, ...alone } = upstairs;
    expect(papers(r)).toMatchObject([alone]);
    expect(papers(r)[0].download).toBeUndefined();
    const decision = pieces(body(r), 'unit__decision')[0];
    expect(tags(decision, 'a', 'unit__download').map((t) => ({ href: attr(t, 'href'), file: attr(t, 'download') }))).toEqual([download]);
  });
});

describe('Harbour & Hill’s property pages', () => {
  it('show the area the owner gives a plan beside that plan, its download with it, after the plans are reordered', async () => {
    const { state } = starterProject('waypost', 'harbour-hill');
    const properties = Object.values(state.collections).find((c) => Object.values(c.entries).some((e) => e.title === 'Hillside Villa'))!;
    const villa = Object.values(properties.entries).find((e) => e.title === 'Hillside Villa')!;
    const [ground, upper] = (villa.values as { plans: Row[] }).plans;
    const changed = edit(state, [
      { type: 'entry.update', collectionId: properties.settings.id, entryId: villa.id, values: { plans: [{ ...upper, area: '84 m²' }, ground] } }
    ]);
    expect(errors(changed)).toEqual([]);
    const cases: Case[] = [{ name: 'villa', pageId: state.site.homePageId, entry: { collectionId: properties.settings.id, entryId: villa.id } }];
    const [before, after] = await Promise.all([state, changed].map(async (s) => panels((await drawn(s, cases))[0])));
    const [g, f] = [urlOf(state, ground.image), urlOf(state, upper.image)];
    expect(g).not.toBe(f);
    expect(before).toMatchObject([
      { name: 'Ground floor', area: undefined, drawing: g, opens: g, named: 'Ground floor', href: g, file: 'hillside-villa-ground-floor.webp' },
      { name: 'First floor', area: undefined, drawing: f, opens: f, named: 'First floor', href: f, file: 'hillside-villa-first-floor.webp' }
    ]);
    expect(after).toMatchObject([
      { name: 'First floor', area: '84 m²', drawing: f, opens: f, named: 'First floor, 84 m²', href: f, file: 'hillside-villa-first-floor.webp' },
      { name: 'Ground floor', area: undefined, drawing: g, opens: g, named: 'Ground floor', href: g, file: 'hillside-villa-ground-floor.webp' }
    ]);
  });
});

describe('a floorplan sheet edited by its owner', () => {
  for (const site of ['waypost', 'broadsheet'] as const) {
    it(`keeps every plan with its title, area, full-size view and file on ${site === 'waypost' ? 'Waypost' : 'Broadsheet'}’s site`, async () => {
      const { state, cases } = componentProject(root, waypost, site, 'floorplan.sheet', { only: ['two-plans'] });
      expect(state.site.themeId).toBe(site);
      const owner = { kind: 'page' as const, id: cases[0].pageId };
      const nodeId = state.pages[owner.id].rootIds[0];
      const set = (prop: string, value: unknown, item?: { itemId: string; field: string }): EditOperation => ({ type: 'instance.setProp', owner, nodeId, prop, value, ...item });
      const layout = (variant: string): EditOperation => ({ type: 'instance.setVariant', owner, nodeId, axis: 'layout', variant });
      const rows = rowsOf(state, owner.id, nodeId, 'items');
      const row = (label: string) => rows.find((p) => p.label === label)!;
      const [one, two] = [urlOf(state, row('Quay One').image), urlOf(state, row('Quay Two').image)];
      expect(one).not.toBe(two);

      // The owner renames the section, narrows the heading column on desktop and moves the second plan first, then
      // gives the first plan's picture the other plan's description by mistake.
      const base = edit(state, [
        set('heading', 'Two homes, side by side'),
        { type: 'node.setStyle', owner, nodeId, partId: 'introLayout', scope: 'desktop', property: 'var:headingShare', value: 5 },
        { type: 'instance.listMove', owner, nodeId, prop: 'items', itemId: row('Quay Two').id, index: 0 }
      ]);
      const misnamed = edit(base, [set('items', { ...(row('Quay One').image as Picture), alt: 'Floorplan of Quay Two' }, { itemId: row('Quay One').id, field: 'image' })]);
      const compare = edit(misnamed, [layout('compare')]);
      const stack = edit(compare, [layout('stack')]);
      const tabs = edit(stack, [layout('tabs')]);
      const fewer = edit(compare, [{ type: 'instance.listRemove', owner, nodeId, prop: 'items', itemId: row('Quay One').id }]);
      expect((fewer.pages[owner.id].nodes[nodeId] as unknown as { overrides?: unknown }).overrides).toEqual({ introLayout: { desktop: { 'var:headingShare': 5 } } });
      const looks = { compare, stack, tabs };
      const pages = Object.fromEntries(await Promise.all(Object.entries({ ...looks, fewer }).map(async ([k, s]) => [k, (await drawn(s, cases))[0]] as const)));

      const quayTwo = { name: 'Quay Two', area: '76 m²', drawing: two, opens: two, named: 'Quay Two, 76 m²', alt: 'Floorplan of Quay Two', href: 'https://example.com/plans/quay-two.pdf' };
      // The picture keeps the description it was given; the full-size view is named for its plan.
      const quayOne = { name: 'Quay One', area: '54 m²', drawing: one, opens: one, named: 'Quay One, 54 m²', alt: 'Floorplan of Quay Two', href: 'https://example.com/plans/quay-one.pdf' };
      // The desktop share is the owner's, on this placement's own introduction, at desktop widths alone.
      const split = new RegExp(`@media \\(min-width: 1024px\\) \\{\\s*(?:\\.so-o-${nodeId}-introLayout)+ \\{\\s*--floorplan-split: 5 !important;\\s*\\}\\s*\\}`);
      for (const [look, html] of Object.entries(pages)) {
        expect(layoutOf(html), look).toBe(look === 'fewer' ? 'compare' : look);
        expect(textOf(body(html), 'floorplan__heading')).toBe('Two homes, side by side');
        expect(html).toMatch(split);
        expect(html.match(/--floorplan-split: 5\b/g)).toHaveLength(1);
        // The site draws with its own type: Broadsheet's Newsreader, not Waypost's Playfair Display.
        expect(html.includes('Newsreader')).toBe(site === 'broadsheet');
      }
      for (const look of Object.keys(looks)) expect(panels(pages[look]), look).toMatchObject([quayTwo, quayOne]);
      // Each tab opens the panel of its own plan, the first open until the visitor chooses another.
      const tabbed = tabsOf(pages.tabs);
      expect(tabbed.map((t) => [t.label, t.selected])).toEqual([['Quay Two', 'true'], ['Quay One', 'false']]);
      for (const [i, panel] of panels(pages.tabs).entries()) expect([tabbed[i].controls, tabbed[i].label]).toEqual([panel.id, panel.name]);
      for (const [i, panel] of panels(pages.tabs).entries()) expect(panel.labelledBy).toBe(tabbed[i].id);
      expect(panels(pages.fewer)).toMatchObject([quayTwo]);
      expect(body(pages.fewer)).not.toContain('quay-one.pdf');
    });
  }
});

describe('the plans that open full size', () => {
  it('are named for their home on the opening, whatever their pictures are described as', async () => {
    const { state, cases } = componentProject(root, waypost, 'waypost', 'hero.plans', { only: ['development'] });
    const owner = { kind: 'page' as const, id: cases[0].pageId };
    const nodeId = state.pages[owner.id].rootIds[0];
    const homes = rowsOf(state, owner.id, nodeId, 'homes').filter((h) => (h.plan as Picture | undefined)?.assetId);
    const described = (alt: (i: number) => string) =>
      edit(state, homes.map((h, i) => ({ type: 'instance.setProp', owner, nodeId, prop: 'homes', itemId: h.id, field: 'plan', value: { ...(h.plan as Picture), alt: alt(i) } }) as EditOperation));
    const expected = homes.map((h) => ({ opens: urlOf(state, h.plan), named: h.size ? `${h.name}, ${h.size}` : h.name }));
    for (const s of [described(() => ''), described((i) => `Plan of ${String(homes[(i + 1) % homes.length].name)}`)]) {
      const [html] = await drawn(s, cases);
      const shown = pieces(body(html), 'plans__home', ['plans__text', 'plans__place']).map(opener);
      expect(shown).toEqual(expected);
    }
  });

  it('are named for their listing in a comparison of plans', async () => {
    const { state, cases } = componentProject(root, waypost, 'waypost', 'listing.compare', { only: ['plans'] });
    const owner = { kind: 'page' as const, id: cases[0].pageId };
    const nodeId = state.pages[owner.id].rootIds[0];
    const items = rowsOf(state, owner.id, nodeId, 'items').filter((h) => (h.plan as Picture | undefined)?.assetId);
    expect(items.length).toBeGreaterThan(1);
    const stale = edit(state, items.map((h, i) => ({ type: 'instance.setProp', owner, nodeId, prop: 'items', itemId: h.id, field: 'plan', value: { ...(h.plan as Picture), alt: `Plan of ${String(items[(i + 1) % items.length].title)}` } }) as EditOperation));
    const [html] = await drawn(stale, cases);
    const opened = tags(body(html), 'a', 'so-action--image').map((t) => ({ opens: attr(t, 'href'), named: attr(t, 'data-alt') }));
    expect(opened).toEqual(items.map((h) => ({ opens: urlOf(state, h.plan), named: h.title })));
  });
});

describe('a new download row', () => {
  it('claims no format until the owner names one', async () => {
    const { state, cases } = componentProject(root, waypost, 'waypost', 'block.download');
    const owner = { kind: 'page' as const, id: cases[0].pageId };
    const nodeId = state.pages[owner.id].rootIds[0];
    const added = edit(state, [{ type: 'instance.listInsert', owner, nodeId, prop: 'files', item: { title: 'Site plan' } }]);
    const row = rowsOf(added, owner.id, nodeId, 'files').find((f) => f.title === 'Site plan')!;
    expect(row.format).toBe('');
    const named = edit(added, [{ type: 'instance.setProp', owner, nodeId, prop: 'files', itemId: row.id, field: 'format', value: 'ZIP' }]);
    /** The format each file row shows, by the file's name. */
    const formats = async (s: ProjectState) => {
      const [html] = await drawn(s, [cases[0]]);
      return Object.fromEntries(pieces(body(html), 'download__item').map((r) => [textOf(r, 'download__title'), textOf(r, 'download__tile') ?? null]));
    };
    expect(await formats(added)).toMatchObject({ 'Site plan': null });
    expect(await formats(named)).toMatchObject({ 'Site plan': 'ZIP' });
  });
});

describe('Harbour & Hill’s asking prices', () => {
  const site = () => starterProject('waypost', 'harbour-hill').state;
  const propertiesOf = (s: ProjectState) => Object.values(s.collections).find((c) => c.settings.name === 'Properties')!;
  const titled = (s: ProjectState, title: string) => Object.values(propertiesOf(s).entries).find((e) => e.title === title)!;
  const update = (s: ProjectState, entryId: string, values: Record<string, unknown>): EditOperation => ({ type: 'entry.update', collectionId: propertiesOf(s).settings.id, entryId, values });
  const homePage = (s: ProjectState) => String(generateProject(s).get('src/routes/+page.svelte'));
  /** One entry's row in a page's list data, the one that shows its title: from its ID to the next row's. */
  function rowOf(page: string, entryId: string, title: string): string {
    const rows = page.split('{"id":"').filter((row) => row.startsWith(`${entryId}",`) && row.includes(JSON.stringify(title)));
    expect(rows, title).toHaveLength(1);
    return rows[0];
  }

  it('stand the homes on the town from the Properties collection, each in its place, with its link', () => {
    const s = site();
    expect(errors(s)).toEqual([]);
    const town = Object.values(s.pages[s.site.homePageId].nodes).find((n) => (n as InstanceNode).definitionId?.endsWith('hero.town')) as InstanceNode;
    expect(Object.keys(town.listSources ?? {})).toEqual(['homes']);
    const home = homePage(s);
    const placed = [
      ['Quay Cottage', '£395,000', 40.4, 61, false, '/properties/quay-cottage/'],
      ['Harbour Apartment', 'Under offer', 64, 57, false, '/properties/harbour-apartment/'],
      ['Hillside Villa', '£925,000', 74, 37, false, '/properties/hillside-villa/'],
      ['Orchard House', '£780,000', 87, 24.5, false, '/properties/orchard-house/'],
      ['Mill House', '£1,150,000', 0, 0, true, '/properties/mill-house/']
    ] as const;
    // In this order: the homes on the picture from left to right, then the one named under it.
    const order = placed.map(([title]) => home.indexOf(`{"id":"${titled(s, title).id}",`));
    expect(order.every((at, i) => at >= 0 && (i === 0 || at > order[i - 1]))).toBe(true);
    for (const [title, label, across, down, away, href] of placed) {
      const row = rowOf(home, titled(s, title).id, title);
      expect(row, title).toContain(JSON.stringify(label));
      if (!away) expect(row, title).toContain(`"across":${across},"down":${down}`);
      expect(row, title).toContain(`"away":${away}`);
      expect(row, title).toContain(`"link":{"href":"${href}"}`);
    }
    // The sold home stays on the Properties page and is not stood on the town.
    expect(home).not.toContain(JSON.stringify(titled(s, 'Chapel Row').id));
  });

  it('quote a changed asking price on Home, the Properties list and the property’s page, and the old one nowhere', () => {
    const s = site();
    const quay = titled(s, 'Quay Cottage');
    const before = String(quay.values!.price);
    expect(before).toBe('£395,000');
    const changed = edit(s, [update(s, quay.id, { price: 'Guide price £410,000' })]);
    expect(errors(changed)).toEqual([]);
    const after = generateProject(changed);
    const home = String(after.get('src/routes/+page.svelte'));
    const list = String(after.get('src/routes/properties/+page.svelte'));
    const page = String(after.get(entryFile(entryRoute(propertiesOf(changed), propertiesOf(changed).entries[quay.id])!)));
    for (const [where, text] of [['Home', rowOf(home, quay.id, quay.title)], ['Properties', rowOf(list, quay.id, quay.title)], ['its page', page]]) {
      expect(text, where).toContain('£410,000');
      expect(text, where).not.toContain(before);
    }
  });

  it('draw a home’s status on its plate in place of its price while its entry asks for it, and its price once it no longer does', async () => {
    const s = site();
    const flat = titled(s, 'Harbour Apartment');
    const price = String(flat.values!.price);
    const home: Case[] = [{ name: 'home', pageId: s.site.homePageId }];
    /** What each home's plate on the town says, by the home's name. */
    const plates = async (state: ProjectState) =>
      Object.fromEntries(pieces(body((await drawn(state, home))[0]), 'town__listing').map((plate) => [textOf(plate, 'town__name'), texts(plate, 'town__price')]));
    const flag = (status: string, on: boolean) => edit(s, [update(s, flat.id, { status, showStatusOnMap: on })]);
    expect((await plates(s))['Harbour Apartment']).toEqual(['Under offer']);
    expect((await plates(flag('Sale agreed', true)))['Harbour Apartment']).toEqual(['Sale agreed']);
    expect((await plates(flag('Sale agreed', false)))['Harbour Apartment']).toEqual([price]);
    expect((await plates(flag('', true)))['Harbour Apartment']).toEqual([]);
    // The others show their prices throughout.
    expect((await plates(s))['Quay Cottage']).toEqual(['£395,000']);
  });

  it('describe each property’s link on the Properties list by its status, its price and what the price is', async () => {
    const s = site();
    const list: Case[] = [{ name: 'properties', pageId: Object.values(s.pages).find((p) => p.route === '/properties/')!.id }];
    const html = body((await drawn(s, list))[0]);
    const described = tags(html, 'a', 'so-card-link').map((t) => attr(t, 'aria-describedby'));
    expect(described.length).toBe(6);
    const words = (ids: string) => ids.split(' ').map((id) => decode(new RegExp(`\\sid="${id}"[^>]*>([^<]*)<`).exec(html)?.[1] ?? '').trim());
    const quay = described.map((ids) => words(ids!)).find((w) => w.includes('£395,000'));
    expect(quay).toEqual(['Available', '£395,000', 'Illustrative guide price']);
  });

  it('show a home’s status in place of its price while its entry asks for it, and its price once it no longer does', () => {
    const s = site();
    const flat = titled(s, 'Harbour Apartment');
    expect(rowOf(homePage(s), flat.id, flat.title)).toContain('"status":"Under offer","showStatus":true');
    const available = edit(s, [update(s, flat.id, { status: 'Available', showStatusOnMap: false })]);
    expect(errors(available)).toEqual([]);
    const row = rowOf(homePage(available), flat.id, flat.title);
    expect(row).toContain(`"price":${JSON.stringify(flat.values!.price)}`);
    expect(row).toContain('"showStatus":false');
  });
});

describe('a new Listing cards section', () => {
  const NODE = 'n_newlisting';
  /** Each kit's collection, what it calls its card facts, in order, and one entry's as a card shows them. */
  const KITS = {
    'open-trail': { name: 'Tours', facts: ['Length', 'Pace', 'Start', 'Suits'], title: 'Headland Walk', values: ['6 hours', 'Moderate, 11\u00a0km', 'The harbour', 'Ten and over'] },
    'harbour-hill': { name: 'Properties', facts: ['Bedrooms', 'Bathrooms', 'Size', 'Tenure'], title: 'Hillside Villa', values: ['4', '2', '188 m²', 'Freehold'] },
    stonewater: { name: 'Homes', facts: ['Bedrooms', 'Size', 'Outside'], title: 'Quay Two', values: ['2', '76 m²', 'Balcony'] },
    'alder-house': { name: 'Rooms', facts: ['Sleeps', 'Bed', 'Size'], title: 'Valley Room', values: ['2 adults', 'King', '28 m²'] },
    'seaward-cottage': { name: 'The cottage', facts: ['Sleeps', 'Bedrooms', 'Bathrooms'], title: 'Seaward Cottage', values: ['5', '3', '1'] }
  };
  type Kit = keyof typeof KITS;
  type Pair = [label: string, value: string];
  const FACTS = [1, 2, 3, 4] as const;
  const homeOf = (s: ProjectState) => ({ kind: 'page' as const, id: s.site.homePageId });
  const nodeOf = (s: ProjectState) => s.pages[s.site.homePageId].nodes[NODE] as InstanceNode;
  const collectionOf = (s: ProjectState, name: string) => Object.values(s.collections).find((c) => c.settings.name === name)!;
  const set = (s: ProjectState, prop: string, value: unknown, item?: { itemId: string; field: string }): EditOperation => ({ type: 'instance.setProp', owner: homeOf(s), nodeId: NODE, prop, value, ...item });
  const update = (c: Collection, title: string, values: Record<string, unknown>): EditOperation => ({ type: 'entry.update', collectionId: c.settings.id, entryId: Object.values(c.entries).find((e) => e.title === title)!.id, values });

  /** The kit's site with the section (Listing cards unless told) inserted on Home, its heading and introduction the owner's own. */
  function placed(kit: Kit, componentId = 'listing.cards'): ProjectState {
    const { state } = starterProject('waypost', kit);
    return edit(state, [
      { type: 'node.insert', newNodeId: NODE, owner: homeOf(state), parentId: null, componentId },
      set(state, 'heading', 'Added by the owner'),
      set(state, 'lead', 'One more list of what we have.')
    ]);
  }

  /**
   * The section's entries shown from a collection, each item field from the entry field Studio's editor starts a
   * connection with (`connectionFor`, CollectionListControls.tsx, private to it): the field of its own name that fits,
   * else a card picture for a picture, the entry's page for a link and its title for the title.
   */
  function connected(s: ProjectState, collection: Collection): ProjectState {
    const items = s.components[nodeOf(s).definitionId].properties.items as ListProp;
    const sources = Object.entries(rowFieldSchemas(collection));
    const fields: Record<string, string> = {};
    for (const [name, target] of Object.entries(items.fields)) {
      const fits = sources.filter(([, source]) => !fieldFitProblem(source, target)).map(([field]) => field);
      const kind = target.type === 'image' ? 'cardImage' : target.type === 'link' ? 'entryLink' : name === items.titleField ? 'title' : undefined;
      const source = fits.find((field) => field === `field.${name}` || field === name) ?? fits.find((field) => field === kind);
      if (source) fields[name] = source;
    }
    return edit(s, [{ type: 'instance.setListSource', owner: homeOf(s), nodeId: NODE, prop: 'items', source: { query: { collectionId: collection.settings.id }, fields } }]);
  }

  /** Each card's facts by the card's title: every label with its value, in the order the cards of `html` show them. */
  const cardFacts = (html: string): Record<string, Pair[]> =>
    Object.fromEntries(
      pieces(html, 'listing__item').map((card) => {
        const [labels, values] = [texts(card, 'listing__fact-label'), texts(card, 'listing__fact-value')];
        expect(values).toHaveLength(labels.length);
        return [textOf(card, 'listing__title'), labels.map((label, i): Pair => [label, values[i]])];
      })
    );

  /** The column each of a card's facts stands in, card by card. */
  const columns = (html: string) => pieces(html, 'listing__item').map((card) => tags(card, 'div', 'listing__fact').map((t) => /listing__fact--(\d)/.exec(t)?.[1]).join(''));

  /** The inserted section alone, on Home as published. */
  async function section(s: ProjectState): Promise<string> {
    expect(errors(s)).toEqual([]);
    const [html] = await drawn(s, [{ name: 'home', pageId: s.site.homePageId }]);
    const own = body(html).split(/(?=<section\b)/).filter((section) => section.includes('Added by the owner'));
    expect(own).toHaveLength(1);
    return own[0];
  }
  const facts = async (s: ProjectState) => cardFacts(await section(s));

  it.each(Object.keys(KITS) as Kit[])('connected to the collection of %s names every entry’s facts as the collection does', async (kit) => {
    const { name, facts: names, title, values } = KITS[kit];
    const s = placed(kit);
    const collection = collectionOf(s, name);
    // The mapping's own list of fields says the same words: Fact 2 is filled from Bathrooms.
    expect(names.map((_, i) => collection.settings.fields![`fact${i + 1}`].label)).toEqual(names);
    const shown = await facts(connected(s, collection));
    expect(shown).toEqual(Object.fromEntries(Object.values(collection.entries).map((e) => [e.title, names.map((label, i) => [label, e.values![`fact${i + 1}`]])])));
    expect(shown[title]).toEqual(names.map((label, i) => [label, values[i]]));
  });

  it('names its own rooms Sleeps, Bed and Size, and shows the owner’s rooms again once it is disconnected', async () => {
    const s = placed('open-trail');
    expect(await facts(s)).toMatchObject({ 'Valley Room': [['Sleeps', '2 adults'], ['Bed', 'King'], ['Size', '28 m²']] });
    const { id } = rowsOf(s, s.site.homePageId, NODE, 'items').find((item) => item.title === 'Valley Room')!;
    const own = edit(s, [set(s, 'items', 'Floor', { itemId: id, field: 'factLabel3' }), set(s, 'items', 'First', { itemId: id, field: 'fact3' })]);
    const rooms = await facts(own);
    expect(rooms['Valley Room']).toEqual([['Sleeps', '2 adults'], ['Bed', 'King'], ['Floor', 'First']]);
    const on = connected(own, collectionOf(own, 'Tours'));
    expect(Object.keys(await facts(on))).toContain('Headland Walk');
    expect(await facts(edit(on, [{ type: 'instance.setListSource', owner: homeOf(s), nodeId: NODE, prop: 'items', source: null }]))).toEqual(rooms);
  });

  it('keeps a label the owner writes over the collection’s, and gives the collection’s back when it is cleared', async () => {
    const start = placed('open-trail');
    const s = connected(start, collectionOf(start, 'Tours'));
    const before = await facts(s);
    const written = await facts(edit(s, [set(s, 'factLabel1', 'Time on the path')]));
    expect(written).toEqual(Object.fromEntries(Object.entries(before).map(([title, [[, length], ...rest]]) => [title, [['Time on the path', length], ...rest]])));
    expect(await facts(edit(edit(s, [set(s, 'factLabel1', 'Time on the path')]), [set(s, 'factLabel1', '')]))).toEqual(before);
  });

  it('shows no fact its collection does not name until the owner names it, on one entry or on the section', async () => {
    const start = placed('harbour-hill');
    // A collection of the owner's own: the same facts, with nothing said of what they are.
    const unnamed = structuredClone(start);
    const { fields } = collectionOf(unnamed, 'Properties').settings;
    for (const n of FACTS) (fields![`factLabel${n}`] as { default: string }).default = '';
    const s = connected(unnamed, collectionOf(unnamed, 'Properties'));
    const none = Object.fromEntries(Object.values(collectionOf(s, 'Properties').entries).map((e) => [e.title, []]));
    expect(await facts(s)).toEqual(none);
    // Without the labels in its mapping, as for a collection that has no such fields, the facts stay out as well.
    const { query, fields: map } = nodeOf(s).listSources!.items;
    const bare = edit(start, [{ type: 'instance.setListSource', owner: homeOf(s), nodeId: NODE, prop: 'items', source: { query: { ...query }, fields: Object.fromEntries(Object.entries(map).filter(([field]) => !field.startsWith('factLabel'))) } }]);
    expect(await facts(bare)).toEqual(none);
    expect((await facts(edit(bare, [set(s, 'factLabel2', 'Bathrooms')])))['Hillside Villa']).toEqual([['Bathrooms', '2']]);
    // Named on one entry, that entry alone shows it.
    expect(await facts(edit(s, [update(collectionOf(s, 'Properties'), 'Hillside Villa', { factLabel1: 'Bedrooms' })]))).toEqual({ ...none, 'Hillside Villa': [['Bedrooms', '4']] });
  });

  it('leaves out a fact whose label one entry clears, and only there', async () => {
    const start = placed('open-trail');
    const s = connected(start, collectionOf(start, 'Tours'));
    const before = await facts(s);
    const cleared = await section(edit(s, [update(collectionOf(s, 'Tours'), 'Headland Walk', { factLabel2: '' })]));
    expect(cardFacts(cleared)).toEqual({ ...before, 'Headland Walk': before['Headland Walk'].filter(([label]) => label !== 'Pace') });
    // Its other facts stay in the columns the other tours show them in.
    expect(columns(cleared).sort()).toEqual(['1234', '1234', '1234', '1234', '134']);
  });

  it('closes the column of a fact the owner fills from nothing', async () => {
    const start = placed('open-trail');
    const s = connected(start, collectionOf(start, 'Tours'));
    const { query, fields: { fact2: _pace, ...rest } } = nodeOf(s).listSources!.items;
    const without = await section(edit(s, [{ type: 'instance.setListSource', owner: homeOf(s), nodeId: NODE, prop: 'items', source: { query: { ...query }, fields: rest } }]));
    expect(cardFacts(without)['Headland Walk'].map(([label]) => label)).toEqual(['Length', 'Start', 'Suits']);
    expect(tags(without, 'section', 'listing--slots-3')).toHaveLength(1);
    expect(new Set(columns(without))).toEqual(new Set(['123']));
  });

  it('reads the section’s label over the entries’, each entry under its own label and never another’s, in one set of columns', async () => {
    const { state, cases } = componentProject(root, waypost, 'waypost', 'listing.cards', { only: ['mixed-labels'] });
    const html = body((await drawn(state, cases))[0]);
    const expected: Record<string, Pair[]> = {
      'Headland Walk': [['Length', '6 hours'], ['Pace', 'Moderate']],
      'Estuary Paddle': [['Length', '3 hours'], ['Effort', 'Easy'], ['Start', 'The boatyard'], ['Suits', 'Ages 12 and over']],
      'Ridge Day': [['Length', '7 hours']]
    };
    expect(cardFacts(html)).toEqual(expected);
    // Start and Suits are named by the second entry alone, and their columns are kept for every card.
    expect(tags(html, 'section', 'listing--slots-4')).toHaveLength(1);
    expect(columns(html)).toEqual(['12', '1234', '1']);
    // The site's Markdown copy reads the same labels over the same facts.
    const read = outlineReads(state, cases[0].pageId)!.filter(({ key }) => /(?:^|\.)fact/.test(key)).map(({ words }) => words);
    expect(read).toEqual(Object.values(expected).flat(2));
  });

  it('lists an entry’s facts in Content, never the labels its cards give them', () => {
    for (const kit of Object.keys(KITS) as Kit[]) {
      const { state } = starterProject('waypost', kit);
      const { name, facts: names, title, values } = KITS[kit];
      const collection = collectionOf(state, name);
      const entry = Object.values(collection.entries).find((e) => e.title === title)!;
      const kind = entry.values!.kicker ? [{ label: 'Kind', value: entry.values!.kicker }] : [];
      expect(recordFacts(state, collection, entry), kit).toEqual([...kind, ...[0, 1].map((i) => ({ label: names[i], value: values[i] }))]);
      expect(recordFacts(state, collection, { ...entry, values: {} }), kit).toEqual([]);
    }
  });

  /** Each compared listing's facts by its title, and the line of the sheet each stands on. */
  const comparedFacts = (html: string): Record<string, Pair[]> =>
    Object.fromEntries(
      pieces(html, 'register__entry').map((e) => {
        const [labels, values] = [texts(e, 'register__label'), texts(e, 'register__value')];
        expect(values).toHaveLength(labels.length);
        return [compared(e).title, labels.map((label, i): Pair => [label, values[i]])];
      })
    );
  /** A compared listing's title, and the page it opens. */
  const compared = (e: string) => {
    const [, link, title] = /register__title[^>]*>(?:\s|<!--[^>]*-->)*(<a\b[^>]*>)?(?:\s|<!--[^>]*-->)*<span\b[^>]*>([^<]*)</.exec(e)!;
    return { title: decode(title), opens: /\shref="([^"]*)"/.exec(link ?? '')?.[1] };
  };
  const placedItems = (state: ProjectState, componentId: string) =>
    Object.values(state.pages).flatMap((p) => Object.values(p.nodes) as unknown as { definitionId?: string; props: { items: { title: string; link: unknown }[] } }[]).find((n) => n.definitionId?.endsWith(componentId))!.props.items;
  const lines = (html: string) => pieces(html, 'register__entry').map((e) => [...e.matchAll(/--register-line:\s*(\d)/g)].map((m) => m[1]).join(''));

  it.each(Object.keys(KITS) as Kit[])('that compares the listings of %s names every entry’s facts as the collection does', async (kit) => {
    const { name, facts: names, title, values } = KITS[kit];
    const s = placed(kit, 'listing.compare');
    const collection = collectionOf(s, name);
    const shown = comparedFacts(await section(connected(s, collection)));
    expect(shown[title]).toEqual(names.map((label, i) => [label, values[i]]));
    expect(shown).toEqual(Object.fromEntries(Object.values(collection.entries).map((e) => [e.title, names.map((label, i) => [label, e.values![`fact${i + 1}`]])])));
  });

  it('that compares listings takes the owner’s label over the collection’s, and shows no fact nobody has named', async () => {
    const start = placed('stonewater', 'listing.compare');
    const s = connected(start, collectionOf(start, 'Homes'));
    const written = comparedFacts(await section(edit(s, [set(s, 'factLabel2', 'Floor area')])));
    const was = comparedFacts(await section(s));
    expect(was['Quay Two'].map(([label]) => label)).not.toContain('Floor area');
    expect(written).toEqual(Object.fromEntries(Object.entries(was).map(([title, facts]) => [title, facts.map(([label, value], i) => [i === 1 ? 'Floor area' : label, value])])));
    expect(written['Quay Two']).toEqual([['Bedrooms', '2'], ['Floor area', '76 m²'], ['Outside', 'Balcony']]);
    const cleared = await section(edit(s, [update(collectionOf(s, 'Homes'), 'Quay Two', { factLabel2: '' })]));
    expect(comparedFacts(cleared)).toEqual({ ...was, 'Quay Two': [['Bedrooms', '2'], ['Outside', 'Balcony']] });
    // Its other facts stay on the lines the other homes show them on.
    expect(lines(cleared).sort()).toEqual(['123', '123', '123', '13']);
  });

  it('that compares listings of two kinds reads each under its own labels', async () => {
    const { state, cases } = componentProject(root, waypost, 'waypost', 'listing.compare', { only: ['own-labels'] });
    const html = body((await drawn(state, cases))[0]);
    const given = placedItems(state, 'listing.compare');
    expect(pieces(html, 'register__entry').map(compared)).toEqual(given.map((item) => ({ title: item.title, opens: (item.link as { target: string }).target })));
    const shown = Object.values(comparedFacts(html));
    expect(shown.map((facts) => facts.map(([label]) => label))).toEqual([['Bedrooms', 'Size', 'Outside'], ['Bedrooms', 'Floor area', 'Garden'], ['Sleeps', 'Size'], ['Bedrooms', 'Size', 'Outside']]);
    const read = outlineReads(state, cases[0].pageId)!.filter(({ key }) => /(?:^|\.)fact/.test(key)).map(({ words }) => words);
    expect(read).toEqual(shown.flat(2));
  });
});
