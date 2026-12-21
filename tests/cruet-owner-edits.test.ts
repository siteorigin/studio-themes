/**
 * Cruet's owner edits (#289), one or more in each kit; the menu itself is in cruet-menu-owner-edits.test.ts. A caterer
 * renames a kind of event and adds another, and Home's comparison and the quote form follow. A restaurant changes its
 * featured dish, a café reprices a cake and closes for a while, and a food truck cancels its stops.
 *
 * Each site is made from the loaded release as the app makes it, edited through the operations the editor sends, saved
 * and opened again (a JSON round trip), drawn as the export draws it and read as the site's Markdown copy reads it.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { EditOperation } from '@shared/ops';
import type { InstanceNode, ProjectState } from '@shared/types';
import { examplesFor } from '@agent/examples';
import { listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { publishedState } from '@engine/published-state';
import { headingOutline } from '@generator/heading-outlines';
import { documentMarkdown } from '@generator/llms';
import { applyOperations } from '@pipeline/apply';
import { validateState } from '@pipeline/validate';
import { CRUET_PACK } from '@themes/cruet';
import { renderCases } from '../scripts/capture-project';
import { loadedRelease } from './helpers/release';

// Releases encode their sample pictures with sharp; the stand-in makes the same files without the native library.
vi.mock('sharp', () => import('./helpers/sharp-stand-in'));

const previous = listThemes();
const root = mkdtempSync(join(tmpdir(), 'so-cruet-owner-'));
beforeAll(async () => registerPacks([await loadedRelease(CRUET_PACK, root)]));
afterAll(() => {
  registerPacks(previous);
  rmSync(root, { recursive: true, force: true });
});

type Row = Record<string, unknown> & { id: string };
const kit = (id: string) => createStarterState(id, 'Sample Kitchen', true, 'cruet');
/** The project after `ops`, as Studio saves it and opens it again. A refused operation throws. */
const edit = (s: ProjectState, ops: EditOperation[]): ProjectState => JSON.parse(JSON.stringify(applyOperations(s, ops).state));
const errors = (s: ProjectState) => validateState(s).filter((d) => d.severity === 'error').map((d) => `${d.code}: ${d.message}`);
const pageAt = (s: ProjectState, route: string) => {
  const id = s.site.pageOrder.find((p) => s.pages[p].route === route);
  expect(id, route).toBeDefined();
  return id!;
};
const markdown = (s: ProjectState, pageId: string) => documentMarkdown(s, { kind: 'page', pageId }, '/');
async function html(s: ProjectState, pageId: string, shell = false) {
  const rendered = await renderCases({ state: s, cases: [{ name: 'page', pageId }] }, { shell });
  try {
    return rendered.html(0).replace(/<!--[\s\S]*?-->/g, '');
  } finally {
    rendered.dispose();
  }
}
/** The placements of a component on a page, in order. */
const placed = (s: ProjectState, pageId: string, componentId: string) =>
  Object.entries(s.pages[pageId].nodes)
    .filter(([, n]) => (n as InstanceNode).definitionId === `cruet.${componentId}`)
    .map(([nodeId, node]) => ({ owner: { kind: 'page' as const, id: pageId }, nodeId, node: node as InstanceNode }));
/** The section of the page that shows `words`: from its `<section` to its end. */
function section(page: string, words: string) {
  const at = page.indexOf(words);
  expect(at, words).toBeGreaterThan(-1);
  const start = page.lastIndexOf('<section', at);
  return page.slice(start, page.indexOf('</section>', at));
}
const words = (markup: string) => markup.replace(/<[^>]+>/g, ' ').replace(/\u2060/g, '').replace(/\s+/g, ' ').trim();
/** The `href` of each link in `markup`, with the words it carries. */
const links = (markup: string) =>
  [...markup.matchAll(/<a\b[^>]*\shref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => [m[1], words(m[2])] as const);
/** Each link of a Markdown copy, with its words, its addresses written from the site's root as the page's are. */
const mdLinks = (md: string) => [...md.matchAll(/\[((?:[^\]\\]|\\.)*)\]\(([^)\s]*)\)/g)].map((m) => [m[2].replace(/^\.\//, '/'), m[1]] as const);
const headings = (markup: string) => [...markup.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g)].map((m) => `h${m[1]} ${words(m[2])}`);

describe('Gather Catering: the kinds of event', () => {
  const EVENTS = 'event-types';
  /** What the brief's first question offers. Each choice sends its own words; the first asks for one and sends nothing. */
  const offered = (page: string) => {
    const select = page.match(/<select\b[^>]*name="event-type"[\s\S]*?<\/select>/)?.[0] ?? '';
    const options = [...select.matchAll(/<option\b[^>]*\svalue="([^"]*)"[^>]*>([\s\S]*?)<\/option>/g)].map((m) => ({ sends: m[1], says: words(m[2]) }));
    expect(options.map((o) => o.sends)).toEqual(['', ...options.slice(1).map((o) => o.says)]);
    return options.map((o) => o.says);
  };
  /** Each kind the comparison shows: its name, where it leads, its summary and each fact under its own label. */
  const kinds = (markup: string) =>
    [...markup.matchAll(/<li\b[^>]*compare__row[\s\S]*?<\/li>/g)].map(([row]) => ({
      title: links(row)[0][1],
      href: links(row)[0][0],
      summary: words(row.match(/compare__summary[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? ''),
      ...Object.fromEntries([...row.matchAll(/<dt\b[^>]*>([\s\S]*?)<\/dt>\s*<dd\b[^>]*>([\s\S]*?)<\/dd>/g)].map((m) => [words(m[1]), words(m[2])]))
    }));

  it('starts with the four kinds in one order on Home and in the brief, each name leading to its page', async () => {
    const s = kit('gather-catering');
    expect(errors(s)).toEqual([]);
    const home = section(await html(s, s.site.homePageId), 'Events we cater for');
    expect(links(home)).toEqual([
      ['/events/weddings/', 'Weddings and celebrations'],
      ['/events/office-lunches/', 'Office lunches and meetings'],
      ['/events/receptions/', 'Receptions and cocktail parties'],
      ['/events/private-dinners/', 'Private dinners at home'],
      ['/events/', 'See each kind of event']
    ]);
    expect(offered(await html(s, pageAt(s, '/quote/')))).toEqual([
      'Choose an event',
      'Weddings and celebrations',
      'Office lunches and meetings',
      'Receptions and cocktail parties',
      'Private dinners at home',
      'Something else'
    ]);
  }, 120_000);

  it('follows on Home a renamed kind, its numbers, a new one and one taken off the site', async () => {
    const s = edit(kit('gather-catering'), [
      { type: 'entry.update', collectionId: EVENTS, entryId: 'en_weddings', title: 'Weddings', slug: 'wedding-days', values: { guests: '40 to 120 guests', notice: 'Six months' } },
      { type: 'entry.update', collectionId: EVENTS, entryId: 'en_receptions', draft: true },
      { type: 'entry.create', collectionId: EVENTS, entryId: 'en_wakes', title: 'Funerals and wakes', slug: 'wakes', publishedAt: '2026-10-05', draft: false, excerpt: 'A quiet table, ready when you arrive.', values: { guests: '20 to 100 guests', service: 'Buffet', notice: 'Three days' } }
    ]);
    expect(errors(s)).toEqual([]);
    const home = section(await html(s, s.site.homePageId), 'Events we cater for');
    expect(links(home).slice(0, -1)).toEqual([
      ['/events/wakes/', 'Funerals and wakes'],
      ['/events/wedding-days/', 'Weddings'],
      ['/events/office-lunches/', 'Office lunches and meetings'],
      ['/events/private-dinners/', 'Private dinners at home']
    ]);
    expect(kinds(home).slice(0, 2)).toEqual([
      { title: 'Funerals and wakes', href: '/events/wakes/', summary: 'A quiet table, ready when you arrive.', Guests: '20 to 100 guests', Service: 'Buffet', Notice: 'Three days' },
      { title: 'Weddings', href: '/events/wedding-days/', summary: 'Long tables and family-style food.', Guests: '40 to 120 guests', Service: 'Family-style, buffet or plated', Notice: 'Six months' }
    ]);
    const md = markdown(s, s.site.homePageId);
    expect(md.replace(/\s+/g, ' ')).toContain(
      '- **[Weddings](./events/wedding-days/)** Long tables and family-style food. Guests 40 to 120 guests Service Family-style, buffet or plated Notice Six months - **'
    );
    expect(md).not.toContain('Receptions and cocktail parties');
  }, 120_000);

  it('follows on Home the order the kinds are put in, and shows a gap for a number left out', async () => {
    let s = kit('gather-catering');
    s = edit(s, [
      { type: 'entry.reorder', collectionId: EVENTS, entryIds: ['en_privatedinners', 'en_weddings', 'en_officelunches', 'en_receptions'] },
      { type: 'entry.update', collectionId: EVENTS, entryId: 'en_weddings', values: { guests: '' } }
    ] as EditOperation[]);
    const home = section(await html(s, s.site.homePageId), 'Events we cater for');
    expect(kinds(home).map((k) => k.title)).toEqual(['Private dinners at home', 'Weddings and celebrations', 'Office lunches and meetings', 'Receptions and cocktail parties']);
    expect(kinds(home)[1]).toMatchObject({ Guests: '—', Notice: 'Ideally three months' });
    expect(markdown(s, s.site.homePageId).replace(/\s+/g, ' ')).toContain('Guests — Service Family-style');
  }, 120_000);

  it('offers the same kinds in the brief once its question is connected to them', async () => {
    let s = kit('gather-catering');
    const quote = pageAt(s, '/quote/');
    const [form] = placed(s, quote, 'contact.form');
    const question = (form.node.props.fields as Row[]).find((f) => f.name === 'event-type')!;
    const extras = (question.options as Row[]).filter((o) => o.label === 'Something else');
    s = edit(s, [
      {
        type: 'instance.setChoiceSource',
        owner: form.owner,
        nodeId: form.nodeId,
        itemId: question.id,
        source: { query: { collectionId: EVENTS, sort: [{ field: 'entryOrder' }] }, labelField: 'title', extras }
      } as EditOperation,
      { type: 'entry.update', collectionId: EVENTS, entryId: 'en_weddings', title: 'Weddings' }
    ]);
    expect(errors(s)).toEqual([]);
    expect(offered(await html(s, quote))).toEqual(['Choose an event', 'Weddings', 'Office lunches and meetings', 'Receptions and cocktail parties', 'Private dinners at home', 'Something else']);
  }, 120_000);

  it('repeats no event’s numbers on a sample menu, and sends a reader to the events for them', async () => {
    const s = kit('gather-catering');
    for (const route of ['/menus/garden-table/', '/menus/working-lunch/', '/menus/standing-reception/']) {
      const page = await html(s, pageAt(s, route));
      expect(links(page), route).toContainEqual(['/events/', 'See each kind of event']);
      for (const e of Object.values(s.collections[EVENTS].entries)) for (const said of [e.values.guests, e.values.notice]) expect(words(page), route).not.toContain(String(said));
    }
  }, 120_000);

  it('keeps the caterer’s own rows when the list is disconnected to change one by hand', async () => {
    let s = kit('gather-catering');
    const home = s.site.homePageId;
    const [list] = placed(s, home, 'services.compare');
    const connected = kinds(section(await html(s, home), 'Events we cater for'));
    s = edit(s, [
      { type: 'entry.update', collectionId: EVENTS, entryId: 'en_weddings', slug: 'wedding-days' },
      { type: 'instance.setListSource', owner: list.owner, nodeId: list.nodeId, prop: 'items', source: null }
    ]);
    const kept = (s.pages[home].nodes[list.nodeId] as InstanceNode).props.items as Row[];
    s = edit(s, [{ type: 'instance.setProp', owner: list.owner, nodeId: list.nodeId, prop: 'items', itemId: kept[3].id, field: 'one', value: '6 to 12 guests' }]);
    const shown = section(await html(s, home), 'Events we cater for');
    // Every row as it was, but for the one number, and the address its entry has now.
    expect(kinds(shown)).toEqual([{ ...connected[0], href: '/events/wedding-days/' }, connected[1], connected[2], { ...connected[3], Guests: '6 to 12 guests' }]);
  }, 120_000);
});

describe('Juniper Table: the featured dish', () => {
  it('shows a new dish and its price on Home and in Markdown, and neither once it is cleared', async () => {
    let s = kit('juniper-table');
    const home = s.site.homePageId;
    expect(markdown(s, home)).toContain('Handmade pappardelle $22');
    const [hero] = placed(s, home, 'hero.split');
    const set = (prop: string, value: string): EditOperation => ({ type: 'instance.setProp', owner: hero.owner, nodeId: hero.nodeId, prop, value });
    s = edit(s, [set('dishName', 'Slow-braised short rib'), set('dishPrice', '$31')]);
    expect(words(await html(s, home))).toContain('Slow-braised short rib $31');
    expect(markdown(s, home)).toContain('Slow-braised short rib $31');
    s = edit(s, [set('dishName', '')]);
    expect(await html(s, home)).not.toMatch(/\$31|<[^>]*\shero__dish\b|class="hero__dish\b/);
    expect(markdown(s, home)).not.toMatch(/\$31|\$22|pappardelle|short rib/i);
  }, 120_000);
});

describe('Morning Crumb: the cake card and the bag', () => {
  it('reprices a cake under its own notice, on the page and in Markdown', async () => {
    let s = kit('morning-crumb');
    const cakes = pageAt(s, '/cakes/');
    const [counter] = placed(s, cakes, 'layout.counter');
    const carrot = placed(s, cakes, 'block.facts').find((p) => p.node.props.heading === 'Carrot cake')!;
    const sizes = carrot.node.props.items as Row[];
    s = edit(s, [
      { type: 'instance.setProp', owner: counter.owner, nodeId: counter.nodeId, prop: 'secondLabel', value: 'Five days’ notice' },
      { type: 'instance.setProp', owner: carrot.owner, nodeId: carrot.nodeId, prop: 'items', itemId: sizes[1].id, field: 'value', value: '$52' }
    ]);
    expect(words(section(await html(s, cakes), 'Carrot cake'))).toContain('Five days’ notice Carrot cake Serves 6 $32 Serves 10 $52 Serves 16 $68');
    expect(markdown(s, cakes).replace(/[\s*#]+/g, ' ')).toMatch(
      /Two days’ notice Pastry boxes .* Five days’ notice Carrot cake Serves 6 \$32 Serves 10 \$52 Serves 16 \$68 One week’s notice Chocolate cake /
    );
  }, 120_000);

  it('leaves no heading over hours, an address or contact details that are gone', async () => {
    let s = kit('morning-crumb');
    const home = s.site.homePageId;
    // The bag prints the address on its fold, with no heading: the Markdown copy has none either.
    expect(markdown(s, home)).not.toMatch(/^#+ Find us$/m);
    const [bag] = placed(s, home, 'visit.strip');
    const set = (prop: string, value: unknown): EditOperation => ({ type: 'instance.setProp', owner: bag.owner, nodeId: bag.nodeId, prop, value }) as EditOperation;
    s = edit(s, [set('hoursHeading', 'Opening hours'), set('contactHeading', 'Order by phone')]);
    for (const heading of ['Opening hours', 'Order by phone']) {
      expect(await html(s, home)).toContain(heading);
      expect(markdown(s, home)).toContain(heading);
    }
    s = edit(s, [set('hours', []), set('contactText', ''), set('phone', ''), set('primaryLabel', ''), set('primaryLink', { type: 'none', target: '' })]);
    const page = section(await html(s, home), 'We can put a loaf by');
    for (const heading of ['Opening hours', 'Order by phone']) {
      expect(page).not.toContain(heading);
      expect(markdown(s, home)).not.toContain(heading);
    }
    expect(markdown(s, home)).toContain('9 Cooper Street');
  }, 120_000);

  it('drops the address heading once the address, its note and its directions link are gone', async () => {
    let s = kit('morning-crumb');
    const visit = pageAt(s, '/visit/');
    const [strip] = placed(s, visit, 'visit.strip');
    const set = (prop: string, value: unknown): EditOperation => ({ type: 'instance.setProp', owner: strip.owner, nodeId: strip.nodeId, prop, value }) as EditOperation;
    s = edit(s, [{ type: 'instance.setVariant', owner: strip.owner, nodeId: strip.nodeId, axis: 'layout', variant: 'default' }, set('addressHeading', 'Where the ovens are')]);
    const both = async () => [headings(await html(s, visit)).some((h) => h.endsWith('Where the ovens are')), /^#+ Where the ovens are$/m.test(markdown(s, visit))];
    expect(await both()).toEqual([true, true]);
    // The directions alone keep it; a destination left with no words is no link.
    s = edit(s, [set('address', ''), set('addressNote', '')]);
    expect(await both()).toEqual([true, true]);
    s = edit(s, [set('addressLabel', '')]);
    expect(await both()).toEqual([false, false]);
  }, 120_000);
});

describe('Rolling Ember: the week and the specials', () => {
  const STOPS = 'stops';
  const stop = (s: ProjectState, title: string) => Object.values(s.collections[STOPS].entries).find((e) => e.title === title)!.id;
  /** The week a section shows: each day once, with every stop under it, its texts in the order the page has them. */
  const week = (markup: string) =>
    markup.split(/(?=<div\b[^>]*class="schedule__day\b)/).slice(1).map((day) => [
      words(day.match(/schedule__day-heading[^>]*>([\s\S]*?)<\/h\d>/)![1]),
      ...[...day.matchAll(/<li\b[^>]*schedule__item[\s\S]*?<\/li>/g)].map(([row]) => [...row.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((m) => words(m[1])).join(', '))
    ]);
  const names = (markup: string) => [...markup.matchAll(/<li\b[^>]*schedule__item[\s\S]*?<\/li>/g)].map(([row]) => words(row.match(/<p\b[^>]*\bschedule__title\b[^>]*>([\s\S]*?)<\/p>/)![1]));
  const NAMES = ['Dockside lunch', 'Market lunch', 'Pier Market, evening', 'Brewery yard', 'Saturday market', 'Closed'];

  it('moves a stop once, and Home and Find us both show it where it is now', async () => {
    let s = kit('rolling-ember');
    expect(errors(s)).toEqual([]);
    const [home, findUs] = [s.site.homePageId, pageAt(s, '/find-us/')];
    for (const page of [home, findUs]) expect(names(section(await html(s, page), 'Brewery yard'))).toEqual(NAMES);
    s = edit(s, [
      { type: 'entry.update', collectionId: STOPS, entryId: stop(s, 'Brewery yard'), values: { day: 'Saturday', time: '5 pm to 10 pm', place: 'Canal Road', details: 'Kitchen closes at 9 pm.' } },
      { type: 'entry.update', collectionId: STOPS, entryId: stop(s, 'Market lunch'), draft: true }
    ]);
    expect(errors(s)).toEqual([]);
    for (const page of [home, findUs]) {
      // Two stops on one day, one after another, share its heading. What changes a plan is said on both pages.
      expect(week(section(await html(s, page), 'Brewery yard'))).toEqual([
        ['Tuesday', '11:30 am to 2 pm, Dockside lunch, Harbour Street, east gate'],
        ['Thursday', '5 pm to 9 pm, Pier Market, evening, Quay Street car park'],
        ['Saturday', '5 pm to 10 pm, Brewery yard, Kitchen closes at 9 pm., Canal Road', '11 am to 3 pm, Saturday market, Last orders at 2:30 pm., Old Market, north end'],
        ['Sun and Mon', 'Closed']
      ]);
      const md = markdown(s, page);
      expect(md.replace(/\s+/g, ' ')).toContain('**Saturday** 5 pm to 10 pm Brewery yard Kitchen closes at 9 pm. Canal Road');
      expect(md).not.toMatch(/Mill Lane|Market lunch/);
    }
  }, 120_000);

  it('repeats no stop’s day, time or street outside the week', async () => {
    const s = kit('rolling-ember');
    const own = Object.values(s.collections[STOPS].entries).filter((e) => e.title !== 'Closed');
    const said = own.flatMap((e) => [String(e.values.day), String(e.values.time), String(e.values.place).split(',')[0]]);
    // The week itself is on Home and Find us, which read the stops. Thursday's shortbread is baked, not parked.
    for (const page of s.site.pageOrder.filter((id) => !['/', '/find-us/'].includes(s.pages[id].route)))
      expect(said.filter((text) => markdown(s, page).replace('Baked on Thursdays', '').includes(text)), s.pages[page].route).toEqual([]);
    for (const [entryId, e] of Object.entries(s.collections.specials.entries)) {
      const md = documentMarkdown(s, { kind: 'entry', collectionId: 'specials', entryId }, '/');
      expect(said.filter((text) => md.replaceAll('Saturday market', '').includes(text)), e.title).toEqual([]);
      expect(own.map((o) => o.id), e.title).toContain(e.values.service);
      expect(md).toContain('/find-us/');
    }
    // The header and footer are on every page and in no Markdown copy.
    const contact = words((await html(s, pageAt(s, '/contact/'), true)).replace(/^[\s\S]*<body\b/, '<body'));
    expect(contact).toContain('Flatbreads off the grill');
    expect(said.filter((text) => contact.includes(text))).toEqual([]);
  }, 120_000);

  it('names each special’s stop as the week does now, on the board and on its own page', async () => {
    let s = kit('rolling-ember');
    const supper = Object.values(s.collections.specials.entries).find((e) => e.slug === 'brewery-supper')!.id;
    const read = () => [
      documentMarkdown(s, { kind: 'archive', collectionId: 'specials', page: 1, pages: 1, route: '/specials/' } as never, '/'),
      documentMarkdown(s, { kind: 'entry', collectionId: 'specials', entryId: supper }, '/')
    ];
    expect(read()[1]).toContain('Brewery yard');
    s = edit(s, [{ type: 'entry.update', collectionId: STOPS, entryId: stop(s, 'Brewery yard'), title: 'Canal evening' }]);
    expect(errors(s)).toEqual([]);
    expect(read()[1]).toContain('Canal evening');
    for (const md of read()) expect(md).not.toContain('Brewery yard');
    // Off the site, it is named nowhere: a special never sends anyone to a stop that is cancelled.
    const off = edit(s, [{ type: 'entry.update', collectionId: STOPS, entryId: stop(s, 'Canal evening'), draft: true }]);
    expect(errors(off)).toEqual([]);
    expect(documentMarkdown(off, { kind: 'entry', collectionId: 'specials', entryId: supper }, '/')).not.toContain('Canal evening');
    const rendered = await renderCases({ state: s, cases: [{ name: 'special', pageId: s.site.homePageId, entry: { collectionId: 'specials', entryId: supper } }] });
    try {
      expect(rendered.html(0)).toMatch(/special__service[^>]*>(?:<!--[^>]*-->)*Canal evening/);
    } finally {
      rendered.dispose();
    }
  }, 120_000);

  it('sends a special’s reader to the week when its stop is cancelled or off the site', async () => {
    const start = kit('rolling-ember');
    const tray = Object.values(start.collections.specials.entries).find((e) => e.slug === 'lunch-tray')!.id;
    const lunch = stop(start, 'Dockside lunch');
    const special = async (s: ProjectState) => {
      // As the exported site has it, without what is off the site.
      const rendered = await renderCases({ state: publishedState(s), cases: [{ name: 'special', pageId: s.site.homePageId, entry: { collectionId: 'specials', entryId: tray } }] }, { shell: true });
      try {
        return rendered.html(0).replace(/<!--[\s\S]*?-->/g, '').replace(/^[\s\S]*<body\b/, '<body');
      } finally {
        rendered.dispose();
      }
    };
    // Cancelled for a week, the stop keeps its name on the special, and the week says it is off.
    const cancelled = edit(start, [{ type: 'entry.update', collectionId: STOPS, entryId: lunch, values: { ...start.collections[STOPS].entries[lunch].values, details: 'Cancelled this week.' } }]);
    expect(words(await special(cancelled))).toContain('Dockside lunch');
    expect(words(section(await html(cancelled, pageAt(cancelled, '/find-us/')), 'Dockside lunch'))).toContain('Cancelled this week.');
    // Taken off the site, it is not named, and the page still leads to the week from its header and its own words.
    const off = edit(start, [{ type: 'entry.update', collectionId: STOPS, entryId: lunch, draft: true }]);
    const page = await special(off);
    expect(words(page)).toContain('Hot chicken tray');
    expect(words(page)).not.toContain('Dockside lunch');
    expect(links(page)).toContainEqual(['/find-us/', 'Find us']);
    expect(links(page)).toContainEqual(['/find-us/', 'The week’s stops']);
    // Back on the site, it is named again.
    expect(words(await special(edit(off, [{ type: 'entry.update', collectionId: STOPS, entryId: lunch, draft: false }])))).toContain('Dockside lunch');
  }, 120_000);

  it('keeps the order the week is put in', async () => {
    let s = kit('rolling-ember');
    const ids = NAMES.map((name) => stop(s, name));
    s = edit(s, [{ type: 'entry.reorder', collectionId: STOPS, entryIds: [ids[5], ...ids.slice(0, 5)] } as EditOperation]);
    for (const page of [s.site.homePageId, pageAt(s, '/find-us/')]) expect(names(section(await html(s, page), 'Brewery yard'))).toEqual(['Closed', ...NAMES.slice(0, 5)]);
  }, 120_000);

  it('says the week is not set, and where to ask, once every stop is off the site', async () => {
    let s = kit('rolling-ember');
    s = edit(s, Object.keys(s.collections[STOPS].entries).map((entryId) => ({ type: 'entry.update', collectionId: STOPS, entryId, draft: true }) as EditOperation));
    expect(errors(s)).toEqual([]);
    for (const [route, says, ask] of [
      ['/', 'Schedule to be announced', 'Ask us where we will be'],
      ['/find-us/', 'We’ll post our next stops here', 'Ask about the next stop']
    ]) {
      const page = pageAt(s, route);
      const shown = await html(s, page);
      expect(words(shown)).toContain(says);
      expect(links(shown)).toContainEqual(['/contact/', ask]);
      expect(names(shown)).toEqual([]);
      const md = markdown(s, page);
      expect(md).toContain(says);
      expect(mdLinks(md)).toContainEqual(['/contact/', ask]);
      for (const name of NAMES.slice(0, 5)) expect(md).not.toContain(name);
    }
  }, 120_000);

  it('shows a special at its new name, price and address, and no price stub once the price is cleared', async () => {
    let s = kit('rolling-ember');
    const tray = Object.values(s.collections.specials.entries).find((e) => e.slug === 'lunch-tray')!.id;
    const board = async () => {
      const rendered = await renderCases({ state: s, cases: [{ name: 'special', pageId: s.site.homePageId, entry: { collectionId: 'specials', entryId: tray } }] });
      try {
        return rendered.html(0).replace(/<!--[\s\S]*?-->/g, '');
      } finally {
        rendered.dispose();
      }
    };
    s = edit(s, [{ type: 'entry.update', collectionId: 'specials', entryId: tray, title: 'Harbour lunch tray', slug: 'harbour-tray', featuredImage: null, values: { price: '$17' } } as EditOperation]);
    expect(errors(s)).toEqual([]);
    // The board follows it to its new address.
    const index = mdLinks(documentMarkdown(s, { kind: 'archive', collectionId: 'specials', page: 1, pages: 1, route: '/specials/' } as never, '/'));
    expect(index.map(([href]) => href)).toContain('/specials/harbour-tray/');
    expect(index.map(([href]) => href)).not.toContain('/specials/lunch-tray/');
    const shown = words(await board());
    expect(shown).toContain('Harbour lunch tray');
    expect(shown).toContain('$17');
    expect(shown).toContain('Per tray');
    s = edit(s, [{ type: 'entry.update', collectionId: 'specials', entryId: tray, values: { price: '' } }]);
    expect(await board()).not.toMatch(/Per tray|class="special__(?:price|stub)\b/);
  }, 120_000);
});

describe('a cleared or hidden part, as the page and its Markdown copy show it', () => {
  it('moves the kinds of event up a level when the heading over them is cleared', async () => {
    let s = kit('gather-catering');
    const home = s.site.homePageId;
    const [list] = placed(s, home, 'services.compare');
    const kinds = async () => headings(section(await html(s, home), 'Office lunches and meetings'));
    expect(await kinds()).toEqual(['h2 Events we cater for', 'h3 Weddings and celebrations', 'h3 Office lunches and meetings', 'h3 Receptions and cocktail parties', 'h3 Private dinners at home']);
    s = edit(s, [{ type: 'instance.setProp', owner: list.owner, nodeId: list.nodeId, prop: 'heading', value: '' }]);
    expect(await kinds()).toEqual(['h2 Weddings and celebrations', 'h2 Office lunches and meetings', 'h2 Receptions and cocktail parties', 'h2 Private dinners at home']);
    expect(markdown(s, home)).not.toContain('Events we cater for');
    // Project health reads the same levels.
    const read = headingOutline(s, home).filter((h) => /^(?:Weddings|Office|Receptions|Private)/.test(h.text));
    expect(read.map((h) => h.level)).toEqual([2, 2, 2, 2]);
  }, 120_000);

  it('takes the featured dish out of the Markdown when it is hidden on the page', async () => {
    let s = kit('juniper-table');
    const home = s.site.homePageId;
    const [hero] = placed(s, home, 'hero.split');
    s = edit(s, [{ type: 'node.setStyle', owner: hero.owner, nodeId: hero.nodeId, partId: 'dish', scope: 'base', property: 'hidden', value: true } as EditOperation]);
    expect(markdown(s, home)).not.toContain('Handmade pappardelle');
    expect(markdown(s, home)).toContain('Hand-rolled pasta and harbour fish');
    // On the page the dish carries the class the site's stylesheet hides it by.
    const page = await html(s, home);
    const mark = `so-o-${hero.nodeId}-dish`;
    expect(page).toMatch(new RegExp(`<p\\b[^>]*\\b${mark}\\b[^>]*>(?:(?!</p>)[\\s\\S])*Handmade pappardelle`));
    expect(page).toMatch(new RegExp(`\\.${mark}[^{]*\\{[^}]*display:\\s*none`));
  }, 120_000);

  it('leads from each contact detail where the page does', async () => {
    const s = kit('juniper-table');
    const page = pageAt(s, '/reservations/');
    const shown = links(section(await html(s, page), 'Prefer to call?'));
    expect(shown.map(([href]) => href)).toEqual(expect.arrayContaining(['tel:+15550142', 'mailto:hello@example.com', '/visit/']));
    const read = mdLinks(markdown(s, page));
    for (const link of shown) expect(read).toContainEqual(link);
  }, 120_000);
});

describe('the assistant’s worked examples', () => {
  /** One example Studio offers in the kit, filled into the section it is for on a page, in place of what was there. */
  it.each([
    ['rolling-ember', '/', 'content.schedule', 'schedule-truck-painted'],
    ['juniper-table', '/', 'hero.split', 'hero-split-restaurant'],
    ['morning-crumb', '/menu/', 'pricing.menu', 'pricing-menu-bakery']
  ])('%s offers one for %s%s that reads the same on the page and in Markdown', async (kitId, route, componentId, exampleId) => {
    let s = kit(kitId);
    const page = pageAt(s, route);
    const example = examplesFor(s, componentId).find((e) => e.id === exampleId);
    expect(example, `${exampleId} offered`).toBeDefined();
    const [target] = placed(s, page, componentId);
    const variants = Object.entries(example!.variants ?? {});
    s = edit(s, [
      ...variants.map(([axis, variant]) => ({ type: 'instance.setVariant', owner: target.owner, nodeId: target.nodeId, axis, variant })),
      ...(target.node.listSources?.items ? [{ type: 'instance.setListSource', owner: target.owner, nodeId: target.nodeId, prop: 'items', source: null }] : []),
      ...Object.entries(example!.props ?? {}).map(([prop, value]) => ({ type: 'instance.setProp', owner: target.owner, nodeId: target.nodeId, prop, value }))
    ] as EditOperation[]);
    expect(errors(s)).toEqual([]);
    const drawn = await html(s, page);
    for (const [axis, variant] of variants) expect(drawn, `${axis} ${variant}`).toMatch(new RegExp(`<section\\b[^>]*--${axis}-${variant}\\b`));
    const shown = words(drawn);
    const md = markdown(s, page).replace(/\\/g, '');
    const rows = (example!.props?.items ?? []) as Array<Record<string, string>>;
    for (const text of [example!.props?.heading, example!.props?.dishName, ...rows.flatMap((r) => [r.title, r.name, r.price, r.place])].filter(Boolean) as string[]) {
      expect(shown).toContain(text);
      expect(md).toContain(text);
    }
  }, 120_000);
});
