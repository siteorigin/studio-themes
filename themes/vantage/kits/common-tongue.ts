/** A words-only firm. The opening illustrates direction without advertising a particular language pair. */
import { tok } from '@catalogue/dsl';
import type { SiteKit } from '@catalogue/content';
import { kitPage, siteKit } from '@catalogue/content-dsl';
import { choices, direct, faqs, field, footer, header, intro, muted, pageLink, para, privacyPage, searchPage } from './shared';
import { connectList, offerCollection, SERVICE_FIELDS, SERVICE_ROW } from './offers';

const EMAIL = 'hello@commontongue.example';
const NONE = { type: 'none', target: '' };
const NO_IMAGE = { assetId: null, alt: '' };
const WRITTEN = 'Get a translation quote';
const REQUEST = 'Request an interpreter';
const EMPTY = `No services are listed at the moment. For a meeting, choose “${REQUEST}”. For a document, choose “${WRITTEN}”.`;

const interpreting = { type: 'entry', target: 'en_interpreting' } as const;
const translation = { type: 'entry', target: 'en_translation' } as const;

// A pair says which work it covers. No second list in the copy, rate policy or form.
const OFFERS = [
  {
    id: 'en_interpreting', bodyTitle: 'Planning a meeting', slug: 'interpreting', title: 'Interpreting', route: 'Meetings', note: 'In person or by video',
    excerpt: 'Each speaker pauses after a few sentences so the interpreter can repeat them in the other language.',
    rate: '$85', unit: 'Per hour', rateLabel: REQUEST, rateLink: pageLink('contact'),
    rateSummary: 'Tell us which languages you need and when your meeting starts and ends. We list any travel costs separately.',
    guide: {
      guideLead: 'We join you for appointments and group meetings. Speak a few sentences, then pause while we interpret.',
      prompt: 'To request an interpreter, choose', direction: 'We interpret in both directions.',
      rateHeading: 'Meeting rates',
      rateDetails: [
        para('We charge for the time you reserve. If we travel to your meeting, we list travel costs separately in your quote.'),
        { type: 'p', spans: [
          { text: 'Send us your meeting details', link: pageLink('contact') },
          { text: ' for a quote. Include the date, start and finish times, and the venue or video platform.' }
        ] }
      ]
    },
    body: [
      { type: 'h3', spans: [{ text: 'In person' }] },
      para('Seat the interpreter where they can hear everyone. Speak directly to the person you’re meeting and allow time for both the question and the answer to be interpreted.'),
      { type: 'h3', spans: [{ text: 'By video' }] },
      para('The interpreter joins your video call. If several people share a room, test the microphone from the farthest seat before you start.')
    ]
  },
  {
    id: 'en_translation', bodyTitle: 'Your document', slug: 'translation', title: 'Translation', route: 'Documents', note: 'Letters, reports and instructions',
    excerpt: 'We send you an editable translation so you can check the wording in your own layout.',
    rate: '$0.18', unit: 'Per original word', rateLabel: 'Email for a quote', rateLink: { type: 'email', target: EMAIL },
    rateSummary: 'Email us the two languages, the word count and your deadline. Leave private documents out of your first email.',
    scope: 'Written documents',
    guide: {
      guideLead: 'We translate your document and send back an editable file so you can check the wording in your own layout.',
      linkChoices: true,
      rateHeading: 'Translation rates',
      rateDetails: [
        para('We count the words in your original document. If a diagram needs a new layout, we’ll agree on the extra cost with you before we start.'),
        { type: 'p', spans: [
          { text: 'For a quote, ' }, { text: 'email us', link: { type: 'email', target: EMAIL } },
          { text: ' the two languages, word count and deadline. For a scan, tell us how many pages you have. Leave private documents out of your first email.' }
        ] }
      ]
    },
    body: [
      { type: 'h3', spans: [{ text: 'Names and terminology' }] },
      para('If you already have a translation for a product name or job title, send us an example. We’ll use the same wording throughout your document.'),
      { type: 'h3', spans: [{ text: 'Tables and captions' }] },
      para('Tell us which tables and captions to include. If a caption has to fit a fixed space, give us the character limit.')
    ],
    written: true
  },
  {
    id: 'en_french', slug: 'english-and-french', title: 'English and French', note: 'Both directions',
    excerpt: 'Interpreting for meetings and translation of documents, including minutes.',
    choiceIntro: 'We translate both ways between',
    shortName: 'English ↔ French', service: interpreting, scope: 'Meetings',
    secondService: translation, secondScope: 'Documents, including meeting minutes',
    guide: {
      guideLead: 'We can interpret your meeting, translate the minutes afterwards or do both. We quote for each service separately.'
    },
    option: 'Tell us whether you need the minutes in English or French. Send us your deadline and the total word count for the minutes and any reports.',
    body: [para('Tell us when and where you’re meeting and how many people will speak. Allow time for the interpreter to repeat each point in the other language.')]
  },
  {
    id: 'en_spanish', slug: 'english-and-spanish', title: 'English and Spanish', note: 'Both directions',
    excerpt: 'Interpreting for conversations, from a one-to-one appointment to a group discussion.',
    shortName: 'English ↔ Spanish', service: interpreting, scope: 'Appointments and group discussions',
    guide: {
      guideLead: 'We interpret at appointments and group discussions, in person or by video.'
    },
    body: [para('Tell us how many people will speak and which varieties of Spanish they use. For video calls, include the start time and time zone.')]
  },
  {
    id: 'en_italian', slug: 'italian-to-english', title: 'Italian to English', note: '',
    excerpt: 'Translation of captions, letters and reports.',
    choiceIntro: 'We also translate from',
    shortName: 'Italian → English', service: translation, scope: 'Captions, letters and reports',
    guide: {
      guideLead: 'We translate letters, reports and captions. You’ll get an editable file so you can check how the English fits your layout.'
    },
    body: [
      para('Send us the Italian word count and your deadline. Count the words in tables, figure labels and footnotes if you want those translated too.'),
      para('For captions, tell us where they’ll appear and how many characters fit on each line, including spaces.')
    ],
    written: true
  }
];

// Match the chosen service page, so reordering or renaming a service keeps its pairs together.
const directoryFields = (o: typeof OFFERS[number]) => ({
  shortName: o.shortName ?? '', service: o.service ?? NONE, scope: o.scope ?? '',
  secondService: o.secondService ?? NONE, secondScope: o.secondScope ?? ''
});

const SERVICES = offerCollection({
  key: 'languages', name: 'Languages and services', singularName: 'Service', route: '/languages/', kind: 'service',
  description: 'For each language pair choose the services it belongs to. Use Short note if the title leaves the direction unclear. Describe the work in Excerpt.',
  entries: OFFERS.map((o) => ({
    entryId: o.id, slug: o.slug, title: o.title, draft: false, excerpt: o.excerpt, body: o.body,
    values: {
      ...directoryFields(o), ...o.guide, choiceIntro: o.choiceIntro ?? '',
      rate: o.rate ?? '', unit: o.unit ?? '', rateSummary: o.rateSummary ?? '', rateLabel: o.rateLabel ?? '',
      rateLink: o.rateLink ?? NONE,
      bodyTitle: o.bodyTitle ?? '', option: o.option ?? '', route: o.route ?? '', note: o.note, carry: !o.written,
      next: o.guide && !o.route ? NONE : pageLink(o.written ? 'rates' : 'contact'),
      nextLabel: o.guide && !o.route ? '' : o.written ? WRITTEN : REQUEST
    }
  }))
});

SERVICES.entryLayout = 'language-service';
const words = (label: string, description: string) => ({ type: 'string', label, description, default: '' });
SERVICES.settings.fields = {
  ...SERVICE_FIELDS,
  guideLead: words('Guide introduction', 'On a service, introduce the guide. On a pair, introduce the selected services and use the body for the first service. Leave blank for a short entry.'),
  option: words('Explanation', 'On a pair with a guide, explain the second service here. On a short entry, this is the first detail.'),
  linkChoices: { type: 'boolean', label: 'Open language pair pages', default: false, description: 'Link each choice to its own page. Leave off to fill in the request form.' },
  choiceIntro: words('Before this pair', 'On a pair, introduce the link from Translation, such as “We translate both ways between”.'),
  prompt: words('Before the choices', 'Introduce the language links that open the request form.'),
  direction: words('After the choices', 'Describe the directions available for the listed pairs.'),
  rate: words('Rate', 'The price on Rates and on the service guide. Leave blank to omit this entry from Rates.'),
  unit: words('Rate unit', 'How the work is measured, such as Per hour.'),
  rateHeading: words('Rate heading', 'Introduce the price on the service guide.'),
  rateDetails: { type: 'richtext', label: 'Quote details', default: [], description: 'Describe charges and link to the enquiry on the service guide.' },
  rateSummary: words('Rates summary', 'Explain how this rate works on the Rates page.'),
  rateLabel: words('Rates link label', 'Optional action beside the rate on Rates.'),
  rateLink: { type: 'link', label: 'Rates link', default: NONE },
  route: { type: 'string', label: 'Service heading', default: '', description: 'Leave blank for a language pair. A heading such as Meetings sets a service apart from the pairs.' },
  shortName: { type: 'string', label: 'Directory name', default: '', description: 'Optional short form of the pair, such as English ↔ French. Update this when renaming a pair or leave it blank to use the title.' },
  service: { type: 'link', label: 'Service page', default: NONE, description: 'Choose the service this pair belongs to, such as Interpreting.' },
  scope: { type: 'string', label: 'Directory summary', default: '', description: 'What this service covers for this pair, such as appointments. On a service page this replaces the short note in the directory.' },
  secondService: { type: 'link', label: 'Second service page', default: NONE, description: 'Choose another service if this pair belongs under both headings.' },
  secondScope: { type: 'string', label: 'Second service summary', default: '', description: 'What the second service covers for this pair, such as meeting minutes.' },
  next: { ...SERVICE_FIELDS.next, description: 'For interpreting choose Request an interpreter. For written work choose Rates. A pair with a guide uses each service’s own action.' },
  carry: { ...SERVICE_FIELDS.carry, description: 'Pass the pair name to the languages field on a meeting request. Leave off for written work. The service page itself opens a general enquiry.' },
  note: { ...SERVICE_FIELDS.note, description: 'Direction or format. In Cards and lists → Excerpt, say which work is available. Leave Service heading blank for a pair.' },
  price: { ...SERVICE_FIELDS.price, label: 'Service line', description: 'A short line under the name on a short entry. A guide shows its Short note here.' }
} as typeof SERVICES.settings.fields;

const rows = OFFERS.map((o) => ({
  id: o.slug, kicker: o.route ?? '', title: o.title, note: o.note, description: o.excerpt, image: NO_IMAGE, icon: 'languages',
  fact: '', linkLabel: '', link: { type: 'entry', target: o.id }
}));

const directoryRows = rows.map((row, index) => {
  const { shortName, ...fields } = directoryFields(OFFERS[index]);
  return { ...row, ...fields, linkLabel: shortName };
});

export const COMMON_TONGUE_KIT: SiteKit = siteKit(
  {
    id: 'common-tongue', name: 'Common Tongue',
    description: 'A translation and interpreting firm. Compare language pairs and directions, check rates and request an interpreter for a date. Designed without photographs.',
    siteTypes: ['business'],
    tags: ['translation', 'interpreting', 'interpreter', 'language services', 'professional services', 'no photos'],
    sampleSiteName: 'Common Tongue',
    siteDescription: 'Translation for documents and interpreting for meetings in person or by video.',
    variation: 'copybook',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: 'Find a language pair for your next meeting or document.' }, (b) => [
        b.place('hero.split', {
          eyebrow: 'Translation and interpreting',
          heading: 'One message.',
          turn: 'Two languages.',
          lead: 'We interpret meetings and translate documents.',
          primaryLabel: 'View languages', primaryLink: pageLink('languages'),
          secondaryLabel: '', secondaryLink: NONE,
          image: NO_IMAGE, titleSize: 'regular'
        }, muted),
        connectList(b, b.place('features.grid', { eyebrow: '', heading: 'A → B', headingLevel: 'h2', lead: '', items: rows, routeView: 'starts', visual: 'none' }), 'languages', { ...SERVICE_ROW, kicker: 'field.route' }, { empty: EMPTY }),
        b.place('cta.banner', {
          eyebrow: '', heading: 'Planning a meeting?', turn: '',
          lead: 'Tell us the date, which languages you need and whether you’ll meet in person or online.',
          primaryLabel: REQUEST, primaryLink: pageLink('contact'), secondaryLabel: '', secondaryLink: NONE
        })
      ]),
      kitPage({ key: 'languages', title: 'Languages and services', route: '/languages/', description: 'Which languages we work between, in which direction and for what kind of work.' }, (b) => [
        intro(b, { heading: 'Languages and services.', turn: '', showRule: false }),
        connectList(b, b.place('features.grid', {
          eyebrow: '', heading: '', headingLevel: 'h1', lead: '', items: directoryRows, routeView: 'index', visual: 'none',
          serviceActions: [
            { id: 'meeting', service: interpreting, instructions: 'Tell us both languages, the meeting date and the start and finish times.', label: REQUEST, link: pageLink('contact') },
            { id: 'document', service: translation, instructions: 'See our rates, then email us the languages, word count and deadline.', label: WRITTEN, link: pageLink('rates') }
          ]
        }), 'languages', {
          ...SERVICE_ROW, kicker: 'field.route', linkLabel: 'field.shortName', service: 'field.service', scope: 'field.scope',
          secondService: 'field.secondService', secondScope: 'field.secondScope'
        }, { empty: EMPTY })
      ]),
      kitPage({ key: 'rates', title: 'Rates', route: '/rates/', description: 'How we price meetings and documents, and what to send for a quote.' }, (b) => [
        intro(b, { heading: 'Rates.', turn: '', lead: 'We charge by the hour for interpreting and by the word for translation.' }),
        connectList(b, b.place('content.service-guide', {
          heading: '', body: [],
          services: OFFERS.filter((o) => o.rate).map((o) => ({
            id: o.id, title: o.title, summary: o.rateSummary, rate: o.rate, unit: o.unit,
            actionLabel: o.rateLabel, actionLink: o.rateLink
          }))
        }), 'languages', {
          title: 'title', summary: 'field.rateSummary', rate: 'field.rate', unit: 'field.unit',
          actionLabel: 'field.rateLabel', actionLink: 'field.rateLink'
        }, { prop: 'services', where: [{ field: 'field.rate', op: 'exists' }], empty: 'Email us for a quote.' }),
        b.place('faq.list', { eyebrow: '', heading: 'Questions about rates', lead: '', items: faqs(
          ['What if my meeting runs over?', 'We’ll check whether the interpreter can stay and agree on the extra cost with you before continuing.'],
          ['How do I count the words in a scanned document?', 'Send the number of pages and tell us how much of each page is text. We’ll confirm the count when we see the document.'],
          ['Does the word rate cover diagrams and page layout?', 'The rate covers the translation. If your diagrams or page layout need extra work, we’ll agree on the cost with you before we start.']
        ) }, muted)
      ]),
      kitPage({ key: 'contact', title: REQUEST, route: '/request/', inMenu: false, description: 'Ask about an interpreter for your languages, meeting place and date.' }, (b) => [
        intro(b, { heading: 'Request an interpreter.', turn: '', lead: 'We’ll check availability and send you a quote. Your booking is only final once we confirm it in writing.' }),
        b.place('contact.form', {
          enquiryField: 'languages',
          eyebrow: '', heading: 'Interpreter enquiries', lead: '', direct: direct(EMAIL),
          fieldStyle: 'boxed', messageRows: 3,
          fields: [
            field('Language pair', 'languages', 'text', { groupHeading: 'Languages and time', required: true, hint: 'Add a region or dialect if needed.' }),
            field('Meeting date', 'date', 'date', { required: true, minDate: 'today' }),
            field('Start and end times', 'times', 'text', { required: true, hint: 'Include your time zone.' }),
            field('Meeting format', 'format', 'choice', { groupHeading: 'Meeting details', required: true, options: choices('In person', 'By video') }),
            field('Venue address or video platform', 'place', 'text', { required: true }),
            field('Meeting topic', 'message', 'textarea', { hint: 'Leave out private details.' }),
            field('Your name', 'name', 'text', { groupHeading: 'Your contact details', required: true }),
            field('Email', 'email', 'email', { required: true })
          ],
          submitLabel: 'Ask about availability', successMessage: '',
          privacyNotice: [{ type: 'p', spans: [{ text: 'How we use your details', link: pageLink('privacy') }] }]
        }, {
          overrides: {
            root: { phone: { paddingBlock: tok('space.xl') } },
            heading: { base: { textStyle: tok('text.h3') } }
          }
        })
      ]),
      searchPage('Search for a language or service by name. For prices, see Rates.', { underlineResults: false }),
      privacyPage(EMAIL, {
        collect: 'List the details you ask for when someone requests an interpreter. Include any personal information in documents sent for translation.',
        use: 'Explain what you share with interpreters and translators, why they need it and how long you keep meeting details and documents.',
        contact: 'Give clients an email address where they can ask to see, correct or delete their information.'
      })
    ],
    collections: [SERVICES]
  },
  {
    header: header('speech', REQUEST, 'contact', { searchLast: true }),
    footer: footer({ mark: 'speech', emphasizeCurrent: false, tagline: 'Get a translation quote', route: 'rates', linksHeading: 'Languages and rates', contactHeading: 'For a meeting', contact: [{ label: REQUEST, link: pageLink('contact') }, { label: EMAIL, link: { type: 'email', target: EMAIL } }] })
  }
);
