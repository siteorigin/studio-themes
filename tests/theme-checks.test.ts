/**
 * The checks every theme is held to (helpers/theme-checks.ts) catch what they are for: a theme made broken on
 * purpose, one fault for each check, is made into a release and loaded as the app loads it, and every check fails it
 * with problems naming the theme and the fault. A check that passed this theme would pass a broken one in the suite.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ComponentDefinition, ProjectState } from '@shared/types';
import type { AuthoredPack, ThemePack } from '@catalogue/pack';
import { createPack } from '@catalogue/dsl';
import { kitPage, pageLayout, pattern, siteKit, styleVariation } from '@catalogue/content-dsl';
import type { ContentBuilder } from '@catalogue/content-dsl';
import { listThemes, registerPacks } from '@catalogue/index';
import { FIELD_NAME_SOURCE } from '@shared/form-contract';
import { FOUNDATION_PACK } from '@themes/index';
import { loadedRelease } from './helpers/release';
import { createStarterState } from '@catalogue/starters';
import { generateProject } from '@generator/index';
import { validateState } from '@pipeline/validate';
import { kitHealthProblems, kitStartProblems, kitStarts, NEW_SITE_NAME, newSiteHealth, releaseKitHealthProblems, THEME_WARNINGS, withOnly } from '../shared/kit-health';
import { descriptionProblems, formProblems, kitProblems, layoutProblems, patternProblems, sampleDefaultProblems, variationProblems } from './helpers/theme-checks';

// Releases encode their sample pictures with sharp; the stand-in makes the same files without the native library.
vi.mock('sharp', () => import('./helpers/sharp-stand-in'));

const BROKEN = 'broken-fixture';

/**
 * Buttons with a label and nowhere to go, which the site leaves out and the editor flags: one of the tree's own, and
 * one of a component's (which Studio's check reads only in its bundled sections, so the themes' naming finds it).
 */
const nowhere = (b: ContentBuilder) => [
  b.el('nowhere', 'div', { styles: { 'base:focus': { zIndex: 1 } } }, [b.link('nowhere-button', { type: 'none', target: '' }, 'Go nowhere', 'primary')]),
  b.place('hero.split', { primaryLabel: 'Start nowhere', primaryLink: { type: 'none', target: '' } })
];

/** Foundation's components with one fault each in two of them: a form without its contract, an empty sample default. */
function broken(def: ComponentDefinition): ComponentDefinition {
  // The same code, spaced otherwise: it still works, but the editor no longer recognises how it names its fields.
  if (def.componentId === 'contact.form') return { ...def, source: def.source!.replace(FIELD_NAME_SOURCE, FIELD_NAME_SOURCE.replace('function fieldName(', 'function fieldName (')) };
  if (def.componentId === 'content.steps') {
    const properties = structuredClone(def.properties);
    Object.assign(properties.actionLabel, { default: '', sampleDefault: true });
    return { ...def, properties };
  }
  // A description with no picture, in a manifest's default and in the code's.
  if (def.componentId === 'content.media') {
    const properties = structuredClone(def.properties);
    Object.assign(properties.image, { default: { assetId: null, alt: 'A manifest description' } });
    return { ...def, properties, source: def.source!.replace("image = { src: null, alt: '' }", "image = { src: null, alt: 'A code description' }") };
  }
  // The same in a list's item, written with no asset ID at all.
  if (def.componentId === 'tabs.showcase') {
    const properties = structuredClone(def.properties);
    const [first] = (properties.tabs as { default: Array<Record<string, unknown>> }).default;
    first.image = { alt: 'A list description' };
    return { ...def, properties };
  }
  return def;
}

/** A one-page kit for the Project health check, its header and footer Foundation's with nothing else in them. */
const healthKit = (id: string, description: string, home: (b: ContentBuilder) => ReturnType<ContentBuilder['place']>[]) =>
  siteKit(
    { id, name: id, description, pages: [kitPage({ key: 'home', title: 'Home', route: '/' }, home)] },
    { header: (b) => [b.place('shell.header', { siteName: '{siteName}' })], footer: (b) => [b.place('shell.footer', { siteName: '{siteName}' })] }
  );

/** Every warning that fails a kit, written out here so that a code dropped from THEME_WARNINGS fails these tests. */
const FAILING_WARNINGS = [
  'CONTAINER_COLLAPSE',
  'EMPTY_HEADING',
  'HEADING_LEVEL_SKIP',
  'HEADING_MISSING_H1',
  'HEADING_MULTIPLE_H1',
  'LAYOUT_ABSOLUTE_UNANCHORED',
  'LAYOUT_SPAN_OVERFLOW',
  'LAYOUT_STICKY_CLIPPED'
];

/** Every error and warning Studio's validator gives a site, by code. */
const reported = (s: ProjectState) => validateState(s).filter((d) => d.severity !== 'info').map((d) => d.code).sort();

/**
 * A kit with no error and every warning that is the theme's to answer for (FAILING_WARNINGS), each once: a home page with
 * the faults of a heading outline and of a layout, and a page with no title. Its form is the owner's to connect.
 */
const misbuiltKit = siteKit(
  {
    id: 'misbuilt',
    name: 'Misbuilt',
    description: 'A site whose headings and layout are wrong as it opens.',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/' }, (b) => [
        b.text('title', 'h1', 'Repairs and restoration'),
        b.text('skipped', 'h3', 'What a repair costs'),
        b.text('second-title', 'h1', 'Another title'),
        b.text('no-words', 'h2', ''),
        b.el('row', 'div', { styles: { base: { layout: 'row' } } }, [b.el('collapsing', 'div', { styles: { base: { containerType: 'inline-size' } } }, [b.text('squeezed', 'p', 'Words with no room.')])]),
        b.el('clips', 'div', { styles: { base: { overflow: 'hidden' } } }, [b.el('stuck', 'div', { styles: { base: { position: 'sticky', top: '0' } } }, [b.text('stuck-words', 'p', 'Words that should stay in view.')])]),
        b.el('loose', 'div', { styles: { base: { position: 'absolute', top: '0' } } }, [b.text('loose-words', 'p', 'Words placed against the page.')]),
        b.el('two-columns', 'div', { styles: { base: { layout: 'grid', columns: 2 } } }, [b.el('three-wide', 'div', { styles: { base: { columnSpan: 3 } } }, [b.text('wide-words', 'p', 'Words wider than their grid.')])])
      ]),
      kitPage({ key: 'contact', title: 'Contact', route: '/contact/' }, (b) => [b.text('untitled', 'h2', 'Write to us')]),
      kitPage({ key: 'quote', title: 'Quote', route: '/quote/' }, (b) => [b.place('contact.form', { headingLevel: 'h1', provider: 'endpoint', endpoint: '' })])
    ]
  },
  { header: (b) => [b.place('shell.header', { siteName: '{siteName}' })], footer: (b) => [b.place('shell.footer', { siteName: '{siteName}' })] }
);

/** Foundation's components and tokens, under another ID, with content of its own that is broken in every kind. */
function brokenTheme(): AuthoredPack {
  const { components, pageLayouts: _l, patterns: _p, siteKits: _k, styleVariations: _v, collectionLayouts: _c, media: _m, defaults: _d, switchFamily: _f, ...meta } = FOUNDATION_PACK;
  const pack = createPack({
    ...meta,
    id: BROKEN,
    name: 'Broken (test fixture)',
    description: 'A theme with one fault for each check every theme is held to.',
    devOnly: true,
    pageLayouts: [pageLayout({ id: 'stranded', name: 'Stranded', description: 'A button to nowhere.', category: 'other' }, nowhere)],
    patterns: [pattern({ id: 'stranded', name: 'Stranded', description: 'A button to nowhere.', category: 'content' }, nowhere)],
    styleVariations: [
      // Readable alone: it fails only beside the unreadable one.
      styleVariation({ id: 'warm', name: 'Warm', description: 'Another accent.', tokens: { 'color.accent': '#e5a060' } }),
      // Text the colour of the page, in a font the theme does not ship.
      styleVariation({ id: 'unreadable', name: 'Unreadable', description: 'Text on its own colour.', tokens: { 'color.text': '#f8f3ea', 'font.body': "'Unshipped Sans', sans-serif" } }),
      // Foundation's own accent and background: the default look under another name.
      styleVariation({ id: 'restated', name: 'Restated', description: 'The theme’s own look again.', tokens: { 'color.accent': '#d3a25a', 'color.background': '#f8f3ea' } }),
      // No tokens at all: the default look too.
      styleVariation({ id: 'empty', name: 'Empty', description: 'Nothing of its own.', tokens: {} })
    ],
    siteKits: [
      siteKit(
        { id: 'stranded', name: 'Stranded', description: 'A home page with a button to nowhere.', pages: [kitPage({ key: 'home', title: 'Home', route: '/' }, nowhere)] },
        { header: (b) => [b.place('shell.header', { siteName: '{siteName}' })], footer: (b) => [b.place('shell.footer', { siteName: '{siteName}' })] }
      ),
      // A site that generates, with a binding Studio's Project health refuses: a page has no properties to show.
      // and a link to a section no page has, which only the whole of Project health (its section links) reports.
      healthKit('bad-binding', 'A heading bound to a property no page has.', (b) => [
        b.text('title', 'h1', 'Repairs and restoration'),
        b.place('intro.page', { heading: { $prop: 'missingHeading' } }),
        b.el('onward', 'div', {}, [b.link('to-nowhere', { type: 'anchor', target: 'no-such-section' }, 'Read on', 'primary')])
      ]),
      // A clean site whose one finding is the owner's setup: a contact form that sends nowhere until they say where.
      healthKit('setup-only', 'A contact form with no destination yet.', (b) => [b.place('contact.form', { headingLevel: 'h1', provider: 'endpoint', endpoint: '' })]),
      misbuiltKit
    ]
  });
  return pack.define(components.map((d) => pack.adopt(broken(d))));
}

const theme = brokenTheme();
const previous = listThemes();
const root = mkdtempSync(join(tmpdir(), 'so-broken-'));
let loaded: ThemePack;
beforeAll(async () => {
  loaded = await loadedRelease(theme, root);
  registerPacks([loaded]);
});
afterAll(() => {
  registerPacks(previous);
  rmSync(root, { recursive: true, force: true });
});

/** Every problem names the theme, and among them is each fault named. */
function expectFaults(problems: string[], ...faults: string[]): void {
  expect(problems.length).toBeGreaterThan(0);
  for (const p of problems) expect(p.startsWith(`${BROKEN}: `), p).toBe(true);
  for (const fault of faults) expect(problems.some((p) => p.includes(fault)), `${fault} in\n${problems.join('\n')}`).toBe(true);
}

describe('a broken theme', () => {
  it('fails the layout check', () => {
    expectFaults(layoutProblems(BROKEN, loaded.pageLayouts!), `${BROKEN}: the stranded layout: /layout-under-test/: `, `${BROKEN}: the stranded layout on a site without its pages: `, '"Go nowhere" goes nowhere', `${BROKEN}.hero.split.primaryLabel "Start nowhere" has no link`, 'STYLE_STATE_PROPERTY');
  });

  it('fails the pattern check', () => {
    expectFaults(patternProblems(BROKEN, loaded.patterns!), `${BROKEN}: the stranded pattern: /: `, '"Go nowhere" goes nowhere', 'primaryLabel "Start nowhere" has no link', 'STYLE_STATE_PROPERTY');
  });

  it('fails the variation check, alone and over another', () => {
    expectFaults(
      variationProblems(loaded, loaded.styleVariations!),
      `${BROKEN}: the unreadable variation: `,
      'sets font.body to a font the theme does not ship',
      `${BROKEN}: the unreadable variation over warm: Text on the page (#f8f3ea on #f8f3ea) reads 1.00, needs 4.5`,
      `${BROKEN}: the restated variation: looks exactly like the theme’s own`,
      `${BROKEN}: the empty variation: looks exactly like the theme’s own`
    );
    expect(variationProblems(loaded, loaded.styleVariations!).filter((p) => p.includes('warm variation'))).toEqual([]);
  });

  it('fails the kit check, with and without sample pictures', () => {
    const problems = kitProblems(loaded);
    for (const run of ['with', 'without'])
      expectFaults(
        problems.filter((p) => p.startsWith(`${BROKEN}: the stranded kit ${run} sample pictures: `)),
        '"Go nowhere" goes nowhere',
        'primaryLabel "Start nowhere" has no link',
        'STYLE_STATE_PROPERTY'
      );
  });

  it.each([true, false])('fails a kit whose new site generates but starts with an error in Project health, sample pictures %s', (samples) => {
    const run = `${BROKEN}: the bad-binding kit ${samples ? 'with' : 'without'} sample pictures: `;
    const s = createStarterState('bad-binding', NEW_SITE_NAME, samples, BROKEN);
    expect(generateProject(s).has('src/routes/+page.svelte')).toBe(true);
    const problems = kitProblems(loaded).filter((p) => p.startsWith(run));
    const binding = expect.stringMatching(new RegExp(`^${run}reports BINDING_SCOPE \\(page /, ${BROKEN}\\.intro\\.page #[\\w-]+\\): Home: `));
    const section = expect.stringMatching(new RegExp(`^${run}reports LINK_SECTION_MISSING \\(page /, #[\\w-]+\\): .*#no-such-section`));
    expect(problems.filter((p) => p.includes(' reports '))).toEqual([section, binding]);
    expect(kitHealthProblems(loaded, [{ id: 'bad-binding' }]).filter((p) => p.startsWith(run))).toEqual([section, binding]);
  });

  it.each([true, false])('fails a kit whose new site starts with a warning about its headings or layout, sample pictures %s', (samples) => {
    const run = `${BROKEN}: the misbuilt kit ${samples ? 'with' : 'without'} sample pictures: `;
    const s = createStarterState('misbuilt', NEW_SITE_NAME, samples, BROKEN);
    const { problems, warnings } = newSiteHealth(s);
    // Each code on the list is one the pinned Studio gives, as a warning: a code it renames is found here.
    expect([...THEME_WARNINGS].sort()).toEqual(FAILING_WARNINGS);
    expect(problems.map((d) => d.severity)).toEqual(problems.map(() => 'warning'));
    expect(problems.map((d) => d.code).sort()).toEqual(FAILING_WARNINGS);
    // Nothing Studio reports is lost between the two.
    expect([...problems, ...warnings].map((d) => d.code).sort()).toEqual(reported(s));
    // The form that sends nowhere yet is still the owner's.
    expect(warnings.map((d) => d.code)).toContain('FORM_UNCONNECTED');
    const lines = kitHealthProblems(loaded, [{ id: 'misbuilt' }]).filter((p) => p.startsWith(run));
    expect(lines).toHaveLength(FAILING_WARNINGS.length);
    // The kit, the place and Studio's message, whole.
    for (const d of problems) expect(lines.filter((p) => p.startsWith(`${run}reports ${d.code} (page /`) && p.endsWith(`): ${d.message}`)), d.code).toHaveLength(1);
    expect(lines).toContainEqual(expect.stringMatching(new RegExp(`^${run}reports HEADING_LEVEL_SKIP \\(page /, #[\\w-]+\\): Home: “What a repair costs” is a Heading 3 right after a Heading 1`)));
    expect(lines).toContainEqual(expect.stringMatching(new RegExp(`^${run}reports HEADING_MISSING_H1 \\(page /contact/[^)]*\\): Contact: no heading is a Heading 1`)));
    expect(lines).toContainEqual(expect.stringMatching(new RegExp(`^${run}reports CONTAINER_COLLAPSE \\(page /, #`)));
    // The tests' own check finds the same, on a site of its own with other element IDs.
    const named = (found: string[]) => found.map((p) => p.replace(/\bn_\w+/g, 'n_'));
    expect(named(kitProblems(loaded).filter((p) => p.startsWith(`${run}reports `)))).toEqual(named(lines));
  });

  it.each([true, false])('passes a kit whose new site has only its owner’s setup to do, sample pictures %s', (samples) => {
    const s = createStarterState('setup-only', NEW_SITE_NAME, samples, BROKEN);
    const { problems, warnings } = newSiteHealth(s);
    expect(problems).toEqual([]);
    expect(warnings.map((d) => d.code)).toContain('FORM_UNCONNECTED');
    expect(warnings.map((d) => d.code).sort()).toEqual(reported(s));
    expect(kitProblems(loaded).filter((p) => p.includes('the setup-only kit'))).toEqual([]);
    expect(kitHealthProblems(loaded, [{ id: 'setup-only' }])).toEqual([]);
  });

  it('checks the kits of a release on disk as a release build does, and puts the registered themes back', async () => {
    const problems = await releaseKitHealthProblems(join(root, BROKEN), root);
    for (const run of ['with', 'without']) {
      expectFaults(problems.filter((p) => p.startsWith(`${BROKEN}: the bad-binding kit ${run} `)), `${run} sample pictures: reports BINDING_SCOPE (page /, ${BROKEN}.intro.page #`, `${run} sample pictures: reports LINK_SECTION_MISSING (page /, #`);
      expectFaults(problems.filter((p) => p.startsWith(`${BROKEN}: the stranded kit ${run} `)), `${run} sample pictures: reports STYLE_STATE_PROPERTY (page /`);
      expectFaults(problems.filter((p) => p.startsWith(`${BROKEN}: the misbuilt kit ${run} `)), ...FAILING_WARNINGS.map((code) => `${run} sample pictures: reports ${code} (page /`));
    }
    expect(problems.filter((p) => p.includes('setup-only'))).toEqual([]);
    expect(listThemes()).toEqual([loaded]);
    expect(listThemes()[0]).toBe(loaded);
  });

  it('reports a kit the release does not offer, rather than checking another', () => {
    expectFaults(kitHealthProblems(loaded, [{ id: 'missing-kit' }]), `${BROKEN}: the missing-kit kit with sample pictures: threw `, `${BROKEN}: the missing-kit kit without sample pictures: threw `);
    // Studio's blank site is made from no kit, and is not taken for one.
    expectFaults(kitHealthProblems(loaded, [{ id: 'blank' }]), `${BROKEN}: the blank kit with sample pictures: records the starter kit as `, `${BROKEN}: the blank kit without sample pictures: records the starter kit as `);
  });

  it('checks a kit on the release it was given, not another registered under its ID', () => {
    registerPacks([{ ...loaded }]);
    try {
      expect(kitStarts(loaded, [{ id: 'setup-only' }]).map((k) => k.wrong)).toEqual([true, false].map(() => `made a site on another release of ${BROKEN} than the one checked`));
    } finally {
      registerPacks([loaded]);
    }
  });

  it('checks a kit with its release registered alone, and puts the registered themes back', () => {
    const other = { ...loaded, id: 'another-theme' };
    registerPacks([other, loaded]);
    try {
      const seen: string[][] = [];
      withOnly(loaded, () => seen.push(listThemes().map((t) => t.id)));
      expect(seen).toEqual([[BROKEN]]);
      expect(kitHealthProblems(loaded, [{ id: 'setup-only' }])).toEqual([]);
      expect(listThemes()).toEqual([other, loaded]);
      // Beside the others, as the themes are registered.
      expectFaults(kitStartProblems(loaded, [{ id: 'bad-binding' }]), 'reports BINDING_SCOPE', 'reports LINK_SECTION_MISSING');
      expectFaults(kitStartProblems(loaded, [{ id: 'misbuilt' }]), ...FAILING_WARNINGS.map((code) => `reports ${code} (page /`));
      expect(listThemes()).toEqual([other, loaded]);
    } finally {
      registerPacks([loaded]);
    }
  });

  it('fails the form check', () => {
    expectFaults(formProblems(theme), `${BROKEN}: contact.form: fails namesFormFields`);
    expect(formProblems(theme).filter((p) => p.includes('compiles'))).toEqual([]);
    expect(formProblems(theme).some((p) => p.includes('block.signup'))).toBe(false);
  });

  it('fails the sample-default check', () => {
    expectFaults(sampleDefaultProblems(theme), `${BROKEN}: content.steps: actionLabel marks an empty default`);
  });

  it('fails the image-description check', () => {
    expectFaults(descriptionProblems(theme), 'its manifest.properties.image.default describes no picture: "A manifest description"', 'its code describes no picture: "A code description"', 'its manifest.properties.tabs.default[0].image describes no picture: "A list description"');
  });

  it('is reported, not checked on another theme, when it is not registered', () => {
    // Another theme loaded in its place, which a site asked for on an unknown theme would quietly fall back to.
    registerPacks([{ ...loaded, id: 'stand-in' }]);
    try {
      expectFaults(layoutProblems(BROKEN, loaded.pageLayouts!), `the theme ${BROKEN} is not registered`);
    } finally {
      registerPacks([loaded]);
    }
  });
});
