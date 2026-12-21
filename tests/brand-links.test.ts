import { describe, expect, it } from 'vitest';
import type { StyleVariation } from '@catalogue/content';
import { parseColor } from '@shared/color';
import { resolvedCss } from '@shared/color-scheme';
import { evaluatePairs, type ContrastPair } from '@shared/contrast';
import { harmonizePalette } from '@shared/palette';
import type { TokenDef } from '@shared/types';
import { CORE_TOKEN_IDS } from '../shared/core-contract';
import { PAVILION_CONTRAST_PAIRS } from '../themes/pavilion/contrast';
import { PAVILION_TOKENS } from '../themes/pavilion/tokens';
import { PAVILION_VARIATIONS } from '../themes/pavilion/variations';
import { PURLIN_CONTRAST_PAIRS } from '../themes/purlin/contrast';
import { PURLIN_TOKENS } from '../themes/purlin/tokens';
import { PURLIN_VARIATIONS } from '../themes/purlin/variations';
import { STATOR_CONTRAST_PAIRS } from '../themes/stator/contrast';
import { STATOR_TOKENS } from '../themes/stator/tokens';
import { STATOR_VARIATIONS } from '../themes/stator/variations';
import { WAYPOST_CONTRAST_PAIRS } from '../themes/waypost/contrast';
import { WAYPOST_TOKENS } from '../themes/waypost/tokens';
import { WAYPOST_VARIATIONS } from '../themes/waypost/variations';

// An owner changes Brand (by hand, in Get started or with Make a palette from brand, which sets the core colors
// only), and what these themes paint in their brand changes with it. A color a look only shares with its brand by
// chance, or sets apart on purpose, keeps its own value.

/** What a look paints in its brand, each list the token IDs without `color.`. */
interface Look {
  /** These follow Brand, Brand (strong), and Text on brand color for the words and buttons on them. */
  brand?: string;
  strong?: string;
  onBrand?: string;
  /** These equal the look's Brand and are something else: its ink, or the paper a picture is drawn on. */
  apart?: string;
}

interface Theme {
  tokens: TokenDef[];
  variations: StyleVariation[];
  pairs: ContrastPair[];
  /** The theme's own look, then each of its style variations. A new look says here what follows its brand. */
  looks: Record<string, Look>;
}

const PAVILION_BOARD: Look = {
  brand: 'board-link board-action strip closing-action header-mark header-action',
  strong: 'board-action-hover',
  onBrand: 'on-board-action on-strip on-closing-action on-header-action'
};

const THEMES: Record<string, Theme> = {
  pavilion: {
    tokens: PAVILION_TOKENS,
    variations: PAVILION_VARIATIONS,
    pairs: PAVILION_CONTRAST_PAIRS,
    looks: {
      own: {
        brand: 'board-link board-action strip closing header-mark header-action',
        strong: 'board-action-hover on-closing-action',
        onBrand: 'on-board-action on-strip on-closing closing-action on-header-action'
      },
      civic: { brand: 'opening board closing header', onBrand: 'on-opening on-board on-closing on-header' },
      gather: PAVILION_BOARD,
      learning: PAVILION_BOARD,
      quiet: PAVILION_BOARD
    }
  },
  stator: {
    tokens: STATOR_TOKENS,
    variations: STATOR_VARIATIONS,
    pairs: STATOR_CONTRAST_PAIRS,
    looks: {
      own: { brand: 'stage', strong: 'on-stage-action', onBrand: 'on-stage stage-action' },
      clear: { brand: 'stage-action', onBrand: 'on-stage-action' },
      midnight: { brand: 'stage-action', onBrand: 'on-stage-action' },
      neutral: {},
      marker: { brand: 'stage-action', onBrand: 'on-stage-action', apart: 'on-stage frame-edge' },
      field: {},
      console: { brand: 'stage', strong: 'on-stage-action', onBrand: 'on-stage stage-action' }
    }
  },
  waypost: {
    tokens: WAYPOST_TOKENS,
    variations: WAYPOST_VARIATIONS,
    pairs: WAYPOST_CONTRAST_PAIRS,
    looks: {
      own: { brand: 'header-action panel-accent panel-action sky-action key', onBrand: 'header-action-text panel-action-text sky-action-text' },
      coastal: { brand: 'panel sky-action intro', strong: 'header-action panel-action-text key-text', onBrand: 'header-action-text sky-action-text' },
      countryside: { brand: 'header-action panel-action sky-action key', onBrand: 'sky-action-text' },
      headland: { brand: 'header-action panel-action sky-action', onBrand: 'header-action-text panel-action-text sky-action-text' },
      city: {
        brand: 'header header-action-text panel-accent panel-action sky-action intro key',
        onBrand: 'header-text header-action panel-action-text sky-action-text intro-text key-text'
      },
      slate: { brand: 'header-action panel-action key', onBrand: 'header-action-text panel-action-text key-text', apart: 'sky' }
    }
  },
  purlin: {
    tokens: PURLIN_TOKENS,
    variations: PURLIN_VARIATIONS,
    pairs: PURLIN_CONTRAST_PAIRS,
    looks: {
      own: { brand: 'sign sheet-mark' },
      workshop: { brand: 'sign-action call sign-mark sheet', onBrand: 'on-sign-action on-call on-sheet sheet-mark' },
      'blue-service': { brand: 'sign', strong: 'on-sign-action', onBrand: 'on-sign sign-action' },
      neighbourhood: { brand: 'sign-action call sign-mark', onBrand: 'on-sign-action on-call' },
      'site-board': { brand: 'sign-action sign-mark sheet-mark', onBrand: 'on-sign-action', apart: 'on-sign on-call on-sheet on-accent' },
      hedgerow: { brand: 'sign-mark', strong: 'sign-action', onBrand: 'on-sign-action' },
      daylight: { brand: 'sign-mark sheet-mark' },
      forecourt: { brand: 'sign call', strong: 'on-sign-action', onBrand: 'on-sign sign-action on-call' }
    }
  }
};

const ids = (list = '') => list.split(' ').filter(Boolean).map((id) => `color.${id}`).sort();
const core = new Set<string>(CORE_TOKEN_IDS);
const withValues = (tokens: TokenDef[], values: StyleVariation['tokens']) =>
  tokens.map((t) => (Object.hasOwn(values, t.id) ? { ...t, value: values[t.id] } : t));

/** Every look with its tokens as a site that chose it has them. */
const looks = Object.entries(THEMES).flatMap(([id, theme]) =>
  [{ id: 'own', tokens: {} }, ...theme.variations].map((v) => ({
    name: `${id}: ${v.id}`,
    theme,
    look: theme.looks[v.id],
    tokens: withValues(theme.tokens, v.tokens)
  }))
);

describe('brand-colored parts', () => {
  it.each(looks)('$name repaints what follows its brand, and nothing else', ({ look, tokens }) => {
    // Colors no look ships, so whatever shows one follows it.
    const repainted = withValues(tokens, { 'color.brand': '#010203', 'color.brand-strong': '#040506', 'color.on-brand': '#f7f8f9' });
    const own = tokens.filter((t) => t.group === 'color' && !core.has(t.id)).map((t) => t.id);
    const shows = (hex: string) => own.filter((id) => resolvedCss(repainted, id) === hex).sort();
    const follows = { brand: shows('#010203'), strong: shows('#040506'), onBrand: shows('#f7f8f9') };
    expect(follows).toEqual({ brand: ids(look.brand), strong: ids(look.strong), onBrand: ids(look.onBrand) });

    const followers = Object.values(follows).flat();
    for (const id of own.filter((o) => !followers.includes(o))) expect(resolvedCss(repainted, id), id).toBe(resolvedCss(tokens, id));
  });

  it.each(looks)('$name repeats its brand by hand only where that is another color', ({ look, tokens }) => {
    const brands = ['color.brand', 'color.brand-strong'].map((id) => resolvedCss(tokens, id));
    const copies = tokens.filter((t) => t.group === 'color' && !core.has(t.id) && typeof t.value === 'string' && brands.includes(t.value));
    expect(copies.map((t) => t.id).sort()).toEqual(ids(look.apart));
  });

  // The parts that follow Brand count in the palette's readability, so a color fixed beside one can rule a brand out.
  it.each(looks)('$name still makes a readable palette from common brands', ({ theme, tokens }) => {
    for (const brand of ['#dc2626', '#e11d48', '#2563eb', '#ffd836', '#1f2937']) {
      const palette = harmonizePalette({ brand, mood: 'neutral', tokens, pairs: theme.pairs });
      expect(palette.results.length, brand).toBeGreaterThan(0);
      expect(palette.unreadable.map((r) => r.pair.id), brand).toEqual([]);
    }
  });

  // Stator asks owners for 4:1 where a stage ring crosses supporting text; its own looks keep to the 4.5 of all text.
  it('keeps supporting text readable across the rings of every look Stator ships', () => {
    const ring = STATOR_CONTRAST_PAIRS.find((p) => p.id === 'stage-text-soft-line')!;
    expect(ring).toMatchObject({ fg: 'color.stage-line', bg: { mix: ['color.on-stage', 84, 'color.stage'] }, min: 4 });
    for (const { name, tokens } of looks.filter((l) => l.theme === THEMES.stator))
      expect(evaluatePairs(tokens, [{ ...ring, min: 4.5 }], parseColor).map((r) => r.status), name).toEqual(['pass']);
  });
});
