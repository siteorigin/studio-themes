/**
 * Waypost's layouts for a collection's entries. Each reads the fields of a listing collection (kits/shared.ts) and is
 * composed for the decision its visitor is making, so a room, a holiday home, a tour, a house for sale and a home in a
 * development each have a page of their own in one language:
 *
 *   stay      a detail beside the room's introduction, facts and rate, then the whole bedroom, the description
 *             and particulars alongside the remaining photographs
 *   rental    the cottage beside its title and facts on one joined panel, the decision line, the practical sheet a group plans by (who
 *             sleeps where, what is provided, arriving), the house room by room, then the description
 *   tour      the landscape and the day's stops on one path, then pace, access, price, kit and the guide's account
 *   property  a walk through the house: its name and price on one line, the outside beside the facts and the request, the
 *             first room across the window, the next beside the description and features, then the floorplans
 *   unit      the complete drawing and a room enlarged, then the price and enquiry, a rendering and the particulars
 *
 * The decision line (notice.status, decision emphasis) puts the status with its mark, the price with its basis and the
 * one action together after the facts; links to the previous and next entries follow the content, and the closing band
 * repeats the action with what happens next and the kit's telephone and email (the collection's `phone` and `email`
 * fields). Nothing is shown for a field
 * the entry leaves empty: the components drop an empty fact, picture or list themselves, and the sections that read
 * one list alone (itinerary, particulars, plans, pictures) are placed only when the entry has rows in it.
 *
 * Every layout sends its action to the kit's page with the key `book` (a request, a viewing or an enquiry: each kit
 * words it), so a kit that uses one gives its enquiry page that key. The room, tour, property and home layouts' actions
 * carry the entry's title and their own words there (`actionAbout`, `primaryAbout`), so a contact form field that starts
 * with them (`prefillFrom`) arrives with this entry chosen; a choice there has to keep the entry's title as its label.
 */
import type { CollectionLayout } from '@catalogue/content';
import { tok } from '@catalogue/dsl';
import { collectionLayout, collectionLink, pageLink, type ContentBuilder } from '@catalogue/content-dsl';

const e = (field: string, fields?: Record<string, string>) => ({ $entry: field, ...(fields ? { fields } : {}) });
const FACTS = e('field.facts', { label: 'label', value: 'value' });
const PICTURES = e('field.gallery', { image: 'image', caption: 'caption' });
const PLANS = e('field.plans', { image: 'image', label: 'caption', area: 'area', caption: 'description', downloadLink: 'download', downloadLabel: 'downloadLabel' });
/** A home's plans, each with the reference its enlarged details find it by. */
const UNIT_PLANS = e('field.plans', { image: 'image', label: 'caption', area: 'area', reference: 'reference', caption: 'description', downloadLink: 'download', downloadLabel: 'downloadLabel' });
const PARTICULARS = e('field.particulars', { group: 'group', title: 'label', description: 'detail' });

type Bound = ReturnType<typeof e>;

interface Cues {
  /** The action's words, or a binding to the entry's own (so a sold property can ask about similar homes instead). */
  action: string | Bound;
  note: string;
  bookHeading: string | Bound;
  /** The closing lead, or a binding to the entry's own (a sold property asks about similar homes, not a viewing). */
  bookLead: string | Bound;
  /** What happens after the visitor asks, as label and value rows beside the closing action. */
  next: Array<[string, string]>;
}

/** Shows the placed section only when the entry's `field` has a value (a list with rows, a text that is not empty). */
function only(b: ContentBuilder, id: string, field: string): string {
  (b.nodes[id] as unknown as { when?: unknown }).when = { $entry: field };
  return id;
}

/**
 * The line the visitor decides on: the entry's status, its price with the basis beside it, and the action with its
 * honest note. With no price the status and the action stand alone.
 */
const decision = (b: ContentBuilder, c: Cues) =>
  b.place(
    'notice.status',
    {
      kind: 'owner',
      label: e('field.status'),
      statusKind: e('field.statusKind'),
      price: e('field.price'),
      priceNote: e('field.priceNote'),
      linkLabel: c.action,
      link: pageLink('book'),
      note: c.note
    },
    { variant: { emphasis: 'decision' } }
  );

/** The entry's practical sheet: its particulars in ruled groups, side by side. */
const particulars = (b: ContentBuilder, heading: string, layout: 'default' | 'two-columns' | 'four-columns', tone: 'default' | 'muted' = 'muted') =>
  only(
    b,
    b.place('features.grid', { eyebrow: '', heading, headingLevel: 'h2', lead: '', items: PARTICULARS }, { variant: { tone, layout } }),
    'field.particulars'
  );

const pictures = (b: ContentBuilder, heading: string, tone: 'default' | 'muted' = 'default') =>
  only(b, b.place('media.gallery', { eyebrow: '', heading, lead: '', images: PICTURES }, { variant: { tone } }), 'field.gallery');

const about = (b: ContentBuilder, heading: string, tone: 'default' | 'muted' = 'default') =>
  only(b, b.place('content.text', { eyebrow: '', heading, headingLevel: 'h2', body: e('body') }, { variant: { tone } }), 'body');

/** A panorama opening: the picture with the entry's name, kind and summary on its title panel. */
const panorama = (b: ContentBuilder, layout: 'panel-overlap' | 'panel-below' | 'panel-beside', caption: string | Bound = '', factList: unknown = []) =>
  b.place(
    'hero.panorama',
    { eyebrow: e('field.kicker'), heading: e('title'), headingLevel: 'h1', lead: e('excerpt'), image: e('featuredImage'), primaryLabel: '', secondaryLabel: '', caption, note: '', factsLabel: 'At a glance', facts: factList },
    { variant: { layout } }
  );

/**
 * One neighbouring entry as a whole-row link: a small "Previous" or "Next" over the entry's name in the display face.
 * `end` puts it at the row's end, its arrow pointing on.
 */
function neighbour(b: ContentBuilder, id: 'prev' | 'next', label: string, rows = false, end = id === 'next'): string {
  const entry = id === 'prev' ? 'prevEntry' : 'nextEntry';
  // The arrow points the way the entry lies (base.css.ts mirrors it on right-to-left pages); decorative, as the label says it.
  const arrow = b.icon(`${id}-arrow`, end ? 'arrow-right' : 'arrow-left', { name: 'Arrow', styles: { customCss: 'flex: none; width: 1.1em; height: 1.1em; color: var(--so-color-brand)' } });
  return b.el(
    id,
    'div',
    {
      name: id === 'next' ? 'Next entry' : 'Previous entry',
      link: e(entry),
      when: e(entry),
      styles: {
        base: {
          layout: 'stack',
          gap: tok('space.2xs'),
          paddingBlock: tok('space.md'),
          customCss: `min-height: 44px; min-width: 0; grid-column: ${end ? '-2 / -1' : '1 / 2'}; grid-row: 1; text-align: ${end ? 'end' : 'start'}; align-items: ${end ? 'flex-end' : 'flex-start'}`
        },
        // Long names (an update's headline) take a row each on a phone.
        ...(rows ? { phone: { customCss: `grid-column: 1 / -1; grid-row: ${end ? 2 : 1}` } } : {})
      }
    },
    [
      b.text(`${id}-label`, 'span', label, { name: 'Label', styles: { textStyle: tok('text.eyebrow'), color: tok('color.muted') } }),
      b.el(`${id}-name`, 'span', { name: 'Name and arrow', styles: { base: { layout: 'row', gap: tok('space.xs'), customCss: 'align-items: center; max-width: 100%' } } }, [
        ...(end ? [] : [arrow]),
        b.text(`${id}-title`, 'span', e(`${entry}.title`), { name: 'Name', styles: { textStyle: tok('text.h3'), customCss: 'min-width: 0; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 0.2em; text-decoration-color: color-mix(in srgb, currentColor 35%, transparent); overflow-wrap: anywhere' } }),
        ...(end ? [arrow] : [])
      ])
    ]
  );
}

/**
 * The previous and next entries in the collection's order, as one ruled row before the close, so a visitor comparing
 * rooms, tours or homes moves on without going back to the list: the previous at the start, the next at the end, each
 * a small label over the entry's name, each in half the row. Each shows only
 * while there is an entry that way. `tone` is the ground of the section before it, so the row reads as that section's
 * foot rather than a band of its own. `all` adds a way back to the collection's own page between the two.
 * `told` is for a record read in the order things happened: the collection lists its newest first, so the entry after
 * this one in the list came before it, and stands at the start.
 */
function entryNav(b: ContentBuilder, tone: 'default' | 'muted' = 'default', all?: { label: string; collection: string }, told?: { before: string; after: string }): string {
  return b.el(
    'more',
    'nav',
    {
      name: 'Previous and next',
      ariaLabel: e('entryNavLabel'),
      collapseEmpty: true,
      styles: {
        base: {
          paddingBlockStart: 0,
          paddingBlockEnd: tok('space.2xl'),
          paddingInline: tok('container.gutter'),
          ...(tone === 'muted' ? { background: tok('color.surface-alt') } : {})
        }
      }
    },
    [
      b.el(
        'more-row',
        'div',
        {
          name: 'Links',
          collapseEmpty: true,
          styles: {
            base: {
              gap: tok('space.md'),
              width: 'fill',
              maxWidth: tok('container.content'),
              marginInline: 'auto',
              borderBlockStart: tok('border.default'),
              borderBlockEnd: tok('border.default'),
              // Equal halves, with the way back to the whole list between them, at the page's middle; on a phone under both.
              customCss: `display: grid; align-items: center; grid-template-columns: minmax(0, 1fr) ${all ? 'auto ' : ''}minmax(0, 1fr)`
            },
            phone: { customCss: 'display: grid; align-items: start; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr)' }
          }
        },
        [
          told ? neighbour(b, 'next', told.before, Boolean(all), false) : neighbour(b, 'prev', 'Previous', Boolean(all)),
          ...(all ? [b.link('more-all', collectionLink(all.collection), all.label, 'text', { name: 'All entries', styles: { base: { customCss: 'grid-column: 2 / 3; grid-row: 1; justify-self: center' }, phone: { customCss: 'grid-column: 1 / -1; grid-row: 3; justify-self: start' } } })] : []),
          told ? neighbour(b, 'prev', told.after, Boolean(all), true) : neighbour(b, 'next', 'Next', Boolean(all))
        ]
      )
    ]
  );
}

/**
 * The close: the action again with what happens next, and the kit's telephone and email (the collection's `phone` and
 * `email` fields, which each kit defaults to its own), so a detail page offers the same direct route as the home page.
 */
function closing(b: ContentBuilder, c: Cues, tone?: 'default'): string {
  return b.place('booking.panel', {
    eyebrow: '',
    heading: c.bookHeading,
    lead: c.bookLead,
    primaryLabel: c.action,
    primaryLink: pageLink('book'),
    secondaryLabel: '',
    details: c.next.map(([label, value], i) => ({ id: `n${i + 1}`, label, value })),
    phone: e('field.phone'),
    email: e('field.email'),
    note: c.note
  }, tone ? { variant: { tone } } : undefined);
}

const layout = (id: string, name: string, description: string, tags: string[], build: (b: ContentBuilder) => string[], kind: 'structured' | 'editorial' = 'structured'): CollectionLayout =>
  collectionLayout({ id, name, description, tags, target: 'entry', kind }, build);

export const STAY_LAYOUT = layout(
  'stay',
  'Room or home to stay in',
  'An opening detail beside the room’s description, facts and rate. The bedroom follows in full width, then the practical details, other rooms and an enquiry.',
  ['room', 'suite', 'cottage', 'stay', 'hotel', 'rental'],
  (b) => {
    const action = 'Request availability';
    const note = 'Nothing is booked until you confirm.';
    return [
      b.place('listing.room', {
        heading: e('title'),
        headingLevel: 'h1',
        location: e('field.kicker'),
        lead: e('excerpt'),
        images: PICTURES,
        facts: FACTS,
        status: e('field.status'),
        statusKind: e('field.statusKind'),
        price: e('field.price'),
        priceNote: e('field.priceNote'),
        actionLabel: action,
        actionLink: pageLink('book'),
        actionAbout: e('title'),
        note,
        image: e('featuredImage'),
        body: e('body'),
        items: PARTICULARS
      }),
      entryNav(b),
      b.place(
        'booking.panel',
        {
          eyebrow: '',
          heading: 'When would you like to stay?',
          lead: 'Tell us your dates and who’s coming. We’ll write back within a day with the rooms we have free and the rates.',
          primaryLabel: action,
          primaryLink: pageLink('book'),
          primaryAbout: e('title'),
          secondaryLabel: '',
          details: [],
          phone: e('field.phone'),
          email: e('field.email'),
          note
        },
        { variant: { layout: 'line' } }
      )
    ];
  }
);

export const RENTAL_LAYOUT = layout(
  'rental',
  'Holiday home',
  'One whole place to stay: its name, its one house rule set large beside a drawing (or its photograph), and the facts in a line, the quote and the enquiry together, who sleeps where, what is provided and how arriving works, the house room by room, the description, then an enquiry about dates that the owner answers.',
  ['cottage', 'holiday home', 'rental', 'villa', 'self-catering'],
  (b) => {
    const c: Cues = {
      action: 'Ask about dates',
      note: 'An enquiry is not a reservation.',
      bookHeading: 'Ask the owner about your dates',
      bookLead: 'Write with the dates you have in mind and who is coming. The owner replies with what is free and the price.',
      next: [['You send', 'Your dates and who is coming'], ['The owner replies', 'With what is free and the price'], ['Then', 'Nothing is reserved until you agree']]
    };
    return [
      b.place('stay.welcome', { heading: e('title'), headingLevel: 'h1', line: e('field.rule'), lead: e('field.ruleNote'), facts: FACTS, image: e('field.drawing'), photo: e('featuredImage') }),
      decision(b, c),
      particulars(b, 'Planning your stay', 'default'),
      pictures(b, 'Room by room'),
      about(b, 'About the cottage', 'muted'),
      entryNav(b, 'muted'),
      closing(b, c)
    ];
  }
);

export const TOUR_LAYOUT = layout(
  'tour',
  'Tour or experience',
  'Follow the day from the opening photograph through each stop, numbered on the route’s own map where there is one. Check the pace, access and price, see what to bring and ask the guide about dates.',
  ['tour', 'trip', 'walk', 'experience', 'itinerary'],
  (b) => {
    const action = 'Ask about this tour';
    const note = 'An enquiry is not a booking.';
    return [
      b.place('trip.route', {
        heading: e('title'),
        headingLevel: 'h1',
        lead: e('excerpt'),
        image: e('featuredImage'),
        length: e('field.fact1'),
        pace: e('field.fact2'),
        map: e('field.routeMap'),
        jumpLabel: 'Pace, access and price',
        itinerary: e('field.itinerary', { time: 'time', title: 'title', place: 'place', text: 'text', mapNumber: 'mapNumber' }),
        timing: 'Times are a guide. We adjust them to suit the weather and the group.',
        facts: FACTS,
        status: e('field.status'),
        statusKind: e('field.statusKind'),
        price: e('field.price'),
        priceNote: e('field.priceNote'),
        actionLabel: action,
        actionLink: pageLink('book'),
        actionAbout: e('title'),
        note,
        images: PICTURES,
        items: PARTICULARS,
        body: e('body')
      }),
      entryNav(b),
      b.place('booking.panel', {
        eyebrow: '',
        heading: 'Plan your day out',
        lead: 'Tell us which tour, when you’d like to come and who’s coming. We’ll reply with dates and a price. We hold your place once you confirm.',
        primaryLabel: action,
        primaryLink: pageLink('book'),
        primaryAbout: e('title'),
        secondaryLabel: '',
        details: [],
        phone: e('field.phone'),
        email: e('field.email'),
        note
      }, { variant: { layout: 'line' } })
    ];
  }
);

export const PROPERTY_LAYOUT = layout(
  'property',
  'Property for sale',
  'A walk through the house: its name and guide price on one line, the outside beside the facts, the sale status and the viewing request, the first room as wide as the window, the next beside the description and key features, floorplans at their natural ratio, then a viewing request.',
  ['property', 'house', 'for sale', 'agent', 'listing'],
  (b) => [
    b.place('listing.house', {
      heading: e('title'),
      headingLevel: 'h1',
      location: e('field.kicker'),
      lead: e('excerpt'),
      images: PICTURES,
      facts: FACTS,
      status: e('field.status'),
      statusKind: e('field.statusKind'),
      price: e('field.price'),
      priceNote: e('field.priceNote'),
      actionLabel: e('field.action'),
      actionLink: pageLink('book'),
      actionAbout: e('title'),
      note: 'A request is not an offer.',
      image: e('featuredImage'),
      body: e('body'),
      items: PARTICULARS
    }),
    only(
      b,
      b.place('floorplan.sheet', { eyebrow: '', heading: 'Floorplans', headingLevel: 'h2', homeName: e('title'), lead: '', items: PLANS, note: 'Plans are for guidance only and are not to scale.' }, { variant: { tone: 'muted' } }),
      'field.plans'
    ),
    entryNav(b),
    b.place(
      'booking.panel',
      {
        eyebrow: '',
        heading: 'Talk to an agent',
        lead: e('field.closeLead'),
        primaryLabel: e('field.action'),
        primaryLink: pageLink('book'),
        primaryAbout: e('title'),
        secondaryLabel: '',
        details: [],
        phone: e('field.phone'),
        email: e('field.email'),
        note: 'We reply by phone or email, within a working day. Nothing is agreed until you decide.'
      },
      { variant: { layout: 'line' } }
    )
  ]
);

export const UNIT_LAYOUT = layout(
  'unit',
  'Home in a development',
  'The whole plan beside an enlarged detail, followed by the build status, price and enquiry. The rendering and particulars sit together below.',
  ['unit', 'apartment', 'home', 'development', 'floorplan'],
  (b) => {
    const action = 'Enquire about this home';
    const note = 'An enquiry is not a reservation.';
    return [
      b.place('listing.unit', {
        heading: e('title'),
        headingLevel: 'h1',
        showBreadcrumbs: true,
        kind: e('field.kicker'),
        area: e('field.fact2'),
        plans: UNIT_PLANS,
        details: e('field.planDetails', {
          plan: 'plan', x: 'x', y: 'y', width: 'width', height: 'height', title: 'title', text: 'text'
        }),
        planNote: 'Plans are illustrative, not to scale, and may change.',
        status: e('field.status'),
        statusKind: e('field.statusKind'),
        price: e('field.price'),
        priceNote: e('field.priceNote'),
        actionLabel: action,
        actionLink: pageLink('book'),
        actionAbout: e('title'),
        note,
        images: PICTURES,
        body: e('body'),
        facts: FACTS,
        items: PARTICULARS
      }),
      entryNav(b),
      b.place('booking.panel', {
        eyebrow: '',
        heading: 'Ask the sales team',
        lead: 'Tell us which home interests you. We’ll send the current price and plans, and can arrange a visit to the sales suite.',
        primaryLabel: action,
        primaryLink: pageLink('book'),
        primaryAbout: e('title'),
        secondaryLabel: '',
        details: [],
        phone: e('field.phone'),
        email: e('field.email'),
        note
      }, { variant: { layout: 'line' } })
    ];
  }
);

export const UPDATE_LAYOUT = layout(
  'update',
  'Dated progress update',
  'A dated update: the month’s photograph, from inside the work where there is one, its date, title and summary under it, the account, any further pictures, what came before and after it and the whole log, then an enquiry.',
  ['progress', 'update', 'news', 'construction'],
  (b) => [
    b.place(
      'hero.panorama',
      { eyebrow: e('publishedAt'), heading: e('title'), headingLevel: 'h1', lead: e('excerpt'), image: e('featuredImage'), image2: e('field.inside'), primaryLabel: '', secondaryLabel: '', caption: '', note: '' },
      { variant: { layout: 'inside' } }
    ),
    about(b, 'On site', 'muted'),
    only(b, b.place('media.gallery', { eyebrow: '', heading: 'More photographs', lead: '', images: PICTURES }, { variant: { tone: 'muted' } }), 'field.gallery'),
    entryNav(b, 'muted', { label: 'All updates', collection: 'progress' }, { before: 'What came before', after: 'What came next' }),
    closing(b, {
      action: 'Enquire about a home',
      note: 'An enquiry is not a reservation.',
      bookHeading: 'Ask about the homes',
      bookLead: 'Tell us what you would like to know and we will reply with the current prices, the plans and what is still available.',
      next: [['You send', 'What you would like to know'], ['We reply', 'With the current prices and plans'], ['Then', 'A visit to the sales suite, if you would like one']]
    }, 'default')
  ],
  'editorial'
);

/** The log an update belongs to: the newest beside its picture, the earlier ones as dated rows, then an enquiry. */
export const PROGRESS_LAYOUT = collectionLayout(
  {
    id: 'progress-log',
    name: 'Progress log',
    description: 'A record of something being built: the updates stand on one another with the first at the foot of the page, then an enquiry.',
    tags: ['progress', 'updates', 'log', 'construction'],
    target: 'archive',
    kind: 'editorial'
  },
  (b) => {
    const log = b.place(
      'blog.posts',
      { eyebrow: '', heading: '', headingLevel: 'h2', lead: 'Start at the foot of the page. It goes up from there.', collection: '@collection:progress', count: 12, columns: '3', imageShape: '3/2', showExcerpt: true, showDate: true, showAuthor: false, showCategories: false, showReadMore: false },
      // The page's own heading ends with a section's room, so the log starts close under it.
      { variant: { layout: 'storeys' }, overrides: { root: { base: { paddingBlockStart: 0 } } } }
    );
    return [
      log,
      b.place('booking.panel', { eyebrow: '', heading: 'Ask about the homes', lead: 'Ask for the current prices and plans, or a visit to the sales suite.', primaryLabel: 'Enquire about a home', primaryLink: pageLink('book'), secondaryLabel: '', details: [], phone: '', email: '', note: 'An enquiry is not a reservation.' }, { variant: { layout: 'line' } })
    ];
  }
);

/**
 * The theme's default entry layout, for a new blog or a record collection: nothing kit-specific. The title and summary
 * are one node and the date another, because Studio makes a record's page from this layout less every node that
 * reads a byline field (the date), and the title must survive that. Then the picture beside the text, and the
 * previous and next entries.
 */
export const ARTICLE_LAYOUT = layout(
  'article',
  'Article',
  'The title and summary under a breadcrumb, the date, the picture beside the text, then the previous and next entries.',
  ['blog', 'post', 'news', 'article', 'journal'],
  (b) => [
    b.place('intro.page', { eyebrow: '', heading: e('title'), headingLevel: 'h1', lead: e('excerpt'), showBreadcrumbs: true }),
    b.text('date', 'p', e('publishedAt'), {
      name: 'Date',
      datetime: e('publishedAt'),
      when: e('publishedAt'),
      styles: { base: { width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto', paddingInline: tok('container.gutter'), paddingBlockStart: tok('space.lg'), textStyle: tok('text.eyebrow'), color: tok('color.muted') } }
    }),
    b.place('content.media', { eyebrow: '', heading: '', headingLevel: 'h2', body: e('body'), points: [], image: e('featuredImage'), caption: '', actionLabel: '', linkLabel: '' }),
    entryNav(b)
  ],
  'editorial'
);

export const WAYPOST_COLLECTION_LAYOUTS: CollectionLayout[] = [ARTICLE_LAYOUT, STAY_LAYOUT, RENTAL_LAYOUT, TOUR_LAYOUT, PROPERTY_LAYOUT, UNIT_LAYOUT, UPDATE_LAYOUT, PROGRESS_LAYOUT];
