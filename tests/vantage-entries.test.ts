import { rmSync } from 'node:fs';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { tok } from '@catalogue/dsl';
import { listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { applyOperations } from '@pipeline/apply';
import { generateProject } from '@generator/index';
import { bundlePages } from '@builder-scripts/packs/previews';
import { VANTAGE_PACK } from '@themes/vantage';
import { packOf } from '../shared/release';

const previous = listThemes();
beforeAll(() => registerPacks([packOf(VANTAGE_PACK, process.cwd()).pack]));
afterAll(() => registerPacks(previous));

it('keeps the publication date with the Vantage heading and links only to available neighbours', async () => {
  const state = createStarterState('foldwell-press', 'Foldwell Press', false, 'vantage');
  const slugs = ['why-we-sew', 'preparing-a-file', 'paper-for-photo-books'];
  const routes = slugs.map((slug) => `src/routes/guides/${slug}/+page.svelte`);
  const { module, dir } = await bundlePages(new Map(generateProject(state)), routes);
  try {
    for (const [index, page] of module.pages.entries()) {
      const html = module.render(page, { props: {} }).body.replace(/<!--.*?-->/g, '');
      const article = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/)?.[1] ?? '';
      const headline = article.split('</section>')[0];
      expect(headline).toMatch(/<\/h1>\s*<p[^>]*><time datetime="\d{4}-\d\d-\d\d">[^<]+<\/time>/);
      expect(article.match(/<time\b/g)).toHaveLength(1);
      const nav = article.slice(article.lastIndexOf('<nav'));
      const links = [...nav.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
      const neighbours = [slugs[index - 1], slugs[index + 1]].filter(Boolean);
      expect(links.map(([, href]) => href)).toEqual(neighbours.map((slug) => `/guides/${slug}/`));
      for (const [, , content] of links) {
        expect(content).toMatch(/<span[^>]*>(Previous|Next)<\/span>\s*<span[^>]*>[^<]+<\/span>/);
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('keeps Foldwell short notes in the directory and puts service titles directly after the breadcrumb', async () => {
  const state = createStarterState('foldwell-press', 'Foldwell Press', false, 'vantage');
  const slugs = ['book-printing', 'hand-binding', 'letterpress', 'large-format'];
  const routes = ['src/routes/services/+page.svelte', ...slugs.map((slug) => `src/routes/services/${slug}/+page.svelte`)];
  const { module, dir } = await bundlePages(new Map(generateProject(state)), routes);
  try {
    const [directory, ...services] = module.pages.map((page) => module.render(page, { props: {} }).body.replace(/<!--.*?-->/g, ''));
    expect(directory).toContain('A printed proof first');
    expect(services).toHaveLength(slugs.length);
    for (const html of services) {
      expect(html).toContain('href="/services/"');
      expect(html).toMatch(/<\/nav>\s*<h1\b/);
      expect(html).not.toContain('intro__eyebrow');
      expect(html).not.toContain('intro__fact');
      expect(html).toMatch(/<a [^>]*href="\/services\/"[^>]*>All services<\/a>/);
      expect(html.match(/href="\/services\//g)).toHaveLength(2);
      expect(html.match(/href="\/quote\/\?enquiry=/g)).toHaveLength(2);
    }
    const text = services.map((html) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '));
    expect(text[0]).toContain('25 copies From $9 each 100 copies From $6 each 500 copies From $4 each');
    expect(text[1]).toContain('1 copy From $65');
    expect(text[2]).toContain('100 A6 cards From $140');
    expect(text[3]).toContain('A0');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('opens the Foldwell quote with direct contact and clearly bounded print fields before personal details', async () => {
  const state = createStarterState('foldwell-press', 'Foldwell Press', false, 'vantage');
  const { module, dir } = await bundlePages(new Map(generateProject(state)), ['src/routes/quote/+page.svelte']);
  try {
    const html = module.render(module.pages[0], { props: {} }).body.replace(/<!--.*?-->/g, '');
    const [intro, form] = html.split('<form ');
    expect(intro).toContain('so-form--fields-boxed');
    expect(intro).toContain('href="tel:+15550119"');
    expect(intro).toContain('href="mailto:hello@foldwell.example"');
    expect(intro).toContain('so-form__status--alternative');
    expect(intro).not.toContain('so-form__notes');
    expect([...form.matchAll(/<(?:input|textarea)\b[^>]*\bname="([^"]+)"/g)].map((m) => m[1]).slice(0, 5))
      .toEqual(['kind', 'copies', 'message', 'name', 'email']);
    expect(form).toMatch(/<textarea\b[^>]*\brows="3"/);
    expect(form).toMatch(/<button\b[^>]*\bdisabled/);
    expect(form).toContain('href="/privacy/"');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it.each([
  ['foldwell-press', 'Foldwell Press', 'print files', 'hello@foldwell.example'],
  ['common-tongue', 'Common Tongue', 'interpreters and translators', 'hello@commontongue.example'],
  ['kestrel-hire', 'Kestrel Event Hire', 'what you share with the crew', 'bookings@kestrelhire.example'],
  ['saturday-school', 'The Saturday School', 'what you share with tutors', 'hello@saturdayschool.example']
] as const)('asks %s owners to replace the sample text with their own privacy notice', async (starter, name, subject, email) => {
  const state = createStarterState(starter, name, false, 'vantage');
  const { module, dir } = await bundlePages(new Map(generateProject(state)), ['src/routes/privacy/+page.svelte']);
  try {
    const html = module.render(module.pages[0], { props: {} }).body.replace(/<!--.*?-->/g, '');
    expect(html).toContain('Before you publish, replace the text below with your own privacy notice.');
    expect([...html.matchAll(/<h2\b[^>]*>([^<]+)<\/h2>/g)].map((m) => m[1]))
      .toEqual(['What we collect', 'How we use your details', 'Who to contact']);
    expect(html).toContain(subject);
    expect(html).toContain('href="mailto:' + email + '"');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('explains the two Common Tongue services on Home and keeps the route labels in the directory', async () => {
  const state = createStarterState('common-tongue', 'Common Tongue', false, 'vantage');
  const routes = ['src/routes/+page.svelte', 'src/routes/languages/+page.svelte'];
  const { module, dir } = await bundlePages(new Map(generateProject(state)), routes);
  try {
    const [home, directory] = module.pages.map((page) => module.render(page, { props: {} }).body.replace(/<!--.*?-->/g, ''));
    expect(home).not.toContain('features__kicker');
    expect(home).toMatch(/features__note[^>]*>In person or by video</);
    expect(home).toMatch(/features__note[^>]*>Letters, reports and instructions</);
    expect(home.match(/features__title-link/g)).toHaveLength(2);
    for (const slug of ['interpreting', 'translation']) {
      const link = 'href="/languages/' + slug + '/"';
      expect(home).toContain(link);
      expect(directory).toContain(link);
    }
    expect(directory).toMatch(/features__kicker[^>]*>Meetings</);
    expect(directory).toMatch(/features__kicker[^>]*>Documents</);
    expect(directory).toContain('Both directions');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('keeps published language pairs reachable when a service is withdrawn and follows the remaining service after a rename', async () => {
  const initial = createStarterState('common-tongue', 'Common Tongue', false, 'vantage');
  const collectionId = 'languages';
  const { state } = applyOperations(initial, [
    { type: 'entry.update', collectionId, entryId: 'en_interpreting', draft: true },
    { type: 'entry.update', collectionId, entryId: 'en_translation', title: 'Document translation', slug: 'documents' }
  ]);
  const { module, dir } = await bundlePages(new Map(generateProject(state)), ['src/routes/languages/+page.svelte']);
  try {
    const html = module.render(module.pages[0], { props: {} }).body.replace(/<!--.*?-->/g, '');
    const links = [...html.matchAll(/href="(\/languages\/[^"]+)"/g)].map((m) => m[1]);
    expect(links).toEqual(['/languages/documents/', '/languages/english-and-french/', '/languages/italian-to-english/', '/languages/english-and-spanish/']);
    expect(html.match(/href="\/request\/"/g)).toHaveLength(1);
    expect(html.match(/href="\/rates\/"/g)).toHaveLength(1);
    expect(html).toContain('Document translation');
    expect(html).toContain('Documents, including meeting minutes');
    expect(html).toContain('Interpreting for conversations');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('retains both Common Tongue enquiry buttons when the directory is empty', async () => {
  const initial = createStarterState('common-tongue', 'Common Tongue', false, 'vantage');
  const collectionId = 'languages';
  const { state } = applyOperations(initial, Object.keys(initial.collections[collectionId].entries).map((entryId) => ({
    type: 'entry.update' as const, collectionId, entryId, draft: true
  })));
  const { module, dir } = await bundlePages(new Map(generateProject(state)), ['src/routes/languages/+page.svelte']);
  try {
    const html = module.render(module.pages[0], { props: {} }).body.replace(/<!--.*?-->/g, '');
    expect(html).toContain('No services are listed');
    expect(html).not.toContain('href="/languages/');
    expect(html.match(/features__request-button/g)).toHaveLength(2);
    expect(html).toContain('href="/request/"');
    expect(html).toContain('href="/rates/"');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('gives service and language pair entries section padding without changing the spacing between rows', () => {
  const layout = VANTAGE_PACK.collectionLayouts?.find((item) => item.id === 'language-service');
  const guides = Object.values(layout?.tree.nodes ?? {}).filter((node) =>
    'componentId' in node && node.componentId === 'content.service-guide');
  expect(guides).toHaveLength(2);
  for (const guide of guides) {
    expect(guide).toMatchObject({ overrides: { root: { base: { paddingBlock: tok('space.section') } } } });
  }
});

it('keeps Common Tongue interpreting choices and hourly rates in sync with published entries', async () => {
  const initial = createStarterState('common-tongue', 'Common Tongue', false, 'vantage');
  const collectionId = 'languages';
  const { state } = applyOperations(initial, [
    { type: 'entry.update', collectionId, entryId: 'en_interpreting', slug: 'meetings', values: { rate: '$98' } },
    { type: 'entry.update', collectionId, entryId: 'en_french', draft: true },
    { type: 'entry.update', collectionId, entryId: 'en_spanish', title: 'English & Spanish' }
  ]);
  const { module, dir } = await bundlePages(new Map(generateProject(state)), [
    'src/routes/languages/meetings/+page.svelte', 'src/routes/rates/+page.svelte'
  ]);
  try {
    const [guide, rates] = module.pages.map((page) => module.render(page, { props: {} }).body.replace(/<!--.*?-->/g, ''));
    for (const html of [guide, rates]) {
      expect(html).toContain('$98');
      expect(html).not.toContain('$85');
    }
    expect(guide).toContain('href="/request/?enquiry=English%20%26%20Spanish"');
    expect(guide.match(/\?enquiry=/g)).toHaveLength(1);
    expect(guide).not.toContain('French');
    expect(guide).not.toContain('Italian');
    expect(guide).toContain('All languages and services');
    expect(guide).not.toContain('Next:');
    expect(rates).toContain('$0.18');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('keeps the Common Tongue meeting request usable when no spoken pairs are published', async () => {
  const initial = createStarterState('common-tongue', 'Common Tongue', false, 'vantage');
  const { state } = applyOperations(initial, ['en_french', 'en_spanish'].map((entryId) => ({
    type: 'entry.update' as const, collectionId: 'languages', entryId, draft: true
  })));
  const { module, dir } = await bundlePages(new Map(generateProject(state)), ['src/routes/languages/interpreting/+page.svelte']);
  try {
    const html = module.render(module.pages[0], { props: {} }).body;
    expect(html).not.toContain('To request an interpreter, choose');
    expect(html).not.toContain('?enquiry=');
    expect(html.match(/href="\/request\/"/g)).toHaveLength(2);
    expect(html).toContain('href="/languages/"');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('links Common Tongue translation pairs to their pages and quotes the published price per original word', async () => {
  const initial = createStarterState('common-tongue', 'Common Tongue', false, 'vantage');
  const collectionId = 'languages';
  const { state } = applyOperations(initial, [
    { type: 'entry.update', collectionId, entryId: 'en_translation', slug: 'documents', values: { rate: '$0.21' } },
    { type: 'entry.update', collectionId, entryId: 'en_italian', slug: 'italian' }
  ]);
  const { module, dir } = await bundlePages(new Map(generateProject(state)), [
    'src/routes/languages/documents/+page.svelte', 'src/routes/rates/+page.svelte'
  ]);
  try {
    const [guide, rates] = module.pages.map((page) => module.render(page, { props: {} }).body.replace(/<!--.*?-->/g, ''));
    expect(guide).toContain('href="/rates/"');
    expect(guide).toContain('href="mailto:hello@commontongue.example"');
    expect(guide).not.toContain('?enquiry=');
    expect(guide).not.toContain('Spanish');
    expect(guide).toContain('href="/languages/english-and-french/"');
    expect(guide).toContain('href="/languages/italian/"');
    const text = guide.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ');
    expect(text).toContain('We translate both ways between English and French. We also translate from Italian to English.');
    expect(text).toContain('$0.21 per original word');
    expect(rates).toContain('$0.21');
    expect(rates).not.toContain('$0.18');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it.each([false, true])('keeps only published Common Tongue written pairs when Italian is withdrawn and French draft is %s', async (draft) => {
  const initial = createStarterState('common-tongue', 'Common Tongue', false, 'vantage');
  const { state } = applyOperations(initial, [
    { type: 'entry.update', collectionId: 'languages', entryId: 'en_italian', draft: true },
    { type: 'entry.update', collectionId: 'languages', entryId: 'en_french', draft }
  ]);
  const { module, dir } = await bundlePages(new Map(generateProject(state)), ['src/routes/languages/translation/+page.svelte']);
  try {
    const html = module.render(module.pages[0], { props: {} }).body;
    expect(html.includes('guide__choices')).toBe(!draft);
    expect(html.includes('href="/languages/english-and-french/"')).toBe(!draft);
    expect(html).not.toContain('Italian');
    expect(html).toContain('href="/rates/"');
    expect(html).toContain('href="mailto:hello@commontongue.example"');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('keeps the two Common Tongue services and rates tied to the selected language pair', async () => {
  const initial = createStarterState('common-tongue', 'Common Tongue', false, 'vantage');
  const collectionId = 'languages';
  const { state } = applyOperations(initial, [
    { type: 'entry.update', collectionId, entryId: 'en_interpreting', slug: 'meetings', values: { rate: '$96' } },
    { type: 'entry.update', collectionId, entryId: 'en_translation', title: 'Document translation', values: { rate: '$0.24' } },
    { type: 'entry.update', collectionId, entryId: 'en_french', title: 'French & English' }
  ]);
  const { module, dir } = await bundlePages(new Map(generateProject(state)), ['src/routes/languages/english-and-french/+page.svelte']);
  try {
    const html = module.render(module.pages[0], { props: {} }).body.replace(/<!--.*?-->/g, '');
    const text = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
    expect(text).toContain('French &amp; English Both directions');
    expect(text).toContain('$96 per hour Request an interpreter');
    expect(text).toContain('Document translation Tell us whether');
    expect(text).toContain('$0.24 per original word Get a translation quote');
    expect(html).toContain('href="/request/?enquiry=French%20%26%20English"');
    expect(html).toContain('href="/rates/"');
    expect(html.match(/\?enquiry=/g)).toHaveLength(1);
    expect(html).toContain('All languages and services');
    expect(html).not.toContain('Next:');
    expect(html).not.toContain('Previous:');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it.each([false, true])('withdraws a Common Tongue service from a pair without moving its details to the other service (both withdrawn %s)', async (both) => {
  const initial = createStarterState('common-tongue', 'Common Tongue', false, 'vantage');
  const collectionId = 'languages';
  const { state } = applyOperations(initial, [
    { type: 'entry.update', collectionId, entryId: 'en_interpreting', draft: true },
    { type: 'entry.update', collectionId, entryId: 'en_translation', draft: both }
  ]);
  const { module, dir } = await bundlePages(new Map(generateProject(state)), ['src/routes/languages/english-and-french/+page.svelte']);
  try {
    const html = module.render(module.pages[0], { props: {} }).body;
    expect(html).not.toContain('$85');
    expect(html).not.toContain('/request/');
    expect(html).not.toContain('how many people will speak');
    expect(html.includes('Tell us whether you need the minutes')).toBe(!both);
    expect(html.includes('href="/rates/"')).toBe(!both);
    expect(html).toContain('href="/languages/"');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('keeps each Common Tongue rate with its own action and drops both when the rate is cleared', async () => {
  const initial = createStarterState('common-tongue', 'Common Tongue', false, 'vantage');
  const { state } = applyOperations(initial, [
    { type: 'entry.update', collectionId: 'languages', entryId: 'en_translation', values: { rate: '' } }
  ]);
  for (const site of [initial, state]) {
    const { module, dir } = await bundlePages(new Map(generateProject(site)), ['src/routes/rates/+page.svelte']);
    try {
      const html = module.render(module.pages[0], { props: {} }).body.replace(/<!--.*?-->/g, '');
      const services = html.match(/<section class="guide__service\b[^>]*>.*?<\/section>/gs) ?? [];
      expect(services).toHaveLength(site === initial ? 2 : 1);
      expect(services[0]).toContain('$85');
      expect(services[0]).toContain('href="/request/"');
      if (site === initial) {
        expect(services[1]).toContain('$0.18');
        expect(services[1]).toContain('href="mailto:hello@commontongue.example"');
      } else {
        expect(html).not.toContain('$0.18');
        expect(html).not.toContain('mailto:');
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

it.each([
  { item: 'Staging', note: 'Decks from 2 by 1 m', rate: 'per deck per day', details: /Stage size[\s\S]*2 m by 1 m[\s\S]*Stage height[\s\S]*40 or 60 cm/ },
  { item: 'Sound', note: 'Seated or standing', rate: 'by the day', details: /Speakers[\s\S]*100 guests[\s\S]*200 seated guests[\s\S]*Microphones[\s\S]*two wireless microphones/ },
  { item: 'Lighting', note: 'Warm or coloured', rate: 'by the day', details: /In the hall[\s\S]*festoon lights[\s\S]*seating plan[\s\S]*On stage[\s\S]*stage width/ },
  { item: 'Power', note: 'Quiet generators', rate: '6 kW generator by the day', details: /What’s included[\s\S]*fuel[\s\S]*What needs power[\s\S]*wattage/ }
])('keeps the $item note in Hire and links to packages after the equipment details', async ({ item, note, rate, details }) => {
  for (const withImages of [false, true]) {
    const state = createStarterState('kestrel-hire', 'Kestrel Event Hire', withImages, 'vantage');
    const { module, dir } = await bundlePages(new Map(generateProject(state)), [
      'src/routes/hire/+page.svelte', `src/routes/hire/${item.toLowerCase()}/+page.svelte`
    ]);
    try {
      const [directory, entry] = module.pages.map((page) => module.render(page, { props: {} }).body.replace(/<!--.*?-->/g, ''));
      expect(directory).toContain(note);
      expect(entry).toMatch(/<\/nav>\s*<h1\b/);
      expect(entry).not.toContain('intro__eyebrow');
      expect(entry).toContain(rate);
      expect(entry.match(/<h1\b/g)).toHaveLength(1);
      expect(entry.includes('intro__figure')).toBe(withImages && item !== 'Power');
      expect(entry).toContain(`href="/quote/?enquiry=${item}"`);
      expect(entry.match(/href="\/packages\/"/g)).toHaveLength(1);
      expect(entry).toMatch(/href="\/packages\/"[^>]*>Compare packages/);
      expect(entry.split('href="/packages/"')[0]).toMatch(details);
      expect(entry).not.toContain('so-entry-nav');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

it('shows delivery limits once and carries each Kestrel package into Check a date', async () => {
  const state = createStarterState('kestrel-hire', 'Kestrel Event Hire', false, 'vantage');
  const { module, dir } = await bundlePages(new Map(generateProject(state)), ['src/routes/packages/+page.svelte']);
  try {
    const html = module.render(module.pages[0], { props: {} }).body.replace(/<!--.*?-->/g, '');
    expect(html).toMatch(/<h1\b[^>]*>[^]*?Hire packages[^]*?<\/h1>/);
    expect(html).toContain('Every package includes a crew.');
    expect(html.match(/60 miles/g)).toHaveLength(1);
    expect(html.match(/30 miles/g)).toHaveLength(1);
    const rows = html.split(/<li class="pricing__plan\b/);
    expect(rows[0]).toContain('Delivery costs extra beyond 30 miles.');
    expect(rows).toHaveLength(4);
    for (const [i, name] of ['Hall party', 'Wedding reception', 'Outdoor stage'].entries()) {
      const row = rows[i + 1];
      expect(row).toContain(name);
      expect(row).toContain(['$650', '$1,200', '$2,400'][i]);
      expect(row).toContain('a day');
      expect(row).toContain(`href="/quote/?enquiry=${encodeURIComponent(name)}"`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('links Morrow’s accessible shop and pickup hours to the same number as the workshop', async () => {
  const state = createStarterState('morrow-cycles', 'Morrow Cycle Co.', false, 'vantage');
  const routes = ['visit', 'workshop', 'privacy'].map((slug) => `src/routes/${slug}/+page.svelte`);
  const { module, dir } = await bundlePages(new Map(generateProject(state)), routes);
  try {
    const [visit, workshop, privacy] = module.pages.map((page) => module.render(page, { props: {} }).body.replace(/<!--.*?-->/g, ''));
    for (const html of [visit, workshop]) {
      expect(html).toContain('href="tel:+15035550163"');
      expect(html).toContain('(503) 555-0163');
    }
    expect(visit).toContain('id="hours"');
    expect(visit).toContain('Call ahead for Saturday pickup.');
    expect(visit).toContain('href="/workshop/#book"');
    expect(privacy).toContain('replace the text below with your own privacy notice');
    expect(privacy).toContain('preferred drop-off date');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('shows three priced bikes before the fitting photograph and shop link', async () => {
  const site = createStarterState('morrow-cycles', 'Morrow Cycle Co.', true, 'vantage');
  const { module, dir } = await bundlePages(new Map(generateProject(site)), ['src/routes/bikes/+page.svelte']);
  try {
    const html = module.render(module.pages[0], { props: {} }).body.replace(/<!--.*?-->/g, '');
    expect(html).toContain('features--layout-three-columns');
    expect(html.match(/<img\b/g)).toHaveLength(4);
    expect(html).toMatch(/Town bikes.*From \$550.*Touring bikes.*From \$1,100.*Gravel bikes.*From \$1,400/s);
    expect(html).toContain('media--frame-bleed');
    expect(html).toContain('href="/visit/"');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('separates Morrow’s free weekly rides from dated events and their fees', async () => {
  const site = createStarterState('morrow-cycles', 'Morrow Cycle Co.', true, 'vantage');
  const { module, dir } = await bundlePages(new Map(generateProject(site)), ['src/routes/rides/+page.svelte']);
  try {
    const html = module.render(module.pages[0], { props: {} }).body.replace(/<!--.*?-->/g, '');
    expect(html).toContain('along a river in the Pacific Northwest');
    expect(html).toContain('href="/visit/"');
    expect(html).toMatch(/Free weekly rides.*Saturday.*9 am.*Wednesday.*6:30 pm.*Special rides and workshops/s);
    expect(html).toMatch(/New Year gravel ride.*replaces the 9 am social ride.*Free.*How to fix a flat.*\$10/s);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('previews four workshop prices at Morrow and keeps a direct route to all services', async () => {
  const state = createStarterState('morrow-cycles', 'Morrow Cycle Co.', true, 'vantage');
  const { module, dir } = await bundlePages(new Map(generateProject(state)), ['src/routes/+page.svelte']);
  try {
    const html = module.render(module.pages[0], { props: {} }).body.replace(/<!--.*?-->/g, '');
    expect(html).toContain('Bike sales');
    expect(html).toContain('menu__ledger--preview');
    expect(html.match(/class="menu__price\b/g)).toHaveLength(4);
    expect(html).toMatch(/href="\/workshop\/"[^>]*>All workshop prices/);
    expect(html.match(/href="\/workshop\/#book"/g)).toHaveLength(2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('keeps Morrow service prices and turnaround in sync and sends walk-ins to shop hours', async () => {
  const initial = createStarterState('morrow-cycles', 'Morrow Cycle Co.', true, 'vantage');
  const { state } = applyOperations(initial, [{
    type: 'entry.update', collectionId: 'services', entryId: 'en_standardservice',
    values: { price: '$49', fact: 'Next day' }
  }]);
  const { module, dir } = await bundlePages(new Map(generateProject(state)), [
    'src/routes/+page.svelte', 'src/routes/workshop/+page.svelte',
    'src/routes/workshop/standard-service/+page.svelte', 'src/routes/workshop/puncture/+page.svelte'
  ]);
  try {
    const [home, list, service, flat] = module.pages.map((page) => module.render(page, { props: {} }).body.replace(/<!--.*?-->/g, ''));
    for (const html of [home, list, service]) {
      expect(html).toContain('$49');
      expect(html).toContain('Next day');
      expect(html).not.toContain('$45');
    }
    expect(list).toMatch(/id="prices".*Wheel build.*Custom work.*mailto:shop@morrowcycles.example/s);
    expect(service).toContain('href="/workshop/?enquiry=Standard%20service#book"');
    expect(service).toContain('href="/workshop/#prices"');
    expect(service).not.toMatch(/Previous:|Next:/);
    expect(flat).toContain('href="/visit/#hours"');
    expect(flat).not.toContain('?enquiry=');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('features one Saturday School course per sample subject and keeps the full timetable on Courses', async () => {
  const initial = createStarterState('saturday-school', 'The Saturday School', true, 'vantage');
  const files = new Map(generateProject(initial));
  const { module, dir } = await bundlePages(files, ['src/routes/+page.svelte', 'src/routes/courses/+page.svelte']);
  try {
    const [home, courses] = module.pages.map((page) => module.render(page, { props: {} }).body.replace(/<!--.*?-->/g, ''));
    expect(home).toMatch(/Wheel-throwing for beginners.*Watercolour landscapes.*Salads on a windowsill/s);
    expect(home).not.toContain('Pinch pots with lids');
    expect(courses).toMatch(/Wheel-throwing for beginners.*Watercolour landscapes.*Pinch pots with lids.*Salads on a windowsill/s);
    expect(home).toContain('href="/tutors/eve-ford/"');
    expect(home).toContain('href="/courses/salad-gardening/"');
    expect(home).toMatch(/href="\/courses\/"[^>]*>All courses/);
    const text = home.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    expect(text).toContain('Wheel-throwing for beginners with Eve Ford');
    expect(text).toContain('Watercolour landscapes with Nora Bell');
    expect(text).toContain('Salads on a windowsill with Ben Carter');
    expect(home).toContain('3 hours</span> from 10 am');
    expect(text).toContain('January 16, 2027 3 hours from 10 am $85');
    expect(text).toContain('February 6, 2027 2 hours from 10 am $35');
    const icons = files.get('src/lib/siteorigin/runtime/icons.js');
    expect(icons).toContain('"calendar"');
    expect(icons).toContain('"clock"');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('updates the featured Saturday School dates independently of the wording of prerequisites', async () => {
  const initial = createStarterState('saturday-school', 'The Saturday School', true, 'vantage');
  const collectionId = 'courses';
  const { state } = applyOperations(initial, [
    { type: 'entry.update', collectionId, entryId: 'en_wheel', values: { showOnHome: false } },
    { type: 'entry.update', collectionId, entryId: 'en_pinch', values: { showOnHome: true } },
    { type: 'entry.update', collectionId, entryId: 'en_salads', values: { when: '2027-01-09T15:30', level: 'Bring gloves.' } }
  ]);
  const { module, dir } = await bundlePages(new Map(generateProject(state)), ['src/routes/+page.svelte']);
  try {
    const html = module.render(module.pages[0], { props: {} }).body.replace(/<!--.*?-->/g, '');
    const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    expect(text).toMatch(/Salads on a windowsill.*January 9, 2027 2 hours from 3:30 pm.*Bring gloves\..*Watercolour landscapes.*Pinch pots with lids/);
    expect(text).not.toContain('Wheel-throwing for beginners');
    expect(text).not.toContain('Bring gloves..');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('keeps Saturday School course navigation separate from the optional practice sheet', async () => {
  const initial = createStarterState('saturday-school', 'The Saturday School', true, 'vantage');
  const { state } = applyOperations(initial, [
    { type: 'entry.update', collectionId: 'courses', entryId: 'en_landscape', values: { sheet: '' } }
  ]);
  const { module, dir } = await bundlePages(new Map(generateProject(state)), [
    'src/routes/courses/wheel-throwing-for-beginners/+page.svelte',
    'src/routes/courses/watercolour-landscapes/+page.svelte'
  ]);
  try {
    const [wheel, landscape] = module.pages.map((page) => {
      const html = module.render(page, { props: {} }).body.replace(/<!--.*?-->/g, '');
      return html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/)?.[1] ?? '';
    });
    const lists = [...wheel.matchAll(/<dl\b[^>]*>([\s\S]*?)<\/dl>/g)];
    expect(lists).toHaveLength(2);
    const [session, facts] = lists.map((match) => match[1]);
    expect(session.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()).toBe('When January 16, 2027 at 10:00 AM Fee $85 including materials');
    expect(facts).toMatch(/Where.*Pottery room.*Duration.*3 hours.*Tutor.*Eve Ford.*Level.*No experience needed/s);
    expect(wheel.match(/No experience needed/g)).toHaveLength(1);
    expect(wheel).toContain('Practise making a bowl');
    expect(wheel).toContain('download="wheel-throwing-for-beginners.txt"');
    expect(landscape).not.toMatch(/Take-home sheet|download=|Download sheet/);
    for (const article of [wheel, landscape]) {
      expect(article).toMatch(/href="\/courses\/"[^>]*>Compare course dates<\/a>\s*<\/div>\s*<\/div>\s*$/);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('keeps the Saturday School fee note with the current price and the description below the enquiry', async () => {
  const initial = createStarterState('saturday-school', 'The Saturday School', true, 'vantage');
  const { state } = applyOperations(initial, [
    { type: 'entry.update', collectionId: 'courses', entryId: 'en_landscape', values: { fee: '$52', feeNote: 'including brushes' } },
    { type: 'entry.update', collectionId: 'courses', entryId: 'en_wheel', values: { fee: '' } }
  ]);
  const { module, dir } = await bundlePages(new Map(generateProject(state)), [
    'src/routes/courses/watercolour-landscapes/+page.svelte',
    'src/routes/courses/wheel-throwing-for-beginners/+page.svelte'
  ]);
  try {
    const [landscape, wheel] = module.pages.map((page) =>
      module.render(page, { props: {} }).body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
    );
    expect(landscape).toContain('When January 23, 2027 at 2:00 PM Fee $52 including brushes Ask about availability Where');
    expect(landscape).toContain('No experience needed Paint a view across the fields in three washes.');
    expect(landscape).not.toContain('$45');
    expect(wheel).toContain('When January 16, 2027 at 10:00 AM Ask about availability Where');
    expect(wheel).not.toContain('including materials');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it.each([true, false])('links Saturday School tutors by name and subject with sample photos set to %s', async (photos) => {
  const initial = createStarterState('saturday-school', 'The Saturday School', photos, 'vantage');
  const { state } = applyOperations(initial, [
    { type: 'entry.update', collectionId: 'tutors', entryId: 'en_eveford', values: { subject: 'Wheel throwing', bio: 'Eve makes bowls for local cafés.' } }
  ]);
  const { module, dir } = await bundlePages(new Map(generateProject(state)), [
    'src/routes/tutors/+page.svelte',
    'src/routes/tutors/eve-ford/+page.svelte'
  ]);
  try {
    const html = module.render(module.pages[0], { props: {} }).body.replace(/<!--.*?-->/g, '');
    const profiles = html.match(/<section[^>]*team--layout-profiles[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? '';
    expect(profiles.match(/<h2\b/g)).toHaveLength(3);
    expect(profiles).toMatch(/href="\/tutors\/eve-ford\/"[^>]*>\s*Eve Ford/);
    expect(profiles).toMatch(/href="\/tutors\/nora-bell\/"[^>]*>\s*Nora Bell/);
    expect(profiles).toContain('Wheel throwing');
    expect(profiles).toMatch(/href="\/tutors\/ben-carter\/"[^>]*>\s*Ben Carter/);
    const names = profiles.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    expect(names).toContain('Eve Ford Wheel throwing Eve makes bowls for local cafés.');
    expect(names).toContain('Nora Bell Watercolour');
    expect(names).toContain('Ben Carter Gardening');
    expect(profiles.match(/<img\b/g) ?? []).toHaveLength(photos ? 3 : 0);
    const profile = module.render(module.pages[1], { props: {} }).body;
    expect(profile.includes('intro--whole')).toBe(photos);
    expect(profile).toContain('Eve took her first pottery class');
    expect(profile).not.toContain('Eve makes bowls for local cafés.');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('shows each Saturday School tutor’s own schedule and a link to all courses', async () => {
  const state = createStarterState('saturday-school', 'The Saturday School', true, 'vantage');
  const { module, dir } = await bundlePages(new Map(generateProject(state)), [
    'src/routes/tutors/eve-ford/+page.svelte',
    'src/routes/tutors/nora-bell/+page.svelte',
    'src/routes/tutors/ben-carter/+page.svelte'
  ]);
  try {
    const schedules = module.pages.map((page, index) => {
      const html = module.render(page, { props: {} }).body.replace(/<!--.*?-->/g, '');
      expect(html).not.toContain('so-entry-nav');
      const schedule = html.match(/<section[^>]*features--schedule[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? '';
      expect(schedule).toContain('href="/courses/"');
      expect(schedule).toContain(index === 0 ? '>Upcoming courses</h2>' : '>Upcoming course</h2>');
      return Array.from(schedule.matchAll(/href="\/courses\/([^/"]+)\/"/g), (match) => match[1]);
    });
    expect(schedules).toEqual([
      ['wheel-throwing-for-beginners', 'pinch-pots'],
      ['watercolour-landscapes'],
      ['salad-gardening']
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
