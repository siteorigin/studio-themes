/**
 * Form & Signal's Services index with the services an owner has, not the three it ships with (siteorigin/studio-themes#376).
 * Each service is a sheet joined to its neighbours. A service just added has only a name and a summary, and takes the
 * field itself, with no empty block beside the filled sheets. Any number of them leaves no gap in a row, and a full row on
 * a wide screen keeps its 4:5:4. The index and a service's own page agree on when it has an example: with a headline or a
 * picture, whoever it was made for.
 *
 * The sheets are measured in Chromium. Without it those tests are skipped, unless `SERVICE_SHEETS_REQUIRE_BROWSER=1` (pull
 * request CI, which installs it in a later step) makes that a failure.
 */
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Browser, Page } from 'playwright';
import type { EditOperation } from '@shared/ops';
import type { Collection, EntryDoc, ImageValue, ProjectState } from '@shared/types';
import { listThemes, registerPacks } from '@catalogue/index';
import { entryRoute } from '@shared/collections';
import { applyOperations } from '@pipeline/apply';
import { generateProject } from '@generator/index';
import { renderSitePages } from '@builder-scripts/packs/previews';
import { THEMES } from '@themes/index';
import { starterProject } from '../scripts/capture-project';
import { sampleFiles } from '../shared/media';
import { packOf } from '../shared/release';

const root = process.cwd();
const ORIGIN = 'http://rondo-services.local';
const WIDTHS = [390, 767, 768, 1023, 1024, 1280];
const previous = listThemes();
const theme = THEMES.find((t) => t.id === 'rondo')!;
const rondo = packOf(theme, root);

let kit: ProjectState;
let browser: Browser | undefined;
let page: Page | undefined;
let current = '';

const services = (s: ProjectState): Collection => Object.values(s.collections).find((c) => c.settings.route === '/services/')!;
const service = (s: ProjectState, slug: string): EntryDoc => Object.values(services(s).entries).find((e) => e.slug === slug)!;
const edit = (s: ProjectState, ops: EditOperation[]): ProjectState => (ops.length ? applyOperations(s, ops).state : s);

/** A published service, listed after the kit's own, with only what an owner has to give it unless told more. */
const added = (n: number, more: { featuredImage?: string; values?: Record<string, unknown>; title?: string } = {}): EditOperation => ({
  type: 'entry.create',
  collectionId: services(kit).settings.id,
  title: `Added service ${n}`,
  draft: false,
  publishedAt: `2025-12-${String(28 - n).padStart(2, '0')}`,
  excerpt: `What the added service ${n} does, in a sentence.`,
  ...more
});

/** The site with `count` services: the kit's first ones, then added ones with a name and a summary alone. */
function withServices(count: number): ProjectState {
  const own = ['brand-strategy', 'identity-and-visual-system', 'guidelines-and-rollout'];
  const gone = own.slice(count).map((slug): EditOperation => ({ type: 'entry.remove', collectionId: services(kit).settings.id, entryId: service(kit, slug).id }));
  return edit(kit, [...gone, ...Array.from({ length: Math.max(0, count - own.length) }, (_, i) => added(i + 1))]);
}

/** The pages at these addresses, each drawn as the website draws its address (the index, or a service's own page). */
function draw(s: ProjectState, routes: string[]): Promise<string[]> {
  const home = s.pages[s.site.homePageId];
  const pages = routes.map((route, i) => ({ ...home, id: `pg_drawn${i}`, route }));
  return renderSitePages(generateProject(s), { ...s, pages: { ...s.pages, ...Object.fromEntries(pages.map((p) => [p.id, p])) } }, pages.map((p) => p.id));
}

const main = (html: string) => /<main\b[^>]*>([\s\S]*)<\/main>/.exec(html)?.[1] ?? '';
/** Each sheet of the index, by the address it leads to. */
const sheetsIn = (html: string) => new Map([...main(html).matchAll(/<a\b[^>]*\bhref="(\/services\/[^"]+)"[^>]*\bclass="so-card-link[\s\S]*?<\/a>/g)].map((m) => [m[1], m[0]]));

beforeAll(async () => {
  registerPacks([rondo.pack]);
  kit = starterProject('rondo', 'branding-agency').state;
  const { chromium } = await import('playwright');
  try {
    browser = await chromium.launch();
  } catch (err) {
    // PR CI runs `npm test` before it installs Chromium: the measured tests are skipped there and run in a later step.
    if (!String(err).includes("Executable doesn't exist") || process.env.SERVICE_SHEETS_REQUIRE_BROWSER) throw err;
    return;
  }
  const fonts = new Map([...rondo.files].filter(([rel]) => rel.startsWith('fonts/')).map(([rel, abs]) => [posix.basename(rel), readFileSync(abs)]));
  const images = sampleFiles(rondo.pack.id, theme.media);
  page = await browser.newPage({ deviceScaleFactor: 1, colorScheme: 'light', reducedMotion: 'reduce' });
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) return route.abort();
    const file = posix.basename(url.pathname);
    if (file === 'page.html') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: current });
    if (fonts.has(file)) return route.fulfill({ contentType: 'font/woff2', body: fonts.get(file)! });
    return images.has(file) ? route.fulfill({ path: images.get(file)! }) : route.abort();
  });
});
afterAll(async () => {
  await browser?.close();
  registerPacks(previous);
});

interface Sheet {
  title: string;
  /** How many headings it has, and its words as read. */
  headings: number;
  text: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** How far anything in it runs past its edge. */
  over: number;
  /** The parts of it that show nothing, the quarter circle aside. */
  empty: string[];
  /** The foot's top edge, and how far down what stands over it reaches: the picture, or the ground its last words are on. */
  foot: number;
  reach: number;
  /** How its picture is fitted to its frame, where it has one. */
  picture: string | null;
  /** The ground its title stands on, with that ground's edges; the quarter circle's colour. */
  ground: { color: string; top: number; bottom: number };
  quarter: string;
}
interface Index {
  left: number;
  right: number;
  overflow: number;
  /** The fonts and pictures that did not load, without which nothing here is measured as a visitor sees it. */
  missing: string[];
  sheets: Sheet[];
}

/** Opens a page at this width, its fonts and pictures in place. */
async function open(html: string, width: number): Promise<void> {
  current = html;
  await page!.setViewportSize({ width, height: 900 });
  await page!.goto(`${ORIGIN}/page.html`, { waitUntil: 'load' });
  await page!.evaluate('document.fonts.ready.then(() => undefined)');
  await page!.evaluate(`Promise.all([...document.images].map((img) => { img.loading = 'eager'; return img.decode().catch(() => null); }))`);
}

/** What of `scope` shows nothing though it takes up room, as a function for the page. */
const EMPTY = `(scope, but) => [...scope.querySelectorAll('*')].filter((el) => {
  const b = el.getBoundingClientRect();
  return el !== but && !el.closest('svg, img') && !el.textContent.trim() && !el.querySelector('img') && b.width >= 1 && b.height >= 1;
}).map((el) => el.className + ' ' + Math.round(el.getBoundingClientRect().height) + 'px')`;

/** The index laid out at this width. */
async function layOut(html: string, width: number): Promise<Index> {
  await open(html, width);
  return (await page!.evaluate(`(() => {
    const empty = ${EMPTY};
    const sheets = [...document.querySelectorAll('main a.so-card-link')];
    const list = sheets[0].parentElement.getBoundingClientRect();
    const clear = 'rgba(0, 0, 0, 0)';
    return {
      left: list.left, right: list.right,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      missing: [...[...document.fonts].filter((f) => f.status === 'error').map((f) => f.family), ...[...document.querySelectorAll('main img')].filter((i) => !i.naturalWidth).map((i) => i.src)],
      sheets: sheets.map((sheet) => {
        const r = sheet.getBoundingClientRect();
        const title = sheet.querySelector('h2');
        const foot = sheet.lastElementChild;
        const quarter = foot.firstElementChild;
        const img = sheet.querySelector('img');
        let ground = title;
        while (ground !== sheet && getComputedStyle(ground).backgroundColor === clear) ground = ground.parentElement;
        const g = ground.getBoundingClientRect();
        const last = [...sheet.querySelectorAll('h2, p, img')].filter((el) => !foot.contains(el)).at(-1);
        return {
          title: title.textContent, headings: sheet.querySelectorAll('h2').length, text: sheet.textContent.replace(/\\s+/g, ' ').trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom, over: sheet.scrollWidth - sheet.clientWidth,
          empty: empty(sheet, quarter),
          foot: foot.getBoundingClientRect().top, reach: (last === img ? img : last.parentElement).getBoundingClientRect().bottom, picture: img && getComputedStyle(img).objectFit,
          ground: { color: getComputedStyle(ground).backgroundColor, top: g.top, bottom: g.bottom }, quarter: getComputedStyle(quarter).backgroundColor
        };
      })
    };
  })()`)) as Index;
}

/** The sheets by row, top to bottom. */
function rowsOf(index: Index): Sheet[][] {
  const rows: Sheet[][] = [];
  for (const s of index.sheets) {
    const row = rows.at(-1);
    if (row && Math.abs(row[0].top - s.top) < 1) row.push(s);
    else rows.push([s]);
  }
  return rows;
}

describe('Form & Signal’s joined service sheets', () => {
  it.for([1, 2, 3, 4, 5, 6, 7])('leave no gap and no empty block with %i services at any width', async (count, ctx) => {
    if (!page) return ctx.skip();
    const [html] = await draw(withServices(count), ['/services/']);
    for (const width of WIDTHS) {
      const index = await layOut(html, width);
      const at = `${count} at ${width}px`;
      expect(index.sheets, at).toHaveLength(count);
      expect(index.overflow, at).toBeLessThanOrEqual(0);
      expect(index.missing, at).toEqual([]);
      const across = width < 768 ? 1 : width < 1024 ? 2 : 3;
      const rows = rowsOf(index);
      expect(rows.map((r) => r.length), at).toEqual([...Array<number>(Math.floor(count / across)).fill(across), ...(count % across ? [count % across] : [])]);
      for (const [i, row] of rows.entries()) {
        // Edge to edge across the list, each sheet touching the next, all of one height, and the next row right under.
        expect(row[0].left, at).toBeCloseTo(index.left, 0);
        expect(row.at(-1)!.right, at).toBeCloseTo(index.right, 0);
        for (const [j, s] of row.entries()) {
          if (j) expect(s.left, `${at}: ${s.title}`).toBeCloseTo(row[j - 1].right, 0);
          expect(s.bottom, `${at}: ${s.title}`).toBeCloseTo(row[0].bottom, 0);
          expect(s.empty, `${at}: ${s.title}`).toEqual([]);
          expect(s.over, `${at}: ${s.title}`).toBeLessThanOrEqual(0);
          expect(s.reach, `${at}: ${s.title}`).toBeCloseTo(s.foot, 0);
        }
        if (i) expect(row[0].top, at).toBeCloseTo(rows[i - 1][0].bottom, 0);
        // A full row on a wide screen is 4:5:4; a short one is shared evenly.
        const wide = row.map((s) => s.right - s.left);
        const share = row.length === 3 ? [4 / 13, 5 / 13, 4 / 13] : row.map(() => 1 / row.length);
        for (const [j, w] of wide.entries()) expect(w, `${at}: ${row[j].title}`).toBeCloseTo(share[j] * (index.right - index.left), 0);
      }
    }
  });

  // Added after two services it is the third sheet of a wide row and alone on a tablet's second; after three it stands
  // beside a filled one there, and alone on a wide screen's second row.
  it.for([2, 3])('set a service with only a name and a summary on the field, down to its quarter circle, after %i others', async (others, ctx) => {
    if (!page) return ctx.skip();
    const [html] = await draw(edit(withServices(others), [added(1)]), ['/services/']);
    for (const width of WIDTHS) {
      const { sheets } = await layOut(html, width);
      const plain = sheets.find((x) => x.title === 'Added service 1')!;
      expect(plain.text, `${width}px`).toBe('Added service 1 What the added service 1 does, in a sentence. See the service');
      expect(plain.ground.color, `${width}px`).toBe(plain.quarter);
      expect(plain.ground.top, `${width}px`).toBeCloseTo(plain.top, 0);
      expect(plain.ground.bottom, `${width}px`).toBeCloseTo(plain.foot, 0);
      expect(plain.picture, `${width}px`).toBeNull();
      expect(sheets.find((x) => x.title === 'Brand strategy')!.ground.color, `${width}px`).not.toBe(plain.quarter);
    }
  });

  it('fill the room over the foot with an example picture that has no line under it, or with a cover', async (ctx) => {
    if (!page) return ctx.skip();
    const s = edit(withServices(2), [added(1, { featuredImage: service(kit, 'brand-strategy').featuredImage! })]);
    const [html] = await draw(s, ['/services/']);
    for (const width of WIDTHS) {
      const { sheets } = await layOut(html, width);
      for (const title of ['Identity and visual system', 'Added service 1']) {
        const sheet = sheets.find((x) => x.title === title)!;
        const at = `${title} at ${width}px`;
        expect(sheet.picture, at).toBe('cover');
        expect(sheet.reach, at).toBeCloseTo(sheet.foot, 0);
        expect(sheet.empty, at).toEqual([]);
        expect(sheet.headings, at).toBe(1);
      }
    }
  });

  it('take a Grow the owner sets on them all', async (ctx) => {
    if (!page) return ctx.skip();
    const [html] = await draw(kit, ['/services/']);
    const sheet = /<a\b[^>]*\bclass="so-card-link ([^\s"]+)/.exec(main(html))![1];
    const { sheets, left, right } = await layOut(html.replace('</head>', `<style>.${sheet} { flex-grow: 1; }</style></head>`), 1280);
    for (const s of sheets) expect(s.right - s.left, s.title).toBeCloseTo((right - left) / 3, 0);
  });
});

describe('Form & Signal’s example of a service', () => {
  const HEADLINE = 'A headline of its own';
  const CREDIT = 'Made for a client of its own';
  const TEXT = 'Words that explain the example.';
  const NONE: ImageValue = { assetId: null, alt: '' };

  it.for([
    ['with a cover to fall back on', true],
    ['with no cover', false]
  ] as const)('shows on the index and on the service’s page alike, %s', async ([, covered]) => {
    const cover = service(kit, 'brand-strategy').featuredImage!;
    const picture = service(kit, 'identity-and-visual-system').values!.sampleImage as ImageValue;
    expect(picture.assetId).not.toBe(cover);
    const cases: Array<[string, Record<string, unknown>, { line: boolean; picture: boolean }]> = [
      ['headline, text and credit', { sampleHeading: HEADLINE, sampleText: TEXT, sampleCredit: CREDIT }, { line: true, picture: false }],
      ['headline', { sampleHeading: HEADLINE, sampleCredit: '' }, { line: true, picture: false }],
      ['picture and credit', { sampleImage: picture, sampleCredit: CREDIT }, { line: false, picture: true }],
      ['picture', { sampleImage: picture }, { line: false, picture: true }],
      ['both', { sampleHeading: HEADLINE, sampleImage: picture, sampleText: TEXT, sampleCredit: CREDIT }, { line: true, picture: true }],
      ['credit', { sampleCredit: CREDIT }, { line: false, picture: false }],
      ['text', { sampleText: TEXT }, { line: false, picture: false }],
      ['blank headline', { sampleHeading: '   ', sampleImage: NONE, sampleCredit: CREDIT }, { line: false, picture: false }],
      ['nothing', {}, { line: false, picture: false }]
    ];
    const s = edit(kit, cases.map(([title, values], i) => added(i + 1, { title, values, ...(covered ? { featuredImage: cover } : {}) })));
    const c = services(s);
    const routes = cases.map(([title]) => entryRoute(c, Object.values(c.entries).find((e) => e.title === title)!)!);
    const [index, ...pages] = await draw(s, ['/services/', ...routes]);
    const sheets = sheetsIn(index);
    for (const [i, [title, values, example]] of cases.entries()) {
      const shows = (html: string) => ({ line: html.includes(HEADLINE), picture: html.includes(picture.assetId!), cover: html.includes(cover) });
      const any = example.line || example.picture;
      const expected = { ...example, cover: covered && !any };
      const sheet = sheets.get(routes[i])!;
      expect(shows(sheet), `${title}: index`).toEqual(expected);
      // The page's own content, without the way on to the next service.
      const own = main(pages[i]).split(/<nav\b/)[0];
      expect(shows(own), `${title}: page`).toEqual(expected);
      // Whose it is and the text are the page's alone. The credit stands once, after an example; the text under a headline.
      for (const words of [CREDIT, TEXT]) expect(sheet, `${title}: index`).not.toContain(words);
      expect(own.split(CREDIT).length - 1, `${title}: credit`).toBe(values.sampleCredit && any ? 1 : 0);
      if (values.sampleCredit && any) expect(own.indexOf(CREDIT), `${title}: credit`).toBeGreaterThan(Math.max(own.indexOf(HEADLINE), own.indexOf(picture.assetId!)));
      expect(own.includes(TEXT), `${title}: text`).toBe(!!values.sampleText && example.line);
      // Nothing on the page is kept open around an example or a cover that is not there.
      if (!page) continue;
      await open(pages[i], 1280);
      expect(await page.evaluate(`(${EMPTY})(document.querySelector('main article'))`), `${title}: page`).toEqual([]);
    }
  });

  it('is described to the owner by where it shows', () => {
    const fields = services(kit).settings.fields as Record<string, { description?: string }>;
    const both = /on the service’s page and on its sheet on the Services index/;
    expect(fields.sampleHeading.description).toMatch(both);
    expect(fields.sampleHeading.description).toMatch(/With no headline or picture there is no example: both show the service’s featured image/);
    expect(fields.sampleImage.description).toMatch(both);
    expect(fields.sampleImage.description).toMatch(/in place of the service’s featured image/);
    expect(fields.sampleText.description).toMatch(/under the example’s headline on the service’s page only/);
    expect(fields.sampleCredit.description).toMatch(/on the service’s page only\. It needs a headline or a picture/);
  });
});
