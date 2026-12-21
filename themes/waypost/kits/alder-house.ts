/**
 * The Alder House kit: a boutique country-house hotel (fictional). Home leads with the house in its valley and its
 * facts; Rooms lists the room types, each with a page of its own; Experiences, Gallery and Location give the
 * rest of the picture; Request availability is an honest request for availability, with the practical answers beside it.
 *
 * Route plan: / Home · /rooms/ Rooms (a page listing the `rooms` collection) · /rooms/<room>/ each room ·
 * /experiences/ · /gallery/ · /location/ · /book/ Request availability (the page every room's request button goes to).
 * No booking engine is connected: that page offers a provider link only once the owner supplies one, and until
 * then a request form that says it does not confirm a stay.
 */
import type { SiteKit } from '@catalogue/content';
import { kitPage, pageLink, sampleImage, siteKit } from '@catalogue/content-dsl';
import { listFrom, listing, listingFields, contactFields, RECORD_FACTS } from './shared';

const RATE = 'Illustrative rate';
const ROOM = 'In the room';
const HOUSE = 'Around the house';

const ROOMS = [
  listing(
    {
      title: 'Valley Room',
      slug: 'valley-room',
      kicker: 'First floor, valley side',
      excerpt: 'From the window seat you can see over the alders to the river.',
      image: 'alder-valley-1',
      card: ['2 adults', 'King', '28 m²'],
      price: 'From £165 a night',
      priceNote: RATE,
      facts: [['Sleeps', '2 adults'], ['Bed', 'King, 180 cm'], ['Size', '28 m²'], ['Outlook', 'River valley']],
      gallery: ['alder-valley-1', 'alder-valley-2', 'alder-valley-3'],
      body: [
        'If you’d like a quiet double, this is the one we’d give you. The bed is by the window. The seat is deep enough to put your feet up with a book and a cup of tea.',
        'There’s a deep bath as well as a walk-in shower. We serve breakfast downstairs from half past seven.'
      ],
      particulars: [
        [ROOM, 'King bed', 'With linen from a local mill'],
        [ROOM, 'Window seat', 'Deep enough to sit and read'],
        [ROOM, 'Bath and walk-in shower'],
        [ROOM, 'Tea tray and a small kettle'],
        [HOUSE, 'First floor, valley side', 'The quietest room on the floor'],
        [HOUSE, 'Breakfast downstairs', 'From half past seven'],
        [HOUSE, 'Wi-Fi', 'Throughout the house']
      ]
    },
    0
  ),
  listing(
    {
      title: 'Loft Suite',
      slug: 'loft-suite',
      kicker: 'Top floor, two rooms',
      excerpt: 'An armchair under the eaves and the whole valley below. Steep stairs, no lift.',
      image: 'alder-loft-1',
      card: ['2 adults, 1 child', 'King and a single', '42 m²'],
      price: 'From £245 a night',
      priceNote: RATE,
      facts: [['Sleeps', '2 adults and 1 child'], ['Beds', 'King and a single'], ['Size', '42 m²'], ['Access', 'Steep stairs, no lift']],
      gallery: ['alder-loft-1', 'alder-loft-2', 'alder-loft-3'],
      body: [
        'Our largest room is really two. The bedroom and the sitting area are both under the original roof beams. The roof windows are just beside the bed.',
        'If you can’t manage a steep flight of stairs, this room won’t suit. Ask us about one lower down.'
      ],
      particulars: [
        [ROOM, 'King bed and a single day bed'],
        [ROOM, 'Separate sitting area', 'Under the original beams'],
        [ROOM, 'Roof windows beside the bed'],
        [ROOM, 'Walk-in rain shower', 'And a stone basin'],
        [HOUSE, 'Top floor, stairs only', 'The stairs are steep and there is no lift'],
        [HOUSE, 'For a room lower down', 'Please ask when you request dates']
      ]
    },
    1
  ),
  listing(
    {
      title: 'Garden Room',
      slug: 'garden-room',
      kicker: 'Ground floor, garden side',
      excerpt: 'One shallow step from your door to two chairs among the roses. No steps from the car park.',
      image: 'alder-garden-room-1',
      card: ['2 adults', 'Twin or super-king', '24 m²'],
      price: 'From £145 a night',
      priceNote: RATE,
      facts: [['Sleeps', '2 adults'], ['Bed', 'Twin or super-king'], ['Size', '24 m²'], ['Access', 'Step-free from the car park']],
      gallery: ['alder-garden-room-1', 'alder-garden-room-2', 'alder-garden-room-3'],
      body: [
        'We can make the bed up as a super-king or as two singles. Let us know which you’d like when you ask about dates.',
        'The room opens straight onto the walled garden. The only step is at that door. There are none inside the house.'
      ],
      particulars: [
        [ROOM, 'Twin or super-king bed', 'Made up as you ask'],
        [ROOM, 'Walk-in shower'],
        [ROOM, 'Tea tray'],
        [HOUSE, 'Step-free from the car park', 'No steps inside the house'],
        [HOUSE, 'Own door to the walled garden', 'One shallow step at the door']
      ]
    },
    2
  ),
  listing(
    {
      title: 'Gatehouse Room',
      slug: 'gatehouse-room',
      kicker: 'Separate building',
      excerpt: 'A small double in the old gatehouse. Your front door opens onto the courtyard.',
      image: 'alder-gatehouse-1',
      card: ['2 adults', 'Double', '22 m²'],
      price: 'From £135 a night',
      priceNote: RATE,
      facts: [['Sleeps', '2 adults'], ['Bed', 'Double'], ['Size', '22 m²'], ['Where', 'Gatehouse, across the courtyard']],
      gallery: ['alder-gatehouse-1', 'alder-gatehouse-2'],
      body: ['This is our smallest room and the only one outside the main house. It’s a short walk across the courtyard to breakfast or the lounge. You’ll want your shoes.'],
      particulars: [
        [ROOM, 'Double bed'],
        [ROOM, 'Shower room'],
        [ROOM, 'Tea tray'],
        [HOUSE, 'In the old gatehouse', 'Across the courtyard from the main house'],
        [HOUSE, 'Breakfast and the lounge', 'A short walk away, in the main house']
      ]
    },
    3
  )
];

export const ALDER_HOUSE_KIT: SiteKit = siteKit(
  {
    id: 'alder-house',
    name: 'Alder House',
    description: 'For a boutique or country-house hotel, guest house or B&B: it opens on a furnished bedroom in the old house, then the rooms (each with a page of beds, size, rates and pictures), experiences, a gallery, the location and a request-for-availability page.',
    siteTypes: ['hospitality'],
    tags: ['hotel', 'boutique hotel', 'country house hotel', 'guest house', 'bed and breakfast', 'b&b', 'inn', 'rooms'],
    sampleSiteName: 'Alder House',
    siteDescription: '{siteName} is a small country-house hotel in a river valley. See the rooms, the house and how to ask about a stay.',
    variation: 'countryside',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/' }, (b) => [
        // What only this house would say first: it is old, it leans, and somebody has seen to your chair.
        b.place('hero.panorama', {
          eyebrow: '',
          heading: 'The floors slope a little',
          headingLevel: 'h1',
          lead: 'Alder House was a river-keeper’s home before it was a hotel. Fourteen rooms, a walled garden, and breakfast at a long oak table.',
          image: sampleImage('alder-slope'),
          // The header's own action asks for dates on every screen, so the opening leads to what there is to choose.
          primaryLabel: 'See the rooms',
          primaryLink: pageLink('rooms'),
          secondaryLabel: '',
          secondaryLink: { type: 'none', target: '' },
          note: '',
          facts: []
        }, { variant: { layout: 'inside' }, overrides: { image: { base: { objectPosition: '80% 50%' } } } }),
        listFrom(
          b,
          b.place('listing.cards', { eyebrow: 'Rooms', heading: 'Four kinds of room', headingLevel: 'h2', lead: 'From a small double in the old gatehouse to a two-room suite under the beams. Rates shown are illustrative.', columns: '2', cardCue: 'View the room', factLabel1: 'Sleeps', factLabel2: 'Bed', factLabel3: 'Size', phonePicture: 'beside' }, { variant: { tone: 'muted' } }),
          'rooms'
        ),
        // The whole front, from its chimneys to the door and the lawn, with nothing stepped over it.
        b.place('hero.panorama', {
          eyebrow: '', heading: 'A quiet house beside the river', headingLevel: 'h2',
          lead: 'It stands at the end of the lane, with the river on two sides.',
          image: sampleImage('alder-hero'), primaryLabel: '', primaryLink: { type: 'none', target: '' }, secondaryLabel: 'Find the house', secondaryLink: pageLink('location'), note: '', facts: []
        }, { variant: { layout: 'panel-flush' } }),
        b.place('content.media', {
          eyebrow: 'The house',
          heading: 'Slow mornings, long evenings, and a garden to walk in',
          body: ['The walls are two feet thick and the stairs creak. Every room looks out at something green.', 'There is a wood stove in the lounge, a long table in the breakfast room and a walled garden that is open all day.'],
          points: [{ text: 'Breakfast cooked to order, from half past seven' }, { text: 'Step-free from the car park to the Garden Room' }, { text: 'Dogs welcome in the Garden Room and the Gatehouse' }],
          image: sampleImage('alder-garden'),
          actionLabel: '',
          linkLabel: '',
          link: { type: 'none', target: '' }
        }, { variant: { layout: 'media-end' } }),
        // The experiences are named in words here: their pictures are on their own page, so the home keeps one picture story.
        b.place('content.media', {
          eyebrow: 'Experiences',
          heading: 'Four things we can arrange',
          body: ['Each is arranged for guests of the house, with a local guide or maker. Ask when you request your dates and we will say what runs when.'],
          points: [
            { text: 'River walk', detail: 'Follow the alders with a local guide.' },
            { text: 'Market breakfast', detail: 'Bread, cheese and coffee from the stalls.' },
            { text: 'After dark', detail: 'Rugs on the lawn on clear nights.' },
            { text: 'At the pottery', detail: 'Throw a bowl with a local potter.' }
          ],
          image: { assetId: null, alt: '' },
          actionLabel: '',
          linkLabel: 'See the experiences',
          link: pageLink('experiences')
        }, { variant: { tone: 'muted', layout: 'programme' } }),
        // The river itself, at last: the opening's shape again, the walk to the door joined to its directions.
        b.place('place.arrival', {
          eyebrow: 'Arrival',
          heading: 'Finding the house',
          headingLevel: 'h2',
          lead: 'In the valley, a short walk below the village.',
          address: 'Alder House\nRiver Lane\nThe Valley',
          items: [
            { id: 'p1', label: 'By road', text: 'Follow the signs for the village, then the lane beside the church to the end. Parking is free, beside the house.' },
            { id: 'p2', label: 'By train', text: 'The nearest station is in the market town. We can arrange a taxi from there.' }
          ],
          directionsLabel: 'Full directions', directionsLink: pageLink('location'), mapNote: '', image: sampleImage('alder-exp-river'), caption: ''
        }, { variant: { layout: 'stacked' } }),
        b.place('faq.list', {
          eyebrow: 'Practical', heading: 'Dogs and access', headingLevel: 'h2', lead: '',
          items: [
            { id: 'q1', question: 'Do you take dogs?', answer: ['Dogs are welcome in the Garden Room and the Gatehouse Room, by arrangement. Please tell us when you ask.'] },
            { id: 'q2', question: 'Is the house accessible?', answer: ['The Garden Room is on the ground floor with step-free access from the car park. The Loft Suite is up a steep stair. Tell us what you need and we will say which room suits.'] }
          ],
          structuredData: false
        }, { variant: { tone: 'muted' } }),
        b.place('booking.panel', {
          eyebrow: 'Stay with us',
          heading: 'Tell us when you would like to come',
          lead: 'We will reply with what is available and the rate for your dates.',
          primaryLabel: 'Request availability',
          primaryLink: pageLink('book'),
          secondaryLabel: '',
          details: [{ id: 'd1', label: 'Check-in', value: 'From 3pm' }, { id: 'd2', label: 'Check-out', value: 'By 11am' }, { id: 'd3', label: 'Breakfast', value: 'Included in the rate' }],
          phone: '+44 1632 960120',
          email: 'stay@alderhouse.example',
          note: 'A request is not a confirmed booking.'
        })
      ]),
      kitPage({ key: 'rooms', title: 'Rooms', route: '/rooms/', description: 'The rooms at {siteName}: what each one has, how many it sleeps and what it looks onto.' }, (b) => [
        // Two rooms side by side over the title: the page is about choosing between them.
        b.place('hero.panorama', {
          eyebrow: 'Rooms', heading: 'Four kinds of room', headingLevel: 'h1', lead: 'Each rate shown is illustrative and includes breakfast.',
          image: sampleImage('alder-valley-2'), image2: sampleImage('alder-loft-2'), primaryLabel: '', secondaryLabel: '', note: ''
        }, { variant: { layout: 'sequence', shape: 'wide' } }),
        listFrom(b, b.place('listing.cards', { eyebrow: '', heading: '', headingLevel: 'h2', lead: '', columns: '2', cardCue: 'View the room', factLabel1: 'Sleeps', factLabel2: 'Bed', factLabel3: 'Size' }, { variant: { layout: 'rows' } }), 'rooms'),
        b.place('booking.panel', { eyebrow: '', heading: 'Ask about your dates', lead: 'Choose the room you would like, or ask us which suits.', primaryLabel: 'Request availability', primaryLink: pageLink('book'), secondaryLabel: '', details: [], phone: '', email: '', note: 'A request is not a confirmed booking.' })
      ]),
      kitPage({ key: 'experiences', title: 'Experiences', route: '/experiences/', description: 'What guests of {siteName} can arrange: the river, the market, the night sky and the pottery.' }, (b) => [
        // One day, four things to do in it, in the order of the light: the pictures stand edge to edge, the page's own ground
        // deepens under them, and the evening runs on into the close.
        b.place('features.alternating', {
          eyebrow: '', heading: 'From breakfast until dark', headingLevel: 'h1',
          lead: 'Four things we can arrange for you. Some depend on the weather, and one depends on it being market day.',
          items: [
            { id: 'e1', eyebrow: 'Market mornings', title: 'Breakfast at the market', text: 'We walk you into the village for bread, cheese and jam from the stalls, and coffee on the way back. It is ten minutes each way. Thursdays and Saturdays only.', image: sampleImage('alder-exp-market'), side: 'end', linkLabel: '', link: { type: 'none', target: '' } },
            { id: 'e2', eyebrow: 'Late morning', title: 'Along the river', text: 'A guide takes up to six of you under the alders to the old mill race. The path is flat, it takes about three hours, and there are usually herons. Stout shoes, or borrow our boots.', image: sampleImage('alder-exp-river'), side: 'end', linkLabel: '', link: { type: 'none', target: '' } },
            { id: 'e3', eyebrow: 'Afternoon', title: 'A bowl, eventually', text: 'You throw it, the potter in the next village fires it, and it comes to you by post. Allow two hours for your part. The class is small, so ask before you come.', image: sampleImage('alder-exp-pottery'), side: 'end', linkLabel: '', link: { type: 'none', target: '' } },
            { id: 'e4', eyebrow: 'After dark', title: 'Rugs on the lawn', text: 'There are no street lights in the valley. On a clear night we put out rugs, blankets and something hot, and point out what is overhead. If it is cloudy, there is the wood stove.', image: sampleImage('alder-exp-stars'), side: 'end', linkLabel: '', link: { type: 'none', target: '' } }
          ]
        }, { variant: { layout: 'daylight' } }),
        b.place('booking.panel', { eyebrow: '', heading: 'Tell us which, and when', lead: 'Say what you would like to do when you ask about your dates. We will tell you what is on.', primaryLabel: 'Ask about experiences', primaryLink: pageLink('book'), secondaryLabel: '', details: [], phone: '', email: '', note: 'A request is not a confirmed booking.' }, { variant: { layout: 'line' } })
      ]),
      kitPage({ key: 'gallery', title: 'Gallery', route: '/gallery/', description: 'Pictures of the house, the garden and the rooms at {siteName}.' }, (b) => [
        // The house opens its own gallery, from the side the guests seldom see.
        b.place('hero.panorama', {
          eyebrow: '', heading: 'The back of the house, on a Monday', headingLevel: 'h1', lead: 'The front is below, with the garden and the rooms.',
          image: sampleImage('alder-sheets'), primaryLabel: '', primaryLink: { type: 'none', target: '' }, secondaryLabel: '', secondaryLink: { type: 'none', target: '' }, note: '', facts: []
        }, { variant: { layout: 'inside' } }),
        b.place('media.gallery', {
          eyebrow: '', heading: '', lead: '',
          images: [
            { id: 'g1', category: 'Grounds', image: sampleImage('alder-hero'), caption: 'The front of the house at dusk', action: 'image', link: { type: 'none', target: '' } },
            { id: 'g2', category: 'Grounds', image: sampleImage('alder-garden'), caption: 'The walled garden', action: 'image', link: { type: 'none', target: '' } },
            { id: 'g3', category: 'Downstairs', image: sampleImage('alder-lounge'), caption: 'The lounge', action: 'image', link: { type: 'none', target: '' } },
            { id: 'g4', category: 'Downstairs', image: sampleImage('alder-dining'), caption: 'The breakfast room', action: 'image', link: { type: 'none', target: '' } },
            { id: 'g5', category: 'Bedrooms', image: sampleImage('alder-valley-1'), caption: 'Valley Room', action: 'image', link: { type: 'none', target: '' } },
            { id: 'g6', category: 'Bedrooms', image: sampleImage('alder-loft-2'), caption: 'Loft Suite', action: 'image', link: { type: 'none', target: '' } }
          ]
        }, { variant: { layout: 'grid' } }),
        b.place('booking.panel', { eyebrow: '', heading: 'Ask about your dates', lead: 'Choose the room you would like, or ask us which suits.', primaryLabel: 'Request availability', primaryLink: pageLink('book'), secondaryLabel: 'See the rooms', secondaryLink: pageLink('rooms'), details: [], phone: '', email: '', note: 'A request is not a confirmed booking.' })
      ]),
      kitPage({ key: 'location', title: 'Location', route: '/location/', description: 'How to reach {siteName} and what is nearby.' }, (b) => [
        // The directions a guest keeps: the valley drawn as the house would draw it on the back of a letter, with the words beside it.
        b.place('place.arrival', {
          eyebrow: '',
          heading: 'Take the lane beside the church',
          headingLevel: 'h1',
          lead: 'It narrows after the last cottage. Keep going: the house is at the end.',
          address: 'Alder House\nRiver Lane\nThe Valley',
          items: [
            { id: 'p1', label: 'By road', text: 'Follow the signs for the village, then the lane to the end. Parking is free, and beside the house.' },
            { id: 'p2', label: 'By train', text: 'The nearest station is in the market town. We can arrange a taxi from there: mention it when you ask about dates.' },
            { id: 'p3', label: 'On foot', text: 'A path leads from the village along the river to the garden gate.' }
          ],
          directionsLabel: '', directionsLink: { type: 'none', target: '' }, mapNote: '', image: sampleImage('alder-map'), caption: ''
        }, { variant: { layout: 'map' } }),
        b.place('area.guide', {
          eyebrow: '', heading: 'Once you are here', headingLevel: 'h2', lead: '',
          items: [
            { id: 'n2', name: 'The river path', kind: '', distance: 'From the garden gate', text: 'Flat all the way. Good for an hour before breakfast.', link: { type: 'none', target: '' } },
            { id: 'n1', name: 'The village market', kind: '', distance: 'Ten minutes on foot', text: 'Stalls on Thursday and Saturday mornings.', link: { type: 'none', target: '' } },
            { id: 'n3', name: 'The market town', kind: '', distance: 'Twenty minutes by car', text: 'Shops, the station and a cinema.', link: { type: 'none', target: '' } }
          ],
          note: 'Times are approximate, from the front door.'
        }, { variant: { layout: 'distances' } }),
        b.place('booking.panel', { eyebrow: '', heading: 'Ask about your dates', lead: 'Choose the room you would like, or ask us which suits.', primaryLabel: 'Request availability', primaryLink: pageLink('book'), secondaryLabel: '', details: [], phone: '', email: '', note: 'A request is not a confirmed booking.' }, { variant: { layout: 'line' } })
      ]),
      kitPage({ key: 'book', title: 'Request availability', route: '/book/', description: 'Ask {siteName} about your dates.' }, (b) => [
        // The stay first, as on Home: the terrace and the hours that decide the dates, then the request itself.
        b.place('hero.panorama', {
          eyebrow: 'Availability', heading: 'Ask about your dates', headingLevel: 'h1', lead: 'Arrive from 3pm, leave by 11am, breakfast included. This is a request, not a booking: we reply within a day.',
          image: sampleImage('alder-garden-room-2'), primaryLabel: '', secondaryLabel: '', note: ''
        }, { variant: { layout: 'panel-below', shape: 'strip' } }),
        b.place('contact.form', {
          eyebrow: '',
          heading: 'Your stay',
          headingLevel: 'h2',
          lead: '',
          routesHeading: 'Speak to the house',
          routes: [
            { id: 'r1', icon: 'phone', label: 'Phone, 8am to 8pm', value: '+44 1632 960120', link: { type: 'tel', target: '+441632960120' } },
            { id: 'r2', icon: 'mail', label: 'Email, answered within a day', value: 'stay@alderhouse.example', link: { type: 'email', target: 'stay@alderhouse.example' } }
          ],
          nextHeading: 'From request to arrival',
          next: [
            { id: 'n1', title: 'We reply', text: 'Within a day, with what is free for your dates and the rate.' },
            { id: 'n2', title: 'You decide', text: 'Nothing is held until we have agreed the details.' },
            { id: 'n3', title: 'We confirm', text: 'By email, with arrival times and how to find us.' }
          ],
          optionalLabel: 'optional',
          setupNote: 'You can call or email us directly.',
          privacyNotice: ['We use these details to check room availability and reply about your stay. Please leave payment details out of your message.'],
          fields: [
            { id: 'f1', label: 'Your name', name: 'name', type: 'text', required: true, placeholder: '', hint: '' },
            { id: 'f2', label: 'Email', name: 'email', type: 'email', required: true, placeholder: '', hint: '' },
            { id: 'f3', label: 'Arrival', name: 'arrival', type: 'date', required: true, placeholder: '', hint: '', minDate: 'today' },
            { id: 'f4', label: 'Departure', name: 'departure', type: 'date', required: true, placeholder: '', hint: '', minDate: 'today', after: 'arrival', afterMessage: 'Choose a departure after your arrival.' },
            { id: 'f7', label: 'Room', name: 'room', type: 'select', required: false, placeholder: 'No preference', hint: 'Or leave it and we will suggest one', prefillFrom: 'about', options: [{ id: 'o1', label: 'Valley Room' }, { id: 'o2', label: 'Loft Suite' }, { id: 'o3', label: 'Garden Room' }, { id: 'o4', label: 'Gatehouse Room' }] },
            { id: 'f5', label: 'Guests', name: 'guests', type: 'number', required: true, placeholder: '', hint: 'Adults and children together, up to 6', minNumber: '1', maxNumber: '6', wholeNumbers: true },
            { id: 'f6', label: 'Anything we should know', name: 'message', type: 'textarea', required: false, placeholder: '', hint: 'For example, a ground-floor room or a place for a dog' }
          ],
          endpoint: '', accessKey: '', submitLabel: 'Send request', successMessage: 'Thank you. We will reply within a day. Your request is not yet a booking.', errorMessage: 'Sorry, your request was not sent. Please try again.'
        }, { variant: { tone: 'muted', layout: 'desk' } }),
        b.place('faq.list', {
          eyebrow: 'Practical', heading: 'Arrival, breakfast and dogs', headingLevel: 'h2', lead: '',
          openFirst: true, actionLabel: 'Directions to the house', actionLink: pageLink('location'),
          items: [
            { id: 'q1', question: 'When can we arrive and leave?', answer: ['Check-in is from 3pm and check-out is by 11am. For a late arrival, call the house so we can arrange to meet you.'] },
            { id: 'q2', question: 'Is breakfast included?', answer: ['Yes. It is cooked to order in the breakfast room from half past seven until half past nine.'] },
            { id: 'q3', question: 'Do you take dogs?', answer: ['Dogs are welcome in the Garden Room and the Gatehouse Room, by arrangement. Please tell us when you ask.'] },
            { id: 'q4', question: 'Is there parking?', answer: ['Yes, free and beside the house.'] },
            { id: 'q5', question: 'Can you cater for dietary needs?', answer: ['We can for most. Tell us when you ask, so the kitchen can plan.'] },
            { id: 'q6', question: 'Is the house accessible?', answer: ['The Garden Room is on the ground floor with step-free access from the car park. The Loft Suite is up a steep stair. Tell us what you need and we will say which room suits.'] },
            { id: 'q7', question: 'What if we need to change our dates?', answer: ['Write to us as early as you can. We confirm the terms for your stay when we agree the booking.'] }
          ],
          structuredData: false
        }, { variant: { tone: 'muted' } })
      ])
    ],
    collections: [
      {
        key: 'rooms',
        settings: {
          name: 'Rooms',
          singularName: 'Room',
          route: '/rooms/',
          kind: 'structured',
          pages: { detail: true, archive: false },
          cardFields: RECORD_FACTS,
          fields: listingFields(['Sleeps', 'Bed', 'Size'], contactFields('+44 1632 960120', 'stay@alderhouse.example'))
        },
        entryLayout: 'stay',
        entries: ROOMS
      }
    ]
  },
  {
    header: (b) => [
      b.place('shell.header', {
        siteName: '{siteName}',
        links: [
          { id: 'h1', label: 'Rooms', link: pageLink('rooms'), sub: false },
          { id: 'h2', label: 'Experiences', link: pageLink('experiences'), sub: false },
          { id: 'h3', label: 'Gallery', link: pageLink('gallery'), sub: false },
          { id: 'h4', label: 'Location', link: pageLink('location'), sub: false }
        ],
        ctaLabel: 'Request availability',
        ctaLink: pageLink('book')
      })
    ],
    footer: (b) => [
      b.place('shell.footer', {
        siteName: '{siteName}',
        tagline: 'A country-house hotel in a river valley.',
        links: [
          { id: 'f1', label: 'Rooms', link: pageLink('rooms'), column: '1' },
          { id: 'f2', label: 'Experiences', link: pageLink('experiences'), column: '1' },
          { id: 'f3', label: 'Gallery', link: pageLink('gallery'), column: '1' },
          { id: 'f4', label: 'Location', link: pageLink('location'), column: '1' },
          { id: 'f5', label: 'Request availability', link: pageLink('book'), column: '1' }
        ],
        contactHeading: 'Contact',
        contact: [
          { id: 'c1', label: 'River Lane, The Valley', link: { type: 'none', target: '' } },
          { id: 'c2', label: 'Directions', link: pageLink('location') },
          { id: 'c3', label: 'stay@alderhouse.example', link: { type: 'email', target: 'stay@alderhouse.example' } }
        ],
        copyright: '© {year} {siteName}.'
      })
    ]
  }
);
