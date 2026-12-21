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
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { InstanceNode, ProjectState } from '@shared/types';
import { listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { applyOperations } from '@pipeline/apply';
import { validateState } from '@pipeline/validate';
import { generateProject } from '@generator/index';
import { documentMarkdown } from '@generator/llms';
import { entryFile } from '@generator/routes';
import { entryRoute } from '@shared/collections';
import { PAVILION_PACK } from '../themes/pavilion';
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
