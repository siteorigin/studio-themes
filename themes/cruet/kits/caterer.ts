/**
 * Gather Catering opens on a table laid for three kinds of service. The visitor can compare the menus,
 * open each one with its sample timings, ask about a tasting and send the kitchen an event brief.
 * Each event type has an entry in the collection at /events/ and a plate in the comparison on Home.
 */
import type { SiteKit } from '@catalogue/content';
import { collectionLink, kitPage, pageLink, sampleImage, sampleRef, siteKit } from '@catalogue/content-dsl';
import { PIECE_FIELD } from '../collections/serving-piece';
import { SHELF_FIELD } from '../collections/event-type';
import { connectItems, entryLink } from './connections';
import { choices, faqs, field, footerLinks, intro, privacyNotice, visitorPages, visitorTools } from './shared';

const PHONE = { phone: '+1 555 0163', phoneLink: { type: 'tel', target: '+15550163' } };

const FIELDS = {
  guests: { type: 'string', label: 'Usual size', default: '' },
  service: { type: 'string', label: 'How it is served', default: '' },
  notice: { type: 'string', label: 'Notice we need', default: '' },
  piece: PIECE_FIELD,
  shelf: SHELF_FIELD
};

/**
 * The kinds of event, written once as the collection's entries. Home's comparison is connected to the collection, so
 * an owner who renames a type, changes its numbers or adds one changes both, and each sample menu sends a reader to its
 * kind of event for the numbers. The brief's first question starts with the same names; a kit can't connect a form's
 * choices to a collection yet (docs/studio-gaps.md), and an owner can, from the question itself. An entry's excerpt
 * is its summary alone: its numbers are its fields, which its page and the index show beside it. Each entry keeps a
 * short fixed address (its slug).
 */
export const EVENT_TYPES = [
  {
    slug: 'weddings',
    title: 'Weddings and celebrations',
    summary: 'Long tables and family-style food.',
    guests: '40 to 200 guests',
    service: 'Family-style, buffet or plated',
    notice: 'Ideally three months',
    publishedAt: '2026-10-04',
    featuredImage: 'wedding-service',
    piece: 'platter',
    shelf: 'shelf-platter',
    body: ['We cook in our own kitchen and serve at your venue. A wedding menu is built around the season and your guests, usually a few dishes to share at each table, with something sweet to finish.', 'Tell us about the venue, the numbers and anyone who cannot eat certain foods, and we will write a menu and a quote.'].join('\n\n')
  },
  {
    slug: 'office-lunches',
    title: 'Office lunches and meetings',
    summary: 'Boxes or platters, every dish labelled.',
    guests: '15 to 150 guests',
    service: 'Drop-off or buffet',
    notice: 'Two weeks, or one for repeat orders',
    publishedAt: '2026-10-03',
    featuredImage: 'lunch-boxes',
    piece: 'box',
    shelf: 'shelf-boxes',
    body: ['For team days and board lunches we deliver boxes or platters at the time you give us, labelled for dietary needs, with napkins and serving ware.', 'Recurring orders get a standing menu you can adjust week by week.'].join('\n\n')
  },
  {
    slug: 'receptions',
    title: 'Receptions and cocktail parties',
    summary: 'Canapés passed by staff, and a table to share.',
    guests: '30 to 300 guests',
    service: 'Passed canapés and stations',
    notice: 'Six weeks',
    publishedAt: '2026-10-02',
    featuredImage: 'tray-service',
    piece: 'tray',
    shelf: 'shelf-tray',
    body: 'Cocktail parties are planned around how long people will stand and how much they will eat. We cook the canapés fresh and pass them with staff, with a grazing table for anyone who wants to linger.'
  },
  {
    slug: 'private-dinners',
    title: 'Private dinners at home',
    summary: 'A seated meal in your own dining room.',
    guests: '8 to 24 guests',
    service: 'Plated, in courses',
    notice: 'Four weeks',
    publishedAt: '2026-10-01',
    featuredImage: 'private-dinner',
    piece: 'plate',
    shelf: 'shelf-plates',
    body: 'For a birthday or an anniversary, a chef and a server come to your kitchen, cook the courses and clear up. We ask about your kitchen first, since we cook in it.'
  }
];

/** The entry's fixed ID, for links that hold when an owner changes its address. */
const eventId = (slug: string) => `en_${slug.replace(/[^a-z0-9]/g, '')}`;

/** Every type of event, in the order its owner keeps the collection in, as its own index lists them: the newest first until it is changed. */
const EVENT_ORDER = { collectionId: 'event-types', sort: [{ field: 'entryOrder' }] };

/** The first sample menu, set in full on the home page and on the menus page. */
const GARDEN_TABLE = [
  { category: 'To start', name: 'Flatbreads with whipped feta', price: '', description: 'Herbs, chilli oil and lemon.', tags: 'Vegetarian' },
  { category: 'To start', name: 'Charred courgette, mint and almonds', price: '', description: '', tags: 'Vegan' },
  { category: 'Mains', name: 'Slow-roasted lamb shoulder', price: '', description: 'Pomegranate and parsley, with its cooking juices.', tags: '' },
  { category: 'Mains', name: 'Whole roasted cauliflower', price: '', description: 'Tahini, dukkah and herbs.', tags: 'Vegan' },
  { category: 'To finish', name: 'Peach and almond tart', price: '', description: 'With cream or yoghurt.', tags: 'Vegetarian' },
  { category: 'To finish', name: 'Strawberries with mint and lemon', price: '', description: '', tags: 'Vegan' }
];

/** The four steps, the same on the home page and on Process. */
export const RUNNING_ORDER = [
  { day: 'First', time: 'You write to us', title: 'The brief', details: 'The date, the number of guests, where it is and what you have in mind. Say if anyone has allergies.', place: '' },
  { day: 'In two working days', time: 'We reply', title: 'A menu and a quote', details: 'A menu suggestion, the service, the staff and the price, with a deposit policy you can read first.', place: '' },
  { day: 'Before the event', time: 'We talk', title: 'Numbers, timings, tastes', details: 'We confirm the numbers, dietary needs and timings, and offer a tasting for larger events.', place: '' },
  { day: 'On the day', time: 'We cook and serve', title: 'Set up, serve, clear', details: 'The team arrives early, serves on time and leaves the room as we found it.', place: '' }
];

/** The other two samples, on the menus page beside the first. */
const WORKING_LUNCH = [
  { name: 'Roast chicken, grain salad and herbs', price: '', description: 'Lemon and olive oil.', tags: '' },
  { name: 'Chickpea, spinach and lemon salad', price: '', description: 'Toasted seeds and a tahini dressing.', tags: 'Vegan' },
  { name: 'Roasted seasonal vegetables', price: '', description: 'Served warm or cold.', tags: 'Vegan' },
  { name: 'Green beans, mustard and shallots', price: '', description: '', tags: 'Vegan' },
  { name: 'Rosemary focaccia', price: '', description: 'Olive oil and sea salt.', tags: 'Vegan' },
  { name: 'Seasonal fruit and a small sweet', price: '', description: '', tags: '' }
];
const RECEPTION = [
  { name: 'Wild mushroom and thyme tartlets', price: '', description: '', tags: 'Vegetarian' },
  { name: 'Smoked fish on rye with pickled cucumber', price: '', description: '', tags: '' },
  { name: 'Goat’s cheese crostini with honey', price: '', description: '', tags: 'Vegetarian' },
  { name: 'Cucumber cups with herbed yoghurt', price: '', description: '', tags: 'Vegetarian' },
  { name: 'Cheese board with seasonal preserves', price: '', description: 'To share.', tags: 'Vegetarian' },
  { name: 'Small tarts and macarons', price: '', description: '', tags: '' }
];

/** The cards on Menus, the links in the cloth and the choices on the brief share these names and dishes.
 * Each sample opens on its own service and an example of how that meal runs, from arrival to clearing. */
const SAMPLES = [
  {
    key: 'garden-table', title: 'A summer garden table', dishes: GARDEN_TABLE,
    introduction: 'Platters for passing, a joint of lamb at the centre of the table and a slice of tart in the shade.',
    image: sampleImage('garden-table', 'A long table set under the trees with bread, vegetables and wildflowers'),
    layout: 'step', format: 'Family-style lunch', plan: 'In the garden',
    timing: [
      { time: '11 am', title: 'Lay the table', details: 'We bring linen, serving spoons and space between the flowers for the platters.' },
      { time: '12:30 pm', title: 'Bread while people arrive', details: 'We serve the warm flatbreads first, then bring out the lamb and cauliflower together.' },
      { time: '2 pm', title: 'Tart and coffee', details: 'We move the plates to a side table so guests can take a slice and wander.' }
    ]
  },
  {
    key: 'working-lunch', title: 'A working lunch', dishes: WORKING_LUNCH,
    introduction: 'A box for each person or a spread for the meeting room. Choose a main and we’ll add the sides, bread and fruit.',
    image: sampleImage('lunch-boxes', 'Open paper lunch boxes of grain salad, chicken and fruit on a meeting-room table'),
    layout: 'split-start', format: 'Lunch boxes or platters', plan: 'At the office',
    timing: [
      { time: 'The day before', title: 'Check the list', details: 'Confirm the floor, a contact on reception and the number of each meal. We label the boxes by dish.' },
      { time: '11:45 am', title: 'One delivery', details: 'We bring napkins and cutlery and leave the order with reception or set it out in your room.' },
      { time: 'After lunch', title: 'Pack up', details: 'Leave any returnable platters and serving spoons at the agreed collection point. We’ll pick them up the next day.' }
    ]
  },
  {
    key: 'standing-reception', title: 'A standing reception', dishes: RECEPTION,
    introduction: 'Small bites for a room in motion. Servers circle with warm trays while a shared table stays within reach.',
    image: sampleImage('tray-service', 'A server in a green apron carrying a round tray of canapés at a garden party'),
    layout: 'split', format: 'Passed canapés and a grazing table', plan: 'At the reception',
    timing: [
      { time: '5 pm', title: 'Walk the room', details: 'We agree a path for the trays and a place for the cheese board, away from the door.' },
      { time: '6 pm', title: 'First trays', details: 'Cold bites go round as guests arrive. Warm mushroom tartlets follow in small batches.' },
      { time: '7:30 pm', title: 'Something sweet', details: 'After the speeches, we pass the small tarts and macarons and leave the cheese out until the last round.' }
    ]
  }
];

const samplePages = SAMPLES.map(({ key, title, dishes, introduction, image, layout, format, plan, timing }) =>
  kitPage({ key, title, route: `/menus/${key}/`, description: `${title} from {siteName}. ${introduction}`, inMenu: false }, (b) => [
    intro(b, {
      eyebrow: format, heading: title, lead: introduction, image,
      links: [
        { linkLabel: 'Dishes', link: { ...pageLink(key), anchor: 'dishes' } },
        { linkLabel: 'A possible timetable', link: { ...pageLink(key), anchor: 'timing' } },
        { linkLabel: 'Compare menus', link: pageLink('menus') }
      ]
    }, { layout }),
    b.place('pricing.menu', {
      eyebrow: '', heading: 'On the menu', lead: '', showNav: false, showPrices: false, items: dishes,
      note: 'We’ll agree the menu and price per guest with you. Tell us about allergies and dietary needs in the brief.'
    }, { variant: { layout: 'set', tone: 'muted' }, anchor: 'dishes' }),
    b.place('content.schedule', {
      eyebrow: 'Sample timings', heading: plan, lead: 'A starting point for planning the day. We’ll fit the service around your venue and guests.',
      items: timing, emptyText: '', actionLabel: '', linkLabel: ''
    }, { anchor: 'timing' }),
    b.place('cta.banner', {
      // The numbers are each event type's own, on its page and the index: said again here, they would go stale. The link
      // is to the index, which stays when a kind of event is taken off the site.
      eyebrow: 'Planning one like this?', heading: 'How many guests?', lead: 'Each kind of event has its usual numbers and the notice we need.',
      note: 'Smaller group or short notice? Ask and we’ll check the diary.',
      primaryLabel: 'Request a quote', primaryLink: pageLink('quote'),
      secondaryLabel: 'See each kind of event', secondaryLink: collectionLink('event-types')
    }, { variant: { layout: 'ticket', tone: 'inverse' } })
  ])
);

export const CATERER_KIT: SiteKit = siteKit(
  {
    id: 'gather-catering',
    name: 'Gather Catering',
    description: 'A caterer’s portfolio with three sample menus and service plans, a gallery of a garden lunch, tasting appointments and an event brief. A collection gives each kind of event a page of its own.',
    siteTypes: ['hospitality', 'business'],
    tags: ['catering', 'caterer', 'event catering', 'wedding catering', 'corporate catering', 'office lunches', 'private dinners', 'tastings', 'quote'],
    sampleSiteName: 'Gather Catering',
    siteDescription: '{siteName} caters weddings, office lunches and celebrations. See the event types and sample menus, then tell us about your day.',
    variation: 'garden-party',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: '{siteName}: catering for weddings, office lunches and celebrations.' }, (b) => [
        // 1. The whole table, seen from above: dishes come in from every edge, and who we cook for, the way to ask and the
        //    three sample menus stand on the bare cloth in the middle.
        b.place('hero.split', {
          eyebrow: '',
          heading: 'Catering for weddings and working lunches',
          dishName: '',
          dishPrice: '',
          lead: 'From one dinner table to a full hall, cooked in our Harbour Quarter kitchen and served where you are.',
          primaryLabel: 'Request a quote',
          primaryLink: pageLink('quote'),
          secondaryLabel: '',
          secondaryLink: { type: 'none', target: '' },
          note: 'Three menus to start from',
          links: SAMPLES.map(({ title, key }) => ({ linkLabel: title, link: pageLink(key) })),
          facts: [],
          banquetBackdrop: 'cloth',
          image: sampleImage('feast-table', 'A table laid from edge to edge with roast vegetables, sliced lamb, peas, tomatoes and a plum tart, seen from above, two guests reaching in'),
          phoneImage: sampleImage('upright-table', 'A dark green table seen from above with a plum tart, peas, sliced lamb and tomatoes round its edges, two guests helping themselves')
        }, { variant: { tone: 'inverse', layout: 'banquet' } }),
        // 2. The kinds of event, a plate each in one stack: how many guests largest, then service and notice.
        connectItems(b, b.place('services.compare', {
          eyebrow: '',
          heading: 'Events we cater for',
          lead: '',
          nameLabel: 'Event',
          labelOne: 'Guests',
          labelTwo: 'Service',
          labelThree: 'Notice',
          // The rows wait here while the list is connected to the collection: what the section shows if it is disconnected.
          items: EVENT_TYPES.map((e) => ({ title: e.title, summary: e.summary, one: e.guests, two: e.service, three: e.notice, link: entryLink(eventId(e.slug)) })),
          note: 'The numbers are a guide. If yours sits outside them, ask and we’ll check what we can offer.',
          linkLabel: '',
          link: { type: 'none', target: '' },
          actionLabel: 'See each kind of event',
          actionLink: collectionLink('event-types')
        }, { variant: { layout: 'stack', tone: 'muted' }, anchor: 'events' }), EVENT_ORDER, { title: 'title', summary: 'excerpt', link: 'entryLink', one: 'field.guests', two: 'field.service', three: 'field.notice' }),
        // 3. A sample menu, set in full, with the way to the other two.
        b.place('pricing.menu', {
          eyebrow: 'A sample menu',
          heading: 'A summer garden table',
          lead: 'Served family-style at the table. We price the menu per guest in your quote.',
          showPrices: false,
          showNav: false,
          items: GARDEN_TABLE,
          note: 'Every menu is rewritten around your season, numbers and guests.',
          linkLabel: 'How the lunch runs', link: pageLink('garden-table'),
          secondaryLinkLabel: 'Compare all three menus', secondaryLink: pageLink('menus')
        }, { variant: { layout: 'spread', tone: 'inverse' } }),
        // 4. At your venue: how far, and what each side brings, with the questions that are left.
        b.place('faq.list', {
          eyebrow: '',
          heading: 'We bring the kitchen to you',
          lead: 'Up to 60 miles from the Harbour Quarter, with a delivery fee beyond 25. We need power and water where you are, or we bring our own.',
          items: faqs(
            ['How do you handle allergies and dietary needs?', 'Tell us in the brief. We plan the menu around them and label each dish at the table. We cannot promise a kitchen free of any allergen, and we will say so.'],
            ['Do you provide staff, plates and glasses?', 'Yes. Service formats range from drop-off to plated service with staff, and we can bring crockery, glassware and linen for a fee.'],
            ['Can I taste the menu first?', [{ type: 'p', spans: [{ text: 'For larger events we offer a ' }, { text: 'tasting at the kitchen', link: pageLink('tastings') }, { text: ' after we agree a quote. Ask when you send the brief.' }] }]],
            ['What is the deposit and cancellation policy?', 'It is written in every quote before you agree to anything, so you can read it with the prices.']
          )
        }),
        // 5. The event brief.
        b.place('cta.banner', { eyebrow: '', heading: 'Send the event brief', lead: 'Date, guest numbers and where. We reply with questions and a first quote within two working days.', primaryLabel: 'Request a quote', primaryLink: pageLink('quote'), secondaryLabel: '' }, { variant: { layout: 'ruled' } })
      ]),
      kitPage({ key: 'menus', title: 'Menus', route: '/menus/', description: 'Sample menus and service formats from {siteName}.' }, (b) => [
        intro(b, {
          lead: 'Compare the dishes below or choose a menu for guest numbers, timings and a guide to service.',
          links: SAMPLES.map(({ title, key }) => ({ linkLabel: title, link: pageLink(key) })),
          image: sampleImage('garden-platters', 'Hands passing a platter of roasted vegetables across a garden table with bread, salad and a plum tart')
        }, { layout: 'split' }),
        // The three samples side by side on one sheet, so an event is matched to a menu at a glance.
        b.place('pricing.menu', {
          eyebrow: '',
          heading: '',
          lead: '',
          showNav: true,
          showPrices: false,
          items: SAMPLES.flatMap(({ title, dishes }) => dishes.map((dish) => ({ ...dish, category: title }))),
          note: 'These are samples. Menus change with the season and with your guests, and we label every dish at the table.'
        }, { variant: { layout: 'suite', tone: 'muted' } }),
        // The formats as they look on the day, a picture to each; the price basis is said once, in the lead.
        b.place('features.grid', {
          eyebrow: '',
          heading: 'Dropped off, shared or plated',
          lead: 'Most menus can be served in any of these three ways, priced per guest in your quote, and you can mix them.',
          showIcons: false,
          items: [
            { image: sampleImage('lunch-boxes', 'Open paper boxes of grain salad, chicken and fruit'), title: 'Drop-off', description: 'We set out trays or boxes at an agreed time. We can collect the serving dishes the next day.', linkLabel: 'A working lunch', link: pageLink('working-lunch') },
            { image: sampleImage('buffet', 'A buffet of roasted vegetables, grains and flatbreads'), title: 'Buffet or family-style', description: 'We lay out a buffet or bring the platters to each table. The team stays to serve and clear.', linkLabel: 'A summer garden table', link: pageLink('garden-table') },
            { image: sampleImage('private-dinner', 'Roast lamb and charred greens plated on a dark table'), title: 'Plated service', description: 'A seated meal in courses, with serving staff. We can bring the crockery, glassware and linen.', linkLabel: 'See the event types', link: collectionLink('event-types') }
          ]
        }),
        b.place('cta.banner', { eyebrow: '', heading: 'Found a menu and a format?', lead: 'Tell us the date and the numbers, and which you liked.', primaryLabel: 'Request a quote', primaryLink: pageLink('quote'), secondaryLabel: 'Menu tastings', secondaryLink: pageLink('tastings') }, { variant: { layout: 'ruled' } })
      ]),
      ...samplePages,
      kitPage({ key: 'tastings', title: 'Menu tastings', route: '/tastings/', description: 'A chance to taste and adjust a larger event menu with the team at {siteName}.', inMenu: false }, (b) => [
        intro(b, {
          eyebrow: 'The Foundry kitchen',
          heading: 'A seat at the tasting table',
          lead: 'For larger events, join the cook who wrote your menu. Taste a few dishes together and decide what to change before the day.',
          links: [{ linkLabel: 'Ask in the event brief', link: pageLink('quote') }, { linkLabel: 'See the menus', link: pageLink('menus') }]
        }, { layout: 'centered', tone: 'brand' }),
        b.place('content.events', {
          eyebrow: 'By appointment', heading: 'Two ways to taste',
          lead: 'Once we’ve agreed a quote, we’ll suggest a date for up to four people. We confirm any tasting fee in writing before you decide.',
          items: [
            {
              name: 'A table for lunch', date: 'First Wednesday', time: '12:30 to 2 pm',
              detail: 'Try a starter, two dishes for the middle of the table and a pudding. We’ll set a place with the linen and plates you have in mind.',
              image: sampleImage('table-setting', 'Hands laying a plate and folded napkin on a long table in a garden'),
              status: 'For seated meals', actionLabel: 'The garden lunch', actionLink: pageLink('garden-table')
            },
            {
              name: 'An evening of small bites', date: 'Third Thursday', time: '5 to 6 pm',
              detail: 'Choose four canapés to taste and decide how often the trays should come round. Bring the order of speeches if you have it.',
              image: sampleImage('canapes', 'A slate tray of small tartlets and skewers being passed between guests'),
              status: 'For receptions', actionLabel: 'The standing reception', actionLink: pageLink('standing-reception')
            }
          ],
          note: 'Tell us about allergies before you visit. We’ll check the ingredients with the kitchen and explain what we can change.'
        }, { variant: { layout: 'tickets', tone: 'muted' } }),
        b.place('cta.banner', {
          eyebrow: '', heading: 'Already have a quote?', lead: 'Reply to the email with your preferred session and the number of people coming.',
          primaryLabel: 'Email the kitchen', primaryLink: { type: 'email', target: 'events@example.com' },
          secondaryLabel: 'Start a new brief', secondaryLink: pageLink('quote')
        }, { variant: { layout: 'ruled' } })
      ]),
      kitPage({ key: 'gallery', title: 'Gallery', route: '/gallery/', description: 'Examples of the food {siteName} serves, at celebrations and at work.' }, (b) => [
        // One lunch in three photographs, each longer than a phone: the cloth, the platter and the last tartlets all travel
        // from one pair of hands to another, and the reader follows them along.
        b.place('media.gallery', {
          eyebrow: '',
          heading: 'Pass it along',
          headingLevel: 'h1',
          lead: 'One garden lunch, from the linen to the last plate.',
          images: [
            { image: sampleImage('garden-linen', 'Two people let a white linen cloth fall along a bare wooden table in a walled garden'), caption: 'The table is laid', action: 'image', link: { type: 'none', target: '' } },
            { image: sampleImage('garden-platter', 'A platter of sliced roast lamb and green beans held between two guests over a used lunch table'), caption: 'Platters are passed along', action: 'image', link: { type: 'none', target: '' } },
            { image: sampleImage('garden-tartlets', 'A cut raspberry tart, a hand taking a tartlet from a plate, and a guest in a green dress holding another'), caption: 'Something sweet, standing up', action: 'image', link: { type: 'none', target: '' } }
          ]
        }, { variant: { layout: 'panorama' } }),
        b.place('cta.banner', { eyebrow: '', heading: 'What was on the platter?', lead: '', primaryLabel: 'See the summer garden menu', primaryLink: pageLink('garden-table'), secondaryLabel: '' }, { variant: { layout: 'ruled' } })
      ]),
      kitPage({ key: 'process', title: 'Process', route: '/process/', description: 'How {siteName} takes an event from the first message to the clear-down.' }, (b) => [
        // One plate seen from above, where the kitchen's steel meets the garden's cloth; the cloth runs on down the page, with the job told in four sentences.
        intro(b, {
          eyebrow: '',
          heading: 'One plate, two places',
          lead: 'We prepare in our Harbour Quarter kitchen and finish the food where you are. Whoever answers your first message writes the menu, and is there to see it served.',
          image: sampleImage('pass-and-linen', 'A plate of sliced roast lamb, green beans and purée seen from above, its top half on a steel kitchen counter and its lower half on white table linen')
        }, { tone: 'page', layout: 'table' }),
        b.place('content.schedule', {
          eyebrow: '',
          heading: '',
          lead: '',
          items: [
            { day: 'First', time: '', title: 'you write to us', details: 'with the date, the number of guests, where it is and what you have in mind. Say if anyone has allergies.', place: '' },
            { day: 'In two working days', time: '', title: 'we reply', details: 'with a menu, the service, the staff and the price, and a deposit policy you can read first.', place: '' },
            { day: 'Before the event', time: '', title: 'we talk', details: 'to confirm the numbers, dietary needs and timings, and offer a tasting for larger events.', place: '' },
            { day: 'On the day', time: '', title: 'we come early,', details: 'dress the table and walk it with you before anyone sits down. We serve on time, and leave the room as we found it.', place: '' }
          ],
          emptyText: '',
          actionLabel: 'Request a quote',
          actionLink: pageLink('quote')
        }, { variant: { layout: 'story' } }),
        b.place('faq.list', { eyebrow: '', heading: 'Questions about the process', lead: 'Anything else, ask in the brief or email us: the same person answers.', items: faqs(['What do you need from me first?', 'The date, a guest number, the place and the kind of event. The more we know, the closer the first quote.'], ['When do I pay?', 'A deposit confirms the date, and the rest is due before the event. The details are in your quote.'], ['Can I change the numbers?', 'Yes, up to a deadline that is written in your quote.']) })
      ]),
      kitPage({ key: 'quote', title: 'Request a quote', route: '/quote/', description: 'Tell {siteName} about your event.', inMenu: false }, (b) => [
        // An invitation card: the title between its rules, and the other way to ask under it, for anyone who would rather talk than fill in a form.
        intro(b, {
          lead: 'Start with the event, then how to reach you. This is an enquiry; nothing is booked until we have agreed it with you.',
          facts: [
            { label: 'Phone', text: PHONE.phone, link: PHONE.phoneLink },
            { label: 'Email', text: 'events@example.com', link: { type: 'email', target: 'events@example.com' } },
            { label: 'A reply', text: 'Within two working days', link: { type: 'none', target: '' } }
          ]
        }, { tone: 'brand', layout: 'centered' }),
        b.place('contact.form', {
          eyebrow: '',
          heading: 'The event brief',
          lead: 'We reply within two working days with questions and a first quote.',
          fields: [
            field('Kind of event', 'event-type', 'select', { required: true, options: choices(...EVENT_TYPES.map((e) => e.title), 'Something else'), placeholder: 'Choose an event', group: 'The event' }),
            field('Date', 'date', 'date', { required: true, minDate: 'today' }),
            field('Approximate number of guests', 'guests', 'number', { required: true, minNumber: '1' }),
            field('Where is it?', 'location', 'text', { required: true, placeholder: 'A venue name or a town' }),
            field('How would you like it served?', 'service', 'select', { options: choices('Drop-off', 'Buffet or family-style', 'Passed canapés and stations', 'Plated service', 'Not sure yet'), placeholder: 'Choose a service' }),
            field('A menu you liked', 'menu', 'select', { options: choices(...SAMPLES.map(({ title }) => title), 'Something else'), placeholder: 'Choose a menu' }),
            field('Would you like a tasting?', 'tasting', 'select', { options: choices('Lunch tasting', 'Canapé tasting', 'No tasting needed'), placeholder: 'Choose a session', hint: 'For larger events. We confirm dates and fees in the quote.' }),
            field('Your name', 'name', 'text', { required: true, group: 'About you' }),
            field('Email', 'email', 'email', { required: true }),
            field('Phone', 'phone', 'tel'),
            field('What you have in mind, and any dietary needs or allergies', 'message', 'textarea', { group: 'Anything else' })
          ],
          endpoint: '',
          accessKey: '',
          formName: 'event-quote',
          privacyNotice: privacyNotice('We use this brief to check dates and prepare your quote.'),
          successMessage: 'We’ve received your brief. We’ll be in touch within two working days.',
          submitLabel: 'Send the brief'
        }, { variant: { layout: 'brief' } })
      ]),
      ...visitorPages({
        search: 'Look up a menu, a way to serve it or the next step in planning your event.',
        links: [['Event types', collectionLink('event-types')], ['Sample menus', pageLink('menus')], ['Tastings', pageLink('tastings')], ['How it works', pageLink('process')], ['Request a quote', pageLink('quote')]],
        purpose: 'We use your event date, location, guest count and menu ideas to check the kitchen diary, prepare a quote and plan the service with you.',
        email: 'events@example.com'
      })
    ],
    collections: [
      {
        key: 'event-types',
        settings: {
          name: 'Event types',
          singularName: 'Event type',
          route: '/events/',
          kind: 'structured',
          hasBody: true,
          pages: { detail: true, archive: true },
          fields: FIELDS,
          archivePreset: { layout: 'image-left' }
        },
        entryLayout: 'event-type',
        archiveLayout: 'event-types',
        inMenu: true,
        entries: EVENT_TYPES.map((e) => ({
          entryId: eventId(e.slug),
          title: e.title,
          slug: e.slug,
          publishedAt: e.publishedAt,
          draft: false,
          excerpt: e.summary,
          featuredImage: sampleRef(e.featuredImage),
          values: { guests: e.guests, service: e.service, notice: e.notice, piece: e.piece, shelf: sampleRef(e.shelf) },
          body: e.body
        }))
      }
    ]
  },
  {
    header: (b) => [b.place('shell.header', { siteName: '{siteName}', ...visitorTools(PHONE), ctaLabel: 'Request a quote', ctaLink: pageLink('quote'), ctaStyle: 'secondary' })],
    footer: (b) => [
      b.place('shell.footer', {
        siteName: '{siteName}',
        tagline: 'Catering for weddings, offices and celebrations.',
        contactHeading: 'Get in touch',
        contact: [
          { label: 'events@example.com', link: { type: 'email', target: 'events@example.com' } },
          { label: PHONE.phone, link: PHONE.phoneLink },
          { label: 'The Foundry kitchen, Harbour Quarter', link: { type: 'none', target: '' } }
        ],
        legal: [{ label: 'Menu tastings', link: pageLink('tastings') }, ...footerLinks()],
        copyright: '© {year} {siteName}.'
      }, { variant: { tone: 'light', layout: 'letter' } })
    ]
  }
);
