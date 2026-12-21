/**
 * Rolling Ember's specials board (siteorigin/studio-themes#224): each dish links to its entry as a whole, so nothing
 * inside it may be a link or a control of its own. A fresh starter passes Studio's own validation, with and without
 * sample pictures, and the generated board, rendered on the server, keeps each price with its unit, shows a price with
 * no unit alone, and draws no price stub for a dish without a price, each dish one link.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import { compile } from 'svelte/compiler';
import { build, type Rolldown } from 'vite';
import type { ProjectState } from '@shared/types';
import { listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { validateState } from '@pipeline/validate';
import { generateProject } from '@generator/index';
import { publishedState } from '@engine/published-state';
import { THEMES } from '@themes/index';
import { loadedRelease } from './helpers/release';

vi.mock('sharp', () => import('./helpers/sharp-stand-in'));

const previous = listThemes();
const root = mkdtempSync(join(tmpdir(), 'so-cruet-specials-'));
beforeAll(async () => {
  registerPacks([await loadedRelease(THEMES.find((t) => t.id === 'foundation')!, root), await loadedRelease(THEMES.find((t) => t.id === 'cruet')!, root)]);
});
afterAll(() => {
  registerPacks(previous);
  rmSync(root, { recursive: true, force: true });
});

/** The body of the page at `route` as the server renders the exported site. */
async function render(state: ProjectState, route: string): Promise<string> {
  const files = generateProject(publishedState(state));
  const src = new Map<string, string>([...files].map(([p, text]) => [`\0site/${p}`, text]));
  const out = (await build({
    configFile: false,
    logLevel: 'silent',
    ssr: { noExternal: true },
    plugins: [
      {
        name: 'exported-site',
        enforce: 'pre',
        resolveId(id, importer) {
          if (id === '\0entry' || id === '$app/paths') return id.startsWith('\0') ? id : `\0${id}`;
          if (importer?.startsWith('\0site/') && id.startsWith('.')) {
            const path = `\0${posix.join(posix.dirname(importer.slice(1)), id)}`;
            if (src.has(path)) return path;
          }
          return src.has(id) ? id : null;
        },
        load(id) {
          if (id === '\0entry')
            return `import { render } from 'svelte/server'; import Page from '\0site/src/routes${route}+page.svelte'; export const page = () => render(Page);`;
          if (id === '\0$app/paths') return 'export const base = ""; export const resolve = (p) => p; export const asset = (p) => "/" + p;';
          const text = src.get(id);
          if (text === undefined) return null;
          return { code: id.endsWith('.svelte') ? compile(text, { filename: id.slice(1), generate: 'server', css: 'injected' }).js.code : text, moduleType: 'js' };
        }
      }
    ],
    build: { write: false, ssr: true, minify: false, rolldownOptions: { input: '\0entry', output: { format: 'esm', codeSplitting: false } } }
  })) as Rolldown.RolldownOutput | Rolldown.RolldownOutput[];
  const chunk = (Array.isArray(out) ? out[0] : out).output.find((o) => o.type === 'chunk');
  if (!chunk || chunk.type !== 'chunk') throw new Error('The page did not bundle');
  const { page } = (await import(/* @vite-ignore */ `data:text/javascript;base64,${Buffer.from(chunk.code).toString('base64')}`)) as { page: () => { body: string } };
  return page().body.replace(/<!--[\s\S]*?-->/g, '');
}

describe('Rolling Ember', () => {
  it.each([true, false])('starts with no validation errors, sample pictures %s', (samples) => {
    const s = createStarterState('rolling-ember', 'Rolling Ember', samples, 'cruet');
    expect(validateState(s).filter((d) => d.severity === 'error').map((d) => `${d.code}: ${d.message}`)).toEqual([]);
  });

  it('keeps each price with its unit on the specials board, one link a dish', async () => {
    const s = createStarterState('rolling-ember', 'Rolling Ember', false, 'cruet');
    const entries = Object.values(s.collections.specials.entries);
    const byPrice = (price: string) => entries.find((e) => e.values.price === price)!;
    // One dish keeps its price and unit, one loses its unit, one its price (its unit stays, and shows nowhere).
    byPrice('$29').values.unit = '';
    const unpriced = byPrice('$10');
    unpriced.values.price = '';
    expect(validateState(s).filter((d) => d.severity === 'error')).toEqual([]);

    const html = await render(s, '/specials/');
    // Each dish is drawn as its link: the only links on the board, one to each entry, with no link or control inside.
    expect(html.match(/<a\b/g)).toHaveLength(3);
    const rows = new Map([...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => [m[1], m[0]]));
    expect([...rows.keys()].sort()).toEqual(['/specials/brewery-supper/', '/specials/lunch-tray/', '/specials/market-breakfast/']);
    for (const r of rows.values()) expect(r.slice(r.indexOf('>') + 1)).not.toMatch(/<(a|button|input|select|textarea)\b/);
    const tray = rows.get('/specials/lunch-tray/')!;
    expect(tray).toContain('aria-label="Hot chicken tray"');
    // Its stop, by the name the week has for it.
    expect(tray).toMatch(/<p\b[^>]*>Dockside lunch<\/p>/);
    expect(tray).toMatch(/<p\b[^>]*>\s*<span\b[^>]*>\$15<\/span>\s*<span\b[^>]*>Per tray<\/span>\s*<\/p>/);
    const supper = rows.get('/specials/brewery-supper/')!;
    expect(supper).toMatch(/<p\b[^>]*>\s*<span\b[^>]*>\$29<\/span>\s*<\/p>/);
    expect(supper).not.toContain('For two');
    // With no price there is no stub at all: the dish's own column is the row's only block.
    const bare = rows.get(`/specials/${unpriced.slug}/`)!;
    expect(bare).not.toContain('Per wrap');
    expect(bare).not.toContain('$');
    expect(bare.match(/<div\b/g)).toHaveLength(1);
    expect(html).not.toContain('stat__');

    // A stop given another name is called by it on the board.
    Object.values(s.collections.stops.entries).find((e) => e.title === 'Dockside lunch')!.title = 'Quayside lunch';
    const renamed = await render(s, '/specials/');
    expect(renamed).toMatch(/<p\b[^>]*>Quayside lunch<\/p>/);
    expect(renamed).not.toContain('Dockside lunch');

    // Taken off the site, it is named nowhere, and the dish still leads to its own page.
    Object.values(s.collections.stops.entries).find((e) => e.title === 'Quayside lunch')!.draft = true;
    const off = await render(s, '/specials/');
    expect(off).not.toContain('Quayside lunch');
    const unplaced = off.match(/<a\b[^>]*\bhref="\/specials\/lunch-tray\/"[^>]*>([\s\S]*?)<\/a>/)![1];
    expect(unplaced.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()).toMatch(/^Hot chicken tray .*\$15 Per tray$/);
  });
});
