/**
 * Foundation's search shortcut in a browser (siteorigin/studio-themes#219): Cmd+K or Ctrl+K on another page of the
 * site leads to the search page with its search box ready to type in, after one press. The showcase site, with the
 * header's search on, is built for the browser from Studio's generator and runs in Chromium under a small router that
 * does what SvelteKit's does around a visit (helpers/generated-site.ts). A link inside `data-sveltekit-reload` loads a
 * whole new page, as on a site with password protected pages.
 *
 * The same site covers Down Arrow on a submenu's button (siteorigin/studio-themes#344): one press opens the submenu at
 * its first link.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Browser, BrowserContext, Page } from 'playwright';
import type { PageDoc } from '@shared/types';
import { listThemes, registerPacks } from '@catalogue/index';
import { generateProject } from '@generator/index';
import { THEMES } from '@themes/index';
import { packOf } from '../shared/release';
import { firstFixture, showcaseState } from '../scripts/showcase-state';
import { browserSite } from './helpers/generated-site';

const root = process.cwd();
const ORIGIN = 'http://search-shortcut.local';
const previous = listThemes();

let browser: Browser | undefined;
let context: BrowserContext | undefined;
let page: Page | undefined;
let html = '';
let script = '';
let routes: Record<string, string> = {};

beforeAll(async () => {
  const { chromium } = await import('playwright');
  try {
    browser = await chromium.launch();
  } catch (err) {
    // PR CI runs without `npx playwright install chromium`: the browser tests are skipped there, and nothing is built.
    if (process.env.HEADER_SEARCH_REQUIRE_BROWSER === '1' || !String(err).includes("Executable doesn't exist")) throw err;
    return;
  }
  const foundation = packOf(THEMES.find((t) => t.id === 'foundation')!, root).pack;
  let files: Map<string, string>;
  let home: PageDoc;
  let search: PageDoc;
  registerPacks([foundation]);
  try {
    const state = showcaseState({ site: 'foundation', packs: [foundation], fixture: (p, id) => firstFixture(root, p, id) });
    for (const node of Object.values(state.site.shell.header.nodes)) {
      if (node.kind !== 'instance' || !node.definitionId.endsWith('shell.header')) continue;
      node.props.showSearch = true;
      // The first link holds the next two in a submenu.
      node.props.links = (node.props.links as object[]).map((link, i) => (i === 1 || i === 2 ? { ...link, sub: true } : link));
    }
    files = new Map(generateProject(state));
    home = Object.values(state.pages).find((p) => p.route === '/')!;
    search = Object.values(state.pages).find((p) => p.route === '/more/')!;
  } finally {
    registerPacks(previous);
  }
  ({ html, script, routes } = await browserSite(files, [home, search]));
});

// Each case in a tab of its own, so no note or state carries from one to the next.
beforeEach(async () => {
  if (!browser) return;
  context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  page = await context.newPage();
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) return route.abort();
    if (url.pathname === '/app.js') return route.fulfill({ contentType: 'text/javascript', body: script });
    if (url.pathname in routes) return route.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
    return route.abort();
  });
});

afterEach(async () => {
  await context?.close();
  context = page = undefined;
});

afterAll(async () => {
  await browser?.close();
});

/** Waits until the page has settled: started, or arrived from a visit, at `state` ("cancelled" or "held" for those). */
const settled = (state: string) => page!.waitForSelector(`html[data-settled="${state}"] header.so-header:not(.so-header--plain)`);

/** Opens a page of the site once its script has started and heard the visit's start. */
async function open(path: string) {
  await page!.goto(`${ORIGIN}${path}`);
  await settled(path);
}

/** Marks the document, so a case can tell a visit within it from one that loaded a whole new page. */
const mark = () => page!.evaluate(() => ((window as { __soSame?: boolean }).__soSame = true));
const sameDocument = () => page!.evaluate(() => (window as { __soSame?: boolean }).__soSame === true);
const note = () => page!.evaluate(() => sessionStorage.getItem('so-search-key'));

/** Where the focus is: the Site search's query, the page's body, or something else. */
const focus = () =>
  page!.evaluate(() => {
    const el = document.activeElement;
    return el === document.body ? 'body' : el instanceof HTMLInputElement && el.type === 'search' && el.name === 'q' ? 'query' : (el?.outerHTML.slice(0, 80) ?? 'none');
  });

describe('Foundation’s search shortcut', () => {
  it('leads from another page to the search page ready to type, in one press', async (ctx) => {
    if (!page) return ctx.skip();
    await open('/');
    await mark();
    await page.keyboard.press('ControlOrMeta+k');
    await settled('/more/');
    expect(await sameDocument()).toBe(true);
    expect(await focus()).toBe('query');
    expect(await note()).toBeNull();
    await page.keyboard.type('Homes');
    expect(await page.inputValue('input[type="search"][name="q"]')).toBe('Homes');
  });

  it('does the same when the visit loads a whole new page', async (ctx) => {
    if (!page) return ctx.skip();
    await open('/');
    await mark();
    await page.evaluate(() => document.body.setAttribute('data-sveltekit-reload', ''));
    await page.keyboard.press('ControlOrMeta+k');
    await page.waitForURL(`${ORIGIN}/more/`);
    await settled('/more/');
    expect(await sameDocument()).toBe(false);
    expect(await focus()).toBe('query');
    expect(await note()).toBeNull();
  });

  it('focuses the search box on the search page itself, without a visit', async (ctx) => {
    if (!page) return ctx.skip();
    await open('/more/');
    await mark();
    const visits = await page.evaluate(() => history.length);
    expect(await focus()).toBe('body');
    await page.keyboard.press('ControlOrMeta+k');
    expect(await focus()).toBe('query');
    expect(await page.evaluate(() => history.length)).toBe(visits);
    expect(await sameDocument()).toBe(true);
    expect(await note()).toBeNull();
  });

  it('leaves the focus to the page on a visit by the link itself', async (ctx) => {
    if (!page) return ctx.skip();
    await open('/');
    await page.click('a.so-header__search');
    await settled('/more/');
    expect(await focus()).not.toBe('query');
  });

  it('forgets a shortcut whose visit was cancelled, so a later press on the link is an ordinary visit', async (ctx) => {
    if (!page) return ctx.skip();
    await open('/');
    await page.evaluate(() => ((globalThis as { __soCancelNext?: boolean }).__soCancelNext = true));
    await page.keyboard.press('ControlOrMeta+k');
    await settled('cancelled');
    expect(page.url()).toBe(`${ORIGIN}/`);
    await page.click('a.so-header__search');
    await settled('/more/');
    expect(await focus()).not.toBe('query');
    expect(await note()).toBeNull();
  });

  it('leaves the focus to the page when the visitor’s own visit overtakes a shortcut still loading', async (ctx) => {
    if (!page) return ctx.skip();
    await open('/');
    await page.evaluate(() => ((globalThis as { __soHoldNext?: boolean }).__soHoldNext = true));
    await page.keyboard.press('ControlOrMeta+k');
    await settled('held');
    expect(await note()).not.toBeNull();
    await page.click('a.so-header__search');
    await settled('/more/');
    expect(await focus()).not.toBe('query');
    expect(await note()).toBeNull();
  });

  it('ignores a note for another page, or one left too long ago, and uses it up', async (ctx) => {
    if (!page) return ctx.skip();
    await open('/');
    for (const left of [{ path: '/', at: 0 }, { path: '/more', at: -61_000 }, { path: '/more', at: 60_000 }]) {
      await page.evaluate((n) => sessionStorage.setItem('so-search-key', JSON.stringify({ path: n.path, at: Date.now() + n.at })), left);
      await open('/more/');
      expect(await focus(), JSON.stringify(left)).toBe('body');
      expect(await note()).toBeNull();
    }
  });
});

describe('Foundation’s submenu button', () => {
  /** Which of the open submenu's links holds the focus, or -1. */
  const focused = () => page!.evaluate(() => [...document.querySelectorAll('.so-header__sub a')].indexOf(document.activeElement!));

  // The key has to be a real one: only then does the browser run the focus move between the button's listener and the window's.
  for (const [layout, width] of [['row', 1280], ['folded', 375]] as const) {
    it(`opens on Down Arrow with the focus on the first link, and moves on at the next press (${layout} header)`, async (ctx) => {
      if (!page) return ctx.skip();
      await page.setViewportSize({ width, height: 900 });
      await open('/');
      if (layout === 'folded') await page.click('.so-header__toggle');
      await page.focus('.so-header__sub-toggle');
      expect(await page.getAttribute('.so-header__sub-toggle', 'aria-expanded')).toBe('false');
      await page.keyboard.press('ArrowDown');
      await page.waitForFunction(() => !!document.activeElement?.closest('.so-header__sub'));
      expect(await focused()).toBe(0);
      expect(await page.getAttribute('.so-header__sub-toggle', 'aria-expanded')).toBe('true');
      await page.keyboard.press('ArrowDown');
      expect(await focused()).toBe(1);
      await page.keyboard.press('Escape');
      expect(await page.getAttribute('.so-header__sub-toggle', 'aria-expanded')).toBe('false');
      expect(await page.evaluate(() => document.activeElement?.className)).toContain('so-header__sub-toggle');
      // Opened again, Enter follows the first link.
      const first = await page.getAttribute('.so-header__sub a', 'href');
      await page.keyboard.press('ArrowDown');
      await page.waitForFunction(() => !!document.activeElement?.closest('.so-header__sub'));
      await page.keyboard.press('Enter');
      await page.waitForFunction((path) => location.pathname === path, first);
    });
  }
});
