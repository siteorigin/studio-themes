/**
 * Waypost's examples for the site assistant: one of its components filled in for one kind of request, found by the
 * words in it. Each names a component of this theme, its props as the inspector would hold them, and the variant
 * option it suits. They cover the five kinds of site the theme is for (a hotel, a holiday rental, a tour operator, an
 * estate agent, a development), and invent no proof: no ratings, reviews, scarcity or availability, and every price is
 * labelled as the owner's own.
 */
import type { AiExample } from '@catalogue/pack';

const NO_IMAGE = { assetId: null, alt: '' };
const NO_LINK = { type: 'none', target: '' };

export const WAYPOST_EXAMPLES: AiExample[] = [
  {
    id: 'opening-hotel',
    componentId: 'hero.panorama',
    keywords: ['hotel', 'inn', 'guest', 'bed', 'breakfast', 'home', 'homepage', 'hero', 'rooms', 'stay'],
    description: 'Home page opening for a small country hotel: one large picture of the house, the title under it and a request for dates',
    variants: { layout: 'panel-flush' },
    props: {
      eyebrow: '',
      heading: 'A quiet house beside the river',
      headingLevel: 'h1',
      lead: 'Fourteen rooms in an old stone house, a walled garden and breakfast at a long oak table.',
      primaryLabel: 'Request availability',
      primaryLink: '/book/',
      secondaryLabel: 'See the rooms',
      secondaryLink: '/rooms/',
      note: 'A request is not a confirmed booking.',
      image: NO_IMAGE
    }
  },
  {
    id: 'opening-development',
    componentId: 'hero.inset',
    keywords: ['development', 'homes', 'apartments', 'off-plan', 'residences', 'rendering', 'hero', 'plan'],
    description: 'Opening for homes not yet built: the building, labelled as an illustrative rendering, and the developer’s own cut-out plan of one home',
    props: {
      heading: 'New homes on the old quay',
      headingLevel: 'h1',
      lead: 'Apartments, a townhouse and a penthouse beside the water.',
      primaryLabel: 'See the homes',
      primaryLink: '/homes/',
      secondaryLabel: 'Enquire',
      secondaryLink: '/enquire/',
      image: NO_IMAGE,
      caption: 'Illustrative rendering',
      drawing: NO_IMAGE,
      drawingName: 'Roof Four',
      drawingText: '117 m²',
      drawingLinkLabel: 'See the plan',
      drawingLink: '/homes/roof-four/'
    }
  },
  {
    id: 'opening-cottage',
    componentId: 'stay.cutaway',
    keywords: ['cottage', 'holiday', 'rental', 'self-catering', 'sleeps', 'bedrooms', 'dogs', 'hero', 'home'],
    description: 'Opening for one holiday rental whose owner has a cutaway drawing of it: each room named, left to right, under its share of the drawing',
    props: {
      heading: 'Sleeps five, and two dogs',
      headingLevel: 'h1',
      lead: 'A whitewashed stone cottage a short walk from the beach.',
      primaryLabel: 'Ask about dates',
      primaryLink: '/book/',
      secondaryLabel: 'See the rooms',
      secondaryLink: '/rooms/',
      note: 'An enquiry is not a reservation.',
      image: NO_IMAGE,
      rooms: [
        { id: 'r1', name: 'Living room', text: 'A wood stove and a window seat', width: 32 },
        { id: 'r2', name: 'Kitchen', text: 'Small, and well equipped', width: 20 },
        { id: 'r3', name: 'Main bedroom', text: 'One double bed', width: 20 },
        { id: 'r4', name: 'Twin and attic', text: 'Two singles, and a single up the stair', width: 28 }
      ]
    }
  },
  {
    id: 'opening-agent',
    componentId: 'hero.town',
    keywords: ['estate', 'agent', 'property', 'buy', 'sell', 'valuation', 'viewing', 'realtor', 'hero', 'home'],
    description: 'Opening for a local estate agent with one picture of the town: across and down are read off it, so each price stands on its own home',
    props: {
      heading: 'Homes by the harbour',
      headingLevel: 'h1',
      lead: 'We sell a small number of homes at a time.',
      primaryLabel: 'See the properties',
      primaryLink: '/properties/',
      secondaryLabel: 'Ask for a valuation',
      secondaryLink: '/contact/',
      image: NO_IMAGE,
      homes: [
        { id: 'h1', name: 'Quay Cottage', price: '£395,000', link: '/properties/quay-cottage/', across: 40, down: 61, away: false },
        { id: 'h2', name: 'Chapel Row', price: 'Sold', link: '/properties/chapel-row/', across: 50, down: 50, away: true }
      ],
      awayLabel: 'And in the village:',
      note: 'Guide prices are illustrative.'
    }
  },
  {
    id: 'facts-rental',
    componentId: 'facts.band',
    keywords: ['facts', 'at a glance', 'holiday rental', 'cottage', 'sleeps', 'bedrooms', 'guests', 'summary'],
    description: 'A band of the facts that decide a stay, taken from what the owner supplied',
    variant: 'sand',
    props: {
      label: 'The cottage',
      items: [
        { id: 'fact-1', label: 'Sleeps', value: '5', icon: 'users' },
        { id: 'fact-2', label: 'Bedrooms', value: '3', icon: 'bed' },
        { id: 'fact-3', label: 'Bathrooms', value: '1', icon: 'bath' },
        { id: 'fact-4', label: 'Dogs', value: 'Up to two', icon: 'dog' }
      ],
      note: ''
    }
  },
  {
    id: 'listing-rooms',
    componentId: 'listing.cards',
    keywords: ['rooms', 'suites', 'accommodation', 'hotel', 'rates', 'listing', 'index', 'stay'],
    description: 'Room types with Sleeps, Bed and Size as labelled facts on every card, values only, in the same order; a rate is shown only with its basis',
    props: {
      eyebrow: 'Rooms',
      heading: 'Four kinds of room',
      headingLevel: 'h2',
      lead: 'Each room has its own page with its facts and pictures.',
      columns: '2',
      cardCue: 'View the room',
      items: [
        { id: 'room-1', image: NO_IMAGE, title: 'Valley Room', kicker: 'First floor', summary: 'A calm double with a window seat over the river.', fact1: '2 adults', fact2: 'King', fact3: '28 m²', factLabel1: 'Sleeps', factLabel2: 'Bed', factLabel3: 'Size', price: 'From £165 a night', priceNote: 'Rate supplied by the hotel', status: '', link: '/rooms/valley-room/' },
        { id: 'room-2', image: NO_IMAGE, title: 'Garden Room', kicker: 'Ground floor', summary: 'A step-free room with its own door to the garden.', fact1: '2 adults', fact2: 'Twin or super-king', fact3: '24 m²', factLabel1: 'Sleeps', factLabel2: 'Bed', factLabel3: 'Size', price: '', priceNote: '', status: '', link: '/rooms/garden-room/' }
      ]
    }
  },
  {
    id: 'listing-properties',
    componentId: 'listing.cards',
    keywords: ['properties', 'for sale', 'estate agent', 'homes', 'listings', 'houses', 'status', 'sold'],
    description: 'Properties for sale with Bedrooms, Bathrooms, Size and Tenure as labelled facts (four stand two by two), a guide price with its qualifier, and a status whose meaning (open, pending, closed) sets its mark',
    props: {
      eyebrow: 'Properties',
      heading: 'Homes we are selling',
      headingLevel: 'h2',
      lead: 'Guide prices are set by the owner and the agent.',
      columns: '3',
      cardCue: 'View the property',
      items: [
        { id: 'property-1', image: NO_IMAGE, title: 'Quay Cottage', kicker: 'Harbour, terraced cottage', summary: 'A stone cottage on the quay.', fact1: '2', fact2: '1', fact3: '82 m²', fact4: 'Freehold', factLabel1: 'Bedrooms', factLabel2: 'Bathrooms', factLabel3: 'Size', factLabel4: 'Tenure', price: 'Guide price £395,000', priceNote: 'Illustrative guide price', status: 'Available', statusKind: 'open', link: '/properties/quay-cottage/' },
        { id: 'property-2', image: NO_IMAGE, title: 'Chapel Row', kicker: 'Village, terraced house', summary: 'A bright three-bedroom terrace.', fact1: '3', fact2: '1', fact3: '110 m²', fact4: '', factLabel1: 'Bedrooms', factLabel2: 'Bathrooms', factLabel3: 'Size', factLabel4: 'Tenure', price: '', priceNote: '', status: 'Sold', statusKind: 'closed', link: '/properties/chapel-row/' }
      ]
    }
  },
  {
    id: 'itinerary-walk',
    componentId: 'trip.itinerary',
    keywords: ['itinerary', 'tour', 'walk', 'schedule', 'day', 'timetable', 'guided', 'experience'],
    description: 'The steps of a guided day, each with its time, its place and what happens',
    props: {
      eyebrow: '',
      heading: 'The day, step by step',
      headingLevel: 'h2',
      lead: '',
      items: [
        { id: 'step-1', time: '09:30', title: 'Meet at the harbour car park', place: 'Harbour car park', text: ['A short welcome and a check of boots and weather.'], included: '' },
        { id: 'step-2', time: '12:30', title: 'Lunch in the sheltered bay', place: 'Pebble bay', text: ['A long stop out of the wind.'], included: 'Hot drink included' }
      ],
      note: ''
    }
  },
  {
    id: 'arrival-hotel',
    componentId: 'place.arrival',
    keywords: ['arrival', 'location', 'directions', 'how to get here', 'address', 'map', 'parking', 'station'],
    description: 'How to arrive, written out so no map is needed to read it',
    props: {
      eyebrow: 'Arrival',
      heading: 'How to get here',
      headingLevel: 'h2',
      lead: '',
      address: 'Alder House\nRiver Lane\nThe Valley',
      items: [
        { id: 'way-1', label: 'By road', text: 'Follow the lane beside the church to the end. Parking is beside the house.' },
        { id: 'way-2', label: 'By train', text: 'The nearest station is in the market town. Ask us to arrange a taxi.' }
      ],
      directionsLabel: '',
      directionsLink: NO_LINK,
      mapNote: '',
      image: NO_IMAGE,
      caption: ''
    }
  },
  {
    id: 'area-guide-rental',
    componentId: 'area.guide',
    keywords: ['area guide', 'nearby', 'around', 'things to do', 'beach', 'walks', 'local', 'distances'],
    description: 'Nearby places with the owner’s distances exactly as supplied',
    props: {
      eyebrow: '',
      heading: 'Around the cottage',
      headingLevel: 'h2',
      lead: '',
      items: [
        { id: 'near-1', name: 'The pebble bay', kind: 'Beach', distance: '3 min walk', text: 'A sheltered bay beside the cottage.', link: NO_LINK },
        { id: 'near-2', name: 'The harbour village', kind: 'Food', distance: '15 min walk', text: 'A pub and a bakery near the quay.', link: NO_LINK }
      ],
      note: 'Distances are owner-supplied.'
    }
  },
  {
    id: 'floorplan-home',
    componentId: 'floorplan.sheet',
    keywords: ['floorplan', 'floor plan', 'plans', 'masterplan', 'layout', 'dimensions', 'property', 'unit'],
    description: 'Floorplans at their natural ratio, one tab per level, with an honest note about what they are',
    props: {
      eyebrow: '',
      heading: 'Floorplans',
      headingLevel: 'h2',
      lead: '',
      items: [
        { id: 'plan-1', label: 'Ground floor', area: '52 m²', image: NO_IMAGE, caption: 'Hall, kitchen and living room.', downloadLabel: '', downloadLink: NO_LINK },
        { id: 'plan-2', label: 'First floor', area: '48 m²', image: NO_IMAGE, caption: 'Two bedrooms and the bathroom.', downloadLabel: '', downloadLink: NO_LINK }
      ],
      note: 'Plans are for guidance only and are not to scale.'
    }
  },
  {
    id: 'status-illustrative',
    componentId: 'notice.status',
    keywords: ['status', 'availability', 'illustrative', 'under offer', 'rendering', 'note', 'notice', 'rates'],
    description: 'A slim, honest note that says where a piece of information comes from',
    variant: 'sand',
    props: {
      kind: 'illustrative',
      label: 'Renderings',
      text: 'Pictures of the building are illustrative renderings and may differ from the finished homes.',
      updated: '',
      linkLabel: '',
      link: NO_LINK
    }
  },
  {
    id: 'booking-request',
    componentId: 'booking.panel',
    keywords: ['book', 'booking', 'request', 'enquire', 'enquiry', 'viewing', 'availability', 'contact', 'reserve'],
    description: 'The end of the journey: one action named for what it does, practical details and a plain note that a request is not a reservation',
    props: {
      eyebrow: 'Stay with us',
      heading: 'Tell us when you would like to come',
      lead: 'We reply with what is available and the rate for your dates.',
      primaryLabel: 'Request availability',
      primaryLink: '/book/',
      secondaryLabel: '',
      secondaryLink: NO_LINK,
      details: [
        { id: 'detail-1', label: 'Check-in', value: 'From 3pm' },
        { id: 'detail-2', label: 'Check-out', value: 'By 11am' }
      ],
      phone: '',
      email: '',
      note: 'A request is not a confirmed booking.'
    }
  },
  {
    id: 'intro-location',
    componentId: 'intro.page',
    keywords: ['intro', 'page', 'title', 'inner', 'location', 'rooms', 'tours', 'about'],
    description: 'Opening for an inner page: a short title, with the place as its label',
    props: { eyebrow: 'Location', heading: 'Finding the house', headingLevel: 'h1', lead: 'In a river valley, at the end of a lane.', showBreadcrumbs: false }
  },
  {
    id: 'faq-stay',
    componentId: 'faq.list',
    keywords: ['faq', 'questions', 'practical', 'policies', 'check-in', 'dogs', 'parking', 'accessibility'],
    description: 'Practical answers a guest needs before asking: times, dogs, parking and access',
    props: {
      eyebrow: 'Practical',
      heading: 'Before you ask',
      headingLevel: 'h2',
      lead: '',
      items: [
        { id: 'faq-1', question: 'When can we arrive and leave?', answer: ['Check-in is from 3pm and check-out is by 11am.'] },
        { id: 'faq-2', question: 'Are dogs welcome?', answer: ['In two of the rooms, by arrangement. Please tell us when you ask.'] }
      ],
      structuredData: false
    }
  },
  {
    id: 'contact-enquiry',
    componentId: 'contact.form',
    keywords: ['contact', 'form', 'enquiry', 'request', 'dates', 'viewing', 'tour', 'message'],
    description: 'A request form that says what happens next and never implies a booking is made',
    props: {
      eyebrow: '',
      heading: 'Request availability',
      lead: 'This is a request, not a booking. We reply within a day.',
      fields: [
        { id: 'field-1', label: 'Your name', name: 'name', type: 'text', required: true, placeholder: '', hint: '' },
        { id: 'field-2', label: 'Email', name: 'email', type: 'email', required: true, placeholder: '', hint: '' },
        { id: 'field-3', label: 'Arrival', name: 'arrival', type: 'date', required: true, placeholder: '', hint: '' },
        { id: 'field-4', label: 'Departure', name: 'departure', type: 'date', required: true, placeholder: '', hint: '' }
      ],
      endpoint: '',
      accessKey: '',
      submitLabel: 'Send request',
      successMessage: 'Thank you. We will reply within a day. This is not yet a booking.',
      errorMessage: 'Sorry, your request was not sent. Please try again.'
    }
  },
  {
    id: 'contact-enquiry-desk',
    componentId: 'contact.form',
    keywords: ['enquiry page', 'contact page', 'book page', 'phone', 'email', 'call', 'enquire', 'what happens next'],
    description: 'The whole enquiry page as one section: a page title, phone and email routes that work before the form is connected, the form in a panel, and what happens next',
    variants: { layout: 'desk', tone: 'muted' },
    props: {
      eyebrow: 'Book',
      heading: 'Ask about your dates',
      headingLevel: 'h1',
      lead: 'This is a request, not a booking. We reply within a day.',
      routesHeading: 'Or reach us directly',
      routes: [
        { id: 'route-1', icon: 'phone', label: 'Phone', value: '+44 1632 960120', link: { type: 'tel', target: '+441632960120' } },
        { id: 'route-2', icon: 'mail', label: 'Email', value: 'stay@alderhouse.example', link: { type: 'email', target: 'stay@alderhouse.example' } }
      ],
      nextHeading: 'What happens next',
      next: [
        { id: 'step-1', title: 'We reply', text: 'Within a day, with what is free and the rate.' },
        { id: 'step-2', title: 'You decide', text: 'Nothing is held until we have agreed the details.' }
      ],
      fields: [
        { id: 'field-1', label: 'Your name', name: 'name', type: 'text', required: true, placeholder: '', hint: '' },
        { id: 'field-2', label: 'Email', name: 'email', type: 'email', required: true, placeholder: '', hint: '' },
        { id: 'field-3', label: 'Arrival', name: 'arrival', type: 'date', required: true, placeholder: '', hint: '', minDate: 'today' },
        { id: 'field-4', label: 'Departure', name: 'departure', type: 'date', required: true, placeholder: '', hint: '', minDate: 'today', after: 'arrival', afterMessage: 'Choose a departure after your arrival.' }
      ],
      optionalLabel: 'optional',
      setupNote: 'Until it is, please call or email instead.',
      endpoint: '',
      accessKey: '',
      submitLabel: 'Send request',
      successMessage: 'Thank you. We will reply within a day. This is not yet a booking.',
      errorMessage: 'Sorry, your request was not sent. Please try again.'
    }
  }
];
