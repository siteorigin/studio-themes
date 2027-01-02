/**
 * The showcase site's content (scripts/showcase.ts): which component goes on which page, filled from which fixture,
 * and the optional Mixed page that puts several themes' sections on one page between the site theme's own. Kept apart
 * from the script, which builds and serves the site, so the tests can make the same state.
 */
import type { GraphNode, PageDoc, ProjectState } from '@shared/types';
import { readShopSamples, type ShopSamples } from '@shared/shop-samples';
import type { ThemePack } from '@catalogue/pack';
import { catalogueEntries, findTheme } from '@catalogue/index';
import { createStarterState, type StarterId } from '@catalogue/starters';
import { resolveRefs } from '@engine/theme-content';
import { provisionalSamples } from '@pipeline/site-kits';
import { installComponent, makeInstance } from '@engine/install';
import { defFile } from '@shared/component-paths';
import { VANTAGE_SHOWCASE } from '../themes/vantage/showcase';
import { ADOPTED_COMPONENTS } from '../themes/index';
import { loadFixtures } from '../shared/fixtures';

/** Browser examples that a theme supplies in addition to its kit and component fixtures. */
interface ShowcaseExamples {
  shop?: ShopSamples;
  kitRoutes?: string[];
  footer?: Record<string, unknown>;
}
const EXAMPLES: Record<string, ShowcaseExamples> = { vantage: VANTAGE_SHOWCASE };

/** A component's first review case: the props and variants it is placed with. */
export type Fixture = { props: Record<string, unknown>; variants?: Record<string, string> };

/** The first fixture of a theme's component written for an English page: fixtures in other languages are for other captures. */
export function firstFixture(root: string, themeId: string, componentId: string): Fixture {
  const fixtures = Object.values(loadFixtures<{ props?: Record<string, unknown>; variants?: Record<string, string>; lang?: string }>(root, themeId, componentId, ADOPTED_COMPONENTS[themeId]));
  const f = fixtures.find((x) => !x.lang) ?? {};
  return { props: f.props ?? {}, variants: f.variants };
}

/**
 * The fixture a theme wrote for one showcase page's opening (`intro.page`'s fixture named after the page, such as
 * `contact`), or nothing when it wrote none: the page then opens with its first section.
 */
export function openingFixture(root: string, themeId: string, page: string): Fixture | undefined {
  const f = loadFixtures<{ props?: Record<string, unknown>; variants?: Record<string, string> }>(root, themeId, 'intro.page', ADOPTED_COMPONENTS[themeId])[page];
  return f ? { props: f.props ?? {}, variants: f.variants } : undefined;
}

/**
 * The pages: Home is a site as an owner might assemble it from the strongest sections; the rest show every component
 * the theme ships, grouped the way a visitor would meet them. A component no group claims lands on "More".
 */
export const HOME = ['hero.split', 'logos.strip', 'features.grid', 'content.media', 'stats.row', 'testimonials.grid', 'pricing.plans', 'faq.list', 'cta.banner'];
export const PAGES: Array<{ title: string; route: string; match: (id: string) => boolean; opening?: string }> = [
  { title: 'Home', route: '/', match: (id) => HOME.includes(id) },
  { title: 'Heroes', route: '/heroes/', match: (id) => id.startsWith('hero.') || id === 'intro.page' },
  { title: 'Features', route: '/features/', match: (id) => id.startsWith('features.') || id.startsWith('tabs.') || id.startsWith('content.steps') },
  { title: 'Content', route: '/content/', match: (id) => ['content.media', 'content.text', 'content.schedule', 'data.table', 'content.pages'].includes(id) || id.startsWith('layout.') },
  { title: 'Media', route: '/media/', match: (id) => id.startsWith('media.') },
  { title: 'Proof', route: '/proof/', match: (id) => ['logos.strip', 'stats.row', 'testimonials.grid', 'team.grid'].includes(id) },
  // The call to action closes the page that sells: after the plans and their questions, as on Home.
  { title: 'Pricing', route: '/pricing/', match: (id) => id.startsWith('pricing.') || id === 'faq.list' || id === 'cta.banner' },
  // A contact page names itself and lists where to write, then the form: its opening is the theme's to write (`opening`).
  { title: 'Contact', route: '/contact/', match: (id) => id.startsWith('contact.'), opening: 'contact' },
  // The writing, newest first: the page's name and one list of pieces, as an editorial index has it. The lead story,
  // the issue archive and the search are other jobs: they go to More, so the menu stays on one line.
  { title: 'Blog', route: '/blog/', match: (id) => id === 'blog.posts', opening: 'blog' },
  // The shop: one product grid, its first fixture naming the page, its shelves as links and everything in it, as an
  // editorial shop has it. The departments as plates, a product's own section and its blocks, a featured card and the
  // search are other jobs: they go to More.
  { title: 'Shop', route: '/shop/', match: (id) => id === 'shop.product-grid' },
  { title: 'Blocks', route: '/blocks/', match: (id) => id.startsWith('block.') },
  { title: 'More', route: '/more/', match: () => true }
];
/** The page that mixes themes, after the others. */
export const MIXED_PAGE = { title: 'Mixed', route: '/mixed/' };

/** A section placed on the Mixed page: the component, and the theme it comes from. */
export type Placement = { pack: string; componentId: string };

/**
 * The Mixed page's sections: the site theme's hero, then the chosen themes' sections taking turns through Home's
 * middle (each slot from the next theme that has that component), then the site theme's call to action. A chosen
 * theme that has none of Home's middle sections still shows its first section that is not a hero, call to action or
 * block, so every theme chosen is on the page. Every theme named must be registered.
 */
export function mixedPlacements(site: string, chosen: readonly string[]): Placement[] {
  const mix = [...new Set(chosen)];
  if (mix.length < 2) throw new Error('The Mixed page needs two or more different themes.');
  for (const id of [site, ...mix]) if (!findTheme(id)) throw new Error(`No theme has the ID "${id}".`);
  // A page's sections, less the shell and blocks. A hero is one by its category (`intro.page` is one too) or its ID.
  const sections = (pack: string) => catalogueEntries(pack).filter((e) => !e.block && !e.componentId.startsWith('shell.'));
  const isHero = (e: { componentId: string; category: string }) => e.category === 'hero' || e.componentId.startsWith('hero.');
  const isEnd = (e: { componentId: string; category: string }) => isHero(e) || e.componentId.startsWith('cta.');
  const siteSections = sections(site);
  const hero = siteSections.find((e) => e.componentId === 'hero.split') ?? siteSections.find(isHero);
  const cta = siteSections.find((e) => e.componentId === 'cta.banner') ?? siteSections.find((e) => e.componentId.startsWith('cta.'));
  if (!hero || !cta) throw new Error(`The Mixed page needs a hero and a call to action from the site theme "${site}".`);
  const own = new Map(mix.map((pack) => [pack, sections(pack).filter((e) => !isEnd(e)).map((e) => e.componentId)]));
  const middle: Placement[] = [];
  let turn = 0;
  for (const componentId of HOME.filter((id) => id !== hero.componentId && id !== cta.componentId && !id.startsWith('hero.') && !id.startsWith('cta.'))) {
    for (let k = 0; k < mix.length; k++) {
      const pack = mix[(turn + k) % mix.length];
      if (!own.get(pack)!.includes(componentId)) continue;
      middle.push({ pack, componentId });
      turn = (turn + k + 1) % mix.length;
      break;
    }
  }
  for (const pack of mix) {
    if (middle.some((p) => p.pack === pack)) continue;
    const first = own.get(pack)![0];
    if (!first) throw new Error(`The theme "${pack}" has no section to show on the Mixed page.`);
    middle.push({ pack, componentId: first });
  }
  return [{ pack: site, componentId: hero.componentId }, ...middle, { pack: site, componentId: cta.componentId }];
}

/**
 * The showcase site for theme `site`: a page per group of its components, and with `mix` (two or more theme IDs, the
 * site theme among them or not) the Mixed page too. Every pack named must be registered.
 */
export function showcaseState(opts: { site: string; packs: readonly ThemePack[]; fixture: (pack: string, componentId: string) => Fixture; opening?: (pack: string, page: string) => Fixture | undefined; mix?: readonly string[]; shopSamples?: boolean }): ProjectState {
  const { site, packs, fixture, opening, mix } = opts;
  const packOf = (id: string) => {
    const pack = packs.find((p) => p.id === id);
    if (!pack) throw new Error(`No theme has the ID "${id}".`);
    return pack;
  };
  const sitePack = packOf(site);
  const examples = EXAMPLES[site];
  const state = createStarterState('blank', `${sitePack.name} showcase`, false, site);
  // Each theme's sample pictures, as a site kit records them; fixtures name them `@media:<id>`.
  for (const id of new Set([site, ...(mix ?? [])])) {
    const pack = packOf(id);
    provisionalSamples(state, pack, (pack.media ?? []).map((m) => m.id));
  }
  // The theme's writing and its shop: its default site kit's collections and their entries, so a list of posts lists
  // real ones and links to their pages, and the kit's sample shop, which the showcase is generated to show. A kit with
  // neither (or a theme with no kit) leaves the site with none, as before.
  const kitId = sitePack.defaults?.siteKit ?? sitePack.siteKits?.[0]?.id;
  const kit = sitePack.siteKits?.find((k) => k.id === kitId);
  // The kit's front page, for a theme whose default kit has writing or a shop: the showcase's Home is that page, as a
  // reader would first see the theme (REVIEW.md D60), and the shared order below is for a theme with none.
  let kitHome: { page: PageDoc; routes: Map<string, string> } | undefined;
  let kitFooter: Record<string, unknown> | undefined;
  let kitPages: PageDoc[] = [];
  if (kitId && (kit?.collections?.length || kit?.shopSamples)) {
    // With its sample pictures, so the shop's products keep theirs: the site above already has every one of them.
    const made = createStarterState(kitId as StarterId, state.site.name, true, site);
    for (const [id, def] of Object.entries(made.components)) {
      if (state.components[id]) continue;
      state.components[id] = def;
      state.themeLock.components[id] = made.themeLock.components[id];
    }
    state.collections = made.collections;
    if (made.site.shopSamples !== undefined) state.site.shopSamples = made.site.shopSamples;
    kitPages = made.site.pageOrder.map((id) => made.pages[id]).filter(({ route }) =>
      examples?.kitRoutes?.includes(route) || (made.site.shopSamples !== undefined && /^\/(products|collections)\//.test(route))
    );
    kitHome = { page: made.pages[made.site.homePageId], routes: new Map(Object.values(made.pages).map((p) => [p.id, p.route])) };
    const footer = Object.values(made.site.shell.footer?.nodes ?? {}).find((n) => n.kind === 'instance');
    if (footer?.kind === 'instance') kitFooter = footer.props;
  }
  // Resolve @page links in examples before the kit pages join the showcase below.
  const kitPageIds = new Map(kitPages
    .filter((p) => !p.draft && !PAGES.some((page) => page.route === p.route))
    .map((p) => [p.route.slice(1, -1), p.id]));
  const place = (componentId: string, packId = site, given?: Fixture) => {
    const def = state.components[installComponent(state, componentId, packId)];
    const { props, variants } = given ?? fixture(packId, componentId);
    return makeInstance(def, resolveRefs(state, packOf(packId), props, { pages: kitPageIds }) as Record<string, unknown>, variants);
  };
  const home = state.pages[state.site.homePageId];
  const byPage = new Map<string, GraphNode[]>(PAGES.map((p) => [p.route, []]));
  const sectioned = sitePack.components.some((c) => c.componentId === 'layout.section');
  const inside = new Map<string, GraphNode>();
  for (const entry of catalogueEntries(site)) {
    if (entry.componentId.startsWith('shell.')) continue;
    // Home's sections appear on Home in its order (below) and again on their own page.
    const page = PAGES.slice(1).find((p) => p.match(entry.componentId))!;
    const node = place(entry.componentId);
    const roots = byPage.get(page.route)!;
    if (!entry.block || !sectioned) {
      roots.push(node);
      continue;
    }
    // A block has no page margins or section padding of its own: an owner places it in a section, and so does this.
    const section = makeInstance(state.components[installComponent(state, 'layout.section', site)]);
    section.slots = { ...section.slots, content: [node.id] };
    inside.set(section.id, node);
    roots.push(section);
  }
  // A page the theme wrote an opening for starts with it: `intro.page` again, with that page's own copy.
  for (const p of PAGES) {
    const given = p.opening && sitePack.components.some((c) => c.componentId === 'intro.page') ? opening?.(site, p.opening) : undefined;
    if (given) byPage.get(p.route)!.unshift(place('intro.page', site, given));
  }
  if (!kitHome) for (const id of HOME.filter((id) => sitePack.components.some((c) => c.componentId === id))) byPage.get('/')!.push(place(id));
  const pages: Array<{ title: string; route: string }> = [...PAGES];
  if (mix) {
    pages.push(MIXED_PAGE);
    byPage.set(MIXED_PAGE.route, mixedPlacements(site, mix).map((p) => place(p.componentId, p.pack)));
  }
  state.site.pageOrder = [];
  const links: Array<{ id: string; label: string; link: { type: 'page'; target: string } }> = [];
  for (const [i, p] of pages.entries()) {
    const nodes = byPage.get(p.route)!;
    // Home stays even with nothing on it (a theme of only a header and footer): the site needs its first page.
    if (!nodes.length && i > 0) continue;
    const id = i === 0 ? home.id : `pg_showcase${i}`;
    state.pages[id] = { ...structuredClone(home), id, title: p.title, route: p.route, rootIds: nodes.map((n) => n.id), nodes: Object.fromEntries(nodes.flatMap((n) => (inside.has(n.id) ? [n, inside.get(n.id)!] : [n])).map((n) => [n.id, n])) };
    state.site.pageOrder.push(id);
    links.push({ id: `i${i + 1}`, label: p.title, link: { type: 'page', target: id } });
  }
  if (kitHome) {
    // A link to one of the kit's other pages goes to the showcase's page at that route, else to Pricing, where the
    // showcase sells (the kit's Subscribe page is not one of the showcase's).
    const byRoute = new Map(state.site.pageOrder.map((id) => [state.pages[id].route, id]));
    for (const page of kitPages) {
      if (byRoute.has(page.route)) continue;
      state.pages[page.id] = { ...page };
      state.site.pageOrder.push(page.id);
      byRoute.set(page.route, page.id);
    }
    const pricing = byRoute.get('/pricing/');
    const relink = (v: unknown): unknown => {
      if (Array.isArray(v)) return v.map(relink);
      if (!v || typeof v !== 'object') return v;
      const o = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, relink(x)]));
      if (o.type === 'page' && typeof o.target === 'string' && kitHome!.routes.has(o.target) && !state.pages[o.target]) {
        const to = byRoute.get(kitHome!.routes.get(o.target)!) ?? pricing;
        if (!to) return { type: 'none', target: '' };
        // The synthesized page has its own sections, so anchors from the kit page do not travel with the link.
        const { anchor: _anchor, ...link } = o;
        return { ...link, target: to };
      }
      return o;
    };
    state.pages[home.id] = { ...state.pages[home.id], rootIds: [...kitHome.page.rootIds], nodes: relink(kitHome.page.nodes) as PageDoc['nodes'] };
    for (const page of kitPages) {
      if (state.pages[page.id]) state.pages[page.id].nodes = relink(page.nodes) as PageDoc['nodes'];
    }
  }
  // A showcase shop uses the same route-based bindings as a kit shop. Leave the individual
  // destinations out of the menus and out of builds that run without sample products.
  const shop = examples?.shop;
  if (shop && opts.shopSamples !== false && !state.site.shopSamples) {
    const read = readShopSamples(resolveRefs(state, sitePack, shop, {}));
    if (!read.ok) throw new Error(`${site} showcase shop: ${read.problem}`);
    state.site.shopSamples = read.samples;
    const add = (route: string, title: string, component: string, props: Fixture['props']) => {
      const id = `pg_catalogue${state.site.pageOrder.length}`;
      const example = fixture(site, component);
      const node = place(component, site, { ...example, props: { ...example.props, ...props } });
      state.pages[id] = { ...structuredClone(home), id, title, route, rootIds: [node.id], nodes: { [node.id]: node } };
      state.site.pageOrder.push(id);
    };
    for (const { handle, title } of read.samples.products ?? []) {
      add(`/products/${handle}/`, title, 'shop.product-details', { headingLevel: 'h1' });
    }
    for (const { handle, title } of read.samples.collections ?? []) {
      add(`/collections/${handle}/`, title, 'shop.product-grid', { heading: title, headingLevel: 'h1' });
    }
  }
  // The header links every page in a row. The footer is the theme's whole footer, as a site has it: its pages in two
  // headed columns (the site's own pages, then the sections by kind and the rest) beside its contact column, as the
  // kit's footer has it, and the default kit's tagline,
  // contact column and copyright, else the footer's own (REVIEW.md D61).
  for (const n of Object.values(state.site.shell.header?.nodes ?? {})) if (n.kind === 'instance' && 'links' in (n.props ?? {})) n.props.links = links;
  for (const n of Object.values(state.site.shell.footer?.nodes ?? {})) {
    if (n.kind !== 'instance' || !('links' in (n.props ?? {}))) continue;
    const schema = state.components[n.definitionId].properties;
    const route = (l: (typeof links)[number]) => state.pages[l.link.target]?.route ?? '';
    const column = (l: (typeof links)[number]) => (['/', '/pricing/', '/contact/', '/blog/', '/shop/'].includes(route(l)) ? '1' : '2');
    const grouped = 'column' in ((schema.links as { fields?: Record<string, unknown> })?.fields ?? {});
    n.props.links = links.map((l) => (grouped ? { ...l, column: column(l) } : l)).sort((a, b) => Number((a as { column?: string }).column ?? 0) - Number((b as { column?: string }).column ?? 0));
    if (grouped && 'links2Heading' in schema) Object.assign(n.props, { linksHeading: 'Pages', links2Heading: 'Sections' });
    for (const key of ['tagline', 'contactHeading', 'contact', 'copyright']) {
      if (!(key in schema)) continue;
      const value = examples?.footer?.[key] ?? kitFooter?.[key] ?? (key === 'copyright' ? undefined : schema[key].default);
      if (value !== undefined) n.props[key] = structuredClone(value);
    }
  }
  // Two themes' components whose IDs differ only in punctuation would be written to one file, the later one winning
  // (siteorigin/studio#3799): refuse that rather than show the wrong component.
  const files = new Map<string, string>();
  for (const def of Object.values(state.components)) {
    const file = defFile(def);
    const other = files.get(file);
    if (other) throw new Error(`${other} and ${def.id} would both be generated as ${file}.`);
    files.set(file, def.id);
  }
  return state;
}

/** The showcase's pages in order, as the screenshot script (shoot-showcase.mjs) reads them from `pages.json`. */
export function showcasePages(state: ProjectState): Array<{ title: string; route: string }> {
  return state.site.pageOrder.map((id) => ({ title: state.pages[id].title, route: state.pages[id].route }));
}
