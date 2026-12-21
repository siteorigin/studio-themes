/** The bench opens the site. The sewing frame introduces Services. A proof and the finished book share one picture on Book printing. */
import { tok } from '@catalogue/dsl';
import type { SiteKit } from '@catalogue/content';
import { kitPage, sampleRef, siteKit } from '@catalogue/content-dsl';
import { faqs, field, footer, header, intro, muted, pageLink, para, sampleImage, searchPage, direct } from './shared';
import { connectList, offerCollection, SERVICE_ROW } from './offers';

const EMAIL = 'hello@foldwell.example';
const PHONE = { label: '+1 555 0119', link: { type: 'tel', target: '+15550119' } };

const VISIT = { ...pageLink('contact'), anchor: 'visit' };
const NONE = { type: 'none', target: '' };
/** What a list of offers says with none published: where to ask instead. */
const EMPTY = 'Nothing is listed here just now. Tell us about the job on the Get a quote page and we’ll say whether we can make it.';

/**
 * The four trades, kept once in the Services collection: the directory on Home and on Services lists them, and each
 * has its own page with its price and the way to ask. The authored rows below are what a disconnected list shows.
 */
const TRADES = [
  {
    id: 'en_bookprinting', slug: 'book-printing', title: 'Book printing', note: 'A printed proof first', fact: '', quantity: '25 copies', image: 'foldwell-proofs',
    price: 'From $9 each', secondQuantity: '100 copies', secondPrice: 'From $6 each', thirdQuantity: '500 copies', thirdPrice: 'From $4 each',
    basis: 'For a plain 120-page A5 paperback on cream paper. Ask for a separate quote for color printing, cloth covers or specialty paper.',
    excerpt: 'We check your PDF and bind a proof so you can see how your paperback or hardback will open.',
    body: [
      'A sewn book opens wide. The lines stay flat beside the fold. In a glued book the page curves down into the spine, so the same line can be hard to read. Leave a wider inside margin for glue.',
      'We bind a proof from your PDF. Open it in the middle. Can you read the ends of the lines without pressing the pages flat? Then close it and check the trim against any pictures that run to the edge. Tell us what to change before you approve the run.',
      'Most paperbacks ship 10 business days after you approve the proof.'
    ],
    nextLabel: 'Get a quote'
  },
  {
    id: 'en_handbinding', slug: 'hand-binding', title: 'Hand binding', note: 'Cloth, leather, Coptic', fact: '1 copy', price: 'From $65', image: 'foldwell-sewing',
    excerpt: 'We bind theses, journals and small editions by hand. We also repair worn books.',
    body: ['Choose a cloth or leather cover, or leave the stitching visible along the spine with a Coptic binding.', 'A cloth-bound thesis takes a week.'],
    nextLabel: 'Ask about a binding'
  },
  {
    id: 'en_letterpress', slug: 'letterpress', title: 'Letterpress stationery', note: 'Cards and invitations', fact: 'A6', quantity: '100 A6 cards', price: 'From $140', image: 'foldwell-letterpress',
    excerpt: 'Business cards, wedding stationery and notecards printed on our platen press.',
    body: ['We print cards and invitations one sheet at a time in one or two colors on thick cotton card. The price includes the plate.'],
    nextLabel: 'Ask about stationery'
  },
  {
    id: 'en_largeformat', slug: 'large-format', title: 'Large format', note: 'Posters to A0', fact: '', quantity: 'A1 poster', price: 'From $18', image: 'foldwell-large-format',
    excerpt: 'We print posters, plans and exhibition artwork on paper or canvas.',
    body: ['We print posters up to A0 on matte paper, satin paper or canvas. Send your file by noon for pickup the next business day.'],
    nextLabel: 'Ask about a print'
  }
];

/** The rows a disconnected directory shows: each trade, its name leading to its page. */
const MAKES = TRADES.map((t, i) => ({
  id: `make-${i + 1}`, icon: 'book-open', title: t.title, note: t.note, fact: t.fact, image: { assetId: null, alt: '' },
  description: t.excerpt, linkLabel: '', link: { type: 'entry', target: t.id }
}));

const SERVICES = offerCollection({
  key: 'services',
  name: 'Services',
  singularName: 'Service',
  route: '/services/',
  kind: 'work',
  description: 'The trades of the workshop, each with its price and the way to ask for it.',
  entries: TRADES.map((t) => ({
    entryId: t.id,
    title: t.title,
    slug: t.slug,
    draft: false,
    excerpt: t.excerpt,
    featuredImage: sampleRef(t.image),
    values: {
      note: t.note, fact: t.fact, quantity: t.quantity ?? '', price: t.price, secondQuantity: t.secondQuantity ?? '', secondPrice: t.secondPrice ?? '',
      thirdQuantity: t.thirdQuantity ?? '', thirdPrice: t.thirdPrice ?? '', basis: t.basis ?? '',
      carry: true, next: pageLink('quote'), nextLabel: t.nextLabel
    },
    body: t.body
  }))
});

export const FOLDWELL_KIT: SiteKit = siteKit(
  {
    id: 'foldwell-press',
    name: 'Foldwell Press',
    description: 'A print and bindery workshop: book printing, hand binding, letterpress and large format, with sample prices, file preparation guides, workshop news and a quote form.',
    siteTypes: ['business', 'shop'],
    tags: ['printer', 'bookbinder', 'print shop', 'workshop', 'small business', 'services', 'quote'],
    sampleSiteName: 'Foldwell Press',
    siteDescription: 'Book printing, hand binding, stationery and posters in Riverside.',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: 'Bring us a sketch or a PDF and we’ll help you choose paper and a finish.' }, (b) => [
        b.place('hero.split', {
          eyebrow: 'Riverside workshop',
          heading: 'Print and',
          turn: 'binding.',
          lead: 'Bring a sketch or a PDF. We’ll help you choose paper for a poster or a binding for a book.',
          primaryLabel: 'Get a quote',
          primaryLink: pageLink('quote'),
          secondaryLabel: '',
          secondaryLink: NONE,
          image: sampleImage('foldwell-horizon'), titleSize: 'large'
        }),
        connectList(b, b.place('features.grid', { eyebrow: '', heading: 'Services', headingLevel: 'h2', lead: '', items: MAKES, linkStyle: 'text', visual: 'none' }), 'services', SERVICE_ROW, { empty: EMPTY }),
        // How a job goes, from the file to the parcel.
        b.place('content.steps', {
          eyebrow: '',
          heading: 'How to order',
          lead: '',
          markerStyle: 'number',
          steps: [
            { id: 's1', icon: 'message-circle', title: 'Describe the job', description: 'Tell us what you’re making, how many copies you need and when you need them.', timing: '', linkLabel: '', link: NONE },
            { id: 's2', icon: 'clipboard-check', title: 'Get a price', description: 'We’ll recommend a paper and finish, then give you a price.', timing: '', linkLabel: '', link: { type: 'none', target: '' } },
            { id: 's3', icon: 'upload', title: 'Check the proof', description: 'Send your PDF. Check the edges of the proof and the fold on each spread.', timing: '', linkLabel: 'Prepare your PDF', link: pageLink('guides') },
            { id: 's4', icon: 'package', title: 'Pickup or delivery', description: 'Pick up your order at the workshop or ask us to ship it.', timing: '', linkLabel: 'Address and hours', link: VISIT }
          ],
          actionLabel: '',
          actionLink: { type: 'none', target: '' }
        }, muted),
        // The statement band.
        b.place('cta.banner', {
          eyebrow: '',
          heading: 'See the paper',
          turn: 'before you choose.',
          lead: 'Ask for a sample pack with your quote or come by the workshop to compare papers.',
          primaryLabel: 'Get a quote',
          primaryLink: pageLink('quote'),
          secondaryLabel: '',
          secondaryLink: { type: 'none', target: '' }
        }, muted),
        // From the workshop: the newest guide large, the rest as a dated list.
        b.place('blog.posts', { eyebrow: '', heading: 'From the workshop', lead: '', collection: 'guides', count: 4, showExcerpt: true, showDate: true, showAuthor: false, showCategories: false }, { variant: { layout: 'featured' } })
      ]),
      kitPage({ key: 'services', title: 'Services', route: '/services/', description: 'Explore materials and finishes or ask for an individual quote.' }, (b) => [
        intro(b, { eyebrow: 'Services', detail: sampleImage('foldwell-sewing'), heading: 'Books, cards', turn: 'and posters.', lead: 'Tell us what you’re printing and how many copies you need. We’ll send you a price for paper, printing and binding.', actionLabel: 'Get a quote', actionLink: pageLink('quote') }),
        connectList(b, b.place('features.grid', { eyebrow: '', heading: '', lead: '', items: MAKES, visual: 'none' }), 'services', SERVICE_ROW, { empty: EMPTY }),
        b.place('faq.list', {
          eyebrow: '',
          heading: 'Before you send a file',
          lead: '',
          items: faqs(
            ['What file do you need?', 'A print-ready PDF is best. You’ll find a PDF checklist on Guides and news. If you’re unsure, ask us to check it.'],
            ['How long does a job take?', 'Tell us your deadline. We’ll confirm a pickup or shipping date with your quote.'],
            ['Can I see the paper first?', 'Yes. Ask for a sample pack with your quote or compare papers at the workshop.']
          )
        }, muted)
      ]),
      kitPage({ key: 'guides', title: 'Guides and news', route: '/guides/', description: 'Prepare a PDF for the workshop and check the file before sending it.' }, (b) => [
        intro(b, { eyebrow: 'Guides and news', heading: 'Prepare your PDF.', turn: '', lead: 'Export a PDF at the finished size with fonts embedded. Add 3 mm of bleed on every edge. Open the exported file and check the first and last pages at full size.', actionLabel: 'Ask about your file', actionLink: pageLink('quote') }),
        b.place('blog.posts', { eyebrow: '', heading: 'Workshop notes', lead: '', collection: 'guides', count: 12, showExcerpt: true, showDate: true, showAuthor: false, showCategories: false })
      ]),
      kitPage({ key: 'about', title: 'About', route: '/about/', description: 'How we sew hardbacks and print stationery in our Riverside workshop.' }, (b) => [
        intro(b, { heading: 'Printed and bound', turn: 'in one workshop.', lead: 'We do every step here in Riverside. You can watch us make your book, from the first sheet to the cover.' }),
        b.place('content.media', {
          eyebrow: '',
          heading: 'How we bind a book',
          body: [para('We sew every hardback on the frame by the window. The stitching lets you open the book flat without pressing down on the pages.'), para('We bind short runs and repair books by hand. For longer runs, we use a digital press and a binding machine.')],
          marker: 'none',
          points: [],
          image: sampleImage('foldwell-sewing'),
          caption: '',
          actionLabel: '',
          actionLink: { type: 'none', target: '' },
          linkLabel: 'See what we make',
          link: pageLink('services')
        }, { overrides: { container: { base: { 'var:pictureShare': 6 } } } }),
        b.place('content.media', {
          eyebrow: '',
          heading: 'A press older than the building',
          body: [para('Our platen press prints cards and invitations one sheet at a time, with the slight bite into the paper that only letterpress gives.')],
          marker: 'none',
          points: [],
          image: sampleImage('foldwell-letterpress'),
          caption: '',
          actionLabel: '',
          actionLink: { type: 'none', target: '' },
          linkLabel: 'Visit the workshop',
          link: VISIT
        }, { variant: { layout: 'media-end' }, overrides: { container: { base: { 'var:pictureShare': 6 } } } })
      ]),
      kitPage({ key: 'contact', title: 'Contact', route: '/contact/', description: 'How to reach the workshop, and when it is open.' }, (b) => [
        intro(b, { heading: 'Contact the workshop.', turn: '', lead: 'Call ahead if you’re bringing a large job. We’ll have paper samples ready for you.' }),
        b.place('contact.details', {
          eyebrow: '',
          heading: 'Call or email',
          lead: '',
          items: [
            { id: 'c1', icon: 'mail', label: 'Email', value: EMAIL, link: { type: 'email', target: EMAIL } },
            { id: 'c2', icon: 'phone', label: 'Phone', value: PHONE.label, link: PHONE.link }
          ],
          actionLabel: 'Get a quote',
          actionLink: pageLink('quote')
        }),
        b.place('contact.visit', {
          eyebrow: '',
          heading: 'Visit the workshop',
          lead: '',
          address: '4 Mill Lane\nRiverside',
          directionsLabel: '',
          directionsLink: { type: 'none', target: '' },
          access: 'The entrance from the yard is step-free. You can park by the door to load your order.',
          hoursHeading: 'Opening hours',
          hours: [
            { id: 'h1', day: 'Monday to Friday', time: '8 am to 5 pm', note: '' },
            { id: 'h2', day: 'Saturday and Sunday', time: 'Closed', note: '' }
          ],
          notice: '',
          actionLabel: '',
          actionLink: { type: 'none', target: '' }
        }, { ...muted, anchor: 'visit' })
      ]),
      kitPage({ key: 'quote', title: 'Get a quote', route: '/quote/', inMenu: false, description: 'Ask the workshop for a price and a date.' }, (b) => [
        intro(b, { heading: 'Get a quote.', turn: '', lead: 'We’ll send a quote within three business days. We won’t print until you approve it.' }),
        b.place('contact.form', {
          enquiryField: 'kind',
          eyebrow: '',
          heading: 'Talk to the printer',
          lead: '',
          direct: direct(EMAIL, PHONE),
          underlineDirect: true,
          fieldStyle: 'boxed',
          messageRows: 3,
          fields: [
            field('What are you printing?', 'kind', 'text', { groupHeading: 'Print details' }),
            field('How many copies?', 'copies', 'text'),
            field('Paper, finished size and deadline', 'message', 'textarea', {
              required: true, hint: 'For books, include the page count and binding. Send your PDF after we reply.'
            }),
            field('Your name', 'name', 'text', { groupHeading: 'Your contact details', required: true }),
            field('Email', 'email', 'email', { required: true })
          ],
          submitLabel: 'Ask for a quote',
          successMessage: '',
          privacyNotice: [{ type: 'p', spans: [{ text: 'How we use your details', link: pageLink('privacy') }] }]
        }, {
          overrides: {
            root: { base: { paddingBlock: tok('space.2xl') }, phone: { paddingBlock: tok('space.xl') } },
            heading: { base: { textStyle: tok('text.h3') } }
          }
        })
      ]),
      searchPage('', { label: 'Browse all services', page: 'services', advice: 'Search for “binding”, “posters” or “cards”.' }),
      kitPage({ key: 'privacy', title: 'Privacy', route: '/privacy/', description: 'A starting point for your privacy notice.', inMenu: false }, (b) => [
        intro(b, { lead: 'Replace these prompts with your own privacy notice before you publish.' }),
        ...[
          { heading: 'What we collect', prompt: 'List the details you ask for on the quote form. Include any personal information in print files, such as names on invitations.' },
          { heading: 'How we use your details', prompt: 'Explain why you need each detail, who can see it and how long you keep quotes and print files.' },
          { heading: 'Who to contact', prompt: 'Give customers an email address where they can ask to see, correct or delete their information.', contact: true }
        ].map(({ heading, prompt, contact }, index, sections) => b.place('content.text', {
          eyebrow: '',
          heading,
          body: [para(prompt), ...(contact ? [{ type: 'p', spans: [{ text: EMAIL, link: { type: 'email', target: EMAIL } }] }] : [])]
        }, {
          variant: { layout: 'letter' },
          overrides: {
            root: { base: {
              paddingBlockStart: tok(index === 0 ? 'space.section' : 'space.lg'),
              paddingBlockEnd: tok(index === sections.length - 1 ? 'space.section' : 'space.lg')
            } },
            container: { base: { rowGap: tok('space.sm') } },
            heading: { base: { textStyle: tok('text.h3') } }
          }
        }))
      ])
    ],
    collections: [
      SERVICES,
      {
        key: 'guides',
        settings: { name: 'Guides and news', singularName: 'Guide', route: '/guides/', kind: 'editorial', pages: { detail: true, archive: false } },
        entryLayout: 'article',
        inMenu: false,
        entries: [
          {
            title: 'How to prepare a file for printing: bleed, margins and the gutter',
            slug: 'preparing-a-file',
            publishedAt: '2026-12-02',
            draft: false,
            featuredImage: sampleRef('foldwell-proofs'),
            excerpt: 'Check that pictures reach the edge of the page and words stay clear of the fold.',
            body: [
              'If a picture runs to the edge of the page, extend it 3 mm past the trim line. This extra strip is the bleed. It keeps a white edge from showing if the cut shifts slightly.',
              'Keep text at least 12 mm from the trimmed edge. Leave more room at the inside margin, called the gutter. A sewn book opens flat, but the pages of a glued book curve into the spine and can hide the ends of lines.',
              'Open your PDF in a two-page view. Check that the page numbers are clear of the trim and that no words disappear into the fold.'
            ].join('\n\n')
          },
          {
            title: 'Choosing a paper for a photo book',
            slug: 'paper-for-photo-books',
            publishedAt: '2026-11-18',
            draft: false,
            excerpt: 'Ask for the same photograph on silk and uncoated paper. Here’s what to look for in the two prints.',
            body: ['Choose a photograph with a dark foreground and a pale sky. Have both proofs printed at the size they’ll appear in your book.', 'Lay them side by side in daylight. Look for the finest detail in the shadows. Silk holds a crisp edge and deep color. Uncoated paper softens the contrast, which can suit a misty landscape.', 'Now turn the sheets over. Can you see the dark foreground through the paper? Ask for a heavier stock and compare again before you settle on the weight.'].join('\n\n')
          },
          {
            title: 'Why we sew our hardbacks',
            slug: 'why-we-sew',
            publishedAt: '2026-12-09',
            draft: false,
            featuredImage: sampleRef('foldwell-sewing'),
            excerpt: 'See how linen thread holds the pages together and lets the book open flat.',
            body: ['We fold the printed sheets into sections and pierce holes along each fold. On the sewing frame, we pass linen thread through the holes to join each section to the next.', 'Then we glue and line the spine. The thread holds the sections together as they turn, so you can leave the book open on a table.'].join('\n\n')
          }
        ]
      }
    ]
  },
  {
    header: header('sheets', 'Get a quote', 'quote'),
    footer: footer({ mark: 'sheets',
      tagline: 'Prepare your PDF', route: 'guides', linksHeading: 'Print and binding', contactHeading: 'The workshop',
      contact: [
        { label: 'Address and hours', link: VISIT },
        { label: EMAIL, link: { type: 'email', target: EMAIL } },
        PHONE
      ]
    })
  }
);

