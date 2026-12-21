import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { type Browser, chromium } from 'playwright';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CatalogueIndex, CataloguePreviews, CatalogueRelease, CatalogueTheme } from '@catalogue/catalogue-index';
import { PUBLISHED_THEMES } from '@themes/index';
import { readEditorial } from '../shared/catalogue';
import editorial from '../catalogue/editorial.json';
import { PREVIEW_SIZES, kitPreviews, renderExtent, renderPage, srcset } from '../catalogue/site/page';
import worker, { readIndex } from '../catalogue/site/worker';
import { catalogueTestKey, nextIndex, separatePreviews, signIndex } from '../shared/catalogue';
import { testRelease } from './helpers/catalogue-release';

const release = (version: string, digest: string, status: CatalogueRelease['status'] = 'listed'): CatalogueRelease =>
  ({
    version,
    digest,
    status,
    archive: { url: `https://themes.siteorigin.com/releases/foundation/${version}/${digest}.sopack`, size: 5_259_818, sha256: digest },
    offers: {
      siteKits: [
        { id: 'journal', name: 'Journal', home: 'home', siteTypes: ['publication'], tags: ['newsletter'] },
        { id: 'business', name: 'Business', home: 'start', siteTypes: ['business'], tags: ['interiors'] }
      ],
      defaultKit: 'business',
      styleVariations: [{ id: 'night', name: 'Night', swatches: [] }],
      renders: [
        {
          kit: 'business', page: 'start', viewport: 'desktop', url: 'https://themes.siteorigin.com/renders/full.webp', width: 2560, height: 4200, alt: 'Full home',
          sizes: [
            { url: 'https://themes.siteorigin.com/renders/full-640.webp', width: 640, height: 1050 },
            { url: 'https://themes.siteorigin.com/renders/full-1280.webp', width: 1280, height: 2100 }
          ]
        }
      ],
      covers: [
        // Another kit's Home, and another page of the default kit: the page shows the default kit's own Home.
        { kit: 'journal', page: 'home', viewport: 'desktop', url: 'https://themes.siteorigin.com/covers/journal.webp', width: 1280, height: 800, alt: 'Journal' },
        { kit: 'business', page: 'about', viewport: 'desktop', url: 'https://themes.siteorigin.com/covers/about.webp', width: 1280, height: 800, alt: 'About' },
        { kit: 'business', page: 'start', viewport: 'phone', url: 'https://themes.siteorigin.com/covers/p.webp', width: 390, height: 844, alt: 'phone' },
        // In another style than the kit's own, listed first: the page still shows the kit's own.
        { kit: 'business', page: 'start', viewport: 'desktop', variation: 'night', url: 'https://themes.siteorigin.com/covers/night.webp', width: 1280, height: 800, alt: 'Night' },
        {
          kit: 'business', page: 'start', viewport: 'desktop', url: `https://themes.siteorigin.com/covers/${version}.webp`, width: 2560, height: 1600, alt: `Home ${version}`,
          sizes: [
            { url: `https://themes.siteorigin.com/covers/${version}-640.webp`, width: 640, height: 400 },
            { url: `https://themes.siteorigin.com/covers/${version}-1280.webp`, width: 1280, height: 800 }
          ]
        }
      ]
    }
  }) as unknown as CatalogueRelease;

const theme = (over: Partial<CatalogueTheme>): CatalogueTheme =>
  ({ id: 'foundation', name: 'Foundation', description: 'Clean.', author: 'SiteOrigin', license: 'MIT-0', tags: [], releases: [], ...over }) as CatalogueTheme;

const index = (themes: CatalogueTheme[], revoked: CatalogueIndex['revoked'] = []): CatalogueIndex =>
  ({ format: 1, sequence: 3, issuedAt: '2026-12-09T06:56:59Z', expiresAt: '2027-01-08T06:56:59Z', revoked, themes }) as CatalogueIndex;

/**
 * A release whose Business kit's Home ("Start", listed second) has a render of the top of the page on a phone and of
 * the whole page at desktop width, each with a height that says the opposite (the cut one under the phone's limit, the
 * whole one at the desktop's), and in its Night style a phone cover alone and a desktop render of the whole page. Its
 * Journal kit's Home has covers, and on a phone a render whose alt is not Studio's wording. Every other alt is
 * Studio's (captureAlt, coverAlt).
 */
const extents = (): CatalogueRelease => {
  const r = release('2.0.0', 'x');
  const at = (name: string) => `https://themes.siteorigin.com/renders/${name}.webp`;
  const cover = (name: string) => `https://themes.siteorigin.com/covers/${name}.webp`;
  r.offers.siteKits = [
    { id: 'business', name: 'Business', home: 'start', pages: [{ key: 'about', title: 'About' }, { key: 'start', title: 'Start' }], siteTypes: ['business'] },
    { id: 'journal', name: 'Journal', home: 'home', pages: [{ key: 'home', title: 'The whole story' }], siteTypes: ['publication'] }
  ] as CatalogueRelease['offers']['siteKits'];
  r.offers.renders = [
    { kit: 'business', page: 'start', viewport: 'phone', url: at('cut'), width: 780, height: 9000, alt: 'Foundation: the top part of the Start page of its Business site kit, on a phone.' },
    { kit: 'business', page: 'start', viewport: 'desktop', url: at('whole'), width: 2560, height: 16000, alt: 'Foundation: the whole Start page of its Business site kit, at desktop width.' },
    { kit: 'business', page: 'start', viewport: 'desktop', variation: 'night', url: at('night'), width: 2560, height: 9000, alt: 'Foundation: the whole Start page of its Business site kit in its Night style, at desktop width.' },
    { kit: 'journal', page: 'home', viewport: 'phone', url: at('journal-phone'), width: 780, height: 9000, alt: 'Journal on a phone' }
  ] as CatalogueRelease['offers']['renders'];
  r.offers.covers = [
    { kit: 'business', page: 'start', viewport: 'phone', variation: 'night', url: cover('night-phone'), width: 780, height: 1688, alt: 'Foundation: the Start page of its Business site kit in its Night style, on a phone.' },
    { kit: 'journal', page: 'home', viewport: 'desktop', url: cover('journal'), width: 2560, height: 1600, alt: 'Foundation: the The whole story page of its Journal site kit, at desktop width.' },
    { kit: 'journal', page: 'home', viewport: 'desktop', variation: 'night', url: cover('journal-night'), width: 2560, height: 1600, alt: 'Foundation: the The whole story page of its Journal site kit in its Night style, at desktop width.' },
    { kit: 'business', page: 'start', viewport: 'desktop', url: cover('start'), width: 2560, height: 1600, alt: 'Foundation: the Start page of its Business site kit, at desktop width.' }
  ] as CatalogueRelease['offers']['covers'];
  return r;
};

const signed = (i: CatalogueIndex) => ({ keyId: 'k', signature: 's', payload: Buffer.from(JSON.stringify(i)).toString('base64') });

type Kit = { id: string; name: string; types?: string[]; tags?: string[]; pictures?: 'both' | 'desktop' | 'phone' | 'night' | 'none' };

/**
 * A release of the kits given, the first the default unless another is named: each with its own Home cover on both
 * screens and a full-page desktop render (`both`), or a desktop cover and render alone (`desktop`), a phone cover alone
 * (`phone`), only a render in Night (`night`), or no picture at all (`none`).
 */
const kitsRelease = (themeId: string, kits: Kit[], defaultKit = kits[0].id): CatalogueRelease => {
  const picture = (kit: string, viewport: 'desktop' | 'phone', folder = 'covers', variation?: string) => ({
    kit, page: 'home', viewport, ...(variation ? { variation } : {}),
    url: `https://themes.siteorigin.com/${folder}/${themeId}-${kit}-${viewport}${variation ? `-${variation}` : ''}.webp`,
    width: viewport === 'desktop' ? 2560 : 780, height: viewport === 'desktop' ? 1600 : 1688, alt: `${kit} ${viewport}`
  });
  const has = (k: Kit, ...kinds: string[]) => kinds.includes(k.pictures ?? 'both');
  return {
    version: '1.0.0', digest: themeId, status: 'listed',
    archive: { url: `https://themes.siteorigin.com/releases/${themeId}/1.0.0/${themeId}.sopack`, size: 2_000_000, sha256: themeId },
    offers: {
      siteKits: kits.map((k) => ({ id: k.id, name: k.name, home: 'home', siteTypes: k.types ?? ['business'], tags: k.tags ?? [] })),
      defaultKit,
      styleVariations: [{ id: 'night', name: 'Night', swatches: [] }],
      covers: kits.flatMap((k) => [
        ...(has(k, 'both', 'desktop') ? [picture(k.id, 'desktop')] : []),
        ...(has(k, 'both', 'phone') ? [picture(k.id, 'phone')] : [])
      ]),
      renders: kits.flatMap((k) => [
        ...(has(k, 'both', 'desktop') ? [picture(k.id, 'desktop', 'renders')] : []),
        ...(has(k, 'night') ? [picture(k.id, 'desktop', 'renders', 'night')] : [])
      ])
    }
  } as unknown as CatalogueRelease;
};

/** The page as the Worker serves it, opened in Chromium with every picture answered by a blank one and recorded. */
async function openGallery(browser: Browser, data: CatalogueIndex, viewport: { width: number; height: number }) {
  const origin = 'https://themes.siteorigin.com';
  vi.stubGlobal('fetch', async () => Response.json(signed(data)));
  const response = await worker.fetch(new Request(origin));
  const body = await response.text();
  const page = await browser.newPage({ viewport, hasTouch: viewport.width < 900 });
  const errors: string[] = [];
  const pictures: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/*', (route) => {
    if (route.request().url() === origin + '/') return route.fulfill({ body, headers: Object.fromEntries(response.headers) });
    pictures.push(route.request().url().slice(origin.length));
    return route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="64"/>' });
  });
  await page.goto(origin);
  return { page, errors, pictures };
}

afterEach(() => vi.unstubAllGlobals());

describe('the catalogue home page', () => {
  it('reads the signed index as the catalogue publishes it', () => {
    const i = index([theme({ releases: [release('0.1.0', 'a')] })]);
    expect(readIndex(signed(i))).toEqual(i);
    expect(() => readIndex({ keyId: 'k' })).toThrow(/payload/);
  });

  it('shows each theme at its newest release the index still offers, with that release’s desktop cover', () => {
    const html = renderPage(
      index(
        [
          theme({ releases: [release('0.2.0', 'b'), release('0.10.0', 'c'), release('0.11.0', 'd', 'archived')] }),
          theme({ id: 'gone', name: 'Gone', releases: [release('1.0.0', 'e')] })
        ],
        [{ theme: 'gone', version: '1.0.0', digest: 'e', reason: 'Withdrawn.' }]
      )
    );
    expect(html).toContain('<h2>Foundation</h2>');
    expect(html).toContain('<dd>0.10.0</dd>');
    expect(html).toContain('src="https://themes.siteorigin.com/covers/0.10.0.webp"');
    expect(html).toContain('href="https://themes.siteorigin.com/renders/full.webp"');
    // Other kits and variations can be previewed, but do not load on arrival.
    expect(html).toContain('covers/night.webp');
    expect(html).toContain('covers/journal.webp');
    expect(html.match(/<img[^>]*\ssrc=/g)).toHaveLength(1);
    expect(html).not.toContain('covers/about.webp');
    expect(html).not.toContain('Gone');
    expect(html).not.toContain('0.11.0');
    expect(html).toContain('2026-12-09');
    expect(html).toContain('href="https://themes.siteorigin.com/releases/foundation/0.10.0/c.sopack" download="foundation-0.10.0.sopack"');
    expect(html).toContain('5.3 MB');
  });

  it('offers each picture at every width it is published in, sized for the place it fills', () => {
    const html = renderPage(index([theme({ releases: [release('1.0.0', 'a')] })]));
    const card = html.match(/<img srcset="([^"]*)" sizes="([^"]*)" src="([^"]*)"[^>]*>/)!;
    // Narrowest first, its full size last, so a card on a 1× screen loads the small one.
    expect(card[1]).toBe(
      'https://themes.siteorigin.com/covers/1.0.0-640.webp 640w, https://themes.siteorigin.com/covers/1.0.0-1280.webp 1280w, https://themes.siteorigin.com/covers/1.0.0.webp 2560w'
    );
    // Two themes or fewer stand two to a row; more, three beside the filters, and the phone cover at 43% of a card.
    expect(card[2]).toBe('(max-width: 379px) calc(100vw - 32px), (max-width: 675px) calc(100vw - 40px), (max-width: 899px) calc(46.5vw - 12px), (max-width: 1170px) calc(44.5vw - 87px), (max-width: 1750px) 37.3vw, min(calc(44.5vw - 126px), 700px)');
    expect(card[3]).toBe('https://themes.siteorigin.com/covers/1.0.0.webp');
    expect(card[0]).toContain('data-phone-sizes="(max-width: 379px) calc(43vw - 13.76px), (max-width: 675px) calc(43vw - 17.2px), (max-width: 899px) calc(20vw - 5.16px), (max-width: 1170px) calc(19.13vw - 37.41px), (max-width: 1750px) 16.04vw, min(calc(19.13vw - 54.18px), 301px)"');
    const many = renderPage(index(['a', 'b', 'c'].map((id) => theme({ id, name: id, releases: [release('1.0.0', id)] }))));
    expect(many).toContain('sizes="(max-width: 379px) calc(100vw - 32px), (max-width: 675px) calc(100vw - 40px), (max-width: 899px) calc(46.5vw - 12px), (max-width: 1170px) calc(44.5vw - 87px), (max-width: 1750px) 24.1vw, min(calc(29.67vw - 98px), 450px)"');
    // The preview's render, in the script's data, at every width; a picture published at one width lists that alone.
    expect(html).toContain('full-640.webp 640w, https://themes.siteorigin.com/renders/full-1280.webp 1280w, https://themes.siteorigin.com/renders/full.webp 2560w');
    expect(html).toContain('&quot;srcset&quot;:&quot;https://themes.siteorigin.com/covers/night.webp 1280w&quot;');
    expect(html).toContain(
      '<img id="picture" alt="" aria-describedby="ends" data-desktop-sizes="(max-width: 899px) 94vw, min(calc(90.24vw - 300.8px), 1353.6px)" data-phone-sizes="min(390px, 94vw)">'
    );
    // A URL keeps to one candidate.
    expect(srcset({ url: 'https://x.test/a b,c.webp', width: 10 })).toBe('https://x.test/a%20b%2Cc.webp 10w');
  });

  it('says how much of its page each preview shows, from the published alt text and never the picture’s height', () => {
    const html = renderPage(index([theme({ releases: [extents()] })]));
    const data = (html.match(/data-kits="([^"]*)"/)![1]).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
    const kits = JSON.parse(data) as { name: string; styles: { name: string; desktop?: { src: string; alt: string; extent?: string }; phone?: { src: string; alt: string; extent?: string } }[] }[];
    const [business, journal] = kits;
    const [own, night] = business.styles;
    // The top of a longer page, and a whole page, whatever their heights: each keeps the alt text that says which.
    expect(own.phone).toMatchObject({ extent: 'cut', alt: 'Foundation: the top part of the Start page of its Business site kit, on a phone.' });
    expect(own.desktop).toMatchObject({ extent: 'whole', src: 'https://themes.siteorigin.com/renders/whole.webp' });
    // In another style, its Home read by key, not as the kit's first page; a cover stands in where there is no render.
    expect(night.desktop).toMatchObject({ extent: 'whole', src: 'https://themes.siteorigin.com/renders/night.webp' });
    expect(night.phone).toMatchObject({ extent: 'cover', src: 'https://themes.siteorigin.com/covers/night-phone.webp' });
    // A render that says neither is claimed to be neither, and keeps its alt.
    expect(journal.styles[0].phone!.alt).toBe('Journal on a phone');
    expect(journal.styles[0].phone!.extent).toBeUndefined();
    expect(journal.styles[0].desktop).toMatchObject({ extent: 'cover' });
    expect(journal.styles[1].desktop).toMatchObject({ extent: 'cover', src: 'https://themes.siteorigin.com/covers/journal-night.webp' });
    // The whole stem is read, so a page, kit or theme named with either phrase changes nothing.
    const names = { theme: 'Foundation', page: 'The whole story', kit: 'Journal' };
    expect(renderExtent('Foundation: the top part of the The whole story page of its Journal site kit, on a phone.', names)).toBe('cut');
    expect(renderExtent('Foundation: the whole The whole story page of its Journal site kit, on a phone.', names)).toBe('whole');
    const tricky = { theme: 'Notes', page: 'Notes: the top part of the story', kit: 'Journal' };
    expect(renderExtent('Notes: the whole Notes: the top part of the story page of its Journal site kit, at desktop width.', tricky)).toBe('whole');
    const start = { theme: 'Foundation', page: 'Start', kit: 'Business' };
    expect(renderExtent('Foundation: the top part of the Start page of its Business site kit in its Night style, on a phone.', start)).toBe('cut');
    expect(renderExtent('Renamed: the whole Start page of its Business site kit, on a phone.', start)).toBeUndefined();
    expect(renderExtent('Foundation: the top part of the About page of its Business site kit, on a phone.', start)).toBeUndefined();
    expect(renderExtent('Foundation: the top part of the Start page of its Journal site kit, on a phone.', start)).toBeUndefined();
    expect(renderExtent('', names)).toBeUndefined();
  });

  it('gives each published theme, and no other, a rating on the 0–10 scale and a launch date that is an instant', () => {
    expect(Object.keys(editorial).sort()).toEqual(PUBLISHED_THEMES.map((theme) => theme.id).sort());
    expect(readEditorial(editorial)).toEqual(editorial);
    const one = { rating: 8.9, launchedAt: '2026-12-12T04:32:15Z' };
    expect(readEditorial({ foundation: { ...one, launchedAt: '2026-12-12T04:32:15.250Z' } }).foundation.launchedAt).toBe('2026-12-12T04:32:15.250Z');
    expect(() => readEditorial({ foundation: { rating: 8.9 } })).toThrow(/foundation needs a launchedAt/);
    expect(() => readEditorial({ foundation: { launchedAt: one.launchedAt } })).toThrow(/foundation needs a rating/);
    expect(() => readEditorial({ foundation: { ...one, rating: 10.5 } })).toThrow(/rating from 0 to 10/);
    expect(() => readEditorial({ foundation: { ...one, rating: '9' } })).toThrow(/rating from 0 to 10/);
    for (const launchedAt of ['2026-02-30T00:00:00Z', '2026-12-12', '2026-12-12T04:32:15+01:00', '2026-12-12T04:32:15.1Z'])
      expect(() => readEditorial({ foundation: { ...one, launchedAt } }), launchedAt).toThrow(/launchedAt that is an instant/);
    expect(() => readEditorial({ foundation: { ...one, score: 1 } })).toThrow(/takes only rating and launchedAt/);
    for (const rating of [0, 10]) expect(readEditorial({ foundation: { ...one, rating } }).foundation.rating).toBe(rating);
    for (const rating of [-0.01, Number.NaN, Number.POSITIVE_INFINITY]) expect(() => readEditorial({ foundation: { ...one, rating } }), String(rating)).toThrow(/rating from 0 to 10/);
    for (const id of ['1theme', 'Foundation', 'a'.repeat(41)]) expect(() => readEditorial({ [id]: one }), id).toThrow(/is not a theme ID/);
    for (const entry of [null, 9, [one]]) expect(() => readEditorial({ foundation: entry })).toThrow(/foundation is not an object/);
    for (const raw of [[], null, 'x']) expect(() => readEditorial(raw)).toThrow(/not an object/);
  });

  it('sorts by the index\'s unrounded rating without exposing scores, leaving unrated themes in catalogue order', () => {
    // Not the authored scores: the order is the index's, a rated tie keeps catalogue order, and 0 is a rating.
    const ratings: Record<string, number> = { low: 0, mid: 7.123457, tieA: 8.5, tieB: 8.5, near: 9.9, top: 9.987654 };
    const ids = ['new-z', 'near', 'tieB', 'low', 'top', 'tieA', 'mid', 'new-a'];
    const themes = ids.map((id) => theme({ id, name: id, releases: [release('1.0.0', id)], ...(id in ratings ? { rating: ratings[id] } : {}) }));
    const html = renderPage(index(themes));
    const cards = [...html.matchAll(/<li class="theme"[\s\S]*?<h2>([^<]+)<\/h2>/g)].map((m) => m[1]);
    expect(cards).toEqual(['top', 'near', 'tieB', 'tieA', 'mid', 'low', 'new-z', 'new-a']);
    expect(themes.map((t) => t.id)).toEqual(ids);
    expect(html).not.toMatch(/data-(rating|score)|"rating"|&quot;rating/);
    expect(html).not.toContain('9.987654');
    expect(html).not.toContain('7.123457');
  });

  it('keeps the file and installation help when a release lacks pictures, and shows an empty catalogue without controls', () => {
    const noPictures = release('1.0.0', 'a');
    noPictures.offers.covers = [];
    noPictures.offers.renders = [];
    const html = renderPage(index([theme({ releases: [noPictures] })]));
    expect(html).toContain('download="foundation-1.0.0.sopack"');
    expect(html).toContain('Settings → Themes');
    expect(html).not.toContain('class="cover" href=');
    const empty = renderPage(index([]));
    expect(empty).toContain('No themes are available');
    expect(empty).not.toContain('<search>');
    expect(empty).not.toContain('<script>');
  });

  it('escapes what the index says', () => {
    const html = renderPage(index([theme({ name: '<script>x</script>', description: 'a "b" & c', releases: [release('0.1.0', 'a')] })]));
    expect(html).not.toContain('<script>x</script>');
    expect(html.match(/<script>/g)).toHaveLength(1);
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('a &quot;b&quot; &amp; c');
  });

  it('still says what the place is when the index cannot be read, and is not cached then', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 503 })));
    const res = await worker.fetch(new Request('https://themes.siteorigin.com/'));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.text()).toContain('could not be read');
  });

  it('reads the index from the same domain and is cached as the index is', async () => {
    const got = vi.fn(async (_url: URL) => Response.json(signed(index([theme({ releases: [release('0.1.0', 'a')] })]))));
    vi.stubGlobal('fetch', got);
    const res = await worker.fetch(new Request('https://themes.siteorigin.com/'));
    expect(String(got.mock.calls[0][0])).toBe('https://themes.siteorigin.com/index.json');
    expect(res.headers.get('cache-control')).toBe('public, max-age=60');
    expect(res.headers.get('content-type')).toMatch(/^text\/html/);
    const html = await res.text();
    expect(html).toContain('<h2>Foundation</h2>');
    expect(html).toContain('<meta name="color-scheme" content="only light">');
    const script = html.match(/<script>([\s\S]+?)<\/script>/)![1];
    const hash = createHash('sha256').update(script).digest('base64');
    expect(res.headers.get('content-security-policy')).toContain(`script-src 'sha256-${hash}';`);
  });

  it('serves the index readable at /themes.json, and nothing when it cannot be read', async () => {
    const i = index([theme({ releases: [release('0.1.0', 'a')] })]);
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(signed(i))));
    const res = await worker.fetch(new Request('https://themes.siteorigin.com/themes.json'));
    expect(res.headers.get('content-type')).toMatch(/^application\/json/);
    expect(await res.text()).toBe(`${JSON.stringify(i, null, 2)}\n`);
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 500 })));
    expect((await worker.fetch(new Request('https://themes.siteorigin.com/themes.json'))).status).toBe(503);
  });

  it('preserves the JSON payload and HEAD response headers independently of the gallery', async () => {
    const data = index([theme({ id: 'unrated' }), theme({ releases: [release('1.0.0', 'a')] })]);
    vi.stubGlobal('fetch', async () => Response.json(signed(data)));
    for (const path of ['/', '/themes.json']) {
      const res = await worker.fetch(new Request('https://themes.siteorigin.com' + path, { method: 'HEAD' }));
      expect(res.body).toBeNull();
      expect(res.headers.get('cache-control')).toBe('public, max-age=60');
    }
    const res = await worker.fetch(new Request('https://themes.siteorigin.com/themes.json'));
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    expect(await res.json()).toEqual(data);
  });

  // Runs where Playwright's Chromium is installed (`npx playwright install chromium`). CI also checks the server-rendered page on runners without a browser.
  it.skipIf(!existsSync(chromium.executablePath()))('filters and previews matching site kits under the Worker policy', async () => {
    const origin = 'https://themes.siteorigin.com';
    const data = index([theme({ tags: ['newsletter', 'interiors'], releases: [release('1.0.0', 'a')] })]);
    vi.stubGlobal('fetch', async () => Response.json(signed(data)));
    const response = await worker.fetch(new Request(origin));
    const body = await response.text();
    const browser = await chromium.launch();
    try {
      const errors: string[] = [];
      const openPage = async (javaScriptEnabled: boolean) => {
        const page = await browser.newPage({ viewport: { width: 360, height: 800 }, hasTouch: true, colorScheme: 'dark', javaScriptEnabled });
        page.on('pageerror', (e) => errors.push(e.message));
        await page.route('**/*', (route) => route.request().url() === origin + '/'
          ? route.fulfill({ body, headers: Object.fromEntries(response.headers) })
          : route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="64"/>' }));
        await page.goto(origin);
        return page;
      };
      const plain = await openPage(false);
      expect(await plain.locator('search:visible, #toggle:visible, .devices:visible, .views:visible, .kit').count()).toBe(0);
      expect(await plain.locator('.theme summary').isVisible()).toBe(true);
      expect(await plain.getByRole('link', { name: 'Download Foundation' }).isVisible()).toBe(true);
      await plain.close();

      const page = await openPage(true);
      expect(await page.locator('html').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(255, 255, 255)');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
      await page.getByRole('button', { name: 'Filters' }).click();
      await page.getByLabel('Blog & magazine').check();
      expect(await page.locator('.cover img').getAttribute('src')).toBe(origin + '/covers/journal.webp');
      // The preview loads nothing until it is opened.
      expect(await page.locator('#picture').evaluate((img) => [img.getAttribute('src'), img.getAttribute('srcset')])).toEqual([null, null]);
      await page.getByRole('link', { name: 'Preview Foundation' }).click();
      expect(await page.getByRole('dialog').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(255, 255, 255)');
      expect(await page.locator('#kit').inputValue()).toBe('Journal');
      await page.locator('#kit').selectOption({ label: 'Business' });
      expect(await page.locator('#picture').getAttribute('src')).toBe(origin + '/renders/full.webp');
      // A phone's stage is narrow: the browser takes the narrowest width of the render that fills it.
      await expect.poll(() => page.locator('#picture').evaluate((img: HTMLImageElement) => img.currentSrc)).toBe(origin + '/renders/full-640.webp');
      await page.locator('#style').selectOption({ label: 'Night' });
      expect(await page.locator('#picture').getAttribute('src')).toBe(origin + '/covers/night.webp');
      // A picture published at one width replaces every width of the one before.
      await expect.poll(() => page.locator('#picture').evaluate((img: HTMLImageElement) => img.currentSrc)).toBe(origin + '/covers/night.webp');
      await page.locator('#style').selectOption({ label: 'Default' });
      await page.getByRole('dialog').getByLabel('Mobile').check();
      expect(await page.locator('#picture').getAttribute('src')).toBe(origin + '/covers/p.webp');
      // A phone page takes the phone's sizes.
      expect(await page.locator('#picture').getAttribute('sizes')).toBe('min(390px, 94vw)');
      await page.keyboard.press('Escape');
      await expect.poll(() => page.locator('#picture').evaluate((img) => [img.getAttribute('src'), img.getAttribute('srcset')])).toEqual([null, null]);
      // The Business kit matches this search but the Blog & magazine filter selects Journal.
      await page.getByRole('searchbox').fill('interiors');
      expect(await page.getByText('No matching themes').isVisible()).toBe(true);
      await page.getByRole('button', { name: 'Show all themes' }).click();
      expect(await page.locator('.theme').isVisible()).toBe(true);
      // Back to the Business kit's own cover, at the width a phone's card needs.
      await page.getByRole('searchbox').fill('Foundation interiors');
      expect(await page.locator('.cover img').getAttribute('src')).toBe(origin + '/covers/1.0.0.webp');
      await expect.poll(() => page.locator('.cover img').evaluate((img: HTMLImageElement) => img.currentSrc)).toBe(origin + '/covers/1.0.0-640.webp');
      await page.getByRole('searchbox').fill('Foundation NEWSLETTER');
      expect(await page.locator('.cover img').getAttribute('src')).toBe(origin + '/covers/journal.webp');
      expect(errors).toEqual([]);
    } finally {
      await browser.close();
    }
  }, 30_000);

  it.skipIf(!existsSync(chromium.executablePath()))('tells a visitor when a preview ends before its page does, and only for the picture shown', async () => {
    const origin = 'https://themes.siteorigin.com';
    vi.stubGlobal('fetch', async () => Response.json(signed(index([theme({ releases: [extents()] })]))));
    const response = await worker.fetch(new Request(origin));
    const body = await response.text();
    const browser = await chromium.launch();
    try {
      const errors: string[] = [];
      const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
      page.on('pageerror', (e) => errors.push(e.message));
      // Pictures answer at once unless held, and fail when listed in `broken`.
      const held = new Set<string>();
      const waiting = new Map<string, () => void>();
      const broken = new Set<string>();
      /** Lets a held picture's response go, once its request has come. */
      const release = async (name: string) => {
        await expect.poll(() => waiting.has(name)).toBe(true);
        held.delete(name);
        waiting.get(name)!();
        waiting.delete(name);
      };
      await page.route('**/*', async (route) => {
        const url = route.request().url();
        if (url === origin + '/') return route.fulfill({ body, headers: Object.fromEntries(response.headers) });
        const name = new URL(url).pathname;
        if (held.has(name)) await new Promise<void>((go) => waiting.set(name, go));
        if (broken.has(name)) return route.fulfill({ status: 404, body: '' });
        return route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="64"/>' });
      });
      await page.goto(origin);
      const picture = page.locator('#picture');
      const notice = page.locator('#ends');
      const status = page.getByRole('status');
      const cut = 'Preview ends here. The page continues.';
      const first = 'This preview shows only the first screen.';
      /** Nothing is said under the picture, and nothing is left in its description. */
      const silent = async () => {
        expect(await notice.isHidden()).toBe(true);
        expect(await notice.textContent()).toBe('');
      };
      const loading = async () => {
        await expect.poll(() => status.textContent()).toBe('Loading preview…');
        expect(await picture.isHidden()).toBe(true);
        await silent();
      };
      const shows = async (src: string, words: string | null) => {
        await expect.poll(() => picture.isVisible()).toBe(true);
        expect(await picture.getAttribute('src')).toBe(origin + src);
        expect(await picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
        expect(await status.textContent()).toBe('');
        if (words === null) await silent();
        else {
          expect(await notice.isVisible()).toBe(true);
          expect(await notice.textContent()).toBe(words);
        }
      };
      const screen = (name: 'Desktop' | 'Mobile') => page.getByRole('dialog').getByLabel(name).check();

      // A phone preview of a page longer than its render: the notice under it, as its description, and its own alt.
      await page.getByRole('radio', { name: 'Mobile' }).first().check({ force: true });
      held.add('/renders/cut.webp');
      await page.getByRole('link', { name: 'Preview Foundation' }).click();
      expect(await page.locator('#kit').inputValue()).toBe('Business');
      await loading();
      await release('/renders/cut.webp');
      await shows('/renders/cut.webp', cut);
      expect(await picture.getAttribute('alt')).toBe('Foundation: the top part of the Start page of its Business site kit, on a phone.');
      expect(await picture.getAttribute('class')).toContain('cut');
      expect(await page.getByRole('img', { description: cut }).count()).toBe(1);

      // The whole page at desktop width, in an image of its own: the notice goes as soon as the choice changes.
      const retired = (await picture.elementHandle())!;
      held.add('/renders/whole.webp');
      await screen('Desktop');
      await loading();
      expect(await retired.evaluate((img) => img.isConnected)).toBe(false);
      // A late load or error of the picture it replaced, while this one still loads, says nothing of this one.
      await retired.evaluate((img) => img.dispatchEvent(new Event('load')));
      await loading();
      await retired.evaluate((img) => img.dispatchEvent(new Event('error')));
      await loading();
      await release('/renders/whole.webp');
      await shows('/renders/whole.webp', null);
      expect(await picture.getAttribute('class')).not.toContain('cut');
      expect(await picture.getAttribute('alt')).toBe('Foundation: the whole Start page of its Business site kit, at desktop width.');

      // On a phone from style to style: cut, a cover alone, cut again; then the other style's whole page at desktop width.
      await screen('Mobile');
      await shows('/renders/cut.webp', cut);
      await page.locator('#style').selectOption({ label: 'Night' });
      await shows('/covers/night-phone.webp', first);
      expect(await picture.getAttribute('class')).not.toContain('cut');
      await page.locator('#style').selectOption({ label: 'Default' });
      await shows('/renders/cut.webp', cut);
      await page.locator('#style').selectOption({ label: 'Night' });
      await screen('Desktop');
      await shows('/renders/night.webp', null);

      // Another kit: its Home's cover alone, then on a phone a render that says neither, of which nothing is claimed.
      await page.locator('#kit').selectOption({ label: 'Journal' });
      await shows('/covers/journal.webp', first);
      await screen('Mobile');
      await shows('/renders/journal-phone.webp', null);
      expect(await picture.getAttribute('alt')).toBe('Journal on a phone');

      // A picture shown, then failing (another width of it, say): its notice goes with it.
      await screen('Desktop');
      await shows('/covers/journal.webp', first);
      await picture.evaluate((img) => img.dispatchEvent(new Event('error')));
      expect(await status.textContent()).toBe('This preview is unavailable.');
      expect(await picture.isHidden()).toBe(true);
      await silent();
      // A picture that never arrives.
      broken.add('/covers/journal-night.webp');
      await page.locator('#style').selectOption({ label: 'Night' });
      await expect.poll(() => status.textContent()).toBe('This preview is unavailable.');
      expect(await picture.isHidden()).toBe(true);
      await silent();

      // Closed: nothing said, even by a load that arrives afterwards. Opened again on the phone, the cut page's notice
      // comes back with its picture.
      await page.locator('#kit').selectOption({ label: 'Business' });
      await screen('Mobile');
      await shows('/renders/cut.webp', cut);
      const closed = (await picture.elementHandle())!;
      await page.keyboard.press('Escape');
      await expect.poll(() => page.getByRole('dialog').isHidden()).toBe(true);
      // The dialog's close event, which clears the notice, comes a moment after it is hidden.
      await expect.poll(() => notice.textContent()).toBe('');
      await silent();
      await closed.evaluate((img) => img.dispatchEvent(new Event('load')));
      await silent();
      await page.getByRole('link', { name: 'Preview Foundation' }).click();
      await shows('/renders/cut.webp', cut);
      expect(errors).toEqual([]);
    } finally {
      await browser.close();
    }
  }, 30_000);

  it.skipIf(!existsSync(chromium.executablePath()))('browses every site kit with its theme, filtered and previewed under the Worker policy', async () => {
    const workshop = kitsRelease('workshop', [
      { id: 'harbour', name: 'Harbour Plumbing', tags: ['plumber', 'workshop'], pictures: 'desktop' },
      { id: 'westside', name: 'Westside Workshop', tags: ['mechanic'] },
      { id: 'grain', name: 'Form & Grain', tags: ['joinery'], pictures: 'phone' },
      { id: 'estates', name: 'Wills & Estates', tags: ['legal'], pictures: 'night' },
      { id: 'learning', name: 'Clear Path Learning', types: ['community'], tags: ['tutor'], pictures: 'none' }
    ], 'westside');
    const data = index([
      theme({ id: 'workshop', name: 'Workshop', rating: 8, tags: ['plumber', 'workshop', 'mechanic', 'joinery', 'legal', 'tutor'], releases: [workshop] }),
      theme({ rating: 9, tags: ['newsletter', 'interiors'], releases: [release('1.0.0', 'a')] })
    ]);
    const browser = await chromium.launch();
    try {
      const { page, errors, pictures } = await openGallery(browser, data, { width: 360, height: 800 });
      const heading = () => page.locator('.tools h2').textContent();
      const kits = () => page.locator('.kit:visible h2').allTextContents();
      const focused = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
      const renders = () => pictures.filter((p) => p.startsWith('/renders/'));
      expect(await heading()).toBe('All themes (2)');
      expect(await page.locator('.kit').count()).toBe(0);

      // The switch is a pair of radios: the arrow key moves to the kits, which keep the themes' order and their own.
      await page.getByRole('radio', { name: 'Themes' }).focus();
      await page.keyboard.press('ArrowRight');
      expect(await heading()).toBe('All site kits (7)');
      expect(await kits()).toEqual(['Business', 'Journal', 'Westside Workshop', 'Harbour Plumbing', 'Form & Grain', 'Wills & Estates', 'Clear Path Learning']);
      expect(await page.locator('.kit p').allTextContents()).toEqual([...Array(2).fill('Foundation theme'), ...Array(5).fill('Workshop theme')]);
      expect(await page.locator('.theme:visible').count()).toBe(0);
      expect(await page.locator('.kit img').evaluateAll((imgs) => imgs.map((img) => img.getAttribute('loading')))).toEqual(Array(5).fill('lazy'));
      // On a phone the switch takes a row of its own above the heading, one card to a row, nothing wider than the screen.
      const [views, tools, title] = await Promise.all(['.views', '.tools', '.tools h2'].map((s) => page.locator(s).boundingBox()));
      expect(views!.width).toBe(tools!.width);
      expect(views!.y + views!.height).toBeLessThanOrEqual(title!.y);
      expect(await page.locator('.kits').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
      // A kit with only a phone cover shows it on Desktop too.
      expect(await page.locator('.kit').nth(4).locator('img').evaluate((img) => [img.getAttribute('src'), img.className]))
        .toEqual(['https://themes.siteorigin.com/covers/workshop-grain-phone.webp', 'phone']);
      // A kit with no picture keeps its name and its theme's download, and has nothing to preview.
      const learning = page.locator('.kit').nth(6);
      expect(await learning.locator('div.cover').textContent()).toBe('Clear Path Learning');
      expect(await learning.getByRole('link', { name: /^Preview/ }).count()).toBe(0);
      expect(await learning.getByRole('link', { name: 'Download Workshop 1.0.0, 2.0 MB' }).getAttribute('href')).toBe('https://themes.siteorigin.com/releases/workshop/1.0.0/workshop.sopack');
      // One with pictures only in another style shows its name and previews that style.
      expect(await page.locator('.kit').nth(5).locator('a.cover b').textContent()).toBe('Wills & Estates');

      // A theme-view search swaps in its first matching kit, not the default.
      await page.getByRole('radio', { name: 'Themes' }).click();
      await page.getByRole('searchbox').fill('plumber');
      expect(await heading()).toBe('Results (1)');
      expect(await page.locator('.theme:visible .cover img').getAttribute('src')).toBe('https://themes.siteorigin.com/covers/workshop-harbour-desktop.webp');
      // Two kits of one theme match one search: the theme view shows the theme once, the kit view both.
      await page.getByRole('searchbox').fill('workshop');
      expect(await heading()).toBe('Results (1)');
      await page.getByRole('radio', { name: 'Site kits' }).click();
      expect(await heading()).toBe('Results (2)');
      expect(await kits()).toEqual(['Westside Workshop', 'Harbour Plumbing']);
      // The screen chosen applies to each kit that has a phone cover.
      await page.locator('.tools').getByLabel('Mobile').check();
      expect(await page.locator('.kit:visible .cover img').evaluateAll((imgs) => imgs.map((img) => [img.getAttribute('src'), img.className])))
        .toEqual([['https://themes.siteorigin.com/covers/workshop-westside-phone.webp', 'phone'], ['https://themes.siteorigin.com/covers/workshop-harbour-desktop.webp', '']]);
      // Nothing so far has fetched a render.
      expect(renders()).toEqual([]);

      // The second match opens itself, its render loading only now; focus returns to it even when it never had focus.
      const harbour = 'Preview Harbour Plumbing, a site kit in Workshop';
      await page.getByRole('searchbox').focus();
      await page.getByRole('link', { name: harbour }).dispatchEvent('click');
      const dialog = page.getByRole('dialog');
      expect(await dialog.isVisible()).toBe(true);
      expect(await page.locator('#kit').inputValue()).toBe('Harbour Plumbing');
      expect(await page.locator('#picture').getAttribute('src')).toBe('https://themes.siteorigin.com/renders/workshop-harbour-desktop.webp');
      await expect.poll(renders).toEqual(['/renders/workshop-harbour-desktop.webp']);
      await page.keyboard.press('Escape');
      await expect.poll(focused).toBe(harbour);

      // From the keyboard a kit opens in its own style, says which theme the download installs, and takes focus back.
      await page.getByRole('searchbox').fill('mechanic');
      const westside = 'Preview Westside Workshop, a site kit in Workshop';
      await page.getByRole('link', { name: westside }).focus();
      await page.keyboard.press('Enter');
      expect(await page.locator('#kit').inputValue()).toBe('Westside Workshop');
      expect(await page.locator('#style').inputValue()).toBe('Default');
      expect(await page.locator('#picture').getAttribute('src')).toBe('https://themes.siteorigin.com/covers/workshop-westside-phone.webp');
      expect(await page.locator('#installs').textContent()).toBe('The download installs the whole Workshop theme: 5 site kits and 1 variation.');
      const download = dialog.getByRole('link', { name: /^Download/ });
      expect(await download.evaluate((a) => [a.getAttribute('href'), a.getAttribute('download')]))
        .toEqual(['https://themes.siteorigin.com/releases/workshop/1.0.0/workshop.sopack', 'workshop-1.0.0.sopack']);
      await page.keyboard.press('Escape');
      expect(await dialog.isVisible()).toBe(false);
      expect(await focused()).toBe(westside);

      // A kit whose only pictures are in Night opens in Night, and the close button gives focus back to it.
      await page.getByRole('searchbox').fill('legal');
      await page.getByRole('link', { name: 'Preview Wills & Estates, a site kit in Workshop' }).click();
      expect(await page.locator('#kit').inputValue()).toBe('Wills & Estates');
      expect(await page.locator('#style').inputValue()).toBe('Night');
      expect(await page.locator('#picture').getAttribute('src')).toBe('https://themes.siteorigin.com/renders/workshop-estates-desktop-night.webp');
      await page.getByRole('button', { name: 'Close preview' }).click();
      expect(await focused()).toBe('Preview Wills & Estates, a site kit in Workshop');

      // Another theme's kit names that theme's download.
      await page.getByRole('searchbox').fill('newsletter');
      await page.getByRole('link', { name: 'Preview Journal, a site kit in Foundation' }).click();
      expect(await page.locator('#installs').textContent()).toBe('The download installs the whole Foundation theme: 2 site kits and 1 variation.');
      expect(await download.evaluate((a) => [a.getAttribute('href'), a.getAttribute('download')]))
        .toEqual(['https://themes.siteorigin.com/releases/foundation/1.0.0/a.sopack', 'foundation-1.0.0.sopack']);
      await page.keyboard.press('Escape');

      // The site type and the search apply to the same kit: a Business kit's word with Community finds nothing.
      await page.getByRole('searchbox').fill('');
      await page.getByRole('button', { name: 'Filters' }).click();
      await page.getByLabel('Community').check();
      expect(await kits()).toEqual(['Clear Path Learning']);
      await page.getByRole('searchbox').fill('mechanic');
      expect(await heading()).toBe('Results (0)');
      expect(await page.locator('.kit:visible').count()).toBe(0);
      expect(await page.getByRole('heading', { name: 'No matching site kits' }).isVisible()).toBe(true);
      await page.getByRole('button', { name: 'Show all site kits' }).click();
      expect(await heading()).toBe('All site kits (7)');
      expect(await page.getByLabel('Community').isChecked()).toBe(false);
      expect(await page.getByRole('heading', { name: 'No matching site kits' }).isVisible()).toBe(false);
      expect(errors).toEqual([]);
    } finally {
      await browser.close();
    }
  }, 30_000);

  it.skipIf(!existsSync(chromium.executablePath()))('lists a large catalogue’s kits in the themes’ order, loading covers as they come into view', async () => {
    // Rated in reverse of the catalogue's order, each with its third kit as the default.
    const themes = Array.from({ length: 25 }, (_, t) => theme({
      id: `t${t}`, name: `Theme ${t}`, rating: t / 10,
      releases: [kitsRelease(`t${t}`, Array.from({ length: 6 }, (_, k) => ({ id: `k${k}`, name: `Kit ${t}.${k}` })), 'k2')]
    }));
    const browser = await chromium.launch();
    try {
      const { page, errors, pictures } = await openGallery(browser, index(themes), { width: 1280, height: 900 });
      const order = themes.toReversed().map((_, i) => 24 - i);
      expect(await page.locator('.theme h2').allTextContents()).toEqual(order.map((t) => `Theme ${t}`));
      await page.getByRole('radio', { name: 'Site kits' }).check();
      expect(await page.locator('.tools h2').textContent()).toBe('All site kits (150)');
      expect(await page.locator('.kit h2').allTextContents()).toEqual(order.flatMap((t) => [2, 0, 1, 3, 4, 5].map((k) => `Kit ${t}.${k}`)));
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1280);
      expect(await page.locator('.kits').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(3);
      // A kit cover the theme view never showed loads at the top; the last waits until it is near, and no render loads
      // before a preview opens.
      await expect.poll(() => pictures.includes('/covers/t24-k0-desktop.webp')).toBe(true);
      expect(pictures).not.toContain('/covers/t0-k5-desktop.webp');
      await page.locator('.kit').last().scrollIntoViewIfNeeded();
      await expect.poll(() => pictures.includes('/covers/t0-k5-desktop.webp')).toBe(true);
      expect(pictures.filter((p) => p.startsWith('/renders/'))).toEqual([]);
      await page.getByRole('link', { name: 'Preview Kit 0.5, a site kit in Theme 0' }).click();
      await expect.poll(() => pictures.filter((p) => p.startsWith('/renders/'))).toEqual(['/renders/t0-k5-desktop.webp']);
      await page.keyboard.press('Escape');
      await page.getByRole('searchbox').fill('kit 13.4');
      expect(await page.locator('.kit:visible h2').allTextContents()).toEqual(['Kit 13.4']);
      expect(errors).toEqual([]);
    } finally {
      await browser.close();
    }
  }, 30_000);

  // Each place's `sizes` says how wide it really is: never narrower (a blurred picture), and never so much wider that it
  // fetches a larger width than the place needs.
  it.skipIf(!existsSync(chromium.executablePath()))('sizes each card and the preview to the place it fills', async () => {
    const origin = 'https://themes.siteorigin.com';
    const browser = await chromium.launch();
    try {
      // One theme of two kits, three of two, and one theme of three kits: each grid sizes by its own count.
      const trio = kitsRelease('trio', ['x', 'y', 'z'].map((id) => ({ id, name: id })));
      for (const count of [1, 3, 'trio'] as const) {
        const data = index(count === 'trio' ? [theme({ id: 'a', name: 'a', releases: [trio] })] : ['a', 'b', 'c'].slice(0, count).map((id) => theme({ id, name: id, releases: [release('1.0.0', id)] })));
        const body = renderPage(data);
        for (const width of [360, 600, 800, 1000, 1280, 1600, 1800, 2000]) {
          const page = await browser.newPage({ viewport: { width, height: 900 } });
          await page.route('**/*', (route) => route.request().url() === origin + '/'
            ? route.fulfill({ body, contentType: 'text/html' })
            : route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="64"/>' }));
          await page.goto(origin);
          /** The width `sizes` gives `img`, read back by the browser from a candidate every pixel, beside its shown width. */
          const measure = (selector: string, sizes: 'desktopSizes' | 'phoneSizes', phone = false) =>
            page.locator(selector).first().evaluate(async (img: HTMLImageElement, [key, phone]) => {
              const probe = new Image();
              probe.sizes = img.dataset[key as string]!;
              // URLs of its own, since a browser may take a candidate it holds already.
              const own = Math.random().toString(36).slice(2);
              probe.srcset = Array.from({ length: 2000 }, (_, i) => `/${own}/w${i + 1} ${i + 1}w`).join(', ');
              img.classList.toggle('phone', phone as boolean);
              img.style.display = 'block';
              document.body.append(probe);
              probe.style.position = 'absolute';
              for (let frame = 0; frame < 60 && !probe.currentSrc; frame++) await new Promise((r) => setTimeout(r, 16));
              const chosen = probe.currentSrc.match(/\/w(\d+)$/);
              if (!chosen) throw new Error(`no candidate chosen for sizes "${probe.sizes}" (${probe.currentSrc})`);
              return { said: Number(chosen[1]), shown: img.getBoundingClientRect().width };
            }, [sizes, phone] as const);
          const near = ({ said, shown }: { said: number; shown: number }, label: string) => {
            expect(said, `${label} at ${width}px: sizes says ${said}, shown ${shown}`).toBeGreaterThanOrEqual(Math.floor(shown) - 1);
            expect(said, `${label} at ${width}px: sizes says ${said}, shown ${shown}`).toBeLessThanOrEqual(shown * 1.08 + 8);
          };
          near(await measure('.cover img', 'desktopSizes'), `${count}-theme card`);
          near(await measure('.cover img', 'phoneSizes', true), `${count}-theme phone card`);
          await page.getByRole('radio', { name: 'Site kits' }).check();
          if (width === 1280) {
            // Each grid's columns follow its own count: one theme of three kits stands two to a row, its kits three.
            const columns = (selector: string) => page.locator(selector).evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
            await page.getByRole('radio', { name: 'Themes' }).check();
            expect(await columns('.themes'), `${count} themes`).toBe(count === 3 ? 3 : 2);
            await page.getByRole('radio', { name: 'Site kits' }).check();
            expect(await columns('.kits'), `${count} kits`).toBe(count === 1 ? 2 : 3);
          }
          near(await measure('.kit .cover img', 'desktopSizes'), `${count}-theme kit card`);
          near(await measure('.kit .cover img', 'phoneSizes', true), `${count}-theme phone kit card`);
          await page.getByRole('radio', { name: 'Themes' }).check();
          if (count === 1) {
            await page.getByRole('link', { name: 'Preview a' }).click();
            await page.locator('#picture').evaluate((img: HTMLImageElement) => { img.hidden = false; img.classList.remove('phone'); });
            near(await measure('#picture', 'desktopSizes'), 'desktop preview');
            near(await measure('#picture', 'phoneSizes', true), 'phone preview');
          }
          await page.close();
        }
      }
    } finally {
      await browser.close();
    }
  }, 60_000);
});

describe('a theme whose pictures are in a previews file', () => {
  const origin = 'https://themes.example.test';
  const NOW = new Date('2026-12-16T06:00:00Z');
  const shape = { kits: 2, pages: 4, styles: 3 };
  const { index: data, files } = separatePreviews(nextIndex(null, [testRelease('aurora', shape), testRelease('borealis', shape)], [], NOW).index, origin);
  const file = signIndex(data, catalogueTestKey(), null, NOW);
  const paths = files.map((f) => `/kits/${f.theme}/${f.sha256}.json`);
  /** The bucket the Worker reads: the index, and each previews file unless `broken` lists its theme. */
  const bucket = (broken: Set<string> = new Set(), signedIndex: () => string = () => file) => async (url: URL | string) => {
    const at = new URL(url).pathname.slice(1);
    if (at === 'index.json') return new Response(signedIndex());
    const found = files.find((f) => f.key === at && !broken.has(f.theme));
    return found ? new Response(Buffer.from(found.bytes)) : new Response('', { status: 404 });
  };
  const ask = (path: string, init?: RequestInit) => worker.fetch(new Request(origin + path, init));
  afterEach(() => vi.unstubAllGlobals());

  it('has only its opening covers in the page, and every style, the whole page and its words from the Worker', async () => {
    vi.stubGlobal('fetch', bucket());
    const html = await (await ask('/')).text();
    expect(html).toContain(`data-more="${paths[0]}"`);
    expect(html).not.toContain('/renders/');
    expect(html).not.toContain('Style 1 style');
    // Far less than the previews files themselves.
    expect(html.length).toBeLessThan(files[0].bytes.length);

    const res = await ask(paths[0]);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/json; charset=utf-8');
    const kits = (await res.json()) as ReturnType<typeof kitPreviews>;
    // Just what the page would have held had the index listed every picture.
    const whole = testRelease('aurora', shape).release.offers;
    expect(kits).toEqual(JSON.parse(JSON.stringify(kitPreviews('Theme aurora', whole))));
    expect(kits.map((k) => [k.id, k.styles.map((s) => s.name)])).toEqual([['kit-0', ['Default', 'Style 0', 'Style 1']], ['kit-1', ['Default', 'Style 0', 'Style 1']]]);
    const night = whole.renders!.find((r) => r.kit === 'kit-1' && r.page === 'page-0' && r.viewport === 'phone' && r.variation === 'style-1')!;
    expect(kits[1].styles[2].phone).toEqual({ src: night.url, srcset: srcset(night), alt: night.alt, extent: 'whole' });
    const head = await ask(paths[0], { method: 'HEAD' });
    expect([head.status, await head.text()]).toEqual([200, '']);
  });

  it('answers only for the release the catalogue offers now, and says when its file or the index can\'t be read', async () => {
    vi.stubGlobal('fetch', bucket(new Set(['aurora'])));
    const status = async (path: string) => {
      const res = await ask(path);
      if (!res.ok) expect(res.headers.get('cache-control'), path).toBe('no-store');
      return res.status;
    };
    expect(await status(paths[0])).toBe(503);
    expect(await status(paths[1])).toBe(200);
    // Another release's file, a theme it lacks, and one release's file under another theme.
    expect(await status(`/kits/aurora/${'0'.repeat(64)}.json`)).toBe(404);
    expect(await status(`/kits/corona/${files[0].sha256}.json`)).toBe(404);
    expect(await status(paths[1].replace('borealis', 'aurora'))).toBe(404);
    expect(await status('/kits/borealis.json')).toBe(404);
    // Something else at the file's address: another theme's, or its own with one kit's phone picture in place of another's.
    const own = JSON.parse(Buffer.from(files[0].bytes).toString()) as CataloguePreviews;
    const phone = (kit: string) => own.renders!.findIndex((r) => r.kit === kit && r.page === 'page-0' && r.viewport === 'phone' && !r.variation);
    own.renders![phone('kit-1')] = { ...own.renders![phone('kit-0')], kit: 'kit-1' };
    for (const other of [Buffer.from(files[1].bytes), Buffer.from(JSON.stringify(own))]) {
      vi.stubGlobal('fetch', async (url: URL) => (new URL(url).pathname === '/index.json' ? new Response(file) : new Response(other)));
      expect(await status(paths[0])).toBe(503);
    }
    vi.stubGlobal('fetch', async () => new Response('', { status: 500 }));
    expect(await status(paths[0])).toBe(503);
  });

  it.skipIf(!existsSync(chromium.executablePath()))('loads its previews when one is opened, and shows the covers it has when they can\'t be loaded', async () => {
    const broken = new Set(['borealis']);
    let current = file;
    vi.stubGlobal('fetch', bucket(broken, () => current));
    const home = await ask('/');
    const body = await home.text();
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => /Content Security Policy/i.test(m.text()) && errors.push(m.text()));
      const asked: string[] = [];
      let hold: Promise<void> | undefined;
      let coversFail = false;
      await page.route('**/*', async (route) => {
        const { pathname } = new URL(route.request().url());
        if (pathname === '/') return route.fulfill({ body, headers: Object.fromEntries(home.headers) });
        if (pathname.startsWith('/covers/') && coversFail) return route.fulfill({ status: 404 });
        if (!pathname.startsWith('/kits/')) return route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="64"/>' });
        asked.push(pathname);
        if (pathname === paths[0]) await hold;
        const res = await ask(pathname);
        return route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: await res.text() });
      });
      await page.goto(origin + '/');
      const open = (name: string) => page.getByRole('link', { name: `Preview ${name}` }).click();
      const picture = page.locator('#picture');
      const status = page.locator('[role=status]');
      const close = async () => {
        await page.keyboard.press('Escape');
        await expect.poll(() => page.getByRole('dialog').isHidden()).toBe(true);
        await expect.poll(() => page.locator('#ends').textContent()).toBe('');
      };
      const styles = () => page.locator('#style option').allTextContents();
      const url = (theme: string, folder: 'covers' | 'renders', kit: string, viewport: string, variation?: string) =>
        testRelease(theme, shape).release.offers[folder]!.find((p) => p.kit === kit && p.page === 'page-0' && p.viewport === viewport && p.variation === variation)!.url;
      // A picture, and what the status region tells everyone, a screen reader's listener included, once it is shown.
      const shows = async (src: string, said = '') => {
        await expect.poll(() => picture.getAttribute('src')).toBe(src);
        await expect.poll(() => picture.isVisible()).toBe(true);
        expect(await status.textContent()).toBe(said);
        expect(await page.locator('#ends').textContent()).toBe(src.includes('/covers/') ? 'This preview shows only the first screen.' : '');
      };
      expect(asked).toEqual([]);

      // While the rest is on its way the preview says it is loading, and shows no cover to be replaced a moment later.
      let go = () => {};
      hold = new Promise<void>((r) => (go = r));
      await open('Theme aurora');
      await expect.poll(() => status.textContent()).toBe('Loading preview…');
      await page.locator('#kit').selectOption({ label: 'Kit 1' });
      expect(await status.textContent()).toBe('Loading preview…');
      expect(await picture.getAttribute('src')).toBeNull();
      go();
      hold = undefined;
      // Then the kit chosen meanwhile, whole, and in every style on both screens.
      await shows(url('aurora', 'renders', 'kit-1', 'desktop'));
      expect(await page.locator('#kit').inputValue()).toBe('Kit 1');
      expect(await styles()).toEqual(['Default', 'Style 0', 'Style 1']);
      await page.locator('#style').selectOption({ label: 'Style 1' });
      await page.getByRole('dialog').getByLabel('Mobile').check();
      await shows(url('aurora', 'renders', 'kit-1', 'phone', 'style-1'));
      await close();
      // Asked for once.
      await open('Theme aurora');
      await shows(url('aurora', 'renders', 'kit-0', 'desktop'));
      await close();
      expect(asked).toEqual([paths[0]]);

      // Another theme's can't be had: its covers, and why; asked again the next time, it has them all.
      await open('Theme borealis');
      await shows(url('borealis', 'covers', 'kit-0', 'desktop'), 'The full page and other styles could not be loaded. Close this preview and open it again to retry.');
      await close();
      // With no cover to show either, it still says why.
      coversFail = true;
      await open('Theme borealis');
      await page.locator('#kit').selectOption({ label: 'Kit 1' });
      await expect.poll(() => status.textContent()).toBe('This preview is unavailable. The full page and other styles could not be loaded. Close this preview and open it again to retry.');
      await close();
      coversFail = false;
      broken.clear();
      // The release this page offers was replaced meanwhile: never the new one's pictures, whose download it doesn't have.
      const next = separatePreviews(nextIndex(data, [testRelease('borealis', { ...shape, styles: 4 }, '1.1.0')], [], NOW).index, origin);
      current = signIndex(next.index, catalogueTestKey(), null, NOW);
      await open('Theme borealis');
      await shows(url('borealis', 'covers', 'kit-0', 'desktop'), 'This theme has changed since you opened this page. Reload the page to see it as it is now.');
      await close();
      current = file;
      await open('Theme borealis');
      await shows(url('borealis', 'renders', 'kit-0', 'desktop'));
      await close();
      expect(asked).toEqual([paths[0], paths[1], paths[1], paths[1], paths[1]]);

      // One closed while its previews are on their way, and opened again: asked for once. And what comes for it once
      // another theme is open changes nothing there.
      asked.length = 0;
      hold = new Promise<void>((r) => (go = r));
      await page.goto(origin + '/');
      for (let i = 0; i < 2; i++) {
        await open('Theme aurora');
        await expect.poll(() => status.textContent()).toBe('Loading preview…');
        await close();
      }
      await open('Theme borealis');
      await shows(url('borealis', 'renders', 'kit-0', 'desktop'));
      await page.locator('#style').selectOption({ label: 'Style 1' });
      await shows(url('borealis', 'renders', 'kit-0', 'desktop', 'style-1'));
      const answered = page.waitForResponse((r) => r.url() === origin + paths[0]);
      go();
      await (await answered).finished();
      await page.evaluate(() => new Promise((r) => setTimeout(r, 50)));
      expect(await page.locator('#style').inputValue()).toBe('Style 1');
      await shows(url('borealis', 'renders', 'kit-0', 'desktop', 'style-1'));
      await close();
      await open('Theme aurora');
      await shows(url('aurora', 'renders', 'kit-0', 'desktop'));
      expect(asked).toEqual([paths[0], paths[1]]);
      expect(errors).toEqual([]);
    } finally {
      await browser.close();
    }
  }, 60_000);
});
