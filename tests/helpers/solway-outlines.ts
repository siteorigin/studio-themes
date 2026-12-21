/**
 * Where Solway's outlines read differently from its pages, for tests/section-outlines.test.ts: each by its section, its
 * case (`*` with the settings that make it) and what is found, with the reason the outline can't say it. An outline
 * node asks only whether a property or an item's field is filled in, and a part's ID names one node, so a layout that
 * moves words into another part, a part drawn twice and a list whose rows are all blank are beyond it
 * (docs/studio-gaps.md, "What an outline can't ask").
 */
type Settings = Record<string, unknown>;
export type Accepted = Record<string, string | { why: string; when: (set: Settings) => boolean }>;

const SHOWS = 'the outline shows it, the page does not';
const MISSES = 'the page shows it, the outline does not';

const accepted: Accepted = {};
/** The same reason for several texts of one case. */
const inCase = (section: string, name: string, texts: string[], what: string, why: string) => {
  for (const text of texts) accepted[`solway / ${section} / ${name} / ${text}: ${what}`] = why;
};
/** The same reason for several texts of every case set so. */
const whenSet = (section: string, texts: string[], what: string, why: string, when: (set: Settings) => boolean) => {
  for (const text of texts) accepted[`solway / ${section} / * / ${text}: ${what}`] = { why, when };
};
/**
 * Texts a layout draws in other parts: each with the parts the outline puts it in, those the layout leaves (`out`) and
 * those it adds (`into`).
 */
const moved = (section: string, texts: Record<string, string>, out: string, into: string, why: string, when: (set: Settings) => boolean) => {
  const words = (s: string) => s.split(' ').filter(Boolean);
  for (const [text, parts] of Object.entries(texts)) {
    const from = words(parts);
    const to = [...from.filter((part) => !words(out).includes(part)), ...words(into)];
    whenSet(section, [text], `the outline puts it in ${from.sort().join(', ')}, the page in ${to.sort().join(', ')}`, why, when);
  }
};
const layout = (...options: string[]) => (set: Settings) => options.includes(String(set.layout ?? 'default'));
const both = (...tests: Array<(set: Settings) => boolean>) => (set: Settings) => tests.every((test) => test(set));
const filled = (value: unknown) => typeof value === 'string' && value.trim() !== '';
const LAYOUT = 'the layout draws it in another part, and an outline can’t read a layout';
/** The rows of a list a placement sets. */
const rows = (value: unknown) => (Array.isArray(value) ? (value as Settings[]) : []);
const pictured = (set: Settings) => !!set.image;
const factual = (set: Settings) => rows(set.facts).length > 0;
/** A visit's length with words of its own, which stands without the shared word. */
const worded = (value: unknown) => filled(value) && !/^[\d٠-٩۰-۹.,\s–—-]+$/.test(String(value));

// A page's title stays when its list is emptied, and no other heading does.
for (const [section, name] of [
  ['blog.featured', 'empty-title'],
  ['blog.posts', 'empty-title'],
  ['contact.booking', 'page-without-rows'],
  ['contact.locations', 'page-without-rows'],
  ['content.pages', 'title-only'],
  ['content.progress', 'page-without-rows'],
  ['content.steps', 'page-without-rows'],
  ['content.visit', 'page-without-rows'],
  ['faq.list', 'empty-title'],
  ['features.alternating', 'page-without-rows'],
  ['features.grid', 'page-without-rows'],
  ['features.locks', 'page-without-rows'],
  ['media.carousel', 'empty-page'],
  ['media.gallery', 'empty-page'],
  ['pricing.menu', 'page-without-rows'],
  ['pricing.plans', 'page-without-rows'],
  ['pricing.toggle', 'page-without-rows'],
  ['stats.row', 'page-without-rows'],
  ['team.grid', 'page-without-rows'],
  ['testimonials.grid', 'page-without-rows']
])
  inCase(section, name, section === 'media.gallery' ? ['heading', 'lead'] : ['heading'], MISSES, 'a Heading 1 is kept over an empty list, and an outline can’t ask for a heading’s level');

// Rows an owner has blanked leave nothing on the page. An outline can ask whether a list has rows, not whether one shows.
for (const [section, name, ...texts] of [
  ['block.download', 'missing-file', 'heading'],
  ['block.facts', 'no-values', 'heading'],
  ['contact.locations', 'cleared', 'heading'],
  ['content.checklist', 'empty', 'heading', 'lead'],
  ['content.checklist', 'cleared', 'heading', 'lead'],
  ['content.pages', 'no-targets', 'heading'],
  ['content.schedule', 'empty', 'heading'],
  ['content.schedule', 'empty-without-message', 'actionLabel'],
  ['content.schedule', 'cleared', 'heading', 'lead', 'note', 'emptyLabel', 'items.linkLabel'],
  ['content.steps', 'cleared', 'heading', 'lead', 'actionLabel'],
  ['content.visit', 'timing-only', 'heading', 'lead'],
  ['content.visit', 'empty-stage', 'heading', 'lead'],
  ['faq.list', 'all-empty', 'heading', 'items.question'],
  ['faq.list', 'cleared-answer', 'items.question'],
  ['features.alternating', 'cleared', 'heading', 'lead'],
  ['features.alternating', 'bare', 'heading', 'lead'],
  ['features.bento', 'empty', 'heading'],
  ['features.bento', 'blanks', 'heading'],
  ['features.grid', 'nothing-to-show', 'heading', 'lead'],
  ['features.locks', 'cleared', 'heading'],
  ['features.places', 'cleared', 'heading', 'lead'],
  ['logos.strip', 'blank-marks', 'heading'],
  ['logos.strip', 'nonames', 'heading', 'logos.detail'],
  ['media.gallery', 'no-chosen-pictures', 'heading', 'lead'],
  ['pricing.menu', 'cleared', 'heading', 'lead', 'note', 'items.linkLabel'],
  ['pricing.plans', 'cleared', 'heading', 'lead', 'plans.badge'],
  ['pricing.toggle', 'cleared', 'heading', 'lead'],
  ['pricing.visits', 'empty-durations', 'heading', 'firstMinutes', 'firstTitle', 'firstPrice', 'firstNote', 'unit'],
  ['stats.row', 'cleared', 'heading'],
  ['team.grid', 'no-one-to-show', 'heading', 'lead'],
  ['team.grid', 'empty-directory', 'heading'],
  ['testimonials.grid', 'only-blank-quotes', 'heading']
])
  inCase(section, name, texts, SHOWS, 'a row without the words that make one is left out of the page, and its section with the last of them');

// A heading said in two or three lines, or around a picture, is one heading on the page.
for (const [section, ...texts] of [['hero.hand', 'after'], ['hero.sentence', 'after'], ['hero.movement', 'second', 'third']])
  whenSet(section, texts, 'the outline reads not a heading, the page h1', 'the heading’s later words: an outline’s heading holds one text, and two would read as two titles', (set) => [set.before, set.first, set.second].some(filled));
inCase('content.progress', 'no-heading', ['stages.title'], 'the outline reads h2, a list item, the page h4, a list item', 'under no heading a title is read as Heading 2, right where the section is Heading 1 or 2: the section’s own level would read a cleared page title as several');

// Decoration and controls.
whenSet('hero.screenshot', ['frameTitle'], MISSES, 'the title of the window drawn around the picture is decoration, which an outline leaves out', (set) => set.frame !== 'plain');
whenSet('block.testimonial', ['initials'], MISSES, 'the initials stand in for a portrait, beside the name they are taken from', () => true);
// The page says each period once, on the switch over the plans; the copy says it with every price.
const SWITCH = 'the page names the two periods on the switch over the plans, the copy beside each price';
const switched = (set: Settings) => set.period !== 'both';
whenSet('pricing.toggle', ['monthlyLabel', 'annualLabel'], 'the outline reads not a heading, a list item, the page not a heading', SWITCH, switched);
moved('pricing.toggle', { monthlyLabel: 'container grid plan root', annualLabel: 'container grid plan root' }, 'grid plan', 'option switch', SWITCH, switched);
for (const times of [2, 3, 4, 6]) whenSet('pricing.toggle', ['monthlyLabel', 'annualLabel'], `the outline reads it ${times} times, the page shows it 1`, SWITCH, switched);
whenSet('pricing.toggle', ['plans.name'], 'the outline reads it before monthlyLabel, the page after', SWITCH, switched);

// Worked out from other settings.
inCase('logos.strip', 'pictures', ['logos.name'], SHOWS, 'the logo says the name, which the page keeps for a screen reader');
whenSet('content.progress', ['stages.when'], MISSES, 'a stage with no timing of its own is named by the weeks the drawing gives it', (set) => rows(set.stages).some((stage) => !filled(stage.when)));
// pricing.menu: the page heads each group once; the copy says the group on every row, as Cruet's does (docs/studio-gaps.md).
const GROUPED = 'the page heads each group once, and an outline can’t group a list: the copy says the group on every row, not as a heading';
const grouped = (set: Settings) => rows(set.items).some((item) => filled(item.category));
whenSet('pricing.menu', ['items.category'], SHOWS, GROUPED, grouped);
for (const level of ['h2', 'h3']) whenSet('pricing.menu', ['items.category'], `the outline reads not a heading, a list item, the page ${level}`, GROUPED, grouped);
moved('pricing.menu', { 'items.category': 'category container group groups item root' }, 'item', '', GROUPED, grouped);
whenSet('pricing.menu', ['items.tags'], SHOWS, 'the page sets each badge apart, the copy keeps the commas between them', (set) => rows(set.items).some((item) => /[,،，、]/.test(String(item.tags ?? ''))));
whenSet('pricing.menu', ['items.price'], SHOWS, 'a price that is only a dash is left out of the page', (set) => rows(set.items).some((item) => filled(item.price) && !/[\p{L}\p{N}]/u.test(String(item.price))));
// content.schedule: the same of its days; one layout lists the sessions under their class, and one has a part of its own.
const BY_DAY = 'the page heads each day once, and an outline can’t group a list: the copy says the day with every session, not as a heading';
const BY_CLASS = 'the layout names each class once, with its times under it, and an outline can’t read a layout or group a list';
const SESSION = { 'items.time': 'container days item root time', 'items.title': 'container days item root title', 'items.details': 'container days details item meta root', 'items.place': 'container days item meta root', 'items.level': 'container days item root tag', 'items.format': 'container days item root tag', 'items.linkLabel': 'container days item link root' };
const daily = (set: Settings) => set.layout !== 'classes';
whenSet('content.schedule', ['items.day'], SHOWS, BY_DAY, () => true);
for (const level of ['h2', 'h3']) whenSet('content.schedule', ['items.day'], `the outline reads not a heading, a list item, the page ${level}`, BY_DAY, daily);
moved('content.schedule', { 'items.day': 'container day days item root' }, 'item', '', BY_DAY, daily);
whenSet('content.schedule', ['emptyLabel'], 'the outline reads not a heading, a list item, the page not a heading', 'a day with no sessions says so under its heading, where the page has no list', daily);
moved('content.schedule', { emptyLabel: 'container days item root' }, 'item', '', 'a day with no sessions says so under its heading, where the page has no list', daily);
moved('content.schedule', SESSION, '', 'boardSessions', LAYOUT, layout('board'));
moved('content.schedule', { 'items.day': 'container day days item root', 'items.time': SESSION['items.time'], 'items.linkLabel': SESSION['items.linkLabel'] }, 'item', 'slot', BY_CLASS, layout('classes'));
moved('content.schedule', { 'items.details': SESSION['items.details'] }, 'item meta', 'slot', BY_CLASS, layout('classes'));
moved('content.schedule', { 'items.place': SESSION['items.place'] }, 'item meta', 'details slot', BY_CLASS, layout('classes'));
moved('content.schedule', { 'items.title': SESSION['items.title'], 'items.level': SESSION['items.level'], 'items.format': SESSION['items.format'], 'items.linkLabel': SESSION['items.linkLabel'] }, 'item', '', BY_CLASS, layout('classes'));
whenSet('content.schedule', ['items.title', 'items.level', 'items.format', 'items.linkLabel', 'emptyLabel'], SHOWS, BY_CLASS, layout('classes'));
for (const level of ['h2', 'h3']) whenSet('content.schedule', ['items.title'], `the outline reads not a heading, a list item, the page ${level}`, BY_CLASS, layout('classes'));
whenSet('content.schedule', ['items.linkLabel'], 'the outline reads not a heading, a list item, a link, the page not a heading, a link', BY_CLASS, layout('classes'));
for (const later of ['items.title', 'actionLabel']) whenSet('content.schedule', ['items.day'], `the outline reads it before ${later}, the page after`, BY_CLASS, layout('classes'));
moved('content.schedule', { actionLabel: 'action container root' }, '', 'intro', 'by class, a phone has the way to ask above the list, and the page has it there first', layout('classes'));
whenSet('pricing.pass', ['total', 'firstMany'], SHOWS, 'the page counts the classes in one text, “10 classes”; of a mix it counts each kind, which an outline can’t work out', (set) => !filled(set.secondOne) && !filled(set.secondMany));
whenSet('pricing.toggle', ['monthlyLabel'], MISSES, 'a period left unnamed is Monthly, in the outline’s own words', (set) => !filled(set.monthlyLabel));
whenSet('pricing.toggle', ['annualLabel'], MISSES, 'a period left unnamed is Annual, in the outline’s own words', (set) => !filled(set.annualLabel));
whenSet('pricing.pass', ['question'], SHOWS, 'the question stands over a choice, which a fixed mix and a pass of one kind of class do not offer', (set) => set.mix === 'fixed' || !(filled(set.secondOne) || filled(set.secondMany)) || Number(set.secondCost) > Number(set.total));
inCase('pricing.pass', 'largest-choice', ['question'], MISSES, 'with no question the choice is named by the kind of class');
whenSet('pricing.visits', ['unit'], SHOWS, 'a length typed with its own unit leaves out the shared word', (set) => worded(set.firstMinutes) || worded(set.nextMinutes));
inCase('pricing.visits', 'hours', ['unit'], 'the outline reads it 2 times, the page shows it 1', 'a length typed with its own unit leaves out the shared word');
inCase('pricing.visits', 'hours', ['unit'], 'the outline reads it before firstTitle, the page after', 'a length typed with its own unit leaves out the shared word');

// A picture that opens larger is a link on the page: the copy has nothing larger to open.
whenSet('media.gallery', ['images.caption'], 'the outline reads not a heading, a list item, the page not a heading, a list item, a link', 'the caption belongs to the picture, which opens larger', () => true);
whenSet('media.carousel', ['slides.caption'], 'the outline reads not a heading, a list item, the page not a heading, a list item, a link', 'the caption belongs to the picture, which opens larger', () => true);

// team.grid: a setting chooses how much is said of each person, and one profile puts their days before their words.
whenSet('team.grid', ['people.bio'], SHOWS, 'the owner has asked for less about each person, which an outline can’t read', (set) => set.content === 'directory' || set.content === 'names');
whenSet('team.grid', ['focusLabel', 'people.focus', 'daysLabel', 'people.days'], SHOWS, 'the owner has asked for names alone, which an outline can’t read', (set) => set.content === 'names');
whenSet('team.grid', ['people.bio'], 'the outline reads it before focusLabel, the page after', 'a team in the Profile layout says when each person is in before the words about them', layout('profile'));

// tabs.showcase: the row of tabs stands over the panels, and a single panel has no row.
whenSet('tabs.showcase', ['tabs.heading'], 'the outline reads it before tabs.label, the page after', 'every tab’s name comes before the first panel on the page; the copy reads each name with its own panel', () => true);
whenSet('tabs.showcase', ['tabs.label'], SHOWS, 'one tab alone is a panel with no row of tabs', () => true);
inCase('tabs.showcase', 'one-no-heading', ['tabs.label'], 'the outline reads not a heading, the page h3', 'one tab alone with no heading is headed by its name');
inCase('tabs.showcase', 'one-no-heading', ['tabs.label'], 'the outline puts it in container, list, root, widget, the page in container, panelCopy, panelHeading, panels, root, widget', 'one tab alone with no heading is headed by its name');
whenSet('tabs.showcase', ['tabs.label'], MISSES, 'a tab with no name takes its heading or its number', (set) => rows(set.tabs).some((tab) => !filled(tab.label)));

// Layouts that move words into other parts.
const VISIT = { 'steps.title': 'container root stage stepTitle', 'steps.description': 'container root stage stepText', 'steps.note': 'container root stage stepNote', 'steps.when': 'container root stage stepWhen' };
const VISIT_LABELS = { textLabel: 'container root stage', noteLabel: 'container root stage' };
moved('content.visit', { ...VISIT, ...VISIT_LABELS }, '', 'telling', LAYOUT, layout('phrase', 'aloud', 'mirror', 'questions'));
moved('content.visit', VISIT, '', 'mirrorPanel telling', LAYOUT, layout('mirror'));
moved('content.visit', { ...VISIT, ...VISIT_LABELS }, '', 'mat telling', LAYOUT, layout('mat'));
whenSet('content.visit', ['steps.when'], SHOWS, 'the mirror says a time once for the stages that share it', layout('mirror'));

moved('cta.banner', { eyebrow: 'container content eyebrow panel root', heading: 'container content heading panel root', lead: 'container content lead panel root', primaryLabel: 'action actions container content panel root', secondaryLabel: 'actions container content link panel root' }, '', 'phoneCopy', LAYOUT, layout('phone'));
moved('cta.banner', { 'facts.label': 'container details fact facts panel root', altNote: 'alt container details panel root', altLabel: 'alt container details panel root' }, '', 'phoneDetails', LAYOUT, layout('phone'));
moved('cta.banner', { primaryLabel: 'action actions container content panel root', secondaryLabel: 'actions container content link panel root' }, 'content', 'details', 'the visit card holds the actions while it holds the facts, and an outline can’t read a layout', both(layout('default'), factual));
whenSet('cta.banner', ['primaryLabel'], 'the outline reads it before facts.label, the page after', 'the visit card holds the actions while it holds the facts, and an outline can’t read a layout', both(layout('default'), factual));

moved('hero.split', { eyebrow: 'container content eyebrow root', heading: 'container content heading root', lead: 'container content lead root' }, 'content', 'card plateCopy', LAYOUT, both(layout('plate'), pictured, factual));
moved('hero.split', { lead: 'container content lead root' }, 'content', '', LAYOUT, both(layout('headline'), pictured));
moved('hero.split', { 'facts.label': 'card container fact facts root' }, 'card', '', 'the facts stand under the picture as its caption, and an outline can’t read that choice', (set) => set.facts === 'caption');

const INTRO = { eyebrow: 'container content eyebrow root title', heading: 'container content heading root title', lead: 'container content copy lead root' };
const INTRO_CARD = { 'facts.label': 'card container content fact facts root', actionLabel: 'action card container content root' };
moved('intro.page', INTRO, '', 'words', LAYOUT, layout('default'));
moved('intro.page', INTRO, '', 'mirroredWords', LAYOUT, layout('media-start'));
moved('intro.page', INTRO, '', 'card', LAYOUT, layout('plate'));
moved('intro.page', INTRO_CARD, 'card', 'copy', 'without a picture or the visit card the facts and the action follow the words', layout('default', 'split'));
moved('intro.page', INTRO_CARD, 'card', 'copy words', 'without the visit card the facts and the action follow the words', layout('default'));
moved('intro.page', { actionLabel: INTRO_CARD.actionLabel }, '', 'copy', LAYOUT, layout('plate'));
inCase('intro.page', 'phone-button', ['facts.label'], 'the outline reads it before actionLabel, the page after', 'the owner has put the action before the facts on a phone, which an outline can’t read');

moved('contact.details', { hoursLabel: 'container details hours root', 'hours.day': 'container details hours hoursRow root', 'hours.time': 'container details hours hoursRow root' }, '', 'hoursColumn', LAYOUT, layout('columns'));
moved('features.alternating', { suitsLabel: 'container root row rowCard rowDetails rows', 'items.suits': 'container root row rowCard rowDetails rows', 'items.duration': 'container root row rowCard rowDetails rows', 'items.format': 'container root row rowCard rowDetails rows', 'items.fee': 'container root row rowCard rowDetails rows', 'items.linkLabel': 'container root row rowCard rows' }, 'rowCard', 'rowCopy', 'the details stand with the words when the owner sets them inline, or when there are too few for a card', () => true);

// A part drawn twice: its ID names one of them in the outline.
const TWICE = 'the part stands in two places, and an outline names one';
moved('features.grid', { 'items.title': 'card cardBody cardTitle container grid root' }, '', 'cardLink', TWICE, () => true);
moved('features.places', { 'others.detail': 'container otherRow root' }, '', 'placeDetail', TWICE, () => true);
moved('pricing.toggle', { 'plans.annualPrice': 'container grid plan root' }, '', 'price', TWICE, () => true);
moved('pricing.toggle', { 'plans.annualNote': 'container grid plan root' }, '', 'note', TWICE, () => true);
moved('pricing.visits', { nextMinutes: 'container list root', unit: 'container list root' }, '', 'time visit', TWICE, () => true);
moved('pricing.visits', { nextTitle: 'container list root' }, '', 'title visit', TWICE, () => true);
moved('pricing.visits', { nextPrice: 'container list root' }, '', 'price visit', TWICE, () => true);
moved('pricing.visits', { nextNote: 'container list root' }, '', 'note visit', TWICE, () => true);
const FEATURED = 'a featured quote stands on a card of its own kind, a part an outline can’t choose by the item';
moved('testimonials.grid', { 'items.quote': 'card container grid quote quoteBody root' }, 'card quote', 'featuredCard featuredQuote', FEATURED, () => true);
moved('testimonials.grid', { 'items.name': 'caption card container grid name quoteBody root', 'items.role': 'caption card container grid quoteBody role root', 'items.source': 'caption card container grid quoteBody root source', 'items.date': 'caption card container date grid quoteBody root' }, 'card', 'featuredCard', FEATURED, () => true);

export const SOLWAY_ACCEPTED: Accepted = accepted;

/** What differs only once one thing is cleared or the level is changed, for the test that does so. */
export const SOLWAY_CLEARED: Record<string, string> = {
  'solway / hero.hand / at Heading 4 / after: the outline reads not a heading, the page h4': 'the heading’s later words',
  'solway / hero.sentence / at Heading 4 / after: the outline reads not a heading, the page h4': 'the heading’s later words',
  'solway / hero.movement / at Heading 4 / second: the outline reads not a heading, the page h4': 'the heading’s later words',
  'solway / hero.movement / at Heading 4 / third: the outline reads not a heading, the page h4': 'the heading’s later words',
  'solway / tabs.showcase / tabs.heading cleared / tabs.copy: the outline reads it before tabs.label, the page after': 'every tab’s name comes before the first panel on the page',
  'solway / content.checklist / items cleared / heading: the outline shows it, the page does not': 'something placed after the list keeps the section, which an outline can’t ask',
  'solway / content.checklist / items cleared / lead: the outline shows it, the page does not': 'something placed after the list keeps the section, which an outline can’t ask',
  'solway / content.schedule / items cleared / heading: the outline shows it, the page does not': 'an empty list with a message keeps the section, which an outline can’t ask',
  'solway / content.schedule / at Heading 4 / items.day: the outline reads not a heading, a list item, the page h5': BY_DAY,
  'solway / pricing.menu / at Heading 4 / items.category: the outline reads not a heading, a list item, the page h5': GROUPED,
  'solway / pricing.toggle / monthlyLabel cleared / plans.name: the outline reads it before annualLabel, the page after': SWITCH,
  'solway / pricing.toggle / plans.name cleared / plans.description: the outline reads it before monthlyLabel, the page after': SWITCH
};
