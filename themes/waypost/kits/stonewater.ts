/**
 * The Stonewater Residences kit: a residential development on a waterfront (fictional). Home leads with the plan of one
 * home, the other three a choice away, and an illustrative rendering of the buildings; Development explains the scheme, shows the masterplan and the amenities;
 * Homes lists the four home types with the same facts in the same order on every card; each home has a page with its
 * floorplan; Location gives concrete distances; Progress is a dated log (a collection, so every update has a page and
 * the index is generated); Enquire asks for details or the brochure.
 *
 * Route plan: / · /development/ · /homes/ Homes (a page listing the `homes` collection) · /homes/<home>/ each home ·
 * /location/ · /progress/ Progress (the `progress` collection's own index) · /progress/<update>/ · /enquire/ Enquire
 * (key `book`: every home's enquiry button goes there).
 * Every picture of the building is an illustrative rendering and is labelled so where it is shown. No returns, no
 * guarantees, no scarcity: prices are on request and the sale position is not shown.
 */
import type { SiteKit } from '@catalogue/content';
import { kitPage, pageLink, sampleImage, sampleRef, siteKit } from '@catalogue/content-dsl';
import { entryLink, listFrom, listing, listingFields, pictureList, pictures, planList, PLAN_CARD_FIELDS, contactFields, RECORD_FACTS } from './shared';

const NONE = { type: 'none', target: '' };
const NO_PICTURE = { assetId: null, alt: '' };
const RENDER = 'Illustrative rendering';

/** The four homes' entry IDs, so the pages can link to each. */
const ID = { quayOne: 'en_srquayone', quayTwo: 'en_srquaytwo', terraceThree: 'en_srterracethree', roofFour: 'en_srrooffour' };

/** How the plans on Home read a home, so its name, area and page are always the record's own. */
const COMPARE_FIELDS = { name: 'title', size: 'field.fact2', plan: 'field.comparePlan', width: 'field.compareWidth', text: 'field.compareLine', link: 'entryLink' };

const HOMES = [
  listing(
    {
      title: 'Quay One',
      slug: 'quay-one',
      entryId: ID.quayOne,
      kicker: 'One-bedroom apartment',
      excerpt: 'A one-bedroom apartment: the living room and its balcony on one side of the hall, the bedroom on the other.',
      image: 'sr-unit-a',
      card: ['1', '54 m²', 'Balcony'],
      price: 'Price on request',
      priceNote: '',
      status: 'Under construction',
      facts: [['Type', 'Apartment'], ['Bedrooms', '1'], ['Floors', '1'], ['Outdoor space', 'Balcony']],
      gallery: [['sr-unit-a', `${RENDER}: the living space and balcony`]],
      galleryKeepsImage: true,
      body: ['Quay One is the smallest home in the development. Its kitchen runs along one wall of the living room.'],
      extra: {
        comparePlan: sampleImage('sr-home-a'),
        compareWidth: 9.5,
        compareLine: 'One bedroom and a balcony.',
        plan: { assetId: sampleRef('sr-plan-a'), alt: 'Plan of Quay One, one floor' },
        plans: pictures([['sr-plan-a', 'Quay One, one floor', 'The front door opens into the hall. The bedroom is across the hall from the living room, with the bathroom and a store beside it.']]).map((plan) => ({ ...plan, reference: 'A' })),
        planDetails: [{
          id: 'd1', plan: 'A', x: 60, y: 14, width: 36.5, height: 40,
          title: 'A store by the bedroom door',
          text: 'It is 2.4 m long and sits between the bedroom and the bathroom.'
        }]
      }
    },
    0
  ),
  listing(
    {
      title: 'Quay Two',
      slug: 'quay-two',
      entryId: ID.quayTwo,
      kicker: 'Two-bedroom apartment',
      excerpt: 'A two-bedroom apartment; the main bedroom has an en-suite and a walk-in wardrobe.',
      image: 'sr-unit-b',
      card: ['2', '76 m²', 'Balcony'],
      price: 'Price on request',
      priceNote: '',
      status: 'Under construction',
      facts: [['Type', 'Apartment'], ['Bedrooms', '2'], ['Floors', '1'], ['Outdoor space', 'Balcony']],
      gallery: [['sr-unit-b', `${RENDER}: the living and dining space`]],
      galleryKeepsImage: true,
      body: ['The hall opens into the living, kitchen and dining room, with the balcony beyond. A short passage separates the two bedrooms from the living space.'],
      extra: {
        comparePlan: sampleImage('sr-home-b'),
        compareWidth: 10.5,
        compareLine: 'Two bedrooms and a balcony.',
        plan: { assetId: sampleRef('sr-plan-b'), alt: 'Plan of Quay Two, one floor' },
        plans: pictures([['sr-plan-b', 'Quay Two, one floor', 'The second bedroom, a store and the shared bathroom all open off the passage.']]).map((plan) => ({ ...plan, reference: 'A' })),
        planDetails: [{
          id: 'd1', plan: 'A', x: 59, y: 30, width: 37.5, height: 26.5,
          title: 'Two doors off the main bedroom',
          text: 'One leads to the en-suite shower room. The other opens into the walk-in wardrobe.'
        }]
      }
    },
    1
  ),
  listing(
    {
      title: 'Terrace Three',
      slug: 'terrace-three',
      entryId: ID.terraceThree,
      kicker: 'Three-bedroom townhouse',
      excerpt: 'A townhouse on two floors: the kitchen, living room and garden terrace below, three bedrooms above.',
      image: 'sr-unit-c',
      card: ['3', '104 m²', 'Garden terrace'],
      price: 'Price on request',
      priceNote: '',
      status: 'Under construction',
      facts: [['Type', 'Townhouse'], ['Bedrooms', '3'], ['Floors', '2'], ['Outdoor space', 'Garden terrace']],
      gallery: [['sr-unit-c', `${RENDER}: the kitchen and garden terrace`]],
      galleryKeepsImage: true,
      body: ['Terrace Three has its own front door. On the ground floor, a wide opening connects the living room to the kitchen and dining area.'],
      extra: {
        comparePlan: sampleImage('sr-home-c'),
        compareWidth: 15.3,
        compareLine: 'Three bedrooms on two floors, and a garden terrace.',
        plan: { assetId: sampleRef('sr-plan-c'), alt: 'Plan of Terrace Three, both floors' },
        plans: pictures([['sr-plan-c', 'Terrace Three, both floors', 'The cloakroom is off the hall and the utility room opens off the kitchen. Upstairs, three bedrooms, a bathroom and a store lead off the landing.']]).map((plan) => ({ ...plan, reference: 'A' })),
        planDetails: [{
          id: 'd1', plan: 'A', x: 0.5, y: 59, width: 29.5, height: 40.5,
          title: 'Kitchen and garden terrace',
          text: 'From the dining area you can step straight out onto the garden terrace.'
        }]
      }
    },
    2
  ),
  listing(
    {
      title: 'Roof Four',
      slug: 'roof-four',
      entryId: ID.roofFour,
      kicker: 'Three-bedroom penthouse',
      excerpt: 'A top-floor penthouse; the living room opens onto the roof terrace, and the main bedroom has an en-suite.',
      image: 'sr-unit-d',
      card: ['3', '117 m²', 'Roof terrace'],
      price: 'Price on request',
      priceNote: '',
      status: 'Under construction',
      facts: [['Type', 'Penthouse'], ['Bedrooms', '3'], ['Floors', '1'], ['Outdoor space', 'Roof terrace']],
      gallery: [['sr-unit-d', `${RENDER}: the roof terrace`]],
      galleryKeepsImage: true,
      body: ['Roof Four takes the top floor. The lift opens into its own lobby, and the entrance hall leads through to the living room and kitchen.'],
      extra: {
        comparePlan: sampleImage('sr-home-d'),
        compareWidth: 13,
        compareLine: 'Three bedrooms and a roof terrace.',
        plan: { assetId: sampleRef('sr-plan-d'), alt: 'Plan of Roof Four, top floor' },
        plans: pictures([['sr-plan-d', 'Roof Four, top floor', 'A gallery leads to three bedrooms and the bathroom. The main bedroom has an en-suite. A utility room and a store open off the entrance hall.']]).map((plan) => ({ ...plan, reference: 'A' })),
        planDetails: [{
          id: 'd1', plan: 'A', x: 41, y: 62, width: 36, height: 30,
          title: 'Living room and roof terrace',
          text: 'The living room opens onto a terrace facing the water. It measures 7 m by 3 m.'
        }]
      }
    },
    3
  )
];

// Each seeded update says it is a sample in its own excerpt, so the framing travels with it to the archive and its page.
const update = (title: string, date: string, excerpt: string, image: string, inside: { image: string; alt: string }, body: string[]) => ({
  title,
  publishedAt: date,
  draft: false,
  excerpt: `Illustrative update. ${excerpt}`,
  featuredImage: `@media:${image}`,
  body: body.join('\n\n'),
  values: { inside: { assetId: sampleRef(inside.image), alt: inside.alt }, gallery: [] }
});

export const STONEWATER_KIT: SiteKit = siteKit(
  {
    id: 'stonewater',
    name: 'Stonewater Residences',
    description: 'For a new-build residential development or property developer: it opens on the building with one home’s plan laid into it, then every home at one scale, with floorplans and labelled renderings, the masterplan, the location, a dated construction progress log and a brochure enquiry page.',
    siteTypes: ['business'],
    tags: ['property developer', 'new build', 'residential development', 'apartments', 'off-plan', 'floorplans', 'real estate', 'construction updates'],
    sampleSiteName: 'Stonewater Residences',
    siteDescription: '{siteName} is a waterfront residential development. See the homes, the location and how building is going.',
    variation: 'slate',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/' }, (b) => [
        // One picture: the building as it will stand, and one home out of it laid into its corner at a size to be read.
        b.place('hero.inset', {
          heading: 'Limestone homes by the water',
          headingLevel: 'h1',
          lead: 'Apartments, a townhouse and a penthouse on the promenade, under construction. Prices are on request.',
          primaryLabel: 'See the homes',
          primaryLink: pageLink('homes'),
          secondaryLabel: 'Request the brochure',
          secondaryLink: pageLink('book'),
          image: sampleImage('sr-close'),
          caption: RENDER,
          drawing: sampleImage('sr-home-d'),
          drawingName: 'Roof Four',
          drawingText: '117 m²',
          drawingLinkLabel: 'See the plan',
          drawingLink: entryLink(ID.roofFour)
        }),
        // Nobody can visit a home that isn't built, so here is the next best thing: its plan at full size underfoot.
        b.place('hero.ground', {
          heading: 'Lie down where your bed will be',
          headingLevel: 'h2',
          lead: 'The homes are still going up, so we chalk each plan on the promenade at full size. This one is Roof Four.',
          primaryLabel: 'Walk round a home',
          primaryLink: pageLink('book'),
          secondaryLabel: 'See the homes',
          secondaryLink: pageLink('homes'),
          note: 'Thursday to Sunday, 10am to 4pm, if it is dry.',
          image: sampleImage('sr-chalk')
        }),
        // Then all of them, a choice away from each other and all at one scale.
        listFrom(
          b,
          b.place('hero.plans', {
            eyebrow: '',
            heading: 'The homes, drawn to one scale',
            headingLevel: 'h2',
            lead: 'Choose one to see its plan. The larger the drawing, the larger the home.',
            homes: [],
            homeLinkLabel: 'See this home',
            firstHome: 2,
            primaryLabel: '',
            primaryLink: pageLink('homes'),
            secondaryLabel: '',
            secondaryLink: pageLink('book'),
            note: '',
            image: { assetId: null, alt: '' },
            caption: ''
          }),
          'homes',
          { prop: 'homes', fields: COMPARE_FIELDS, where: [{ field: 'field.comparePlan', op: 'exists' }], limit: 6 }
        ),
        // The plans above compare the homes by size and shape; this list compares what each has and leads to each home's
        // page. On a phone each picture stands beside its name, so two homes can be read at once.
        listFrom(
          b,
          b.place('listing.cards', { eyebrow: 'Homes', heading: 'Compare the homes', headingLevel: 'h2', lead: 'Bedrooms, floor area and outside space, side by side. Open any home for its plan. Pictures are illustrative renderings.', columns: '2', cardCue: 'See the home and plan', imageLabel: 'Illustrative rendering', factLabel1: 'Bedrooms', factLabel2: 'Size', factLabel3: 'Outside', phonePicture: 'beside' }, { variant: { tone: 'muted', layout: 'rows' } }),
          'homes'
        ),
        // The scheme is told by its drawing, at the drawing's own ratio: the plan's thin lines are this kit's place cue.
        b.place('floorplan.sheet', {
          eyebrow: 'The scheme',
          heading: 'Four gabled buildings on the promenade',
          headingLevel: 'h2',
          lead: 'Blocks A and B are the four limestone buildings on the water, two in each, either side of a courtyard garden that opens onto the promenade. Block C runs along the access road behind them, beside the residents’ cycle store and parking.',
          items: [{ id: 'm1', label: 'The site', image: sampleImage('sr-masterplan'), caption: 'Blocks A and B either side of the courtyard garden, Block C behind it on the access road', downloadLabel: '', downloadLink: NONE }],
          note: 'The masterplan is illustrative, not to scale, and may change.'
        }),
        b.place('area.guide', {
          eyebrow: 'Where it is', heading: 'Across from the old harbour', headingLevel: 'h2', lead: 'On the promenade, with the station, the shops and the school on foot.',
          items: [
            { id: 'n1', name: 'The railway station', kind: 'Travel', distance: '8 min walk', text: 'Trains to the city.', link: NONE },
            { id: 'n2', name: 'The high street', kind: 'Shops', distance: '5 min walk', text: 'Shops, cafés and a surgery.', link: NONE },
            { id: 'n3', name: 'The primary school', kind: 'School', distance: '12 min walk', text: 'Along the promenade and up the hill.', link: NONE }
          ],
          note: 'Times are estimates supplied by the developer and may vary.'
        }, { variant: { tone: 'muted' } }),
        b.place('blog.posts', { eyebrow: 'Progress', heading: 'How building is going', lead: 'Dated updates from the site. In this sample site the updates and their dates are illustrative.', collection: '@collection:progress', count: 3, columns: '3', showExcerpt: true, showDate: true, showAuthor: false, showCategories: false, showReadMore: false, readMoreLabel: 'Read the update' }, { variant: { layout: 'latest' } }),
        b.place('booking.panel', {
          eyebrow: 'Find out more',
          heading: 'Ask about a home, or for the brochure',
          lead: 'Ask for the brochure, or tell us which home interests you and we will send its current price and plans. Then visit the sales suite, or ask us how reserving works.',
          primaryLabel: 'Send an enquiry',
          primaryLink: pageLink('book'),
          secondaryLabel: '',
          details: [{ id: 'd1', label: 'Sales suite', value: 'The Promenade, beside Block A' }, { id: 'd2', label: 'Open', value: 'Thursday to Sunday, 10am to 4pm' }],
          phone: '+44 1632 960518',
          email: 'sales@stonewater.example',
          note: 'An enquiry is not a reservation.'
        }, { variant: { tone: 'default' } })
      ]),
      kitPage({ key: 'development', title: 'Development', route: '/development/', description: 'The scheme at {siteName}: the masterplan, the shared spaces and what each home has.' }, (b) => [
        b.place('hero.panorama', {
          eyebrow: 'Development', heading: 'The scheme', headingLevel: 'h1', lead: 'Four gabled buildings on the water, in Blocks A and B, with Block C behind them and a garden they all share.',
          image: sampleImage('sr-unit-d'), caption: RENDER, primaryLabel: '', secondaryLabel: '', note: '',
          factsLabel: 'The scheme',
          facts: [
            { id: 'a1', label: 'Stage', value: 'Under construction' },
            { id: 'a2', label: 'Blocks', value: 'A, B and C' },
            { id: 'a3', label: 'Garden', value: 'Shared courtyard' },
            { id: 'a4', label: 'Access', value: 'Lifts to every apartment' }
          ]
        }, { variant: { layout: 'sheet' } }),
        b.place('floorplan.sheet', {
          eyebrow: '',
          heading: '',
          headingLevel: 'h2',
          lead: '',
          items: [{ id: 'm1', label: 'Masterplan', image: sampleImage('sr-masterplan'), caption: 'Blocks A and B, two gabled buildings in each, face the water either side of the courtyard garden; Block C runs along the access road behind. Not to scale', downloadLabel: '', downloadLink: NONE }],
          note: 'The masterplan and the shared spaces are as planned, and may change as the building goes on.'
        }),
        b.place(
          'features.grid',
          {
            eyebrow: '',
            heading: 'The shared spaces',
            headingLevel: 'h2',
            lead: '',
            items: [
              { id: 'f1', icon: 'trees', image: { assetId: null, alt: '' }, group: '', title: 'Courtyard', description: 'A planted garden between Blocks A and B, open to the promenade and shared by every home.', linkLabel: '', link: NONE },
              { id: 'f2', icon: 'bike', image: { assetId: null, alt: '' }, group: '', title: 'Bike store', description: 'A covered residents’ cycle store beside Block C.', linkLabel: '', link: NONE },
              { id: 'f3', icon: 'users', image: { assetId: null, alt: '' }, group: '', title: 'Residents’ room', description: 'A small room for meetings and gatherings.', linkLabel: '', link: NONE },
              { id: 'f4', icon: 'car', image: { assetId: null, alt: '' }, group: '', title: 'Parking', description: 'Spaces off the access road, some with charging points for electric cars.', linkLabel: '', link: NONE },
              { id: 'f5', icon: 'waves', image: { assetId: null, alt: '' }, group: '', title: 'Promenade', description: 'A public path along the water, open to everyone.', linkLabel: '', link: NONE },
              { id: 'f6', icon: 'accessibility', image: { assetId: null, alt: '' }, group: '', title: 'Step-free access', description: 'Lifts serve every apartment floor, and the entrance is level with the street.', linkLabel: '', link: NONE }
            ]
          },
          { variant: { tone: 'muted' } }
        ),
        b.place('booking.panel', { eyebrow: '', heading: 'Ask about a home, or for the brochure', lead: 'Tell us which home interests you and we will send its current price and plans, or the brochure.', primaryLabel: 'Send an enquiry', primaryLink: pageLink('book'), secondaryLabel: 'See the homes', secondaryLink: pageLink('homes'), details: [], phone: '', email: '', note: 'An enquiry is not a reservation.' }, { variant: { tone: 'default' } })
      ]),
      kitPage({ key: 'homes', title: 'Homes', route: '/homes/', description: 'The four types of home at {siteName}, with size, bedrooms and outdoor space.' }, (b) => [
        // The four homes on one drawing, at one scale: what 54 m² is beside 117 m², before any of them is read about. The
        // drawing is on the page's own ground and is always shown whole, so no edge of it is cut and no home is resized.
        b.place('hero.split', {
          eyebrow: 'Homes', heading: 'The homes, at one scale', headingLevel: 'h1', lead: 'Side by side, so you can see what each size means. Drawings are illustrative and prices are on request.',
          image: sampleImage('sr-homes-scale'), primaryLabel: 'Ask about a home', primaryLink: pageLink('book'), secondaryLabel: ''
        }, { overrides: { container: { base: { 'var:copyShare': 4 } }, figure: { base: { aspectRatio: '7/5' } }, media: { base: { objectFit: 'contain' } } } }),
        listFrom(b, b.place('listing.cards', { eyebrow: '', heading: '', headingLevel: 'h2', lead: '', columns: '2', cardCue: 'See the home and plan', imageLabel: 'Illustrative rendering', factLabel1: 'Bedrooms', factLabel2: 'Size', factLabel3: 'Outside', leadWith: 'plan' }, { variant: { layout: 'rows' } }), 'homes', { fields: PLAN_CARD_FIELDS }),
        b.place('booking.panel', { eyebrow: '', heading: 'Ask about a home, or for the brochure', lead: 'Tell us which home interests you and we will send its current price and plans, or the brochure.', primaryLabel: 'Send an enquiry', primaryLink: pageLink('book'), secondaryLabel: '', details: [], phone: '', email: '', note: 'An enquiry is not a reservation.' }, { variant: { tone: 'default' } })
      ]),
      kitPage({ key: 'location', title: 'Location', route: '/location/', description: 'Where {siteName} is and how far everything else is.' }, (b) => [
        // Where the garden ends and the public path begins: the question every waterside buyer asks.
        b.place('hero.panorama', {
          eyebrow: '', heading: 'The promenade is for everyone. The garden is for residents.', headingLevel: 'h1',
          lead: 'It is a 5 minute walk to the shops, 8 to the station and 12 to the school, or 10 minutes by bike to the old town. Times are from the front door, as the developer estimates them.',
          image: sampleImage('sr-garden'), caption: 'Illustrative rendering', primaryLabel: '', secondaryLabel: '', note: ''
        }, { variant: { layout: 'inside' } }),
        b.place('place.arrival', {
          eyebrow: 'Where it is',
          heading: 'On the waterside promenade',
          headingLevel: 'h2',
          lead: '',
          address: 'Stonewater Residences\nThe Promenade',
          items: [
            { id: 'l1', label: 'By train', text: 'The station is at the end of the high street, with trains to the city.' },
            { id: 'l4', label: 'By bike', text: 'The promenade leads to the old town and the park. Residents have a covered cycle store.' },
            { id: 'l5', label: 'On foot', text: 'The promenade runs the length of the site.' }
          ],
          directionsLabel: '',
          directionsLink: NONE,
          mapNote: '',
          image: sampleImage('sr-promenade'),
          caption: 'Illustrative view'
        }),
        b.place('faq.list', {
          eyebrow: 'Practical', heading: 'Getting about', headingLevel: 'h2', lead: '',
          items: [
            { id: 'q5', question: 'Is there parking?', answer: ['There are spaces off the access road, some with charging points. Allocation is agreed when you reserve a home.'] },
            { id: 'q8', question: 'Where is the sales suite?', answer: ['On the promenade, beside Block A. It is open Thursday to Sunday, 10am to 4pm.'] }
          ],
          structuredData: true
        }, { variant: { tone: 'muted' } }),
        b.place('booking.panel', { eyebrow: '', heading: 'Ask about a home, or for the brochure', lead: 'Tell us which home interests you and we will send its current price and plans, or the brochure.', primaryLabel: 'Send an enquiry', primaryLink: pageLink('book'), secondaryLabel: '', details: [], phone: '', email: '', note: 'An enquiry is not a reservation.' }, { variant: { tone: 'default' } })
      ]),
      kitPage({ key: 'book', title: 'Enquire', route: '/enquire/', description: 'Ask {siteName} about a home or request the brochure.' }, (b) => [
        b.place('contact.form', {
          eyebrow: 'Enquire',
          heading: 'Ask about a home',
          headingLevel: 'h1',
          lead: 'Ask about a home, request the brochure or talk to someone. This is an enquiry, not a reservation: we usually reply within a working day with the current details.',
          routesHeading: 'The sales suite',
          routes: [
            { id: 'r1', icon: 'phone', label: 'Phone', value: '+44 1632 960518', link: { type: 'tel', target: '+441632960518' } },
            { id: 'r2', icon: 'mail', label: 'Email', value: 'sales@stonewater.example', link: { type: 'email', target: 'sales@stonewater.example' } },
            { id: 'r3', icon: 'map-pin', label: 'Sales suite', value: 'The Promenade, beside Block A', link: NONE },
            { id: 'r4', icon: 'clock', label: 'Opening', value: 'Thursday to Sunday, 10am to 4pm', link: NONE }
          ],
          nextHeading: 'After you enquire',
          next: [
            { id: 'n1', title: 'We reply', text: 'Usually within a working day, with the current details, the brochure or a time to talk.' },
            { id: 'n2', title: 'Visit when you like', text: 'The sales suite is open Thursday to Sunday. An enquiry does not hold a home.' }
          ],
          optionalLabel: 'optional',
          setupNote: 'You can call or email us directly.',
          privacyNotice: ['The sales team will use these details to answer your enquiry about Stonewater. Please leave financial details out of your message.'],
          fields: [
            { id: 'f4', label: 'I would like', name: 'request', type: 'select', required: true, placeholder: 'Choose one', hint: '', options: [{ id: 'r1', label: 'Current details of a home' }, { id: 'r2', label: 'The brochure' }, { id: 'r3', label: 'To talk to someone' }, { id: 'r4', label: 'Something else' }] },
            { id: 'f1', label: 'Home', name: 'home', type: 'select', required: false, placeholder: 'No home in mind yet', hint: '', prefillFrom: 'about', options: [{ id: 'o1', label: 'Quay One' }, { id: 'o2', label: 'Quay Two' }, { id: 'o3', label: 'Terrace Three' }, { id: 'o4', label: 'Roof Four' }] },
            { id: 'f2', label: 'Your name', name: 'name', type: 'text', required: true, placeholder: '', hint: '' },
            { id: 'f3', label: 'Email', name: 'email', type: 'email', required: true, placeholder: '', hint: '' },
            { id: 'f5', label: 'Message', name: 'message', type: 'textarea', required: false, placeholder: '', hint: '' }
          ],
          endpoint: '',
          accessKey: '',
          submitLabel: 'Send enquiry',
          successMessage: 'Thank you. We will reply with the current details, the brochure or a time to talk. This is not a reservation.',
          errorMessage: 'Sorry, your enquiry was not sent. Please try again.'
        }, { variant: { layout: 'sheet' } }),
        b.place('faq.list', {
          eyebrow: 'Practical', heading: 'Timing, prices and plans', headingLevel: 'h2', lead: '',
          items: [
            { id: 'q1', question: 'When will the homes be ready?', answer: ['The progress log shows where the building has got to. We will give a completion date when we can stand behind it.'] },
            { id: 'q2', question: 'How much do the homes cost?', answer: ['Prices are on request. Enquire and we will reply with the current details.'] },
            { id: 'q3', question: 'Are the pictures of the finished buildings?', answer: ['No. They are illustrative renderings of the design.'] },
            { id: 'q4', question: 'Can I see a floorplan?', answer: ['Yes. Each home’s page has its floorplan, drawn at its natural ratio.'] },
            { id: 'q6', question: 'Can I get the brochure?', answer: ['Yes. Choose “The brochure” above and we will send it.'] }
          ],
          structuredData: true
        }, { variant: { tone: 'muted' } })
      ])
    ],
    collections: [
      {
        key: 'homes',
        settings: {
          name: 'Homes',
          singularName: 'Home',
          route: '/homes/',
          kind: 'structured',
          pages: { detail: true, archive: false },
          cardFields: RECORD_FACTS,
          fields: listingFields(['Bedrooms', 'Size', 'Outside'], {
            // The home's whole area, which its page, its card and the plans on Home all read. Each plan below gives its own.
            fact2: { type: 'string', label: 'Size', default: '', description: 'The home’s whole floor area, with its units, such as 76 m². Its card, the plans on Home and the top of its own page all show it. Each plan has a floor area of its own, so change that too. The drawing that opens the Homes page, and the one that opens Home, give sizes of their own: replace the drawing or its words when they change.' },
            plan: { type: 'image', label: 'Plan on the card', default: { assetId: null, alt: '' }, description: 'The plan the homes list shows for this home, whole, in place of its picture.' },
            comparePlan: { type: 'image', label: 'Drawing for comparing', default: { assetId: null, alt: '' }, description: 'The home from above on a transparent ground, trimmed to its walls, for a section that draws every home at one scale. A home without one is left out of it. The drawing that opens the Homes page is one picture of them all, so replace it when a home changes.' },
            compareWidth: { type: 'number', label: 'Width of that drawing', default: 10, min: 1, max: 200, step: 0.1, description: 'How wide the drawing is, in metres or any unit you keep to for every home. Change it with the drawing.' },
            compareLine: { type: 'string', label: 'Line beside that drawing', default: '' },
            plans: planList('Floorplans'),
            planDetails: {
              type: 'list',
              label: 'Enlarged details',
              itemLabel: 'Detail',
              titleField: 'title',
              description: 'Measure from the top left of the whole drawing, including its margins. Give each distance as a percentage of the picture width or height. Measure again when you change the plan’s picture.',
              fields: {
                plan: { type: 'string', label: 'Plan reference', default: '', maxLength: 24, description: 'The reference of the plan this detail enlarges, exactly as that plan gives it, capitals included. The detail stays with that drawing wherever it moves in the list, and shows nowhere when no plan, or more than one, has the reference.' },
                x: { type: 'number', label: 'From left (%)', default: 0, min: 0, max: 99, step: 0.1 },
                y: { type: 'number', label: 'From top (%)', default: 0, min: 0, max: 99, step: 0.1 },
                width: { type: 'number', label: 'Width (%)', default: 30, min: 1, max: 100, step: 0.1 },
                height: { type: 'number', label: 'Height (%)', default: 30, min: 1, max: 100, step: 0.1 },
                title: { type: 'string', label: 'Heading', default: '' },
                text: { type: 'string', label: 'Explanation', default: '', multiline: true }
              },
              default: [],
              max: 24
            },
            ...contactFields('+44 1632 960518', 'sales@stonewater.example')
          })
        },
        entryLayout: 'unit',
        entries: HOMES
      },
      {
        key: 'progress',
        settings: {
          name: 'Progress',
          singularName: 'Update',
          route: '/progress/',
          kind: 'editorial',
          fields: { inside: { type: 'image', label: 'Picture from inside', default: NO_PICTURE, description: 'Opens this update’s own page, from within the work. The featured picture shows it from outside, in the list.' }, gallery: pictureList('Pictures'), ...contactFields('+44 1632 960518', 'sales@stonewater.example') },
          archivePreset: { layout: 'featured', show: { author: false, categories: false, readMore: false } }
        },
        entryLayout: 'update',
        archiveLayout: 'progress-log',
        inMenu: false,
        entries: [
          update('Groundworks have started', '2025-11-21', 'The quay has been cleared and levelled, and the foundation trenches are being dug.', 'sr-progress-1', { image: 'sr-inside-1', alt: 'The view along a foundation trench, with its steel cage laid in it' }, [
            'The quay has been cleared and levelled for Blocks A and B, the four buildings on the water, and their foundation trenches are being dug. The foundations and then the concrete frames come next.',
            'Dates in this log are illustrative.'
          ]),
          update('The frame is rising', '2026-03-27', 'The concrete frames of Blocks A and B, the four buildings on the water, are up to their gables.', 'sr-progress-2', { image: 'sr-inside-2', alt: 'Looking up through the open concrete frame to the gable and the sky' }, [
            'Each floor was cast, left to cure and then carried the next. The crane stays until the roofs are on.', 'The stairs and lift shafts follow the frames. After them come the windows, so the rooms can dry out before the plastering starts.',
            'Dates in this log are illustrative.'
          ]),
          update('Cladding begins on the lower floors', '2026-11-20', 'Limestone cladding is going on to the lower floors, behind scaffolding.', 'sr-progress-3', { image: 'sr-inside-3', alt: 'The walkway between the scaffold and the new limestone, with one panel still to go on' }, [
            'The first limestone panels are on the lower floors. The timber details follow.',
            'Dates in this log are illustrative.'
          ])
        ]
      }
    ]
  },
  {
    header: (b) => [
      b.place('shell.header', {
        siteName: '{siteName}',
        links: [
          { id: 'h1', label: 'Development', link: pageLink('development'), sub: false },
          { id: 'h2', label: 'Homes', link: pageLink('homes'), sub: false },
          { id: 'h3', label: 'Location', link: pageLink('location'), sub: false },
          { id: 'h4', label: 'Progress', link: { type: 'collection', target: '@collection:progress' }, sub: false }
        ],
        ctaLabel: 'Enquire',
        ctaLink: pageLink('book')
      })
    ],
    footer: (b) => [
      b.place('shell.footer', {
        siteName: '{siteName}',
        tagline: 'Homes beside the water. Pictures of the buildings are illustrative renderings.',
        links: [
          { id: 'f1', label: 'Development', link: pageLink('development'), column: '1' },
          { id: 'f2', label: 'Homes', link: pageLink('homes'), column: '1' },
          { id: 'f3', label: 'Location', link: pageLink('location'), column: '1' },
          { id: 'f5', label: 'Progress', link: { type: 'collection', target: '@collection:progress' }, column: '1' },
          { id: 'f4', label: 'Enquire', link: pageLink('book'), column: '1' }
        ],
        contactHeading: 'Contact',
        contact: [
          { id: 'c1', label: 'sales@stonewater.example', link: { type: 'email', target: 'sales@stonewater.example' } },
          { id: 'c2', label: '+44 1632 960518', link: { type: 'tel', target: '+441632960518' } },
          { id: 'c3', label: 'Sales suite, The Promenade', link: { type: 'none', target: '' } }
        ],
        copyright: '© {year} {siteName}.'
      })
    ]
  }
);
