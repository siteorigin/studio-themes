/**
 * The site grid (siteorigin/studio#4894): every theme defines its column count and the gutter between columns as
 * core tokens, a generated site writes them on its root beside the page widths and spacing sizes, and a style
 * variation that sets them changes what the site writes. Each theme is made into a release and loaded as the app loads
 * it, so a token or variation the release loses or the loader refuses fails here.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ProjectState } from '@shared/types';
import type { AuthoredPack, ThemePack } from '@catalogue/pack';
import { createPack } from '@catalogue/dsl';
import { styleVariation } from '@catalogue/content-dsl';
import { listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { applyOperations } from '@pipeline/apply';
import { STYLES_DIR, generateProject } from '@generator/index';
import { FOUNDATION_PACK, THEMES } from '@themes/index';
import { CORE_TOKEN_IDS, SITE_GRID_TOKEN_IDS } from '../shared/core-contract';
import { loadedRelease } from './helpers/release';

// Releases encode their sample pictures with sharp; the stand-in makes the same files without the native library.
vi.mock('sharp', () => import('./helpers/sharp-stand-in'));

const GRID_FIXTURE = 'grid-fixture';

/** Foundation under another ID, with variations that set the grid and the spacing it follows. */
function gridTheme(): AuthoredPack {
  const { components, pageLayouts: _l, patterns: _p, siteKits: _k, styleVariations: _v, collectionLayouts: _c, media: _m, defaults: _d, switchFamily: _f, ...meta } = FOUNDATION_PACK;
  const pack = createPack({
    ...meta,
    id: GRID_FIXTURE,
    name: 'Grid (test fixture)',
    description: 'Foundation with style variations that set the site grid.',
    devOnly: true,
    styleVariations: [
      styleVariation({ id: 'narrow', name: 'Narrow', description: 'Two columns, side by side.', tokens: { 'grid.columns': '2', 'grid.gutter': '0px' } }),
      styleVariation({ id: 'airy', name: 'Airy', description: 'A wider gutter alone.', tokens: { 'grid.gutter': '40px' } }),
      styleVariation({ id: 'roomy', name: 'Roomy', description: 'Larger spacing.', tokens: { 'space.lg': '40px' } })
    ]
  });
  return pack.define(components.map((d) => pack.adopt(d)));
}

const previous = listThemes();
const root = mkdtempSync(join(tmpdir(), 'so-site-grid-'));
const packs = new Map<string, ThemePack>();
beforeAll(async () => {
  for (const authored of [...THEMES, gridTheme()]) packs.set(authored.id, await loadedRelease(authored, root));
  registerPacks([...packs.values()]);
});
afterAll(() => {
  registerPacks(previous);
  rmSync(root, { recursive: true, force: true });
});

/** The declarations a site's tokens.css writes on its root, by custom property. */
function rootVars(state: ProjectState): Map<string, string> {
  const css = generateProject(state).get(`${STYLES_DIR}/tokens.css`) ?? '';
  const block = /:root \{([^}]*)\}/.exec(css)?.[1] ?? '';
  return new Map([...block.matchAll(/^\s*(--[\w-]+):\s*(.*);$/gm)].map((m) => [m[1], m[2]]));
}

/** The themes whose tokens are Foundation's: Foundation, and its development fixture, which shares them. */
const FOUNDATIONS = THEMES.filter((t) => t.switchFamily === 'foundation').map((t) => t.id);

const site = (themeId: string) => createStarterState('blank', 'Grid Studio', false, themeId);

describe('the site grid', () => {
  it('is part of the theme contract, each token once', () => {
    for (const id of SITE_GRID_TOKEN_IDS) expect(CORE_TOKEN_IDS).toContain(id);
    expect(new Set(CORE_TOKEN_IDS).size).toBe(CORE_TOKEN_IDS.length);
  });

  it.each(THEMES.map((t) => [t.id, t] as const))('%s defines the grid and writes it on the site root', (themeId, theme) => {
    const tokens = packs.get(themeId)!.tokens;
    const own = (id: string) => tokens.find((t) => t.id === id);
    expect(own('grid.columns')).toMatchObject({ group: 'container', value: theme.tokens.find((t) => t.id === 'grid.columns')!.value });
    expect(own('grid.gutter')).toMatchObject({ group: 'space', value: theme.tokens.find((t) => t.id === 'grid.gutter')!.value });
    const vars = rootVars(site(themeId));
    expect(vars.has('--so-grid-columns')).toBe(true);
    expect(vars.has('--so-grid-gutter')).toBe(true);
  });

  it.each(FOUNDATIONS)('%s exports a twelve-column grid whose gutter follows Large spacing, its page widths as they were', (themeId) => {
    const tokens = packs.get(themeId)!.tokens;
    expect(tokens.find((t) => t.id === 'grid.columns')).toMatchObject({ group: 'container', value: '12' });
    expect(tokens.find((t) => t.id === 'grid.gutter')).toMatchObject({ group: 'space', value: { token: 'space.lg' } });
    const vars = rootVars(site(themeId));
    expect(vars.get('--so-grid-columns')).toBe('12');
    expect(vars.get('--so-grid-gutter')).toBe('var(--so-space-lg)');
    expect(vars.get('--so-space-lg')).toBe('24px');
    expect(vars.get('--so-container-reading')).toBe('720px');
    expect(vars.get('--so-container-content')).toBe('1200px');
    expect(vars.get('--so-container-gutter')).toBe('clamp(1.25rem, 0.8rem + 2.4vw, 2.5rem)');
  });

  it('takes a style variation’s grid through the pack loader onto the site root', () => {
    expect(packs.get(GRID_FIXTURE)!.styleVariations!.find((v) => v.id === 'narrow')!.tokens).toEqual({ 'grid.columns': '2', 'grid.gutter': '0px' });
    const { state } = applyOperations(site(GRID_FIXTURE), [{ type: 'theme.applyVariation', variationId: 'narrow' }]);
    const vars = rootVars(state);
    expect(vars.get('--so-grid-columns')).toBe('2');
    expect(vars.get('--so-grid-gutter')).toBe('0px');
    expect(vars.get('--so-space-lg')).toBe('24px');
  });

  it('takes a variation that sets the gutter alone, keeping the count', () => {
    const { state } = applyOperations(site(GRID_FIXTURE), [{ type: 'theme.applyVariation', variationId: 'airy' }]);
    const vars = rootVars(state);
    expect(vars.get('--so-grid-gutter')).toBe('40px');
    expect(vars.get('--so-grid-columns')).toBe('12');
    expect(vars.get('--so-space-lg')).toBe('24px');
  });

  it('keeps the gutter on Large spacing when a variation changes the spacing alone', () => {
    const { state } = applyOperations(site(GRID_FIXTURE), [{ type: 'theme.applyVariation', variationId: 'roomy' }]);
    const vars = rootVars(state);
    expect(vars.get('--so-space-lg')).toBe('40px');
    expect(vars.get('--so-grid-gutter')).toBe('var(--so-space-lg)');
    expect(vars.get('--so-grid-columns')).toBe('12');
  });
});

/**
 * Foundation's split and multi-column sections (siteorigin/studio#4894, #90) lay their columns on the site grid, so
 * their edges fall on the same lines as every other section's: the site's column count, a grid gutter between, and
 * each split's first column a share of that count rather than a track of its own.
 */
describe("Foundation's splits on the site grid", () => {
  const component = (id: string) => FOUNDATION_PACK.components.find((c) => c.componentId === id)!;
  /** The component's stylesheet without its comments, its whitespace collapsed, so rules read as one line each. */
  const style = (id: string) =>
    (/<style>([\s\S]*)<\/style>/.exec(component(id).source ?? '')?.[1] ?? '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
  /** The columns a split lays out on: the site's, two at least, so a split always has a column for each side. */
  const columns = (name: string) =>
    `--${name}-columns: max(2, var(--so-grid-columns));`;
  const tracks = (name: string) => `grid-template-columns: repeat(var(--${name}-columns), minmax(0, 1fr));`;
  /** A split's span: the named part's share of the count, rounded once to whole columns, never all of them, so it keeps
   * its columns on either side (Studio's `tracks` sizing reads the same). */
  const span = (name: string, share: string) =>
    `--${name}-span: round(max(1, min(var(--${name}-columns) - 1, var(--${name}-columns) * ${share} / 12)), 1); --${name}-line: calc(var(--${name}-span) + 1);`;
  const flipped = (name: string) => `--${name}-line: calc(var(--${name}-columns) - var(--${name}-span) + 1);`;
  const at = (name: string, first: string) => `grid-column: ${first === 'start' ? `1 / var(--${name}-line)` : `var(--${name}-line) / -1`};`;
  /** Each section: its line, the shares it sets, and the rules that place each column, as the stylesheet writes them. */
  const SPLITS: Record<string, string[]> = {
    'content.media': [
      `@media (min-width: 768px) { .media__inner { ${columns('media')} ${tracks('media')} column-gap: var(--so-grid-gutter); }`,
      '.media__inner { --media-split: 7; display: grid;',
      `.media__inner { ${span('media', 'var(--media-split)')} }`,
      `:where(.media--layout-media-end) .media__inner { ${flipped('media')} }`,
      `.media__frame { order: -1; ${at('media', 'start')} }`,
      `.media__content { ${at('media', 'end')} }`,
      `:where(.media--layout-media-end) .media__frame { order: 0; ${at('media', 'end')} }`,
      `:where(.media--layout-media-end) .media__content { ${at('media', 'start')} }`
    ],
    'tabs.showcase': [
      '.tabs__panels { --tabs-split: 5; }',
      `.tabs__panel { ${columns('tabs')} ${span('tabs', 'var(--tabs-split)')} ${tracks('tabs')} column-gap: var(--so-grid-gutter); }`,
      `.tabs__content { ${at('tabs', 'start')}`,
      `.tabs__frame { ${at('tabs', 'end')} }`,
      ':where(.tabs__panel--text) > .tabs__content { grid-column: 1 / -1; }'
    ],
    'features.alternating': [
      '.alternating__rows { --alternating-split: 5; display: flex;',
      `.alternating__row { ${columns('alternating')} ${span('alternating', 'var(--alternating-split)')} ${tracks('alternating')} column-gap: var(--so-grid-gutter); }`,
      `.alternating__row:where(.alternating__row--frame-start) { ${flipped('alternating')} }`,
      `.alternating__copy { ${at('alternating', 'start')} }`,
      `.alternating__frame { ${at('alternating', 'end')} }`,
      `:where(.alternating__row--frame-start) > .alternating__frame { order: -1; ${at('alternating', 'start')} }`,
      `:where(.alternating__row--frame-start) > .alternating__copy { ${at('alternating', 'end')} }`
    ],
    'features.grid': [
      '.features__inner { --features-split: 5; display: flex;',
      `:where(.features--layout-sticky-split) .features__inner { ${columns('features')} ${span('features', 'var(--features-split)')} display: grid; ${tracks('features')} align-items: start; column-gap: var(--so-grid-gutter); }`,
      `:where(.features--layout-sticky-split) .features__intro { position: sticky; inset-block-start: calc(var(--so-header-offset, 4.5rem) + 1.5rem); align-self: start; ${at('features', 'start')} }`,
      `:where(.features--layout-sticky-split) .features__grid { ${at('features', 'end')}`,
      ':where(.features--layout-sticky-split) .features__grid:where(:only-child) { grid-column: 1 / -1; }'
    ],
    'layout.split': [
      '.split__inner { --split-share: 6; display: grid;',
      `.split__inner { ${columns('split')} ${span('split', 'var(--split-share)')} ${tracks('split')} column-gap: var(--so-grid-gutter); }`,
      `:where(.split--side-end) > .split__inner { ${flipped('split')} }`,
      `.split__primary { ${at('split', 'start')} }`,
      `.split__secondary { ${at('split', 'end')} }`,
      `:where(.split--side-end > .split__inner) > .split__primary { order: 1; ${at('split', 'end')} }`,
      `:where(.split--side-end > .split__inner) > .split__secondary { ${at('split', 'start')} }`
    ],
    'hero.split': [
      '.hero__inner { --hero-split: 5; container: opening / inline-size; display: flex;',
      `.hero__inner { ${columns('hero')} ${span('hero', 'var(--hero-split)')} ${tracks('hero')} }`,
      `:where(.hero--layout-media-start) .hero__inner { ${flipped('hero')} }`,
      `.hero__content { grid-row: 1; ${at('hero', 'start')} }`,
      `.hero__figure { grid-row: 1; ${at('hero', 'end')} }`,
      `:where(.hero--layout-media-start) .hero__content { ${at('hero', 'end')} }`,
      `:where(.hero--layout-media-start) .hero__figure { ${at('hero', 'start')} }`
    ],
    'hero.screenshot': [
      '.hero__intro { --hero-split: 7; display: grid;',
      `.hero__intro { ${columns('hero')} ${span('hero', 'var(--hero-split)')} ${tracks('hero')} align-items: end; column-gap: var(--so-grid-gutter); }`,
      `.hero__title { ${at('hero', 'start')} }`,
      `.hero__copy { ${at('hero', 'end')} }`
    ]
  };

  it.each(Object.keys(SPLITS))('%s places its columns on the site’s columns, a grid gutter apart', (id) => {
    const css = style(id);
    for (const rule of SPLITS[id]) expect(css, rule).toContain(rule);
    // No proportions as tracks of their own, no twelve columns of its own, and no wider gap of the section's own.
    expect(css).not.toMatch(/minmax\(0, [\d.]+fr\) minmax\(0, [\d.]+fr\)/);
    expect(css).not.toMatch(/repeat\(\s*12\s*,/);
    expect(css).not.toContain('column-gap: var(--so-space-3xl)');
  });

  it('keeps Content with image stacked, a row each, until desktop', () => {
    expect(style('content.media')).toContain(
      '@media (min-width: 768px) and (max-width: 1023.98px) { .media__content { grid-row: 1; } .media__frame { grid-row: 2; } }'
    );
  });

  /** The variable of a part that maps to a custom property, with its ID. */
  const cssVariable = (def: ReturnType<typeof component>, part: string, css: string) => {
    const vars = (def.parts?.[part]?.variables ?? {}) as Record<string, { css?: string; default?: number }>;
    const hit = Object.entries(vars).find(([, v]) => v.css === css);
    return hit ? { id: hit[0], ...hit[1] } : undefined;
  };

  it('lets a site owner drag the split of each, its columns keeping no span of their own', () => {
    const controls = (id: string, part: string) => component(id).parts?.[part]?.styleControls ?? [];
    // The split is the share of twelve the container's variable sets; a span of a column's own would fight it, so each
    // column takes a width cap inside its share instead.
    // Each split's variable ID is what a site stores (`var:<id>`), so it is pinned here, not read back from the manifest.
    const splits: Record<string, [string, string, string, [string, string], number]> = {
      'hero.split': ['container', 'copyShare', '--hero-split', ['content', 'figure'], 5],
      'hero.screenshot': ['content', 'headingShare', '--hero-split', ['title', 'copy'], 7],
      'content.media': ['container', 'pictureShare', '--media-split', ['frame', 'content'], 7],
      'layout.split': ['container', 'primaryShare', '--split-share', ['primary', 'secondary'], 6]
    };
    for (const [id, [part, key, variable, between, value]] of Object.entries(splits)) {
      const def = component(id);
      expect(cssVariable(def, part, variable), id).toMatchObject({ id: key, default: value });
      expect(def.handles, id).toEqual([expect.objectContaining({ kind: 'split', part, variable: key, between, of: 12, sizing: 'tracks' })]);
      for (const side of between) expect(controls(id, side), `${id} ${side}`).not.toContain('columnSpan');
      for (const axis of ['proportions', 'ratio']) expect(Object.keys(def.variantAxes ?? {}), `${id} ${axis}`).not.toContain(axis);
    }
    // Every split's default is the proportion the component had before it could be dragged.
    const defaults: Record<string, [string, string, string, number, string?]> = {
      'features.alternating': ['rows', 'copyShare', '--alternating-split', 5],
      'tabs.showcase': ['panels', 'copyShare', '--tabs-split', 5],
      'features.grid': ['container', 'headingShare', '--features-split', 5, 'tracks'],
      'faq.list': ['container', 'headingShare', '--faq-split', 4, 'space'],
      'content.text': ['container', 'headingShare', '--text-split', 4, 'space'],
      'stats.row': ['container', 'headingShare', '--stats-split', 4, 'space'],
      'blog.featured': ['card', 'pictureShare', '--featured-split', 6, 'space'],
      'shop.product-details': ['columns', 'galleryShare', '--product-split', 6, 'space'],
      'content.steps-media': ['layout', 'stepsShare', '--tour-split', 6, 'space']
    };
    for (const [id, [part, key, variable, value, sizing]] of Object.entries(defaults)) {
      expect(cssVariable(component(id), part, variable), id).toMatchObject({ id: key, default: value });
      // Features grid has a second one: the heading beside its supporting text, in the layouts that set them over the cards.
      const also = id === 'features.grid' ? [['introHeadingShare', 'space']] : [];
      expect((component(id).handles ?? []).map((h) => [h.variable, (h as { sizing?: string }).sizing]), id).toEqual(sizing ? [[key, sizing], ...also] : []);
      for (const axis of ['proportions', 'ratio']) expect(Object.keys(component(id).variantAxes ?? {}), `${id} ${axis}`).not.toContain(axis);
      expect(style(id), id).toMatch(new RegExp(`\\{ ${variable}: ${value};`));
    }
    // Each side of a split fills its share, so the divider the canvas draws between them stands on the line it sets:
    // a width goes on what a side holds.
    for (const id of [...Object.keys(defaults), 'hero.split', 'hero.screenshot', 'layout.split', 'content.media'])
      for (const handle of component(id).handles ?? [])
        for (const side of 'between' in handle ? handle.between : []) expect(controls(id, side), `${id} ${side}`).not.toEqual(expect.arrayContaining([expect.stringMatching(/^(width|minWidth|maxWidth)$/)]));
    expect(controls('content.media', 'body')).toContain('maxWidth');
    expect(controls('content.media', 'media')).toContain('aspectRatio');
    expect(component('content.media').source).toContain("class={['media__content', so_o?.content]}");
    expect(component('content.media').source).toContain("class={['media__frame', so_o?.frame]}");
  });

  it('stores every review case’s variable by the ID its part declares, at a value it takes', () => {
    const problems: string[] = [];
    for (const dir of ['themes/foundation/components', 'scaffold/components'])
      for (const id of readdirSync(dir)) {
        const file = join(dir, id, 'fixtures.json');
        if (!existsSync(file)) continue;
        const parts = (JSON.parse(readFileSync(join(dir, id, 'component.json'), 'utf8')) as { parts: Record<string, { variables?: Record<string, { min: number; max: number }> }> }).parts;
        for (const [name, fixture] of Object.entries(JSON.parse(readFileSync(file, 'utf8')) as Record<string, { overrides?: Record<string, Record<string, Record<string, unknown>>> }>))
          for (const [part, scopes] of Object.entries(fixture.overrides ?? {}))
            for (const [scope, styles] of Object.entries(scopes))
              for (const [key, value] of Object.entries(styles)) {
                const at = `${dir}/${id} ${name} ${part}.${scope}.${key}`;
                if (key.startsWith('--')) problems.push(`${at}: stored by its CSS name, which is never applied`);
                if (!key.startsWith('var:')) continue;
                const v = parts[part]?.variables?.[key.slice(4)];
                if (!v) problems.push(`${at}: ${part} declares no such variable`);
                else if (!Number.isInteger(value) || (value as number) < v.min || (value as number) > v.max) problems.push(`${at}: ${JSON.stringify(value)} is not a value it takes`);
              }
      }
    expect(problems).toEqual([]);
  });
});
