/**
 * Pavilion's kits after the owner edits #297 names. Conference: an owner moves a session. A session's day, time and room are its entry's
 * Starts and Room fields, and every page that shows them reads them from there: the Home schedule, the programme and
 * its tracks, the session's own page, its track's other sessions and its speaker's badge. The hand-written copy around
 * them (the painted dates on Home, the Venue page, the passes on Register, a session's own description) never restates
 * a session's clock time, so moving the keynote, or the session that closes the forum, leaves no old time behind.
 *
 * Charity: a route on Home is the placement's own copy, so its audience label and its destination change there alone,
 * and the routes beside it keep theirs. A programme's own "Who it is for" is one field, read by the programmes page and
 * by the programme's page, so it is never typed twice.
 *
 * Every kit: one edit an owner makes to the details of an event, a class or a group, saved and opened again (a JSON
 * round trip), then read on every page the site exports and in its Markdown copy, with nothing of the old detail left.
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
import { applyOperations } from '@pipeline/apply';
import { validateState } from '@pipeline/validate';
import { generateProject } from '@generator/index';
import { documentMarkdown } from '@generator/llms';
import { entryFile } from '@generator/routes';
import { entryRoute } from '@shared/collections';
import { PAVILION_PACK } from '../themes/pavilion';
import { renderCases } from '../scripts/capture-project';
import { loadedRelease } from './helpers/release';

// Releases encode their sample pictures with sharp; the stand-in makes the same files without the native library.
vi.mock('sharp', () => import('./helpers/sharp-stand-in'));

const previous = listThemes();
const root = mkdtempSync(join(tmpdir(), 'so-pavilion-conference-'));
beforeAll(async () => {
  registerPacks([await loadedRelease(PAVILION_PACK, root)]);
});
afterAll(() => {
  registerPacks(previous);
  rmSync(root, { recursive: true, force: true });
});

const sessionsOf = (s: ProjectState) => Object.values(s.collections).find((c) => c.settings.name === 'Programme')!;
const titled = (s: ProjectState, start: string) => Object.values(sessionsOf(s).entries).find((e) => e.title.startsWith(start))!;
const errors = (s: ProjectState) => validateState(s).filter((d) => d.severity === 'error').map((d) => `${d.code} ${d.message}`);

/** The pages of the generated site whose text shows `clock` (H:MM, in any spelling of the hour) anywhere. */
function showing(files: Map<string, unknown>, clock: string): string[] {
  const [h, m] = clock.split(':').map(Number);
  const hours = [...new Set([h, h % 12 || 12])].map((x) => `0?${x}`).join('|');
  const time = new RegExp(`(?<![\\d:])(?:${hours}):${String(m).padStart(2, '0')}(?!\\d)`);
  return [...files].filter(([path, text]) => path.startsWith('src/routes/') && time.test(String(text))).map(([path]) => path);
}

/** One entry's row in a page's list data, the one that shows its title: from its ID to the next row's. */
function rowOf(page: string, entryId: string, title: string): string {
  const rows = page.split('{"id":"').filter((row) => row.startsWith(`${entryId}",`) && row.includes(JSON.stringify(title)));
  expect(rows, title).toHaveLength(1);
  return rows[0];
}

/** A clock time `minutes` later, as HH:MM. */
const later = (clock: string, minutes: number) => {
  const [h, m] = clock.split(':').map(Number);
  const t = h * 60 + m + minutes;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};
/** 09:37 as the pages format it: 9:37 AM. */
const formatted = (clock: string) => {
  const [h, m] = clock.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
const OTHER_ROOM: Record<string, string> = { 'Main hall': 'Lecture room', 'Lecture room': 'Main hall' };

describe("Pavilion's Conference kit", () => {
  const site = () => createStarterState('conference', 'Common Ground Forum', false, 'pavilion');

  it('opens as a new site with no problems in Project health', () => {
    expect(errors(site())).toEqual([]);
  });

  it('dates each session by its announcement, so its entry date never has to follow its start', () => {
    const entries = Object.values(sessionsOf(site()).entries);
    const announced = new Set(entries.map((e) => e.publishedAt));
    expect(announced.size).toBe(1);
    const firstDay = entries.map((e) => String(e.values?.start).slice(0, 10)).sort()[0];
    expect([...announced][0]! < firstDay).toBe(true);
  });

  it('shows a moved session’s new time and room wherever it appears, and its old times nowhere', () => {
    const s = site();
    const sessions = sessionsOf(s);
    const collectionId = sessions.settings.id;
    const entries = Object.values(sessions.entries);
    // The times as the kit has them, and the forum's two closes (each day's last start plus its length), which no
    // session's field holds: only a hand-typed copy could show them.
    const clocks = [...entries.map((e) => String(e.values!.start).slice(11, 16)), '15:00', '15:30'];
    expect(String(generateProject(s).get('src/routes/+page.svelte'))).toContain(' at 9:30 AM');

    // Every session moves seven minutes later and into the other room.
    const r = applyOperations(
      s,
      entries.map((e) => {
        const start = String(e.values!.start);
        return { type: 'entry.update' as const, collectionId, entryId: e.id, values: { start: `${start.slice(0, 11)}${later(start.slice(11, 16), 7)}`, room: OTHER_ROOM[String(e.values!.room)] } };
      })
    );
    expect(errors(r.state)).toEqual([]);
    const after = generateProject(r.state);

    // Each row of the Home schedule and the programme, and each session's page, follow its fields.
    const home = String(after.get('src/routes/+page.svelte'));
    const programme = String(after.get('src/routes/programme/+page.svelte'));
    for (const e of entries) {
      const clock = later(String(e.values!.start).slice(11, 16), 7);
      const room = OTHER_ROOM[String(e.values!.room)];
      for (const [where, row] of [['Home', rowOf(home, e.id, e.title)], ['Programme', rowOf(programme, e.id, e.title)]]) {
        expect(row, `${where}: ${e.title}`).toContain(formatted(clock));
        expect(row, `${where}: ${e.title}`).toContain(`"${room}"`);
        expect(row, `${where}: ${e.title}`).not.toContain(`"${String(e.values!.room)}"`);
      }
      const page = String(after.get(entryFile(entryRoute(sessionsOf(r.state), sessionsOf(r.state).entries[e.id])!)));
      expect(page, e.title).toMatch(new RegExp(`T${clock}| at ${formatted(clock)}`));
      expect(page, e.title).toContain(room);
    }

    // No old time, in any spelling, is left on any page: none of them was written by hand.
    for (const clock of clocks) expect(showing(after, clock), clock).toEqual([]);
  });
});

describe("Pavilion's Charity kit", () => {
  const site = () => createStarterState('charity', 'Open Hands Initiative', false, 'pavilion');
  const programmesOf = (s: ProjectState) => Object.values(s.collections).find((c) => c.settings.name === 'Programmes')!;

  it('changes one route’s audience label and destination on Home, and leaves the others as they were', () => {
    const s = site();
    const owner = { kind: 'page' as const, id: s.site.homePageId };
    const nodes = s.pages[owner.id].nodes;
    const [nodeId, week] = Object.entries(nodes).find(
      ([, n]) => (n as InstanceNode).definitionId?.endsWith('routes.audience') && (n as InstanceNode).variants?.layout === 'week'
    )! as [string, InstanceNode];
    const routes = week.props.items as Array<{ id: string; title: string; audience: string }>;
    const meal = routes.find((r) => r.title === 'Shared table')!;
    const visit = Object.values(s.pages).find((p) => p.route === '/visit/')!;
    const home = (state: ProjectState) => String(generateProject(state).get('src/routes/+page.svelte'));
    const before = home(s);
    expect(before).toContain(meal.audience);
    expect(before).toContain('"link":{"href":"/programmes/shared-table/"}');
    // The page's Markdown copy, read through the routes' outline, gives each route its destination too.
    const markdown = (state: ProjectState) => documentMarkdown(state, { kind: 'page', pageId: state.site.homePageId }, '/');
    expect(markdown(s)).toContain(`- [${meal.audience}](./programmes/shared-table/)\n  **Shared table**`);

    const set = (field: string, value: unknown) => ({ type: 'instance.setProp' as const, owner, nodeId, prop: 'items', itemId: meal.id, field, value });
    const r = applyOperations(s, [set('audience', 'For anyone who needs a hot lunch'), set('link', { type: 'page', target: visit.id })]);
    expect(errors(r.state)).toEqual([]);
    const after = home(r.state);
    expect(after).toContain('For anyone who needs a hot lunch');
    expect(after).not.toContain(meal.audience);
    expect(after).toContain('"link":{"href":"/visit/"}');
    // The repair workshop and the garden days still go to their programmes.
    for (const slug of ['repair-workshop', 'garden-days']) expect(after).toContain(`"link":{"href":"/programmes/${slug}/"}`);
    expect(markdown(r.state)).toContain('- [For anyone who needs a hot lunch](./visit/)\n  **Shared table**');
    expect(markdown(r.state)).toContain('](./programmes/repair-workshop/)\n  **Repair workshop**');
    expect((r.state.pages[owner.id].nodes[nodeId] as InstanceNode).props.items).toEqual(
      routes.map((route) => (route.id === meal.id ? { ...route, audience: 'For anyone who needs a hot lunch', link: { type: 'page', target: visit.id } } : route))
    );
  });

  it('shows a programme’s “Who it is for” from its one field, first and once, on the programmes page and its own', () => {
    const s = site();
    const programmes = programmesOf(s);
    const entries = Object.values(programmes.entries);
    const garden = entries.find((e) => e.title === 'Community garden days')!;
    const page = (state: ProjectState, files: Map<string, unknown>, entryId: string) =>
      String(files.get(entryFile(entryRoute(programmesOf(state), programmesOf(state).entries[entryId])!)));
    /** The visit details: each row's label and words, in order. */
    const facts = (html: string) => [...html.matchAll(/<dt[^>]*>\{(.*?)\}<\/dt>\s*<dd[^>]*>\{(.*?)\}<\/dd>/g)].map((m) => [m[1], m[2]]);
    const AUDIENCE = '"Who it is for"';

    // Every programme leads with its own field, and no practical row says it again.
    const before = generateProject(s);
    for (const e of entries) {
      const html = page(s, before, e.id);
      expect(facts(html)[0], e.title).toEqual([AUDIENCE, JSON.stringify(e.values!.audience)]);
      expect(html.split(AUDIENCE).length - 1, e.title).toBe(1);
    }

    const changed = applyOperations(s, [{ type: 'entry.update', collectionId: programmes.settings.id, entryId: garden.id, values: { audience: 'Families with children under ten' } }]).state;
    expect(errors(changed)).toEqual([]);
    const after = generateProject(changed);
    expect(facts(page(changed, after, garden.id))[0]).toEqual([AUDIENCE, '"Families with children under ten"']);
    expect(String(after.get('src/routes/programmes/+page.svelte'))).toContain('Families with children under ten');

    // With no practical rows, who it is for and where still stand alone; with none of them, the details are left out.
    const alone = applyOperations(changed, [{ type: 'entry.update', collectionId: programmes.settings.id, entryId: garden.id, values: { practical: [] } }]).state;
    const aloneHtml = page(alone, generateProject(alone), garden.id);
    expect(facts(aloneHtml)[0]).toEqual([AUDIENCE, '"Families with children under ten"']);
    expect(aloneHtml.split(AUDIENCE).length - 1).toBe(1);
    const none = applyOperations(alone, [{ type: 'entry.update', collectionId: programmes.settings.id, entryId: garden.id, values: { audience: '', location: '' } }]).state;
    expect(errors(none)).toEqual([]);
    const noneHtml = page(none, generateProject(none), garden.id);
    expect(noneHtml).not.toContain(AUDIENCE);
    expect(noneHtml).not.toContain('<dl');
  });

  it('leaves a route title its placement hides out of the Markdown copy, with or without the section’s heading', () => {
    const s = site();
    const owner = { kind: 'page' as const, id: s.site.homePageId };
    const [nodeId] = Object.entries(s.pages[owner.id].nodes).find(
      ([, n]) => (n as InstanceNode).definitionId?.endsWith('routes.audience') && (n as InstanceNode).variants?.layout === 'week'
    )!;
    const markdown = (state: ProjectState) => documentMarkdown(state, { kind: 'page', pageId: state.site.homePageId }, '/');
    const hidden = (heading: string) => {
      const state = applyOperations(s, [{ type: 'instance.setProp', owner, nodeId, prop: 'heading', value: heading }]).state;
      const copy = structuredClone(state);
      (copy.pages[owner.id].nodes[nodeId] as InstanceNode).overrides = { routeTitle: { base: { hidden: true } } };
      return [markdown(state), markdown(copy)];
    };
    for (const heading of ['This week at the hall', '']) {
      const [shown, without] = hidden(heading);
      expect(shown, heading).toContain('**Shared table**');
      expect(without, heading).not.toContain('Shared table');
      expect(without, heading).toContain('](./programmes/shared-table/)');
    }
  });
});

/** The project after `ops`, as Studio saves it and opens it again. A refused operation throws. */
const edit = (s: ProjectState, ops: EditOperation[]): ProjectState => JSON.parse(JSON.stringify(applyOperations(s, ops).state));
const collectionOf = (s: ProjectState, name: string) => Object.values(s.collections).find((c) => c.settings.name === name)!;
const entryOf = (s: ProjectState, collection: string, title: string) => Object.values(collectionOf(s, collection).entries).find((e) => e.title === title)!;
const setValues = (s: ProjectState, collection: string, title: string, values: Record<string, unknown>) =>
  ({ type: 'entry.update', collectionId: collectionOf(s, collection).settings.id, entryId: entryOf(s, collection, title).id, values }) as EditOperation;
const pageAt = (s: ProjectState, route: string) => Object.values(s.pages).find((p) => p.route === route)!.id;
/** The Markdown copy of each page and entry of the site, by route. */
function copies(s: ProjectState): Map<string, string> {
  const out = new Map(Object.values(s.pages).map((p) => [p.route, documentMarkdown(s, { kind: 'page', pageId: p.id }, '/')]));
  for (const c of Object.values(s.collections))
    for (const e of Object.values(c.entries)) {
      const route = entryRoute(c, e);
      if (route) out.set(route, documentMarkdown(s, { kind: 'entry', collectionId: c.settings.id, entryId: e.id }, '/'));
    }
  return out;
}
/** The routes whose Markdown copy says `words`, whatever is escaped in it. */
const saying = (md: Map<string, string>, words: string) => [...md].filter(([, text]) => text.replace(/\\/g, '').includes(words)).map(([route]) => route).sort();
/** The generated pages whose text says `words`. */
const exported = (s: ProjectState, words: string) =>
  [...generateProject(s)].filter(([path, text]) => path.startsWith('src/routes/') && String(text).includes(words)).map(([path]) => path).sort();
async function html(s: ProjectState, pageId: string) {
  const rendered = await renderCases({ state: s, cases: [{ name: 'page', pageId }] });
  try {
    return rendered.html(0).replace(/<!--[\s\S]*?-->/g, '');
  } finally {
    rendered.dispose();
  }
}
const words = (markup: string) => markup.replace(/<[^>]+>/g, ' ').replace(/\u2060/g, '').replace(/\s+/g, ' ').trim();

describe('one edit in each of Pavilion’s kits, saved and opened again', () => {
  it('Charity: a programme that moves says its new place, and a role its new hours, wherever each is shown', () => {
    const s = createStarterState('charity', 'Open Hands Initiative', false, 'pavilion');
    const place = 'The workshop room, Millbrook Community Hall, 12 Cedar Lane';
    const role = Object.values(s.collections).flatMap((c) => Object.values(c.entries).map((e) => ({ c, e }))).find(({ e }) => e.values?.commitment === 'One Saturday morning a month, 09:30 to 13:30')!;
    expect(saying(copies(s), place)).toContain('/programmes/repair-workshop/');
    const after = edit(s, [
      setValues(s, 'Programmes', 'Repair workshop', { location: 'The Old Library, 3 Mill Street' }),
      { type: 'entry.update', collectionId: role.c.settings.id, entryId: role.e.id, values: { commitment: 'One Sunday afternoon a month, 13:00 to 16:00' } }
    ]);
    expect(errors(after)).toEqual([]);
    const md = copies(after);
    expect(saying(md, 'The Old Library, 3 Mill Street')).toContain('/programmes/repair-workshop/');
    // The role that serves the workshop names a place of its own, which the owner changes with it.
    expect(saying(md, place)).toEqual(['/get-involved/roles/repair-workshop-fixer/']);
    expect(exported(after, place)).toHaveLength(1);
    expect(saying(md, 'One Sunday afternoon a month, 13:00 to 16:00')).toContain(entryRoute(role.c, role.e));
    expect(saying(md, 'One Saturday morning a month, 09:30 to 13:30')).toEqual([]);
    expect(exported(after, 'One Saturday morning a month, 09:30 to 13:30')).toEqual([]);
  });

  it('Community: a gathering at another hour reads so on the Gatherings page, the Visit page and its own', () => {
    const s = createStarterState('community-faith', 'Cedar Hall', false, 'pavilion');
    const before = 'Every Wednesday, 6:30 pm to 8:00 pm';
    const now = 'Every Wednesday, 7:00 pm to 8:30 pm';
    const routes = ['/gatherings/', '/gatherings/midweek-shared-meal/', '/visit/'];
    expect(saying(copies(s), before)).toEqual(routes);
    const after = edit(s, [setValues(s, 'Gatherings', 'Midweek shared meal', { schedule: now })]);
    expect(errors(after)).toEqual([]);
    expect(saying(copies(after), now)).toEqual(routes);
    expect(saying(copies(after), before)).toEqual([]);
    // Its page says no other hour, its summary included.
    expect(copies(after).get('/gatherings/midweek-shared-meal/')).not.toMatch(/6:30|8:00/);
    // The door is the one drawn from the collection, and still leads to the gathering.
    expect(copies(after).get('/gatherings/')).toContain('](./gatherings/midweek-shared-meal/)');
  });

  it('Tutor: a programme that goes online says so in the directory and on its own page', () => {
    const s = createStarterState('tutor-coach', 'Nadia Rahman', false, 'pavilion');
    const own = entryRoute(collectionOf(s, 'Programmes'), entryOf(s, 'Programmes', 'Reading and writing club'))!;
    expect(copies(s).get(own)).toContain('Small group');
    const after = edit(s, [setValues(s, 'Programmes', 'Reading and writing club', { format: 'online' })]);
    expect(errors(after)).toEqual([]);
    const md = copies(after);
    expect(md.get(own)).toContain('Online');
    expect(md.get(own)).not.toContain('Small group');
    const id = entryOf(after, 'Programmes', 'Reading and writing club').id;
    expect(rowOf(String(generateProject(after).get('src/routes/programmes/+page.svelte')), id, 'Reading and writing club')).toContain('"Online"');
  });

  it('Preschool: an age group’s new range follows it to every page, and its row keeps its page when the list is disconnected', () => {
    const s = createStarterState('preschool-daycare', 'Little Acorns', false, 'pavilion');
    const before = 'About 6 to 18 months';
    const now = 'About 9 to 20 months';
    const own = entryRoute(collectionOf(s, 'Age groups'), entryOf(s, 'Age groups', 'Acorns'))!;
    const shown = saying(copies(s), before);
    expect(shown).toEqual(expect.arrayContaining(['/', own]));
    const after = edit(s, [setValues(s, 'Age groups', 'Acorns', { ageRange: now })]);
    expect(errors(after)).toEqual([]);
    expect(saying(copies(after), now)).toEqual(shown);
    expect(saying(copies(after), before)).toEqual([]);

    // Taken off the collection, Home's list is the placement's own copy, and each row still leads to its group.
    const home = pageAt(s, '/');
    const [nodeId] = Object.entries(s.pages[home].nodes).find(([, n]) => (n as InstanceNode).definitionId?.endsWith('routes.audience') && (n as InstanceNode).listSources?.items)!;
    const typed = edit(s, [{ type: 'instance.setListSource', owner: { kind: 'page', id: home }, nodeId, prop: 'items', source: null } as EditOperation]);
    expect(errors(typed)).toEqual([]);
    for (const title of ['Acorns', 'Saplings', 'Oaks'])
      expect(copies(typed).get('/')).toContain(`](.${entryRoute(collectionOf(typed, 'Age groups'), entryOf(typed, 'Age groups', title))})`);
  });

  it('Conference: a session on another day and in another room reads so everywhere, with its date once', () => {
    const s = createStarterState('conference', 'Common Ground Forum', false, 'pavilion');
    const sessions = Object.values(sessionsOf(s).entries).sort((a, b) => String(a.values!.start).localeCompare(String(b.values!.start)));
    const [first, last] = [sessions[0], sessions.at(-1)!];
    const day = String(last.values!.start).slice(0, 10);
    expect(String(first.values!.start).slice(0, 10)).not.toBe(day);
    const after = edit(s, [{ type: 'entry.update', collectionId: sessionsOf(s).settings.id, entryId: first.id, values: { start: `${day}T08:40`, room: OTHER_ROOM[String(first.values!.room)] } }]);
    expect(errors(after)).toEqual([]);
    const home = copies(after).get('/')!.replace(/\\/g, '');
    const row = home.split(/\n(?=- )/).find((item) => item.includes(first.title))!;
    expect(row.match(/8:40/g)).toHaveLength(1);
    expect(row).toContain(OTHER_ROOM[String(first.values!.room)]);
    expect(row).toContain(entryRoute(sessionsOf(after), sessionsOf(after).entries[first.id])!);
    // It is the last day's first session now, on the page and in the copy.
    const at = (session: { title: string }) => home.indexOf(session.title);
    const lastDay = sessions.filter((e) => e !== first && String(e.values!.start).startsWith(day));
    for (const e of lastDay) expect(at(first), e.title).toBeLessThan(at(e));
    for (const e of sessions.filter((x) => x !== first && !lastDay.includes(x))) expect(at(first), e.title).toBeGreaterThan(at(e));
    // Its own page says who speaks, as links to their pages.
    expect(copies(after).get(entryRoute(sessionsOf(after), sessionsOf(after).entries[first.id])!)).toMatch(/\]\(\.\/speakers\/[a-z-]+\/\)/);
  });
});

describe('the assistant’s week at a glance', () => {
  it('is offered for Charity’s week, and reads the same on the page and in Markdown once it stands there', async () => {
    const s = createStarterState('charity', 'Open Hands Initiative', false, 'pavilion');
    const pageId = s.site.homePageId;
    const owner = { kind: 'page' as const, id: pageId };
    const example = examplesFor(s, 'routes.audience').find((e) => e.id === 'routes-audience-week')!;
    expect(example).toBeDefined();
    const [nodeId] = Object.entries(s.pages[pageId].nodes).find(([, n]) => (n as InstanceNode).definitionId?.endsWith('routes.audience') && (n as InstanceNode).variants?.layout === 'week')!;
    // Its destinations stand for the site's own pages, which the assistant fills in.
    const programmes = ['repair-workshop', 'garden-days', 'shared-table'].map((slug) => Object.values(collectionOf(s, 'Programmes').entries).find((e) => e.slug === slug)!.id);
    const own = { ...example.props, items: (example.props!.items as object[]).map((row, i) => ({ ...row, link: { type: 'entry', target: programmes[i] } })) };
    const after = edit(s, Object.entries(own).map(([prop, value]) => ({ type: 'instance.setProp', owner, nodeId, prop, value }) as EditOperation));
    expect(errors(after)).toEqual([]);
    const page = await html(after, pageId);
    const section = page.slice(page.indexOf(String(example.props!.heading)));
    const md = copies(after).get('/')!.replace(/\\/g, '');
    const rows = example.props!.items as Array<Record<string, string>>;
    let at = -1;
    for (const row of rows)
      for (const text of [row.day, row.schedule, row.audience, row.title, row.description, row.joining]) {
        expect(words(section), text).toContain(text);
        expect(md, text).toContain(text);
      }
    // In the order of the week it was given.
    for (const row of rows) {
      const next = md.indexOf(row.title);
      expect(next, row.title).toBeGreaterThan(at);
      at = next;
    }
  }, 60_000);
});
