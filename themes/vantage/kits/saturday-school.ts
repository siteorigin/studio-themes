/** Adult short courses in Orchard. Dates, prerequisites, materials and sheets travel with the course. */
import { tok } from '@catalogue/dsl';
import { formatDateFieldValue } from '@shared/dates';
import type { KitCollection, SiteKit } from '@catalogue/content';
import { kitPage, sampleRef, siteKit } from '@catalogue/content-dsl';
import { direct, faqs, field, footer, header, intro, muted, pageLink, privacyPage, sampleImage, searchPage } from './shared';
import { connectList, offerCollection, TIMETABLE_ROW } from './offers';

const EMAIL = 'hello@saturdayschool.example';
const NONE = { type: 'none', target: '' };
const NO_IMAGE = { assetId: null, alt: '' };
const ASK = 'Ask about availability';
const FAQ_INSET = 'clamp(3rem, 6vw, 6.75rem)';
const EMPTY = 'No dates are listed yet. Email the school to ask about upcoming courses.';

// Courses choose a person by entry ID. The profile lists the courses that point back to it.
const TUTORS = [
  { entryId: 'en_eveford', title: 'Eve Ford', slug: 'eve-ford', subject: 'Pottery', bio: 'Eve learned to throw pots here and now makes tableware for local cafés.', portrait: 'saturday-eve', excerpt: 'Eve took her first pottery class at St Anne’s Hall after work one Tuesday evening. She now makes tableware for local cafés. She teaches on Saturdays because she remembers how hard it was to fit a class around a full-time job.' },
  { entryId: 'en_nora', title: 'Nora Bell', slug: 'nora-bell', subject: 'Watercolour', bio: 'Nora turns sketches from her walks along the river into landscape paintings.', portrait: 'saturday-nora', excerpt: 'Nora paints watercolour landscapes from sketches she makes on walks along the river. One Saturday, a few friends brought their paints and asked to join her. That was Nora’s first class.' },
  { entryId: 'en_bencarter', title: 'Ben Carter', slug: 'ben-carter', subject: 'Gardening', bio: 'Ben runs a local nursery and teaches people how to grow food in small spaces.', portrait: 'saturday-ben', excerpt: 'Ben runs a plant nursery just outside town. Every spring, customers ask him what they can grow without a yard. Those conversations led him to start a Saturday class at St Anne’s Hall on growing food in small spaces.' }
];
const PEOPLE: KitCollection = {
  key: 'tutors',
  settings: {
    name: 'Tutors', singularName: 'Tutor', route: '/tutors/', kind: 'structured',
    description: 'Use a landscape photo for each tutor. Write the profile introduction in Excerpt. Assign tutors on each course.',
    fields: {
      subject: { type: 'string', label: 'Subjects taught', default: '', description: 'Shown beneath the tutor’s name on the Tutors page.' },
      bio: { type: 'string', label: 'Short bio', default: '', description: 'One sentence about the tutor’s work for the Tutors page.' }
    },
    pages: { detail: true, archive: false }
  },
  entryLayout: 'tutor',
  entries: TUTORS.map(({ subject, bio, portrait, ...tutor }) => ({
    ...tutor, featuredImage: sampleRef(portrait), values: { subject, bio }, publishedAt: '2026-11-01', draft: false
  }))
};

const SESSIONS = [
  {
    id: 'en_wheel', slug: 'wheel-throwing-for-beginners', title: 'Wheel-throwing for beginners',
    showOnHome: true, level: 'No experience needed', when: '2027-01-16T10:00', place: 'Pottery room, St Anne’s Hall', duration: '3 hours', fee: '$85', tutor: 'en_eveford',
    picture: 'saturday-bowl',
    excerpt: 'Throw a small bowl on the wheel. Clay, tools, glaze and firing are included.',
    body: 'Throw a small bowl on the wheel. Clay, tools, glaze and firing are included. Start by centring the clay with both hands. Open the centre and draw up the wall of your bowl. Choose a glaze before you leave. We’ll email when your fired bowl is ready to collect.',
    sheet: 'Practise making a bowl\n\n1. Brace your elbows and centre a small ball of clay. The clay is centred when it spins without wobbling.\n\n2. Open a hollow, leaving clay for the foot. Check the depth with your tutor.\n\n3. Lift the wall with both hands moving together. Smooth the rim with a damp sponge.\n\nSketch the profile of the bowl. Where would you change the curve?'
  },
  {
    id: 'en_landscape', slug: 'watercolour-landscapes', title: 'Watercolour landscapes',
    showOnHome: true, level: 'No experience needed', when: '2027-01-23T14:00', place: 'Art room, St Anne’s Hall', duration: '2 hours', fee: '$45', tutor: 'en_nora',
    picture: 'saturday-painting', pictureFit: 'contain',
    excerpt: 'Paint a view across the fields in three washes. Paper, paints and brushes are included.',
    body: 'Paint a view across the fields in three washes. Choose a photograph from the table or bring your own. Paint the scene twice, changing the light the second time. We provide paper, paints and brushes.',
    sheet: 'Try the same view in different weather\n\n1. Draw a low horizon on two rectangles of paper.\n\n2. Wet the first sky. Add a line of blue at the top and let it spread. Leave the second sky dry and paint around the clouds.\n\n3. Let both skies dry. Add distant hills in a pale wash and the nearest field in a stronger one.\n\nWhich sky feels further away?'
  },
  {
    id: 'en_pinch', slug: 'pinch-pots', title: 'Pinch pots with lids',
    showOnHome: false, level: 'You’ll need some experience making pots by hand', when: '2027-01-30T10:00', place: 'Pottery room, St Anne’s Hall', duration: '3 hours', fee: '$70', tutor: 'en_eveford',
    picture: 'saturday-pinch',
    excerpt: 'Make a lidded salt pot from two pinched bowls. Clay, tools and firing are included.',
    body: 'Make a salt pot from two pinched bowls. Turn one upside down to form the lid. While the clay is still soft, fit the rims together and press a thumbprint across the join so you can line them up again. Clay, tools and firing are included.',
    sheet: 'Check the fit of a lid.\n\n1. Roll two equal balls of clay. Pinch each into a low bowl, turning it between pinches.\n\n2. Trace the first rim on paper. Compare the second rim against the tracing.\n\n3. Rest the halves together. Mark the join with a thumbprint across both edges.\n\nDraw the lid in profile and mark where it rocks.'
  },
  {
    id: 'en_salads', slug: 'salad-gardening', title: 'Salads on a windowsill',
    showOnHome: true, level: 'No experience needed', when: '2027-02-06T10:00', place: 'Garden behind St Anne’s Hall', duration: '2 hours', fee: '$35', tutor: 'en_bencarter',
    picture: 'saturday-garden',
    excerpt: 'Sow a tray of salad leaves to take home. Seeds, compost, labels and a tray are included.',
    body: 'Compare the seedlings in the raised beds, then sow two rows of salad leaves in a tray to take home. Space the seeds further apart in one row so you can see how much room the leaves need. We provide seeds, compost, labels and a tray.',
    sheet: 'Compare the two rows as they grow. Label each row with the variety and sowing date. Set the tray on a bright windowsill. Check the compost each morning and water gently when the surface feels dry.\n\nFirst shoots on __________\nFirst true leaves on __________\n\nWhich row grew larger leaves?\nWhich spacing will you try next?'
  }
];

const COURSES = offerCollection({
  key: 'courses', name: 'Courses', singularName: 'Course', route: '/courses/', kind: 'course',
  description: 'One entry per dated session. Choose a square-friendly featured image for the class and its directory rows. In Excerpt, say what you make and which materials are included.',
  entries: SESSIONS.map((s) => ({
    entryId: s.id, title: s.title, slug: s.slug, draft: false, excerpt: s.excerpt, body: [s.body],
    ...(s.picture ? { featuredImage: sampleRef(s.picture) } : {}),
    values: {
      pictureFit: s.pictureFit ?? 'auto', showOnHome: s.showOnHome, level: s.level, when: s.when, place: s.place, duration: s.duration, fee: s.fee, feeNote: 'including materials', tutor: s.tutor, sheet: s.sheet,
      carry: true, next: pageLink('contact'), nextLabel: ASK
    }
  }))
});

const rows = SESSIONS.map((s) => ({
  id: s.slug, icon: 'palette', title: s.title, note: s.level, fact: formatDateFieldValue(s.when, 'en'), duration: s.duration, fee: s.fee, description: s.excerpt,
  image: s.picture ? sampleImage(s.picture) : NO_IMAGE, linkLabel: '', link: { type: 'entry', target: s.id }
}));

export const SATURDAY_KIT: SiteKit = siteKit(
  {
    id: 'saturday-school', name: 'The Saturday School',
    description: 'Local Saturday courses for adults. Compare dates, materials and prerequisites, meet a tutor, download a practice sheet and ask about availability.',
    siteTypes: ['community', 'business'],
    tags: ['adult education', 'short courses', 'pottery', 'watercolour', 'gardening', 'workshops', 'tutors'],
    sampleSiteName: 'The Saturday School',
    siteDescription: 'Hands-on Saturday courses for adults at St Anne’s Hall.',
    variation: 'orchard',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: 'Choose a practical short course and see what you’ll make.' }, (b) => [
        b.place('hero.split', {
          eyebrow: 'Short courses for adults', heading: 'Learn something', turn: 'on Saturday.',
          lead: 'Pottery, watercolour and gardening at St Anne’s Hall.',
          primaryLabel: 'Find a course', primaryLink: pageLink('courses'), secondaryLabel: '', secondaryLink: NONE,
          image: sampleImage('saturday-pinch'), titleSize: 'compact'
        }),
        connectList(b, b.place('features.grid', {
          eyebrow: '', heading: 'Courses', headingLevel: 'h2', lead: '', visual: 'pictures',
          items: rows.filter((_, i) => SESSIONS[i].showOnHome), referenceLabel: 'with', timePrefix: 'from',
          moreLabel: 'All courses', moreLink: pageLink('courses')
        }, { variant: { layout: 'schedule' } }), 'courses', { ...TIMETABLE_ROW, related: 'field.tutor.links' }, {
          where: [{ field: 'field.showOnHome', op: 'eq', value: true }], sortBy: 'field.when', empty: 'See all courses for dates and fees.'
        }),
        b.place('cta.banner', { eyebrow: '', heading: 'In the studio', turn: 'and the garden.', lead: 'Our tutors show you each step, then work alongside you as you practise.', primaryLabel: 'Meet the tutors', primaryLink: pageLink('tutors'), secondaryLabel: '', secondaryLink: NONE }, muted)
      ]),
      kitPage({ key: 'courses', title: 'Courses', route: '/courses/', description: 'Dates, what you’ll make, what’s supplied and what to know before you start.' }, (b) => [
        intro(b, {
          detail: sampleImage('saturday-thumbprint'), heading: 'Courses for adults', turn: '',
          lead: 'We meet on Saturdays at St Anne’s Hall. The fee covers all the materials you’ll use in class.',
          actionLabel: ASK, actionLink: pageLink('contact')
        }),
        connectList(b, b.place('features.grid', {
          eyebrow: '', heading: '', lead: '', items: rows, visual: 'pictures', referenceLabel: 'with', timePrefix: 'from'
        }, { variant: { layout: 'schedule' } }), 'courses', { ...TIMETABLE_ROW, related: 'field.tutor.links' }, {
          sortBy: 'field.when', empty: EMPTY
        }),
        b.place('faq.list', { eyebrow: '', heading: 'Before you come', lead: '', items: faqs(
          ['How do I pay?', 'We’ll email you payment details when we offer you a place.'],
          ['Can I change dates?', 'Reply to your confirmation email. We’ll check whether we can move you to another date.']
        ) }, {
          ...muted,
          overrides: {
            // The top step of the footer extends 6vw into this section.
            root: { base: { paddingBlockStart: FAQ_INSET, paddingBlockEnd: `calc(${FAQ_INSET} + 6vw)` } },
            container: { base: { 'var:headingShare': 5 } },
            intro: { phone: { marginBlockEnd: tok('space.lg') } }
          }
        })
      ]),
      kitPage({ key: 'tutors', title: 'Tutors', route: '/tutors/', description: 'How the tutors teach and which courses they lead.' }, (b) => [
        b.place('intro.page', {
          eyebrow: '', heading: 'Meet the tutors', turn: '', lead: '', actionLabel: 'All courses', actionLink: pageLink('courses')
        }, {
          variant: { tone: 'muted', layout: 'split' },
          overrides: {
            container: {
              base: { paddingBlockStart: 'min(4vw, 4.5rem)', paddingBlockEnd: 'calc(min(4vw, 4.5rem) + min(6vw, 6rem))' },
              phone: { paddingBlockStart: tok('space.xl'), paddingBlockEnd: tok('space.2xl') }
            },
            description: { base: { customCss: 'justify-self: end' }, phone: { customCss: 'justify-self: start' } }
          }
        }),
        connectList(b, b.place('team.grid', {
          eyebrow: '', heading: '', lead: '', portraitShape: 'landscape',
          people: TUTORS.map((t) => ({
            id: t.slug, name: t.title, role: t.subject, portrait: sampleImage(t.portrait), bio: t.bio, link: { type: 'entry', target: t.entryId }
          }))
        }, { variant: { layout: 'profiles' } }), 'tutors', {
          name: 'title', role: 'field.subject', bio: 'field.bio', portrait: 'featuredImage', link: 'entryLink'
        }, { prop: 'people', empty: 'No tutors are listed yet. See Courses for current dates.' })
      ]),
      kitPage({ key: 'contact', title: ASK, route: '/ask/', inMenu: false, description: 'Ask whether a course has space or get help choosing one.' }, (b) => [
        intro(b, { heading: ASK, turn: '', lead: 'We’ll email you to let you know if there’s room in the class and how to book.' }),
        b.place('contact.form', {
          enquiryField: 'course', sessionLabel: 'Listed for',
          sessionLinkLabel: 'Check current dates', sessionLink: pageLink('courses'),
          supportingIntro: true, heading: 'St Anne’s Hall',
          lead: 'Orchard Road. The hall and garden both have step-free access.',
          directHeading: 'Email the school', direct: direct(EMAIL),
          fieldStyle: 'boxed', messageRows: 3,
          fields: [
            field('Course', 'course', 'text', { groupHeading: 'Course details', required: true }),
            field('Preferred date', 'date', 'date', { minDate: 'today' }),
            field('What would you like to ask?', 'message', 'textarea'),
            field('Your name', 'name', 'text', { groupHeading: 'Your contact details', required: true }),
            field('Email', 'email', 'email', { required: true })
          ],
          submitLabel: 'Send enquiry', successMessage: '',
          privacyNotice: [{ type: 'p', spans: [{ text: 'How we use your details', link: pageLink('privacy') }] }]
        }, { overrides: { root: { phone: { paddingBlockStart: tok('space.2xl') } } } })
      ]),
      searchPage('Search by course or tutor name.', {
        underlineResults: false, useDescriptionFallback: true,
        browse: { label: 'Browse all courses', page: 'courses' }
      }),
      privacyPage(EMAIL, {
        collect: 'List the details you ask for on the enquiry form, including the student’s name, email address, course and preferred date.',
        use: 'Explain how you answer questions about availability, what you share with tutors and how long you keep enquiries.',
        contact: 'Give students an email address where they can ask to see, correct or delete their information.'
      }, { base: 'clamp(4rem, 8vw, 8rem)', phone: '3rem' })
    ],
    collections: [PEOPLE, COURSES]
  },
  {
    header: header('book', ASK, 'contact', { searchLast: true, fullHeightMenu: true }),
    footer: footer({ mark: 'book', tagline: 'Browse courses', route: 'courses', linksHeading: 'The school', contactHeading: 'St Anne’s Hall', contact: [{ label: ASK, link: pageLink('contact') }, { label: EMAIL, link: { type: 'email', target: EMAIL } }] })
  }
);
