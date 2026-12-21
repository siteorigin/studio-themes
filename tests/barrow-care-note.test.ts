/**
 * A care note an owner places in Barrow's opening on Stage (#293), where the picture runs under the copy. Alder Thread
 * turns the fade behind that copy off, so the note must bring the section's own ground: every word of it stands on a solid
 * one, inside its edges, on a tablet and a desktop. Drawn in Chromium through Studio's generator, from the review case.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Browser } from 'playwright';
import { listThemes, registerPacks } from '@catalogue/index';
import { BARROW_PACK } from '@themes/barrow/index';
import { packOf } from '../shared/release';
import { componentProject, renderCases } from '../scripts/capture-project';

const root = process.cwd();
const previous = listThemes();
const { pack } = packOf(BARROW_PACK, root);
let browser: Browser | undefined;

beforeAll(async () => {
  registerPacks([pack]);
  const { chromium } = await import('playwright');
  try {
    browser = await chromium.launch();
  } catch (err) {
    // PR CI runs `npm test` before it installs Chromium: the browser tests are skipped there.
    if (!String(err).includes("Executable doesn't exist")) throw err;
  }
});
afterAll(async () => {
  registerPacks(previous);
  await browser?.close();
});

/** In the page: the ground the note stands on, the section's own, and each of the note's words that runs outside it. */
function note() {
  const holder = document.querySelector<HTMLElement>('.hero__products')!;
  const ground = holder.getBoundingClientRect();
  const words = [...holder.querySelectorAll('h1, h2, h3, h4, dt, dd')].filter((el) => el.textContent?.trim());
  return {
    words: words.length,
    ground: getComputedStyle(holder).backgroundColor,
    section: getComputedStyle(holder.closest('section')!).backgroundColor,
    outside: words.filter((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const r = range.getBoundingClientRect();
      return r.left < ground.left || r.right > ground.right || r.top < ground.top || r.bottom > ground.bottom;
    }).map((el) => el.textContent)
  };
}

describe('a care note on Barrow’s Stage opening', () => {
  it('stands on the section’s own ground with the fade behind the copy turned off', { timeout: 120_000 }, async (ctx) => {
    if (!browser) return ctx.skip();
    const project = componentProject(root, pack, 'barrow', 'hero.split', { only: ['stage-note-no-fade'] });
    const rendered = await renderCases(project);
    try {
      for (const width of [768, 1280]) {
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        await page.setContent(rendered.html(0), { waitUntil: 'load' });
        const found = await page.evaluate(note);
        expect(found.words, `${width}px`).toBe(7);
        expect(found.ground, `${width}px`).toBe(found.section);
        expect(found.ground, `${width}px`).toMatch(/^rgb\(/);
        expect(found.outside, `${width}px`).toEqual([]);
        await page.close();
      }
    } finally {
      rendered.dispose();
    }
  });
});
