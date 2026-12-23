/** The stage sets the scene. On Hire the mixing desk brings the work closer. */
import { tok } from '@catalogue/dsl';
import type { SiteKit } from '@catalogue/content';
import type { ContentBuilder } from '@catalogue/content-dsl';
import { kitPage, sampleRef, siteKit } from '@catalogue/content-dsl';
import { bullets, faqs, field, footer, header, muted, pageLink, sampleImage, searchPage, privacyPage, direct } from './shared';
import { connectList, HIRE_AFTER_STEP, HIRE_INSET, HIRE_TEXT_INTRO, offerCollection, SERVICE_FIELDS, SERVICE_ROW } from './offers';

const afterStep = {
  base: { paddingBlockStart: HIRE_AFTER_STEP.base },
  phone: { paddingBlockStart: HIRE_AFTER_STEP.phone }
};
const EMAIL = 'bookings@kestrelhire.example';
const PHONE = { label: '+1 555 0177', link: { type: 'tel', target: '+15550177' } };
const NONE = { type: 'none', target: '' };
const NO_IMAGE = { assetId: null, alt: '' };
/** What a list of offers says with none published: where to ask instead. */
const EMPTY = 'Nothing is listed for hire just now. Tell us the date on the Check a date page and we’ll say what we can bring.';

/**
 * What Kestrel hires, kept once in the Hire collection: the directory on Home and on Hire lists it, and each item has
 * its own page with what comes with it, how it is priced and the way to check a date. The authored rows below are
 * what a disconnected list shows.
 */
const ITEMS = [
  {
    id: 'en_staging', slug: 'staging', title: 'Staging', note: 'Decks from 2 by 1 m', fact: '', price: '', pictureFit: 'contain', image: 'kestrel-staging', alt: 'Two crew carrying aluminium truss across a field',
    excerpt: 'Level, skirted stage decks with steps and handrails, built on any floor or field.',
    introduction: 'We build stages indoors and out, even on sloping ground. We charge per deck per day.',
    comparison: 'Stage size', option: 'Our smallest deck is 2 m by 1 m. Tell us how much space you have, including room for steps and handrails.',
    bodyTitle: 'Stage height',
    body: ['We set the decks 40 or 60 cm above the ground, level the stage and fit a black skirt around the edge.']
  },
  {
    id: 'en_sound', slug: 'sound', title: 'Sound', note: 'Seated or standing', fact: '', price: '', image: 'kestrel-faders', alt: 'A finger on a fader of a mixing desk',
    excerpt: 'Two speakers for up to 100 guests, or four and a sub for up to 200 seated. Tell us the guest count and seating plan for a quote.',
    introduction: 'Hire a sound system by the day. Our engineer sets it up and stays until the last song.',
    comparison: 'Speakers', option: 'We bring two speakers for up to 100 guests, or four speakers and a subwoofer for up to 200 seated guests.',
    bodyTitle: 'Microphones',
    body: ['Both systems include a mixing desk and two wireless microphones. For a band, tell us which instruments need mics and how much room there is beside the stage.']
  },
  {
    id: 'en_lighting', slug: 'lighting', title: 'Lighting', note: 'Warm or coloured', fact: '', price: '', image: 'kestrel-hall', alt: 'A hall lit with festoon lights above long tables',
    excerpt: 'Festoon lights for a hall, wash lights for a stage, and a person to run them.',
    introduction: 'Hire lighting by the day. Our crew sets up the lights and runs them during your event.',
    comparison: 'In the hall', option: 'We hang strings of warm festoon lights above the tables. Send us the room dimensions and a rough seating plan.',
    bodyTitle: 'On stage',
    body: ['A wash of colour lights the band while the rest of the room stays dark. Tell us the stage width and how many people will perform.']
  },
  {
    id: 'en_power', slug: 'power', title: 'Power', note: 'Quiet generators', fact: '6 kW', price: '', image: '', alt: '',
    excerpt: 'For a field or a barn with no supply, with every cable run safely and taped down.',
    introduction: 'Hire a quiet 6 kW generator by the day for a field or barn without mains power.',
    comparison: 'What’s included', option: 'We bring enough fuel for your event, run cables to your equipment and tape them down.',
    bodyTitle: 'What needs power?',
    body: ['Send us a list of your stage, lighting and catering equipment with the wattage of each item. We’ll check whether the generator can run it all.']
  }
];

/** The rows a disconnected directory shows: each item, its name leading to its page. */
const HIRE = ITEMS.map((t, i) => ({
  id: `hire-${i + 1}`, icon: t.slug === 'lighting' ? 'lightbulb' : 'mic', title: t.title, note: t.note, fact: t.fact,
  image: t.image ? sampleImage(t.image, t.alt) : NO_IMAGE, description: t.excerpt, linkLabel: '', link: { type: 'entry', target: t.id }
}));

const HIRE_ITEMS = offerCollection({
  key: 'hire',
  name: 'Hire',
  singularName: 'Hire item',
  route: '/hire/',
  kind: 'service',
  description: 'Add one item here. Give the capacity in Excerpt and link to Check a date with title transfer on. Edit complete packages and delivery terms on Packages.',
  entries: ITEMS.map((t) => ({
    entryId: t.id,
    title: t.title,
    slug: t.slug,
    draft: false,
    excerpt: t.excerpt,
    ...(t.image ? { featuredImage: sampleRef(t.image) } : {}),
    values: { introduction: t.introduction ?? '', bodyTitle: t.bodyTitle, comparison: t.comparison, option: t.option, otherLabel: 'Compare packages', otherLink: pageLink('packages'), pictureFit: t.pictureFit ?? 'auto', note: t.note, fact: t.fact, price: t.price, carry: true, next: pageLink('quote'), nextLabel: 'Check a date' },
    body: t.body
  }))
});

HIRE_ITEMS.entryLayout = 'hire';
HIRE_ITEMS.settings.fields = {
  ...SERVICE_FIELDS,
  introduction: {
    type: 'string', label: 'Hire introduction', default: '',
    description: 'Introduce the equipment and say how you charge. The short note stays in the directory and the second link follows the details. Leave blank to open with the excerpt and price.'
  }
} as typeof HIRE_ITEMS.settings.fields;

/**
 * Where the package prices hold. The packages, their prices and these terms are on the Packages page alone; Home and
 * the hire pages send people there rather than repeat them (app review A1-02).
 */
const PRICES_APPLY = 'We deliver up to 60 miles from Harrowfield. Delivery costs extra beyond 30 miles.';

const PACKAGES = [
            { id: 'k1', name: 'Hall party', pricePrefix: 'from', price: '$650', period: 'a day', priceNote: '', description: 'For a birthday or a club night in a hall.', badge: '', features: bullets('Two speakers and a mixing desk', 'Festoon lights', 'Setup and collection'), actionLabel: 'Check a date', actionLink: pageLink('quote') },
            { id: 'k2', name: 'Wedding reception', pricePrefix: 'from', price: '$1,200', period: 'a day', priceNote: '', description: 'Speeches, a first dance and a band or DJ.', badge: '', features: bullets('Sound for speeches and a band', 'Warm lighting for the room', 'An engineer all evening'), actionLabel: 'Check a date', actionLink: pageLink('quote') },
            { id: 'k3', name: 'Outdoor stage', pricePrefix: 'from', price: '$2,400', period: 'a day', priceNote: '', description: 'A stage in a field for a fair or a festival.', badge: '', features: bullets('A covered stage, 6 m by 4 m', 'Sound and lighting', 'Power and a crew of three'), actionLabel: 'Check a date', actionLink: pageLink('quote') }
];

function hireDirectory(b: ContentBuilder, heading: string) {
  return connectList(b, b.place('features.grid', {
    eyebrow: '', heading, headingLevel: 'h2', lead: '', items: HIRE, visual: 'none',
    moreLabel: 'Compare packages', moreLink: pageLink('packages')
  }, { overrides: { root: { base: { paddingBlock: HIRE_INSET } } } }), 'hire', SERVICE_ROW, { empty: EMPTY });
}

export const KESTREL_KIT: SiteKit = siteKit(
  {
    id: 'kestrel-hire',
    name: 'Kestrel Event Hire',
    description: 'Staging, sound, lighting and power for hire, with packages for a hall party, a wedding and an outdoor stage, how a hire runs, the questions people ask and a quote form.',
    siteTypes: ['business', 'hospitality'],
    tags: ['event hire', 'staging', 'sound', 'lighting', 'av', 'weddings', 'events', 'equipment hire', 'quote'],
    sampleSiteName: 'Kestrel Event Hire',
    siteDescription: 'Event hire for halls and fields around Harrowfield, with a crew on site.',
    variation: 'after-hours',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: 'Plan an event in a hall or field with a local crew.' }, (b) => [
        b.place('hero.split', {
          eyebrow: 'Event hire in Harrowfield',
          heading: 'A stage for',
          turn: 'your hall or field.',
          lead: 'Our crew builds the stage and runs the sound and lighting throughout your event.',
          primaryLabel: 'Check a date',
          primaryLink: pageLink('quote'),
          secondaryLabel: '',
          secondaryLink: NONE,
          image: sampleImage('kestrel-horizon'), titleSize: 'compact', framing: 'shallow'
        }, {
          overrides: {
            content: { base: { rowGap: 'clamp(1rem, 1.3vw, 1.25rem)' } },
            actions: { base: { marginBlockStart: 'clamp(0rem, 1.9vw - 1.5rem, 0.5rem)' } },
            figure: { phone: { marginBlockStart: tok('space.lg') } }
          }
        }),
        hireDirectory(b, 'Hire'),
        b.place('content.steps', {
          eyebrow: '',
          heading: 'How it works',
          lead: '',
          markerStyle: 'number',
          steps: [
            { id: 's1', icon: 'calendar', title: 'Your quote', description: 'Tell us the date, venue and guest count so we can quote for the right equipment.', timing: '', linkLabel: '', link: NONE },
            { id: 's2', icon: 'map', title: 'Site visit', description: 'If your event is outdoors, we walk the site with you before we bring the equipment.', timing: '', linkLabel: '', link: NONE },
            { id: 's3', icon: 'truck', title: 'Soundcheck', description: 'Our crew sets up and tests the equipment before guests arrive.', timing: '', linkLabel: '', link: NONE },
            { id: 's4', icon: 'moon', title: 'Collection', description: 'We take everything away that night or first thing the next morning.', timing: '', linkLabel: '', link: NONE }
          ],
          actionLabel: '',
          actionLink: NONE
        }, {
          ...muted,
          overrides: {
            root: { base: { paddingBlock: HIRE_INSET } },
            introSide: { base: { marginBlockEnd: 'clamp(1.5rem, 2.5vw, 2.5rem)' } },
            stepText: { base: { marginBlockStart: tok('space.xs') } },
            marker: { phone: { marginBlockEnd: tok('space.sm') } }
          }
        }),
        b.place('cta.banner', {
          eyebrow: '',
          heading: 'Is your date free?',
          turn: '',
          lead: 'We’ll confirm availability and send you a quote within two working days.',
          primaryLabel: 'Check a date',
          primaryLink: pageLink('quote'),
          secondaryLabel: '',
          secondaryLink: NONE
        }, {
          overrides: {
            panel: {
              base: { paddingBlockStart: HIRE_INSET, paddingBlockEnd: 'clamp(2.5rem, 4vw, 4rem)' },
              phone: { rowGap: tok('space.md') }
            },
            actions: { base: { marginBlockStart: tok('space.xs') } }
          }
        })
      ]),
      kitPage({ key: 'hire', title: 'Hire', route: '/hire/', description: 'Plan your venue, audience and setup with our crew.' }, (b) => [
        b.place('intro.page', {
          eyebrow: '', detail: sampleImage('kestrel-faders'),
          heading: 'Equipment hire', turn: 'with a crew',
          lead: 'Tell us about your venue, how many guests you expect and whether they’ll sit or stand. We’ll suggest a setup and check your date.',
          actionLabel: 'Check a date', actionLink: pageLink('quote'),
          otherLabel: '', otherLink: NONE
        }, {
          variant: { tone: 'muted', layout: 'split' },
          overrides: {
            content: { base: { rowGap: 'clamp(1rem, 1.3vw, 1.25rem)' }, phone: { marginBlockEnd: tok('space.lg') } },
            description: { base: { rowGap: 'clamp(1.5rem, 1.9vw, 2rem)' } }
          }
        }),
        hireDirectory(b, ''),
        b.place('faq.list', {
          eyebrow: '',
          heading: 'Before you book',
          lead: '',
          items: [
            // How far, and where delivery is free, are the packages' terms: said there, and linked from here.
            { question: 'How far do you travel?', answer: [{ type: 'p', spans: [{ text: 'We measure the journey from Harrowfield.' }] }, { type: 'p', spans: [{ text: 'See packages and delivery limits', link: pageLink('packages') }] }] },
            ...faqs(
            ['What if it rains?', 'Our outdoor stage is covered and our cables are rated for outdoor use. We’ll talk through the plan for wet weather when we visit.'],
            ['Do you need power at the venue?', 'For a hall, a normal socket is enough for sound and lighting. For a field we bring a quiet generator.']
            )
          ]
        }, {
          ...muted,
          overrides: {
            // The top step of the footer extends 6vw into this section.
            root: { base: { paddingBlockStart: HIRE_INSET, paddingBlockEnd: `calc(${HIRE_INSET} + 6vw)` } },
            intro: { phone: { marginBlockEnd: tok('space.lg') } }
          }
        })
      ]),
      kitPage({ key: 'packages', title: 'Packages', route: '/packages/', description: 'Hire packages by occasion, with what each includes and where its price holds.' }, (b) => [
        b.place('intro.page', {
          eyebrow: '', heading: 'Hire packages', turn: '',
          lead: 'Every package includes a crew. Tell us your date, venue and guest count for a quote.'
        }, { variant: { tone: 'muted', layout: 'split' }, overrides: HIRE_TEXT_INTRO }),
        b.place('pricing.plans', { eyebrow: '', heading: '', lead: PRICES_APPLY, priceColumn: true, carryTitle: true, plans: PACKAGES }, {
          overrides: {
            // The last row already includes one extra-large space below its contents.
            root: { ...afterStep, base: { ...afterStep.base, paddingBlockEnd: `calc(${HIRE_INSET} - var(--so-space-xl))` } },
            lead: { base: { customCss: 'text-wrap: balance' } }
          }
        })
      ]),
      kitPage({ key: 'quote', title: 'Check a date', route: '/quote/', inMenu: false, description: 'Ask whether a date is free and what it costs.' }, (b) => [
        b.place('intro.page', {
          eyebrow: '', heading: 'Check a date', titleSize: 'compact', turn: '',
          lead: 'We’ll confirm availability and send you a quote within two working days.'
        }, { variant: { tone: 'muted', layout: 'split' }, overrides: HIRE_TEXT_INTRO }),
        b.place('contact.form', {
          brief: [
            { id: 'note-1', label: 'Venue', detail: 'How big is the room? Will guests sit or stand?' },
            { id: 'note-2', label: 'Crew', detail: 'Who’s performing and what equipment will they bring?' },
            { id: 'note-3', label: 'Delivery', detail: 'How close can we park to unload?', linkLabel: 'Check delivery limits', link: pageLink('packages') }
          ],
          enquiryField: 'needs', compactIntro: true, messageRows: 3,
          eyebrow: '', heading: 'Call or email the crew', lead: '',
          direct: direct(EMAIL, PHONE),
          detail: sampleImage('kestrel-lamp'),
          fields: [
            field('Package or equipment', 'needs', 'text', { groupHeading: 'Event details' }),
            field('Event date', 'date', 'date', { required: true, minDate: 'today' }),
            field('Venue', 'venue', 'text', { required: true, hint: 'Include the postcode.' }),
            field('Number of guests', 'guests', 'number', { required: true, minNumber: '1' }),
            field('Running order and access', 'message', 'textarea', { hint: 'Include soundcheck times, steps and narrow entrances.' }),
            field('Your name', 'name', 'text', { groupHeading: 'Your contact details', required: true }),
            field('Email', 'email', 'email', { required: true }),
            field('Phone', 'phone', 'tel')
          ],
          submitLabel: 'Check the date',
          successMessage: '',
          privacyNotice: [{ type: 'p', spans: [{ text: 'How we use your details', link: pageLink('privacy') }] }]
        }, {
          overrides: {
            root: {
              base: { ...afterStep.base, paddingBlockEnd: HIRE_INSET },
              phone: { ...afterStep.phone, paddingBlockEnd: '2rem' }
            },
            heading: { base: { customCss: 'font-size: var(--so-text-h3-size); letter-spacing: var(--so-text-h3-tracking)' } }
          }
        })
      ]),
      searchPage('Search for equipment or a page by name. For whole events, see Packages.', {
        browse: { label: 'Browse event packages', page: 'packages' },
        underlineResults: false
      }),
      privacyPage(EMAIL, {
        collect: 'List what you ask for on the enquiry form, including the customer’s name, the venue address and the number of guests.',
        use: 'Explain how you use the event details to prepare a quote, what you share with the crew and how long you keep booking records.',
        contact: 'Give customers an email address where they can ask to see, correct or delete their information.'
      }, HIRE_AFTER_STEP)
    ],
    collections: [HIRE_ITEMS]
  },
  {
    header: header('wing', 'Check a date', 'quote', { searchLast: true, fullHeightMenu: true }),
    footer: footer({ mark: 'wing', tagline: 'Compare hire packages', route: 'packages', linksHeading: 'Equipment and hire', contactHeading: 'Call the crew', contact: [PHONE, { label: EMAIL, link: { type: 'email', target: EMAIL } }] })
  }
);
