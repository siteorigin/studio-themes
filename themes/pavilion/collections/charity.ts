/**
 * Collection layouts for the Open Hands Initiative kit (docs/CONTENT.md).
 *
 * Entry layouts, each reading its entry through `{ $entry: field }` so an entry with no picture, no activities or no
 * practical rows still makes a clear page:
 * - `charity-programme`: a programme's activities around its picture, with the invitation to take part, then
 *   the visit details beside the text, an optional packing list and the neighbouring programmes.
 * - `charity-story`: a story told by the people in it: who tells it and the programme it is about beside the title, the
 *   picture, the text with its headings in the margin, and the other stories.
 * - `charity-role`: a volunteer role: its hours on a clock with an Offer to volunteer action that goes to the volunteer
 *   form, what the role involves beside its picture, and practical information.
 *
 * Archive layouts (`{ $archive: true }` loops over the entries the page lists): `charity-programmes-index`,
 * `charity-stories-index` and `charity-roles-index`, each a title band, the entries and a closing action.
 */
import { item, tok } from '@catalogue/dsl';
import { collectionLayout, collectionLink, pageLink } from '@catalogue/content-dsl';
import type { CollectionLayout, PackNode } from '@catalogue/content';
import type { ContentBuilder } from '@catalogue/content-dsl';
import { CARD_ROW, STEP_ACROSS_ON_PHONE, agendaIntro, linkedTitle, entryNeighbours, TURNING_CARD, backBar, entryBody } from './dated';


/** The page width the index sits in, centred. */
const WIDTH = { maxWidth: tok('container.content'), marginInline: 'auto', width: 'fill' } as const;

/**
 * The neighbouring entries as two ruled cards, the date-led family's (dated.ts), so every detail page of the theme
 * ends on the same neighbours. Studio lists a collection newest first: the previous entry is the newer one.
 */
function neighbours(b: ContentBuilder, labels: { newer: string; older: string }): string {
  return entryNeighbours(b, labels);
}

/**
 * Visit details in a loose column beside the account of the session. Either can stand alone. Who it is for, where it
 * meets, its day and its time lead, each read from the programme's own field (the ones its index shows), so changing
 * one once changes both pages; the rest are the programme's practical rows.
 */
function programmeVisit(b: ContentBuilder): string {
  const own = (id: string, label: string, field: string) =>
    b.el(id, 'div', { name: label, when: { $entry: field } as never, styles: { base: { layout: 'stack', gap: tok('space.2xs') } } }, [
      b.text(`${id}-label`, 'dt', label, { name: 'Label', styles: { textStyle: tok('text.eyebrow'), color: tok('color.brand') } }),
      b.text(`${id}-value`, 'dd', { $entry: field }, { name: 'Detail', styles: { textStyle: tok('text.h3'), customCss: 'white-space: pre-line; text-wrap: pretty' } })
    ]);
  const audience = own('audience', 'Who it is for', 'field.audience');
  const where = own('where', 'Where', 'field.location');
  const day = own('day', 'Day', 'field.day');
  const time = own('time', 'Time', 'field.time');
  const detail = b.el('detail', 'div', { name: 'Visit detail', when: { $item: 'value' }, styles: { base: { layout: 'stack', gap: tok('space.2xs') } } }, [
    b.text('label', 'dt', { $item: 'label' }, { name: 'Label', styles: { textStyle: tok('text.eyebrow'), color: tok('color.brand') } }),
    b.text('value', 'dd', { $item: 'value' }, { name: 'Detail', styles: { textStyle: tok('text.h3'), customCss: 'font-variant-numeric: tabular-nums; white-space: pre-line; text-wrap: pretty' } })
  ]);
  const details = b.repeat('visit-details', 'unused', [detail], { name: 'Visit details' });
  (b.nodes[details] as unknown as { list: unknown }).list = { $entry: 'field.practical' };
  return b.el('visit', 'div', { name: 'Visiting', collapseEmpty: true, styles: { base: { paddingBlock: tok('space.section'), paddingInline: tok('container.gutter') } } }, [
    b.el('visit-width', 'div', { name: 'Visit and account', collapseEmpty: true, styles: {
      base: { ...WIDTH, customCss: 'display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--so-space-2xl)' },
      phone: { customCss: 'flex-direction: column; gap: var(--so-space-xl)' }
    } }, [
      b.el('facts', 'dl', { name: 'Visit details', collapseEmpty: true, styles: {
        base: { layout: 'stack', gap: tok('space.lg'), maxWidth: tok('container.reading'), customCss: 'flex: 5 1 0; min-width: 0' },
        phone: { customCss: 'flex: auto' }
      } }, [audience, where, day, time, details]),
      b.el('account', 'div', { name: 'About the session', when: { $entry: 'body' } as never, styles: {
        base: { textStyle: tok('text.lead'), customCss: 'flex: 7 1 0; min-width: 0; max-width: 29em' },
        phone: { customCss: 'flex: auto' }
      } }, [
        b.rich('body', { $entry: 'body' }, { name: 'Text' })
      ])
    ])
  ]);
}

/**
 * Another collection's entries under an index or an entry: the programmes a role belongs to, the stories behind the
 * programmes. One ruled panel of rows, each a thumbnail, a linked title and its summary, so it reads as a short list
 * beside the index's own picture cards, and a category with one entry keeps a full page.
 */
function feed(b: ContentBuilder, id: string, heading: string, collectionId: 'programmes' | 'stories'): string {
  const row = b.el(
    `${id}-row`,
    'li',
    { name: 'Entry', styles: { base: { layout: 'row', alignItems: 'center', gap: tok('space.lg'), paddingBlock: tok('space.md'), paddingInline: tok('space.md'), background: tok('color.surface') }, phone: { alignItems: 'start', gap: tok('space.md') } } },
    [
      b.image(`${id}-picture`, { $item: 'featuredImage' }, { name: 'Picture', when: { $item: 'featuredImage' }, styles: { base: { width: '9rem', aspectRatio: '4/3', objectFit: 'cover', radius: tok('radius.sm'), customCss: 'flex: none' }, phone: { width: '5rem', aspectRatio: '1/1', customCss: 'flex: none; align-self: flex-start' } } }),
      b.el(`${id}-words`, 'div', { name: 'Words', styles: { base: { customCss: 'flex: 1 1 0; min-width: 0; display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); column-gap: var(--so-space-xl); align-items: center' }, phone: { customCss: 'display: flex; flex-direction: column; align-items: stretch; row-gap: var(--so-space-2xs)' } } }, [
        linkedTitle(b, `${id}-title`, 0, 'h3'),
        b.text(`${id}-summary`, 'p', { $item: 'excerpt' }, { name: 'Summary', when: { $item: 'excerpt' }, styles: { base: { color: tok('color.muted') }, phone: { textStyle: tok('text.small') } } })
      ])
    ]
  );
  const loop = `${id}-loop`;
  b.nodes[loop] = { id: loop, kind: 'repeat', name: heading, list: { $query: { collectionId, limit: 3 }, empty: '' }, children: [row] } as unknown as PackNode & never;
  return b.el(`${id}-section`, 'section', { name: heading, styles: { base: { paddingBlock: tok('space.section'), paddingInline: tok('container.gutter'), background: tok('color.surface-alt'), color: tok('color.text') } } }, [
    b.el(`${id}-width`, 'div', { name: 'Width', styles: { base: { ...WIDTH, layout: 'stack', gap: tok('space.lg') } } }, [
      b.text(`${id}-heading`, 'h2', heading, { name: 'Heading', styles: { textStyle: tok('text.h2'), customCss: 'text-wrap: balance' } }),
      b.el(`${id}-rows`, 'ul', { name: 'Entries', collapseEmpty: true, styles: { base: { width: 'fill', layout: 'stack', gap: '1px', background: tok('color.border'), radius: tok('radius.md'), customCss: 'outline: var(--so-border-default); outline-offset: -1px; overflow: hidden; margin-block: 0; padding: 0; list-style-type: none' } } }, [loop])
    ])
  ]);
}

/** The step every page about volunteering ends on. */
const offer = (b: ContentBuilder): string =>
  b.place(
    'cta.banner',
    {
      eyebrow: '',
      heading: 'Ready to offer your time?',
      lead: 'Send a short note and a coordinator will get back to you.',
      primaryLabel: 'Offer to volunteer',
      primaryLink: { ...pageLink('get-involved'), anchor: 'volunteer-form' }
    },
    { variant: { layout: 'band' } }
  );

export const CHARITY_PROGRAMME_LAYOUT = collectionLayout(
  {
    id: 'charity-programme',
    name: 'Programme',
    description: 'Activities and a photo share a board with an invitation to take part. Follow with visit details, a typical session and a checklist of what to bring.',
    tags: ['charity', 'programme', 'community', 'nonprofit'],
    target: 'entry',
    kind: 'structured'
  },
  (b) => {
    const intro = b.place('hero.activities', {
      backLabel: 'All programmes',
      backLink: collectionLink('programmes'),
      eyebrow: { $entry: 'categories' },
      heading: { $entry: 'title' },
      lead: { $entry: 'field.purpose' },
      image: { $entry: 'featuredImage' },
      activities: { $entry: 'field.activities' },
      actionLabel: { $entry: 'field.participationLabel' },
      actionLink: { $entry: 'field.participationLink' }
    });
    const visit = programmeVisit(b);
    const packing = b.el('packing', 'div', {
      name: 'Packing list',
      when: { $entry: 'field.packing' } as never,
      styles: { base: { paddingBlockEnd: tok('space.2xl') } }
    }, [
      b.place('content.checklist', {
        eyebrow: 'Before you leave home',
        heading: 'What to bring',
        lead: '',
        items: { $entry: 'field.packing' }
      }, { variant: { tone: 'muted' } })
    ]);
    const close = b.place(
      'cta.banner',
      {
        eyebrow: '',
        heading: 'Coming for the first time?',
        lead: 'Find your meeting point or get in touch to ask about access.',
        primaryLabel: 'Plan your visit',
        primaryLink: pageLink('visit'),
        secondaryLabel: 'Contact us',
        secondaryLink: pageLink('contact')
      },
      { variant: { layout: 'band' } }
    );
    // The neighbours come before the closing band, so the band is the last thing above the footer.
    return [intro, visit, packing, neighbours(b, { newer: 'Another programme', older: 'Another programme' }), close];
  }
);

export const CHARITY_STORY_LAYOUT = collectionLayout(
  {
    id: 'charity-story',
    name: 'Story',
    description: 'A story told by the people in it: who tells it, the date and the programme it is about on a narrow leaf beside the title and summary, the picture across both, the text with its headings in the margin, and the other stories.',
    tags: ['charity', 'story', 'impact', 'news', 'nonprofit'],
    target: 'entry',
    kind: 'editorial'
  },
  (b) => [
    b.place('content.story', {
      backLabel: 'All stories',
      backLink: collectionLink('stories'),
      heading: { $entry: 'title' },
      headingLevel: 'h1',
      lead: { $entry: 'excerpt' },
      byLabel: 'Told by',
      author: { $entry: 'author' },
      date: { $entry: 'publishedAt' },
      aboutLabel: { $entry: 'field.programme' },
      aboutLink: { $entry: 'field.programmeLink' },
      image: { $entry: 'featuredImage' },
      body: { $entry: 'body' }
    }),
    b.place('blog.posts', { eyebrow: '', heading: 'More stories', count: 2, columns: '2', showAuthor: false, showExcerpt: true }, { variant: { layout: 'text' } })
  ]
);

export const CHARITY_ROLE_LAYOUT = collectionLayout(
  {
    id: 'charity-role',
    name: 'Volunteer role',
    description: 'A volunteer role page: its title beside a clock with its hours shaded and an Offer to volunteer action, then practical information, and what the role involves beside its picture.',
    tags: ['charity', 'volunteer', 'role', 'nonprofit'],
    target: 'entry',
    kind: 'structured'
  },
  (b) => {
    const back = backBar(b, 'All roles', collectionLink('roles'));
    const intro = b.place('hero.clock', {
      eyebrow: '',
      heading: { $entry: 'title' },
      hours: { $entry: 'field.commitment' },
      lead: { $entry: 'excerpt' },
      actionLabel: 'Offer to volunteer',
      actionLink: { ...pageLink('get-involved'), anchor: 'volunteer-form' }
    });
    // What the role is, beside the picture of it being done; what it needs follows in the panel.
    const doing = b.place(
      'content.media',
      { eyebrow: '', heading: 'What you would do', body: { $entry: 'field.tasks' }, points: [], image: { $entry: 'featuredImage' }, actionLabel: '', linkLabel: '' },
      { variant: { layout: 'media-end' } }
    );
    // The role in its own words, large, straight after its hours.
    const about = b.el('about', 'section', { name: 'About the role', when: { $entry: 'body' } as never, styles: { base: { paddingBlock: tok('space.2xl'), paddingInline: tok('container.gutter') } } }, [
      b.el('about-width', 'div', { name: 'Width', styles: { base: { ...WIDTH } } }, [b.rich('body', { $entry: 'body' }, { name: 'Text', styles: { base: { textStyle: tok('text.h3'), maxWidth: '50rem' } } } as never)])
    ]);
    const practical = b.place(
      'info.panel',
      {
        eyebrow: '',
        heading: 'Practical information',
        lead: '',
        items: { $entry: 'field.practical' },
        actionLabel: 'Offer to volunteer',
        actionLink: { ...pageLink('get-involved'), anchor: 'volunteer-form' }
      },
      { variant: { tone: 'muted' }, overrides: STEP_ACROSS_ON_PHONE }
    );
    const where = feed(b, 'where', 'The programmes volunteers keep going', 'programmes');
    return [back, intro, about, practical, doing, neighbours(b, { newer: 'Another role', older: 'Another role' }), where];
  }
);


/** The line under the index's own heading (the page's h1 is the collection's name, which the generator draws). */
// Every index opens the same way (the dated indexes' opening): the lead tucked under the heading at the reading width.
function lead(b: ContentBuilder, text: string): string {
  return agendaIntro(b, text);
}

/** One archive card: an optional picture, category, title and summary, the whole card one link to the entry. */
function card(b: ContentBuilder, id: string, opts: { ratio: string; moreLabel: string; showDate?: boolean; facts?: string[] }): string {
  const parts: string[] = [];
  parts.push(
    b.image(`${id}-picture`, { $item: 'featuredImage' } as never, {
      name: 'Picture',
      when: { $item: 'featuredImage' },
      styles: { base: { aspectRatio: opts.ratio, objectFit: 'cover', customCss: TURNING_CARD.picture } }
    })
  );
  const text = [
    b.text(`${id}-category`, 'p', item('categories'), { name: 'Category', when: { $item: 'categories' }, styles: { base: { textStyle: tok('text.eyebrow'), color: tok('color.brand') } } }),
    b.text(`${id}-title`, 'h2', item('title'), { name: 'Title', styles: { base: { textStyle: tok('text.h3') }, 'cq-wide': { textStyle: tok('text.h2') } } })
  ];
  if (opts.showDate) {
    text.push(b.text(`${id}-date`, 'p', item('publishedAt'), { name: 'Date', datetime: item('publishedAt'), when: { $item: 'publishedAt' }, styles: { base: { textStyle: tok('text.small'), color: tok('color.muted') } } }));
  }
  text.push(
    b.text(`${id}-excerpt`, 'p', item('excerpt'), { name: 'Summary', when: { $item: 'excerpt' }, styles: { base: { color: tok('color.muted') } } }),
    ...(opts.facts ?? []).map((fact, at) =>
      b.text(`${id}-fact-${at}`, 'p', item(fact), { name: 'Detail', when: { $item: fact }, styles: { base: { textStyle: tok('text.small'), fontWeight: 650, ...(at ? {} : { marginBlockStart: tok('space.sm') }) } } })
    ),
    b.text(`${id}-more`, 'p', opts.moreLabel, { name: 'Cue', styles: { base: { textStyle: tok('text.small'), color: tok('color.brand'), fontWeight: 650, marginBlockStart: 'auto', paddingBlockStart: tok('space.sm') }, 'cq-wide': { marginBlockStart: '0' } } })
  );
  parts.push(b.el(`${id}-text`, 'div', { name: 'Card text', styles: { base: { layout: 'stack', gap: tok('space.xs'), paddingBlock: tok('space.lg'), paddingInline: tok('space.lg'), customCss: TURNING_CARD.words }, 'cq-wide': { justify: 'center', gap: tok('space.sm'), paddingInline: tok('space.2xl') } } }, text));
  return b.el(id, 'article', {
    name: 'Entry',
    link: item('entryLink') as never,
    styles: { base: { background: tok('color.surface'), border: tok('border.default'), radius: tok('radius.md'), overflow: 'hidden', height: '100%', containerType: 'inline-size', customCss: TURNING_CARD.card } }
  }, parts);
}

/** A section of cards, one for each entry the archive page lists, up to `columns` across (one on a phone), and a lone one across the page. */
function entries(b: ContentBuilder, cardId: string, columns: 2 | 3, name: string): string {
  const loop = `${cardId}-loop`;
  b.nodes[loop] = { id: loop, kind: 'repeat', name: `${name} on this page`, list: { $archive: true }, children: [cardId] } as unknown as PackNode & never;
  const grid = b.el(`${cardId}-grid`, 'div', { name, styles: { base: { ...WIDTH, customCss: CARD_ROW(columns) } } }, [loop]);
  return b.el(`${cardId}-section`, 'section', { name: `${name} list`, styles: { base: { paddingBlock: tok('space.2xl'), paddingInline: tok('container.gutter') } } }, [grid]);
}

export const CHARITY_PROGRAMMES_INDEX_LAYOUT = collectionLayout(
  {
    id: 'charity-programmes-index',
    name: 'Programmes index',
    description: 'The programmes index: a title band, one ruled card for each programme with its picture, category, name and a line of detail, and a closing action.',
    tags: ['charity', 'programme', 'index', 'nonprofit'],
    target: 'archive',
    kind: 'structured'
  },
  (b) => {
    const intro = lead(b, 'Each programme is open, local and run by volunteers. Choose one to see what a session is like and how to take part.');
    const list = entries(b, card(b, 'programme-card', { ratio: '3/2', moreLabel: 'View the programme', facts: ['field.day', 'field.time', 'field.audience', 'field.location'] }), 3, 'Programmes');
    const close = b.place(
      'cta.banner',
      { eyebrow: '', heading: 'Want to help one of them run?', lead: 'Every programme depends on volunteers. See the roles and how volunteering starts.', primaryLabel: 'Get involved', primaryLink: pageLink('get-involved') },
      { variant: { layout: 'band' } }
    );
    return [intro, list, feed(b, 'behind', 'From the people who run them', 'stories'), close];
  }
);

export const CHARITY_STORIES_INDEX_LAYOUT = collectionLayout(
  {
    id: 'charity-stories-index',
    name: 'Stories index',
    description: 'The stories index: a title band, a card for each story with its picture, programme, title, date and summary, and a closing action.',
    tags: ['charity', 'story', 'index', 'nonprofit'],
    target: 'archive',
    kind: 'editorial'
  },
  (b) => {
    const intro = lead(b, 'Short explanations of how our programmes run, written by the people who run them.');
    const list = entries(b, card(b, 'story-card', { ratio: '16/9', moreLabel: 'Read the story', showDate: true }), 3, 'Stories');
    const close = b.place(
      'cta.banner',
      { eyebrow: '', heading: 'See it for yourself', lead: 'Every programme welcomes first-time visitors.', primaryLabel: 'View the programmes', primaryLink: collectionLink('programmes') },
      { variant: { layout: 'band' } }
    );
    return [intro, list, feed(b, 'about', 'The programmes they are about', 'programmes'), close];
  }
);

export const CHARITY_ROLES_INDEX_LAYOUT = collectionLayout(
  {
    id: 'charity-roles-index',
    name: 'Volunteer roles index',
    description: 'The volunteer roles index: a title band, a clock for each role with the hours it asks for shaded, its title, time and summary, and an Offer to volunteer action.',
    tags: ['charity', 'volunteer', 'role', 'index', 'nonprofit'],
    target: 'archive',
    kind: 'structured'
  },
  (b) => {
    const intro = lead(b, 'Each role says what it involves and how much time it asks. If none fits, tell us what you could offer.');
    // A role is chosen by the hours it asks for, so each is its own clock: a morning beside an evening is seen at once.
    const role = b.place(
      'hero.clock',
      { eyebrow: '', heading: { $item: 'title' }, headingLevel: 'h2', hours: { $item: 'field.commitment' }, lead: { $item: 'excerpt' }, actionLabel: 'See the role', actionLink: { $item: 'entryLink' } },
      { id: 'role', variant: { tone: 'page' } }
    );
    const loop = 'role-loop';
    b.nodes[loop] = { id: loop, kind: 'repeat', name: 'Roles on this page', list: { $archive: true }, children: [role] } as unknown as PackNode & never;
    const list = b.el('roles', 'div', { name: 'Roles', collapseEmpty: true, styles: { base: { layout: 'stack', gap: '0' } } }, [loop]);
    return [intro, list, offer(b)];
  }
);

export const CHARITY_COLLECTION_LAYOUTS: CollectionLayout[] = [
  CHARITY_PROGRAMME_LAYOUT,
  CHARITY_STORY_LAYOUT,
  CHARITY_ROLE_LAYOUT,
  CHARITY_PROGRAMMES_INDEX_LAYOUT,
  CHARITY_STORIES_INDEX_LAYOUT,
  CHARITY_ROLES_INDEX_LAYOUT
];
