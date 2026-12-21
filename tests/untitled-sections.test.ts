/**
 * Sections a kit leaves without a heading, whose items head the page's outline themselves (issue #378): on the page as
 * the exported site prerenders it, each item's title is a Heading 2 straight after the page's one Heading 1. The kit
 * check holds Studio's reading of the same pages (tests/helpers/theme-checks.ts, `kitProblems`), which comes from what a
 * section declares; this holds what a visitor's browser is given, so an outline Studio passes is never one only the
 * declaration has.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { archivePages } from '@shared/archives';
import { listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { generateProject } from '@generator/index';
import { renderSitePages } from '@builder-scripts/packs/previews';
import { THEMES } from '../themes/index';
import { outlineProblems, pageHeadings } from './helpers/page-headings';
import { loadedRelease } from './helpers/release';

// Releases encode their sample pictures with sharp; the stand-in makes the same files without the native library.
vi.mock('sharp', () => import('./helpers/sharp-stand-in'));

/** By theme and kit: the page with the section, the page's title, and the titles of the section's items, in order. */
const UNTITLED: Array<[theme: string, kit: string, route: string, title: string, items: string[]]> = [
  ['cruet', 'gather-catering', '/menus/', 'Menus', ['A summer garden table', 'A working lunch', 'A standing reception']],
  ['cruet', 'gather-catering', '/process/', 'One plate, two places', ['First', 'In two working days', 'Before the event', 'On the day']],
  ['cruet', 'rolling-ember', '/menu/', 'Menu', ['Wraps', 'Sides', 'Drinks and sweets']],
  ['pavilion', 'preschool-daycare', '/age-groups/', 'Age groups', ['Acorns', 'Saplings', 'Oaks']],
  ['pavilion', 'conference', '/speakers/', 'Speakers', ['Elena Voss', 'Imani Adeyemi', 'Priya Raman', 'Tomas Brandt']],
  [
    'rondo',
    'freelance-designer',
    '/services/',
    'Books, brands and screens',
    ['A cover and an interior that belong together', 'The same name on a tin, a stall and a site', 'An app drawn with the people who will use it']
  ],
  ['rondo', 'video-production', '/services/', 'One shot, three frames', ['Documentaries', 'Brand films', 'Shorter cuts']],
  ['waypost', 'open-trail', '/about/', 'The people who lead the days', ['Maren Holt', 'Idris Vane']],
  ['waypost', 'stonewater', '/progress/', 'Progress', ['Cladding begins on the lower floors', 'The frame is rising', 'Groundworks have started']]
];

const previous = listThemes();
const root = mkdtempSync(join(tmpdir(), 'so-untitled-'));
beforeAll(async () => {
  const packs = [];
  for (const id of new Set(UNTITLED.map(([theme]) => theme))) packs.push(await loadedRelease(THEMES.find((t) => t.id === id)!, root));
  registerPacks(packs);
});
afterAll(() => {
  registerPacks(previous);
  rmSync(root, { recursive: true, force: true });
});

describe('a section with no heading of its own', () => {
  it.each(UNTITLED)('%s %s %s has its items at Heading 2 under the page’s title', async (theme, kit, route, title, items) => {
    const state = createStarterState(kit, 'Outline', false, theme);
    const generated = generateProject(state, { shopSamples: true });
    // A collection's index is no page of the site's own: it is given a record at its address once the site is generated.
    const pages = structuredClone(state);
    let id = pages.site.pageOrder.find((p) => pages.pages[p].route === route);
    if (!id) {
      expect(archivePages(state).map((a) => a.route)).toContain(route);
      id = 'index';
      pages.pages[id] = { ...pages.pages[pages.site.pageOrder[0]], id, route };
    }
    const headings = pageHeadings((await renderSitePages(generated, pages, [id]))[0]);
    expect(outlineProblems(route, headings)).toEqual([]);
    expect(headings.slice(0, items.length + 1)).toEqual([[1, title], ...items.map((item) => [2, item])]);
  });

  it('is held to an outline that finds each fault it is there for', () => {
    expect(outlineProblems('/', [[1, 'Menu'], [2, 'Wraps'], [3, 'Fillings'], [2, 'Sides']])).toEqual([]);
    expect(outlineProblems('/', [[2, 'Wraps']])).toEqual(['/: not one leading h1']);
    expect(outlineProblems('/', [[1, 'Menu'], [1, 'Wraps']])).toEqual(['/: not one leading h1']);
    expect(outlineProblems('/', [[1, 'Menu'], [3, 'Wraps']])).toEqual(['/: h3 "Wraps" after h1']);
    expect(outlineProblems('/', [[1, '']])).toEqual(['/: h1 with no words']);
  });
});
