/**
 * The Open Notebook: an interview podcast about how people keep their notes. Home features the
 * latest episode and lists earlier ones with the topics, then one answer from it over a shelf of notebooks, the guests
 * and a newsletter. The route plan is:
 *   /                    Home (page)
 *   /episodes/           Episodes (collection index), with /episodes/category/<topic>/ and /episodes/tag/<guest>/
 *   /episodes/<slug>/    Episode detail (entry)
 *   /guests/             Guests (collection index); /guests/<slug>/  Guest detail (entry)
 *   /about/  /listen/  /contact/   The host, show notes and contact details
 *   /transcripts/  /for-guests/   Selected conversations and an invitation to the table
 *   /search/             Episodes, guests and topics
 * No audio is hosted here: an episode page carries notes and a transcript, and a platform link is shown only when its
 * owner adds one. The site's own feed lists the episode pages; it is not a podcast directory feed.
 */
import type { SiteKit } from '@catalogue/content';
import { collectionLink, kitPage, pageLink, sampleImage, siteKit } from '@catalogue/content-dsl';
import { EPISODES, GREEN_COVER_EPISODE, GUESTS, PODCAST_COLLECTIONS } from './podcast-data';
import { entryLink } from './entry';
import { colophon, homeSection, masthead, navLink, termLink, underAbove } from './helpers';
import { signupSection } from '../sections';

// Each signup also says where to write, so a reader has a way in before the owner connects a form service.
const signup = {
  endpoint: '',
  accessKey: '',
  privacyNotice: ['One address, one list, and every email has a link to leave it. To join by email instead, write to [show@theopennotebook.example](mailto:show@theopennotebook.example).']
};
const feed = { type: 'feed', target: '/rss.xml' } as const;

const topics = [
  navLink('topic-habits', 'Habits', termLink('episodes', 'categories', 'habits')),
  navLink('topic-tools', 'Tools', termLink('episodes', 'categories', 'tools')),
  navLink('topic-archives', 'Archives', termLink('episodes', 'categories', 'archives'))
];

// These are readings from different episodes. Keep the words available without a player or invented timestamps.
const line = (id: string, speaker: string, text: string, chapter = '') => ({ id, speaker, chapter, words: [text] });
const notes = (number: number, episode: string, guest: string, name: string) => ({
  id: 'notes-' + number,
  speaker: '',
  words: [{ type: 'p', spans: [
    { text: 'Episode ' + number + ' notes', link: entryLink(episode) },
    { text: ' · ' },
    { text: 'Meet ' + name, link: entryLink(guest) }
  ] }]
});

export const PODCAST_KIT: SiteKit = siteKit(
  {
    id: 'podcast',
    name: 'The Open Notebook',
    description: 'An interview show with an illustrated opening, episode notes, guest profiles and a chapter index for transcript excerpts. Includes search, a guest guide and an email signup. Add your own recordings.',
    siteTypes: ['publication', 'personal'],
    tags: ['podcast', 'interview podcast', 'show notes', 'transcripts', 'episodes', 'guests', 'host'],
    // The show's own look: aubergine-black, apricot and the episode's art at poster size.
    variation: 'evening',
    sampleSiteName: 'The Open Notebook',
    siteDescription: '{siteName}: conversations about how people keep their notes.',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/' }, (b) => [
        // The newest episode: two microphones fill most of the screen, its number and a voice's waveform stand over the
        // title, and the earlier episodes follow by number.
        b.place('blog.posts', { collection: '@collection:episodes', heading: '', eyebrow: '', headingLevel: 'h1', railLabel: 'Earlier episodes', leadLabel: 'New episode', count: 4, showAuthor: false, showReadMore: true, readMoreLabel: 'Read the notes' }, { variant: { layout: 'feature', side: 'end', rail: 'under', numbers: 'title' } }),
        b.place('nav.topics', { label: 'Browse by topic', links: topics, allLabel: 'All episodes', allLink: collectionLink('episodes') }),
        // Ada's answer in the newest episode's transcript (podcast-data.ts), over the shelf she is talking about.
        b.place('hero.split', {
          eyebrow: '',
          heading: 'It was the year of the green cover, near the back, on the left.',
          headingLevel: 'h2',
          lead: 'Ada Renner, on finding one note among every notebook she has filled.',
          image: sampleImage('notebook-shelf', 'A long shelf of old notebooks in plum, coral and ochre, with a single green one pulled a little way out'),
          caption: '',
          primaryLabel: '',
          secondaryLabel: 'Read the conversation',
          secondaryLink: pageLink('transcripts')
        }, { variant: { layout: 'scene' }, overrides: { figure: { base: { 'var:pictureFocus': 6 } }, media: { base: { aspectRatio: '1536 / 518' }, phone: { aspectRatio: '3 / 2' } } } }),
        // The people on the show, as large as the stories they brought.
        b.place('blog.posts', { collection: '@collection:guests', heading: 'Whose notebook was it?', eyebrow: '', columns: '3', count: 3, hideWhenEmpty: true, showAuthor: false, showDate: false, showCategories: false, actionLabel: 'All guests', actionLink: collectionLink('guests') }, { variant: { layout: 'grid', thumbnail: 'portrait', tone: 'muted' } }),
        signupSection(b, { eyebrow: 'The next episode', heading: 'A note when it’s out', lead: 'One idea to a card, one email to an episode. Get the notes and a link to each new conversation.', ...signup }, 'cover', 'subscribe', 'card')
      ]),
      kitPage({ key: 'about', title: 'About', route: '/about/', description: 'About {siteName}.' }, (b) => [
        // The show is one question and the different ways people answer it, so About asks it. Each answer is the one on that
        // guest's own page (podcast-data.ts), word for word: two of them begin alike and part at the punctuation.
        b.place('testimonials.grid', {
          eyebrow: 'Ellis asks every guest',
          heading: 'What is the first thing you write in a new notebook?',
          headingLevel: 'h1',
          lead: '',
          items: [
            { id: 'a1', quote: 'The date, and a sentence about why I started it. Not a plan, just a sentence.', name: 'Ada Renner', role: 'One paper notebook', source: 'Meet Ada', sourceLink: entryLink(GUESTS.ada), portrait: sampleImage('guest-ada', 'Portrait of Ada Renner'), featured: false },
            { id: 'a2', quote: 'There isn’t one. A card has no first page, so there is nothing to be nervous about.', name: 'Joaquim Bell', role: 'A box of index cards', source: 'Meet Joaquim', sourceLink: entryLink(GUESTS.joaquim), portrait: sampleImage('guest-joaquim', 'Portrait of Joaquim Bell'), featured: false },
            { id: 'a3', quote: 'Nothing, for about a week. Then something I am sure I will not need.', name: 'Suri Hale', role: 'Ten years of old notes', source: 'Meet Suri', sourceLink: entryLink(GUESTS.suri), portrait: sampleImage('guest-suri', 'Portrait of Suri Hale'), featured: false }
          ]
        }, { variant: { layout: 'answers', tone: 'default' } }),
        b.place('content.media', {
          eyebrow: 'Your host',
          heading: 'Then Ellis Marlow asks to see it',
          image: sampleImage('portrait-host', 'Portrait of Ellis Marlow'),
          caption: '',
          credit: '',
          body: [
            'Guests bring a notebook, a drawer, a folder or a shoebox of cards. We open it on the table and go through it together.',
            'Ellis records The Open Notebook in the corner of a spare room and edits every episode himself. Each one gets a page here, with notes and, for some, a transcript.'
          ],
          points: []
        }, { variant: { layout: 'poster-end', tone: 'muted' } }),
        b.place('cta.banner', { eyebrow: '', heading: 'What would you write?', lead: 'The chair across the table is for anyone with something to open.', primaryLabel: 'What to bring', primaryLink: pageLink('for-guests'), secondaryLabel: 'Tell Ellis', secondaryLink: pageLink('contact') }, { variant: { tone: 'cover' } })
      ]),
      kitPage({ key: 'listen', title: 'Show notes', route: '/listen/', description: 'Notes and transcripts from {siteName}.' }, (b) => [
        // What the notes are for: the page opens in the middle of a conversation, on an answer from the fourth transcript.
        b.place('content.text', {
          eyebrow: 'From episode 4, with Suri Hale',
          heading: 'Notes and transcripts',
          headingLevel: 'h1',
          body: [
            '**Ellis**\\\nWhat is the oldest thing in there?',
            '**Suri**\\\nA list of things to do before moving house. Two of them are still not done.',
            '**Ellis**\\\nDoes that bother you?',
            '**Suri**\\\nNo. It is the only proof that I lived there.',
            { type: 'p', spans: [{ text: 'Open the rest of the drawer', link: entryLink(EPISODES.drawer) }] }
          ]
        }, { variant: { layout: 'conversation' } }),
        // The other five, a line from each one's notes (podcast-data.ts), from the first episode to the newest.
        b.place('content.text', {
          eyebrow: '',
          heading: 'And a line from each of the others',
          body: [
            { type: 'p', spans: [
              { text: 'One guest, one notebook, opened on the table.', link: entryLink(EPISODES.first) },
              { text: ' ' },
              { text: 'One idea to a card, and nothing on the back.', link: entryLink(EPISODES.cards) },
              { text: ' ' },
              { text: 'One line a day is enough.', link: entryLink(EPISODES.dull) },
              { text: ' ' },
              { text: 'Three labels do the work of thirty.', link: entryLink(EPISODES.labels) },
              { text: ' ' },
              { text: 'I read it from the beginning, once, and write one page about it.', link: entryLink(GREEN_COVER_EPISODE) }
            ] }
          ]
        }, { variant: { layout: 'lines' } }),
        b.place('content.pages', {
          eyebrow: '',
          heading: 'Other ways in',
          lead: 'Read the conversations here. Recordings are not available yet.',
          items: [
            { id: 'lines', pageLink: pageLink('transcripts'), title: 'Selected transcripts', description: 'Three excerpts from the table, with an index of speakers.', group: '' },
            { id: 'l3', pageLink: collectionLink('episodes'), title: 'Every episode', description: 'Each has a page of its own, with show notes and, where it says so, a transcript.', group: '' },
            { id: 'l1', pageLink: collectionLink('guests'), title: 'By guest', description: 'Who has been on, and what they keep their notes in.', group: '' },
            // Shown once the site publishes its feed: Studio leaves out a link to a feed the site does not have.
            { id: 'l2', pageLink: feed, title: 'Episode pages by RSS', description: 'A feed of the show’s episode pages, for a feed reader. It does not carry audio.', group: '' }
          ]
        }, { variant: { tone: 'muted' } })
      ]),
      kitPage({ key: 'transcripts', title: 'Selected transcripts', route: '/transcripts/', description: 'Read excerpts from three conversations on {siteName}, with links to the episodes and guests.' }, (b) => [
        b.place('episode.transcript', {
          eyebrow: 'Selected transcripts',
          heading: 'Three ways to find a note',
          headingLevel: 'h1',
          lead: 'Ellis Marlow asks three guests to find something they wrote a long time ago.',
          showChapters: true,
          chapterLabel: 'Choose a guest',
          turns: [
            line('new', 'Ellis', 'What is the first thing you write in a new notebook?', 'Ada and the green cover'),
            line('date', 'Ada', 'The date, and a sentence about why I started it. Not a plan, just a sentence.'),
            line('full', 'Ellis', 'And when it is full?'),
            line('shelf', 'Ada', 'I read it from the beginning, once, and write one page about it. Then it goes on the shelf.'),
            line('again', 'Ellis', 'Do you ever take one down again?'),
            line('green', 'Ada', 'More than I open anything on my phone. I know roughly where things are. It was the year of the green cover, near the back, on the left.'),
            line('open', 'Ellis', 'Can you find it now?'),
            line('page', 'Ada', 'Here. Oh, I’d forgotten about that. I was looking for the name of the street, and I’ve got a drawing of the whole house.'),
            notes(6, GREEN_COVER_EPISODE, GUESTS.ada, 'Ada Renner'),
            line('oldest', 'Ellis', 'What is the oldest thing in there?', 'Suri and the bottom drawer'),
            line('list', 'Suri', 'A list of things to do before moving house. Two of them are still not done.'),
            line('bother', 'Ellis', 'Does that bother you?'),
            line('proof', 'Suri', 'No. It is the only proof that I lived there.'),
            line('unfinished', 'Ellis', 'What are the two things?'),
            line('plants', 'Suri', 'Collect the pots from the back steps. And give the spare key back.'),
            line('key', '', '*A key falls out of an envelope.*'),
            line('one', 'Suri', 'Well. There’s one I can still do.'),
            notes(4, EPISODES.drawer, GUESTS.suri, 'Suri Hale'),
            line('blank', 'Ellis', 'Why leave the other side blank?', 'Joaquim and the cards'),
            line('floor', 'Joaquim', 'I want to see the whole thing on the floor. If I have to turn a card over, half the idea disappears.'),
            line('looking', 'Ellis', 'Which one are we looking for?'),
            line('wren', 'Joaquim', 'There was a wren in the shed one morning. I wrote down the date. I want to put it next to this card from yesterday.'),
            line('back', 'Ellis', 'It came back?'),
            line('time', 'Joaquim', 'A different bird, I should think. Look at the date, though. One day out.'),
            notes(2, EPISODES.cards, GUESTS.joaquim, 'Joaquim Bell')
          ]
        }),
        b.place('cta.banner', {
          eyebrow: 'From the table',
          heading: 'What would you open first?',
          lead: 'Bring one page, one card or a whole drawer.',
          primaryLabel: 'Read the guest guide',
          primaryLink: pageLink('for-guests'),
          secondaryLabel: 'All show notes',
          secondaryLink: pageLink('listen')
        }, { variant: { layout: 'row', tone: 'cover' } })
      ]),
      kitPage({ key: 'for-guests', title: 'For guests', route: '/for-guests/', description: 'What to bring to the table and how to suggest a guest for {siteName}.' }, (b) => [
        b.place('hero.split', {
          eyebrow: 'For guests',
          heading: 'Bring one page',
          lead: 'Choose a note you can read aloud. A shopping list, a drawing, a sentence you crossed out. Ellis will ask about the day you wrote it.',
          image: sampleImage('episode-art-first', 'A stack of well-used notebooks tied with string, a loose page lifting at the corner'),
          caption: '',
          primaryLabel: 'Suggest a guest',
          primaryLink: { type: 'email', target: 'guests@theopennotebook.example' },
          secondaryLabel: ''
        }, { variant: { tone: 'cover' }, overrides: { media: { phone: { aspectRatio: '1 / 1' } } } }),
        b.place('faq.list', {
          eyebrow: 'Before we record',
          heading: 'A seat at the table',
          lead: 'You can come with a story of your own or tell Ellis about someone he should meet.',
          openFirst: true,
          showNumbers: true,
          items: [
            { id: 'suggest', question: 'How do I put a name forward?', answer: ['Write a few lines about the person, what they keep and a question you would like to ask. If you are suggesting someone else, please check with them before sharing their address.'] },
            { id: 'private', question: 'What if the rest of the book is private?', answer: ['Leave it at home. Bring a copy of one page and cover any names you want to keep out of the conversation. You can describe a note without reading it out.'] },
            { id: 'send', question: 'Should I send a photograph?', answer: ['A description is enough. Keep the page for the day. Ellis likes to see it for the first time across the table.'] },
            { id: 'time', question: 'How long should I allow?', answer: ['Set aside an hour. We start with a cup of tea and agree what can be shared before the microphones go on.'] },
            { id: 'access', question: 'Can we plan around an access need?', answer: ['Of course. Tell Ellis what would help, from questions in advance to time for a break, so you can plan the conversation together.'] }
          ]
        }),
        b.place('blog.posts', {
          collection: '@collection:guests',
          eyebrow: 'Past guests',
          heading: 'What they brought',
          count: 3,
          showAuthor: false,
          showDate: false,
          showCategories: false,
          hideWhenEmpty: true
        }, { variant: { layout: 'rows', tone: 'muted', thumbnail: 'square' } })
      ]),
      kitPage({ key: 'search', title: 'Search', route: '/search/', description: 'Find a guest, a question or a set of episode notes on {siteName}.' }, (b) => [
        b.place('site.search', {
          eyebrow: 'Search the show',
          heading: 'Who brought the cards?',
          headingLevel: 'h1',
          lead: 'Try a guest’s name or something they put on the table.',
          label: 'Guest, episode or topic',
          placeholder: 'Index cards',
          suggestions: [{ id: 'cards', term: 'cards' }, { id: 'suri', term: 'Suri' }, { id: 'diary', term: 'rain' }],
          showNumbers: true
        }, { variant: { tone: 'muted' } }),
        b.place('media.gallery', {
          eyebrow: '',
          heading: 'Find it by the cover',
          imageShape: 'square',
          lead: '',
          images: [
            { id: 'table', caption: '6. One notebook', image: sampleImage('episode-art-table', 'Two microphones, one open book and two mugs'), action: 'link', link: entryLink(GREEN_COVER_EPISODE) },
            { id: 'labels', caption: '5. Three labels', image: sampleImage('episode-art-labels', 'Gold, cream and red luggage labels'), action: 'link', link: entryLink(EPISODES.labels) },
            { id: 'drawer', caption: '4. The drawer', image: sampleImage('episode-art-drawer', 'A drawer full of old letters and a key'), action: 'link', link: entryLink(EPISODES.drawer) },
            { id: 'diary', caption: '3. A rainy week', image: sampleImage('episode-art-diary', 'A closed diary and a cup by a rain-streaked window'), action: 'link', link: entryLink(EPISODES.dull) },
            { id: 'cards', caption: '2. Index cards', image: sampleImage('episode-art-cards', 'A pencil beside a short stack of cards'), action: 'link', link: entryLink(EPISODES.cards) },
            { id: 'first', caption: '1. A first page', image: sampleImage('episode-art-first', 'A loose page above a stack of notebooks'), action: 'link', link: entryLink(EPISODES.first) }
          ]
        }, { variant: { layout: 'words' } })
      ]),
      kitPage({ key: 'contact', title: 'Contact', route: '/contact/', description: 'Write to {siteName}.' }, (b) => [
        // The visitor has the guest's chair: Ellis across the table, and the form laid on it.
        // Not connected to any form service until its owner connects one; the addresses below work meanwhile.
        b.place('contact.form', {
          eyebrow: '',
          heading: 'So, what did you bring?',
          headingLevel: 'h1',
          lead: 'A notebook, a drawer, a shoebox of cards. Tell Ellis what you keep your notes in. It does not have to be tidy.',
          submitLabel: 'Write to Ellis',
          privacyNotice: ['Ellis uses your email to answer your message. Nothing you send will be read on the show without your permission.'],
          picture: sampleImage('host-table', 'An illustration of Ellis Marlow leaning on a table behind a microphone, listening'),
          endpoint: '',
          accessKey: ''
        }, { variant: { layout: 'table' } }),
        b.place('contact.details', {
          eyebrow: '',
          heading: '',
          lead: '',
          items: [
            { id: 'c1', icon: 'mail', label: 'Suggest a guest', value: 'guests@theopennotebook.example', detail: 'What would they put on the table?', link: { type: 'email', target: 'guests@theopennotebook.example' } },
            { id: 'c2', icon: 'mail', label: 'Correct an episode', value: 'show@theopennotebook.example', detail: 'Include the episode number and the words we should check.', link: { type: 'email', target: 'show@theopennotebook.example' } }
          ]
        }, { variant: { tone: 'muted', layout: 'desks' } })
      ])
    ],
    collections: PODCAST_COLLECTIONS
  },
  {
    header: (b) => masthead(b, {
      tagline: 'An interview podcast about how people keep their notes.',
      showSearch: true,
      searchStyle: 'icon',
      links: [
        navLink('n1', 'Episodes', collectionLink('episodes')),
        ...underAbove([navLink('transcripts', 'Transcripts', pageLink('transcripts')), ...topics]),
        navLink('n2', 'Guests', collectionLink('guests')),
        ...underAbove([navLink('guide', 'For guests', pageLink('for-guests'))]),
        navLink('n3', 'About', pageLink('about')),
        navLink('n5', 'Contact', pageLink('contact'))
      ],
      // The Listen page offers notes and transcripts, not audio, so the action says what it leads to.
      ctaLabel: 'Show notes',
      ctaLink: pageLink('listen'),
      // Outlined, so the newest episode under it stays the first screen's one strong thing.
      ctaStyle: 'secondary'
    }),
    footer: (b) => colophon(b, { tagline: 'Conversations about how people keep their notes, hosted by Ellis Marlow.', linksHeading: 'The show', links2Heading: 'Topics', links: [
      { id: 'f1', label: 'Episodes', link: collectionLink('episodes'), column: '1' },
      { id: 'f2', label: 'Guests', link: collectionLink('guests'), column: '1' },
      { id: 'f3', label: 'Show notes', link: pageLink('listen'), column: '1' },
      { id: 'transcripts', label: 'Transcripts', link: pageLink('transcripts'), column: '1' },
      { id: 'f4', label: 'About', link: pageLink('about'), column: '1' },
      { id: 'search', label: 'Search the show', link: pageLink('search'), column: '2' },
      ...topics.map((t) => ({ ...t, id: `f-${t.id}`, column: '2' }))
    ], contactHeading: 'Get in touch', contact: [
      { id: 'guide', label: 'For guests', link: pageLink('for-guests') },
      { id: 'c1', label: 'Contact the show', link: pageLink('contact') },
      { id: 'subscribe', label: 'Episode emails', link: homeSection('subscribe') }
    ], legal: [] })
  }
);
