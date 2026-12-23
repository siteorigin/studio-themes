/** Four routes to the workshop, bikes, rides and shop hours. The workshop shows the wheel adjustment and lists the jobs. */
import type { SiteKit } from '@catalogue/content';
import { kitPage, siteKit } from '@catalogue/content-dsl';
import { faqs, field, footer, header, intro, muted, pageLink, para, sampleImage, privacyPage, searchPage, direct } from './shared';
import { connectList, MENU_ROW, offerCollection, SERVICE_FIELDS } from './offers';

const EMAIL = 'shop@morrowcycles.example';
const PHONE = { label: '(503) 555-0163', link: { type: 'tel', target: '+15035550163' } };
const NONE = { type: 'none', target: '' };
const NO_IMAGE = { assetId: null, alt: '' };
/** What a list of offers says with none published: where to ask instead. */
const EMPTY = 'No prices are listed just now. Ring or write to the shop from the Visit page and we’ll quote the work.';

const ROUTES = [
  ['Workshop', 'workshop', 'wrench'],
  ['Bikes', 'bikes', 'bike'],
  ['Saturday rides', 'rides', 'route'],
  ['Opening hours', 'contact', 'clock']
].map(([title, key, icon], i) => ({
  id: `route-${i + 1}`, icon, title, note: '', image: NO_IMAGE, fact: '', description: '', linkLabel: '', link: pageLink(key)
}));

/**
 * What has a date of its own, on Rides alone, under the weekly rides: a ride that replaces a week's, or an evening. A
 * week that runs as usual is not listed again, so a weekly time is written once (app review A1-01).
 */
const EVENTS = [
  { id: 'e3', title: 'New Year gravel ride', date: 'Sat, Jan 2, 2027', time: '10 am', place: 'From the shop', group: '', summary: 'This replaces the 9 am social ride. We’ll take the canal trail and forest roads at an easier pace.', image: NO_IMAGE, cost: 'Free', actionLabel: '', actionLink: NONE },
  { id: 'e2', title: 'How to fix a flat', date: 'Thu, Jan 7, 2027', time: '7 pm', place: 'In the shop', group: '', summary: 'Bring your bike to this one-hour class and learn to change an inner tube.', image: NO_IMAGE, cost: '$10', actionLabel: '', actionLink: NONE }
];

/**
 * The workshop's services and repairs, kept once in the Services collection: the price menu on Home and on Workshop
 * lists them, and each has its own page with its price and the way to book it, so a price changed once changes
 * everywhere. Each page adds the one thing the menu leaves out: what to bring, or how long it takes.
 */
/*
 * Each job's time is its own (app review A1-09): the menu shows it beside the price, and its page says it under the
 * name and explains it. Only the jobs that are ready the same day say so.
 */
const WORK = [
  ['Services', 'Safety check', '$25', 'While you wait', 'Brakes, gears, tyres and bolts checked and adjusted.', 'At the stand', 'About half an hour, so you can wait for it. If something needs replacing we tell you the price first.'],
  ['Services', 'Standard service', '$45', 'Same day Tue–Fri', 'Gears and brakes adjusted, wheels trued, everything cleaned and lubricated.', 'Drop-off and collection', 'For same-day work, drop off by 10 am and collect after 5 pm before closing. Need it on Saturday? Ask for a collection time when you request the repair. We check with you before replacing worn parts.'],
  ['Services', 'Full service', '$110', 'Two days', 'The bike stripped, cleaned and rebuilt, with bearings serviced.', 'Parts and approval', 'Once the bike is stripped we can see which parts are worn. We ring you with the cost before replacing them. Leave a number we can reach you on during the day.'],
  ['Repairs', 'Puncture', '$12', 'While you wait', 'Inner tube fitted, plus the tube.', 'Walk in', 'Bring the bike in during shop hours. You can also bring just the wheel. We check the tyre for what caused the puncture before fitting the new tube.'],
  ['Repairs', 'Brake pads', '$15', 'Same day Tue–Fri', 'A pair fitted and bedded in, plus the pads.', 'Matching the pads', 'Bring the bike, or just the wheel and the make of brake if you know it, so we fit the right pads.'],
  ['Wheels', 'Wheel build', '$60', 'About a week', 'A wheel laced and trued by hand, plus the parts.', 'Choose your parts', 'Bring your hub, or choose rim, spokes and hub with us. The parts are priced before we order them, and the week starts when they arrive. Tell us what the wheel is for when you ask for a day.']
].map(([category, name, price, time, description, bodyTitle, more]) => ({ id: `en_${name.toLowerCase().replace(/[^a-z]/g, '')}`, slug: name.toLowerCase().replace(/ /g, '-'), category, name, price, time, description, bodyTitle, more }));

/** The rows a disconnected menu shows: each service, its time beside its price, its name leading to its page. */
const PRICES = WORK.map((w, i) => ({ id: `price-${i + 1}`, category: w.category, name: w.name, price: w.price, description: w.description, tags: w.time, actionLabel: '', actionLink: { type: 'entry', target: w.id } }));

// The opening compares labour and turnaround. The grouped descriptions belong to Workshop.
const { name, price, tags, actionLink } = MENU_ROW;
const PREVIEW = PRICES.map((row) => ({ ...row, category: '', description: '' }));

/** Where every workshop action leads: the request form on the Workshop page. */
const BOOK = { ...pageLink('workshop'), anchor: 'book' };

const SERVICES = offerCollection({
  key: 'services',
  name: 'Workshop services',
  singularName: 'Service',
  route: '/workshop/',
  kind: 'service',
  description: 'The workshop’s services, repairs and wheel building, each with its price for labour.',
  entries: WORK.map((w) => ({
    entryId: w.id,
    title: w.name,
    slug: w.slug,
    draft: false,
    excerpt: w.description,
    values: { bodyTitle: w.bodyTitle, note: w.category, fact: w.time, price: w.price, carry: true, next: BOOK, nextLabel: 'Arrange a service' },
    body: [w.more]
  }))
});

SERVICES.settings.fields = {
  ...SERVICE_FIELDS,
  next: { ...SERVICE_FIELDS.next, description: 'Choose Workshop, then the Arrange a service section to go straight to the form. Pass the title to suggest this job.' }
} as typeof SERVICES.settings.fields;

export const MORROW_KIT: SiteKit = siteKit(
  {
    id: 'morrow-cycles',
    name: 'Morrow Cycle Co.',
    description: 'A bike shop with a workshop and weekly rides: a small range of bikes, the workshop’s prices and a booking form, the month’s rides and a page about the shop.',
    siteTypes: ['shop', 'business', 'community'],
    tags: ['bike shop', 'cycling', 'workshop', 'repairs', 'service booking', 'group rides', 'events', 'retail'],
    sampleSiteName: 'Morrow Cycle Co.',
    siteDescription: 'A bike shop on Ferry Road that sells, services and rides bikes.',
    variation: 'spoke',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: 'Bikes, a workshop and Saturday rides on Ferry Road.' }, (b) => [
        b.place('hero.split', {
          eyebrow: '27 Ferry Road',
          heading: 'Bike sales',
          turn: 'and repairs',
          lead: 'Take a bike for a spin, bring yours in for a service or join our Saturday ride.',
          primaryLabel: 'Arrange a service',
          primaryLink: BOOK,
          secondaryLabel: '',
          secondaryLink: NONE,
          image: sampleImage('morrow-horizon'), framing: 'right', titleSize: 'compact'
        }, { overrides: {
          content: { base: { rowGap: 'clamp(1rem, 1.3vw, 1.25rem)' } },
          figure: { phone: { marginBlockStart: '1.5rem' } }
        } }),
        b.place('features.grid', { eyebrow: '', heading: '', headingLevel: 'h1', lead: '', items: ROUTES, visual: 'icons' }, { variant: { layout: 'four-columns' } }),
        // The workshop's first four jobs, each with its price and time, read from the jobs themselves. The ride calendar is
        // on Rides alone; the third link above leads there (app review A1-01).
        connectList(b, b.place('pricing.menu', { eyebrow: '', heading: 'Workshop prices', lead: 'Prices are for labor only. We’ll quote for parts before we fit them.', items: PREVIEW, priceStyle: 'compact', previewCount: 4, moreLabel: 'All workshop prices', moreLink: pageLink('workshop'), note: '' }, muted), 'services', { name, price, tags, actionLink }, { empty: EMPTY }),
        b.place('cta.banner', { eyebrow: '', heading: 'Need a repair?', turn: '', lead: 'Describe the problem and tell us when you need the bike back.', primaryLabel: 'Arrange a service', primaryLink: BOOK, secondaryLabel: '', secondaryLink: NONE }, { variant: { tone: 'muted', layout: 'start' } })
      ]),
      kitPage({ key: 'bikes', title: 'Bikes', route: '/bikes/', description: 'The bikes we sell, and how we fit them.' }, (b) => [
        intro(b, { heading: 'Bikes for town,', turn: 'roads and trails.', lead: 'We ride the bikes we sell. Come in for a test ride.' }),
        b.place('features.grid', {
          eyebrow: '',
          heading: '',
          lead: '',
          showRates: true,
          items: [
            { id: 'b1', icon: 'bike', image: sampleImage('morrow-town'), title: 'Town bikes', note: '', fact: 'From $550', description: 'An upright riding position, fenders, a rear rack and dynamo lights for commuting.', linkLabel: '', link: NONE },
            { id: 'b2', icon: 'bike', image: sampleImage('morrow-touring'), title: 'Touring bikes', note: '', fact: 'From $1,100', description: 'Low gears for long climbs and a steel frame with room for a week’s luggage.', linkLabel: '', link: NONE },
            { id: 'b3', icon: 'bike', image: sampleImage('morrow-gravel'), title: 'Gravel bikes', note: '', fact: 'From $1,400', description: 'Wide tires and drop bars for rides that take you from pavement to gravel roads.', linkLabel: '', link: NONE }
          ],
          visual: 'pictures'
        }, { variant: { layout: 'three-columns' } }),
        b.place('content.media', {
          eyebrow: '',
          heading: 'Fitted before you ride away',
          body: [para('We measure you and adjust the saddle and handlebars to fit. After a month of riding, bring your bike back for a free adjustment.')],
          marker: 'none',
          points: [],
          image: sampleImage('morrow-workshop'),
          pictureFrame: 'bleed',
          caption: '',
          actionLabel: '',
          actionLink: NONE,
          linkLabel: 'Visit the shop',
          link: pageLink('contact')
        }, muted)
      ]),
      kitPage({ key: 'workshop', title: 'Workshop', route: '/workshop/', description: 'Ask the workshop about a repair, the labour charge and when to collect your bike.' }, (b) => [
        intro(b, { eyebrow: 'Workshop', detail: sampleImage('morrow-truing'), heading: 'The workshop.', turn: 'When do you need it back?', lead: 'Tell us what needs attention. We’ll agree a drop-off day and the cost of any parts before we start.', actionLabel: 'Arrange a service', actionLink: BOOK }),
        connectList(b, b.place('pricing.menu', { eyebrow: '', heading: 'Workshop jobs', lead: '', items: PRICES, priceStyle: 'display', note: 'Prices are for labour. Parts are extra.' }), 'services', MENU_ROW, { empty: EMPTY }),
        // A request, never a booking (BRIEF): the day is the shop's to confirm, by email.
        b.place('contact.form', {
          brief: [
            { id: 'note-1', label: 'Drop-off', detail: 'Request a day. We’ll confirm by email or offer another day.' },
            { id: 'note-2', label: 'Pickup', detail: 'Agree a time before collecting on Saturday.', linkLabel: 'Shop hours', link: pageLink('contact') }
          ],
          enquiryField: 'work',
          eyebrow: '',
          heading: 'Arrange a service',
          lead: '',
          directHeading: 'Ring or write to the shop',
          direct: direct(EMAIL, PHONE),
          fields: [
            field('What would you like done?', 'work', 'text', { groupHeading: 'Bike and drop-off', required: true, hint: 'Give the service name or tell us what’s wrong.' }),
            field('Preferred day', 'date', 'date', { required: true }),
            field('Anything we should know?', 'message', 'textarea', { hint: 'A noise, a wobble, a gear that slips, or the parts you have in mind.' }),
            field('Your name', 'name', 'text', { groupHeading: 'Who’s bringing it in?', required: true }),
            field('Email', 'email', 'email', { required: true })
          ],
          submitLabel: 'Ask for the day',
          successMessage: '',
          privacyNotice: [{ type: 'p', spans: [{ text: 'We use your details to arrange the service.' }] }, { type: 'p', spans: [{ text: 'How we use your details', link: pageLink('privacy') }] }]
        }, { ...muted, anchor: 'book' })
      ]),
      kitPage({ key: 'rides', title: 'Rides', route: '/rides/', description: 'Saturday and Wednesday rides from Ferry Road, plus bike maintenance workshops.' }, (b) => [
        // Every ride time is in the two lists below and nowhere else: the weekly rides, then the dates of their own.
        intro(b, { heading: 'Group rides and workshops', detail: sampleImage('morrow-river-ride'), inverseEdge: true, lead: 'We leave from 27 Ferry Road. No one gets left behind.', actionLabel: 'Find the shop', actionLink: pageLink('contact') }),
        b.place('content.schedule', {
          eyebrow: '',
          heading: 'Free weekly rides',
          lead: '',
          items: [
            { id: 'r1', day: 'Saturday', time: '9 am', title: 'Social ride', details: 'Bring money if you’d like coffee at the café stop.', place: 'About 30 miles' },
            { id: 'r2', day: 'Wednesday', time: '6:30 pm', title: 'Evening loop', details: 'Bring lights for the ride along the river.', place: '1 hour' }
          ],
          actionLabel: '',
          actionLink: NONE
        }, { variant: { tone: 'inverse' } }),
        b.place('content.events', { eyebrow: '', heading: 'Special rides and workshops', lead: '', showFilters: false, showImages: false, events: EVENTS }, muted),
        b.place('faq.list', {
          eyebrow: '',
          heading: 'Before your first ride',
          lead: '',
          items: faqs(
            ['Do I need a special bike?', 'No. Bring any bike in good working order. We’ll check it over before we head out.'],
            ['How fast do you go?', 'At the pace of the slowest rider. We wait at the top of every hill.']
          )
        })
      ]),
      kitPage({ key: 'contact', title: 'Visit', route: '/visit/', description: 'Where the shop is and when it is open.' }, (b) => [
        intro(b, { eyebrow: 'Visit the shop', heading: '27 Ferry Road,', turn: 'by the bridge.', lead: 'Bike parking is by the door. The shop and workshop both have step-free access.', otherLabel: `Call ${PHONE.label}`, otherLink: PHONE.link }),
        b.place('contact.visit', {
          eyebrow: '',
          heading: 'Opening hours',
          lead: '',
          address: '',
          directionsLabel: '',
          directionsLink: NONE,
          access: '',
          hoursHeading: '',
          hours: [
            { id: 'h1', day: 'Tuesday to Friday', time: '8 am to 6 pm', note: '' },
            { id: 'h2', day: 'Saturday', time: '8 am to 4 pm', note: 'Call ahead for Saturday pickup.' },
            { id: 'h3', day: 'Sunday and Monday', time: 'Closed', note: '' }
          ],
          notice: '',
          actionLabel: 'Arrange a service',
          actionLink: BOOK
        }, { anchor: 'hours' })
      ]),
      searchPage('', { underlineResults: false }),
      privacyPage(EMAIL, {
        collect: 'List what you ask for on the workshop form, including the customer’s name, email address, bike details and preferred drop-off date.',
        use: 'Explain how you use contact details to confirm drop-offs, who can see the repair notes and how long you keep service records.',
        contact: 'Give customers an email address where they can ask to see, correct or delete their information.'
      }, { base: 'clamp(4rem, 8vw, 8rem)', phone: '3rem' })
    ],
    collections: [SERVICES]
  },
  {
    header: header('motion', 'Arrange a service', 'workshop', { anchor: 'book', searchLast: true, fullHeightMenu: true }),
    footer: footer({ mark: 'motion', tagline: 'Join a shop ride', route: 'rides', linksHeading: 'Bikes and repairs', contactHeading: 'Visit the shop', contact: [{ label: '27 Ferry Road', link: { type: 'page', target: '@page:contact' } }, { label: EMAIL, link: { type: 'email', target: EMAIL } }, PHONE] })
  }
);
