/**
 * Rolling Ember opens on the truck and its usual week, then the flatbreads and the invitation to hire it.
 * The ten staples travel with the truck. The specials board changes by stop, with an entry for each extra.
 * The owner publishes the schedule and specials. Neither claims to be a live tracker or an ordering system.
 */
import type { SiteKit } from '@catalogue/content';
import { collectionLink, kitPage, pageLink, sampleImage, sampleRef, siteKit } from '@catalogue/content-dsl';
import { SPECIAL_FIELDS } from '../collections/special';
import { connectItems } from './connections';
import { choices, dark, faqs, field, footerLinks, intro, muted, privacyNotice, visitorPages, visitorTools } from './shared';

const PHONE = { phone: '+1 555 0188', phoneLink: { type: 'tel', target: '+15550188' } };

/** Saturday's last orders, earlier than the usual 15 minutes before closing: said with its stop alone, so it changes there. */
const SATURDAY_LAST_ORDERS = '2:30 pm';

/**
 * The five stops of a usual week: days, not dates, so the schedule never shows a day that has passed. Each is an entry
 * of the Stops collection, and the week on Home and on Find us are both that collection, so a stop that moves or is
 * cancelled is changed once.
 */
export const TRUCK_STOPS = [
  { day: 'Tuesday', time: '11:30 am to 2 pm', title: 'Dockside lunch', details: 'Lunch for the offices around the harbour.', place: 'Harbour Street, east gate' },
  { day: 'Wednesday', time: '11:30 am to 2 pm', title: 'Market lunch', details: 'Beside the market stalls.', place: 'Hall Square' },
  { day: 'Thursday', time: '5 pm to 9 pm', title: 'Pier Market, evening', details: 'Beside the fountain, under the lights.', place: 'Quay Street car park' },
  { day: 'Friday', time: '5 pm to 9:30 pm', title: 'Brewery yard', details: 'Behind the taproom, with tables outside.', place: 'Mill Lane' },
  { day: 'Saturday', time: '11 am to 3 pm', title: 'Saturday market', details: `Beside the flower stalls. Last orders at ${SATURDAY_LAST_ORDERS}.`, place: 'Old Market, north end' },
  // The days off, written out, so nobody wonders whether Sunday's stop is missing.
  { day: 'Sun and Mon', time: '', title: 'Closed', details: '', place: '' }
];
/** The week on Home: the same stops, with only the detail that changes a plan (Saturday's earlier last orders). */
const HOME_STOPS = TRUCK_STOPS.map((stop) => ({ ...stop, details: stop.day === 'Saturday' ? `Last orders at ${SATURDAY_LAST_ORDERS}.` : '' }));

/** Every stop, in the order its owner keeps the collection in. The rows each section was given wait for a disconnected list. */
const WEEK = { collectionId: 'stops', sort: [{ field: 'entryOrder' }] };
const STOP_FIELDS = { day: 'field.day', time: 'field.time', title: 'title', place: 'field.place' };

const MENU = [
  { category: 'Wraps', name: 'Charred chicken flatbread', price: '$12', description: 'Pickled onion, herbs and garlic yoghurt.', tags: '' },
  { category: 'Wraps', name: 'Halloumi and roast pepper flatbread', price: '$11', description: 'Harissa and mint.', tags: 'Vegetarian' },
  { category: 'Wraps', name: 'Slow pork flatbread', price: '$13', description: 'Slaw, hot sauce and pickles.', tags: 'Spicy' },
  { category: 'Wraps', name: 'Falafel flatbread', price: '$10', description: 'Tahini, pickles and salad.', tags: 'Vegan' },
  { category: 'Sides', name: 'Crisp potatoes with rosemary', price: '$5', description: '', tags: 'Vegan' },
  { category: 'Sides', name: 'Charred corn with lime', price: '$5', description: '', tags: 'Vegetarian' },
  { category: 'Sides', name: 'Slaw', price: '$4', description: '', tags: 'Vegan' },
  { category: 'Drinks and sweets', name: 'Lemonade', price: '$3.50', description: 'Made in the truck.', tags: '' },
  { category: 'Drinks and sweets', name: 'Sparkling water', price: '$2.50', description: '', tags: '' },
  { category: 'Drinks and sweets', name: 'Cardamom shortbread', price: '$3', description: 'Baked on Thursdays.', tags: 'Seasonal' }
];
/** The flatbreads alone, for Home. */
export const TRUCK_FLATBREADS = MENU.filter((item) => item.category === 'Wraps');
const MENU_NOTE = 'Tell us about any allergies before you order. We use shared surfaces in the truck.';

export const FOODTRUCK_KIT: SiteKit = siteKit(
  {
    id: 'rolling-ember',
    name: 'Rolling Ember',
    description: 'A street-food truck with five weekly stops, a menu board and a collection of specials by stop. Guests can check route changes, contact the crew or ask to hire the truck for an event.',
    siteTypes: ['hospitality', 'business'],
    tags: ['food truck', 'street food', 'food van', 'mobile catering', 'market', 'weekly schedule', 'event hire', 'menu', 'specials'],
    sampleSiteName: 'Rolling Ember',
    siteDescription: '{siteName} is a food truck. See where we stop each week, the menu and how to book us for an event.',
    variation: 'street-corner',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: '{siteName}: the truck’s usual weekly stops, what is on the menu and how to book it.' }, (b) => [
        // 1. The week first: the page's one headline is where to find the truck, every usual stop in one screen. It
        //    is the spec's "next stop" and "upcoming schedule" in one place, so the week is never typed twice on Home.
        connectItems(b, b.place('content.schedule', {
          eyebrow: '',
          heading: 'Find the truck',
          headingLevel: 'h1',
          lead: 'Our usual week. If a stop moves or is cancelled, we change it here first.',
          image: sampleImage('hatch-flatbread', 'A charred flatbread filled with chicken, herbs and pickled onion held out from the truck’s hatch'),
          vehicle: sampleImage('truck-side', 'The truck from the side: dark red, its hatch open under a cream awning'),
          linkLabel: 'See the menu',
          link: pageLink('menu'),
          items: HOME_STOPS,
          emptyText: 'Schedule to be announced. The next stops are not set yet.',
          emptyActionLabel: 'Ask us where we will be',
          emptyActionLink: pageLink('contact'),
          actionLabel: 'Weather and changes',
          actionLink: { ...pageLink('find-us'), anchor: 'this-week' }
        }, { variant: { layout: 'painted' } }), WEEK, { ...STOP_FIELDS, details: 'field.homeNote' }),
        // 2. The flatbreads, and the way to the whole menu.
        b.place('pricing.menu', {
          eyebrow: 'The menu', heading: 'Flatbreads, hot off the flat-top', lead: 'These four go to every stop. We grill each one to order.',
          showNav: false, items: TRUCK_FLATBREADS, note: '',
          linkLabel: 'Sides, drinks and the rest', link: pageLink('menu'),
          secondaryLinkLabel: 'Specials by stop', secondaryLink: collectionLink('specials')
        }, { ...dark, anchor: 'menu' }),
        // 3. The end of the week's list: an empty space, and whose it could be. What the truck needs of a venue is the offer.
        b.place('content.media', {
          eyebrow: '',
          heading: 'Can we park at yours?',
          note: 'All it takes is about seven metres of level ground, and a clear way in and out.',
          body: ['From about ten guests. We bring our own generator, light the grill and cook to order from the hatch. Tell us the day and the place, and we reply with a price.'],
          points: [],
          image: sampleImage('truck-street', 'A rust-red food truck with a cream awning beside two picnic tables at dusk'),
          actionLabel: 'Hire the truck',
          actionLink: pageLink('event-catering'),
          linkLabel: '',
          link: { type: 'none', target: '' }
        }, { variant: { layout: 'parking', tone: 'inverse' } }),
        // 4. And for someone on their way to a stop: what stops them coming, answered.
        b.place('content.text', {
          eyebrow: '',
          heading: 'Coming to a stop?',
          body: [
            'Pay by card or cash at the hatch; there is no ordering ahead, and the queue moves quickly. Last orders are 15 minutes before closing, unless the stop says otherwise.',
            { type: 'p', spans: [{ text: 'The halloumi and falafel flatbreads and all the sides are meat-free. Ask about allergies at the hatch, or ' }, { text: 'send us a message', link: pageLink('contact') }, { text: ' and we answer when we are parked.' }] }
          ]
        }, muted)
      ]),
      kitPage({ key: 'menu', title: 'Menu', route: '/menu/', description: 'The menu from the {siteName} truck, with prices.' }, (b) => [
        intro(b, {
          lead: 'Ten regulars at every stop, plus a few extras on the specials board.',
          facts: [
            { label: 'This week', text: 'Where to find the truck', link: pageLink('find-us') },
            { label: 'Specials', text: 'By day and stop', link: collectionLink('specials') },
            { label: 'Paying', text: 'Card or cash at the hatch', link: { type: 'none', target: '' } }
          ]
        }, { layout: 'poster' }),
        b.place('pricing.menu', { eyebrow: '', heading: '', lead: '', showNav: false, items: MENU, note: MENU_NOTE }, { variant: { layout: 'board' } }),
        // A text link: the header's action already goes to the week, so the page keeps one filled action.
        b.place('cta.banner', { eyebrow: '', heading: 'What’s on at your stop?', lead: 'Look for the lunch tray, the supper for two and the market breakfast.', primaryLabel: '', secondaryLabel: 'See the specials', secondaryLink: collectionLink('specials') }, { variant: { layout: 'band' } })
      ]),
      // The header's action leads here on every page, so the page stays out of the menus (as Gather's quote page does).
      kitPage({ key: 'find-us', title: 'Find us', route: '/find-us/', description: 'Where the {siteName} truck stops each week.', inMenu: false }, (b) => [
        // The truck to look for, standing on the week it drives, each stop led by its street. A stop that moves or is
        // cancelled is changed in its own entry, and Home's week with it. Home's "Weather and changes" lands here, with
        // the weather and cancellation facts under it.
        connectItems(b, b.place('content.schedule', {
          eyebrow: '', heading: '{pageTitle}', headingLevel: 'h1', lead: 'Where we stop in a usual week. If one moves or is cancelled, it changes here first.',
          items: TRUCK_STOPS, image: sampleImage('truck-side', 'The truck from the side, dark red with the hatch open under a cream awning'),
          linkLabel: 'Specials by stop', link: collectionLink('specials'),
          emptyActionLabel: 'Ask about the next stop', emptyActionLink: pageLink('contact')
        }, { variant: { layout: 'stops', tone: 'brand' }, anchor: 'this-week' }), WEEK, { ...STOP_FIELDS, details: 'field.details' }),
        // Weather, cancellations and last orders, under the week.
        b.place('layout.section', {}, { variant: { tone: 'muted' }, anchor: 'before-you-set-out', slots: { content: [b.place('block.facts', {
          headingLevel: 'h2',
          heading: 'Before you set out',
          items: [
            { label: 'Weather', value: 'We serve in light rain. In strong wind or storms we may cancel a stop, and say so here before we leave the kitchen.' },
            { label: 'Cancellations', value: 'If we cannot make a stop, we post it on this page as early as we can.' },
            { label: 'Last orders', value: '15 minutes before closing, unless a stop says otherwise.' },
            { label: 'Winter and holidays', value: 'When the truck takes a break, the week above says so and when we are back. Email or call us if you are not sure.' }
          ]
        })] } }),
        b.place('faq.list', {
          eyebrow: '',
          heading: 'Questions',
          lead: 'If yours is not here, ask at the hatch or message us.',
          items: faqs(
            ['Is the schedule always right?', 'It is the plan. We update it when it changes, but check it before you set out, especially in bad weather.'],
            ['Do you take cards?', 'Yes, by card or cash at the hatch.'],
            ['Can I order ahead?', 'Not at the moment. Come to the hatch; the queue moves quickly.'],
            ['Do you have vegetarian and vegan food?', 'Yes. The halloumi and falafel flatbreads, and all the sides, are meat-free. Ask about allergies at the hatch.'],
            ['Can you come to my event?', [{ type: 'p', spans: [{ text: 'Yes. Tell us about it on the ' }, { text: 'event catering page', link: pageLink('event-catering') }, { text: '.' }] }]]
          )
        })
      ]),
      kitPage({ key: 'event-catering', title: 'Event catering', route: '/event-catering/', description: 'Hire the {siteName} truck for a party, a wedding or a works lunch.' }, (b) => [
        // Who has booked it, as the driver sees them on arriving.
        intro(b, {
          heading: 'The truck, at your place',
          lead: 'Birthdays and gatherings, a wedding after the speeches, a works lunch or a launch. We park, light the grill and serve your guests from the hatch.',
          image: sampleImage('wing-mirror', 'Guests at long tables outside a village hall, seen past the red side of the truck in its wing mirror')
        }, { layout: 'mirror' }),
        // What the truck needs of a venue, the one thing that decides it said largest, and a way to ask without the form.
        b.place('content.text', {
          eyebrow: '',
          heading: 'About seven metres of level ground',
          body: [
            'That, and a clear way in and out, is all we need from the venue. We run on our own generator; tell us if there are noise limits. We come out for about ten guests or more, and for larger numbers we bring a second server.',
            { type: 'p', spans: [{ text: 'We quote a price after your enquiry. Rather talk it through? Ring ' }, { text: '+1\u00a0555\u00a00188', link: { type: 'tel', target: '+15550188' } }, { text: ' or write to ' }, { text: 'hello@example.com', link: { type: 'email', target: 'hello@example.com' } }, { text: '.' }] }
          ]
        }, { variant: { layout: 'statement', tone: 'service' } }),
        b.place('contact.form', {
          eyebrow: '',
          heading: 'Ask about an event',
          lead: 'This is an enquiry: nothing is charged here, and nothing is booked until we have confirmed it with you.',
          fields: [
            field('Kind of event', 'event-type', 'choice', { required: true, options: choices('Private party', 'Wedding or reception', 'Works lunch or launch', 'Something else'), group: 'The event' }),
            field('Date', 'date', 'date', { required: true, minDate: 'today' }),
            field('Where is it?', 'location', 'text', { required: true, placeholder: 'A venue name or a town' }),
            field('Number of guests', 'guests', 'number', { required: true, minNumber: '10' }),
            field('Your name', 'name', 'text', { required: true, group: 'About you' }),
            field('Email', 'email', 'email', { required: true }),
            field('Phone', 'phone', 'tel'),
            field('Anything else, including dietary needs', 'message', 'textarea')
          ],
          endpoint: '',
          accessKey: '',
          formName: 'truck-hire',
          privacyNotice: privacyNotice('We use these details to check the route and quote for your event.'),
          successMessage: 'Your enquiry has reached the truck. We’ll get back to you about the date.',
          submitLabel: 'Send enquiry'
        }, { variant: { tone: 'muted', layout: 'poster' } })
      ]),
      kitPage({ key: 'about', title: 'About', route: '/about/', description: 'The truck and the people behind {siteName}.' }, (b) => [
        intro(b, {
          heading: 'Hot flat-top. Short menu.',
          lead: 'The flatbreads are made every morning, the sauces in the truck kitchen and the vegetables charred to order.',
          image: sampleImage('truck-cook', 'A cook turning charred flatbreads with tongs on a smoking flat-top inside the truck')
        }, { layout: 'hatch' }),
        b.place('content.text', {
          eyebrow: '',
          heading: 'We go where people eat',
          body: [
            { type: 'p', spans: [{ text: 'We built the menu around one idea: a hot flat-top and a few good ingredients. Everything is cooked to order, from a kitchen you can see into.' }] },
            { type: 'p', spans: [{ text: 'We park where there are people who want lunch. ' }, { text: 'See the week’s stops', link: pageLink('find-us') }, { text: '.' }] }
          ]
        })
      ]),
      kitPage({ key: 'contact', title: 'Contact', route: '/contact/', description: 'Contact {siteName}.' }, (b) => [
        // The truck as it is seen leaving a stop: how to reach it painted across its back, the week and the hire on its two doors.
        intro(b, {
          heading: 'We reply when we’re parked',
          lead: 'The truck moves, so there is no address to visit. Ring or write, and we answer at the next stop.',
          facts: [
            { label: 'Phone', text: PHONE.phone, link: PHONE.phoneLink },
            { label: 'Email', text: 'hello@example.com', link: { type: 'email', target: 'hello@example.com' } }
          ],
          links: [
            { linkLabel: 'This week’s stops', link: pageLink('find-us') },
            { linkLabel: 'Hire the truck', link: pageLink('event-catering') }
          ]
        }, { layout: 'rear' }),
        b.place('contact.form', {
          eyebrow: '',
          heading: 'Leave us a message',
          lead: '',
          fields: [field('Your name', 'name', 'text', { required: true }), field('Email', 'email', 'email', { required: true }), field('Message', 'message', 'textarea', { required: true })],
          endpoint: '',
          accessKey: '',
          formName: 'truck-contact',
          privacyNotice: privacyNotice('We use your contact details to reply to this message.'),
          successMessage: 'We’ve got your message. We’ll reply when we’re parked.',
          submitLabel: 'Send message'
        }, { variant: { tone: 'muted', layout: 'poster' } })
      ]),
      ...visitorPages({
        search: 'Look for a stop on our route, a flatbread on the board or details of hiring the truck.',
        links: [['This week’s stops', pageLink('find-us')], ['Menu and prices', pageLink('menu')], ['Specials', collectionLink('specials')], ['Hire the truck', pageLink('event-catering')], ['Contact', pageLink('contact')]],
        purpose: 'We use the details in your message to answer your question. For truck hire, we use the event date, location and guest count to check the route and work out a price.',
        email: 'hello@example.com'
      })
    ],
    collections: [
      {
        key: 'stops',
        settings: {
          name: 'Stops',
          singularName: 'Stop',
          kind: 'structured',
          hasBody: false,
          pages: { detail: false, archive: false },
          description: 'The week on Home and on Find us: one entry for each stop, in the order they show.',
          fields: {
            day: { type: 'string', label: 'Day', description: 'Stops on the same day, one after another, share its heading.', default: 'Monday', required: true },
            time: { type: 'string', label: 'Time', description: 'As visitors should read it, such as 5 pm to 9 pm. Leave it empty for a day off.', default: '' },
            place: { type: 'string', label: 'Street or place', default: '' },
            details: { type: 'string', label: 'Details on Find us', default: '' },
            homeNote: { type: 'string', label: 'Note on Home', description: 'Only what changes a plan, such as earlier last orders. Usually empty.', default: '' }
          }
        },
        inMenu: false,
        entries: TRUCK_STOPS.map(({ title, day, time, place, details }, n) => ({
          title,
          publishedAt: `2026-08-${15 - n}`,
          draft: false,
          values: { day, time, place, details, homeNote: HOME_STOPS[n].details }
        }))
      },
      {
        key: 'specials',
        settings: {
          name: 'Specials',
          singularName: 'Special',
          route: '/specials/',
          kind: 'structured',
          hasBody: true,
          pages: { detail: true, archive: true },
          fields: SPECIAL_FIELDS
        },
        entryLayout: 'special',
        archiveLayout: 'specials',
        entries: [
          {
            title: 'Dockside lunch tray',
            slug: 'lunch-tray',
            publishedAt: '2026-08-18',
            draft: false,
            featuredImage: sampleRef('street-dish'),
            excerpt: 'A charred chicken flatbread with crisp rosemary potatoes, pickle and a wedge of lime.',
            values: { service: 'Tuesday · Harbour Street', price: '$15', unit: 'Per tray' },
            body: [
              'Look for the hatch by the east gate from 11:30 am. The potatoes take a second turn on the flat-top while we wrap the chicken in warm bread.',
              'Ask for the tray with halloumi instead of chicken for the same price. For the full list of sides and drinks, see [the menu](/menu/).'
            ].join('\n\n')
          },
          {
            title: 'Brewery supper for two',
            slug: 'brewery-supper',
            publishedAt: '2026-08-17',
            draft: false,
            featuredImage: sampleRef('truck-market'),
            excerpt: 'Pick two flatbreads from the board and split a tray of charred corn, slaw and pickles.',
            values: { service: 'Friday · Mill Lane', price: '$29', unit: 'For two' },
            body: [
              'We pull into the yard behind the taproom at five. Choose any two wraps. We serve the sides in the middle with a stack of napkins.',
              'The yard has tables outside. In rough weather, check [the week’s stops](/find-us/) before you head out.'
            ].join('\n\n')
          },
          {
            title: 'Late market breakfast',
            slug: 'market-breakfast',
            publishedAt: '2026-08-16',
            draft: false,
            featuredImage: sampleRef('truck-grill'),
            excerpt: 'A warm flatbread folded round charred peppers, potatoes, a fried egg and green sauce.',
            values: { service: 'Saturday · Old Market', price: '$10', unit: 'Per wrap' },
            body: [
              'Breakfast runs from 11 am to noon, beside the flower stalls at the north end. We cook the eggs as you order and keep the chilli oil on the side.',
              'The [regular menu](/menu/) runs alongside breakfast and carries on through lunch. [The week’s stops](/find-us/) has last orders.'
            ].join('\n\n')
          }
        ]
      }
    ]
  },
  {
    header: (b) => [b.place('shell.header', { siteName: '{siteName}', ...visitorTools(PHONE), ctaLabel: 'Find us', ctaLink: pageLink('find-us'), ctaStyle: 'secondary' })],
    footer: (b) => [
      b.place('shell.footer', {
        siteName: '{siteName}',
        tagline: 'Flatbreads off the grill, Tuesday to Saturday.',
        contactHeading: 'Get in touch',
        contact: [
          { label: 'hello@example.com', link: { type: 'email', target: 'hello@example.com' } },
          { label: PHONE.phone, link: PHONE.phoneLink }
        ],
        legal: [{ label: 'Specials', link: collectionLink('specials') }, ...footerLinks()],
        copyright: '© {year} {siteName}.'
      }, { variant: { tone: 'brand', layout: 'poster' } })
    ]
  }
);
