/**
 * The heading outline of every page a Solway starter makes (its pages, entries and collection archives), rendered as
 * the exported site prerenders them. A reader moving by heading level must meet every section: no page skips a level,
 * and the sections of an entry's explanation are level-two headings of their own, never level-three headings under
 * the title or under a panel that happens to come before them (issue #237). A note that is its own topic stands
 * beside its neighbours at level two, not under them.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ProjectState } from '@shared/types';
import { siteEntries } from '@shared/collections';
import { archivePages } from '@shared/archives';
import { listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { generateProject } from '@generator/index';
import { renderSitePages } from '@builder-scripts/packs/previews';
import { SOLWAY_PACK } from '../themes/solway';
import { outlineProblems, pageHeadings, type Heading } from './helpers/page-headings';
import { loadedRelease } from './helpers/release';

// Releases encode their sample pictures with sharp; the stand-in makes the same files without the native library.
vi.mock('sharp', () => import('./helpers/sharp-stand-in'));

/** What each kit writes: the entries whose explanations have headings, and those headings, so none drops unnoticed. */
const WRITTEN: Record<string, { entries: number; headings: number }> = {
  'solway-therapist': { entries: 4, headings: 12 },
  'solway-physiotherapist': { entries: 8, headings: 16 },
  'solway-dental': { entries: 9, headings: 24 },
  'solway-yoga-pilates': { entries: 5, headings: 15 },
  'solway-personal-trainer': { entries: 4, headings: 16 },
  'solway-salon': { entries: 6, headings: 15 }
};

/** Notes placed after or beside a section that is not about them: each a topic of its own. */
const PEERS: Record<string, Record<string, string[]>> = {
  'solway-therapist': { '/fees/': ['Paying', 'Lower-cost sessions'] },
  'solway-dental': { '/location/': ['Between appointments'], '/new-patients/': ['A little more time?'] }
};

const previous = listThemes();
const root = mkdtempSync(join(tmpdir(), 'so-solway-outline-'));
beforeAll(async () => {
  registerPacks([await loadedRelease(SOLWAY_PACK, root)]);
});
afterAll(() => {
  registerPacks(previous);
  rmSync(root, { recursive: true, force: true });
});

/**
 * Every address the starter publishes, rendered. Studio renders a page by its ID, so each entry and archive is given
 * a page record at its own address once the site has been generated.
 */
async function rendered(state: ProjectState) {
  const generated = generateProject(state, { shopSamples: true });
  const copy = structuredClone(state);
  const template = copy.pages[copy.site.pageOrder[0]];
  const ids = [...copy.site.pageOrder];
  const bodies = new Map<string, Heading[]>();
  const titles = new Map<string, string>();
  const add = (route: string) => {
    const id = `outline-${ids.length}`;
    copy.pages[id] = { ...template, id, route };
    ids.push(id);
  };
  for (const { entry, route } of siteEntries(state)) {
    add(route);
    titles.set(route, entry.title.replace(/\s+/g, ' '));
    const headings = (entry.body ?? []).flatMap((block): Heading[] =>
      'spans' in block && /^h[2-6]$/.test(block.type) ? [[Number(block.type[1]), block.spans.map((s) => s.text).join('').replace(/\s+/g, ' ').trim()]] : []
    );
    if (headings.length) bodies.set(route, headings);
  }
  for (const { route } of archivePages(state)) add(route);
  const html = await renderSitePages(generated, copy, ids);
  return { pages: ids.map((id, i) => ({ route: copy.pages[id].route, headings: pageHeadings(html[i]) })), bodies, titles };
}

describe("Solway's heading outline", () => {
  it.each(SOLWAY_PACK.siteKits!.map((kit) => kit.id))('%s skips no level and puts entry sections at level two', async (kitId) => {
    const { pages, bodies, titles } = await rendered(createStarterState(kitId, 'Outline', true, SOLWAY_PACK.id));
    const problems = pages.flatMap(({ route, headings }) => {
      const found = outlineProblems(route, headings);
      const title = titles.get(route);
      if (title !== undefined && headings[0]?.[1] !== title) found.push(`${route}: opens with "${headings[0]?.[1]}", not its title`);
      for (const note of PEERS[kitId]?.[route] ?? []) {
        if (headings.find(([, text]) => text === note)?.[0] !== 2) found.push(`${route}: "${note}" is not a level-two heading`);
      }
      // An explanation's headings are drawn together, in order, each at level two, and what follows is no part of it.
      const body = bodies.get(route);
      if (body) {
        const start = headings.findIndex(([, text]) => text === body[0][1]);
        if (body.some(([level]) => level !== 2)) found.push(`${route}: explanation has a heading below level two`);
        const next = headings[start + body.length];
        if (next && next[0] > 2) found.push(`${route}: "${next[1]}" falls under the explanation`);
        if (JSON.stringify(headings.slice(start, start + body.length)) !== JSON.stringify(body)) found.push(`${route}: explanation headings are not as written`);
      }
      return found;
    });
    expect({ entries: bodies.size, headings: [...bodies.values()].flat().length }).toEqual(WRITTEN[kitId]);
    expect(pages.map((p) => p.route)).toEqual(expect.arrayContaining(Object.keys(PEERS[kitId] ?? {})));
    expect(problems).toEqual([]);
  }, 120_000);
});
