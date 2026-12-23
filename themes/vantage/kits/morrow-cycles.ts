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
const EMPTY = 'No prices are listed just now. Call or email the shop from the Visit page for a quote.';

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

// One price and turnaround per service supply both menus and the service page.
const WORK = [
  {
    id: 'en_safetycheck', slug: 'safety-check', name: 'Safety check', category: 'Services',
    price: '$25', time: 'About 30 minutes',
    description: 'Brakes, gears, tire pressure and bolts checked and adjusted.',
    introduction: 'We check and adjust your brakes and gears, set the tire pressure and tighten any loose bolts.',
    bodyTitle: 'At the workshop',
    body: [
      'You can wait while we check your bike. If a part needs replacing, we’ll agree the price with you before fitting it.'
    ]
  },
  {
    id: 'en_standardservice', slug: 'standard-service', name: 'Standard service', category: 'Services',
    price: '$45', time: 'Same day Tue–Fri',
    description: 'We tune the gears and brakes, true the wheels and clean and lubricate the bike. Drop off by 10 am for pickup between 5 and 6 pm.',
    introduction: 'We adjust the gears and brakes, true both wheels, then clean and lubricate your bike.',
    bodyTitle: 'Drop-off and pickup',
    body: [
      'Drop off your bike by 10 am and pick it up between 5 and 6 pm. Saturday pickup is by appointment.',
      'Parts cost extra. We’ll agree the price with you before fitting them.'
    ]
  },
  {
    id: 'en_fullservice', slug: 'full-service', name: 'Full service', category: 'Services',
    price: '$110', time: 'Two days',
    description: 'A complete strip-down, clean and rebuild, including a bearing service.',
    introduction: 'We strip your bike down, clean the parts and service the bearings before putting it all back together.',
    bodyTitle: 'Replacement parts',
    body: [
      'If we find worn parts, we’ll call with a price and ask for your approval before replacing them.',
      'Please leave a daytime phone number when you drop off your bike.'
    ]
  },
  {
    id: 'en_puncture', slug: 'puncture', name: 'Flat tire repair', category: 'Repairs',
    price: '$12', time: 'While you wait', walkIn: true,
    description: 'We check the tire and fit a new inner tube. Bring the bike or just the wheel.',
    introduction: 'We check the tire for sharp objects and fit a new inner tube. The tube costs extra.',
    bodyTitle: 'What to bring',
    body: [
      'Bring your bike or just the wheel during shop hours. You don’t need an appointment.'
    ]
  },
  {
    id: 'en_brakepads', slug: 'brake-pads', name: 'Brake pads', category: 'Repairs',
    price: '$15', time: 'Same day Tue–Fri',
    description: 'We fit and bed in a new pair of brake pads.',
    introduction: 'We fit and bed in a new pair of pads on the front or rear brake. The pads cost extra.',
    bodyTitle: 'What to bring',
    body: [
      'Bring your bike so we can fit the pads and test the brakes. If you know the make and model of your brakes, include them under Bike details.'
    ]
  },
  {
    id: 'en_wheelbuild', slug: 'wheel-build', name: 'Wheel build', category: 'Wheels',
    price: '$60', time: 'About a week once parts arrive', basis: 'labor per wheel',
    description: 'We lace and true the wheel by hand. Bring your own hub or choose one at the shop.',
    introduction: 'We lace and true your wheel by hand. Parts cost extra.',
    bodyTitle: 'Choose your parts',
    body: [
      'When you book, tell us how you’ll use the wheel. Bring your own hub or choose one with us. We’ll help you pick a rim and spokes and confirm the price before we order.'
    ]
  }
];

/** The rows a disconnected menu shows: each service, its time beside its price, its name leading to its page. */
const PRICES = WORK.map((w, i) => ({ id: `price-${i + 1}`, category: w.category, name: w.name, price: w.price, description: w.description, tags: w.time, actionLabel: '', actionLink: { type: 'entry', target: w.id } }));

// The opening compares labor and turnaround. The grouped descriptions belong to Workshop.
const { name, price, tags, actionLink } = MENU_ROW;
const PREVIEW = PRICES.map((row) => ({ ...row, category: '', description: '' }));

/** Where every workshop action leads: the request form on the Workshop page. */
const BOOK = { ...pageLink('workshop'), anchor: 'book' };

const HOURS = { ...pageLink('contact'), anchor: 'hours' };
const PRICING = { ...pageLink('workshop'), anchor: 'prices' };

const SERVICES = offerCollection({
  key: 'services',
  name: 'Workshop services',
  singularName: 'Service',
  route: '/workshop/',
  kind: 'service',
  description: 'The workshop’s services, repairs and wheel building, each with its price for labor.',
  entries: WORK.map((w) => ({
    entryId: w.id,
    title: w.name,
    slug: w.slug,
    draft: false,
    excerpt: w.description,
    values: {
      bodyTitle: w.bodyTitle, note: w.category, fact: w.time, price: w.price, basis: w.basis ?? 'labor only',
      introduction: w.introduction, carry: !w.walkIn, next: w.walkIn ? HOURS : BOOK,
      nextLabel: w.walkIn ? 'View shop hours' : 'Arrange a service'
    },
    body: w.body
  }))
});

SERVICES.entryLayout = 'repair';
SERVICES.settings.fields = {
  note: { ...SERVICE_FIELDS.note, label: 'Category', description: 'Group this job with others under the same heading on the price list.' },
  fact: { ...SERVICE_FIELDS.fact, label: 'Turnaround', description: 'Shown with the price on Home, the price list and the service page.' },
  price: { ...SERVICE_FIELDS.price, description: 'The amount charged for this job. The price menus use the same amount.' },
  basis: { type: 'string', label: 'Price basis', default: '', description: 'What the price covers, such as labor per wheel.' },
  introduction: { type: 'string', label: 'Service introduction', default: '', multiline: true, description: 'Shown under the title. The price list uses the shorter excerpt.' },
  bodyTitle: SERVICE_FIELDS.bodyTitle,
  carry: SERVICE_FIELDS.carry,
  nextLabel: SERVICE_FIELDS.nextLabel,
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
      kitPage({ key: 'workshop', title: 'Workshop', route: '/workshop/', description: 'Compare bike service prices and turnaround times, then request a drop-off date.' }, (b) => [
        intro(b, { eyebrow: 'Workshop', detail: sampleImage('morrow-truing'), heading: 'Bike servicing', turn: 'and repairs', lead: 'Our three service packages range from a safety check to a full strip-down and rebuild.', actionLabel: 'Compare services', actionLink: PRICING }),
        connectList(b, b.place('pricing.menu', {
          eyebrow: '', heading: 'Prices and turnaround times', lead: 'Prices cover labor. Parts cost extra.',
          items: PRICES, priceStyle: 'display', note: '',
          requestHeading: 'Custom work', requestLabel: 'Email for a quote', requestLink: { type: 'email', target: EMAIL },
          requestDescription: 'Include your bike’s make and model and describe the work you need.'
        }, { anchor: 'prices' }), 'services', MENU_ROW, { empty: EMPTY }),
        // A request, never a booking (BRIEF): the day is the shop's to confirm, by email.
        b.place('contact.form', {
          brief: [
            { id: 'note-1', label: 'Drop-off', detail: 'Please wait for confirmation by email before bringing your bike in.' },
            { id: 'note-2', label: 'Pickup', detail: 'Saturday pickup is by appointment.', linkLabel: 'Shop hours', link: HOURS }
          ],
          enquiryField: 'work',
          eyebrow: '',
          heading: 'Arrange a service',
          lead: '',
          directHeading: 'Call or email the workshop',
          fieldStyle: 'boxed', compactIntro: true, pairFields: true, underlineDirect: false,
          direct: direct(EMAIL, PHONE),
          fields: [
            field('Service or repair', 'work', 'text', { groupHeading: 'Bike and drop-off', required: true, hint: 'Use the name from the price list.' }),
            field('Preferred drop-off date', 'date', 'date', { required: true }),
            field('Bike details', 'message', 'textarea', { hint: 'Make, model and any parts you’re supplying.' }),
            field('Your name', 'name', 'text', { groupHeading: 'Who’s bringing it in?', required: true }),
            field('Email', 'email', 'email', { required: true })
          ],
          submitLabel: 'Request a drop-off date',
          successMessage: '',
          privacyNotice: [{ type: 'p', spans: [{ text: 'How we use your details', link: pageLink('privacy') }] }]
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
