/**
 * Morning Crumb, a neighbourhood café and bakery. The menu is a cabinet of price cards. A separate
 * window display leads into the prices for whole cakes and pastry boxes. The order page takes enquiries
 * for collection or local delivery. Seasonal notes are a small journal on the pavement board.
 */
import type { SiteKit } from '@catalogue/content';
import { collectionLink, kitPage, pageLink, sampleImage, sampleRef, siteKit } from '@catalogue/content-dsl';
import { choices, dark, faqs, field, footerLinks, hours, intro, muted, privacyNotice, visitorPages, visitorTools } from './shared';

const NOTES = '@collection:notes';
const PHONE = { phone: '+1 555 0177', phoneLink: { type: 'tel', target: '+15550177' } };

export const CAFE_WEEK = hours(['Monday', 'Closed'], ['Tuesday to Friday', '7 am to 3 pm'], ['Saturday', '8 am to 3 pm'], ['Sunday', '8 am to 2 pm']);
const HOURS_NOTE = 'The cabinet fills as we open. Order a loaf ahead to be sure of one.';

export const CAFE_MENU = [
  { category: 'Bakes', name: 'Butter croissant', price: '$4', description: 'Folded over two days. Baked from 6 am.', tags: '' },
  { category: 'Bakes', name: 'Cardamom bun', price: '$4.50', description: 'Glazed and warm at weekends.', tags: 'Seasonal' },
  { category: 'Bakes', name: 'Almond croissant', price: '$5', description: 'Filled with almond cream and baked twice.', tags: '' },
  { category: 'Bakes', name: 'Fruit tart', price: '$6', description: 'Seasonal fruit on almond cream, in a crisp case.', tags: '' },
  { category: 'Bakes', name: 'Sourdough loaf', price: '$9', description: 'Our long-fermented house loaf. Order two days ahead for a whole one.', tags: '' },
  { category: 'Coffee and tea', name: 'Flat white', price: '$4.50', description: 'Two shots of our house espresso with steamed milk.', tags: '' },
  { category: 'Coffee and tea', name: 'Filter coffee', price: '$3.50', description: 'Brewed in small batches. Ask what’s in the pot.', tags: '' },
  { category: 'Coffee and tea', name: 'Cardamom latte', price: '$5.50', description: 'Espresso, steamed milk and a pinch of ground cardamom.', tags: 'Seasonal' },
  { category: 'Coffee and tea', name: 'Loose-leaf tea', price: '$4', description: 'A pot for one, with a refill of hot water.', tags: '' },
  { category: 'Savoury', name: 'Cheese and chive scone', price: '$4.50', description: 'Best eaten warm.', tags: 'Vegetarian' },
  { category: 'Savoury', name: 'Toast with ricotta and honey', price: '$8', description: 'On thick sourdough, with whipped ricotta and local honey.', tags: 'Vegetarian' },
  { category: 'Savoury', name: 'Ham and gruyère toastie', price: '$10', description: 'On sourdough, with a small pickle.', tags: '' },
  { category: 'Cold', name: 'Fresh orange juice', price: '$5', description: 'Squeezed to order.', tags: '' },
  { category: 'Cold', name: 'Iced coffee', price: '$4.50', description: 'Poured over ice, with milk on the side if you like.', tags: '' },
  { category: 'Cold', name: 'Sparkling water', price: '$3', description: '', tags: '' }
];

/** What the counter is known for, a picture to each. */
export const COUNTER = [
  { image: sampleImage('sourdough', 'A sourdough loaf cut open to show its crumb'), title: 'Long-ferment sourdough', description: 'A slow, open-crumbed loaf with a dark crust.', linkLabel: '', link: { type: 'none', target: '' } },
  { image: sampleImage('coffee-croissant', 'A cup of coffee beside a croissant on a marble table'), title: 'Coffee to go with it', description: 'Beans from a small roaster nearby, as a flat white or a filter.', linkLabel: '', link: { type: 'none', target: '' } },
  { image: sampleImage('croissant-tray', 'Butter croissants on a dark baking tray, one broken open'), title: 'Butter croissants', description: 'Folded over two days, baked from 6 am.', linkLabel: '', link: { type: 'none', target: '' } },
  { image: sampleImage('pastry-case', 'Fruit tarts and almond croissants in the pastry case'), title: 'Tarts and almond croissants', description: 'Seasonal fruit, almond cream and a crisp case.', linkLabel: '', link: { type: 'none', target: '' } }
];

/** The short menu: a few things from the menu, as the menu has them. */
export const CAFE_SHORT_MENU = ['Flat white', 'Cardamom latte', 'Butter croissant', 'Sourdough loaf', 'Toast with ricotta and honey', 'Ham and gruyère toastie'].map((name) => {
  const item = CAFE_MENU.find((entry) => entry.name === name);
  if (!item) throw new Error(`No item called ${name} on the menu.`);
  return item;
});

export const CAFE_KIT: SiteKit = siteKit(
  {
    id: 'morning-crumb',
    name: 'Morning Crumb',
    description: 'A bakery and café with a cabinet of price cards, a guide to cakes and pastry boxes and an advance-order form. A bread bag carries the hours and address. A pavement board announces seasonal bakes.',
    siteTypes: ['hospitality', 'shop', 'business'],
    tags: ['cafe', 'bakery', 'coffee shop', 'breakfast', 'pastry', 'sourdough', 'cake orders', 'seasonal notes'],
    sampleSiteName: 'Morning Crumb',
    siteDescription: '{siteName} is a neighbourhood bakery and café. See what is baked, find us and order ahead.',
    variation: 'neighbourhood-bakery',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: '{siteName}: bread, buns and coffee from a neighbourhood bakery.' }, (b) => [
        // 1. The name and what is baked, centred over the counter.
        b.place('hero.screenshot', {
          eyebrow: '',
          heading: 'Sourdough, warm buns and coffee',
          lead: '',
          primaryLabel: 'See the menu',
          primaryLink: pageLink('menu'),
          secondaryLabel: 'Order ahead',
          secondaryLink: pageLink('orders'),
          note: '',
          facts: [
            { label: 'Open', text: 'Tue to Fri 7 am, weekends 8 am', link: { ...pageLink('home'), anchor: 'hours' } },
            { label: 'Find us', text: '9 Cooper Street', link: pageLink('visit') },
            { label: 'Call', text: PHONE.phone, link: PHONE.phoneLink }
          ],
          image: sampleImage('crumb-counter', 'A laminated bun torn open between slices of sourdough and glazed buns in low morning light'),
          frameTitle: '',
          caption: ''
        }, { variant: { frame: 'plain' } }),
        // 2. The menu in brief.
        b.place('pricing.menu', {
          eyebrow: 'The short menu',
          heading: 'Coffee, bakes and a little lunch',
          lead: 'Ask what’s still warm. The last tray of croissants comes out at ten.',
          linkLabel: 'See the whole menu',
          link: pageLink('menu'),
          secondaryLinkLabel: 'Cakes and pastry boxes',
          secondaryLink: pageLink('cakes'),
          items: CAFE_SHORT_MENU,
          note: 'Please tell us about any allergy before you order. Seasonal items change through the year.'
        }, { variant: { layout: 'excerpt', tone: 'muted' } }),
        // 3. A loaf kept for you, on the bag it is kept in: the notice, the order and the phone; the address on its fold, the
        //    week and what the place is like under it.
        b.place('visit.strip', {
          eyebrow: '',
          heading: 'We can put a loaf by',
          image: sampleImage('sourdough', 'A sourdough loaf cut open to show its crumb, on a floured cloth'),
          contactHeading: '',
          contactText: 'Two days’ notice for loaves and boxes, a week for a celebration cake. We reply to confirm.',
          ...PHONE,
          primaryLabel: 'Order ahead',
          primaryLink: pageLink('orders'),
          // The bag prints the address on its fold, with no heading over it.
          addressHeading: '',
          address: '9 Cooper Street\nOld Market',
          addressNote: 'Beside the flower stall. Eight seats inside, a bench outside and no step at the door; first come, first served.',
          addressLabel: 'Directions, dogs and oat milk',
          addressLink: pageLink('visit'),
          hoursHeading: '',
          hours: CAFE_WEEK,
          hoursNote: HOURS_NOTE
        }, { variant: { layout: 'bag' }, anchor: 'hours' }),
        // 4. Seasonal notes, from the collection, as news: two headlines and their days.
        b.place('blog.posts', { collection: NOTES, eyebrow: '', heading: 'This season at the counter', lead: '', count: 2, columns: '2', showAuthor: false, showCategories: false, showReadMore: false }, { variant: { layout: 'text', tone: 'muted' } })
      ]),
      kitPage({ key: 'menu', title: 'Menu', route: '/menu/', description: 'The menu at {siteName}: coffee, bakes, savoury and cold drinks, with prices.' }, (b) => [
        // No introduction: the cabinet itself, its title over the first shelf. A card with a badge is in butter yellow.
        b.place('pricing.menu', { eyebrow: '', heading: '{pageTitle}', headingLevel: 'h1', lead: 'Baked from six. Coffee from opening.', items: CAFE_MENU, note: 'Please tell us about any allergy before you order. Seasonal items change through the year; order ahead if you need a loaf on a set day.' }, { variant: { tone: 'inverse', layout: 'cabinet' } }),
        b.place('cta.banner', { eyebrow: '', heading: 'Order a loaf or a cake', lead: 'Two days’ notice for loaves and boxes, a week for a celebration cake.', primaryLabel: 'Order ahead', primaryLink: pageLink('orders'), secondaryLabel: 'Cake and box prices', secondaryLink: pageLink('cakes') }, { variant: { tone: 'muted', layout: 'band' } })
      ]),
      kitPage({ key: 'cakes', title: 'Cakes and boxes', route: '/cakes/', description: 'Portions, prices and how far ahead to ask for a cake or pastry box at {siteName}.' }, (b) => [
        b.place('pricing.special', {
          eyebrow: 'Cakes and boxes',
          service: 'Two days’ notice',
          heading: 'The breakfast box',
          headingLevel: 'h1',
          lead: 'Three butter croissants and three almond croissants, packed together while the tops are still crisp.',
          image: sampleImage('croissant-tray', 'Golden, flaky croissants on a dark baking tray'),
          price: '$26', unit: 'Box of six',
          actionLabel: 'Ask for a box', actionLink: pageLink('orders')
        }, { variant: { layout: 'window', tone: 'brand' } }),
        b.place('layout.counter', {
          firstLabel: 'Two days’ notice',
          secondLabel: 'One week’s notice',
          thirdLabel: 'One week’s notice'
        }, {
          variant: { layout: 'rail', tone: 'muted' },
          slots: {
            first: [b.place('block.facts', {
              heading: 'Pastry boxes', headingLevel: 'h2',
              items: [
                { label: 'Six butter croissants', value: '$22' },
                { label: 'Six mixed croissants', value: '$26' },
                { label: 'Twelve mixed croissants', value: '$50' }
              ]
            }, { variant: { layout: 'prices' } })],
            second: [b.place('block.facts', {
              heading: 'Carrot cake', headingLevel: 'h2',
              items: [
                { label: 'Serves 6', value: '$32' },
                { label: 'Serves 10', value: '$48' },
                { label: 'Serves 16', value: '$68' }
              ]
            }, { variant: { layout: 'prices' } })],
            third: [b.place('block.facts', {
              heading: 'Chocolate cake', headingLevel: 'h2',
              items: [
                { label: 'Serves 6', value: '$36' },
                { label: 'Serves 10', value: '$52' },
                { label: 'Serves 16', value: '$74' }
              ]
            }, { variant: { layout: 'prices' } })]
          }
        }),
        b.place('faq.list', {
          eyebrow: 'Collection and delivery', heading: 'Before you order', lead: '',
          items: faqs(
            ['Can you write a name on the cake?', 'Yes. Add the exact words to your enquiry. We’ll check they fit and confirm any extra cost before we bake.'],
            ['Can you leave out nuts?', 'We use almonds and other nuts at the same counter. Tell us what you need to avoid and we’ll talk you through the ingredients before you order.'],
            ['When can I collect?', [{ type: 'p', spans: [{ text: 'Tuesday to Sunday at 9 Cooper Street. We’ll agree a time within ' }, { text: 'our opening hours', link: pageLink('visit') }, { text: ' when we confirm the order.' }] }]],
            ['Do you deliver?', 'For larger local orders, send your area and the time you need the boxes. We’ll check the route and include any delivery fee in our reply.']
          )
        }, { variant: { layout: 'stack' } }),
        b.place('cta.banner', {
          eyebrow: '', heading: 'What are we baking for you?', lead: 'Send the date, the size or quantity and any words for the cake. We’ll reply to confirm.',
          primaryLabel: 'Start an enquiry', primaryLink: pageLink('orders'),
          secondaryLabel: `Call ${PHONE.phone}`, secondaryLink: PHONE.phoneLink
        }, { variant: { layout: 'band', tone: 'inverse' } })
      ]),
      kitPage({ key: 'our-story', title: 'Our story', route: '/our-story/', description: 'How {siteName} bakes and why.' }, (b) => [
        // A loaf told by the light: mixed in the afternoon, left alone in the dark, and out of the oven by morning.
        b.place('features.alternating', {
          eyebrow: '',
          heading: 'A loaf takes two days',
          headingLevel: 'h1',
          lead: '',
          items: [
            { eyebrow: '', title: 'In the afternoon we mix the dough', text: 'Once the counter is quiet. Then we leave it alone.', image: sampleImage('dough-hands', 'Hands shaping dough on a floured wooden bench'), side: 'start', linkLabel: '', link: { type: 'none', target: '' } },
            { eyebrow: '', title: 'Overnight it rises', text: 'The pastry is folded by hand, and that takes two days as well.', image: { assetId: null, alt: '' }, side: 'start', linkLabel: '', link: { type: 'none', target: '' } },
            { eyebrow: '', title: 'From six the oven fills', text: 'Croissants first, then the buns at weekends, then the loaves, so the cabinet is full when the door opens.', image: sampleImage('oven-loaves', 'Dark-crusted sourdough loaves and golden buns in front of a lit oven'), side: 'start', linkLabel: '', link: { type: 'none', target: '' } },
            { eyebrow: '', title: 'When the bread is gone, it is gone until morning', text: 'Until then there is coffee from a small roaster nearby, a little lunch, eight seats and a long counter. Open Tuesday to Sunday: from 7\u00a0am on weekdays, 8\u00a0am at the weekend.', image: sampleImage('cafe-interior', 'A small café with window seating and a long counter'), side: 'start', linkLabel: 'Hours and directions', link: pageLink('visit') }
          ]
        }, { variant: { layout: 'overnight' } })
      ]),
      kitPage({ key: 'visit', title: 'Visit', route: '/visit/', description: 'Where {siteName} is and when it is open.' }, (b) => [
        // The bakery as you walk up to it: past the flower stall, the bench under its window, the door open on the pavement.
        b.place('visit.strip', {
          eyebrow: '',
          heading: 'Beside the flower stall',
          headingLevel: 'h1',
          labelLevel: 'h2',
          image: sampleImage('flower-stall', 'Buckets of dahlias and snapdragons on the pavement, and just past them the green front of a bakery: loaves in the window, a bench under it and the door open'),
          addressHeading: '',
          address: '9 Cooper Street\nOld Market',
          addressNote: 'The door is level with the pavement, and one end of the counter is lower.',
          addressLabel: 'Directions and the map',
          addressLink: { ...pageLink('visit'), anchor: 'map' },
          hoursHeading: '',
          hours: CAFE_WEEK,
          hoursNote: HOURS_NOTE,
          contactHeading: '',
          contactText: 'One counter, eight seats and a bench outside. Ring during opening hours, or order a loaf ahead.',
          ...PHONE,
          primaryLabel: 'Order ahead',
          primaryLink: pageLink('orders')
        }, { variant: { layout: 'stall' } }),
        // The map finds the place from its written address (Google Maps, loaded only when asked for), so the one
        // address an owner edits moves the map and the directions with it; no sample coordinates to forget.
        b.place('media.map', { eyebrow: '', heading: 'On the map', lead: '', repeatAddress: false, provider: 'google', address: '9 Cooper Street, Old Market', latitude: '', longitude: '', title: 'Map showing 9 Cooper Street, Old Market' }, { variant: { tone: 'muted', layout: 'row' }, anchor: 'map' }),
        b.place('faq.list', {
          eyebrow: '',
          heading: 'Before you come',
          lead: 'If yours is not here, ask at the counter or ring us.',
          items: faqs(
            ['Do you take reservations?', 'No. We are a counter with a few tables, so it is first come, first served. For a group, order food ahead and we will have it ready.'],
            ['Can I bring my dog?', 'Dogs are welcome at the bench on the pavement. Water bowls are by the door.'],
            ['Do you have oat or other plant milks?', 'We stock oat milk. Ask at the counter if you need something else.'],
            ['Can I pay by card?', 'Yes, by card or cash.']
          )
        })
      ]),
      // The header's action leads here on every page, so the page stays out of the menus (as Gather's quote page does).
      kitPage({ key: 'orders', title: 'Catering and orders', route: '/orders/', description: 'Order cakes, loaves and boxes ahead from {siteName}.', inMenu: false }, (b) => [
        // What to know before asking (notice, collection and what is confirmed) opens the page in one line under its title.
        intro(b, {
          lead: 'Loaves, cakes and boxes, baked for the day you need them.',
          links: [
            { linkLabel: 'Go to the order form', link: { ...pageLink('orders'), anchor: 'order' } },
            { linkLabel: 'Cake and box prices', link: pageLink('cakes') }
          ],
          image: sampleImage('pickup-shelf', 'A boxed celebration cake tied with ribbon beside bagged loaves on the collection shelf'),
          facts: [
            { label: 'Notice', text: 'Two days, or a week for a celebration cake', link: { type: 'none', target: '' } },
            { label: 'Collection', text: '9 Cooper Street, in opening hours', link: pageLink('visit') },
            { label: 'Delivery', text: 'Nearby, for larger orders', link: { type: 'none', target: '' } }
          ]
        }, { layout: 'picture' }),
        b.place('contact.form', {
          eyebrow: '',
          heading: 'Order enquiry',
          lead: 'We’ll reply with what we can bake and the price. We agree the order with you before we start.',
          fields: [
            field('Day you need it', 'date', 'date', { required: true, minDate: 'today', group: 'Your order', hint: 'Tuesday to Sunday. Allow two days for loaves and boxes or a week for a cake.' }),
            field('What are you ordering?', 'bake', 'select', { options: choices('Breakfast box', 'Butter croissants', 'Carrot cake', 'Chocolate cake', 'Sourdough', 'A mix or something else'), placeholder: 'Choose a bake' }),
            field('Quantities and any message for the cake', 'order', 'textarea', { required: true, placeholder: 'One carrot cake for 10 with “Happy birthday, Lou” and four sourdough loaves' }),
            field('Number of people', 'people', 'number', { minNumber: '1' }),
            field('Collection or delivery', 'fulfilment', 'select', { options: choices('Collect from the bakery', 'Ask about delivery'), placeholder: 'Choose one' }),
            field('Where to, if we deliver', 'delivery-area', 'text', { placeholder: 'A street or an area' }),
            field('Your name', 'name', 'text', { required: true, group: 'About you' }),
            field('Email', 'email', 'email', { required: true }),
            field('Phone', 'phone', 'tel'),
            field('Allergies or dietary needs', 'dietary', 'textarea', { hint: 'We cannot promise a kitchen free of any allergen, but we will tell you what each bake contains.' })
          ],
          endpoint: '',
          accessKey: '',
          formName: 'bakery-order',
          privacyNotice: privacyNotice('We use these details to price your order and arrange collection or delivery.'),
          successMessage: 'Your enquiry is in. We’ll reply with what we can bake and the price.',
          submitLabel: 'Send enquiry'
        }, { variant: { tone: 'inverse', layout: 'order' }, anchor: 'order' })
      ]),
      ...visitorPages({
        search: 'Find a bake, check when we open or look up the notice we need for an order.',
        links: [['Menu and prices', pageLink('menu')], ['Cakes and boxes', pageLink('cakes')], ['Order ahead', pageLink('orders')], ['Location and hours', pageLink('visit')], ['Seasonal notes', collectionLink('notes')]],
        purpose: 'We use the date, quantities and collection or delivery details you send to check what we can bake, price it and arrange a handover.',
        email: 'hello@example.com'
      })
    ],
    collections: [
      {
        key: 'notes',
        settings: {
          name: 'Seasonal notes',
          singularName: 'Note',
          route: '/notes/',
          kind: 'editorial',
          archivePreset: { layout: 'image-left', show: { author: false } },
          taxonomies: { categories: { label: 'Categories', terms: { seasonal: { label: 'Seasonal' }, bakery: { label: 'In the bakery' } } } }
        },
        entryLayout: 'notice',
        archiveLayout: 'notices',
        entries: [
          {
            title: 'Cardamom buns are back for the cold months',
            terms: { categories: ['seasonal'] },
            publishedAt: '2026-10-05',
            draft: false,
            excerpt: 'From this weekend, glazed cardamom buns on Saturdays and Sundays, until the weather turns.',
            featuredImage: sampleRef('buns'),
            body: ['They come out of the oven at eight, and a tray is usually gone by ten.', 'If you want some kept for you, add them to an [advance order](/orders/) by Thursday.'].join('\n\n')
          },
          {
            title: 'New Sunday hours',
            terms: { categories: ['bakery'] },
            publishedAt: '2026-09-14',
            draft: false,
            excerpt: 'Sundays now run from 8\u00a0am to 2\u00a0pm, so the ovens can rest in the afternoon.',
            featuredImage: sampleRef('coffee-croissant'),
            body: 'Every other day keeps its hours. The times on this site are always the current ones.'
          }
        ]
      }
    ]
  },
  {
    header: (b) => [b.place('shell.header', { siteName: '{siteName}', ...visitorTools(PHONE), ctaLabel: 'Order ahead', ctaLink: pageLink('orders'), ctaStyle: 'secondary', arrangement: 'centered' })],
    footer: (b) => [
      b.place('shell.footer', {
        siteName: '{siteName}',
        tagline: 'Bread from our oven, coffee at the counter.',
        contactHeading: 'Find us',
        contact: [
          { label: '9 Cooper Street, Old Market', link: { type: 'page', target: '@page:visit' } },
          { label: PHONE.phone, link: PHONE.phoneLink },
          { label: 'hello@example.com', link: { type: 'email', target: 'hello@example.com' } }
        ],
        legal: [{ label: 'Seasonal notes', link: collectionLink('notes') }, ...footerLinks()],
        copyright: '© {year} {siteName}.'
      }, { variant: { layout: 'centered' } })
    ]
  }
);

