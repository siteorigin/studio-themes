/**
 * Collection layouts for the Common Ground Forum kit (docs/CONTENT.md): the session page, the programme (the sessions'
 * index) and the speaker page and index. They are built from elements bound to the entry (`{ $entry }`) or to the
 * row of a loop (`{ $item }`), on the theme's tokens, so a session reads like the rest of the site's ruled panels.
 *
 * Sessions choose speakers once. A linked reference gives the current profile address, even if the name changes.
 * The slide reads its selected profiles from the speaker directory. The badge reads the same links on the programme
 * to list just this speaker's sessions. Empty selections, draft entries and duplicate names need no special copy.
 */
import type { CollectionQuery } from '@shared/collection-query';
import { tok } from '@catalogue/dsl';
import { collectionLayout, pageLink, type ContentBuilder } from '@catalogue/content-dsl';
import { connectLists } from '../connections';
import type { CollectionLayout } from '@catalogue/content';
import { OPENING_LINK, TAP_TARGET, action, agendaIntro } from './dated';

/** Dates and times use tabular numerals (BRIEF.md). */
const TABULAR = 'font-variant-numeric: tabular-nums';

const column = (extra: Record<string, unknown> = {}) => ({ layout: 'stack', width: 'fill', maxWidth: tok('container.reading'), marginInline: 'auto', ...extra });

/** The programme, and one track's sessions (the sessions' archive of one track). */
const PROGRAMME = { type: 'collection', target: '@collection:sessions' } as const;
const trackLink = (term: string) => ({ type: 'collection', target: '@collection:sessions', term: { taxonomy: 'categories', id: term } }) as const;

/** The forum's time zone, said once beside every time (the sessions' times are stored in it). */
const ZONE = 'Central European Time (CET)';

/** The forum's people, in the order their names sort. */
const ALL_SPEAKERS: CollectionQuery = { collectionId: 'speakers', sort: [{ field: 'title', direction: 'asc' }] };
const SPEAKER_FIELDS = { name: 'title', role: 'field.organisation', bio: 'excerpt', portrait: 'featuredImage', link: 'entryLink' };

/** The next step every page of the programme ends on. */
const comeAlong = (b: ContentBuilder): string =>
  b.place(
    'cta.banner',
    {
      eyebrow: '',
      heading: 'Come for a day, or for both',
      lead: 'The Register page has the days, when the doors open and how booking works. The venue page says how to get here.',
      primaryLabel: 'Registration details',
      primaryLink: pageLink('register'),
      secondaryLabel: 'Venue and travel',
      secondaryLink: pageLink('venue')
    },
    { variant: { layout: 'band' } }
  );

/** The words under an opening that stands in the middle of the page: one column of reading size, centred under it. */
const reading = (b: ContentBuilder, children: string[]): string =>
  b.el('content', 'div', { name: 'Content', collapseEmpty: true, styles: { base: { paddingBlock: tok('space.section'), paddingInline: tok('container.gutter') } } }, [
    b.el('reading', 'div', { name: 'Reading column', collapseEmpty: true, styles: { base: column({ gap: tok('space.lg'), align: 'start' }) } }, children)
  ]);

/**
 * The other sessions of this one's track, in time order, each with its day, time, people and room. A query cannot read
 * the entry's own track, so there is one list for each and the page shows the one it belongs to (a condition
 * compares the track's label, a query its ID).
 */
const moreOfTheTrack = (b: ContentBuilder): string[] =>
  (
    [
      ['community-practice', 'Community practice', 'More on community practice'],
      ['shared-spaces', 'Shared spaces', 'More on shared spaces']
    ] as const
  ).map(([term, label, heading]) => {
    const list = b.place(
      'content.schedule',
      { eyebrow: '', heading, lead: '', items: [], actionLabel: 'Full programme', actionLink: PROGRAMME },
      { id: `more-${term}`, variant: { tone: 'muted' } }
    );
    connectLists(b, list, {
      items: {
        query: { collectionId: 'sessions', where: [{ field: 'terms.categories', op: 'eq', value: term }], sort: [{ field: 'field.start', direction: 'asc' }], excludeCurrent: true, limit: 4 },
        fields: { day: 'field.start', length: 'field.duration', title: 'title', link: 'entryLink', people: 'field.speakers', details: 'excerpt', place: 'field.room' },
        empty: ''
      }
    });
    return b.el(`more-${term}-group`, 'div', { name: heading, when: { ref: { $entry: 'terms.categories' }, eq: label } as never }, [list]);
  });

/**
 * One session, as the hall sees it: its title on the screen, the time, length and room along the screen's foot and the
 * people giving it below, each a link; then the description, the other sessions of its track and how to come.
 */
const SESSION_LAYOUT = collectionLayout(
  {
    id: 'conference-session',
    name: 'Conference session',
    description: 'A session as the hall sees it: its track, title and summary on the screen, when (with the time zone), how long and which room along its foot, and the speakers below it with portraits that link to their pages; then the description, the other sessions of its track and how to come.',
    tags: ['conference', 'session', 'talk', 'programme', 'agenda', 'event'],
    target: 'entry',
    kind: 'structured'
  },
  (b) => [
    b.el('article', 'article', { name: 'Session' }, [
      connectLists(b, b.place('hero.slide', {
        backLabel: 'Programme',
        backLink: PROGRAMME,
        eyebrow: { $entry: 'categories' },
        heading: { $entry: 'title' },
        lead: { $entry: 'excerpt' },
        when: { $entry: 'field.start' },
        zone: 'CET',
        length: { $entry: 'field.duration' },
        room: { $entry: 'field.room' },
        onlyListed: true,
        speakerLinks: { $entry: 'field.speakers.links' },
        // The forum's Register page says honestly whether ticketing is open yet, so the action promises details, not a
        // ticket. It is the header's Register under another name, so it is outlined.
        actionLabel: 'Registration details',
        actionLink: pageLink('register')
      }), {
        speakers: {
          query: ALL_SPEAKERS,
          fields: { name: 'title', role: 'field.role', organisation: 'field.organisation', portrait: 'featuredImage', link: 'entryLink' }
        }
      }),
      reading(b, [
        b.rich('body', { $entry: 'body' }, { name: 'Text', when: { $entry: 'body' }, styles: { textStyle: tok('text.lead') } }),
        b.link('venue', pageLink('venue'), 'Getting to the Quay Hall', 'link', { name: 'Venue and travel', styles: { fontWeight: 650, customCss: TAP_TARGET } } as never)
      ]),
      // Not previous and next: Studio orders sessions of one day by title, not by time.
      ...moreOfTheTrack(b)
    ]),
    comeAlong(b)
  ]
);

/**
 * The sessions as slides in the darkened hall, each a small copy of the screen its own page opens with: the title, who
 * gives it, and the start, room and length on the highlighted strip along its foot. A phone leaves the summary to the
 * session's page, so a day is read in a few turns of the thumb.
 */
const slides = (b: ContentBuilder): string => {
  const onFoot = (id: string, field: string, label: string) =>
    b.text(id, 'span', { $item: field }, { name: label, when: { $item: field }, styles: { textStyle: tok('text.small'), fontWeight: 650 } });
  const title = b.text('title', 'h2', { $item: 'title' }, { name: 'Title', styles: { base: { textStyle: tok('text.h2'), color: tok('color.brand'), customCss: 'font-size: calc(0.82 * var(--so-text-h2-size)); text-wrap: balance; overflow-wrap: break-word; text-underline-offset: 0.14em' }, phone: { customCss: 'font-size: var(--so-text-h2-size)' } } });
  (b.nodes[title] as unknown as { link: unknown }).link = { $item: 'entryLink' };
  const slide = b.el('slide', 'li', { name: 'Session', styles: { base: { layout: 'stack', background: tok('color.surface'), color: tok('color.text'), borderBlockStart: 'var(--so-space-xs) solid var(--so-color-brand)', customCss: 'min-width: 0' } } }, [
    b.el('slide-words', 'div', { name: 'Slide', styles: { base: { layout: 'stack', gap: tok('space.sm'), paddingBlock: tok('space.lg'), paddingInline: tok('space.lg'), customCss: 'flex: 1 1 auto' }, phone: { paddingBlock: tok('space.md'), paddingInline: tok('space.md'), gap: tok('space.xs') } } }, [
      b.text('track', 'p', { $item: 'categories' }, { name: 'Track', when: { $item: 'categories' }, styles: { textStyle: tok('text.eyebrow'), color: tok('color.brand') } }),
      title,
      b.text('speakers', 'p', { $item: 'field.speakers' }, { name: 'Speakers', when: { $item: 'field.speakers' }, styles: { fontWeight: 650 } }),
      b.text('summary', 'p', { $item: 'excerpt' }, { name: 'Summary', when: { $item: 'excerpt' }, styles: { base: { color: tok('color.muted') }, phone: { customCss: 'display: none' } } })
    ]),
    b.el('slide-foot', 'div', { name: 'When and where', styles: { base: { background: tok('color.accent'), color: tok('color.on-accent'), paddingBlock: tok('space.sm'), paddingInline: tok('space.lg'), customCss: `display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 var(--so-space-md); ${TABULAR}` }, phone: { paddingInline: tok('space.md') } } }, [
      b.text('when', 'p', { $item: 'field.start' }, { name: 'Starts', datetime: { $item: 'field.start' }, when: { $item: 'field.start' }, styles: { textStyle: tok('text.h3'), customCss: 'flex: 1 1 100%' } }),
      onFoot('room', 'field.room', 'Room'),
      onFoot('length', 'field.duration', 'Length')
    ])
  ]);
  const loop = b.repeat('rows', 'unused', [slide], { name: 'Sessions on this page' });
  (b.nodes[loop] as unknown as { list: unknown }).list = { $archive: true };
  // What the hall says before there is a session to show: a loop of its own over the same entries, with no rows to draw.
  (b.nodes as Record<string, unknown>)['none-loop'] = {
    id: 'none-loop', kind: 'repeat', name: 'When there are none', children: [],
    list: { $query: { collectionId: 'sessions', limit: 1 }, empty: 'Sessions are added here as they are confirmed. Write to the organisers to hear when the programme is published.' }
  };
  return b.el('list', 'section', { name: 'Sessions list', styles: { base: { paddingBlock: tok('space.2xl'), paddingInline: tok('container.gutter'), background: tok('color.inverse'), color: tok('color.on-inverse') }, phone: { paddingBlock: tok('space.lg') } } }, [
    b.el('none', 'div', { name: 'When there are none', collapseEmpty: true, styles: { base: { width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto', textStyle: tok('text.lead') } } }, [b.el('none-text', 'div', { name: 'Text', collapseEmpty: true, styles: { base: { maxWidth: tok('container.reading') } } }, ['none-loop'])]),
    b.el('list-panel', 'ol', { name: 'Sessions', collapseEmpty: true, styles: { base: { width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto', customCss: 'display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr)); gap: var(--so-space-lg); margin-block: 0; padding: 0; list-style-type: none' }, phone: { gap: tok('space.md') } } }, [loop])
  ]);
};

/**
 * The programme: every session in time order (the collection sorts them by start), as an agenda. Studio draws
 * the page's heading (Programme, or the track's name on a track's page); under it a line of introduction with the
 * time zone and the routes to each track, then the sessions as the slides their own pages open on. A loop over the
 * archive cannot group by day, so every slide carries its full date along its foot.
 */
const PROGRAMME_LAYOUT = collectionLayout(
  {
    id: 'conference-programme',
    name: 'Conference programme',
    description: 'The programme: a line with the time zone and links to each track, then every session in time order as its slide in the darkened hall: the track, the linked title, the speakers and the summary, with the date, time, room and length along its foot.',
    tags: ['conference', 'programme', 'agenda', 'schedule', 'sessions'],
    target: 'archive',
    kind: 'structured'
  },
  (b) => {
    const route = (id: string, link: unknown, label: string) =>
      b.link(id, link as never, label, 'link', { name: label, styles: { color: OPENING_LINK, fontWeight: 650, customCss: TAP_TARGET } });
    // The page's own heading names what is listed (Programme, or a track); these are the ways to narrow or widen it.
    const routes = b.el('tracks', 'nav', { name: 'Tracks', ariaLabel: 'Browse by track', styles: { base: { layout: 'row', wrap: true, align: 'center', columnGap: tok('space.lg'), rowGap: 0 }, phone: { columnGap: tok('space.md') } } }, [
      b.text('tracks-label', 'span', 'Browse by track:', { name: 'Tracks label', styles: { base: { textStyle: tok('text.small'), color: tok('color.on-opening-muted'), fontWeight: 650 }, phone: { customCss: 'flex: 1 1 100%' } } }),
      route('track-practice', trackLink('community-practice'), 'Community practice'),
      route('track-spaces', trackLink('shared-spaces'), 'Shared spaces'),
      route('all', PROGRAMME, 'Full programme')
    ]);
    return [
      agendaIntro(b, `In time order across both days. All times are ${ZONE}.`, [routes]),
      slides(b),
      comeAlong(b)
    ];
  }
);

/**
 * One speaker, as the badge they wear: portrait, name, role and organisation with their sessions from the
 * programme printed under them, then the biography, a way into the whole programme, the other speakers and how to come.
 */
const SPEAKER_LAYOUT = collectionLayout(
  {
    id: 'conference-speaker',
    name: 'Conference speaker',
    description: 'A speaker as the badge they wear: the portrait, name, role and organisation on a card hung from its lanyard, with their own sessions printed on it; then the biography, a link to the programme, the other speakers and how to come.',
    tags: ['conference', 'speaker', 'person', 'profile', 'biography'],
    target: 'entry',
    kind: 'structured'
  },
  (b) => {
    const band = b.place('hero.credential', {
      backLabel: 'All speakers',
      backLink: { type: 'collection', target: '@collection:speakers' },
      heading: { $entry: 'title' },
      role: { $entry: 'field.role' },
      organisation: { $entry: 'field.organisation' },
      portrait: { $entry: 'featuredImage' },
      speakerSlug: { $entry: 'slug' },
      talksLabel: 'Sessions in Central European Time'
    });
    // The entry's slug identifies this speaker among the linked references on each session.
    connectLists(b, band, {
      talks: {
        query: { collectionId: 'sessions', sort: [{ field: 'field.start', direction: 'asc' }] },
        fields: { title: 'title', link: 'entryLink', when: 'field.start', room: 'field.room', speakers: 'field.speakers.links' }
      }
    });
    const content = reading(b, [
      b.rich('body', { $entry: 'body' }, { name: 'Biography', when: { $entry: 'body' }, styles: { textStyle: tok('text.lead') } }),
      // The sessions collection is made after this one (it refers to the speakers), so its ID is named here, not its kit key.
      b.link('programme', { type: 'collection', target: 'sessions' } as never, 'See the whole programme', 'link', { name: 'Programme', styles: { fontWeight: 650, customCss: TAP_TARGET } } as never)
    ]);
    const others = b.place('team.grid', { eyebrow: '', heading: 'Also speaking', lead: '' }, { id: 'others', variant: { tone: 'muted' } });
    connectLists(b, others, {
      people: { query: { ...ALL_SPEAKERS, excludeCurrent: true, limit: 4 }, fields: SPEAKER_FIELDS, empty: '' }
    });
    return [b.el('article', 'article', { name: 'Speaker' }, [band, content]), others, comeAlong(b)];
  }
);

/**
 * The speakers: a line of introduction under the page's own heading (which Studio draws), then the speakers
 * seated behind the team component's long table, read from the collection, with a sentence while there are none.
 */
const SPEAKERS_LAYOUT = collectionLayout(
  {
    id: 'conference-speakers',
    name: 'Conference speakers',
    description: 'The speakers index: a short introduction, then every speaker seated behind one long table with a microphone and a name card, their organisation and a one-line summary on its cloth, each linking to their page.',
    tags: ['conference', 'speakers', 'people', 'team'],
    target: 'archive',
    kind: 'structured'
  },
  (b) => {
    const intro = agendaIntro(b, 'People who run community venues, local groups and public services, talking about their own work. Each name opens their page.');
    const grid = b.place(
      'team.grid',
      { eyebrow: '', heading: '', lead: '' },
      { id: 'speakers-grid', variant: { layout: 'panel' } }
    );
    connectLists(b, grid, {
      people: {
        query: ALL_SPEAKERS,
        fields: SPEAKER_FIELDS,
        empty: 'Speakers are announced here as they are confirmed.'
      }
    });
    return [intro, grid, comeAlong(b)];
  }
);

export const CONFERENCE_COLLECTION_LAYOUTS: CollectionLayout[] = [SESSION_LAYOUT, PROGRAMME_LAYOUT, SPEAKER_LAYOUT, SPEAKERS_LAYOUT];
