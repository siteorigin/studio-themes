/**
 * The Photographer kit: Mira Field Photography, a fictional portrait and commercial photographer. Home leads with a
 * picture and the work. Each session has its own story. Services leads on to a sitter’s guide and a page of prints
 * from Low Water. Every name, place and project is invented. No client, award or review is claimed.
 */
import { tok } from '@catalogue/dsl';
import type { SiteKit } from '@catalogue/content';
import { collectionLink, kitPage, pageLink, sampleImage, sampleRef, siteKit } from '@catalogue/content-dsl';
import { NO_LINK, type NavLink, shellFor, choices, paragraph, facts, projectFields, shots, statusValue, entry, entryLink } from './common';

/** The project the opening picture comes from, which its caption leads to. */
const COLD_WATER = 'en_mullioncoldwater';

/** The series the Prints page opens on, which that picture's caption leads to. */
const LOW_WATER = 'en_mullionlowwater';

const DESCRIPTION = '{siteName} photographs people and the places where they work, in natural light on the north coast.';

const NAV: NavLink[] = [['Work', collectionLink('work')], ['Services', pageLink('services')], ['Before a session', pageLink('before'), 'sub'], ['Prints', pageLink('prints'), 'sub'], ['About', pageLink('about')], ['Contact', pageLink('contact')]];
const SHELL = shellFor({ nav: NAV, action: 'Write to Mira', actionLink: pageLink('contact'), tagline: 'Portrait and commercial photography, north coast', prompt: 'Planning a session or choosing a print?', email: 'hello@mirafield.example' });

/** One portrait session in the order it was taken, twenty pictures, as the Services page lays them out. */
const SHEET = [
  'Two friends, small and far off, walking away along a harbour wall',
  'A woman in an indigo jacket holding wind-blown hair out of her face',
  'One of the friends from behind, hood up, looking out to sea',
  'Both friends laughing, one of them bent double',
  'Two pairs of worn boots on wet stone',
  'A man in a knitted hat looking straight at the camera',
  'The two friends sitting on the wall with a wide gap between them',
  'Hands around a steel flask, its steam blown sideways',
  'The woman with her eyes shut against the wind',
  'A scarf left on the empty harbour wall',
  'One friend straightening the other’s collar',
  'Both leaning into the wind with their arms out',
  'The back of an indigo jacket, the sea beyond it',
  'The man pointing at something out of the picture',
  'Two faces side by side, close, looking at the camera',
  'A gull passing, one friend ducking out of its way',
  'Hands deep in the pockets of an indigo jacket',
  'The two friends from behind, arm in arm, facing the sea',
  'The woman laughing with her head thrown back',
  'The two friends on the beach, seen from high on the wall'
];

/** The sheet in the order it is laid out: the frame that gets printed, the laugh, comes third. */
const SHEET_ORDER = [0, 1, 18, ...SHEET.map((_, i) => i).filter((i) => ![0, 1, 18].includes(i))];

export const PHOTOGRAPHER_KIT: SiteKit = siteKit(
  {
    id: 'mullion-photographer',
    name: 'Photographer',
    description: 'A portrait and commercial photography portfolio with a full-window photograph and a story for each session. Includes rates, a printable portrait checklist, a print size guide and an enquiry form.',
    siteTypes: ['portfolio', 'business'],
    tags: ['photographer', 'photography', 'portrait photography', 'family photos', 'commercial photography', 'landscape photography', 'portfolio', 'pricing', 'fine art prints', 'portrait sessions'],
    sampleSiteName: 'Mira Field',
    siteDescription: DESCRIPTION,
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: 'Portrait and commercial photography in natural light.' }, (b) => [
        b.place('hero.split', {
          eyebrow: 'Portrait and commercial photography',
          heading: 'Just after the pose',
          lead: '',
          primaryLabel: 'Enquire about a session',
          primaryLink: pageLink('contact'),
          secondaryLabel: '',
          secondaryLink: NO_LINK,
          image: sampleImage('ph-swim', 'Three older swimmers in red, white and yellow caps floating with their heads together in dark water, all laughing'),
          captionTitle: 'Cold Water',
          captionLink: entryLink(COLD_WATER),
          caption: 'The harbour swimmers, from the wall, 2025'
        }, {
          variant: { layout: 'cover' },
          // All three caps stay in the frame; a phone takes nearly a square, the widest cut that keeps all
          // three faces whole.
          overrides: { figure: { base: { objectPosition: '50% 12%' }, phone: { aspectRatio: '21/20', objectPosition: '4% 50%' } } }
        }),
        b.place('blog.posts', {
          eyebrow: '',
          heading: 'Recent work',
          lead: '',
          collection: '@collection:work',
          count: 5,
          columns: '3',
          imageShape: 'auto',
          showExcerpt: false,
          showCategories: true,
          showDate: false,
          showAuthor: false,
          linkLabel: 'All work',
          link: collectionLink('work')
        }, { variant: { layout: 'sequence' } }),
        b.place('content.media', {
          points: [],
          eyebrow: '',
          heading: 'An hour of talk before the camera comes out',
          body: [
            'Mira Field photographs people at work and at home, and the workshops that make things by hand. The conversation comes first, and the pictures are better for it.',
            'Most sessions run in the client’s own space, in the light that is already there.'
          ],
          image: sampleImage('ph-bag-tea', 'A buckled canvas camera bag sitting on a kitchen chair at a table, a cup of tea poured out in front of it'),
          actionLabel: '',
          actionLink: NO_LINK,
          linkLabel: 'More about Mira',
          link: pageLink('about')
        }, {
          // The bag is the guest at the table, shown upright and uncut.
          variant: { layout: 'default' },
          overrides: { container: { base: { 'var:pictureShare': 5 } }, media: { base: { aspectRatio: '4/5' } } }
        })
      ]),
      kitPage({ key: 'services', title: 'Services', route: '/services/', description: 'Portrait sessions, commercial days and photographs for places, with the questions people ask.' }, (b) => [
        // What a session leaves you with, all of it: the twenty pictures it is priced on, then the words and the prices.
        b.place('media.gallery', {
          eyebrow: '',
          heading: 'Twenty pictures, two hours',
          headingLevel: 'h1',
          lead: 'A portrait session makes a set of twenty photographs. Mira also works by the day for businesses and by commission for longer projects.',
          // The one that gets printed is set large, third in the first row: seven frames across leave exactly its room.
          images: SHEET_ORDER.map((i) => [SHEET[i], i] as const).map(([alt, i]) => ({ id: `s-${i + 1}`, image: sampleImage(`ph-sheet-${String(i + 1).padStart(2, '0')}`, alt), caption: '', action: 'image', large: i === SHEET_ORDER[2] }))
        }, { variant: { layout: 'contact' }, overrides: { root: { base: { paddingBlockEnd: tok('space.xl') } }, grid: { base: { 'var:sheetColumns': 7 } } } }),
        // What comes through your door for each: one hall, three times.
        b.place('pricing.plans', {
          eyebrow: '',
          heading: '',
          // No section heading: the page title above is its heading, so each row's title is the next level down.
          headingLevel: 'h1',
          lead: '',
          plans: [
            {
              id: 'service-portrait',
              image: sampleImage('ph-hall-portrait', 'A hallway with one canvas camera bag, a flask and a pair of shoes on the doormat'),
              name: 'Portrait session',
              pricePrefix: 'From',
              price: '£320',
              period: '',
              priceNote: 'Per session',
              description: 'Up to two hours at your home, workplace or somewhere that matters to you. For individuals, couples and families.',
              badge: '',
              features: [{ type: 'ul', items: [[{ text: 'A conversation beforehand' }], [{ text: 'Twenty edited pictures in a private gallery' }], [{ text: 'Prints available on request' }]] }],
              actionLabel: 'Enquire about a portrait session',
              actionLink: pageLink('contact')
            },
            {
              id: 'service-commercial',
              image: sampleImage('ph-hall-day', 'The same hallway nearly blocked by camera cases, light stands, a reflector and a tall roll of backdrop paper, the canvas bag in front'),
              name: 'Commercial day',
              pricePrefix: 'From',
              price: '£780',
              period: '',
              priceNote: 'Per day',
              description: 'Pictures of your makers, your space and your products for a website, a menu or a press page.',
              badge: '',
              features: [{ type: 'ul', items: [[{ text: 'A shot list agreed in advance' }], [{ text: 'Edited pictures licensed for your own use' }], [{ text: 'Delivered within two weeks' }]] }],
              actionLabel: 'Enquire about a commercial day',
              actionLink: pageLink('contact')
            },
            {
              id: 'service-places',
              image: sampleImage('ph-hall-place', 'The same hallway with muddy boots, a muddy wooden tripod and a dripping coat beside the canvas bag'),
              name: 'Places and landscape',
              pricePrefix: '',
              price: 'By commission',
              period: '',
              priceNote: '',
              description: 'A stretch of coast, a street or a building that is about to change, photographed over several visits.',
              badge: '',
              features: [{ type: 'ul', items: [[{ text: 'A written proposal and quote' }], [{ text: 'Prints and a bound book are possible' }]] }],
              actionLabel: 'Enquire about a project',
              actionLink: pageLink('contact')
            }
          ]
        }, { variant: { layout: 'pictures' } }),
        b.place('faq.list', {
          eyebrow: '',
          heading: 'Questions',
          lead: '',
          items: [
            { id: 'q-1', question: 'How far ahead should I book?', answer: paragraph('Allow four to six weeks for portraits and a little longer in summer. If the date matters, mention it in your first message.') },
            { id: 'q-2', question: 'Where do sessions take place?', answer: paragraph('At home, at work or on a street you love. A studio is available for sessions that need a plain background.') },
            { id: 'q-3', question: 'How many pictures will I receive?', answer: paragraph('Portrait sessions include twenty edited pictures. Commercial days are agreed against a shot list, so you know the count before the day.') },
            { id: 'q-4', question: 'Can I use the pictures for my business?', answer: paragraph('Commercial pictures come licensed for your own website, print and social use. Portrait sessions are for personal use unless agreed otherwise.') },
            { id: 'q-5', question: 'Do you retouch?', answer: paragraph('Colour and tone are refined to match across the set, and distractions such as stray cables are removed. People are never reshaped.') },
            { id: 'q-6', question: 'What if the weather is poor?', answer: paragraph('Most sessions work in any light. If a particular day matters, a backup date is agreed at booking at no cost.') }
          ],
          structuredData: true,
          image: sampleImage('ph-umbrella', 'Mira standing soaked on a rainy beach, holding the umbrella over the camera on its tripod'),
          caption: 'The weather was poor.'
        }, { variant: { tone: 'muted', layout: 'picture' }, overrides: { image: { phone: { aspectRatio: '4/5' } } } }),
        b.place('content.pages', {
          heading: 'Before and after a session',
          showPictures: false,
          showFilters: false,
          items: [
            { id: 'before', pageLink: pageLink('before'), title: 'Getting ready', description: 'A list to print and keep for the day.' },
            { id: 'prints', pageLink: pageLink('prints'), title: 'Choosing prints', description: 'Three sizes of paper, with room for a mount.' }
          ]
        }, { variant: { layout: 'rows' } })
      ]),
      kitPage({ key: 'before', title: 'Before a session', route: '/before-a-session/', description: 'How to choose a spot, what to wear and what to bring to a portrait session with Mira.' }, (b) => {
        const access = b.place('block.callout', {
          showIcon: false,
          eyebrow: '',
          heading: 'If you need a different pace',
          text: 'Tell Mira about seating, step-free access, breaks or a quieter place when you book. You can bring someone along.',
          actionLabel: 'hello@mirafield.example',
          actionLink: { type: 'email', target: 'hello@mirafield.example' }
        });
        const pair = b.place('media.sequel', {
          heading: 'Two portraits, a few frames apart',
          image: sampleImage('ph-sheet-15'),
          firstNote: 'A moment for the camera.',
          nextImage: sampleImage('ph-sheet-04'),
          nextNote: 'A moment for each other.',
          note: 'Off Season, harbour wall'
        });
        return [
          // The chair is still empty. A sitter can decide where it goes.
          b.place('hero.split', {
            eyebrow: 'Before a session',
            heading: 'Where would you put the chair?',
            lead: 'You can sit in it, stand behind it or move it out of the way. Mira starts a portrait session by finding a place where you feel at home.',
            image: sampleImage('ph-window'),
            captionTitle: 'The studio',
            caption: 'A jacket keeping your place',
            primaryLabel: 'What a session includes',
            primaryLink: pageLink('services')
          }, { variant: { layout: 'media-start', width: 'full' }, overrides: { container: { base: { 'var:copyShare': 6 } } } }),
          b.place('content.checklist', {
            eyebrow: 'Before your portrait session',
            heading: 'A few things to think about',
            printLabel: 'Print the checklist',
            lead: 'An hour in front of a camera can feel a long time. Bring something you like doing and Mira can start with that.',
            items: [
              { id: 'where', group: 'Before you meet', title: 'Choose a familiar place', detail: 'A kitchen table, the end of the pier, the bench where you work. Tell Mira what happens there on an ordinary day.' },
              { id: 'who', title: 'Say who is coming', detail: 'For a family portrait, make a short list of the people you want in the same picture.' },
              { id: 'use', title: 'Think about where the picture will go', detail: 'A tall frame over the fireplace and a wide page in a book need different amounts of room around you.' },
              { id: 'wear', group: 'On the day', title: 'Wear something you reach for often', detail: 'Bring a second layer. A change of collar can make as much difference as a change of clothes.' },
              { id: 'hands', title: 'Give your hands a job', detail: 'Knead the dough, hold a cup or button a coat. There’s no need to practise a pose.' }
            ],
            note: 'Tick these off here or print a fresh copy. Your answers stay on this page.'
          }, { variant: { tone: 'muted' }, slots: { resources: [access] } }),
          b.place('layout.section', {}, { slots: { content: [pair] } })
        ];
      }),
      kitPage({ key: 'prints', title: 'Prints', route: '/prints/', description: 'Matte cotton prints from your portrait session or Low Water, Mira’s study of the estuary. Compare paper sizes and request a quote.' }, (b) => [
        b.place('intro.page', {
          heading: 'Prints on cotton paper',
          lead: 'Choose a picture from your private gallery or a view from Low Water. Mira makes each print to order, with a margin of bare paper all the way round.',
          image: sampleImage('ph-estuary-pano'),
          captionTitle: 'Low Water',
          captionLink: entryLink(LOW_WATER),
          caption: 'Last light on the estuary',
          showRule: false
        }, { variant: { layout: 'picture' }, overrides: { root: { base: { paddingBlockStart: tok('space.opening') } } } }),
        b.place('pricing.editions', {
          eyebrow: 'Low Water',
          heading: 'Three sizes of paper',
          lead: 'The measurements include the white border. Each photograph keeps its full width and height, so a panoramic view leaves more paper above and below.',
          editions: [
            { id: 'small', title: 'For a shelf', width: 21, height: 14.8, image: sampleImage('ph-estuary-1'), detail: 'First light, A5' },
            { id: 'medium', title: 'For a pair', width: 29.7, height: 21, image: sampleImage('ph-estuary-2'), detail: 'The boat at low tide, A4' },
            { id: 'large', title: 'For a wall', width: 42, height: 29.7, image: sampleImage('ph-boat-high'), detail: 'The boat at high tide, A3' }
          ],
          note: 'Any of these views can be printed on any of the three sheets. For a portrait, turn the measurements round.'
        }, { variant: { tone: 'muted' } }),
        b.place('content.text', {
          eyebrow: '',
          heading: 'Ordering a print',
          body: [
            { type: 'p', spans: [{ text: 'Send the title of the photograph, the size and number of copies, and the town they’re going to. For a portrait, use the picture number in your gallery and the date of your session.' }] },
            { type: 'p', spans: [{ text: 'Mira will confirm the cost of printing and postage before making anything. Prints come unframed, flat between boards. If you have a frame already, measure the opening in the mount and ' }, { text: 'include it in your enquiry', link: pageLink('contact') }, { text: '.' }] }
          ]
        })
      ]),
      kitPage({ key: 'about', title: 'About', route: '/about/', description: 'About Mira Field and how a session works.' }, (b) => [
        // She was a printmaker first, so her own portrait is a test strip: one picture in seven exposures, one of them right.
        b.place('hero.strip', {
          image: sampleImage('ph-mira-strip', 'Mira Field looking straight into the lens, a bare studio wall behind her'),
          steps: 7,
          rightStep: 4,
          exposure: 3,
          caption: 'Mira Field. A test strip: one picture at seven exposures, and twelve seconds is right.',
          heading: 'About Mira',
          headingLevel: 'h1',
          lead: 'Mira trained as a printmaker before turning to photography, and still thinks of every session as a small edition: a few pictures, made carefully, that hold up on a wall.'
        }),
        b.place('content.text', {
          eyebrow: '',
          heading: 'Slow sessions, honest pictures',
          body: [
            'For portraits Mira works with natural light and a single camera and lens, which keeps sessions calm and keeps the focus on the person in front of it.',
            'Outside commissions she photographs the estuary near her studio, a long-running personal project.'
          ].join('\n\n')
        }),
        // Her own project, the whole width of the page, between who she is and how she works.
        b.place('media.gallery', {
          eyebrow: '',
          heading: '',
          lead: '',
          images: [{ id: 'g-1', image: sampleImage('ph-days', 'Twelve narrow strips of one estuary set side by side, the horizon and one post level through all of them: fog, low tide, high water, rain, snow, stillness, storm, dusk, sun, mist, summer and a full moon'), caption: 'One post in the estuary, on twelve days. From Low Water, 2025 to now.', action: 'link', link: entryLink(LOW_WATER) }]
        }, { variant: { layout: 'sequence' }, overrides: { root: { base: { paddingBlockStart: '0px' } } } }),
        b.place('content.steps', {
          eyebrow: '',
          heading: 'How a session works',
          lead: '',
          steps: [
            { id: 'step-1', title: 'A conversation', description: 'A call or a coffee to talk about what the pictures are for and where they will live.' },
            { id: 'step-2', title: 'The session', description: 'Unhurried, in natural light, with time to repeat anything that did not feel right.' },
            { id: 'step-3', title: 'The gallery', description: 'A private gallery within two weeks, then prints or files as agreed.' }
          ],
          actionLabel: 'Before a session',
          actionLink: pageLink('before')
        }, { variant: { tone: 'muted' } })
      ]),
      kitPage({ key: 'contact', title: 'Contact', route: '/contact/', description: 'Ask Mira Field about a session, a project or a print.' }, (b) => [
        // Seen from the sitter's chair, before anything has been photographed: the camera is still in its case.
        b.place('hero.screenshot', {
          eyebrow: '',
          heading: '',
          lead: '',
          primaryLabel: '',
          secondaryLabel: '',
          image: sampleImage('ph-opposite', 'Mira across a small table with two cups of tea, listening, her camera shut in its case'),
          frameTitle: '',
          captionTitle: 'The studio',
          captionLink: NO_LINK,
          caption: 'By appointment, on the north coast'
        }, { variant: { width: 'full' }, overrides: { root: { base: { paddingBlock: '0px' } }, frame: { base: { aspectRatio: '9/4' }, phone: { aspectRatio: '1/1' } }, media: { base: { objectPosition: '50% 15%' }, phone: { objectPosition: '62% 50%' } } } }),
        b.place('contact.form', {
          eyebrow: '',
          heading: 'Tea first, then the camera',
          headingLevel: 'h1',
          lead: 'Write to Mira about a session or a print. She replies within two working days.',
          directNote: 'Or write to her directly',
          directLabel: 'hello@mirafield.example',
          directLink: { type: 'email', target: 'hello@mirafield.example' },
          privacyNotice: paragraph('Mira uses your name, email and message to reply, plan your session or quote for prints. She’ll ask before sharing a portrait.'),
          endpoint: '',
          accessKey: '',
          fields: [
            { id: 'f-message', label: 'What do you have in mind?', name: 'message', type: 'textarea', required: true, placeholder: '', hint: 'For a session, tell Mira who or what to photograph. For prints, give the title or picture number, size and quantity.' },
            { id: 'f-avoid', label: 'What would you rather avoid?', name: 'avoid', type: 'textarea', required: false, placeholder: '', hint: 'Your left side, a fixed smile, the good chairs.' },
            { id: 'f-service', label: 'What is this about?', name: 'service', type: 'select', required: true, options: choices('Portrait session, from £320\nCommercial day, from £780\nPlaces and landscape, by commission\nPrints from a session\nA print from Low Water\nNot sure yet'), placeholder: '' },
            { id: 'f-when', label: 'Roughly where and when?', name: 'when', type: 'text', required: false, placeholder: '', hint: 'A town and a month, or a season.' },
            { id: 'f-name', label: 'Name', name: 'name', type: 'text', required: true, placeholder: '' },
            { id: 'f-email', label: 'Email', name: 'email', type: 'email', required: true, placeholder: '' }
          ],
          submitLabel: 'Send enquiry'
        }, { variant: { layout: 'columns' }, overrides: { root: { base: { paddingBlockStart: tok('space.xl') } } } })
      ])
    ],
    collections: [
      {
        key: 'work',
        settings: {
          name: 'Work',
          singularName: 'Project',
          kind: 'structured',
          hasBody: true,
          route: '/work/',
          pages: { detail: true, archive: true },
          taxonomies: {
            categories: { label: 'Subject', terms: { portrait: { label: 'Portrait' }, commercial: { label: 'Commercial' }, landscape: { label: 'Landscape' } } }
          },
          fields: {
            before: { type: 'image', label: 'First picture', default: { assetId: null, alt: '' } },
            beforeNote: { type: 'string', label: 'Words under the first', default: '' },
            after: { type: 'image', label: 'The one just after', default: { assetId: null, alt: '' } },
            afterNote: { type: 'string', label: 'Words under the one after', default: '' },
            ...projectFields('Status', ['Complete', 'Ongoing'])
          },
          cardFields: ['place', 'year'],
          archivePreset: { layout: 'masonry', columns: 3, show: { categories: true } },
          browse: { search: false, filters: ['terms.categories'] },
          pageSize: 12
        },
        entryLayout: 'session',
        archiveLayout: 'sequel-index',
        inMenu: true,
        entries: [
          {
            title: 'Off Season',
            terms: { categories: ['portrait'] },
            publishedAt: '2026-03-14',
            draft: false,
            excerpt: 'Two old friends on a harbour wall, after the visitors have gone home.',
            featuredImage: sampleRef('ph-shore-2'),
            values: {
              before: sampleImage('ph-shore-1'),
              beforeNote: 'Mid-story, out of the wind.',
              after: sampleImage('ph-shore-2'),
              afterNote: 'A minute later, against the wall.',
              place: 'Harbour wall, north coast',
              year: '2026',
              status: statusValue('Complete'),
              facts: facts([['Place', 'Harbour wall, north coast'], ['Type', 'Portrait, outdoors'], ['Year', '2026'], ['Credits', 'Photography and editing: Mira Field']]),
              pictures: shots([
                ['ph-shore-1', 'Mid-story, out of the wind.'],
                ['ph-shore-2', 'A minute later, against the wall.'],
                ['ph-shore-3', 'Then home, the long way, still on the same story.']
              ])
            },
            body: 'I stayed by the wall when they set off. Even at the far end of the pier I could still tell which of them was talking.'
          },
          {
            title: 'Salt and Flour',
            terms: { categories: ['portrait'] },
            publishedAt: '2026-04-18',
            draft: false,
            excerpt: 'A bakery at five in the morning, and the woman who runs it.',
            featuredImage: sampleRef('ph-salt-1'),
            values: {
              before: sampleImage('ph-salt-1'),
              beforeNote: 'The baker at the shop window, before opening.',
              after: sampleImage('ph-salt-2'),
              afterNote: 'By six, hands in the dough.',
              place: 'North coast',
              year: '2026',
              status: statusValue('Complete'),
              facts: facts([['Place', 'A bakery on the north coast'], ['Type', 'Portrait, working environment'], ['Year', '2026'], ['Credits', 'Photography and editing: Mira Field']]),
              pictures: shots([
                ['ph-salt-1', 'The baker at the shop window, before opening.'],
                ['ph-salt-2', 'By six, hands in the dough.'],
                ['ph-salt-3', 'Half past. The first loaves go in.']
              ])
            },
            body: 'There’s a patch of flour on the bench where the light from the window ends. I spent most of the morning with my camera trained on that spot.'
          },
          {
            title: 'Chapter Two',
            terms: { categories: ['portrait'] },
            publishedAt: '2026-10-20',
            draft: false,
            excerpt: 'Three people who moved house in their sixties, in the rooms they chose.',
            featuredImage: sampleRef('ph-chapter-1'),
            values: {
              before: sampleImage('ph-chapter-1'),
              beforeNote: 'By the window, mid-morning.',
              after: sampleImage('ph-chapter-2'),
              afterNote: 'Across town the same afternoon, two friends and one sofa.',
              place: 'The sitters’ own homes',
              year: '2026',
              status: statusValue('Complete'),
              facts: facts([['Place', 'The sitters’ own homes'], ['Type', 'Portrait, at home'], ['Year', '2026'], ['Credits', 'Photography and editing: Mira Field']]),
              pictures: shots([
                ['ph-chapter-1', 'By the window, mid-morning.'],
                ['ph-chapter-3', 'The one thing that had to come too.'],
                ['ph-chapter-2', 'Across town the same afternoon, two friends and one sofa.']
              ])
            },
            body: 'I asked each of them which piece of furniture they’d unpacked first. We made the portraits there.'
          },
          {
            title: 'Hand-Thrown',
            terms: { categories: ['commercial'] },
            publishedAt: '2026-09-12',
            draft: false,
            excerpt: 'A morning with a potter, from the finished shelf back to wet clay on the wheel.',
            featuredImage: sampleRef('ph-ceramics-1'),
            values: {
              before: sampleImage('ph-ceramics-1'),
              beforeNote: 'Bowls in oatmeal and charcoal glaze.',
              after: sampleImage('ph-ceramics-3'),
              afterNote: 'Back to the wheel, to see where they start.',
              place: 'The potter’s studio',
              year: '2026',
              status: statusValue('Complete'),
              facts: facts([['Place', 'The potter’s studio'], ['Type', 'Commercial, product'], ['Year', '2026'], ['Credits', 'Photography and editing: Mira Field']]),
              pictures: shots([
                ['ph-ceramics-1', 'Bowls in oatmeal and charcoal glaze.'],
                ['ph-ceramics-3', 'Back to the wheel, to see where they start.'],
                ['ph-cracked', 'The one that split. It keeps the pencils.']
              ])
            },
            body: 'We took the bowls back to the window by the wheel. In that low light you can follow every turn of the potter’s hands.'
          },
          {
            title: 'Open Early',
            terms: { categories: ['commercial'] },
            publishedAt: '2026-05-02',
            draft: false,
            excerpt: 'A neighbourhood coffee shop waking up on a wet morning.',
            featuredImage: sampleRef('ph-coffee-1'),
            values: {
              before: sampleImage('ph-coffee-1'),
              beforeNote: 'The counter, an hour before opening.',
              after: sampleImage('ph-coffee-3'),
              afterNote: 'Eight o’clock, and the first customer brings the rain in.',
              place: 'A coffee shop in town',
              year: '2026',
              status: statusValue('Complete'),
              facts: facts([['Place', 'A coffee shop in town'], ['Type', 'Commercial, interior and detail'], ['Year', '2026'], ['Credits', 'Photography and editing: Mira Field']]),
              pictures: shots([
                ['ph-coffee-1', 'The counter, an hour before opening.'],
                ['ph-practice-cup', 'The first cup is for practice.'],
                ['ph-coffee-3', 'Eight o’clock, and the first customer brings the rain in.']
              ])
            },
            body: 'I’d set up for a picture of the counter. In the reflection on the coffee machine I saw the door swing open behind me.'
          },
          entry(LOW_WATER, {
            title: 'Low Water',
            terms: { categories: ['landscape'] },
            publishedAt: '2026-06-20',
            draft: false,
            excerpt: 'A long-running personal series on an estuary at the turn of the tide.',
            featuredImage: sampleRef('ph-mud-prints'),
            values: {
              before: sampleImage('ph-estuary-2'),
              beforeNote: 'A rowing boat left on the mud.',
              after: sampleImage('ph-boat-high'),
              afterNote: 'Six hours later. Neither of us had moved.',
              place: 'The estuary, north coast',
              year: '2025 to now',
              status: statusValue('Ongoing'),
              facts: facts([['Place', 'The estuary, north coast'], ['Type', 'Personal project, landscape'], ['Years', '2025 to now'], ['Prints', 'Available on request'], ['Credits', 'Photography and editing: Mira Field']]),
              pictures: shots([
                ['ph-mud-prints', 'Out as far as the mud allows, looking back.'],
                ['ph-estuary-2', 'A rowing boat left on the mud.'],
                ['ph-boat-high', 'Six hours later. Neither of us had moved.']
              ])
            },
            body: 'I walk out as far as the mud allows and take a picture looking back. There are days when the whole distance between one season and the next is a few steps.\n\nPrints are made to order on matte cotton paper.'
          }),
          entry(COLD_WATER, {
            title: 'Cold Water',
            terms: { categories: ['portrait'] },
            publishedAt: '2025-11-22',
            draft: false,
            excerpt: 'Three friends who swim off the harbour steps every morning, whatever the month.',
            featuredImage: sampleRef('ph-swim'),
            values: {
              before: sampleImage('ph-swim-2'),
              beforeNote: 'Going in.',
              after: sampleImage('ph-swim'),
              afterNote: 'Ten minutes later, a few seconds after the joke.',
              place: 'Harbour steps, north coast',
              year: '2025',
              status: statusValue('Complete'),
              facts: facts([['Place', 'Harbour steps, north coast'], ['Type', 'Portrait, outdoors'], ['Year', '2025'], ['Credits', 'Photography and editing: Mira Field']]),
              pictures: shots([
                ['ph-swim-2', 'Going in.'],
                ['ph-swim', 'Ten minutes later, a few seconds after the joke.'],
                ['ph-swim-3', 'And then, at last, tea.']
              ])
            },
            body: 'From the top of the wall I could hear them laughing all the way up the steps. By the time I got down there, nobody could remember the joke.'
          }),
          {
            title: 'Rooftops, October',
            terms: { categories: ['landscape'] },
            publishedAt: '2025-10-14',
            draft: false,
            excerpt: 'An old town seen from the hill, the alley and an upstairs window.',
            featuredImage: sampleRef('ph-roofs-1'),
            values: {
              before: sampleImage('ph-roofs-1'),
              beforeNote: 'Chimneys and clay tiles, early autumn haze.',
              after: sampleImage('ph-roofs-3'),
              afterNote: 'Four o’clock. The washing comes in.',
              place: 'An old town',
              year: '2025',
              status: statusValue('Complete'),
              facts: facts([['Place', 'An old town, inland'], ['Type', 'Personal project, place'], ['Year', '2025'], ['Credits', 'Photography and editing: Mira Field']]),
              pictures: shots([
                ['ph-roofs-1', 'Chimneys and clay tiles, early autumn haze.'],
                ['ph-roofs-2', 'Down the steps, the sun gets in only sideways.'],
                ['ph-roofs-3', 'Four o’clock. The washing comes in.']
              ])
            },
            body: 'I followed a line of chimney pots down from the hill. It took me two weeks to find the window that looked out over my favourite stretch of washing.'
          }
        ]
      }
    ]
  },
  SHELL
);
