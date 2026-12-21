/**
 * The catalogue as a gallery. Only the home pages of the kits go into the HTML, and only covers load on arrival. A
 * release whose pictures are in a previews file has just its opening covers here: its home pages whole and in its other
 * styles come from the Worker when one of its previews is opened (kitsPath).
 */
import type { CatalogueIndex, CatalogueOffers, CataloguePicture, CataloguePictures, CatalogueRelease, CatalogueTheme } from '../../studio/src/catalogue/catalogue-index';
import type { SiteType } from '../../studio/src/catalogue/content';
import { comparePackVersions } from '../../studio/src/catalogue/pack';
import { addoMarkup } from '../../studio/src/shared/app-icon';
import { galleryScript } from './gallery';
import { styles } from './styles';

const escape = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

// A higher rating leads: the signed index's, as Studio orders by it (catalogue/editorial.json, #195), never shown.
// The stable sort keeps catalogue order on ties, with any unrated themes last.
const score = (theme: CatalogueTheme) => theme.rating ?? -1;

const siteTypes: Record<SiteType, string> = {
  business: 'Business',
  portfolio: 'Portfolio',
  publication: 'Blog & magazine',
  hospitality: 'Hospitality',
  shop: 'Online store',
  community: 'Community',
  personal: 'Personal',
  product: 'Product',
  other: 'Other'
};

const icon = (path: string) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
const arrow = icon('M5 19 19 5M5 5h14v14');
const download = icon('M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5');
const cross = icon('M5 5l14 14M5 19 19 5');
const magnifier = icon('M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6');
const desktop = icon('M4 4h16q1 0 1 1v10q0 1-1 1H4q-1 0-1-1V5q0-1 1-1ZM12 16v4m-4 0h8');
const phone = icon('M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2Zm3 17h2');
const filters = icon('M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z');

function devices(group: string): string {
  return `<div class="devices" role="group" aria-label="Preview size">
    <label title="Desktop">${desktop}<input type="radio" name="${group}" value="desktop" aria-label="Desktop" checked></label>
    <label title="Mobile">${phone}<input type="radio" name="${group}" value="phone" aria-label="Mobile"></label>
  </div>`;
}

/**
 * A picture at every width it is published in, as an image's `srcset`: each smaller size and its full size, narrowest
 * first (siteorigin/studio#5652), so the browser fetches the narrowest that fills the place it is shown in. A release
 * published before pictures came in sizes lists its full size alone. A URL's spaces and commas are escaped, so it stays
 * one candidate.
 */
export function srcset(picture: Pick<CataloguePicture, 'url' | 'width' | 'sizes'>): string {
  return [...(picture.sizes ?? []), picture].map((w) => `${w.url.replace(/[\s,]/g, (c) => encodeURIComponent(c))} ${w.width}w`).join(', ');
}

/** What the gallery's script needs of a picture to show it: its full size, and every width it is published in. */
const shot = (picture: CataloguePicture | undefined) => picture && { src: picture.url, srcset: srcset(picture) };

/**
 * How much of its page a preview shows: `whole`, the page from top to bottom; `cut`, the top of a page longer than a
 * render can be (CATALOGUE_PICTURE_LIMITS: 8,191 CSS pixels tall on a phone, or less to fit the byte limit); `cover`,
 * the first screen alone, shown when the release has no render of the page; or undefined for a render that says
 * neither, of which nothing is claimed.
 */
export type Extent = 'whole' | 'cut' | 'cover';

/**
 * A render's extent, read from the alt text Studio writes for it (captureAlt in studio/scripts/packs/previews.ts):
 * `<Theme>: the top part of the <Page> page of its <Kit> site kit…` when the page goes on past it, and `<Theme>: the
 * whole <Page> page of its <Kit> site kit…` when it does not. It is the only record of the cut a signed index holds,
 * every published release included; a picture's height says nothing, since a page can end at the limit or be cut at a
 * section well above it. The whole stem is matched, names and all, so a title that contains either phrase changes
 * nothing, and a render that matches neither (another wording, a renamed theme) is claimed to be neither.
 */
export function renderExtent(alt: string, names: { theme: string; page: string; kit: string }): Extent | undefined {
  const rest = ` ${names.page} page of its ${names.kit} site kit`;
  if (alt.startsWith(`${names.theme}: the top part of the${rest}`)) return 'cut';
  if (alt.startsWith(`${names.theme}: the whole${rest}`)) return 'whole';
  return undefined;
}


/**
 * How wide a card's cover is shown, in CSS pixels, as an image's `sizes` (styles.ts): the wrapper, at most 1,840 pixels
 * less its gutters (3.5vw, 80 pixels at most), less the filters column (12vw, 150 to 210 pixels) and its gap (4vw, 72 at
 * most) from 900 pixels up, shared among the columns less their gaps (2.4vw, 24 to 42 pixels): one on a phone (its
 * gutters 16 pixels below 380), two to
 * 1,170 pixels, then three, or two when the gallery shows two themes or fewer (`.pair`). A phone cover stands at 43% of
 * the card (`.cover .phone`). Each slot is a share of the viewport less a fixed width, and the widest is capped.
 */
const cardSizes = (pair: boolean, phone: boolean) => {
  const share = phone ? 0.43 : 1;
  const n = (x: number) => +(x * share).toFixed(2);
  const slot = (vw: number, px: number) => (px ? `calc(${n(vw)}vw - ${n(px)}px)` : `${n(vw)}vw`);
  // From 1,750 pixels the filters column and the gaps stop growing, so the cards take what they leave.
  const wide = pair ? `(max-width: 1750px) ${slot(37.3, 0)}, min(${slot(44.5, 126)}, ${n(700)}px)` : `(max-width: 1750px) ${slot(24.1, 0)}, min(${slot(29.67, 98)}, ${n(450)}px)`;
  return `(max-width: 379px) ${slot(100, 32)}, (max-width: 675px) ${slot(100, 40)}, (max-width: 899px) ${slot(46.5, 12)}, (max-width: 1170px) ${slot(44.5, 87)}, ${wide}`;
};

/**
 * How wide the preview shows a picture, as an image's `sizes` (styles.ts `dialog`, `.preview-body`, `.stage`): a desktop
 * page across 94% of the stage (its padding is 3% a side), which is the whole screen to 899 pixels and from 900 the
 * dialog (96vw, 1,760 pixels at most) less the 320-pixel options column; a phone page at its own 390 pixels at most.
 */
export const PREVIEW_SIZES = { desktop: '(max-width: 899px) 94vw, min(calc(90.24vw - 300.8px), 1353.6px)', phone: 'min(390px, 94vw)' } as const;

/**
 * Where the Worker serves a theme's kits with every preview of them (kitPreviews), read from the previews file with this
 * SHA-256: the release this page offers for download, so a page left open never previews what a later one brought.
 */
export const kitsPath = (theme: string, sha256: string) => `/kits/${theme}/${sha256}.json`;

/**
 * The kits of a release that `offers` them, as the gallery's script previews them, from `pictures`: those the index
 * lists, or every one its previews file does. Use the kit's own style first. A picture in a different style always names
 * that variation.
 */
export function kitPreviews(theme: string, offers: CatalogueOffers, { covers, renders = [] }: CataloguePictures = offers) {
  const { siteKits, defaultKit, styleVariations = [] } = offers;
  const kits = siteKits.toSorted((a, b) => Number(b.id === defaultKit) - Number(a.id === defaultKit));
  const home = new Map(kits.map((k) => [k.id, k.home]));
  const pictures = new Map<string, { picture: CataloguePicture; render: boolean }>();
  // A full-page render wins over a cover of the same page in the preview, never in the grid.
  for (const [list, render] of [[covers, false], [renders, true]] as const) {
    for (const picture of list) {
      if (picture.page === home.get(picture.kit)) pictures.set(`${picture.kit}/${picture.variation ?? ''}/${picture.viewport}`, { picture, render });
    }
  }
  // A picture for the preview: its widths, its own alt text, and how much of its page it shows.
  const pick = (kit: CatalogueOffers['siteKits'][number], key: string) => {
    const found = pictures.get(key);
    if (!found) return undefined;
    const { picture, render } = found;
    const page = kit.pages?.find((p) => p.key === kit.home)?.title;
    const extent = !render ? 'cover' : page === undefined ? undefined : renderExtent(picture.alt, { theme, page, kit: kit.name });
    return { ...shot(picture)!, alt: picture.alt, extent };
  };
  const grid = covers.filter((c) => !c.variation && c.page === home.get(c.kit));
  return kits.map((k) => {
    const own = styleVariations.find((v) => v.id === k.variation);
    const choices = [own, ...styleVariations.filter((v) => v !== own)];
    const styles = choices.flatMap((v) => {
      const key = `${k.id}/${v === own ? '' : v?.id}/`;
      const desktop = pick(k, key + 'desktop');
      const phone = pick(k, key + 'phone');
      return desktop || phone ? [{ name: v?.name ?? 'Default', desktop, phone }] : [];
    });
    const types = k.siteTypes ?? [];
    return {
      id: k.id, name: k.name, types, styles,
      keywords: [k.name, ...(k.tags ?? []), ...types, ...types.map((t) => siteTypes[t])].join(' '),
      desktop: shot(grid.find((c) => c.kit === k.id && c.viewport === 'desktop')),
      phone: shot(grid.find((c) => c.kit === k.id && c.viewport === 'phone'))
    };
  });
}

function themeCard(theme: CatalogueTheme, release: CatalogueRelease, position: number, pair: boolean): string {
  const { offers, version, archive } = release;
  const { siteKits, covers, styleVariations = [] } = offers;
  const kits = kitPreviews(theme.name, offers);
  const first = kits.find((k) => k.desktop);
  const cover = covers.find((c) => c.url === first?.desktop?.src) ?? covers.find((c) => !c.variation && c.viewport === 'desktop');
  const search = [theme.name, theme.description, ...theme.tags, ...styleVariations.map((v) => v.name), ...(offers.fonts ?? [])].join(' ');
  const name = escape(theme.name);
  const count = (n: number, label: string) => `${n} ${label}${n === 1 ? '' : 's'}`;
  const size = `${(archive.size / 1_000_000).toFixed(1)} MB`;
  const preview = cover ? `<a class="cover" href="${escape(first?.styles[0]?.desktop?.src ?? cover.url)}" aria-label="Preview ${name}">
    <img srcset="${escape(srcset(cover))}" sizes="${cardSizes(pair, false)}" src="${escape(cover.url)}"
      data-desktop-sizes="${cardSizes(pair, false)}" data-phone-sizes="${cardSizes(pair, true)}"
      width="${escape(cover.width)}" height="${escape(cover.height)}" alt="${escape(cover.alt)}"
      ${position < 3 ? '' : 'loading="lazy"'}>
    <span>Preview theme ${arrow}</span>
  </a>` : `<div class="cover">${name}</div>`;
  return `<li class="theme" data-search="${escape(search)}" data-kits="${escape(JSON.stringify(kits))}"${offers.previews ? ` data-more="${escape(kitsPath(theme.id, offers.previews.sha256))}"` : ''}>
  ${preview}
  <div class="caption">
    <div>
      <h2>${name}</h2>
      <p>${count(siteKits.length, 'site kit')}${styleVariations.length ? ` · ${count(styleVariations.length, 'variation')}` : ''}</p>
    </div>
    <a class="download" href="${escape(archive.url)}" download="${escape(`${theme.id}-${version}.sopack`)}"
       aria-label="Download ${name} ${escape(version)}, ${size}" title="Download ${name} · ${size}">Download ${download}</a>
  </div>
  <details>
    <summary>Theme details</summary>
    <div class="info">
      <p>${escape(theme.description)}</p>
      <dl>
        <div><dt>Site kits</dt><dd>${siteKits.map((k) => escape(k.name)).join(', ') || 'None'}</dd></div>
        <div><dt>Version</dt><dd>${escape(version)}</dd></div>
        <div><dt>Licence</dt><dd>${escape(theme.license)}</dd></div>
        <div><dt>File</dt><dd>.sopack · ${size}</dd></div>
      </dl>
    </div>
  </details>
</li>`;
}

/** Every theme the index offers, each with its newest listed release that is not withdrawn, the highest rated first. */
export function catalogue(index: CatalogueIndex) {
  const revoked = new Set(index.revoked.map((r) => r.digest));
  return index.themes.flatMap((theme) => {
    const [release] = theme.releases.filter((r) => r.status === 'listed' && !revoked.has(r.digest))
      .sort((a, b) => comparePackVersions(b.version, a.version));
    return release ? [{ theme, release }] : [];
  }).sort((a, b) => score(b.theme) - score(a.theme));
}

/**
 * A site kit's card, which the script fills from its theme card's `data-kits` once a visitor browses by kit: the kit's
 * own Home cover, its name and its theme's. Its download is the theme's, cloned from the theme card. The kits are
 * listed only with the script, so the page without it keeps the theme cards alone.
 */
function kitTemplate(pair: boolean): string {
  return `<template id="kit-card"><li class="kit">
    <a class="cover"><img alt="" loading="lazy" data-desktop-sizes="${cardSizes(pair, false)}" data-phone-sizes="${cardSizes(pair, true)}"><span>Preview site kit ${arrow}</span></a>
    <div class="caption">
      <div>
        <h2></h2>
        <p></p>
      </div>
    </div>
  </li></template>`;
}

function gallery(themes: ReturnType<typeof catalogue>): string {
  const kitCount = themes.reduce((n, { release }) => n + release.offers.siteKits.length, 0);
  const available = new Set(themes.flatMap(({ release }) => release.offers.siteKits.flatMap((k) => k.siteTypes)));
  const choices = Object.entries(siteTypes).filter(([id]) => available.has(id as SiteType)).map(([id, label]) =>
    `<label><input type="checkbox" value="${id}">${escape(label)}</label>`
  ).join('\n');
  return `<section class="catalogue" aria-label="Browse themes">
    <div class="tools">
      <h2 aria-live="polite"><span id="heading">All themes</span> <span id="count">(${themes.length})</span></h2>
      ${kitCount ? `<div class="views" role="group" aria-label="Browse by">
        <label><input type="radio" name="view" value="themes" checked>Themes</label>
        <label><input type="radio" name="view" value="kits">Site kits</label>
      </div>` : ''}
      ${choices ? `<button id="toggle" aria-expanded="false" aria-controls="types">${filters}<span>Filters</span></button>` : ''}
      ${devices('gallery')}
    </div>
    <aside id="types">
      ${choices ? `<fieldset><legend>Site type</legend>${choices}</fieldset>` : ''}
      <button type="button" class="reset" hidden>Clear filters</button>
    </aside>
    <ul class="themes${themes.length <= 2 ? ' pair' : ''}">${themes.map(({ theme, release }, i) => themeCard(theme, release, i, themes.length <= 2)).join('\n')}</ul>
    ${kitCount ? `<ul class="kits${kitCount <= 2 ? ' pair' : ''}" hidden></ul>${kitTemplate(kitCount <= 2)}` : ''}
    <div id="empty" hidden>
      <h2>No matching themes</h2>
      <p>Try another search or clear your filters.</p>
      <button class="reset button">Show all themes</button>
    </div>
  </section>
  <dialog aria-labelledby="preview-title">
    <div class="preview-bar">
      <h2 id="preview-title"></h2>
      ${devices('preview')}
      <div id="action"></div>
      <button type="button" id="close" aria-label="Close preview" autofocus>${cross}</button>
    </div>
    <div class="preview-body">
      <div class="options">
        <label>Site kit<select id="kit"></select></label>
        <label>Style<select id="style"></select></label>
        <p id="installs"></p>
        <details id="details"><summary>Theme details</summary></details>
      </div>
      <div class="stage" tabindex="0" role="region" aria-label="Website preview">
        <img id="picture" alt="" aria-describedby="ends" data-desktop-sizes="${PREVIEW_SIZES.desktop}" data-phone-sizes="${PREVIEW_SIZES.phone}">
        <p id="ends" hidden></p>
        <p role="status"></p>
      </div>
    </div>
  </dialog>`;
}

const brand = `<svg viewBox="60 185 710 445" aria-hidden="true">${addoMarkup(40)}</svg>`;

export function renderPage(index: CatalogueIndex | null): string {
  const themes = index ? catalogue(index) : [];
  const message = index ? 'No themes are available yet.' : 'The theme list could not be read just now. Please try again in a moment.';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="color-scheme" content="only light">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Free website themes · SiteOrigin Studio</title>
<meta name="description" content="Browse free website themes for SiteOrigin Studio. Preview site kits on desktop and mobile and download a theme for your next project.">
<style>${styles}</style>
</head>
<body>
<header class="wrap">
  <a class="brand" href="/">${brand}<span>SiteOrigin <span>Studio</span></span></a>
  <nav aria-label="Studio">
    <a href="#install">How to install</a>
    <a class="button" href="https://github.com/siteorigin/studio#try-it">Get Studio ${arrow}</a>
  </nav>
</header>
<main class="wrap">
  <div class="hero">
    <h1>Find your website theme</h1>
    <p>Explore free, customizable themes for SiteOrigin Studio.</p>
    ${themes.length ? `<search>
      ${magnifier}
      <input type="search" aria-label="Search themes" placeholder="Search themes or site types" autocomplete="off">
      <kbd>/</kbd><button id="clear" aria-label="Clear search" hidden>${cross}</button>
    </search>` : ''}
  </div>
  ${themes.length ? gallery(themes) : `<p class="notice">${message}</p>`}
  <section id="install" tabindex="-1">
    <h2>How to install a theme</h2>
    <p>Start a new project in SiteOrigin Studio and choose a theme. Studio installs it for you.</p>
    <p>To install a download, open <strong>Settings → Themes</strong> in Studio. Select <strong>Choose file…</strong> and open the <strong>.sopack</strong> file.</p>
  </section>
</main>
<footer class="wrap">
  <span>SiteOrigin Studio${index ? ` · Catalogue updated ${escape(index.issuedAt.slice(0, 10))}` : ''}</span>
  <nav aria-label="Catalogue"><a href="/themes.json">Catalogue JSON</a><a href="/index.json">Signed index</a><a href="https://github.com/siteorigin/studio-themes">GitHub ${arrow}</a></nav>
</footer>
${themes.length ? `<script>${galleryScript}</script>` : ''}
</body>
</html>
`;
}
