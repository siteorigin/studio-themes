/**
 * The Form & Signal kit: a brand strategy and identity studio (a fictional one). Its site is a case for the studio's
 * thinking as much as its work.
 *
 * Route plan
 *   /                   Home (page): the clients' marks climbing to the newest in use, three selected projects, positioning (dark band), three
 *                       services, the four-stage process beside its picture, invitation
 *   /studio/            Studio (page): the two people, what leaves with the client (dark band), four house rules
 *                       down a stair, invitation
 *   /work/              Work: the `projects` collection's archive (a spread for each; filterable by discipline)
 *   /work/<slug>/       a case study (entry layout `branding-agency-case`)
 *   /services/          Services: the `services` collection's archive (a spread around a tall picture for each)
 *   /services/<slug>/   a service (entry layout `branding-agency-service`)
 *   /start/             Start a project (page): the brief form on the field, three questions that help write it, answers. Not in the
 *                       menus: the header's action and the footer's contact list lead to it.
 *
 *   /proofs/            Printing tests, the handover and details from the live project list
 *   /journal/           Notes from the studio, with a page per story
 *   /search/, /privacy/ Search and enquiry privacy, linked from the footer
 *
 * Menu order: Home, Studio, Proof room, Work, Services, Journal. Header action: "Start a project".
 *
 * Everything here is demonstration material: the studio, its two people and its four clients are fictional, and the
 * case studies say what was made and decided, never what it earned. Outcomes are optional text, left empty on two of
 * the four projects.
 */
import type { SiteKit } from '@catalogue/content';
import { type ContentBuilder, collectionLink, kitPage, pageLink, sampleImage, sampleRef, siteKit } from '@catalogue/content-dsl';
import { tok } from '@catalogue/dsl';
import { lowtideColours } from '../work';
import { journal } from './journal';
import { footerLinks, notice, utilityPages } from './practical';

/** A secondary section (process, team, what you receive): its head a step down, so the work stays the page's lead. */
const SECONDARY_HEAD = { heading: { base: { textStyle: tok('text.subhead') } } };

const PROJECTS = '@collection:projects';
const SERVICES = '@collection:services';

const EMAIL = { type: 'email', target: 'hello@example.com' } as const;
const NO_LINK = { type: 'none', target: '' } as const;

/** The two people, shared by Home (short) and Studio (in full). */
const people = (full: boolean) => [
  {
    portrait: sampleImage('fs-person-1'),
    name: 'Maya Lindqvist',
    role: 'Creative director',
    bio: full
      ? 'Leads the design from the first sketch to the last file, and answers for every choice in it. She would rather show you three honest options than one polished one.'
      : 'Leads the design from the first sketch to the last file.'
  },
  {
    portrait: sampleImage('fs-person-2'),
    name: 'Tomas Adeyemi',
    role: 'Strategy lead',
    bio: full
      ? 'Runs the interviews, writes the positioning and the words that go with the mark. He asks the question everyone has been avoiding, usually in the first hour.'
      : 'Runs the interviews and writes the positioning and the words.'
  }
];

/**
 * Fills the stair with the marks of the studio's first four projects, the latest of them last and largest, each leading to
 * its project. A fifth leaves them as they are: the bag beside them is printed with the last, and is changed with it.
 */
const stair = (id: string, b: ContentBuilder) => {
  Object.assign(b.nodes[id], {
    listSources: {
      marks: {
        query: { collectionId: 'projects', limit: 4, sort: [{ field: 'publishedAt', direction: 'asc' }] },
        fields: { label: 'title', image: 'field.mark', whole: 'field.wholeMark', link: 'entryLink' }
      }
    }
  });
  return id;
};

export const BRANDING_AGENCY_KIT: SiteKit = siteKit(
  {
    id: 'branding-agency',
    name: 'Form & Signal',
    description:
      'A brand studio with a staircase of marks, a proof room showing the work in use, case studies, services, studio notes and a brief form.',
    siteTypes: ['business', 'portfolio'],
    tags: ['branding', 'brand identity', 'logo design', 'brand strategy', 'design studio', 'creative agency', 'case studies', 'portfolio', 'packaging', 'journal'],
    sampleSiteName: 'Form & Signal',
    siteDescription: '{siteName} is a brand strategy and identity studio. See the work, the thinking behind it, and how to start a project.',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: '{siteName}: brand strategy and identity for organisations with something to say.' }, (b) => [
        // 1. The clients' own marks, climbing to the bag the last of them is printed on.
        stair(b.place('hero.marks', {
          heading: 'We design brand identities.',
          image: sampleImage('fs-kettle-bag'),
          note: '',
          actionLabel: 'See the work',
          actionLink: collectionLink('projects')
        }, { variant: { layout: 'standing' }, overrides: { container: { base: { 'var:pictureShare': 5 } } } }), b),
        // 2. Three selected projects, from the collection.
        b.place(
          'blog.posts',
          {
            eyebrow: 'Selected work',
            heading: 'A bakery, a clinic, a bicycle workshop',
            lead: 'Three fictional clients, each with a different test for a mark. Could you stamp it, follow it or paint it on a shutter?',
            collection: PROJECTS,
            count: 3,
            columns: '3',
            imageShape: '3/2',
            showExcerpt: true,
            showDate: false,
            showAuthor: false,
            showCategories: true,
            showReadMore: false
          },
          { variant: { layout: 'prints' } }
        ),
        // 3. The positioning statement.
        b.place(
          'content.text',
          {
            eyebrow: 'Our position',
            heading: 'A logo is the smallest part of the job.',
            body: [
              'A baker has to stamp it on a bag. A signwriter has to fit it to a door. Both need to know what to keep, what can change and where to find the drawing.',
              'Before we draw, we ask who needs to recognise you and where they first see your name. That is where we test the work.'
            ]
          },
          // The middle of the page in one dark field, its line at the page's largest size after the opening's.
          { variant: { tone: 'inverse' }, overrides: { heading: { base: { textStyle: tok('text.h1') } }, body: { base: { textStyle: tok('text.lead') } }, container: { base: { 'var:headingShare': 7 } } } }
        ),
        // 4. The three services, as the collection's own ruled index, each row going to its page.
        b.place(
          'blog.posts',
          {
            eyebrow: 'What we do',
            heading: 'Three ways to work with us',
            lead: 'Come for a workshop, an identity or help putting one to work. You can start at any stage.',
            collection: SERVICES,
            count: 3,
            showExcerpt: true,
            showDate: false,
            showAuthor: false,
            showCategories: false,
            showReadMore: false,
            readMoreLabel: 'See what is included'
          },
          { variant: { layout: 'text', opening: 'split' } }
        ),
        // 5. The process, each round shown by the work it makes.
        b.place(
          'content.steps-media',
          {
            eyebrow: 'How a project runs',
            heading: 'Four rounds, from argument to artwork',
            lead: 'Nothing is drawn until the thinking is agreed.',
            steps: [
              { title: 'Listen', description: 'Interviews, a look at what exists and a day with your team. You get back what we heard, and correct it.', image: sampleImage('fs-orchard-detail') },
              { title: 'Position', description: 'One page that says who you are for, what you offer and how you sound.', image: sampleImage('fs-orchard-cover') },
              { title: 'Design', description: 'Marks, type and colour, drawn straight onto real things: a door, a bag, a leaflet, a screen.', image: sampleImage('fs-marrow-detail') },
              { title: 'Hand over', description: 'Guidelines, files named for whoever inherits them, and a session to get your team using both.', image: sampleImage('fs-lowtide-detail') }
            ]
          },
          { variant: { tone: 'muted' } }
        ),
        // 6. The invitation: the page's one violet field.
        b.place('cta.banner', {
          eyebrow: 'Start a project',
          heading: 'Tell us what you are making and what is in the way.',
          lead: 'A short brief is enough: who you are, what you need, roughly when. We reply within three working days, with questions or a suggested first call.',
          primaryLabel: 'Start a project',
          primaryLink: pageLink('start'),
          secondaryLabel: 'Or email hello@example.com',
          secondaryLink: EMAIL
        })
      ]),

      kitPage({ key: 'studio', title: 'Studio', route: '/studio/', description: 'The people, the principles and the way of working behind {siteName}.' }, (b) => [
        b.place('intro.page', {
          eyebrow: 'Studio',
          heading: 'We argue with the brief first.',
          lead: 'Bring the brief and something you make. Maya and Tomas will spend the first meeting taking both apart.',
          image: sampleImage('fs-process')
        }, { variant: { tone: 'brand' } }),
        b.place('team.grid', {
          eyebrow: 'The people',
          heading: 'One asks. One draws.',
          lead: 'Tomas writes the positioning; Maya draws what it describes. Both are in every project, from the first conversation to the files you hand to a printer.',
          people: people(true)
        }),
        b.place(
          'content.media',
          {
            eyebrow: 'What you receive',
            heading: 'What leaves the studio with you',
            body: [
              'The person making the next sign or sending the next letter should have everything they need.'
            ],
            points: [
              { text: 'A positioning page: who you are for, what you offer, how you sound' },
              { text: 'A mark and a wordmark, with the rules for using them' },
              { text: 'Type and colour, checked for print and for contrast on screen' },
              { text: 'Applications drawn on real things: signs, packaging, print, screens' },
              { text: 'Guidelines short enough to be read, and files named for whoever inherits them' }
            ],
            image: sampleImage('fs-marrow-detail'),
            actionLabel: 'Inside the proof room',
            actionLink: pageLink('proofs'),
            linkLabel: ''
          },
          { variant: { layout: 'default', tone: 'inverse' }, overrides: { ...SECONDARY_HEAD, body: { base: { textStyle: tok('text.body') } } } }
        ),
        b.place(
          'features.grid',
          {
            eyebrow: 'How we work',
            heading: 'House rules',
            lead: '',
            items: [
              { icon: 'message-square', title: 'Say it out loud', description: 'If a positioning line needs explaining, it is not finished. We write for the people you are trying to reach, not for a panel of judges.' },
              { icon: 'target', title: 'Use less', description: 'One typeface doing the work of three, one colour that means something, a mark that survives the photocopier.' },
              { icon: 'package', title: 'Design for the second person', description: 'Whoever inherits your files in three years should not need us to use them. The guidelines are written for them.' },
              { icon: 'eye', title: 'Show the working', description: 'You see sketches and options at every stage, with the reasoning attached, so each decision is yours and none is a surprise.' }
            ]
          },
          { variant: { layout: 'stair' } }
        ),
        b.place('cta.banner', {
          eyebrow: 'Start a project',
          heading: 'Bring us the sentence you keep rewriting.',
          lead: 'Send us a short brief. If we are not the right studio, we will say so and suggest who might be.',
          primaryLabel: 'Start a project',
          primaryLink: pageLink('start'),
          secondaryLabel: 'See the work',
          secondaryLink: collectionLink('projects')
        })
      ]),

      // Not in the menus: the header's action and the footer's contact list lead here.
      kitPage({ key: 'start', title: 'Start a project', route: '/start/', description: 'Send {siteName} a short brief: who you are, what you need and roughly when.', inMenu: false }, (b) => [
        b.place(
          'contact.form',
          {
            eyebrow: '',
            heading: 'Bring us the problem, not the logo.',
            headingLevel: 'h1',
            lead: 'Your name, an address to reply to and the problem in your own words. Everything else is optional.',
            fields: [
              { label: 'Your name', name: 'name', type: 'text', required: true },
              { label: 'Email', name: 'email', type: 'email', required: true, hint: 'This is where we reply.' },
              { label: 'Company or organisation', name: 'company', type: 'text', required: false },
              {
                label: 'Project type',
                name: 'project_type',
                type: 'select',
                required: false,
                options: [
                  { id: 'type-strategy', label: 'Brand strategy', value: 'Brand strategy' },
                  { id: 'type-identity', label: 'Identity and visual system', value: 'Identity and visual system' },
                  { id: 'type-guidelines', label: 'Guidelines and rollout', value: 'Guidelines and rollout' },
                  { id: 'type-all', label: 'A bit of everything', value: 'A bit of everything' },
                  { id: 'type-unsure', label: 'Not sure yet', value: 'Not sure yet' }
                ]
              },
              {
                label: 'When would you like to start?',
                name: 'timing',
                type: 'select',
                required: false,
                options: [
                  { id: 'when-now', label: 'As soon as possible', value: 'As soon as possible' },
                  { id: 'when-3m', label: 'In the next three months', value: 'In the next three months' },
                  { id: 'when-later', label: 'Later this year or next', value: 'Later this year or next' },
                  { id: 'when-looking', label: 'Just exploring', value: 'Just exploring' }
                ]
              },
              {
                label: 'Budget range',
                name: 'budget',
                type: 'select',
                required: false,
                hint: 'Blank is fine.',
                options: [
                  { id: 'budget-1', label: 'Under 10,000', value: 'Under 10,000' },
                  { id: 'budget-2', label: '10,000 to 25,000', value: '10,000 to 25,000' },
                  { id: 'budget-3', label: '25,000 to 50,000', value: '25,000 to 50,000' },
                  { id: 'budget-4', label: '50,000 or more', value: '50,000 or more' },
                  { id: 'budget-5', label: 'I would rather talk first', value: 'I would rather talk first' }
                ]
              },
              { label: 'Your brief', name: 'brief', type: 'textarea', required: true, hint: 'Who you are, what you need, what is not working now. A few lines is fine, and links are welcome.' }
            ],
            endpoint: '',
            accessKey: '',
            formName: 'brief',
            directHeading: 'Stuck on the brief? Answer these three',
            details: [
              { label: '', value: 'What do people get wrong about you?', link: NO_LINK },
              { label: '', value: 'What should they say instead?', link: NO_LINK },
              { label: '', value: 'What forces the date?', link: NO_LINK },
              { label: 'Or write directly', value: 'hello@example.com', link: EMAIL }
            ],
            actionNote: 'Maya or Tomas reads every brief and replies within three working days.',
            privacyNotice: notice('We use your brief to discuss the project and reply.'),
            submitLabel: 'Send the brief',
            successMessage: 'Thank you. Your brief has reached us. Maya or Tomas will read it and reply within three working days, either with questions or with a suggested first call.',
            errorMessage: 'We could not confirm that your brief arrived. Try again in a moment, or email it to us.'
          },
          { variant: { layout: 'marks' } }
        ),
        b.place('faq.list', {
          eyebrow: '',
          heading: 'Questions we are usually asked.',
          lead: '',
          items: [
            { question: 'Do I need a budget in mind?', answer: 'No. The budget field is optional. If you give a range we can suggest a scope that fits it; if you do not, we will ask in the first call.' },
            { question: 'What happens after I send this?', answer: 'One of us reads it and replies within three working days, with questions or a suggested first call. The first conversation is for finding out whether we are the right studio for you, and whether you are the right client for us.' },
            { question: 'Can I send files or a presentation?', answer: 'Send a link in the brief. The form does not take attachments, and a link is enough for us to see what you have now.' },
            { question: 'We have no brief, only a feeling that something is off.', answer: 'That is a brief. Describe what is not working and who it is not working for, and we will start there.' }
          ]
        })
      ]),
      // A working proof, colour references, a handover sheet and a live index of details from the project files.
      kitPage({
        key: 'proofs', title: 'Proof room', route: '/proofs/',
        description: 'How {siteName} tests an identity on a shutter, a sign or a bag, and what goes in the handover.'
      }, (b) => {
        const index = b.place('portfolio.index', {
          eyebrow: 'Case studies', heading: 'Out in the street', items: [], initialItem: 2,
          lead: 'The details behind our demonstration projects, from a doorway to a paper bag.'
        }, { variant: { side: 'end', shape: 'square' } });
        Object.assign(b.nodes[index], {
          listSources: {
            items: {
              query: { collectionId: 'projects', limit: 12, sort: [{ field: 'publishedAt', direction: 'desc' }] },
              fields: { title: 'title', discipline: 'categories', date: 'field.year', image: 'field.detail', link: 'entryLink' }
            }
          }
        });
        return [
          b.place('media.compare', {
            eyebrow: 'Proof room', heading: 'Will it work on a shutter?', headingLevel: 'h1',
            lead: 'A wheel drawn flat is a circle. Spray it across a ribbed door and the spokes start to wobble. We took the first Lowtide drawing down to the workshop.',
            firstImage: sampleImage('fs-lowtide-mark'), firstLabel: 'The drawing',
            firstNote: 'The gaps hold the stencil together.',
            secondImage: sampleImage('fs-lowtide-detail'), secondLabel: 'The shutter',
            secondNote: 'The wheel has to read from the other side of the road.'
          }, { variant: { layout: 'pair', shape: 'square' }, overrides: { heading: { base: { textStyle: tok('text.h1') } } } }),
          lowtideColours(b),
          b.place('portfolio.brief', {
            eyebrow: 'Handover', heading: 'Leave the stencil with the shop.',
            lead: 'A few winters from now someone will have to repaint that door.',
            body: [
              'We cut a spare, wrote the colour on the back and went through the job with the mechanic who opens up on Saturdays. The same drawing goes in the folder for the printer who makes the repair tags.',
              'Before the last meeting we ask someone new to the project to find the right file. If we have to point, we change the name.'
            ],
            items: [
              { label: 'At the workshop', value: 'Full-size stencil with a centre line' },
              { label: 'For the printer', value: 'One-colour artwork at tag size' },
              { label: 'On the shared drive', value: 'Master drawing, colour reference and a photograph of the first coat' },
              { label: 'With the team', value: 'A session on fitting the stencil' }
            ]
          }, { variant: { tone: 'inverse', layout: 'margin' } }),
          index,
          b.place('blog.featured', {
            eyebrow: 'From the journal', collection: '@collection:journal', readMoreLabel: 'Read the note',
            showDate: true, showAuthor: true, showReadMore: true
          }, { variant: { layout: 'image-left', panel: 'paper', tone: 'muted' } }),
          b.place('cta.banner', {
            eyebrow: 'Your project', heading: 'What will your mark go on?', lead: '',
            primaryLabel: 'Send a brief', primaryLink: pageLink('start'), secondaryLabel: ''
          }, { variant: { layout: 'strip' }, overrides: { root: { base: { paddingBlock: '0' } } } })
        ];
      }),
      ...utilityPages(EMAIL.target,
        'We use your name, email, timing and outline to check availability and prepare for a first call. Please leave confidential client documents out of the form.')
    ],
    collections: [
      {
        key: 'projects',
        settings: {
          name: 'Work',
          singularName: 'Project',
          route: '/work/',
          kind: 'editorial',
          description: 'Selected projects by {siteName}: the brief, the thinking and what was made. Demonstration projects for fictional clients.',
          taxonomies: {
            categories: {
              label: 'Disciplines',
              terms: {
                strategy: { label: 'Strategy' },
                identity: { label: 'Identity' },
                packaging: { label: 'Packaging' },
                wayfinding: { label: 'Wayfinding' },
                print: { label: 'Print' },
                guidelines: { label: 'Guidelines' }
              }
            }
          },
          fields: {
            clientLabel: { type: 'string', label: 'Client', default: '', description: 'The client, or a demonstration label for a fictional one.' },
            sector: { type: 'string', label: 'Sector', default: '' },
            year: { type: 'string', label: 'Year', default: '' },
            credits: { type: 'richtext', label: 'Credits (optional)', default: [], description: 'Who else made it, a line each: the photographer, the printer, the signwriter. A name can be a link. They stand under the client on the case study. Left empty, nothing shows.' },
            brief: { type: 'string', label: 'The brief', default: '', multiline: true, description: 'What was asked, in a sentence or two. It opens the text.' },
            approach: { type: 'string', label: 'Approach', default: '', multiline: true, description: 'The idea, in a sentence. It stands under the name, beside the mark.' },
            outcome: {
              type: 'string',
              label: 'Outcome (optional)',
              default: '',
              multiline: true,
              description: 'What the work came to, in your own words. Leave it empty and the section is left out. Add only what you can stand behind.'
            },
            mark: { type: 'image', label: 'The mark (optional)', default: { assetId: null, alt: '' }, description: 'The mark alone on the client’s own colour, as a square. It opens the case study at three sizes.' },
            wholeMark: { type: 'boolean', label: 'Show the whole mark', default: false, description: 'For a wordmark, or any mark that is not square. On Home, Work and the case study it stands whole on a quiet square, instead of being cropped to fill it.' },
            made: { type: 'image', label: 'The mark on its surface (optional)', default: { assetId: null, alt: '' }, description: 'The mark printed, painted or cut on the thing it was made for, as a square. It takes the place of the largest of the three.' },
            detail: { type: 'image', label: 'Detail picture', default: { assetId: null, alt: '' }, description: 'A second picture of the work in use, shown across the page under the mark.' },
            detailCaption: { type: 'string', label: 'Detail caption', default: '' },
            process: { type: 'image', label: 'Process picture (optional)', default: { assetId: null, alt: '' }, description: 'Sketches, studies or working shown beside the finished piece.' },
            processCaption: { type: 'string', label: 'Process caption', default: '' },
            gallery: { type: 'gallery', label: 'More pictures (optional)', default: [] }
          },
          browse: { filters: ['terms.categories'] },
          authorArchives: false,
          rss: false,
          pageSize: 12
        },
        entryLayout: 'branding-agency-case',
        archiveLayout: 'branding-agency-work',
        inMenu: true,
        entries: [
          {
            title: 'Kettle & Fold',
            slug: 'kettle-and-fold',
            publishedAt: '2026-09-18',
            draft: false,
            authors: [{ credit: 'Maya Lindqvist' }],
            excerpt: 'An identity and packaging system for a neighbourhood bakery, drawn from the fold of a paper bag.',
            featuredImage: sampleRef('fs-kettle-cover'),
            terms: { categories: ['identity', 'packaging'] },
            values: {
              clientLabel: 'Kettle & Fold, a bakery (demonstration client)',
              sector: 'Food and drink',
              year: '2026',
              brief: 'It had good bread, a queue out of the door on Saturdays and a sign nobody could read from across the street.',
              approach: 'The bakers gave us the shape when they closed the bag.',
              mark: sampleImage('fs-kettle-mark'),
              made: sampleImage('fs-kettle-made'),
              detail: sampleImage('fs-kettle-detail')
            },
            body: [
              '## A fold anyone can make',
              'The bakers close every bag with the same quick double crease. Folded once more, that crease is the mark: an upright and two leaves, the shop’s initial, cut from a single piece of card.',
              'It works as a stamp, so a new bag needs no printer. One quarter circle of violet or lime goes in a bottom corner, and nothing else is allowed on the paper.'
            ].join('\n\n')
          },
          {
            title: 'Marrow Health Co-op',
            slug: 'marrow-health-co-op',
            publishedAt: '2026-07-30',
            draft: false,
            authors: [{ credit: 'Tomas Adeyemi' }],
            excerpt: 'A calm identity and a set of pictograms for a health co-operative that people read in a hurry.',
            featuredImage: sampleRef('fs-marrow-cover'),
            terms: { categories: ['strategy', 'identity', 'wayfinding'] },
            values: {
              clientLabel: 'Marrow Health Co-op, a community health co-operative (demonstration client)',
              sector: 'Community health',
              year: '2026',
              brief: 'A health co-operative was opening in a converted shop, for people who read in a hurry or in a second language.',
              approach: 'Three circles, for a place its members own together.',
              mark: sampleImage('fs-marrow-mark'),
              made: sampleImage('fs-marrow-made'),
              detail: sampleImage('fs-marrow-detail')
            },
            body: [
              '## Tested in the corridor',
              'Staff and members told us what made them nervous in a health building: not knowing where to go, and feeling like a number. So the first things drawn were the signs.',
              'Every pictogram went up in the corridor on paper. If someone had to ask what it meant, it was redrawn. The rules for adding one fit on a page, so the set can grow without us.'
            ].join('\n\n')
          },
          {
            title: 'Lowtide Cycles',
            slug: 'lowtide-cycles',
            publishedAt: '2026-05-12',
            draft: false,
            authors: [{ credit: 'Maya Lindqvist' }],
            excerpt: 'A stencil identity for a bicycle repair collective, made to be painted on a shutter and printed on a tag.',
            featuredImage: sampleRef('fs-lowtide-cover'),
            terms: { categories: ['identity', 'print'] },
            values: {
              clientLabel: 'Lowtide Cycles, a repair collective (demonstration client)',
              sector: 'Retail and repair',
              year: '2025',
              brief: 'A repair collective in a lock-up by the water needed one mark for a shutter, an apron and a repair tag.',
              approach: 'Half a wheel above the water, to be read from across the road.',
              mark: sampleImage('fs-lowtide-mark'),
              made: sampleImage('fs-lowtide-made'),
              detail: sampleImage('fs-lowtide-detail')
            },
            body: [
              '## Orange by the can',
              'The shutter came first, with a ladder and a roll of lining paper. The mark is cut as one stencil, and the bridges that hold it together stay in the drawing.',
              'Orange is the only colour, and it is a standard spray paint, so repainting the shutter every other winter is an afternoon’s work. The same stencil prints the tags.'
            ].join('\n\n')
          },
          {
            title: 'Orchard Row',
            slug: 'orchard-row',
            publishedAt: '2026-03-04',
            draft: false,
            authors: [{ credit: 'Tomas Adeyemi' }, { credit: 'Maya Lindqvist' }],
            excerpt: 'Door plates, letters and an annual report for a housing association, brought into one plain voice.',
            featuredImage: sampleRef('fs-orchard-cover'),
            terms: { categories: ['strategy', 'identity', 'print', 'guidelines'] },
            values: {
              clientLabel: 'Orchard Row, a housing association (demonstration client)',
              sector: 'Housing',
              year: '2025',
              brief: 'A housing association sent letters from four templates and bought door plates from three suppliers.',
              approach: 'The houses on the door belong on the post that comes through it.',
              mark: sampleImage('fs-orchard-mark'),
              made: sampleImage('fs-orchard-made'),
              detail: sampleImage('fs-orchard-detail')
            },
            body: [
              '## From the door to the desk',
              'The door plate came first and set everything else: three houses in a row, one plain numeral, two colours.',
              'Then the letters. With the housing officers who send them, each notice was rewritten around what happens, when, and who to call. The team edits the templates itself, and any supplier can quote for the plates.'
            ].join('\n\n')
          }
        ]
      },
      {
        key: 'services',
        settings: {
          name: 'Services',
          singularName: 'Service',
          route: '/services/',
          kind: 'editorial',
          description: 'What {siteName} does: brand strategy, identity and visual system, and guidelines and rollout.',
          fields: {
            scope: { type: 'string', label: 'Scope', default: '', multiline: true, description: 'What the service covers, in a sentence or two.' },
            deliverables: { type: 'richtext', label: 'What you receive', default: [], description: 'A short list of what the client receives at the end.' },
            bestFor: { type: 'string', label: 'Best for', default: '', multiline: true },
            timescale: { type: 'string', label: 'Timescale', default: '' },
            sampleHeading: { type: 'string', label: 'Example: its headline', default: '', description: 'A line from something this service made, set large on the service’s page and on its sheet on the Services index. With no headline or picture there is no example: both show the service’s featured image, and with none its sheet sets the name and summary on the solid colour.' },
            sampleText: { type: 'richtext', label: 'Example: its text', default: [], description: 'Shown under the example’s headline on the service’s page only.' },
            sampleImage: { type: 'image', label: 'Example: its picture', default: { assetId: null, alt: '' }, description: 'Shown on the service’s page and on its sheet on the Services index, in place of the service’s featured image.' },
            sampleCredit: { type: 'string', label: 'Example: whose it is', default: '', description: 'Shown under the example on the service’s page only. It needs a headline or a picture to stand under.' }
          },
          authorArchives: false,
          rss: false,
          pageSize: 12
        },
        entryLayout: 'branding-agency-service',
        archiveLayout: 'branding-agency-services',
        inMenu: true,
        entries: [
          {
            title: 'Brand strategy',
            slug: 'brand-strategy',
            publishedAt: '2026-02-03',
            draft: false,
            excerpt: 'Who you are for, what you offer and how you sound, on one page you can agree before anything is drawn.',
            featuredImage: sampleRef('fs-process'),
            values: {
              sampleHeading: 'Bread for the neighbourhood.',
              sampleText: ['For people who buy their bread on the way home.', 'We sound warm, quick and a little messy. We say what came out of the oven this morning. We never say “artisan”.'].join('\n\n'),
              sampleCredit: 'Made for Kettle & Fold, a fictional bakery. It is the example on all three services.',
              scope: 'Interviews with your team and, where you can arrange it, your customers; a review of what exists; a positioning workshop; and one written page of positioning and voice.',
              deliverables: [
                '- A one-page positioning: audience, offer and difference',
                '- A voice guide, with examples of what we would and would not say',
                '- A short report of what we heard in the interviews',
                '- A recommended scope for the identity work, if you want it'
              ].join('\n'),
              bestFor: 'Organisations whose look no longer matches what they do, or that are about to change what they do.',
              timescale: 'Usually four to six weeks.'
            },
            body: [
              '## Listening first',
              'We interview the people who know the organisation best, and where possible the people it is for. We ask what you do, who for, and what you would be embarrassed to be mistaken for.',
              '## One page, agreed',
              'What we heard becomes a single page: who you serve, what you offer, what makes it different and how you sound. We read it back to you until it is right, and nothing is drawn until you have agreed it.'
            ].join('\n\n')
          },
          {
            title: 'Identity and visual system',
            slug: 'identity-and-visual-system',
            publishedAt: '2026-02-02',
            draft: false,
            excerpt: 'A mark, type, colour and a first set of applications, drawn together and tested on real things.',
            featuredImage: sampleRef('fs-wall'),
            values: {
              sampleImage: sampleImage('fs-kettle-cover'),
              sampleCredit: 'Made for Kettle & Fold, a fictional bakery. It is the example on all three services.',
              scope: 'Marks and wordmarks, typefaces, colour, layout rules and a first set of applications on the things you will use most: signs, packaging, print or screens.',
              deliverables: [
                '- A mark and wordmark in every format you need',
                '- Typefaces, with licences sorted out',
                '- A colour palette checked for print and for contrast on screen',
                '- Three to five applications designed in full',
                '- Working files, organised and named'
              ].join('\n'),
              bestFor: 'Organisations that know who they are and need to look the part, or whose current look has aged out from under them.',
              timescale: 'Usually six to ten weeks.'
            },
            body: [
              '## Drawn on real things',
              'We do not show marks floating on white. Every option is drawn on the things you will actually make: a door, a bag, a leaflet, a screen. If it only works on a slide, it does not work.',
              '## Fewer, better choices',
              'We would rather give you one typeface and one colour that mean something than a palette of eight. The system is built to be used by people who are not designers, on a busy Tuesday.'
            ].join('\n\n')
          },
          {
            title: 'Guidelines and rollout',
            slug: 'guidelines-and-rollout',
            publishedAt: '2026-02-01',
            draft: false,
            excerpt: 'Rules short enough to be read, files organised for whoever inherits them, and a session to get your team using them.',
            featuredImage: sampleRef('fs-orchard-cover'),
            values: {
              sampleHeading: 'One quarter circle on each bag.',
              sampleText: ['Violet on paper bags, lime on boxes. Always in a bottom corner.', 'Print the mark in brown, and keep it clear of the fold.'].join('\n\n'),
              sampleImage: sampleImage('fs-kettle-detail'),
              sampleCredit: 'Made for Kettle & Fold, a fictional bakery. It is the example on all three services.',
              scope: 'A guidelines document sized to your organisation, templates for the things you make every week, and a working session with the people who will use them.',
              deliverables: [
                '- Guidelines in a form your team will open, not a hundred-page PDF',
                '- Templates for documents, presentations and social posts',
                '- A file library, named and organised',
                '- A working session with your team, in person or on a call'
              ].join('\n'),
              bestFor: 'Organisations that already have an identity and are losing it on the way to paper, screens and signs.',
              timescale: 'Usually three to five weeks.'
            },
            body: [
              '## Short on purpose',
              'Guidelines are only useful if people open them. Ours run to a few pages and lead with what to do, not what to avoid. Anything that needs more detail goes in a template, where it is used.',
              '## A session, not a handover email',
              'We run a working session with the people who will use the system, and leave when someone who was not in the project has made something with it. That is how we know it is finished.'
            ].join('\n\n')
          }
        ]
      },
      journal('Studio notes from {siteName} on drawing a mark, finding the words and testing both in use.', [
        {
          title: 'Leave room for the second fold',
          author: 'Maya Lindqvist', date: '2026-11-16', subject: 'Print', picture: 'fs-kettle-detail',
          excerpt: 'The first batch of bakery bags looked lovely laid flat. Then someone put a loaf in one.',
          body: [
            'The top of the K vanished. A small loaf needs a surprisingly deep fold to hold it still on the way home. Our proof, folded round the largest loaf in the shop, had missed that.',
            '## A pencil line on the counter',
            'We stood beside the till with a pencil and a stack of plain bags. For each order the baker marked the bottom of the second crease. By the end of the morning there was a dark band across the paper, a good thumb wider than we had allowed.',
            'That band is the first thing on the artwork now. The printer can turn it off. We leave it on when we send a file to the next person drawing a bag.'
          ]
        },
        {
          title: 'A sign you see on the way out',
          author: 'Tomas Adeyemi', date: '2026-09-02', subject: 'Wayfinding', picture: 'fs-marrow-detail',
          excerpt: 'We walked the corridor at Marrow both ways. At the far end, the language changed.',
          body: [
            'From the street everyone could point to reception. From a consulting room, people kept asking for the desk where they could book again. We had put a sign for reception behind them, above a door that was usually open.',
            '## Listen for the verb',
            'I keep a sheet of paper folded down the middle on walks like this. On one side I write the names from the plan. On the other I write what people say they need to do.',
            'On this walk, “book again” got a line of its own. We taped a paper sign to the wall opposite the door and walked the route once more.'
          ]
        },
        {
          title: 'Keep the little bridges',
          author: 'Maya Lindqvist', date: '2026-06-08', subject: 'Artwork', picture: 'fs-lowtide-detail',
          excerpt: 'A wheel, a shutter and the small cuts that hold a stencil together.',
          body: [
            'Cut a wheel out of card and the space between the spokes lands on the floor. A stencil needs bridges, the short uncut lengths that join an island of card to the rest of the sheet.',
            'We tried hiding them in the ribs of the Lowtide shutter. It worked until we printed a repair ticket. On the ticket the gaps looked like an accident.',
            '## A second job for the gaps',
            'We lined the cuts up with the waterline running through the wheel. Now the eye finishes the shape on either side of it. We kept those gaps in the drawing for the website too.'
          ]
        }
      ])
    ]
  },
  {
    header: (b) => [b.place('shell.header', { siteName: '{siteName}', ctaLabel: 'Start a project', ctaLink: pageLink('start') })],
    footer: (b) => [
      b.place('shell.footer', {
        legal: footerLinks(),
        siteName: '{siteName}',
        tagline: 'Brand strategy and identity for organisations with something to say.',
        contactHeading: 'Contact',
        contact: [
          { label: 'hello@example.com', link: EMAIL },
          { label: 'Start a project', link: pageLink('start') }
        ],
        copyright: '© {year} {siteName}.'
      })
    ]
  }
);
