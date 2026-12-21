/**
 * The Interior designer kit: Stillform Interiors, a fictional studio. Home leads with a room; Projects is the archive,
 * with a page for each. Services and Approach lead to questions and a study of the materials in one room. About and
 * Contact finish it. Every project is a concept interior, and nothing claims a before-and-after, a client or an award.
 */
import { tok } from '@catalogue/dsl';
import type { SiteKit } from '@catalogue/content';
import { collectionLink, kitPage, pageLink, sampleImage, sampleRef, siteKit } from '@catalogue/content-dsl';
import { FINISHES, finishes, NO_LINK, type NavLink, shellFor, choices, paragraph, facts, projectFields, shots, statusValue, entry, entryLink } from './common';

/** The two rooms the opening pictures show, each of which its own caption leads to. */
const BLUE_LANDING = 'en_mullionbluelanding';
const READING_ROOM = 'en_mullionreadingroom';
/** The room the Materials page's samples are for. */
const OAK_KITCHEN = 'en_mullionoakkitchen';

const DESCRIPTION = '{siteName} is an independent interior design studio making calm, practical rooms. The projects shown are concept interiors.';

const CONCEPT = statusValue('Concept interior');

/** One picture of a finish, shown beside the room in the list of projects. */
const finishField = (label: string) => ({ type: 'image' as const, label, default: { assetId: null, alt: '' } });

/** A room's finishes for that list: the broadest, the next and the one that is noticed. */
const band = (main: string, second: string, accent: string) => ({
  mainFinish: sampleImage(`in-finish-${main}`),
  secondFinish: sampleImage(`in-finish-${second}`),
  accentFinish: sampleImage(`in-finish-${accent}`)
});

const NAV: NavLink[] = [['Projects', collectionLink('projects')], ['Services', pageLink('services')], ['Questions', pageLink('questions'), 'sub'], ['Approach', pageLink('approach')], ['Materials', pageLink('materials'), 'sub'], ['About', pageLink('about')], ['Contact', pageLink('contact')]];
const SHELL = shellFor({ nav: NAV, action: 'Arrange a consultation', actionLink: pageLink('contact'), tagline: 'Interior design for homes and workrooms. Projects shown are concept interiors.', prompt: 'A room that needs rethinking? Tell us about it.', email: 'hello@stillform.example' });

export const INTERIORS_KIT: SiteKit = siteKit(
  {
    id: 'mullion-interiors',
    name: 'Interior designer',
    description: 'Two rooms on a deep umber ground open this interior design portfolio. Each room has its own board of finishes. Explore three materials up close, follow a wall through four stages, compare services and plan a consultation.',
    variation: 'clay',
    siteTypes: ['portfolio', 'business'],
    tags: ['interior designer', 'interior design', 'interiors', 'decorator', 'home renovation', 'kitchen design', 'residential', 'portfolio', 'materials', 'consultation', 'FAQ'],
    sampleSiteName: 'Stillform Interiors',
    siteDescription: DESCRIPTION,
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: 'Interiors built on colour, daylight and a few good materials.' }, (b) => [
        b.place('hero.split', {
          eyebrow: 'Interior design',
          heading: 'Colour, light, a place to sit',
          lead: 'Rooms for homes and workplaces, built from one strong colour and very few things.',
          primaryLabel: 'Arrange a consultation',
          primaryLink: pageLink('contact'),
          secondaryLabel: '',
          secondaryLink: NO_LINK,
          image: sampleImage('in-landing-1', 'A stair landing with a cobalt blue wall, an oxblood red stair and one bentwood chair'),
          captionTitle: 'Blue Landing',
          captionLink: entryLink(BLUE_LANDING),
          caption: 'Concept interior, 2026',
          detail: sampleImage('in-pink-seat', 'A worn dark green armchair against a rose pink wall, half in sun'),
          detailTitle: 'Reading Room',
          detailLink: entryLink(READING_ROOM),
          detailCaption: 'A green armchair against a pink wall'
        }, {
          // The blue room leads; the pink one is clearly the second.
          overrides: {
            plate: { base: { 'var:mainPictureShare': 6 } },
            figure: { base: { aspectRatio: '1/1' }, phone: { aspectRatio: '8/7' } },
            media: { base: { objectPosition: '50% 80%' }, phone: { objectPosition: '50% 80%' } }
          }
        }),
        // The rooms come straight after the opening room: one large, then two more as a pair.
        b.place('blog.posts', {
          eyebrow: '',
          heading: 'Concept interiors',
          lead: 'Rooms we have designed on paper, each with the materials it is made from.',
          collection: '@collection:projects',
          count: 3,
          columns: '3',
          imageShape: 'auto',
          showExcerpt: false,
          showCategories: true,
          showDate: false,
          showAuthor: false,
          linkLabel: 'All projects',
          link: collectionLink('projects')
        }, { variant: { layout: 'featured' } }),
        // Then the materials up close, on the soft ground: a smaller picture than the rooms, so the page goes from the
        // room to what it is made of.
        b.place('content.media', {
          points: [],
          eyebrow: 'Materials first',
          heading: 'We choose what you will touch before we draw what you will see',
          body: ['Every project starts on a table of samples: timber, plaster, cloth, stone, and the one colour the room will be known by.', 'It keeps the choices honest. The finished room holds nothing that was not on the table.'],
          image: sampleImage('in-boards', 'Tall painted sample boards in cobalt, oxblood, apricot and bone leaning against a white wall'),
          actionLabel: '',
          actionLink: NO_LINK,
          linkLabel: 'Our approach',
          link: pageLink('approach')
        }, { variant: { tone: 'muted', layout: 'default' }, overrides: { container: { base: { 'var:pictureShare': 5 } } } }),
        // The three ways of working as a ruled index, each leading to its own page.
        b.place('blog.posts', {
          eyebrow: '',
          heading: 'Ways of working',
          lead: '',
          collection: '@collection:services',
          count: 3,
          columns: '3',
          imageShape: '3/2',
          showExcerpt: true,
          showCategories: false,
          showDate: false,
          showAuthor: false,
          linkLabel: 'Services',
          link: pageLink('services')
        }, { variant: { layout: 'text' }, overrides: { cardTitle: { base: { textStyle: tok('text.h1') }, phone: { textStyle: tok('text.h2') } } } })
      ]),
      kitPage({ key: 'services', title: 'Services', route: '/services/', description: 'Full interior design, single-room design and consultations.' }, (b) => [
        // Three rooms seen from one place: the whole of it, one of them, or a conversation at the door.
        b.place('hero.screenshot', {
          eyebrow: '',
          heading: '',
          lead: '',
          primaryLabel: '',
          secondaryLabel: '',
          image: sampleImage('in-enfilade', 'A view from a cobalt blue room through an oxblood kitchen to a pale room with one ochre chair'),
          frameTitle: '',
          captionTitle: '',
          captionLink: NO_LINK,
          caption: ''
        }, { variant: { width: 'full' }, overrides: { root: { base: { paddingBlock: '0px' } }, frame: { base: { aspectRatio: '9/4' }, phone: { aspectRatio: '1/1' } } } }),
        b.place('intro.page', { eyebrow: '', heading: 'One room, or all of them', lead: 'Three ways of working, from a single conversation to a whole home.' }),
        // Seven trays, one tray, one sample: how much each service takes on, on one worktop at one scale.
        b.place('blog.posts', {
          eyebrow: '',
          heading: '',
          // No section heading: the page title above is its heading, so each service's name is the next level down.
          headingLevel: 'h1',
          lead: '',
          collection: '@collection:services',
          count: 6,
          columns: '3',
          imageShape: '16/9',
          showExcerpt: true,
          showCategories: false,
          showDate: false,
          showAuthor: false,
          showReadMore: true,
          readMoreLabel: 'What it includes',
          linkLabel: 'Questions about a consultation',
          link: pageLink('questions')
        }, { variant: { layout: 'image-left' } })
      ]),
      kitPage({ key: 'questions', title: 'Questions', route: '/questions/', description: 'What to have ready for a Stillform consultation, how fees and orders work and what happens after the visit.' }, (b) => [
        b.place('faq.list', {
          eyebrow: 'Questions',
          heading: 'Before we come over',
          headingLevel: 'h1',
          lead: 'There’s no need to tidy the room. The pile of books by the bed is a good place to start.',
          image: sampleImage('in-table'),
          caption: 'Cobalt paint, oxblood linen and the table they’ll sit on',
          openFirst: true,
          structuredData: false,
          items: [
            { id: 'visit', question: 'What happens at a consultation?', answer: paragraph('We spend a morning at your home. First we walk through the room together. Then we lay out samples, try out positions for furniture and agree on one change to make first. We leave you a short written note.') },
            { id: 'prepare', question: 'What should I have ready?', answer: paragraph('Show us something you love and something that gets in the way. If you have a plan, bring it out. We can measure the awkward corner together.') },
            { id: 'keep', question: 'Can we work around an old chair?', answer: paragraph('Yes. We can take a colour from its cover, use its height to set a shelf or ask an upholsterer what it would take to mend the seat.') },
            { id: 'small', question: 'Can I ask about just one colour?', answer: paragraph('Yes. A consultation can be about the hall, a single wall or the colour of the front door. Tell us which colours you’ve tried and when they felt wrong.') },
            { id: 'fees', question: 'How do you charge?', answer: paragraph('We quote a fixed fee for a consultation or a single room. For a whole home, we agree a fee for each stage before it begins. Furniture, materials and the makers’ work are priced separately.') },
            { id: 'order', question: 'Who orders the furniture?', answer: paragraph('You can buy from the schedule we prepare for a room. If you’d like us to place orders, we’ll agree the cost, delivery and who will be there to receive each piece first.') }
          ]
        }, { variant: { layout: 'picture' }, overrides: { root: { base: { paddingBlockStart: tok('space.opening') } }, heading: { base: { textStyle: tok('text.h1') } } } }),
        b.place('content.media', {
          eyebrow: 'After the visit',
          heading: 'Give it a day',
          image: sampleImage('in-left-behind'),
          caption: 'One sample to live with',
          body: paragraph('Stand the sample up at breakfast, move it across the room at lunch and look again under the lamp. If you only like it in one of those places, tell us which one.'),
          points: [],
          linkLabel: 'See how we choose materials',
          link: pageLink('materials')
        }, { variant: { tone: 'muted', layout: 'media-end', fit: 'contain' } })
      ]),
      kitPage({ key: 'approach', title: 'Approach', route: '/approach/', description: 'How a Stillform project runs, step by step.' }, (b) => [
        // Why everything is chosen in the room: one paint, one morning, two walls.
        b.place('hero.screenshot', {
          eyebrow: '',
          heading: '',
          lead: '',
          primaryLabel: '',
          secondaryLabel: '',
          image: sampleImage('in-one-blue', 'One band of cobalt limewash brushed across the corner of a bare plaster room, bright on one wall and nearly navy on the other'),
          frameTitle: '',
          captionTitle: '',
          captionLink: NO_LINK,
          caption: ''
        }, { variant: { width: 'full' }, overrides: { root: { base: { paddingBlock: '0px' } }, frame: { base: { aspectRatio: '9/4' }, phone: { aspectRatio: '1/1' } }, media: { base: { objectPosition: '50% 60%' }, phone: { objectPosition: '24% 50%' } } } }),
        b.place('intro.page', { eyebrow: '', heading: 'This is one blue', lead: 'The same paint on two walls of one room. We try each colour where it will live. At every step there’s something to look at and decide.' }, { overrides: { content: { base: { borderBlockEnd: 'none', paddingBlockEnd: '0px' } } } }),
        // One wall at four moments, edge to edge: the chair is the thing that stays.
        b.place('features.grid', {
          eyebrow: '',
          heading: '',
          // No section heading: the page title above is its heading, so each step's title is the next level down.
          headingLevel: 'h1',
          lead: '',
          items: [
            { id: 'st-1', icon: 'compass', image: sampleImage('in-wall-1', 'A living room wall in tired patterned paper, with a sagging armchair, a crooked lamp and one bentwood chair'), title: 'First we listen', description: 'A visit and a long conversation about how the room is used, and what you would happily leave behind.', linkLabel: '', link: NO_LINK },
            { id: 'st-2', icon: 'palette', image: sampleImage('in-wall-2', 'The same wall stripped to bare plaster, the bentwood chair alone beside boards in blue, red, oak and green'), title: 'Then we choose materials', description: 'A table of samples and a short palette, so you can decide with the material in your hand.', linkLabel: 'Three samples for one room', link: pageLink('materials') },
            { id: 'st-3', icon: 'ruler', image: sampleImage('in-wall-3', 'The same wall with a shelf, a seat and a lamp drawn on it full size in chalk and tape, the chair in its taped place'), title: 'Then we design the room', description: 'Plans, elevations and a schedule of finishes, with lighting and storage settled on paper.', linkLabel: '', link: NO_LINK },
            { id: 'st-4', icon: 'hammer', image: sampleImage('in-wall-4', 'The same wall finished in deep cobalt, one red shelf, one lamp, and the bentwood chair in the sun'), title: 'And then it is made', description: 'We brief the trades, source the pieces and visit during the work, until the room is handed over.', linkLabel: '', link: NO_LINK }
          ]
        }, { variant: { layout: 'line' }, overrides: { imageFrame: { base: { aspectRatio: '3/4' } }, root: { base: { paddingBlockStart: '0px' } } } }),
        // The table the second step happens at, and the first coat of the fourth.
        b.place('media.gallery', {
          eyebrow: '',
          heading: '',
          lead: '',
          images: [
            { id: 'g-1', image: sampleImage('in-materials', 'Material samples laid flat on plaster: oak, cobalt limewash, oxblood linen, stone and a brass offcut'), caption: 'The sample table: limewash, linen, oak, stone.', action: 'image' },
            { id: 'g-2', image: sampleImage('in-limewash', 'A hand brushing cobalt limewash across bare plaster'), caption: 'The first coat.', action: 'image' }
          ]
        }, { variant: { layout: 'sequence' }, overrides: { root: { base: { paddingBlockStart: '0px' } } } })
      ]),
      kitPage({ key: 'materials', title: 'Materials', route: '/materials/', description: 'From a brass pull to a room lined with oak. Compare three materials on the sample table and find them in a kitchen.' }, (b) => [
        // Give the smallest sample as much room as the timber. In the project itself, each has its share of the room.
        b.place('media.finishes', {
          heading: 'Oak, limestone, brass',
          lead: 'Three samples for one kitchen. The smallest piece was the first to go on the table.',
          finishes: finishes([
            ['oak', 'Pale oak for the walls and doors', 88],
            ['stone', 'Honed limestone for the worktop', 10],
            ['brass', 'Brass for the tap and pulls', 2]
          ]),
          note: 'The Oak Kitchen, concept interior'
        }, { variant: { layout: 'samples' }, overrides: { board: { base: { aspectRatio: '3/1' }, phone: { aspectRatio: '6/5' } } } }),
        b.place('media.detail', {
          heading: 'Three things to touch',
          lead: 'Most of the room is oak. Every time you come in you reach for a piece of brass.',
          image: sampleImage('in-kitchen-1'),
          caption: 'The Oak Kitchen in morning light',
          selector: 'titles',
          details: [
            { id: 'table', title: 'Table', x: 13, y: 75, zoom: 2.6, note: 'The morning sun lands here. We tried the oil on an offcut in that patch of light before settling on it for the whole room.' },
            { id: 'sink', title: 'Sink', x: 52, y: 52, zoom: 3, note: 'A thin band of cool stone runs the length of the window. The brass tap is warm against it.' },
            { id: 'pull', title: 'Pull', image: sampleImage('in-kitchen-2'), note: 'This was the first sample. We chose it by closing a hand round it. Once the grain ran across the door, the little brass pull was enough to show where it opened.' }
          ]
        }, { variant: { tone: 'muted', shape: 'wide' } }),
        b.place('content.text', {
          eyebrow: '',
          heading: 'Bring a sample',
          body: [
            { type: 'p', spans: [{ text: 'It could be a floorboard from the old kitchen, a tile or the cloth on a favourite chair. We’ll bring a few things to try beside it at ' }, { text: 'the first visit', link: pageLink('questions') }, { text: '.' }] },
            { type: 'p', spans: [{ text: 'See the oak, limestone and brass together in ' }, { text: 'the Oak Kitchen', link: entryLink(OAK_KITCHEN) }, { text: '.' }] }
          ]
        })
      ]),
      kitPage({ key: 'about', title: 'About', route: '/about/', description: 'The designer behind Stillform Interiors.' }, (b) => [
        // The designer arriving, behind this season's colour.
        b.place('hero.screenshot', {
          eyebrow: '',
          heading: '',
          lead: '',
          primaryLabel: '',
          secondaryLabel: '',
          image: sampleImage('in-walking-board', 'A tall cobalt board walking along a wet brick street, only fingers and boots showing of the designer who carries it'),
          frameTitle: '',
          captionTitle: '',
          captionLink: NO_LINK,
          caption: ''
        }, { variant: { width: 'full' }, overrides: { root: { base: { paddingBlock: '0px' } }, frame: { base: { aspectRatio: '9/4' }, phone: { aspectRatio: '1/1' } }, media: { base: { objectPosition: '50% 70%' }, phone: { objectPosition: '49% 50%' } } } }),
        b.place('intro.page', { eyebrow: '', heading: 'One designer, one strong colour at a time', lead: 'Stillform is one designer, a circle of makers and a table of samples.' }, { overrides: { content: { base: { borderBlockEnd: 'none', paddingBlockEnd: '0px' } } } }),
        b.place('content.text', {
          eyebrow: '',
          heading: 'A place for the things you keep',
          body: ['Stillform works with a few trusted joiners, plasterers and upholsterers, and takes on a handful of projects each year.', 'First we find a place for the things that will stay. The height of a chair can set the line of a shelf. Its faded green cover might give us the colour for a whole room.'].join('\n\n')
        }),
        b.place('media.gallery', {
          eyebrow: '',
          heading: '',
          lead: '',
          images: [
            { id: 'p-1', image: sampleImage('in-over-board', 'The designer looking over the top edge of a tall cobalt board in a brick street, only eyes, hair and two painted hands showing'), caption: 'The other side of the board.', action: 'none' },
            { id: 'p-2', image: sampleImage('in-boards', 'Tall painted sample boards in cobalt, oxblood, apricot and bone leaning against a white wall'), caption: 'Where the board was going: this season’s colours.', action: 'none' }
          ]
        }, { variant: { layout: 'sequence' }, overrides: { root: { base: { paddingBlockStart: '0px' } } } }),
        b.place('media.gallery', {
          eyebrow: '',
          heading: 'Two rooms, up close',
          lead: '',
          images: [
            { id: 'g-1', image: sampleImage('in-bedroom-1', 'A bed built into a deep alcove painted orange inside, in a bare white room'), caption: 'Guest Bedroom. The colour stops where the bed does.', action: 'image' },
            { id: 'g-2', image: sampleImage('in-kitchen-2', 'A flush oak door in an oak wall, the grain running straight across both, with one small round brass pull'), caption: 'The Oak Kitchen. The pull was chosen first.', action: 'image' }
          ]
        }, { variant: { layout: 'staggered' } })
      ]),
      kitPage({ key: 'contact', title: 'Contact', route: '/contact/', description: 'Arrange a consultation with Stillform Interiors.' }, (b) => [
        // Every room has one thing in it that is staying. The enquiry starts there.
        b.place('hero.split', {
          eyebrow: 'Arrange a consultation',
          heading: 'What has to stay?',
          lead: 'Start with one room, and the thing in it you would never part with. We reply within three working days with a time to visit.',
          primaryLabel: '',
          primaryLink: NO_LINK,
          secondaryLabel: '',
          secondaryLink: NO_LINK,
          image: sampleImage('in-chair', 'A battered mustard armchair with a darned seat, alone against a cobalt blue wall'),
          captionTitle: '',
          captionLink: NO_LINK,
          caption: ''
        }, { variant: { layout: 'cover' }, overrides: { root: { phone: { paddingBlockEnd: '0px' } }, figure: { base: { objectPosition: '50% 100%' }, tablet: { objectPosition: '16% 100%' }, phone: { aspectRatio: '1/1', objectPosition: '24% 50%' } } } }),
        b.place('contact.form', {
          eyebrow: '',
          heading: 'Tell us about the room',
          lead: '',
          directNote: 'Or write directly',
          directLabel: 'hello@stillform.example',
          directLink: { type: 'email', target: 'hello@stillform.example' },
          privacyNotice: paragraph('Stillform uses your details to reply, arrange a visit and prepare a fee proposal. We’ll ask before showing a photograph or plan of your home to anyone else.'),
          endpoint: '',
          accessKey: '',
          // The page's question is the form's first.
          fields: [
            { id: 'f-stay', label: 'What has to stay?', name: 'stays', type: 'textarea', required: true, placeholder: '', hint: 'A chair, a floor, a colour, the piano.' },
            { id: 'f-go', label: 'What can go?', name: 'goes', type: 'textarea', required: false, placeholder: '', hint: 'Tell us what gets in the way and what you’d like to put there instead.' },
            { id: 'f-room', label: 'Which room, and in which town?', name: 'room', type: 'text', required: true, placeholder: '', hint: 'Keep your street address for the visit.' },
            { id: 'f-service', label: 'Which service interests you?', name: 'service', type: 'select', required: true, options: choices('Full interior design\nSingle-room design\nConsultation and sourcing\nNot sure yet'), placeholder: '' },
            { id: 'f-name', label: 'Name', name: 'name', type: 'text', required: true, placeholder: '' },
            { id: 'f-email', label: 'Email', name: 'email', type: 'email', required: true, placeholder: '' },
            { id: 'f-time', label: 'When would you like to begin?', name: 'timing', type: 'select', required: false, options: choices('Within three months\nIn three to twelve months\nMore than a year away\nJust exploring'), placeholder: '' }
          ],
          submitLabel: 'Send enquiry'
        }, { variant: { layout: 'columns' }, overrides: { root: { base: { paddingBlockStart: tok('space.2xl') }, phone: { paddingBlockStart: tok('space.lg') } }, heading: { base: { textStyle: tok('text.h2') }, phone: { hidden: true } } } })
      ])
    ],
    collections: [
      {
        key: 'projects',
        settings: {
          name: 'Projects',
          singularName: 'Project',
          kind: 'structured',
          hasBody: true,
          route: '/projects/',
          pages: { detail: true, archive: true },
          taxonomies: { categories: { label: 'Room', terms: { living: { label: 'Living' }, kitchens: { label: 'Kitchens' }, working: { label: 'Working' } } } },
          fields: { finishes: FINISHES, mainFinish: finishField('Main finish, for the list of projects'), secondFinish: finishField('Second finish'), accentFinish: finishField('Accent'), view: { type: 'string', label: 'Caption of the featured picture', default: '' }, ...projectFields('Status', ['Concept interior']) },
          cardFields: ['place', 'status'],
          archivePreset: { layout: 'grid', columns: 3, imageShape: '4/3', show: { categories: true } },
          browse: { search: false, filters: ['terms.categories'] },
          pageSize: 12
        },
        entryLayout: 'palette',
        archiveLayout: 'palette-index',
        inMenu: true,
        entries: [
          {
            title: 'Red Galley',
            terms: { categories: ['kitchens'] },
            publishedAt: '2026-11-04',
            draft: false,
            excerpt: 'A one-wall kitchen in oxblood lacquer and terrazzo, with a single cobalt lamp.',
            featuredImage: sampleRef('in-galley-1'),
            values: {
              place: 'Top-floor flat, one long wall',
              year: '2026',
              status: CONCEPT,
              finishes: finishes([['lacquer', 'Oxblood lacquer, the doors', 60], ['chalk', 'White plaster, the wall', 24], ['oak', 'Oak, the floor', 9], ['terrazzo', 'Terrazzo, the worktop', 5], ['cobalt', 'Cobalt, one lamp', 2]]),
              ...band('lacquer', 'chalk', 'cobalt'),
              facts: facts([['Status', 'Concept interior'], ['Year', '2026'], ['Rooms', 'Kitchen'], ['Role', 'Stillform, interior design']]),
              view: 'The whole kitchen on one wall, in afternoon sun.',
              pictures: shots([
                ['in-galley-2', 'The lamp, over the worktop, in the evening.']
              ])
            },
            body: 'Everything that stores, cooks or washes is behind one colour, so there is one thing to look at from the sofa and nothing to tidy. The lamp is the only blue in the room. It hangs where you stand to cook.'
          },
          entry(BLUE_LANDING, {
            title: 'Blue Landing',
            terms: { categories: ['living'] },
            publishedAt: '2026-01-30',
            draft: false,
            excerpt: 'A stair landing in cobalt limewash, with an oxblood rail and one chair.',
            featuredImage: sampleRef('in-landing-1'),
            values: {
              place: 'Stair landing, town house',
              year: '2026',
              status: CONCEPT,
              finishes: finishes([['cobalt', 'Cobalt limewash, the wall', 48], ['red', 'Oxblood paint, the stair and its rail', 20], ['oak', 'Oak, the treads and the floor', 17], ['chalk', 'White plaster, the side that gets the sun', 15]]),
              ...band('cobalt', 'red', 'oak'),
              facts: facts([['Status', 'Concept interior'], ['Year', '2026'], ['Rooms', 'Hall and stair'], ['Role', 'Stillform, interior design']]),
              view: 'The landing in late morning, one chair at the turn of the stair.',
              pictures: shots([
                ['in-landing-2', 'The steel rail against the limewashed wall.']
              ])
            },
            body: 'A study for the part of a house people only pass through. Two colours and the sun do the work, and the chair gives anyone a reason to stop.'
          }),
          {
            title: 'Garden Flat',
            terms: { categories: ['living'] },
            publishedAt: '2026-10-06',
            draft: false,
            excerpt: 'One green floor, painted from the back of the living room to the garden wall.',
            featuredImage: sampleRef('in-flat-1'),
            values: {
              place: 'Ground-floor flat, terraced street',
              year: '2026',
              status: CONCEPT,
              finishes: finishes([['green', 'Bottle green floor paint, indoors and out', 50], ['chalk', 'White plaster, the walls', 42], ['oak', 'Oak, the bench', 6], ['brass', 'Brass, the sill', 2]]),
              ...band('green', 'chalk', 'oak'),
              facts: facts([['Status', 'Concept interior'], ['Year', '2026'], ['Rooms', 'Living room'], ['Role', 'Stillform, interior design']]),
              view: 'The living room, with the doors open.',
              pictures: shots([
                ['in-flat-2', 'The sill, after rain. The paint is the same on both sides.']
              ])
            },
            body: 'The garden is narrow and the room is small, so we gave them one floor. The paint goes through the doors and stops at the wall. With the doors shut, the green still goes on outside.'
          },
          entry(OAK_KITCHEN, {
            title: 'The Oak Kitchen',
            terms: { categories: ['kitchens'] },
            publishedAt: '2026-08-12',
            draft: false,
            excerpt: 'A family kitchen made from one timber, floor, walls, ceiling and doors.',
            featuredImage: sampleRef('in-kitchen-1'),
            values: {
              place: 'Family house, rear of the ground floor',
              year: '2026',
              status: CONCEPT,
              finishes: finishes([['oak', 'Oak, the floor, walls, ceiling, doors and table', 88], ['stone', 'Honed limestone, the worktop', 10], ['brass', 'Brass, the pulls and the tap', 2]]),
              ...band('oak', 'stone', 'brass'),
              facts: facts([['Status', 'Concept interior'], ['Year', '2026'], ['Rooms', 'Kitchen'], ['Role', 'Stillform, interior design']]),
              view: 'The kitchen in morning light.',
              pictures: shots([
                ['in-kitchen-2', 'A door in the wall. Only the gap and the pull give it away.']
              ])
            },
            body: 'We ran oak across the floor, up the walls and over the ceiling. The grain continues across the cupboard doors. A line of limestone catches the light under the long window.'
          }),
          entry(READING_ROOM, {
            title: 'Reading Room',
            terms: { categories: ['living'] },
            publishedAt: '2026-10-20',
            draft: false,
            excerpt: 'A box room painted one pink all over, with one green chair.',
            featuredImage: sampleRef('in-reading-1'),
            values: {
              place: 'Upstairs box room, terraced house',
              year: '2026',
              status: CONCEPT,
              finishes: finishes([['pink', 'Rose pink paint, everything that stays still', 84], ['moss', 'Moss green wool, the chair', 16]]),
              mainFinish: sampleImage('in-finish-pink'),
              secondFinish: sampleImage('in-finish-moss'),
              facts: facts([['Status', 'Concept interior'], ['Year', '2026'], ['Role', 'Stillform, interior design']]),
              view: 'The room at about three in the afternoon.',
              pictures: shots([
                ['in-reading-3', 'Somebody has just got up.']
              ])
            },
            body: 'A study for a room whose only job is to be sat in. The shelves, the ceiling and the floor are one colour, so the corners disappear and the room feels larger than it is. There is one chair because there is one reader.'
          }),
          {
            title: 'Studio Office',
            terms: { categories: ['working'] },
            publishedAt: '2026-04-15',
            draft: false,
            excerpt: 'A workroom for one, with one yellow desk from wall to wall.',
            featuredImage: sampleRef('in-office-1'),
            values: {
              place: 'Garden outbuilding',
              year: '2026',
              status: CONCEPT,
              finishes: finishes([['yellow', 'Yellow laminate, the desk', 44], ['chalk', 'White plaster, the walls', 34], ['concrete', 'Concrete, the floor', 22]]),
              ...band('yellow', 'chalk', 'concrete'),
              facts: facts([['Status', 'Concept interior'], ['Year', '2026'], ['Role', 'Stillform, interior design']]),
              view: 'The desk under the long window.',
              pictures: shots([
                ['in-desk-jobs', 'Three jobs, none of them tidied away.']
              ])
            },
            body: 'A room for one person to think in. The desk is long enough to leave one job out and move along to the next, and the window is low enough to look through sitting down.'
          },
          {
            title: 'Guest Bedroom',
            terms: { categories: ['living'] },
            publishedAt: '2026-02-20',
            draft: false,
            excerpt: 'A bed built into the wall, painted orange inside and nowhere else.',
            featuredImage: sampleRef('in-bedroom-1'),
            values: {
              place: 'Second bedroom, cottage',
              year: '2026',
              status: CONCEPT,
              finishes: finishes([['orange', 'Orange paint, inside the alcove', 46], ['chalk', 'White plaster, the rest of the room', 34], ['oak', 'Oak, the floor', 12], ['linen', 'Cotton and linen, the bed', 8]]),
              ...band('orange', 'chalk', 'oak'),
              facts: facts([['Status', 'Concept interior'], ['Year', '2026'], ['Rooms', 'Bedroom'], ['Role', 'Stillform, interior design']]),
              view: 'The bed in its alcove, about four in the afternoon.',
              pictures: shots([
                ['in-bedroom-2', 'The shelf and the lamp, both within reach of the pillow.']
              ])
            },
            body: 'The room is small and used for a few nights at a time, so it has one thing in it. The alcove holds the bed, a shelf and a lamp. Everything outside it is white, and there is somewhere to put a case.'
          }
        ]
      },
      {
        key: 'services',
        settings: {
          name: 'Services',
          singularName: 'Service',
          kind: 'structured',
          hasBody: true,
          // Under the Services page's own address, so its link stays marked on each service's page.
          route: '/services/',
          pages: { detail: true, archive: false },
          fields: projectFields('Suits', ['Whole home', 'One room', 'Advice']),
          cardFields: [],
          pageSize: 12
        },
        entryLayout: 'service',
        entries: [
          {
            title: 'Full interior design',
            publishedAt: '2026-03-03',
            draft: false,
            excerpt: 'Every room designed together: brief, concept, materials, plans, sourcing and site visits, decided a stage at a time.',
            featuredImage: sampleRef('in-seven-trays'),
            values: {
              status: statusValue('Whole home'),
              facts: facts([['Suits', 'A whole home or a floor of one'], ['Includes', 'Brief, concept, materials, plans, sourcing, site visits'], ['Fee', 'A fixed fee for each stage']]),
              pictures: shots([['in-seven-trays', 'One flat, seven rooms, before anything is ordered.'], ['in-flat-1', 'Garden Flat: the living room, where a whole-home design would begin.'], ['in-flat-2', 'The door sill, where one floor paint serves the room and the garden.']])
            },
            body: ['For a home that needs rethinking as a whole. We design every room together, so the materials and the light run through the house.', 'You will be asked to decide a little at a time, at the end of each stage.'].join('\n\n')
          },
          {
            title: 'Single-room design',
            publishedAt: '2026-03-02',
            draft: false,
            excerpt: 'One living room, kitchen or study: a plan, a palette and a schedule of what to buy, to carry out yourself or with us.',
            featuredImage: sampleRef('in-one-tray'),
            values: {
              status: statusValue('One room'),
              facts: facts([['Suits', 'A single living room, kitchen or study'], ['Includes', 'Brief, materials, plans, sourcing'], ['Fee', 'A fixed fee']]),
              pictures: shots([['in-elevation', 'What to buy and what to build: the lamp and the doors, on the drawing they belong to.'], ['in-galley-1', 'Red Galley: one wall, one colour.'], ['in-galley-2', 'The same lamp, over the real worktop.']])
            },
            body: 'For the one room that is not working. You receive a plan, a palette and a schedule of what to buy and what to build, and you can carry it out yourself or ask us to.'
          },
          {
            title: 'Consultation and sourcing',
            publishedAt: '2026-03-01',
            draft: false,
            excerpt: 'A morning at your home with a table of samples, and a short written note on what to do first.',
            featuredImage: sampleRef('in-one-sample'),
            values: {
              status: statusValue('Advice'),
              facts: facts([['Suits', 'Deciding what to do, or what to buy'], ['Includes', 'A home visit and a short written note'], ['Fee', 'A fixed fee for the visit']]),
              pictures: shots([['in-left-behind', 'The next morning: one sample to live with, and the note.'], ['in-table', 'Samples on the table, at your home.'], ['in-boards', 'The boards they are cut from.']])
            },
            body: 'A morning at your home with a table of samples. You leave with a short written note on what to do first, what to leave alone and where to find it.'
          }
        ]
      }
    ]
  },
  SHELL
);
