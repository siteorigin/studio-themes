import { afterAll, beforeAll, expect, it } from 'vitest';
import type { Browser } from 'playwright';
import { listThemes, registerPacks } from '@catalogue/index';
import { VANTAGE_PACK } from '@themes/vantage';
import { VANTAGE_VARIATIONS } from '@themes/vantage/variations';
import { renderCases, starterProject } from '../scripts/capture-project';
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

it('keeps the active Vantage menu underline in place and uses the action hover colour for direct links', { timeout: 120_000 }, async (ctx) => {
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
        await link.hover();
        const style = await link.evaluate(async (a) => {
          await Promise.all(a.getAnimations().map((animation) => animation.finished));
          const swatch = document.createElement('span');
          swatch.style.color = 'var(--so-color-brand-strong)';
          a.appendChild(swatch);
          const hover = getComputedStyle(swatch).color;
          swatch.remove();
          return { color: getComputedStyle(a).color, line: getComputedStyle(a).textDecorationLine, hover };
        });
        expect(style.color).not.toBe(resting);
        expect(style.color).toBe(style.hover);
        expect(style.line).toBe('none');
      }
    }
  } finally {
    await page.close();
    rendered.dispose();
  }
});
