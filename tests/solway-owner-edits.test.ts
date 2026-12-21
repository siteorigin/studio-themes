/**
 * Solway after an owner's edit (siteorigin/studio-themes#296), rendered on the server with the site's runtime stood
 * in for. A physiotherapist who writes a fee's length as a range or in hours keeps a fees walk that draws only the
 * lengths it can measure, and two visits drawn to the length each takes; a therapist who clears the start of the
 * unfinished sentence gets stage titles that stand on their own; the width controls a placement offers are only those
 * its layout reads; a fee renamed or repriced once changes on every page that lists it, and no other words name it; and
 * a form not yet connected still says what to leave out of a message.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compile } from 'svelte/compiler';
import { render } from 'svelte/server';
import type { Component } from 'svelte';
import type { ComponentDefinition, InstanceNode, ProjectState } from '@shared/types';
import { listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { documentMarkdown } from '@generator/llms';
import { handleShown, offeredVariables } from '@shared/part-variables';
import { connectedListItems } from '@generator/collection-loops';
import { validateState } from '@pipeline/validate';
import { SOLWAY_PACK } from '@themes/solway/index';
import { loadedRelease } from './helpers/release';

// Releases encode their sample pictures with sharp; the stand-in makes the same files without the native library.
vi.mock('sharp', () => import('./helpers/sharp-stand-in'));

const MODULES = {
  'util.js': `export const has = (v) => (typeof v === 'string' ? v.trim() !== '' : Array.isArray(v) ? v.length > 0 : !!v && v.type !== 'none'); export const isDate = () => false; export const filterCategories = () => []; export const filterKey = String;`,
  // What the form asks of the site around it.
  'app.js': `export const resolve = (path) => path; export const page = { url: new URL('https://practice.example/contact/') }; export const afterNavigate = () => {};`,
  'visitor-text.js': `export const visitorText = () => () => new Proxy({}, { get: (_, key) => String(key) }); export const fill = String;`,
  'site-address.js': `export const siteAddress = () => '';`,
  'search-history.js': `export const rememberSearch = () => () => {};`
};
const RICH = `<script>let { value, class: c } = $props();</script><div class={c}>{JSON.stringify(value)}</div>`;
const NOTHING = `<script>let props = $props();</script>`;
const LINK = `<script>let { children, link, appearance, class: c } = $props();</script><a href={link?.href ?? link?.target ?? '/next/'}>{@render children?.()}</a>`;

let dir: string;
const server = (source: string) => compile(source, { generate: 'server', runes: true }).js.code;

beforeAll(() => {
  mkdirSync(resolve('.tmp'), { recursive: true });
  dir = mkdtempSync(join(resolve('.tmp'), 'solway-owner-edits-'));
  for (const [name, code] of Object.entries(MODULES)) writeFileSync(join(dir, name), code);
  for (const [name, source] of [['Link', LINK], ['RichText', RICH], ['Turnstile', NOTHING], ['Icon', NOTHING]]) writeFileSync(join(dir, `${name}.js`), server(source));
});
afterAll(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

const definition = (componentId: string) => SOLWAY_PACK.components.find((c) => c.componentId === componentId)! as ComponentDefinition & { source: string };

async function component(componentId: string): Promise<Component<Record<string, unknown>>> {
  const code = server(definition(componentId).source)
    .replace(/(['"])\.\.\/runtime\/([\w-]+)\.svelte\1/g, "'./$2.js'")
    .replace(/(['"])\.\.\/runtime\/([\w.-]+\.js)\1/g, "'./$2'")
    .replace(/(['"])\$app\/\w+\1/g, "'./app.js'");
  const file = join(dir, `${componentId}.js`);
  writeFileSync(file, code);
  return (await import(/* @vite-ignore */ pathToFileURL(file).href)).default;
}

type Fixture = { props: Record<string, unknown>; variants?: Record<string, string> };
const fixture = (componentId: string, name: string): Fixture =>
  JSON.parse(readFileSync(resolve('themes/solway/components', componentId, 'fixtures.json'), 'utf8'))[name];

/** The page as drawn, with a fixture's variant choices passed as the generator passes them. */
async function draw(componentId: string, { props, variants = {} }: Fixture): Promise<string> {
  const variantProps = Object.fromEntries(Object.entries(variants).map(([axis, option]) => [`variant_${axis}`, option]));
  return render(await component(componentId), { props: { ...props, ...variantProps } }).body.replace(/<!--[\s\S]*?-->/g, '');
}

/** Each fee row of a drawn walk: its length as written, the shared word after it, whether it has a line, and the share of the longest it is drawn at. */
function walkRows(html: string) {
  return [...html.matchAll(/<li class="walk__fee[^"]*">([\s\S]*?)<\/li>/g)].map(([, row]) => {
    const [, minutes, word] = /<span class="walk__minutes[^"]*"><span[^>]*>([^<]*)<\/span>([^<]*)<\/span>/.exec(row) ?? [];
    return { minutes, word, line: /<span class="walk__line[ "]/.test(row), at: Number(/--walk-at: ([\d.]+)/.exec(row)?.[1]) };
  });
}
const fees = (minutes: string[]) => minutes.map((m, i) => ({ id: `fee-${i}`, name: `Fee ${i}`, minutes: m, price: '£50', description: '', tag: '' }));
const walk = async (minutes: string[], props: Record<string, unknown> = {}) => walkRows(await draw('pricing.walk', { props: { heading: '', ...props, fees: fees(minutes) } }));

describe('Solway’s fees walk after a fee is revised', () => {
  it('draws a line only for a length it can measure, to one scale', async () => {
    const html = await draw('pricing.walk', fixture('pricing.walk', 'physio-fee-edited'));
    expect(walkRows(html)).toEqual([
      // 45 minutes beside the longest, an hour.
      { minutes: '45', word: ' minutes', line: true, at: 0.75 },
      // A range is not drawn at its first number, and reads in minutes like a number.
      { minutes: '30–40', word: ' minutes', line: false, at: 0 },
      { minutes: '1 hour', word: '', line: true, at: 1 },
      { minutes: '30 min', word: '', line: true, at: 0.5 }
    ]);
    // The revised name and fee are the ones drawn.
    expect(html).toMatch(/>Follow-up and exercise review</);
    expect(html).toMatch(/>from £55</);
  });

  it('keeps a plain number, the shared word and words that are not a length as they were', async () => {
    expect(await walk(['40', 'from 30', 'by arrangement', '20 minutes', '1.5 hours'])).toEqual([
      { minutes: '40', word: ' minutes', line: true, at: 0.4444 },
      { minutes: 'from 30', word: '', line: false, at: 0 },
      { minutes: 'by arrangement', word: '', line: false, at: 0 },
      { minutes: '20 minutes', word: '', line: true, at: 0.2222 },
      { minutes: '1.5 hours', word: '', line: true, at: 1 }
    ]);
    // A closing full stop and a decimal comma are still one length.
    expect(await walk(['40.', '1 hour.', '1,5 h'])).toEqual([
      { minutes: '40.', word: '', line: true, at: 0.4444 },
      { minutes: '1 hour.', word: '', line: true, at: 0.6667 },
      { minutes: '1,5 h', word: '', line: true, at: 1 }
    ]);
  });

  it('measures hours and minutes together, and short ways of writing either', async () => {
    for (const [written, share] of [['1 h 30 min', 0.5], ['1h30', 0.5], ['1 hour and 30 minutes', 0.5], ['1 hour, 30', 0.5], ['45m', 0.25], ['.5 h', 0.1667], ['١٫٥ h', 0.5]] as const)
      expect((await walk([written, '180']))[0], written).toEqual({ minutes: written, word: '', line: true, at: share });
    // The line is as long as that share.
    expect(definition('pricing.walk').source).toContain('width: calc(100% * var(--walk-at));');
    expect(await walk(['30 to 40', '180'])).toMatchObject([{ word: ' minutes', line: false }, { line: true }]);
    expect((await walk(['0 min', '180']))[0].line).toBe(false);
    // A slip of the keyboard has no line, and leaves the others theirs.
    expect((await walk(['9'.repeat(400), '45'])).map((r) => r.line)).toEqual([false, true]);
  });

  it('reads the owner’s own word for minutes as the unit, never in place of an hour', async () => {
    expect(await walk(['30 Minuten', '60'], { minutesLabel: 'Minuten' })).toEqual([
      { minutes: '30 Minuten', word: '', line: true, at: 0.5 },
      { minutes: '60', word: ' Minuten', line: true, at: 1 }
    ]);
    expect(await walk(['30 min  per visit', '60'], { minutesLabel: 'min per visit' })).toEqual([
      { minutes: '30 min  per visit', word: '', line: true, at: 0.5 },
      { minutes: '60', word: ' min per visit', line: true, at: 1 }
    ]);
    // An hour is an hour, even when the shared word is "h".
    expect(await walk(['1 h', '45'], { minutesLabel: 'h' })).toEqual([
      { minutes: '1 h', word: '', line: true, at: 1 },
      { minutes: '45', word: ' h', line: true, at: 0.75 }
    ]);
  });
});

/** Each visit drawn: its length as written, the shared word after it, and its share of the longer one. */
async function visits(firstMinutes: string, nextMinutes: string, more: Fixture = { props: {} }) {
  const html = await draw('pricing.visits', { props: { ...more.props, firstMinutes, nextMinutes }, variants: more.variants });
  return [...html.matchAll(/<li class="visits__visit[^"]*" style="--visits-share: ([\d.]+);?">([\s\S]*?)<\/li>/g)].map(([, share, row]) => {
    const [, length, word] = /<p class="visits__time[^"]*">\s*<span[^>]*>([^<]*)<\/span>\s*(?:<span[^>]*>([^<]*)<\/span>)?/.exec(row) ?? [];
    return [length, word ?? '', Math.round(Number(share) * 100) / 100];
  });
}

describe('Solway’s first and later visits after a length is revised', () => {
  it('draws an hour longer than its minutes, in the owner’s own words', async () => {
    expect(await visits('45', '30')).toEqual([['45', 'minutes', 1], ['30', 'minutes', 0.67]]);
    expect(await visits('1 hour', '30')).toEqual([['1 hour', '', 1], ['30', 'minutes', 0.5]]);
    expect(await visits('1,5 h.', '45 min')).toEqual([['1,5 h.', '', 1], ['45 min', '', 0.5]]);
    expect(await visits('٤٥', '۳۰')).toEqual([['٤٥', 'minutes', 1], ['۳۰', 'minutes', 0.67]]);
    // The owner's own word for minutes is read as minutes, and never makes an hour one.
    expect(await visits('60 Minuten', '1 h', { props: { unit: 'Minuten' } })).toEqual([['60 Minuten', '', 1], ['1 h', '', 1]]);
    expect(await visits('30 Minuten', '1 h', { props: { unit: 'Minuten' } })).toEqual([['30 Minuten', '', 0.5], ['1 h', '', 1]]);
    for (const unit of ['h', 'hours']) expect(await visits('45', '1 hour', { props: { unit } })).toEqual([['45', unit, 0.75], ['1 hour', '', 1]]);
  });

  it('measures hours and minutes together, whichever visit is longer', async () => {
    for (const written of ['1 h 30 min', '1h30', '1 hour 30', '1 hour and 30 minutes', '90m', '١٫٥ h'])
      expect(await visits('30', written), written).toEqual([['30', 'minutes', 0.33], [written, '', 1]]);
    expect(await visits('.5 h', '1 h')).toEqual([['.5 h', '', 0.5], ['1 h', '', 1]]);
    // From a tablet up the columns are as wide as the minutes.
    const html = await draw('pricing.visits', { props: { firstMinutes: '30', nextMinutes: '1 h 30 min' } });
    expect(html).toContain('--visits-tracks: minmax(min(18rem, 45%), 30fr) minmax(min(18rem, 45%), 90fr)');
    expect(definition('pricing.visits').source).toContain('grid-template-columns: var(--visits-tracks);');
  });

  it('shares the row where a length can’t be measured, or the owner asks for equal parts', async () => {
    expect(await visits('45', '30–40')).toEqual([['45', 'minutes', 1], ['30–40', 'minutes', 1]]);
    expect(await visits('45', '30 to 40')).toEqual([['45', 'minutes', 1], ['30 to 40', 'minutes', 1]]);
    expect(await visits('1.5 hrs', 'By arrangement')).toEqual([['1.5 hrs', '', 1], ['By arrangement', '', 1]]);
    expect(await visits('30–40', '60')).toEqual([['30–40', 'minutes', 1], ['60', 'minutes', 1]]);
    expect(await visits('45', '30', { props: {}, variants: { scale: 'equal' } })).toEqual([['45', 'minutes', 1], ['30', 'minutes', 1]]);
  });

  it('leaves out a visit with no length, and gives the other the row', async () => {
    for (const none of ['', '  ', '0', '٠', '0.0', '0 min', '0 hours']) {
      expect(await visits(none, '30'), `“${none}”`).toEqual([['30', 'minutes', 1]]);
      expect(await visits('30', none), `“${none}”`).toEqual([['30', 'minutes', 1]]);
    }
    expect(await visits('', '')).toEqual([]);
  });
});

/** The tag of every stage title drawn. */
const titleTags = (html: string) => [...html.matchAll(/<(h[1-6])[^>]*class="visit__title/g)].map((m) => m[1]);

describe('Solway’s unfinished sentence after the first visit is rewritten', () => {
  it('styles the stage titles as endings only while the sentence has its start', async () => {
    const edited = await draw('content.visit', fixture('content.visit', 'therapist-phrase-edited'));
    expect(edited).toMatch(/class="visit so-section [^"]*visit--layout-phrase visit--stem/);
    expect(titleTags(edited)).toEqual(['h3', 'h3', 'h3', 'h3']);

    const cleared = await draw('content.visit', fixture('content.visit', 'phrase-heading-cleared'));
    expect(cleared).toMatch(/visit--layout-phrase/);
    expect(cleared).not.toMatch(/visit--stem/);
    // With no heading the stages keep the section's own level.
    expect(titleTags(cleared)).toEqual(['h2', 'h2', 'h2', 'h2']);
  });

  it('keeps the endings’ italic, colour and indent, and the column caps, in the stylesheet', () => {
    const css = definition('content.visit').source.replace(/\s+/g, ' ');
    expect(css).toContain('.visit__title:where(.visit--layout-phrase.visit--stem *) { color: var(--visit-label); font-style: italic; }');
    expect(css).toContain('.visit__list:where(.visit--layout-phrase.visit--stem *) { padding-inline-start: var(--so-space-xl); }');
    expect(css).not.toMatch(/\.visit__title:where\(\.visit--layout-phrase \*\) \{[^}]*italic/);
    expect(css).toContain('font-size: min(var(--so-text-h1-size), 14cqi);');
    expect(css).toContain('font-size: min(var(--so-text-display-size), calc(10cqi * (12 - var(--visit-split)) / 7));');
  });
});

describe('Solway’s form before it is connected', () => {
  const NOTE = 'Leave out medical history.';
  const fields = [{ id: 'f-1', label: 'What would you like help with?', name: 'message', type: 'textarea', required: true }];
  const PHONE = '01632 960 214';
  const EMAIL = 'hello@practice.example';
  const form = (props: Record<string, unknown>, variants?: Record<string, string>) => draw('contact.form', { props: { fields, note: NOTE, offlinePhone: '', offlineEmail: '', ...props }, variants });
  const times = (html: string) => html.split(NOTE).length - 1;

  it('says what to leave out of a message after the ways to send one', async () => {
    for (const way of [{ offlinePhone: PHONE }, { offlineEmail: EMAIL }, { offlinePhone: PHONE, offlineEmail: EMAIL }]) {
      const html = await form(way);
      expect(html).not.toContain('<form');
      expect(times(html)).toBe(1);
      const links = [...html.slice(0, html.indexOf(NOTE)).matchAll(/<a href="([^"]*)"/g)].map((m) => m[1]);
      expect(links).toEqual(Object.keys(way).map((key) => (key === 'offlinePhone' ? 'tel:01632960214' : `mailto:${EMAIL}`)));
    }
    expect(await form({ offlinePhone: PHONE, note: '' })).not.toContain('so-form__note');
  });

  it('says it once in every layout, for a form its questions keep from sending, and while the owner edits', async () => {
    const twins = [...fields, { ...fields[0], id: 'f-2' }];
    const layouts = Object.keys(definition('contact.form').variantAxes!.layout.options);
    expect(layouts).toHaveLength(4);
    for (const layout of layouts) {
      expect(times(await form({ offlinePhone: PHONE }, { layout })), layout).toBe(1);
      const unsendable = await form({ endpoint: 'https://forms.example.com/f/sample', fields: twins, offlinePhone: PHONE }, { layout });
      expect(unsendable, layout).not.toContain('<form');
      expect(times(unsendable), layout).toBe(1);
      const editing = await form({ offlinePhone: PHONE, so_editing: true }, { layout });
      expect(editing, layout).toContain('<form');
      expect(times(editing), layout).toBe(1);
      const connected = await form({ endpoint: 'https://forms.example.com/f/sample' }, { layout });
      expect(connected, layout).toContain('<form');
      expect(times(connected), layout).toBe(1);
    }
  });

  it('leaves it to the form once that is connected, and has none with nowhere to write to', async () => {
    const connected = await form({ endpoint: 'https://forms.example.com/f/sample', offlinePhone: PHONE });
    expect(connected).toContain('<form');
    expect(times(connected)).toBe(1);
    expect(times(await form({}))).toBe(0);
  });
});

describe('Solway’s timetable by class', () => {
  it('says a link the times of one class share once, and links that differ with each time', async () => {
    const links = async (name: string) => [...(await draw('content.schedule', fixture('content.schedule', name))).matchAll(/<a href="([^"]*)"/g)].map((m) => m[1]);
    expect(await links('shared-link')).toEqual(['https://example.com/time-0']);
    const apart = fixture('content.schedule', 'no-shared-link').props.items as Array<{ linkLabel: string; link: { target: string } }>;
    expect((await links('no-shared-link')).sort()).toEqual(apart.filter((item) => item.linkLabel && item.link.target).map((item) => item.link.target).sort());
  });
});

describe('Solway’s width controls on each layout', () => {
  const layouts = (componentId: string) => Object.keys(definition(componentId).variantAxes?.layout?.options ?? {});
  const handles = (componentId: string, layout: string) =>
    (definition(componentId).handles ?? []).filter((h) => handleShown(definition(componentId), h, { layout })).map((h) => h.variable);
  const variables = (componentId: string, part: string, layout: string) =>
    offeredVariables(definition(componentId), part, { layout }).map(([key]) => key.replace(/^var:/, ''));
  /** On which layouts a part offers each control and the handle that sets it. */
  const offered = (componentId: string, part: string) =>
    Object.fromEntries(layouts(componentId).map((l) => [l, [...variables(componentId, part, l), ...handles(componentId, l).map((h) => `handle:${h}`)]]));

  it('offers the first visit’s split only on the unfinished sentence, and each scale on its own telling', () => {
    expect(layouts('content.visit')).toEqual(['sheet', 'phrase', 'aloud', 'mirror', 'mat', 'questions']);
    const none = { sheet: [], phrase: [], aloud: [], mirror: [], mat: [], questions: [] };
    expect(offered('content.visit', 'container')).toEqual({ ...none, phrase: ['headingShare', 'handle:headingShare'] });
    for (const layout of layouts('content.visit')) {
      expect(variables('content.visit', 'mirrorPanel', layout)).toEqual(layout === 'mirror' ? ['bulbScale'] : []);
      expect(variables('content.visit', 'mat', layout)).toEqual(layout === 'mat' ? ['rollScale'] : []);
    }
  });

  it('offers the fees list’s splits only on the layouts that draw them', () => {
    expect(layouts('pricing.menu')).toEqual(['default', 'columns', 'tight', 'figures']);
    expect(offered('pricing.menu', 'container')).toEqual({ default: [], columns: [], tight: ['introShare', 'handle:introShare'], figures: [] });
    for (const layout of layouts('pricing.menu')) expect(variables('pricing.menu', 'groups', layout)).toEqual(layout === 'default' ? ['categoryShare'] : []);
  });
});

describe('Solway’s controls on the settings that read them', () => {
  /** Every control and handle a placement of `componentId` set as `chosen` is offered, as `part.name`. */
  const offered = (componentId: string, chosen: Record<string, string> = {}) => {
    const def = definition(componentId);
    return [
      ...Object.keys(def.parts ?? {}).flatMap((part) => offeredVariables(def, part, chosen).map(([key]) => `${part}.${key.replace(/^var:/, '')}`)),
      ...(def.handles ?? []).filter((h) => handleShown(def, h, chosen)).map((h) => `handle ${h.part}.${h.variable}`)
    ];
  };

  // Each: the section, the control, the setting that decides, the options that read it, and the other settings it needs.
  it.each<[string, string, string, string[], Record<string, string>?]>([
    ['hero.split', 'container.copyShare', 'layout', ['default', 'media-start', 'upright', 'plate', 'curve', 'offset', 'scene']],
    ['hero.split', 'container.headlineCopyShare', 'layout', ['headline']],
    ['hero.split', 'container.sceneFade', 'layout', ['scene']],
    ['hero.split', 'root.overlapScale', 'facts', ['card']],
    ['content.media', 'container.pictureShare', 'layout', ['default', 'media-end']],
    ['content.media', 'container.overlap', 'layout', ['default', 'media-end'], { details: 'card' }],
    ['content.media', 'container.overlap', 'details', ['card'], { layout: 'media-end' }],
    ['content.checklist', 'container.headingShare', 'layout', ['beside']],
    ['contact.details', 'container.introShare', 'layout', ['default']],
    ['contact.details', 'container.panelShift', 'layout', ['panel']],
    ['contact.details', 'details.methodsShare', 'layout', ['columns', 'large']],
    ['contact.details', 'handle details.methodsShare', 'layout', ['columns']],
    ['contact.locations', 'list.imageWidth', 'layout', ['rows', 'pair']],
    ['cta.banner', 'panel.phoneShare', 'layout', ['phone']],
    ['cta.banner', 'panel.cardDropScale', 'layout', ['default']],
    ['cta.banner', 'panel.copyTrackShift', 'layout', ['default']],
    ['features.alternating', 'rows.cardOverlapScale', 'details', ['card']],
    ['team.grid', 'grid.soloPortraitShare', 'layout', ['profile']],
    ['team.grid', 'grid.visitOverlapScale', 'layout', ['profile']],
    ['team.grid', 'grid.portraitScale', 'layout', ['centered']],
    ['content.progress', 'root.chartHeight', 'view', ['auto']]
  ])('%s offers %s by its %s, only where it is drawn', (componentId, control, axis, read, needs = {}) => {
    const def = definition(componentId);
    const options = Object.keys(def.variantAxes![axis].options);
    expect(options.filter((option) => offered(componentId, { ...needs, [axis]: option }).includes(control))).toEqual(options.filter((o) => read.includes(o)));
    expect(options).toEqual(expect.arrayContaining(read));
    // And its value is one the section's styles read.
    const [part, name] = control.replace('handle ', '').split('.');
    expect(def.source).toContain(`var(${def.parts![part].variables![name].css}`);
  });
});

describe('Solway’s fees, listed once for every page', () => {
  const previous = listThemes();
  const root = mkdtempSync(join(tmpdir(), 'so-solway-fees-'));
  beforeAll(async () => {
    registerPacks([await loadedRelease(SOLWAY_PACK, root)]);
  });
  afterAll(() => {
    registerPacks(previous);
    rmSync(root, { recursive: true, force: true });
  });

  type Row = Record<string, unknown>;
  /** Every fee list a new site from `kit` places: its page, its section, and the rows it shows. */
  function lists(state: ProjectState): Array<{ page: string; node: InstanceNode; prop: string; rows: Row[] }> {
    return state.site.pageOrder.flatMap((pageId) =>
      Object.values(state.pages[pageId].nodes)
        .filter((n): n is InstanceNode => n.kind === 'instance' && /^solway\.pricing\.(menu|walk)$/.test(n.definitionId))
        .map((node) => {
          const def = definition(node.definitionId.replace('solway.', ''));
          const prop = node.definitionId.endsWith('walk') ? 'fees' : 'items';
          return { page: state.pages[pageId].title, node, prop, rows: (connectedListItems(state, def, node, prop, {}) ?? (node.props[prop] as Row[])) };
        })
    );
  }
  const site = (kit: string) => createStarterState(kit, 'Mill Yard', false, SOLWAY_PACK.id);
  const list = (state: ProjectState, name: string) => Object.values(state.collections!).find((c) => c.settings.name === name)!;
  
  it.each([
    ['solway-physiotherapist', 'Fees', ['Home', 'Fees'], 'Extended follow-up'],
    ['solway-salon', 'Service menu', ['Home', 'Services and prices'], undefined]
  ])('%s shows a renamed and repriced entry wherever it is listed', (kit, name, pages, elsewhere) => {
    const state = site(kit);
    expect(validateState(state).filter((i) => i.severity === 'error')).toEqual([]);
    const placed = lists(state);
    expect(placed.map((p) => p.page)).toEqual(pages);
    const [home, page] = placed;
    expect(page.rows.length).toBeGreaterThan(home.rows.length);
    // A fee kept off Home is on its own page.
    if (elsewhere) {
      expect(home.rows.map((r) => r.name)).not.toContain(elsewhere);
      expect(page.rows.map((r) => r.name)).toContain(elsewhere);
    }

    const entry = Object.values(list(state, name).entries).find((e) => e.title === home.rows[0].name)!;
    entry.title = 'Renamed by the owner';
    entry.values = { ...entry.values, price: '£71', length: '50 minutes' };
    for (const { page: where, rows } of lists(state)) {
      const row = rows.find((r) => r.name === 'Renamed by the owner')!;
      expect(row?.price, where).toBe('£71');
      expect(row.duration ?? row.minutes, where).toBe('50 minutes');
    }
    // And one taken off Home stays on the page that lists them all.
    entry.values = { ...entry.values, onHome: false };
    const [now, all] = lists(state);
    expect(now.rows.map((r) => r.name)).not.toContain('Renamed by the owner');
    expect(all.rows.map((r) => r.name)).toContain('Renamed by the owner');
  });

  it.each(['solway-physiotherapist', 'solway-salon'])('%s keeps the same rows of its own under each list, for an owner who disconnects it', async (kit) => {
    const state = site(kit);
    const connected = lists(state);
    for (const { page, node, prop, rows } of connected) {
      expect(node.listSources?.[prop], page).toBeDefined();
      const said = prop === 'fees' ? ['name', 'minutes', 'price', 'description', 'tag'] : ['category', 'name', 'description', 'duration', 'qualifier', 'price', 'tags'];
      for (const row of rows) expect(Object.keys(row), page).toEqual(expect.arrayContaining(said));
      // A list connected without a unit or a link has none, and neither do the rows under it.
      const pick = (r: Row) => Object.fromEntries([...said, 'unit', 'linkLabel'].map((key) => [key, r[key] ?? '']));
      const shown = rows.map(pick);
      delete node.listSources![prop];
      const own = lists(state).find((l) => l.node === node)!.rows;
      expect(own, page).toBe(node.props[prop]);
      expect(own.map(pick), page).toEqual(shown);
      const drawn = await draw(node.definitionId.replace('solway.', ''), { props: node.props, variants: node.variants as Fixture['variants'] });
      for (const row of shown) for (const words of Object.values(row).map(String).filter(Boolean)) expect(drawn, `${page}: ${words}`).toContain(words);
    }
  });

  const plain = (state: ProjectState, pageId: string) => documentMarkdown(state, { kind: 'page', pageId }, '/').replace(/\\/g, '');

  it('gives the Markdown copy every price a kit lists, and every session of the timetable', () => {
    let priced = 0;
    for (const { id } of SOLWAY_PACK.siteKits!) {
      const state = site(id);
      for (const { page, rows } of lists(state)) {
        const md = plain(state, state.site.pageOrder.find((pageId) => state.pages[pageId].title === page)!);
        for (const row of rows) for (const said of [row.name, row.price]) expect(md, `${id} ${page}`).toContain(said);
        priced += rows.length;
      }
    }
    expect(priced).toBeGreaterThan(30);

    const studio = site('solway-yoga-pilates');
    const sessions = Object.values(list(studio, 'Sessions').entries);
    const timetable = plain(studio, studio.site.pageOrder.find((pageId) => studio.pages[pageId].title === 'Timetable')!);
    expect(sessions.length).toBe(8);
    const days = (list(studio, 'Sessions').settings.fields.day as { options: Array<{ value: string; label: string }> }).options;
    for (const { values } of sessions) {
      const day = days.find((d) => d.value === values.day)!.label;
      expect(timetable.replace(/\s*\n\s*/g, ' / ')).toContain([day, values.time, values.classTitle, values.details].join(' / '));
    }
  });

  it('names a physiotherapist’s fees nowhere else on its pages, so no wording contradicts a revised one', () => {
    const state = site('solway-physiotherapist');
    const listed = new Map(lists(state).map((l) => [l.node, l.prop]));
    const elsewhere = Object.values(state.pages).flatMap((page) =>
      Object.values(page.nodes).flatMap((node) => {
        if (node.kind !== 'instance') return [];
        const { [listed.get(node) ?? '']: _, ...words } = node.props;
        return /£\s*\d/.test(JSON.stringify(words)) ? [`${page.title}: ${node.definitionId}`] : [];
      })
    );
    expect(elsewhere).toEqual([]);

    // With every fee in the two collections that hold them revised, no page, entry, header or footer has an old one.
    const PRICES: Record<string, string> = { price: '£71', firstFee: '£72', nextFee: '£73' };
    for (const name of ['Fees', 'Services'])
      for (const entry of Object.values(list(state, name).entries))
        for (const [key, value] of Object.entries(entry.values)) if (/£\s*\d/.test(String(value))) entry.values[key] = PRICES[key];
    const documents = [
      ...state.site.pageOrder.map((pageId) => plain(state, pageId)),
      ...Object.entries(state.collections!).flatMap(([collectionId, c]) => Object.keys(c.entries).map((entryId) => documentMarkdown(state, { kind: 'entry', collectionId, entryId }, '/')))
    ];
    // Each service's own page quotes its first visit, then the ones after.
    const quoted = documents.map((md) => [...md.matchAll(/£\s*\d+/g)].map((m) => m[0])).filter((prices) => prices.length);
    expect(quoted.map((prices) => [...new Set(prices)].join(' '))).toEqual(['£71', '£71', ...Object.keys(list(state, 'Services').entries).map(() => '£72 £73')]);
    expect(JSON.stringify(state.site)).not.toMatch(/£\s*\d/);
  });

  it('counts a pass’s classes in the owner’s word for them, on the page and in the Markdown copy', async () => {
    const counted = async (props: Record<string, unknown>) => {
      const html = await draw('pricing.pass', { props: { secondOne: '', secondMany: '', ...props } });
      return [...html.matchAll(/<span class="pass__count[^>]*>([^<]*)<\/span>/g)].map((m) => m[1]);
    };
    expect(await counted({ total: 10, firstOne: 'class', firstMany: 'classes' })).toEqual(['10 classes']);
    expect(await counted({ total: 1, firstOne: 'class', firstMany: 'classes' })).toEqual(['1 class']);
    expect(await counted({ total: 10, firstOne: 'class pass', firstMany: '' })).toEqual(['10 class pass']);
  });
});

describe('Solway’s first visit in the Markdown copy', () => {
  const previous = listThemes();
  const root = mkdtempSync(join(tmpdir(), 'so-solway-owner-edits-'));
  beforeAll(async () => {
    registerPacks([await loadedRelease(SOLWAY_PACK, root)]);
  });
  afterAll(() => {
    registerPacks(previous);
    rmSync(root, { recursive: true, force: true });
  });

  /** Therapist's Home with its first visit given labels, a time and a note, as an owner might, and its Markdown. */
  function home(edit: Record<string, unknown>, overrides?: Record<string, unknown>): string {
    const state: ProjectState = createStarterState('solway-therapist', 'Willow Counselling', false, SOLWAY_PACK.id);
    const pageId = state.site.pageOrder[0];
    const visit = Object.values(state.pages[pageId].nodes).find((n): n is InstanceNode => n.kind === 'instance' && n.definitionId === 'solway.content.visit')!;
    const steps = visit.props.steps as Array<Record<string, unknown>>;
    steps[0] = { ...steps[0], when: 'Before we meet', note: 'Ask for a call at a time that suits you.' };
    Object.assign(visit.props, { textLabel: 'What I do', noteLabel: 'What you can do' }, edit);
    if (overrides) visit.overrides = { ...visit.overrides, ...overrides } as InstanceNode['overrides'];
    return documentMarkdown(state, { kind: 'page', pageId }, '/');
  }

  it('leaves out the labels the page hides, and keeps the words', () => {
    const shown = home({ showLabels: true });
    for (const label of ['Before we meet', 'What I do', 'What you can do']) expect(shown).toContain(label);

    const hidden = home({ showLabels: false });
    for (const label of ['Before we meet', 'What I do', 'What you can do']) expect(hidden).not.toContain(label);
    expect(hidden).toContain('**know where to begin.**');
    expect(hidden).toContain('Ask for a call at a time that suits you.');
    expect(hidden).toContain('[What happens on the first call?](./first-call/)');
  });

  it('leaves out a stage, a time or the action the owner hides', () => {
    const visitOf = (hide: Record<string, unknown>) => home({ showLabels: true }, hide);
    const shown = visitOf({});
    expect(shown).toContain('Before we meet');
    expect(shown).toContain('What happens on the first call?');
    const words = ['know where to begin.', 'Ask for a call at a time that suits you.', 'What happens on the first call?'];
    const noTime = visitOf({ stepWhen: { base: { hidden: true } } });
    expect(noTime).not.toContain('Before we meet');
    for (const said of words) expect(noTime).toContain(said);
    const noStages = visitOf({ stage: { base: { hidden: true } } });
    for (const said of ['Before we meet', 'What I do', 'What you can do', ...words.slice(0, 2)]) expect(noStages).not.toContain(said);
    expect(noStages).toContain(words[2]);
    const noAction = visitOf({ action: { base: { hidden: true } } });
    expect(noAction).not.toContain('What happens on the first call?');
    expect(noAction).toContain('Before we meet');
  });

  it('has no label for words a stage lacks, and no action without a destination', () => {
    const md = home({ showLabels: true, actionLink: { type: 'none', target: '' } });
    // Each of the four stages has words, so the label is said four times, once for each.
    expect(md.match(/What I do/g)).toHaveLength(4);
    expect(home({ showLabels: true, steps: [{ id: 'one', when: '', title: 'know where to begin.', description: '', note: '' }] })).not.toContain('What I do');
    expect(md).not.toContain('What happens on the first call?');
  });
});
