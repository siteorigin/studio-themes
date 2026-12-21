/**
 * The owner's edits on Purlin's kits (#298), made through Studio's own edit pipeline. On Harbour Plumbing's Home: a service renamed,
 * moved and removed under the pipe, a call-out exception written beside the service it affects, one area taken off the
 * coverage strip and the call to action pointed at a new number. The exported page and its Markdown copy (each page's
 * `.md` and `llms-full.txt`) must say the same: every service the page shows, in its order, linked where the page links
 * it and named where the page names it. Then one edit an owner of each other kit would make, saved and opened again: a job with
 * no page of its own yet, a town dropped, photographs taken down, services in another order, new days, a service taken
 * off the site, a price set and cleared.
 *
 * In Chromium: the pipe on a phone ends at its last turn whatever that row holds, and a tap on the pipe's fittings reaches
 * the row's link; and Purlin's routes, placed in a narrow column on Barrow, read each row top to bottom.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Browser, Page } from 'playwright';
import type { EditOperation } from '@shared/ops';
import type { InstanceNode, ProjectState } from '@shared/types';
import { entryRoute } from '@shared/collections';
import type { ThemePack } from '@catalogue/pack';
import { listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { applyOperations } from '@pipeline/apply';
import { validateState } from '@pipeline/validate';
import { publishedState } from '@engine/published-state';
import { documentMarkdown } from '@generator/llms';
import { examplesFor } from '@agent/examples';
import { THEMES } from '@themes/index';
import { componentProject, renderCases } from '../scripts/capture-project';
import { loadedRelease } from './helpers/release';

// Releases encode their sample pictures with sharp; the stand-in makes the same files without the native library.
vi.mock('sharp', () => import('./helpers/sharp-stand-in'));

const previous = listThemes();
const tmp = mkdtempSync(join(tmpdir(), 'so-purlin-edits-'));
const packs: ThemePack[] = [];
let browser: Browser | undefined;

beforeAll(async () => {
  for (const id of ['foundation', 'purlin', 'barrow']) packs.push(await loadedRelease(THEMES.find((t) => t.id === id)!, tmp));
  registerPacks(packs);
  const { chromium } = await import('playwright');
  try {
    browser = await chromium.launch();
  } catch (err) {
    // A machine without `npx playwright install chromium` skips the browser cases, as tests/audit.test.ts does.
    if (!String(err).includes("Executable doesn't exist")) throw err;
  }
}, 240_000);

afterAll(async () => {
  registerPacks(previous);
  await browser?.close();
  rmSync(tmp, { recursive: true, force: true });
});

const NEW_TEL = { type: 'tel', target: '+15550100199' } as const;
const EXCEPTION = 'Repaired or replaced. A call-out charge applies after 17:00.';

/** Harbour Plumbing made with Home's hero and coverage strip edited, as an owner edits them in the Inspector. */
function edited(more: (hero: InstanceNode, owner: { kind: 'page'; id: string }, service: (label: string) => string) => EditOperation[] = () => []): {
  state: ProjectState;
  pageId: string;
} {
  let s = createStarterState('harbour-plumbing', 'Harbour Plumbing', false, 'purlin');
  const pageId = s.site.homePageId;
  const owner = { kind: 'page' as const, id: pageId };
  const placed = (componentId: string) =>
    Object.values(s.pages[pageId].nodes).find(
      (n): n is InstanceNode => n.kind === 'instance' && s.components[n.definitionId]?.componentId === componentId
    )!;
  const hero = placed('hero.split');
  const areas = placed('contact.areas');
  const services = hero.props.services as Array<{ id: string; label: string }>;
  const service = (label: string) => services.find((x) => x.label === label)!.id;
  const place = (name: string) => (areas.props.areas as Array<{ id: string; name: string }>).find((a) => a.name === name)!.id;
  const set = (node: InstanceNode, prop: string, value: unknown, itemId?: string, field?: string) =>
    ({ type: 'instance.setProp', owner, nodeId: node.id, prop, value, ...(itemId ? { itemId, field } : {}) }) as EditOperation;
  const ops: EditOperation[] = [
    set(hero, 'services', 'Leaking taps and burst pipes', service('Leaks and taps'), 'label'),
    { type: 'instance.listMove', owner, nodeId: hero.id, prop: 'services', itemId: service('Hot water'), index: 0 },
    { type: 'instance.listRemove', owner, nodeId: hero.id, prop: 'services', itemId: service('Bathrooms') },
    set(hero, 'services', EXCEPTION, service('Hot water'), 'note'),
    // Blocked drains has no page of its own yet; Hot water is named only by its detail for now.
    set(hero, 'services', { type: 'none', target: '' }, service('Blocked drains'), 'link'),
    set(hero, 'services', '', service('Hot water'), 'label'),
    set(hero, 'primaryLabel', 'Call (555) 010-0199'),
    set(hero, 'primaryLink', NEW_TEL),
    { type: 'instance.listRemove', owner, nodeId: areas.id, prop: 'areas', itemId: place('Eastside') },
    ...more(hero, owner, service)
  ];
  const r = applyOperations(s, ops);
  expect(r.results).toHaveLength(ops.length);
  s = r.state;
  return { state: s, pageId };
}

describe('Harbour Plumbing Home after the owner’s edits', () => {
  it('saves with no validation error', () => {
    const { state } = edited();
    expect(validateState(state).filter((d) => d.severity === 'error').map((d) => `${d.code}: ${d.message}`)).toEqual([]);
  });

  it('draws the services, the call and the areas as edited', async () => {
    const { state, pageId } = edited();
    const rendered = await renderCases({ state: publishedState(state), cases: [{ name: 'home', pageId }] });
    try {
      const html = rendered.html(0).replace(/<!--[\s\S]*?-->/g, '');
      const sheet = html.slice(html.indexOf('hero__services'), html.indexOf('</ul>', html.indexOf('hero__services')));
      const rows = [...sheet.matchAll(/<li\b[\s\S]*?<\/li>/g)].map((m) => m[0]);
      const words = (row: string) => row.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      // In the order the owner left them: the detail stands in for the cleared name, and keeps the link.
      expect(rows.map(words)).toEqual([EXCEPTION, 'Leaking taps and burst pipes Traced, repaired, tested', 'Blocked drains Cleared, and the cause explained']);
      expect(rows[0]).toMatch(/<a\b[^>]*href="[^"]*\/service\/hot-water-systems\/"/);
      expect(rows[1]).toMatch(/<a\b[^>]*href="[^"]*\/service\/leaking-taps-and-pipes\/"/);
      // A service with nowhere to go is its name alone: no link, and no arrow promising one.
      expect(rows[2]).not.toMatch(/<a\b/);
      expect(rows[2]).not.toContain('hero__service-arrow');
      expect(html).toContain('href="tel:+15550100199"');
      expect(html).toContain('Call (555) 010-0199');
      const strip = html.slice(html.indexOf('areas--layout-strip'));
      expect([...strip.matchAll(/class="areas__name[^"]*"[^>]*>([^<]+)</g)].map((m) => m[1])).toEqual(['Harbour Bay', 'Millbrook', 'North Quay']);
    } finally {
      rendered.dispose();
    }
  }, 120_000);

  it('writes the same services into the page’s Markdown copy', () => {
    const { state, pageId } = edited();
    const md = documentMarkdown(publishedState(state), { kind: 'page', pageId }, '/llms-full.txt');
    const list = md.slice(md.indexOf('- '), md.indexOf('\n\n', md.indexOf('- ')));
    expect(list).toBe(
      [
        `- [${EXCEPTION}](../service/hot-water-systems/)`,
        '- [Leaking taps and burst pipes](../service/leaking-taps-and-pipes/)',
        '  Traced, repaired, tested',
        '- Blocked drains',
        '  Cleared, and the cause explained'
      ].join('\n')
    );
    expect(md).toContain('[Call (555) 010-0199](tel:+15550100199)');
    // The coverage strip names the areas left, and Eastside nowhere after its heading.
    const coverage = md.slice(md.indexOf('Local to Harbour Bay'));
    const places = coverage.slice(0, coverage.indexOf('Just outside?'));
    expect([...places.matchAll(/^- \*\*(.+)\*\*$/gm)].map((m) => m[1])).toEqual(['Harbour Bay', 'Millbrook', 'North Quay']);
  });

  it('leaves every form of a service’s name out of the Markdown copy when the owner hides Service name', () => {
    const { state, pageId } = edited((hero, owner) => [
      { type: 'node.setStyle', owner, nodeId: hero.id, partId: 'serviceName', scope: 'base', property: 'hidden', value: true } as EditOperation
    ]);
    const md = documentMarkdown(publishedState(state), { kind: 'page', pageId }, '/llms-full.txt');
    const list = md.slice(md.indexOf('- '), md.indexOf('\n\n', md.indexOf('- ')));
    // The linked name, the plain one and the detail standing in for one all go; a detail under a name stays.
    expect(list).toBe(['- Traced, repaired, tested', '- Cleared, and the cause explained'].join('\n'));
  });

  it('writes a service named only by its detail, with nowhere to go yet, as that detail', () => {
    const { state, pageId } = edited((hero, owner, service) => [
      { type: 'instance.setProp', owner, nodeId: hero.id, prop: 'services', itemId: service('Hot water'), field: 'link', value: { type: 'none', target: '' } } as EditOperation
    ]);
    const md = documentMarkdown(publishedState(state), { kind: 'page', pageId }, '/llms-full.txt');
    expect(md).toContain(`\n- ${EXCEPTION}\n- [Leaking taps and burst pipes]`);
  });
});

const NOWHERE = { type: 'none', target: '' } as const;
type Placed = { owner: { kind: 'page'; id: string }; node: InstanceNode };
type Item = Record<string, unknown> & { id: string };

/** A site made from `kitId`, as New project makes it without the sample pictures unless `pictures`. */
const kit = (kitId: string, pictures = false) => createStarterState(kitId, 'Sample Site', pictures, 'purlin');
/** `s` after `ops`, each accepted, saved and opened again. */
function edit(s: ProjectState, ops: EditOperation[]): ProjectState {
  const r = applyOperations(s, ops);
  expect(r.results).toHaveLength(ops.length);
  expect(validateState(r.state).filter((d) => d.severity === 'error').map((d) => `${d.code}: ${d.message}`)).toEqual([]);
  return JSON.parse(JSON.stringify(r.state)) as ProjectState;
}
const pageAt = (s: ProjectState, route: string) => Object.values(s.pages).find((p) => p.route === route)!.id;
/** The section `componentId` on the page at `route`: the one whose heading is `heading`, or the only one. */
function section(s: ProjectState, route: string, componentId: string, heading?: string): Placed {
  const id = pageAt(s, route);
  const found = Object.values(s.pages[id].nodes).filter(
    (n): n is InstanceNode => n.kind === 'instance' && s.components[n.definitionId]?.componentId === componentId && (heading === undefined || n.props.heading === heading)
  );
  expect(found, `${componentId} on ${route}`).toHaveLength(1);
  return { owner: { kind: 'page', id }, node: found[0] };
}
const item = (at: Placed, prop: string, field: string, value: string) => (at.node.props[prop] as Item[]).find((x) => x[field] === value)!.id;
const set = (at: Placed, prop: string, value: unknown, itemId?: string, field?: string) =>
  ({ type: 'instance.setProp', owner: at.owner, nodeId: at.node.id, prop, value, ...(itemId ? { itemId, field } : {}) }) as EditOperation;
const move = (at: Placed, prop: string, itemId: string, index: number) => ({ type: 'instance.listMove', owner: at.owner, nodeId: at.node.id, prop, itemId, index }) as EditOperation;
const remove = (at: Placed, prop: string, itemId: string) => ({ type: 'instance.listRemove', owner: at.owner, nodeId: at.node.id, prop, itemId }) as EditOperation;

const words = (markup: string) => markup.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
/** The page at `route` as the site ships it: its HTML, and its Markdown copy. */
async function shown(s: ProjectState, route: string): Promise<{ html: string; md: string }> {
  const state = publishedState(s);
  const pageId = pageAt(s, route);
  const rendered = await renderCases({ state, cases: [{ name: 'page', pageId }] });
  try {
    const html = rendered.html(0);
    return { html: html.slice(html.indexOf('<main')).replace(/<!--[\s\S]*?-->/g, ''), md: documentMarkdown(state, { kind: 'page', pageId }, '/llms-full.txt') };
  } finally {
    rendered.dispose();
  }
}
/** The rows of the first list with the class `list` in a page: their words, and where each one's first link leads. */
function rows(html: string, list: string) {
  const from = html.search(new RegExp(`<ul\\b[^>]*class="${list}\\b`));
  expect(from, list).toBeGreaterThan(-1);
  return [...html.slice(from, html.indexOf('</ul>', from)).matchAll(/<li\b[\s\S]*?<\/li>/g)].map(([li]) => ({ says: words(li), href: /<a\b[^>]*\shref="([^"]*)"/.exec(li)?.[1] }));
}

/** The items of a page's Markdown lists: each one's words, and the site address its first link leads to. */
function items(md: string, route: string) {
  return [...md.matchAll(/^- .*(?:\n {2}\S.*)*/gm)].map(([block]) => {
    const link = /\[([^\]]+)\]\(([^)]+)\)/.exec(block);
    return {
      says: block.slice(2).replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\\(?=\n|[!-/])/g, '').replace(/\s+/g, ' ').trim(),
      href: link ? (/^[a-z]+:/.test(link[2]) ? link[2] : new URL(link[2], `https://site.example${route}`).pathname) : undefined
    };
  });
}
/** Every row the page lists, in order, with the same words and address in its Markdown copy. */
function sameRows(page: { html: string; md: string }, list: string, route: string) {
  const shownRows = rows(page.html, list);
  const from = items(page.md, route);
  const at = from.findIndex((r) => r.says === shownRows[0].says);
  expect(from.slice(at, at + shownRows.length)).toEqual(shownRows);
  return shownRows;
}

describe('an owner’s edit on each kit, on the page and in its Markdown copy', () => {
  it('Harbour Plumbing: gives each day of its hours the section’s level once the heading over them is cleared', async () => {
    let s = kit('harbour-plumbing');
    const at = Object.values(s.pages).flatMap((p) => Object.values(p.nodes).map((n) => ({ owner: { kind: 'page' as const, id: p.id }, route: p.route, node: n as InstanceNode })))
      .find((x) => x.node.kind === 'instance' && s.components[x.node.definitionId]?.componentId === 'content.schedule')!;
    const days = (html: string) => [...html.matchAll(/<(h[1-6])\b[^>]*class="[^"]*schedule__day-heading|<(h[1-6])\b[^>]*schedule__day\b/g)].map((m) => m[1] ?? m[2]);
    const before = days((await shown(s, at.route)).html);
    expect(before.length).toBeGreaterThan(1);
    expect(new Set(before)).toEqual(new Set(['h3']));
    s = edit(s, [set(at, 'heading', '')]);
    const after = await shown(s, at.route);
    expect(new Set(days(after.html))).toEqual(new Set(['h2']));
    // Its hours are in the page's Markdown copy, each with its day.
    const [first] = at.node.props.items as Item[];
    expect(after.md).toContain(`**${first.day}**`);
    expect(after.md).toContain(String(first.time));
  }, 120_000);

  it('Circuit & Co: names a kind of work that has no page yet, and moves the visit’s number', async () => {
    let s = kit('circuit-electrical');
    const signs = section(s, '/commercial/', 'intro.page');
    const visit = section(s, '/lighting/', 'block.facts');
    const sheet = section(s, '/lighting/', 'layout.job-sheet');
    s = edit(s, [
      set(signs, 'choices', NOWHERE, item(signs, 'choices', 'label', 'Office and shop wiring'), 'link'),
      set(visit, 'items', '(555) 010-0199', item(visit, 'items', 'label', 'Call'), 'value'),
      set(visit, 'items', NEW_TEL, item(visit, 'items', 'label', 'Call'), 'link'),
      set(sheet, 'reference', 'Lighting and dimming plan')
    ]);
    const work = await shown(s, '/commercial/');
    expect(sameRows(work, 'intro__choices', '/commercial/')).toEqual([
      { says: 'Office and shop wiring Sockets, data points and cable tray', href: undefined },
      { says: expect.stringMatching(/^Lighting upgrades/), href: '/lighting/' },
      { says: expect.stringMatching(/^Distribution boards/), href: '/contact/' }
    ]);
    expect(work.md).toContain('- Office and shop wiring\n  Sockets, data points and cable tray\n- [Lighting upgrades](');
    // The job sheet's own words, and the blocks placed on it, in the order the page has them.
    const lighting = await shown(s, '/lighting/');
    const order = ['Walk the space with us', 'Lighting and dimming plan', 'Where you need light', 'Arrange a visit', '[(555) 010-0199](tel:+15550100199)', 'We agree the fittings with you'];
    expect(order.map((w) => lighting.md.indexOf(w)).every((at, i, all) => at > (all[i - 1] ?? -1)), lighting.md).toBe(true);
    expect(lighting.html).toContain('href="tel:+15550100199"');
    expect(words(lighting.html)).toContain('Lighting and dimming plan');
    // The number is this visit's own: the old one is on neither copy of the page's sections.
    for (const copy of [lighting.html, lighting.md]) expect(copy).not.toContain('010-0188');
  }, 120_000);

  it('Northwind: drops a town, and prices a service visit', async () => {
    let s = kit('northwind-hvac');
    const towns = section(s, '/service-areas/', 'intro.page');
    const visits = section(s, '/repairs-and-maintenance/', 'pricing.menu');
    s = edit(s, [remove(towns, 'choices', item(towns, 'choices', 'label', 'Hartley')), set(visits, 'items', '$140', item(visits, 'items', 'name', 'Heating service'), 'price')]);
    const areas = await shown(s, '/service-areas/');
    const kept = (towns.node.props.choices as Item[]).filter((x) => x.label !== 'Hartley');
    expect(kept).toHaveLength(3);
    expect(sameRows(areas, 'intro__choices', '/service-areas/')).toEqual(kept.map((x) => ({ says: `${x.label} ${x.note}`, href: undefined })));
    const repairs = await shown(s, '/repairs-and-maintenance/');
    expect(words(repairs.html)).toContain('Heating service $140');
    expect(repairs.md).toContain('- **Yearly visits**\n  Heating service\n  $140\n');
  }, 120_000);

  it('Oakline: takes the photographs of a comparison down and keeps the story and its link', async () => {
    let s = kit('oakline-build', true);
    const loft = section(s, '/on-site/', 'media.before-after');
    const blank = { assetId: null, alt: '' };
    s = edit(s, [set(loft, 'before', blank), set(loft, 'after', blank)]);
    const told = await shown(s, '/on-site/');
    const [before, after] = [String(loft.node.props.beforeNote), String(loft.node.props.afterNote)];
    for (const copy of [words(told.html), told.md]) {
      expect(copy).toContain('The work reaches downstairs');
      expect(copy.indexOf(before)).toBeGreaterThan(copy.indexOf('The work reaches downstairs'));
      expect(copy.indexOf(after)).toBeGreaterThan(copy.indexOf(before));
    }
    const target = (loft.node.props.actionLink as { target: string }).target;
    const projects = Object.values(s.collections).find((c) => c.entries[target])!;
    const to = entryRoute(projects, projects.entries[target])!;
    expect(told.html).toMatch(new RegExp(`<a\\b[^>]*href="${to}"[^>]*>(?:(?!</a>)[\\s\\S])*See the loft project`));
    expect(told.md).toContain(`[See the loft project](..${to})`);
    // With one of the two descriptions gone as well there is nothing to compare: both leave the section out.
    s = edit(s, [set(loft, 'afterNote', '')]);
    const gone = await shown(s, '/on-site/');
    for (const copy of [words(gone.html), gone.md]) expect(copy).not.toContain('The work reaches downstairs');
  }, 120_000);

  it('Fieldline: puts the services in another order, each with its own page', async () => {
    let s = kit('fieldline-gardens', true);
    const seasons = section(s, '/', 'hero.split');
    const start = await shown(s, '/');
    // The photograph runs in strips over the four services, each row with its own.
    expect(start.html).toMatch(/hero--layout-columns/);
    expect(start.html).toMatch(/<img\b/);
    const before = sameRows(start, 'hero__services', '/');
    const pageOf = (link: { type: string; target: string }) => {
      const c = Object.values(s.collections).find((x) => x.entries[link.target]);
      return c ? entryRoute(c, c.entries[link.target]) : s.pages[link.target].route;
    };
    expect(before.map((r) => r.href)).toEqual((seasons.node.props.services as Array<Item & { link: { type: string; target: string } }>).map((x) => pageOf(x.link)));
    expect(new Set(before.map((r) => r.href)).size).toBe(4);
    s = edit(s, [move(seasons, 'services', item(seasons, 'services', 'label', 'Planting'), 0), set(seasons, 'services', 'Lawn care', item(seasons, 'services', 'label', 'Lawns'), 'label')]);
    const home = await shown(s, '/');
    const now = sameRows(home, 'hero__services', '/');
    expect(now.map((r) => r.href)).toEqual([before[2], before[0], before[1], before[3]].map((r) => r.href));
    expect(now.map((r) => r.says)).toEqual([before[2].says, before[0].says, before[1].says.replace('Lawns', 'Lawn care'), before[3].says]);
  }, 120_000);

  it('Clear Day: cleans every other week, and names a workplace', async () => {
    let s = kit('clear-day-cleaning');
    const months = section(s, '/service-options/', 'content.routes');
    const regular = item(months, 'routes', 'title', 'Regular clean');
    const places = section(s, '/commercial-cleaning/', 'intro.page');
    s = edit(s, [
      set(months, 'routes', '2, 16, 30', regular, 'days'),
      set(months, 'routes', 'Every two weeks or monthly.', regular, 'summary'),
      set(places, 'choices', 'Halls and stairwells', item(places, 'choices', 'label', 'Shared areas'), 'label')
    ]);
    const options = await shown(s, '/service-options/');
    const calendar = options.html.slice(options.html.indexOf('Regular clean</'), options.html.indexOf('Deep clean</'));
    expect([...calendar.matchAll(/routes__day--on[^>]*>(\d+)</g)].map((m) => Number(m[1]))).toEqual([2, 16, 30]);
    expect(words(calendar)).toContain('2, 16, 30');
    expect(options.md).toContain('Every two weeks or monthly.');
    for (const copy of [words(options.html), options.md]) expect(copy).not.toContain('Weekly, every two weeks');
    const asks = (months.node.props.routes as Array<{ id: string; link: { target: string } }>).find((r) => r.id === regular)!;
    const { route } = s.pages[asks.link.target];
    expect(calendar).toMatch(new RegExp(`<a\\b[^>]*href="${route}"[^>]*>(?:(?!</a>)[\\s\\S])*Ask for regular visits`));
    expect(options.md).toContain(`[Ask for regular visits](..${route})`);
    const work = await shown(s, '/commercial-cleaning/');
    expect(sameRows(work, 'intro__choices', '/commercial-cleaning/').map((r) => r.says)).toEqual(['Offices Desks, floors and kitchens', 'Shops and studios Before or after you open', 'Halls and stairwells Stairs, halls and entrances']);
    expect(work.md).toContain('- Halls and stairwells\n  Stairs, halls and entrances');
  }, 120_000);

  it('Westside: drops a service, takes another off the site, and changes one line of its hours', async () => {
    let s = kit('westside-workshop', true);
    const under = section(s, '/', 'hero.split');
    const hours = section(s, '/location-and-hours/', 'intro.page');
    const brakes = (under.node.props.services as Array<Item & { link: { target: string } }>).find((x) => x.label === 'Brakes')!;
    const services = Object.entries(s.collections).find(([, c]) => c.entries[brakes.link.target])![0];
    // Studio stops an export that would link to the page taken off the site, naming the service, until its link is cleared.
    const off = applyOperations(s, [{ type: 'entry.update', collectionId: services, entryId: brakes.link.target, draft: true } as EditOperation]).state;
    expect(validateState(off).filter((d) => d.severity === 'error').map((d) => `${d.code}: ${d.message}`)).toEqual([expect.stringMatching(/^LINK_TO_DRAFT: .*“Brakes”/)]);
    s = edit(off, [
      set(under, 'services', NOWHERE, brakes.id, 'link'),
      remove(under, 'services', item(under, 'services', 'label', 'Tyres')),
      set(hours, 'choices', 'Closed', item(hours, 'choices', 'label', 'Saturday'), 'note')
    ]);
    const home = await shown(s, '/');
    expect(home.html).toMatch(/hero--layout-under/);
    const jobs = sameRows(home, 'hero__services', '/');
    expect(jobs).toHaveLength(5);
    // Its page is off the site, so its name stays and leads nowhere; every other name still leads to its own page.
    expect(jobs[0]).toEqual({ says: 'Brakes Pads, discs and fluid', href: undefined });
    const own = (label: string) => {
      const row = (under.node.props.services as Array<Item & { link: { target: string } }>).find((x) => x.label === label)!;
      return entryRoute(s.collections[services], s.collections[services].entries[row.link.target]);
    };
    expect(jobs.slice(1).map((j) => j.href)).toEqual(['Servicing', 'Warning lights', 'Suspension', 'Electrics'].map(own));
    expect(home.md).toContain('- Brakes\n  Pads, discs and fluid\n- [Servicing](');
    expect(home.md).not.toContain('Tyres');
    const location = await shown(s, '/location-and-hours/');
    expect(sameRows(location, 'intro__choices', '/location-and-hours/').map((r) => r.says)).toEqual(['Monday to Friday 7:30 to 17:30', 'Saturday Closed', 'Sunday and public holidays Closed']);
  }, 120_000);

  it('Paw & Comb: sets a price, then clears it and leaves only its note', async () => {
    let s = kit('paw-and-comb');
    const plans = section(s, '/prices-and-packages/', 'pricing.plans');
    const groom = item(plans, 'plans', 'name', 'Full groom');
    s = edit(s, [set(plans, 'plans', 'From', groom, 'pricePrefix'), set(plans, 'plans', '$60', groom, 'price'), set(plans, 'plans', 'a visit', groom, 'period'), set(plans, 'plans', 'Matted coats take longer.', groom, 'priceNote')]);
    const priced = await shown(s, '/prices-and-packages/');
    for (const copy of [words(priced.html), priced.md.replace(/\s+/g, ' ')]) expect(copy).toContain('From $60 a visit Matted coats take longer.');
    s = edit(s, [set(plans, 'plans', '', groom, 'price')]);
    const cleared = await shown(s, '/prices-and-packages/');
    for (const copy of [words(cleared.html), cleared.md.replace(/\s+/g, ' ')]) {
      expect(copy).toContain('Matted coats take longer.');
      expect(copy).not.toContain('$60');
      expect(copy).not.toContain('a visit Matted');
      expect(copy).not.toMatch(/From Matted|From a visit/);
      expect(copy).not.toMatch(/\bFrom\W+Matted/);
    }
  }, 120_000);

  it('fills a section from the assistant’s garage example, with the exception beside the choice it affects', async () => {
    // The worked example Studio gives the assistant for this garage, added under its opening section as a chat edit adds it.
    let s = kit('westside-workshop');
    const owner = { kind: 'page' as const, id: pageAt(s, '/') };
    const example = examplesFor(s, 'content.routes').find((e) => e.id === 'content-routes-garage')!;
    expect(example, 'offered').toBeDefined();
    const nodeId = 'n_garageroutes';
    s = edit(s, [
      { type: 'node.insert', newNodeId: nodeId, owner, parentId: null, index: 1, componentId: example.componentId } as EditOperation,
      ...Object.entries(example.variants ?? {}).map(([axis, variant]) => ({ type: 'instance.setVariant', owner, nodeId, axis, variant }) as EditOperation),
      ...Object.entries(example.props ?? {}).map(([prop, value]) => ({ type: 'instance.setProp', owner, nodeId, prop, value }) as EditOperation)
    ]);
    const { html, md } = await shown(s, '/');
    const NOTE = 'If the car can’t be driven, say so when you call: collection is arranged and quoted separately.';
    for (const whole of [words(html), md]) {
      expect(whole).toContain('Something wrong, or due a service?');
      const copy = whole.slice(whole.indexOf('Something wrong, or due a service?'));
      const order = ['A fault or a warning light', 'A warning light has come on', 'Call the workshop', NOTE, 'A service or a check', 'Request a booking'].map((w) => copy.indexOf(w));
      expect(order.every((x, i) => x > (order[i - 1] ?? -1)), order.join()).toBe(true);
    }
    expect(html).toMatch(/<a\b[^>]*\shref="tel:\+15550100136"[^>]*>(?:(?!<\/a>)[\s\S])*Call the workshop/);
    expect(html).toMatch(/<a\b[^>]*\shref="\/request-a-booking\/"[^>]*>(?:(?!<\/a>)[\s\S])*Request a booking/);
    expect(md).toContain('[Call the workshop](tel:+15550100136)');
    expect(md.slice(md.indexOf('Something wrong, or due a service?'))).toContain('[Request a booking](../request-a-booking/)');
  }, 120_000);

  it.each([
    ['harbour-plumbing', '0142'],
    ['circuit-electrical', '0188'],
    ['northwind-hvac', '0171'],
    ['oakline-build', '0124'],
    ['fieldline-gardens', '0163'],
    ['clear-day-cleaning', '0157'],
    ['westside-workshop', '0136'],
    ['paw-and-comb', '0178']
  ])('%s calls the number it shows, in the header and the footer of every page and wherever a section does', async (kitId, last) => {
    const state = publishedState(kit(kitId));
    const home = state.site.homePageId;
    const entries = Object.entries(state.collections).flatMap(([collectionId, c]) => Object.keys(c.entries).filter((entryId) => entryRoute(c, c.entries[entryId])).map((entryId) => ({ collectionId, entryId })));
    const cases = [...Object.values(state.pages).map((p) => ({ name: p.route, pageId: p.id })), ...entries.map((entry) => ({ name: entry.entryId, pageId: home, entry }))];
    const rendered = await renderCases({ state, cases }, { shell: true });
    try {
      for (const [i, { name }] of cases.entries()) {
        const html = rendered.html(i).replace(/<!--[\s\S]*?-->/g, '');
        const calls = (part: string) => [...part.matchAll(/<a\b[^>]*\shref="tel:([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)];
        const [header, footer] = ['header', 'footer'].map((tag) => new RegExp(`<${tag}\\b[\\s\\S]*</${tag}>`).exec(html)?.[0] ?? '');
        expect(calls(header).length, `${name}: header`).toBeGreaterThan(0);
        expect(calls(footer).length, `${name}: footer`).toBeGreaterThan(0);
        for (const [, target, inside] of calls(html)) {
          expect(target, name).toBe(`+1555010${last}`);
          const digits = words(inside).replace(/\D/g, '');
          if (digits) expect(digits, name).toBe(`555010${last}`);
        }
        // A number shown is a number that can be called: with the links that call taken out, none is left, in words or
        // in a link to somewhere else.
        const rest = calls(html).reduce((page, [link]) => page.replace(link, ' '), html).replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '');
        expect(words(rest).match(/\(555\) 010-\d{4}/g), name).toBeNull();
      }
    } finally {
      rendered.dispose();
    }
  }, 120_000);
});

/** Opens a fixture's page at `width`, with motion stopped. */
async function open(b: Browser, html: string, width: number): Promise<Page> {
  const page = await b.newPage({ viewport: { width, height: 900 } });
  await page.setContent(html, { waitUntil: 'load' });
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
  await page.evaluate(() => document.fonts.ready);
  return page;
}

type Clip = { x: number; y: number; width: number; height: number };

/** How many pixels of `clip`, as the screen shows it, are not the colour `rgb` (an rgb() string), out of how many. */
async function unlike(page: Page, clip: Clip, rgb: string): Promise<{ off: number; all: number }> {
  const shot = (await page.screenshot({ clip })).toString('base64');
  const ground = rgb.match(/\d+/g)!.slice(0, 3).map(Number);
  // Read back through a canvas, as the screen drew it.
  return page.evaluate(
    async ([png, g]) => {
      const img = new Image();
      img.src = `data:image/png;base64,${png}`;
      await img.decode();
      const c = document.createElement('canvas');
      [c.width, c.height] = [img.width, img.height];
      const cx = c.getContext('2d')!;
      cx.drawImage(img, 0, 0);
      const d = cx.getImageData(0, 0, c.width, c.height).data;
      let off = 0;
      for (let p = 0; p < d.length; p += 4) if (Math.max(...g.map((v, k) => Math.abs(v - d[p + k]))) > 24) off++;
      return { off, all: d.length / 4 };
    },
    [shot, ground] as const
  );
}

describe('in a browser', () => {
  const purlin = () => packs.find((p) => p.id === 'purlin')!;

  it('ends the pipe at its last turn on a phone, and a tap on a fitting reaches the row’s link', async (ctx) => {
    if (!browser) return ctx.skip();
    const cases = ['pipes-tall-last', 'pipes-edited', 'pipes-one', 'pipes-rtl'];
    const project = componentProject(process.cwd(), purlin(), 'purlin', 'hero.split', { only: cases });
    const rendered = await renderCases(project);
    try {
      for (const [i, name] of project.cases.map((c) => c.name).entries()) {
        for (const width of [360, 390, 768]) {
          const page = await open(browser, rendered.html(i), width);
          try {
            const at = `${name} at ${width}`;
            const shape = await page.evaluate(() => {
              const rows = [...document.querySelectorAll<HTMLElement>('.hero__service')];
              const last = rows.at(-1)!;
              const box = last.getBoundingClientRect();
              const rtl = getComputedStyle(last).direction === 'rtl';
              const turn = getComputedStyle(last, '::before');
              const pipe = parseFloat(turn.height);
              const sign = getComputedStyle(last.closest('.hero')!).backgroundColor;
              // The collar on the first row's branch, where a tap lands on the fitting rather than the words.
              const first = rows[0].getBoundingClientRect();
              const collar = getComputedStyle(rows[0], '::after');
              const off = parseFloat(rtl ? collar.right : collar.left) + 2;
              const cx = rtl ? first.right - off : first.left + off;
              const hit = document.elementFromPoint(cx, first.top + first.height / 2);
              // The pipe's column beside the last row, on the start edge: above the turn, and under it to the row's foot.
              const column = (top: number, bottom: number) => ({ x: rtl ? box.right - pipe + 2 : box.left + 2, y: top, width: pipe - 4, height: bottom - top });
              const middle = box.top + box.height / 2;
              return {
                // Beside every other row the run goes from top to foot.
                beside: rows.slice(0, -1).map((r) => r.getBoundingClientRect()).map((r) => ({ x: rtl ? r.right - pipe + 2 : r.left + 2, y: r.top + 2, width: pipe - 4, height: r.height - 4 })),
                above: column(box.top + 2, middle - pipe / 2 - 2),
                under: column(middle + pipe / 2 + 3, box.bottom - 1),
                sign,
                tapped: !!hit?.closest('a.hero__service-name'),
                linked: !!rows[0].querySelector('a.hero__service-name')
              };
            });
            if (shape.linked) expect(shape.tapped, at).toBe(true);
            for (const clip of shape.beside) {
              const { off, all } = await unlike(page, clip, shape.sign);
              expect(off, `${at}: the pipe breaks beside a row`).toBe(all);
            }
            // The run comes down beside the last row to its turn, on the row's start edge...
            if (shape.above.height > 2) {
              const { off, all } = await unlike(page, shape.above, shape.sign);
              expect(off, `${at}: the pipe does not reach the last turn`).toBe(all);
            }
            // ...and nothing of it shows under the turn: the strip there is the sign's own ground.
            if (shape.under.height > 2) expect((await unlike(page, shape.under, shape.sign)).off, `${at}: pipe drawn under the last turn`).toBe(0);
          } finally {
            await page.close();
          }
        }
      }
    } finally {
      rendered.dispose();
    }
  }, 240_000);

  it('reads each route top to bottom in a narrow column on Barrow, in Barrow’s type', async (ctx) => {
    if (!browser) return ctx.skip();
    const project = componentProject(process.cwd(), purlin(), 'barrow', 'content.routes', { only: ['ruled-rows-lead'] });
    const rendered = await renderCases(project);
    try {
      // In a column of a wider page, as a split layout's side places it, and across a tablet's whole screen.
      for (const { screen, column, stacked } of [
        { screen: 768, column: 360, stacked: true },
        { screen: 768, column: 720, stacked: false },
        { screen: 1280, column: 960, stacked: false },
        { screen: 960, column: 0, stacked: false }
      ]) {
        const page = await open(browser, rendered.html(0), screen);
        try {
          if (column) await page.addStyleTag({ content: `.routes { inline-size: ${column}px; }` });
          const r = await page.evaluate(() => {
            const row = document.querySelector('.routes__route')!;
            const title = row.querySelector('.routes__title')!.getBoundingClientRect();
            const signs = row.querySelector('.routes__signs')!.getBoundingClientRect();
            const action = row.querySelector('.routes__action a, .routes__action [href]');
            return {
              stacked: signs.top >= title.bottom - 1,
              // In every route the signs and the first step never share any of the page.
              apart: [...document.querySelectorAll('.routes__route')].every((route) => {
                const a = route.querySelector('.routes__signs')?.getBoundingClientRect();
                const b = route.querySelector('.routes__start')?.getBoundingClientRect();
                return !a || !b || a.bottom <= b.top + 1 || b.bottom <= a.top + 1 || a.right <= b.left + 1 || b.right <= a.left + 1;
              }),
              fits: signs.right <= row.getBoundingClientRect().right + 1,
              family: getComputedStyle(document.querySelector('.routes__heading')!).fontFamily,
              order: [...row.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')),
              action: action?.getAttribute('href')
            };
          });
          // Narrow, each row reads down; at a tablet's own width the signs stand beside the title, as before.
          const at = `${column || 'whole'} at ${screen}`;
          expect(r.stacked, at).toBe(stacked);
          expect(r.apart, at).toBe(true);
          expect(r.fits).toBe(true);
          expect(r.family).toMatch(/Manrope/);
          expect(r.action).toBe('tel:+15550100142');
          expect(r.order.at(-1)).toBe('tel:+15550100142');
        } finally {
          await page.close();
        }
      }
    } finally {
      rendered.dispose();
    }
  }, 240_000);
});
