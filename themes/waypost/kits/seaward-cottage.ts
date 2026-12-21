/**
 * The Seaward Cottage kit: one holiday cottage by the sea (fictional), sold on its facts. Home leads with the cottage
 * and a fact bar that matches the room breakdown exactly; Accommodation is the cottage record and its spaces bed by
 * bed; Amenities are grouped; the Area guide gives owner-supplied distances; FAQs answer the policies; Book is an
 * enquiry, never a confirmed reservation. There is no calendar: availability is asked for, not shown.
 *
 * Route plan: / · /cottage/ the cottage record (its collection's one entry) · /accommodation/ spaces and beds ·
 * /gallery/ · /amenities/ · /area-guide/ · /faqs/ · /book/ (every enquiry button goes there).
 */
import type { SiteKit } from '@catalogue/content';
import { kitPage, pageLink, sampleImage, sampleRef, siteKit } from '@catalogue/content-dsl';
import { listing, listingFields, contactFields, RECORD_FACTS } from './shared';

const NONE = { type: 'none', target: '' };
const NO_PICTURE = { assetId: null, alt: '' };
const g = (id: string, caption: string) => ({ id: `g-${id}`, image: sampleImage(id), caption, action: 'image', link: NONE });

const COTTAGE = listing(
  {
    title: 'Seaward Cottage',
    slug: 'seaward-cottage',
    kicker: 'Holiday cottage by the sea',
    excerpt: 'A whitewashed stone cottage above a pebble bay: three bedrooms, a wood stove and a terrace that faces the water.',
    image: 'sw-living',
    // The page opens on its drawing, so the living room stays in the gallery.
    galleryKeepsImage: true,
    card: ['5', '3', '1'],
    price: 'Quoted for your dates',
    priceNote: 'The owner replies with the price',
    status: '',
    facts: [['Sleeps', '5 guests'], ['Bedrooms', '3'], ['Bathrooms', '1'], ['Dogs', 'Up to two'], ['Parking', 'One car']],
    gallery: [
      ['sw-living', 'The living room, with the wood stove'],
      ['sw-kitchen', 'The kitchen'],
      ['sw-dining', 'The dining table, which seats six'],
      ['sw-bedroom-main', 'The main bedroom'],
      ['sw-bedroom-twin', 'The twin bedroom'],
      ['sw-bedroom-attic', 'The attic bedroom'],
      ['sw-bathroom', 'The bathroom, with its roll-top bath']
    ],
    particulars: [
      ['Who sleeps where', 'Main bedroom', 'A double bed: sleeps 2'],
      ['Who sleeps where', 'Twin bedroom', 'Two single beds: sleeps 2'],
      ['Who sleeps where', 'Attic bedroom', 'A single bed under the eaves: sleeps 1'],
      ['Who sleeps where', 'Bathroom', 'One, with a roll-top bath'],
      ['What is provided', 'Beds made, towels', 'A bath towel each; bring beach towels'],
      ['What is provided', 'Wood stove', 'With a basket of logs'],
      ['What is provided', 'Kitchen', 'Oven, hob and dishwasher'],
      ['What is provided', 'Wi-Fi', 'The phone signal is patchy'],
      ['Arriving', 'Check-in from 4pm', 'Check-out by 10am'],
      ['Arriving', 'Key safe', 'The owner sends the code before you travel'],
      ['Arriving', 'Dogs', 'Up to two, not upstairs or on the furniture'],
      ['Arriving', 'Steps', 'At the front door, and a steep stair to the attic']
    ],
    extra: { rule: 'Dogs downstairs, please.', ruleNote: 'Up to two, and off the furniture. For the rest of you: three bedrooms, a wood stove and a terrace that faces the water.', drawing: { assetId: sampleRef('sw-dogs'), alt: 'Two dogs sitting at the foot of a steep wooden stair, looking up it' } },
    body: [
      'Seaward Cottage sits on a grassy headland, a few minutes’ walk from a pebble bay. The front door opens onto a living room with a wood stove, and the kitchen, dining table and terrace all face the sea.',
      'The three bedrooms sleep five: a double, a twin and a single under the eaves. There is one bathroom, with a roll-top bath.'
    ]
  },
  0
);

export const SEAWARD_COTTAGE_KIT: SiteKit = siteKit(
  {
    id: 'seaward-cottage',
    name: 'Seaward Cottage',
    description: 'For one holiday cottage, villa or self-catering rental: it opens on the whole cottage cut open with each room named, then the rooms bed by bed, grouped amenities, a gallery, an area guide, FAQs and an enquire-about-dates page (no live calendar).',
    siteTypes: ['hospitality'],
    tags: ['holiday cottage', 'holiday rental', 'holiday let', 'self-catering', 'vacation rental', 'short-term rental', 'villa', 'beach house'],
    sampleSiteName: 'Seaward Cottage',
    siteDescription: '{siteName} is a holiday cottage above a pebble bay. See the rooms, what it has and how to ask about dates.',
    variation: 'coastal',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/' }, (b) => [
        // The whole cottage at once, its front wall away: who sleeps where, what is in each room, and where the dogs stay.
        b.place('stay.cutaway', {
          heading: 'Sleeps five, and two dogs',
          headingLevel: 'h1',
          lead: 'A whitewashed holiday cottage above a pebble bay, with a wood stove for the evenings.',
          // The header's own action asks about dates on every screen, so the opening leads to the rooms and the pictures.
          primaryLabel: 'See the rooms',
          primaryLink: pageLink('accommodation'),
          secondaryLabel: 'Look around',
          secondaryLink: pageLink('gallery'),
          note: '',
          image: sampleImage('sw-house'),
          rooms: [
            { id: 'r1', name: 'Living room', text: 'A wood stove and a window seat', width: 31.5 },
            { id: 'r2', name: 'Kitchen', text: 'Small, and well equipped', width: 20.5 },
            { id: 'r3', name: 'Main bedroom', text: 'One double bed', width: 20 },
            { id: 'r4', name: 'Twin and attic', text: 'Two singles, and a single up the stair', width: 28 }
          ]
        }),
        // Then the place itself, from outside, with the sea beside it.
        b.place('hero.panorama', {
          eyebrow: '', heading: 'Wake to the sound of the sea', headingLevel: 'h2', lead: 'The bay is three minutes from the door. Dates are by enquiry: the owner replies with what is free and the price.',
          image: sampleImage('sw-hero'), primaryLabel: '', primaryLink: NONE, secondaryLabel: '', secondaryLink: NONE, note: '', facts: []
        }, { variant: { layout: 'panel-flush', tone: 'muted' } }),
        b.place('content.media', {
          eyebrow: 'The cottage',
          heading: 'Low ceilings and a window seat above the bay',
          body: ['The cottage is old and the rooms are small, which is much of its charm. Every window frames the garden, the headland or the water.', 'The living room has a wood stove and a window seat. The kitchen is compact and well equipped, and the terrace is sheltered from the wind.'],
          points: [{ text: 'Sleeps five in three bedrooms' }, { text: 'Wood stove, logs provided' }, { text: 'Two dogs welcome' }],
          image: sampleImage('sw-living'), actionLabel: 'See every room', actionLink: pageLink('accommodation'), linkLabel: '', link: NONE
        }, { variant: { layout: 'media-end' } }),
        b.place('media.gallery', { eyebrow: '', heading: 'A look around', lead: '', images: [g('sw-bedroom-main', 'The main bedroom'), g('sw-kitchen', 'The kitchen'), g('sw-garden', 'The garden')] }),
        b.place('area.guide', {
          eyebrow: 'Nearby', heading: 'From the front door', headingLevel: 'h2', lead: '',
          items: [
            { id: 'n1', name: 'The pebble bay', kind: 'Beach', distance: '3 min walk', text: 'A sheltered bay with a stream running onto the pebbles.', link: NONE },
            { id: 'n2', name: 'The harbour village', kind: 'Food', distance: '15 min walk', text: 'A pub, a bakery and a fish counter near the quay.', link: NONE },
            { id: 'n3', name: 'The market town', kind: 'Town', distance: '25 min by car', text: 'A supermarket, a pharmacy and a station.', link: NONE }
          ],
          note: 'Times are approximate, from the front door.'
        }, { variant: { tone: 'muted' } }),
        b.place('faq.list', {
          eyebrow: 'Practical', heading: 'Arriving and staying', headingLevel: 'h2',
          lead: 'Arrive from 4pm and leave by 10am. There are steps at the front door and a steep stair to the attic bedroom.',
          items: [
            { id: 'q1', question: 'How do we get in?', answer: ['The key is in a key safe by the door. The owner sends you the code before you travel.'] },
            { id: 'q2', question: 'Are dogs welcome?', answer: ['Up to two well-behaved dogs are welcome. They are not allowed upstairs or on the furniture.'] },
            { id: 'q3', question: 'Is there parking?', answer: ['There is room for one car beside the cottage and more in the lane.'] }
          ],
          structuredData: false
        }),
        b.place('booking.panel', {
          eyebrow: 'Stay here',
          heading: 'Ask the owner about your dates',
          lead: 'Write with the dates you have in mind, who is coming and any dogs.',
          primaryLabel: 'Ask about dates', primaryLink: pageLink('book'), secondaryLabel: '',
          details: [{ id: 'd1', label: 'The owner replies', value: 'With what is free and the price for those dates' }, { id: 'd2', label: 'Booked', value: 'Only once you have both agreed the terms' }],
          phone: '+44 1632 960245', email: 'owner@seawardcottage.example', note: 'An enquiry is not a reservation.'
        })
      ]),
      kitPage({ key: 'accommodation', title: 'Accommodation', route: '/accommodation/', description: 'The rooms at {siteName}, bed by bed.' }, (b) => [
        // The beds themselves answer the question a family asks first; each room's photograph stands under its own bed.
        b.place('stay.beds', {
          heading: 'Who’s sleeping where?', headingLevel: 'h1', lead: 'Five people, in three bedrooms. The beds are made up when you arrive.',
          rooms: [
            { id: 's1', title: 'Main bedroom', beds: 'One double bed', text: 'There is a lamp on each side, and the window looks out to sea.', size: 145, drawing: sampleImage('sw-bed-double'), photo: sampleImage('sw-bedroom-main') },
            { id: 's2', title: 'Twin bedroom', beds: 'Two single beds', text: 'They share a bedside table and a view of the bay.', size: 200, drawing: sampleImage('sw-bed-twin'), photo: sampleImage('sw-bedroom-twin') },
            { id: 's3', title: 'Attic bedroom', beds: 'One single bed', text: 'It is under the eaves, up a steep stair. A door opens onto the garden path behind the cottage.', size: 103, drawing: sampleImage('sw-bed-single'), photo: sampleImage('sw-bedroom-attic') }
          ],
          note: 'There is one bathroom between you, with a roll-top bath. We leave a bath towel each, so please bring your own for the beach.'
        }),
        // Then the one room where all five are together.
        b.place('content.media', {
          eyebrow: '', heading: 'The table seats six, so there is a chair to spare', headingLevel: 'h2',
          body: ['The kitchen is small and well equipped, with an oven and hob, a farmhouse sink and a dishwasher for afterwards. There are pots, pans and crockery for six.', 'In the living room there is a wood stove, a linen sofa and a window seat looking at the sea.'],
          points: [], image: sampleImage('sw-dining'), caption: '', actionLabel: '', actionLink: NONE, linkLabel: 'See the kitchen and the living room', link: pageLink('gallery')
        }),
        b.place('booking.panel', { eyebrow: '', heading: 'Tell the owner your dates', lead: 'Write with the dates you have in mind. The owner replies with what is free and the price.', primaryLabel: 'Ask about dates', primaryLink: pageLink('book'), secondaryLabel: '', details: [], phone: '', email: '', note: 'An enquiry is not a reservation.' })
      ]),
      kitPage({ key: 'gallery', title: 'Gallery', route: '/gallery/', description: 'Pictures of {siteName}, inside and out.' }, (b) => [
        // The sea-glass panel beside the front door, then through the house a row at a time: the rooms downstairs, the three
        // bedrooms, and the bathroom, the garden and the headland. One picture of each, so no view comes twice.
        b.place('media.gallery', {
          eyebrow: 'Gallery', heading: 'Inside and out', headingLevel: 'h1', lead: 'The front door, every room, the garden and the headland.',
          images: [g('sw-exterior', 'The front door'), g('sw-living', 'The living room'), g('sw-kitchen', 'The kitchen'), g('sw-dining', 'The dining table'), g('sw-bedroom-main', 'Main bedroom'), g('sw-bedroom-twin', 'Twin bedroom'), g('sw-bedroom-attic', 'Attic bedroom'), g('sw-bathroom', 'The bathroom'), g('sw-garden', 'The garden'), g('sw-view', 'The path to the headland')]
        }, { variant: { layout: 'panel' } }),
        b.place('booking.panel', { eyebrow: '', heading: 'Tell the owner your dates', lead: 'Write with the dates you have in mind, who is coming and any dogs. The owner replies with what is free and the price.', primaryLabel: 'Ask about dates', primaryLink: pageLink('book'), secondaryLabel: 'See every room', secondaryLink: pageLink('accommodation'), details: [], phone: '', email: '', note: 'An enquiry is not a reservation.' })
      ]),
      kitPage({ key: 'amenities', title: 'Amenities', route: '/amenities/', description: 'What {siteName} has, grouped by room and by need.' }, (b) => [
        // The one thing people forget, as large as it deserves, over a shelf of what they need not pack.
        b.place('stay.shelf', {
          heading: 'Bring beach towels', headingLevel: 'h1',
          lead: 'And boots, if you mean to walk: the coast path starts at the gate. The rest is here.',
          image: sampleImage('sw-bring'), shelf: sampleImage('sw-shelf')
        }),
        b.place('features.grid', {
          eyebrow: '', heading: '', headingLevel: 'h2', lead: '', showIcons: false,
          items: [
            { id: 'm1', icon: 'chef-hat', image: { assetId: null, alt: '' }, group: 'Kitchen and dining', title: 'Oven and hob', description: '', linkLabel: '', link: NONE },
            { id: 'm2', icon: 'sparkles', image: { assetId: null, alt: '' }, group: 'Kitchen and dining', title: 'Dishwasher', description: '', linkLabel: '', link: NONE },
            { id: 'm3', icon: 'snowflake', image: { assetId: null, alt: '' }, group: 'Kitchen and dining', title: 'Fridge-freezer', description: '', linkLabel: '', link: NONE },
            { id: 'm4', icon: 'coffee', image: { assetId: null, alt: '' }, group: 'Kitchen and dining', title: 'Kettle, toaster and cafetière', description: '', linkLabel: '', link: NONE },
            { id: 'm5', icon: 'utensils', image: { assetId: null, alt: '' }, group: 'Kitchen and dining', title: 'Pots and pans, and crockery for six', description: '', linkLabel: '', link: NONE },
            { id: 'm6', icon: 'flame', image: { assetId: null, alt: '' }, group: 'Comfort', title: 'Wood stove', description: 'Logs are provided.', linkLabel: '', link: NONE },
            { id: 'm7', icon: 'thermometer', image: { assetId: null, alt: '' }, group: 'Comfort', title: 'Central heating', description: '', linkLabel: '', link: NONE },
            { id: 'm8', icon: 'bed', image: { assetId: null, alt: '' }, group: 'Comfort', title: 'Bed linen and bath towels', description: '', linkLabel: '', link: NONE },
            { id: 'm9', icon: 'wifi', image: { assetId: null, alt: '' }, group: 'Comfort', title: 'Wi-Fi', description: '', linkLabel: '', link: NONE },
            { id: 'm10', icon: 'wind', image: { assetId: null, alt: '' }, group: 'Comfort', title: 'Hairdryer', description: '', linkLabel: '', link: NONE },
            { id: 'm11', icon: 'sun', image: { assetId: null, alt: '' }, group: 'Outdoors', title: 'Sheltered terrace', description: 'A table and chairs facing the sea.', linkLabel: '', link: NONE },
            { id: 'm12', icon: 'trees', image: { assetId: null, alt: '' }, group: 'Outdoors', title: 'Small enclosed garden', description: '', linkLabel: '', link: NONE },
            { id: 'm13', icon: 'car', image: { assetId: null, alt: '' }, group: 'Outdoors', title: 'Parking for one car', description: 'More room in the lane.', linkLabel: '', link: NONE },
            { id: 'm14', icon: 'footprints', image: { assetId: null, alt: '' }, group: 'Outdoors', title: 'Coast path from the gate', description: '', linkLabel: '', link: NONE }
          ]
        }, { variant: { layout: 'default' } }),
        b.place('notice.status', { kind: 'owner', label: 'Accessibility', text: 'The cottage has steps at the front door and a steep stair to the attic room. It is not suitable for wheelchair users. Ask the owner for details.', updated: '', linkLabel: 'Ask the owner', link: pageLink('book') }),
        b.place('booking.panel', { eyebrow: '', heading: 'Tell the owner your dates', lead: 'Write with the dates you have in mind, who is coming and any dogs. The owner replies with what is free and the price.', primaryLabel: 'Ask about dates', primaryLink: pageLink('book'), secondaryLabel: '', details: [], phone: '', email: '', note: 'An enquiry is not a reservation.' })
      ]),
      kitPage({ key: 'area-guide', title: 'Area guide', route: '/area-guide/', description: 'What is near {siteName}, with the owner’s distances.' }, (b) => [
        // Each place stands as far across the page as it is from the cottage door.
        b.place('area.guide', {
          eyebrow: '', heading: 'Leave the car', headingLevel: 'h1', lead: 'You only need it for the last of these.',
          items: [
            { id: 'n3', name: 'The coast path', kind: 'Walk', distance: 'From the gate', text: 'The path runs along the headland in both directions.', link: NONE, across: 0 },
            { id: 'n1', name: 'The pebble bay', kind: 'Beach', distance: '3 min walk', text: 'A sheltered bay with a stream running onto the pebbles. Swimming is at your own risk.', link: NONE, across: 15 },
            { id: 'n2', name: 'The harbour village', kind: 'Food', distance: '15 min walk', text: 'A pub, a bakery and a fish counter near the quay.', link: NONE, across: 55 },
            { id: 'n4', name: 'The village shop', kind: 'Essentials', distance: '15 min walk', text: 'Groceries, newspapers and a post box.', link: NONE, across: 55 },
            { id: 'n5', name: 'The market town', kind: 'Town', distance: '25 min by car', text: 'A supermarket, a pharmacy and a station.', link: NONE, across: 100 }
          ],
          note: 'Times are approximate, from the front door.'
        }, { variant: { layout: 'across' } }),
        b.place('media.gallery', { eyebrow: '', heading: '', lead: '', images: [g('sw-view', 'The coast path, and the way home')] }),
        b.place('booking.panel', { eyebrow: '', heading: 'Tell the owner your dates', lead: 'Write with the dates you have in mind, who is coming and any dogs. The owner replies with what is free and the price.', primaryLabel: 'Ask about dates', primaryLink: pageLink('book'), secondaryLabel: '', details: [], phone: '', email: '', note: 'An enquiry is not a reservation.' })
      ]),
      kitPage({ key: 'faqs', title: 'FAQs', route: '/faqs/', description: 'Answers about arriving, dogs, bedding and what to bring at {siteName}.' }, (b) => [
        // The one answer that decides a stay for some guests, said first and shown in the bay's own pebbles.
        b.place('hero.panorama', {
          eyebrow: '', heading: 'Will my phone work?', headingLevel: 'h1', lead: 'The signal is patchy. There is Wi-Fi throughout the cottage.',
          image: sampleImage('sw-signal'), primaryLabel: '', secondaryLabel: '', note: ''
        }, { variant: { layout: 'inside' } }),
        b.place('faq.list', {
          eyebrow: '', heading: 'What else guests ask', headingLevel: 'h2', lead: '',
          items: [
            { id: 'q1', question: 'When can we arrive and leave?', answer: ['Check-in is from 4pm and check-out is by 10am. The key is in a key safe and the owner sends you the code before you travel.'] },
            { id: 'q2', question: 'Are bed linen and towels provided?', answer: ['Yes. The beds are made for you and each guest has a bath towel. Please bring beach towels.'] },
            { id: 'q3', question: 'Are dogs welcome?', answer: ['Up to two well-behaved dogs are welcome. They are not allowed upstairs or on the furniture.'] },
            { id: 'q4', question: 'Is there parking?', answer: ['There is room for one car beside the cottage and more in the lane.'] },
            { id: 'q6', question: 'Can the cottage take a cot or a high chair?', answer: ['Yes. Ask when you enquire and the owner will put them in place.'] },
            { id: 'q7', question: 'Is the cottage suitable for people who cannot manage steps?', answer: ['There are steps at the front door and a steep stair to the attic. Ask the owner about the layout before you make plans.'] },
            { id: 'q8', question: 'How do I book?', answer: ['Send an enquiry from the Ask about dates page. The owner replies with dates and the price, and confirms the booking once you agree the terms.'] }
          ],
          structuredData: true
        }, { variant: { layout: 'pairs' } }),
        b.place('booking.panel', { eyebrow: '', heading: 'Tell the owner your dates', lead: 'Write with the dates you have in mind, who is coming and any dogs. The owner replies with what is free and the price.', primaryLabel: 'Ask about dates', primaryLink: pageLink('book'), secondaryLabel: '', details: [], phone: '', email: '', note: 'An enquiry is not a reservation.' })
      ]),
      kitPage({ key: 'book', title: 'Ask about dates', route: '/book/', description: 'Ask the owner of {siteName} about dates.' }, (b) => [
        b.place('contact.form', {
          eyebrow: 'Dates',
          heading: 'Ask about dates',
          headingLevel: 'h1',
          lead: 'Send the dates you have in mind. This is an enquiry, not a reservation: the owner replies with what is free and the price, and confirms once you agree.',
          routesHeading: 'Ring or write to the owner',
          routes: [
            { id: 'r1', icon: 'phone', label: 'Phone', value: '+44 1632 960245', link: { type: 'tel', target: '+441632960245' } },
            { id: 'r2', icon: 'mail', label: 'Email, usually same day', value: 'owner@seawardcottage.example', link: { type: 'email', target: 'owner@seawardcottage.example' } }
          ],
          nextHeading: 'From here to the key',
          next: [
            { id: 'n1', title: 'The owner replies', text: 'Usually the same day, with whether your nights are free and what they cost.' },
            { id: 'n2', title: 'You decide', text: 'Nothing is held until we have agreed the dates.' },
            { id: 'n3', title: 'The owner confirms', text: 'By email, with the code for the key safe.' }
          ],
          optionalLabel: 'optional',
          setupNote: 'You can call or email us directly.',
          privacyNotice: ['We use your details to check the dates and reply about the cottage. Please leave payment details out of your message.'],
          fields: [
            { id: 'f1', label: 'Your name', name: 'name', type: 'text', required: true, placeholder: '', hint: '' },
            { id: 'f2', label: 'Email', name: 'email', type: 'email', required: true, placeholder: '', hint: '' },
            { id: 'f3', label: 'Arrival', name: 'arrival', type: 'date', required: true, placeholder: '', hint: '', minDate: 'today' },
            { id: 'f4', label: 'Departure', name: 'departure', type: 'date', required: true, placeholder: '', hint: '', minDate: 'today', after: 'arrival', afterMessage: 'Choose a departure after your arrival.' },
            { id: 'f5', label: 'Guests', name: 'guests', type: 'number', required: true, placeholder: '', hint: 'Up to 5', minNumber: '1', maxNumber: '5', wholeNumbers: true },
            { id: 'f7', label: 'Telephone', name: 'phone', type: 'tel', required: false, placeholder: '', hint: 'If you would like a call back' },
            { id: 'f6', label: 'Message', name: 'message', type: 'textarea', required: false, placeholder: '', hint: 'Dogs, a cot, or anything else' }
          ],
          endpoint: '', accessKey: '', submitLabel: 'Send enquiry', successMessage: 'Thank you. The owner will reply with dates and the price. This is not yet a reservation.', errorMessage: 'Sorry, your enquiry was not sent. Please try again.'
        }, { variant: { layout: 'panel' } })
      ])
    ],
    collections: [
      {
        key: 'cottage',
        settings: {
          name: 'The cottage',
          singularName: 'Cottage',
          route: '/cottage/',
          kind: 'structured',
          pages: { detail: true, archive: false },
          cardFields: RECORD_FACTS,
          fields: listingFields(['Sleeps', 'Bedrooms', 'Bathrooms'], {
            rule: { type: 'string', label: 'House rule', default: '', description: 'The one rule guests will remember, set large at the top of the page. With none, the name is set large instead.' },
            ruleNote: { type: 'string', label: 'Under the rule', default: '', description: 'A sentence under the house rule.' },
            drawing: { type: 'image', label: 'Cut-out picture', default: NO_PICTURE, description: 'A picture of the rule on a transparent ground. With none, the featured picture stands there.' },
            ...contactFields('+44 1632 960245', 'owner@seawardcottage.example')
          })
        },
        entryLayout: 'rental',
        entries: [COTTAGE]
      }
    ]
  },
  {
    header: (b) => [
      b.place('shell.header', {
        siteName: '{siteName}',
        links: [
          { id: 'h1', label: 'Accommodation', link: pageLink('accommodation'), sub: false },
          { id: 'h2', label: 'Gallery', link: pageLink('gallery'), sub: false },
          { id: 'h3', label: 'Amenities', link: pageLink('amenities'), sub: false },
          { id: 'h4', label: 'Area guide', link: pageLink('area-guide'), sub: false },
          { id: 'h5', label: 'FAQs', link: pageLink('faqs'), sub: false }
        ],
        ctaLabel: 'Ask about dates',
        ctaLink: pageLink('book')
      })
    ],
    footer: (b) => [
      b.place('shell.footer', {
        siteName: '{siteName}',
        tagline: 'A holiday cottage above a pebble bay.',
        links: [
          { id: 'f1', label: 'Accommodation', link: pageLink('accommodation'), column: '1' },
          { id: 'f6', label: 'Gallery', link: pageLink('gallery'), column: '1' },
          { id: 'f2', label: 'Amenities', link: pageLink('amenities'), column: '1' },
          { id: 'f3', label: 'Area guide', link: pageLink('area-guide'), column: '1' },
          { id: 'f4', label: 'FAQs', link: pageLink('faqs'), column: '1' },
          { id: 'f5', label: 'Ask about dates', link: pageLink('book'), column: '1' }
        ],
        contactHeading: 'Contact',
        contact: [
          { id: 'c1', label: 'owner@seawardcottage.example', link: { type: 'email', target: 'owner@seawardcottage.example' } },
          { id: 'c2', label: '+44 1632 960245', link: { type: 'tel', target: '+441632960245' } },
          { id: 'c3', label: 'The Headland, Pebble Bay', link: { type: 'none', target: '' } }
        ],
        copyright: '© {year} {siteName}.'
      })
    ]
  }
);
