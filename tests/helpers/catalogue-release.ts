/**
 * Test releases for the catalogue: a theme's release as staging describes it, with every picture a real one has (a
 * cover and a full-length capture of each page, on both screens, in each style, at each width Studio makes), made in
 * memory. Each picture's bytes are worked out from what it shows, so a test can serve any of them without keeping all.
 */
import { createHash } from 'node:crypto';
import { SCHEMA_VERSION } from '@shared/types';
import { CATALOGUE_PICTURE_LIMITS, pictureFiles, type CataloguePicture, type CatalogueRelease } from '@catalogue/catalogue-index';
import { coverPixels, smallerSizes } from '@catalogue/content';
import { PACK_FORMAT } from '@catalogue/pack';
import { archiveKey, objectKeyOf, type StagedRelease } from '../../shared/catalogue';

export const BASE = 'https://themes.example.test/';
export const sha256 = (data: string | Uint8Array) => createHash('sha256').update(data).digest('hex');

/** How much a test release brings: its kits, the pages of each, and the styles each is drawn in, its own included. */
export interface Shape {
  kits: number;
  pages: number;
  styles: number;
}

type Shown = Pick<CataloguePicture, 'kit' | 'page' | 'viewport' | 'variation'>;

/** The bytes of one picture at one width: a PNG by its first bytes, and what it shows, in words. */
export const pictureBytes = (theme: string, version: string, folder: 'covers' | 'renders', { kit, page, viewport, variation }: Shown, width: number) =>
  Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.from(`${theme} ${version} ${folder} ${kit} ${page} ${variation ?? 'own'} ${viewport} ${width}`)
  ]);

/** `theme`'s release at `version`, staged: the first three pages the same in every kit, the rest each kit's own. */
export function testRelease(theme: string, { kits, pages, styles }: Shape, version = '1.0.0', publishedAt = '2026-12-09T06:00:00Z'): StagedRelease {
  const styleVariations = Array.from({ length: styles - 1 }, (_, i) => ({ id: `style-${i}`, name: `Style ${i}`, swatches: ['#101820', '#f5efe6', '#c8553d', '#2b4a3f'] }));
  const siteKits = Array.from({ length: kits }, (_, k) => ({
    id: `kit-${k}`,
    name: `Kit ${k}`,
    description: 'A small business site with its services, its people, prices and a way to get in touch, ready to edit.',
    siteTypes: ['business' as const, 'portfolio' as const],
    tags: ['services', 'studio', 'minimal', 'warm', 'photography'],
    pages: Array.from({ length: pages }, (_, p) => ({ key: p < 3 ? `page-${p}` : `kit-${k}-page-${p}`, title: `Page ${p}` })),
    home: 'page-0',
    samplePictures: true
  }));
  const pictures = (folder: 'covers' | 'renders') =>
    siteKits.flatMap((kit) =>
      [undefined, ...styleVariations].flatMap((style) =>
        kit.pages.flatMap((page) =>
          (['desktop', 'phone'] as const).map((viewport): CataloguePicture => {
            const shown = { kit: kit.id, page: page.key, viewport, ...(style ? { variation: style.id } : {}) };
            const file = (width: number) => {
              const bytes = pictureBytes(theme, version, folder, shown, width);
              return { url: `${BASE}${folder}/${sha256(bytes)}.webp`, size: bytes.length, sha256: sha256(bytes) };
            };
            const full = folder === 'covers' ? coverPixels(viewport) : { width: CATALOGUE_PICTURE_LIMITS.renderWidth[viewport], height: viewport === 'desktop' ? 12_000 : 15_000 };
            const { width, height } = full;
            const alt = `Theme ${theme}: the ${folder === 'covers' ? '' : 'whole '}${page.title} page of its ${kit.name} site kit${style ? ` in its ${style.name} style` : ''}, ${viewport === 'phone' ? 'on a phone' : 'at desktop width'}.`;
            return { ...shown, ...file(width), width, height, sizes: smallerSizes(viewport, full).map((s) => ({ ...file(s.width), ...s })), alt };
          })
        )
      )
    );
  const archive = sha256(`${theme} ${version} archive`);
  const release: CatalogueRelease = {
    version,
    archive: { url: `${BASE}${archiveKey(theme, version, archive)}`, size: 5_000_000, sha256: archive },
    digest: sha256(`${theme} ${version} manifest`),
    publishedAt,
    status: 'listed',
    compatibility: { format: PACK_FORMAT, schemaVersion: SCHEMA_VERSION, app: { min: '0.1.0' } },
    offers: {
      siteKits,
      defaultKit: 'kit-0',
      styleVariations,
      fonts: ['Inter', 'Fraunces'],
      counts: { components: 48, pageLayouts: 40, patterns: 64 },
      covers: pictures('covers'),
      renders: pictures('renders')
    }
  };
  return {
    theme: { id: theme, name: `Theme ${theme}`, description: 'A calm theme with generous type, for small businesses and the people who run them.', license: 'MIT-0' },
    release,
    files: []
  };
}

/** The bucket key of every file of a release that lists all its pictures: its archive, and each picture at each width. */
export const releaseKeys = ({ release }: Pick<StagedRelease, 'release'>) => [release.archive, ...pictureFiles(release.offers)].map((f) => objectKeyOf(f.url, BASE));
