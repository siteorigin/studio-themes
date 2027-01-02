/**
 * Every theme authored in this repository but the development fixture is **published** (built and signed as a `.sopack`
 * by `npm run sopack` and listed in the catalogue Studio installs every theme from, Foundation included) or **in
 * progress** (still being made, built and tested here and never published). Apart from those, bundled.ts lists the two
 * releases committed to Studio's repository for its development and tests: Foundation, and its development fixture
 * foundation-alt, which is never published.
 *
 * `npm run build` builds them all; the tests and scripts here read them from these lists. `npm run new-theme` adds a
 * theme to IN_PROGRESS_THEMES, and a finished one is moved, line and all, into PUBLISHED_THEMES.
 */
import type { AuthoredPack } from '@catalogue/pack';
import { BUNDLED_THEMES } from './bundled';
import { BARROW_PACK } from './barrow';
import { BRAMWELL_PACK } from './bramwell';
import { BROADSHEET_PACK } from './broadsheet';
import { CRUET_PACK } from './cruet';
import { FOUNDATION_PACK } from './foundation';
import { MULLION_PACK } from './mullion';
import { OCTAVO_PACK } from './octavo';
import { PAVILION_PACK } from './pavilion';
import { PURLIN_PACK } from './purlin';
import { RONDO_PACK } from './rondo';
import { SOLWAY_PACK } from './solway';
import { STATOR_PACK } from './stator';
import { TENURE_PACK } from './tenure';
import { WAYPOST_PACK } from './waypost';
import { VANTAGE_PACK } from './vantage';

export { BUNDLED_THEMES, FOUNDATION_PACK };
export { FOUNDATION_ALT_PACK } from './foundation-alt';

/**
 * The published themes: `npm test` holds each to everything SiteOrigin Studio requires of a theme it offers
 * (shared/builder-requirements.ts), and `npm run sopack` builds, signs and checks each one's release for the
 * catalogue. One theme a line.
 */
export const PUBLISHED_THEMES: AuthoredPack[] = [
  FOUNDATION_PACK,
  BROADSHEET_PACK,
  OCTAVO_PACK,
  CRUET_PACK,
  TENURE_PACK,
  BRAMWELL_PACK,
  RONDO_PACK,
  BARROW_PACK,
  STATOR_PACK,
  MULLION_PACK,
  SOLWAY_PACK,
  PAVILION_PACK,
  PURLIN_PACK,
  WAYPOST_PACK,
];

/** The themes in progress, never published. `npm run new-theme` adds each new one on a line of its own. */
export const IN_PROGRESS_THEMES: AuthoredPack[] = [
  VANTAGE_PACK,
];

/** Themes whose components are another theme's, adopted unchanged: their sources and fixtures are that theme's. */
export const ADOPTED_COMPONENTS: Record<string, string> = { 'foundation-alt': 'foundation' };

/**
 * The themes that reach Studio, held to everything it requires, each once: the releases committed to it
 * (BUNDLED_THEMES), then the published themes not among them. Foundation is both, as one object.
 */
export const READY_THEMES: AuthoredPack[] = [...new Set([...BUNDLED_THEMES, ...PUBLISHED_THEMES])];

/** Every theme, once: those that reach Studio, then those in progress. */
export const THEMES: AuthoredPack[] = [...READY_THEMES, ...IN_PROGRESS_THEMES];
