/**
 * `npm run new-theme` and `npm run new-component`. A throwaway theme is scaffolded as an author would scaffold one, and
 * held to everything a new theme starts with: every one of Foundation's component IDs with Foundation's contract, a
 * plain rendering with none of Foundation's layout or copy that keeps to the theme contract and compiles, neutral
 * review fixtures, its content, defaults and assistant examples wired into the pack, a release Studio loads and
 * makes a site from, and the checks every theme's content and components are held to. A scaffolded component then
 * keeps to the contract too.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compile } from 'svelte/compiler';
import type { InstanceNode, NodeTree, PropSchema } from '@shared/types';
import type { AuthoredPack, ThemePack } from '@catalogue/pack';
import { listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { installComponent, makeInstance } from '@engine/install';
import { generateProject } from '@generator/index';
import { unlinkedButtons } from '@generator/checks';
import { buildPack, writeRelease } from '@builder/main/packs/build';
import { loadPackDir } from '@builder/main/packs/loader';
import { codeContractNames, packManifestProblems } from '@builder/main/codecheck';
import { CONTENT_FOLDERS, TEMPLATES_DIR, newComponent, newTheme, pascalCase } from '../shared/scaffold';
import { classesIn, componentPortabilityProblems, themeContractProblems } from '../shared/portability';
import { componentProblems, contentProblems, strandedIn } from './helpers/theme-checks';

const repo = process.cwd();
const FOUNDATION = join(repo, 'themes', 'foundation');
const ORDER = JSON.parse(readFileSync(join(FOUNDATION, 'components', 'order.json'), 'utf8')) as string[];
type Manifest = Record<string, unknown> & { properties: Record<string, PropSchema & Record<string, unknown>>; parts: Record<string, unknown>; slots?: Record<string, unknown>; variantAxes?: Record<string, { prop: string; options: Record<string, unknown> }> };
const foundationManifest = (id: string) => JSON.parse(readFileSync(join(FOUNDATION, 'components', id, 'component.json'), 'utf8')) as Manifest;

const dirs: string[] = [];
afterAll(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })));

/**
 * A copy of the repository's theme folders to scaffold into, under .tmp/ so its imports resolve as the real ones do:
 * the Foundation files the scaffold copies (never its components: only their order), the plain templates and the
 * shared helpers, and a registry with no published theme and none in progress yet.
 */
function stage(): string {
  mkdirSync(join(repo, '.tmp'), { recursive: true });
  const root = mkdtempSync(join(repo, '.tmp', 'scaffold-'));
  dirs.push(root);
  symlinkSync(resolve(repo, 'shared'), join(root, 'shared'));
  symlinkSync(resolve(repo, 'scaffold'), join(root, 'scaffold'));
  mkdirSync(join(root, 'themes', 'foundation', 'components'), { recursive: true });
  for (const f of ['tokens.ts', 'base.css.ts', 'contrast.ts', 'fonts.ts', 'components/order.json']) cpSync(join(FOUNDATION, f), join(root, 'themes', 'foundation', f));
  writeFileSync(join(root, 'themes', 'bundled.ts'), 'export const BUNDLED_THEMES = [];\n');
  writeFileSync(
    join(root, 'themes', 'index.ts'),
    "import type { AuthoredPack } from '@catalogue/pack';\nimport { BUNDLED_THEMES } from './bundled';\n\n/** Published themes. */\nexport const PUBLISHED_THEMES: AuthoredPack[] = [\n];\n\n/** Themes in progress. */\nexport const IN_PROGRESS_THEMES: AuthoredPack[] = [\n];\n\nexport const THEMES: AuthoredPack[] = [...BUNDLED_THEMES, ...PUBLISHED_THEMES, ...IN_PROGRESS_THEMES];\n"
  );
  return root;
}

/** A property's schema without what each theme writes for itself: its default, its sample mark and its help text. */
function schemaShape(schema: Record<string, unknown>): Record<string, unknown> {
  const { default: _default, sampleDefault: _sample, description: _help, fields, ...rest } = schema;
  return fields ? { ...rest, fields: Object.fromEntries(Object.entries(fields as Record<string, Record<string, unknown>>).map(([k, f]) => [k, schemaShape(f)])) } : rest;
}

/**
 * What a placement and Studio's features rely on: the manifest without its catalogue description (which may
 * describe a design), its examples, and each property's default copy and help. Properties, parts, slots, variant axes,
 * insertion, form and shop bindings are all kept. Of its outline (docs/SVELTE.md), which follows its own markup, only
 * whether it declares one, and for its buttons alone or the whole section. Its paint model and clipped pictures
 * describe its own markup and stylesheet, Foundation's design rather than its contract, so a plain template leaves
 * them out.
 */
/**
 * A template's top-level rules, tablet-up split row and the screen-only behaviour of a comparison slider.
 */
function splitIn(css: string): { rules: string[]; split: string[]; screen: string[] } {
  const line = (r: string) => r.replace(/\s+/g, ' ').trim();
  const media = /@media \(min-width: 768px\) \{((?:[^{}]+\{[^{}]*\})*)\s*\}/g;
  const split = [...css.matchAll(media)].flatMap((m) => (m[1].match(/[^{}]+\{[^{}]*\}/g) ?? []).map(line));
  const screenMedia = /@media screen \{((?:[^{}]+\{[^{}]*\})*)\s*\}/g;
  const screen = [...css.matchAll(screenMedia)].flatMap((m) => (m[1].match(/[^{}]+\{[^{}]*\}/g) ?? []).map(line));
  const rest = css.replace(media, '').replace(screenMedia, '');
  expect(rest.replace(/[^{}]+\{[^{}]*\}/g, '').trim(), 'nothing but rules').toEqual('');
  return { rules: (rest.match(/[^{}]+\{[^{}]*\}/g) ?? []).map(line), split, screen };
}

/** Whether a selector weighs nothing: every class in it inside `:where()`, a `:global()` wrapping only that. */
function unspecific(selector: string): boolean {
  let s = selector;
  for (let guard = 0; guard < 20 && /:where\(/.test(s); guard++) {
    const i = s.indexOf(':where(');
    let depth = 0;
    let j = i + 6;
    for (; j < s.length; j++) if (s[j] === '(') depth++; else if (s[j] === ')' && --depth === 0) break;
    s = s.slice(0, i) + s.slice(j + 1);
  }
  return s.replace(/:global\(\s*\)/g, '').trim() === '';
}

function contractShape(m: Manifest) {
  const { description: _description, examples: _examples, properties, outline, paint: _paint, clippedPictures: _clipped, rebuildReview: _review, ...rest } = m as Manifest & { outline?: { buttonsOnly?: boolean }; paint?: unknown; clippedPictures?: unknown; rebuildReview?: unknown };
  return { ...rest, outline: outline ? (outline.buttonsOnly ? 'buttons' : 'section') : 'none', properties: Object.fromEntries(Object.entries(properties).map(([k, p]) => [k, schemaShape(p)])) };
}

/** The settings: a template starts each where Foundation does. The rest (text, pictures, icons, links) is sample content. */
const SETTING_TYPES = ['token', 'enum', 'boolean', 'number', 'shopify'];
const words = (v: unknown) => (typeof v === 'string' ? v.trim().split(/\s+/).filter(Boolean).length : 0);

/**
 * Where a template's property (or a list's or object's field, at any depth) parts from Foundation's in what it starts
 * with: a setting's default, or a sentence of sample copy (four words or more, or rich text) left unmarked where
 * Foundation marks its own. A short label a site can publish ("Downloads", "Send message") needs no mark.
 */
function startsApart(mine: Record<string, unknown>, foundation: Record<string, unknown>, at: string): string[] {
  const out: string[] = [];
  if (SETTING_TYPES.includes(foundation.type as string) && JSON.stringify(mine.default) !== JSON.stringify(foundation.default)) out.push(`${at}: starts at ${JSON.stringify(mine.default)}, not ${JSON.stringify(foundation.default)}`);
  const sentence = (mine.type === 'string' && words(mine.default) >= 4) || (mine.type === 'richtext' && Array.isArray(mine.default) && mine.default.length > 0);
  if (foundation.sampleDefault === true && sentence && mine.sampleDefault !== true) out.push(`${at}: sample copy not marked sampleDefault`);
  const fields = foundation.fields as Record<string, Record<string, unknown>> | undefined;
  if (fields) for (const [k, f] of Object.entries(fields)) out.push(...startsApart((mine.fields as Record<string, Record<string, unknown>>)[k] ?? {}, f, `${at}.${k}`));
  return out;
}

/** The ground (background, then text colour token) a plain template paints for each tone option (scaffold/README.md). */
const GROUNDS: Record<string, [string, string]> = {
  default: ['background', 'text'],
  card: ['surface', 'text'],
  light: ['surface-alt', 'text'],
  muted: ['surface-alt', 'text'],
  // Foundation's picture surround is a colour of its own; a plain template paints it as the soft ground.
  mat: ['surface-alt', 'text'],
  inverse: ['inverse', 'on-inverse'],
  brand: ['brand', 'on-brand']
};

/** The component placements anywhere in a fixture's slots. */
const placements = (v: unknown): Array<{ component: string; props?: Record<string, unknown> }> =>
  Array.isArray(v) ? v.flatMap(placements) : v && typeof v === 'object' ? [...(typeof (v as { component?: unknown }).component === 'string' ? [v as { component: string }] : []), ...Object.values(v).flatMap(placements)] : [];

/** Every string in a value. */
const strings = (v: unknown): string[] => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);

/**
 * Foundation's copy: the illustrative text its manifests mark as sample defaults, its manifests' examples, its review
 * fixtures and its assistant examples. Phrases of three words or more, so a generic label ("Email", "Read more") or
 * an example address ("hello@example.com") it shares with every site is not copy.
 */
const FOUNDATION_COPY: string[] = (() => {
  const found = new Set<string>();
  const add = (v: unknown) => strings(v).forEach((s) => s.trim().split(/\s+/).filter((w) => /\p{L}{2}/u.test(w)).length >= 3 && found.add(s.trim()));
  for (const id of ORDER) {
    const m = foundationManifest(id);
    add(m.examples);
    for (const p of Object.values(m.properties)) {
      if (p.sampleDefault) add(p.default);
      if (p.type === 'object') for (const [f, fs] of Object.entries(p.fields)) if ((fs as { sampleDefault?: true }).sampleDefault) add((p.default as Record<string, unknown>)[f]);
    }
    const fixtures = join(FOUNDATION, 'components', id, 'fixtures.json');
    if (existsSync(fixtures)) add(JSON.parse(readFileSync(fixtures, 'utf8')));
  }
  for (const m of readFileSync(join(FOUNDATION, 'ai-examples.ts'), 'utf8').matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)) add(m[2]);
  return [...found];
})();
const foundationCopyIn = (text: string) => FOUNDATION_COPY.filter((s) => text.includes(s) || text.includes(JSON.stringify(s).slice(1, -1)));

describe('a new theme', () => {
  let root = '';
  let theme = '';
  let pack: AuthoredPack;
  let published: AuthoredPack[] = [];
  let files: string[] = [];
  let index = '';
  beforeAll(async () => {
    root = stage();
    files = newTheme(root, 'studio-north', 'Studio North');
    theme = join(root, 'themes', 'studio-north');
    index = readFileSync(join(root, 'themes', 'index.ts'), 'utf8');
    const lists = (await import(pathToFileURL(join(root, 'themes', 'index.ts')).href)) as Record<'PUBLISHED_THEMES' | 'IN_PROGRESS_THEMES', AuthoredPack[]>;
    published = lists.PUBLISHED_THEMES;
    pack = lists.IN_PROGRESS_THEMES[0];
  });
  const def = (componentId: string) => pack.components.find((c) => c.componentId === componentId)!;
  const manifest = (componentId: string) => JSON.parse(readFileSync(join(theme, 'components', componentId, 'component.json'), 'utf8')) as Manifest;

  it("is registered among the themes in progress, never published, MIT-0, with every one of Foundation's component IDs in Foundation's order", () => {
    expect(files).toContain('themes/index.ts');
    expect(index).toContain("import { BUNDLED_THEMES } from './bundled';\nimport { STUDIO_NORTH_PACK } from './studio-north';\n");
    expect(index).toContain('export const IN_PROGRESS_THEMES: AuthoredPack[] = [\n  STUDIO_NORTH_PACK,\n];');
    expect(index).toContain('export const PUBLISHED_THEMES: AuthoredPack[] = [\n];');
    expect(published).toEqual([]);
    expect(pack).toMatchObject({ id: 'studio-north', name: 'Studio North', license: 'MIT-0' });
    expect(pack.devOnly).toBeFalsy();
    expect(ORDER.length).toBeGreaterThanOrEqual(61);
    expect(JSON.parse(readFileSync(join(theme, 'components', 'order.json'), 'utf8'))).toEqual(ORDER);
    expect(pack.components.map((c) => c.id)).toEqual(ORDER.map((id) => `studio-north.${id}`));
    // One folder for each, holding its own Svelte file, manifest and review fixtures, and nothing of Foundation's.
    expect(readdirSync(join(theme, 'components'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()).toEqual([...ORDER].sort());
    for (const id of ORDER) expect(readdirSync(join(theme, 'components', id)).sort(), id).toEqual([`${pascalCase(id)}.svelte`, 'component.json', 'fixtures.json'].sort());
  });

  it('wires its content, defaults and assistant examples into the pack, all empty, with no switch family of Foundation’s', async () => {
    for (const folder of Object.keys(CONTENT_FOLDERS)) for (const f of ['README.md', 'index.ts']) expect(existsSync(join(theme, folder, f)), `${folder}/${f}`).toBe(true);
    for (const f of ['content.ts', 'defaults.ts', 'ai-examples.ts']) expect(existsSync(join(theme, f)), f).toBe(true);
    const packSource = readFileSync(join(theme, 'pack.ts'), 'utf8');
    expect(packSource).toContain('...STUDIO_NORTH_CONTENT,');
    expect(packSource).toContain('examples: STUDIO_NORTH_EXAMPLES,');
    expect(pack).toMatchObject({ pageLayouts: [], patterns: [], siteKits: [], styleVariations: [], collectionLayouts: [], media: [], defaults: {} });
    expect(pack.switchFamily).toBeUndefined();
    expect(pack.aiProfile).toEqual({ examples: [], guidance: [] });
    // Each list is the one its folder exports, so content added there reaches the pack.
    const { STUDIO_NORTH_CONTENT: content } = (await import(pathToFileURL(join(theme, 'content.ts')).href)) as { STUDIO_NORTH_CONTENT: Record<string, unknown> };
    const KEYS: Record<string, string> = { layouts: 'pageLayouts', patterns: 'patterns', kits: 'siteKits', variations: 'styleVariations', collections: 'collectionLayouts', media: 'media' };
    expect(Object.keys(KEYS).sort()).toEqual(Object.keys(CONTENT_FOLDERS).sort());
    for (const [folder, { list }] of Object.entries(CONTENT_FOLDERS)) {
      const mod = (await import(pathToFileURL(join(theme, folder, 'index.ts')).href)) as Record<string, unknown>;
      expect(content[KEYS[folder]], folder).toBe(mod[`STUDIO_NORTH_${list}`]);
    }
    // The defaults helper restates a list's own items from this theme's manifests, changed, with new IDs to come.
    const { defaultItems } = (await import(pathToFileURL(join(theme, 'defaults.ts')).href)) as { defaultItems: (c: string, p: string, f: (item: Record<string, unknown>, i: number) => Record<string, unknown>) => Array<Record<string, unknown>> };
    const own = def('faq.list').properties.items.default as unknown as Array<{ question: string }>;
    const restated = defaultItems('faq.list', 'items', (item, i) => ({ answer: `Answer ${i + 1} to ${item.question}` }));
    expect(restated.map((i) => i.question)).toEqual(own.map((i) => i.question));
    expect(restated.map((i) => i.answer)).toEqual(own.map((i, n) => `Answer ${n + 1} to ${i.question}`));
    expect(restated.some((i) => 'id' in i)).toBe(false);
  });

  it('starts with nothing moving for a visitor who asks for less motion but what names what it moves', () => {
    // Given a duration alone, every property of every element moves, and type can be drawn at a size it is leaving.
    const reduced = pack.baseCss.split('@media (prefers-reduced-motion: reduce)')[1]!;
    expect(reduced).toMatch(/\*, ::before, ::after \{ transition-property: none; \}[^\n]*transition-duration: 0\.01ms !important/);
  });

  it('meets the theme contract, starts no button that goes nowhere, and passes the checks every theme’s components are held to', () => {
    expect(themeContractProblems(pack)).toEqual([]);
    expect(pack.components.flatMap((c) => strandedIn(Object.fromEntries(Object.entries(c.properties).map(([k, p]) => [k, (p as { default?: unknown }).default])), c.componentId!))).toEqual([]);
    // Its forms keep the form contract the editor reads from their source, and its sample defaults Studio's rules.
    expect(pack.components.filter((c) => ['contact.form', 'block.signup'].includes(c.componentId!))).toHaveLength(2);
    expect(componentProblems(pack)).toEqual([]);
  });

  it('builds into a release Studio loads, and makes a site with every component placed', async () => {
    const out = mkdtempSync(join(repo, '.tmp', 'scaffold-release-'));
    dirs.push(out);
    const { pack: built, files: release } = buildPack(pack, repo);
    writeRelease(join(out, built.id), built, release);
    // Loaded as a bundled pack: Studio's loader refuses code components in a pack a person installs.
    const loaded: ThemePack = (await loadPackDir(join(out, built.id), { dir: out, source: 'bundled' })).pack;
    expect(loaded.components.map((c) => c.componentId)).toEqual(ORDER);
    const previous = listThemes();
    try {
      registerPacks([...previous.filter((t) => t.id !== loaded.id), loaded]);
      // With no content yet it passes every check a theme's content is held to, with nothing to fail.
      expect(contentProblems(loaded)).toEqual([]);
      const s = createStarterState('blank', 'Harbor Studio', false, 'studio-north');
      expect(s.site.themeId).toBe('studio-north');
      const page = s.pages[s.site.homePageId];
      const placed = ORDER.map((id) => makeInstance(s.components[installComponent(s, id)]));
      const tree: NodeTree = { rootIds: placed.map((n) => n.id), nodes: Object.fromEntries(placed.map((n) => [n.id, n])) };
      Object.assign(page, tree);
      expect(placed.map((n: InstanceNode) => n.definitionId)).toEqual(ORDER.map((id) => `studio-north.${id}`));
      expect(unlinkedButtons(s, tree).map((b) => b.label)).toEqual([]);
      // Every runtime file a template imports is one Studio writes into the site.
      const generated = [...generateProject(s).keys()];
      const runtime = generated.find((f) => f.endsWith('/runtime/util.js'))!.replace(/util\.js$/, '');
      const imported = [...new Set(pack.components.flatMap((c) => [...c.source!.matchAll(/from '\.\.\/runtime\/([^']+)'/g)].map((m) => m[1])))];
      expect(imported.filter((f) => !generated.includes(runtime + f))).toEqual([]);
    } finally {
      registerPacks(previous);
    }
  });

  describe.each(ORDER)('%s', (componentId) => {
    it("keeps Foundation's contract, its options starting where Foundation's do", () => {
      const mine = manifest(componentId);
      const foundation = foundationManifest(componentId);
      expect(contractShape(mine)).toEqual(contractShape(foundation));
      // Foundation's review is of its own code, and a template's is for whoever redesigns it to write.
      expect(mine).not.toHaveProperty('rebuildReview');
      expect(Object.entries(foundation.properties).flatMap(([k, p]) => startsApart(mine.properties[k] as Record<string, unknown>, p as Record<string, unknown>, k))).toEqual([]);
    });

    it("renders plainly, with none of Foundation's layout or copy, and compiles cleanly", () => {
      const c = def(componentId);
      const source = c.source!;
      // One ground per tone from the core tokens at no specificity, the exact rules for a native comparison,
      // and, for each split the contract declares, the variable's default and a plain row on tablet and above.
      const css = [...source.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1].replace(/\/\*[\s\S]*?\*\//g, '')).join('');
      const { rules, split, screen } = splitIn(css);
      const block = /`([a-z-]+)--tone-\$\{variant_tone\}`/.exec(source)?.[1];
      const ground = (o: string) => `:where(.${block}--tone-${o}) { background-color: var(--so-color-${GROUNDS[o][0]}); color: var(--so-color-${GROUNDS[o][1]}); }`;
      // A block with nothing to load (a map, a video, an embed) marks its root empty, and shows nothing outside Edit.
      const empty = source.includes(`\`${block}--empty\``) ? [`:global(:where(html:not([data-so-editing]))) .${block}--empty { display: none !important; }`] : [];
      // Each variable by the custom property it reads through (its `css`, which the pinned Studio's types may not name).
      const variables = Object.entries(c.parts).flatMap(([id, p]) =>
        Object.entries(p.variables ?? {}).map(([, d]) => [id, (d as unknown as { css: string }).css, d] as const)
      );
      const defaults = variables.map(([, v]) => rules.find((r) => r.includes(`{ ${v}: `)));
      variables.forEach(([id, v, d], i) => {
        // On the element its part names, so both sides of the split inherit it.
        const own = new RegExp(`class=\\{\\['([a-z-]+__[a-z-]+)', so_o\\?\\.${id}\\]`).exec(source)?.[1];
        expect(defaults[i], `${v}'s default`).toEqual(`:where(.${own}) { ${v}: ${d.default}; }`);
      });
      // From tablet up, nothing but the row, as its split sizes it: the grid's tracks, each side across its share
      // (`tracks`), or a flex box, each side its share of what the gap leaves (`space`); and a side reordered. The share
      // is of what its handle divides by (`of`): twelve, or ten where Foundation's own proportion is tenths.
      const handles = new Map((c.handles ?? []).map((h) => [h.variable, h as { sizing?: string; of: number }]));
      const sizing = new Set([...handles.values()].map((h) => h.sizing));
      const row = (id: string, v: string) => {
        const { of } = handles.get(id) ?? { of: 12 };
        const space = [`flex: var(${v}) 1 0;`, `flex: calc(${of} - var(${v})) 1 0;`, `flex: 0 0 calc(100% * var(${v}) / ${of});`, 'flex: 1 1 0;'];
        // A share no handle divides (a picture beside its text in every card of a list, which Studio draws no
        // divider in): the site owner sets it in the Inspector alone, so it names no `of` to check, and the plain row may
        // read it as tenths as well. Its ID, custom property, range and default are Foundation's (`contractShape`), and
        // it is set and read like any other (above and below).
        const unbound = handles.has(id) ? [] : [`flex: 0 0 calc(100% * var(${v}) / 10);`];
        return sizing.has('tracks')
          ? ['display: grid;', 'grid-template-columns: repeat(12, minmax(0, 1fr));', `grid-column: span var(${v});`, `grid-column: span calc(12 - var(${v}));`, ...(handles.has(id) ? [] : ['display: flex;', ...space, ...unbound])]
          : ['display: flex;', ...space, ...unbound];
      };
      const ids = new Map(Object.values(c.parts).flatMap((p) => Object.entries(p.variables ?? {}).map(([id, d]) => [(d as unknown as { css: string }).css, id] as const)));
      const allowed = new Set(['min-width: 0;', 'order: 1;', ...variables.flatMap(([, v]) => row(ids.get(v)!, v))]);
      // And the row is laid out as its sizing says.
      if (variables.length) expect(split.some((r) => r.includes(sizing.has('tracks') ? 'display: grid;' : 'display: flex;')), 'the row').toBe(true);
      for (const rule of split) for (const decl of rule.slice(rule.indexOf('{') + 1, -1).split(/(?<=;)/).map((d) => d.trim()).filter(Boolean)) expect(allowed.has(decl), `${rule}: ${decl}`).toBe(true);
      // A native comparison needs just the two pictures in the same cell, clipped at the range value.
      // Keep the slider out of print and the document in reading order without scripts.
      const compare = componentId === 'media.compare';
      const hidden = compare ? [':where(.compare__range) { display: none; }'] : [];
      expect(rules.filter((r) => !defaults.includes(r)), 'exact grounds and visibility rules').toEqual([...Object.keys(c.variantAxes?.tone?.options ?? {}).map(ground), ...empty, ...hidden]);
      const scripted = ':global(:where(.so-js))';
      expect([...css.matchAll(/@media screen/g)]).toHaveLength(compare ? 1 : 0);
      expect(screen).toEqual(compare ? [
        `${scripted} :where(.compare__pair[data-reveal]) { display: grid; }`,
        `${scripted} :where(.compare__pair[data-reveal] .compare__item) { display: contents; }`,
        `${scripted} :where(.compare__pair[data-reveal] .compare__frame) { grid-area: 1 / 1; }`,
        `${scripted} :where(.compare__pair[data-reveal] .compare__frame--first) { z-index: 1; clip-path: inset(0 calc(100% - var(--compare-position)) 0 0); }`,
        `${scripted} :where(.compare__pair[data-reveal] .compare__frame--first:dir(rtl)) { clip-path: inset(0 0 0 calc(100% - var(--compare-position))); }`,
        `${scripted} :where(.compare__range) { display: block; }`
      ] : []);
      for (const rule of split) expect(unspecific(rule.slice(0, rule.indexOf('{'))), `${rule}: at no specificity`).toBe(true);
      for (const [, v] of variables) expect(split.some((r) => r.includes(`var(${v})`)), `${v} is read`).toBe(true);
      expect(split.length > 0, 'a row only where the contract declares a split').toBe(variables.length > 0);
      expect(foundationCopyIn(source)).toEqual([]);
      expect(foundationCopyIn(JSON.stringify(manifest(componentId)))).toEqual([]);
      expect(componentPortabilityProblems(c, classesIn(pack.baseCss))).toEqual([]);
      for (const generate of ['server', 'client'] as const) expect(compile(source, { filename: `${pascalCase(componentId)}.svelte`, generate, runes: true }).warnings.map((w) => `${w.code}: ${w.message}`)).toEqual([]);
      // Every option reaches the markup.
      for (const axis of Object.values(c.variantAxes ?? {})) expect(source, axis.prop).toContain(axis.prop);
    });

    it("shows every part and slot, and agrees with its manifest as Studio checks the assistant's code", async () => {
      const c = def(componentId);
      expect(await packManifestProblems([c])).toEqual([]);
      const names = (await codeContractNames(c.source!))!;
      expect(Object.keys(c.parts).filter((p) => !names.parts.includes(p)), 'parts with no element').toEqual([]);
      expect(names.shown.sort(), 'slots shown').toEqual(Object.keys(c.slots ?? {}).map((s) => `slot_${s}`).sort());
    });

    it('has neutral review fixtures, naming only what it has', () => {
      const c = def(componentId);
      const fixtures = JSON.parse(readFileSync(join(theme, 'components', componentId, 'fixtures.json'), 'utf8')) as Record<string, { props?: Record<string, unknown>; variants?: Record<string, string>; slots?: Record<string, unknown> }>;
      expect(Object.keys(fixtures).length).toBeGreaterThan(0);
      const text = JSON.stringify(fixtures);
      expect(foundationCopyIn(text)).toEqual([]);
      // The theme has no sample pictures of its own yet.
      expect(text).not.toMatch(/@media:/);
      for (const [name, f] of Object.entries(fixtures)) {
        for (const prop of Object.keys(f.props ?? {})) expect(c.properties, `${name}: ${prop}`).toHaveProperty([prop]);
        for (const [axis, option] of Object.entries(f.variants ?? {})) expect(c.variantAxes?.[axis]?.options[option], `${name}: ${axis}=${option}`).toBeDefined();
        for (const slot of Object.keys(f.slots ?? {})) expect(c.slots, `${name}: slot ${slot}`).toHaveProperty([slot]);
        // What a slot holds: another of the theme's components, with properties it declares.
        for (const placed of placements(f.slots)) {
          expect(ORDER, `${name}: places ${placed.component}`).toContain(placed.component);
          for (const prop of Object.keys(placed.props ?? {})) expect(def(placed.component).properties, `${name}: ${placed.component}.${prop}`).toHaveProperty([prop]);
        }
        expect(strandedIn(f.props ?? {}, name)).toEqual([]);
      }
    });
  });

  it('takes a component of its own that compiles and keeps to the contract', () => {
    newComponent(root, 'studio-north', 'hero.quiet-split');
    const dir = join(theme, 'components', 'hero.quiet-split');
    expect(existsSync(join(dir, 'HeroQuietSplit.svelte'))).toBe(true);
    expect(JSON.parse(readFileSync(join(dir, 'fixtures.json'), 'utf8'))).toEqual({});
    expect(JSON.parse(readFileSync(join(theme, 'components', 'order.json'), 'utf8'))).toEqual([...ORDER, 'hero.quiet-split']);
    const source = readFileSync(join(dir, 'HeroQuietSplit.svelte'), 'utf8');
    for (const generate of ['server', 'client'] as const) expect(compile(source, { filename: 'HeroQuietSplit.svelte', generate, runes: true }).warnings.map((w) => w.code)).toEqual([]);
    expect(componentPortabilityProblems({ componentId: 'hero.quiet-split', source, properties: JSON.parse(readFileSync(join(dir, 'component.json'), 'utf8')).properties }, classesIn(pack.baseCss))).toEqual([]);
    // A component Foundation has is already there.
    expect(() => newComponent(root, 'studio-north', 'faq.list')).toThrow(/already exists/);
  });
});

describe('new-theme and new-component', () => {
  it('adds each theme on its own line, whatever comments the list holds, and names its constants apart from its files', async () => {
    const root = stage();
    const index = join(root, 'themes', 'index.ts');
    const list = 'IN_PROGRESS_THEMES: AuthoredPack[] = [\n';
    writeFileSync(index, readFileSync(index, 'utf8').replace(`${list}];`, `${list}  // the first theme in progress comes here\n];`));
    newTheme(root, 'fonts', 'Fonts');
    newTheme(root, 'quiet', 'Quiet');
    expect(readFileSync(index, 'utf8')).toContain(`${list}  // the first theme in progress comes here\n  FONTS_PACK,\n  QUIET_PACK,\n];`);
    const { THEMES, PUBLISHED_THEMES } = (await import(pathToFileURL(index).href)) as Record<'THEMES' | 'PUBLISHED_THEMES', AuthoredPack[]>;
    expect(THEMES.map((t) => t.id)).toEqual(['fonts', 'quiet']);
    expect(PUBLISHED_THEMES).toEqual([]);
  });

  it("starts a theme in a folder that holds only its brief, keeping the brief, and refuses one that holds more", () => {
    const root = stage();
    mkdirSync(join(root, 'themes', 'quiet'));
    writeFileSync(join(root, 'themes', 'quiet', 'BRIEF.md'), '# Quiet\n');
    writeFileSync(join(root, 'themes', 'quiet', '.DS_Store'), '');
    expect(newTheme(root, 'quiet', 'Quiet')).toContain('themes/quiet/pack.ts');
    expect(existsSync(join(root, 'themes', 'quiet', 'pack.ts'))).toBe(true);
    expect(readFileSync(join(root, 'themes', 'quiet', 'BRIEF.md'), 'utf8')).toBe('# Quiet\n');
    // Anything else there is a theme already, left as it was; so is a link to a folder elsewhere.
    mkdirSync(join(root, 'themes', 'loud'));
    writeFileSync(join(root, 'themes', 'loud', 'BRIEF.md'), '# Loud\n');
    writeFileSync(join(root, 'themes', 'loud', 'tokens.ts'), '// mine\n');
    expect(() => newTheme(root, 'loud', 'Loud')).toThrow(/already exists/);
    expect(readFileSync(join(root, 'themes', 'loud', 'tokens.ts'), 'utf8')).toBe('// mine\n');
    expect(readFileSync(join(root, 'themes', 'loud', 'BRIEF.md'), 'utf8')).toBe('# Loud\n');
    expect(existsSync(join(root, 'themes', 'loud', 'pack.ts'))).toBe(false);
    mkdirSync(join(root, 'elsewhere'));
    writeFileSync(join(root, 'elsewhere', 'BRIEF.md'), '# Linked\n');
    symlinkSync(join(root, 'elsewhere'), join(root, 'themes', 'linked'));
    expect(() => newTheme(root, 'linked', 'Linked')).toThrow(/already exists/);
    expect(existsSync(join(root, 'elsewhere', 'pack.ts'))).toBe(false);
  });

  it('refuses a taken theme ID, a bad ID, a component that exists, and a Foundation component with no plain template', () => {
    const root = stage();
    expect(() => newTheme(root, 'foundation', 'Again')).toThrow(/already exists/);
    expect(() => newTheme(root, 'Bad_Id', 'Bad')).toThrow(/not a theme ID/);
    expect(() => newTheme(root, 'bundled', 'Bundled')).toThrow(/clash with themes\/bundled.ts/);
    newTheme(root, 'quiet', 'Quiet');
    newComponent(root, 'quiet', 'faq.grid');
    expect(() => newComponent(root, 'quiet', 'faq.grid')).toThrow(/already exists/);
    expect(() => newComponent(root, 'quiet', 'FAQ')).toThrow(/not a component ID/);
    expect(() => newComponent(root, 'nowhere', 'faq.list')).toThrow(/no components\/order.json/);
    // Foundation gains a component the scaffold has no template for, or a template lacks a file: nothing is written.
    const registry = readFileSync(join(root, 'themes', 'index.ts'), 'utf8');
    const order = join(root, 'themes', 'foundation', 'components', 'order.json');
    writeFileSync(order, JSON.stringify([...ORDER, 'hero.brand-new']));
    expect(() => newTheme(root, 'later', 'Later')).toThrow(new RegExp(`${TEMPLATES_DIR.replace('/', '\\/')} has no complete plain template .* for hero.brand-new,`));
    writeFileSync(order, JSON.stringify(ORDER));
    rmSync(join(root, 'scaffold'));
    cpSync(join(repo, 'scaffold'), join(root, 'scaffold'), { recursive: true });
    rmSync(join(root, TEMPLATES_DIR, 'hero.split', 'HeroSplit.svelte'));
    expect(() => newTheme(root, 'later', 'Later')).toThrow(/no complete plain template .* for hero\.split,/);
    expect(existsSync(join(root, 'themes', 'later'))).toBe(false);
    expect(readFileSync(join(root, 'themes', 'index.ts'), 'utf8')).toBe(registry);
  });

  it('names a component file in PascalCase', () => {
    expect(pascalCase('features.grid')).toBe('FeaturesGrid');
    expect(pascalCase('shop.product-grid')).toBe('ShopProductGrid');
  });
});
