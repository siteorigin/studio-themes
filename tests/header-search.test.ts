/**
 * Search from the header (siteorigin/studio-themes#394), in a browser and in every theme: the author's Search layout
 * decides whether the search link leads to the search page or opens search over the page the visitor is on. Each theme's
 * own header runs on a small generated site, a school's in English with Arabic pages beside them, with the site's real
 * styles, language settings and search index. A case picks the header's search settings as it opens a page.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Browser, BrowserContext, Page } from 'playwright';
import type { GraphNode, PageDoc } from '@shared/types';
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
type Settings = { searchLayout?: string; searchSide?: string; searchTop?: string; sticky?: boolean; notice?: string };

/** The site's pages: two courses share a title, and more pages say "course" than the header lists. */
const PAGES: Array<{ route: string; title: string; heading: string; language?: string }> = [
  { route: '/', title: 'Home', heading: 'Riverside School' },
  { route: '/guide/', title: 'Choosing a class', heading: 'Choosing a class' },
  { route: '/spring/watercolour/', title: 'Watercolour course', heading: 'Six mornings from March' },
  { route: '/autumn/watercolour/', title: 'Watercolour course', heading: 'Six evenings from September' },
  { route: '/printmaking/', title: 'Printmaking course', heading: 'Lino and drypoint' },
  { route: '/pottery/', title: 'Pottery course', heading: 'Hand building' },
  { route: '/drawing/', title: 'Drawing course', heading: 'From the figure' },
  { route: '/weaving/', title: 'Weaving course', heading: 'On a table loom' },
  { route: '/bookbinding/', title: 'Bookbinding', heading: 'A one-day course' },
  { route: '/search/', title: 'Search', heading: '' },
  { route: '/ar/', title: 'الرئيسية', heading: 'مدرسة النهر', language: 'ar' },
  { route: '/ar/guide/', title: 'اختيار دورة', heading: 'اختيار دورة', language: 'ar' },
  { route: '/ar/search/', title: 'بحث', heading: '', language: 'ar' }
];

let browser: Browser | undefined;
beforeAll(async () => {
  const { chromium } = await import('playwright');
  try {
    browser = await chromium.launch();
  } catch (err) {
    // Without `npx playwright install chromium` the browser tests are skipped.
    if (!String(err).includes("Executable doesn't exist")) throw err;
  }
});
afterAll(() => browser?.close());

/** The school's site in a theme, its header's search on. */
async function school(theme: string): Promise<BrowserSite> {
  const pack = packOf(THEMES.find((t) => t.id === theme)!, root).pack;
  registerPacks([pack]);
  try {
    const state = createStarterState('blank', 'Riverside School', false, theme);
    const place = (id: string, props: Record<string, unknown>) => makeInstance(state.components[installComponent(state, id, theme)], props);
    const home = state.pages[state.site.homePageId];
    const pages = PAGES.map(({ route, title, heading, language }, i): PageDoc => {
      const nodes: GraphNode[] = heading ? [place('content.text', { heading, headingLevel: 'h1', body: [{ type: 'p', spans: [{ text: `${title}: ${heading}.` }] }] })] : [place('site.search', { headingLevel: 'h1' })];
      return {
        ...(route === '/' ? home : { ...structuredClone(home), id: `pg_school${i}` }),
        title,
        route,
        // The Arabic pages are the English ones' other versions, so each language has its own search page.
        ...(language || PAGES.some((p) => p.route === `/ar${route}`) ? { translationKey: `t${route.replace(/^\/ar\//, '/').replace(/\W/g, '')}` } : {}),
        ...(language ? { language } : {}),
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
      links: [link('l1', 'Classes', 'classes'), link('l2', 'Teachers', 'teachers'), link('l3', 'Visit', 'visit')]
    });
    // The Arabic pages show a header of their own, so it runs right to left as they do.
    const arabic = { ...structuredClone(header), id: 'n_arabicheader', language: 'ar' } as GraphNode;
    shell.nodes[arabic.id] = arabic;
    shell.rootIds.push(arabic.id);
    const speaks = Object.fromEntries(PAGES.filter((p) => p.language).map((p) => [p.route, { lang: 'ar', dir: 'rtl' as const }]));
    return await browserSite(new Map(generateProject(state)), pages, {
      speaks,
      edit: (path, source) => {
        // Each case's settings, in place of those the site was generated with.
        if (path === 'src/routes/+layout.svelte') return source.replace(/\b(searchLayout|searchSide|searchTop|sticky|notice)=\{([^{}]*)\}/g, '$1={globalThis.__soHeader?.$1 ?? $2}');
        // A case can hold the index back, or have it fail to load.
        if (path.endsWith('/site-search.js')) return source.replace("return import('./search-index.js')", "return (globalThis.__soIndex?.() ?? Promise.resolve()).then(() => import('./search-index.js'))");
        return source;
      }
    });
  } finally {
    registerPacks(previous);
  }
}

const DIALOG = 'dialog.so-header__finder';
const themes = THEMES.map((t) => t.id).filter((id) => !ADOPTED_COMPONENTS[id]);

describe.each(themes)('%s', (theme) => {
  let site: BrowserSite;
  let context: BrowserContext | undefined;
  let page: Page;

  beforeAll(async () => {
    if (browser) site = await school(theme);
  }, 60_000);

  beforeEach(async (ctx) => {
    if (!browser) return ctx.skip();
    context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    page = await context.newPage();
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== ORIGIN) return route.abort();
      if (url.pathname === '/app.js') return route.fulfill({ contentType: 'text/javascript', body: site.script });
      if (url.pathname in site.routes) return route.fulfill({ contentType: 'text/html; charset=utf-8', body: site.html });
      return route.abort();
    });
  });
  afterEach(() => context?.close());

  /** Opens a page with the header set as asked, long enough to scroll. */
  async function open(path: string, settings: Settings) {
    await page.addInitScript((s) => ((globalThis as { __soHeader?: unknown }).__soHeader = s), settings);
    await page.goto(ORIGIN + path);
    await page.waitForSelector(`html[data-settled="${path}"]`);
    await page.evaluate(() => document.querySelector('main')!.insertAdjacentHTML('beforeend', Array.from({ length: 120 }, (_, i) => `<p>Line ${i + 1}</p>`).join('')));
  }
  const shortcut = () => page.keyboard.press('ControlOrMeta+k');
  const isOpen = () => page.evaluate((d) => !!document.querySelector<HTMLDialogElement>(d)?.open, DIALOG);
  const said = () => page.locator(`${DIALOG} [role="status"]`).innerText();
  const titles = (list: string) => page.locator(`${list} a`).evaluateAll((els) => els.map((a) => new URL((a as HTMLAnchorElement).href).pathname));
  /** The line of the page level with the middle of the window. */
  const reading = () => page.evaluate(() => [...document.querySelectorAll('main > p')].find((p) => p.getBoundingClientRect().bottom > innerHeight / 2)?.textContent);
  const box = (selector: string) => page.locator(selector).first().evaluate((el) => (({ left, right, top, bottom, width, height }) => ({ left, right, top, bottom, width, height }))(el.getBoundingClientRect()));

  it('leads to the search page unless a layout is chosen', async () => {
    await open('/guide/', {});
    expect(await page.locator(DIALOG).count()).toBe(0);
    await page.locator('a.so-header__search').first().click();
    await page.waitForSelector('html[data-settled="/search/"]');
  });

  it('finds the search page’s first matches over the page, and closes back to the same line', async () => {
    await open('/guide/', { searchLayout: 'quick' });
    await page.evaluate(() => scrollTo(0, 1500));
    const line = await reading();
    await shortcut();
    expect(await isOpen()).toBe(true);
    expect(await page.evaluate(() => document.activeElement?.getAttribute('name'))).toBe('q');
    await page.keyboard.type('course');
    await page.waitForSelector(`${DIALOG} ol li`);
    const here = await titles(`${DIALOG} ol`);
    expect(here).toHaveLength(5);
    // Two pages with one title are told apart by where they are.
    expect(await page.locator(`${DIALOG} ol`).innerText()).toMatch(/\/spring\/watercolour[\s\S]*\/autumn\/watercolour/);

    // Down Arrow from the box goes into the matches, and Up Arrow comes back.
    await page.keyboard.press('ArrowDown');
    expect(await page.evaluate(() => document.activeElement?.closest('li') === document.querySelector('dialog ol li'))).toBe(true);
    await page.keyboard.press('ArrowUp');
    expect(await page.evaluate(() => document.activeElement?.getAttribute('name'))).toBe('q');

    // Escape closes it with words still in the box; the close button does the same.
    for (const close of [() => page.keyboard.press('Escape'), () => page.locator(`${DIALOG} button[type="button"]`).click()]) {
      if (!(await isOpen())) await shortcut();
      await close();
      expect(await isOpen()).toBe(false);
      expect(await reading()).toBe(line);
      expect(await page.evaluate(() => document.activeElement?.matches('a.so-header__search'))).toBe(true);
      expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
      expect(new URL(page.url()).pathname).toBe('/guide/');
    }

    await page.goto(`${ORIGIN}/search/?q=course`);
    await page.waitForSelector('main ol li');
    expect((await titles('main ol')).slice(0, 5)).toEqual(here);
  });

  it('takes the words and the language to the search page', async () => {
    for (const [path, words] of [['/guide/', 'watercolour & ink'], ['/ar/guide/', 'دورة']] as const) {
      const search = path.replace('guide', 'search');
      await open(path, { searchLayout: 'side' });
      await shortcut();
      await page.keyboard.type(words);
      const all = page.locator(`${DIALOG} a[href*="?q="]`);
      const href = new URL((await all.getAttribute('href'))!, ORIGIN);
      expect([href.pathname.replace(/\/?$/, '/'), href.searchParams.get('q')]).toEqual([search, words]);
      await page.keyboard.press('Enter');
      await page.waitForFunction((s) => location.pathname.replace(/\/?$/, '/') === s, search);
      expect(new URL(page.url()).searchParams.get('q')).toBe(words);
      expect(await page.locator(DIALOG).count()).toBe(0);
    }
  });

  it('opens a match in its place, and leaves a link opened elsewhere alone', async () => {
    await open('/guide/', { searchLayout: 'quick' });
    const link = page.locator('a.so-header__search').first();
    if (await link.isVisible()) {
      const [tab] = await Promise.all([context!.waitForEvent('page'), link.click({ modifiers: ['ControlOrMeta'] })]);
      await tab.close();
      expect(await isOpen()).toBe(false);
    }
    await shortcut();
    await page.keyboard.type('pottery');
    await page.locator(`${DIALOG} ol a`).first().click();
    await page.waitForSelector('html[data-settled="/pottery/"], html[data-settled="/pottery"]');
    expect(await isOpen()).toBe(false);
    // The next page starts a search of its own.
    await shortcut();
    expect(await page.locator(`${DIALOG} input`).inputValue()).toBe('');
  });

  it('tells an empty box, a slow search, no match and a failed search apart', async () => {
    await page.addInitScript(() => {
      const w = globalThis as { __soIndex?: () => Promise<void>; __soHold?: () => void };
      w.__soIndex = () => new Promise((done) => (w.__soHold = done));
    });
    await open('/guide/', { searchLayout: 'quick' });
    await shortcut();
    const empty = await said();
    await page.keyboard.press('Enter');
    expect([await isOpen(), await said()]).toEqual([true, empty]);
    await page.keyboard.type('zebra');
    await page.waitForFunction(([d, was]) => document.querySelector(`${d} [role="status"]`)!.textContent !== was, [DIALOG, empty]);
    const slow = await said();
    await page.evaluate(() => {
      const w = globalThis as { __soIndex?: () => Promise<void>; __soHold?: () => void };
      w.__soIndex = undefined;
      w.__soHold!();
    });
    await page.waitForFunction(([d, was]) => document.querySelector(`${d} [role="status"]`)!.textContent !== was, [DIALOG, slow]);
    const none = await said();
    expect(none).toContain('zebra');
    await page.evaluate(() => ((globalThis as { __soIndex?: () => Promise<void> }).__soIndex = () => Promise.reject(new Error('offline'))));
    await page.keyboard.type('s');
    await page.waitForFunction(([d, was]) => document.querySelector(`${d} [role="status"]`)!.textContent !== was, [DIALOG, none]);
    const failed = await said();
    expect(new Set([empty, slow, none, failed]).size).toBe(4);
    // There is still a way to the search page.
    expect(await page.locator(`${DIALOG} a`).getAttribute('href')).toMatch(/^\/search\/?\?q=zebras$/);
  });

  it('opens the sidebar from the author’s side, mirrored right to left', async () => {
    for (const width of [1280, 768, 360]) {
      await page.setViewportSize({ width, height: 800 });
      for (const [path, side, edge] of [['/guide/', 'right', 'right'], ['/guide/', 'left', 'left'], ['/ar/guide/', 'right', 'left'], ['/ar/guide/', 'left', 'right']] as const) {
        await open(path, { searchLayout: 'side', searchSide: side });
        await shortcut();
        const at = await box(DIALOG);
        expect(edge === 'left' ? at.left : at.right, `${path} ${side} ${width}`).toBe(edge === 'left' ? 0 : width);
        // The page stays in view beside it, and the panel runs the height of the window.
        expect(at.width).toBeLessThanOrEqual(width - 48);
        expect([at.top, at.height]).toEqual([0, 800]);
      }
    }
  });

  it('keeps the fixed panel to the header, whatever its height, and the site’s name in view', async () => {
    for (const path of ['/guide/', '/ar/guide/'])
      for (const width of [1280, 768, 360])
        for (const settings of [{}, { notice: 'The studio is closed on Monday.' }, { sticky: false }]) {
          await page.setViewportSize({ width, height: 800 });
          const where = `${path} ${width} ${JSON.stringify(settings)}`;
          for (const searchTop of ['below', 'cover']) {
            await open(path, { searchLayout: 'top', searchTop, ...settings });
            await shortcut();
            const [header, brand, panel] = [await box('header.so-header'), await box('.so-header__name'), await box(DIALOG)];
            if (searchTop === 'below') {
              expect(panel.top, where).toBeCloseTo(header.bottom, 0);
              expect([panel.left, panel.right], where).toEqual([0, width]);
              // The header grows, and the panel goes down with it.
              await page.evaluate(() => ((document.querySelector('.so-header__inner') as HTMLElement).style.minHeight = '200px'));
              await page.waitForFunction((d) => Math.abs(document.querySelector(d)!.getBoundingClientRect().top - document.querySelector('header.so-header')!.getBoundingClientRect().bottom) < 1, DIALOG);
            } else {
              expect(panel.top, where).toBeLessThan(header.bottom);
              expect(panel.top, where).toBeGreaterThanOrEqual(0);
              // Above the panel, or beside it wherever that leaves the panel a comfortable width.
              const beside = path.startsWith('/ar') ? brand.left : width - brand.right;
              const clear = panel.top >= brand.bottom || (path.startsWith('/ar') ? panel.right <= brand.left : panel.left >= brand.right);
              if (beside >= 500) expect(clear, `${where}: the name is in view`).toBe(true);
            }
          }
        }
  }, 60_000);

  it('follows a header that has scrolled away, or stays, down the page', async () => {
    for (const sticky of [true, false]) {
      await open('/guide/', { searchLayout: 'top', sticky });
      await page.evaluate(() => scrollTo(0, 1500));
      const line = await reading();
      await shortcut();
      const [header, panel] = [await box('header.so-header'), await box(DIALOG)];
      expect(panel.top, `sticky ${sticky}`).toBeCloseTo(Math.max(header.bottom, 0), 0);
      await page.keyboard.press('Escape');
      expect(await reading()).toBe(line);
    }
  });

  it('opens from the phone menu’s header, and keeps to the part of the screen above a keyboard', async () => {
    await page.setViewportSize({ width: 390, height: 780 });
    await open('/guide/', { searchLayout: 'quick' });
    const link = page.locator('a.so-header__search:visible').first();
    const inMenu = !(await link.count());
    await page.locator('.so-header__toggle').click();
    if (inMenu || (await link.isVisible())) await page.locator('a.so-header__search:visible').first().click();
    else await shortcut();
    expect(await isOpen()).toBe(true);
    await page.keyboard.type('course');
    await page.waitForSelector(`${DIALOG} ol li`);
    // A keyboard that resizes the window, as Android's can.
    await page.setViewportSize({ width: 390, height: 360 });
    await page.waitForFunction((d) => document.querySelector(d)!.getBoundingClientRect().bottom <= 360, DIALOG);
    expect((await box(`${DIALOG} input`)).top).toBeGreaterThanOrEqual(0);
    await page.keyboard.press('Escape');
    expect(await isOpen()).toBe(false);
    expect(await page.evaluate(() => document.activeElement?.matches('a.so-header__search, .so-header__toggle'))).toBe(true);
  });

  it('closes on a press beside the panel, never on one that starts in the box', async () => {
    await open('/guide/', { searchLayout: 'side' });
    await shortcut();
    const input = await box(`${DIALOG} input`);
    await page.mouse.move(input.left + 40, input.top + input.height / 2);
    await page.mouse.down();
    await page.mouse.move(100, 500);
    await page.mouse.up();
    expect(await isOpen()).toBe(true);
    await page.mouse.click(100, 500);
    expect(await isOpen()).toBe(false);
  });
});
