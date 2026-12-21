/**
 * Every theme's content (page layouts, patterns, site kits and style variations) runs through Studio's own engine
 * as the app runs it: each theme is made into a release, loaded by the pack loader, registered, and every layout,
 * pattern, variation and kit of its own is then used through the same operations the editor sends (the checks in
 * helpers/theme-checks.ts). Nothing it makes may keep a placeholder, link to a page that is not there, or fail to
 * generate. Foundation's own expectations (its layouts by name, its kits' words and pictures) follow.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ImageValue, InstanceNode, LinkValue, ProjectState } from '@shared/types';
import type { ThemePack } from '@catalogue/pack';
import { PAGE_LAYOUT_CATEGORIES } from '@catalogue/content';
import { listThemes, registerPacks } from '@catalogue/index';
import { createStarterState, startersFor } from '@catalogue/starters';
import { applyOperations } from '@pipeline/apply';
import { collectionSourceProblems } from '@engine/collection-sources';
import { sampleAssetId } from '@engine/theme-content';
import { installComponent, makeInstance } from '@engine/install';
import { unlinkedButtons } from '@generator/checks';
import { generateProject } from '@generator/index';
import { entryFile } from '@generator/routes';
import { entryRoute } from '@shared/collections';
import { validateState } from '@pipeline/validate';
import { checkExample, retrieveExamples } from '@agent/examples';
import { FOUNDATION_PACK, THEMES } from '@themes/index';
import { MULLION_PACK } from '@themes/mullion/index';
import { loadedRelease } from './helpers/release';
import { kitStartProblems } from '../shared/kit-health';
import { instances, kitProblems, layoutProblems, leftovers, pageAt, patternProblems, siteWithPages, strandedIn, variationProblems } from './helpers/theme-checks';

// Releases encode their sample pictures with sharp; the stand-in makes the same files without the native library.
vi.mock('sharp', () => import('./helpers/sharp-stand-in'));

const previous = listThemes();
const root = mkdtempSync(join(tmpdir(), 'so-content-'));
let packs: ThemePack[] = [];
beforeAll(async () => {
  packs = [];
  for (const authored of THEMES) packs.push(await loadedRelease(authored, root));
  registerPacks(packs);
});
afterAll(() => {
  registerPacks(previous);
  rmSync(root, { recursive: true, force: true });
});

const pack = (id: string) => packs.find((p) => p.id === id)!;
/** The themes whose content is Foundation's: Foundation, and its development fixture, which shares it. */
const FOUNDATIONS = THEMES.filter((t) => t.switchFamily === 'foundation').map((t) => t.id);

describe("Foundation's content", () => {
  it('has the page layouts Studio asks for by name, and more of every kind', () => {
    const ids = FOUNDATION_PACK.pageLayouts!.map((l) => l.id);
    expect(ids.slice(0, 6)).toEqual(['intro', 'services', 'about', 'contact', 'pricing', 'faq']);
    expect(ids.length).toBeGreaterThanOrEqual(12);
    expect(new Set(FOUNDATION_PACK.pageLayouts!.map((l) => l.category))).toEqual(new Set(PAGE_LAYOUT_CATEGORIES));
    const intro = FOUNDATION_PACK.pageLayouts!.find((l) => l.id === 'intro')!;
    expect(intro.tree.rootIds).toHaveLength(1);
    expect(intro.tree.nodes[intro.tree.rootIds[0]]).toMatchObject({ componentId: 'intro.page', props: { heading: '{pageTitle}' } });
  });

  it('files every pattern under a category its components use', () => {
    const categories = new Set(FOUNDATION_PACK.components.map((c) => c.category));
    expect(FOUNDATION_PACK.patterns!.length).toBeGreaterThanOrEqual(15);
    for (const p of FOUNDATION_PACK.patterns!) expect(categories, p.id).toContain(p.category);
  });

  it('starts new projects from the Business kit, new blogs on the article layout and sections lifting in, and shares all of it with its fixture', () => {
    expect(FOUNDATION_PACK.defaults).toEqual({ siteKit: 'business', entryLayout: 'article', motion: { entrance: 'lift', speed: 'standard' } });
    expect(FOUNDATION_PACK.collectionLayouts!.find((l) => l.id === 'article')).toMatchObject({ target: 'entry', kind: 'editorial' });
    expect(FOUNDATIONS).toEqual(['foundation', 'foundation-alt']);
    for (const id of FOUNDATIONS) expect(pack(id).switchFamily, id).toBe('foundation');
    for (const key of ['pageLayouts', 'patterns', 'siteKits', 'styleVariations', 'collectionLayouts', 'media', 'defaults'] as const) expect(pack('foundation-alt')[key], key).toEqual(pack('foundation')[key]);
    expect(startersFor('foundation')[0]).toMatchObject({ id: 'business', kit: true, samples: true });
  });

  it('keeps the sample pictures’ names and descriptions, in the public domain', () => {
    expect(pack('foundation').media!.map((m) => [m.id, m.name, m.alt, m.license])).toEqual([
      ['hero', 'Hero interior', 'A bright living room with oak furniture and linen curtains', 'CC0-1.0'],
      ['studio', 'Studio table', 'Material samples and drawings spread across a studio table', 'CC0-1.0'],
      ['kitchen', 'Kitchen', 'A calm kitchen with timber cabinets and a stone worktop', 'CC0-1.0'],
      ['bedroom', 'Bedroom', 'A quiet bedroom with soft morning light', 'CC0-1.0'],
      ['reading', 'Reading nook', 'A reading corner with an armchair and shelves of books', 'CC0-1.0'],
      ['dining', 'Dining room', 'A dining table set beside a tall window', 'CC0-1.0'],
      ['green-kitchen', 'Green kitchen', 'A deep green fluted kitchen island with a rounded end, three oak stools and low sun across the wall', 'CC0-1.0'],
      ['cobalt-chair', 'Cobalt chair', 'A round cobalt blue armchair with an open book on its arm, in late sun', 'CC0-1.0'],
      ['dining-dusk', 'Dining room at dusk', 'A long dark oak table under one wide glowing lamp, in a deep green room at dusk', 'CC0-1.0'],
      ['staircase', 'Staircase', 'A curved plaster staircase with pale oak treads beside an arched window', 'CC0-1.0'],
      ['lamp-on', 'Lamp left on', 'A small lamp left on beside an old green armchair, with a book face down on its arm and a mug on the floor', 'CC0-1.0'],
      ['door', 'Open door', 'A dark green front door standing ajar at dusk, warm light on the steps', 'CC0-1.0'],
      ['desk', 'Writing desk', 'An open notebook and a blue pen on a white desk by a window', 'CC0-1.0'],
      ['model', 'Card model', 'A hand setting a tiny stool into a card model of a kitchen, on the worktop of the same kitchen at full size', 'CC0-1.0'],
      ['midday', 'Garden room at noon', 'A low plaster bench under an arched window, with a sharp patch of sun on the floor', 'CC0-1.0'],
      ['team', 'Three at the table', 'Three designers at a messy oak table, working on a card model of a kitchen', 'CC0-1.0'],
      ['hours', 'One room, four hours', 'One green dining room in four strips: at dawn, at noon, in late sun and after dark under a lamp', 'CC0-1.0'],
      ['green-door', 'Green door in the rain', 'A dark green shopfront on a wet morning, its door half open and its windows lit', 'CC0-1.0'],
      ['bring', 'Things to bring', 'A floor plan drawn on a napkin, four instant photographs and an old brass lamp on an oak table', 'CC0-1.0'],
      ['drawn-chair', 'Drawing of a chair', 'Pencil sketch of a round armchair painted deep blue, the gap to the wall marked with an arrow', 'CC0-1.0'],
      ['drawn-kitchen', 'Drawing of a kitchen', 'Pencil sketch of a small kitchen with a dog asleep by the counter and daylight on the worktop in blue', 'CC0-1.0'],
      ['drawn-white', 'Drawing of two walls', 'Pencil sketch of a corner with a test square of paint on each wall, outlined in blue', 'CC0-1.0'],
      ['drawn-corner', 'Drawing of a reading corner', 'Pencil sketch from above of a chair, a table and a lamp inside a square drawn in blue', 'CC0-1.0'],
      ['test-patches', 'Test patches', 'Brushed squares of off-white paint on two bare walls, over a dust sheet and an open tin', 'CC0-1.0'],
      ['school-morning', 'Kitchen on a school morning', 'A man at the stove, a girl doing homework among the cereal bowls and a brown dog lying in the way', 'CC0-1.0'],
      ['landing-chair', 'Chair on a landing', 'A worn green armchair and a black reading lamp under a sloping ceiling, with rain on the window', 'CC0-1.0'],
      ['drawn-wall', 'Drawing of a kitchen wall', 'Pencil drawing of a kitchen wall: a drawer pulled out over a sleeping dog, a blue square of paint by the window and a stool', 'CC0-1.0'],
      ['on-the-table', 'On the table', 'Blue wool, a sketch of a chair, paint tests and a tape measure left lying on a scratched table', 'CC0-1.0'],
      ['round-table', 'Round table', 'A round walnut table from above, laid with a floor plan, green cloth and brass, and a black diary with house keys', 'CC0-1.0'],
      ['four-lights', 'Window seat, four hours', 'One green window seat in four strips: at dawn, at midday, in late sun and after dark under a lamp', 'CC0-1.0'],
      ['corner-morning', 'Corner at breakfast', 'A round table and a green chair by a window in early sun, with half a slice of toast left on a plate', 'CC0-1.0'],
      ['corner-night', 'Corner after dark', 'The same table and chair at night, under one lit globe lamp, with a glass of wine', 'CC0-1.0'],
      ['corner-square', 'Corner, before', 'A card model of a kitchen island with a square end, a curve pencilled on its corner and a tiny stool jammed against it', 'CC0-1.0'],
      ['corner-round', 'Corner, cut round', 'The same card island with its end cut round, the stool standing clear and scissors beside the offcuts', 'CC0-1.0'],
      ['plan-floor', 'Plan on the floor', 'A large drawing of a room unrolled on bare floorboards in the sun, a sofa circled in blue and moved nearer the window', 'CC0-1.0'],
      ['table-long', 'Table along the wall', 'A card model of a kitchen from above, its table lengthways and in the way of the door', 'CC0-1.0'],
      ['table-turned', 'Table turned', 'The same card model from above, its table turned and the way in clear', 'CC0-1.0'],
      ['person-1', 'Portrait 1', 'Portrait of Hannah Wells', 'CC0-1.0'],
      ['person-2', 'Portrait 2', 'Portrait of Marcus Lee', 'CC0-1.0'],
      ['person-3', 'Portrait 3', 'Portrait of Sofia Alvarez', 'CC0-1.0']
    ]);
  });
});

// Every theme is held to its own content, whatever it has: a theme with none yet has nothing to fail. The content is
// the theme's as authored, used through its loaded release, so an item the release lost fails rather than goes unchecked.
describe.each(THEMES.map((t) => [t.id, t] as const))('%s content', (themeId, theme) => {
  it('makes a page from each of its layouts', () => {
    expect(layoutProblems(themeId, theme.pageLayouts ?? [])).toEqual([]);
  });

  it('inserts each of its patterns', () => {
    expect(patternProblems(themeId, theme.patterns ?? [])).toEqual([]);
  });

  it('applies each of its style variations, alone and over another, every contrast pair still reading', () => {
    expect(variationProblems(pack(themeId), theme.styleVariations ?? [])).toEqual([]);
  });

  it('makes a whole site from each of its kits, with and without sample pictures', () => {
    expect(kitProblems(pack(themeId), theme.siteKits ?? [], theme.pageLayouts ?? [])).toEqual([]);
  });

  it('starts each kit’s new site with no error, heading or layout warning in Project health beside every other theme, which may lend it layouts', () => {
    expect(kitStartProblems(pack(themeId), theme.siteKits ?? [])).toEqual([]);
  });
});

describe.each(FOUNDATIONS)("%s, on Foundation's content", (themeId) => {
  it('makes the intro layout’s heading the page’s title', () => {
    const r = applyOperations(siteWithPages(themeId), [{ type: 'page.create', title: 'Our page', route: '/our-page/', layoutId: 'intro' }]);
    expect(instances(r.state, r.results[0].pageId as string)[0].props.heading).toBe('Our page');
  });

  it.each(['home-studio', 'home-centered', 'home-product', 'landing'])('makes the links on %s to pages the site does not have into no link, with no label', (layoutId) => {
    const r = applyOperations(createStarterState('blank', 'Harbor Studio', false, themeId), [{ type: 'page.create', title: 'Home again', route: '/home-again/', layoutId }]);
    const links = Object.values(r.state.pages[r.results[0].pageId as string].nodes).filter((n) => n.kind === 'link');
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(link).toMatchObject({ link: { type: 'none' }, label: '' });
    expect(leftovers(r.state)).toEqual([]);
  });

  it('lists every page of each kit in the header’s menu, in order', () => {
    for (const kit of pack(themeId).siteKits!) {
      const s = createStarterState(kit.id, 'Harbor Studio', false, themeId);
      const header = Object.values(s.site.shell.header!.nodes)[0] as InstanceNode;
      const links = (header.props.links as Array<{ label: string; link: LinkValue }>).filter((l) => l.link.type === 'page');
      expect(links.map((l) => l.link.target), kit.id).toEqual(s.site.pageOrder);
    }
  });

  it('sends each package on the pricing layout to Contact, or shows no link without it', () => {
    const linksOf = (st: ProjectState, pageId: string) => Object.values(st.pages[pageId].nodes).flatMap((n) => (n.kind === 'link' ? [n as unknown as { text: string; link: LinkValue }] : []));
    const withContact = applyOperations(siteWithPages(themeId), [{ type: 'page.create', title: 'Prices', route: '/prices/', layoutId: 'pricing' }]);
    const contact = pageAt(withContact.state, '/contact/');
    expect(linksOf(withContact.state, withContact.results[0].pageId as string).map((l) => l.link)).toEqual([0, 1, 2].map(() => ({ type: 'page', target: contact.id })));
    const without = applyOperations(createStarterState('blank', 'Harbor Studio', false, themeId), [{ type: 'page.create', title: 'Prices', route: '/prices/', layoutId: 'pricing' }]);
    expect(linksOf(without.state, without.results[0].pageId as string).map((l) => l.link.type)).toEqual(['none', 'none', 'none']);
  });
});

describe('component defaults', () => {
  /** The same in a manifest: each prop's default, the defaults a new list item or an object starts with, and theirs. */
  const strandedSchema = (props: Record<string, { default?: unknown; fields?: Record<string, never> }>, where: string): string[] => {
    const defaults = Object.fromEntries(Object.entries(props).filter(([, p]) => p.default !== undefined).map(([k, p]) => [k, p.default]));
    return [...strandedIn(defaults, where), ...Object.entries(props).flatMap(([k, p]) => (p.fields ? strandedSchema(p.fields, `${where}.${k}`) : []))];
  };

  it.each(THEMES.map((t) => [t.id, t] as const))('%s: no default gives a button label without its link', (_id, theme) => {
    expect(theme.components.flatMap((c) => strandedSchema(c.properties as never, c.componentId))).toEqual([]);
  });

  // A button with a label and no destination is left out of the site and flagged in the editor: a component placed as
  // it comes must have none, so its sample buttons either go somewhere in any site or wait for the author to fill both.
  it.each(THEMES.map((t) => [t.id] as const))('%s: no component starts with a button that goes nowhere', (themeId) => {
    const s = createStarterState('blank', 'Harbor Studio', false, themeId);
    const found: string[] = [];
    for (const c of pack(themeId).components) {
      const node = makeInstance(s.components[installComponent(s, c.componentId)]);
      for (const b of unlinkedButtons(s, { rootIds: [node.id], nodes: { [node.id]: node } })) found.push(`${c.componentId}: "${b.label}"`);
    }
    expect(found).toEqual([]);
  });
});

describe('the Business kit', () => {
  it('is an interior design studio: its pages, words, sections and pictures', () => {
    const s = createStarterState('business', 'Harbor Studio', true, 'foundation');
    const picture = (id: string) => sampleAssetId('foundation', id);
    expect(s.site.description).toBe('Harbor Studio is an independent interior design studio creating calm, practical homes and small workplaces.');
    const home = pageAt(s, '/');
    const about = pageAt(s, '/about/');
    const contact = pageAt(s, '/contact/');
    expect([home.title, about.title, contact.title]).toEqual(['Home', 'About', 'Contact']);
    expect(about.seo.description).toBe('Meet the team behind Harbor Studio.');
    expect(contact.seo.description).toBe('Contact Harbor Studio.');
    const sections = (pageId: string) => instances(s, pageId).filter((n) => s.pages[pageId].rootIds.includes(n.id));
    const ids = (pageId: string) => sections(pageId).map((n) => n.definitionId.replace(/^foundation\./, ''));
    expect(ids(home.id)).toEqual(['hero.split', 'hero.screenshot', 'pricing.menu', 'cta.banner']);
    expect(ids(about.id)).toEqual(['hero.screenshot', 'media.gallery']);
    expect(ids(contact.id)).toEqual(['hero.screenshot', 'contact.details', 'hero.screenshot', 'faq.list']);

    const [hero, finished, prices, cta] = sections(home.id);
    // The card model leads, then one corner of it before and after the scissors, then the kitchen it became.
    expect(Object.values(home.nodes).flatMap((n) => (n.kind === 'image' ? [(n.image as ImageValue).assetId] : []))).toEqual([picture('corner-square'), picture('corner-round')]);
    expect(hero.variants).toEqual({ layout: 'media-start', tone: 'inverse' });
    expect(hero.props).toMatchObject({
      eyebrow: '',
      heading: 'Try the room before we build it',
      primaryLabel: 'Start a project',
      primaryLink: { type: 'page', target: contact.id },
      secondaryLabel: ''
    });
    expect((hero.props.image as ImageValue).assetId).toBe(picture('model'));
    expect(finished.anchor).toBe('work');
    expect(finished.props).toMatchObject({ heading: 'Then, at full size', headingLevel: 'h2' });
    expect((finished.props.image as ImageValue).assetId).toBe(picture('green-kitchen'));
    expect(prices.variants).toEqual({ tone: 'muted' });
    expect((prices.props.items as Array<{ name: string; price: string }>).map((i) => [i.name, i.price])).toEqual([
      ['A first call', 'Free'],
      ['A visit at home', '$350'],
      ['One room', 'From $1,900'],
      ['The whole house', 'By quote']
    ]);
    expect(cta.variants).toEqual({ layout: 'start', tone: 'muted' });
    expect(cta.props).toMatchObject({ heading: 'Bring a sketch. A napkin will do.', primaryLabel: 'Tell us about it', primaryLink: { type: 'page', target: contact.id }, secondaryLabel: '' });

    const [table, turned] = sections(about.id);
    expect(table.props).toMatchObject({ heading: 'A wet Tuesday at the table' });
    // The three of them are pictured together at work, and named by what each is doing in the picture.
    expect((table.props.image as ImageValue).assetId).toBe(picture('team'));
    const words = Object.values(about.nodes).flatMap((n) => (n.kind === 'text' ? [n.text] : []));
    expect(words).toEqual(expect.arrayContaining(['Hannah Wells', ' (Founder & lead designer)', 'Marcus Lee', ' (Project manager)', 'Sofia Alvarez', ' (Interior designer)', 'Our first table was four feet wide']));
    // One room in card twice, its table turned between them.
    expect((turned.props.images as Array<{ image: ImageValue }>).map((i) => i.image.assetId)).toEqual([picture('table-long'), picture('table-turned')]);
    expect(Object.values(about.nodes).flatMap((n) => (n.kind === 'link' ? [[n.label, n.link]] : []))).toEqual([['Arrange a call', { type: 'page', target: contact.id }]]);
    // Contact is the shop itself: its name for the door across the front, and how to reach it on the same paint,
    // in fields that follow Site details (tests/kit-contact-details.test.ts).
    const [visit, lettering] = sections(contact.id);
    expect(visit.props).toMatchObject({ heading: 'Look for the green door' });
    expect((visit.props.image as ImageValue).assetId).toBe(picture('green-door'));
    expect(lettering.variants).toEqual({ layout: 'lettering', tone: 'inverse' });
    expect((lettering.props.items as Array<{ value: string; link: LinkValue }>).map((i) => [i.value, i.link])).toEqual([
      ['+1 555 0134', { type: 'tel', target: '+15550134' }],
      ['hello@example.com', { type: 'email', target: 'hello@example.com' }],
      ['12 Harbor Lane, Millbrook', { type: 'none', target: '' }],
      ['Monday to Friday, 9am – 5pm', { type: 'none', target: '' }]
    ]);
    expect(Object.values(contact.nodes).filter((n) => n.kind === 'link')).toEqual([]);

    const header = Object.values(s.site.shell.header!.nodes)[0] as InstanceNode;
    expect(header.props).toMatchObject({ siteName: 'Harbor Studio', ctaLabel: 'Get in touch', ctaLink: { type: 'page', target: contact.id } });
    expect((header.props.links as Array<{ label: string }>).map((l) => l.label)).toEqual(['Home', 'First visit', 'One room', 'Whole house', 'About', 'Contact']);
    const footer = Object.values(s.site.shell.footer!.nodes)[0] as InstanceNode;
    expect(footer.props).toMatchObject({ tagline: 'The first thing we make you is easy to change.', copyright: '© {year} Harbor Studio. Interior design for homes and small workplaces in Millbrook.' });
  });
});

describe('the Studio kit', () => {
  it('gives its buttons each to its page, and a layout’s too, less the one to a page it has not got', () => {
    const s = createStarterState('studio', 'Harbor Studio', false, 'foundation');
    const contact = { type: 'page', target: pageAt(s, '/contact/').id };
    const work = { type: 'page', target: pageAt(s, '/work/').id };
    const on = (state: ProjectState, pageId: string, id: string) => instances(state, pageId).find((n) => n.definitionId.endsWith(id))!;
    const home = pageAt(s, '/').id;
    // Home opens on one corner twice, by day and after dark, with its one button to the Work page.
    const opening = Object.values(s.pages[home].nodes);
    expect(opening.flatMap((n) => (n.kind === 'link' ? [n.link] : []))).toContainEqual(work);
    expect(on(s, home, 'cta.banner').props).toMatchObject({ primaryLabel: 'Start a project', primaryLink: contact, secondaryLabel: '' });

    // The theme's own studio Home, added to this site.
    const r = applyOperations(s, [{ type: 'page.create', title: 'Home again', route: '/home-again/', layoutId: 'home-studio' }]);
    const again = r.results[0].pageId as string;
    const links = Object.values(r.state.pages[again].nodes).filter((n) => n.kind === 'link');
    expect(links).toContainEqual(expect.objectContaining({ label: 'See the work', link: work }));
    expect(links).toContainEqual(expect.objectContaining({ label: 'Book a consultation', link: contact }));
    // No Pricing page: the way to it is not there at all.
    expect(links.find((n) => n.name === 'Pricing')).toMatchObject({ label: '', link: { type: 'none' } });
  });
});

describe('the Journal kit', () => {
  it('makes the journal with its posts on the article layout, shown on and linked from Home, and in the menu', () => {
    const s = createStarterState('journal', 'Harbor Studio', true, 'foundation');
    const journal = s.collections.journal;
    expect(journal.settings).toMatchObject({ name: 'Journal', route: '/journal/', kind: 'editorial' });
    const entries = Object.values(journal.entries);
    expect(entries.map((e) => e.title).sort()).toEqual(['A reading corner in a square meter', 'Choosing a white that stays white', 'Start with the chair, not the sofa', 'Three questions to ask before you plan a kitchen']);
    expect(entries.every((e) => !e.draft)).toBe(true);
    // Each post keeps the credit its kit gives it.
    expect(Object.fromEntries(entries.map((e) => [e.title, e.authors]))).toEqual({
      'A reading corner in a square meter': [{ credit: 'Hannah Wells' }],
      'Choosing a white that stays white': [{ credit: 'Sofia Alvarez' }],
      'Start with the chair, not the sofa': [{ credit: 'Sofia Alvarez' }],
      'Three questions to ask before you plan a kitchen': [{ credit: 'Hannah Wells' }]
    });
    const home = pageAt(s, '/');
    // The newest note opens the page with the three before it under it, a link leads to the rest, and one further down to
    // who writes them.
    const nodes = Object.values(s.pages[home.id].nodes);
    expect(nodes.flatMap((n) => (n.kind === 'repeat' ? [n.list] : []))).toMatchObject([{ $query: { collectionId: 'journal', limit: 1 } }, { $query: { collectionId: 'journal', offset: 1, limit: 3 } }]);
    expect(nodes.filter((n) => n.kind === 'text' && n.tag === 'h1')).toHaveLength(1);
    const links = Object.values(s.pages[home.id].nodes).flatMap((n) => (n.kind === 'link' ? [n.link] : []));
    expect(links).toEqual([
      { type: 'collection', target: 'journal' },
      { type: 'page', target: pageAt(s, '/about/').id }
    ]);
    const header = Object.values(s.site.shell.header!.nodes)[0] as InstanceNode;
    expect((header.props.links as Array<{ label: string }>).map((l) => l.label)).toEqual(['Home', 'At home', 'About', 'Write for us', 'Contact', 'Journal']);
  });

  it('starts with Categories and Tags, and files every sample post under a category and tags that exist', () => {
    const journal = createStarterState('journal', 'Harbor Studio', true, 'foundation').collections.journal;
    const groupings = journal.settings.taxonomies ?? {};
    expect(Object.keys(groupings).sort()).toEqual(['categories', 'tags']);
    for (const entry of Object.values(journal.entries)) {
      expect(entry.terms?.categories?.length).toBe(1);
      expect(entry.terms?.tags?.length).toBeGreaterThan(0);
      for (const grouping of ['categories', 'tags'])
        for (const id of entry.terms?.[grouping] ?? []) expect(Object.keys(groupings[grouping].terms)).toContain(id);
    }
  });
});

describe("Broadsheet's content", () => {
  const THEME = 'broadsheet';
  const BROADSHEET_PACK = THEMES.find((t) => t.id === THEME)!;
  const header = (s: ProjectState) => Object.values(s.site.shell.header!.nodes)[0] as InstanceNode;
  const KITS = {
    review: { routes: ['/', '/issues/', '/about/', '/subscribe/', '/letters/', '/search/'], collection: 'essays', route: '/essays/', entries: 6, menu: ['Essays', 'Issues', 'About', 'Letters'] },
    newsletter: { routes: ['/', '/about/', '/sponsor/', '/questions/', '/search/'], collection: 'issues', route: '/archive/', entries: 5, menu: ['Archive', 'About', 'Questions'] },
    institute: { routes: ['/', '/people/', '/data/', '/contact/', '/search/'], collection: 'reports', route: '/reports/', entries: 4, menu: ['Reports', 'People', 'Contact'] },
    weekly: { routes: ['/', '/about/', '/support/', '/tips/', '/search/'], collection: 'stories', route: '/stories/', entries: 8, menu: ['Stories', 'About', 'Tips'] }
  } as const;

  it('starts new projects from the Review kit and new blogs on the article layout, with no motion, and sample pictures only for its shop, its current issue, the Newsletter’s sun prints and the Institute’s night bus', () => {
    expect(BROADSHEET_PACK.defaults).toEqual({ siteKit: 'review', entryLayout: 'article', motion: { entrance: 'none', speed: 'standard' } });
    expect(pack(THEME).switchFamily).toBe('broadsheet');
    expect(BROADSHEET_PACK.siteKits!.map((k) => k.id)).toEqual(['review', 'newsletter', 'institute', 'weekly']);
    // The only pictures it ships are the sample shop's drawn products (REVIEW.md D59), the current issue's cover on
    // the Review kit's Home (D60) with its bridge drawn out across the opening, and the Newsletter's sun prints, and nothing else names them but the components' review cases
    const review = BROADSHEET_PACK.siteKits!.find((k) => k.id === 'review')!;
    const shop = (review.shopSamples!.products ?? []).flatMap((p) => (p.images ?? []).map((i) => ('assetId' in i ? i.assetId : '')));
    const home = JSON.stringify(review.pages.find((p) => p.key === 'home')).match(/@media:[\w-]+/g) ?? [];
    expect(home).toEqual(['@media:crossings-bridge', '@media:issue-14-cover']);
    // Its Letters page wears that cover as a stamp, and Subscribe stands it on a shelf with the two before it.
    const covers = (key: string) => JSON.stringify(review.pages.find((p) => p.key === key)).match(/@media:[\w-]+/g) ?? [];
    expect(covers('letters')).toEqual(['@media:issue-14-cover']);
    // About says what the Review is in one line, with one word struck from it.
    const about = Object.values(review.pages.find((p) => p.key === 'about')!.tree!.nodes) as Array<{ name?: string; text?: unknown }>;
    const said = (name: string) => about.filter((n) => n.name === name).map((n) => n.text);
    expect(said('Kept').join('').replace(/ +/g, ' ')).toBe('We are a quarterly magazine of long essays about cities');
    expect(said('Cut')).toEqual(['very']);
    // Issues stands every issue there has been on a shelf.
    expect(covers('issues')).toEqual(['@media:review-shelf']);
    expect(covers('subscribe')).toEqual(['@media:issue-12-cover', '@media:issue-13-cover', '@media:issue-14-cover']);
    // Each of its essays opens on a plate of its own.
    const plates = (review.collections ?? []).flatMap((c) => c.entries ?? []).map((e) => e.featuredImage);
    expect(plates).toEqual(['@media:essay-river', '@media:essay-nine', '@media:essay-reading', '@media:essay-eleven', '@media:essay-swing', '@media:essay-walk']);
    // The Newsletter's five sun prints: the letterhead on its Home, the sea holly on About, and the letters the others were made for.
    const newsletter = BROADSHEET_PACK.siteKits!.find((k) => k.id === 'newsletter')!;
    const prints = (value: unknown) => JSON.stringify(value).match(/@media:[\w-]+/g) ?? [];
    expect(newsletter.pages.map((p) => [p.key, prints(p)]).filter(([, used]) => used.length)).toEqual([['home', ['@media:print-fennel']], ['about', ['@media:print-sea-holly']]]);
    expect(newsletter.collections!.flatMap((c) => c.entries ?? []).map((e) => prints(e))).toEqual([['@media:print-tools'], ['@media:print-leaves'], [], ['@media:print-garlic'], []]);
    // The Institute's staff by what hangs on each one's hook, and each of its reports led by the drawing of its finding.
    const institute = BROADSHEET_PACK.siteKits!.find((k) => k.id === 'institute')!;
    expect(prints(institute)).toEqual(['@media:hook-keys', '@media:hook-calculator', '@media:hook-flask', '@media:hook-hard-hat', '@media:hook-pencil', '@media:rent-windows', '@media:night-bus', '@media:shift-notice', '@media:ferry-minutes']);
    expect(institute.collections!.flatMap((c) => c.entries ?? []).filter((e) => prints(e).length).map((e) => e.title)).toEqual(['Rents near the port, 2016 to 2026', 'Who rides the night buses', 'Shift work at the terminal', 'Ferry fares and the east side']);
    const { pages: _pages, collections: _collections, ...newsletterRest } = newsletter;
    // and the review cases that show a picture component filled in (the gallery's covers, REVIEW.md D62).
    const fixtures = readdirSync('themes/broadsheet/components').flatMap((id) => (existsSync(`themes/broadsheet/components/${id}/fixtures.json`) ? readFileSync(`themes/broadsheet/components/${id}/fixtures.json`, 'utf8').match(/@media:[\w-]+/g) ?? [] : []));
    expect((BROADSHEET_PACK.media ?? []).map((m) => `@media:${m.id}`).sort()).toEqual([...new Set([...shop, ...home, ...covers('issues'), ...plates, ...prints(newsletter), ...prints(institute), ...fixtures])].sort());
    // Every essay opens on its own plate and ends on the cover of the issue it ran in.
    const { shopSamples: _shop, pages, collections: essays, ...rest } = review;
    expect(essays!.flatMap((c) => c.entries ?? []).map((e) => [...prints(e)].sort())).toEqual(plates.map((plate) => [plate, '@media:issue-14-cover'].sort()));
    const elsewhere = JSON.stringify([rest, pages.filter((p) => !['home', 'letters', 'subscribe', 'issues'].includes(p.key)), newsletterRest, BROADSHEET_PACK.siteKits!.filter((k) => !['review', 'newsletter', 'institute'].includes(k.id)), BROADSHEET_PACK.pageLayouts, BROADSHEET_PACK.patterns, BROADSHEET_PACK.collectionLayouts]);
    expect(elsewhere).not.toContain('@media:');
    expect(startersFor(THEME)[0]).toMatchObject({ id: 'review', kit: true });
    expect(BROADSHEET_PACK.collectionLayouts!.map((l) => [l.id, l.target])).toEqual([['article', 'entry'], ['essay', 'entry'], ['print-letter', 'entry'], ['report', 'entry'], ['index', 'archive'], ['prints', 'archive'], ['contents', 'archive'], ['findings', 'archive']]);
  });

  it('has the page layouts Studio asks for by name, and one of every kind', () => {
    const ids = BROADSHEET_PACK.pageLayouts!.map((l) => l.id);
    expect(ids.slice(0, 6)).toEqual(['intro', 'services', 'about', 'contact', 'pricing', 'faq']);
    expect(new Set(BROADSHEET_PACK.pageLayouts!.map((l) => l.category))).toEqual(new Set(PAGE_LAYOUT_CATEGORIES));
    const intro = BROADSHEET_PACK.pageLayouts!.find((l) => l.id === 'intro')!;
    expect(intro.tree.rootIds).toHaveLength(1);
    expect(intro.tree.nodes[intro.tree.rootIds[0]]).toMatchObject({ componentId: 'intro.page', props: { heading: '{pageTitle}' } });
    const categories = new Set(BROADSHEET_PACK.components.map((c) => c.category));
    for (const p of BROADSHEET_PACK.patterns!) expect(categories, p.id).toContain(p.category);
  });

  it('sends the issue front’s buttons to Issues and Subscribe, or shows none without them', () => {
    const heroOf = (st: ProjectState, pageId: string) => instances(st, pageId).find((n) => n.definitionId.endsWith('hero.centered'))!;
    const withPages = applyOperations(siteWithPages(THEME, ['issues', 'subscribe']), [{ type: 'page.create', title: 'Front', route: '/front/', layoutId: 'home-issue' }]);
    expect(heroOf(withPages.state, withPages.results[0].pageId as string).props).toMatchObject({
      primaryLink: { type: 'page', target: pageAt(withPages.state, '/issues/').id },
      secondaryLink: { type: 'page', target: pageAt(withPages.state, '/subscribe/').id }
    });
    const without = applyOperations(createStarterState('blank', 'Harbor Review', false, THEME), [{ type: 'page.create', title: 'Front', route: '/front/', layoutId: 'home-issue' }]);
    expect(heroOf(without.state, without.results[0].pageId as string).props).toMatchObject({ primaryLabel: '', primaryLink: { type: 'none' }, secondaryLabel: '', secondaryLink: { type: 'none' } });
    expect(leftovers(without.state)).toEqual([]);
  });

  it.each(Object.entries(KITS))('makes the %s kit with every page it promises, its collection published and in the menu first', (kit, want) => {
    const s = createStarterState(kit, 'Harbor Review', false, THEME);
    expect(s.site.themeId).toBe(THEME);
    expect(s.site.pageOrder.map((id) => s.pages[id].route)).toEqual(want.routes);
    const collection = s.collections[want.collection];
    expect(collection.settings).toMatchObject({ route: want.route, kind: 'editorial' });
    expect(collection.settings.template).toBeTruthy();
    expect(collection.settings.archiveTemplate).toBeTruthy();
    const entries = Object.values(collection.entries);
    expect(entries).toHaveLength(want.entries);
    expect(entries.every((e) => !e.draft && e.publishedAt && e.authors?.length && e.excerpt)).toBe(true);
    for (const entry of entries) for (const [grouping, ids] of Object.entries(entry.terms ?? {})) for (const id of ids) expect(Object.keys(collection.settings.taxonomies![grouping].terms), `${entry.title} ${grouping}`).toContain(id);
    const links = header(s).props.links as Array<{ label: string; link: LinkValue }>;
    expect(links.map((l) => l.label)).toEqual(want.menu);
    expect(links[0].link).toEqual({ type: 'collection', target: want.collection });
    expect(leftovers(s)).toEqual([]);
  });

  it('puts the Review’s essays on the essay layout, its pull quote, note and cover from each essay’s own fields, and leads Home with the issue’s lead essay', () => {
    const s = createStarterState('review', 'Harbor Review', false, THEME);
    const essays = s.collections.essays;
    const used = Object.values(essays.settings.template!.nodes).map((n) => (n as { definitionId?: string }).definitionId).filter(Boolean);
    expect(used).toContain('broadsheet.content.text');
    expect(Object.keys(essays.settings.fields ?? {})).toEqual(['pullQuote', 'note', 'cover', 'startPage']);
    expect(JSON.stringify(essays.settings.template)).toContain('field.pullQuote');
    expect(Object.values(essays.entries).filter((e) => e.values?.pullQuote).length).toBeGreaterThan(0);
    const home = pageAt(s, '/');
    const placed = instances(s, home.id);
    expect(placed.some((n) => n.definitionId.endsWith('hero.centered'))).toBe(false);
    expect(placed[0].definitionId).toBe('broadsheet.blog.featured');
    expect(header(s).props.startLink).toEqual({ type: 'collection', target: 'essays', term: { taxonomy: 'tags', id: 'issue-14' } });
    expect(header(s).props.ctaLink).toEqual({ type: 'page', target: pageAt(s, '/subscribe/').id });
  });

  it.each(Object.keys(KITS))('gives the %s kit’s masthead no utility link or action that goes where the section row goes (REVIEW.md D13)', (kit) => {
    const s = createStarterState(kit, 'Harbor Review', false, THEME);
    const props = header(s).props;
    // A destination is the page, collection or term a link opens; an anchor on it is still the same door.
    const destination = (link: LinkValue) => JSON.stringify([link.type, link.target, (link as { term?: unknown }).term ?? null]);
    const row = new Set((props.links as Array<{ link: LinkValue }>).map((l) => destination(l.link)));
    for (const [label, link] of [['startLabel', 'startLink'], ['endLabel', 'endLink'], ['ctaLabel', 'ctaLink']] as const) {
      if (!props[label]) continue;
      expect(row.has(destination(props[link] as LinkValue)), `${kit} ${props[label]}`).toBe(false);
    }
  });

  it('keeps each kit’s masthead to the utility links D13 allows, with the action outlined by default', () => {
    const props = (kit: string) => header(createStarterState(kit, 'Harbor Review', false, THEME)).props;
    expect(props('review')).toMatchObject({ showSearch: true, startLabel: 'Issue 14', ctaLabel: 'Subscribe' });
    expect(props('review').endLabel ?? '').toBe('');
    for (const kit of ['newsletter', 'institute']) {
      expect(props(kit), kit).toMatchObject({ showSearch: true, startLabel: kit === 'newsletter' ? 'Sponsor a letter' : 'Data and sources' });
      expect(props(kit).endLabel ?? '', kit).toBe('');
    }
    expect(props('weekly')).toMatchObject({ showSearch: true, startLabel: 'This week', ctaLabel: 'Support' });
    expect(props('weekly').endLabel ?? '').toBe('');
    for (const kit of Object.keys(KITS)) expect(props(kit).ctaStyle ?? 'secondary', kit).toBe('secondary');
  });

  it('sets the Weekly in the look Broadsheet was published in: no style of its own, no pictures, and the lead story in type at a page title’s scale', () => {
    const weekly = BROADSHEET_PACK.siteKits!.find((k) => k.id === 'weekly')!;
    expect(weekly.variation).toBeUndefined();
    expect(weekly.sampleSiteName).toBe('The Ashgrove Bulletin');
    expect(weekly.tags).toEqual(expect.arrayContaining(['minimal', 'quiet']));
    expect(JSON.stringify(weekly)).not.toContain('@media:');
    const s = createStarterState('weekly', 'Harbor Review', false, THEME);
    const home = pageAt(s, '/');
    const placed = instances(s, home.id);
    expect(placed[0].definitionId).toBe('broadsheet.blog.featured');
    expect(placed[0].variants).toMatchObject({ layout: 'text-brief' });
    expect(placed[0].props).toMatchObject({ titleLevel: 'h1', category: 'front', tag: 'no-412' });
    // Every list on Home is this week's edition, so a story filed for next week waits for the page to turn.
    for (const list of placed.filter((n) => n.definitionId.endsWith('blog.posts'))) expect(list.props.tag, String(list.props.heading)).toBe('no-412');
    expect(placed.some((n) => n.definitionId.endsWith('hero.centered'))).toBe(false);
    // The masthead's This week and each edition on Home lead to that edition's published stories.
    const stories = Object.values(s.collections.stories.entries);
    // This week has its front-page story, and Home's lists have stories to show.
    expect(stories.filter((e) => e.terms?.categories?.includes('front') && e.terms?.tags?.includes('no-412'))).toHaveLength(1);
    expect(placed.filter((n) => n.definitionId.endsWith('blog.posts')).map((n) => n.props.category)).toEqual(['town', 'notes']);
    const editions = placed.find((n) => n.definitionId.endsWith('blog.issues'))!.props.items as Array<{ link: LinkValue }>;
    expect(header(s).props.startLink).toEqual(editions[0].link);
    expect(editions[0].link).toMatchObject({ term: { id: placed[0].props.tag } });
    for (const link of [header(s).props.startLink as LinkValue, ...editions.map((e) => e.link)]) {
      expect(link).toMatchObject({ type: 'collection', target: 'stories', term: { taxonomy: 'tags' } });
      const tag = (link as { term: { id: string } }).term.id;
      expect(stories.filter((e) => e.terms?.tags?.includes(tag)).length, tag).toBeGreaterThan(0);
    }
    expect(header(s).props.ctaLink).toEqual({ type: 'page', target: pageAt(s, '/support/').id });
  });

  it('sends the Institute’s action to the email sign-up on Home', () => {
    const s = createStarterState('institute', 'Harbor Review', false, THEME);
    const home = pageAt(s, '/');
    expect(header(s).props).toMatchObject({ ctaLabel: 'Get\u00a0reports', ctaLink: { type: 'page', target: home.id, anchor: 'signup' } });
    expect(Object.values(home.nodes).some((n) => (n as { anchor?: string }).anchor === 'signup')).toBe(true);
  });

  it('opens every front page without a kicker: each kit’s Home, each home layout and the heroes’ own defaults (REVIEW.md D12)', () => {
    const heroes = BROADSHEET_PACK.components.filter((c) => c.componentId.startsWith('hero.'));
    const kickerByDefault = new Map(heroes.map((c) => [c.componentId, (c.properties.eyebrow?.default as string | undefined) ?? '']));
    expect([...kickerByDefault].filter(([, eyebrow]) => eyebrow)).toEqual([]);
    for (const kit of Object.keys(KITS)) {
      const s = createStarterState(kit, 'Harbor Review', false, THEME);
      const first = instances(s, pageAt(s, '/').id)[0];
      if (first.definitionId.includes('.hero.')) expect(first.props.eyebrow ?? '', kit).toBe('');
    }
    const homes = BROADSHEET_PACK.pageLayouts!.filter((l) => l.category === 'home');
    expect(homes.length).toBeGreaterThan(0);
    for (const layout of homes) {
      const first = layout.tree.nodes[layout.tree.rootIds[0]] as { componentId?: string; props?: Record<string, unknown> };
      if (first.componentId?.startsWith('hero.')) expect(first.props?.eyebrow ?? '', layout.id).toBe('');
    }
  });

  it('labels each inner page’s front with the page’s own name as the menu gives it (REVIEW.md D12)', () => {
    for (const kit of Object.keys(KITS)) {
      const s = createStarterState(kit, 'Harbor Review', false, THEME);
      const menu = new Map((header(s).props.links as Array<{ label: string; link: LinkValue }>).filter((l) => l.link.type === 'page').map((l) => [l.link.target, l.label]));
      for (const page of Object.values(s.pages)) {
        const intro = instances(s, page.id).find((n) => n.definitionId.endsWith('intro.page'));
        if (!intro || !menu.has(page.id)) continue;
        expect(intro.props.eyebrow ?? '', `${kit} ${page.route}`).toBe(menu.get(page.id));
      }
    }
  });

  it('sends the newsletter’s Subscribe button to the sign-up on Home, and leaves every form unconnected', () => {
    const s = createStarterState('newsletter', 'Harbor Review', false, THEME);
    const home = pageAt(s, '/');
    expect(header(s).props.ctaLink).toMatchObject({ type: 'page', target: home.id, anchor: 'signup' });
    expect(Object.values(home.nodes).some((n) => (n as { anchor?: string }).anchor === 'signup')).toBe(true);
    for (const kit of Object.keys(KITS)) {
      const st = createStarterState(kit, 'Harbor Review', false, THEME);
      for (const page of Object.values(st.pages)) for (const n of instances(st, page.id)) if (/contact\.form|block\.signup/.test(n.definitionId)) expect(n.props.endpoint ?? '', `${kit} ${page.route}`).toBe('');
    }
  });
});

describe("Broadsheet's form labels", () => {
  // REVIEW.md D20: a field's label is `text.label`, 16 px in the label face, whose x-height matches the 20 px reading
  // face typed in the field; never the body size, which in the label face reads a quarter larger than the answer.
  const LABELS = {
    'contact.form/ContactForm.svelte': '.so-form__label',
    'block.signup/BlockSignup.svelte': '.so-form__label',
    'site.search/SiteSearch.svelte': '.site-search__label',
    'shop.search/ShopSearch.svelte': '.shop-search__label',
    'shop.collection-filters/ShopCollectionFilters.svelte': '.collection-filters__kicker'
  };
  const token = THEMES.find((t) => t.id === 'broadsheet')!.tokens.find((t) => t.id === 'text.label');

  it('has a form-label size between small print and body (REVIEW.md D20)', () => {
    expect(token?.value).toMatchObject({ size: '1rem', weight: 600 });
  });

  it.each(Object.entries(LABELS))('sets %s’s field label at text.label (REVIEW.md D20)', (file, selector) => {
    const source = readFileSync(join('themes/broadsheet/components', file), 'utf8');
    const rule = source.slice(source.indexOf(`\t${selector} {`)).split('}')[0];
    expect(rule, `${file} ${selector}`).toContain('font-size: var(--so-text-label-size');
  });
});

describe("Broadsheet's masthead", () => {
  it('keeps space.2xl around the nameplate and space.xl under the section row, space.lg while pinned (REVIEW.md D2)', () => {
    const source = readFileSync('themes/broadsheet/components/shell.header/ShellHeader.svelte', 'utf8');
    const desktop = source.slice(source.indexOf("/* The name's glyphs"));
    const rule = (selector: string) => desktop.slice(desktop.indexOf(`\t\t${selector} {`)).split('}')[0];
    expect(rule('.so-header__brand')).toContain('padding-block: var(--so-space-2xl);');
    expect(rule('.so-header__list')).toContain('calc(var(--so-space-lg) + (1cap - 44px) / 2);');
    expect(rule('.so-header__nav')).toContain('padding-block-end: calc(var(--so-space-xl) - var(--so-space-lg));');
    expect(rule('.so-header__nav:where(.so-header--pinned *)')).toContain('padding-block-end: 0;');
    expect(rule('.so-header:where(.so-header--pinned:has(.so-header__list))')).toContain('margin-block-end: calc(var(--so-space-xl) - var(--so-space-lg));');
  });
});

describe("Broadsheet's logo strip", () => {
  it('keeps a section’s whole padding above and below its one line (REVIEW.md D1)', () => {
    const source = readFileSync('themes/broadsheet/components/logos.strip/LogosStrip.svelte', 'utf8');
    expect(source.slice(source.indexOf('\t.logos {')).split('}')[0]).toContain('padding-block: var(--so-space-section);');
  });
});

describe("Broadsheet's arrow links", () => {
  // REVIEW.md D21: an underline marks a link's words. An arrow out of the flow takes no underline from its link and,
  // unlike an inline block, can't wrap to a line of its own.
  const arrow: Array<[string, string, string]> = [
    ['the text button', 'themes/broadsheet/base.css.ts', '.so-btn--text::after {'],
    ['block.embed', 'themes/broadsheet/components/block.embed/BlockEmbed.svelte', ':where(.embed-block) :global(.so-embed__open)::after {'],
    ['block.facts', 'themes/broadsheet/components/block.facts/BlockFacts.svelte', ':where(.facts__value) :global(.so-plain-link)::after {'],
    ['block.map', 'themes/broadsheet/components/block.map/BlockMap.svelte', ':where(.map-block) :global(.so-map__directions)::after {'],
    ['blog.posts', 'themes/broadsheet/components/blog.posts/BlogPosts.svelte', '.posts__more::after {'],
    ['media.embed', 'themes/broadsheet/components/media.embed/MediaEmbed.svelte', ':where(.embed-section__figure) :global(.so-embed__open::after) {'],
    ['media.map', 'themes/broadsheet/components/media.map/MediaMap.svelte', ':where(.map-section__figure) :global(.so-map__directions::after) {']
  ];
  it.each(arrow)('keeps the arrow of %s out of the underline (REVIEW.md D21)', (_, file, selector) => {
    const source = readFileSync(file, 'utf8');
    expect(source).toContain(selector);
    expect(source.slice(source.indexOf(selector)).split('}')[0]).toContain('position: absolute;');
  });
});

describe("Broadsheet's contents list", () => {
  it('keeps its section names on the heading’s start edge, and starts space.2xl under the filter (REVIEW.md D23)', () => {
    const source = readFileSync('themes/broadsheet/components/content.pages/ContentPages.svelte', 'utf8');
    expect(source).toContain('grid-template-columns: 11rem minmax(0, var(--so-container-reading)) minmax(0, 1fr);');
    expect(source).not.toContain('text-align: end');
    expect(source.slice(source.indexOf('\t.page-list__cards:where(.page-list__filter + *) {')).split('}')[0]).toContain('margin-block-start: var(--so-space-2xl);');
  });

  it('sets filter buttons in the label face (REVIEW.md D23)', () => {
    const base = readFileSync('themes/broadsheet/base.css.ts', 'utf8');
    const pill = base.slice(base.indexOf('\n.so-filter__pill {')).split('\n}')[0];
    expect(pill).toContain('font-family: var(--so-text-small-family);');
    expect(pill).not.toContain('font: inherit');
  });
});

describe("Broadsheet's pull quote", () => {
  it('sets its source as a plain sentence in the ground’s ink (REVIEW.md D24)', () => {
    const source = readFileSync('themes/broadsheet/components/content.pullquote/ContentPullquote.svelte', 'utf8');
    const rule = source.slice(source.indexOf('\t.pullquote__source {')).split('}')[0];
    expect(rule).toContain('font-size: var(--so-text-label-size, var(--so-text-small-size));');
    expect(rule).toContain('font-weight: var(--so-text-small-weight);');
    expect(rule).not.toMatch(/eyebrow|color:/);
  });
});

describe("Broadsheet's kickers", () => {
  const read = (file: string) => readFileSync(`themes/broadsheet/components/${file}.svelte`, 'utf8');

  it('are at most half of the smallest heading they stand over, and more than half of Heading 3 (REVIEW.md D25)', () => {
    const tokens = readFileSync('themes/broadsheet/tokens.ts', 'utf8');
    const smallest = (id: string) => Number(tokens.match(new RegExp(`id: '${id}'.*?size: '(?:clamp\\()?([\\d.]+)rem`))![1]);
    expect(smallest('text.h2') / smallest('text.eyebrow')).toBeGreaterThanOrEqual(2);
    expect(smallest('text.h3') / smallest('text.eyebrow')).toBeLessThan(2);
  });

  it.each(['block.audio/BlockAudio', 'block.callout/BlockCallout', 'block.download/BlockDownload', 'block.feature/BlockFeature', 'block.signup/BlockSignup'])('%s has none (REVIEW.md D25)', (file) => {
    expect(read(file)).not.toMatch(/__(eyebrow|kicker|badge)\b/);
    const manifest = JSON.parse(readFileSync(`themes/broadsheet/components/${file.split('/')[0]}/component.json`, 'utf8'));
    expect(Object.keys(manifest.properties)).not.toEqual(expect.arrayContaining(['eyebrow']));
    expect(Object.keys(manifest.properties)).not.toEqual(expect.arrayContaining(['badge']));
  });

  it.each([
    ['pricing.compare/PricingCompare', 'compare__plan-name', 'compare__flag', 'eyebrow'],
    ['pricing.plans/PricingPlans', 'pricing__name', 'pricing__badge', 'eyebrow'],
    ['pricing.toggle/PricingToggle', 'billing__name', 'billing__badge', 'eyebrow'],
    ['team.grid/TeamGrid', 'team__name', 'team__role', 'small'],
  ])('%s sets .%s before .%s, in %s type (REVIEW.md D25, D46)', (file, name, label, style) => {
    const [markup, styles] = read(file).split('<style>');
    expect(markup.indexOf(name)).toBeGreaterThan(-1);
    expect(markup.indexOf(label)).toBeGreaterThan(markup.indexOf(name));
    const rule = styles.slice(styles.indexOf(`\n\t.${label} {`)).split('}')[0];
    expect([...rule.matchAll(/--so-text-(\w+)-/g)].map(([, used]) => used)).toEqual(Array(6).fill(style));
    expect(rule).not.toMatch(/grid-row|grid-area|order: (-|0)/);
  });
});

describe("Broadsheet's repeated labels", () => {
  it('a category on each dispatch is grey on every ground, never the red (REVIEW.md D32)', () => {
    const styles = readFileSync('themes/broadsheet/components/features.alternating/FeaturesAlternating.svelte', 'utf8').split('<style>')[1]!;
    const rules = [...styles.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(([, selector]) => selector!.includes('.alternating__row-eyebrow'));
    const colours = rules.flatMap(([, selector, body]) => [...body!.matchAll(/(?<![\w-])color: ([^;]+);/g)].map(([, value]) => [selector!.split('*/').pop()!.trim(), value]));
    expect(colours.filter(([selector]) => !selector!.includes('.alternating__eyebrow,'))).toEqual([
      ['.alternating__row-eyebrow', 'var(--so-color-muted)'],
      [':where(.alternating--tone-inverse) .alternating__row-eyebrow', 'color-mix(in srgb, var(--so-color-on-inverse) 80%, var(--so-color-inverse))'],
    ]);
  });
});

describe("Broadsheet's section tabs", () => {
  it('mark the chosen tab with its bar alone, and repeat its name under no picture (REVIEW.md D33)', () => {
    const [markup, styles] = readFileSync('themes/broadsheet/components/tabs.showcase/TabsShowcase.svelte', 'utf8').split('<style>');
    expect(markup).not.toContain('<figcaption');
    const chosen = [...styles!.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(([, selector]) => selector!.includes("[aria-selected='true']"));
    expect(chosen.length).toBeGreaterThan(0);
    for (const [, , body] of chosen) expect(body).not.toMatch(/background|border|box-shadow/);
  });
});

describe("Broadsheet's lists that open", () => {
  const read = (file: string) => readFileSync(`themes/broadsheet/components/${file}`, 'utf8').split('<style>') as [string, string];
  it('number no step, and repeat its title under no picture (REVIEW.md D34)', () => {
    const [markup, styles] = read('content.steps-media/ContentStepsMedia.svelte');
    expect(markup).not.toContain('<figcaption');
    expect(styles).not.toContain('counter(');
  });
  it.each([
    ['content.steps-media', 'content.steps-media/ContentStepsMedia.svelte', /tour__(chevron|trigger|title)/],
    ['faq.list', 'faq.list/FaqList.svelte', /faq__(mark|toggle-icon|question)/]
  ])("keep %s's icon in its title's colour (REVIEW.md D34)", (_, file, part) => {
    const rules = [...read(file)[1].matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(([, selector]) => part.test(selector!) && !selector!.includes(':hover'));
    expect(rules.length).toBeGreaterThan(0);
    for (const [, , body] of rules) expect(body).not.toMatch(/(^|\s)color: (?!inherit)/);
  });
});

describe("Broadsheet's steps in order", () => {
  it('open with their place as a small grey label, its word the author’s (REVIEW.md D35)', () => {
    const [markup, styles] = readFileSync('themes/broadsheet/components/content.steps/ContentSteps.svelte', 'utf8').split('<style>');
    expect(markup).toContain("stepLabel = 'Step'");
    expect(markup).toContain('{has(stepLabel) ? `${stepLabel} ${index + 1}` : index + 1}');
    expect(styles).not.toContain('--so-text-stat-');
    const rule = styles!.slice(styles!.indexOf('\t.steps__label {')).split('}')[0];
    expect(rule).toContain('font-size: var(--so-text-eyebrow-size);');
    expect(rule).toContain('color: var(--so-color-muted);');
  });
});

describe("Broadsheet's picture beside its words", () => {
  it('sets its points as part of the text, never as a caption (REVIEW.md D36)', () => {
    const [markup, styles] = readFileSync('themes/broadsheet/components/content.media/ContentMedia.svelte', 'utf8').split('<style>');
    expect(markup).not.toContain('aria-describedby');
    const start = markup!.indexOf('media__copy');
    const end = markup!.indexOf('media__actions', start);
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const copy = markup!.slice(start, end);
    expect(copy).toContain('media__body');
    expect(copy.indexOf('media__body')).toBeLessThan(copy.indexOf('media__points'));
    const rule = styles!.slice(styles!.indexOf('\t.media__points {')).split('}')[0];
    expect(rule).toContain('font-size: var(--so-text-body-size);');
    expect(rule).not.toContain('color:');
    expect(styles).not.toContain('--so-color-muted');
  });
});

describe("Broadsheet's article", () => {
  it('opens with its heading over the text, and gives it all the room beside it otherwise (REVIEW.md D37)', () => {
    const folder = 'themes/broadsheet/components/content.text';
    const manifest = JSON.parse(readFileSync(`${folder}/component.json`, 'utf8'));
    expect(manifest.variantAxes.layout.default).toBe('stacked');
    const source = readFileSync(`${folder}/ContentText.svelte`, 'utf8');
    expect(source).toContain("variant_layout = 'stacked'");
    // At its default the heading's width leaves the text its whole measure.
    expect(source).toContain('--text-split: 4;');
    expect(source).toContain('grid-template-columns: minmax(20rem, 1fr) minmax(0, calc(var(--text-measure) + (4 - var(--text-split)) * 100% / 12));');
    expect(manifest.properties.body.default.map((block: { type: string }) => block.type)).not.toContain('blockquote');
  });
  it.each(['kits/review.ts', 'kits/institute.ts', 'kits/newsletter.ts', 'patterns/index.ts', 'layouts/index.ts'])('indents no aside as a quote in %s (REVIEW.md D37)', (file) => {
    expect(readFileSync(`themes/broadsheet/${file}`, 'utf8')).not.toMatch(/^\s*['"`]> /m);
  });
});

describe("Broadsheet's table", () => {
  const styles = readFileSync('themes/broadsheet/components/data.table/DataTable.svelte', 'utf8').split('<style>')[1]!;
  it('parts its rows with hairlines and its total with a full-ink line (REVIEW.md D38)', () => {
    expect(styles).toContain('border-block-start: var(--data-table-line, 1px solid color-mix(in srgb, currentColor 20%, transparent));');
    const total = styles.slice(styles.indexOf('tr:last-child:has(> :first-child strong):has(> :last-child strong)')).split('}')[0];
    expect(total).toContain('--data-table-line: 1px solid currentColor;');
  });
  it('sets a row’s name as plain as its figures (REVIEW.md D38)', () => {
    expect(styles).toContain('font-weight: var(--data-table-cell-weight, var(--so-text-small-weight));');
  });
});

describe("Broadsheet's stockists", () => {
  const source = readFileSync('themes/broadsheet/components/logos.strip/LogosStrip.svelte', 'utf8');
  it('centres the label over the names from tablet (REVIEW.md D39)', () => {
    const tablet = source.slice(source.indexOf('/* From tablet the label and what it heads')).split('@media (min-width: 1024px)')[0]!;
    expect(tablet).toMatch(/\.logos__inner,\s*\.logos__line \{\s*align-items: center;/);
    expect(tablet).toMatch(/\.logos__row:where\(\.logos--names \*\) \{\s*text-align: center;/);
  });
  it('runs more than six names in columns that start on their own edges (REVIEW.md D39)', () => {
    expect(source).toContain('const columns = $derived(named && logos.length > 6);');
    expect(source.slice(source.indexOf('.logos__row:where(.logos--columns *)')).split('}')[0]).toContain('text-align: start;');
  });
});

describe("Broadsheet's figures", () => {
  const source = readFileSync('themes/broadsheet/components/stats.row/StatsRow.svelte', 'utf8');
  it('stand side by side, as many across as the layout says (REVIEW.md D40)', () => {
    expect(source).toContain("Math.min(items?.length ?? 0, variant_layout === 'three-columns' ? 3 : 4)");
    for (const columns of [3, 4]) expect(source).toMatch(new RegExp(`stats--across-${columns} \\*\\) \\{\\s*grid-template-columns: repeat\\(${columns}, `));
  });
  it('are a step larger than the heading over them (REVIEW.md D40)', () => {
    expect(source.slice(source.indexOf('\t.stats__value,')).split('}')[0]).toContain('font-size: var(--so-text-h1-size);');
    expect(source.slice(source.indexOf('\t.stats__heading {')).split('}')[0]).toContain('font-size: var(--so-text-h2-size);');
  });
});

describe("Broadsheet's letters", () => {
  const folder = 'themes/broadsheet/components/testimonials.grid';
  const source = readFileSync(`${folder}/TestimonialsGrid.svelte`, 'utf8');
  it('stand in equal columns at one size in the sample (REVIEW.md D41)', () => {
    const manifest = JSON.parse(readFileSync(`${folder}/component.json`, 'utf8'));
    expect(manifest.properties.items.default.map((item: { featured: boolean }) => item.featured)).toEqual([false, false, false]);
    expect(source).toMatch(/:where\(\.testimonials__grid--across-3\) \{\s*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/);
  });
  it('can stand in one column on the reading measure (REVIEW.md D42)', () => {
    const { layout } = JSON.parse(readFileSync(`${folder}/component.json`, 'utf8')).variantAxes;
    expect([layout.default, Object.keys(layout.options)]).toEqual(['columns', ['columns', 'single']]);
    expect(source).toContain("variant_layout === 'single' ? 1 :");
    expect(source).toMatch(/:where\(\.testimonials__grid--across-1\) \{\s*grid-template-columns: minmax\(0, var\(--so-container-reading\)\);/);
  });
  it('are signed in two styles, the name and the small print (REVIEW.md D41)', () => {
    expect(source).toMatch(/\.testimonials__role,\s*\.testimonials__source \{[^}]*font-size: var\(--so-text-small-size\);/);
  });
});

describe("Broadsheet's staff box", () => {
  const source = readFileSync('themes/broadsheet/components/team.grid/TeamGrid.svelte', 'utf8');
  it('stands two across with portraits and three without, in equal columns (REVIEW.md D43)', () => {
    expect(source).toMatch(/:where\(:not\(\.team__grid--portraits\)\) \{\s*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/);
    expect(source).not.toContain('padding-inline-end');
  });
  it('shows a portrait at 160 px on a wide screen and 96 below (REVIEW.md D43)', () => {
    expect(source).toContain('--team-portrait-scale: 100;');
    expect(source.match(/grid-template-columns: calc\(\d+rem \* var\(--team-portrait-scale\) \/ 100\)/g)).toEqual(['6rem', '10rem'].map((width) => `grid-template-columns: calc(${width} * var(--team-portrait-scale) / 100)`));
  });
});

describe("Broadsheet's column rules", () => {
  // REVIEW.md D44: where text ends at a column rule, the rule stands a seventh of the gutter before its middle.
  const read = (id: string) => {
    const folder = `themes/broadsheet/components/${id}`;
    return readFileSync(`${folder}/${readdirSync(folder).find((file) => file.endsWith('.svelte'))}`, 'utf8');
  };
  it.each(['stats.row', 'team.grid', 'testimonials.grid', 'content.steps'])('stand nearer the text before them in %s (REVIEW.md D44)', (id) => {
    expect(read(id)).toContain('inset-inline-start: calc(var(--so-grid-gutter) / -2 - var(--so-grid-gutter) / 7);');
  });
  it.each(['blog.issues', 'pricing.menu'])('move without moving the text in %s (REVIEW.md D44)', (id) => {
    expect(read(id)).toMatch(/margin-inline-start: calc\(var\(--so-grid-gutter\) \/ -7\);\s*padding-inline(-start)?: calc\(var\(--so-grid-gutter\) \/ 2 \+ var\(--so-grid-gutter\) \/ 7\)/);
  });
  it.each(['features.grid', 'features.bento', 'blog.posts', 'content.pages', 'blog.featured', 'pricing.plans', 'pricing.toggle'])('stand in the middle beside a picture or a full-width button in %s (REVIEW.md D44)', (id) => {
    expect(read(id)).toMatch(/--[a-z-]+-lean: calc\(var\(--so-grid-gutter\) \/ 7\);/);
    expect(read(id)).toMatch(/--[a-z-]+-lean: 0px;/);
  });
});

describe("Broadsheet's plans", () => {
  it.each([['pricing.plans/PricingPlans', 'pricing'], ['pricing.toggle/PricingToggle', 'billing']])('stand in equal columns with their sentences level in %s (REVIEW.md D45)', (file, block) => {
    const source = readFileSync(`themes/broadsheet/components/${file}.svelte`, 'utf8');
    // Lines is one plan under another, with columns of its own inside each.
    const columns = source.slice(source.indexOf(`.${block}__plans {`)).split('* Lines: each plan is one line')[0];
    for (const [, tracks] of columns.matchAll(/grid-template-columns: ([^;]+);/g)) {
      expect(tracks).toMatch(/^(minmax\(0, (1fr|var\(--so-container-reading\))\)|repeat\([234], minmax\(0, 1fr\)\))$/);
    }
    expect(source).toMatch(new RegExp(`\\.${block}__body \\{\\s*grid-row: 2 / span 2;\\s*grid-template-rows: subgrid;`));
    expect(source).toMatch(new RegExp(`\\.${block}__intro \\{\\s*display: flex;\\s*flex-direction: column;\\s*align-items: center;\\s*text-align: center;`));
  });
  it.each([['pricing.plans', 'PricingPlans', ['columns', 'boxes', 'lines']], ['pricing.toggle', 'PricingToggle', ['columns', 'boxes']]])('can stand in thin frames with no tint or shadow in %s (REVIEW.md D47)', (id, name, layouts) => {
    const { layout } = JSON.parse(readFileSync(`themes/broadsheet/components/${id}/component.json`, 'utf8')).variantAxes;
    expect([layout.default, Object.keys(layout.options)]).toEqual(['columns', layouts]);
    const source = readFileSync(`themes/broadsheet/components/${id}/${name}.svelte`, 'utf8');
    const boxes = source.slice(source.indexOf('* Boxes (REVIEW.md D47)')).split('* Lines: each plan is one line')[0];
    expect(boxes).toContain('border: 1px solid color-mix(in srgb, currentColor 20%, transparent);');
    expect(boxes).toMatch(/__plan--featured\) \{\s*border-color: currentColor;/);
    expect([...boxes.matchAll(/background(?:-color)?: ([^;]+);/g)].every(([, value]) => value === 'inherit')).toBe(true);
    expect(boxes).not.toContain('box-shadow');
  });
});

describe("Broadsheet's comparison", () => {
  const source = readFileSync('themes/broadsheet/components/pricing.compare/PricingCompare.svelte', 'utf8');
  const [phone, tablet] = [source.split('@media (min-width: 768px) {')[0]!, source.split('@media (min-width: 768px) {')[1]!];
  const rule = (css: string, selector: string) => css.slice(css.indexOf(`\t${selector} {`)).split('}')[0];
  it('parts its rows with hairlines under a full-ink line (REVIEW.md D48)', () => {
    expect(rule(phone, '.compare__row')).toContain('border-block-end: var(--compare-rule);');
    expect(rule(phone, '.compare__head')).toContain('border-block-end: 1px solid currentColor;');
    expect(tablet).toMatch(/\.compare__plan \{\s*border-block-end: 1px solid currentColor;/);
    expect(tablet).toMatch(/\.compare__feature,\s*\.compare__cell \{\s*border-block-end: var\(--compare-rule\);/);
  });
  it('centres its opening from tablet (REVIEW.md D48)', () => {
    expect(rule(tablet, '.compare__intro')).toMatch(/align-items: center;\s*text-align: center;/);
  });
  it('sets its small print under the last line, beside the buttons (REVIEW.md D48)', () => {
    expect(source.slice(source.indexOf('<tr class="compare__actions"')).split('</td>')[0]).toContain('class="compare__note"');
    expect(source).toContain('{#if has(note) && !actions}');
  });
});

describe("Broadsheet's rates", () => {
  const source = readFileSync('themes/broadsheet/components/pricing.menu/PricingMenu.svelte', 'utf8');
  it('sets the prices in a column of their own from tablet (REVIEW.md D49)', () => {
    const room = source.split('@container menu-items (min-width: 30rem) {')[1]!;
    expect(room).toMatch(/\.menu__item \{\s*display: grid;\s*grid-template-columns: minmax\(0, 1fr\) var\(--menu-price\);/);
    expect(room).toMatch(/\.menu__price \{\s*grid-row: 1;\s*grid-column: 2;/);
    expect(source).toContain('--menu-price: 10rem;');
  });
});

describe("Broadsheet's FAQ", () => {
  const source = readFileSync('themes/broadsheet/components/faq.list/FaqList.svelte', 'utf8');
  it('parts its questions with hairlines and marks none of them (REVIEW.md D50)', () => {
    expect(source).toMatch(/\.faq__item \{\s*border-block-end: 1px solid color-mix\(in srgb, currentColor 20%, transparent\);/);
    expect(source).not.toContain('::before');
  });
});

describe("Broadsheet's gallery", () => {
  const source = readFileSync('themes/broadsheet/components/media.gallery/MediaGallery.svelte', 'utf8');
  it('shows every picture whole on a mat of one shape, unnumbered (REVIEW.md D51)', () => {
    expect(source).toMatch(/\.gallery__mat \{[^}]*aspect-ratio: 4 \/ 3;/);
    expect(source).toMatch(/:global\(\.gallery__image\) \{[^}]*object-fit: contain;/);
    expect(source).not.toContain('object-fit: cover');
    expect(source).not.toMatch(/counter\(|Plate /);
  });
});

describe("Broadsheet's video", () => {
  const source = readFileSync('themes/broadsheet/components/media.video/MediaVideo.svelte', 'utf8');
  it('shows the poster undimmed with a small square mark to play and no words over it (REVIEW.md D53)', () => {
    expect(source).toMatch(/:global\(:where\(\.so-video--poster\) \.so-video__play\) \{\s*background-color: transparent !important;/);
    expect(source).toMatch(/:global\(\.so-video__icon\) \{[^}]*width: var\(--so-space-2xl\) !important;[^}]*border-radius: 0 !important;[^}]*background-color: var\(--video-mark\) !important;/);
    expect(source).toMatch(/:global\(\.so-video__label\) \{[^}]*clip-path: inset\(50%\);/);
    expect(source).toMatch(/:global\(\.so-video__note\) \{[^}]*position: absolute;[^}]*inset-block-end: var\(--so-space-sm\);/);
  });
});

describe("Broadsheet's video block", () => {
  const source = readFileSync('themes/broadsheet/components/block.video/BlockVideo.svelte', 'utf8');
  it("plays from the same small square mark as the video section, with no words over the poster (REVIEW.md D53)", () => {
    expect(source).toMatch(/:global\(:where\(\.so-video--poster\) \.so-video__play\) \{\s*background-color: transparent !important;/);
    expect(source).toMatch(/:global\(\.so-video__icon\) \{[^}]*width: var\(--so-space-2xl\) !important;[^}]*border-radius: 0 !important;/);
    expect(source).toMatch(/:global\(:where\(\.so-video__label, \.so-video__title\)\) \{[^}]*clip-path: inset\(50%\);/);
    expect(source).not.toContain('--so-text-h2-size');
  });
});

describe("Broadsheet's audio", () => {
  const source = readFileSync('themes/broadsheet/components/media.audio/MediaAudio.svelte', 'utf8');
  it("plays from the theme's own 44 px square, with the times and the hairline on its centre line (REVIEW.md D54)", () => {
    expect(source).toContain('controls={!ready}');
    expect(source).toMatch(/<button type="button" class="audio__play" aria-label=\{playerName\} aria-pressed=\{!paused\}/);
    expect(source).toMatch(/<input class="audio__seek" type="range"/);
    expect(source).toMatch(/\.audio__controls \{[^}]*grid-template-columns: auto auto minmax\(0, 1fr\) auto;\s*align-items: center;/);
    expect(source).toMatch(/\.audio__play \{[^}]*width: 44px;\s*height: 44px;/);
  });
});

describe("Broadsheet's audio block", () => {
  const source = readFileSync('themes/broadsheet/components/block.audio/BlockAudio.svelte', 'utf8');
  it("plays from the same 44 px square as the audio section, on one centre line (REVIEW.md D54)", () => {
    expect(source).toContain('controls={!ready}');
    expect(source).toMatch(/<button type="button" class="audio-block__play" aria-label=\{name\} aria-pressed=\{!paused\}/);
    expect(source).toMatch(/\.audio-block__controls \{[^}]*grid-template-columns: auto auto minmax\(0, 1fr\) auto;\s*align-items: center;/);
    expect(source).toMatch(/\.audio-block__play \{[^}]*width: 44px;\s*height: 44px;/);
  });
});

describe("Broadsheet's post cards", () => {
  const [markup, style] = readFileSync('themes/broadsheet/components/blog.posts/BlogPosts.svelte', 'utf8').split('<style>') as [string, string];
  it('set the department and date over the headline and the byline under the standfirst (REVIEW.md D58)', () => {
    const at = (needle: string) => markup.indexOf(needle);
    expect(at("'posts__kicker'")).toBeGreaterThan(-1);
    expect(at("'posts__kicker'")).toBeLessThan(at("'posts__title'"));
    expect(at("'posts__text'")).toBeLessThan(at("'posts__byline'"));
  });
  it('keep the repeated department in the muted ink, never the red (REVIEW.md D32, D58)', () => {
    expect(style).toMatch(/\.posts__kicker \{[^}]*color: var\(--so-color-muted\);/);
    expect(style).not.toMatch(/\.posts__category[^{]*\{[^}]*--so-color-brand\)/);
  });
});

describe("Broadsheet's front page", () => {
  const review = THEMES.find((t) => t.id === 'broadsheet')!.siteKits!.find((k) => k.id === 'review')!;
  it('reads lead, essays, the issue with its cover, the newsletter, dispatches, reviews, subscribe (REVIEW.md D60)', () => {
    const json = JSON.stringify(review.pages.find((p) => p.key === 'home'));
    const at = (needle: string) => json.indexOf(needle);
    const order = ['"blog.featured"', '"Essays"', '"blog.issues"', '"The newsletter"', '"Dispatches"', '"Reviews"', '"cta.banner"'].map(at);
    expect(order.every((i) => i > -1), order.join()).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
  it("shows an issue's cover whole, with no plate behind it (REVIEW.md D60)", () => {
    const [markup, style] = readFileSync('themes/broadsheet/components/blog.issues/BlogIssues.svelte', 'utf8').split('<style>') as [string, string];
    expect(markup).toMatch(/has\(item\.cover\)/);
    expect(style).toMatch(/:global\(\.issues__cover\) \{[^}]*aspect-ratio: 4 \/ 5;/);
    expect(style).not.toMatch(/issues__cover[^{]*\{[^}]*background/);
  });
});

describe("Broadsheet's lead story", () => {
  it('fits a story set in type to its words, so its column rule stands between the words and the note (REVIEW.md D44, D61)', () => {
    const style = readFileSync('themes/broadsheet/components/blog.featured/BlogFeatured.svelte', 'utf8').split('<style>')[1];
    expect(style).toContain('--featured-story-measure: 100;');
    expect(style).toMatch(/\.featured__inner:where\(\.featured--type \*\) \{\s*grid-template-columns: fit-content\(calc\(var\(--so-container-reading\) \* 1\.2 \* var\(--featured-story-measure\) \/ 100\)\) minmax\(16rem, 1fr\);/);
    expect(style).toMatch(/\.featured__inner:where\(\.featured--type \*\) \{\s*grid-template-columns: fit-content\(/);
  });
  it('keeps the spread’s emphasis off the quiet layout: no lead headline, promoted note, drop initial or stretched rule (REVIEW.md D63)', () => {
    const [markup, style] = readFileSync('themes/broadsheet/components/blog.featured/BlogFeatured.svelte', 'utf8').split('<style>') as [string, string];
    expect(markup).toMatch(/const quiet = \$derived\(variant_layout === 'text-brief'\)/);
    expect(markup).toMatch(/const drop = \$derived\(!quiet && /);
    expect(markup).toMatch(/!pictured && !cover && !quiet && 'featured--spread'/);
    // Each emphasis hangs on the spread, never on the type-only geometry the quiet layout shares.
    for (const part of ['featured__heading', 'featured__title', 'featured__text', 'featured__meta']) {
      expect(style, part).toMatch(new RegExp(`\\.${part}:where\\(\\.featured--spread \\*\\) \\{`));
    }
    expect(style).not.toMatch(/\.featured__(heading|text|meta):where\(\.featured--type[ .]/);
    expect(style).not.toMatch(/\.featured__title:where\(\.featured--type \*\) \{[^}]*font-size/);
    expect(style).not.toMatch(/\.featured__note:where\(\.featured--type \*\) \{\s*align-self: stretch/);
  });
});

describe("Broadsheet's shop lists", () => {
  const read = (id: string, file: string) => readFileSync(`themes/broadsheet/components/${id}/${file}`, 'utf8').split('<style>') as [string, string];
  it('set their heading above the entries at every width, never in a column beside them (REVIEW.md D59)', () => {
    for (const [id, file, block] of [['shop.product-grid', 'ShopProductGrid.svelte', 'product-grid'], ['shop.collection-grid', 'ShopCollectionGrid.svelte', 'collection-grid']] as const) {
      const [markup, style] = read(id, file);
      expect(markup, id).not.toMatch(/railed|fitRail|data-stacked/);
      expect(style, id).not.toMatch(new RegExp(`\\.${block}__(rail|intro)[^{]*\\{[^}]*flex: 1 1`));
    }
  });
  it('group the shelves with the products they sort: further from the standfirst than from the covers (REVIEW.md D59)', () => {
    const [markup, style] = read('shop.product-grid', 'ShopProductGrid.svelte');
    const at = (needle: string) => markup.indexOf(needle);
    // The shelves open the products' own block, after the heading's.
    expect(at('"product-grid__intro"')).toBeGreaterThan(-1);
    expect(at('"product-grid__intro"')).toBeLessThan(at("'product-grid__main'"));
    expect(at("'product-grid__main'")).toBeLessThan(at("'product-grid__shelves'"));
    expect(at("'product-grid__shelves'")).toBeLessThan(at("'product-grid__grid'"));
    expect(style).toMatch(/\.product-grid__body \{[^}]*gap: var\(--so-space-2xl\);/);
    expect(style).toMatch(/\.product-grid__main:where\(\.product-grid__main--controlled\) \{[^}]*gap: var\(--so-space-lg\);/);
  });
});

describe("Broadsheet's held-back map and embed", () => {
  const read = (id: string, file: string) => readFileSync(`themes/broadsheet/components/${id}/${file}`, 'utf8');
  const parts = [
    ['media.map', 'MediaMap.svelte', 'map'],
    ['block.map', 'BlockMap.svelte', 'map'],
    ['media.embed', 'MediaEmbed.svelte', 'embed'],
    ['block.embed', 'BlockEmbed.svelte', 'embed']
  ] as const;
  for (const [id, file, kind] of parts) {
    it(`${id} shows Show as the theme's button, with no pin or icon on it (REVIEW.md D55)`, () => {
      const source = read(id, file);
      expect(source).toMatch(new RegExp(`so-${kind}__icon[^{]*\\{\\s*display: none`));
      expect(source).toMatch(new RegExp(`so-${kind}__label[^{]*\\{[^}]*min-height: 44px;[^}]*border-radius: var\\(--so-radius-button\\);`));
    });
  }
  for (const [id, file] of [['media.embed', 'MediaEmbed.svelte'], ['block.embed', 'BlockEmbed.svelte']] as const) {
    it(`${id}'s held-back panel grows to its words, not held at the runtime's 100 px (REVIEW.md D55)`, () => {
      expect(read(id, file)).toContain('container-type: inline-size !important;');
    });
  }
  for (const [id, file] of [['block.map', 'BlockMap.svelte'], ['media.embed', 'MediaEmbed.svelte'], ['block.embed', 'BlockEmbed.svelte']] as const) {
    it(`${id} keeps the provider's line nearer Show than the content's name is (REVIEW.md D55)`, () => {
      expect(read(id, file)).toMatch(/__title[^{]*\{[^}]*order: -1;[^}]*margin-block-end: var\(--so-space-xs\);/);
    });
  }
});

describe("Broadsheet's carousel", () => {
  const source = readFileSync('themes/broadsheet/components/media.carousel/MediaCarousel.svelte', 'utf8');
  it('one at a time, sets every picture whole at one height, the next one showing (REVIEW.md D52)', () => {
    expect(source).toMatch(/style=\{own \? `--carousel-ratio: \$\{ratio\(item\.image\)\}`/);
    expect(source).toMatch(/\.carousel__figure:where\(\.carousel--own \*\) \{[^}]*width: min\(85cqi, calc\(var\(--carousel-height\) \* var\(--carousel-ratio, 1\.5\)\)\);/);
    expect(source).toMatch(/aspect-ratio: var\(--carousel-ratio, 3 \/ 2\);/);
    expect(source).not.toContain('carousel--spread');
  });
});

describe("Broadsheet's red links", () => {
  // REVIEW.md D22: a link already in the red turns the deeper red under the pointer, wherever it stands.
  const deeper = 'color: var(--so-surface-ink, var(--so-color-brand-strong));';
  const red: Array<[string, string, string, string]> = [
    ['a text link', 'base.css.ts', '.so-link:where(a:hover, button:hover) {', deeper],
    ['a link in rich text', 'base.css.ts', '.so-rich a:where(:hover) {', deeper],
    ['a text button', 'base.css.ts', ':is(a, button).so-btn--text:hover {', deeper],
    ['a tag page’s collection link', 'base.css.ts', '.so-archive .so-archive__eyebrow a:hover {', deeper],
    ['block.embed', 'components/block.embed/BlockEmbed.svelte', '.so-embed__open:hover) {', deeper],
    ['block.map', 'components/block.map/BlockMap.svelte', '.so-map__directions:hover) {', deeper],
    ['blog.posts', 'components/blog.posts/BlogPosts.svelte', ':where(.posts:not(.posts--tone-inverse) .posts__card--more:hover) .posts__more {', 'color: var(--so-color-brand-strong);'],
    ['block.facts', 'components/block.facts/BlockFacts.svelte', '.facts {', '--facts-link-hover: var(--so-surface-link-hover, var(--so-color-brand-strong));']
  ];
  it.each(red)('turns %s the deeper red on hover (REVIEW.md D22)', (_, file, selector, want) => {
    const source = readFileSync(`themes/broadsheet/${file}`, 'utf8');
    expect(source).toContain(selector);
    expect(source.slice(source.indexOf(selector)).split('}')[0]).toContain(want);
  });
});

describe("Broadsheet's footer", () => {
  // REVIEW.md D3: the footer opens at one section padding and ends on the small print's own even strip; its group
  // headings lead quieter links by a step of size, ink and weight.
  const source = readFileSync('themes/broadsheet/components/shell.footer/ShellFooter.svelte', 'utf8');
  const rule = (selector: string) => source.slice(source.indexOf(`\t${selector} {`)).split('}')[0];

  it('opens at space.section, keeps three quarters of it over the hairline and space.xl around the copyright (REVIEW.md D3)', () => {
    expect(rule('.footer')).toContain('padding-block: var(--so-space-section) var(--so-space-xl);');
    expect(rule('.footer__imprint')).toContain('margin-block: calc(var(--so-space-section) * 0.75) ');
    expect(rule('.footer__imprint')).toContain('padding-block-start: calc(var(--so-space-xl) +');
  });

  it('keeps its links 44 px apart at every width, space.xl under a heading (REVIEW.md D3)', () => {
    expect(source.match(/--footer-row:[^;]*;/g)).toEqual(['--footer-row: 44px;']);
    expect(rule('.footer__list:where(.footer__heading + *)')).toContain('margin-block-start: calc(var(--so-space-xl) +');
  });

  it('sets the tagline and the headings at text.label over quieter links, without capitals (REVIEW.md D3)', () => {
    expect(rule('.footer__tagline')).toContain('font-size: var(--so-text-label-size');
    expect(rule('.footer__heading')).toContain('font-size: var(--so-text-label-size');
    expect(rule(':where(.footer__list) :global(.footer__link)')).toContain('color: var(--footer-quiet)');
    expect(rule('.footer__heading')).not.toMatch(/text-transform|eyebrow-(size|tracking)/);
  });
});

/**
 * Mullion's openings name the work they show and lead to its page (#295). A picture, its title and its link stay one
 * entry as the owner reorders the projects, so nothing on Home can name one work under another's picture.
 */
describe("Mullion's opening works", () => {
  const entriesOf = (s: ProjectState) => Object.values(s.collections).flatMap((c) => Object.values(c.entries).map((entry) => ({ entry, collection: c })));
  /** Every picture on every page that names a work in its caption, a pair's second included, with the link it gives it. */
  const captions = (s: ProjectState) =>
    Object.values(s.pages).flatMap((page) =>
      Object.values(page.nodes).flatMap((n) => {
        const props = n.kind === 'instance' ? (n as InstanceNode).props : undefined;
        return ([['captionTitle', 'captionLink'], ['detailTitle', 'detailLink']] as const).flatMap(([named, prop]) => {
          const title = props?.[named];
          return typeof title === 'string' && title ? [{ page, title, prop, link: props![prop] as LinkValue }] : [];
        });
      })
    );
  /** The entries Home's Recent work lists, as the generated page hands them to it. */
  const recentWork = (files: Map<string, unknown>) => {
    const json = /\titems=\{(\[.*?\])\}\n/s.exec(String(files.get('src/routes/+page.svelte')))![1];
    return (JSON.parse(json) as Array<{ id: string; title: string; pageLink: { href: string }; image: { src: string | null } }>).map((i) => ({ id: i.id, title: i.title, href: i.pageLink.href, src: i.image.src }));
  };

  it.each([
    ['mullion-photographer', ['Cold Water', 'Low Water']],
    ['mullion-architect', ['Meadow House', 'Moor House', 'Moor House', 'Moor House', 'Orchard Pavilion']],
    ['mullion-interiors', ['Blue Landing', 'Reading Room']],
    ['mullion-artist', ['Long Shore', 'Night Garden I', 'The Greenhouse at Night']]
  ] as const)('links each work an opening names to that work’s page in %s', (kit, titles) => {
    const s = createStarterState(kit, 'Harbor Studio', false, 'mullion');
    const files = generateProject(s);
    const named = captions(s).filter((c) => entriesOf(s).some(({ entry }) => entry.title === c.title));
    expect(named.map((c) => c.title).sort(), kit).toEqual([...titles]);
    for (const { page, title, prop, link } of named) {
      const found = entriesOf(s).find(({ entry }) => entry.title === title)!;
      expect(link, `${kit} ${page.route} ${title}`).toEqual({ type: 'entry', target: found.entry.id });
      const route = entryRoute(found.collection, found.entry)!;
      const source = String(files.get(`src/routes${page.route}+page.svelte`));
      expect(source, `${kit} ${page.route}`).toContain(`${prop}={{"href":"${route}"}}`);
    }
  });

  it('answers a request for a whole portrait in the opening with an example that fits the Split hero', () => {
    const s = createStarterState('mullion-photographer', 'Mira Field', false, 'mullion');
    const asked = retrieveExamples(s, 'Put an upright portrait in the home opening, whole and uncropped, with a long caption and a photo credit');
    for (const ex of MULLION_PACK.aiProfile.examples ?? []) expect(checkExample(s, ex), ex.id).toEqual([]);
    expect(asked.map((ex) => ex.id)).toContain('hero-split-whole-portrait');
  });

  it('keeps each project’s picture, title and link together as Photographer Home’s work is reordered', () => {
    const s = createStarterState('mullion-photographer', 'Mira Field', true, 'mullion');
    const before = recentWork(generateProject(s));
    const ids = Object.values(s.collections.work.entries).map((e) => e.id);
    const reversed = [...ids].reverse();
    const r = applyOperations(s, [{ type: 'entry.reorder', collectionId: 'work', entryIds: reversed }]);
    expect(validateState(r.state).filter((d) => d.severity === 'error')).toEqual([]);
    const files = generateProject(r.state);
    const after = recentWork(files);
    expect(after.map((i) => i.id)).toEqual(reversed.slice(0, 5));
    // The work the Home opening names is now listed too, and it still leads to the page its caption does.
    const cold = after.find((i) => i.title === 'Cold Water')!;
    expect(cold.href).toBe('/work/cold-water/');
    for (const item of [...before, ...after]) {
      const entry = r.state.collections.work.entries[item.id];
      expect(item.title).toBe(entry.title);
      expect(item.href).toBe(entryRoute(r.state.collections.work, entry));
      // Each picture is its own entry's, wherever the entry stands.
      expect(item.src, item.title).toMatch(new RegExp(`^/assets/${entry.featuredImage}\\.`));
    }
    // The opening still names Cold Water and leads to it.
    expect(String(files.get('src/routes/+page.svelte'))).toContain('captionLink={{"href":"/work/cold-water/"}}');
  });
});

describe("Mullion's Artist kit", () => {
  const KIT = 'mullion-artist';
  const errors = (s: ProjectState) => validateState(s).filter((d) => d.severity === 'error').map((d) => `${d.code} ${d.message}`);
  const work = (s: ProjectState) => s.collections.work;
  const titled = (s: ProjectState, title: string) => Object.values(work(s).entries).find((e) => e.title === title)!;
  const entryPage = (s: ProjectState, files: Map<string, unknown>, title: string) => String(files.get(entryFile(entryRoute(work(s), titled(s, title))!)));
  /** The status shown under an artwork on the wall: the text of the Work layout's Availability line. */
  const shownStatus = (page: string) => [...page.matchAll(/<p class=\{\["[^"]+"\]\}>\{"(Available|Enquiry only|Edition closed|[a-z-]+)"\}<\/p>/g)].map((m) => m[1]);
  /** The availability each entry is filtered by in the archive's browse index. */
  const browsed = (files: Map<string, unknown>, id: string) => {
    const index = String(files.get('src/lib/siteorigin/runtime/collections/work.js'));
    return index.match(new RegExp(`"${id}","values":\\{[^}]*"field\\.availability":(\\[[^\\]]*\\])`))?.[1];
  };

  it.each([true, false])('opens as a new site with no problems in Project health, sample pictures %s', (samples) => {
    const s = createStarterState(KIT, 'Rowan Vale Studio', samples, 'mullion');
    expect(work(s).settings.fields.availability?.type).toBe('enum');
    expect(errors(s)).toEqual([]);
  });

  it("shows each work's availability by its name, and moves a work between the available and enquiry-only views when its choice changes", () => {
    const s = createStarterState(KIT, 'Rowan Vale Studio', false, 'mullion');
    const wading = titled(s, 'Wading Birds, Low Tide');
    const files = generateProject(s);
    expect(shownStatus(entryPage(s, files, 'Wading Birds, Low Tide'))).toEqual(['Available']);
    expect(shownStatus(entryPage(s, files, 'Strata'))).toEqual(['Enquiry only']);
    expect(shownStatus(entryPage(s, files, 'Lantern Moths'))).toEqual(['Edition closed']);
    const listed = String(files.get('src/routes/available/+page.svelte'));
    expect(listed).toContain(`"id":"${wading.id}"`);
    expect(listed).not.toContain(`"id":"${titled(s, 'Strata').id}"`);
    expect(listed).not.toContain(`"id":"${titled(s, 'Lantern Moths').id}"`);
    expect(browsed(files, wading.id)).toBe('["available"]');
    const archive = String(files.get('src/routes/work/+page.svelte'));
    expect(archive).toContain('{"key":"field.availability","kind":"choice","label":"Availability","options":[{"value":"available","label":"Available"},{"value":"enquiry-only","label":"Enquiry only"},{"value":"edition-closed","label":"Edition closed"}]}');

    const r = applyOperations(s, [{ type: 'entry.update', collectionId: 'work', entryId: wading.id, values: { availability: 'enquiry-only' } }]);
    expect(errors(r.state)).toEqual([]);
    const after = generateProject(r.state);
    expect(shownStatus(entryPage(r.state, after, 'Wading Birds, Low Tide'))).toEqual(['Enquiry only']);
    const available = String(after.get('src/routes/available/+page.svelte'));
    expect(available).not.toContain(`"id":"${wading.id}"`);
    expect(available).toContain(`"id":"${titled(r.state, 'Long Shore').id}"`);
    expect(available).not.toContain(`"id":"${titled(r.state, 'Lantern Moths').id}"`);
    expect(browsed(after, wading.id)).toBe('["enquiry-only"]');
    expect(String(after.get('src/routes/work/+page.svelte'))).toContain('"key":"field.availability"');
  });
});

/** A question's entry body is optional, so Pavilion's FAQ lists show only the entries that have one. */
describe.each([
  ['community-faith', '/about/', 'Ask the welcome team about your first visit.'],
  ['tutor-coach', '/faqs/', 'Ask Nadia about lessons, formats and fees.']
] as const)('the FAQs of Pavilion’s %s kit', (kit, route, empty) => {
  const kitSite = () => createStarterState(kit, 'Harbor Studio', false, 'pavilion');
  const faqsOf = (s: ProjectState) => Object.values(s.collections!).find((c) => c.settings.name === (kit === 'tutor-coach' ? 'FAQs' : 'Newcomer questions'))!;
  const pageFile = (s: ProjectState) => generateProject(s).get(`src/routes${route}+page.svelte`) as string;
  const added = (s: ProjectState, entryId: string, title: string, body?: string) =>
    applyOperations(s, [{ type: 'entry.create', collectionId: faqsOf(s).settings.id, entryId, title, draft: false, ...(body === undefined ? {} : { body }) }]).state;

  it('shows a changed, formatted answer, and a new question only once it has one, after the others', () => {
    const s = kitSite();
    const first = Object.values(faqsOf(s).entries)[0];
    const changed = applyOperations(s, [{ type: 'entry.update', collectionId: faqsOf(s).settings.id, entryId: first.id, body: 'Come **as you are**.' }]).state;
    expect(pageFile(changed)).toContain('{"text":"as you are","strong":true}');

    const unanswered = added(changed, 'en_unanswered', 'Is there parking?');
    expect(collectionSourceProblems(unanswered)).toEqual([]);
    expect(pageFile(unanswered)).not.toContain('Is there parking?');

    const withAnswer = added(changed, 'en_answered', 'Is there parking?', 'Behind the building.');
    const answered = pageFile(withAnswer);
    expect(answered).toContain('Behind the building.');
    const cleared = applyOperations(withAnswer, [{ type: 'entry.update', collectionId: faqsOf(s).settings.id, entryId: 'en_answered', body: '' }]).state;
    expect(pageFile(cleared)).not.toContain('Is there parking?');
    expect(answered.indexOf('Is there parking?')).toBeGreaterThan(answered.indexOf(first.title));
  });

  it('says where to ask when no question has an answer', () => {
    const s = kitSite();
    const collectionId = faqsOf(s).settings.id;
    expect(pageFile(s)).not.toContain(empty);
    const none = applyOperations(s, Object.keys(faqsOf(s).entries).map((entryId) => ({ type: 'entry.remove' as const, collectionId, entryId }))).state;
    expect(pageFile(none)).toContain(empty);
    expect(pageFile(added(none, 'en_unanswered', 'Is there parking?'))).toContain(empty);
  });
});

describe("Barrow's search pages", () => {
  it('name the shelf under the results and set it on its own ground, so it never reads as more matches', () => {
    const kits = pack('barrow').siteKits!;
    expect(kits.length).toBeGreaterThan(0);
    for (const kit of kits) {
      const s = createStarterState(kit.id, 'Harbor Studio', true, 'barrow');
      const page = pageAt(s, '/search/');
      const sections = instances(s, page.id).filter((n) => page.rootIds.includes(n.id));
      const at = sections.findIndex((n) => n.definitionId === 'barrow.shop.search');
      expect(at, kit.id).toBeGreaterThan(-1);
      // Its own ground differs from the results' above it.
      expect(sections[at].variants?.tone, kit.id).not.toBe('muted');
      const shelf = sections[at + 1];
      expect(shelf.definitionId, kit.id).toBe('barrow.shop.product-grid');
      expect(shelf.props, kit.id).toMatchObject({ heading: 'Browse the shop', headingLevel: 'h2' });
      expect(shelf.variants, kit.id).toMatchObject({ layout: 'shelf', tone: 'muted' });
    }
  });
});
