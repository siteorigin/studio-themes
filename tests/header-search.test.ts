/**
 * Search from the header (siteorigin/studio-themes#394), in a browser and in every theme: the author's Search layout
 * decides whether the search link leads to the search page or opens search over the page the visitor is on. Each theme's
 * own header runs on a small generated site, a school's in English, with Arabic pages that have a header and a search
 * page of their own and a Hebrew one that shares the site's, and the site's real styles, language settings and search
 * index. A case picks the header's settings as it opens a page. The themes run side by side, each case in a browser
 * profile of its own.
 */
import { afterAll, beforeAll, describe, expect, it, type TestContext } from 'vitest';
import { readFileSync } from 'node:fs';
import type { Browser, BrowserContext, Locator, Page } from 'playwright';
import type { ComponentDefinition, GraphNode, PageDoc } from '@shared/types';
import { propRuleState } from '@shared/prop-rules';
import { listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { installComponent, makeInstance } from '@engine/install';
import { generateProject } from '@generator/index';
import { ADOPTED_COMPONENTS, THEMES } from '@themes/index';
import { packOf } from '../shared/release';
import { type BrowserSite, browserSite } from './helpers/generated-site';

const root = process.cwd();
const ORIGIN = 'http://header-search.local';
const previous = listThemes();
/** Where a missing browser fails rather than skips (CI's Chromium step). */
const REQUIRED = process.env.HEADER_SEARCH_REQUIRE_BROWSER === '1';
interface Settings {
  showSearch?: boolean;
  searchLayout?: string;
  searchSide?: string;
  searchTop?: string;
  sticky?: boolean;
  notice?: string;
}
const NOTICE = 'The studio is closed on Monday.';

/** The site's pages: two courses share a title, more pages say "course" than the header lists, and one is hidden from search. */
const PAGES: Array<{ route: string; title: string; heading: string; language?: string; hidden?: boolean }> = [
  { route: '/', title: 'Home', heading: 'Riverside School' },
  { route: '/guide/', title: 'Choosing a class', heading: 'Choosing a class' },
  { route: '/spring/watercolour/', title: 'Watercolour course', heading: 'Six mornings from March' },
  { route: '/autumn/watercolour/', title: 'Watercolour course', heading: 'Six evenings from September' },
  { route: '/printmaking/', title: 'Printmaking course', heading: 'Lino and drypoint' },
  { route: '/pottery/', title: 'Pottery course', heading: 'Hand building' },
  { route: '/drawing/', title: 'Drawing course', heading: 'From the figure' },
  { route: '/weaving/', title: 'Weaving course', heading: 'On a table loom' },
  { route: '/bookbinding/', title: 'Bookbinding', heading: 'A one-day course' },
  { route: '/teachers/', title: 'Teachers only course', heading: 'Marking scheme', hidden: true },
  { route: '/search/', title: 'Search', heading: '' },
  { route: '/ar/', title: 'الرئيسية', heading: 'مدرسة Riverside', language: 'ar' },
  { route: '/ar/guide/', title: 'اختيار دورة', heading: 'اختيار دورة', language: 'ar' },
  { route: '/ar/search/', title: 'بحث', heading: '', language: 'ar' },
  { route: '/he/guide/', title: 'בחירת קורס', heading: 'בחירת קורס', language: 'he' }
];

let browser: Browser | undefined;
beforeAll(async () => {
  const { chromium } = await import('playwright');
  try {
    browser = await chromium.launch();
  } catch (err) {
    // Without `npx playwright install chromium` the browser tests are skipped.
    if (REQUIRED || !String(err).includes("Executable doesn't exist")) throw err;
  }
});
afterAll(() => browser?.close());

/** The school's site in a theme, its header's search on, with any other settings of the header given. */
async function school(theme: string, own: Record<string, unknown> = {}): Promise<BrowserSite> {
  registerPacks([packOf(THEMES.find((t) => t.id === theme)!, root).pack]);
  let pages: PageDoc[];
  let files: Map<string, string>;
  try {
    const state = createStarterState('blank', 'Riverside School', false, theme);
    const place = (id: string, props: Record<string, unknown>) => makeInstance(state.components[installComponent(state, id, theme)], props);
    const home = state.pages[state.site.homePageId];
    pages = PAGES.map(({ route, title, heading, language, hidden }, i): PageDoc => {
      const nodes: GraphNode[] = heading ? [place('content.text', { heading, headingLevel: 'h1', body: [{ type: 'p', spans: [{ text: `${title}: ${heading}.` }] }] })] : [place('site.search', { headingLevel: 'h1' })];
      return {
        ...(route === '/' ? home : { ...structuredClone(home), id: `pg_school${i}` }),
        title,
        route,
        // The Arabic pages are the English ones' other versions, so each language has its own search page.
        ...(language === 'ar' || PAGES.some((p) => p.route === `/ar${route}`) ? { translationKey: `t${route.replace(/^\/ar\//, '/').replace(/\W/g, '')}` } : {}),
        ...(language ? { language } : {}),
        ...(hidden ? { seo: { ...home.seo, searchHidden: true } } : {}),
        rootIds: nodes.map((n) => n.id),
        nodes: Object.fromEntries(nodes.map((n) => [n.id, n]))
      };
    });
    state.pages = Object.fromEntries(pages.map((p) => [p.id, p]));
    state.site.pageOrder = pages.map((p) => p.id);
    const shell = state.site.shell.header;
    const header = shell.nodes[shell.rootIds[0]];
    if (header.kind !== 'instance') throw new Error('The header is no placement.');
    const link = (id: string, label: string, target: string) => ({ id, label, link: { type: 'url', target: `https://example.com/${target}` } });
    Object.assign(header.props, {
      showSearch: true,
      links: [link('l1', 'Classes', 'classes'), link('l2', 'Teachers', 'teachers'), link('l3', 'Visit', 'visit')],
      ...own
    });
    const arabic = { ...structuredClone(header), id: 'n_arabicheader', language: 'ar' } as GraphNode;
    shell.nodes[arabic.id] = arabic;
    shell.rootIds.push(arabic.id);
    files = new Map(generateProject(state));
  } finally {
    registerPacks(previous);
  }
  return browserSite(files, pages, {
    speaks: Object.fromEntries(PAGES.filter((p) => p.language).map((p) => [p.route, { lang: p.language!, dir: 'rtl' as const }])),
    edit: (path, source) => {
      // Each case's settings, in place of those the site was generated with.
      if (path === 'src/routes/+layout.svelte') return source.replace(/\b(showSearch|searchLayout|searchSide|searchTop|sticky|notice)=\{([^{}]*)\}/g, '$1={globalThis.__soHeader?.$1 ?? $2}');
      // A case can hold the index back, or have it fail to load.
      if (path.endsWith('/site-search.js')) return source.replace("return import('./search-index.js')", "return (globalThis.__soIndex?.() ?? Promise.resolve()).then(() => import('./search-index.js'))");
      return source;
    }
  });
}

// The packs are registered for the whole process, and a build takes every core, so the sites are made one at a time.
let making: Promise<unknown> = Promise.resolve();
const made = (theme: string, own?: Record<string, unknown>): Promise<BrowserSite> => {
  const site = making.then(() => school(theme, own));
  making = site.catch(() => {});
  return site;
};

const DIALOG = 'dialog.so-header__finder';
const ROWS = `${DIALOG} ol li a`;
const themes = THEMES.map((t) => t.id).filter((id) => !ADOPTED_COMPONENTS[id]);

/** One visitor to the site: a browser profile and a page, and what a case does with them. */
class Visit {
  private settings: Settings = {};
  private constructor(
    readonly page: Page,
    readonly context: BrowserContext
  ) {}

  static async start(site: BrowserSite, scripts = true): Promise<Visit> {
    const context = await browser!.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', javaScriptEnabled: scripts });
    const page = await context.newPage();
    const visit = new Visit(page, context);
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== ORIGIN) return route.abort();
      if (url.pathname === '/app.js') return route.fulfill({ contentType: 'text/javascript', body: site.script });
      if (!(url.pathname in site.routes)) return route.abort();
      const said = `<script>globalThis.__soHeader = ${JSON.stringify(visit.settings)}</script>`;
      const body = scripts ? site.html.replace('<head>', `<head>${said}`) : await site.still(url.pathname, { __soHeader: visit.settings });
      return route.fulfill({ contentType: 'text/html; charset=utf-8', body });
    });
    return visit;
  }

  /** Opens a page with the header set as asked, long enough to scroll. */
  async open(path: string, settings: Settings): Promise<void> {
    this.settings = settings;
    await this.page.goto(ORIGIN + path);
    await this.arrive(path);
    await this.page.evaluate(() => document.querySelector('main')!.insertAdjacentHTML('beforeend', Array.from({ length: 120 }, (_, i) => `<p id="line-${i + 1}">Line ${i + 1}</p>`).join('')));
  }
  arrive = (path: string) => this.page.waitForSelector(`html[data-settled="${path}"], html[data-settled="${path.replace(/\/$/, '')}"]`);
  resize = (width: number, height: number) => this.page.setViewportSize({ width, height });
  shortcut = () => this.page.keyboard.press('ControlOrMeta+k');
  press = (key: string) => this.page.keyboard.press(key);
  isOpen = () => this.page.evaluate((d) => !!document.querySelector<HTMLDialogElement>(d)?.open, DIALOG);
  says = () => this.page.locator(`${DIALOG} [role="status"]`).innerText();
  /** Waits for the panel to say something else than it did, and gives what. */
  async saysNext(was: string): Promise<string> {
    await this.page.waitForFunction(([d, w]) => document.querySelector<HTMLElement>(`${d} [role="status"]`)!.innerText !== w, [DIALOG, was]);
    return this.says();
  }
  /** Types words into the box, in place of any there, and waits for their matches. */
  async find(words: string): Promise<string[]> {
    await this.page.locator(`${DIALOG} input`).fill(words);
    await this.page.waitForFunction(([d, w]) => document.querySelector(`${d} ol`)?.getAttribute('aria-label')?.includes(w), [DIALOG, words]);
    return this.paths(ROWS);
  }
  paths = (links: string) => this.page.locator(links).evaluateAll((els) => els.map((a) => new URL((a as HTMLAnchorElement).href).pathname));
  /** The place of the focused match in the list; -1 in the box. */
  at = () =>
    this.page.evaluate(([d, rows]) => (document.activeElement === document.querySelector(`${d} input`) ? -1 : [...document.querySelectorAll(rows)].indexOf(document.activeElement!)), [DIALOG, ROWS]);
  scrolled = () => this.page.evaluate(() => [scrollX, scrollY]);
  /** The line of the page level with the middle of the window. */
  reading = () => this.page.evaluate(() => [...document.querySelectorAll('main > p')].find((p) => p.getBoundingClientRect().bottom > innerHeight / 2)?.textContent);
  box = (selector: string) => this.page.locator(selector).first().evaluate((el) => (({ left, right, top, bottom, width, height }) => ({ left, right, top, bottom, width, height }))(el.getBoundingClientRect()));
  /** Marks the element a case opens the search from, to tell whether the focus comes back to that one. */
  mark = (el: Locator) => el.evaluate((node) => ((node as HTMLElement).dataset.opener = 'yes'));
  isBack = () => this.page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.opener === 'yes');
  hold = () => this.page.evaluate(() => void ((globalThis as { __soIndex?: unknown }).__soIndex = () => new Promise((done) => ((globalThis as { __soLetGo?: unknown }).__soLetGo = done))));
  letGo = () =>
    this.page.evaluate(() => {
      const w = globalThis as { __soIndex?: unknown; __soLetGo?: () => void };
      w.__soIndex = undefined;
      w.__soLetGo?.();
    });
}

describe.concurrent.each(themes)('%s', { timeout: 90_000 }, (theme) => {
  let site: BrowserSite;
  beforeAll(async () => {
    if (browser) site = await made(theme);
  }, 300_000);
  const visitor =
    (run: (visit: Visit) => Promise<void>, scripts = true) =>
    async (ctx: TestContext): Promise<void> => {
      if (!browser) return ctx.skip();
      const visit = await Visit.start(site, scripts);
      try {
        await run(visit);
      } finally {
        await visit.context.close();
      }
    };

  it('leads to the search page in the visitor’s language unless a layout is chosen', visitor(async (v) => {
    for (const [path, search] of [['/guide/', '/search/'], ['/ar/guide/', '/ar/search/'], ['/he/guide/', '/search/']]) {
      await v.open(path, {});
      expect(await v.page.locator(DIALOG).count()).toBe(0);
      await v.page.locator('a.so-header__search').first().click();
      await v.arrive(search);
    }
    // With search off there is neither the link nor the search it would open.
    await v.open('/guide/', { showSearch: false, searchLayout: 'quick' });
    expect(await v.page.locator(`${DIALOG}, a.so-header__search`).count()).toBe(0);
  }));

  it('leads to the search page in every layout without scripts', visitor(async (v) => {
    for (const searchLayout of ['quick', 'side', 'top'])
      for (const [path, search] of [['/guide/', '/search/'], ['/ar/guide/', '/ar/search/']]) {
        (v as unknown as { settings: Settings }).settings = { searchLayout };
        await v.page.goto(ORIGIN + path);
        expect(await v.page.locator(DIALOG).isVisible()).toBe(false);
        await v.page.locator('a.so-header__search').first().click();
        await v.page.waitForURL((url) => url.pathname.replace(/\/?$/, '/') === search);
      }
  }, false));

  it('finds the search page’s first matches over the page, and closes back to the same line', visitor(async (v) => {
    await v.open('/guide/', { searchLayout: 'quick' });
    await v.mark(v.page.locator('a.so-header__search').first());
    await v.page.evaluate(() => scrollTo(0, 1500));
    const [line, place] = [await v.reading(), await v.scrolled()];
    expect(place[1]).toBe(1500);
    await v.shortcut();
    expect([await v.isOpen(), await v.at()]).toEqual([true, -1]);
    // The page holds still behind the panel.
    expect(await v.page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).toBe('hidden');
    const here = await v.find('course');
    expect(here).toHaveLength(5);
    // Two pages with one title are told apart by where they are, to the eye and to a screen reader.
    const same = await v.page.locator(ROWS).evaluateAll((els) => els.filter((a) => a.textContent === 'Watercolour course').map((a) => document.getElementById(a.getAttribute('aria-describedby')!)!.innerText));
    expect(same.map((s) => s.replace(/\/$/, '')).sort()).toEqual(['/autumn/watercolour', '/spring/watercolour']);

    // The arrows go from the box down the matches and back, and Home and End to the first match and the last link.
    const went: number[] = [];
    for (const key of ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'Home', 'ArrowUp']) {
      await v.press(key);
      went.push(await v.at());
    }
    expect(went).toEqual([0, 1, 2, 1, 0, -1]);
    await v.press('ArrowDown');
    await v.press('End');
    expect(await v.page.evaluate(() => document.activeElement?.getAttribute('href'))).toMatch(/\?q=course$/);

    // Escape closes it with words still in the box; the close button does the same.
    for (const close of [() => v.press('Escape'), () => v.page.locator(`${DIALOG} button[type="button"]`).click()]) {
      if (!(await v.isOpen())) await v.shortcut();
      await close();
      expect([await v.isOpen(), await v.isBack(), await v.reading(), await v.scrolled()]).toEqual([false, true, line, place]);
      expect(await v.page.evaluate(() => document.documentElement.style.overflow)).toBe('');
      expect(new URL(v.page.url()).pathname).toBe('/guide/');
    }

    await v.page.goto(`${ORIGIN}/search/?q=course`);
    await v.page.waitForSelector('main ol li');
    expect((await v.paths('main ol a')).slice(0, 5)).toEqual(here);
  }));

  it('finds what the search page finds: its language first, and nothing hidden from search', visitor(async (v) => {
    for (const [path, words, first] of [['/guide/', 'riverside', '/'], ['/ar/guide/', 'riverside', '/ar/']]) {
      await v.open(path, { searchLayout: 'quick' });
      await v.shortcut();
      expect(await v.find(words), path).toEqual([first]);
    }
    await v.open('/guide/', { searchLayout: 'quick' });
    await v.shortcut();
    await v.page.locator(`${DIALOG} input`).fill('marking scheme');
    await v.page.waitForFunction((d) => document.querySelector<HTMLElement>(`${d} [role="status"]`)!.innerText.includes('marking scheme'), DIALOG);
    expect(await v.page.locator(ROWS).count()).toBe(0);
    // Themes whose search page leaves itself out of its list leave it out here too.
    await v.page.locator(`${DIALOG} input`).fill('search');
    await v.page.waitForFunction((d) => document.querySelector<HTMLElement>(`${d} [role="status"]`)!.innerText.includes('“search”'), DIALOG);
    const here = await v.paths(ROWS);
    await v.page.goto(`${ORIGIN}/search/?q=search`);
    await v.page.waitForFunction(() => document.querySelector<HTMLElement>('main [role="status"]')!.innerText.includes('“search”'));
    expect(here).toEqual(await v.paths('main ol a'));
  }));

  it('takes the words and the language to the search page', visitor(async (v) => {
    for (const [path, search, words] of [['/guide/', '/search/', 'watercolour & ink'], ['/ar/guide/', '/ar/search/', 'دورة'], ['/he/guide/', '/search/', 'קורס']])
      for (const go of ['Enter', 'link']) {
        await v.open(path, { searchLayout: 'side' });
        await v.shortcut();
        await v.page.keyboard.type(words);
        if (go === 'Enter') await v.press('Enter');
        else await v.page.locator(`${DIALOG} a[href*="?q="]`).click();
        await v.arrive(search);
        expect(new URL(v.page.url()).searchParams.get('q'), `${path} ${go}`).toBe(words);
        expect(await v.page.locator(DIALOG).count()).toBe(0);
        expect(await v.page.evaluate(() => document.documentElement.style.overflow)).toBe('');
      }
  }));

  it('opens a match in its place, and leaves a link opened elsewhere alone', visitor(async (v) => {
    await v.open('/guide/', { searchLayout: 'quick' });
    const aside = async (link: Locator) => {
      const [tab] = await Promise.all([v.context.waitForEvent('page'), link.click({ modifiers: ['ControlOrMeta'] })]);
      await tab.close();
    };
    await aside(v.page.locator('a.so-header__search').first());
    expect(await v.isOpen()).toBe(false);
    await v.shortcut();
    await v.find('pottery');
    await aside(v.page.locator(ROWS).first());
    expect([await v.isOpen(), new URL(v.page.url()).pathname]).toEqual([true, '/guide/']);
    // A press on the way to another page closes the search there and then, however long that page takes to come.
    await v.page.evaluate(() => void ((globalThis as { __soHoldNext?: boolean }).__soHoldNext = true));
    await v.page.locator(`${DIALOG} a[href*="?q="]`).click();
    await v.page.waitForSelector('html[data-settled="held"]');
    expect(await v.isOpen()).toBe(false);
    await v.shortcut();
    await v.find('pottery');
    // Enter on a match opens it, as a press does.
    await v.page.locator(`${DIALOG} input`).focus();
    await v.press('ArrowDown');
    await v.press('Enter');
    await v.arrive('/pottery/');
    expect(await v.isOpen()).toBe(false);
    // The next page starts a search of its own, and Back leaves none open behind it.
    await v.shortcut();
    expect(await v.page.locator(`${DIALOG} input`).inputValue()).toBe('');
    await v.page.goBack();
    await v.arrive('/guide/');
    expect([await v.isOpen(), await v.page.evaluate(() => document.documentElement.style.overflow)]).toEqual([false, '']);
  }));

  it('closes when Back goes to another part of the page', visitor(async (v) => {
    await v.open('/guide/', { searchLayout: 'quick' });
    await v.page.evaluate(() => document.querySelector('main')!.insertAdjacentHTML('afterbegin', '<a id="jump" href="#line-90">Down</a>'));
    await v.page.locator('#jump').click();
    await v.shortcut();
    await v.find('pottery');
    await v.page.goBack();
    await v.page.waitForFunction((d) => !document.querySelector<HTMLDialogElement>(d)!.open, DIALOG);
    expect(await v.page.evaluate(() => [location.hash, document.documentElement.style.overflow])).toEqual(['', '']);
  }));

  it('tells an empty box, a slow search, no match and a failed search apart', visitor(async (v) => {
    await v.open('/guide/', { searchLayout: 'quick' });
    await v.hold();
    await v.shortcut();
    const empty = await v.says();
    expect(empty).toBe('Type a word or phrase to search for.');
    await v.press('Enter');
    expect([await v.isOpen(), await v.says()]).toEqual([true, empty]);
    await v.page.keyboard.type('zebra');
    const slow = await v.saysNext(empty);
    expect(slow).toBe('Searching…');
    await v.letGo();
    const none = await v.saysNext(slow);
    expect(none).toBe('No pages match “zebra”. Try fewer or different words.');
    expect(await v.page.locator(`${DIALOG} a`).count()).toBe(0);
    await v.page.evaluate(() => void ((globalThis as { __soIndex?: unknown }).__soIndex = () => Promise.reject(new Error('offline'))));
    await v.page.keyboard.type('s');
    await v.page.waitForFunction((d) => document.querySelector<HTMLElement>(`${d} [role="status"]`)!.innerText.startsWith('The search could not load.'), DIALOG);
    // There is still a way to the search page, with the words.
    await v.page.locator(`${DIALOG} a`).click();
    await v.arrive('/search/');
    expect(new URL(v.page.url()).searchParams.get('q')).toBe('zebras');
  }));

  it('searches again after it was closed with a search on its way', visitor(async (v) => {
    await v.open('/guide/', { searchLayout: 'quick' });
    await v.shortcut();
    await v.find('pottery');
    await v.hold();
    await v.page.locator(`${DIALOG} input`).fill('drawing');
    await v.page.waitForFunction((d) => document.querySelector<HTMLElement>(`${d} [role="status"]`)!.innerText === 'Searching…', DIALOG);
    await v.page.locator(`${DIALOG} input`).fill('pottery');
    await v.press('Escape');
    await v.letGo();
    await v.shortcut();
    await v.page.waitForFunction((d) => document.querySelector<HTMLElement>(`${d} [role="status"]`)!.innerText === '1 page matches “pottery”.', DIALOG);
    expect(await v.paths(ROWS)).toEqual(['/pottery/']);
    // An answer that comes after a later one is dropped.
    await v.hold();
    await v.page.locator(`${DIALOG} input`).fill('drawing');
    await v.page.waitForFunction((d) => document.querySelector<HTMLElement>(`${d} [role="status"]`)!.innerText === 'Searching…', DIALOG);
    await v.page.evaluate(() => void ((globalThis as { __soIndex?: unknown }).__soIndex = undefined));
    expect(await v.find('weaving')).toEqual(['/weaving/']);
    await v.letGo();
    await v.page.waitForTimeout(100);
    expect(await v.paths(ROWS)).toEqual(['/weaving/']);
    // Clearing the box clears what was found.
    await v.page.locator(`${DIALOG} input`).fill('');
    await v.page.waitForFunction((d) => document.querySelector<HTMLElement>(`${d} [role="status"]`)!.innerText === 'Type a word or phrase to search for.', DIALOG);
    expect(await v.page.locator(`${DIALOG} a`).count()).toBe(0);
  }));

  it('centres the quick menu, and opens the sidebar from the author’s side, mirrored right to left', visitor(async (v) => {
    for (const width of [1280, 768, 360]) {
      await v.resize(width, 800);
      await v.open('/guide/', { searchLayout: 'quick' });
      await v.shortcut();
      const quick = await v.box(DIALOG);
      expect((quick.left + quick.right) / 2, `quick ${width}`).toBeCloseTo(width / 2, 0);
      // The room it can grow into is level with the middle of the window.
      expect(quick.top, `quick ${width}`).toBeCloseTo(80, 0);
      expect(quick.width, `quick ${width}`).toBeLessThanOrEqual(Math.min(width - 16, 680));
      expect(quick.width, `quick ${width}`).toBeGreaterThanOrEqual(Math.min(width - 48, 400));
      // The Hebrew page shows the site's English header, and its search still opens as a page read right to left does.
      for (const [path, side, edge] of [['/guide/', 'right', 'right'], ['/guide/', 'left', 'left'], ['/ar/guide/', 'right', 'left'], ['/ar/guide/', 'left', 'right'], ['/he/guide/', 'right', 'left']] as const) {
        await v.open(path, { searchLayout: 'side', searchSide: side });
        await v.shortcut();
        const [at, field] = [await v.box(DIALOG), await v.box(`${DIALOG} input`)];
        const where = `${path} ${side} ${width}`;
        expect(edge === 'left' ? at.left : at.right, where).toBe(edge === 'left' ? 0 : width);
        // The page stays in view beside it, the box has room to type in, and the panel runs the height of the window.
        expect(at.width, where).toBeLessThanOrEqual(width - 48);
        expect(field.width, where).toBeGreaterThanOrEqual(180);
        expect([at.top, at.height], where).toEqual([0, 800]);
      }
    }
  }));

  it('speaks the page’s language, also under a header the site shares', visitor(async (v) => {
    for (const [path, language, words, every] of [['/guide/', 'en', 'course', 'View all results'], ['/ar/guide/', 'ar', 'دورة', 'نتائج البحث عن دورة'], ['/he/guide/', 'he', 'קורס', 'תוצאות החיפוש עבור קורס']]) {
      await v.open(path, { searchLayout: 'quick' });
      await v.shortcut();
      await v.find(words);
      const all = v.page.locator(`${DIALOG} a[href*="?q="]`);
      expect((await all.innerText()).replace(/[\u2066-\u2069]/g, ''), path).toBe(every);
      for (const part of [all, v.page.locator(`${DIALOG} [role="status"]`), v.page.locator(`${DIALOG} label`), v.page.locator(`${DIALOG} button[type="button"] > span`)])
        expect(await part.evaluate((el) => [el.closest('[lang]')!.getAttribute('lang'), getComputedStyle(el).direction]), path).toEqual([language, language === 'en' ? 'ltr' : 'rtl']);
      // A match in another language says so, and reads its own way.
      expect(await v.find('pottery'), path).toEqual(['/pottery/']);
      expect(await v.page.locator(`${ROWS} > span`).evaluate((el) => [el.closest('[lang]')!.getAttribute('lang'), getComputedStyle(el).direction]), path).toEqual(['en', 'ltr']);
    }
  }));

  it('keeps the fixed panel to the header, whatever its height, and the site’s name in view', visitor(async (v) => {
    for (const path of ['/guide/', '/ar/guide/', '/he/guide/'])
      for (const width of [1280, 768, 360])
        for (const settings of path === '/he/guide/' ? [{}] : [{}, { notice: NOTICE }, { sticky: false }]) {
          await v.resize(width, 800);
          const where = `${path} ${width} ${JSON.stringify(settings)}`;
          for (const searchTop of ['below', 'cover']) {
            await v.open(path, { searchLayout: 'top', searchTop, ...settings });
            const noticed = (await v.page.locator('header.so-header').innerText()).replace(/\s+/g, ' ').includes('closed on Monday');
            expect(noticed, where).toBe('notice' in settings);
            await v.shortcut();
            const [header, row, brand, panel] = [await v.box('header.so-header'), await v.box('.so-header__inner'), await v.box('.so-header__name'), await v.box(DIALOG)];
            if (searchTop === 'below') {
              expect(panel.top, where).toBeCloseTo(header.bottom, 0);
              expect([panel.left, panel.right], where).toEqual([0, width]);
              // The header grows, and the panel goes down with it.
              await v.page.evaluate(() => ((document.querySelector('.so-header__inner') as HTMLElement).style.minHeight = '200px'));
              await v.page.waitForFunction((d) => Math.abs(document.querySelector(d)!.getBoundingClientRect().top - document.querySelector('header.so-header')!.getBoundingClientRect().bottom) < 1, DIALOG);
            } else {
              // Level with the header's row, or with the navigation's where that has one under the name.
              const [nav, link] = await v.page.locator('.so-header__nav a').first().isVisible() ? [await v.box('.so-header__nav'), await v.box('.so-header__nav a')] : [row, row];
              expect(Math.min(...[row, nav, link].map((r) => Math.abs(panel.top - r.top))), where).toBeLessThan(1);
              // Over a row of links, no part of their words is left showing above it.
              if (link !== row && panel.top >= brand.bottom) expect(link.top, `${where}: the links are covered`).toBeGreaterThanOrEqual(panel.top - 0.5);
              expect(panel.top, where).toBeLessThan(header.bottom);
              // The name is above the panel, or beside it wherever that leaves the panel a comfortable width.
              const beside = Math.max(brand.left, width - brand.right);
              const clear = panel.top >= brand.bottom || panel.right <= brand.left || panel.left >= brand.right;
              if (beside >= 500) expect(clear, `${where}: the name is in view`).toBe(true);
            }
          }
        }
  }));

  it('follows a header that has scrolled away, or stays, down the page', visitor(async (v) => {
    for (const [sticky, searchTop] of [[true, 'below'], [false, 'below'], [false, 'cover']] as const) {
      await v.open('/guide/', { searchLayout: 'top', searchTop, sticky });
      await v.page.evaluate(() => scrollTo(0, 1500));
      const place = await v.scrolled();
      const header = await v.box('header.so-header');
      expect(header.bottom > 0, `sticky ${sticky}`).toBe(sticky);
      await v.shortcut();
      expect((await v.box(DIALOG)).top, `sticky ${sticky}`).toBeCloseTo(Math.max((await v.box('header.so-header')).bottom, 0), 0);
      await v.press('Escape');
      expect(await v.scrolled()).toEqual(place);
    }
  }));

  it('opens from a phone’s header or its menu, and stays above the keyboard, zoomed in or not', visitor(async (v) => {
    await v.resize(390, 780);
    // The part of the window a phone's keyboard leaves in view, which the window itself never hears of.
    await v.page.addInitScript(() => Object.defineProperty(globalThis, 'visualViewport', { value: Object.assign(new EventTarget(), { offsetTop: 0, offsetLeft: 0, width: 390, height: 780, scale: 1 }) }));
    const see = (height: number, scale: number) => v.page.evaluate(([h, s]) => void Object.assign(visualViewport!, { height: h / s, width: 390 / s, scale: s }).dispatchEvent(new Event('resize')), [height, scale]);
    for (const settings of [{ searchLayout: 'quick' }, { searchLayout: 'side' }, { searchLayout: 'top' }, { searchLayout: 'top', searchTop: 'cover' }]) {
      const where = JSON.stringify(settings);
      await v.open('/guide/', settings);
      const link = v.page.locator('a.so-header__search:visible').first();
      const inMenu = !(await link.count());
      const menuOpen = () => v.page.locator('.so-header__nav a').first().isVisible();
      if (inMenu) {
        await v.page.locator('.so-header__toggle').click();
        expect(await menuOpen(), where).toBe(true);
      }
      await v.mark(link);
      await link.click();
      expect(await v.isOpen(), where).toBe(true);
      await v.find('course');
      // The keyboard can also push the part in view down the window.
      await v.page.evaluate(() => void Object.assign(visualViewport!, { offsetTop: 120 }));
      await see(360, 1);
      expect((await v.box(`${DIALOG} input`)).top, where).toBeGreaterThanOrEqual(120);
      expect((await v.box(DIALOG)).bottom, where).toBeLessThanOrEqual(480.5);
      await v.page.evaluate(() => void Object.assign(visualViewport!, { offsetTop: 0 }));
      for (const scale of [1, 2]) {
        await see(360, scale);
        const [panel, field, close, matches] = [await v.box(DIALOG), await v.box(`${DIALOG} input`), await v.box(`${DIALOG} button[type="button"]`), await v.box('.so-header__finder-body')];
        for (const part of [panel, field, close]) expect([part.top >= 0, part.bottom <= 360.5], `${where} ×${scale}`).toEqual([true, true]);
        expect(matches.height, `${where} ×${scale}`).toBeGreaterThanOrEqual(80);
      }
      await see(780, 1);
      if (inMenu) {
        // An input method's own Escape leaves the search and the menu behind it as they are.
        await v.page.locator(`${DIALOG} input`).evaluate((el) => el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true, cancelable: true })));
        expect([await v.isOpen(), await menuOpen()], where).toEqual([true, true]);
      }
      await v.press('Escape');
      expect([await v.isOpen(), await v.isBack()], where).toEqual([false, true]);
      if (inMenu) expect(await menuOpen(), where).toBe(true);
    }
  }));

  it('closes on a press beside the panel, never on one that starts or ends in it', visitor(async (v) => {
    await v.open('/guide/', { searchLayout: 'side' });
    await v.mark(v.page.locator('a.so-header__search').first());
    await v.shortcut();
    const input = await v.box(`${DIALOG} input`);
    const [inside, outside] = [[input.left + 40, input.top + input.height / 2], [100, 500]] as const;
    for (const [from, to] of [[inside, outside], [outside, inside]] as const) {
      await v.page.mouse.move(from[0], from[1]);
      await v.page.mouse.down();
      await v.page.mouse.move(to[0], to[1]);
      await v.page.mouse.up();
      expect(await v.isOpen()).toBe(true);
    }
    await v.page.mouse.click(outside[0], outside[1]);
    expect([await v.isOpen(), await v.isBack()]).toEqual([false, true]);
  }));
});

describe('barrow', () => {
  it('gives the focus back to its search action, whichever form the window shows it in', async (ctx) => {
    if (!browser) return ctx.skip();
    const search = `pg_school${PAGES.findIndex((p) => p.route === '/search/')}`;
    const visit = await Visit.start(await made('barrow', { links: [], ctaLabel: 'Search', ctaStyle: 'search', ctaLink: { type: 'page', target: search } }));
    try {
      await visit.open('/guide/', { searchLayout: 'quick' });
      const shownOpener = () => visit.page.evaluate(() => [...document.querySelectorAll('.so-header__search--folded, .so-header__cta--search')].findIndex((el) => el.checkVisibility({ visibilityProperty: true })));
      for (const [from, to] of [[1280, 390], [390, 1280]]) {
        await visit.resize(from, 780);
        const first = await shownOpener();
        await visit.page.locator('.so-header__search--folded:visible, .so-header__cta--search:visible').first().click();
        expect(await visit.isOpen()).toBe(true);
        await visit.resize(to, 780);
        const then = await shownOpener();
        expect(then, 'the action takes another form').not.toBe(first);
        await visit.press('Escape');
        expect(await visit.page.evaluate(() => [...document.querySelectorAll('.so-header__search--folded, .so-header__cta--search')].indexOf(document.activeElement!)), `${from} to ${to}`).toBe(then);
      }
    } finally {
      await visit.context.close();
    }
  });
});

describe('the settings', () => {
  const headers = [...themes.map((id) => `themes/${id}`), 'scaffold'];
  it.each(headers)('%s offers each only where it does something', (folder) => {
    const manifest = JSON.parse(readFileSync(`${folder}/components/shell.header/component.json`, 'utf8')) as ComponentDefinition;
    const { searchLayout, searchSide, searchTop } = manifest.properties as unknown as Record<string, { default: string; options: Array<{ value: string; label: string }> }>;
    expect([searchLayout.default, searchSide.default, searchTop.default]).toEqual(['page', 'right', 'below']);
    expect(searchLayout.options.map((o) => [o.value, o.label])).toEqual([['page', 'Dedicated page'], ['quick', 'Quick menu'], ['side', 'Sidebar'], ['top', 'Fixed top']]);
    expect(searchSide.options.map((o) => [o.value, o.label])).toEqual([['left', 'Left'], ['right', 'Right']]);
    expect(searchTop.options.map((o) => o.value)).toEqual(['below', 'cover']);
    for (const showSearch of [true, false])
      for (const layout of [undefined, 'page', 'quick', 'side', 'top']) {
        const rules = propRuleState(manifest, { props: { showSearch, ...(layout ? { searchLayout: layout } : {}) } });
        expect(['searchLayout', 'searchSide', 'searchTop'].map((name) => rules.visible(name)), `${showSearch} ${layout}`).toEqual([showSearch, showSearch && layout === 'side', showSearch && layout === 'top']);
      }
  });
});
