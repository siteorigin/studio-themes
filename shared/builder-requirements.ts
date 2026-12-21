/**
 * What SiteOrigin Studio requires of a theme it offers, checked here so a theme finds out before it reaches Studio,
 * the most expensive place to find out:
 *
 * - the release checks Studio's `npm run build:packs` runs on every release it commits (releaseProblems);
 * - the components and page layouts Studio asks a site's theme for by name (siteThemeProblems): without them a new
 *   site, Insert, Add page or a WordPress import does less, or fails;
 * - what keeps the releases committed to Studio for its development and tests (`themes/bundled.ts`) and the pinned
 *   Studio's list of them in step (bundledListProblems), and what those themes may import, since Studio imports
 *   `themes/bundled.ts` with its own aliases (bundledImportProblems).
 *
 * The tests hold every theme that reaches Studio (`READY_THEMES`, themes/index.ts) to the release and site-theme
 * checks, and `BUNDLED_THEMES` to the list and import checks. Build-time only: nothing here reaches a release. Paths in messages under `src/` and `scripts/` are Studio's.
 */
import { existsSync, readdirSync, realpathSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { join, relative, sep } from 'node:path';
import ts from 'typescript';
import type { AuthoredPack, PackFontSource } from '@catalogue/pack';
import { moduleSpecifiers, resolveRelative } from './imports';
import type { ComponentCategory, ComponentDefinition, Condition, NodeTree, PropSchema } from '@shared/types';
import { conditionHolds, conditionRef } from '@shared/types';
import { isEmptyPropValue } from '@shared/required';
import { TEXT_LIMITS } from '@shared/text-limits';
import { restrictsKinds } from '@engine/slots';
import { slotIdent } from '@shared/component-names';
import { codeContractNames, packManifestProblems } from '@builder/main/codecheck';
import { buildFont, buildPack, packKitProblems, packTokenProblems } from '@builder/main/packs/build';
import { rebuildReviewStops } from '@builder-scripts/packs/rebuild-reviews';

type Kind = PropSchema['type'];
/** A list Studio writes items into, with the fields it writes in each item (any other starts as its default). */
interface ListShape {
  list: Record<string, Kind>;
}
/** The kind of value Studio writes into a property: one kind, either of several, or a list. */
type Shape = Kind | readonly Kind[] | ListShape;

export interface ComponentRequirement {
  /** What Studio does with the component, and where. */
  use: string;
  /** The category it must be filed under, when Studio looks for it there too. */
  category?: ComponentCategory;
  /** The properties Studio writes, and the kind of value it writes into each. */
  props?: Record<string, Shape>;
  /** The properties Studio writes only when the component has them, and empty: when there, of this kind, and not required. */
  optional?: Record<string, Shape>;
  /** The text Studio empties when the component has it as a string (sample copy it clears, a line it rewrites): such a property is not required. */
  cleared?: string[];
  /** The slots Studio fills: each takes any component, as many as it is given, and shows them. */
  slots?: string[];
  /** Anything else Studio needs of it. */
  more?: (def: ComponentDefinition) => string[];
}

const MENU: Shape = { list: { label: 'string', link: 'link' } };

/** The components Studio asks a site's theme for by ID, and what it relies on in each. */
export const BUILDER_COMPONENTS: Record<string, ComponentRequirement> = {
  'layout.section': {
    use: 'Insert and the assistant wrap what they place at the top of a page in it, inside its content slot (src/renderer/src/lib/insert-at.ts, src/engine/apply.ts, src/agent/macros.ts).',
    slots: ['content']
  },
  'shell.header': {
    use: "A new blank or showcase site gets its header from it, with the site's name and a menu (src/catalogue/starters.ts).",
    category: 'shell',
    props: { siteName: 'string', links: MENU }
  },
  'shell.footer': {
    use: "A new blank or showcase site gets its footer from it, with the site's name, a menu and a copyright line, its tagline and contact links empty, and a new name and copyright line empty the line before writing it (src/catalogue/starters.ts, src/agent/brand.ts).",
    category: 'shell',
    props: { siteName: 'string', links: MENU, copyright: 'string' },
    optional: { tagline: ['string', 'richtext'], contact: MENU },
    cleared: ['copyright']
  },
  'content.text': {
    use: "A WordPress import puts each page's text in it, clearing its sample eyebrow and heading, and skips pages when there is none (src/main/posts-import/plan.ts).",
    props: { body: 'richtext' },
    cleared: ['eyebrow', 'heading']
  },
  'intro.page': {
    use: "A WordPress import writes a page's title in it, clearing its sample eyebrow and lead, and the canvas knows a page that has only its title by it (src/main/posts-import/plan.ts, src/renderer/src/lib/page-start.ts).",
    props: { heading: 'string' },
    cleared: ['eyebrow', 'lead'],
    more: (def) => {
      const heading = def.properties.heading;
      const most = heading?.type === 'string' ? heading.maxLength : undefined;
      return most !== undefined && most < TEXT_LIMITS.pageTitle ? [`its heading property takes at most ${most} characters, and a page's title up to ${TEXT_LIMITS.pageTitle}`] : [];
    }
  },
  'media.gallery': {
    use: "A WordPress import puts a page's pictures in it, clearing its sample eyebrow, heading and lead, and Insert picks several pictures at once for it (src/main/posts-import/plan.ts, src/shared/image-lists.ts).",
    props: { images: { list: { image: 'image' } } },
    cleared: ['eyebrow', 'heading', 'lead'],
    more: (def) => {
      const images = def.properties.images;
      if (images?.type !== 'list') return [];
      if (images.feed) return ['its images property fills itself, so it takes no pictures of its own'];
      return images.max === 0 ? ['its images property takes no pictures'] : [];
    }
  }
};

/**
 * The page layouts every site theme offers by these IDs. Add page starts with `intro`, and a WordPress import makes its
 * new pages from it (src/renderer/src/panels/PagesPanel.tsx, src/main/posts-import/plan.ts); the others are the pages
 * most sites have, which Add page and the assistant offer as starting points (src/agent/orchestrator-prompts.ts).
 */
export const BUILDER_PAGE_LAYOUTS = ['intro', 'services', 'about', 'contact', 'pricing', 'faq'] as const;

const BUILDER_PAGE_LAYOUTS_USE = `Every site theme offers ${BUILDER_PAGE_LAYOUTS.join(', ')}: Add page starts with intro, a WordPress import makes its pages from it, and Add page and the assistant offer the rest as starting points.`;

const article = (word: string) => (/^[aeiou]/.test(word) ? `an ${word}` : `a ${word}`);

const kinds = (shape: Kind | readonly Kind[]) => (typeof shape === 'string' ? [shape] : shape).map(article).join(' or ');

/**
 * What is wrong with a property for Studio to write `shape` into it, or null. `empty`: Studio may leave it
 * empty, so it may not be required.
 */
function shapeProblem(schema: PropSchema | undefined, shape: Shape, empty: boolean): string | null {
  if (!schema) return 'is missing';
  const wanted: readonly Kind[] = typeof shape === 'string' ? [shape] : 'list' in shape ? ['list'] : (shape as readonly Kind[]);
  if (!wanted.includes(schema.type)) return `is ${article(schema.type)}, not ${kinds(wanted)}`;
  if (empty && schema.required) return 'is required, and Studio may leave it empty';
  if (empty && schema.type === 'list' && (schema.min ?? 0) > 0) return `needs at least ${schema.min} items, and Studio may leave it empty`;
  if (typeof shape === 'string' || !('list' in shape) || schema.type !== 'list') return null;
  const fields = Object.entries(shape.list).flatMap(([id, kind]) => {
    const field = Object.hasOwn(schema.fields, id) ? schema.fields[id] : undefined;
    if (!field) return [`no ${id} field`];
    return field.type === kind ? [] : [`${article(field.type)} ${id} field, not ${article(kind)}`];
  });
  // A field Studio doesn't write starts as its default, which a required field can't leave empty.
  for (const [id, field] of Object.entries(schema.fields))
    if (!Object.hasOwn(shape.list, id) && field.required && isEmptyPropValue(field, (field as { default?: unknown }).default)) fields.push(`a required ${id} field that starts empty, which Studio does not fill`);
  return fields.length ? `is a list whose items have ${fields.join(' and ')}` : null;
}

/** Whether a value is there, as the generated site's `has` judges it (src/generator/runtime-files.ts). */
function has(value: unknown): boolean {
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  if (value && typeof value === 'object') {
    if ('href' in value) return !!value.href;
    if ('src' in value) return !!value.src;
    return true;
  }
  return !!value;
}

/**
 * Whether a condition holds for a new placement of a component, which has its defaults: judged on the plain value (text,
 * number, yes/no, choice) it reads. undefined for anything else, which Studio resolves before testing it.
 */
function holdsByDefault(def: ComponentDefinition, c: Condition): boolean | undefined {
  const ref = conditionRef(c) as unknown as { $prop?: string; field?: string } | undefined;
  const own = typeof ref?.$prop === 'string' && Object.hasOwn(def.properties, ref.$prop) ? def.properties[ref.$prop] : undefined;
  // A field of an object property is judged as the field, with the object's default for it or its own (src/engine/values.ts).
  const object = own?.type === 'object' && ref?.field !== undefined ? own : undefined;
  const prop = object ? object.fields[ref!.field!] : ref?.field === undefined ? own : undefined;
  if (!prop || !['boolean', 'string', 'number', 'enum'].includes(prop.type)) return undefined;
  const defaults = (object?.default ?? {}) as Record<string, unknown>;
  const value = object && Object.hasOwn(defaults, ref!.field!) ? defaults[ref!.field!] : (prop as { default?: unknown }).default;
  return conditionHolds(c, value, has);
}

/**
 * The nodes of a managed component's design that a new placement shows, through children and slots, from its roots: not
 * those under a repeat (which may show nothing), nor those a condition hides while the component has its defaults.
 */
function reached(def: ComponentDefinition, tree: NodeTree): Set<string> {
  const seen = new Set<string>();
  const stack = [...tree.rootIds];
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id) || !Object.hasOwn(tree.nodes, id)) continue;
    const n = tree.nodes[id] as unknown as { kind: string; when?: Condition; unless?: Condition; children?: string[]; slots?: Record<string, string[]> };
    if (n.kind === 'repeat') continue;
    if (n.when !== undefined && holdsByDefault(def, n.when) !== true) continue;
    if (n.unless !== undefined && holdsByDefault(def, n.unless) !== false) continue;
    seen.add(id);
    stack.push(...(n.children ?? []), ...Object.values(n.slots ?? {}).flat());
  }
  return seen;
}

/** What is wrong with a slot for Studio to place anything in it, or null. */
async function slotProblem(def: ComponentDefinition, slot: string): Promise<string | null> {
  const decl = def.slots && Object.hasOwn(def.slots, slot) ? def.slots[slot] : undefined;
  if (!decl) return 'is missing';
  if (restrictsKinds(decl)) return 'takes only some components';
  if (decl.max !== undefined) return `takes at most ${decl.max}`;
  if (def.kind === 'managed') {
    const tree = def.tree;
    return tree && [...reached(def, tree)].some((id) => { const n = tree.nodes[id]; return n.kind === 'slot' && n.slot === slot; }) ? null : 'is never shown';
  }
  const names = typeof def.source === 'string' ? await codeContractNames(def.source) : null;
  if (!names) return 'cannot be read: the code does not parse';
  return names.shown.includes(slotIdent(slot)) ? null : `is never shown: the code does not render ${slotIdent(slot)}`;
}

/**
 * Each component and page layout Studio asks a site's theme for that this theme lacks, or has in a shape
 * Studio cannot use, as a message naming it and saying what Studio does with it.
 */
export async function siteThemeProblems(theme: Pick<AuthoredPack, 'components' | 'pageLayouts'>): Promise<string[]> {
  const out: string[] = [];
  for (const [id, want] of Object.entries(BUILDER_COMPONENTS)) {
    const def = theme.components.find((c) => c.componentId === id);
    if (!def) {
      out.push(`${id} is missing. ${want.use}`);
      continue;
    }
    if (want.category && def.category !== want.category) out.push(`${id} is filed under "${def.category}", not "${want.category}". ${want.use}`);
    const props = [...Object.entries(want.props ?? {}).map(([p, s]) => [p, s, false] as const), ...Object.entries(want.optional ?? {}).map(([p, s]) => [p, s, true] as const)];
    for (const [prop, shape, optional] of props) {
      const schema = Object.hasOwn(def.properties, prop) ? def.properties[prop] : undefined;
      if (optional && !schema) continue;
      const problem = shapeProblem(schema, shape, optional);
      if (problem) out.push(`${id}: its ${prop} property ${problem}. ${want.use}`);
    }
    for (const prop of want.cleared ?? []) {
      const schema = Object.hasOwn(def.properties, prop) ? def.properties[prop] : undefined;
      if (schema?.type === 'string' && schema.required) out.push(`${id}: its ${prop} property is required, and Studio may leave it empty. ${want.use}`);
    }
    for (const slot of want.slots ?? []) {
      const problem = await slotProblem(def, slot);
      if (problem) out.push(`${id}: its ${slot} slot ${problem}. ${want.use}`);
    }
    for (const problem of want.more?.(def) ?? []) out.push(`${id}: ${problem}. ${want.use}`);
  }
  const layouts = new Map((theme.pageLayouts ?? []).map((l) => [l.id, l]));
  for (const id of BUILDER_PAGE_LAYOUTS) if (!layouts.has(id)) out.push(`The ${id} page layout is missing. ${BUILDER_PAGE_LAYOUTS_USE}`);
  const intro = layouts.get('intro');
  const top = intro?.tree.rootIds.length === 1 ? intro.tree.nodes[intro.tree.rootIds[0]] : undefined;
  if (intro && !(top?.kind === 'instance' && top.componentId === 'intro.page'))
    out.push("The intro page layout is not an intro.page alone: Add page starts a page with it, and a WordPress import makes a page from it that shows the page's title.");
  return out;
}

/**
 * The problems Studio's `npm run build:packs` refuses a release for (scripts/build-packs.ts, `stage`), short of its
 * thumbnails: a site kit that names no site type, code that disagrees with its manifest, `--so-*` variables the
 * theme does not define read without a fallback, and a section that changed since its `rebuildReview` or declares one
 * that can't apply (Make it my own). The release is built as build:packs builds it, with its fonts from `root`.
 */
export async function releaseProblems(authored: AuthoredPack, root: string): Promise<string[]> {
  const { pack } = buildPack(authored, root);
  return [...packKitProblems(pack), ...(await packManifestProblems(pack.components)), ...packTokenProblems(pack), ...rebuildReviewStops(pack)];
}

type Listed = Pick<AuthoredPack, 'id' | 'license' | 'devOnly'>;

/**
 * What keeps the releases committed to Studio (BUNDLED_THEMES) and the pinned Studio's list of them in step. A
 * theme may be listed here before Studio lists it (Studio's build:packs needs it in a pushed commit first),
 * but every theme Studio lists must be listed here with the same standing (a development fixture or not), and the
 * theme Studio starts new sites with (the first it lists that is not a fixture) must be the first listed here that
 * is not a fixture. Studio's two lists (its bundled IDs and its locked releases) must agree. Every theme committed
 * to Studio is MIT-0, no published or in-progress theme is a fixture, and no two themes share an ID: a theme both
 * committed to Studio and published (Foundation) is one theme, the same in both lists.
 */
export function bundledListProblems(
  bundled: readonly Listed[],
  { published = [], inProgress = [] }: { published?: readonly Listed[]; inProgress?: readonly Listed[] },
  builder: { ids: readonly string[]; locked: readonly { id: string; devOnly: boolean }[] }
): string[] {
  const out: string[] = [];
  const owner = new Map<string, { theme: Listed; list: 'bundled' | 'published' | 'inProgress' }>();
  const twice = new Set<string>();
  for (const [list, themes] of [['bundled', bundled], ['published', published], ['inProgress', inProgress]] as const)
    for (const t of themes) {
      const before = owner.get(t.id);
      if (before && !(before.list === 'bundled' && list === 'published' && before.theme === t)) twice.add(t.id);
      owner.set(t.id, { theme: t, list });
    }
  for (const id of twice) out.push(`More than one theme has the ID "${id}".`);
  for (const t of bundled) if (t.license !== 'MIT-0') out.push(`${t.id} is committed to Studio under the licence "${t.license}": a release committed to Studio is MIT-0.`);
  for (const t of [...published, ...inProgress]) if (t.devOnly) out.push(`${t.id} is a development fixture, so it is in BUNDLED_THEMES alone, never published or in progress.`);
  for (const id of builder.ids) if (!builder.locked.some((r) => r.id === id)) out.push(`The pinned Studio lists ${id} among its bundled packs (src/catalogue/pack.ts) but locks no release of it (scripts/packs/locked-releases.ts).`);
  for (const r of builder.locked) if (!builder.ids.includes(r.id)) out.push(`The pinned Studio locks a release of ${r.id} (scripts/packs/locked-releases.ts) but does not list it among its bundled packs (src/catalogue/pack.ts).`);
  for (const id of builder.ids) if (!bundled.some((t) => t.id === id)) out.push(`The pinned Studio commits a release of ${id}, which is not in BUNDLED_THEMES.`);
  for (const r of builder.locked) {
    const t = bundled.find((b) => b.id === r.id);
    if (t && Boolean(t.devOnly) !== r.devOnly) out.push(`${r.id} ${t.devOnly ? 'is' : 'is not'} a development fixture here, and the pinned Studio locks it as ${r.devOnly ? 'one' : 'a theme that is not'}.`);
  }
  const fixture = new Set([...bundled.filter((t) => t.devOnly).map((t) => t.id), ...builder.locked.filter((r) => r.devOnly).map((r) => r.id)]);
  const builderDefault = builder.ids.find((id) => !fixture.has(id));
  const ownDefault = bundled.find((t) => !t.devOnly)?.id;
  if (builderDefault && ownDefault !== builderDefault) out.push(`The pinned Studio starts new sites with ${builderDefault}, so it must be the first theme in BUNDLED_THEMES that is not a development fixture (it is ${ownDefault ?? 'none'}).`);
  return out;
}

/** The alias prefixes (`@themes/`) a tsconfig.json's `paths` declares. */
export function tsconfigAliases(file: string): string[] {
  const { config, error } = ts.readConfigFile(file, ts.sys.readFile);
  if (error) throw new Error(`${file}: ${ts.flattenDiagnosticMessageText(error.messageText, '\n')}`);
  return Object.keys((config?.compilerOptions?.paths ?? {}) as Record<string, unknown>).map((p) => p.replace(/\*$/, ''));
}

/** Every link under a folder, without following links, and leaving out node_modules and what hidden folders hold. */
function linksUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name === 'node_modules') return [];
    const path = join(dir, e.name);
    if (e.isSymbolicLink()) return [path];
    return e.isDirectory() && !e.name.startsWith('.') ? linksUnder(path) : [];
  });
}

/**
 * The files Studio reads for a font, as its build finds them (src/main/packs/build.ts, `buildFont`): its
 * stylesheets and licence, under node_modules by module path, and the font files they name.
 */
function fontFiles(font: PackFontSource, root: string): string[] {
  const module = (spec: string) => join(root, 'node_modules', ...spec.split('/'));
  return [module(font.css), ...(font.italicCss ? [module(font.italicCss)] : []), module(font.noticeFile), ...buildFont(font, root).files.values()];
}

/**
 * What a bundled theme reaches that Studio's `npm run build:packs` cannot, or must not, take with it, through an
 * import from any file reachable from `themes/bundled.ts`, a link among a bundled theme's files or shared/ (which it
 * reads, as its components are), a sample picture's source, or a font's files: a theme not in `themes/bundled.ts`, or
 * themes/index.ts which lists them, or anything else outside the bundled themes' folders and shared/ (and, for a font,
 * the installed packages); a module through an alias only this repository has (`localAliases`, such as `@themes/`);
 * a module whose path is worked out as it runs, which this check cannot follow; or a file that is not there. Each message names the file, what it imports,
 * links to or reads, and what that reaches.
 */
export function bundledImportProblems(
  root: string,
  bundled: readonly { id: string; media?: readonly { id: string; src: string }[]; fonts?: readonly PackFontSource[] }[],
  localAliases: readonly string[]
): string[] {
  const top = realpathSync(root);
  const rel = (f: string) => relative(top, f).split(sep).join('/');
  const bundledIds = bundled.map((t) => t.id);
  const within = (r: string, dir: string) => r === dir || r.startsWith(`${dir}/`);
  const allowed = (f: string) => {
    const r = rel(f);
    return r === 'themes/bundled.ts' || within(r, 'shared') || bundledIds.some((id) => within(r, `themes/${id}`));
  };
  const where = (f: string) => {
    const r = rel(f);
    if (r === 'themes/index.ts') return 'themes/index.ts, which lists the themes that are not bundled';
    const theme = /^themes\/([^/]+)\//.exec(r)?.[1];
    if (theme) return `${r}, in ${theme}, which is not a bundled theme`;
    return `${r}, outside the bundled themes and shared/`;
  };
  const builtins = new Set(builtinModules);
  const out: string[] = [];
  const queue = [join(top, 'themes', 'bundled.ts')];
  const done = new Set<string>();
  while (queue.length) {
    const file = queue.shift()!;
    if (done.has(file)) continue;
    done.add(file);
    if (!/\.[cm]?[jt]sx?$/.test(file)) continue;
    for (const specifier of moduleSpecifiers(file)) {
      if (specifier === null) {
        if (!out.includes(`${rel(file)} imports a module whose path is worked out as it runs, which this check cannot follow.`))
          out.push(`${rel(file)} imports a module whose path is worked out as it runs, which this check cannot follow.`);
        continue;
      }
      if (specifier.startsWith('.')) {
        const target = resolveRelative(file, specifier);
        if (!target) out.push(`${rel(file)} imports ${specifier}, which is not there.`);
        else if (!allowed(target)) out.push(`${rel(file)} imports ${specifier}: ${where(target)}.`);
        else queue.push(target);
        continue;
      }
      if (specifier.startsWith('node:') || builtins.has(specifier)) continue;
      const alias = localAliases.find((a) => specifier.startsWith(a));
      if (alias) out.push(`${rel(file)} imports ${specifier} through ${alias}*, an alias Studio does not have.`);
    }
  }
  // A bundled theme reads files as well as importing them: its components' sources, its sample pictures, its fonts.
  const modules = existsSync(join(top, 'node_modules')) ? realpathSync(join(top, 'node_modules')) : undefined;
  for (const t of bundled) {
    for (const m of t.media ?? []) {
      const target = existsSync(m.src) ? realpathSync(m.src) : undefined;
      if (!target) out.push(`${t.id}'s sample picture ${m.id} is ${m.src}, which is not there.`);
      else if (!allowed(target)) out.push(`${t.id}'s sample picture ${m.id} is ${where(target)}.`);
    }
    for (const font of t.fonts ?? []) {
      let files: string[];
      try {
        files = fontFiles(font, top);
      } catch (e) {
        out.push(`${t.id}'s font ${font.name} cannot be read: ${(e as Error).message}`);
        continue;
      }
      for (const file of files) {
        const target = existsSync(file) ? realpathSync(file) : undefined;
        if (!target) out.push(`${t.id}'s font ${font.name} reads ${rel(file)}, which is not there.`);
        else if (!allowed(target) && !(modules && target.startsWith(modules + sep))) out.push(`${t.id}'s font ${font.name} reads ${where(target)}.`);
      }
    }
  }
  for (const dir of [...bundledIds.map((id) => join(top, 'themes', id)), join(top, 'shared')]) {
    if (!existsSync(dir)) continue;
    for (const link of linksUnder(dir)) {
      const target = existsSync(link) ? realpathSync(link) : undefined;
      if (!target) out.push(`${rel(link)} is a link to nothing.`);
      else if (!allowed(target)) out.push(`${rel(link)} is a link to ${where(target)}.`);
    }
  }
  return out;
}
