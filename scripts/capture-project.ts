/**
 * What scripts/capture.ts photographs, built without a browser: a project for one component's cases or a starter's
 * pages, its pages rendered to HTML through the pinned Studio's real generator, and where the photographs go. Kept
 * apart from the command so tests can check a capture's project and markup without launching Chromium.
 *
 * A component capture has two themes: the **source**, whose component, fixtures and sample pictures are placed, and
 * the **site** (host), whose tokens, base styles and fonts the page draws with, as when a site places another
 * installed theme's component. They are the same theme unless the caller names another site.
 *
 * The page bundling follows `bundlePages` in Studio's scripts/packs/previews.ts (its module resolution and module
 * types), and adds what a capture needs beyond a thumbnail: SvelteKit's `$app/*` modules, the site's layout around a page,
 * and stand-ins for runtime helpers the pinned Studio does not generate.
 */
import { existsSync, lstatSync, mkdtempSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, posix, resolve as resolvePath, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compile, compileModule } from 'svelte/compiler';
import { build, type Rolldown } from 'vite';
import type { GraphNode, ProjectState, ResponsiveStyles } from '@shared/types';
import { createStarterState, type StarterId } from '@catalogue/starters';
import { resolveRefs } from '@engine/theme-content';
import { provisionalSamples } from '@pipeline/site-kits';
import { installComponent, makeInstance } from '@engine/install';
import { STYLES_DIR, generateProject, pageFile, routeCssFile, routeId } from '@generator/index';
import { entryFile } from '@generator/routes';
import { entryRoute } from '@shared/collections';
import type { ThemePack } from '@catalogue/pack';
import { ADOPTED_COMPONENTS } from '../themes/index';
import { loadFixtures } from '../shared/fixtures';
import { sampleSiteName } from '../shared/sample-name';

/**
 * Content for a slot, or a section placed beside the one under review: a placement of another component, or an element
 * node as a page holds it (`{ "kind": "text", "tag": "h2", "text": "...", "styles": {...} }`), whose `children` are more
 * of the same. IDs are given here.
 */
export type PageEntry = { component: string; props?: Record<string, unknown>; variants?: Record<string, string>; overrides?: Record<string, ResponsiveStyles>; slots?: Record<string, PageEntry[]> } | ({ kind: string; children?: PageEntry[] } & Record<string, unknown>);
export interface Fixture {
  props?: Record<string, unknown>;
  variants?: Record<string, string>;
  /** The placement's own styles, by part ID, as an author sets them in the inspector (a background image on `root`). */
  overrides?: Record<string, ResponsiveStyles>;
  /** Content for the component's slots, by slot name. */
  slots?: Record<string, PageEntry[]>;
  /** Sections placed after the component on the same page, such as a neighbour on the same tone. */
  after?: PageEntry[];
  /** The page's language, such as `ar` or `ja`; right-to-left languages also set `dir="rtl"`. */
  lang?: string;
}
export interface Case {
  /** The photograph's file name, before `--<width>.png`: unique within the capture and safe as a file name. */
  name: string;
  pageId: string;
  /** The page's address, for a starter's pages. */
  route?: string;
  /** A collection entry's page, rendered in place of the page `pageId` names. */
  entry?: { collectionId: string; entryId: string };
  lang?: string;
}
export interface CaptureProject {
  state: ProjectState;
  cases: Case[];
}
const RTL = new Set(['ar', 'he', 'fa', 'ur', 'yi']);

/**
 * A project on `siteId`'s site holding one page per case of `source`'s component: its defaults, each variant option,
 * then each fixture. The component, every component a fixture places beside it, and the pictures fixtures name as
 * `@media:<id>` all come from `source`, as an installed theme's component does on another theme's site.
 *
 * `opts.state` adds the pages to a project already made (a showcase, whose pages, posts and products fill a list)
 * in place of a blank site on `siteId`, and `opts.only` keeps just the named cases, each of which must exist.
 */
export function componentProject(root: string, source: ThemePack, siteId: string, id: string, opts: { state?: ProjectState; only?: readonly string[] } = {}): CaptureProject {
  const state = opts.state ?? createStarterState('blank', 'Studio', false, siteId);
  // Pages already added to a given project keep their IDs: the new ones count on from them.
  const first = opts.state ? state.site.pageOrder.length : 0;
  // Fixtures show the source theme's sample pictures as `@media:<id>`, recorded as a site kit records them.
  provisionalSamples(state, source, (source.media ?? []).map((m) => m.id));
  const resolve = <T>(value: T | undefined): T => resolveRefs(state, source, (value ?? {}) as Record<string, unknown>, {}) as T;
  const install = (componentId: string) => state.components[installComponent(state, componentId, source.id)];
  const template = state.pages[state.site.homePageId];
  const def = install(id);
  const runs: Array<[string, Fixture]> = [['default', {}]];
  for (const [axis, a] of Object.entries(def.variantAxes ?? {}))
    for (const option of Object.keys(a.options)) if (option !== a.default) runs.push([`${axis}-${option}`, { variants: { [axis]: option } }]);
  runs.push(...Object.entries(loadFixtures<Fixture>(root, source.id, id, ADOPTED_COMPONENTS[source.id])));
  for (const name of opts.only ?? []) if (!runs.some(([n]) => n === name)) throw new Error(`${source.id} ${id} has no case "${name}".`);
  const cases: Case[] = [];
  for (const [name, f] of runs) {
    if (opts.only && !opts.only.includes(name)) continue;
    const k = first + cases.length;
    const pageId = `pg_capture${k}`;
    const nodes: Record<string, GraphNode> = {};
    let n = 0;
    // Each entry's node, with its children and slot content, into `nodes`; returns its ID.
    const add = (entry: PageEntry): string => {
      const id = `n_fx${k}x${n++}`;
      if ('component' in entry && typeof entry.component === 'string') {
        const placed = entry as { component: string; props?: Record<string, unknown>; variants?: Record<string, string>; overrides?: Record<string, ResponsiveStyles>; slots?: Record<string, PageEntry[]> };
        const child = makeInstance(install(placed.component), resolve(placed.props), placed.variants);
        nodes[id] = { ...child, id, ...(placed.overrides ? { overrides: resolve(placed.overrides) } : {}), ...(placed.slots ? { slots: Object.fromEntries(Object.entries(placed.slots).map(([k, v]) => [k, v.map(add)])) } : {}) };
      } else {
        const { children, ...rest } = resolve(entry as Record<string, unknown>) as { children?: PageEntry[] } & Record<string, unknown>;
        nodes[id] = { ...rest, id, ...(children ? { children: children.map(add) } : {}) } as unknown as GraphNode;
      }
      return id;
    };
    const node = makeInstance(def, resolve(f.props), f.variants);
    if (f.overrides) node.overrides = resolve(f.overrides);
    if (f.slots) node.slots = Object.fromEntries(Object.entries(f.slots).map(([k, v]) => [k, v.map(add)]));
    nodes[node.id] = node;
    const rootIds = [node.id, ...(f.after ?? []).map(add)];
    state.pages[pageId] = { ...structuredClone(template), id: pageId, title: def.name, route: `/capture-${k}/`, rootIds, nodes };
    state.site.pageOrder.push(pageId);
    cases.push({ name, pageId, lang: f.lang });
  }
  checkCaseNames(cases, id);
  return { state, cases };
}

/**
 * Every page of a starter (a site kit, blank, or the showcase) on `themeId`. `variation` is one of the theme's style
 * variations over the kit's own choice, `null` for the theme's own look, or left out for whatever the kit chose.
 */
export function starterProject(themeId: string, id: StarterId, variation?: string | null): CaptureProject {
  const state = createStarterState(id, sampleSiteName(themeId, id), true, themeId, variation);
  return { state, cases: caseNames(state.site.pageOrder.map((pageId) => ({ pageId, route: state.pages[pageId].route }))) };
}

/**
 * A file name per page from its address: `home` for `/`, `about` for `/about/`, `work-kitchens` for
 * `/work/kitchens/`; a name already taken gets `-2`, `-3`.
 */
export function caseNames(pages: Array<{ pageId: string; route: string }>): Case[] {
  const taken = new Set<string>();
  return pages.map(({ pageId, route }) => {
    const base =
      route
        .replace(/^\/|\/$/g, '')
        .replace(/[^a-z0-9.-]+/gi, '-')
        .replace(/^-+|-+$/g, '') || 'home';
    let name = base;
    for (let i = 2; taken.has(name); i++) name = `${base}-${i}`;
    taken.add(name);
    return { name, pageId, route };
  });
}

/**
 * The folder a caller named for the photographs, as an absolute path: refused unless it is new or an empty directory
 * (never a symbolic link, never a folder holding anything, the checkout included), because a capture writes into it
 * as it stands and never clears it.
 */
export function explicitOut(cwd: string, dir: string): string {
  const out = resolvePath(cwd, dir);
  if (out !== cwd && !out.startsWith(cwd + sep)) throw new Error(`--out ${dir}: outside the checkout. Name a folder inside it, such as .tmp/captures/<run>/native.`);
  return emptyOut(cwd, out, `--out ${dir}`);
}

function emptyOut(parent: string, out: string, label: string): string {
  noLinkedFolders(parent, out);
  if (!existsSync(out)) return out;
  const stat = lstatSync(out);
  if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error(`${label}: not a directory (a link or a file is there).`);
  if (readdirSync(out).length) throw new Error(`${label}: the folder is not empty. Name a new or empty folder.`);
  return out;
}

/** The global design review owns an existing round directory outside the checkout. Each subject gets a
 * plain, separate name below it. This path, like --out, is checked again before writing and never cleared. */
export function reviewOut(cwd: string, name: string, dir: string | undefined, temp = tmpdir()): string {
  if (!/^[a-z0-9][a-z0-9._-]*$/i.test(name)) throw new Error('--review-out needs a plain subject name.');
  if (!dir || !isAbsolute(dir)) throw new Error('--review-out needs an absolute DESIGN_CAPTURE_DIR.');
  const round = resolvePath(dir);
  // On macOS the system temporary path and its physical spelling can differ.
  const base = round.startsWith(resolvePath(temp) + sep) ? resolvePath(temp) : realpathSync(temp);
  if (dirname(dirname(round)) !== join(base, 'design-review'))
    throw new Error('DESIGN_CAPTURE_DIR must be under the temporary design-review/<run>/<round> directory.');
  noLinkedFolders(base, round);
  if (!existsSync(round) || !lstatSync(round).isDirectory()) throw new Error('Create the review round directory first.');
  const repo = realpathSync(cwd);
  const physical = realpathSync(round);
  if (physical === repo || physical.startsWith(repo + sep)) throw new Error('Review rounds belong outside the checkout.');
  return emptyOut(round, join(round, name), `--review-out ${name}`);
}

/** The default folder for a capture, under `.tmp/captures/`, which the capture clears before writing. */
export function defaultOut(root: string, o: { source: string; site?: string; subject: string }): string {
  const subject = o.subject.replace(/[^a-z0-9.+-]/gi, '-');
  const dir = o.site && o.site !== o.source ? join(root, '.tmp', 'captures', o.source, `on-${o.site}`, subject) : join(root, '.tmp', 'captures', o.source, subject);
  if (!dir.startsWith(join(root, '.tmp', 'captures') + sep)) throw new Error(`The capture folder ${dir} is outside .tmp/captures.`);
  // The capture clears this folder: no folder on the way to it may be a link that would point the clearing elsewhere.
  noLinkedFolders(root, dir);
  return dir;
}

/** Refuses a path inside `root` that passes through a symbolic link on its way down from `root` (the path itself included). */
function noLinkedFolders(root: string, path: string): void {
  if (!path.startsWith(root + sep)) return;
  let at = root;
  for (const part of path.slice(root.length + 1).split(sep)) {
    at = join(at, part);
    const stat = lstatSafe(at);
    if (!stat) return;
    if (stat.isSymbolicLink()) throw new Error(`${at} is a symbolic link: a capture never writes or clears through one.`);
  }
}
const lstatSafe = (p: string) => {
  try {
    return lstatSync(p);
  } catch {
    return undefined;
  }
};

/** A case's name becomes its files' names: a plain name, unique without regard to case (macOS folders ignore it). */
export function checkCaseNames(cases: Case[], component: string): void {
  const seen = new Map<string, string>();
  for (const { name } of cases) {
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name)) throw new Error(`${component}: the case name "${name}" is not a plain file name (letters, digits, . _ -).`);
    const key = name.toLowerCase();
    if (seen.has(key)) throw new Error(`${component}: the case "${name}" has the same file name as "${seen.get(key)}" (a variant option or another fixture).`);
    seen.set(key, name);
  }
}

export interface Rendered {
  /** Runtime helpers the pages import that the pinned Studio does not generate, stood in as no-ops. */
  stubbed: string[];
  /** The case's page as a whole document: the site's styles inline, its markup in the body. */
  html(i: number): string;
  /** Removes the bundle's temporary folder. */
  dispose(): void;
}

const GEN = '\0gen:';
const WRAPPER_DIR = 'src/routes/__capture';
const SITE_LIB = 'src/lib/siteorigin/';
const MISSING = '\0missing:';
const NO_STYLES = '\0no-styles';
// SvelteKit's modules, as a server render sees them. `page` follows the page being rendered (capture sets its route).
const APP: Record<string, string> = {
  '$app/paths': "export const resolve = (p) => p; export const asset = (p) => '/' + p; export const base = '';",
  '$app/state':
    "const at = () => globalThis.__soCapturePage ?? { route: '/', url: 'https://site.test/' }; export const page = { get route() { return { id: at().route }; }, get url() { return new URL(at().url); }, params: {}, data: {}, status: 200, error: null, form: null, state: {} }; export const navigating = { from: null, to: null, type: null }; export const updated = { current: false, check: async () => false };",
  '$app/navigation':
    'const none = () => {}; export const afterNavigate = none; export const beforeNavigate = none; export const onNavigate = none; export const snapshot = none; export const replaceState = none; export const pushState = none; export const goto = async () => {}; export const invalidate = async () => {}; export const invalidateAll = async () => {};',
  '$app/env': 'export const browser = false; export const dev = false; export const building = false; export const version = "capture";',
  '$app/environment': 'export const browser = false; export const dev = false; export const building = false; export const version = "capture";'
};

/** Where a case's page is, and the generated file that draws it: an entry's own, or the page's. */
function casePlace(state: ProjectState, c: Case): { route: string; file: string } {
  if (!c.entry) return { route: state.pages[c.pageId].route, file: pageFile(state.pages[c.pageId]) };
  const collection = state.collections[c.entry.collectionId];
  const route = entryRoute(collection, collection.entries[c.entry.entryId]);
  if (!route) throw new Error(`${c.entry.collectionId}/${c.entry.entryId} has no page of its own.`);
  return { route, file: entryFile(route) };
}

/**
 * Renders the cases' pages with Svelte's server renderer. With `shell`, each page is rendered inside the site's
 * generated layout, so it carries the shared header and footer (each page's own choice of them kept) and the site's
 * global styles; without it, the page's sections alone, inside `<main>`. `files` may change the generated files
 * before they are bundled (a check that gives a placement more than the website does), by path.
 */
export async function renderCases(
  project: CaptureProject,
  opts: { shell?: boolean; files?: (files: Map<string, string>) => void } = {}
): Promise<Rendered> {
  const { state, cases } = project;
  const generated = generateProject(state);
  const files = new Map(generated);
  opts.files?.(files);
  const sheets = ['tokens.css', 'theme.css', 'components.css', 'site.css', ...(opts.shell ? ['global.css'] : [])];
  const css = sheets.map((f) => files.get(`${STYLES_DIR}/${f}`) ?? '').join('\n');
  const entries = cases.map((c, i) => {
    const { file } = casePlace(state, c);
    if (!opts.shell) return file;
    // The page inside the layout, as SvelteKit composes them.
    const wrapper = `${WRAPPER_DIR}/${i}.svelte`;
    const rel = (to: string) => JSON.stringify(posix.relative(WRAPPER_DIR, to));
    files.set(wrapper, `<script>\n\timport Layout from ${rel('src/routes/+layout.svelte')};\n\timport Page from ${rel(file)};\n</script>\n\n<Layout><Page /></Layout>\n`);
    return wrapper;
  });
  const stubbed = new Map<string, Set<string>>();
  const entry = ["export { render } from 'svelte/server';", ...entries.map((p, i) => `import P${i} from ${JSON.stringify(GEN + p)};`), `export const pages = [${entries.map((_, i) => `P${i}`).join(', ')}];`].join('\n');
  const out = (await build({
    configFile: false,
    logLevel: 'silent',
    ssr: { noExternal: true },
    plugins: [
      {
        name: 'generated-site',
        enforce: 'pre',
        resolveId(id, importer) {
          if (id === '\0entry' || id === NO_STYLES || id.startsWith(GEN)) return id;
          if (id in APP) return `\0${id}`;
          if (importer?.startsWith(GEN) && id.startsWith('.')) {
            const path = posix.join(posix.dirname(importer.slice(GEN.length)), id);
            // The site's stylesheets are inlined into each page whole (renderCases), so an import of one adds nothing.
            if (path.endsWith('.css')) return NO_STYLES;
            // A module of the site's own may leave its extension out, as the Shopify library's do (as in bundlePages).
            const found = [path, `${path}.ts`, `${path}/index.ts`, `${path}.js`, `${path}/index.js`].find((f) => files.has(f));
            if (found) return GEN + found;
            // A runtime helper a theme's component imports that the pinned Studio does not generate (the themes run
            // ahead of the submodule): each name it imports stands in as a no-op, a component renders nothing, and the
            // capture says so.
            if (path.startsWith(SITE_LIB)) {
              const names = (stubbed.get(path) ?? new Set<string>()).add('default');
              const from = new RegExp(`import\\s*(?:[\\w$]+\\s*,\\s*)?\\{([^}]*)\\}\\s*from\\s*['"]${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"]`, 'g');
              for (const m of (files.get(importer.slice(GEN.length)) ?? '').matchAll(from))
                for (const part of m[1].split(',')) if (part.trim()) names.add(part.trim().split(/\s+as\s+/)[0]);
              stubbed.set(path, names);
              return MISSING + path;
            }
          }
          return null;
        },
        load(id) {
          if (id === '\0entry') return entry;
          if (id === NO_STYLES) return 'export {};';
          if (id.startsWith('\0$app/')) return APP[id.slice(1)];
          if (id.startsWith(MISSING)) return [...stubbed.get(id.slice(MISSING.length))!].map((n) => (n === 'default' ? 'export default function missing() {}' : `export const ${n} = () => undefined;`)).join('\n');
          if (!id.startsWith(GEN)) return null;
          const path = id.slice(GEN.length);
          const source = files.get(path)!;
          // Components, and modules that use runes (`.svelte.js`), are compiled for the server as SvelteKit would.
          if (path.endsWith('.ts') && !/\.svelte\.ts$/.test(path)) return { code: source, moduleType: 'ts' };
          const code = path.endsWith('.svelte')
            ? compile(source, { filename: path, generate: 'server', runes: true, css: 'injected' }).js.code
            : /\.svelte\.(js|ts)$/.test(path)
              ? compileModule(source, { filename: path, generate: 'server' }).js.code
              : source;
          return { code, moduleType: 'js' };
        }
      }
    ],
    build: { write: false, ssr: true, minify: false, rolldownOptions: { input: '\0entry', output: { format: 'esm', codeSplitting: false } } }
  })) as Rolldown.RolldownOutput | Rolldown.RolldownOutput[];
  const chunk = (Array.isArray(out) ? out[0] : out).output.find((o) => o.type === 'chunk');
  if (!chunk || chunk.type !== 'chunk') throw new Error('The capture pages did not bundle.');
  if (stubbed.size) console.warn(`Not generated by the pinned Studio, so stood in as no-ops: ${[...stubbed.keys()].map((p) => p.slice(SITE_LIB.length)).join(', ')}.`);
  const dir = mkdtempSync(join(tmpdir(), 'so-capture-'));
  let module: { render: (component: unknown, options: { props: Record<string, unknown> }) => { body: string; head: string }; pages: unknown[] };
  try {
    writeFileSync(join(dir, 'pages.mjs'), chunk.code);
    module = await import(pathToFileURL(join(dir, 'pages.mjs')).href);
  } catch (error) {
    rmSync(dir, { recursive: true, force: true });
    throw error;
  }
  const g = globalThis as { __soCapturePage?: { route: string; url: string } };
  return {
    stubbed: [...stubbed.keys()],
    html(i) {
      const c = cases[i];
      const { route } = casePlace(state, c);
      g.__soCapturePage = { route: routeId(route), url: `https://site.test${route}` };
      try {
        const { body, head } = module.render(module.pages[i], { props: {} });
        const lang = c.lang ?? 'en';
        const dirAttr = RTL.has(lang.split('-')[0]) ? ' dir="rtl"' : '';
        // The published site can split placement overrides out of site.css. Inline only this page's own rules.
        const pageCss = files.get(routeCssFile(c.entry ? { kind: 'template', id: c.entry.collectionId } : { kind: 'page', id: c.pageId })) ?? '';
        const main = opts.shell ? body : `<main id="main">${body}</main>`;
        return `<!doctype html><html lang="${lang}"${dirAttr} class="so-js"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}\n${pageCss}</style>${head}</head><body>${main}</body></html>`;
      } finally {
        delete g.__soCapturePage;
      }
    },
    dispose() {
      rmSync(dir, { recursive: true, force: true });
    }
  };
}
