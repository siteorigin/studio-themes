/**
 * Mullion's owner edits (#295): a photograph keeps what was chosen for it as the work is reordered, and a picture that
 * names a project leads to that project's page. Each site is made from its kit, edited through the operations the
 * editor sends, saved and opened again (a JSON round trip), and drawn as the export draws it.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { EditOperation } from '@shared/ops';
import type { ImageValue, InstanceNode, LinkValue, ProjectState } from '@shared/types';
import { listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { documentMarkdown } from '@generator/llms';
import { applyOperations } from '@pipeline/apply';
import { MULLION_PACK } from '@themes/mullion';
import { renderCases } from '../scripts/capture-project';
import { packOf } from '../shared/release';

const previous = listThemes();
beforeAll(() => registerPacks([packOf(MULLION_PACK, process.cwd()).pack]));
afterAll(() => registerPacks(previous));

type Row = { id: string; image: ImageValue; large?: boolean };
const kit = (id: string, pictures = true) => createStarterState(id, 'Sample Studio', pictures, 'mullion');
// A refused operation throws, so a batch that applies here was accepted whole.
const edit = (s: ProjectState, ...ops: EditOperation[]) => JSON.parse(JSON.stringify(applyOperations(s, ops).state)) as ProjectState;
const pageAt = (s: ProjectState, route: string) => Object.values(s.pages).find((p) => p.route === route)!.id;
/** The first placement on a page that has the property. */
const placed = (s: ProjectState, pageId: string, prop: string) =>
  Object.entries(s.pages[pageId].nodes).find(([, n]) => n.kind === 'instance' && (n as InstanceNode).props[prop] !== undefined)! as [string, InstanceNode];
async function html(s: ProjectState, pageId: string) {
  const rendered = await renderCases({ state: s, cases: [{ name: 'page', pageId }] });
  try {
    return rendered.html(0).replace(/<!--[\s\S]*?-->/g, '');
  } finally {
    rendered.dispose();
  }
}
const attr = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
/** Each captioned picture of a page: what it shows, its caption's words, and where a link in its caption leads. */
const figures = (page: string) =>
  [...page.matchAll(/<figure[\s\S]*?<\/figure>/g)].flatMap(([figure]) => {
    const caption = /<figcaption[\s\S]*?<\/figcaption>/.exec(figure)?.[0];
    if (!caption) return [];
    const link = /<a\s[^>]*>/.exec(caption)?.[0];
    return [{ shows: attr(/<img\s[^>]*>/.exec(figure)![0], 'alt'), says: caption.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(), href: link && attr(link, 'href') }];
  });
/** The frames of a page's contact sheet, in order. */
const frames = (page: string) =>
  [...page.matchAll(/<li class="([^"]*\bgallery__item\b[^"]*)"[\s\S]*?(<img\s[^>]*>)/g)].map(([, classes, img]) => ({
    shows: attr(img, 'alt'),
    large: classes.includes('gallery__item--picked'),
    first: attr(img, 'loading') !== 'lazy'
  }));

/** Whether a page's detail section is hidden, and the projects it links to. */
const study = (page: string) => {
  const section = /<section\s[^>]*\bstudy\b[\s\S]*?<\/section>/.exec(page)![0];
  const links = [...section.matchAll(/<a\s[^>]*>/g)].map(([a]) => attr(a, 'href'));
  return { hidden: /^<section\s[^>]*\shidden\b/.test(section), projects: links.filter((href) => href?.startsWith('/projects/')) };
};

describe("Mullion's contact sheet", () => {
  let start: ProjectState;
  let pageId: string;
  let rows: Row[];
  let at: { owner: { kind: 'page'; id: string }; nodeId: string; prop: string };
  beforeAll(() => {
    start = kit('mullion-photographer');
    pageId = pageAt(start, '/services/');
    const [nodeId, node] = placed(start, pageId, 'images');
    rows = node.props.images as Row[];
    at = { owner: { kind: 'page', id: pageId }, nodeId, prop: 'images' };
  });
  const setLarge = (itemId: string, value: boolean): EditOperation => ({ type: 'instance.setProp', ...at, itemId, field: 'large', value });
  const move = (itemId: string, index: number): EditOperation => ({ type: 'instance.listMove', ...at, itemId, index });
  const largeOf = (page: string) => frames(page).flatMap((f, i) => (f.large ? [{ at: i, shows: f.shows }] : []));

  it('opens with the frame that gets printed set large, third in the row', async () => {
    expect(rows.filter((r) => r.large).map((r) => r.id)).toEqual([rows[2].id]);
    const sheet = frames(await html(start, pageId));
    expect(sheet).toHaveLength(rows.length);
    expect(sheet.flatMap((f, i) => (f.large ? [i] : []))).toEqual([2]);
    // The large frame is the one the page waits for.
    expect(sheet.flatMap((f, i) => (f.first ? [i] : []))).toEqual([2]);
  });

  it('keeps the frame an owner sets large with its photograph wherever it moves', async () => {
    const chosen = rows[7];
    const edited = edit(start, setLarge(rows[2].id, false), setLarge(chosen.id, true));
    expect(largeOf(await html(edited, pageId))).toEqual([{ at: 7, shows: chosen.image.alt }]);
    expect(largeOf(await html(edit(edited, move(chosen.id, 1)), pageId))).toEqual([{ at: 1, shows: chosen.image.alt }]);
    // Another frame put before it moves it along, and hands its place to no one.
    expect(largeOf(await html(edit(edited, move(rows.at(-1)!.id, 0)), pageId))).toEqual([{ at: 8, shows: chosen.image.alt }]);
  });

  it('sets two frames large, and none once the only one has no photograph', async () => {
    const two = edit(start, setLarge(rows[9].id, true));
    expect(largeOf(await html(two, pageId)).map((f) => f.at)).toEqual([2, 9]);
    const cleared = edit(start, { type: 'instance.setProp', ...at, itemId: rows[2].id, field: 'image', value: { assetId: null, alt: '' } });
    const sheet = frames(await html(cleared, pageId));
    expect(sheet).toHaveLength(rows.length - 1);
    expect(sheet.filter((f) => f.large)).toEqual([]);
    expect(sheet[0].first).toBe(true);
  });
});

describe("Mullion's work list", () => {
  it('writes the empty note in the Markdown copy only while there is no work to list', () => {
    const s = kit('mullion-photographer');
    const pageId = pageAt(s, '/');
    const [nodeId] = placed(s, pageId, 'collection');
    const noted = edit(s, { type: 'instance.setProp', owner: { kind: 'page', id: pageId }, nodeId, prop: 'emptyNote', value: 'New work is on its way.' });
    const markdown = documentMarkdown(noted, { kind: 'page', pageId }, '/');
    expect(markdown).toContain('Cold Water');
    expect(markdown).not.toContain('New work is on its way.');
  });
});

describe('the works Mullion’s pictures name', () => {
  it('gives each picture of the interiors’ opening pair its own words and its own project', async () => {
    const s = kit('mullion-interiors');
    const pageId = pageAt(s, '/');
    const [nodeId, node] = placed(s, pageId, 'detail');
    const { image, detail, captionTitle, captionLink, detailTitle, detailLink } = node.props as Record<string, never>;
    const pair = figures(await html(s, pageId)).slice(0, 2);
    expect(pair).toEqual([
      { shows: (image as ImageValue).alt, says: expect.stringMatching(/^Blue Landing /), href: '/projects/blue-landing/' },
      { shows: (detail as ImageValue).alt, says: expect.stringMatching(/^Reading Room /), href: '/projects/reading-room/' }
    ]);
    // The owner swaps the two rooms: every part of each goes with it.
    const owner = { kind: 'page', id: pageId } as const;
    const set = (prop: string, value: unknown): EditOperation => ({ type: 'instance.setProp', owner, nodeId, prop, value });
    const swapped = edit(s, set('image', detail), set('detail', image), set('captionTitle', detailTitle), set('detailTitle', captionTitle), set('captionLink', detailLink), set('detailLink', captionLink));
    const after = figures(await html(swapped, pageId)).slice(0, 2);
    expect(after.map((f) => [f.shows, f.href])).toEqual([[pair[1].shows, pair[1].href], [pair[0].shows, pair[0].href]]);
    // A second picture's work with no page yet keeps its name.
    const unlinked = edit(s, set('detailLink', { type: 'none', target: '' } satisfies LinkValue), set('detailCaption', ''));
    expect(figures(await html(unlinked, pageId))[1]).toEqual({ shows: pair[1].shows, says: 'Reading Room', href: undefined });
  });

  it('leads from the picture on Prints to its series', async () => {
    const s = kit('mullion-photographer');
    const page = await html(s, pageAt(s, '/prints/'));
    const [, node] = placed(s, pageAt(s, '/prints/'), 'captionTitle');
    expect(figures(page)[0]).toEqual({ shows: (node.props.image as ImageValue).alt, says: expect.stringMatching(/^Low Water /), href: '/work/low-water/' });
  });

  it('leads from the twelve days on About to the series they are from', async () => {
    const s = kit('mullion-photographer');
    const page = await html(s, pageAt(s, '/about/'));
    // The picture and its caption are one link.
    expect(page).toMatch(/<a\s[^>]*href="\/work\/low-water\/"[^>]*>\s*<figure[\s\S]*?From Low Water[\s\S]*?<\/figure>/);
  });

  it('opens the kitchen on Materials at full size, and leads to its project beside it', async () => {
    const s = kit('mullion-interiors');
    const page = await html(s, pageAt(s, '/materials/'));
    const plate = /<div class="[^"]*\bstudy__plate\b[\s\S]*?<div class="[^"]*\bstudy__rail\b/.exec(page)![0];
    const links = [...plate.matchAll(/<a\s[^>]*>/g)].map(([a]) => ({ at: a, href: attr(a, 'href') }));
    expect(links).toHaveLength(2);
    // The picture opens itself; only the words beside it lead away.
    expect(links[0].href).not.toContain('/projects/');
    expect(links[1].href).toBe('/projects/the-oak-kitchen/');
    // One closes before the next opens: a link inside a link is taken apart by the browser.
    expect(plate.indexOf('</a>')).toBeLessThan(plate.indexOf(links[1].at));
  });

  it('still leads from Materials to the kitchen’s project in a site made without the sample pictures', async () => {
    const s = kit('mullion-interiors', false);
    const page = await html(s, pageAt(s, '/materials/'));
    expect(page).not.toMatch(/class="[^"]*\bstudy__plate\b/);
    expect(study(page)).toEqual({ hidden: false, projects: ['/projects/the-oak-kitchen/'] });
  });

  it('shows that link when an owner clears everything else, and hides the section once the link goes nowhere', async () => {
    const s = kit('mullion-interiors', false);
    const pageId = pageAt(s, '/materials/');
    const [nodeId] = placed(s, pageId, 'linkLabel');
    const set = (prop: string, value: unknown): EditOperation => ({ type: 'instance.setProp', owner: { kind: 'page', id: pageId }, nodeId, prop, value });
    const alone = edit(s, set('heading', ''), set('lead', ''), set('details', []));
    expect(study(await html(alone, pageId))).toEqual({ hidden: false, projects: ['/projects/the-oak-kitchen/'] });
    expect(study(await html(edit(alone, set('link', { type: 'none', target: '' } satisfies LinkValue)), pageId))).toEqual({ hidden: true, projects: [] });
  });
});
