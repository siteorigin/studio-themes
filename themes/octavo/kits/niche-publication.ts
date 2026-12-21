/**
 * Field Notes Quarterly. The front page follows the live collection. The winter issue has a fixed
 * reading order and links to the same stories, even after they leave the front page.
 */
import type { SiteKit } from '@catalogue/content';
import { collectionLink, kitPage, pageLink, sampleImage, siteKit } from '@catalogue/content-dsl';
import { PUBLICATION_COLLECTIONS, SHELTER_STORY, STORIES } from './publication-data';
import { colophon, homeSection, masthead, navLink, termLink, underAbove } from './helpers';
import { signupSection } from '../sections';
import { entryLink } from './entry';

const ARTICLES = '@collection:articles';
/** How many stories the front page's lead group shows: the lead, two beside it and four in the rail. */
const FRONT = 7;

// Both pictures of the shelter keep the bench and the dog in view on a phone.
const SHELTER_FOCUS = { figure: { base: { 'var:pictureFocus': 68 } } };

const topics = [
  navLink('topic-objects', 'Objects', termLink('articles', 'categories', 'objects')),
  navLink('topic-streets', 'Streets', termLink('articles', 'categories', 'streets')),
  navLink('topic-rooms', 'Rooms', termLink('articles', 'categories', 'rooms'))
];

// Each card opens that writer's stories: the articles filed under their name in the Contributors list. Each bio is the
// one their profile in the Contributors collection carries (publication-data.ts), word for word.
const person = (id: string, name: string, role: string, bio: string, picture: string, term: string) => ({ id, portrait: sampleImage(picture, `Portrait of ${name}`), name, role, bio, link: termLink('articles', 'tags', term) });

const CONTRIBUTORS = [
  person('p1', 'Nell Okafor', 'walks the streets', 'Writes about streets and the details that change how a place feels.', 'portrait-nell', 'nell-okafor'),
  person('p2', 'Tomas Reyes', 'tries the handles', 'Tests ordinary objects the slow way and writes down what he finds.', 'portrait-tomas', 'tomas-reyes'),
  person('p3', 'Dara Quill', 'opens the drawers', 'Writes short notes about rooms, drawers and the things households keep.', 'portrait-dara', 'dara-quill')
];

export const NICHE_PUBLICATION_KIT: SiteKit = siteKit(
  {
    id: 'niche-publication',
    name: 'Field Notes Quarterly',
    description: 'An independent magazine with a live front page, illustrated issue and editor’s letter. Browse stories by topic or writer, search by a remembered detail, pitch an idea or subscribe.',
    siteTypes: ['publication'],
    sampleSiteName: 'Field Notes Quarterly',
    tags: ['magazine', 'blog', 'online magazine', 'journal', 'articles', 'editorial', 'contributors', 'independent publication', 'issues', 'submissions'],
    siteDescription: '{siteName}: short, careful writing about everyday design and the places we share.',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/' }, (b) => [
        b.place('nav.topics', { label: 'Everyday design, by topic', links: topics, allLabel: 'All stories', allLink: collectionLink('articles') }, { variant: { rule: 'none' } }),
        // The lead story's headline is the front page's one Heading 1; the rest sit under it. The rail holds the stories
        // after the lead and the two beside it, so it is named for what it holds rather than for being newest. An editor
        // promotes another lead by asking the assistant to put it first in Articles (an order of the collection's own,
        // which Content has no control for yet) or, while Articles keeps date order, by giving it the newest date.
        b.place('blog.posts', { collection: ARTICLES, heading: '', eyebrow: '', headingLevel: 'h1', railLabel: 'More stories', count: FRONT }, { variant: { layout: 'lead' } }),
        // Topic sections pass over the stories the front page already shows (its lead group and the rail beside it), so a
        // reader meets each story at most once. Each reads up to 24 of Articles in the same order, skips the front
        // page's stories and keeps those filed first under its topic, so no story shows twice whichever story leads. A
        // story of a topic with no section here (Objects) that falls below the front page leaves Home, which is a bounded
        // front page (see BRIEF.md), and is reached from the topics bar, its topic's archive and All stories. Each
        // repeats the front page's two levels, one large story and a rail, the second with its picture right across the
        // page.
        b.place('blog.posts', { collection: ARTICLES, count: 24, skip: FRONT, topic: 'Streets', limit: 3, heading: 'Streets', eyebrow: '', railLabel: 'Also in Streets', hideWhenEmpty: true, actionLabel: 'More in Streets', actionLink: termLink('articles', 'categories', 'streets') }, { variant: { layout: 'feature', tone: 'muted' } }),
        b.place('blog.posts', { collection: ARTICLES, count: 24, skip: FRONT, topic: 'Rooms', limit: 3, heading: 'Rooms', eyebrow: '', railLabel: 'Also in Rooms', hideWhenEmpty: true, actionLabel: 'More in Rooms', actionLink: termLink('articles', 'categories', 'rooms') }, { variant: { layout: 'feature', side: 'across' } }),
        // One sentence for each writer, their face at the front of it. What each one writes is on their own page.
        b.place('team.grid', { eyebrow: '', heading: 'Who writes here', lead: '', people: CONTRIBUTORS.map((p) => ({ ...p, bio: '' })) }, { variant: { tone: 'muted', layout: 'lines' } }),
        signupSection(b, { eyebrow: '', heading: 'Cut here for the next issue', lead: 'One email on the day each quarterly issue comes out.', endpoint: '', accessKey: '', privacyNotice: ['Your address is used only to announce new issues, and every email has a link to unsubscribe. To join by email instead, write to [subscribe@fieldnotes.example](mailto:subscribe@fieldnotes.example).'] }, 'cover-3', 'subscribe', 'coupon')
      ]),
      kitPage({ key: 'issue', title: 'The way home', route: '/issue/', description: 'Issue 12 of {siteName}. Six stories and a letter from Nell Okafor.' }, (b) => [
        b.place('issue.contents', {
          eyebrow: 'Issue 12',
          date: 'Winter 2026',
          heading: 'The way home',
          headingLevel: 'h1',
          lead: 'Six stories, from the first mark on a map to the last turn of a key.',
          image: sampleImage('night-street', 'Lit windows along a street at dusk, a shop shutter halfway down and a cyclist walking home'),
          items: [
            { id: 'map', folio: '04', department: 'Objects', title: 'A map you are allowed to write on', credit: 'Dara Quill', summary: 'Start with three marks in red pencil.', link: entryLink(STORIES.map) },
            { id: 'shelter', folio: '08', department: 'Streets', title: 'What the bus shelter taught the town', credit: 'Nell Okafor', summary: 'A bench was an afterthought. Then it became a meeting place.', link: entryLink(SHELTER_STORY) },
            { id: 'bench', folio: '14', department: 'Streets', title: 'The quiet argument for benches', credit: 'Tomas Reyes', summary: 'Where can you sit for ten minutes without buying anything?', link: entryLink(STORIES.bench) },
            { id: 'evening', folio: '18', department: 'Streets', title: 'How a street decides it is evening', credit: 'Nell Okafor', summary: 'Four signs the day is over, long before the lamps come on.', link: entryLink(STORIES.evening) },
            { id: 'handles', folio: '22', department: 'Objects', title: 'Door handles, ranked by how they feel at the end of a long day', credit: 'Tomas Reyes', summary: 'One door, three handles and a heavy bag of shopping.', link: entryLink(STORIES.handles) },
            { id: 'keys', folio: '28', department: 'Rooms', title: 'Where the keys go when you come home', credit: 'Dara Quill', summary: 'A week each with a hook, a bowl and a pocket.', link: entryLink(STORIES.keys) }
          ]
        }, {
          slots: {
            note: [
              b.place('block.byline', {
                people: [{ id: 'nell', role: 'Edited by', name: 'Nell Okafor', portrait: sampleImage('portrait-nell', 'Portrait of Nell Okafor'), link: termLink('articles', 'tags', 'nell-okafor') }],
                published: '2026-11-20',
                showRule: false
              }),
              b.place('block.callout', {
                icon: 'quote',
                heading: '',
                text: '“On the short route I could get all the way to my front door without saying a word.”',
                actionLabel: 'Read the editor’s letter',
                actionLink: { type: 'anchor', target: 'letter' },
                actionStyle: 'text'
              })
            ]
          }
        }),
        b.place('content.text', {
          eyebrow: 'From the editor',
          heading: 'The long way round',
          opening: 'initial',
          body: [
            'I started timing the walk home in October. Eleven minutes if I went by the bank, sixteen if I went by the shelter. I kept going by the shelter.',
            'It took me a month to notice why. On the short route I could get all the way to my front door without saying a word. On the long one I had to stop and tell two people how the dog was getting on.',
            'We put this issue in the order of a walk. If you read it backwards you can leave the house again.',
            'Nell'
          ],
          noteLabel: 'On the cover',
          note: ['The last shop on Mill Road, five minutes after closing. Follow the bicycle across the two pictures in the story on page 18.']
        }, { anchor: 'letter', variant: { layout: 'essay', tone: 'muted' } }),
        b.place('cta.banner', {
          eyebrow: 'The next issue',
          heading: 'Where do you stop on the way?',
          lead: 'Tell us about the place that adds five minutes to your journey.',
          primaryLabel: 'Pitch a story',
          primaryLink: pageLink('pitch'),
          secondaryLabel: 'Get the next issue',
          secondaryLink: homeSection('subscribe')
        }, { variant: { layout: 'row', tone: 'cover-3' } })
      ]),
      kitPage({ key: 'about', title: 'About', route: '/about/', description: 'What {siteName} is, and how it looks at ordinary things.' }, (b) => [
        // The magazine's promise, kept on the page: one shelter as it was drawn, then the same one as it is used, in the
        // same place. The details are those of "What the bus shelter taught the town" (publication-data.ts).
        b.place('hero.split', {
          eyebrow: '',
          heading: 'Look once.',
          lead: 'A roof, two panes of glass and a post for the timetable.',
          image: sampleImage('shelter-plan', 'An architect’s line drawing of a bus shelter, with a bench dotted in'),
          caption: 'Seat if budget allows',
          primaryLabel: '',
          secondaryLabel: ''
        }, { variant: { layout: 'scene' }, overrides: SHELTER_FOCUS }),
        b.place('hero.split', {
          eyebrow: '',
          heading: 'Look again.',
          headingLevel: 'h2',
          lead: 'The budget allowed, just. Nobody drew the neighbours, the homework or the dog.',
          image: sampleImage('shelter-life', 'The same bus shelter at dusk: two neighbours talking on the bench, a boy doing his homework on its arm and a dog waiting for a bus'),
          caption: '',
          primaryLabel: 'Read the story',
          primaryLink: entryLink(SHELTER_STORY),
          secondaryLabel: ''
        }, { variant: { tone: 'cover-3', layout: 'scene' }, overrides: SHELTER_FOCUS }),
        b.place('content.text', {
          eyebrow: '',
          heading: 'That is the whole magazine',
          body: [
            'We look twice at ordinary things: once at what was planned, and again at what people made of it. Objects, streets and rooms, in short pieces, four times a year.',
            { type: 'p', spans: [{ text: 'Meet the three people who do the looking', link: collectionLink('contributors') }] }
          ]
        }, { variant: { layout: 'passage' } })
      ]),
      kitPage({ key: 'pitch', title: 'Pitch a story', route: '/pitch/', description: 'How to write or draw for {siteName}, with an example from the winter issue.' }, (b) => [
        b.place('intro.page', {
          eyebrow: 'Write or draw for us',
          heading: 'Pitch a story',
          lead: 'Choose something you pass every day. Go back and spend half an hour with it. What did you miss the first time?'
        }, { variant: { layout: 'beside', tone: 'cover-3' } }),
        b.place('media.compare', {
          eyebrow: 'One pitch we took',
          heading: 'Four words in the margin',
          lead: 'Nell took an architect’s drawing to the bus stop to see what became of a pencilled note.',
          first: sampleImage('shelter-plan', 'Line drawing of a bus shelter with a dotted outline for an optional seat'),
          firstGround: { token: 'color.on-inverse' },
          firstLabel: 'On the drawing',
          firstCaption: '“Seat if budget allows.”',
          second: sampleImage('shelter-life', 'Two neighbours talk on the bench, a child writes on its arm and a dog waits nearby'),
          secondGround: { token: 'color.accent' },
          secondLabel: 'At the stop',
          secondCaption: 'The seat made it in. Now it doubles as a desk.',
          imageShape: 'panorama',
          showWholeImages: false,
          start: 48,
          sliderLabel: 'Compare the plan with the finished shelter',
          actionLabel: 'Read Nell’s story',
          actionLink: entryLink(SHELTER_STORY)
        }),
        b.place('content.steps', {
          eyebrow: 'Submissions',
          heading: 'Start with a paragraph or a sketch',
          lead: 'First pieces are welcome. Keep your finished draft until we’ve agreed the brief.',
          steps: [
            { id: 'place', title: 'Take us there', description: 'Name the thing and the place. Include one detail we would only know by being there.' },
            { id: 'return', title: 'Plan a second look', description: 'Tell us what you would like to find out, who you might ask and how much time you need.' },
            { id: 'agree', title: 'Agree the piece', description: 'If the idea fits, we’ll agree a fee, length, rights and deadline with you before you start.' }
          ],
          actionLabel: 'Email your pitch',
          actionLink: { type: 'email', target: 'pitches@fieldnotes.example' }
        }, { variant: { marker: 'folio', tone: 'muted', layout: 'split' } })
      ]),
      kitPage({ key: 'contact', title: 'Contact', route: '/contact/', description: 'Write to {siteName}.' }, (b) => [
        // The letterbox stands on its own marigold wall, so the field and the picture are one.
        b.place('hero.split', {
          eyebrow: '',
          heading: 'Post it to the right desk',
          lead: 'Pitches, corrections and subscriptions each have someone who opens them.',
          image: sampleImage('letterbox', 'An illustration of a red letterbox with an envelope half posted'),
          caption: '',
          primaryLabel: '',
          secondaryLabel: ''
        }, { variant: { tone: 'cover-3' } }),
        b.place('contact.details', {
          eyebrow: '',
          heading: '',
          lead: '',
          items: [
            { id: 'c1', icon: 'mail', label: 'Pitch a story', value: 'pitches@fieldnotes.example', detail: 'Tell us what you noticed and where. A paragraph is enough.', link: { type: 'email', target: 'pitches@fieldnotes.example' } },
            { id: 'c2', icon: 'mail', label: 'Correct something', value: 'corrections@fieldnotes.example', detail: 'Send the story title and the line we should check.', link: { type: 'email', target: 'corrections@fieldnotes.example' } },
            { id: 'c3', icon: 'mail', label: 'Ask about a subscription', value: 'subscribe@fieldnotes.example', detail: 'Name the issue you have a question about.', link: { type: 'email', target: 'subscribe@fieldnotes.example' } }
          ]
        }, { variant: { layout: 'desks' } }),
        // Not connected to any form service until its owner connects one; the desks above take email meanwhile.
        b.place('contact.form', {
          eyebrow: '',
          heading: 'What did you notice today?',
          lead: 'A drawer that sticks, a good door handle, a street we ought to walk down.',
          picture: sampleImage('long-pencil', 'A very long red pencil, sharpened with a knife'),
          // The noticing first; who noticed it after.
          fields: [
            { id: 'noticed', label: 'Tell the editors', name: 'message', type: 'textarea', required: true, placeholder: '' },
            { id: 'name', label: 'Your name', name: 'name', type: 'text', required: true, placeholder: '' },
            { id: 'email', label: 'Your email', name: 'email', type: 'email', required: true, placeholder: '' }
          ],
          submitLabel: 'Send it to the editors',
          privacyNotice: ['The editors use your name and email to reply. We’ll ask before printing any part of your message.'],
          endpoint: '',
          accessKey: ''
        }, { variant: { tone: 'muted', layout: 'question' } })
      ]),
      // A reader remembers a story as "something about a bench", so the search is that line, with the rest left to write.
      kitPage({ key: 'search', title: 'Search', route: '/search/', description: 'Find a story in {siteName}.' }, (b) => [
        b.place('site.search', { eyebrow: '', heading: 'Something about', headingLevel: 'h1', lead: '', label: 'What the story is about', placeholder: 'a bench', buttonLabel: 'Find it', noResultsMessage: 'Try a single word from the story, like shelter or pencil.', showNumbers: true, suggestions: [{ id: 'bench', term: 'bench' }, { id: 'map', term: 'map' }, { id: 'shelter', term: 'shelter' }] }, { variant: { layout: 'sentence', ink: 'second' } }),
        // The same line, answered: six stories as a reader would remember them.
        b.place('media.gallery', {
          eyebrow: '',
          heading: 'Or one of these',
          lead: '',
          images: [
            { id: 'drawer', caption: 'a drawer', image: sampleImage('kitchen-drawer', 'An open kitchen drawer full of odds and ends'), action: 'link', link: entryLink(STORIES.drawer) },
            { id: 'keys', caption: 'some keys', image: sampleImage('door-keys', 'Keys by a front door'), action: 'link', link: entryLink(STORIES.keys) },
            { id: 'evening', caption: 'a street at dusk', image: sampleImage('evening-street', 'A street in the evening'), action: 'link', link: entryLink(STORIES.evening) },
            { id: 'pencil', caption: 'a pencil', image: sampleImage('pencil', 'A pencil on a desk'), action: 'link', link: entryLink(STORIES.pencil) },
            { id: 'handles', caption: 'door handles', image: sampleImage('door-handles', 'Door handles of different kinds'), action: 'link', link: entryLink(STORIES.handles) },
            { id: 'market', caption: 'a market at six', image: sampleImage('market-morning', 'A market square early in the morning'), action: 'link', link: entryLink(STORIES.market) }
          ]
        }, { variant: { layout: 'words' } })
      ])
    ],
    collections: PUBLICATION_COLLECTIONS
  },
  {
    header: (b) => masthead(b, {
      tagline: 'Everyday design and the places we share, in short, careful pieces.',
      showSearch: true,
      searchStyle: 'icon',
      links: [
        navLink('issue', 'Issue 12', pageLink('issue')),
        navLink('n1', 'Articles', collectionLink('articles')),
        ...underAbove(topics),
        navLink('n2', 'Contributors', collectionLink('contributors')),
        navLink('n3', 'About', pageLink('about')),
        ...underAbove([navLink('pitch', 'Pitch a story', pageLink('pitch')), navLink('n4', 'Contact', pageLink('contact'))])
      ],
      ctaLabel: 'Subscribe',
      ctaLink: homeSection('subscribe')
    }),
    footer: (b) => colophon(b, { tagline: 'Short, careful writing about everyday design and the places we share.', linksHeading: 'Topics', links2Heading: 'The publication', links: [
      { id: 'f1', label: 'Objects', link: termLink('articles', 'categories', 'objects'), column: '1' },
      { id: 'f2', label: 'Streets', link: termLink('articles', 'categories', 'streets'), column: '1' },
      { id: 'f3', label: 'Rooms', link: termLink('articles', 'categories', 'rooms'), column: '1' },
      { id: 'f6', label: 'All stories', link: collectionLink('articles'), column: '1' },
      { id: 'f8', label: 'Find a story', link: pageLink('search'), column: '1' },
      { id: 'issue', label: 'Issue 12', link: pageLink('issue'), column: '2' },
      { id: 'f4', label: 'Contributors', link: collectionLink('contributors'), column: '2' },
      { id: 'f5', label: 'About', link: pageLink('about'), column: '2' },
      { id: 'f7', label: 'Subscribe', link: homeSection('subscribe'), column: '2' }
    ], contactHeading: 'Write to us', contact: [{ id: 'pitch', label: 'Pitch a story', link: pageLink('pitch') }, { id: 'c1', label: 'Contact the editors', link: pageLink('contact') }], legal: [] })
  }
);
