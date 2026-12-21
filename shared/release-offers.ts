/**
 * What a published theme's release offers, as its release record (`release.json`, scripts/sopack-run.ts) lists it for
 * the theme catalogue: its site kits, style variations, fonts and content counts, read from the release's own signed
 * `pack.json`, so the catalogue describes exactly what the download holds; and the covers and full-length captures of
 * its kits' pages, which travel beside the release, never in it (Studio's writeCovers and writeCaptures), each
 * checked against Studio's list of them, which names the release's manifest digest.
 *
 * It is Studio's catalogue index entry for the release's contents (CatalogueOffers, @catalogue/catalogue-index),
 * field for field, except that a cover or render, and each of its smaller sizes, names its file (its path beside the
 * release, and in the record's folder, where it is copied) where the index has the URL it is published at, and lists
 * its smaller sizes even when there are none. The record lists every picture; publishing puts that whole list in the
 * release's previews file and only its opening covers in the index (separatePreviews, shared/catalogue.ts). Kits, pages, variations, covers and
 * renders keep Studio's order.
 */
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  CATALOGUE_INDEX_FORMAT,
  CATALOGUE_PICTURE_LIMITS,
  type CatalogueCounts,
  type CatalogueCover,
  type CatalogueIndex,
  type CatalogueOffers,
  type CataloguePictureSize,
  type CatalogueRelease,
  type CatalogueRender
} from '@catalogue/catalogue-index';
import { captureFile, coverFile, coverPixels, smallerSizes } from '@catalogue/content';
import type { PackManifest, ThemePack } from '@catalogue/pack';
import { CAPTURES_INDEX, COVERS_INDEX } from '@builder-scripts/packs/previews';
import { kitMedia } from '@engine/theme-content';
import { parseCatalogueIndex, splitCataloguePreviews } from '@builder/main/packs/catalogue-index';
import { webpPixels } from '@builder/main/packs/verify';
import { variationSwatches } from '@catalogue/site-look';
import { canonicalJson } from '@shared/editorial/bytes';
import { stackLeadsWith } from '@shared/fonts';

/** One of a picture's smaller sizes as the record lists it: the index's, with its file beside the release in place of its URL. */
export type ReleasePictureSize = Omit<CataloguePictureSize, 'url'> & { file: string };

/**
 * A cover as the record lists it: the index's, with its file beside the release in place of its published URL, and each
 * of its smaller sizes (Studio's smallerSizes, siteorigin/studio#5652) likewise.
 */
export type ReleaseCover = Omit<CatalogueCover, 'url' | 'sizes'> & { file: string; sizes: ReleasePictureSize[] };

/** A full-length capture as the record lists it: the index's render, with its file, and each smaller size's, in place of a URL. */
export type ReleaseRender = Omit<CatalogueRender, 'url' | 'sizes'> & { file: string; sizes: ReleasePictureSize[] };

/**
 * What the release offers, as the catalogue index lists it once each cover's and render's `file` is given its URL. The
 * covers and renders are drawn beside the release (releaseCovers, releaseRenders), never in its archive.
 */
export type ReleaseOffers = Omit<CatalogueOffers, 'covers' | 'renders'> & { covers: ReleaseCover[]; renders?: ReleaseRender[] };

/** What the release's own `pack.json` says it offers (releaseOffers): everything but the pictures beside it. */
export type PackOffers = Omit<ReleaseOffers, 'covers' | 'renders'>;

const sha256 = (b: Buffer) => createHash('sha256').update(b).digest('hex');

/**
 * The names of the fonts the theme's tokens use, and its style variations' (as a person reads them: `Inter`, not
 * `Inter Variable`): each font token's first family, following `{ token }` references, that the release ships.
 */
function tokenFonts(manifest: PackManifest): string[] {
  const fontTokens = manifest.tokens.filter((t) => t.group === 'font').map((t) => t.id);
  const names = new Set<string>();
  for (const variation of [undefined, ...(manifest.styleVariations ?? [])]) {
    for (const id of fontTokens) {
      // The first family of the stack is the font it is set in, compared as Studio compares them; the rest are
      // fallbacks.
      const stack = resolve(manifest, variation?.tokens, id);
      const font = stack === undefined ? undefined : manifest.fonts.find((f) => stackLeadsWith(stack, f.family));
      if (font) names.add(font.name);
    }
  }
  return [...names];
}

/** A token's value with a variation's laid over the theme's, following `{ token }` references a few steps. */
function resolve(manifest: PackManifest, over: Record<string, unknown> | undefined, id: string, depth = 0): string | undefined {
  const v = over && Object.hasOwn(over, id) ? over[id] : manifest.tokens.find((t) => t.id === id)?.value;
  if (typeof v === 'string') return v;
  const ref = v && typeof v === 'object' ? (v as { token?: unknown }).token : undefined;
  return typeof ref === 'string' && depth < 16 ? resolve(manifest, over, ref, depth + 1) : undefined;
}

/** The starting points New project offers beside a theme's kits (starter-options.ts): a kit with one of their IDs is never offered. */
const NOT_KITS: ReadonlySet<string> = new Set(['blank', 'showcase']);

/**
 * What the release whose signed `pack.json` is `manifest` offers, its pictures aside (releaseCovers, releaseRenders).
 * Throws for a kit that names no site type, has no Home page (a page at `/`) or takes the ID of a starting point that is
 * not a kit, which the catalogue can't list.
 */
export function releaseOffers(manifest: PackManifest): PackOffers {
  const pack = manifest as unknown as ThemePack;
  const kits = manifest.siteKits ?? [];
  const siteKits = kits.map((kit) => {
    if (NOT_KITS.has(kit.id)) throw new Error(`The ${kit.name} site kit's ID, ${kit.id}, is New project's ${kit.id} site, so the catalogue can't list it.`);
    if (!kit.siteTypes?.length) throw new Error(`The ${kit.name} site kit (${kit.id}) names no site type, so the catalogue can't list it.`);
    const home = kit.pages.find((p) => p.route === '/');
    if (!home) throw new Error(`The ${kit.name} site kit (${kit.id}) has no Home page (a page at /), so the catalogue can't list it.`);
    return {
      id: kit.id,
      name: kit.name,
      description: kit.description,
      siteTypes: [...kit.siteTypes],
      tags: [...(kit.tags ?? [])],
      pages: kit.pages.map((p) => ({ key: p.key, title: p.title })),
      home: home.key,
      ...(kit.variation ? { variation: kit.variation } : {}),
      samplePictures: kitMedia(pack, kit).length > 0
    };
  });
  const defaultKit = manifest.defaults?.siteKit;
  return {
    siteKits,
    ...(defaultKit !== undefined && kits.some((k) => k.id === defaultKit) ? { defaultKit } : {}),
    styleVariations: (manifest.styleVariations ?? []).map((v) => ({ id: v.id, name: v.name, swatches: variationSwatches(manifest.tokens, v) })),
    fonts: tokenFonts(manifest),
    counts: releaseCounts(manifest)
  };
}

/**
 * What the release brings, counted as Studio counts an installed theme's (Settings → Themes, MyThemes.tsx): its
 * components, shell parts (header, footer) aside, its page layouts and its patterns.
 */
export function releaseCounts(manifest: PackManifest): CatalogueCounts {
  return {
    components: manifest.components.filter((c) => c.category !== 'shell').length,
    pageLayouts: manifest.pageLayouts?.length ?? 0,
    patterns: manifest.patterns?.length ?? 0
  };
}

/** One picture as Studio lists it beside a release (writeCovers, writeCaptures). */
interface ListedPicture {
  kit: string;
  page: string;
  viewport: 'desktop' | 'phone';
  variation?: string;
  file: string;
  width: number;
  height: number;
  alt: string;
  size: number;
  sha256: string;
  /** The same picture smaller, narrowest first, each with its own file, size and SHA-256 (siteorigin/studio#5652). */
  sizes: { file: string; width: number; height: number; size: number; sha256: string }[];
}

/** What tells the two kinds of kit picture beside a release apart. */
interface PictureKind {
  folder: 'covers' | 'captures';
  index: string;
  what: 'cover' | 'capture';
  /** Where Studio keeps the picture of a kit page on a screen in a style, at its full size or one of its smaller widths. */
  fileOf: (kit: string, page: string, viewport: 'desktop' | 'phone', variation?: string, width?: number) => string;
  /** Why a picture of this size in pixels is not one, or null. */
  sizeProblem: (c: ListedPicture) => string | null;
}

const COVERS: PictureKind = {
  folder: 'covers',
  index: COVERS_INDEX,
  what: 'cover',
  fileOf: coverFile,
  sizeProblem: (c) => {
    const want = coverPixels(c.viewport);
    return c.width === want.width && c.height === want.height ? null : `${c.file} is ${c.width}×${c.height}; a ${c.viewport} cover is ${want.width}×${want.height}.`;
  }
};

const CAPTURES: PictureKind = {
  folder: 'captures',
  index: CAPTURES_INDEX,
  what: 'capture',
  fileOf: captureFile,
  sizeProblem: (c) =>
    c.width !== CATALOGUE_PICTURE_LIMITS.renderWidth[c.viewport] || c.height > CATALOGUE_PICTURE_LIMITS.renderHeight
      ? `${c.file} is ${c.width}×${c.height}; a ${c.viewport} capture is ${CATALOGUE_PICTURE_LIMITS.renderWidth[c.viewport]} pixels wide and at most ${CATALOGUE_PICTURE_LIMITS.renderHeight} tall.`
      : null
};

/**
 * One kind of kit picture Studio's pack build writes beside a release into `dir` (`<index>` and `<folder>/…`,
 * writeCovers or writeCaptures), checked and listed as the catalogue lists them: the list must name this release (its
 * theme, version and manifest digest), and each picture must be of a page of a kit `offers` lists, in the kit's own
 * style or another of the theme's style variations, once, at the file Studio names it, a plain WebP file in the
 * folder with its listed size, SHA-256 and pixel size, within what the catalogue may list; and so must each of its
 * smaller sizes, at exactly the widths Studio makes it in (smallerSizes) and as tall as each makes it. Throws
 * naming what is wrong.
 */
function listedPictures(kind: PictureKind, dir: string, release: { id: string; version: string; digest: string }, offers: Pick<ReleaseOffers, 'siteKits' | 'styleVariations'>): (ListedPicture & { seen: string })[] {
  const { folder, index, what } = kind;
  const listFile = join(dir, index);
  if (!existsSync(listFile)) throw new Error(`no ${what}s beside the release (${index}): build it with its ${what}s drawn.`);
  // The list and its folder are a plain file and a plain folder beside the release, never links out of it.
  if (!lstatSync(listFile).isFile()) throw new Error(`${index} is not a plain file.`);
  if (!existsSync(join(dir, folder)) || !lstatSync(join(dir, folder)).isDirectory()) throw new Error(`${folder}/ is not a plain folder beside the release.`);
  const list = JSON.parse(readFileSync(listFile, 'utf8')) as { theme: string; version: string; digest: string } & Record<string, unknown>;
  if (list.theme !== release.id || list.version !== release.version || list.digest !== release.digest)
    throw new Error(`${index} is of ${list.theme} ${list.version} (manifest ${String(list.digest).slice(0, 12)}), not this release (${release.id} ${release.version}, manifest ${release.digest.slice(0, 12)}).`);
  const listed = list[folder];
  if (!Array.isArray(listed)) throw new Error(`${index} lists no ${what}s.`);
  const kits = new Map(offers.siteKits.map((k) => [k.id, k]));
  const variations = new Set(offers.styleVariations.map((v) => v.id));
  const seen = new Set<string>();
  const file = new RegExp(`^${folder}/[A-Za-z0-9._-]+\\.webp$`);
  return (listed as ListedPicture[]).map((c) => {
    const kit = kits.get(c.kit);
    if (!kit || !kit.pages.some((p) => p.key === c.page)) throw new Error(`${index} lists a ${what} of ${c.kit}/${c.page}, which the release does not offer.`);
    if (c.viewport !== 'desktop' && c.viewport !== 'phone') throw new Error(`${c.file} is on the screen "${c.viewport}".`);
    if (c.variation !== undefined && (!variations.has(c.variation) || c.variation === kit.variation))
      throw new Error(`${index} lists a ${what} of ${c.kit}/${c.page} in the style "${c.variation}", which is not one of the theme's other style variations.`);
    const at = `${c.kit}/${c.variation ?? ''}/${c.page}/${c.viewport}`;
    if (seen.has(at)) throw new Error(`${index} lists two ${c.viewport} ${what}s of ${c.kit}/${c.page}${c.variation ? ` in ${c.variation}` : ''}.`);
    seen.add(at);
    const shown = `${c.kit}/${c.page} on a ${c.viewport}${c.variation ? ` in ${c.variation}` : ''}`;
    /**
     * One file of the picture, at its full size or the smaller `width`, checked: where Studio names it, inside the
     * folder, a plain file (never a link out of the folder), within what the app fetches for one picture, the size and
     * SHA-256 the list gives it, and a whole WebP picture of the pixel size it lists.
     */
    const checked = (f: { file: string; size: number; sha256: string; width: number; height: number }, width?: number) => {
      const name = width === undefined ? `the ${what} of ${shown}` : `the ${width}-pixel ${what} of ${shown}`;
      if (f.file !== kind.fileOf(c.kit, c.page, c.viewport, c.variation, width)) throw new Error(`${f.file} is not where ${name} is kept.`);
      if (!file.test(f.file)) throw new Error(`${f.file} is not a ${what} file.`);
      const path = join(dir, f.file);
      if (!existsSync(path) || !lstatSync(path).isFile()) throw new Error(`${f.file} is missing.`);
      // Weighed before it is read, so an oversized file is never read whole.
      const weight = statSync(path).size;
      const most = CATALOGUE_PICTURE_LIMITS.bytes;
      if (weight > most) throw new Error(`${f.file} weighs ${weight} bytes, more than the ${most} the app fetches for one picture.`);
      const bytes = readFileSync(path);
      const sum = sha256(bytes);
      if (bytes.length !== f.size || sum !== f.sha256) throw new Error(`${f.file} is not the file ${index} lists.`);
      // A whole WebP picture, as Studio's loader checks one: its RIFF length is the file's, and its first chunk, which
      // says its size, is inside the file (webpPixels).
      const whole = bytes.length >= 12 && bytes.subarray(0, 4).toString('latin1') === 'RIFF' && bytes.subarray(8, 12).toString('latin1') === 'WEBP' && bytes.readUInt32LE(4) + 8 === bytes.length;
      const size = whole ? webpPixels(bytes) : null;
      if (!size) throw new Error(`${f.file} is not a WebP picture, whole, that says its size.`);
      if (size.width !== f.width || size.height !== f.height) throw new Error(`${f.file} is ${size.width}×${size.height}, and ${index} lists it as ${f.width}×${f.height}.`);
      return { file: f.file, size: bytes.length, sha256: sum, width: f.width, height: f.height };
    };
    const main = checked(c);
    const wrong = kind.sizeProblem(c);
    if (wrong) throw new Error(wrong);
    // Every smaller width Studio makes the picture in, narrowest first, each as tall as that width makes it: one
    // missing would leave a place fetching a wider picture than it fills, and an extra one is not Studio's.
    const want = smallerSizes(c.viewport, c);
    const sizes: unknown = c.sizes;
    if (!Array.isArray(sizes)) throw new Error(`${index} lists the ${what} of ${shown} with no smaller sizes: build it with the pinned Studio.`);
    const widths = (list: unknown[]) => list.map((s) => (s && typeof s === 'object' ? `${(s as { width?: unknown }).width}×${(s as { height?: unknown }).height}` : String(s))).join(', ') || 'none';
    if (sizes.length !== want.length || want.some((w, n) => !sizes[n] || sizes[n].width !== w.width || sizes[n].height !== w.height))
      throw new Error(`${index} lists the ${what} of ${shown} at the smaller sizes ${widths(sizes)}; Studio makes it at ${widths(want)}.`);
    const smaller = (sizes as ListedPicture['sizes']).map((s) => checked(s, s.width));
    return {
      kit: c.kit,
      page: c.page,
      viewport: c.viewport,
      ...(c.variation !== undefined ? { variation: c.variation } : {}),
      file: main.file,
      size: main.size,
      sha256: main.sha256,
      width: c.width,
      height: c.height,
      sizes: smaller,
      alt: c.alt,
      seen: at
    };
  });
}

/** A listed picture as the release record lists it: without the key it was checked under. */
const recorded = ({ seen: _seen, ...c }: ListedPicture & { seen: string }): ReleaseCover & ReleaseRender => c;

/**
 * The covers of a release's kit pages, as Studio's pack build writes them beside it into `dir` (`covers.json` and
 * `covers/…`, writeCovers), checked as listedPictures checks them and listed as the catalogue lists them. A theme with
 * no site kit has nothing for the catalogue to show, and every kit `offers` lists needs a desktop and a phone cover of
 * each of its pages in its own style and in each other of the theme's style variations (Studio draws a kit's
 * covers all or none, in every style): otherwise this throws, naming what is lacking.
 */
export function releaseCovers(dir: string, release: { id: string; version: string; digest: string }, offers: Pick<ReleaseOffers, 'siteKits' | 'styleVariations'>): ReleaseCover[] {
  if (!offers.siteKits.length) throw new Error(`${release.id} has no site kit, so the catalogue has nothing of it to show.`);
  const covers = listedPictures(COVERS, dir, release, offers);
  const seen = new Set(covers.map((c) => c.seen));
  for (const kit of offers.siteKits) {
    // The kit's own style (no variation), then each of the theme's other style variations.
    const styles = [undefined, ...offers.styleVariations.filter((v) => v.id !== kit.variation)];
    for (const style of styles)
      for (const page of kit.pages) {
        const lacking = (['desktop', 'phone'] as const).filter((v) => !seen.has(`${kit.id}/${style?.id ?? ''}/${page.key}/${v}`));
        if (lacking.length)
          throw new Error(
            `The ${kit.name} site kit (${kit.id}) has no ${lacking.join(' or ')} cover of its ${page.title} page (${page.key})${style ? ` in the ${style.name} style (${style.id})` : ''}: build it with its covers drawn.`
          );
      }
  }
  return covers.map(recorded);
}

/**
 * The full-length captures of a release's kit pages, as Studio's pack build writes them beside it into `dir`
 * (`captures.json` and `captures/…`, writeCaptures), checked as listedPictures checks them and listed as the catalogue
 * lists them: every page of every kit `offers` lists must have a desktop and a phone capture in the kit's own style. A
 * capture in another style is carried with its `variation`. Throws naming what is wrong.
 */
export function releaseRenders(dir: string, release: { id: string; version: string; digest: string }, offers: Pick<ReleaseOffers, 'siteKits' | 'styleVariations'>): ReleaseRender[] {
  const renders = listedPictures(CAPTURES, dir, release, offers);
  const seen = new Set(renders.map((c) => c.seen));
  for (const kit of offers.siteKits)
    for (const page of kit.pages)
      for (const viewport of ['desktop', 'phone'] as const)
        if (!seen.has(`${kit.id}//${page.key}/${viewport}`))
          throw new Error(`The ${kit.name} site kit (${kit.id}) has no full-length ${viewport} capture of its ${page.title} page (${page.key}): build it with its captures drawn.`);
  return renders.map(recorded);
}

/**
 * A cover or render as the catalogue index lists it: its `file`, and each of its smaller sizes', given the URL `url`
 * makes of it. A picture with no smaller size lists none, as the index asks.
 */
export function cataloguePicture<P extends { file: string; sizes: ReleasePictureSize[] }>(
  { file, sizes, ...p }: P,
  url: (file: string) => string
): Omit<P, 'file' | 'sizes'> & { url: string; sizes?: CataloguePictureSize[] } {
  return { ...p, url: url(file), ...(sizes.length ? { sizes: sizes.map(({ file: f, ...s }) => ({ ...s, url: url(f) })) } : {}) };
}

/** `offers` as the catalogue index lists them: each cover's and render's files given the URLs `url` makes of them. */
export function catalogueOffers({ covers, renders, ...rest }: ReleaseOffers, url: (file: string) => string): CatalogueOffers {
  return {
    ...rest,
    covers: covers.map((c) => cataloguePicture(c, url)),
    ...(renders ? { renders: renders.map((r) => cataloguePicture(r, url)) } : {})
  };
}

/**
 * Why the catalogue could not publish a release that offers `offers`, or null when it could: the offers, with a stand-in
 * URL for each file, never shorter than its published one, and stand-ins for what the index adds (when it was published, the app
 * versions it runs in), put as publishing puts them: every picture in the release's previews file, within what Studio
 * reads of one (splitCataloguePreviews), and the rest through Studio's own reading of an index (parseCatalogueIndex). So a
 * record Studio would refuse is never written. Both are checked again with their real URLs when they are published.
 */
export function offersProblem(release: { id: string; name: string; version: string; format: number; schemaVersion: number; manifestDigest: string; offers: ReleaseOffers }): string | null {
  // Every file at an address of its own, made of its SHA-256 as the catalogue's are.
  const shas = new Map([...release.offers.covers, ...(release.offers.renders ?? [])].flatMap((p) => [p, ...p.sizes]).map((f) => [f.file, f.sha256]));
  const at = (sha: string) => `https://themes.siteorigin.com/renders/${sha}.webp`;
  const whole: CatalogueRelease = {
    version: release.version,
    archive: { url: at(release.manifestDigest), size: 1, sha256: release.manifestDigest },
    digest: release.manifestDigest,
    publishedAt: '2026-01-01T00:00:00Z',
    status: 'listed',
    compatibility: { format: release.format, schemaVersion: release.schemaVersion, app: { min: '0.0.0' } },
    offers: catalogueOffers(release.offers, (file) => at(shas.get(file)!))
  };
  let listed: CatalogueRelease;
  try {
    listed = splitCataloguePreviews(release.id, whole, at).release;
  } catch (e) {
    return (e as Error).message;
  }
  const index: CatalogueIndex = {
    format: CATALOGUE_INDEX_FORMAT,
    sequence: 1,
    issuedAt: '2026-01-01T00:00:00Z',
    expiresAt: '2026-01-02T00:00:00Z',
    revoked: [],
    themes: [
      {
        id: release.id,
        name: release.name,
        description: '',
        author: 'SiteOrigin',
        license: 'MIT-0',
        tags: [],
        releases: [listed]
      }
    ]
  };
  const parsed = parseCatalogueIndex(Buffer.from(canonicalJson(index), 'utf8'));
  return parsed.ok ? null : parsed.reason;
}
