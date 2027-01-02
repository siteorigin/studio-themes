import { afterAll, beforeAll, expect, it } from 'vitest';
import type { Browser } from 'playwright';
import { listThemes, registerPacks } from '@catalogue/index';
import { VANTAGE_PACK } from '@themes/vantage';
import { VANTAGE_VARIATIONS } from '@themes/vantage/variations';
import { componentProject, renderCases, starterProject } from '../scripts/capture-project';
import { packOf } from '../shared/release';

const previous = listThemes();
let browser: Browser | undefined;
beforeAll(async () => {
  registerPacks([packOf(VANTAGE_PACK, process.cwd()).pack]);
  const { chromium } = await import('playwright');
  try {
    browser = await chromium.launch();
  } catch (err) {
    if (!String(err).includes("Executable doesn't exist")) throw err;
  }
});
afterAll(async () => {
  registerPacks(previous);
  await browser?.close();
});

it('gives every Vantage variation a distinct action hover colour', () => {
  for (const { id, tokens } of VANTAGE_VARIATIONS) {
    expect(tokens['color.brand-strong'], id).not.toEqual(tokens['color.brand']);
  }
});

it('keeps the active Vantage menu underline steady and underlines phone and email links on hover', { timeout: 120_000 }, async (ctx) => {
  if (!browser) return ctx.skip();
  const project = starterProject('vantage', 'foldwell-press');
  project.cases = project.cases.filter((c) => c.name === 'contact' || c.name === 'quote');
  expect(project.cases).toHaveLength(2);
  const rendered = await renderCases(project, { shell: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  try {
    for (const [i, c] of project.cases.entries()) {
      await page.setContent(rendered.html(i));
      if (c.name === 'contact') {
        const current = page.locator('.so-header__item--current > .so-header__link');
        const line = () => current.evaluate((a) => {
          const s = getComputedStyle(a);
          return [s.textDecorationLine, s.textDecorationThickness, s.textUnderlineOffset];
        });
        const resting = await line();
        expect(resting[0]).toBe('underline');
        await current.hover();
        expect(await line()).toEqual(resting);
      }
      const direct = page.locator('main a:is([href^="tel:"], [href^="mailto:"])');
      expect(await direct.count()).toBe(2);
      for (const link of await direct.all()) {
        const resting = await link.evaluate((a) => getComputedStyle(a).color);
        expect(await link.evaluate((a) => getComputedStyle(a).textDecorationLine)).toBe('none');
        await link.hover();
        const hovered = await link.evaluate(async (a) => {
          await Promise.all(a.getAnimations().map((animation) => animation.finished));
          const s = getComputedStyle(a);
          return [s.color, s.textDecorationLine, s.textDecorationThickness, s.textDecorationColor];
        });
        expect(hovered).toEqual([resting, 'underline', '2px', resting]);
      }
    }
  } finally {
    await page.close();
    rendered.dispose();
  }
});

it('keeps the centered Foldwell headline on two desktop lines and the quote note readable on phones', { timeout: 120_000 }, async (ctx) => {
  if (!browser) return ctx.skip();
  const { pack } = packOf(VANTAGE_PACK, process.cwd());
  const project = componentProject(process.cwd(), pack, 'vantage', 'hero.centered', { only: ['foldwell'] });
  const rendered = await renderCases(project);
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  try {
    await page.setContent(rendered.html(0));
    await page.evaluate(() => document.fonts.ready);
    for (const width of [1440, 1280, 768, 360]) {
      await page.setViewportSize({ width, height: 900 });
      const detail = await page.locator('.hero__note').evaluate((note) => {
        const heading = document.querySelector('.hero__heading')!;
        const lines = (el: Element) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
        return {
          titleLines: lines(heading),
          noteLines: lines(note),
          size: getComputedStyle(note).fontSize,
          overflow: document.documentElement.scrollWidth > innerWidth
        };
      });
      expect(detail, String(width)).toEqual({
        titleLines: width === 360 ? 4 : 2, noteLines: width === 360 ? 2 : 1, size: '14px', overflow: false
      });
    }
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    for (const width of [360, 320]) {
      await page.setViewportSize({ width, height: 900 });
      const fits = await page.locator('.hero__heading, .hero__note').evaluateAll((items) => items.map((item) => {
        const box = item.getBoundingClientRect();
        return box.left >= 0 && box.right <= innerWidth && item.scrollWidth <= item.clientWidth;
      }));
      expect(fits, String(width)).toEqual([true, true]);
    }
  } finally {
    await page.close();
    rendered.dispose();
  }
});

it('aligns Foldwell’s large hero type and separates workshop stories only where they meet', { timeout: 120_000 }, async (ctx) => {
  if (!browser) return ctx.skip();
  const project = starterProject('vantage', 'foldwell-press');
  project.cases = project.cases.filter((c) => c.route === '/');
  const rendered = await renderCases(project, { shell: true });
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  try {
    await page.setContent(rendered.html(0));
    for (const width of [1440, 1024, 1023, 768, 360]) {
      await page.setViewportSize({ width, height: 900 });
      const hero = await page.locator('.hero__title').evaluate((title) => {
        const heading = title.querySelector('.hero__heading')!;
        const eyebrow = title.querySelector('.hero__eyebrow')!;
        const offset = eyebrow.getBoundingClientRect().left - heading.getBoundingClientRect().left;
        return offset / parseFloat(getComputedStyle(heading).fontSize);
      });
      expect(hero).toBeCloseTo(width >= 1024 ? 0.05 : 0.04, 3);

      const rules = await page.locator('.posts__spread .posts__row').evaluateAll((rows) =>
        rows.map((row) => getComputedStyle(row).borderBlockStartWidth)
      );
      expect(rules).toEqual(width >= 1024 ? ['0px', '1px'] : ['1px', '1px']);
      if (width >= 1024) {
        const lead = await page.locator('.posts__lead-story').boundingBox();
        const first = await page.locator('.posts__index-side .posts__body').first().boundingBox();
        expect(first!.y).toBeCloseTo(lead!.y, 0);
      }
    }
  } finally {
    await page.close();
  }
});

it('aligns the Vantage opening days with the hours heading', { timeout: 120_000 }, async (ctx) => {
  if (!browser) return ctx.skip();
  const project = starterProject('vantage', 'foldwell-press');
  project.cases = project.cases.filter((c) => c.name === 'contact');
  const rendered = await renderCases(project);
  const page = await browser.newPage();
  try {
    await page.setContent(rendered.html(0));
    for (const width of [1280, 768, 360]) {
      await page.setViewportSize({ width, height: 840 });
      const start = await page.locator('.visit__hours .visit__title').evaluate((h) => h.getBoundingClientRect().left);
      const days = await page.locator('.visit__day').evaluateAll((rows) => rows.map((day) => day.getBoundingClientRect().left));
      expect(days, String(width)).toEqual([start, start]);
    }
  } finally {
    await page.close();
    rendered.dispose();
  }
});

it('keeps the current mobile menu link aligned and the open toggle clear', { timeout: 120_000 }, async (ctx) => {
  if (!browser) return ctx.skip();
  const project = starterProject('vantage', 'foldwell-press');
  project.cases = project.cases.filter((c) => c.name === 'contact');
  const rendered = await renderCases(project, { shell: true });
  const page = await browser.newPage();
  try {
    await page.setContent(rendered.html(0));
    // Static captures have no hydration to reveal the native menu.
    await page.locator('.so-header__menu').evaluate((menu) => menu.removeAttribute('hidden'));
    for (const width of [768, 360]) {
      await page.setViewportSize({ width, height: 840 });
      const toggle = page.locator('.so-header__toggle');
      await toggle.click({ timeout: 3000 });
      const current = page.locator('.so-header__item--current > .so-header__link');
      const first = page.locator('.so-header__link').first();
      const textLeft = (link: typeof first) => link.evaluate((a) => {
        const range = document.createRange();
        range.selectNodeContents(a);
        return range.getBoundingClientRect().left;
      });
      expect(await textLeft(current)).toBe(await textLeft(first));
      expect(await current.evaluate((a) => getComputedStyle(a).textDecorationLine)).toBe('underline');
      expect(await toggle.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
      await toggle.click();
    }
  } finally {
    await page.close();
    rendered.dispose();
  }
});

it.for(['foldwell-press', 'common-tongue', 'kestrel-hire', 'morrow-cycles', 'saturday-school'] as const)(
  'leaves 12px before the %s mobile menu action without shrinking tap targets',
  { timeout: 120_000 }, async (starter, ctx) => {
    if (!browser) return ctx.skip();
    const project = starterProject('vantage', starter);
    project.cases = project.cases.filter((c) => c.route === '/');
    const rendered = await renderCases(project, { shell: true });
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    try {
      await page.setContent(rendered.html(0));
      await page.locator('.so-header__menu').evaluate((menu) => menu.removeAttribute('hidden'));
      const toggle = page.locator('.so-header__toggle');
      for (const width of [768, 360]) {
        await page.setViewportSize({ width, height: 840 });
        await toggle.click();
        const menu = await page.locator('#so-site-nav').evaluate((nav) => {
          const list = nav.querySelector('.so-header__list')!;
          const action = nav.querySelector('.so-header__cta')!.getBoundingClientRect();
          const last = list.querySelector('li:last-child > a')!.getBoundingClientRect();
          return { gap: action.top - list.getBoundingClientRect().bottom, link: last.height, action: action.height };
        });
        expect(menu, String(width)).toEqual({ gap: 12, link: 52, action: 52 });
        await toggle.click();
      }
    } finally {
      await page.close();
      rendered.dispose();
    }
  }
);

it.for([
  ['kestrel-hire', '/hire/'],
  ['morrow-cycles', '/bikes/'],
  ['saturday-school', '/courses/']
] as const)('keeps the %s inset header rule and marks only the current link in the full-height menu', { timeout: 120_000 }, async ([starter, route], ctx) => {
  if (!browser) return ctx.skip();
  const project = starterProject('vantage', starter);
  project.cases = project.cases.filter((c) => c.route === '/');
  const rendered = await renderCases(project, { shell: true });
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  try {
    await page.setContent(rendered.html(0));
    await page.locator('.so-header__menu').evaluate((menu) => menu.removeAttribute('hidden'));
    const toggle = page.locator('.so-header__toggle');
    const nav = page.locator('.so-header__nav');
    const current = nav.locator('a[aria-current="page"]');
    const other = nav.locator(`a[href="${route}"]`);
    const rule = () => page.locator('.so-header__inner').evaluate((el) => {
      const { left, right } = el.getBoundingClientRect();
      return [left, innerWidth - right, getComputedStyle(el).borderBottom];
    });
    for (const width of [768, 360]) {
      await page.setViewportSize({ width, height: 840 });
      const closed = await rule();
      expect(closed[0]).toBeGreaterThan(0);
      expect(closed[2]).toMatch(/^2px solid rgb\(/);
      await toggle.click();
      expect(await rule()).toEqual(closed);
      expect(await nav.evaluate((el) => el.getBoundingClientRect().bottom)).toBe(840);
      expect(await nav.locator('li').evaluateAll((items) => items.every((el) => getComputedStyle(el).borderBottomWidth === '0px'))).toBe(true);
      const before = await other.evaluate((a) => getComputedStyle(a).color);
      await other.hover();
      expect(await other.evaluate((a) => getComputedStyle(a).color)).not.toBe(before);
      expect(await other.evaluate((a) => getComputedStyle(a).textDecorationLine)).toBe('none');
      expect(await current.evaluate((a) => getComputedStyle(a).textDecorationLine)).toBe('underline');
      await toggle.click();
    }
  } finally {
    await page.close();
    rendered.dispose();
  }
});

it('groups Common Tongue pairs under their services and makes the whole row a link', { timeout: 120_000 }, async (ctx) => {
  if (!browser) return ctx.skip();
  const project = starterProject('vantage', 'common-tongue');
  project.cases = project.cases.filter((c) => c.name === 'languages');
  expect(project.cases).toHaveLength(1);
  const rendered = await renderCases(project);
  const page = await browser.newPage();
  try {
    await page.setContent(rendered.html(0));
    const groups = page.locator('.features__group');
    const rows = groups.locator('.features__pair');
    expect(await groups.count()).toBe(2);
    expect(await rows.count()).toBe(4);
    const destinations = (index: number) => groups.nth(index).locator('a').evaluateAll((links) => links.map((link) => link.getAttribute('href')));
    expect(await destinations(0)).toEqual(['/languages/interpreting/', '/languages/english-and-french/', '/languages/english-and-spanish/', '/request/']);
    expect(await destinations(1)).toEqual(['/languages/translation/', '/languages/english-and-french/', '/languages/italian-to-english/', '/rates/']);
    expect(await rows.locator('.features__text').allTextContents()).toEqual([
      'Meetings', 'Appointments and group discussions', 'Documents, including meeting minutes', 'Captions, letters and reports'
    ]);
    const heading = groups.first().locator('h2 a');
    const resting = await heading.evaluate((link) => getComputedStyle(link).color);
    await heading.hover();
    expect(await heading.evaluate((link) => getComputedStyle(link).color)).not.toBe(resting);
    expect(await heading.evaluate((link) => getComputedStyle(link).textDecorationLine)).toBe('none');
    const hover = await heading.evaluate((link) => getComputedStyle(link).color);
    for (const row of await rows.all()) {
      const name = row.locator('.features__pair-name');
      const ink = await name.evaluate((el) => getComputedStyle(el).color);
      await row.locator('.features__text').hover();
      expect(await name.evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe('none');
      expect(await name.evaluate((el) => getComputedStyle(el).color)).toBe(hover);
      expect(hover).not.toBe(ink);
    }
    expect(await groups.locator('h2 a svg[aria-hidden="true"]').count()).toBe(2);
    expect(await rows.locator('.features__pair-name svg').evaluateAll((icons) =>
      icons.map((icon) => icon.querySelectorAll('path').length))).toEqual([2, 2, 2, 1]);
    expect(await rows.first().locator('a').ariaSnapshot()).toContain('English and French');
    expect(await rows.last().locator('a').ariaSnapshot()).toContain('Italian to English');
    for (const width of [1280, 768, 360]) {
      await page.setViewportSize({ width, height: 1200 });
      const [first, second] = await groups.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
      for (const link of await groups.locator('h2 a').all()) {
        expect((await link.boundingBox())!.height, String(width)).toBeGreaterThanOrEqual(44);
      }
      const buttons = await groups.locator('.features__request a').evaluateAll((links) => links.map((link) => link.getBoundingClientRect()));
      expect(buttons).toHaveLength(2);
      expect(buttons[0].width).toBe(buttons[1].width);
      expect(buttons[0].height).toBe(buttons[1].height);
      if (width !== 360) expect(buttons[0].top).toBe(buttons[1].top);
      if (width === 360) expect(second).toBeGreaterThan(first);
      else expect(second).toBe(first);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      for (const row of await rows.all()) {
        await row.scrollIntoViewIfNeeded();
        const descriptionLinksToTitle = await row.evaluate((el) => {
          const box = el.querySelector('.features__text')!.getBoundingClientRect();
          const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
          return hit?.closest('a') === el.querySelector('a');
        });
        expect(descriptionLinksToTitle, String(width)).toBe(true);
      }
    }
  } finally {
    await page.close();
    rendered.dispose();
  }
});

it('sets the Common Tongue meeting price like both format headings and keeps navigation separate', { timeout: 120_000 }, async (ctx) => {
  if (!browser) return ctx.skip();
  const project = starterProject('vantage', 'common-tongue');
  project.cases = [{ name: 'interpreting', pageId: project.cases[0].pageId, entry: { collectionId: 'languages', entryId: 'en_interpreting' } }];
  const rendered = await renderCases(project);
  const page = await browser.newPage();
  try {
    await page.setContent(rendered.html(0));
    const guide = page.locator('.guide');
    expect(await guide.locator('.guide__choice').allTextContents()).toEqual(['English and French', 'English and Spanish']);
    expect(await guide.locator('.guide__choice').evaluateAll((links) => links.map((link) => link.getAttribute('href'))))
      .toEqual(['/request/?enquiry=English%20and%20French', '/request/?enquiry=English%20and%20Spanish']);
    expect(await guide.locator('.guide__row nav').count()).toBe(0);
    const back = guide.locator('nav a');
    expect(await back.getAttribute('href')).toBe('/languages/');
    for (const width of [1280, 768, 360]) {
      await page.setViewportSize({ width, height: 1050 });
      const labels = guide.locator('h3, .guide__price');
      expect(await labels.allTextContents()).toEqual(['In person', 'By video', '$85 per hour']);
      const fonts = await labels.evaluateAll((els) => els.map((el) => getComputedStyle(el).font));
      expect(new Set(fonts).size).toBe(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    await back.hover();
    expect(await back.evaluate((a) => getComputedStyle(a).textDecorationLine)).toBe('none');
    expect(await back.locator('span').evaluate((s) => getComputedStyle(s).textDecorationThickness)).toBe('2px');
  } finally {
    await page.close();
    rendered.dispose();
  }
});

it('pairs Common Tongue rates and equal actions with their services on desktop, tablet and phone', { timeout: 120_000 }, async (ctx) => {
  if (!browser) return ctx.skip();
  const project = starterProject('vantage', 'common-tongue');
  project.cases = [{ name: 'french', pageId: project.cases[0].pageId, entry: { collectionId: 'languages', entryId: 'en_french' } }];
  const rendered = await renderCases(project);
  const page = await browser.newPage();
  try {
    await page.setContent(rendered.html(0));
    const services = page.locator('.guide__service');
    expect(await services.locator('h2').allTextContents()).toEqual(['Interpreting', 'Translation']);
    expect(await services.locator('.guide__price').allTextContents()).toEqual(['$85 per hour', '$0.18 per original word']);
    const actions = services.locator('a.so-btn--primary');
    expect(await actions.evaluateAll((links) => links.map((a) => a.getAttribute('href'))))
      .toEqual(['/request/?enquiry=English%20and%20French', '/rates/']);
    expect(await page.locator('.guide__nav a').getAttribute('href')).toBe('/languages/');
    for (const width of [1280, 768, 360]) {
      await page.setViewportSize({ width, height: 1200 });
      const [first, second] = await actions.evaluateAll((els) => els.map((el) => el.getBoundingClientRect()));
      expect(first.width).toBe(second.width);
      expect(first.height).toBe(second.height);
      if (width === 360) expect(second.top).toBeGreaterThan(first.bottom);
      else expect(second.top).toBe(first.top);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  } finally {
    await page.close();
    rendered.dispose();
  }
});

it.for([
  { entryId: 'en_spanish', title: 'Interpreting', rate: '$85 per hour', href: '/request/?enquiry=English%20and%20Spanish' },
  { entryId: 'en_italian', title: 'Translation', rate: '$0.18 per original word', href: '/rates/' }
])('keeps the Common Tongue $title rate with its action beside the details or below them on phones', { timeout: 120_000 }, async ({ entryId, title, rate, href }, ctx) => {
  if (!browser) return ctx.skip();
  const project = starterProject('vantage', 'common-tongue');
  project.cases = [{ name: entryId, pageId: project.cases[0].pageId, entry: { collectionId: 'languages', entryId } }];
  const rendered = await renderCases(project);
  const page = await browser.newPage();
  try {
    await page.setContent(rendered.html(0));
    const service = page.locator('.guide__service');
    expect(await service.locator('h2').allTextContents()).toEqual([title]);
    expect(await service.locator('.guide__price').textContent()).toBe(rate);
    expect(await service.locator('a').getAttribute('href')).toBe(href);
    expect(await page.locator('.guide__nav a').getAttribute('href')).toBe('/languages/');
    for (const width of [1280, 768, 360]) {
      await page.setViewportSize({ width, height: 1200 });
      const [summary, booking] = await service.locator('.guide__summary, .guide__booking')
        .evaluateAll((els) => els.map((el) => el.getBoundingClientRect()));
      if (width === 360) expect(booking.top).toBeGreaterThanOrEqual(summary.bottom);
      else expect(booking.left).toBeGreaterThan(summary.right);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  } finally {
    await page.close();
    rendered.dispose();
  }
});

it('shows the Common Tongue language field on a phone and changes only the enquiry email colour on hover', { timeout: 120_000 }, async (ctx) => {
  if (!browser) return ctx.skip();
  const project = starterProject('vantage', 'common-tongue');
  project.cases = project.cases.filter((c) => c.name === 'request');
  expect(project.cases).toHaveLength(1);
  const rendered = await renderCases(project, { shell: true });
  const page = await browser.newPage({ viewport: { width: 360, height: 640 }, reducedMotion: 'reduce' });
  try {
    await page.setContent(rendered.html(0));
    await page.evaluate(() => document.fonts.ready);
    const pair = page.locator('main input[name="languages"]');
    expect(await pair.evaluate((el) => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(640);
    expect(await page.locator('main input[name="date"]').getAttribute('type')).toBe('date');
    await page.setViewportSize({ width: 1280, height: 900 });
    const email = page.locator('main a[href^="mailto:"]');
    const resting = await email.evaluate((el) => getComputedStyle(el).color);
    await email.hover();
    const hovered = await email.evaluate(async (el) => {
      await Promise.all(el.getAnimations().map((animation) => animation.finished));
      return { colour: getComputedStyle(el).color, line: getComputedStyle(el).textDecorationLine };
    });
    expect(hovered.colour).not.toBe(resting);
    expect(hovered.line).toBe('none');
  } finally {
    await page.close();
    rendered.dispose();
  }
});

it('puts Common Tongue search after the desktop action and keeps the current footer link at normal weight', { timeout: 120_000 }, async (ctx) => {
  if (!browser) return ctx.skip();
  const project = starterProject('vantage', 'common-tongue');
  project.cases = project.cases.filter((c) => c.route === '/');
  expect(project.cases).toHaveLength(1);
  const rendered = await renderCases(project, { shell: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  try {
    await page.setContent(rendered.html(0));
    const action = page.locator('.so-header__cta');
    const search = page.locator('.so-header__search');
    const left = (selector: string) => page.locator(selector).evaluate((el) => el.getBoundingClientRect().left);
    expect(await left('.so-header__search')).toBeGreaterThan(await action.evaluate((el) => el.getBoundingClientRect().right));
    await action.focus();
    await page.keyboard.press('Tab');
    expect(await search.evaluate((el) => el === document.activeElement)).toBe(true);
    const links = page.locator('footer nav a');
    const current = links.first();
    expect(await current.getAttribute('aria-current')).toBe('page');
    const weights = await links.evaluateAll((els) => els.map((el) => getComputedStyle(el).fontWeight));
    expect(weights.length).toBeGreaterThan(1);
    expect(new Set(weights).size).toBe(1);
    await page.locator('.so-header__menu').evaluate((menu) => menu.removeAttribute('hidden'));
    for (const width of [768, 360]) {
      await page.setViewportSize({ width, height: 840 });
      expect(await left('.so-header__search')).toBeLessThan(await left('.so-header__toggle'));
    }
  } finally {
    await page.close();
    rendered.dispose();
  }
});

it('separates Kestrel’s package comparison from Power and keeps the hire notes with their links', { timeout: 120_000 }, async (ctx) => {
  if (!browser) return ctx.skip();
  const project = starterProject('vantage', 'kestrel-hire');
  project.cases = project.cases.filter((c) => c.route === '/');
  const rendered = await renderCases(project, { shell: true });
  const page = await browser.newPage();
  try {
    await page.setContent(rendered.html(0));
    const compare = page.locator('.features__more');
    expect(await compare.getAttribute('href')).toBe('/packages/');
    expect(await page.locator('.features__grid').evaluate((el) => getComputedStyle(el).borderBottomStyle)).toBe('solid');
    expect(await page.locator('.hero__actions a').count()).toBe(1);
    for (const width of [1512, 768, 360]) {
      await page.setViewportSize({ width, height: 900 });
      const bands = await page.locator('.features, .steps').evaluateAll((sections) => sections.map((el) => {
        const s = getComputedStyle(el);
        return [s.paddingTop, s.paddingBottom, s.backgroundColor];
      }));
      expect(bands[0][0]).toBe(bands[0][1]);
      expect(bands[1].slice(0, 2)).toEqual(bands[0].slice(0, 2));
      expect(bands[1][2]).not.toBe(bands[0][2]);
      const titles = await page.locator('.features__title-link').evaluateAll((links) => links.map((a) => {
        const title = a.closest('.features__title')!.getBoundingClientRect();
        const link = a.getBoundingClientRect();
        return { target: link.height, extra: title.height - parseFloat(getComputedStyle(a).lineHeight) };
      }));
      expect(titles).toHaveLength(4);
      for (const { target, extra } of titles) {
        expect(target).toBeGreaterThanOrEqual(44);
        expect(extra).toBeLessThan(1);
      }
    }
  } finally {
    await page.close();
    rendered.dispose();
  }
});

it('keeps the last Hire accordion clear of the stepped footer when closed or expanded', { timeout: 120_000 }, async (ctx) => {
  if (!browser) return ctx.skip();
  const project = starterProject('vantage', 'kestrel-hire');
  project.cases = project.cases.filter((c) => c.route === '/hire/');
  const rendered = await renderCases(project, { shell: true });
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  try {
    await page.setContent(rendered.html(0));
    for (const width of [1512, 768, 360]) {
      await page.setViewportSize({ width, height: 900 });
      for (const open of [false, true]) {
        const gaps = await page.evaluate((expanded) => {
          const last = document.querySelector<HTMLDetailsElement>('.faq details:last-child')!;
          last.open = expanded;
          const footer = document.querySelector('footer')!;
          const stepHeight = parseFloat(getComputedStyle(footer, '::before').height);
          const top = document.querySelector('.faq__inner')!.getBoundingClientRect().top;
          return {
            above: top - document.querySelector('.faq')!.getBoundingClientRect().top,
            below: footer.getBoundingClientRect().top - stepHeight - last.getBoundingClientRect().bottom
          };
        }, open);
        expect(gaps.below, `${width}px, expanded ${open}`).toBeGreaterThanOrEqual(gaps.above - 1);
      }
    }
    expect(await page.locator('.features__more').getAttribute('href')).toBe('/packages/');
    expect(await page.locator('.intro a').allTextContents()).toHaveLength(1);
  } finally {
    await page.close();
    rendered.dispose();
  }
});

it('matches the gap below Kestrel’s stepped openings and keeps the flush photographs closer', { timeout: 120_000 }, async (ctx) => {
  if (!browser) return ctx.skip();
  const project = starterProject('vantage', 'kestrel-hire');
  project.cases = project.cases.filter((c) => ['/packages/', '/privacy/', '/quote/', '/hire/'].includes(c.route!));
  for (const name of ['power', 'staging', 'lighting', 'sound']) {
    project.cases.push({ name, pageId: project.cases[0].pageId, entry: { collectionId: 'hire', entryId: 'en_' + name } });
  }
  const rendered = await renderCases(project, { shell: true });
  const page = await browser.newPage();
  try {
    expect(project.cases).toHaveLength(8);
    for (const [i, { name }] of project.cases.entries()) {
      await page.setContent(rendered.html(i));
      const flush = ['hire', 'lighting', 'sound'].includes(name);
      for (const width of [1470, 768, 360]) {
        await page.setViewportSize({ width, height: 900 });
        const gap = await page.locator('main .intro').evaluate((intro) => {
          const content = intro.nextElementSibling!.firstElementChild!;
          return content.getBoundingClientRect().top - intro.getBoundingClientRect().bottom;
        });
        const expected = flush ? Math.max(48, width * 0.06) : width === 360 ? 48 : Math.max(64, width * 0.08);
        expect(gap, name + ' at ' + width).toBeCloseTo(expected, 1);
      }
    }
  } finally {
    await page.close();
    rendered.dispose();
  }
});

it('keeps Kestrel’s package in the first phone screen with the setup notice and direct contacts', { timeout: 120_000 }, async (ctx) => {
  if (!browser) return ctx.skip();
  const project = starterProject('vantage', 'kestrel-hire');
  project.cases = project.cases.filter((c) => c.route === '/quote/');
  const rendered = await renderCases(project, { shell: true });
  const page = await browser.newPage({ viewport: { width: 360, height: 640 }, reducedMotion: 'reduce' });
  try {
    await page.setContent(rendered.html(0));
    await page.evaluate(() => document.fonts.ready);
    const field = page.locator('main input[name="needs"]');
    expect(await field.inputValue()).toBe('');
    expect(await field.evaluate((el) => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(640);
    expect(await page.locator('main .so-form__privacy').innerText()).toBe('How we use your details');
    expect(await page.locator('main .so-form__privacy a').getAttribute('href')).toMatch(/privacy\/$/);
    expect(await page.locator('main form button[type="submit"]').isDisabled()).toBe(true);
    const email = page.locator('main a[href^="mailto:"]');
    await email.focus();
    await page.keyboard.press('Tab');
    expect(await field.evaluate((el) => document.activeElement === el)).toBe(true);
    for (const width of [360, 768, 1470]) {
      await page.setViewportSize({ width, height: 900 });
      const spacing = await page.evaluate(() => {
        const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
        const phone = rect('main a[href^="tel:"]');
        const email = rect('main a[href^="mailto:"]');
        return {
          inset: rect('.so-form__heading').top - rect('.intro').bottom,
          targets: [phone.height, email.height],
          gap: email.top - phone.bottom,
          notice: rect('.so-form__status--alternative').bottom,
          first: rect('main input[name="needs"]').top,
          notes: rect('.so-form__notes').top,
          end: rect('main form').bottom
        };
      });
      expect(spacing.targets.every((h) => h >= 44)).toBe(true);
      expect(spacing.gap).toBe(0);
      expect(spacing.inset).toBeCloseTo(width === 360 ? 48 : Math.max(64, width * 0.08), 1);
      if (width === 360) {
        expect(spacing.notice).toBeLessThan(spacing.first);
        expect(spacing.notes).toBeGreaterThan(spacing.end);
      }
    }
  } finally {
    await page.close();
    rendered.dispose();
  }
});

it('spreads Morrow’s four icon links across the shop and pairs them on phones', { timeout: 120_000 }, async (ctx) => {
  if (!browser) return ctx.skip();
  const project = starterProject('vantage', 'morrow-cycles');
  project.cases = project.cases.filter((c) => c.route === '/');
  const rendered = await renderCases(project, { shell: true });
  const page = await browser.newPage();
  try {
    await page.setContent(rendered.html(0));
    const links = page.locator('.features__grid a');
    expect(await links.allTextContents().then((labels) => labels.map((s) => s.trim()))).toEqual([
      'Workshop', 'Bikes', 'Saturday rides', 'Opening hours'
    ]);
    expect(await links.evaluateAll((els) => els.map((a) => a.getAttribute('href')))).toEqual([
      '/workshop/', '/bikes/', '/rides/', '/visit/'
    ]);
    expect(await links.locator('svg[aria-hidden="true"]').count()).toBe(4);
    for (const width of [1280, 768, 360, 320]) {
      await page.setViewportSize({ width, height: 900 });
      const box = await page.locator('.features').boundingBox();
      const grid = await page.locator('.features__grid').boundingBox();
      const rects = await links.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
      expect(new Set(rects.map((r) => r.top)).size).toBe(width < 740 ? 2 : 1);
      expect(grid!.y - box!.y).toBeCloseTo((box!.height - grid!.height) / 2, 0);
      expect(grid!.y - box!.y).toBeGreaterThanOrEqual(width < 740 ? 26 : 36);
      expect(rects[0].left).toBeCloseTo(grid!.x, 0);
      expect(rects[3].right).toBeCloseTo(grid!.x + grid!.width, 0);
      expect(rects.every((r) => r.height >= 44 && r.right <= width)).toBe(true);
    }
  } finally {
    await page.close();
    rendered.dispose();
  }
});

it('keeps the Saturday School Courses heading clear of the questions and the last answer clear of the footer', { timeout: 120_000 }, async (ctx) => {
  if (!browser) return ctx.skip();
  const project = starterProject('vantage', 'saturday-school');
  project.cases = project.cases.filter((c) => c.route === '/courses/');
  const rendered = await renderCases(project, { shell: true });
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  try {
    await page.setContent(rendered.html(0));
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    expect(await page.locator('.features--schedule .features__card').count()).toBe(4);
    expect(await page.locator('.features__when svg').count()).toBe(8);
    for (const width of [1440, 820, 768, 360]) {
      await page.setViewportSize({ width, height: 900 });
      for (const open of [false, true]) {
        const gaps = await page.evaluate((expanded) => {
          const faq = document.querySelector('.faq')!;
          const heading = faq.querySelector('.faq__heading')!;
          const range = document.createRange();
          range.selectNodeContents(heading);
          const questions = faq.querySelector('.faq__list')!;
          const last = questions.querySelector<HTMLDetailsElement>('details:last-child')!;
          last.open = expanded;
          const footer = document.querySelector('footer')!;
          return {
            beside: questions.getBoundingClientRect().left - range.getBoundingClientRect().right,
            stacked: questions.getBoundingClientRect().top - heading.getBoundingClientRect().bottom,
            above: faq.querySelector('.faq__inner')!.getBoundingClientRect().top - faq.getBoundingClientRect().top,
            below: footer.getBoundingClientRect().top - parseFloat(getComputedStyle(footer, '::before').height) - last.getBoundingClientRect().bottom
          };
        }, open);
        if (width >= 768) expect(gaps.beside, String(width)).toBeGreaterThanOrEqual(48);
        else expect(gaps.stacked).toBeCloseTo(24, 0);
        expect(gaps.below).toBeGreaterThanOrEqual(gaps.above - 1);
      }
    }
  } finally {
    await page.close();
    rendered.dispose();
  }
});

it.for([
  ['foldwell-press', '/quote/'],
  ['common-tongue', '/request/'],
  ['kestrel-hire', '/quote/'],
  ['morrow-cycles', '/workshop/'],
  ['saturday-school', '/ask/']
] as const)('groups the %s privacy link with the last form fields', { timeout: 120_000 }, async ([starter, route], ctx) => {
  if (!browser) return ctx.skip();
  const project = starterProject('vantage', starter);
  project.cases = project.cases.filter((c) => c.route === route);
  const rendered = await renderCases(project, { shell: true });
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  try {
    await page.setContent(rendered.html(0));
    await page.evaluate(() => document.fonts.ready);
    const privacy = page.locator('main form .so-form__privacy a');
    expect(await privacy.innerText()).toBe('How we use your details');
    for (const width of [1280, 768, 360]) {
      await page.setViewportSize({ width, height: 900 });
      const gaps = await privacy.evaluate((link) => {
        const form = link.closest('form')!;
        const last = Array.from(form.querySelectorAll('.so-form__field')).filter((el) => el.getClientRects().length).at(-1)!;
        const button = form.querySelector('button[type="submit"]')!;
        const rect = link.getBoundingClientRect();
        return [rect.top - last.getBoundingClientRect().bottom, rect.height, button.getBoundingClientRect().top - rect.bottom];
      });
      expect(gaps, `${width}px`).toEqual([4, 44, 20]);
    }
  } finally {
    await page.close();
    rendered.dispose();
  }
});

it('puts Saturday School course questions before venue details on phones', { timeout: 120_000 }, async (ctx) => {
  if (!browser) return ctx.skip();
  const project = starterProject('vantage', 'saturday-school');
  project.cases = project.cases.filter((c) => c.route === '/ask/');
  const rendered = await renderCases(project, { shell: true });
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  try {
    await page.setContent(rendered.html(0));
    await page.evaluate(() => document.fonts.ready);
    const form = page.locator('main form');
    const venue = page.locator('main .so-form__intro');
    expect(await form.locator('.so-form__group').allTextContents()).toEqual(['Course details', 'Your contact details']);
    expect(await form.locator('textarea').getAttribute('rows')).toBe('3');
    expect(await form.locator('input[name="date"]').inputValue()).toBe('');
    expect(await page.locator('.so-form__session, .so-form__picture').count()).toBe(0);
    expect(await venue.innerText()).toContain('St Anne’s Hall');
    expect(await form.getAttribute('aria-label')).toBe('Send inquiry');
    expect(await page.locator('main .so-form__inner :is(form, .so-form__intro)').first().evaluate((el) => el.tagName)).toBe('FORM');
    for (const width of [1280, 768, 360]) {
      await page.setViewportSize({ width, height: 800 });
      const fields = (await form.boundingBox())!;
      const details = (await venue.boundingBox())!;
      if (width < 768) {
        expect(details.y).toBeGreaterThan(fields.y + fields.height);
      } else {
        expect(details.x + details.width).toBeLessThan(fields.x);
        expect(details.y).toBeCloseTo(fields.y);
      }
    }
  } finally {
    await page.close();
    rendered.dispose();
  }
});
