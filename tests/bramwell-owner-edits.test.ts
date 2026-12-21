/**
 * Bramwell's owner edits (#291). On Consultant Home an owner renames a service, sends one row of the service list
 * somewhere else and takes a portrait away; the service, the adviser and the way to enquire stay where a visitor looks
 * for them, on the page and in its Markdown copy. In Law Firm the practice areas and the assistant's examples lead where
 * they say. Each of the other kits takes one edit of its own: a renamed case study, a closed role, a capability rewritten
 * by hand, a service list disconnected and a service given a new address.
 *
 * Each site is made from the loaded release as the app makes it, edited through the operations the editor sends, saved
 * and opened again (a JSON round trip), drawn as the export draws it and read as the site's Markdown copy reads it.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { EditOperation } from '@shared/ops';
import type { InstanceNode, LinkValue, ProjectState } from '@shared/types';
import { listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { documentMarkdown } from '@generator/llms';
import { applyOperations } from '@pipeline/apply';
import { BRAMWELL_PACK } from '@themes/bramwell';
import { BRAMWELL_EXAMPLES } from '@themes/bramwell/ai-examples';
import { keptRows, known } from '@themes/bramwell/kits/entries';
import { renderCases } from '../scripts/capture-project';
import { loadedRelease } from './helpers/release';

// Releases encode their sample pictures with sharp; the stand-in makes the same files without the native library.
vi.mock('sharp', () => import('./helpers/sharp-stand-in'));

const previous = listThemes();
const root = mkdtempSync(join(tmpdir(), 'so-bramwell-owner-'));
beforeAll(async () => registerPacks([await loadedRelease(BRAMWELL_PACK, root)]));
afterAll(() => {
  registerPacks(previous);
  rmSync(root, { recursive: true, force: true });
});

type Row = Record<string, unknown> & { id: string };
const kit = (id: string) => createStarterState(id, 'Sample Firm', true, 'bramwell');
/** The project as Studio saves it and opens it again. */
const reopened = (s: ProjectState): ProjectState => JSON.parse(JSON.stringify(s));
// A refused operation throws, so a batch that applies here was accepted whole.
const edit = (s: ProjectState, ops: EditOperation[]) => reopened(applyOperations(s, ops).state);
const pageAt = (s: ProjectState, route: string) => {
  const id = s.site.pageOrder.find((p) => s.pages[p].route === route);
  expect(id, route).toBeDefined();
  return id!;
};
const markdown = (s: ProjectState, pageId: string) => documentMarkdown(s, { kind: 'page', pageId }, '/');
async function html(s: ProjectState, pageId: string) {
  const rendered = await renderCases({ state: s, cases: [{ name: 'page', pageId }] });
  try {
    return rendered.html(0).replace(/<!--[\s\S]*?-->/g, '');
  } finally {
    rendered.dispose();
  }
}
/** The placements of a component on a page, in order. */
function placed(s: ProjectState, pageId: string, componentId: string) {
  return Object.entries(s.pages[pageId].nodes)
    .filter(([, n]) => (n as InstanceNode).definitionId === `bramwell.${componentId}`)
    .map(([nodeId, node]) => ({ owner: { kind: 'page' as const, id: pageId }, nodeId, node: node as InstanceNode }));
}
const rows = (s: ProjectState, pageId: string, nodeId: string, prop: string) => (s.pages[pageId].nodes[nodeId] as InstanceNode).props[prop] as Row[];
/** The section of the page that shows `words`: from its `<section` to its end. */
function section(page: string, words: string) {
  const at = page.indexOf(words);
  expect(at, words).toBeGreaterThan(-1);
  const start = page.lastIndexOf('<section', at);
  return page.slice(start, page.indexOf('</section>', at));
}
/** The `href` of each link in `markup`, with the words it carries. */
const links = (markup: string) =>
  [...markup.matchAll(/<a\b[^>]*\shref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => [m[1], m[2].replace(/<[^>]+>/g, '').trim()] as const);
const entryId = (s: ProjectState, collectionId: string, slug: string) => {
  const found = Object.entries(s.collections[collectionId].entries).find(([, e]) => e.slug === slug);
  expect(found, `${collectionId}/${slug}`).toBeDefined();
  return found![0];
};

describe('Consultant Home: a service renamed and sent elsewhere, an adviser without a portrait', () => {
  it('follows a renamed and re-addressed service, on Home, in Markdown and on the adviser’s profile', async () => {
    let s = kit('consultant');
    s = edit(s, [
      {
        type: 'entry.update',
        collectionId: 'services',
        entryId: 'en_model',
        title: 'Who decides what',
        slug: 'who-decides-what',
        excerpt: 'We find out which decisions wait for the owner, and agree who takes them instead.'
      }
    ]);
    const home = s.site.homePageId;
    const list = section(await html(s, home), 'Where we can help');
    expect(list).toContain('We find out which decisions wait for the owner, and agree who takes them instead.');
    expect(links(list)).toEqual([
      ['/services/who-decides-what/', 'Who decides what'],
      ['/services/growth-planning/', 'Growth planning'],
      ['/services/process-and-systems/', 'Process and systems improvement']
    ]);
    expect(markdown(s, home)).toContain(
      [
        '- **[Who decides what](./services/who-decides-what/)**',
        '  We find out which decisions wait for the owner, and agree who takes them instead.',
        '- **[Growth planning](./services/growth-planning/)**'
      ].join('\n')
    );
    // Nadia's profile still leads to the work she leads, at its new address. Its words are hers to change.
    const team = pageAt(s, '/team/');
    expect(links(await html(s, team))).toContainEqual(['/services/who-decides-what/', 'Operating model reviews']);
    expect(markdown(s, team)).toContain('[Operating model reviews](./services/who-decides-what/)');
  }, 120_000);

  it('keeps the firm’s own services when the list is disconnected to send one row elsewhere', async () => {
    let s = kit('consultant');
    const home = s.site.homePageId;
    const [list] = placed(s, home, 'features.grid');
    const contact = (placed(s, home, 'cta.banner')[0].node.props.primaryLink as LinkValue);
    // A change of address made while connected is carried by the rows kept for later.
    s = edit(s, [
      { type: 'entry.update', collectionId: 'services', entryId: 'en_process', slug: 'process-and-systems-improvement' },
      { type: 'instance.setListSource', owner: list.owner, nodeId: list.nodeId, prop: 'items', source: null }
    ]);
    const kept = rows(s, home, list.nodeId, 'items');
    const excerpt = (id: string) => String(s.collections.services.entries[id].excerpt);
    expect(kept.map((r) => r.title)).toEqual(['Operating model review', 'Growth planning', 'Process and systems improvement']);
    expect(kept.map((r) => r.description)).toEqual(['en_model', 'en_growth', 'en_process'].map(excerpt));
    s = edit(s, [
      { type: 'instance.setProp', owner: list.owner, nodeId: list.nodeId, prop: 'items', itemId: kept[1].id, field: 'title', value: 'Not sure where to start?' },
      { type: 'instance.setProp', owner: list.owner, nodeId: list.nodeId, prop: 'items', itemId: kept[1].id, field: 'link', value: contact }
    ]);
    expect(links(section(await html(s, home), 'Where we can help'))).toEqual([
      ['/services/operating-model-review/', 'Operating model review'],
      ['/contact/', 'Not sure where to start?'],
      ['/services/process-and-systems-improvement/', 'Process and systems improvement']
    ]);
    const md = markdown(s, home);
    expect(md).toContain(`- **[Operating model review](./services/operating-model-review/)**\n  ${excerpt('en_model')}`);
    expect(md).toContain('- **[Not sure where to start?](./contact/)**');
    expect(md).toContain('- **[Process and systems improvement](./services/process-and-systems-improvement/)**');
  }, 120_000);

  it('leaves Nadia’s name leading to her profile without her portrait, and the ways to enquire in place', async () => {
    let s = kit('consultant');
    const home = s.site.homePageId;
    const [team] = placed(s, home, 'team.grid');
    const [nadia, tom] = rows(s, home, team.nodeId, 'people');
    expect(section(await html(s, home), 'The advisers you’ll meet').split('<li')[1]).toContain('<img');
    s = edit(s, [{ type: 'instance.setProp', owner: team.owner, nodeId: team.nodeId, prop: 'people', itemId: nadia.id, field: 'portrait', value: { assetId: null, alt: '' } }]);
    const page = await html(s, home);
    const people = section(page, 'The advisers you’ll meet');
    const [first, second] = people.split('<li').slice(1);
    expect(first).not.toContain('<img');
    expect(links(first)).toEqual([['/team/#nadia-okafor', 'Nadia Okafor']]);
    expect(second).toContain('alt="Portrait of Tom Ashby"');
    expect(links(second)).toEqual([['/team/#tom-ashby', 'Tom Ashby']]);
    expect(tom.name).toBe('Tom Ashby');
    // The opening's action and the closing band both still lead to the enquiry form.
    expect(links(section(page, 'Operations advice for growing businesses'))).toContainEqual(['/contact/', 'Discuss your needs']);
    expect(links(section(page, 'Start with a conversation'))).toContainEqual(['/contact/', 'Discuss your needs']);
    const md = markdown(s, home);
    expect(md).toContain('- [Nadia Okafor](./team/#nadia-okafor)\n  Principal, operations and strategy');
    expect(md.match(/\[Discuss your needs\]\(\.\/contact\/\)/g)).toHaveLength(2);
  }, 120_000);

  it('takes a short explanation where a client chooses a service, under the form’s Closest area', async () => {
    let s = kit('consultant');
    const contact = pageAt(s, '/contact/');
    const [form] = placed(s, contact, 'contact.form');
    const area = rows(s, contact, form.nodeId, 'fields').find((f) => f.name === 'area')!;
    const HINT = 'For the warehouse move, most owners start with process and systems.';
    s = edit(s, [{ type: 'instance.setProp', owner: form.owner, nodeId: form.nodeId, prop: 'fields', itemId: area.id, field: 'hint', value: HINT }]);
    const page = await html(s, contact);
    const select = /<select\b[^>]*name="area"[^>]*>/.exec(page)?.[0] ?? '';
    const described = /aria-describedby="([^"]+)"/.exec(select)?.[1];
    expect(described).toBeDefined();
    expect(page).toContain(`id="${described}">${HINT}</p>`);
  }, 120_000);
});

describe('Law Firm: the practice areas and the assistant’s examples', () => {
  const AREAS = [
    ['Property purchases, leases and tenancy disputes', 'property-and-tenancy'],
    ['Employment agreements and workplace disputes', 'employment'],
    ['Wills, powers of attorney and estate administration', 'wills-and-estates'],
    ['Business formation, contracts and shareholder agreements', 'business-agreements']
  ];

  it('leads each practice area to its own page, in the page and in Markdown, and keeps them when disconnected', async () => {
    let s = kit('law-firm');
    const home = s.site.homePageId;
    expect(links(section(await html(s, home), 'What we act on'))).toEqual(AREAS.map(([title, slug]) => [`/practice-areas/${slug}/`, title]));
    for (const [title, slug] of AREAS) expect(markdown(s, home)).toContain(`- **[${title}](./practice-areas/${slug}/)**`);
    const [list] = placed(s, home, 'features.grid');
    s = edit(s, [{ type: 'instance.setListSource', owner: list.owner, nodeId: list.nodeId, prop: 'items', source: null }]);
    expect(links(section(await html(s, home), 'What we act on'))).toEqual(AREAS.map(([title, slug]) => [`/practice-areas/${slug}/`, title]));
  }, 120_000);

  it('places the service index example with each title as its row’s link, and the contact example with its mail and phone', async () => {
    let s = kit('law-firm');
    const owner = { kind: 'page' as const, id: s.site.homePageId };
    for (const id of ['features-service-index', 'contact-details-firm']) {
      const example = BRAMWELL_EXAMPLES.find((e) => e.id === id)!;
      s = edit(s, [{ type: 'node.insert', owner, componentId: example.componentId }]);
      const nodeId = s.pages[owner.id].rootIds.at(-1)!;
      s = edit(s, [
        ...Object.entries(example.props).map(([prop, value]) => ({ type: 'instance.setProp' as const, owner, nodeId, prop, value })),
        ...(example.variant ? [{ type: 'instance.setVariant' as const, owner, nodeId, axis: 'layout', variant: example.variant }] : [])
      ] as EditOperation[]);
    }
    const page = await html(s, owner.id);
    const index = section(page, 'Three areas of law');
    expect(links(index)).toEqual([
      ['/practice-areas/', 'Property and tenancy'],
      ['/practice-areas/', 'Employment'],
      ['/practice-areas/', 'Wills and estates']
    ]);
    // Each title once: the row's link is its title, not the title again as a label.
    expect(index.split('Employment<').length - 1).toBe(1);
    expect(links(section(page, 'Write to us or call'))).toEqual([
      ['mailto:hello@example.com', 'hello@example.com'],
      ['tel:+15550100100', '+1 555 010 0100']
    ]);
    const md = markdown(s, owner.id);
    expect(md).toContain('- **[Property and tenancy](./practice-areas/)**\n  Buying or selling a home');
    expect(md).toContain('[hello@example.com](mailto:hello@example.com)');
    expect(md).toContain('[+1 555 010 0100](tel:+15550100100)');
    expect(md).toContain('12 Market Street');
  }, 120_000);

  it('writes the plain words beside each phrase on Our approach', async () => {
    const s = kit('law-firm');
    const page = pageAt(s, '/our-approach/');
    const [compare] = placed(s, page, 'hero.split');
    const md = markdown(s, page);
    const facts = rows(s, page, compare.nodeId, 'facts');
    expect(facts.length).toBeGreaterThanOrEqual(3);
    let at = 0;
    for (const fact of facts) {
      expect(fact.value && fact.after).toBeTruthy();
      const phrase = md.indexOf(String(fact.value), at);
      const plain = md.indexOf(String(fact.after), phrase);
      expect(phrase, String(fact.value)).toBeGreaterThan(-1);
      expect(plain, String(fact.after)).toBeGreaterThan(phrase);
      at = plain;
    }
  }, 120_000);
});

describe('the ways to enquire, in every kit’s Markdown copy', () => {
  const CONTACT: Record<string, { route: string; email: string; phone: string }> = {
    consultant: { route: '/contact/', email: 'hello@northline.example', phone: '+1 555 0148' },
    accountant: { route: '/contact/', email: 'hello@clearbrook.example', phone: '+1 555 0172' },
    'law-firm': { route: '/contact/', email: 'hello@alderpractice.example', phone: '+1 555 0182' },
    recruitment: { route: '/contact/', email: 'talent@bridgefield.example', phone: '+44 20 7946 0100' },
    engineering: { route: '/request-a-quote/', email: 'quotes@stonebridge.example', phone: '+1 555 0100' },
    'financial-adviser': { route: '/contact/', email: 'hello@westmereplanning.example', phone: '+1 555 0147' },
    'it-services': { route: '/contact/', email: 'hello@northpoint.example', phone: '+1 555 010 0100' }
  };

  it.each(Object.keys(CONTACT))('%s: the enquiry form’s email and phone are links in Markdown, as on the page', async (id) => {
    const { route, email, phone } = CONTACT[id];
    const s = kit(id);
    const page = pageAt(s, route);
    const tel = `tel:${phone.replace(/[^+\d]/g, '')}`;
    const shown = links(await html(s, page));
    expect(shown).toContainEqual([`mailto:${email}`, email]);
    expect(shown).toContainEqual([tel, phone]);
    const md = markdown(s, page);
    expect(md).toContain(`[${email}](mailto:${email})`);
    expect(md).toContain(`[${phone}](${tel})`);
  }, 120_000);

  it('writes the Consultant form’s title at the page’s level, with its steps', () => {
    const s = kit('consultant');
    const md = markdown(s, pageAt(s, '/contact/'));
    expect(md).toContain('\n## Tell us what is going on\n');
    expect(md).toContain('One adviser reads it');
    expect(md).toContain('A written brief');
  });

  it('leads Recruitment’s two doors and the contact page’s two forms where the page does', async () => {
    const s = kit('recruitment');
    const md = markdown(s, s.site.homePageId);
    expect(md).toContain('[I’m hiring](./employers/)');
    expect(md).toContain('[I’m looking](./candidates/)');
    const contact = pageAt(s, '/contact/');
    expect(links(await html(s, contact))).toEqual(expect.arrayContaining([['/contact/#employers', 'Employers'], ['/contact/#candidates', 'Candidates']]));
  }, 120_000);
});

describe('an edit in each of the other kits', () => {
  it('Accountant: a case study renamed in the index still leads to its own example', async () => {
    let s = kit('accountant');
    const page = pageAt(s, '/case-studies/');
    const [index] = placed(s, page, 'hero.split');
    const [baker] = rows(s, page, index.nodeId, 'facts');
    s = edit(s, [{ type: 'instance.setProp', owner: index.owner, nodeId: index.nodeId, prop: 'facts', itemId: baker.id, field: 'label', value: 'A baker on her own, with a tin of receipts' }]);
    const shown = await html(s, page);
    const examples = links(section(shown, 'A receipt, a rota and a notebook'));
    expect(examples).toContainEqual(['/case-studies/#receipt', 'A baker on her own, with a tin of receipts']);
    expect(examples).toContainEqual(['/case-studies/#rota', 'A shop with staff']);
    expect(examples).toContainEqual(['/case-studies/#notebook', 'A new repair business']);
    for (const target of ['receipt', 'rota', 'notebook']) expect(shown).toContain(`id="${target}"`);
    const md = markdown(s, page);
    expect(md).toContain('[A baker on her own, with a tin of receipts](./case-studies/#receipt)');
    expect(md).toContain('[A shop with staff](./case-studies/#rota)');
  }, 120_000);

  it('Recruitment: a closed role leaves every list, and the open roles’ section leaves the page once none is open', async () => {
    let s = kit('recruitment');
    const opportunities = Object.entries(s.collections.opportunities.entries);
    const open = opportunities.filter(([, e]) => (e.values as Record<string, unknown>)?.status === 'open').map(([id]) => id);
    s = edit(s, [{ type: 'entry.update', collectionId: 'opportunities', entryId: entryId(s, 'opportunities', 'financial-controller'), values: { status: 'closed' } }]);
    const home = s.site.homePageId;
    const candidates = pageAt(s, '/candidates/');
    for (const page of [home, candidates]) {
      const shown = links(await html(s, page));
      expect(shown.map(([href]) => href)).not.toContain('/opportunities/financial-controller/');
      expect(shown).toContainEqual(['/opportunities/platform-engineer/', 'Platform engineer']);
      const md = markdown(s, page);
      expect(md).not.toContain('Financial controller');
      expect(md).toContain('[Platform engineer](./opportunities/platform-engineer/)');
    }
    // Home lists every role still open.
    const stillOpen = open.filter((id) => s.collections.opportunities.entries[id].slug !== 'financial-controller');
    const roles = (shown: ReadonlyArray<readonly [string, string]>) => shown.map(([href]) => href).filter((href) => /^\/opportunities\/[^/]+\/$/.test(href));
    expect(new Set(roles(links(await html(s, home))))).toEqual(new Set(stillOpen.map((id) => `/opportunities/${s.collections.opportunities.entries[id].slug}/`)));
    s = edit(s, open.map((id) => ({ type: 'entry.update' as const, collectionId: 'opportunities', entryId: id, values: { status: 'closed' } })));
    expect(await html(s, home)).not.toContain('Roles we are recruiting for now');
    expect(markdown(s, home)).not.toContain('Roles we are recruiting for now');
    for (const page of [home, candidates]) expect(roles(links(await html(s, page))), s.pages[page].route).toEqual([]);
  }, 120_000);

  it('Engineering: a capability rewritten by hand, the list disconnected, still opens its own page', async () => {
    let s = kit('engineering');
    const home = s.site.homePageId;
    const [list] = placed(s, home, 'features.grid');
    s = edit(s, [{ type: 'instance.setListSource', owner: list.owner, nodeId: list.nodeId, prop: 'items', source: null }]);
    const [cnc] = rows(s, home, list.nodeId, 'items');
    s = edit(s, [{ type: 'instance.setProp', owner: list.owner, nodeId: list.nodeId, prop: 'items', itemId: cnc.id, field: 'description', value: 'Turned and milled parts from one-offs to a few thousand a year.' }]);
    const grid = section(await html(s, home), 'What we do in the shop');
    const shown = links(grid);
    expect(grid).toContain('Turned and milled parts from one-offs to a few thousand a year.');
    expect(shown[0]).toEqual(['/capabilities/cnc-machining/', 'CNC machining']);
    // Every capability leads to its own page, found by its title.
    const page = new Map(Object.values(s.collections.capabilities.entries).map((e) => [e.title, `/capabilities/${e.slug}/`]));
    expect(shown.length).toBe(page.size);
    for (const [href, title] of shown) expect(href, title).toBe(page.get(title));
    expect(markdown(s, home)).toContain('- **[CNC machining](./capabilities/cnc-machining/)**');
  }, 120_000);

  it('Financial Adviser: the services list disconnected keeps its three services in order, each to its own page', async () => {
    let s = kit('financial-adviser');
    const home = s.site.homePageId;
    const before = links(section(await html(s, home), 'Three areas of planning'));
    const [, scope] = placed(s, home, 'features.grid');
    s = edit(s, [{ type: 'instance.setListSource', owner: scope.owner, nodeId: scope.nodeId, prop: 'items', source: null }]);
    const [first] = rows(s, home, scope.nodeId, 'items');
    s = edit(s, [{ type: 'instance.setProp', owner: scope.owner, nodeId: scope.nodeId, prop: 'items', itemId: first.id, field: 'description', value: 'Pensions, savings and what to draw first.' }]);
    const page = section(await html(s, home), 'Three areas of planning');
    const pages = ['retirement-planning', 'family-change-planning', 'business-owner-planning'].map((slug) => `/services/${slug}/`);
    expect(before.map(([href]) => href).sort()).toEqual([...pages].sort());
    expect(links(page)).toEqual(before);
    expect(page.split('<li')[1]).toContain('Pensions, savings and what to draw first.');
    const md = markdown(s, home);
    for (const [href, title] of before) expect(md).toContain(`- **[${title}](.${href})**`);
  }, 120_000);

  it('IT services: a service given a new address is followed by every link to it', async () => {
    let s = kit('it-services');
    const old = `/services/${s.collections.services.entries.en_managed.slug}/`;
    s = edit(s, [{ type: 'entry.update', collectionId: 'services', entryId: 'en_managed', slug: 'support-for-your-team' }]);
    let followed = 0;
    for (const page of s.site.pageOrder) {
      const shown = links(await html(s, page)).map(([href]) => href);
      expect(shown, s.pages[page].route).not.toContain(old);
      followed += shown.filter((href) => href === '/services/support-for-your-team/').length;
      expect(markdown(s, page)).not.toContain(`(.${old})`);
    }
    expect(followed).toBeGreaterThan(1);
  }, 120_000);
});

describe('the rows a service list keeps for when it is disconnected', () => {
  const service = (entryId: string, title: string, publishedAt?: string) => known(entryId, { title, slug: entryId, excerpt: `About ${title}.`, ...(publishedAt ? { publishedAt } : {}) });
  const icons = { en_a: 'compass', en_b: 'house', en_c: 'users' };

  it('keeps the order the connection shows: by date either way, then by title on one date', () => {
    const entries = [service('en_b', 'Beta', '2026-02-01'), service('en_c', 'Alpha', '2026-02-01'), service('en_a', 'Gamma', '2026-01-01')];
    expect(keptRows(entries, 'asc', icons).map((r) => r.title)).toEqual(['Gamma', 'Alpha', 'Beta']);
    expect(keptRows(entries, 'desc', icons).map((r) => r.title)).toEqual(['Alpha', 'Beta', 'Gamma']);
    expect(keptRows(entries, 'asc', icons)[0]).toEqual({ icon: 'compass', title: 'Gamma', description: 'About Gamma.', linkLabel: '', link: { type: 'entry', target: 'en_a' } });
  });

  it('asks for each entry’s date and icon rather than guessing', () => {
    expect(() => keptRows([service('en_a', 'Gamma')], 'asc', icons)).toThrow(/en_a needs its entry's date/);
    expect(() => keptRows([service('en_d', 'Delta', '2026-01-01')], 'asc', icons)).toThrow(/en_d needs an icon/);
  });
});
