/**
 * A care note an owner places in Barrow's opening (#293). On Stage the picture runs under the copy, and Alder Thread turns
 * the fade behind that copy off, so the note must bring the section's own ground: every word of it stands on a solid one,
 * inside its edges and clear of the copy, on a tablet and a desktop, with the owner's own colours or no picture. A note
 * cleared again leaves no place for itself, on the site or in the editor's Preview. Drawn in Chromium through Studio's
 * generator, from the review cases.
 *
 * Without Chromium the tests are skipped, unless `BARROW_NOTE_REQUIRE_BROWSER=1` (pull request CI) makes that a failure.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Browser, Page } from 'playwright';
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
    // `npm test` in PR CI runs before Chromium is installed: a later step runs this file with BARROW_NOTE_REQUIRE_BROWSER.
    if (!String(err).includes("Executable doesn't exist") || process.env.BARROW_NOTE_REQUIRE_BROWSER) throw err;
  }
});
afterAll(async () => {
  registerPacks(previous);
  await browser?.close();
});

/** In the page: where the note stands in the band and beside the copy, its words, and how many of them lie outside it. */
function note() {
  const section = document.querySelector<HTMLElement>('section.hero')!;
  const holder = section.querySelector<HTMLElement>('.hero__products')!;
  const [band, ground] = [section, holder].map((el) => el.getBoundingClientRect());
  const copy = [...section.querySelectorAll('.hero__content :is(h1, h2, p, a)')].map((el) => el.getBoundingClientRect().bottom);
  const words = [...holder.querySelectorAll('h1, h2, h3, h4, dt, dd')].filter((el) => el.textContent?.trim() && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
  const figure = section.querySelector('.hero__figure');
  return {
    stage: section.classList.contains('hero--layout-stage'),
    fade: figure && figure.querySelector('img') ? getComputedStyle(figure, '::after').opacity : null,
    words: words.map((el) => el.textContent!.trim()),
    clear: ground.top >= Math.max(...copy),
    foot: Math.round(band.bottom - ground.bottom),
    past: Math.max(0, Math.round(ground.right - band.right), Math.round(band.left - ground.left)),
    outside: words.filter((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const r = range.getBoundingClientRect();
      return r.left < ground.left || r.right > ground.right || r.top < ground.top || r.bottom > ground.bottom;
    }).length
  };
}
/** The colour drawn in the note's far corner, clear of its words and rules: over the garment, were there no ground. */
async function ground(page: Page): Promise<number[]> {
  const box = (await page.locator('.hero__products').boundingBox())!;
  const shot = await page.screenshot({ clip: { x: Math.floor(box.x + box.width - 12), y: Math.floor(box.y + box.height - 12), width: 4, height: 4 } });
  return page.evaluate(async (png) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const draw = document.createElement('canvas').getContext('2d')!;
    draw.drawImage(image, 0, 0);
    return [...draw.getImageData(1, 1, 1, 1).data].slice(0, 3);
  }, shot.toString('base64'));
}
const NOTE = ['Caring for twill', 'Wash', 'Cool, with similar colours', 'Dry', 'Flat, or tumble on low', 'Iron', 'While damp, for a crisp finish'];

/** `measure` in a page of its own for each width, on the review case named. */
async function drawn(name: string, widths: number[], measure: (page: Page, width: number) => Promise<void>) {
  const rendered = await renderCases(componentProject(root, pack, 'barrow', 'hero.split', { only: [name] }));
  try {
    for (const width of widths) {
      const page = await browser!.newPage({ viewport: { width, height: 900 } });
      await page.setContent(rendered.html(0), { waitUntil: 'load' });
      await measure(page, width);
      await page.close();
    }
  } finally {
    rendered.dispose();
  }
}

describe('a care note on Barrow’s Stage opening', () => {
  it('stands on the section’s own ground with the fade behind the copy turned off', { timeout: 120_000 }, async (ctx) => {
    if (!browser) return ctx.skip();
    await drawn('stage-note-no-fade', [768, 1023, 1280], async (page, width) => {
      const found = await page.evaluate(note);
      expect(found, `${width}px`).toEqual({ stage: true, fade: '0', words: NOTE, clear: true, foot: 0, past: 0, outside: 0 });
      expect(await ground(page), `${width}px`).toEqual([255, 255, 255]);
      // The section in a colour of the owner's: the note stands on that one, and on the tone's own through a clear one.
      const recolour = (color: string) => page.evaluate((c) => { document.querySelector<HTMLElement>('section.hero')!.style.background = c; }, color);
      await recolour('rgb(16, 32, 48)');
      expect(await ground(page), `${width}px, in the owner's colour`).toEqual([16, 32, 48]);
      await recolour('transparent');
      expect(await ground(page), `${width}px, with none`).toEqual([255, 255, 255]);
    });
  });

  it('stays clear of copy with no room of its own, and inside the band with no picture', { timeout: 120_000 }, async (ctx) => {
    if (!browser) return ctx.skip();
    await drawn('stage-note-no-fade', [768, 1280], async (page, width) => {
      await page.evaluate(() => {
        document.querySelector<HTMLElement>('.hero__content')!.style.padding = '0';
        document.querySelector<HTMLElement>('.hero__inner')!.style.gap = '0';
      });
      expect(await page.evaluate(note), `${width}px`).toMatchObject({ clear: true, foot: 0, past: 0, outside: 0 });
      await page.evaluate(() => {
        document.querySelector('section.hero')!.classList.add('hero--no-picture');
        document.querySelector('.hero__figure')!.remove();
      });
      expect(await page.evaluate(note), `${width}px`).toMatchObject({ fade: null, clear: true, past: 0, outside: 0 });
    });
  });
});

describe('a care note cleared again', () => {
  /** Where the copy and the picture stand, and whether the note's place is there. */
  const places = (page: Page) =>
    page.evaluate(() => ({
      place: getComputedStyle(document.querySelector('.hero__products')!).display,
      at: ['.hero__content', '.hero__figure'].map((s) => { const r = document.querySelector(s)!.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); })
    }));
  /** The note's place holding what the editor's Preview keeps there: its wrapper, round `inside`. */
  const wrapped = (page: Page, inside: string) =>
    page.evaluate((html) => { document.querySelector('.hero__products')!.innerHTML = `<div data-so-node="n" style="display: contents">${html}</div>`; }, inside);

  it.for(['stage-note-cleared', 'wall-note-cleared', 'beside-note-cleared'])('leaves no place for itself (%s)', { timeout: 120_000 }, async (name, ctx) => {
    if (!browser) return ctx.skip();
    await drawn(name, [390, 1280], async (page, width) => {
      const published = await places(page);
      expect(published.place, `${width}px`).toBe('none');
      await wrapped(page, '<!---->');
      expect(await places(page), `${width}px, in Preview`).toEqual(published);
      // A component that draws something takes its place again.
      await wrapped(page, '<p>Wash cool</p>');
      expect((await places(page)).place, `${width}px`).not.toBe('none');
    });
  });
});
