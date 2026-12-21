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

interface Theme {
  tokens: TokenDef[];
  looks: StyleVariation[];
  pairs: ContrastPair[];
  /** The theme's own look: what follows Brand, and Brand (strong). */
  brand: string[];
  strong: string[];
  /** Where a look's color equals its brand and is something else: the look's ink, or the paper a picture is drawn on. */
  apart?: Record<string, string[]>;
}

const THEMES: Record<string, Theme> = {
  pavilion: {
    tokens: PAVILION_TOKENS,
    looks: PAVILION_VARIATIONS,
    pairs: PAVILION_CONTRAST_PAIRS,
    brand: ['color.board-link', 'color.board-action', 'color.strip', 'color.closing', 'color.header-mark', 'color.header-action'],
    strong: ['color.board-action-hover', 'color.on-closing-action']
  },
  stator: {
    tokens: STATOR_TOKENS,
    looks: STATOR_VARIATIONS,
    pairs: STATOR_CONTRAST_PAIRS,
    brand: ['color.stage'],
    strong: ['color.on-stage-action'],
    apart: { marker: ['color.on-stage', 'color.frame-edge'] }
  },
  waypost: {
    tokens: WAYPOST_TOKENS,
    looks: WAYPOST_VARIATIONS,
    pairs: WAYPOST_CONTRAST_PAIRS,
    brand: ['color.header-action', 'color.panel-accent', 'color.panel-action', 'color.key'],
    strong: [],
    apart: { slate: ['color.sky'] }
  },
  purlin: {
    tokens: PURLIN_TOKENS,
    looks: PURLIN_VARIATIONS,
    pairs: PURLIN_CONTRAST_PAIRS,
    brand: ['color.sign', 'color.sheet-mark'],
    strong: [],
    apart: { 'site-board': ['color.on-sign', 'color.on-call', 'color.on-sheet', 'color.on-accent'] }
  }
};

/** Colors no theme here ships, so whatever shows one follows the token it was given to. */
const NEW = { 'color.brand': '#010203', 'color.brand-strong': '#040506', 'color.on-brand': '#f7f8f9' };
type Role = keyof typeof NEW;

const core = new Set<string>(CORE_TOKEN_IDS);
const withValues = (tokens: TokenDef[], values: StyleVariation['tokens']) =>
  tokens.map((t) => (Object.hasOwn(values, t.id) ? { ...t, value: values[t.id] } : t));

/** The theme's own look and each of its style variations, as a site that chose it has them. */
const looks = Object.entries(THEMES).flatMap(([id, theme]) =>
  [{ id: 'own', tokens: {} }, ...theme.looks].map((look) => ({ name: `${id}: ${look.id}`, look: look.id, theme, tokens: withValues(theme.tokens, look.tokens) }))
);

describe('brand-colored parts', () => {
  it.each(Object.entries(THEMES))('%s ships its own as Brand and Brand (strong)', (_, { tokens, brand, strong }) => {
    const value = (id: string) => tokens.find((t) => t.id === id)!.value;
    for (const id of brand) expect(value(id), id).toEqual({ token: 'color.brand' });
    for (const id of strong) expect(value(id), id).toEqual({ token: 'color.brand-strong' });
  });

  it.each(looks)('$name repaints what repeats its brand, and nothing else', ({ look, theme, tokens }) => {
    const repainted = withValues(tokens, NEW);
    const apart = theme.apart?.[look] ?? [];
    for (const { id, group } of tokens) {
      if (group !== 'color' || core.has(id)) continue;
      const [was, now] = [resolvedCss(tokens, id), resolvedCss(repainted, id)];
      const role = (['color.brand', 'color.brand-strong'] as const).find((r) => resolvedCss(tokens, r) === was);
      if (role && !apart.includes(id)) expect(now, `${id} repeats ${role}`).toBe(NEW[role]);
      // Text on the brand is a plain white or ink in most looks, so a card can share it: only what follows it moves.
      else expect([was, NEW['color.on-brand']], id).toContain(now);
    }
  });

  it.each(looks)('$name takes the words on them from Text on brand color', ({ theme, tokens }) => {
    const repainted = withValues(tokens, NEW);
    const follows = (id: string, roles: Role[]) => roles.some((r) => resolvedCss(repainted, id) === NEW[r]);
    const onBrand = resolvedCss(tokens, 'color.on-brand');
    for (const { fg, bg } of theme.pairs) {
      if (typeof bg !== 'string' || core.has(bg) || core.has(fg) || !follows(bg, ['color.brand', 'color.brand-strong'])) continue;
      if (resolvedCss(tokens, fg) === onBrand) expect(follows(fg, ['color.on-brand']), `${fg} on ${bg}`).toBe(true);
    }
  });

  // Stator asks owners for 3:1 where a stage ring crosses supporting text; its own looks keep to the text's 4.5.
  it('keeps supporting text readable across the rings of every look Stator ships', () => {
    const pair = STATOR_CONTRAST_PAIRS.filter((p) => p.id === 'stage-text-soft-line').map((p) => ({ ...p, min: undefined }));
    for (const { name, tokens } of looks.filter((l) => l.theme === THEMES.stator))
      expect(evaluatePairs(tokens, pair, parseColor).map((r) => r.status), name).toEqual(['pass']);
  });

  // Parts that follow Brand count in the palette's readability, so a color fixed beside them can rule a brand out.
  it.each(looks)('$name still makes a readable palette from common brands', ({ theme, tokens }) => {
    for (const brand of ['#dc2626', '#e11d48', '#2563eb', '#ffd836', '#1f2937']) {
      const palette = harmonizePalette({ brand, mood: 'neutral', tokens, pairs: theme.pairs });
      expect(palette.unreadable.map((r) => r.pair.id), brand).toEqual([]);
    }
  });
});
