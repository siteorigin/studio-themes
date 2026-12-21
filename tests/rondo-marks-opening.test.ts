/**
 * Rondo's marks opening with its picture standing as the last step (#377). Form & Signal's Home fills the marks from its
 * projects, so they go when no project has one: the words then stand beside the picture with no column of empty ground
 * under them. A photo in place of the cut-out fills its side of the opening, where a cut-out stays whole on the marks'
 * line. A mark its owner asks for whole keeps its square step and loses none of its letters, and a project's long name
 * is never cut in two, on Home, the Work index and the case study (#292).
 *
 * Without Chromium the tests are skipped, unless `MARKS_OPENING_REQUIRE_BROWSER=1` (pull request CI) makes that a failure.
 */
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Browser, Page } from 'playwright';
import { listThemes, registerPacks } from '@catalogue/index';
import type { StarterId } from '@catalogue/starters';
import { sampleAssetId } from '@engine/theme-content';
import type { AssetRecord, TokenValue } from '@shared/types';
import { THEMES } from '@themes/index';
import { RONDO_FONTS } from '../themes/rondo/fonts';
import { RONDO_TOKENS } from '../themes/rondo/tokens';
import { sampleFiles } from '../shared/media';
import { packOf } from '../shared/release';
import { componentProject, renderCases, starterProject, type CaptureProject } from '../scripts/capture-project';

const root = process.cwd();
const ORIGIN = 'http://rondo-marks.local';
const VIEWPORTS = [[390, 844], [768, 1024], [1280, 800]] as const;
const previous = listThemes();
const theme = THEMES.find((t) => t.id === 'rondo')!;
const rondo = packOf(theme, root);
const fonts = new Map([...rondo.files].filter(([rel]) => rel.startsWith('fonts/')).map(([rel, abs]) => [rel.slice('fonts/'.length), readFileSync(abs)]));
const images = sampleFiles(rondo.pack.id, theme.media);

let browser: Browser | undefined;
let page: Page | undefined;
let current = '';

beforeAll(async () => {
  registerPacks([rondo.pack]);
  const { chromium } = await import('playwright');
  try {
    browser = await chromium.launch();
  } catch (err) {
    // PR CI runs without `npx playwright install chromium`: the browser tests are skipped there.
    // PR CI installs the headless shell after `npm test` and runs this file with MARKS_OPENING_REQUIRE_BROWSER.
    if (!String(err).includes("Executable doesn't exist") || process.env.MARKS_OPENING_REQUIRE_BROWSER) throw err;
    return;
  }
  page = await browser.newPage({ deviceScaleFactor: 1, colorScheme: 'light', reducedMotion: 'reduce' });
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) return route.abort();
    if (url.pathname === '/page.html') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: current });
    const font = url.pathname.startsWith('/fonts/') ? fonts.get(url.pathname.slice('/fonts/'.length)) : undefined;
    if (font) return route.fulfill({ contentType: 'font/woff2', body: font });
    // A sample is the same picture whatever its record calls it or its copies (`record` below).
    const image = images.get(posix.basename(url.pathname).replace(/(?:-copy)?\.(?:jpg|webp)$/, '.webp'));
    if (image) return route.fulfill({ path: image });
    return route.abort();
  });
});

afterAll(async () => {
  await browser?.close();
  registerPacks(previous);
});

interface Box {
  top: number;
  bottom: number;
  left: number;
  right: number;
}
interface Opening {
  section: Box;
  /** The heading's and the link's own letters, not the room their boxes keep. */
  heading: Box;
  link: Box;
  marks: Box[];
  frame: Box;
  /** The picture as drawn: its own shape inside the frame when it is contained, the part of it that shows when it covers. */
  picture: Box;
  /** How much of the picture is cut away on each side, and in all. */
  hidden: { top: number; bottom: number; left: number; right: number; all: number };
  /** The width the picture is drawn at before it is cropped, and the width its `sizes` asks for. */
  drawnWidth: number;
  offered: number | null;
  /** Which way the section reads. */
  dir: string;
  overflow: number;
}

const readOpening = () =>
  page!.evaluate(`(() => {
    const box = (r) => ({ top: r.top, bottom: r.bottom, left: r.left, right: r.right });
    const letters = (el) => { const range = document.createRange(); range.selectNodeContents(el); return box(range.getBoundingClientRect()); };
    const s = document.querySelector('.marks');
    const img = s.querySelector('.marks__picture');
    if (!img.naturalWidth) throw new Error('The opening picture did not load.');
    const r = img.getBoundingClientRect();
    const style = getComputedStyle(img);
    const scales = [r.width / img.naturalWidth, r.height / img.naturalHeight];
    if (!['cover', 'contain'].includes(style.objectFit)) throw new Error('The picture is drawn with object-fit: ' + style.objectFit);
    const scale = style.objectFit === 'cover' ? Math.max(...scales) : Math.min(...scales);
    const [w, h] = [img.naturalWidth * scale, img.naturalHeight * scale];
    // A percentage is of the room left over, which is below zero for a picture that is cropped.
    const parts = [''];
    let depth = 0;
    for (const c of style.objectPosition) {
      depth += c === '(' ? 1 : c === ')' ? -1 : 0;
      if (c === ' ' && !depth) parts.push('');
      else parts[parts.length - 1] += c;
    }
    const [x, y] = parts;
    const offset = (value, room) => Function('return ' + value.replace(/([\\d.]+)%/g, (_, n) => '(' + (n / 100) * room + ')').replace(/px|calc/g, '').replace(/(min|max)\\(/g, 'Math.$1('))();
    const left = r.left + offset(x, r.width - w);
    const top = r.top + offset(y, r.height - h);
    const lost = [r.top - top, top + h - r.bottom, r.left - left, left + w - r.right].map((side) => Math.max(0, side));
    // Only a picture with copies has sizes: one share of the page's width, or two about 768 px.
    const shares = [...img.sizes.matchAll(/([\\d.]+)vw/g)].map((m) => (Number(m[1]) / 100) * innerWidth);
    const offered = shares.length ? shares[innerWidth >= 768 ? 0 : shares.length - 1] : null;
    return {
      section: box(s.getBoundingClientRect()),
      heading: letters(s.querySelector('.marks__heading')),
      link: letters(s.querySelector('.marks__action')),
      marks: [...s.querySelectorAll('.marks__mark')].map((el) => box(el.getBoundingClientRect())),
      frame: box(s.querySelector('.marks__figure').getBoundingClientRect()),
      picture: { left: Math.max(left, r.left), right: Math.min(left + w, r.right), top: Math.max(top, r.top), bottom: Math.min(top + h, r.bottom) },
      hidden: { top: lost[0], bottom: lost[1], left: lost[2], right: lost[3], all: lost.reduce((sum, side) => sum + side, 0) },
      drawnWidth: w,
      offered,
      dir: getComputedStyle(s).direction,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    };
  })()`) as Promise<Opening>;

/** Each case's opening at each viewport, with any more CSS the page has. */
const openings = (project: CaptureProject, viewports?: ReadonlyArray<readonly [number, number]>, css?: string) =>
  readings(project, readOpening, viewports, css).then((all) => all.map(({ reading, ...at }) => ({ ...at, opening: reading })));

/** What `read` finds on each case's page at each viewport. */
async function readings<T>(project: CaptureProject, read: () => Promise<T>, viewports: ReadonlyArray<readonly [number, number]> = VIEWPORTS, css = '', options: Parameters<typeof renderCases>[1] = {}) {
  const rendered = await renderCases(project, options);
  const out: Array<{ name: string; width: number; where: string; reading: T }> = [];
  try {
    for (const [width, height] of viewports) {
      await page!.setViewportSize({ width, height });
      for (const [i, c] of project.cases.entries()) {
        current = rendered.html(i).replace('</head>', `<style>${css}</style></head>`);
        await page!.goto(`${ORIGIN}/page.html`, { waitUntil: 'load' });
        await page!.evaluate('document.fonts.ready.then(() => undefined)');
        await page!.evaluate(`Promise.all([...document.images].map((img) => { img.loading = 'eager'; return img.decode().catch(() => null); }))`);
        out.push({ name: c.name, width, where: `${c.name} at ${width}×${height}`, reading: await read() });
      }
    }
  } finally {
    rendered.dispose();
  }
  return out;
}

interface Mark {
  box: Box;
  /** The step it stands in. */
  step: Box;
  whole: boolean;
  fit: string;
  /** How far its artwork, as drawn, runs past the box, and how much room it leaves in it, on the side with least. */
  cropped: number;
  room: number;
  background: string;
}
/** Every mark of the opening, or of a case study's stair and a Work row (`selector`). */
const readMarks = (selector = '.marks__mark') => () =>
  page!.evaluate(`(() => [...document.querySelectorAll('${selector}')].map((img) => {
    const box = (r) => ({ top: r.top, bottom: r.bottom, left: r.left, right: r.right });
    const r = img.getBoundingClientRect();
    const style = getComputedStyle(img);
    const w = r.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const h = r.height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    const scales = [w / img.naturalWidth, h / img.naturalHeight];
    const scale = style.objectFit === 'cover' ? Math.max(...scales) : Math.min(...scales);
    const slack = [w - img.naturalWidth * scale, h - img.naturalHeight * scale];
    return {
      box: box(r),
      step: box((img.closest('.marks__step') || img).getBoundingClientRect()),
      whole: style.objectFit === 'contain',
      fit: style.objectFit,
      cropped: Math.max(0, -Math.min(...slack)),
      room: Math.min(...slack),
      background: style.backgroundColor
    };
  }))()`) as Promise<Mark[]>;

/**
 * The titles matching `selector`, how many are set smaller than Heading 2, and the words of them cut across two lines,
 * at a hyphen of their own or a space aside.
 */
const readCuts = (selector: string) => () =>
  page!.evaluate(`(() => {
    const titles = [...document.querySelectorAll('${selector}')].filter((el) => el.getClientRects().length);
    const cut = [];
    for (const title of titles) {
      const walk = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
      for (let node; (node = walk.nextNode()); )
        for (const word of node.data.matchAll(/[^\\s-]+/g)) {
          const range = document.createRange();
          range.setStart(node, word.index);
          range.setEnd(node, word.index + word[0].length);
          if (new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1) cut.push(word[0]);
        }
    }
    const full = document.body.appendChild(document.createElement('i'));
    full.style.fontSize = 'var(--so-text-h2-size)';
    const smaller = titles.filter((title) => parseFloat(getComputedStyle(title).fontSize) < parseFloat(getComputedStyle(full).fontSize) - 0.5).length;
    full.remove();
    return { titles: titles.map((title) => title.textContent.trim()), smaller, cut, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  })()`) as Promise<{ titles: string[]; smaller: number; cut: string[]; overflow: number }>;

/** Sets a sample's library record, as an owner's own picture of that type or shape would have it. */
const record = (project: CaptureProject, id: string, change: Partial<AssetRecord>) => Object.assign(project.state.assets.assets[sampleAssetId('rondo', id)], change);
const fixtures = (only: string[]) => componentProject(root, rondo.pack, 'rondo', 'hero.marks', { only });

/** The words beside the picture, or above it on a phone, with no large empty ground around them. */
function expectNoGap(where: string, o: Opening, width: number) {
  expect(o.marks, `${where}: no mark is drawn`).toHaveLength(0);
  expect(o.overflow, `${where}: the page scrolls sideways`).toBe(0);
  expect(o.link.top - o.heading.bottom, `${where}: ground between the heading and the link`).toBeLessThanOrEqual(48);
  if (width < 768) {
    expect(o.picture.top - o.link.bottom, `${where}: ground between the link and the picture`).toBeLessThanOrEqual(80);
    expect(o.picture.right - o.picture.left, `${where}: the picture is small on the page`).toBeGreaterThanOrEqual(width * 0.8);
  } else {
    const above = o.heading.top - o.section.top;
    const below = o.section.bottom - o.link.bottom;
    // At most an eighth of the page's width on either side of the words, and the same on both.
    expect(Math.max(above, below), `${where}: empty ground above or below the words`).toBeLessThanOrEqual(width / 8);
    expect(Math.abs(above - below), `${where}: the words are off the picture's middle`).toBeLessThanOrEqual(24);
  }
  expect(o.section.bottom - o.picture.bottom, `${where}: the picture stands on the section's foot`).toBeLessThanOrEqual(1);
}

/** A picture that covers its whole side of the opening. */
function expectFilled(where: string, o: Opening) {
  for (const edge of ['top', 'left'] as const) expect(o.picture[edge], `${where}: ground inside the frame at its ${edge}`).toBeLessThanOrEqual(o.frame[edge] + 0.5);
  for (const edge of ['bottom', 'right'] as const) expect(o.picture[edge], `${where}: ground inside the frame at its ${edge}`).toBeGreaterThanOrEqual(o.frame[edge] - 0.5);
  expect(o.overflow, `${where}: the page scrolls sideways`).toBe(0);
}

describe('Rondo’s marks opening, its picture standing as the last step', () => {
  it('leaves no tall gap when no project has a mark', async (ctx) => {
    if (!page) return ctx.skip();
    for (const { width, where, opening } of await openings(fixtures(['standing-no-marks']))) {
      expectNoGap(where, opening, width);
      expect(opening.hidden.all, `${where}: the cut-out is cropped`).toBeLessThanOrEqual(1);
    }
  });

  it('leaves none on Form & Signal’s Home once its projects’ marks are cleared', async (ctx) => {
    if (!page) return ctx.skip();
    const project = starterProject('rondo', 'branding-agency' as StarterId);
    let cleared = 0;
    for (const entry of Object.values(project.state.collections.projects.entries)) {
      const mark = entry.values.mark as { assetId: string | null };
      if (mark.assetId) cleared++;
      mark.assetId = null;
    }
    expect(cleared, 'the kit’s projects start with marks').toBe(4);
    project.cases = project.cases.filter((c) => c.name === 'home');
    expect(project.cases).toHaveLength(1);
    for (const { width, where, opening } of await openings(project)) expectNoGap(where, opening, width);
  });

  it('fills its side with a photo in place of the cut-out, with marks and without', async (ctx) => {
    if (!page) return ctx.skip();
    const project = fixtures(['standing-photo', 'standing-photo-no-marks', 'standing-upright-photo']);
    for (const id of ['fs-kettle-cover', 'gm-pieces-tall']) {
      const { file } = record(project, id, {});
      record(project, id, { variants: [{ width: 400, file: file.replace('.webp', '-copy.webp') }] });
    }
    for (const { name, width, where, opening } of await openings(project)) {
      expectFilled(where, opening);
      expect(Math.abs(opening.hidden.left - opening.hidden.right), `${where}: the crop is off its middle`).toBeLessThanOrEqual(1);
      expect(opening.offered, `${where}: the photo's sizes ask for less than its drawn width`).toBeGreaterThanOrEqual(opening.drawnWidth - 2);
      if (name === 'standing-photo-no-marks') {
        expectNoGap(where, opening, width);
        if (width < 768) expect(opening.hidden.all, `${where}: a photo with the page's width to itself is cropped`).toBeLessThanOrEqual(1);
      } else {
        expect(opening.marks, where).toHaveLength(4);
        expect(opening.frame.top, `${where}: the photo is shorter than the last mark`).toBeLessThan(opening.marks.at(-1)!.top);
      }
    }
  });

  it('fills it with a JPEG of any shape, which cannot be a cut-out, cropped about its middle', async (ctx) => {
    if (!page) return ctx.skip();
    const project = fixtures(['standing-no-marks', 'bag']);
    const { file } = record(project, 'fs-kettle-bag', { mime: 'image/jpeg' });
    record(project, 'fs-kettle-bag', { file: file.replace(/\.webp$/, '.jpg') });
    for (const { where, opening } of await openings(project)) {
      expectFilled(where, opening);
      expect(opening.hidden.top, `${where}: the narrow picture is cropped above and below`).toBeGreaterThan(5);
      expect(Math.abs(opening.hidden.top - opening.hidden.bottom), `${where}: the crop is off its middle`).toBeLessThanOrEqual(1);
    }
  });

  it('fills it with a 3:4 photo of any type', async (ctx) => {
    if (!page) return ctx.skip();
    const project = fixtures(['standing-upright-photo']);
    record(project, 'gm-pieces-tall', { width: 899, height: 1200 });
    for (const { where, opening } of await openings(project)) expectFilled(where, opening);
  });

  it('stands a photo on the marks’ line, against the last, when its owner sets it to Contain', async (ctx) => {
    if (!page) return ctx.skip();
    // A wide photo has room above it. An upright one beside a narrow column of marks has room at its side.
    const project = fixtures(['standing-photo', 'standing-upright-photo']);
    for (const { pageId } of project.cases)
      for (const node of Object.values(project.state.pages[pageId].nodes))
        if (node.kind === 'instance') node.overrides = { container: { base: { 'var:pictureShare': 8 } }, picture: { base: { objectFit: 'contain' } } };
    for (const { where, opening: o } of await openings(project)) {
      const last = o.marks.at(-1)!;
      expect(o.hidden.all, `${where}: the photo is cropped`).toBeLessThanOrEqual(1);
      expect(Math.abs(o.picture.bottom - last.bottom), `${where}: the photo is off the marks' line`).toBeLessThanOrEqual(1);
      expect(Math.abs(o.picture.left - last.right), `${where}: ground shows between the last mark and the photo`).toBeLessThanOrEqual(3);
    }
  });

  it('keeps its proportions in a section narrower than the page', async (ctx) => {
    if (!page) return ctx.skip();
    for (const { name, where, opening: o } of await openings(fixtures(['standing-no-marks', 'standing-photo-no-marks', 'bag']), [[1280, 900]], '.marks { max-inline-size: 600px; }')) {
      expect(o.section.right - o.section.left, where).toBe(600);
      expect(o.section.bottom - o.section.top, `${where}: the opening is taller than it is wide`).toBeLessThan(name === 'bag' ? 600 : 400);
      expect(o.picture.top - o.frame.top, `${where}: ground above the picture`).toBeLessThanOrEqual(64);
      if (name === 'bag') expect(Math.abs(o.picture.bottom - o.marks.at(-1)!.bottom), `${where}: the picture is off the marks' line`).toBeLessThanOrEqual(1);
    }
  });

  it('keeps a tall cut-out whole, on the marks’ line and as tall as its frame', async (ctx) => {
    if (!page) return ctx.skip();
    const marks: Record<string, number> = { bag: 4, 'last-step-five': 5, 'last-step-rtl': 3 };
    for (const { name, where, opening: o } of await openings(fixtures(Object.keys(marks)))) {
      expect(o.marks, where).toHaveLength(marks[name]);
      expect(o.dir, where).toBe(name === 'last-step-rtl' ? 'rtl' : 'ltr');
      const last = o.marks.at(-1)!;
      expect(o.hidden.all, `${where}: the picture is cropped`).toBeLessThanOrEqual(1);
      expect(Math.abs(o.picture.bottom - last.bottom), `${where}: the picture is off the marks' line`).toBeLessThanOrEqual(1);
      const seam = o.dir === 'rtl' ? last.left - o.picture.right : o.picture.left - last.right;
      expect(seam, `${where}: ground shows between the last mark and the picture`).toBeLessThanOrEqual(0);
      expect(seam, `${where}: the picture covers the last mark`).toBeGreaterThanOrEqual(-3);
      expect(o.picture.top, `${where}: the picture is shorter than the last mark`).toBeLessThan(last.top);
      expect(o.picture.top - o.frame.top, `${where}: ground above the picture`).toBeLessThanOrEqual(1);
      expect(o.overflow, `${where}: the page scrolls sideways`).toBe(0);
    }
  });
});

describe('Rondo’s marks, one of them wide', () => {
  it('stands whole on its square step, on the marks’ line, while the others fill theirs', async (ctx) => {
    if (!page) return ctx.skip();
    const project = fixtures(['whole-marks', 'whole-marks-standing', 'whole-marks-ground']);
    const whole: Record<string, boolean[]> = { 'whole-marks': [true, false, true, false], 'whole-marks-standing': [false, false, true, true], 'whole-marks-ground': [false, true] };
    for (const { name, where, reading: marks } of await readings(project, readMarks())) {
      expect(marks.map((m) => m.whole), where).toEqual(whole[name]);
      for (const [i, m] of marks.entries()) {
        const at = `${where}, mark ${i + 1}`;
        expect(Math.abs(m.box.right - m.box.left - (m.box.bottom - m.box.top)), `${at}: its step is no square`).toBeLessThanOrEqual(1);
        expect(Math.abs(m.box.bottom - marks[0].box.bottom), `${at}: it is off the marks' line`).toBeLessThanOrEqual(1);
        if (i) expect(Math.abs(m.box.left - marks[i - 1].box.right), `${at}: ground shows before it`).toBeLessThanOrEqual(1);
        if (i) expect(m.box.right - m.box.left, `${at}: it is no larger than the one before`).toBeGreaterThan(marks[i - 1].box.right - marks[i - 1].box.left);
        if (!m.whole) expect(m.fit, `${at}: its fit`).toBe('cover');
        if (m.whole) expect(m.cropped, `${at}: it is cropped`).toBeLessThanOrEqual(0.5);
        expect(m.background === 'rgba(0, 0, 0, 0)', `${at}: its square has a ground`).toBe(!m.whole && name !== 'whole-marks-ground');
      }
      // The owner's own Background replaces the quiet ground.
      if (name === 'whole-marks-ground') expect(new Set(marks.map((m) => m.background)).size, where).toBe(1);
    }
  });

  const NAME = 'The Harbour and Lantern Neighbourhood Housing Association, Northern Quarter';
  /** Form & Signal with one project renamed, its mark a wide picture shown whole. */
  function renamed() {
    const project = starterProject('rondo', 'branding-agency' as StarterId);
    const kettle = Object.values(project.state.collections.projects.entries).find((e) => e.title === 'Kettle & Fold')!;
    Object.assign(kettle, { title: NAME });
    Object.assign(kettle.values, { credits: [{ type: 'p', spans: [{ text: 'Photography: Ada Quist' }] }, { type: 'p', spans: [{ text: 'Signwriting: Port Street Signs' }] }] });
    Object.assign(kettle.values, { wholeMark: true, mark: { assetId: sampleAssetId('rondo', 'fs-kettle-cover'), alt: 'Wide' }, made: { assetId: null, alt: '' } });
    return { project, kettle };
  }

  it('is whole on Home, Work and the case study, and the project’s long name is never cut in two', async (ctx) => {
    if (!page) return ctx.skip();
    const { project, kettle } = renamed();
    const home = project.cases.find((c) => c.name === 'home')!;
    const work = project.state.site.pageOrder.find((id) => project.state.pages[id].route === '/studio/')!;
    project.cases = [home, { name: 'study', pageId: home.pageId, entry: { collectionId: 'projects', entryId: kettle.id } }, { name: 'work', pageId: work }];
    // The Work index is a collection's own page: it is drawn in the place of a page of the kit's.
    let css = '';
    const files = (all: Map<string, string>) => {
      const at = (end: string) => [...all.keys()].find((f) => f.startsWith('src/routes/') && f.endsWith(end))!;
      all.set(at('/studio/+page.svelte'), all.get(at('/work/+page.svelte'))!);
      css = [...all].filter(([f]) => /archive.*\.css$/.test(f)).map(([, text]) => text).join('\n');
    };
    const names = '.posts__title, h1, main h2';
    const read = async () => ({ marks: await readMarks('img[alt="Wide"]')(), words: await readCuts(names)() });
    const found = await readings(project, async () => {
      await page!.addStyleTag({ content: css });
      return read();
    }, VIEWPORTS, '', { files });
    expect(found).toHaveLength(9);
    for (const { name, where, reading } of found) {
      expect(reading.words, where).toMatchObject({ cut: [], overflow: 0 });
      expect(reading.words.titles, where).toContain(NAME);
      expect(reading.marks, where).toHaveLength(name === 'study' ? 3 : 1);
      // The case study's stair still climbs, with the credits over its low steps.
      for (const [i, m] of reading.marks.entries()) {
        if (!i) continue;
        expect(Math.abs(m.box.bottom - reading.marks[0].box.bottom), `${where}: a step is off the line`).toBeLessThanOrEqual(1);
        expect(m.box.right - m.box.left, `${where}: a step is no larger than the last`).toBeGreaterThan(reading.marks[i - 1].box.right - reading.marks[i - 1].box.left);
      }
      for (const m of reading.marks) {
        expect(m.whole, where).toBe(true);
        expect(m.cropped, `${where}: the mark is cropped`).toBeLessThanOrEqual(0.5);
      }
    }
  });

  it('sets a long name in a print’s margin, and beside a phone’s small picture, with every word whole', async (ctx) => {
    if (!page) return ctx.skip();
    const { project } = renamed();
    // Home prints the three newest: a long name in the lead's margin, one in a print's five columns and one long word.
    const entries = Object.values(project.state.collections.projects.entries);
    entries.find((e) => e.title === 'Marrow Health Co-op')!.title = NAME;
    entries.find((e) => e.title === 'Lowtide Cycles')!.title = 'Donaudampfschifffahrtsgesellschaft';
    project.cases = project.cases.filter((c) => c.name === 'home');
    for (const { width, where, reading } of await readings(project, readCuts('.posts--layout-prints .posts__title'))) {
      expect(reading.titles, where).toHaveLength(3);
      expect(reading.overflow, where).toBe(0);
      // A word of thirty-four letters fits no half of a phone at a size anyone can read.
      expect(reading.cut, where).toEqual(width < 640 ? ['Donaudampfschifffahrtsgesellschaft'] : []);
    }
    // One word of ten wide letters in the lead's margin is fitted too: letters are measured, not counted.
    entries.find((e) => e.slug === 'kettle-and-fold')!.title = 'Waterworks';
    for (const { where, reading } of await readings(project, readCuts('.posts--layout-prints .posts__title'), [[768, 1024]])) {
      expect(reading.titles, where).toContain('Waterworks');
      expect(reading.cut, where).toEqual([]);
      expect(reading.overflow, where).toBe(0);
    }
  });

  // The fonts Site styles offers for a heading: a monospaced one gives an i as much room as an m.
  it.for(RONDO_FONTS.map((font) => font.name))('keeps every word of a print’s name whole with Heading 2 in %s', { timeout: 60_000 }, async (name, ctx) => {
    if (!page) return ctx.skip();
    for (const lead of ['Fritillaria', 'Wormproof Programmer']) {
      const project = starterProject('rondo', 'branding-agency' as StarterId);
      const h2 = RONDO_TOKENS.find((token) => token.id === 'text.h2')!.value as object;
      project.state.tokens.overrides['text.h2'] = { ...h2, family: RONDO_FONTS.find((font) => font.name === name)!.stack, weight: 700 } as TokenValue;
      const entries = Object.values(project.state.collections.projects.entries);
      entries.find((e) => e.title === 'Kettle & Fold')!.title = lead;
      entries.find((e) => e.title === 'Marrow Health Co-op')!.title = 'Commonwealth Illumination';
      project.cases = project.cases.filter((c) => c.name === 'home');
      const titles = '.posts--layout-prints .posts__title';
      // The first print's name keeps clear of its picture where they stand side by side.
      const beside = `(() => {
        const title = document.querySelector('${titles}');
        const words = document.createRange();
        words.selectNodeContents(title);
        const [name, picture] = [words, title.closest('li').querySelector('.posts__media')].map((el) => el.getBoundingClientRect());
        return picture.top < name.bottom && picture.bottom > name.top ? picture.left - name.right : null;
      })()`;
      const read = async () => ({
        ...(await readCuts(titles)()),
        family: await page!.evaluate(`getComputedStyle(document.querySelector('${titles}')).fontFamily`),
        gap: (await page!.evaluate(beside)) as number | null
      });
      for (const { width, where, reading } of await readings(project, read)) {
        if (width >= 768) expect(reading.gap, `${lead}: ${where}`).toBeGreaterThanOrEqual(7.5);
        expect(reading.family, where).toContain(name.replace(' Italic', ''));
        expect(reading.titles[0], where).toBe(lead);
        expect(reading, `${lead}: ${where}`).toMatchObject({ cut: [], overflow: 0 });
      }
    }
  });

  it('fits a name at the size an owner sets it, and in a column narrower than a phone', async (ctx) => {
    if (!page) return ctx.skip();
    const mono = () => {
      const project = starterProject('rondo', 'branding-agency' as StarterId);
      const h2 = RONDO_TOKENS.find((token) => token.id === 'text.h2')!.value as object;
      project.state.tokens.overrides['text.h2'] = { ...h2, size: '32px', family: RONDO_FONTS.find((font) => font.name === 'JetBrains Mono')!.stack } as TokenValue;
      project.cases = project.cases.filter((c) => c.name === 'home');
      const entry = (title: string) => Object.values(project.state.collections.projects.entries).find((e) => e.title === title)!;
      return { project, entry };
    };
    const read = (item: number) => async () => {
      const title = `.posts--layout-prints li:nth-child(${item}) .posts__title`;
      return { ...(await readCuts(title)()), size: (await page!.evaluate(`getComputedStyle(document.querySelector('${title}')).fontSize`)) as string };
    };
    // The first print's name set by hand: it takes what it needs of the gap before its picture.
    const large = mono();
    large.entry('Kettle & Fold').title = 'Orchard';
    const prints = Object.values(large.project.state.pages[large.project.state.site.homePageId].nodes).find((n) => 'variants' in n && (n.variants as Record<string, string>)?.layout === 'prints') as { overrides?: object };
    prints.overrides = { cardTitle: { base: { fontSize: '40px' } } };
    for (const { where, reading } of await readings(large.project, read(1), [[768, 1024]], '.posts .posts__inner { inline-size: 640px !important; max-inline-size: none !important; }'))
      expect(reading, where).toMatchObject({ titles: ['Orchard'], size: '40px', cut: [], overflow: 0 });
    // Beside a small picture in 220 px, a name is 7.2% of the width: less than the body's size, which never raises it.
    const narrow = mono();
    narrow.entry('Marrow Health Co-op').title = 'Fritillaria';
    for (const { where, reading } of await readings(narrow.project, read(2), [[390, 844]], '.posts .posts__inner { inline-size: 220px !important; }'))
      expect(reading, where).toMatchObject({ titles: ['Fritillaria'], size: '15.84px', cut: [], overflow: 0 });
  });

  it('sets none of the kits’ own print names smaller', async (ctx) => {
    if (!page) return ctx.skip();
    for (const kit of ['branding-agency', 'freelance-designer']) {
      const own = starterProject('rondo', kit as StarterId);
      own.cases = own.cases.filter((c) => c.name === 'home');
      const read = await readings(own, readCuts('.posts--layout-prints .posts__title'), VIEWPORTS.filter(([width]) => width >= 768));
      expect(read).toHaveLength(2);
      for (const { where, reading } of read) {
        expect(reading.titles.length, `${kit}: ${where}`).toBeGreaterThan(0);
        expect(reading, `${kit}: ${where}`).toMatchObject({ smaller: 0, cut: [], overflow: 0 });
      }
    }
  });
});
