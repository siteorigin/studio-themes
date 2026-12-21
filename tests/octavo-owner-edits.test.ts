/**
 * Octavo's front pages when an owner changes what leads them (#288). Field Notes Quarterly's Home is a lead group (a
 * lead story, two supporting stories and a rail) over the first seven of Articles, then a Streets and a Rooms section
 * of the stories no list above them shows (`skipShown`, siteorigin/studio#5748). An owner promotes another lead by
 * moving it to first in Articles (`entry.reorder`, sent by Content and by the assistant) or, while Articles keeps date
 * order, by giving it the newest date, and may take its picture away. Home is a bounded front page (BRIEF.md). After
 * any one promotion the page's story lists show each of the kit's stories once. After two, they show none twice, and
 * the story pushed below the lead group, of a topic with no section on Home (Objects), is listed on its topic's archive
 * and the second page of All stories. The Markdown copies list what the pages list. Each site is made as the app makes
 * it, edited through the operations the editor sends and published.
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
import { renderCases } from '../scripts/capture-project';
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

/** A page as HTML, as published. */
async function render(s: ProjectState, pageId: string): Promise<string> {
  const [html] = await renderSitePages(generateProject(s), s, [pageId]);
  return html;
}
const home = (s: ProjectState) => render(s, homeId(s));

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

/** Articles in its own order, else newest first. */
const inOrder = (s: ProjectState) => {
  const c = articles(s);
  return c.settings.entryOrder ?? byDate(c).map((e) => e.id);
};

/** `ids` with `first` before the rest, each once: Articles' order once those are promoted, the last promoted first. */
const promoted = (ids: readonly string[], ...first: string[]) => [...first, ...ids.filter((id) => !first.includes(id))];

/** `s` with the article titled `title` put first in Articles, as Content's Move to first and the assistant do. */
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

  it('shows a story filed under two topics once, in the first of their sections', async () => {
    // The market story sits below the front page; filed under Rooms as well as Streets, it stays in Streets alone.
    const market = ordered.find((e) => e.title === 'Notes on a market before it opens')!;
    const s = applyOperations(start, [
      { type: 'entry.update', collectionId: collection.settings.id, entryId: market.id, terms: { categories: ['rooms', 'streets'] } }
    ]).state;
    expect(s.collections[collection.settings.id].entries[market.id].terms?.categories).toEqual(['rooms', 'streets']);
    const sections = lists(await home(s));
    const [leadGroup, streets, rooms] = sections;
    const at = route(collection, market);
    expect(entryLinks(leadGroup, routes)).not.toContain(at);
    expect(entryLinks(streets, routes)).toContain(at);
    expect(entryLinks(rooms, routes)).not.toContain(at);
    const shown = sections.flatMap((l) => entryLinks(l, routes));
    expect(shown.filter((r, i) => shown.indexOf(r) !== i)).toEqual([]);
    expect(new Set(shown)).toEqual(routes);
  });

  it('keeps a topic’s stories in its section, and its link to their archive, when the topic is renamed', async () => {
    // A rename as the app makes it gives the topic a new ID and address too; the section follows both.
    const s = applyOperations(start, [
      { type: 'collection.renameTerm', collectionId: collection.settings.id, taxonomyId: 'categories', termId: 'rooms', label: 'Interiors' }
    ]).state;
    const terms = s.collections[collection.settings.id].settings.taxonomies!.categories.terms;
    expect(terms.rooms).toBeUndefined();
    const [id] = Object.entries(terms).find(([, t]) => t.label === 'Interiors')!;
    const [, , rooms] = lists(await home(s));
    expect(entryLinks(rooms, routes).map(topicOf)).toEqual(['rooms', 'rooms']);
    expect(rooms).toContain(`href="${collection.settings.route}category/${id}/"`);
  });

  it.each([
    ['takes fewer stories', 4, 3, (nodeId: string) => ({ type: 'instance.setProp', nodeId, prop: 'count', value: 4 })],
    ['is hidden at every size', 0, 3, (nodeId: string) => ({ type: 'node.setStyle', nodeId, scope: 'base', property: 'hidden', value: true })],
    ['is deleted', 0, 2, (nodeId: string) => ({ type: 'node.remove', nodeId })]
  ])('fills the topic sections with what the lead group leaves when it %s', async (_name, taken, count, edit) => {
    const page = start.pages[homeId(start)];
    const lead = Object.values(page.nodes).find((n) => n.kind === 'instance' && n.props.headingLevel === 'h1' && n.props.count === 7)!;
    const s = applyOperations(start, [{ owner: { kind: 'page', id: page.id }, ...edit(lead.id) }] as never).state;
    // A lead group hidden at every size is still in the page, before the sections, and the topics start over as if it were not.
    const sections = lists(await home(s));
    expect(sections).toHaveLength(count);
    const [streets, rooms] = sections.slice(-2);
    const rest = ordered.slice(taken).map((e) => route(collection, e));
    // Still there, cut to four or hidden with its seven, unless it was deleted.
    if (count === 3) expect(entryLinks(sections[0], routes)).toEqual(ordered.slice(0, taken || 7).map((e) => route(collection, e)));
    expect(entryLinks(streets, routes)).toEqual(rest.filter((r) => topicOf(r) === 'streets').slice(0, 3));
    expect(entryLinks(rooms, routes)).toEqual(rest.filter((r) => topicOf(r) === 'rooms').slice(0, 3));
  });

  it('keeps a topic’s stories on Home however many newer stories the other topics have', async () => {
    // Forty newer Objects stories put every Streets and Rooms story past the first forty of Articles.
    const newer = Array.from({ length: 40 }, (_, i) => ({
      type: 'entry.create' as const,
      collectionId: collection.settings.id,
      entryId: `en_newer${i}`,
      title: `Object ${i}`,
      slug: `object-${i}`,
      publishedAt: new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10),
      draft: false,
      terms: { categories: ['objects'] }
    }));
    const s = applyOperations(start, newer as never).state;
    const [leadGroup, streets, rooms] = lists(await home(s));
    expect(entryLinks(leadGroup, new Set(newer.map((e) => `${collection.settings.route}${e.slug}/`)))).toHaveLength(7);
    for (const [section, topic] of [[streets, 'streets'], [rooms, 'rooms']]) {
      const ofTopic = ordered.map((e) => route(collection, e)).filter((r) => topicOf(r) === topic);
      expect(entryLinks(section, routes)).toEqual(ofTopic.slice(0, 3));
    }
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

describe('an article’s related stories', () => {
  it('are three others, without the next and previous stories the page links to', async () => {
    const s = site('niche-publication');
    const collection = articles(s);
    const ordered = byDate(collection);
    const routes = new Set(ordered.map((e) => route(collection, e)));
    // The newest (nothing newer to link to), the one after it, one in the middle, and the oldest.
    const at = [0, 1, 5, ordered.length - 1];
    const rendered = await renderCases({
      state: s,
      cases: at.map((i) => ({ name: `story-${i}`, pageId: homeId(s), entry: { collectionId: collection.settings.id, entryId: ordered[i].id } }))
    });
    try {
      at.forEach((i, n) => {
        const related = lists(rendered.html(n)).at(-1)!;
        expect(related).toContain('More stories');
        const others = ordered.filter((_, j) => Math.abs(j - i) > 1).map((e) => route(collection, e));
        expect(entryLinks(related, routes)).toEqual(others.slice(0, 3));
      });
    } finally {
      rendered.dispose();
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
  // their outlines, over the entries Studio chose for each list on the page.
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

  it('lists each story once, under the section that shows it, whichever story leads', () => {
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
      const listed = linked(md, at, routes);
      expect(listed.slice(0, 7)).toEqual(order.slice(0, 7).map((id) => route(collection, collection.entries[id])));
      expect(listed.filter((r, i) => listed.indexOf(r) !== i)).toEqual([]);
      for (const topic of ['Streets', 'Rooms']) {
        const section = under(md, topic);
        const rest = order.slice(7).filter((id) => collection.entries[id].terms?.categories?.includes(topic.toLowerCase()));
        expect(linked(section, at, routes)).toEqual(rest.slice(0, 3).map((id) => route(collection, collection.entries[id])));
        // Then its link on to the topic's archive.
        const archive = `${collection.settings.route}category/${topic.toLowerCase()}/`;
        expect(section).toContain(`[More in ${topic}](`);
        expect(linked(section, at, new Set([archive]))).toEqual([archive]);
      }
    }
  });

  it('leaves out a topic’s section with nothing left to show, as the page does', async () => {
    const start = site('niche-publication', true);
    const collection = articles(start);
    const rooms = byDate(collection).filter((e) => e.terms?.categories?.includes('rooms'));
    const s = applyOperations(
      start,
      rooms.map((e) => ({ type: 'entry.update' as const, collectionId: collection.settings.id, entryId: e.id, terms: { categories: ['objects'] } }))
    ).state;
    expect(lists(await home(s))).toHaveLength(2);
    const { md, at } = markdown(s, homeId(s));
    expect(md).toMatch(/^### Streets$/m);
    expect(md).not.toMatch(/^#+ Rooms$/m);
    expect(md).not.toContain('[More in Rooms](');
    expect(linked(under(md, 'Streets'), at, routesOf(collection))).not.toEqual([]);
  });

  it('lists the Home: publication layout’s stories once, the rest under More to read', () => {
    const s = applyOperations(site('niche-publication'), [
      { type: 'page.create', pageId: 'pg_frontlayout', title: 'Front', route: '/front/', layoutId: 'home-publication' }
    ]).state;
    const collection = articles(s);
    const { md, at } = markdown(s, 'pg_frontlayout');
    const all = byDate(collection).map((e) => route(collection, e));
    expect(at).toBe('/front/');
    expect(linked(md, at, routesOf(collection))).toEqual(all.slice(0, 12));
    expect(linked(under(md, 'More to read'), at, routesOf(collection))).toEqual(all.slice(6, 12));
  });

  it.each([
    ['author', '/books/', 'Also by Mara Linden', 2, 'The Salt Ledger'],
    ['small-press', '/books/', 'More by Mara Linden', 2, 'The Salt Ledger'],
    ['newsletter-creator', '/editions/', 'More Fridays', 3, 'Which key opens the blue door?']
  ])('lists on %s what the page lists beside the entry it features', async (kit, at, heading, most, featured) => {
    // One more entry than the kit has, so the list has more to choose from than it shows.
    const start = createStarterState(kit, 'A site', false, 'octavo');
    const collection = Object.values(start.collections).find((c) => c.settings.route === at)!;
    const s = applyOperations(start, [
      { type: 'entry.create', collectionId: collection.settings.id, entryId: 'en_onemore', title: 'One more', slug: 'one-more', publishedAt: '2020-01-01', draft: false }
    ] as never).state;
    const routes = routesOf(s.collections[collection.settings.id]);
    const pageId = s.site.pageOrder.find((id) =>
      Object.values(s.pages[id].nodes).some((n) => n.kind === 'instance' && n.props.heading === heading)
    )!;
    const shown = entryLinks(lists(await render(s, pageId)).find((l) => l.includes(heading))!, routes);
    // The first `most` of the collection, in its order, without the entry the page features.
    const now = s.collections[collection.settings.id];
    const order = now.settings.entryOrder ?? byDate(now).map((e) => e.id);
    expect(order.map((id) => now.entries[id].title)).toContain(featured);
    expect(shown).toEqual(order.filter((id) => now.entries[id].title !== featured).slice(0, most).map((id) => route(now, now.entries[id])));
    expect(shown).toHaveLength(most);
    const copy = markdown(s, pageId);
    expect(linked(under(copy.md, heading), copy.at, routes)).toEqual(shown);
  });
});
