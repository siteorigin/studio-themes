/**
 * One edit an owner would make in each of Waypost's six kits (#299), and where it has to show: a room's size, a
 * cottage that sleeps one fewer, a route moved and another taken out, a plan's own file, a home's area and drawing,
 * and a price taken away. Each is made through Studio's operations and the project is reloaded from its saved JSON,
 * then the pages that quote the changed fact are drawn, with the rest of each page held to what it said before.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { listThemes, registerPacks } from '@catalogue/index';
import { documentMarkdown } from '@generator/llms';
import { applyOperations } from '@pipeline/apply';
import { validateState } from '@pipeline/validate';
import type { EditOperation } from '@shared/ops';
import type { InstanceNode, ProjectState } from '@shared/types';
import { THEMES } from '@themes/index';
import { packOf } from '../shared/release';
import { componentProject, renderCases, starterProject, type Case } from '../scripts/capture-project';

const root = process.cwd();
const previous = listThemes();
const waypost = packOf(THEMES.find((t) => t.id === 'waypost')!, root).pack;
beforeAll(() => registerPacks([waypost]));
afterAll(() => registerPacks(previous));

type Row = Record<string, unknown> & { id: string };
type Picture = { assetId: string; alt?: string };

/** The project after `ops`, as Studio saves it and opens it again. A refused operation throws. */
function edit(state: ProjectState, ops: EditOperation[]): ProjectState {
  const next = JSON.parse(JSON.stringify(applyOperations(state, ops).state)) as ProjectState;
  expect(validateState(next).filter((d) => d.severity === 'error').map((d) => `${d.code} ${d.message}`)).toEqual([]);
  return next;
}

const kit = (id: string) => starterProject('waypost', id).state;
const collection = (s: ProjectState, name: string) => Object.values(s.collections).find((c) => c.settings.name === name)!;
const entry = (s: ProjectState, name: string, title: string) => Object.values(collection(s, name).entries).find((e) => e.title === title)!;
const update = (s: ProjectState, name: string, title: string, values: Record<string, unknown>): EditOperation =>
  ({ type: 'entry.update', collectionId: collection(s, name).settings.id, entryId: entry(s, name, title).id, values });
const page = (s: ProjectState, route: string): Case => {
  const found = Object.values(s.pages).find((p) => p.route === route)!;
  return { name: route, pageId: found.id };
};
const entryPage = (s: ProjectState, name: string, title: string): Case =>
  ({ name: title, pageId: s.site.homePageId, entry: { collectionId: collection(s, name).settings.id, entryId: entry(s, name, title).id } });
const placed = (s: ProjectState, route: string, componentId: string) => {
  const { pageId } = page(s, route);
  const [nodeId, node] = Object.entries(s.pages[pageId].nodes).find(([, n]) => (n as InstanceNode).definitionId?.endsWith(componentId))!;
  return { owner: { kind: 'page' as const, id: pageId }, nodeId, props: (node as unknown as { props: Record<string, Row[]> }).props };
};
const urlOf = (s: ProjectState, image: unknown) => `/${s.assets.assets[(image as Picture).assetId].file.replace(/^static\//, '')}`;

const decode = (t: string) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&amp;/g, '&');
/** What a page shows, without its stylesheets and scripts. */
const body = (html: string) => html.replace(/<style\b[\s\S]*?<\/style>/g, '').replace(/<script\b[\s\S]*?<\/script>/g, '');
/** The words of `html`, tags and Svelte's markers aside. */
const words = (html: string) => decode(body(html).replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
/** `html` from each element with the class `cls` to the next one. */
const pieces = (html: string, cls: string) => body(html).split(new RegExp(`(?=<[a-z]+\\b[^>]*\\sclass="(?:[^"]*\\s)?${cls}(?:\\s[^"]*)?")`)).slice(1);
/** The one piece that says `text`. */
const saying = (parts: string[], text: string) => {
  const found = parts.filter((p) => words(p).includes(text));
  expect(found, text).toHaveLength(1);
  return found[0];
};
const links = (html: string, cls: string) =>
  [...body(html).matchAll(/<a\b[^>]*>/g)].map(([t]) => t).filter((t) => new RegExp(`\\sclass="[^"]*\\b${cls}\\b`).test(t))
    .map((t) => ({ href: /\shref="([^"]*)"/.exec(t)?.[1], file: /\sdownload="([^"]*)"/.exec(t)?.[1] }));

async function drawn(state: ProjectState, cases: Case[]): Promise<string[]> {
  const rendered = await renderCases({ state, cases });
  try {
    return cases.map((_, i) => rendered.html(i));
  } finally {
    rendered.dispose();
  }
}

describe('Alder House: a room measured again', () => {
  it('gives the new size on the Rooms list and the room’s own page, and leaves the other rooms as they were', async () => {
    const s = kit('alder-house');
    const facts = (entry(s, 'Rooms', 'Valley Room').values as { facts: Row[] }).facts;
    const after = edit(s, [update(s, 'Rooms', 'Valley Room', { fact3: '30 m²', facts: facts.map((f) => (f.label === 'Size' ? { ...f, value: '30 m²' } : f)) })]);
    const cases = [page(s, '/rooms/'), entryPage(s, 'Rooms', 'Valley Room')];
    const [[list, room], [listAfter, roomAfter]] = await Promise.all([drawn(s, cases), drawn(after, cases)]);
    const [cards, cardsAfter] = [pieces(list, 'listing__item'), pieces(listAfter, 'listing__item')];
    expect(cards.length).toBeGreaterThan(1);
    expect(cardsAfter.map(words)).toEqual(cards.map((c) => (words(c).includes('Valley Room') ? words(c).replace('28 m²', '30 m²') : words(c))));
    expect(words(saying(cardsAfter, 'Valley Room'))).toContain('30 m²');
    expect(words(room)).toMatch(/Size 28 m²/);
    expect(words(roomAfter)).toMatch(/Size 30 m²/);
    expect(words(roomAfter)).not.toContain('28 m²');
  });
});

describe('Seaward Cottage: one guest fewer', () => {
  it('takes four on its page, on Home and as the most the enquiry form accepts', async () => {
    const s = kit('seaward-cottage');
    const facts = (entry(s, 'The cottage', 'Seaward Cottage').values as { facts: Row[] }).facts;
    const form = placed(s, '/book/', 'contact.form');
    const guests = form.props.fields.find((f) => f.name === 'guests')!;
    const cutaway = placed(s, '/', 'stay.cutaway');
    const after = edit(s, [
      update(s, 'The cottage', 'Seaward Cottage', { fact1: '4', facts: facts.map((f) => (f.label === 'Sleeps' ? { ...f, value: '4 guests' } : f)) }),
      { type: 'instance.setProp', owner: cutaway.owner, nodeId: cutaway.nodeId, prop: 'heading', value: 'Sleeps four, and two dogs' },
      { type: 'instance.setProp', owner: form.owner, nodeId: form.nodeId, prop: 'fields', itemId: guests.id, field: 'maxNumber', value: '4' },
      { type: 'instance.setProp', owner: form.owner, nodeId: form.nodeId, prop: 'fields', itemId: guests.id, field: 'hint', value: 'Up to 4' }
    ]);
    const cases = [entryPage(s, 'The cottage', 'Seaward Cottage'), page(s, '/'), page(s, '/book/')];
    const [[, , was], [cottage, home, book]] = await Promise.all([drawn(s, cases), drawn(after, cases)]);
    expect(words(cottage)).toContain('4 guests');
    expect(words(cottage)).not.toContain('5 guests');
    expect(words(home)).toContain('Sleeps four, and two dogs');
    const range = (html: string) => {
      const field = /<input\b[^>]*\sname="guests"[^>]*>/.exec(body(html))![0];
      return [/\smin="([^"]*)"/.exec(field)?.[1], /\smax="([^"]*)"/.exec(field)?.[1]];
    };
    expect(range(was)).toEqual(['1', '5']);
    expect(range(book)).toEqual(['1', '4']);
    expect(words(book)).toContain('Up to 4');
  });
});

describe('Open Trail: routes moved and taken out', () => {
  /** Each route on Home's map list: the number beside it, its name and the page it opens. */
  const routes = (html: string) =>
    pieces(html, 'hero__route').map((r) => ({ number: words(/<span class="[^"]*hero__number[^>]*>[\s\S]*?<\/span>/.exec(r)?.[0] ?? ''), name: words(/<p id="route-[\s\S]*?<\/p>/.exec(r)![0]), opens: links(r, 'hero__route-name')[0]?.href }));

  it('keeps the map’s own number and page with each route', async () => {
    const s = kit('open-trail');
    const { owner, nodeId, props } = placed(s, '/', 'hero.panorama');
    const [headland, estuary, ridge] = props.routes;
    expect([headland.label, estuary.label, ridge.label]).toEqual(['Headland Walk', 'Estuary Paddle', 'Ridge Day']);
    const after = edit(s, [
      { type: 'instance.listMove', owner, nodeId, prop: 'routes', itemId: headland.id, index: 1 },
      { type: 'instance.listRemove', owner, nodeId, prop: 'routes', itemId: ridge.id }
    ]);
    const numbered = (values: string[]) => edit(s, props.routes.map((route, i) => ({ type: 'instance.setProp', owner, nodeId, prop: 'routes', itemId: route.id, field: 'mapNumber', value: values[i] })));
    const cases = [page(s, '/')];
    const [[before], [moved], [own], [none]] = await Promise.all([drawn(s, cases), drawn(after, cases), drawn(numbered(['03', 'B', '', '10a', '1']), cases), drawn(numbered(['', '', '', '', '']), cases)]);
    const was = routes(before);
    expect(was.map((r) => r.number)).toEqual(['1', '2', '3', '4', '5']);
    expect(new Set(was.map((r) => r.opens)).size).toBe(5);
    expect(routes(moved)).toEqual([was[1], was[0], was[3], was[4]]);
    // Written as the map writes them. A route the map gives no number shows none, so it can't repeat another's.
    expect(routes(own).map((r) => r.number)).toEqual(['03', 'B', '', '10a', '1']);
    expect(routes(none)).toEqual(was);
  });

  it('keeps the route map’s number with each stop of the day when one is taken out', async () => {
    const s = kit('open-trail');
    const { itinerary } = entry(s, 'Tours', 'Headland Walk').values as { itinerary: Row[] };
    const without = edit(s, [update(s, 'Tours', 'Headland Walk', { itinerary: itinerary.filter((step) => step.title !== 'The climb') })]);
    const added = edit(s, [update(s, 'Tours', 'Headland Walk', { itinerary: [...itinerary.map(({ mapNumber: _, ...step }) => step), { id: 'last', time: '', title: 'Home again', place: '', text: '' }] })]);
    const stops = (html: string) => pieces(html, 'route__call').map((c) => [words(/<span class="[^"]*route__number[^>]*>[\s\S]*?<\/span>/.exec(c)![0]), words(/<h\d\b[^>]*route__title[\s\S]*?<\/h\d>/.exec(c)![0])]);
    const extra = edit(s, [update(s, 'Tours', 'Headland Walk', { itinerary: [itinerary[1], { id: 'new', time: '', title: 'A stop off the map', place: '', text: '' }, ...itinerary.slice(2)] })]);
    const at = [entryPage(s, 'Tours', 'Headland Walk')];
    const [[a], [b], [c], [d]] = await Promise.all([drawn(s, at), drawn(without, at), drawn(added, at), drawn(extra, at)]);
    expect(stops(a)).toEqual([['1', 'Meet the guide'], ['2', 'The climb'], ['3', 'Lunch'], ['4', 'The way back']]);
    expect(stops(b)).toEqual([['1', 'Meet the guide'], ['3', 'Lunch'], ['4', 'The way back']]);
    expect(stops(d)).toEqual([['2', 'The climb'], ['', 'A stop off the map'], ['3', 'Lunch'], ['4', 'The way back']]);
    // Steps with no number of their own are counted in order, as they always were.
    expect(stops(c).map(([number]) => number)).toEqual(['1', '2', '3', '4', '5']);
  });
});

describe('Harbour & Hill: a plan with a file of its own', () => {
  it('offers the file beside its plan once the floors are reordered, and each other plan’s picture still', async () => {
    const s = kit('harbour-hill');
    const plans = (entry(s, 'Properties', 'Hillside Villa').values as { plans: Row[] }).plans;
    const [ground, first] = plans;
    const pdf = 'https://example.com/plans/hillside-villa-first-floor.pdf';
    const after = edit(s, [update(s, 'Properties', 'Hillside Villa', { plans: [{ ...first, download: { type: 'url', target: pdf }, downloadLabel: 'Download the first floor (PDF)' }, ground] })]);
    const at = [entryPage(s, 'Properties', 'Hillside Villa')];
    const [[before], [html]] = await Promise.all([drawn(s, at), drawn(after, at)]);
    const saved = { href: urlOf(s, ground.image), file: 'hillside-villa-ground-floor.webp' };
    expect(links(before, 'floorplan__download')).toEqual([saved, { href: urlOf(s, first.image), file: 'hillside-villa-first-floor.webp' }]);
    const panels = pieces(html, 'floorplan__panel');
    expect(panels.map((p) => links(p, 'floorplan__download'))).toEqual([[{ href: pdf, file: undefined }], [saved]]);
    expect(words(panels[0])).toContain('Download the first floor (PDF)');
    expect(words(panels[1])).not.toContain('(PDF)');
    // Each drawing opens as itself, under its own plan's name.
    const opens = (p: string) => /<a\b[^>]*\sclass="[^"]*so-action--image[^>]*>/.exec(p)![0];
    expect(panels.map((p) => /\shref="([^"]*)"/.exec(opens(p))![1])).toEqual([urlOf(s, first.image), urlOf(s, ground.image)]);
    expect(panels.map((p) => decode(/\sdata-alt="([^"]*)"/.exec(opens(p))![1]))).toEqual([first, ground].map((plan) => expect.stringContaining(String(plan.caption))));
  });
});

describe('Stonewater: a home drawn and measured again', () => {
  /** Each home on Home's sheet: its tab's words, the drawing it opens and under what name, its line and its page. */
  const sheet = (html: string) => {
    const tabs = pieces(html, 'plans__name').map((t) => words(/[\s\S]*?<\/(?:a|button)>/.exec(t)![0]));
    return pieces(html, 'plans__home').map((p, i) => {
      const opens = /<a\b[^>]*\sclass="[^"]*so-action--image[^>]*>/.exec(p)![0];
      return { tab: tabs[i], opens: /\shref="([^"]*)"/.exec(opens)![1], named: decode(/\sdata-alt="([^"]*)"/.exec(opens)![1]), line: words(/<p\b[^>]*plans__words[\s\S]*?<\/p>/.exec(p)![0]), page: links(p, 'plans__link')[0].href, link: words(/<a\b[^>]*plans__link[\s\S]*?<\/a>/.exec(p)![0]) };
    });
  };

  it('shows the new area on Home, on Homes and on the home’s page, the new drawing on Home, and every other home as it was', async () => {
    const s = kit('stonewater');
    const quay = entry(s, 'Homes', 'Quay Two').values as Record<string, unknown> & { plans: Row[] };
    const drawing = (entry(s, 'Homes', 'Quay One').values as { comparePlan: Picture }).comparePlan;
    const after = edit(s, [update(s, 'Homes', 'Quay Two', { fact2: '80 m²', comparePlan: drawing, compareWidth: 11, plans: quay.plans.map((p) => ({ ...p, area: '80 m²' })) })]);
    const cases = [page(s, '/'), page(s, '/homes/'), entryPage(s, 'Homes', 'Quay Two')];
    const [[home, homes], [homeAfter, homesAfter, unit]] = await Promise.all([drawn(s, cases), drawn(after, cases)]);
    const was = sheet(home);
    expect(was).toEqual([
      { tab: 'Quay One 54 m²', opens: urlOf(s, drawing), named: 'Quay One, 54 m²', line: 'One bedroom and a balcony.', page: '/homes/quay-one/', link: 'See this home (Quay One)' },
      { tab: 'Quay Two 76 m²', opens: urlOf(s, quay.comparePlan), named: 'Quay Two, 76 m²', line: 'Two bedrooms and a balcony.', page: '/homes/quay-two/', link: 'See this home (Quay Two)' },
      expect.objectContaining({ tab: 'Terrace Three 104 m²', page: '/homes/terrace-three/' }),
      expect.objectContaining({ tab: 'Roof Four 117 m²', page: '/homes/roof-four/' })
    ]);
    expect(sheet(homeAfter)).toEqual([was[0], { ...was[1], tab: 'Quay Two 80 m²', opens: urlOf(s, drawing), named: 'Quay Two, 80 m²' }, was[2], was[3]]);
    const [cards, cardsAfter] = [pieces(homes, 'listing__item').map(words), pieces(homesAfter, 'listing__item').map(words)];
    expect(cardsAfter).toEqual(cards.map((c) => (c.includes('Quay Two') ? c.replace('76 m²', '80 m²') : c)));
    // Its drawing stands at its new width beside the others, all still at one scale.
    const scale = (html: string) => [...body(html).matchAll(/--plans-width:\s*([\d.]+)%/g)].map((m) => Number(m[1]));
    const metres = ['Quay One', 'Quay Two', 'Terrace Three', 'Roof Four'].map((t) => Number(entry(s, 'Homes', t).values!.compareWidth));
    const toScale = (widths: number[]) => widths.map((w) => expect.closeTo((w / Math.max(...widths)) * Math.max(...scale(home)), 1));
    expect(scale(home)).toEqual(toScale(metres));
    expect(scale(homeAfter)).toEqual(toScale(metres.with(1, 11)));
    expect(words(unit)).toContain('Two-bedroom apartment · 80 m²');
    expect(words(saying(pieces(unit, 'unit__paper'), 'Quay Two, one floor'))).toContain('80 m²');
    expect(words(unit)).not.toContain('76 m²');
  });

  it('leaves a home with no drawing yet out of Home’s sheet, and none of the drawn homes for it', async () => {
    const s = kit('stonewater');
    const after = edit(s, [1, 2, 3].map((n) => ({
      type: 'entry.create', collectionId: collection(s, 'Homes').settings.id, title: `Garden ${n}`, draft: false, publishedAt: '2030-01-01', values: { fact2: '60 m²' }
    })));
    const [[before], [home]] = await Promise.all([drawn(s, [page(s, '/')]), drawn(after, [page(s, '/')])]);
    expect(words(home)).toContain('Garden 3');
    expect(sheet(home)).toEqual(sheet(before));
  });

  it('drops a home from Home’s sheet with its record, and the plans left keep their own homes', async () => {
    const s = kit('stonewater');
    const after = edit(s, [{ type: 'entry.remove', collectionId: collection(s, 'Homes').settings.id, entryId: entry(s, 'Homes', 'Quay One').id }]);
    const [[before], [home]] = await Promise.all([drawn(s, [page(s, '/')]), drawn(after, [page(s, '/')])]);
    expect(sheet(home)).toEqual(sheet(before).slice(1));
    const panels = pieces(home, 'plans__home');
    expect(panels.map((p) => links(p, 'plans__link')[0].href)).toEqual(['/homes/quay-two/', '/homes/terrace-three/', '/homes/roof-four/']);
    expect(panels.map((p) => links(p, 'so-action--image')[0].href)).toEqual(['Quay Two', 'Terrace Three', 'Roof Four'].map((t) => urlOf(s, (entry(s, 'Homes', t).values as { comparePlan: Picture }).comparePlan)));
  });
});

describe('Tern Quay: a price taken away', () => {
  it('takes what the price was for with it, on the page and in its Markdown copy, and keeps the other price', async () => {
    const s = kit('tern-quay');
    const { owner, nodeId, props } = placed(s, '/stay/', 'pricing.menu');
    const [resident, local] = props.items;
    const after = edit(s, [{ type: 'instance.setProp', owner, nodeId, prop: 'items', itemId: resident.id, field: 'price', value: '' }]);
    const [html] = await drawn(after, [page(s, '/stay/')]);
    const rows = pieces(html, 'menu__item');
    expect(words(saying(rows, String(resident.name)))).not.toMatch(/£460|Example per person/);
    expect(words(saying(rows, String(local.name)))).toMatch(/£225 Example per person/);
    const markdown = documentMarkdown(after, { kind: 'page', pageId: owner.id }, '/');
    expect(markdown).not.toContain('£460');
    expect(markdown).toMatch(/£225\s+Example per person/);
    expect(markdown.match(/Example per person/g)).toHaveLength(1);
  });
});

describe('a home page’s plans with files of their own', () => {
  it('offer each plan’s file under its own words or the page’s, and the picture where there is none', async () => {
    const { state, cases } = componentProject(root, waypost, 'waypost', 'listing.unit', { only: ['plan-files'] });
    const plans = placed(state, state.pages[cases[0].pageId].route, 'listing.unit').props.plans;
    const [html] = await drawn(state, cases);
    const papers = pieces(html, 'unit__paper').map((p) => ({ name: words(/<div class="[^"]*unit__name[\s\S]*?<\/div>/.exec(p)![0]), offers: links(p, 'unit__download'), says: words(/<a\b[^>]*unit__download[\s\S]*?<\/a>/.exec(p)![0]) }));
    expect(papers).toMatchObject([
      { name: 'Terrace Three, both floors 104 m²', offers: [{ href: 'https://example.com/plans/terrace-three.pdf', file: undefined }], says: 'Download both floors (PDF) (Terrace Three, both floors)' },
      { name: 'Quay Two, one floor 76 m²', offers: [{ href: 'https://example.com/plans/quay-two.pdf', file: undefined }], says: 'Download plan (Quay Two, one floor)' },
      { name: 'Quay One, one floor 54 m²', offers: [{ href: urlOf(state, plans[2].image), file: 'quay-two-quay-one-one-floor.webp' }], says: 'Download plan (Quay One, one floor)' }
    ]);
  });

  it('keeps a plan’s name, area, words and file when its drawing is taken away, and drops one whose file has no words', async () => {
    const [kept, dropped] = await Promise.all(['drawing-removed', 'file-without-words'].map(async (name) => {
      const { state, cases } = componentProject(root, waypost, 'waypost', 'listing.unit', { only: [name] });
      return (await drawn(state, cases))[0];
    }));
    const [first, ...others] = pieces(kept, 'unit__paper');
    expect(others).toHaveLength(2);
    expect(words(first)).toMatch(/^Terrace Three, both floors 104 m² Download both floors \(PDF\)/);
    expect(links(first, 'unit__download')).toEqual([{ href: 'https://example.com/plans/terrace-three.pdf', file: undefined }]);
    expect(first).not.toContain('<img');
    expect(pieces(kept, 'unit__description').map((p) => words(p))[0]).toMatch(/^Terrace Three, both floors The cloakroom is off the hall/);
    expect(pieces(dropped, 'unit__paper')).toHaveLength(1);
    expect(words(dropped)).not.toContain('Terrace Three');
  });
});
