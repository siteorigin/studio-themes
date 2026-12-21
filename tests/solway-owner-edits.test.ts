/**
 * Solway after an owner's edit (siteorigin/studio-themes#296), rendered on the server with the site's runtime stood
 * in for. A physiotherapist who writes a fee's length as a range or in hours keeps a fees walk that draws only the
 * lengths it can measure, and two visits drawn to the length each takes; a therapist who clears the start of the
 * unfinished sentence gets stage titles that stand on their own; the width controls a placement offers are only those
 * its layout reads; and a fee renamed or repriced once changes on every page that lists it.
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

const MODULES = { 'util.js': `export const has = (v) => (typeof v === 'string' ? v.trim() !== '' : !!v && v.type !== 'none');` };
const LINK = `<script>let { children, link, appearance, class: c } = $props();</script><a href="/next/">{@render children?.()}</a>`;

let dir: string;
const server = (source: string) => compile(source, { generate: 'server', runes: true }).js.code;

beforeAll(() => {
  mkdirSync(resolve('.tmp'), { recursive: true });
  dir = mkdtempSync(join(resolve('.tmp'), 'solway-owner-edits-'));
  for (const [name, code] of Object.entries(MODULES)) writeFileSync(join(dir, name), code);
  writeFileSync(join(dir, 'Link.js'), server(LINK));
});
afterAll(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

const definition = (componentId: string) => SOLWAY_PACK.components.find((c) => c.componentId === componentId)! as ComponentDefinition & { source: string };

async function component(componentId: string): Promise<Component<Record<string, unknown>>> {
  const code = server(definition(componentId).source)
    .replace(/(['"])\.\.\/runtime\/([\w-]+)\.svelte\1/g, "'./$2.js'")
    .replace(/(['"])\.\.\/runtime\/([\w.-]+\.js)\1/g, "'./$2'");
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
  });

  it('shares the row where a length can’t be measured, or the owner asks for equal parts', async () => {
    expect(await visits('45', '30–40')).toEqual([['45', 'minutes', 1], ['30–40', 'minutes', 1]]);
    expect(await visits('1.5 hrs', 'By arrangement')).toEqual([['1.5 hrs', '', 1], ['By arrangement', '', 1]]);
    expect(await visits('45', '30', { props: {}, variants: { scale: 'equal' } })).toEqual([['45', 'minutes', 1], ['30', 'minutes', 1]]);
  });

  it('leaves out a visit with no length, and gives the other the row', async () => {
    for (const none of ['', '  ', '0', '٠']) expect(await visits(none, '30'), `“${none}”`).toEqual([['30', 'minutes', 1]]);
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

  // Each: the section, the control, the settings that read it and settings that don't.
  it.each<[string, string, Record<string, string>[], Record<string, string>[]]>([
    ['hero.split', 'container.copyShare', [{ layout: 'media-start' }, { layout: 'scene' }], [{ layout: 'panorama' }, { layout: 'headline' }]],
    ['hero.split', 'container.sceneFade', [{ layout: 'scene' }], [{ layout: 'upright' }]],
    ['hero.split', 'root.overlapScale', [{ facts: 'card' }], [{ facts: 'plain' }, { facts: 'caption' }]],
    ['content.media', 'container.overlap', [{ layout: 'media-end', details: 'card' }], [{ layout: 'stacked', details: 'card' }, { layout: 'media-end', details: 'plain' }]],
    ['content.checklist', 'container.headingShare', [{ layout: 'beside' }], [{ layout: 'column' }, { layout: 'thirds' }]],
    ['contact.details', 'details.methodsShare', [{ layout: 'columns' }, { layout: 'large' }], [{ layout: 'default' }, { layout: 'panel' }]],
    ['contact.details', 'handle details.methodsShare', [{ layout: 'columns' }], [{ layout: 'large' }]],
    ['contact.locations', 'list.imageWidth', [{ layout: 'rows' }, { layout: 'pair' }], [{ layout: 'directory' }]],
    ['cta.banner', 'panel.phoneShare', [{ layout: 'phone' }], [{ layout: 'default' }, { layout: 'strip' }]],
    ['cta.banner', 'panel.cardDropScale', [{ layout: 'default' }], [{ layout: 'phone' }, { layout: 'question' }]],
    ['features.alternating', 'rows.cardOverlapScale', [{ details: 'card' }], [{ details: 'inline' }]],
    ['team.grid', 'grid.soloPortraitShare', [{ layout: 'profile' }], [{ layout: 'default' }, { layout: 'roster' }]],
    ['content.progress', 'root.chartHeight', [{ view: 'auto' }], [{ view: 'rows' }]]
  ])('%s offers %s only where it is drawn', (componentId, control, read, unread) => {
    const axes = definition(componentId).variantAxes!;
    for (const chosen of [...read, ...unread])
      for (const [axis, option] of Object.entries(chosen)) if (!axes[axis].options[option]) throw new Error(`${componentId} has no ${axis} ${option}`);
    for (const chosen of read) expect(offered(componentId, chosen), JSON.stringify(chosen)).toContain(control);
    for (const chosen of unread) expect(offered(componentId, chosen), JSON.stringify(chosen)).not.toContain(control);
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
  const words = (rows: Row[]) => rows.map(({ id: _, ...row }) => row);

  it.each([
    ['solway-physiotherapist', 'Fees', 'Extended follow-up'],
    ['solway-salon', 'Service menu', undefined]
  ])('%s shows a renamed and repriced entry wherever it is listed', (kit, name, elsewhere) => {
    const state = site(kit);
    expect(validateState(state).filter((i) => i.severity === 'error')).toEqual([]);
    const placed = lists(state);
    expect(placed.length).toBe(2);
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

  it.each(['solway-physiotherapist', 'solway-salon'])('%s keeps the same rows of its own under each list, for an owner who disconnects it', (kit) => {
    for (const { page, node, prop, rows } of lists(site(kit))) {
      const own = node.props[prop] as Row[];
      expect(node.listSources?.[prop], page).toBeDefined();
      const said = Object.keys(own[0]).filter((key) => key !== 'id');
      const pick = (r: Row) => Object.fromEntries(said.map((key) => [key, r[key] ?? '']));
      expect(words(rows).map(pick), page).toEqual(own.map(pick));
    }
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
    expect(visitOf({ stepWhen: { base: { hidden: true } } })).not.toContain('Before we meet');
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
