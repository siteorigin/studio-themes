/**
 * Useful on Fridays: an independent weekly newsletter. Home states the promise and cadence, shows a real sample
 * edition and the recent ones before it asks for an address, and ends by asking the writer's own question of the
 * signup: how do I stop it? The archive needs no address. The route plan is:
 *   /                    Home (page)
 *   /editions/           Archive (collection index), with /editions/category/<topic>/
 *   /editions/<slug>/    Edition detail (entry)
 *   /start-here/         A reading list for newcomers
 *   /about/  /write/     About Iris and a letter to her
 *   /search/             Find an edition
 *   /subscribe/          Subscribe (page)
 */
import type { SiteKit } from '@catalogue/content';
import { collectionLink, kitPage, pageLink, sampleImage, siteKit } from '@catalogue/content-dsl';
import { FRIDAYS, NEWSLETTER_COLLECTIONS } from './newsletter-data';
import { entryLink } from './entry';
import { colophon, masthead, navLink, termLink, underAbove } from './helpers';
import { signupSection } from '../sections';

const EDITIONS = '@collection:editions';

/** The signup, not connected to any form service until its owner connects one: it says so rather than claiming success. */
// Each signup also says where to write, so a reader has a way in before the owner connects a form service.
const signup = {
  endpoint: '',
  accessKey: '',
  privacyNotice: ['Your address is used only to send this newsletter, and every email has a link to unsubscribe. To join by email instead, write to [iris@usefulonfridays.example](mailto:iris@usefulonfridays.example).']
};

const EMAIL = 'iris@usefulonfridays.example';

// The archive's two topics: under Archive in the masthead and in the colophon.
const editionTopics = [
  navLink('topic-tools', 'Everyday tools', termLink('editions', 'categories', 'everyday-tools')),
  navLink('topic-money', 'Household money', termLink('editions', 'categories', 'small-money'))
];

export const NEWSLETTER_CREATOR_KIT: SiteKit = siteKit(
  {
    id: 'newsletter-creator',
    name: 'Useful on Fridays',
    description: 'An illustrated letter on cobalt and cream paper. Open the latest edition, choose from a reading list or search the archive. Includes a page to write back, a weekly signup and an introduction to the writer.',
    siteTypes: ['publication', 'personal'],
    tags: ['newsletter', 'email newsletter', 'writer', 'weekly', 'archive', 'creator', 'subscribe'],
    // The newsletter's own look: cream letter paper, one cobalt ink and Sora.
    variation: 'modern',
    sampleSiteName: 'Useful on Fridays',
    siteDescription: 'A free weekly letter from Iris Vane about everyday tools and household money.',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/' }, (b) => [
        // The promise printed in cobalt across the letter paper, the post lying open on it, and a page of the letter beside it.
        b.place('edition.preview', {
          promiseKicker: 'A free weekly email',
          promise: 'Useful things, sent on Fridays',
          promiseLead: 'One small experiment a week, from the kitchen drawer to the household bills.',
          promiseLabel: 'Get the Friday email',
          promiseLink: { type: 'anchor', target: 'signup' },
          promiseNote: '',
          promiseImage: sampleImage('airmail', 'A large open airmail envelope with red scissors, a tape measure, two keys and a folded letter spilling out of it'),
          eyebrow: 'A Friday to read',
          issue: 'No. 6',
          date: 'December 4, 2026',
          heading: 'Which key opens the blue door?',
          lead: 'A drawer full of keys, a roll of paper tape and a wet Saturday afternoon.',
          body: [],
          actionLabel: 'Read the letter',
          actionLink: entryLink(FRIDAYS.keys)
        }, { anchor: 'sample', variant: { layout: 'opening', ink: 'third' }, overrides: { container: { base: { 'var:pictureShare': 9 } }, promiseImage: { base: { aspectRatio: '4 / 3' } } } }),
        // The latest editions except for the one chosen above, each with its illustration.
        b.place('blog.posts', { collection: EDITIONS, leaveOut: entryLink(FRIDAYS.keys), heading: 'More Fridays', eyebrow: '', columns: '3', count: 3, hideWhenEmpty: true, showExcerpt: true, showAuthor: false, showCategories: false, actionLabel: 'Every edition', actionLink: collectionLink('editions') }, { variant: { layout: 'grid', tone: 'muted', thumbnail: 'square' }, overrides: { cardImage: { base: { aspectRatio: '4 / 3' } } } }),
        // Iris's own advice, from the edition on renewals (newsletter-data.ts), and then the same question asked of her.
        b.place('hero.split', {
          eyebrow: '',
          heading: 'How do I stop it?',
          headingLevel: 'h2',
          lead: 'If the answer is a phone call during office hours, I count the time as part of the price.',
          image: sampleImage('telephone', 'A red telephone with its receiver off the hook, waiting, and its cord looped across the page'),
          caption: '',
          primaryLabel: '',
          secondaryLabel: 'Read the edition',
          secondaryLink: entryLink(FRIDAYS.renewals)
        }, { variant: { layout: 'scene', tone: 'cover-3' }, overrides: { content: { base: { 'var:skyShare': 36 } }, figure: { base: { 'var:pictureFocus': 100 } } } }),
        signupSection(b, { eyebrow: '', heading: 'And this one?', lead: 'One email every Friday. Use the link at the bottom to leave, or reply and Iris will take you off the list.', ...signup }, 'cover', 'signup', 'poster')
      ]),
      kitPage({ key: 'start-here', title: 'Start here', route: '/start-here/', description: 'Three letters chosen by Iris for your first Friday.' }, (b) => [
        b.place('issue.contents', {
          eyebrow: 'Start here',
          date: '',
          heading: 'Three Fridays to try',
          headingLevel: 'h1',
          lead: 'One for the drawer, one for the diary and one for a future version of you. Read them in any order.',
          image: sampleImage('letters', 'Three letters tied up with red string, a folding ruler and a torch'),
          showCredits: false,
          items: [
            { id: 'tools', department: 'No. 4 · Everyday tools', title: 'A short list of tools I would buy again', summary: 'The six things I packed last on moving day. One of them went to a new home.', link: entryLink(FRIDAYS.tools) },
            { id: 'renewals', department: 'No. 3 · Household money', title: 'The two questions on my calendar', summary: 'A receipt reminded me about the swimming pool just as the office closed.', link: entryLink(FRIDAYS.renewals) },
            { id: 'labels', department: 'No. 2 · Everyday tools', title: 'Labelling things for a future you who has forgotten', summary: 'There was a tub in the freezer marked “For Tuesday”. Which Tuesday?', link: entryLink(FRIDAYS.labels) }
          ]
        }, { variant: { layout: 'spread', marker: 'numbers', ink: 'first' } }),
        b.place('nav.topics', { label: 'Keep reading', links: editionTopics, allLabel: 'Full archive', allLink: collectionLink('editions') }),
        b.place('cta.banner', {
          eyebrow: 'Over to you',
          heading: 'What belongs in the next letter?',
          lead: 'Tell me about the thing you keep lending, fixing or buying twice.',
          primaryLabel: 'Write to Iris',
          primaryLink: pageLink('write'),
          secondaryLabel: 'Get the Friday email',
          secondaryLink: pageLink('subscribe')
        }, { variant: { layout: 'row', tone: 'cover' } })
      ]),
      kitPage({ key: 'about', title: 'About', route: '/about/', description: 'What {siteName} is, and who writes it.' }, (b) => [
        // Her standard, as six objects: the list is the one in "A short list of tools I would buy again" (newsletter-data.ts).
        b.place('content.media', {
          eyebrow: '',
          heading: 'Five of these are still in the drawer',
          headingLevel: 'h1',
          body: [
            'The multi-tool went. It is fine at everything, which turns out to be the problem.',
            'That is how this newsletter works. I live with a thing first, then tell you whether I would buy it again.'
          ],
          points: [],
          image: sampleImage('six-tools', 'A folding ruler, a pencil sharpener, scissors, a torch and a tape measure laid side by side, and a multi-tool apart from them'),
          caption: '',
          credit: '',
          linkLabel: 'Read the letter about the drawer',
          link: entryLink(FRIDAYS.tools)
        }, { variant: { layout: 'spread' } }),
        // Then a letter: what the newsletter is, in the writer's own voice, on the paper it arrives on.
        b.place('content.text', {
          eyebrow: '',
          heading: 'Hello, I’m Iris',
          body: [
            'On Fridays I write about a tool that earned its drawer, a form worth reading twice or a bill I argued with.',
            'I write it from a spare room, between other work. Nothing goes in until I have lived with it for a while, and I say so when I change my mind.',
            'Every edition stays in the archive, so you can read before you subscribe and after you leave.',
            { type: 'h3', spans: [{ text: 'If it stops being useful' }] },
            'There is a link to unsubscribe at the foot of every edition, and nothing more is sent once you use it. You can also reply and say so, and I will take you off by hand.',
            'Iris Vane'
          ]
        }, { variant: { layout: 'letter' } }),
        b.place('contact.details', {
          eyebrow: '',
          heading: 'What should I try next?',
          lead: 'There is a place going in the drawer. Questions and corrections are welcome too.',
          image: sampleImage('empty-place', 'A drawer with scissors, a tape measure and a torch in their places, and one empty place in the shape of a multi-tool'),
          actionLabel: 'Suggest a Friday',
          actionLink: pageLink('write'),
          items: [{ id: 'c1', icon: 'mail', label: 'Iris reads these herself', value: EMAIL, detail: '', link: { type: 'email', target: EMAIL } }]
        }, { anchor: 'write', variant: { layout: 'across' } })
      ]),
      kitPage({ key: 'write', title: 'Write to Iris', route: '/write/', description: 'Suggest a subject, ask a question or correct a detail in a letter.' }, (b) => [
        b.place('contact.form', {
          eyebrow: 'A note to Iris',
          heading: 'What should I try next?',
          headingLevel: 'h1',
          lead: 'Something from your own drawer, a question or a correction. A line or two is plenty.',
          picture: sampleImage('long-pencil', 'A long red pencil sharpened by hand'),
          fields: [
            { id: 'idea', name: 'subject', label: 'My suggestion', type: 'text', required: true, placeholder: 'Try writing about…' },
            { id: 'message', name: 'message', label: 'The story behind it', type: 'textarea', required: false },
            { id: 'email', name: 'email', label: 'Email for a reply', type: 'email', required: true }
          ],
          submitLabel: 'Send to Iris',
          privacyNotice: ['I use your address to reply. I’ll ask before quoting you. You can sign up for the newsletter separately.'],
          endpoint: '',
          accessKey: ''
        }, { variant: { layout: 'question', tone: 'muted' } }),
        b.place('contact.details', {
          eyebrow: '',
          heading: 'Or send an email',
          lead: 'For a correction, include the issue number or a link to the letter.',
          items: [{ id: 'inbox', icon: 'mail', label: 'Iris Vane', value: EMAIL, link: { type: 'email', target: EMAIL } }]
        })
      ]),
      kitPage({ key: 'search', title: 'Search', route: '/search/', description: 'Search the Friday letters by title or subject.' }, (b) => [
        b.place('site.search', {
          eyebrow: 'Search the archive',
          heading: 'The one about',
          headingLevel: 'h1',
          lead: '',
          label: 'What was the letter about?',
          placeholder: 'the blue door',
          buttonLabel: 'Find it',
          suggestions: [{ id: 'keys', term: 'keys' }, { id: 'drawer', term: 'drawer' }, { id: 'calendar', term: 'calendar' }],
          showNumbers: true
        }, { variant: { layout: 'sentence', ink: 'first' } }),
        b.place('nav.topics', { label: 'Read by topic', links: editionTopics, allLabel: 'Full archive', allLink: collectionLink('editions') }),
        b.place('blog.posts', {
          collection: EDITIONS,
          heading: 'The last three letters',
          eyebrow: '',
          count: 3,
          showExcerpt: false,
          showAuthor: false,
          showCategories: false,
          hideWhenEmpty: true
        }, { variant: { layout: 'ledger' } })
      ]),
      kitPage({ key: 'subscribe', title: 'Subscribe', route: '/subscribe/', description: 'Subscribe to {siteName}.' }, (b) => [
        signupSection(b, { eyebrow: '', heading: 'See you on Friday?', headingLevel: 'h1', lead: 'One free email a week about everyday tools and household money.', ...signup }, 'cover', undefined, 'poster'),
        b.place('faq.list', {
          eyebrow: '',
          heading: 'Before you subscribe',
          lead: '',
          // The letters kept, standing across the seam between the promise and the answers.
          overlapImage: true,
          image: sampleImage('letters', 'A bundle of letters tied with red string, with a folding ruler and a torch'),
          items: [
            { id: 'q1', question: 'How often does it arrive?', answer: ['Once a week.', 'On Friday morning.'] },
            { id: 'q2', question: 'What does it cost?', answer: ['Nothing.', 'It is free, and there is no paid edition.'] },
            { id: 'q3', question: 'What can I read before I subscribe?', answer: ['All of it.', 'Every edition is in the archive. [Try three letters chosen by Iris](/start-here/).'] },
            { id: 'q4', question: 'How do I leave?', answer: ['One link.', 'It is at the foot of every edition. You can also reply and ask.'] }
          ]
        }, { variant: { layout: 'answers' } })
      ])
    ],
    collections: NEWSLETTER_COLLECTIONS
  },
  {
    header: (b) => masthead(b, {
      tagline: 'Everyday tools and household money, by Iris Vane.',
      showSearch: true,
      searchStyle: 'icon',
      links: [
        navLink('start', 'Start here', pageLink('start-here')),
        navLink('n1', 'Archive', collectionLink('editions')),
        ...underAbove(editionTopics),
        navLink('n2', 'About', pageLink('about')),
        navLink('write', 'Write', pageLink('write'))
      ],
      ctaLabel: 'Subscribe',
      ctaLink: pageLink('subscribe'),
      ctaStyle: 'secondary',
      // The letterhead: the page's own paper, on every page.
      surface: 'background'
    }),
    footer: (b) => colophon(b, { tagline: 'Everyday tools and household money, by Iris Vane.', linksHeading: 'Editions', links2Heading: 'The newsletter', links: [
      { id: 'f1', label: 'Every edition', link: collectionLink('editions'), column: '1' },
      ...editionTopics.map((t) => ({ ...t, id: `f-${t.id}`, column: '1' })),
      { id: 'search', label: 'Search', link: pageLink('search'), column: '1' },
      { id: 'start', label: 'Start here', link: pageLink('start-here'), column: '2' },
      { id: 'f2', label: 'About', link: pageLink('about'), column: '2' },
      { id: 'f3', label: 'Subscribe', link: pageLink('subscribe'), column: '2' }
    ], contactHeading: 'Write', contact: [{ id: 'c1', label: 'Write to Iris', link: pageLink('write') }], legal: [] })
  }
);
