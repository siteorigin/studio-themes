/**
 * Every theme that reaches Studio (every published theme, and the releases committed to it, in themes/index.ts)
 * meets what SiteOrigin Studio requires of it (shared/builder-requirements.ts) here, before it reaches Studio:
 * the release checks Studio's `npm run build:packs` runs, and the components and page layouts Studio asks a
 * site's theme for by name, which its own engine then uses to make a new site, add pages and link them from the menus.
 * The checks themselves are held to naming what a theme lacks.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { AuthoredPack, ThemePack } from '@catalogue/pack';
import type { ComponentDefinition, InstanceNode, ProjectState } from '@shared/types';
import { TEXT_LIMITS } from '@shared/text-limits';
import { listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { applyOperations } from '@pipeline/apply';
import { rebuildRows } from '@builder-scripts/packs/rebuild-reviews';
import { titleOnlyPage } from '@builder/renderer/src/lib/page-start';
import { BUNDLED_THEMES, FOUNDATION_PACK, IN_PROGRESS_THEMES, PUBLISHED_THEMES, READY_THEMES } from '@themes/index';
import { BUILDER_COMPONENTS, BUILDER_PAGE_LAYOUTS, bundledImportProblems, bundledListProblems, releaseProblems, siteThemeProblems } from '../shared/builder-requirements';
import { loadedRelease } from './helpers/release';

// Releases encode their sample pictures with sharp; the stand-in makes the same files without the native library.
vi.mock('sharp', () => import('./helpers/sharp-stand-in'));

const dirs: string[] = [];
const temp = (prefix: string) => {
  const d = mkdtempSync(join(tmpdir(), prefix));
  dirs.push(d);
  return d;
};
afterAll(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })));

const ready = READY_THEMES.map((t) => [t.id, t] as const);
/** The releases committed to Studio that are not a fixture, which its own tests make the showcase from. */
const committed = BUNDLED_THEMES.filter((t) => !t.devOnly).map((t) => [t.id, t] as const);

describe('a theme ready to ship', () => {
  it('is every release committed to Studio, then every other published theme, each once, and never a theme in progress', () => {
    expect(READY_THEMES).toEqual([...BUNDLED_THEMES, ...PUBLISHED_THEMES.filter((t) => !BUNDLED_THEMES.includes(t))]);
    expect(new Set(READY_THEMES).size).toBe(READY_THEMES.length);
    // Foundation is published, and committed to Studio as the same theme; its fixture is committed, never published.
    expect(PUBLISHED_THEMES).toContain(FOUNDATION_PACK);
    expect(BUNDLED_THEMES).toContain(FOUNDATION_PACK);
    expect(PUBLISHED_THEMES.map((t) => t.id)).not.toContain('foundation-alt');
    for (const t of IN_PROGRESS_THEMES) expect(READY_THEMES, t.id).not.toContain(t);
  });

  it.each(ready)("%s passes the release checks of Studio's npm run build:packs", async (_id, theme) => {
    expect(await releaseProblems(theme, process.cwd())).toEqual([]);
  });

  it.each(ready)("%s has every component and page layout Studio asks a site's theme for", async (_id, theme) => {
    expect(await siteThemeProblems(theme)).toEqual([]);
  });
});

describe("a ready theme through Studio's engine", () => {
  const previous = listThemes();
  beforeAll(async () => {
    const root = temp('so-ready-');
    const packs: ThemePack[] = [];
    for (const t of READY_THEMES) packs.push(await loadedRelease(t, root));
    registerPacks(packs);
  });
  afterAll(() => registerPacks(previous));

  const instances = (s: ProjectState, pageId: string) => s.pages[pageId].rootIds.map((id) => s.pages[pageId].nodes[id] as InstanceNode);
  const componentOf = (s: ProjectState, n: InstanceNode) => s.components[n.definitionId]?.componentId;
  const menu = (s: ProjectState, part: 'header' | 'footer') => {
    const tree = s.site.shell[part];
    expect(tree, part).toBeDefined();
    const root = tree!.nodes[tree!.rootIds[0]] as InstanceNode;
    expect(componentOf(s, root), part).toBe(`shell.${part}`);
    return (root.props.links as { label: string; link: unknown }[]).map((l) => [l.label, l.link]);
  };

  it.each(ready)('%s makes a new site with its header and footer, a page from each of those layouts, and a menu link to one', (id, theme) => {
    let s = createStarterState('blank', 'Harbor Studio', false, id);
    expect(s.site.themeId).toBe(id);
    const home = s.site.homePageId;
    // A site of one page has nowhere else to go: its menus are empty until the first page joins them, and Home with it.
    for (const part of ['header', 'footer'] as const) expect(menu(s, part), part).toEqual([]);
    for (const layoutId of BUILDER_PAGE_LAYOUTS) {
      // A page's title as long as Studio allows, where a WordPress import writes it into the introduction.
      const title = layoutId === 'intro' ? 'An introduction to the studio, its people, and how they work with every client'.padEnd(TEXT_LIMITS.pageTitle, '.') : `Our ${layoutId}`;
      const r = applyOperations(s, [{ type: 'page.create', title, route: `/${layoutId}/`, layoutId, addToNavigation: layoutId === 'services' }]);
      s = r.state;
      const pageId = r.results[0].pageId as string;
      expect(s.pages[pageId].title, layoutId).toBe(title);
      if (layoutId === 'intro') expect(title).toHaveLength(TEXT_LIMITS.pageTitle);
      const layout = theme.pageLayouts!.find((l) => l.id === layoutId)!;
      const placed = instances(s, pageId).map((n) => (n.kind === 'instance' ? componentOf(s, n) : n.kind));
      expect(placed, layoutId).toEqual(layout.tree.rootIds.map((n) => { const node = layout.tree.nodes[n]; return node.kind === 'instance' ? node.componentId : node.kind; }));
      if (layoutId === 'intro') {
        expect(instances(s, pageId)[0].props.heading).toBe(title);
        expect(titleOnlyPage(s, s.pages[pageId])).toBe(true);
      }
      if (layoutId === 'services')
        for (const part of ['header', 'footer'] as const) expect(menu(s, part), part).toEqual([['Home', { type: 'page', target: home }], [title, { type: 'page', target: pageId }]]);
    }
    for (const part of ['header', 'footer'] as const) expect(menu(s, part), part).toHaveLength(2);
  });

  // Studio's tests make the showcase from every release committed to it that is not a fixture
  // (tests/unit/showcase-starter.test.ts), which fails when its menus can't hold a link to each page. No other theme is
  // offered it.
  it.each(committed)('%s makes the showcase, its menus holding a link to every page', (id) => {
    const s = createStarterState('showcase', 'Harbor Studio', false, id);
    expect(s.site.themeId).toBe(id);
    for (const part of ['header', 'footer'] as const) {
      const targets = menu(s, part).map(([, link]) => (link as { target: string }).target);
      expect([...targets].sort(), part).toEqual([...s.site.pageOrder].sort());
    }
  });
});

/** Foundation with one of its components changed (or taken out, when `change` gives null). */
const withComponent = (id: string, change: (c: ComponentDefinition) => ComponentDefinition | null): AuthoredPack => ({
  ...FOUNDATION_PACK,
  components: FOUNDATION_PACK.components.flatMap((c) => (c.componentId === id ? (change(structuredClone(c)) ?? []) : [c]))
});
const withProp = (id: string, prop: string, change: (p: Record<string, unknown> | undefined) => Record<string, unknown> | undefined) =>
  withComponent(id, (c) => {
    const next = change(c.properties[prop] as unknown as Record<string, unknown> | undefined);
    const properties = Object.fromEntries(Object.entries(c.properties).filter(([k]) => k !== prop));
    return { ...c, properties: (next ? { ...properties, [prop]: next } : properties) as ComponentDefinition['properties'] };
  });

describe('the check of what Studio asks a site theme for', () => {
  const only = async (theme: AuthoredPack, start: string) => {
    const problems = await siteThemeProblems(theme);
    expect(problems).toHaveLength(1);
    expect(problems[0].startsWith(start), problems[0]).toBe(true);
  };

  it('asks for the components and page layouts Studio names', () => {
    expect(Object.keys(BUILDER_COMPONENTS)).toEqual(['layout.section', 'shell.header', 'shell.footer', 'content.text', 'intro.page', 'media.gallery']);
    expect(BUILDER_PAGE_LAYOUTS).toEqual(['intro', 'services', 'about', 'contact', 'pricing', 'faq']);
    expect(Object.fromEntries(Object.entries(BUILDER_COMPONENTS).map(([id, w]) => [id, w.cleared ?? []]))).toEqual({
      'layout.section': [],
      'shell.header': [],
      'shell.footer': ['copyright'],
      'content.text': ['eyebrow', 'heading'],
      'intro.page': ['eyebrow', 'lead'],
      'media.gallery': ['eyebrow', 'heading', 'lead']
    });
  });

  it('names each of them when it is missing, and each property Studio writes', async () => {
    for (const id of Object.keys(BUILDER_COMPONENTS)) await only(withComponent(id, () => null), `${id} is missing.`);
    for (const id of BUILDER_PAGE_LAYOUTS) await only({ ...FOUNDATION_PACK, pageLayouts: FOUNDATION_PACK.pageLayouts!.filter((l) => l.id !== id) }, `The ${id} page layout is missing.`);
    for (const [id, want] of Object.entries(BUILDER_COMPONENTS))
      for (const prop of Object.keys(want.props ?? {})) await only(withProp(id, prop, () => undefined), `${id}: its ${prop} property is missing.`);
  });

  it("names a section that can't hold what Insert places at the top of a page", async () => {
    await only(withComponent('layout.section', (c) => ({ ...c, slots: {} })), 'layout.section: its content slot is missing.');
    await only(withComponent('layout.section', (c) => ({ ...c, slots: { content: { ...c.slots!.content, categories: ['content'] } } })), 'layout.section: its content slot takes only some components.');
    await only(withComponent('layout.section', (c) => ({ ...c, slots: { content: { ...c.slots!.content, componentIds: ['block.feature'] } } })), 'layout.section: its content slot takes only some components.');
    await only(withComponent('layout.section', (c) => ({ ...c, slots: { content: { ...c.slots!.content, max: 3 } } })), 'layout.section: its content slot takes at most 3.');
    await only(withComponent('layout.section', (c) => ({ ...c, source: c.source!.replace('{@render slot_content?.()}', '') })), 'layout.section: its content slot is never shown: the code does not render slot_content.');
    await only(withComponent('layout.section', (c) => ({ ...c, source: '<section {' })), 'layout.section: its content slot cannot be read');
  });

  it("names a managed section whose content slot its design doesn't show when it is placed", async () => {
    const open = (on: boolean) => ({ open: { type: 'boolean', label: 'Open', default: on } });
    const managed = (nodes: Record<string, unknown>, properties = {}) =>
      withComponent('layout.section', (c) => ({
        ...c,
        kind: 'managed',
        source: undefined,
        properties: { ...c.properties, ...properties },
        tree: { rootIds: ['root'], nodes: { out: { id: 'out', kind: 'slot', slot: 'content' }, ...nodes } } as never
      }));
    const section = (children: string[], more = {}) => ({ root: { id: 'root', kind: 'element', tag: 'section', children, ...more } });
    const box = (id: string, children: string[], more = {}) => ({ [id]: { id, kind: 'element', tag: 'div', children, ...more } });
    // Two outlets, one for each value of a property: one of them always shows what is placed.
    const either = { ...section(['a', 'b']), ...box('a', ['out'], { when: { $prop: 'open' } }), ...box('b', ['out2'], { unless: { $prop: 'open' } }), out2: { id: 'out2', kind: 'slot', slot: 'content' } };
    for (const on of [true, false]) expect(await siteThemeProblems(managed(either, open(on))), String(on)).toEqual([]);
    expect(await siteThemeProblems(managed({ ...section(['a']), ...box('a', ['out'], { when: { ref: { $prop: 'open' }, eq: true } }) }, open(true)))).toEqual([]);
    // A field of an object property, with the object's default for it or the field's own.
    const options = (own: boolean, object?: boolean) => ({ options: { type: 'object', label: 'Options', fields: { show: { type: 'boolean', label: 'Show', default: own } }, default: object === undefined ? {} : { show: object } } });
    const byField = { ...section(['a']), ...box('a', ['out'], { when: { $prop: 'options', field: 'show' } }) };
    expect(await siteThemeProblems(managed(byField, options(true)))).toEqual([]);
    expect(await siteThemeProblems(managed(byField, options(false, true)))).toEqual([]);
    await only(managed(byField, options(true, false)), 'layout.section: its content slot is never shown.');
    await only(managed({ ...section(['a']), ...box('a', ['out'], { when: { $prop: 'open' } }) }, open(false)), 'layout.section: its content slot is never shown.');
    await only(managed({ ...section(['a']), ...box('a', ['out'], { unless: { $prop: 'open' } }) }, open(true)), 'layout.section: its content slot is never shown.');
    // A condition on a value Studio works out before testing it (a link, a picture) is not judged on its default.
    const more = { more: { type: 'link', label: 'More', default: { type: 'none' } } };
    await only(managed({ ...section(['a']), ...box('a', ['out'], { unless: { $prop: 'more' } }) }, more), 'layout.section: its content slot is never shown.');
    expect(await siteThemeProblems(managed(section(['out'])))).toEqual([]);
    expect(await siteThemeProblems(managed({ ...section(['frame']), frame: { id: 'frame', kind: 'instance', definitionId: 'frame', props: {}, slots: { body: ['out'] } } }))).toEqual([]);
    await only(managed(section([])), 'layout.section: its content slot is never shown.');
    await only(managed({ ...section(['each']), each: { id: 'each', kind: 'repeat', list: { $prop: 'items' }, children: ['out'] } }), 'layout.section: its content slot is never shown.');
    await only(managed(section(['out'], { when: { $prop: 'open' } })), 'layout.section: its content slot is never shown.');
  });

  it('names a misfiled component, and a property that is not what Studio writes into it', async () => {
    await only(withComponent('shell.header', (c) => ({ ...c, category: 'content' })), 'shell.header is filed under "content", not "shell".');
    await only(withProp('shell.footer', 'copyright', (p) => ({ ...p, type: 'richtext' })), 'shell.footer: its copyright property is a richtext, not a string.');
    await only(withProp('shell.header', 'links', () => ({ type: 'string', label: 'Links', default: '' })), 'shell.header: its links property is a string, not a list.');
    await only(withProp('shell.header', 'links', (p) => ({ ...p, fields: Object.fromEntries(Object.entries(p!.fields as object).filter(([k]) => k !== 'label')) })), 'shell.header: its links property is a list whose items have no label field.');
    await only(withProp('media.gallery', 'images', (p) => ({ ...p, fields: { ...(p!.fields as object), image: { type: 'string', label: 'Picture', default: '' } } })), 'media.gallery: its images property is a list whose items have a string image field, not an image.');
    await only(withProp('media.gallery', 'images', (p) => ({ ...p, feed: { collection: 'posts' } })), 'media.gallery: its images property fills itself');
    await only(withProp('media.gallery', 'images', (p) => ({ ...p, max: 0 })), 'media.gallery: its images property takes no pictures.');
    const field = (id: string, more: object) => ({ [id]: { type: 'string', label: id, required: true, ...more } });
    await only(withProp('media.gallery', 'images', (p) => ({ ...p, fields: { ...(p!.fields as object), ...field('caption', { default: '' }) } })), 'media.gallery: its images property is a list whose items have a required caption field that starts empty, which Studio does not fill.');
    expect(await siteThemeProblems(withProp('media.gallery', 'images', (p) => ({ ...p, fields: { ...(p!.fields as object), ...field('caption', { default: 'A picture' }) } })))).toEqual([]);
    await only(withProp('shell.footer', 'contact', (p) => ({ ...p, fields: { ...(p!.fields as object), ...field('note', { default: '' }) } })), 'shell.footer: its contact property is a list whose items have a required note field that starts empty, which Studio does not fill.');
    await only(withProp('intro.page', 'heading', (p) => ({ ...p, maxLength: 79 })), "intro.page: its heading property takes at most 79 characters, and a page's title up to 80.");
    expect(await siteThemeProblems(withProp('intro.page', 'heading', (p) => ({ ...p, maxLength: 80 })))).toEqual([]);
  });

  it('lets a component leave out what Studio fills only when it is there, but not make it something else or require it', async () => {
    expect(await siteThemeProblems(withProp('shell.footer', 'contact', () => undefined))).toEqual([]);
    expect(await siteThemeProblems(withProp('shell.footer', 'tagline', (p) => ({ ...p, type: 'richtext', default: [] })))).toEqual([]);
    await only(withProp('shell.footer', 'contact', () => ({ type: 'string', label: 'Contact', default: '' })), 'shell.footer: its contact property is a string, not a list.');
    await only(withProp('shell.footer', 'tagline', (p) => ({ ...p, type: 'number', default: 0 })), 'shell.footer: its tagline property is a number, not a string or a richtext.');
    await only(withProp('shell.footer', 'tagline', (p) => ({ ...p, required: true })), 'shell.footer: its tagline property is required, and Studio may leave it empty.');
    await only(withProp('shell.footer', 'contact', (p) => ({ ...p, min: 1 })), 'shell.footer: its contact property needs at least 1 items, and Studio may leave it empty.');
  });

  it('names sample text Studio clears that cannot be left empty, and lets it be another kind', async () => {
    for (const [id, want] of Object.entries(BUILDER_COMPONENTS))
      for (const prop of want.cleared ?? []) {
        const theme = withProp(id, prop, () => ({ type: 'string', label: prop, default: 'Sample', required: true }));
        await only(theme, `${id}: its ${prop} property is required, and Studio may leave it empty.`);
      }
    expect(await siteThemeProblems(withProp('content.text', 'heading', (p) => ({ ...p, type: 'richtext', default: [], required: true })))).toEqual([]);
    expect(await siteThemeProblems(withProp('content.text', 'heading', () => undefined))).toEqual([]);
  });

  it('names an intro layout that is not the page title alone', async () => {
    const services = FOUNDATION_PACK.pageLayouts!.find((l) => l.id === 'services')!;
    const single = { rootIds: [services.tree.rootIds[1]], nodes: services.tree.nodes };
    for (const tree of [services.tree, single])
      await only({ ...FOUNDATION_PACK, pageLayouts: FOUNDATION_PACK.pageLayouts!.map((l) => (l.id === 'intro' ? { ...l, tree } : l)) }, 'The intro page layout is not an intro.page alone');
  });
});

describe("Studio's release checks", () => {
  it('name a component that reads a --so-* variable its theme does not define without a fallback, and accept one with', async () => {
    // Without its Make it my own review, which any change to the code ends (below).
    const reading = (css: string) => withComponent('content.text', (c) => ({ ...c, rebuildReview: undefined, source: c.source!.replace('<style>', `<style>\n\t.so-made-up-probe { color: ${css}; }`) }));
    const problems = await releaseProblems(reading('var(--so-made-up)'), process.cwd());
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^Text section .* --so-made-up/);
    expect(await releaseProblems(reading('var(--so-made-up, red)'), process.cwd())).toEqual([]);
  });

  it('name a site kit that names no site type', async () => {
    const theme = { ...FOUNDATION_PACK, siteKits: FOUNDATION_PACK.siteKits!.map((k) => (k.id === 'studio' ? { ...k, siteTypes: undefined } : k)) };
    expect(await releaseProblems(theme, process.cwd())).toEqual(['The Studio site kit (studio) names no site type: give it one or more of SITE_TYPES.']);
    expect(FOUNDATION_PACK.siteKits!.map((k) => [k.id, k.siteTypes])).toEqual([['business', ['business']], ['studio', ['portfolio', 'business']], ['journal', ['publication', 'personal']]]);
  });

  it('name a component whose code reads a property its manifest does not declare', async () => {
    const undeclared = withComponent('content.text', (c) => ({ ...c, rebuildReview: undefined, properties: Object.fromEntries(Object.entries(c.properties).filter(([id]) => id !== 'eyebrow')) }));
    const problems = await releaseProblems(undeclared, process.cwd());
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^Component content\.text: .*eyebrow/);
  });

  it('name a section that changed since its Make it my own review, with the hash to declare, and one Studio never offers', async () => {
    const implementation = (theme: AuthoredPack, id: string) => rebuildRows(theme).find((r) => r.componentId === id)!.implementation;
    const read = implementation(FOUNDATION_PACK, 'content.text');
    const declared = withComponent('content.text', (c) => ({ ...c, rebuildReview: { implementation: read } }));
    expect(await releaseProblems(declared, process.cwd())).toEqual([]);
    // A rule added to the code it was read in, or an option to its contract: someone reads it again.
    const reviewed = (c: ComponentDefinition): ComponentDefinition => ({ ...c, rebuildReview: { implementation: read, refused: 'counts its words, which a design of your own can’t do.' } });
    const restyled = withComponent('content.text', (c) => reviewed({ ...c, source: c.source!.replace('<style>', '<style>\n\t.so-made-up-probe { color: red; }') }));
    expect(implementation(restyled, 'content.text')).not.toBe(read);
    expect(await releaseProblems(restyled, process.cwd())).toEqual([
      `foundation's content.text changed since its rebuildReview: read it again, then declare ${implementation(restyled, 'content.text')}.`
    ]);
    // So does one that is offered, when only its contract changed: a property renamed.
    const relabelled = withComponent('content.text', (c) => ({ ...c, rebuildReview: { implementation: read }, properties: { ...c.properties, heading: { ...c.properties.heading, label: 'Policy title' } } }));
    expect(await releaseProblems(relabelled, process.cwd())).toEqual([expect.stringMatching(/^foundation's content\.text changed since its rebuildReview: /)]);
    const form = withComponent('contact.form', (c) => ({ ...c, rebuildReview: { implementation: implementation(FOUNDATION_PACK, 'contact.form') } }));
    expect(await releaseProblems(form, process.cwd())).toEqual([expect.stringMatching(/^foundation's contact\.form declares a rebuildReview that can't apply: /)]);
  });
});

describe('the releases committed to Studio and the pinned Studio', () => {
  const theme = (id: string, more: Partial<Pick<AuthoredPack, 'license' | 'devOnly'>> = {}) => ({ id, license: 'MIT-0', ...more });
  const foundation = [theme('foundation'), theme('foundation-alt', { devOnly: true })];
  const builder = { ids: ['foundation', 'foundation-alt'], locked: [{ id: 'foundation', devOnly: false }, { id: 'foundation-alt', devOnly: true }] };
  const none = {};

  it('lets a free theme, or a fixture, be listed before Studio lists it, anywhere after its default', () => {
    expect(bundledListProblems([...foundation, theme('harbor')], { published: [theme('studio', { license: 'Proprietary' })] }, builder)).toEqual([]);
    expect(bundledListProblems([theme('foundation'), theme('harbor'), theme('fixture-two', { devOnly: true }), foundation[1]], none, builder)).toEqual([]);
  });

  it('lets a theme committed to Studio be published as well, as the same theme', () => {
    expect(bundledListProblems(foundation, { published: [foundation[0], theme('studio')], inProgress: [theme('harbor')] }, builder)).toEqual([]);
  });

  it('refuses a theme committed to Studio that is not MIT-0, a duplicate ID and a fixture that is published or in progress', () => {
    expect(bundledListProblems([...foundation, theme('harbor', { license: 'Proprietary' })], none, builder)).toEqual(['harbor is committed to Studio under the licence "Proprietary": a release committed to Studio is MIT-0.']);
    expect(bundledListProblems([theme('foundation'), theme('foundation-alt', { devOnly: true, license: 'Proprietary' })], none, builder)).toEqual(['foundation-alt is committed to Studio under the licence "Proprietary": a release committed to Studio is MIT-0.']);
    const twice = ['More than one theme has the ID "foundation".'];
    // Another theme under the same ID, published or in progress, the same theme in progress as well, or listed twice.
    expect(bundledListProblems(foundation, { published: [theme('foundation')] }, builder)).toEqual(twice);
    expect(bundledListProblems(foundation, { inProgress: [theme('foundation')] }, builder)).toEqual(twice);
    expect(bundledListProblems(foundation, { published: [foundation[0]], inProgress: [foundation[0]] }, builder)).toEqual(twice);
    expect(bundledListProblems(foundation, { inProgress: [foundation[0]] }, builder)).toEqual(twice);
    expect(bundledListProblems(foundation, { published: [foundation[0], foundation[0]] }, builder)).toEqual(twice);
    expect(bundledListProblems([...foundation, foundation[0]], none, builder)).toEqual(twice);
    const fixture = 'is a development fixture, so it is in BUNDLED_THEMES alone, never published or in progress.';
    expect(bundledListProblems(foundation, { published: [theme('studio', { devOnly: true })] }, builder)).toEqual([`studio ${fixture}`]);
    expect(bundledListProblems(foundation, { inProgress: [theme('studio', { devOnly: true })] }, builder)).toEqual([`studio ${fixture}`]);
    expect(bundledListProblems(foundation, { published: [foundation[1]] }, builder)).toEqual([`foundation-alt ${fixture}`]);
  });

  it('refuses to drop a release Studio commits, change its standing, or start new sites with another', () => {
    expect(bundledListProblems([theme('foundation')], none, builder)).toEqual(['The pinned Studio commits a release of foundation-alt, which is not in BUNDLED_THEMES.']);
    expect(bundledListProblems([theme('foundation'), theme('foundation-alt')], none, builder)).toEqual(['foundation-alt is not a development fixture here, and the pinned Studio locks it as one.']);
    expect(bundledListProblems([theme('foundation', { devOnly: true }), foundation[1]], none, builder)).toEqual(['foundation is a development fixture here, and the pinned Studio locks it as a theme that is not.']);
    expect(bundledListProblems([theme('harbor'), ...foundation], none, builder)).toEqual([
      'The pinned Studio starts new sites with foundation, so it must be the first theme in BUNDLED_THEMES that is not a development fixture (it is harbor).'
    ]);
    // Studio's default is the first it lists that is not a fixture.
    const fixtureFirst = { ids: ['foundation-alt', 'foundation'], locked: builder.locked };
    expect(bundledListProblems([foundation[1], theme('foundation')], none, fixtureFirst)).toEqual([]);
    expect(bundledListProblems([theme('harbor'), ...foundation], none, fixtureFirst)).toHaveLength(1);
  });

  it("refuses a Studio whose bundled list and locked releases don't agree", () => {
    expect(bundledListProblems([...foundation, theme('harbor')], none, { ids: [...builder.ids, 'harbor'], locked: builder.locked })).toEqual([
      'The pinned Studio lists harbor among its bundled packs (src/catalogue/pack.ts) but locks no release of it (scripts/packs/locked-releases.ts).'
    ]);
    expect(bundledListProblems([...foundation, theme('harbor')], none, { ids: builder.ids, locked: [...builder.locked, { id: 'harbor', devOnly: false }] })).toEqual([
      'The pinned Studio locks a release of harbor (scripts/packs/locked-releases.ts) but does not list it among its bundled packs (src/catalogue/pack.ts).'
    ]);
  });
});

describe('the check of what a bundled theme imports', () => {
  /** A repository of these files; a value `{ link }` is a link to that path, relative to the root. */
  const tree = (files: Record<string, string | { link: string }>) => {
    const root = temp('so-imports-');
    for (const [path, value] of Object.entries(files)) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      if (typeof value === 'string') writeFileSync(join(root, path), value);
      else symlinkSync(join(root, value.link), join(root, path));
    }
    return root;
  };
  const base = {
    'themes/bundled.ts': "import { HARBOR } from './harbor';\nexport const BUNDLED_THEMES = [HARBOR];\n",
    'themes/harbor/index.ts':
      "import type { AuthoredPack } from '@catalogue/pack';\nimport { join } from 'node:path';\nimport { label } from '../../shared/label.js';\nimport { parts } from './parts';\nexport const HARBOR = { id: 'harbor', label, parts, join } as unknown as AuthoredPack;\n",
    'themes/harbor/components/hero.split/HeroSplit.svelte': '<section></section>\n',
    'themes/harbor/media/hero.jpg': 'jpeg',
    'themes/harbor/parts/index.tsx': "export const parts = [];\n",
    'themes/harbor/shared': { link: 'shared' },
    'themes/studio/media/hero.jpg': 'jpeg',
    'shared/label.ts': "export const label = 'Harbor';\n",
    'catalogue/notes.ts': "export const notes = 'Not a theme';\n",
    'themes/index.ts': "export * from './bundled';\nexport * from './studio';\n",
    'themes/studio/index.ts': "export const STUDIO = { id: 'studio' };\n",
    'themes/studio/components/hero.split/HeroSplit.svelte': '<section class="studio"></section>\n'
  };
  const font = { name: 'Harbor Sans', family: 'Harbor Sans', css: '@harbor/sans/index.css', noticeFile: '@harbor/sans/OFL.txt' };
  const fontFiles = (url: string) => ({
    'node_modules/@harbor/sans/index.css': `@font-face { font-family: 'Harbor Sans'; font-style: normal; font-weight: 400; src: url(${url}) format('woff2'); }\n`,
    'node_modules/@harbor/sans/OFL.txt': 'Open Font License',
    'node_modules/@harbor/sans/files/harbor-sans.woff2': 'woff2',
    'themes/studio/fonts/studio-sans.woff2': 'woff2',
    'themes/studio/fonts/OFL.txt': 'Studio licence'
  });
  const problems = (files: Record<string, string | { link: string }>, media: string[] = ['themes/harbor/media/hero.jpg'], fonts: object[] = []) => {
    const root = tree({ ...base, ...fontFiles('./files/harbor-sans.woff2'), ...files });
    const pictures = media.map((src, i) => ({ id: `photo-${i + 1}`, src: join(root, src) }));
    return bundledImportProblems(root, [{ id: 'harbor', media: pictures, fonts: fonts as never }], ['@themes/', '@builder/']);
  };

  it('accepts imports and links inside the bundled themes and shared/, written with .js or not or naming a folder, and Studio’s own aliases', () => {
    expect(problems({})).toEqual([]);
    expect(problems({}, undefined, [font])).toEqual([]);
    // Installed packages are not the theme's own files.
    expect(problems({ 'themes/harbor/node_modules': { link: 'themes/studio' } })).toEqual([]);
  });

  it('names a theme that is not bundled reached by any import, the list of those themes, a file outside the themes, an alias of ours and a missing file', () => {
    const studio = 'themes/studio/index.ts, in studio, which is not a bundled theme';
    expect(problems({ 'shared/label.ts': "export { STUDIO as label } from '../themes/studio';\n" })).toEqual([`shared/label.ts imports ../themes/studio: ${studio}.`]);
    expect(problems({ 'shared/label.ts': "export * as label from '../themes/studio/index.js';\n" })).toEqual([`shared/label.ts imports ../themes/studio/index.js: ${studio}.`]);
    expect(problems({ 'shared/label.ts': "export type Label = import('../themes/studio').Studio;\nexport const label = 'Harbor';\n" })).toEqual([`shared/label.ts imports ../themes/studio: ${studio}.`]);
    expect(problems({ 'themes/bundled.ts': "import { THEMES } from './index';\nexport const BUNDLED_THEMES = THEMES;\n" })).toEqual(['themes/bundled.ts imports ./index: themes/index.ts, which lists the themes that are not bundled.']);
    expect(problems({ 'shared/label.ts': "export { notes as label } from '../catalogue/notes';\n" })).toEqual(['shared/label.ts imports ../catalogue/notes: catalogue/notes.ts, outside the bundled themes and shared/.']);
    expect(problems({ 'shared/label.ts': "import { STUDIO } from '@themes/studio';\nexport const label = STUDIO.id;\n" })).toEqual(['shared/label.ts imports @themes/studio through @themes/*, an alias Studio does not have.']);
    expect(problems({ 'shared/label.ts': "export const label = await import('./gone');\n" })).toEqual(['shared/label.ts imports ./gone, which is not there.']);
    expect(problems({ 'shared/label.ts': "import studio = require('../themes/studio');\nexport const label = studio;\n" })).toEqual([`shared/label.ts imports ../themes/studio: ${studio}.`]);
    expect(problems({ 'shared/label.ts': "export const label = require('../themes/studio');\n" })).toEqual([`shared/label.ts imports ../themes/studio: ${studio}.`]);
  });

  it('names an import whose path is worked out as it runs, a link to another theme’s file, and another theme’s sample picture', () => {
    const computed = 'shared/label.ts imports a module whose path is worked out as it runs, which this check cannot follow.';
    expect(problems({ 'shared/label.ts': "const which = 'studio';\nexport const label = await import(`../themes/${which}`);\n" })).toEqual([computed]);
    expect(problems({ 'shared/label.ts': "export { label } from './loader.cjs';\n", 'shared/loader.cjs': "const which = '../themes/studio';\nmodule.exports = require(which);\n" })).toEqual([
      'shared/loader.cjs imports a module whose path is worked out as it runs, which this check cannot follow.'
    ]);
    expect(problems({ 'shared/label.ts': "import { createRequire } from 'node:module';\nconst require = createRequire(import.meta.url);\nconst which = '../themes/studio';\nexport const label = require(which);\n" })).toEqual([computed]);
    expect(problems({ 'shared/label.ts': "import * as mod from 'node:module';\nconst { ['createRequire']: make } = mod;\nexport const label = make(import.meta.url)('../themes/studio');\n" })).toEqual([computed]);
    // A function of a file's own named require is strictly a computed load too: the check can't tell it from Node's.
    expect(problems({ 'shared/label.ts': "const { require } = { require: (n: string) => n };\nconst which = 'x';\nexport const label = require(which);\n" })).toEqual([computed]);
    expect(problems({ 'themes/harbor/components/hero.split/HeroSplit.svelte': { link: 'themes/studio/components/hero.split/HeroSplit.svelte' } })).toEqual([
      'themes/harbor/components/hero.split/HeroSplit.svelte is a link to themes/studio/components/hero.split/HeroSplit.svelte, in studio, which is not a bundled theme.'
    ]);
    expect(problems({ 'themes/harbor/.cache': { link: 'themes/studio' } })).toEqual(['themes/harbor/.cache is a link to themes/studio, outside the bundled themes and shared/.']);
    expect(problems({ 'shared/media': { link: 'themes/studio/media' } }, ['themes/harbor/media/hero.jpg', 'shared/media/hero.jpg'])).toEqual([
      "harbor's sample picture photo-2 is themes/studio/media/hero.jpg, in studio, which is not a bundled theme.",
      'shared/media is a link to themes/studio/media, in studio, which is not a bundled theme.'
    ]);
    expect(problems({}, ['themes/harbor/media/gone.jpg'])[0]).toMatch(/^harbor's sample picture photo-1 is .*gone\.jpg, which is not there\.$/);
  });

  it('names a font whose files are another theme’s', () => {
    expect(problems(fontFiles('../../../themes/studio/fonts/studio-sans.woff2'), undefined, [font])).toEqual([
      "harbor's font Harbor Sans reads themes/studio/fonts/studio-sans.woff2, in studio, which is not a bundled theme."
    ]);
    expect(problems({ 'node_modules/@harbor/sans/files/harbor-sans.woff2': { link: 'themes/studio/fonts/studio-sans.woff2' } }, undefined, [font])).toEqual([
      "harbor's font Harbor Sans reads themes/studio/fonts/studio-sans.woff2, in studio, which is not a bundled theme."
    ]);
    expect(problems({}, undefined, [{ ...font, noticeFile: '../themes/studio/fonts/OFL.txt' }])).toEqual([
      "harbor's font Harbor Sans reads themes/studio/fonts/OFL.txt, in studio, which is not a bundled theme."
    ]);
    expect(problems({}, undefined, [{ ...font, css: '@harbor/serif/index.css' }])[0]).toMatch(/^harbor's font Harbor Sans cannot be read: @harbor\/serif\/index\.css is not installed/);
  });
});
