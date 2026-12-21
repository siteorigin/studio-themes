/**
 * Mara Linden, a fictional author. Home leads with the featured book, a way into the sample and the other books, then a
 * piece from the journal as a picture, the next reading's date across the page, and the newsletter. A book with no buy
 * link shows no Buy button. The route plan is:
 *   /                    Home (page)
 *   /books/              Books (collection index);  /books/<slug>/  Book detail (entry)
 *   /events/             Events (collection index); /events/<slug>/ Event detail (entry)
 *   /journal/            Journal (collection index); /journal/<slug>/ Article detail (entry)
 *   /sample/             Sample chapter and discussion guide
 *   /about/  /for-hosts/  /contact/  /search/   About, event information, correspondence and search
 */
import type { SiteKit } from '@catalogue/content';
import { collectionLink, kitPage, pageLink, sampleImage, siteKit } from '@catalogue/content-dsl';
import { AUTHOR_COLLECTIONS, READING } from './author-data';
import { BOOKS } from './books';
import { entryLink } from './entry';
import { colophon, masthead, navLink, termLink, underAbove } from './helpers';
import { signupSection } from '../sections';

// Each signup also says where to write, so a reader has a way in before the owner connects a form service.
const signup = {
  endpoint: '',
  accessKey: '',
  privacyNotice: ['Your address is kept for these letters alone, and each has a link to unsubscribe. To join by email instead, write to [hello@maralinden.example](mailto:hello@maralinden.example).']
};

// The journal's topics: under Journal in the masthead and in the colophon.
const journalTopics = [
  navLink('topic-writing', 'Writing', termLink('journal', 'categories', 'writing')),
  navLink('topic-reading', 'Reading', termLink('journal', 'categories', 'reading')),
  navLink('topic-places', 'Places', termLink('journal', 'categories', 'places'))
];

export const AUTHOR_KIT: SiteKit = siteKit(
  {
    id: 'author',
    name: 'Mara Linden',
    description: 'A novelist’s site that opens on a painted book cover. Turn the first three pages, take questions to a reading group or find the next appearance. Includes a book catalogue, a journal, notes for event hosts, a mailing list and letters to the author.',
    siteTypes: ['personal', 'publication'],
    tags: ['author', 'writer', 'novelist', 'books', 'book launch', 'readings', 'events', 'literary'],
    // The author's own look: salmon paper, burgundy ink and open columns.
    variation: 'paper',
    sampleSiteName: 'Mara Linden',
    siteDescription: 'Novels and essays by {siteName}, with a reading sample, appearances and a journal of short pieces.',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/' }, (b) => [
        b.place('book.feature', {
          eyebrow: 'A new novel by Mara Linden',
          heading: 'The Salt Ledger',
          headingLevel: 'h1',
          subtitle: 'A quiet novel about a family that keeps the tide tables for a forgotten harbour, and the winter one of them stops.',
          // The painting on the jacket, opened out to the whole screen; its title is set in the sky as it is on the book.
          cover: sampleImage('salt-ledger-wide', 'The painting on the cover of The Salt Ledger: a tidal river winding through a salt marsh, and a small red boat'),
          // The same facts, in the same words, as the book's own page (author-data.ts).
          facts: [
            { id: 'f1', label: 'Format', value: 'Hardback' },
            { id: 'f2', label: 'Length', value: '288 pages' },
            { id: 'f3', label: 'Imprint', value: 'Quay Row Press' },
            { id: 'f4', label: 'Published', value: 'March 12, 2026' }
          ],
          body: [],
          retailers: [],
          actionLabel: 'Read the first pages',
          actionLink: pageLink('sample')
        }, { variant: { layout: 'landscape' }, overrides: { jacket: { base: { 'var:coverFocus': 70 } } } }),
        // The other books, whatever order the collection is in: the list leaves out the book featured above by its link, so
        // featuring another book means choosing it here too.
        b.place('blog.posts', { collection: '@collection:books', heading: 'Also by Mara Linden', eyebrow: '', columns: '2', count: 3, leaveOut: entryLink(BOOKS.ledger), limit: 2, hideWhenEmpty: true, showWholeImages: true, showExcerpt: true, showDate: true, showAuthor: false, actionLabel: 'Browse all books', actionLink: collectionLink('books') }, { variant: { layout: 'grid', thumbnail: 'portrait' } }),
        // A whole piece from the journal (author-data.ts), drawn: one coast made of the three places it names.
        b.place('hero.split', {
          eyebrow: '',
          heading: 'The harbour is invented',
          headingLevel: 'h2',
          lead: 'It borrows from three places I have loved: a breakwater, a slipway and a bench with a view of the bar. None of them is the harbour. All of them are in it.',
          image: sampleImage('three-places', 'A coast made of three places: the end of a breakwater, a slipway with a red boat and a bench above the water'),
          caption: '',
          primaryLabel: '',
          secondaryLabel: 'Read the journal',
          secondaryLink: collectionLink('journal')
        }, { variant: { layout: 'scene', tone: 'cover-3' }, overrides: { content: { base: { 'var:skyShare': 31 } }, figure: { base: { 'var:pictureFocus': 100 } } } }),
        // The next date alone, as the Events collection has it; the action leads to the rest.
        b.place('content.schedule', {
          eyebrow: '',
          heading: 'Come and hear the first chapters',
          lead: '',
          items: [
            { id: 'e1', day: '', date: '2027-02-18', time: '', title: 'An evening of readings', details: 'A reading from The Salt Ledger, then questions from the room.', place: 'The Reading Room', status: 'none', linkLabel: 'Reading details', link: entryLink(READING) }
          ],
          actionLabel: 'All appearances',
          actionLink: collectionLink('events')
        }, { variant: { layout: 'poster' }, overrides: { date: { base: { 'var:dateScale': 120 } } } }),
        signupSection(b, { eyebrow: '', heading: 'A few emails a year', lead: 'News of a new book or a reading, and nothing in between.', ...signup }, 'cover-2', undefined, 'poster')
      ]),
      kitPage({ key: 'sample', title: 'Read a sample', route: '/sample/', description: 'The first three pages of The Salt Ledger and a guide for reading groups.' }, (b) => [
        b.place('book.excerpt', {
          eyebrow: 'The first three pages',
          heading: 'The Salt Ledger',
          headingLevel: 'h1',
          lead: 'A novel by Mara Linden',
          showBookmark: true,
          actionLabel: 'About the book',
          actionLink: entryLink(BOOKS.ledger)
        }),
        b.place('content.steps', {
          eyebrow: 'For reading groups',
          heading: 'Three questions to take to the table',
          lead: 'All three come from the opening scene. You can start before anyone has finished the book.',
          steps: [
            { id: 'margin', icon: 'pencil', title: 'In the margin', description: 'Whose voice do you hear when Ines reads “check it twice”? What instruction would you recognise in someone else’s hand?' },
            { id: 'door', icon: 'door-open', title: 'At the door', description: 'Her brother stops on the threshold. What brings him the rest of the way into the kitchen?' },
            { id: 'hour', icon: 'clock', title: 'By the clock', description: 'Read his last question aloud, once impatiently and once in fear. Which reading changes your mind about Ines?' }
          ],
          actionLabel: 'Send Mara a question',
          actionLink: pageLink('contact')
        }, { variant: { marker: 'folio' } })
      ]),
      kitPage({ key: 'for-hosts', title: 'For hosts', route: '/for-hosts/', description: 'A short biography, an introduction for a reading and how to invite Mara Linden.' }, (b) => [
        b.place('content.media', {
          eyebrow: 'For bookshops, libraries and festivals',
          heading: 'Hosting a reading',
          headingLevel: 'h1',
          body: ['Mara reads the kitchen scene from The Salt Ledger, brings along the tide table that started the book and takes questions. For a smaller group, she can bring drafts of the same page to pass around.'],
          points: [],
          image: sampleImage('reading-room', 'A room prepared for a reading'),
          caption: '',
          credit: '',
          actionLabel: 'Invite Mara',
          actionLink: pageLink('contact'),
          linkLabel: 'Read the opening',
          link: pageLink('sample')
        }, { variant: { layout: 'media-end', tone: 'muted' } }),
        b.place('content.text', {
          eyebrow: 'For your programme',
          heading: 'A short introduction',
          body: [
            'Mara Linden writes novels, stories and essays about people who keep small places going. She grew up above a chandlery and worked in a records office. Her books include Small Weather, A Lamp in the Next Room and her latest novel, The Salt Ledger.'
          ],
          noteLabel: 'For the chair',
          note: ['To get the conversation going, ask Mara what was on the other side of the first draft.']
        }, { variant: { layout: 'essay' } }),
        b.place('cta.banner', {
          eyebrow: 'An invitation',
          heading: 'Start with a town and a date',
          lead: 'Tell Mara about the room, the audience and the kind of evening you have in mind. Include any access arrangements you would like to discuss.',
          primaryLabel: 'Write to Mara',
          primaryLink: pageLink('contact'),
          secondaryLabel: 'See all appearances',
          secondaryLink: collectionLink('events')
        }, { variant: { layout: 'row', tone: 'cover-2' } })
      ]),
      kitPage({ key: 'about', title: 'About', route: '/about/', description: 'About {siteName}.' }, (b) => [
        // The page is the back of a records office form, the paper her first book was written on.
        b.place('content.media', {
          eyebrow: '',
          heading: 'Her first book was written on the backs of these',
          headingLevel: 'h1',
          printed: [
            { id: 'f1', text: 'Notice of a missing record' },
            { id: 'f2', text: 'Name of vessel' },
            { id: 'f8', text: 'Reason for delay' },
            { id: 'f9', text: 'Received by' },
            { id: 'f3', text: 'Port' },
            { id: 'f4', text: 'Date last seen' },
            { id: 'f5', text: 'Shelf' },
            { id: 'f6', text: 'Number of pages' },
            { id: 'f10', text: 'Do not write on the reverse' }
          ],
          image: sampleImage('portrait-mara', 'Portrait of Mara Linden'),
          caption: '',
          credit: '',
          body: ['Mara Linden worked for nine years in a records office. When a form went out of date she took the old ones home.', 'She writes novels and essays about places most maps leave out and the people who keep them going: tide tables, stairwells, waiting rooms. She grew up above a chandlery and lives near the sea.'],
          points: []
        }, { variant: { layout: 'verso', tone: 'muted' } }),
        // Three books, whole: the same catalogue the Books page lists.
        b.place('blog.posts', { collection: '@collection:books', heading: 'The books', eyebrow: '', columns: '3', count: 3, hideWhenEmpty: true, showWholeImages: true, showExcerpt: false, showDate: true, showAuthor: false, actionLabel: 'Browse the books', actionLink: collectionLink('books') }, { variant: { layout: 'grid', thumbnail: 'portrait' } }),
        b.place('cta.banner', { eyebrow: '', heading: 'Ask Mara to read', lead: 'A programme note and an invitation for bookshops, libraries and festivals.', primaryLabel: 'Notes for hosts', primaryLink: pageLink('for-hosts'), secondaryLabel: 'See where she is reading', secondaryLink: collectionLink('events') }, { variant: { tone: 'cover' } })
      ]),
      kitPage({ key: 'contact', title: 'Contact', route: '/contact/', description: 'Write to {siteName}.' }, (b) => [
        // An invitation from the author herself: Mara at her table, a pen in her hand, and the two addresses under it.
        b.place('contact.details', {
          eyebrow: '',
          heading: 'Letters to Mara',
          headingLevel: 'h1',
          lead: 'Write about a book, ask for a signed copy or suggest a date for a reading.',
          image: sampleImage('mara-writing', 'Mara Linden at her table, writing a letter'),
          items: [
            { id: 'c1', icon: 'mail', label: 'Letters', value: 'hello@maralinden.example', detail: '', link: { type: 'email', target: 'hello@maralinden.example' } },
            { id: 'c2', icon: 'mail', label: 'Readings and talks', value: 'events@maralinden.example', detail: 'Include a town, a venue and a date, even if it is a guess.', link: { type: 'email', target: 'events@maralinden.example' } }
          ]
        }, { variant: { layout: 'statement' } }),
        // Not connected to any form service until its owner connects one; the addresses above work meanwhile.
        // The form is the letter itself: a greeting, a page to fill and a signature.
        b.place('contact.form', {
          eyebrow: '',
          heading: 'Dear Mara,',
          lead: 'Begin your letter here. For a reading, say where it is and when.',
          fields: [
            { id: 'letter', label: 'Your letter', name: 'message', type: 'textarea', required: true, placeholder: '' },
            { id: 'name', label: 'Signed', name: 'name', type: 'text', required: true, placeholder: '' },
            { id: 'email', label: 'Your email, for her reply', name: 'email', type: 'email', required: true, placeholder: '' }
          ],
          submitLabel: 'Send the letter',
          privacyNotice: ['Mara uses your name and email to answer this letter. Joining her mailing list is a separate choice.'],
          endpoint: '',
          accessKey: ''
        }, { variant: { tone: 'inverse', layout: 'letter' } })
      ]),
      kitPage({ key: 'search', title: 'Search', route: '/search/', description: 'Look up a book, an appearance or a journal entry by {siteName}.' }, (b) => [
        b.place('site.search', {
          eyebrow: 'Books, readings and the journal',
          heading: 'Search the shelves',
          headingLevel: 'h1',
          lead: 'Try a title, a place or a few words you remember.',
          label: 'Search words',
          placeholder: 'The Salt Ledger',
          suggestions: [{ id: 'harbour', term: 'harbour' }, { id: 'train', term: 'train' }, { id: 'reading', term: 'reading' }],
          showNumbers: true
        }, { variant: { tone: 'muted' } }),
        b.place('blog.posts', {
          collection: '@collection:journal',
          eyebrow: '',
          heading: 'From the journal',
          count: 3,
          hideWhenEmpty: true,
          showAuthor: false,
          showExcerpt: false,
          actionLabel: 'All journal entries',
          actionLink: collectionLink('journal')
        }, { variant: { layout: 'ledger' } })
      ])
    ],
    collections: AUTHOR_COLLECTIONS
  },
  {
    header: (b) => masthead(b, {
      tagline: 'Novels, readings and a journal of short pieces.',
      showSearch: true,
      searchStyle: 'icon',
      links: [
        navLink('n2', 'About', pageLink('about')),
        navLink('n3', 'Events', collectionLink('events')),
        ...underAbove([navLink('hosts', 'For hosts', pageLink('for-hosts'))]),
        navLink('n4', 'Journal', collectionLink('journal')),
        ...underAbove(journalTopics),
        navLink('n5', 'Contact', pageLink('contact'))
      ],
      ctaLabel: 'The books',
      ctaLink: collectionLink('books'),
      ctaStyle: 'secondary'
    }),
    footer: (b) => colophon(b, { tagline: 'Novels, stories and essays by Mara Linden.', linksHeading: 'Books and writing', links2Heading: 'The journal', links: [
      { id: 'f1', label: 'Books', link: collectionLink('books'), column: '1' },
      { id: 'sample', label: 'Read a sample', link: pageLink('sample'), column: '1' },
      { id: 'f2', label: 'Events', link: collectionLink('events'), column: '1' },
      { id: 'hosts', label: 'For hosts', link: pageLink('for-hosts'), column: '1' },
      { id: 'f4', label: 'About', link: pageLink('about'), column: '1' },
      { id: 'f3', label: 'Every piece', link: collectionLink('journal'), column: '2' },
      { id: 'search', label: 'Search', link: pageLink('search'), column: '2' },
      ...journalTopics.map((t) => ({ ...t, id: `f-${t.id}`, column: '2' }))
    ], contactHeading: 'Write', contact: [{ id: 'c1', label: 'Get in touch', link: pageLink('contact') }], legal: [] })
  }
);
