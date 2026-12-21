/**
 * Rondo's owner edits (#292), one in each kit: an agency replaces a square mark with a wordmark, renames the project
 * and credits who else made it; another changes the picture its opening is built around; a designer adds a variation to
 * a series and drops the first; a film studio recuts a project's stills and credits; a planner sells one more package.
 * Two of them add a line to a timetable.
 *
 * Each site is made from the loaded release as the app makes it, edited through the operations the editor sends, saved
 * and opened again (a JSON round trip), drawn as the export draws it and read as the site's Markdown copy reads it. How
 * the mark and the long name look is in rondo-marks-opening.test.ts.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { EditOperation } from '@shared/ops';
import type { EntryDoc, InstanceNode, ProjectState } from '@shared/types';
import { listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { sampleAssetId } from '@engine/theme-content';
import { documentMarkdown } from '@generator/llms';
import { applyOperations } from '@pipeline/apply';
import { validateState } from '@pipeline/validate';
import { RONDO_PACK } from '@themes/rondo';
import { renderCases, type Case } from '../scripts/capture-project';
import { loadedRelease } from './helpers/release';

// Releases encode their sample pictures with sharp; the stand-in makes the same files without the native library.
vi.mock('sharp', () => import('./helpers/sharp-stand-in'));

const previous = listThemes();
const root = mkdtempSync(join(tmpdir(), 'so-rondo-owner-'));
beforeAll(async () => registerPacks([await loadedRelease(RONDO_PACK, root)]));
afterAll(() => {
  registerPacks(previous);
  rmSync(root, { recursive: true, force: true });
});

const kit = (id: string) => createStarterState(id, 'Sample Studio', true, 'rondo');
/** The project after `ops`, as Studio saves it and opens it again. A refused operation throws. */
const edit = (s: ProjectState, ops: EditOperation[]): ProjectState => JSON.parse(JSON.stringify(applyOperations(s, ops).state));
const errors = (s: ProjectState) => validateState(s).filter((d) => d.severity === 'error').map((d) => `${d.code}: ${d.message}`);
const sample = (id: string, alt: string) => ({ assetId: sampleAssetId('rondo', id), alt });
const pageAt = (s: ProjectState, route: string) => s.site.pageOrder.find((p) => s.pages[p].route === route)!;
const entry = (s: ProjectState, collection: string, title: string): EntryDoc => Object.values(s.collections[collection].entries).find((e) => e.title === title)!;
const placed = (s: ProjectState, pageId: string, componentId: string) => {
  const [nodeId, node] = Object.entries(s.pages[pageId].nodes).find(([, n]) => (n as InstanceNode).definitionId === `rondo.${componentId}`)!;
  return { owner: { kind: 'page' as const, id: pageId }, nodeId, node: node as InstanceNode };
};
async function html(s: ProjectState, at: Omit<Case, 'name'>, { styles = false } = {}) {
  const rendered = await renderCases({ state: s, cases: [{ name: 'page', ...at }] });
  try {
    const page = rendered.html(0);
    if (styles) return page;
    return page.slice(page.indexOf('<body')).replace(/<!--[\s\S]*?-->/g, '');
  } finally {
    rendered.dispose();
  }
}
const words = (markup: string) => markup.replace(/<[^>]+>/g, ' ').replace(/\u2060/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const markdown = (s: ProjectState, pageId: string) => documentMarkdown(s, { kind: 'page', pageId }, '/').replace(/\s+/g, ' ');

describe('Form & Signal: a wordmark, a long name and credits', () => {
  const NAME = 'The Harbour and Lantern Neighbourhood Housing Association, Northern Quarter';
  const [KETTLE, ORDER] = ['Kettle & Fold', ['Orchard Row', 'Lowtide Cycles', 'Marrow Health Co-op', 'Kettle & Fold']];
  /** Each step of Home's stair: its accessible name, where it leads and whether its mark stands whole. */
  const stair = (page: string) =>
    [...page.matchAll(/<li\b[^>]*class="([^"]*marks__step[^"]*)"[^>]*>([\s\S]*?)<\/li>/g)].map(([, classes, step]) => ({
      name: words(`${step.match(/aria-label="([^"]*)"/)?.[1]}`),
      href: step.match(/href="([^"]*)"/)?.[1],
      whole: classes.includes('marks__step--whole')
    }));
  const marks = (page: string, alt = 'The mark') => [...page.matchAll(/<img\b[^>]*alt="([^"]*)"[^>]*>/g)].filter((img) => words(img[1]) === alt).length;

  it('crops every mark to its square and shows no credits until someone asks', async () => {
    const s = kit('branding-agency');
    expect(errors(s)).toEqual([]);
    expect(stair(await html(s, { pageId: s.site.homePageId }))).toEqual(
      ORDER.map((name) => ({ name, href: `/work/${entry(s, 'projects', name).slug}/`, whole: false }))
    );
    const kettle = entry(s, 'projects', KETTLE);
    const study = await html(s, { pageId: s.site.homePageId, entry: { collectionId: 'projects', entryId: kettle.id } });
    // Two steps of the mark, not one for each way of showing it, and the picture of it in use.
    expect(marks(study, (kettle.values.mark as { alt: string }).alt)).toBe(2);
    expect(marks(study, (kettle.values.made as { alt: string }).alt)).toBe(1);
    expect(study).not.toMatch(/Photography:|>Credits</);
  }, 120_000);

  it('shows one project’s mark whole wherever it is used, its new name and credits with it, and leaves the rest', async () => {
    let s = kit('branding-agency');
    const { id, slug, values } = entry(s, 'projects', KETTLE);
    s = edit(s, [
      {
        type: 'entry.update',
        collectionId: 'projects',
        entryId: id,
        title: NAME,
        values: {
          mark: sample('fs-kettle-cover', 'The mark'),
          wholeMark: true,
          credits: [
            { type: 'p', spans: [{ text: 'Photography: ' }, { text: 'Ada Quist', link: { type: 'url', target: 'https://example.com/ada' } }] },
            { type: 'p', spans: [{ text: 'Signwriting: Port Street Signs' }] }
          ] as never
        }
      }
    ]);
    expect(errors(s)).toEqual([]);
    const home = await html(s, { pageId: s.site.homePageId });
    // The order of the stair and every address are as they were: a published project keeps its own.
    expect(stair(home)).toEqual([
      ...ORDER.slice(0, 3).map((name) => ({ name, href: `/work/${entry(s, 'projects', name).slug}/`, whole: false })),
      { name: NAME, href: `/work/${slug}/`, whole: true }
    ]);
    expect(markdown(s, s.site.homePageId)).toContain(`[${NAME}](./work/${slug}/)`);
    const study = await html(s, { pageId: s.site.homePageId, entry: { collectionId: 'projects', entryId: id } });
    expect(words(study.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)![1])).toBe(NAME);
    // Two steps, and the third shows the mark at work, which the edit left alone.
    expect(marks(study, (values.made as { alt: string }).alt)).toBe(1);
    expect(marks(study)).toBe(2);
    // The credits close the client's column, and are in the page's Markdown copy.
    expect(words(study)).toContain(`${values.clientLabel} ${values.sector} ${values.year} Photography: Ada Quist Signwriting: Port Street Signs`);
    expect(study).toMatch(/<a\b[^>]*href="https:\/\/example\.com\/ada"[^>]*>/);
    expect(documentMarkdown(s, { kind: 'entry', collectionId: 'projects', entryId: id }, '/')).toContain('[Ada Quist](https://example.com/ada)');
    // Without that picture the largest step is the mark too: once, not once for each way of showing it.
    const bare = edit(s, [{ type: 'entry.update', collectionId: 'projects', entryId: id, values: { made: { assetId: null, alt: '' } } }]);
    expect(marks(await html(bare, { pageId: bare.site.homePageId, entry: { collectionId: 'projects', entryId: id } }))).toBe(3);
  }, 120_000);

  it('drops a project’s step with its mark, and keeps the others in order', async () => {
    const s = kit('branding-agency');
    const cleared = edit(s, [{ type: 'entry.update', collectionId: 'projects', entryId: entry(s, 'projects', 'Lowtide Cycles').id, values: { mark: { assetId: null, alt: '' } } }]);
    expect(stair(await html(cleared, { pageId: cleared.site.homePageId }))).toEqual(
      ['Orchard Row', 'Marrow Health Co-op', KETTLE].map((name) => ({ name, href: `/work/${entry(s, 'projects', name).slug}/`, whole: false }))
    );
  }, 120_000);
});

describe('Good Measure: another picture in the opening', () => {
  it('takes the picture, its description and its own focus at each size, and gives the kit’s back when they are reset', async () => {
    const s = kit('digital-marketing');
    expect(errors(s)).toEqual([]);
    const hero = placed(s, s.site.homePageId, 'hero.cutout');
    const at = { owner: hero.owner, nodeId: hero.nodeId };
    const focus = (page: string) => page.match(/<img\b[^>]*cutout__[^>]*>/)?.[0] ?? '';
    const edited = edit(s, [
      { type: 'instance.setProp', ...at, prop: 'image', value: sample('gm-pieces-tall', 'A blue bag printed with a green pear') },
      { type: 'node.setStyle', ...at, partId: 'media', scope: 'base', property: 'objectPosition', value: '50% 20%' },
      { type: 'node.setStyle', ...at, partId: 'media', scope: 'phone', property: 'objectPosition', value: null }
    ] as EditOperation[]);
    expect(errors(edited)).toEqual([]);
    expect(focus(await html(edited, { pageId: edited.site.homePageId }))).toContain('alt="A blue bag printed with a green pear"');
    const overrides = placed(edited, edited.site.homePageId, 'hero.cutout').node.overrides!.media;
    expect(overrides.base).toMatchObject({ objectPosition: '50% 20%' });
    expect(overrides.phone ?? {}).not.toHaveProperty('objectPosition');
    // The kit's own focus on a phone goes, and the owner's reaches the page.
    const focused = (page: string) => [...page.matchAll(/object-position:\s*([^;}]+)/g)].map((m) => m[1].replace('!important', '').trim());
    const at50 = focused(await html(edited, { pageId: edited.site.homePageId }, { styles: true }));
    expect(at50).toContain('50% 20%');
    expect(at50).not.toContain('45% 0%');
    expect(focused(await html(s, { pageId: s.site.homePageId }, { styles: true }))).toContain('45% 0%');
  }, 120_000);
});

describe('Alex Rowan: one more in the series', () => {
  it('names each variation once as a choice and once with its picture, in the owner’s order', async () => {
    let s = kit('freelance-designer');
    const { id, values } = entry(s, 'projects', 'Saltmarsh Press');
    const [, ...rest] = values.variants as Array<Record<string, unknown>>;
    s = edit(s, [
      {
        type: 'entry.update',
        collectionId: 'projects',
        entryId: id,
        values: { variants: [{ ...rest[1] }, { ...rest[0] }, { id: 'letters', label: 'Letters from the lightkeeper, 1911 to 1938', image: sample('ar-saltmarsh-cover', 'A fourth cover') }] as never }
      }
    ]);
    expect(errors(s)).toEqual([]);
    const page = await html(s, { pageId: s.site.homePageId, entry: { collectionId: 'projects', entryId: id } });
    const tabs = [...page.matchAll(/<(?:a|button)\b[^>]*role="tab"[^>]*>([\s\S]*?)<\/(?:a|button)>/g)];
    const names = ['The memoir', 'Field notes', 'Letters from the lightkeeper, 1911 to 1938'];
    expect(tabs.map((t) => words(t[1]))).toEqual(names);
    expect(tabs.map((t) => /aria-selected="true"/.test(t[0]))).toEqual([true, false, false]);
    // Each choice names the panel it opens, the first variation dropped with its own.
    for (const [i, tab] of tabs.entries()) {
      const panel = page.match(new RegExp(`<div\\b[^>]*id="${tab[0].match(/aria-controls="([^"]*)"/)![1]}"[^>]*>([\\s\\S]*?)</figure>`))!;
      expect(words(panel[1])).toBe(names[i]);
      expect(panel[1]).toContain(`alt="${[(rest[1].image as { alt: string }).alt, (rest[0].image as { alt: string }).alt, 'A fourth cover'][i]}"`);
    }
    expect(page).not.toContain('Essays');
  }, 120_000);
});

describe('Frame Current: a recut film', () => {
  it('follows on Home and on the film’s page a longer running time, a new still and one more credit', async () => {
    let s = kit('video-production');
    const { id, values, slug } = entry(s, 'projects', 'The Last Ferry');
    const stills = values.stills as Array<Record<string, unknown>>;
    s = edit(s, [
      {
        type: 'entry.update',
        collectionId: 'projects',
        entryId: id,
        excerpt: 'A winter on an estuary’s last passenger crossing, recut for the festival with the crew’s own radio.',
        values: {
          runtime: '1 h 24 min',
          stills: [stills[0], { id: 'radio', time: '1:02:40', caption: 'The radio, turned down for the length of the crossing and up again at the ramp.', image: sample('fc-focus-lena-tall', 'Lena at the rail') }] as never,
          credits: [...(values.credits as unknown[]), { type: 'p', spans: [{ text: 'Colour: ', marks: ['bold'] }, { text: 'Noor Haddad' }] }] as never
        }
      }
    ]);
    expect(errors(s)).toEqual([]);
    const home = await html(s, { pageId: s.site.homePageId });
    const row = [...home.matchAll(/<li\b[^>]*sequence__frame[\s\S]*?<\/li>/g)].map((m) => m[0]).find((li) => li.includes('The Last Ferry'))!;
    expect(row).toContain(`href="/projects/${slug}/"`);
    expect(words(row)).toContain('1 h 24 min');
    expect(words(row)).toContain('recut for the festival with the crew’s own radio.');
    expect(markdown(s, s.site.homePageId)).toContain(`[The Last Ferry](./projects/${slug}/)`);
    const film = await html(s, { pageId: s.site.homePageId, entry: { collectionId: 'projects', entryId: id } });
    // The credits already there stay, the new one after them; the still kept is as it was, the new one with its own line.
    for (const line of values.credits as Array<{ spans: Array<{ text: string }> }>) expect(words(film)).toContain(line.spans.map((span) => span.text).join('').trim());
    expect(words(film)).toContain('Colour: Noor Haddad');
    expect(words(film)).toContain(String(stills[0].caption));
    expect(words(film)).toContain('The radio, turned down for the length of the crossing and up again at the ramp.');
    expect(film).toContain('alt="Lena at the rail"');
    expect(words(film)).toContain('1:02:40');
    expect(film).not.toContain(String(stills[1].caption));
  }, 120_000);
});

describe('Gathered Days: a fourth package', () => {
  it('takes a new one first, each name, price and enquiry together, and starts with every one closed as the kit has it', async () => {
    let s = kit('wedding-planner');
    const pageId = pageAt(s, '/services/');
    const at = placed(s, pageId, 'pricing.tiers');
    const tiers = at.node.props.tiers as Array<Record<string, unknown> & { id: string }>;
    const elopement = { ...structuredClone(tiers[0]), id: 'elopement', name: 'Elopement', pricePrefix: '', price: '£650 to £900, depending on the day', actionLabel: 'Ask about an elopement' };
    s = edit(s, [{ type: 'instance.setProp', owner: at.owner, nodeId: at.nodeId, prop: 'tiers', value: [elopement, tiers[2], tiers[0]] as never }]);
    expect(errors(s)).toEqual([]);
    const cake = [...(await html(s, { pageId })).matchAll(/<details\b([^>]*)>([\s\S]*?)<\/details>/g)].map(([, attrs, tier]) => ({
      open: /\sopen\b/.test(attrs),
      says: words(tier.match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/)![1]),
      asks: words(tier.match(/<a\b[^>]*>([\s\S]*?)<\/a>/)![1]),
      where: tier.match(/<a\b[^>]*href="([^"]*)"/)![1]
    }));
    expect(cake).toEqual([
      { open: false, says: 'Elopement £650 to £900, depending on the day', asks: 'Ask about an elopement', where: '/enquire/' },
      { open: false, says: `${tiers[2].name} From ${tiers[2].price}`, asks: tiers[2].actionLabel, where: '/enquire/' },
      { open: false, says: 'Day Coordination From £1,400', asks: 'Ask about Day Coordination', where: '/enquire/' }
    ]);
    // The Markdown copy has each price with its own words before it, and where to ask.
    const md = markdown(s, pageId);
    expect(md).toMatch(/Day Coordination\W+From\W+£1,400/);
    expect(md).toMatch(/\[Ask about an elopement\]\([^)]*enquire/);
    // Full Planning still says it includes the package taken off: those are the owner's own words to change.
    expect(md).not.toContain(`**${tiers[1].name}`);
  }, 120_000);
});

describe('A timetable', () => {
  // The two sites with one: a planning calendar by season, a treatment's shoot by day and a film's transcript by time.
  it.each([
    ['wedding-planner', '/process/'],
    ['video-production', '/treatment/'],
    ['video-production', '/kiln-season-transcript/']
  ])('reaches the Markdown copy whole, one more line with it: %s %s', async (id, route) => {
    let s = kit(id);
    const pageId = pageAt(s, route);
    const at = placed(s, pageId, 'content.schedule');
    const items = at.node.props.items as Array<Record<string, string>>;
    const added: Record<string, string> = { ...items[0], id: 'added', time: '18:45', title: 'A walk to the harbour', speaker: '', details: 'With the band, if it is dry.' };
    s = edit(s, [{ type: 'instance.setProp', owner: at.owner, nodeId: at.nodeId, prop: 'items', value: [...items, added] as never }]);
    expect(errors(s)).toEqual([]);
    // On the page the new line ends the last day, and each run of one day has its heading.
    const page = await html(s, { pageId });
    const timetable = page.slice(page.search(/<section\b[^>]*class="schedule\b/));
    const titles = [...timetable.matchAll(/class="schedule__name[^>]*>([\s\S]*?)<\/span>/g)].map((m) => words(m[1]));
    expect(titles).toEqual([...items, added].map((item) => words(item.title)));
    const days = [...items, added].map((item) => item.day.trim()).filter((day, i, all) => day && day !== all[i - 1]);
    expect([...timetable.matchAll(/<h[2-6]\b[^>]*schedule__day-heading[^>]*>([\s\S]*?)<\/h[2-6]>/g)].map((m) => words(m[1]))).toEqual(days);
    // Without the marks the copy adds, so that a line is found however it is set.
    const plain = (text: string) => text.replace(/[\\*]/g, '').replace(/\s+/g, ' ').trim();
    const md = plain(markdown(s, pageId));
    let from = 0;
    for (const item of [...items, added])
      for (const field of ['day', 'time', 'title', 'speaker', 'details', 'place']) {
        if (!item[field]?.trim()) continue;
        const found = md.indexOf(plain(item[field]), from);
        expect(found, `${item.title}: ${field}`).toBeGreaterThanOrEqual(0);
        from = found;
      }
  }, 120_000);
});
