/**
 * Quay Row Press shares Mara Linden’s titles with the author kit. Every jacket on the
 * counter opens its book at /books/<slug>/. Booksellers ask about stock at /trade/.
 * Requests for rights and review copies go to the press, manuscripts to a separate desk.
 */
import type { SiteKit } from '@catalogue/content';
import { collectionLink, kitPage, pageLink, sampleImage, siteKit } from '@catalogue/content-dsl';
import { defaultItems } from '../defaults';
import { signupSection } from '../sections';
import { BOOKS, booksFor } from './books';
import { entryLink } from './entry';
import { colophon, masthead, navLink, underAbove } from './helpers';

const jackets = [
  { entry: BOOKS.ledger, cover: sampleImage('book-salt-ledger', 'A red boat in a channel through the salt marsh') },
  { entry: BOOKS.lamp, cover: sampleImage('cover-night-window', 'A single lamp in a window with a yellow curtain') },
  { entry: BOOKS.weather, cover: sampleImage('cover-small-weather', 'Cut paper leaves in red, green and ochre') }
];

// The same titles, editions and jacket copy as the separately insertable shelf.
const counter = defaultItems('book.shelf', 'items', (_, i) => ({
  id: jackets[i].entry,
  cover: jackets[i].cover,
  link: entryLink(jackets[i].entry),
  linkLabel: 'Inside the book'
}));

const desks = [
  navLink('submit', 'Submissions', pageLink('submissions')),
  navLink('contact', 'Rights and publicity', pageLink('contact'))
];

export const SMALL_PRESS_KIT: SiteKit = siteKit(
  {
    id: 'small-press',
    name: 'Quay Row Press',
    description: 'An independent publisher’s counter with three jackets to browse. Open a sample, find a book in the catalogue or enquire about a trade order. Includes submission guidelines, rights and publicity contacts, search and a mailing list.',
    siteTypes: ['publication', 'business'],
    tags: ['publisher', 'small press', 'books', 'imprint', 'fiction', 'booksellers', 'submissions'],
    variation: 'almanac',
    sampleSiteName: 'Quay Row Press',
    siteDescription: 'Fiction and essays from {siteName}. Read a sample, explore our list or get in touch about bookselling, rights and submissions.',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/' }, (b) => [
        b.place('book.shelf', {
          eyebrow: 'At the counter',
          heading: 'Three by Mara Linden',
          headingLevel: 'h1',
          tabsLabel: 'Choose a book by Mara Linden',
          items: counter,
          showAuthors: false,
          showSummaries: true
        }, { variant: { layout: 'counter', ink: 'second' } }),
        b.place('hero.split', {
          eyebrow: 'From The Salt Ledger',
          heading: '“How long have we got?”',
          headingLevel: 'h2',
          lead: 'That was the question. On any other day she could have told him to the minute.',
          image: sampleImage('tide-gauge', 'A gull perched beside the tide gauge on the harbour wall'),
          caption: '',
          primaryLabel: '',
          secondaryLabel: 'Read the opening',
          secondaryLink: pageLink('sample')
        }, { variant: { layout: 'media-start', tone: 'cover-3' } }),
        b.place('content.pages', {
          eyebrow: 'Inside the press',
          heading: 'Where to start',
          lead: '',
          showNumbers: true,
          items: [
            { id: 'story', title: 'Our story', description: 'A list that began in a room above the quay.', pageLink: pageLink('about') },
            { id: 'trade', title: 'Bookshops and libraries', description: 'Editions, availability and orders.', pageLink: pageLink('trade') },
            { id: 'submissions', title: 'Submissions', description: 'What to send with your first ten pages.', pageLink: pageLink('submissions') },
            { id: 'permissions', title: 'Rights and publicity', description: 'Permission to quote, review copies and interviews.', pageLink: pageLink('contact') }
          ]
        }, { variant: { layout: 'two-columns' } }),
        signupSection(b, {
          eyebrow: 'Post from the quay',
          heading: 'The next book on our list',
          lead: 'A few pages to read and a note from the editor each time we publish.',
          endpoint: '',
          accessKey: '',
          privacyNotice: ['We use your address for book announcements. Every letter has an unsubscribe link. You can also join by writing to [letters@quayrow.example](mailto:letters@quayrow.example).']
        }, 'cover-2', 'letters')
      ]),
      kitPage({ key: 'sample', title: 'Reading room', route: '/sample/', description: 'Turn the first three pages of The Salt Ledger by Mara Linden.' }, (b) => [
        b.place('book.excerpt', {
          eyebrow: 'Reading room',
          heading: 'The Salt Ledger',
          headingLevel: 'h1',
          lead: 'The opening of Mara Linden’s novel, published in hardback by {siteName}.',
          showBookmark: true,
          actionLabel: 'Book details',
          actionLink: entryLink(BOOKS.ledger)
        }, { variant: { tone: 'cover-2' } }),
        b.place('blog.posts', {
          collection: '@collection:books',
          eyebrow: '',
          heading: 'More by Mara Linden',
          count: 2,
          leaveOut: entryLink(BOOKS.ledger),
          columns: '2',
          showExcerpt: true,
          showDate: false,
          showAuthor: false,
          showWholeImages: true,
          hideWhenEmpty: true,
          actionLabel: 'The catalogue',
          actionLink: collectionLink('books')
        }, { variant: { layout: 'grid', thumbnail: 'portrait' } })
      ]),
      kitPage({ key: 'trade', title: 'For the trade', route: '/trade/', description: 'Editions and order enquiries for booksellers and librarians.' }, (b) => [
        b.place('intro.page', {
          eyebrow: 'Trade desk',
          heading: 'For bookshops and libraries',
          lead: 'Tell us which books you need, how many and where they are going. We will check stock and send terms and a delivery estimate before you order.'
        }, { variant: { layout: 'beside', tone: 'cover-3' } }),
        b.place('data.table', {
          eyebrow: '',
          heading: 'Mara Linden',
          lead: '',
          caption: 'Editions from {siteName}',
          rowHeaders: true,
          table: {
            columns: [
              { id: 'col_title', label: 'Title' },
              { id: 'col_edition', label: 'Edition' }
            ],
            rows: counter.map(({ title, edition }, i) => ({
              id: 'row_' + (i + 1),
              cells: { col_title: [{ text: title }], col_edition: [{ text: edition }] }
            }))
          },
          source: 'Browse all books',
          sourceLink: collectionLink('books')
        }, { variant: { width: 'reading' } }),
        b.place('contact.form', {
          eyebrow: 'Stock and terms',
          heading: 'Ask about an order',
          lead: 'Send your list here or write to our trade desk at trade@quayrow.example. For a single copy, ask your local bookshop.',
          fields: [
            { id: 'shop', name: 'organisation', label: 'Bookshop or library', type: 'text', required: true },
            { id: 'town', name: 'destination', label: 'Town and country', type: 'text', required: true },
            { id: 'email', name: 'email', label: 'Reply address', type: 'email', required: true },
            { id: 'books', name: 'message', label: 'Titles, quantities and any deadline', type: 'textarea', required: true }
          ],
          submitLabel: 'Send enquiry',
          privacyNotice: ['We use your details to answer this enquiry. Please keep payment details out of your message.'],
          endpoint: '',
          accessKey: ''
        }, { variant: { layout: 'table', tone: 'muted' } })
      ]),
      kitPage({ key: 'about', title: 'Our story', route: '/about/', description: 'How {siteName} began and the kinds of books we publish.' }, (b) => [
        b.place('content.media', {
          eyebrow: 'The press',
          heading: 'A room above the quay',
          headingLevel: 'h1',
          body: [
            'We started with a borrowed table and a room where the windows rattled every time a lorry crossed the quay. Someone brought a manuscript about a woman who held a door for a stranger. We kept that page pinned above the table until the book came back from the printer.',
            'The book was Small Weather. We still read the first page of each new manuscript aloud at that table.'
          ],
          points: [],
          caption: '',
          credit: '',
          image: sampleImage('harbour', 'Two boats on the sand inside the harbour wall'),
          actionLabel: 'Open Small Weather',
          actionLink: entryLink(BOOKS.weather)
        }, { variant: { layout: 'poster-end' } }),
        b.place('content.media', {
          eyebrow: 'On our list',
          heading: 'Mara Linden',
          image: sampleImage('portrait-mara', 'Mara Linden'),
          caption: '',
          credit: '',
          imageShape: 'portrait',
          body: [
            'Mara’s essays became our first book. Her next manuscript was a set of stories arranged like the floors of an apartment building. Her latest, The Salt Ledger, takes us back to the harbour where she grew up.'
          ],
          points: [],
          actionLabel: 'Read a sample',
          actionLink: pageLink('sample'),
          linkLabel: 'Browse the catalogue',
          link: collectionLink('books')
        }, { variant: { tone: 'muted' } }),
        b.place('cta.banner', {
          eyebrow: 'Novels, stories and essays',
          heading: 'Send us your first ten pages',
          lead: 'Start with the work itself. Here is how to put a sample in front of our editors.',
          primaryLabel: 'Submission guidelines',
          primaryLink: pageLink('submissions')
        }, { variant: { layout: 'row', tone: 'cover-2' } })
      ]),
      kitPage({ key: 'submissions', title: 'Submissions', route: '/submissions/', description: 'How to send a manuscript to {siteName}.' }, (b) => [
        b.place('intro.page', {
          eyebrow: 'Submissions',
          heading: 'Ten pages to begin',
          lead: 'We read completed novels, short story collections and books of essays. We are drawn to a strong sense of place, even if that place is a single room.'
        }, { variant: { tone: 'cover-2' } }),
        b.place('content.steps', {
          eyebrow: 'In one email',
          heading: 'What to send',
          lead: 'Address your message to the editors. Put the title and the kind of book in the subject line.',
          steps: [
            { id: 'book', icon: 'book', title: 'The book', description: 'Give us a paragraph about the book and its length. For stories or essays, tell us how the pieces sit together.' },
            { id: 'pages', icon: 'file-text', title: 'The pages', description: 'Paste the first ten pages into the message. For a collection, start with one complete piece if it is shorter.' },
            { id: 'writer', icon: 'pencil', title: 'The writer', description: 'A name and an address for a reply are enough. Mention any part of the book that has already appeared in print.' }
          ],
          actionLabel: 'Send to editors@quayrow.example',
          actionLink: { type: 'email', target: 'editors@quayrow.example' }
        }, { variant: { marker: 'folio', layout: 'split' } }),
        b.place('faq.list', {
          eyebrow: '',
          heading: 'Before you write',
          lead: '',
          items: [
            { id: 'more', question: 'Should I attach the full manuscript?', answer: ['Keep the full book to hand. If we want to read on, we will write and ask you for it.'] },
            { id: 'first', question: 'Can I send a first book?', answer: ['Yes. You can leave out a list of previous publications. We start by reading the pages.'] },
            { id: 'parallel', question: 'Can I send the same sample elsewhere?', answer: ['Yes. Please tell us if the book finds a home while we are reading it.'] }
          ]
        }, { variant: { tone: 'muted' } })
      ]),
      kitPage({ key: 'contact', title: 'Rights and publicity', route: '/contact/', description: 'Ask about translation rights, permissions, interviews and copies for review.' }, (b) => [
        b.place('contact.details', {
          eyebrow: 'Write to us',
          heading: 'Rights and publicity',
          headingLevel: 'h1',
          lead: 'Include the name of the book and any deadline in your first note.',
          showIcons: false,
          items: [
            { id: 'rights', icon: 'book', label: 'Rights and translation', value: 'rights@quayrow.example', detail: 'Name the language, territory and format you have in mind.', link: { type: 'email', target: 'rights@quayrow.example' } },
            { id: 'quotes', icon: 'quote', label: 'Permission to quote', value: 'permissions@quayrow.example', detail: 'Include the page numbers, the passage and where it would appear.', link: { type: 'email', target: 'permissions@quayrow.example' } },
            { id: 'media', icon: 'mail', label: 'Review copies and interviews', value: 'press@quayrow.example', detail: 'Tell us about your publication, programme or event.', link: { type: 'email', target: 'press@quayrow.example' } }
          ]
        }, { variant: { layout: 'desks' } }),
        b.place('cta.banner', {
          eyebrow: 'Other enquiries',
          heading: 'Ordering a book or sending us one?',
          lead: 'The trade desk handles orders. Manuscripts go straight to the editors.',
          primaryLabel: 'Bookshop orders',
          primaryLink: pageLink('trade'),
          secondaryLabel: 'Submissions',
          secondaryLink: pageLink('submissions')
        }, { variant: { tone: 'cover' } })
      ]),
      kitPage({ key: 'search', title: 'Search', route: '/search/', description: 'Find a title, an author or a department at {siteName}.' }, (b) => [
        b.place('site.search', {
          eyebrow: '{siteName}',
          heading: 'Find a book or a desk',
          headingLevel: 'h1',
          lead: '',
          label: 'Title, author or subject',
          placeholder: 'Small Weather',
          suggestions: [{ id: 'essays', term: 'essays' }, { id: 'novel', term: 'novel' }, { id: 'orders', term: 'orders' }],
          showNumbers: true
        }, { variant: { tone: 'muted' } }),
        b.place('book.shelf', {
          eyebrow: '',
          heading: 'Browse the list',
          items: counter,
          showSummaries: false
        }, { variant: { layout: 'shelf', ink: 'second' } })
      ])
    ],
    collections: [booksFor('press')]
  },
  {
    header: (b) => masthead(b, {
      tagline: 'Independent fiction and essays.',
      showSearch: true,
      searchStyle: 'icon',
      links: [
        navLink('books', 'Books', collectionLink('books')),
        navLink('room', 'Reading room', pageLink('sample')),
        navLink('about', 'The press', pageLink('about')),
        ...underAbove(desks)
      ],
      ctaLabel: 'For the trade',
      ctaLink: pageLink('trade'),
      ctaStyle: 'secondary'
    }),
    footer: (b) => colophon(b, {
      tagline: 'Fiction, stories and essays from a room above the quay.',
      linksHeading: 'Books',
      links: [
        { ...navLink('books', 'Catalogue', collectionLink('books')), column: '1' },
        { ...navLink('room', 'Reading room', pageLink('sample')), column: '1' },
        { ...navLink('search', 'Search', pageLink('search')), column: '1' },
        { ...navLink('press', 'Our story', pageLink('about')), column: '2' },
        ...desks.map((link) => ({ ...link, column: '2' }))
      ],
      links2Heading: 'The press',
      contactHeading: 'Trade enquiries',
      contact: [
        navLink('orders', 'Bookshops and libraries', pageLink('trade')),
        navLink('trade', 'trade@quayrow.example', { type: 'email', target: 'trade@quayrow.example' })
      ],
      legal: []
    })
  }
);
