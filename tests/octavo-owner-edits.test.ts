/**
 * Octavo's front pages when an owner changes what leads them (#288). Field Notes Quarterly's Home is a lead group (a
 * lead story, two supporting stories and a rail) over the first seven of Articles, then a Streets and a Rooms section
 * of the stories the lead group leaves out. An owner promotes another lead by asking the assistant to put it first in
 * Articles (the collection's own order, `entry.reorder`; Content has no control for it) or, while Articles keeps date
 * order, by giving it the newest date, and may take its picture away. Home is a bounded front page (BRIEF.md). After
 * any one promotion the page's story lists show each of the kit's stories once. After two, they show none twice, and
 * the story pushed below the lead group, of a topic with no section on Home (Objects), is listed on its topic's archive
 * and the second page of All stories. Home's Markdown copy lists the lead group's stories once and none under Streets
 * or Rooms. Each site is made as the app makes it, edited through the operations the editor sends and published.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Collection, ProjectState } from '@shared/types';
import type { ThemePack } from '@catalogue/pack';
import { keptReleases, listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { entryRoute } from '@shared/collections';
import { archivePages } from '@shared/archives';
import { applyOperations } from '@pipeline/apply';
import { publishedState } from '@engine/published-state';
import { generateProject } from '@generator/index';
import { documentMarkdown } from '@generator/llms';
import { renderSitePages } from '@builder-scripts/packs/previews';
import { OCTAVO_PACK } from '@themes/octavo';
import { PUBLICATION_COLLECTIONS } from '@themes/octavo/kits/publication-data';
import { asPublished } from '../scripts/outline-check';
import { loadedRelease } from './helpers/release';

// Releases encode their sample pictures with sharp; the stand-in makes the same files without the native library.
vi.mock('sharp', () => import('./helpers/sharp-stand-in'));

const previous = { packs: listThemes(), kept: keptReleases() };
const root = mkdtempSync(join(tmpdir(), 'so-octavo-owner-edits-'));
let octavo: ThemePack;
beforeAll(async () => {
  octavo = await loadedRelease(OCTAVO_PACK, root);
  registerPacks([octavo]);
});
afterAll(() => {
  registerPacks(previous.packs, previous.kept);
  rmSync(root, { recursive: true, force: true });
});

const site = (kit: string, pictures = false) => createStarterState(kit, 'Field Notes Quarterly', pictures, 'octavo');

const homeId = (s: ProjectState) => s.site.pageOrder.find((id) => s.pages[id].route === '/')!;

/**
 * A page as HTML: as published, or with every story list drawn as the editor's preview draws it in Edit, where its
 * placement passes it `so_editing` true (a published page passes none).
 */
async function render(s: ProjectState, pageId: string, editing = false): Promise<string> {
  const files = generateProject(s);
  if (editing) {
    const own = [...files].filter(([, source]) => source.includes("'posts',") && /^\t\tso_editing,$/m.test(source));
    if (own.length !== 1) throw new Error(`found ${own.length} sources of blog.posts to draw in Edit`);
    files.set(own[0][0], own[0][1].replace(/^\t\tso_editing,$/m, '\t\tso_editing = true,'));
  }
  const [html] = await renderSitePages(files, s, [pageId]);
  return html;
}
const home = (s: ProjectState, editing = false) => render(s, homeId(s), editing);

/**
 * Each story list on a page, in order: its HTML up to the next one (the last, up to the next section of the page). A
 * list nests a section of its own (the rail), so it is cut at the next list's opening rather than at a closing tag.
 */
function lists(html: string): string[] {
  const starts = [...html.matchAll(/<section\b[^>]*\bclass="posts\s[^"]*"/g)].map((m) => m.index);
  return starts.map((at, i) => {
    const end = starts[i + 1] ?? html.slice(at + 1).search(/<section\b(?![^>]*\bclass="posts)/);
    return html.slice(at, i + 1 < starts.length ? end : end < 0 ? undefined : at + 1 + end);
  });
}

/** The entry pages a piece of HTML links to, each once per link. */
const entryLinks = (html: string, routes: ReadonlySet<string>) =>
  [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map(([, href]) => href).filter((href) => routes.has(href));

/** An entry's page, which every entry of these kits has. */
function route(c: Collection, e: Collection['entries'][string]): string {
  const at = entryRoute(c, e);
  if (!at) throw new Error(`${e.title} has no page of its own`);
  return at;
}

const articles = (s: ProjectState): Collection => Object.values(s.collections).find((c) => c.settings.route === '/articles/')!;

/** The published articles, newest first, as the kit dates them (no two on one day). */
const byDate = (c: Collection) =>
  Object.values(c.entries).sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)));

/** Articles in its own order: as the assistant left it, else newest first. */
const inOrder = (s: ProjectState) => {
  const c = articles(s);
  return c.settings.entryOrder ?? byDate(c).map((e) => e.id);
};

/** `ids` with `first` before the rest, each once: Articles' order once those are promoted, the last promoted first. */
const promoted = (ids: readonly string[], ...first: string[]) => [...first, ...ids.filter((id) => !first.includes(id))];

/** `s` with the article titled `title` put first in Articles, as the assistant's reorder_collection_entries does. */
function promote(s: ProjectState, title: string): ProjectState {
  const c = articles(s);
  const id = Object.values(c.entries).find((e) => e.title === title)!.id;
  return applyOperations(s, [{ type: 'entry.reorder', collectionId: c.settings.id, entryIds: [id, ...inOrder(s).filter((x) => x !== id)] }]).state;
}

/** The kit's articles, by title, newest first. */
const TITLES = [...(PUBLICATION_COLLECTIONS.find((c) => c.key === 'articles')?.entries ?? [])]
  .sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)))
  .map((e) => e.title);

/** The lead story's card in a lead group: its whole article, found by the headline linked to `to`. */
function leadCard(group: string, to: string): string {
  const card = /<article\b[^>]*posts__card--lead[\s\S]*?<\/article>/.exec(group)?.[0];
  if (!card) throw new Error('the lead group has no lead card');
  expect(card).toMatch(new RegExp(`<h1\\b[\\s\\S]*?href="${to}"[\\s\\S]*?</h1>`));
  return card;
}

describe('Field Notes Quarterly’s Home after a change of lead', () => {
  let start: ProjectState;
  let collection: Collection;
  let ordered: Collection['entries'][string][];
  let routes: Set<string>;
  const topicOf = (at: string) => ordered.find((e) => route(collection, e) === at)?.terms?.categories?.[0];
  beforeAll(() => {
    start = site('niche-publication', true);
    collection = articles(start);
    ordered = byDate(collection);
    routes = new Set(ordered.map((e) => route(collection, e)));
  });

  it('shows every story once as the kit makes it', async () => {
    expect(ordered.map((e) => e.title)).toEqual(TITLES);
    const shown = lists(await home(start)).flatMap((l) => entryLinks(l, routes));
    expect(new Set(shown).size).toBe(shown.length);
    expect(new Set(shown)).toEqual(routes);
  });

  it.each(TITLES)('promotes “%s” to lead, without its picture, and still shows every story once', async (title) => {
    const id = ordered.find((e) => e.title === title)!.id;
    const lead = route(collection, collection.entries[id]);
    const promoted = applyOperations(start, [
      { type: 'entry.reorder', collectionId: collection.settings.id, entryIds: [id, ...ordered.map((e) => e.id).filter((x) => x !== id)] }
    ]).state;
    // Promoted, it leads with its picture; with the picture taken away, the same card leads without one.
    expect(leadCard(lists(await home(promoted))[0], lead)).toMatch(/<img\b/);
    const s = applyOperations(promoted, [{ type: 'entry.update', collectionId: collection.settings.id, entryId: id, featuredImage: null }]).state;
    const html = await home(s);
    const [leadGroup, ...topics] = lists(html);
    expect(topics).toHaveLength(2);

    // The promoted story leads, as the page's one Heading 1, with no picture of its own.
    expect(entryLinks(leadGroup, routes)[0]).toBe(lead);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(leadCard(leadGroup, lead)).not.toMatch(/<img\b/);

    // Every story shows once, and a topic section lists only stories of its own topic.
    const shown = [leadGroup, ...topics].flatMap((l) => entryLinks(l, routes));
    expect(shown.filter((r, i) => shown.indexOf(r) !== i)).toEqual([]);
    expect(new Set(shown)).toEqual(routes);
    for (const [index, topic] of ['streets', 'rooms'].entries())
      for (const r of entryLinks(topics[index], routes)) expect(topicOf(r)).toBe(topic);
  });

  it('shows no story twice after two promotions, and a story pushed below the front page stays a topic away', async () => {
    const drawer = ordered.find((e) => e.title === 'Why every kitchen has a drawer nobody planned')!.id;
    const market = ordered.find((e) => e.title === 'Notes on a market before it opens')!.id;
    const s = promote(promote(start, 'Why every kitchen has a drawer nobody planned'), 'Notes on a market before it opens');
    const order = promoted(ordered.map((e) => e.id), market, drawer);
    expect(inOrder(s)).toEqual(order);
    // The pencil, filed under Objects, which has no section on Home, is now eighth: off the front page.
    const pencilId = ordered.find((e) => e.title === 'The pencil on the desk')!.id;
    expect(order[7]).toBe(pencilId);
    const pencil = route(collection, collection.entries[pencilId]);

    // Home, and the archives that list the pencil now: Objects' and the second page of All stories (seven to a page, in
    // Articles' order), which the first page links on to. Each archive is drawn as the website draws its address.
    const prefix = collection.settings.route!;
    const objects = `${prefix}category/objects/`;
    const all = [prefix, `${prefix}page/2/`];
    const pages = archivePages(s).filter((p) => p.collectionId === collection.settings.id);
    const index = pages.filter((p) => !p.term && !p.authorId);
    expect(index.map((p) => p.route)).toEqual(all);
    expect(index.map((p) => p.entryIds)).toEqual([order.slice(0, 7), order.slice(7)]);
    expect([index[0].next, index[1].prev]).toEqual([all[1], all[0]]);
    expect(pages.find((p) => p.route === objects)?.entryIds).toContain(pencilId);
    const homePage = s.pages[homeId(s)];
    const archives = [...all, objects].map((at, i) => ({ ...homePage, id: `pg_archive${i}`, route: at }));
    const drawn = { ...s, pages: { ...s.pages, ...Object.fromEntries(archives.map((p) => [p.id, p])) } };
    const [html, first, second, inObjects] = await renderSitePages(generateProject(s), drawn, [homePage.id, ...archives.map((p) => p.id)]);
    const main = (page: string) => /<main\b[^>]*>([\s\S]*)<\/main>/.exec(page)?.[1] ?? '';

    const shown = lists(html).flatMap((l) => entryLinks(l, routes));
    expect(shown.filter((r, i) => shown.indexOf(r) !== i)).toEqual([]);
    expect(new Set(shown)).toEqual(new Set([...routes].filter((r) => r !== pencil)));
    const bar = /<nav\b[^>]*\bclass="topics__inner[\s\S]*?<\/nav>/.exec(html)?.[0] ?? '';
    expect(bar).toContain(`href="${objects}"`);
    expect(bar).toContain(`href="${all[0]}"`);
    expect(entryLinks(main(first), routes)).not.toContain(pencil);
    // The first page's own Next link, in its list of pages, leads to the second.
    const pager = /<nav\b[^>]*\bclass="so-archive__pages\b[^"]*"[\s\S]*?<\/nav>/.exec(main(first))?.[0] ?? '';
    expect(/<a\b[^>]*\brel="next"[^>]*\bhref="([^"]*)"/.exec(pager)?.[1]).toBe(all[1]);
    for (const page of [second, inObjects]) expect(entryLinks(main(page), routes)).toContain(pencil);
  });

  it('promotes a story given the newest date, while Articles keeps date order', async () => {
    // The older Rooms story, which the old placements showed twice when it led.
    const drawer = ordered.find((e) => e.title === 'Why every kitchen has a drawer nobody planned')!;
    expect(ordered[0].id).not.toBe(drawer.id);
    const s = applyOperations(start, [
      { type: 'entry.update', collectionId: collection.settings.id, entryId: drawer.id, publishedAt: '2026-12-01' }
    ]).state;
    expect(articles(s).settings.entryOrder).toBeUndefined();
    expect(articles(s).entries[drawer.id].publishedAt).toBe('2026-12-01');
    const [leadGroup, ...topics] = lists(await home(s));
    leadCard(leadGroup, route(collection, drawer));
    expect(entryLinks(leadGroup, routes)[0]).toBe(route(collection, drawer));
    const shown = [leadGroup, ...topics].flatMap((l) => entryLinks(l, routes));
    expect(shown.filter((r, i) => shown.indexOf(r) !== i)).toEqual([]);
    expect(new Set(shown)).toEqual(routes);
  });

  it('shows a story filed under two topics once, in the section of the first', async () => {
    // The market story sits below the front page; filed under Rooms and then Streets, it moves to Rooms alone.
    const market = ordered.find((e) => e.title === 'Notes on a market before it opens')!;
    const s = applyOperations(start, [
      { type: 'entry.update', collectionId: collection.settings.id, entryId: market.id, terms: { categories: ['rooms', 'streets'] } }
    ]).state;
    expect(s.collections[collection.settings.id].entries[market.id].terms?.categories).toEqual(['rooms', 'streets']);
    const sections = lists(await home(s));
    const [leadGroup, streets, rooms] = sections;
    const at = route(collection, market);
    expect(entryLinks(leadGroup, routes)).not.toContain(at);
    expect(entryLinks(streets, routes)).not.toContain(at);
    expect(entryLinks(rooms, routes)).toContain(at);
    const shown = sections.flatMap((l) => entryLinks(l, routes));
    expect(shown.filter((r, i) => shown.indexOf(r) !== i)).toEqual([]);
    expect(new Set(shown)).toEqual(routes);
  });

  it('matches a topic whose name holds a comma of its own as the whole name', async () => {
    const page = start.pages[homeId(start)];
    const streets = Object.values(page.nodes).find((n) => n.kind === 'instance' && n.props.topic === 'Streets')!;
    const taxonomies = structuredClone(collection.settings.taxonomies)!;
    taxonomies.categories.terms.streets.label = 'Streets, Culture';
    const s = applyOperations(start, [
      { type: 'collection.update', collectionId: collection.settings.id, taxonomies },
      { type: 'instance.setProp', owner: { kind: 'page', id: page.id }, nodeId: streets.id, prop: 'topic', value: 'Streets, Culture' }
    ] as never).state;
    expect(s.collections[collection.settings.id].settings.taxonomies?.categories.terms.streets.label).toBe('Streets, Culture');
    const [, inStreets] = lists(await home(s));
    expect(inStreets).toContain('Streets');
    expect(entryLinks(inStreets, routes).map(topicOf)).toEqual(['streets', 'streets']);
  });

  it('reads a topic up to its first comma, and never takes a name that only starts like it', async () => {
    // Rooms renamed "Rooms, Culture", with its section given the full name; the Streets section set to "Roomsets", a
    // name that only starts like it. Rooms keeps its own stories; Roomsets matches none, and says so in Edit.
    const page = start.pages[homeId(start)];
    const at = (topic: string) => Object.values(page.nodes).find((n) => n.kind === 'instance' && n.props.topic === topic)!;
    const taxonomies = structuredClone(collection.settings.taxonomies)!;
    taxonomies.categories.terms.rooms.label = 'Rooms, Culture';
    const s = applyOperations(start, [
      { type: 'collection.update', collectionId: collection.settings.id, taxonomies },
      { type: 'instance.setProp', owner: { kind: 'page', id: page.id }, nodeId: at('Rooms').id, prop: 'topic', value: 'Rooms, Culture' },
      { type: 'instance.setProp', owner: { kind: 'page', id: page.id }, nodeId: at('Streets').id, prop: 'topic', value: 'Roomsets' }
    ] as never).state;
    const [, roomsets, rooms] = lists(await home(s, true));
    expect(roomsets).toContain('No story after the first 7 is filed first under “Roomsets”, so this section is left off the page.');
    expect(entryLinks(roomsets, routes)).toEqual([]);
    expect(entryLinks(rooms, routes).map(topicOf)).toEqual(['rooms', 'rooms']);
  });

  it('says in Edit, and only there, when no story is filed first under a section’s topic', async () => {
    const page = start.pages[homeId(start)];
    const rooms = Object.values(page.nodes).find((n) => n.kind === 'instance' && n.props.topic === 'Rooms')!;
    const s = applyOperations(start, [
      { type: 'instance.setProp', owner: { kind: 'page', id: page.id }, nodeId: rooms.id, prop: 'topic', value: 'Spaces' }
    ]).state;
    const hint = 'No story after the first 7 is filed first under “Spaces”';
    expect(lists(await home(s))).toHaveLength(2);
    expect(await home(s)).not.toContain(hint);
    expect(await home(s, true)).toContain(hint);
  });
});

describe('Mara Linden’s Home after the books change order', () => {
  it('leaves the featured novel out of Also by, whichever book comes first', async () => {
    const start = createStarterState('author', 'Mara Linden', false, 'octavo');
    const books = Object.values(start.collections).find((c) => c.settings.route === '/books/')!;
    const ids = Object.keys(books.entries);
    expect(ids).toHaveLength(3);
    const ledger = 'en_octavoledger';
    expect(ids).toContain(ledger);
    const routes = new Set(ids.map((id) => route(books, books.entries[id])));
    for (const first of ids) {
      const order = [first, ...ids.filter((x) => x !== first)];
      const s = applyOperations(start, [{ type: 'entry.reorder', collectionId: books.settings.id, entryIds: order }]).state;
      expect(s.collections[books.settings.id].settings.entryOrder).toEqual(order);
      const also = lists(await home(s)).find((l) => l.includes('Also by Mara Linden'))!;
      expect(entryLinks(also, routes)).toEqual(order.filter((id) => id !== ledger).map((id) => route(books, books.entries[id])));
    }
  });
});

describe('the Home: publication page layout', () => {
  const front = (s: ProjectState) =>
    // The layout's lists read the blog, which on this site is Articles (the first collection by ID).
    applyOperations(s, [{ type: 'page.create', pageId: 'pg_frontlayout', title: 'Front', route: '/front/', layoutId: 'home-publication' }]).state;

  it('continues after the lead group with the stories it leaves out', async () => {
    const s = front(site('niche-publication'));
    const collection = articles(s);
    const ordered = byDate(collection);
    const routes = new Set(ordered.map((e) => route(collection, e)));
    const [leadGroup, more] = lists(await render(s, 'pg_frontlayout'));
    expect(entryLinks(leadGroup, routes)).toEqual(ordered.slice(0, 6).map((e) => route(collection, e)));
    expect(more).toContain('More to read');
    expect(entryLinks(more, routes)).toEqual(ordered.slice(6, 12).map((e) => route(collection, e)));
  });

  it('leaves More to read off the page while the lead group shows every story', async () => {
    const start = site('niche-publication');
    const collection = articles(start);
    const later = byDate(collection).slice(6);
    const s = front(applyOperations(start, later.map((e) => ({ type: 'entry.update' as const, collectionId: collection.settings.id, entryId: e.id, draft: true }))).state);
    const html = await render(s, 'pg_frontlayout');
    expect(lists(html)).toHaveLength(1);
    expect(html).not.toContain('More to read');
  });
});

describe('the Markdown copy of a front page', () => {
  // As a published Octavo is installed from the catalogue: signed and first-party, so its sections are read through
  // their outlines. A topic section's stories, and a list's past a skip, are chosen in its code, which the outline
  // can't follow: the copy leaves those lists out (keeping their headings and links) rather than repeat the feed.
  beforeAll(() => registerPacks([asPublished(octavo)]));
  afterAll(() => registerPacks([octavo]));

  /** A page's Markdown copy, as the site writes it beside the page (at its route), with the address it is at. */
  const markdown = (s: ProjectState, pageId: string) => {
    const at = s.pages[pageId].route;
    return { at, md: documentMarkdown(publishedState(s), { kind: 'page', pageId }, at) };
  };
  /** The routes a Markdown copy at `at` links to that are in `routes`, each once per link, however the link is written. */
  const linked = (md: string, at: string, routes: ReadonlySet<string>) => {
    const from = new URL(at, 'https://site.test');
    // A link, not a picture: its label is read whole, so a "!" in it or before it is told apart.
    return [...md.matchAll(/(!?)\[(?:[^\]\\]|\\.)*\]\((?:<([^>\n]+)>|([^\s)]+))\)/g)].flatMap(([, picture, angled, bare]) => {
      if (picture) return [];
      const to = URL.parse(angled ?? bare, from);
      return to && to.origin === from.origin && routes.has(to.pathname) ? [to.pathname] : [];
    });
  };
  /** What a copy says under its one section heading `heading` (a Heading 2 placement, written `###`), to the next of its rank. */
  const under = (md: string, heading: string) => {
    const headings = [...md.matchAll(/^(#{1,6})[ \t]+(.+)$/gm)];
    const found = headings.filter((m) => m[1] === '###' && m[2] === heading);
    expect(found, heading).toHaveLength(1);
    const end = headings.find((m) => m.index > found[0].index && m[1].length <= 3);
    return md.slice(found[0].index + found[0][0].length, end?.index);
  };
  const routesOf = (c: Collection) => new Set(Object.values(c.entries).map((e) => route(c, e)));

  it('reads the release as one installed from the catalogue', () => {
    expect(listThemes().find((p) => p.id === 'octavo')).toMatchObject({ source: 'user', signed: true, firstParty: true });
  });

  it('lists the lead group’s stories once, and no story again under Streets or Rooms, whichever story leads', () => {
    const start = site('niche-publication', true);
    const collection = articles(start);
    const routes = routesOf(collection);
    const initial = byDate(collection).map((e) => e.id);
    const idOf = (title: string) => initial.find((id) => collection.entries[id].title === title)!;
    const cases: Array<[ProjectState, string[]]> = [
      [start, initial],
      ...TITLES.map((t): [ProjectState, string[]] => [promote(start, t), promoted(initial, idOf(t))]),
      [
        promote(promote(start, 'Why every kitchen has a drawer nobody planned'), 'Notes on a market before it opens'),
        promoted(initial, idOf('Notes on a market before it opens'), idOf('Why every kitchen has a drawer nobody planned'))
      ]
    ];
    for (const [s, order] of cases) {
      const { md, at } = markdown(s, homeId(s));
      expect(linked(md, at, routes)).toEqual(order.slice(0, 7).map((id) => route(collection, collection.entries[id])));
      for (const topic of ['Streets', 'Rooms']) {
        const section = under(md, topic);
        expect(linked(section, at, routes)).toEqual([]);
        // Its link on to the topic's archive stays.
        const archive = `${collection.settings.route}category/${topic.toLowerCase()}/`;
        expect(section).toContain(`[More in ${topic}](`);
        expect(linked(section, at, new Set([archive]))).toEqual([archive]);
      }
    }
  });

  it('lists none of a topic section’s stories even when it skips none', () => {
    // A topic alone, with no skip: the outline would otherwise list the whole feed under Streets.
    const start = site('niche-publication');
    const pageId = homeId(start);
    const streets = Object.values(start.pages[pageId].nodes).find((n) => n.kind === 'instance' && n.props.topic === 'Streets')!;
    const s = applyOperations(start, [
      { type: 'instance.setProp', owner: { kind: 'page', id: pageId }, nodeId: streets.id, prop: 'skip', value: 0 }
    ]).state;
    const collection = articles(s);
    const { md, at } = markdown(s, pageId);
    expect(linked(under(md, 'Streets'), at, routesOf(collection))).toEqual([]);
    expect(linked(md, at, routesOf(collection))).toEqual(byDate(collection).slice(0, 7).map((e) => route(collection, e)));
  });

  it('lists no story twice on the Home: publication layout', () => {
    const s = applyOperations(site('niche-publication'), [
      { type: 'page.create', pageId: 'pg_frontlayout', title: 'Front', route: '/front/', layoutId: 'home-publication' }
    ]).state;
    const collection = articles(s);
    const { md, at } = markdown(s, 'pg_frontlayout');
    expect(at).toBe('/front/');
    expect(linked(md, at, routesOf(collection))).toEqual(byDate(collection).slice(0, 6).map((e) => route(collection, e)));
    expect(linked(under(md, 'More to read'), at, routesOf(collection))).toEqual([]);
  });
});
