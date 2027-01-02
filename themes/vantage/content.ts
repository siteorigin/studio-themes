/**
 * Vantage's content beside its components (Studio's catalogue/content.ts): page layouts, patterns, site kits,
 * style variations, collection layouts and the sample pictures they show, each kind in its own folder. All empty to
 * start with; docs/CONTENT.md says how each is written.
 */
import type { PackMediaSource } from '@catalogue/pack';
import type { ThemeContent } from '@catalogue/content';
import { VANTAGE_LAYOUTS } from './layouts';
import { VANTAGE_PATTERNS } from './patterns';
import { VANTAGE_KITS } from './kits';
import { VANTAGE_VARIATIONS } from './variations';
import { VANTAGE_COLLECTION_LAYOUTS } from './collections';
import { VANTAGE_MEDIA } from './media';

export const VANTAGE_CONTENT: Omit<ThemeContent, 'media'> & { media: PackMediaSource[] } = {
  pageLayouts: VANTAGE_LAYOUTS,
  patterns: VANTAGE_PATTERNS,
  siteKits: VANTAGE_KITS,
  styleVariations: VANTAGE_VARIATIONS,
  collectionLayouts: VANTAGE_COLLECTION_LAYOUTS,
  media: VANTAGE_MEDIA,
  // What a new project or collection starts with when nobody chooses: the site kit New project selects first and the
  // entry layout a new blog starts with, once the theme has them.
  // Still: Vantage moves only when a visitor does something (a menu opening, a tone change under the pointer).
  defaults: { siteKit: 'foldwell-press', entryLayout: 'article', motion: { entrance: 'none', speed: 'standard' } }
};
