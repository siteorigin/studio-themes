/**
 * The Common Ground Forum kit: a small two-day professional and community forum in a fictional city (Alder Bridge).
 * The programme, speakers and venue are real content; registration is an external ticketing provider the owner
 * connects, so the Register page says so honestly and keeps the programme, venue and contact pages complete.
 *
 * Route plan
 *   /                          Home (kit page): hero and its facts, both days at a glance, tracks, speakers, venue, FAQs, closing band
 *   /programme/                the sessions collection's index (conference-programme), every session by start time
 *   /programme/<slug>/         a session (conference-session): facts panel, speaker links, description, Register
 *   /programme/category/<id>/  one track's sessions (the same layout; the term archive of "categories")
 *   /speakers/                 the speakers collection's index (conference-speakers)
 *   /speakers/<slug>/          a speaker (conference-speaker)
 *   /venue/                    Venue (kit page): opens on the door time and the hall; practical facts, arriving, rooms
 *   /register/                 Register (kit page): opens on the two days as blank passes; the steps once the registration provider is connected, what to know
 *   /contact/                  Contact (kit page): the contact details beside a form on a pass; it says it is not connected
 * Collections own /programme/ and /speakers/, so no kit page claims either.
 *
 * Dates are all counted from the demo anchor (dates.ts). The programme lists every session of both days, so a site
 * republished during the forum still shows the whole programme; after the forum the owner replaces the sessions
 * (nothing here is a scheduling feature). A session's day, time and room are its Starts and Room fields alone: the Home
 * schedule, the programme and its tracks, the session's page and its speakers' badges all read them, so moving a
 * session is one edit. Its entry date (`publishedAt`) is when it was announced, which nothing shows as its day. The
 * copy written around them never restates a session's time: the painted dates and the passes say when the doors open,
 * and the Venue page sends people to the programme for each session's time and room.
 *
 * Setup the owner completes: the ticketing provider's link (Register), the contact form's service, the venue's real
 * address, access and transport details, and the people and sessions. Nothing here claims a provider is connected.
 */
import type { KitCollection, SiteKit } from '@catalogue/content';
import { collectionLink, kitPage, pageLink, sampleImage, sampleRef, siteKit, type ContentBuilder } from '@catalogue/content-dsl';
import { connectLists } from '../connections';
import { demoDate, demoDateTime } from './dates';

/** Day one and two of the forum, as offsets from the demo anchor: a Thursday and Friday in the spring. */
const DAY1 = 97;
const DAY2 = 98;

const longDay = (offset: number): string =>
  new Date(`${demoDate(offset)}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const year = demoDate(DAY1).slice(0, 4);
const DATE_RANGE = `${longDay(DAY1).split(' ').slice(0, 2).join(' ')} and ${longDay(DAY2)} ${year}`;
/** The two days as the header's notice tag gives them: "18–19 March 2027" (or across a month's end, "31 March – 1 April 2027"). */
const SHORT_RANGE = (() => {
  const [d1, m1] = longDay(DAY1).split(' ').slice(1);
  const [d2, m2] = longDay(DAY2).split(' ').slice(1);
  return m1 === m2 ? `${d1}–${d2} ${m2} ${year}` : `${d1} ${m1} – ${d2} ${m2} ${year}`;
})();

/** One day as its pass on the Register page gives it. */
const passDay = (offset: number) => {
  const [day, date, month] = longDay(offset).split(' ');
  return { day, date, month: `${month} ${year}` };
};

const NO_LINK = { type: 'none', target: '' };
const EMAIL = 'hello@commonground.example';
const PHONE = '+1 555 0142';
const ADDRESS = 'The Quay Hall, 12 Cedar Lane, Alder Bridge';
const ZONE = 'Central European Time';
const DESCRIPTION = '{siteName} is a two-day forum for people who run community halls, neighbourhood groups and local services.';

const SESSIONS = '@collection:sessions';

const trackLink = (term: string) => ({ type: 'collection', target: SESSIONS, term: { taxonomy: 'categories', id: term } });

/**
 * How to register, with its next steps as links: the Register page (from Home; on the Register page itself the answer
 * names it) and the organisers, true before the ticketing link is added and after.
 */
const registerAnswer = (fromRegister: boolean) => [
  {
    type: 'p',
    spans: [
      { text: 'Tickets are sold through an external ticketing provider, and ' },
      fromRegister ? { text: 'this page' } : { text: 'the Register page', link: pageLink('register') },
      { text: ' has its link once the organisers confirm it. Until then, ' },
      { text: 'write to the organisers', link: pageLink('contact') },
      { text: ' and we will tell you when booking opens.' }
    ]
  }
];

/** The forum's questions, shared by Home (all five) and Register (the ones about registering). */
const FAQ = [
  {
    question: 'How do I register?',
    answer: registerAnswer(false)
  },
  {
    question: 'What do tickets cost?',
    answer: ['Ticket types and fees are set by the organisers and shown on the Register page once they are added. Nothing is priced on this site until then.']
  },
  {
    question: 'Which time zone are the sessions in?',
    answer: [`Every time on this site is ${ZONE}, the time in Alder Bridge. If you travel from another zone, check the start of your first session against your own clock.`]
  },
  {
    question: 'Is the venue accessible?',
    answer: ['The Quay Hall has a step-free entrance and lifts to every floor. Tell us about seating, a quiet room, sign language or anything else you need on the contact page, and we will reply before the forum.']
  },
  {
    question: 'What if my plans change?',
    answer: ['Changes and transfers follow the terms of the ticketing provider, shown with the ticket options once they are added. For anything else, write to the organisers.']
  }
];

/** When the doors open on both mornings: the venue's own promise, which no session's time changes. */
const DOORS = '8:30';

/** When the sessions were announced: their entry date, the same for all and independent of when each one starts. */
const ANNOUNCED = -30;

/**
 * Connect a placed list to a collection: it shows the entries the query finds, each field read from its entry (the
 * placement's own `listSources`, which `place` has no option for).
 */
function connectSpeakers(b: ContentBuilder, id: string): string {
  return connectLists(b, id, {
    people: {
      query: { collectionId: 'speakers', sort: [{ field: 'title', direction: 'asc' }] },
      fields: { name: 'title', role: 'field.organisation', bio: 'excerpt', portrait: 'featuredImage', link: 'entryLink' },
      empty: 'Speakers are announced here as they are confirmed.'
    }
  });
}

/**
 * Both days at a glance: the sessions in time order, read from the sessions collection. Each one's
 * start is its day, which the schedule splits into the day's heading and the time of day, so a session moved to another
 * day or hour moves here too. Each has its length, track, speakers and room, its title the link to its page.
 */
function connectSessions(b: ContentBuilder, id: string): string {
  return connectLists(b, id, {
    items: {
      query: { collectionId: 'sessions', sort: [{ field: 'field.start', direction: 'asc' }], limit: 24 },
      fields: {
        day: 'field.start',
        length: 'field.duration',
        label: 'categories',
        title: 'title',
        link: 'entryLink',
        people: 'field.speakers',
        place: 'field.room'
      },
      empty: 'The programme is being put together. Sessions appear here as they are confirmed.'
    }
  });
}

/** The speakers' entry IDs: fixed so a session can name its speakers (a reference field holds entry IDs). */
const IMANI = 'en_cgfimani';
const TOMAS = 'en_cgftomas';
const PRIYA = 'en_cgfpriya';
const ELENA = 'en_cgfelena';

/** A sample entry with a fixed ID, which the kit's entry type leaves out but Studio's entry.create takes. */
const entry = (entryId: string, fields: Record<string, unknown>): KitCollection['entries'][number] => ({ entryId, ...fields }) as unknown as KitCollection['entries'][number];

type Session = {
  title: string;
  day: number;
  time: string;
  track: 'community-practice' | 'shared-spaces';
  duration: string;
  room: string;
  speakers: string[];
  excerpt: string;
  body: string[];
};

/** Assign each speaker on the session. Both the slide and the badge read that one reference. */
const PROGRAMME: Session[] = [
  {
    title: 'Opening keynote: building places people share',
    day: DAY1,
    time: '09:30',
    track: 'community-practice',
    duration: '45 minutes',
    room: 'Main hall',
    speakers: [IMANI],
    excerpt: 'What makes a shared building feel like it belongs to the people who use it, and what keeps it that way.',
    body: [
      'A talk on the everyday decisions that decide who a shared building is for: who holds the keys, who sets the prices, who is asked what they need.',
      'Expect examples from a hall run by volunteers, and time for questions at the end.'
    ]
  },
  {
    title: 'Running a neighbourhood forum people come back to',
    day: DAY1,
    time: '11:15',
    track: 'community-practice',
    duration: '60 minutes',
    room: 'Lecture room',
    speakers: [PRIYA, TOMAS],
    excerpt: 'A conversation about agendas, accessibility and follow-up that make a forum worth a second visit.',
    body: [
      'Tomas and Priya compare notes on how a monthly forum stays useful: how an agenda is set, how people who cannot attend still shape it, and what is done after the meeting.',
      'Bring a forum of your own to think through. The second half of the hour is a working discussion.'
    ]
  },
  {
    title: 'Designing a public room that works for everyone',
    day: DAY1,
    time: '14:00',
    track: 'shared-spaces',
    duration: '60 minutes',
    room: 'Main hall',
    speakers: [ELENA],
    excerpt: 'Light, seating, sound and layout choices that make one room work for many different groups.',
    body: [
      'A room that hosts a toddler group at ten and a planning meeting at seven has to work for both. Elena walks through the choices that matter most: light, sound, seating and storage.',
      'There is a short exercise on a plan of your own room.'
    ]
  },
  {
    title: 'Keeping a community venue accessible and affordable',
    day: DAY2,
    time: '09:45',
    track: 'shared-spaces',
    duration: '60 minutes',
    room: 'Lecture room',
    speakers: [PRIYA],
    excerpt: 'Practical access changes that cost little, and how to set prices people can afford.',
    body: [
      'Priya shares practical access changes that cost little and are often missed, and a way of setting hire prices that keeps the building open to small groups.',
      'The session ends with questions about your own venue.'
    ]
  },
  {
    title: 'Volunteers, staff and the work in between',
    day: DAY2,
    time: '11:30',
    track: 'community-practice',
    duration: '60 minutes',
    room: 'Main hall',
    speakers: [TOMAS],
    excerpt: 'Sharing the work fairly between volunteers and paid staff, and what to write down so it lasts.',
    body: [
      'Where does a volunteer’s job end and a staff member’s begin? Tomas describes how one neighbourhood organisation draws the line, what it writes down, and what it revisits each year.',
      'Time is set aside for you to compare how your own group does it.'
    ]
  },
  {
    title: 'Local partnerships for shared spaces',
    day: DAY2,
    time: '14:15',
    track: 'shared-spaces',
    duration: '75 minutes',
    room: 'Lecture room',
    speakers: [ELENA],
    excerpt: 'How to build partnerships with local organisations that help fund and fill a shared space.',
    body: [
      'Elena explains how a cooperative builds partnerships that bring in both funding and regular users, and what both sides expect from each other.',
      'Bring a partnership of your own, or one you would like to start, to talk through with the room.'
    ]
  }
];

const session = (fields: Session): KitCollection['entries'][number] => ({
  title: fields.title,
  publishedAt: demoDate(ANNOUNCED),
  draft: false,
  terms: { categories: [fields.track] },
  excerpt: fields.excerpt,
  values: { start: demoDateTime(fields.day, fields.time), duration: fields.duration, room: fields.room, speakers: fields.speakers },
  body: fields.body.join('\n\n')
});

export const CONFERENCE_KIT: SiteKit = siteKit(
  {
    id: 'conference',
    name: 'Common Ground Forum',
    description:
      'A two-day conference or forum that opens on its two dates as giant numbers, then both days at a glance, with a programme of sessions in two tracks, speaker pages, venue and access details, a registration page and a contact form.',
    siteTypes: ['community', 'business'],
    tags: ['conference', 'forum', 'summit', 'event schedule', 'agenda', 'speakers', 'venue', 'registration'],
    variation: 'civic',
    sampleSiteName: 'Common Ground Forum',
    siteDescription: DESCRIPTION,
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: '{siteName}: two days of sessions on running shared places, in Alder Bridge.' }, (b) => [
        // The forum's opening is its two dates, as large as the page allows, still being put up on the stage: one is getting
        // its last coat of paint, the other a push upright. The first action goes to the two days below; booking is the
        // provider's, so the quieter link leads to the registration details.
        b.place('hero.stage', {
          eyebrow: `${SHORT_RANGE}, The Quay Hall, Alder Bridge`,
          heading: 'Two days on running places people share',
          lead: 'Talks and workshops for people who run halls, local groups and community services.',
          primaryLabel: 'See both days',
          primaryLink: { type: 'anchor', target: 'both-days' },
          secondaryLabel: 'Registration details',
          secondaryLink: pageLink('register'),
          days: [
            { date: passDay(DAY1).date, day: passDay(DAY1).day, note: `Doors and check-in at ${DOORS}`, crew: 'paint' },
            { date: passDay(DAY2).date, day: passDay(DAY2).day, note: `Doors at ${DOORS}`, crew: 'push' }
          ]
        }),
        // The agenda leads the page: both days side by side, every session time first, from the sessions collection. The
        // first action jumps here. Keep both days on arrival, with one at a time for someone holding a day pass.
        connectSessions(b, b.place('content.schedule', {
          eyebrow: 'Programme',
          heading: 'Both days at a glance',
          lead: `All times are ${ZONE}.`,
          filterDays: true,
          allDaysLabel: 'Both days',
          items: [],
          actionLabel: 'See the full programme',
          actionLink: collectionLink('sessions')
        }, { anchor: 'both-days', variant: { tone: 'default', layout: 'days' } })),
        b.place(
          'routes.audience',
          {
            eyebrow: 'Two tracks',
            heading: 'Follow the track that fits your work',
            lead: 'Each track runs across both days, so you can follow one or move between them.',
            items: [
              {
                audience: 'Track one',
                title: 'Community practice',
                description: 'Running groups, working with volunteers and keeping a neighbourhood forum useful to the people who come.',
                linkLabel: 'See the sessions',
                link: trackLink('community-practice')
              },
              {
                audience: 'Track two',
                title: 'Shared spaces',
                description: 'Designing, opening up and funding halls and rooms so more people can use them well.',
                linkLabel: 'See the sessions',
                link: trackLink('shared-spaces')
              }
            ]
          },
          { variant: { tone: 'muted', layout: 'rows' } }
        ),
        connectSpeakers(b, b.place('team.grid', { eyebrow: 'Speakers', heading: 'Who is speaking', lead: 'Practitioners from community venues, local groups and public services. Each name opens their page.' })),
        b.place(
          'content.media',
          {
            eyebrow: 'Venue',
            heading: 'The Quay Hall, Alder Bridge',
            body: ['A civic hall two minutes on foot from the tram. Sessions run in two rooms, with coffee and conversation in the foyer between them.'],
            points: [{ text: `Doors at ${DOORS} on both days` }, { text: 'Tram 4 to Cedar Lane' }, { text: 'Step-free entrance and lifts to every floor' }],
            image: sampleImage('conference-foyer'),
            actionLabel: 'Venue and travel',
            actionLink: pageLink('venue'),
            linkLabel: '',
            link: NO_LINK
          },
          { variant: { tone: 'muted' } }
        ),
        b.place('faq.list', { eyebrow: 'Questions', heading: 'Before you register', lead: '', items: FAQ }),
        b.place(
          'cta.banner',
          {
            eyebrow: DATE_RANGE,
            heading: 'Join us in Alder Bridge',
            lead: 'Tickets are sold through an external ticketing provider; the Register page has the latest. Questions first? Write to the organisers.',
            primaryLabel: 'Registration details',
            primaryLink: pageLink('register'),
            secondaryLabel: 'Contact the organisers',
            secondaryLink: pageLink('contact')
          },
          { variant: { layout: 'band' } }
        )
      ]),
      kitPage({ key: 'venue', title: 'Venue', route: '/venue/', description: 'Where {siteName} takes place, how to get there and what access is like.' }, (b) => [
        b.place(
          'hero.split',
          {
            eyebrow: 'Venue',
            heading: 'The Quay Hall',
            lead: 'A civic hall on the quay in Alder Bridge, two minutes from the tram.',
            primaryLabel: 'Ask about access',
            primaryLink: pageLink('contact'),
            secondaryLabel: '',
            secondaryLink: NO_LINK,
            dateLabel: 'Doors, both mornings',
            dateDay: DOORS,
            dateTime: 'Each session’s time and room are on the programme',
            facts: [
            { label: 'Address', value: '12 Cedar Lane, Alder Bridge' },
            { label: 'Tram', value: 'Line 4 to Cedar Lane' }
            ],
            note: '',
            image: sampleImage('conference-hall')
          },
          { variant: { layout: 'stage', size: 'page' }, overrides: { container: { base: { 'var:copyShare': 5 } } } }
        ),
        b.place(
          'info.panel',
          {
            eyebrow: '',
            heading: 'Practical information',
            lead: `All times are ${ZONE}.`,
            items: [
              { label: 'Address', value: 'The Quay Hall\n12 Cedar Lane\nAlder Bridge', link: NO_LINK },
              { label: 'Doors', value: `${DOORS} on ${longDay(DAY1)} and ${longDay(DAY2)}. The programme gives each session’s time and room.`, link: NO_LINK },
              { label: 'Tram and bus', value: 'Tram 4 to Cedar Lane, two minutes on foot. Buses 12 and 31 stop on the quay.', link: NO_LINK },
              { label: 'Bicycles', value: 'Racks by the main entrance.', link: NO_LINK },
              { label: 'Access', value: 'Step-free entrance, lifts to every floor and accessible toilets on each level.', link: NO_LINK },
              { label: 'Contact', value: EMAIL, link: { type: 'email', target: EMAIL } }
            ],
            actionLabel: 'Ask about access',
            actionLink: pageLink('contact')
          },
          { variant: { tone: 'default', layout: 'stacked' } }
        ),
        b.place(
          'content.media',
          {
            eyebrow: 'Arriving',
            heading: 'A short walk from the tram',
            body: [
              'The Quay Hall stands at the end of Cedar Lane, on a pedestrian street with tram tracks and a bus shelter.',
              'Walk along the lane from the stop and you will see the hall entrance ahead.'
            ],
            points: [{ text: 'Tram 4 to Cedar Lane' }, { text: 'Bicycle racks by the main entrance' }, { text: 'Step-free from the street' }],
            image: sampleImage('conference-street'),
            actionLabel: '',
            actionLink: NO_LINK,
            linkLabel: '',
            link: NO_LINK
          },
          { variant: { tone: 'muted', layout: 'default' } }
        ),
        b.place(
          'content.media',
          {
            eyebrow: 'Inside',
            heading: 'Two rooms and a foyer',
            body: [
              'Sessions run in the Main hall and the Lecture room. Coffee and conversation happen in the foyer between them.',
              'Each session page names its room, so you always know where to go next.'
            ],
            points: [{ text: 'Main hall: the larger of the two rooms' }, { text: 'Lecture room: the smaller one, across the foyer' }, { text: 'Foyer: registration, coffee and quiet corners' }],
            image: sampleImage('conference-lecture-room'),
            actionLabel: 'View the programme',
            actionLink: collectionLink('sessions'),
            linkLabel: '',
            link: NO_LINK
          },
          { variant: { tone: 'default', layout: 'media-end' } }
        ),
        b.place(
          'cta.banner',
          {
            eyebrow: DATE_RANGE,
            heading: 'Plan your two days',
            lead: 'See the sessions, then check the Register page for when booking opens.',
            primaryLabel: 'Registration details',
            primaryLink: pageLink('register'),
            secondaryLabel: 'View the programme',
            secondaryLink: collectionLink('sessions')
          },
          { variant: { layout: 'band' } }
        )
      ]),
      kitPage({ key: 'register', title: 'Register', route: '/register/', description: 'How registration for {siteName} works and what to know before you book.' }, (b) => [
        b.place('hero.passes', {
          eyebrow: 'Register',
          heading: 'Registration opens soon',
          lead: 'Ticket options and prices will appear here when booking opens, through an external ticketing provider. Coming as a group? Write to the organisers.',
          primaryLabel: 'Contact the organisers',
          primaryLink: pageLink('contact'),
          secondaryLabel: 'View the programme',
          secondaryLink: collectionLink('sessions'),
          passes: [
            { ...passDay(DAY1), time: `Doors at ${DOORS}` },
            { ...passDay(DAY2), time: `Doors at ${DOORS}` }
          ],
          nameLabel: 'Your name'
        }),
        b.place('content.steps', {
          eyebrow: 'When registration opens',
          heading: 'How it will work',
          lead: 'Three steps, from choosing your days to arriving.',
          steps: [
            { icon: 'calendar', drawing: 'days', title: 'Choose your days', description: 'Pick the ticket that fits, from the options the organisers list here.' },
            { icon: 'external-link', drawing: 'ticket', title: 'Book with the provider', description: 'Registration and any payment happen on the ticketing provider’s own page, not on this site.' },
            { icon: 'mail', drawing: 'desk', title: 'Keep your confirmation', description: 'The provider sends it. Bring it to the registration desk in the foyer.' }
          ],
          actionLabel: '',
          actionLink: NO_LINK
        }, { variant: { layout: 'drawn' } }),
        b.place(
          'content.media',
          {
            eyebrow: 'On the day',
            heading: 'Check in at the foyer desk',
            body: [`The registration desk opens at ${DOORS} each morning, before the first session.`],
            points: [],
            image: sampleImage('conference-registration'),
            actionLabel: '',
            actionLink: NO_LINK,
            linkLabel: '',
            link: NO_LINK
          },
          { variant: { tone: 'muted', layout: 'media-end' } }
        ),
        b.place('faq.list', { eyebrow: 'Questions', heading: 'About registering', lead: '', items: [{ ...FAQ[0], answer: registerAnswer(true) }, FAQ[1], FAQ[4]] }, { variant: { tone: 'default' } })
      ]),
      kitPage({ key: 'contact', title: 'Contact', route: '/contact/', description: 'Contact the organisers of {siteName}.' }, (b) => [
        b.place(
          'contact.form',
          {
            eyebrow: '',
            heading: 'Write to the organisers',
            headingLevel: 'h1',
            lead: 'Questions about sessions, access, group bookings or when registration opens. Email is the quickest way.',
            contacts: [
              { label: 'Email', value: EMAIL, link: { type: 'email', target: EMAIL } },
              { label: 'Telephone', value: PHONE, link: { type: 'tel', target: '+15550142' } },
              { label: 'Venue', value: ADDRESS, link: pageLink('venue') }
            ],
            // The name is printed at a badge's size, so the room kept for it explains itself before anything is typed.
            fields: [
              { label: 'Name', name: 'name', type: 'text', required: true, placeholder: 'Your name' },
              { label: 'Email', name: 'email', type: 'email', required: true, placeholder: '' },
              { label: 'Phone', name: 'phone', type: 'tel', required: false, placeholder: '' },
              { label: 'Message', name: 'message', type: 'textarea', required: true, placeholder: '' }
            ],
            endpoint: '',
            accessKey: '',
            privacyNotice: ['The organisers use your details to answer this enquiry. Please leave out payment details.'],
            nextStep: 'We’ll reply by email or call if you left a number.'
          },
          { variant: { tone: 'opening', layout: 'pass' } }
        )
      ])
    ],
    collections: [
      {
        key: 'speakers',
        settings: {
          name: 'Speakers',
          singularName: 'Speaker',
          route: '/speakers/',
          kind: 'structured',
          description: 'Profile details also appear on the sessions this speaker presents. Choose speakers on each programme entry.',
          fields: {
            role: { type: 'string', label: 'Role' },
            organisation: { type: 'string', label: 'Organisation' }
          },
          archiveSort: { field: 'title', direction: 'asc' },
          termArchives: false,
          authorArchives: false,
          rss: false,
          pageSize: 24
        },
        entryLayout: 'conference-speaker',
        archiveLayout: 'conference-speakers',
        inMenu: true,
        entries: [
          entry(IMANI, {
            title: 'Imani Adeyemi',
            publishedAt: demoDate(-30),
            draft: false,
            excerpt: 'Manages a volunteer-run community hall and writes about keeping it open to everyone.',
            featuredImage: sampleRef('conference-speaker-imani'),
            values: { role: 'Hall manager', organisation: 'Harbour Lane Community Trust' },
            body: [
              'Imani manages a volunteer-run community hall and has spent years working out how a shared building stays open, useful and affordable.',
              'Her work starts at the front door, from deciding who holds a key to finding space on the timetable for a new group.'
            ].join('\n\n')
          }),
          entry(TOMAS, {
            title: 'Tomas Brandt',
            publishedAt: demoDate(-30),
            draft: false,
            excerpt: 'Coordinates a neighbourhood forum and the volunteers who keep it going.',
            featuredImage: sampleRef('conference-speaker-tomas'),
            values: { role: 'Neighbourhood coordinator', organisation: 'Alder Bridge Neighbours’ Forum' },
            body: [
              'Tomas coordinates a neighbourhood forum that meets every month, and the small team of volunteers behind it.',
              'He works with residents to set meeting agendas, share the work of running each session and follow up on decisions.'
            ].join('\n\n')
          }),
          entry(PRIYA, {
            title: 'Priya Raman',
            publishedAt: demoDate(-30),
            draft: false,
            excerpt: 'Leads access and inclusion at a busy community centre.',
            featuredImage: sampleRef('conference-speaker-priya'),
            values: { role: 'Access and inclusion lead', organisation: 'Willow Row Community Centre' },
            body: [
              'Priya leads access and inclusion at a community centre that hosts classes, meetings and events every day of the week.',
              'Her work covers the cost of hiring a room, the layout of the space and how people who cannot attend a meeting can still take part.'
            ].join('\n\n')
          }),
          entry(ELENA, {
            title: 'Elena Voss',
            publishedAt: demoDate(-30),
            draft: false,
            excerpt: 'Manages shared rooms and the partnerships that fund them.',
            featuredImage: sampleRef('conference-speaker-elena'),
            values: { role: 'Facilities and partnerships manager', organisation: 'Eastside Commons Cooperative' },
            body: [
              'Elena manages a cooperative’s shared rooms and the local partnerships that help pay for them.',
              'Her team adapts the rooms between groups, working out how to move furniture quickly and where to keep the things each group needs.'
            ].join('\n\n')
          })
        ]
      },
      {
        key: 'sessions',
        settings: {
          name: 'Programme',
          singularName: 'Session',
          route: '/programme/',
          kind: 'structured',
          description: `Every session of the forum, in time order. All times are ${ZONE}.`,
          taxonomies: {
            categories: {
              label: 'Track',
              terms: {
                'community-practice': { label: 'Community practice', description: 'Running groups, volunteers and neighbourhood forums.' },
                'shared-spaces': { label: 'Shared spaces', description: 'Designing, opening up and funding halls and rooms.' }
              }
            }
          },
          fields: {
            start: { type: 'date', time: true, label: 'Starts', description: `Date and start time in ${ZONE}.` },
            duration: { type: 'string', label: 'Length', description: 'For example 60 minutes.' },
            room: { type: 'string', label: 'Room' },
            speakers: { type: 'reference', collection: 'speakers', multiple: true, label: 'Speakers', description: 'Select the people giving this session. It also appears on their speaker pages.' }
          },
          // Time order, every session of both days: a programme republished on day two still shows day one.
          archiveSort: { field: 'field.start', direction: 'asc' },
          termArchives: true,
          authorArchives: false,
          rss: false,
          pageSize: 24,
          structuredData: { type: 'Event', byPublisher: true, fields: { Event: { startDate: 'start' } } }
        },
        entryLayout: 'conference-session',
        archiveLayout: 'conference-programme',
        inMenu: true,
        entries: PROGRAMME.map(session)
      }
    ]
  },
  {
    header: (b) => [
      b.place('shell.header', {
        siteName: '{siteName}',
        links: [
          { label: 'Programme', link: collectionLink('sessions') },
          { label: 'Speakers', link: collectionLink('speakers') },
          { label: 'Venue', link: pageLink('venue') },
          { label: 'Contact', link: pageLink('contact') }
        ],
        ctaLabel: 'Registration',
        ctaLink: pageLink('register'),
      })
    ],
    footer: (b) => [
      b.place('shell.footer', {
        siteName: '{siteName}',
        tagline: `Two days on running places people share. ${DATE_RANGE}, Alder Bridge.`,
        linksHeading: 'The forum',
        links2Heading: 'Attending',
        links: [
          { label: 'Programme', link: collectionLink('sessions'), column: '1' },
          { label: 'Speakers', link: collectionLink('speakers'), column: '1' },
          { label: 'Venue', link: pageLink('venue'), column: '2' },
          { label: 'Register', link: pageLink('register'), column: '2' },
          { label: 'Contact', link: pageLink('contact'), column: '2' }
        ],
        contactHeading: 'Contact',
        contact: [
          { term: 'Where', label: ADDRESS, link: pageLink('venue') },
          { term: 'Doors open', label: `${DOORS} on both days, ${ZONE}`, link: NO_LINK },
          { term: 'Phone', label: PHONE, link: { type: 'tel', target: '+15550142' } },
          { term: 'Email', label: EMAIL, link: { type: 'email', target: EMAIL } }
        ],
        copyright: '© {year} {siteName}.'
      }, { variant: { drawing: 'passes' } })
    ]
  }
);
