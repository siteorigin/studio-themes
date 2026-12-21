/**
 * The Open Trail Experiences kit: a small tour operator (fictional) running guided days on a coast and its hills. Home
 * leads with the landscape and the tours; Tours lists the five trips with their duration, meeting point, pace and
 * group size on every card; each tour has a page with a path through the day, the pace, inclusions and
 * exclusions and who it suits; About introduces the guides; FAQs answer the practical questions; Contact and booking
 * is an enquiry that says what happens next, with the tour chosen from a list so the enquiry keeps its context.
 *
 * Route plan: / · /tours/ Tours (a page listing the `tours` collection) · /tours/<tour>/ each tour · /about/ ·
 * /faqs/ · /contact/ Contact and booking (key `book`: every tour's enquiry button goes there).
 */
import type { SiteKit } from '@catalogue/content';
import { kitPage, pageLink, sampleImage, siteKit } from '@catalogue/content-dsl';
import { entryLink, listFrom, listing, listingFields, rows, contactFields, RECORD_FACTS } from './shared';

const NONE = { type: 'none', target: '' };
/** The tours, named so the opening's column leads to each one's page. */
const ID = {
  headlandWalk: 'en_otheadlandwalk',
  estuaryPaddle: 'en_otestuarypaddle',
  ridgeDay: 'en_otridgeday',
  marshBirds: 'en_otmarshbirds',
  valleyCycle: 'en_otvalleycycle'
};
const PRICE_NOTE = 'Illustrative price';

type Step = [time: string, title: string, place: string, text: string];
/** A day's stops, each with the number its route's own map gives it, so the two agree when a stop is moved or removed. */
const steps = (items: Step[]) => rows(items.map(([time, title, place, text], i) => ({ time, title, place, text, mapNumber: String(i + 1) })));

const IN = 'Included';
const OUT = 'Not included';
const BRING = 'Bring';
type Row = [string, string] | [string, string, string];
const BRING_WALK: Row[] = [[OUT, 'Lunch'], [BRING, 'Waterproof jacket'], [BRING, 'Walking boots or sturdy shoes'], [BRING, 'Water and a packed lunch'], [BRING, 'Sun cream and a hat']];

const TOURS = [
  listing(
    {
      title: 'Headland Walk',
      slug: 'headland-walk',
      entryId: ID.headlandWalk,
      kicker: 'Coast walk',
      excerpt: 'A day on the clifftop path between two bays, with a guide who knows the geology and the birds.',
      image: 'ot-headland-1',
      card: ['6 hours', 'Moderate, 11\u00a0km', 'The harbour', 'Ten and over'],
      price: 'From £48 per person',
      priceNote: PRICE_NOTE,
      facts: [
        ['Duration and pace', 'We walk 11 km at a moderate pace in about 6 hours.'],
        ['Meeting point', 'The harbour car park'],
        ['Group size', 'Up to 10 guests'],
        ['Who it suits', 'Ages ten and over. You’ll need to walk for several hours on uneven ground.'],
        ['Access', 'The path isn’t suitable for wheelchairs or pushchairs. Tell us about any health condition that affects your walking.']
      ],
      gallery: ['ot-headland-1', 'ot-headland-2'],
      body: ['We walk the cliff path from the harbour to the next bay and back by the inland track, stopping where there is something to see or somewhere to sit.', 'We’ll point out the rock layers in the cliffs and the seabirds nesting on them in season.'],
      extra: {
        routeMap: sampleImage('ot-route-headland'),
        itinerary: steps([
          ['09:30', 'Meet the guide', 'Harbour car park', 'We’ll check your boots and the weather before we set off.'],
          ['10:00', 'The climb', 'South headland', 'We climb steadily, then the path runs level along the cliff.'],
          ['12:30', 'Lunch', 'Pebble bay', 'We stop here for a long lunch out of the wind. We’ll bring the hot drink.'],
          ['14:30', 'The way back', 'Farm track', 'We take the inland track through the fields to the harbour.']
        ]),
      },
      particulars: [
        [IN, 'A qualified local guide'],
        [IN, 'A hot drink at lunch'],
        [IN, 'A printed map to keep'],
        ...BRING_WALK
      ]
    },
    0
  ),
  listing(
    {
      title: 'Estuary Paddle',
      slug: 'estuary-paddle',
      entryId: ID.estuaryPaddle,
      kicker: 'Sea kayak',
      excerpt: 'A slow paddle along the estuary on the rising tide, with time ashore on the sandbanks.',
      image: 'ot-paddle-1',
      card: ['4 hours', 'Easy, 6\u00a0km', 'The boatyard', 'Swimmers aged 10+'],
      price: 'From £55 per person',
      priceNote: PRICE_NOTE,
      facts: [
        ['Duration and pace', 'It’s an easy paddle of about 6 km. Allow about 4 hours.'],
        ['Meeting point', 'The slipway at the boatyard'],
        ['Group size', 'Up to 8 guests'],
        ['Who it suits', 'Ages ten and over. You must be able to swim and feel confident around water.'],
        ['Children', 'Under sixteens must come with an adult.']
      ],
      gallery: ['ot-paddle-1', 'ot-paddle-2'],
      body: ['Two of us lead the group in sea kayaks. The tide does most of the work, and we stop on the sandbanks for a hot drink.', 'You don’t need any experience. We teach you how to paddle before we set off.'],
      extra: {
        routeMap: sampleImage('ot-route-paddle'),
        itinerary: steps([
          ['10:00', 'Meet and kit up', 'Boatyard slipway', 'We’ll fit your buoyancy aid, talk through safety and show you how to paddle on dry land.'],
          ['10:45', 'On the water', 'The estuary', 'We paddle out on the rising tide.'],
          ['12:00', 'A break ashore', 'Sandbank', 'We’ll stop for a hot drink. There’s time for a wade.'],
          ['13:30', 'The return', 'Boatyard slipway', 'We return with the tide.']
        ]),
      },
      particulars: [
        [IN, 'Kayak, paddle and buoyancy aid'],
        [IN, 'Two guides'],
        [IN, 'A hot drink'],
        [OUT, 'Lunch', 'There is a café near the slipway'],
        [BRING, 'A waterproof bag for your phone'],
        [BRING, 'Spare clothes in the car']
      ]
    },
    1
  ),
  listing(
    {
      title: 'Ridge Day',
      slug: 'ridge-day',
      entryId: ID.ridgeDay,
      kicker: 'Hill walk',
      excerpt: 'The long ridge above the valley, with views to both coasts on a clear day.',
      image: 'ot-ridge-1',
      card: ['7 hours', 'Brisk, 15\u00a0km', 'The village hall', 'Fit hill walkers'],
      price: 'From £58 per person',
      priceNote: PRICE_NOTE,
      facts: [
        ['Duration and pace', 'We walk 15 km at a brisk pace in about 7 hours, with 600 m of climbing.'],
        ['Meeting point', 'The village hall car park'],
        ['Group size', 'Up to 8 guests'],
        ['Who it suits', 'Fit walkers who are used to a full day in the hills.'],
        ['The climb', 'This walk isn’t for young children or anyone who can’t climb steadily for an hour.']
      ],
      gallery: ['ot-ridge-1', 'ot-ridge-2'],
      body: ['A full day on the ridge, with the longest climb in the first hour and the views for the rest. We carry the group’s first-aid kit and a shelter.'],
      extra: {
        routeMap: sampleImage('ot-route-ridge'),
        itinerary: steps([
          ['09:00', 'Meet the guide', 'Village hall car park', 'We’ll check your kit and talk you through the route.'],
          ['09:30', 'The climb', 'The ridge path', 'The steepest stretch comes first. We’ll take it steadily.'],
          ['12:30', 'Lunch', 'Summit shelter', 'We’ll stop just below the summit, out of the wind and with a view.'],
          ['14:00', 'On the level', 'The ridge', 'The path levels out and the views open up.'],
          ['15:00', 'The descent', 'Village', 'We take the easy descent along the valley track.']
        ]),
      },
      particulars: [
        [IN, 'A qualified mountain-leader guide'],
        [IN, 'A first-aid kit and a group shelter'],
        ...BRING_WALK
      ]
    },
    2
  ),
  listing(
    {
      title: 'Marsh Birds',
      slug: 'marsh-birds',
      entryId: ID.marshBirds,
      kicker: 'Wildlife walk',
      excerpt: 'A slow morning on the marsh boardwalks with a guide who can tell you what you are hearing.',
      image: 'ot-marsh-1',
      card: ['3 hours', 'Gentle, 3\u00a0km', 'The reserve', 'All ages'],
      price: 'From £32 per person',
      priceNote: PRICE_NOTE,
      facts: [
        ['Duration and pace', 'We walk 3 km at a gentle pace along level boardwalks in about 3 hours.'],
        ['Meeting point', 'The reserve visitor car park'],
        ['Group size', 'Up to 6 guests'],
        ['Who it suits', 'All ages and most abilities.'],
        ['Access', 'The boardwalk is about 1.2 metres wide and suits wheelchairs in dry weather. Please ask us about access before you come.']
      ],
      gallery: ['ot-marsh-1', 'ot-marsh-2'],
      body: ['We start early, while the marsh is quiet. We’ll lend you binoculars for the morning.'],
      extra: {
        routeMap: sampleImage('ot-route-marsh'),
        itinerary: steps([
          ['07:30', 'An early start', 'Reserve car park', 'We’ll hand out binoculars and tell you what to look for.'],
          ['08:00', 'The first hide', 'Reed hide', 'We sit and listen before we look.'],
          ['09:30', 'The loop', 'Marsh boardwalk', 'We take it slowly, pointing out birds as we go.'],
          ['10:30', 'A hot drink', 'Reserve car park', 'Back at the car park, we’ll check off the birds we saw.']
        ]),
      },
      particulars: [
        [IN, 'Binoculars to borrow'],
        [IN, 'A guide'],
        [IN, 'A hot drink'],
        [BRING, 'Warm clothes', 'The marsh is cold early on'],
        [BRING, 'Waterproof shoes']
      ]
    },
    3
  ),
  listing(
    {
      title: 'Valley Cycle',
      slug: 'valley-cycle',
      entryId: ID.valleyCycle,
      kicker: 'Cycle ride',
      excerpt: 'A gentle ride along the old railway line and quiet lanes, with a long lunch in a village.',
      image: 'ot-cycle-1',
      card: ['5 hours', 'Easy, 25\u00a0km', 'The old station', 'Confident riders'],
      price: 'From £44 per person',
      priceNote: 'Illustrative price; bike hire costs extra',
      facts: [
        ['Duration and pace', 'We ride 25 km at an easy pace in about 5 hours. Most of the route is flat.'],
        ['Meeting point', 'The old station'],
        ['Group size', 'Up to 10 guests'],
        ['Who it suits', 'Confident riders who can cycle for several hours.'],
        ['Children', 'Children must come with an adult and feel confident on lanes.']
      ],
      gallery: ['ot-cycle-1', 'ot-cycle-2'],
      body: ['The route follows a traffic-free railway path and then quiet lanes. It is mostly flat and we stop often.'],
      extra: {
        routeMap: sampleImage('ot-route-cycle'),
        itinerary: steps([
          ['10:00', 'Getting ready', 'Old station', 'We’ll fit the bikes and check helmets.'],
          ['10:30', 'Along the old line', 'Railway path', 'We start on a flat stretch with no traffic.'],
          ['12:30', 'Lunch', 'Village green', 'We’ll take a long break. You pay for your own lunch.'],
          ['14:00', 'The way back', 'Quiet lanes', 'There’s a little more climbing on the small roads home.']
        ]),
      },
      particulars: [
        [IN, 'A guide'],
        [IN, 'A tool kit and a spare inner tube'],
        [OUT, 'Bike hire', 'Ask us about the extra cost when you enquire'],
        [OUT, 'Lunch', 'At your own cost, in the village'],
        [BRING, 'Your own bike', 'If you are not hiring one'],
        [BRING, 'A helmet', 'Unless you hire one']
      ]
    },
    4
  )
];

export const OPEN_TRAIL_KIT: SiteKit = siteKit(
  {
    id: 'open-trail',
    name: 'Open Trail Experiences',
    description: 'For a small tour operator or outdoor guide: it opens on one map of every route with a numbered key, then each tour’s page with its duration, pace, meeting point and stops numbered on its own map, the guides, FAQs and a tour enquiry page.',
    siteTypes: ['hospitality', 'business'],
    tags: ['tour operator', 'guided tours', 'walking tours', 'outdoor activities', 'adventure', 'kayaking', 'cycling tours', 'itinerary', 'travel'],
    sampleSiteName: 'Open Trail Experiences',
    siteDescription: '{siteName} runs guided walks, paddles and rides on the coast and in the hills. See each tour and ask about dates.',
    variation: 'headland',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/' }, (b) => [
        b.place('hero.panorama', {
          eyebrow: '',
          heading: 'Guided days on the coast',
          headingLevel: 'h1',
          lead: 'Every route is drawn to the same scale. A local guide leads each one, for ten people or fewer.',
          image: sampleImage('ot-map'),
          primaryLabel: 'Compare prices and routes',
          primaryLink: pageLink('tours'),
          // The header's own action asks about dates on every page, so the opening does not repeat it.
          secondaryLabel: '',
          secondaryLink: NONE,
          note: 'Dates are by enquiry. We reply with dates and a price.',
          facts: [],
          routesLabel: '',
          // Each route has the number the map draws beside it, so moving or removing one here leaves the others matched.
          routes: [
            { id: 'r1', mapNumber: '1', label: 'Headland Walk', text: 'Coast walk · 11\u00a0km · 6 hours', linkLabel: '', link: entryLink(ID.headlandWalk) },
            { id: 'r2', mapNumber: '2', label: 'Estuary Paddle', text: 'Sea kayak · 6\u00a0km · 4 hours', linkLabel: '', link: entryLink(ID.estuaryPaddle) },
            { id: 'r3', mapNumber: '3', label: 'Ridge Day', text: 'Hill walk · 15\u00a0km · 7 hours', linkLabel: '', link: entryLink(ID.ridgeDay) },
            { id: 'r4', mapNumber: '4', label: 'Marsh Birds', text: 'Wildlife walk · 3\u00a0km · 3 hours', linkLabel: '', link: entryLink(ID.marshBirds) },
            { id: 'r5', mapNumber: '5', label: 'Valley Cycle', text: 'Cycle ride · 25\u00a0km · 5 hours', linkLabel: '', link: entryLink(ID.valleyCycle) }
          ]
        // The days out are places before they are products: one map of the coast, and the list is its key.
        }, { variant: { layout: 'map' } }),
        b.place('team.grid', {
          eyebrow: 'Who leads the day',
          heading: 'Two local guides, ten guests at most',
          headingLevel: 'h2',
          lead: 'Both know these routes well, and keep the group small enough to talk to everyone.',
          people: [
            { id: 'p1', portrait: sampleImage('ot-guide-1'), name: 'Maren Holt', role: 'Coast and water', bio: 'Maren leads the headland walk and the estuary paddle.', link: pageLink('about') },
            { id: 'p2', portrait: sampleImage('ot-guide-2'), name: 'Idris Vane', role: 'Hills and cycling', bio: 'Idris leads the ridge, the marsh walk and the cycle ride.', link: pageLink('about') }
          ]
        }),
        listFrom(b, b.place('listing.cards', { eyebrow: 'The tours', heading: 'Three to start with', headingLevel: 'h2', lead: 'A cliff walk, a sea kayak and a day on the ridge, each with a local guide. Prices are illustrative.', columns: '3', cardCue: 'See the itinerary', factLabel1: 'Length', factLabel2: 'Pace', factLabel3: 'Start', factLabel4: 'Suits', actionLabel: '', actionLink: NONE }), 'tours', { limit: 3 }),
        // Route 1 on the map, seen from the path itself, with its day set out under it.
        b.place('hero.panorama', {
          eyebrow: '', heading: '', headingLevel: 'h2', lead: '',
          image: sampleImage('ot-hero'), primaryLabel: '', primaryLink: NONE, secondaryLabel: '', secondaryLink: NONE, note: '', facts: []
        }, { variant: { layout: 'panel-flush' }, overrides: { image: { base: { objectPosition: '78% 50%' } } } }),
        b.place('trip.itinerary', {
          eyebrow: '', heading: 'A day on the Headland Walk', headingLevel: 'h2',
          lead: 'About six hours and 11\u00a0km on uneven ground, for ages ten and over, from the harbour car park and back.',
          items: [
            { id: 'h1', time: '09:30', title: 'Meet at the harbour car park', place: 'Harbour car park', text: 'A short welcome and a check of boots and weather.' },
            { id: 'h2', time: '10:00', title: 'Up onto the headland', place: 'South headland', text: 'A steady climb, then the path runs level along the cliff.' },
            { id: 'h3', time: '12:30', title: 'Lunch in the sheltered bay', place: 'Pebble bay', text: 'A long stop out of the wind.' },
            { id: 'h4', time: '14:30', title: 'Back by the inland track', place: 'Farm track', text: 'The path returns through fields to the harbour.' }
          ],
          note: 'Times are a guide and change with the weather and the group.'
        }, { variant: { tone: 'muted' } }),
        b.place('faq.list', {
          eyebrow: 'Before you ask', heading: 'Meeting, weather and who it suits', headingLevel: 'h2', lead: '',
          items: [
            { id: 'q1', question: 'Where do we meet?', answer: ['Each tour page names its meeting point and time. The Headland Walk meets at the harbour car park at half past nine.'] },
            { id: 'q2', question: 'What if the weather is bad?', answer: ['We go out in most weather and say what to wear. If it is unsafe we change the route or the day and tell you as early as we can.'] },
            { id: 'q3', question: 'Is it right for us?', answer: ['Each tour page says its pace, its distance and who it suits. Most tours take children from about ten. If you are unsure, ask us.'] }
          ],
          structuredData: false
        }),
        b.place('booking.panel', {
          eyebrow: 'Plan a day', heading: 'Tell us which tour and when',
          lead: 'Tell us the tour, the dates you have in mind and who is coming.',
          primaryLabel: 'Ask about dates', primaryLink: pageLink('book'), secondaryLabel: 'Read all the FAQs', secondaryLink: pageLink('faqs'),
          details: [{ id: 'd1', label: 'We reply', value: 'With the dates we run it and the price for your group' }, { id: 'd2', label: 'Once agreed', value: 'The guide writes with the meeting point and what to bring' }],
          phone: '+44 1632 960371', email: 'hello@opentrail.example',
          note: 'An enquiry is not a booking.'
        })
      ]),
      kitPage({ key: 'tours', title: 'Tours', route: '/tours/', description: 'Every tour from {siteName}, with its duration, meeting point, pace and group size.' }, (b) => [
        b.place('intro.page', { eyebrow: 'Tours', heading: 'Five days out', headingLevel: 'h1', lead: 'Dates are by enquiry: tell us the tour and when you would like to come, and we reply with the dates we can run it. Prices are illustrative.', showBreadcrumbs: false }, { variant: { tone: 'default', layout: 'key' } }),
        listFrom(b, b.place('listing.cards', { eyebrow: '', heading: '', headingLevel: 'h2', lead: '', columns: '2', cardCue: 'See the itinerary', factLabel1: 'Length', factLabel2: 'Pace', factLabel3: 'Start', factLabel4: 'Suits' }, { variant: { layout: 'column' } }), 'tours'),
        b.place('booking.panel', { eyebrow: '', heading: 'Not sure which?', lead: 'Write to us and we will suggest the tours that suit you.', primaryLabel: 'Ask about dates', primaryLink: pageLink('book'), secondaryLabel: '', details: [{ id: 'd1', label: 'You tell us', value: 'What you like doing and how long you would like to be out' }, { id: 'd2', label: 'We reply', value: 'With the tours that suit, and their dates' }], phone: '+44 1632 960371', email: 'hello@opentrail.example', note: 'An enquiry is not a booking.' }, { variant: { layout: 'line' } })
      ]),
      kitPage({ key: 'about', title: 'About', route: '/about/', description: 'The guides who lead the tours at {siteName}.' }, (b) => [
        b.place('hero.panorama', {
          eyebrow: 'About', heading: 'The people who lead the days', headingLevel: 'h1', lead: 'Two guides, both local, who lead every tour themselves.',
          image: sampleImage('ot-ridge-1'), primaryLabel: '', secondaryLabel: '', note: '',
          // Home's column of tours becomes how the two of them lead a day.
          routesLabel: 'How they lead',
          routes: [
            { id: 'r1', label: 'Ten people at most', text: 'So the guide can talk to everyone.', linkLabel: '', link: NONE },
            { id: 'r2', label: 'Your pace', text: 'The stops fit the people who come.', linkLabel: '', link: NONE },
            { id: 'r3', label: 'A change of route', text: 'If the weather turns, we say so and tell you why.', linkLabel: '', link: NONE }
          ]
        }, { variant: { layout: 'index', shape: 'wide' } }),
        b.place('team.grid', {
          eyebrow: '', heading: '', headingLevel: 'h2', lead: '',
          people: [
            { id: 'p1', portrait: sampleImage('ot-guide-1'), name: 'Maren Holt', role: 'Lead guide, coast and water', bio: 'Maren grew up on the estuary and leads the headland and paddle tours.', link: NONE },
            { id: 'p2', portrait: sampleImage('ot-guide-2'), name: 'Idris Vane', role: 'Guide, hills and cycling', bio: 'Idris leads the ridge, the marsh walk and the cycle ride.', link: NONE }
          ]
        }),
        b.place('content.media', {
          eyebrow: 'Why small groups', heading: 'A day that suits the people on it',
          body: ['We cap every group so we can adjust the pace and the stops to the people who come. If the weather turns we change the route and tell you why.'],
          points: [], image: sampleImage('ot-headland-2'), actionLabel: 'Ask about dates', actionLink: pageLink('book'), linkLabel: '', link: NONE
        }, { variant: { layout: 'media-end', tone: 'muted' } })
      ]),
      kitPage({ key: 'faqs', title: 'FAQs', route: '/faqs/', description: 'Practical answers about the tours at {siteName}.' }, (b) => [
        // Two heights at one window: who the marsh walk suits, before a word is read.
        b.place('hero.panorama', {
          eyebrow: '', heading: 'Can children come?', headingLevel: 'h1', lead: 'Marsh Birds is for all ages. Most other tours take children from about ten, and each tour’s page says who it suits.',
          image: sampleImage('ot-hide'), primaryLabel: '', secondaryLabel: '', note: ''
        }, { variant: { layout: 'inside' } }),
        b.place('faq.list', {
          eyebrow: '', heading: '', headingLevel: 'h2', lead: '',
          items: [
            { id: 'q2', question: 'What happens if the weather is bad?', answer: ['We go out in most weather and say what to wear. If it is unsafe we change the route or the day and tell you as early as we can.'] },
            { id: 'q3', question: 'How fit do I need to be?', answer: ['Each tour page says its pace and distance. If you are unsure, ask us.'] },
            { id: 'q5', question: 'Can I bring a dog?', answer: ['Dogs are welcome on the Headland Walk and the Ridge Day if kept on a lead. Please tell us when you ask.'] },
            { id: 'q6', question: 'Is food included?', answer: ['Each page lists what is included. Most tours include a hot drink; lunch is your own unless the page says otherwise.'] },
            { id: 'q7', question: 'Can you run a private tour?', answer: ['Yes. Tell us who is coming and what you would like to do, and we will plan a day to suit.'] },
            { id: 'q1', question: 'How do I book a tour?', answer: ['Send an enquiry from the Contact and booking page with the tour, the date you would like and the number of people. We reply with dates and the price, and confirm once we have agreed them.'] }
          ],
          structuredData: true
        }, { variant: { layout: 'beside' } }),
        b.place('booking.panel', { eyebrow: '', heading: 'Tell us which tour and when', lead: 'Tell us the tour, the dates you have in mind and who is coming.', primaryLabel: 'Ask about dates', primaryLink: pageLink('book'), secondaryLabel: 'See the tours', secondaryLink: pageLink('tours'), details: [], phone: '', email: '', note: 'An enquiry is not a booking.' }, { variant: { layout: 'line' } })
      ]),
      kitPage({ key: 'book', title: 'Contact and booking', route: '/contact/', description: 'Ask {siteName} about a tour.' }, (b) => [
        b.place('contact.form', {
          eyebrow: 'Contact and booking',
          heading: 'Ask about a tour',
          headingLevel: 'h1',
          lead: 'Choose a tour and tell us who is coming. This is an enquiry, not a booking: we reply with dates and the price, and confirm once we agree.',
          routesHeading: 'Talk to a guide',
          routes: [
            { id: 'r1', icon: 'phone', label: 'Phone', value: '+44 1632 960371', link: { type: 'tel', target: '+441632960371' } },
            { id: 'r2', icon: 'mail', label: 'Email, usually same day', value: 'hello@opentrail.example', link: { type: 'email', target: 'hello@opentrail.example' } }
          ],
          nextHeading: 'How a date is fixed',
          next: [
            { id: 'n1', title: 'We reply', text: 'Usually the same day, with the dates we run the tour and the price for your group.' },
            { id: 'n2', title: 'You decide', text: 'Take your time. Nothing is booked until you say so.' },
            { id: 'n3', title: 'We confirm', text: 'By email, with the meeting point and what to bring.' }
          ],
          optionalLabel: 'optional',
          setupNote: 'You can call or email us directly.',
          privacyNotice: ['A guide will use your details to check the date and reply about your group. Please leave medical details out of your message.'],
          fields: [
            { id: 'f1', label: 'Tour', name: 'tour', type: 'select', required: true, placeholder: 'Choose a tour', hint: '', prefillFrom: 'about', options: [{ id: 'o1', label: 'Headland Walk' }, { id: 'o2', label: 'Estuary Paddle' }, { id: 'o3', label: 'Ridge Day' }, { id: 'o4', label: 'Marsh Birds' }, { id: 'o5', label: 'Valley Cycle' }, { id: 'o6', label: 'A private tour' }] },
            { id: 'f2', label: 'Your name', name: 'name', type: 'text', required: true, placeholder: '', hint: '' },
            { id: 'f3', label: 'Email', name: 'email', type: 'email', required: true, placeholder: '', hint: '' },
            { id: 'f4', label: 'Preferred date', name: 'date', type: 'date', required: false, placeholder: '', hint: '', minDate: 'today' },
            { id: 'f5', label: 'Number of people', name: 'people', type: 'number', required: true, placeholder: '', hint: 'Including children. Each tour’s page gives its group size, up to 10', minNumber: '1', maxNumber: '10', wholeNumbers: true },
            { id: 'f6', label: 'Anything we should know', name: 'message', type: 'textarea', required: false, placeholder: '', hint: 'Tell us about the pace and terrain that suit your group' }
          ],
          endpoint: '', accessKey: '', submitLabel: 'Send enquiry', successMessage: 'Thank you. We will reply with dates and the price. This is not yet a booking.', errorMessage: 'Sorry, your enquiry was not sent. Please try again.'
        }, { variant: { layout: 'key' } })
      ])
    ],
    collections: [
      {
        key: 'tours',
        settings: {
          name: 'Tours',
          singularName: 'Tour',
          route: '/tours/',
          kind: 'structured',
          pages: { detail: true, archive: false },
          cardFields: RECORD_FACTS,
          fields: listingFields(['Length', 'Pace', 'Start', 'Suits'], {
            routeMap: { type: 'image', label: 'Map of the route', description: 'Give each step of the itinerary the number this map has for it.', default: { assetId: null, alt: '' } },
            itinerary: {
              type: 'list',
              label: 'Itinerary',
              itemLabel: 'Step',
              titleField: 'title',
              fields: {
                time: { type: 'string', label: 'Time or day', default: '' },
                title: { type: 'string', label: 'Step', default: '', required: true },
                place: { type: 'string', label: 'Place', default: '' },
                text: { type: 'string', label: 'Detail', default: '' },
                mapNumber: { type: 'string', label: 'Number on the map', default: '', maxLength: 3, description: 'The number the map of the route gives this step. Keep it when you move the step. Leave all of them empty to number the steps by their order. Once one has a number, a step without one shows none.' }
              },
              default: [],
              max: 16
            },
            ...contactFields('+44 1632 960371', 'hello@opentrail.example')
          })
        },
        entryLayout: 'tour',
        entries: TOURS
      }
    ]
  },
  {
    header: (b) => [
      b.place('shell.header', {
        siteName: '{siteName}',
        links: [
          { id: 'h1', label: 'Tours', link: pageLink('tours'), sub: false },
          { id: 'h2', label: 'About', link: pageLink('about'), sub: false },
          { id: 'h3', label: 'FAQs', link: pageLink('faqs'), sub: false }
        ],
        ctaLabel: 'Ask about dates',
        ctaLink: pageLink('book')
      })
    ],
    footer: (b) => [
      b.place('shell.footer', {
        siteName: '{siteName}',
        tagline: 'Small-group guided days on the coast and in the hills.',
        links: [
          { id: 'f1', label: 'Tours', link: pageLink('tours'), column: '1' },
          { id: 'f2', label: 'About', link: pageLink('about'), column: '1' },
          { id: 'f3', label: 'FAQs', link: pageLink('faqs'), column: '1' },
          { id: 'f4', label: 'Contact and booking', link: pageLink('book'), column: '1' }
        ],
        contactHeading: 'Contact',
        contact: [
          { id: 'c1', label: 'hello@opentrail.example', link: { type: 'email', target: 'hello@opentrail.example' } },
          { id: 'c2', label: '+44 1632 960371', link: { type: 'tel', target: '+441632960371' } },
          { id: 'c3', label: 'Meeting points on each tour page', link: { type: 'none', target: '' } }
        ],
        copyright: '© {year} {siteName}.'
      })
    ]
  }
);
