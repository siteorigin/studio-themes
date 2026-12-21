/**
 * A site written by Studio's generator, bundled to run in a browser test: its real layout, pages, runtime and styles,
 * under a small router that does what SvelteKit 3.5.0's does around a visit: `beforeNavigate` (which may cancel it, and
 * which a visit started while another is under way skips), the focused element let go, the new page at its top, the
 * focus back at the start of the page (or on an `autofocus` element) when nothing holds it, then `afterNavigate`; the
 * start of the app is heard once, after it has mounted. A link or a form inside `data-sveltekit-reload` loads a whole
 * new page, and any other form that gets its answer by address (method GET) is a visit to it. A link to another part of
 * the page, and Back from there, change the address alone. Back to another page is a visit to it, at its top: where each
 * page had been scrolled to is SvelteKit's to remember, and not done here. `still` draws a page on the server, as a
 * browser without scripts gets it.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compile, compileModule } from 'svelte/compiler';
import { build, type Rolldown } from 'vite';
import type { PageDoc } from '@shared/types';
import { STYLES_DIR, pageFile, routeId } from '@generator/index';

const GEN = '\0gen:';
const APP_DIR = 'src/routes/__browser';

// $app/state: the page, as state the header's derived values follow.
const STATE = `export const page = $state({ route: { id: globalThis.__soRoute(location.pathname) }, url: new URL(location.href), params: {}, data: {}, status: 200, error: null, form: null, state: {} });
export const navigating = { from: null, to: null, type: null };
export const updated = { current: false, check: async () => false };`;
// The same on the server, for the page being drawn (`still`).
const SERVER_STATE = `export const page = { get route() { return { id: globalThis.__soRoute(globalThis.__soPath) }; }, get url() { return new URL(globalThis.__soPath, 'http://still.local'); }, params: {}, data: {}, status: 200, error: null, form: null, state: {} };
export const navigating = { from: null, to: null, type: null };
export const updated = { current: false, check: async () => false };`;
const SERVER_NAVIGATION = `${['beforeNavigate', 'afterNavigate', 'onNavigate', 'snapshot', 'replaceState', 'pushState'].map((name) => `export const ${name} = () => {};`).join('\n')}
${['goto', 'invalidate', 'invalidateAll', 'preloadData', 'preloadCode'].map((name) => `export const ${name} = async () => {};`).join('\n')}`;

// $app/navigation: SvelteKit's order around a visit, by a link press heard on the document as its router hears it.
// `html[data-settled]` names the path a visit (or the start) has settled on, once its afterNavigate callbacks have run.
const NAVIGATION = `import { onMount, tick } from 'svelte';
import { page } from '$app/state';
const before = new Set();
const after = new Set();
const routeOf = (url) => globalThis.__soRoute(url.pathname);
const target = (url) => ({ url, route: { id: routeOf(url) }, params: {} });
const settled = (value) => (document.documentElement.dataset.settled = value);
export function beforeNavigate(fn) { onMount(() => { before.add(fn); return () => before.delete(fn); }); }
export function afterNavigate(fn) { onMount(() => { after.add(fn); return () => after.delete(fn); }); }
export const onNavigate = () => {};
export const snapshot = () => {};
export const goto = async () => {};
export const invalidate = async () => {};
export const invalidateAll = async () => {};
export const preloadData = async () => {};
export const preloadCode = async () => {};
export const replaceState = () => {};
export const pushState = () => {};
// Once the app has started, the callbacks mounted by then hear the visit's start.
globalThis.__soEnter = () => {
	for (const fn of after) fn({ type: 'enter', from: null, to: target(new URL(location.href)), willUnload: false });
	settled(location.pathname);
};
// The visit under way. beforeNavigate is not run for a visit that starts while another is (SvelteKit's is_navigating),
// and a visit overtaken by a later one never arrives. __soHoldNext keeps the next visit loading, never arriving.
let underWay = null;
async function visit(url, event, type = 'link') {
	const nav = { type, from: target(new URL(location.href)), to: target(url), event, willUnload: false };
	let cancelled = globalThis.__soCancelNext === true;
	globalThis.__soCancelNext = false;
	if (!underWay) for (const fn of before) fn({ ...nav, cancel: () => (cancelled = true) });
	if (cancelled) return settled('cancelled');
	const token = {};
	underWay = token;
	if (globalThis.__soHoldNext) {
		globalThis.__soHoldNext = false;
		return settled('held');
	}
	// The focused element lets go as the page changes, as SvelteKit's reset does.
	if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
	// Back has changed the address already, and a visit to the address the page is at adds no step to go back over.
	if (type !== 'popstate') history[url.href === location.href ? 'replaceState' : 'pushState']({}, '', url);
	page.route = { id: routeOf(url) };
	page.url = url;
	globalThis.__soSpeak?.(url.pathname);
	await tick();
	window.scrollTo(0, 0);
	if (underWay !== token) return;
	underWay = null;
	if (document.activeElement === document.body) {
		const auto = document.querySelector('[autofocus]');
		if (auto) auto.focus();
		else {
			document.body.tabIndex = -1;
			document.body.focus();
			document.body.removeAttribute('tabindex');
		}
	}
	for (const fn of after) fn(nav);
	settled(location.pathname);
}
document.addEventListener('click', (event) => {
	if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
	const a = event.composedPath()[0]?.closest?.('a[href]');
	if (!a || a.origin !== location.origin) return;
	if (a.closest('[data-sveltekit-reload]')) {
		for (const fn of before) fn({ type: 'link', from: target(new URL(location.href)), to: target(new URL(a.href)), event, willUnload: true, cancel: () => event.preventDefault() });
		return;
	}
	const url = new URL(a.href);
	// Another part of this page: the browser goes there, and the page's address follows.
	if (url.hash && url.href.split('#')[0] === location.href.split('#')[0]) return void (page.url = url);
	event.preventDefault();
	void visit(url, event);
});
window.addEventListener('popstate', (event) => {
	const url = new URL(location.href);
	if (url.href.split('#')[0] === page.url.href.split('#')[0]) page.url = url;
	else void visit(url, event, 'popstate');
});
document.addEventListener('submit', (event) => {
	const form = event.target;
	if (event.defaultPrevented || form.method !== 'get' || form.closest('[data-sveltekit-reload]')) return;
	const url = new URL(form.action);
	if (url.origin !== location.origin) return;
	event.preventDefault();
	url.search = new URLSearchParams(new FormData(form)).toString();
	void visit(url, event, 'form');
});`;

const ENV = 'export const browser = true; export const dev = false; export const building = false; export const version = "test";';
const APP: Record<string, string> = {
  '$app/paths': "export const resolve = (p) => p; export const asset = (p) => '/' + p; export const base = '';",
  '$app/environment': ENV,
  '$app/env': ENV
};

export interface BrowserSite {
  /** The document every page of the site starts from; its script is served at `/app.js`. */
  html: string;
  script: string;
  /** Each page's address and its route ID. */
  routes: Record<string, string>;
  /** A page as the server draws it, with no script. `globals` are what the site's edited files read while it does. */
  still: (path: string, globals?: Record<string, unknown>) => Promise<string>;
}

/**
 * Bundles the pages of a generated site. `edit` may change a generated file as it is read. `speaks` gives the language
 * and direction the document takes on an address, as the site's own document does; English, left to right, without it.
 */
export async function browserSite(
  files: Map<string, string>,
  pages: readonly PageDoc[],
  opts: { edit?: (path: string, source: string) => string; speaks?: Record<string, { lang: string; dir: 'ltr' | 'rtl' }> } = {}
): Promise<BrowserSite> {
  const rel = (to: string) => JSON.stringify(posix.relative(APP_DIR, to));
  const all = new Map(files);
  all.set(
    `${APP_DIR}/App.svelte`,
    `<script>\n\timport Layout from ${rel('src/routes/+layout.svelte')};\n${pages.map((p, i) => `\timport Page${i} from ${rel(pageFile(p))};\n`).join('')}\timport { page } from '$app/state';\n</script>\n\n<Layout>${pages.map((p, i) => `{${i ? ':else ' : '#'}if page.route.id === ${JSON.stringify(routeId(p.route))}}<Page${i} />`).join('')}{/if}</Layout>\n`
  );
  const routes = Object.fromEntries(pages.map((p) => [p.route, routeId(p.route)]));
  const entry = `globalThis.__soRoute = (path) => (${JSON.stringify(routes)})[path.endsWith('/') ? path : path + '/'] ?? null;
globalThis.__soSpeak = (path) => Object.assign(document.documentElement, (${JSON.stringify(opts.speaks ?? {})})[path.endsWith('/') ? path : path + '/'] ?? { lang: 'en', dir: 'ltr' });
globalThis.__soSpeak(location.pathname);
const { mount, flushSync } = await import('svelte');
const { default: App } = await import(${JSON.stringify(GEN + `${APP_DIR}/App.svelte`)});
mount(App, { target: document.body });
flushSync();
await Promise.resolve();
globalThis.__soEnter();`;
  const bundle = async (side: 'client' | 'server', entry: string): Promise<string> => {
    const server = side === 'server';
    const out = (await build({
      configFile: false,
      logLevel: 'silent',
      plugins: [
        {
          name: 'generated-site',
          enforce: 'pre',
          resolveId(id, importer) {
            if (id === '\0entry' || id.startsWith(GEN)) return id;
            if (id === '$app/state' || id === '$app/navigation' || id in APP) return `\0${id}`;
            if (importer?.startsWith(GEN) && id.startsWith('.')) {
              const path = posix.join(posix.dirname(importer.slice(GEN.length)), id);
              if (path.endsWith('.css')) return '\0no-styles';
              const found = [path, `${path}.ts`, `${path}/index.ts`, `${path}.js`, `${path}/index.js`].find((f) => all.has(f));
              if (found) return GEN + found;
            }
            return null;
          },
          load(id) {
            if (id === '\0entry') return entry;
            if (id === '\0no-styles') return 'export {};';
            if (id === '\0$app/state') return server ? SERVER_STATE : compileModule(STATE, { filename: 'state.svelte.js', generate: 'client' }).js.code;
            if (id === '\0$app/navigation') return server ? SERVER_NAVIGATION : NAVIGATION;
            if (id.startsWith('\0$app/')) return server ? APP[id.slice(1)].replace('browser = true', 'browser = false') : APP[id.slice(1)];
            if (!id.startsWith(GEN)) return null;
            const path = id.slice(GEN.length);
            const source = opts.edit ? opts.edit(path, all.get(path)!) : all.get(path)!;
            if (path.endsWith('.ts') && !/\.svelte\.ts$/.test(path)) return { code: source, moduleType: 'ts' };
            const code = path.endsWith('.svelte')
              ? compile(source, { filename: path, generate: side, runes: true, css: 'injected' }).js.code
              : /\.svelte\.(js|ts)$/.test(path)
                ? compileModule(source, { filename: path, generate: side }).js.code
                : source;
            return { code, moduleType: 'js' };
          }
        }
      ],
      ...(server ? { ssr: { noExternal: true as const } } : {}),
      build: { write: false, minify: false, ssr: server, rolldownOptions: { input: '\0entry', output: { format: 'esm', codeSplitting: false } } }
    })) as Rolldown.RolldownOutput | Rolldown.RolldownOutput[];
    const chunk = (Array.isArray(out) ? out[0] : out).output.find((o) => o.type === 'chunk');
    if (!chunk || chunk.type !== 'chunk') throw new Error('The site did not bundle.');
    return chunk.code;
  };
  const script = await bundle('client', entry);
  type Draw = () => { body: string; head: string };
  let drawing: Promise<Draw> | undefined;
  /** The same site to run on the server, bundled the first time a page is drawn there. */
  const server = async (): Promise<Draw> => {
    const code = await bundle('server', `import { render } from 'svelte/server';\nimport App from ${JSON.stringify(GEN + `${APP_DIR}/App.svelte`)};\nexport const draw = () => render(App);`);
    // On disk only while Node loads it.
    mkdirSync('.tmp', { recursive: true });
    const dir = mkdtempSync(join(process.cwd(), '.tmp', 'generated-site-'));
    try {
      writeFileSync(join(dir, 'server.mjs'), code);
      return ((await import(/* @vite-ignore */ pathToFileURL(join(dir, 'server.mjs')).href)) as { draw: Draw }).draw;
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
  const css = ['tokens.css', 'theme.css', 'components.css', 'site.css', 'global.css'].map((f) => files.get(`${STYLES_DIR}/${f}`) ?? '').join('\n');
  const page = (said: string, head: string, body: string) =>
    `<!doctype html><html ${said}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style>${head}</head><body>${body}</body></html>`;
  return {
    html: page('lang="en" class="so-js"', '<script type="module" src="/app.js"></script>', ''),
    script,
    routes,
    still: async (path, globals = {}) => {
      const draw = await (drawing ??= server());
      const said = opts.speaks?.[path] ?? { lang: 'en', dir: 'ltr' };
      Object.assign(globalThis, { __soRoute: (at: string) => routes[at] ?? null, __soPath: path, ...globals });
      try {
        const { head, body } = draw();
        return page(`lang="${said.lang}" dir="${said.dir}"`, head, body);
      } finally {
        for (const name of ['__soRoute', '__soPath', ...Object.keys(globals)]) delete (globalThis as Record<string, unknown>)[name];
      }
    }
  };
}
