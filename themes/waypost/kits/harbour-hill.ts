/**
 * The Harbour & Hill Property kit: a small independent estate agent (fictional) in a harbour town and the hills above it.
 * Home leads with one property and an index of others, then the areas it covers; Properties lists all six with price, area, type, size and
 * status on every card (a sold property stays, plainly marked); each property has a page with its facts, floorplan and
 * pictures and a request to view; Sell with us explains four steps; Team introduces the two agents; Contact is the
 * request to view or to talk about selling.
 *
 * Route plan: / · /properties/ Properties (a page listing the `properties` collection) · /properties/<property>/ each
 * property · /sell/ Sell with us · /team/ · /contact/ Contact (key `book`: every property's viewing button goes there).
 * It is not a feed: no "new" or "just listed" claim is made, and every price is illustrative.
 */
import type { SiteKit } from '@catalogue/content';
import { kitPage, pageLink, sampleImage, sampleRef, siteKit } from '@catalogue/content-dsl';
import { listFrom, listing, listingFields, pictures, planList, contactFields, entryLink, RECORD_FACTS } from './shared';

const NONE = { type: 'none', target: '' };
const NO_PICTURE = { assetId: null, alt: '' };
const NOTE = 'Illustrative guide price';

/**
 * Where a home stands on Home's drawing of the town, kept on its entry with its price so the map never holds a copy of
 * either: `across` and `down` are the foot of its post (percentages of the picture), `away` names it under the picture
 * instead, and `status` shows its status (Under offer) on the map in place of its price.
 */
const onMap = (across: number, down: number, opts: { away?: boolean; status?: boolean } = {}) => ({
  showOnHomeMap: true,
  mapAcross: across,
  mapDown: down,
  mapAway: opts.away ?? false,
  showStatusOnMap: opts.status ?? false
});

/** How a home on the town reads its entry. */
const MAP_FIELDS = {
  name: 'title',
  price: 'field.price',
  status: 'field.status',
  showStatus: 'field.showStatusOnMap',
  link: 'entryLink',
  across: 'field.mapAcross',
  down: 'field.mapDown',
  away: 'field.mapAway'
};

/** The homes the opening shows, named so its links lead to their pages. */
const ID = {
  quayCottage: 'en_hhquaycottage',
  hillsideVilla: 'en_hhhillsidevilla',
  millHouse: 'en_hhmillhouse',
  orchardHouse: 'en_hhorchardhouse',
  harbourApartment: 'en_hhharbourapartment'
};

const PROPERTIES = [
  listing(
    {
      title: 'Quay Cottage',
      slug: 'quay-cottage',
      entryId: ID.quayCottage,
      particulars: [
        ['', 'Faces the harbour', 'One of a short terrace of fishermen’s houses'],
        ['', 'Sitting room with a fireplace', 'And beams overhead'],
        ['', 'Small kitchen'],
        ['', 'Two bedrooms and a bathroom', 'Upstairs'],
        ['', 'No parking at the house', 'A public car park is a two-minute walk away']
      ],
      kicker: 'Harbour, terraced cottage',
      excerpt: 'A stone cottage on the quay with a blue front door and a view of the boats.',
      image: 'hh-p1-1',
      card: ['2', '1', '82 m²', 'Freehold'],
      price: '£395,000',
      priceNote: NOTE,
      status: 'Available',
      facts: [['Type', 'Terraced cottage'], ['Bedrooms', '2'], ['Bathrooms', '1'], ['Floor area', '82 m²'], ['Tenure', 'Freehold']],
      gallery: ['hh-p1-1', ['hh-p1-2', 'The sitting room, beams and all'], ['hh-p1-3', 'The kitchen is small, and looks over the harbour']],
      extra: { action: 'Request a viewing', ...onMap(40.4, 61) },
      body: ['Quay Cottage is one of a short terrace of fishermen’s houses facing the harbour. The ground floor has a sitting room with a fireplace. The kitchen is small, and looks over the harbour. Two bedrooms and a bathroom are upstairs.', 'There is no parking at the house. The public car park is a two-minute walk away.']
    },
    4
  ),
  listing(
    {
      title: 'Hillside Villa',
      slug: 'hillside-villa',
      entryId: ID.hillsideVilla,
      particulars: [
        ['', 'Mature garden', 'At the top of the hill'],
        ['', 'Gravel drive', 'Space for two cars'],
        ['', 'Long kitchen and dining room', 'Opening through garden doors'],
        ['', 'Principal bedroom with a bay window', 'Over the hill gardens'],
        ['', 'En-suite to the main bedroom']
      ],
      kicker: 'Hill, detached house',
      excerpt: 'A detached stone villa at the top of a tree-lined hill, built around one long kitchen.',
      image: 'hh-p2-1',
      card: ['4', '2', '188 m²', 'Freehold'],
      price: '£925,000',
      priceNote: NOTE,
      status: 'Available',
      facts: [['Type', 'Detached house'], ['Bedrooms', '4'], ['Bathrooms', '2 and a WC'], ['Floor area', '188 m²'], ['Tenure', 'Freehold']],
      gallery: ['hh-p2-1', ['hh-p2-2', 'One long kitchen, with the garden past its doors'], ['hh-p2-3', 'The bay window in the principal bedroom']],
      body: ['Hillside Villa stands in a mature garden at the top of the hill, with a gravel drive and space for two cars. The ground floor is built around a long kitchen and dining room that opens through garden doors.', 'The principal bedroom has a bay window over the hill gardens. The floorplan below shows every room on both floors.'],
      extra: { action: 'Request a viewing', ...onMap(74, 37), plans: pictures([
          ['hh-plan-p2-g', 'Ground floor', 'The hall leads to the kitchen and diner, the sitting room, a study, a utility room and a WC.'],
          ['hh-plan-p2-f', 'First floor', 'The main bedroom with its en-suite, three more bedrooms, the bathroom and a linen store off the landing.']
        ]) }
    },
    1
  ),
  listing(
    {
      title: 'Harbour Apartment',
      slug: 'harbour-apartment',
      entryId: ID.harbourApartment,
      particulars: [
        ['', 'Open-plan living room'],
        ['', 'Balcony over the harbour'],
        ['', 'Lift and secure entry']
      ],
      kicker: 'Harbour, apartment',
      excerpt: 'Two bedrooms, a lift, and a balcony over the harbour.',
      image: 'hh-p3-1',
      card: ['2', '1', '74 m²', 'Leasehold'],
      price: '£340,000',
      priceNote: NOTE,
      status: 'Under offer',
      facts: [['Type', 'Apartment'], ['Bedrooms', '2'], ['Bathrooms', '1'], ['Floor area', '74 m²'], ['Tenure', 'Leasehold']],
      gallery: ['hh-p3-1', ['hh-p3-2', 'The living room, with the harbour past the balcony']],
      extra: { action: 'Request a viewing', ...onMap(64, 57, { status: true }) },
      body: ['An open-plan living room opens to a balcony that looks over the harbour. The building has a lift and secure entry.']
    },
    5
  ),
  listing(
    {
      title: 'Mill House',
      slug: 'mill-house',
      entryId: ID.millHouse,
      particulars: [
        ['', 'Arched windows and beams', 'Kept from the mill'],
        ['', 'Double-height living space', 'With a stone fireplace'],
        ['', 'Bedrooms that look onto the stream']
      ],
      kicker: 'Village, converted mill',
      excerpt: 'A stone mill beside a stream. You cross a short bridge to reach it.',
      image: 'hh-p4-1',
      card: ['5', '3', '240 m²', 'Freehold'],
      price: '£1,150,000',
      priceNote: NOTE,
      status: 'Available',
      facts: [['Type', 'Converted mill'], ['Bedrooms', '5'], ['Bathrooms', '3'], ['Floor area', '240 m²'], ['Tenure', 'Freehold']],
      gallery: ['hh-p4-1', ['hh-p4-2', 'Two floors high, with books up on the gallery'], ['hh-p4-3', 'The stream again, from a bedroom']],
      extra: { action: 'Request a viewing', ...onMap(0, 0, { away: true }) },
      body: ['The mill keeps its arched windows and its beams. The living space rises through two floors, and the bedrooms look onto the stream.']
    },
    2
  ),
  listing(
    {
      title: 'Orchard House',
      slug: 'orchard-house',
      entryId: ID.orchardHouse,
      particulars: [
        ['', 'All on one level'],
        ['', 'Open-plan kitchen and living space', 'Looking to the orchard'],
        ['', 'Sliding doors to the orchard'],
        ['', 'Green roof']
      ],
      kicker: 'Hill, contemporary house',
      excerpt: 'A single-storey house under a green roof, with sliding doors to the orchard.',
      image: 'hh-p6-1',
      card: ['3', '2', '165 m²', 'Freehold'],
      price: '£780,000',
      priceNote: NOTE,
      status: 'Available',
      facts: [['Type', 'Detached bungalow'], ['Bedrooms', '3'], ['Bathrooms', '2'], ['Floor area', '165 m²'], ['Tenure', 'Freehold']],
      gallery: ['hh-p6-1', ['hh-p6-2', 'The kitchen and living space, looking to the orchard'], ['hh-p6-3', 'A bedroom that opens onto gravel']],
      extra: { action: 'Request a viewing', ...onMap(87, 24.5) },
      body: ['Orchard House is on one level, with an open-plan kitchen and living space that looks to the orchard.']
    },
    0
  ),
  listing(
    {
      title: 'Chapel Row',
      slug: 'chapel-row',
      particulars: [
        ['', 'Bright kitchen'],
        ['', 'Small yard behind']
      ],
      kicker: 'Village, terraced house',
      excerpt: 'A bright three-bedroom terrace on a sloping street, with a small yard behind.',
      image: 'hh-p5-1',
      card: ['3', '1', '110 m²', 'Freehold'],
      price: '',
      priceNote: '',
      status: 'Sold',
      facts: [['Type', 'Terraced house'], ['Bedrooms', '3'], ['Bathrooms', '1'], ['Floor area', '110 m²'], ['Tenure', 'Freehold']],
      gallery: ['hh-p5-1', ['hh-p5-2', 'The kitchen, with the yard past the back door'], ['hh-p5-3', 'A bedroom with a sash window']],
      extra: { action: 'Ask about similar homes', closeLead: 'This home has sold. Tell us what you are looking for and an agent will send details of homes like it as they come to market.' },
      body: ['A three-bedroom terrace with a bright kitchen and a small yard. It has sold, and stays listed so buyers can see the kind of home the street offers.']
    },
    3
  )
];

export const HARBOUR_HILL_KIT: SiteKit = siteKit(
  {
    id: 'harbour-hill',
    name: 'Harbour & Hill Property',
    description: 'For an independent estate agent: it opens on the whole town with a price on each home for sale in it, then the areas and properties with guide price, status (available, under offer, sold) and floorplans, a selling guide, the agents and a viewing request page.',
    siteTypes: ['business'],
    tags: ['estate agent', 'real estate', 'realtor', 'property for sale', 'homes for sale', 'property listings', 'valuation', 'floorplans'],
    sampleSiteName: 'Harbour & Hill Property',
    siteDescription: '{siteName} is an independent estate agent for the harbour, the hill and the village. See the properties and book a viewing.',
    variation: 'city',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/' }, (b) => [
        // The town they sell, whole, and a price on each home for sale in it: where a house is, before what it is.
        // Each home stands where its entry says, with the entry's own price or status, so a price is typed once.
        listFrom(b, b.place('hero.town', {
          heading: 'Homes by the harbour and hill',
          headingLevel: 'h1',
          lead: 'A few at a time, on streets we know.',
          primaryLabel: 'See all six properties',
          primaryLink: pageLink('properties'),
          secondaryLabel: 'Ask for a valuation',
          secondaryLink: pageLink('book'),
          image: sampleImage('hh-town'),
          awayLabel: 'And inland, in the village:',
          note: 'Guide prices are illustrative.'
        }), 'properties', {
          prop: 'homes',
          fields: MAP_FIELDS,
          where: [{ field: 'field.showOnHomeMap', op: 'eq', value: true }],
          sort: [{ field: 'field.mapAway' }, { field: 'field.mapAcross' }]
        }),
        // Through the door of the home that is not in the picture: its one great room, as large as the page allows.
        b.place('hero.split', {
          eyebrow: 'Inside Mill House', heading: 'One room, two floors high', headingLevel: 'h2',
          lead: 'The mill keeps its beams and its tall windows. Below them are a stone fireplace and a stove; above, a gallery of books.',
          image: sampleImage('hh-p4-2'), primaryLabel: 'See Mill House', primaryLink: entryLink(ID.millHouse), secondaryLabel: ''
        }, { variant: { tone: 'inverse', layout: 'media-start' }, overrides: { container: { base: { 'var:copyShare': 4 } }, figure: { base: { aspectRatio: '4/3' } } } }),
        // The areas stand as large as the homes: where a house is matters as much as what it is.
        b.place('listing.cards', {
          eyebrow: 'The areas', heading: 'Know the street before you view it', headingLevel: 'h2', lead: 'Each property page says which area it is in.', columns: '3', cardCue: '',
          factLabel1: '', factLabel2: '', factLabel3: '', factLabel4: '',
          items: [
            { id: 'ar1', image: sampleImage('hh-area-harbour'), title: 'Harbour', summary: 'Quayside cottages and modern apartments within a short walk of the boats.', link: NONE },
            { id: 'ar2', image: sampleImage('hh-area-hill'), title: 'Hill', summary: 'Tree-lined streets, larger gardens and views over the town.', link: NONE },
            { id: 'ar3', image: sampleImage('hh-area-village'), title: 'Village', summary: 'A green, a church and a stream, ten minutes inland.', link: NONE }
          ]
        }),
        b.place('team.grid', {
          eyebrow: 'The agents',
          heading: 'Two agents, one office on the quay',
          headingLevel: 'h2',
          lead: 'You deal with the same person from the first viewing to completion, whether you are buying or selling.',
          people: [
            { id: 'p1', portrait: sampleImage('hh-agent-1'), name: 'Imogen Raine', role: 'Senior agent, harbour and hill', bio: 'Imogen looks after homes on the quay and the hill, and shows most of them herself.', link: NONE },
            { id: 'p2', portrait: sampleImage('hh-agent-2'), name: 'Callum Ashdown', role: 'Agent, village and valuations', bio: 'Callum looks after the village and visits new sellers to value their homes.', link: NONE }
          ]
        }, { variant: { tone: 'muted' } }),
        // For sellers, the street itself; the four steps of a sale are the Sell page's.
        b.place('hero.panorama', {
          eyebrow: 'Selling with us', heading: 'Is yours one of these doors?', headingLevel: 'h2',
          lead: 'An agent visits, measures and gives you a written guide price with the reasons. The first conversation costs nothing.',
          image: sampleImage('hh-hero'), primaryLabel: 'How selling with us works', primaryLink: pageLink('sell'), secondaryLabel: 'Ask for a valuation', secondaryLink: pageLink('book'),
          note: '', factsLabel: '', facts: [], routes: []
        }, { variant: { layout: 'panel-overlap' } }),
        b.place('booking.panel', {
          eyebrow: 'Viewings',
          heading: 'See a home in person',
          lead: 'Tell us the property and the times that suit. An agent rings or writes to agree a time, then shows you round.',
          primaryLabel: 'Request a viewing',
          primaryLink: pageLink('book'),
          secondaryLabel: '',
          secondaryLink: NONE,
          details: [{ id: 'd1', label: 'The office', value: '4 Quay Street, The Harbour' }, { id: 'd2', label: 'Office hours', value: 'Monday to Friday 9am\u00a0to\u00a05:30pm, Saturday 9am\u00a0to\u00a01pm' }],
          phone: '+44 1632 960482',
          email: 'office@harbourandhill.example',
          note: 'A viewing request is not an offer.'
        })
      ]),
      kitPage({ key: 'properties', title: 'Properties', route: '/properties/', description: 'The properties of {siteName}, with price, area, type, size and status.' }, (b) => [
        // The list runs as the agency's name does, from the hill through the village to the harbour. The rows
        // are kept low, so the first three stand on one screen with their prices, to be compared.
        listFrom(b, b.place('listing.cards', { eyebrow: '', heading: 'From the hill to the water', headingLevel: 'h1', lead: 'Four homes are for sale, one is under offer and one has sold. Guide prices are illustrative.', columns: '3', cardCue: 'View the property', factLabel1: 'Bedrooms', factLabel2: 'Bathrooms', factLabel3: 'Size', factLabel4: 'Tenure' }, { variant: { layout: 'rows' }, overrides: { root: { base: { paddingBlockStart: 0 } }, list: { base: { 'var:pictureWidthScale': 75 } }, item: { base: { paddingBlock: { token: 'space.sm' } } }, media: { base: { aspectRatio: '16/9' } } } }), 'properties'),
        b.place('booking.panel', { eyebrow: '', heading: 'See a home in person', lead: 'Tell us the property and the times that suit, or what you are looking for. An agent rings or writes to agree a time.', primaryLabel: 'Request a viewing', primaryLink: pageLink('book'), secondaryLabel: '', secondaryLink: NONE, details: [], phone: '', email: '', note: 'A viewing request is not an offer.' }, { variant: { layout: 'line' } })
      ]),
      kitPage({ key: 'sell', title: 'Sell with us', route: '/sell/', description: 'How {siteName} sells a home, in four steps.' }, (b) => [
        // The pitch to a seller is how the office writes: two lines from a real listing, word for word, the awkward one included.
        b.place('content.media', {
          eyebrow: '', heading: 'The kitchen is small, and we say so', headingLevel: 'h1',
          body: ['These lines are from our page for Quay Cottage. If you sell with us, we will write about your home as plainly, and agree every word with you before anyone reads it.'],
          points: [
            { text: '“The kitchen is small, and looks over the harbour.”', detail: 'Anyone who visits will see the size for themselves. This way they come for the window.' },
            { text: '“There is no parking at the house. The public car park is a two-minute walk away.”', detail: 'It is better read at home than found out on the doorstep.' }
          ],
          image: sampleImage('hh-p1-3'), caption: '', actionLabel: 'Ask for a valuation', actionLink: pageLink('book'), linkLabel: 'See Quay Cottage', link: entryLink(ID.quayCottage)
        }, { variant: { layout: 'wording' }, overrides: { container: { base: { 'var:pictureShare': 8 } } } }),
        // The person who visits, and the sale from that visit on.
        b.place('content.media', {
          eyebrow: '', heading: 'Callum measures it, if the cat allows', headingLevel: 'h2',
          body: ['Callum Ashdown values the homes we sell. The first conversation costs nothing.'],
          points: [
            { text: 'We talk', detail: 'Tell us about your home and what you hope to do. There is no cost to ask.' },
            { text: 'He measures', detail: 'Callum visits, and gives you a written guide price with the reasons.' },
            { text: 'We write it up', detail: 'We photograph the home, draw the floorplan and agree the wording with you.' },
            { text: 'We stay until it completes', detail: 'We show the home, pass on offers and stay with the sale to the end.' }
          ],
          image: sampleImage('hh-tape'), caption: '', actionLabel: '', actionLink: NONE, linkLabel: '', link: NONE
        }, { variant: { tone: 'inverse', layout: 'portrait' }, overrides: { container: { base: { 'var:pictureShare': 6 } }, media: { base: { aspectRatio: '3 / 2' } } } }),
        // What he measures: one house's plan, as a buyer sees it.
        b.place('floorplan.sheet', {
          eyebrow: '', heading: 'Hillside Villa, as he measured it', headingLevel: 'h2', lead: 'The photographs show the rooms. The plans show how they fit together.',
          items: [
            { id: 'p1', label: 'Ground floor', image: sampleImage('hh-plan-p2-g'), caption: 'The kitchen and dining room open onto the garden. The study is just off the hall.', downloadLink: NONE, downloadLabel: '' },
            { id: 'p2', label: 'First floor', image: sampleImage('hh-plan-p2-f'), caption: 'Four bedrooms share the landing. The main bedroom has its own bathroom.', downloadLink: NONE, downloadLabel: '' }
          ],
          note: 'Both plans are for guidance and are not to scale.', downloadLabel: '', showNumbers: false
        }, { variant: { layout: 'compare' } }),
        b.place(
          'faq.list',
          {
            eyebrow: '',
            heading: 'What sellers ask',
            headingLevel: 'h2',
            lead: '',
            items: [
              { id: 'q1', question: 'How do you set the guide price?', answer: ['We compare recent sales of similar homes nearby and set out the reasoning in a letter you keep.'] },
              { id: 'q2', question: 'What do you charge?', answer: ['We agree our fee and what it covers in a signed letter, before any work on the sale.'] },
              { id: 'q3', question: 'How long does a sale take?', answer: ['It varies with the buyer’s position and the chain. We give you a realistic idea once we know more.'] },
              { id: 'q4', question: 'Do you show a floorplan?', answer: ['Yes, for every property where we can measure one.'] },
              { id: 'q5', question: 'Who shows buyers round my home?', answer: ['An agent accompanies every viewing, so you do not need to be in. We tell you who came and what they said.'] },
              { id: 'q6', question: 'What if my home is under offer?', answer: ['We mark it plainly as under offer and keep it listed until the sale completes.'] }
            ],
            structuredData: true
          },
          { variant: { tone: 'muted' } }
        )
      ]),
      kitPage({ key: 'team', title: 'Team', route: '/team/', description: 'The agents at {siteName}.' }, (b) => [
        // Who to ask depends on where the home is, so the page asks that and the two of them are the answers.
        b.place('team.grid', {
          eyebrow: '',
          heading: 'Where is the home?',
          headingLevel: 'h1',
          lead: 'You deal with the same person from the first viewing to completion.',
          people: [
            { id: 'p1', portrait: sampleImage('hh-agent-1'), name: 'Imogen Raine', role: 'Senior agent, harbour and hill', line: 'On the quay or up the hill, ask Imogen.', bio: 'Imogen shows most of these homes herself. She handles the sales of flats in older buildings, where leases and shared repairs need explaining.', link: NONE },
            { id: 'p2', portrait: sampleImage('hh-agent-2'), name: 'Callum Ashdown', role: 'Agent, village and valuations', line: 'In the village, ask Callum.', bio: 'Callum also visits new sellers, wherever they are, to value their homes. He measures and draws the floorplans for the homes we sell.', link: NONE }
          ]
        }, { variant: { layout: 'ask' } }),
        // What a day of viewings needs, which says more about the two of them than a paragraph would.
        b.place('content.media', {
          eyebrow: '', heading: 'What Imogen brings to a viewing', headingLevel: 'h2',
          body: ['The keys, a torch for the loft and a doorstop. Wool socks, for homes where shoes come off. And biscuits, because there is usually a dog.'],
          points: [], image: sampleImage('hh-bag'), caption: '', actionLabel: '', actionLink: NONE, linkLabel: '', link: NONE
        }, { variant: { tone: 'muted' }, overrides: { container: { base: { 'var:pictureShare': 7 } } } }),
        b.place('booking.panel', { eyebrow: '', heading: 'Talk to Imogen or Callum', lead: 'Ring or write to the office and the agent for your part of town replies, usually the same working day.', primaryLabel: 'Request a viewing', primaryLink: pageLink('book'), secondaryLabel: 'How selling works', secondaryLink: pageLink('sell'), details: [{ id: 'd1', label: 'The office', value: '4 Quay Street, The Harbour' }, { id: 'd2', label: 'Office hours', value: 'Monday to Friday 9am\u00a0to\u00a05:30pm, Saturday 9am\u00a0to\u00a01pm' }], phone: '+44 1632 960482', email: 'office@harbourandhill.example', note: 'A request is not an offer or an instruction to sell.' }, { variant: { layout: 'line' } })
      ]),
      kitPage({ key: 'book', title: 'Contact', route: '/contact/', description: 'Request a viewing or talk to {siteName} about selling.' }, (b) => [
        // The office itself, its six homes in the window: the door is as good a way in as the form.
        b.place('hero.panorama', {
          eyebrow: '', heading: 'Knock at number four', headingLevel: 'h1',
          lead: 'Come in about a home in the window, or about selling yours. Or ring, or write below: a request is not an offer.',
          image: sampleImage('hh-office'), primaryLabel: '', primaryLink: NONE, secondaryLabel: '', secondaryLink: NONE, note: '', facts: []
        }, { variant: { layout: 'inside' } }),
        b.place('contact.form', {
          eyebrow: '',
          heading: '',
          headingLevel: 'h2',
          lead: '',
          routesHeading: '',
          routes: [
            { id: 'r1', icon: 'phone', label: 'Phone', value: '+44 1632 960482', link: { type: 'tel', target: '+441632960482' } },
            { id: 'r2', icon: 'mail', label: 'Email', value: 'office@harbourandhill.example', link: { type: 'email', target: 'office@harbourandhill.example' } },
            { id: 'r3', icon: 'map-pin', label: 'Office', value: '4 Quay Street, The Harbour', link: NONE },
            { id: 'r4', icon: 'clock', label: 'Office hours', value: 'Mon to Fri 9am to 5:30pm, Sat 9am to 1pm', link: NONE }
          ],
          nextHeading: 'Once you have been in touch',
          next: [
            { id: 'n1', title: 'An agent replies', text: 'By phone or email, usually the same working day.' },
            { id: 'n2', title: 'We agree a time', text: 'To view the home, or for a valuation visit.' }
          ],
          optionalLabel: 'optional',
          setupNote: 'You can call or email us directly.',
          privacyNotice: ['The office will use these details to follow up on your request. We will send details of similar homes only if you ask.'],
          fields: [
            { id: 'f1', label: 'I would like to', name: 'purpose', type: 'select', required: true, placeholder: 'Choose one', hint: '', prefillFrom: 'ask', options: [{ id: 'o1', label: 'Request a viewing' }, { id: 'o2', label: 'Ask about similar homes' }, { id: 'o4', label: 'Talk about selling' }, { id: 'o3', label: 'Ask something else' }] },
            { id: 'f2', label: 'Property', name: 'property', type: 'text', required: false, placeholder: '', hint: 'The property you are asking about, if any', prefillFrom: 'about' },
            { id: 'f3', label: 'Your name', name: 'name', type: 'text', required: true, placeholder: '', hint: '' },
            { id: 'f4', label: 'Email', name: 'email', type: 'email', required: true, placeholder: '', hint: '' },
            { id: 'f5', label: 'Telephone', name: 'phone', type: 'tel', required: false, placeholder: '', hint: '' },
            { id: 'f6', label: 'Message', name: 'message', type: 'textarea', required: false, placeholder: '', hint: '' }
          ],
          endpoint: '',
          accessKey: '',
          submitLabel: 'Send request',
          successMessage: 'Thank you. An agent will reply by phone or email: with a time to view, details of homes like it, or a time to talk about selling.',
          errorMessage: 'Sorry, your request was not sent. Please try again.'
        }, { variant: { layout: 'direct' } })
      ])
    ],
    collections: [
      {
        key: 'properties',
        settings: {
          name: 'Properties',
          singularName: 'Property',
          route: '/properties/',
          kind: 'structured',
          pages: { detail: true, archive: false },
          cardFields: RECORD_FACTS,
          fields: listingFields(['Bedrooms', 'Bathrooms', 'Size', 'Tenure'], {
            action: { type: 'string', label: 'Action', default: 'Request a viewing', description: 'The words on this property’s request button, for example Ask about similar homes once it has sold. The contact form’s “I would like to” starts with the choice of the same words, so keep them one of its choices.' }, plans: planList('Floorplans'),
            closeLead: { type: 'string', label: 'Closing lead', default: 'Tell us when you could view and an agent will arrange a time with you.', description: 'What the closing band asks for, for example details of similar homes once this one has sold.' },
            ...contactFields('+44 1632 960482', 'office@harbourandhill.example'),
            price: { type: 'string', label: 'Price line', default: '', description: 'The amount alone, such as £395,000: the Properties list, this page and the Home map all show it. Put words such as Guide price in the Price note. Leave empty to show none.' },
            showOnHomeMap: { type: 'boolean', label: 'On the Home map', default: false, group: 'Home map', description: 'Stand this property on the drawing of the town on Home, with its Price line, or its status. The map shows up to ten.' },
            mapAcross: { type: 'number', label: 'Across the picture', default: 0, min: 0, max: 100, group: 'Home map', description: 'Where the foot of its post stands: 1 is the left of the picture, 100 the right.' },
            mapDown: { type: 'number', label: 'Down the picture', default: 0, min: 0, max: 100, group: 'Home map', description: '1 is the top of the picture, 100 the bottom. The roof of the home is a good place.' },
            mapAway: { type: 'boolean', label: 'Not in the picture', default: false, group: 'Home map', description: 'Named in the line under the picture instead. A property with no place across and down is named there too.' },
            showStatusOnMap: { type: 'boolean', label: 'Show the status on the map', default: false, group: 'Home map', description: 'Show its Status, such as Under offer, on the map in place of its price. With no Status, the map shows its name alone.' }
          })
        },
        entryLayout: 'property',
        entries: PROPERTIES
      }
    ]
  },
  {
    header: (b) => [
      b.place('shell.header', {
        siteName: '{siteName}',
        links: [
          { id: 'h1', label: 'Properties', link: pageLink('properties'), sub: false },
          { id: 'h2', label: 'Sell with us', link: pageLink('sell'), sub: false },
          { id: 'h3', label: 'Team', link: pageLink('team'), sub: false }
        ],
        ctaLabel: 'Request a viewing',
        ctaLink: pageLink('book')
      })
    ],
    footer: (b) => [
      b.place('shell.footer', {
        siteName: '{siteName}',
        tagline: 'Independent estate agents for the harbour, the hill and the village.',
        links: [
          { id: 'f1', label: 'Properties', link: pageLink('properties'), column: '1' },
          { id: 'f2', label: 'Sell with us', link: pageLink('sell'), column: '1' },
          { id: 'f3', label: 'Team', link: pageLink('team'), column: '1' },
          { id: 'f4', label: 'Contact', link: pageLink('book'), column: '1' }
        ],
        contactHeading: 'Contact',
        contact: [
          { id: 'c1', label: 'office@harbourandhill.example', link: { type: 'email', target: 'office@harbourandhill.example' } },
          { id: 'c2', label: '+44 1632 960482', link: { type: 'tel', target: '+441632960482' } },
          { id: 'c3', label: '4 Quay Street, The Harbour', link: { type: 'none', target: '' } }
        ],
        copyright: '© {year} {siteName}.'
      })
    ]
  }
);
