/**
 * The Consultant kit: Northline Advisory, a small advisory practice for owner-led and mid-sized businesses.
 *
 * Route plan
 *   /                    Home                  static page (kit page `home`)
 *   /services/           Services index        collection `services` (archive layout consultant-service-archive)
 *   /services/<slug>/    Service detail        collection `services` (entry layout consultant-service-entry)
 *   /approach/           Approach              static page (`approach`)
 *   /case-studies/       Case studies index    collection `case-studies` (archive layout consultant-case-archive)
 *   /case-studies/<slug>/ Case study detail    collection `case-studies` (entry layout consultant-case-entry)
 *   /about/              About                 static page (`about`), the practice
 *   /team/               Team                  static page (`team`), links to #nadia-okafor and #tom-ashby
 *   /faqs/               FAQs                  static page (`faqs`), with a sample brief at #fees
 *   /contact/            Contact               static page (`contact`), the enquiry form
 *   /privacy/            Privacy               static page (`privacy`), footer only
 *
 * The header groups FAQs under Approach and Team under About. The footer adds Privacy. Home links to
 * the two profiles, the collection indexes and a first conversation. Service and case pages lead on to Contact.
 *
 * Sample entries are illustrative: a fictional practice, services described by scope, case studies described by the
 * situation and the work, with no figures, clients or endorsements.
 */
import { privacyNotice, privacyPage } from './privacy';
import type { SiteKit } from '@catalogue/content';
import type { ContentBuilder } from '@catalogue/content-dsl';
import { collectionLink, kitPage, pageLink, sampleImage, sampleRef, siteKit } from '@catalogue/content-dsl';
import { connect, entry, keptRows, known } from './entries';
import { pictureOverForm } from './openings';
import { tok } from '@catalogue/dsl';

const responsibility = (label: string) => ({
  type: 'enum',
  label,
  default: 'none',
  options: [
    { value: 'decides', label: 'Decides' },
    { value: 'asked', label: 'Asked first' },
    { value: 'none', label: 'Not involved' }
  ]
});

const SERVICE_FIELDS = {
  question: { type: 'string', label: 'Question on other service pages' },
  example: { type: 'string', label: 'Example firm and situation' },
  decisions: {
    type: 'list',
    label: 'Who can say yes?',
    description: 'Choose one person to decide each question and anyone they need to ask first.',
    itemLabel: 'Decision',
    titleField: 'decision',
    fields: {
      decision: { type: 'string', label: 'Decision', required: true },
      owner: responsibility('Owner'),
      sales: responsibility('Sales'),
      operations: responsibility('Operations')
    }
  },
  observation: { type: 'string', label: 'What to notice in the example', multiline: true },
  facts: {
    type: 'list',
    label: 'At a glance',
    itemLabel: 'Fact',
    titleField: 'label',
    fields: { label: { type: 'string', label: 'Label', required: true }, value: { type: 'string', label: 'Value' } }
  },
  deliverables: {
    type: 'list',
    label: 'What the client receives',
    itemLabel: 'Deliverable',
    titleField: 'title',
    fields: { title: { type: 'string', label: 'Title' }, detail: { type: 'string', label: 'Detail', multiline: true } }
  }
};

const CASE_FIELDS = {
  sector: { type: 'string', label: 'Sector' },
  moment: { type: 'image', label: 'The thing that happened', default: { assetId: null, alt: '' }, description: 'A wide picture that opens the case study.' },
  happened: { type: 'string', label: 'What happened, in a sentence', default: '', description: 'Set large under the picture.' },
  facts: {
    type: 'list',
    label: 'The engagement',
    itemLabel: 'Fact',
    titleField: 'label',
    fields: { label: { type: 'string', label: 'Label', required: true }, value: { type: 'string', label: 'Value' } }
  },
  changes: {
    type: 'list',
    label: 'What changed',
    itemLabel: 'Change',
    titleField: 'what',
    fields: {
      what: { type: 'string', label: 'What it concerns', required: true },
      before: { type: 'string', label: 'How it was', multiline: true },
      after: { type: 'string', label: 'How it runs now', multiline: true }
    }
  }
};

const COLUMN = { layout: 'stack', width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto' };

/** The paint in the two pictures of the queue, so it belongs to them and not to the look. */
const WALL = '#2B474F';

const WALL_WORDS = 'grid-column: 1; grid-row: 1; align-self: start; display: grid; gap: 1rem; width: 60vw; padding-block: 7vw 3vw; padding-inline-start: max(var(--so-container-gutter), calc((100vw - var(--so-container-content)) / 2))';

/** What the firm is called in for, in one look: everybody with a quote, waiting at one door. Then the same wall afterwards. */
function theQueue(b: ContentBuilder): string[] {
  // Full width, with a child laid over it. Both crops hold the door's end, so the lettering is placed from that end in shares of the window.
  const wall = (id: string, picture: string, name: string, over: string, shape = '12/5') =>
    b.el(id, 'div', { name, styles: { base: { background: WALL, position: 'relative', customCss: 'display: grid; grid-template-columns: minmax(0, 1fr); overflow: hidden' } } }, [
      b.image(`${id}-picture`, sampleImage(picture), { name: 'Picture', styles: { base: { width: 'fill', aspectRatio: shape, objectFit: 'cover', objectPosition: '100% 50%', customCss: 'display: block; grid-column: 1; grid-row: 1' }, tablet: { aspectRatio: '12/5' }, desktop: { aspectRatio: '12/5' } } }),
      over
    ]);
  return [
    // The words stand on the wall the queue is leaning on: the same paint, carried on up from the top of the picture.
    b.el('queue', 'section', { name: 'Everybody waits at one door', styles: { base: { background: WALL, color: '#F4F7F6' } } }, [
      b.el('queue-head', 'div', { name: 'Introduction', styles: { base: { customCss: 'display: grid; grid-template-columns: minmax(0, 1fr); overflow: hidden' } } }, [
        b.image('queue-above', { ...sampleImage('queue-above'), decorative: true }, { name: 'The wall above', styles: { base: { width: 'fill', height: '0', objectFit: 'cover', objectPosition: '50% 100%', customCss: 'display: block; grid-column: 1; grid-row: 1; min-height: 100%' } } }),
        b.el('queue-words', 'div', { name: 'Words', styles: { base: { paddingBlockStart: tok('space.lg'), paddingBlockEnd: tok('space.md'), paddingInline: tok('container.gutter'), customCss: 'grid-column: 1; grid-row: 1' }, desktop: { paddingBlockStart: tok('space.xl'), paddingBlockEnd: tok('space.xs') } } }, [
          b.el('queue-column', 'div', { name: 'Introduction', styles: { base: { ...COLUMN, gap: tok('space.md') }, desktop: { layout: 'grid', gridTemplate: 'site', columnGap: tok('grid.gutter'), align: 'end' } } }, [
            b.text('queue-title', 'h1', 'Operations advice for growing businesses', { name: 'Heading', styles: { base: { textStyle: tok('text.display'), customCss: 'text-wrap: balance' }, desktop: { columnSpan: '9', customCss: 'font-size: clamp(3.5rem, 6.4vw, 5.75rem); line-height: 0.98; letter-spacing: -0.035em; text-wrap: balance' } } }),
            b.el('queue-more', 'div', { name: 'Text and action', styles: { base: { layout: 'stack', gap: tok('space.md'), align: 'start' }, desktop: { columnSpan: '3' } } }, [
              b.text('queue-lead', 'p', 'In a growing firm, every quote ends up waiting for one person. We find out why and help the team change it.', { name: 'Lead', styles: { textStyle: tok('text.lead'), maxWidth: '26em', customCss: 'text-wrap: pretty' } }),
              b.link('queue-action', pageLink('contact'), 'Discuss your needs', 'light', { name: 'Action', styles: { background: '#F4F7F6', color: '#0D2B2F', borderColor: '#F4F7F6' } })
            ])
          ])
        ])
      ]),
      wall('queue-wall', 'queue-door', 'The queue',
        // The door plate has its own ink and ground. Without the picture the wall collapses, taking the plate with it.
        b.text('queue-owner', 'p', 'Owner', {
          name: 'Door plate',
          styles: {
            background: '#B98A3D', color: '#081F22', fontWeight: '600',
            position: 'absolute', width: '11.75vw', right: '1.2vw', top: '8.8vw',
            customCss: 'padding-block: 0.6vw; font-size: 3.65vw; line-height: 1.05; letter-spacing: -0.03em; text-align: center; overflow-wrap: anywhere'
          }
        }))
    ]),
    b.el('gone', 'section', { name: 'Afterwards', styles: { base: { background: tok('color.inverse') } } }, [
      wall('gone-wall', 'queue-gone', 'The same wall, afterwards',
        // On the wall where there is room. On a phone the heading stays there and the rest stands under the picture.
        b.el('gone-words', 'div', { name: 'What changed', styles: { base: { customCss: WALL_WORDS }, phone: { customCss: 'display: contents' } } }, [
          b.text('gone-title', 'h2', 'Now only the exceptions wait', { name: 'Heading', styles: { base: { color: '#F4F7F6', fontWeight: '600', customCss: 'font-size: clamp(3rem, 6vw, 5.5rem); line-height: 0.98; letter-spacing: -0.035em; text-wrap: balance' }, tablet: { customCss: 'font-size: 6vw; line-height: 0.98; letter-spacing: -0.035em; text-wrap: balance' }, phone: { customCss: 'grid-column: 1; grid-row: 1; align-self: start; width: 49vw; padding-block: 9vw 7vw; padding-inline-start: var(--so-container-gutter); font-size: 7vw; line-height: 1; letter-spacing: -0.035em; text-wrap: balance' } } }),
          b.el('gone-more', 'div', { name: 'Example', styles: { base: { layout: 'stack', gap: tok('space.sm'), align: 'start', color: '#F4F7F6' }, phone: { background: tok('color.inverse'), color: tok('color.on-inverse'), paddingBlock: tok('space.lg'), paddingInline: tok('container.gutter'), customCss: 'grid-column: 1; grid-row: 2' } } }, [
            b.text('gone-text', 'p', 'At a regional installer, estimators now send quotes themselves, within limits the owner set.', { name: 'What happened', styles: { textStyle: tok('text.lead'), maxWidth: '24em', customCss: 'text-wrap: pretty' } }),
            b.link('gone-link', entry('en_quotes'), 'Read the installer’s story', 'text', { name: 'Quoting case study', icon: 'arrow-right', styles: { customCss: 'color: inherit' } })
          ])
        ]), '1/1')
    ])
  ];
}

/** The whole firm in one drawing: two advisers, a line straight down from each, and the client at the end of both. */
function nobodyInBetween(b: ContentBuilder): string[] {
  const adviser = (id: string, picture: string, name: string, role: string, crop: string) =>
    b.el(id, 'div', { name, styles: { base: { layout: 'stack' } } }, [
      // Decoration to a screen reader: the name is the next thing it reads.
      b.image(`${id}-portrait`, { ...sampleImage(picture), decorative: true }, { name: 'Portrait', styles: { base: { width: 'fill', aspectRatio: '4/5', objectFit: 'cover', objectPosition: crop }, tablet: { aspectRatio: '1/1' }, desktop: { aspectRatio: '3/2' } } }),
      b.el(`${id}-strip`, 'div', { name: 'Straight to you', styles: { base: { customCss: 'display: grid; grid-template-columns: clamp(1.25rem, 6vw, 7rem) minmax(0, 1fr); flex-grow: 1' } } }, [
        // The line, in the colour of the block it runs into.
        b.el(`${id}-line`, 'div', { name: 'Line', styles: { base: { background: tok('color.accent') } } }, []),
        b.el(`${id}-words`, 'div', { name: 'Who it is', styles: { base: { layout: 'stack', paddingBlockStart: tok('space.sm'), paddingBlockEnd: tok('space.xl'), paddingInline: tok('space.sm') }, desktop: { paddingBlockStart: tok('space.md'), paddingBlockEnd: tok('space.2xl'), paddingInline: tok('space.lg') } } }, [
          b.text(`${id}-name`, 'h2', name, { name: 'Name', styles: { textStyle: tok('text.h2'), customCss: 'text-wrap: balance' } }),
          b.text(`${id}-role`, 'p', role, { name: 'Role', styles: { textStyle: tok('text.body'), customCss: 'text-wrap: balance' } })
        ])
      ])
    ]);
  return [
    b.el('between', 'section', { name: 'Nobody in between', styles: { base: { background: tok('color.inverse'), color: tok('color.on-inverse') } } }, [
      b.el('between-head', 'div', { name: 'Introduction', styles: { base: { paddingBlock: tok('space.lg'), paddingInline: tok('container.gutter') }, desktop: { paddingBlock: tok('space.xl') } } }, [
        b.el('between-column', 'div', { name: 'Introduction', styles: { base: { ...COLUMN, gap: tok('space.sm') }, desktop: { layout: 'grid', gridTemplate: 'site', columnGap: tok('grid.gutter'), align: 'end' } } }, [
          b.text('between-title', 'h1', 'Nobody in between', { name: 'Heading', styles: { base: { textStyle: tok('text.display'), customCss: 'text-wrap: balance' }, desktop: { columnSpan: '8' } } }),
          b.text('between-lead', 'p', 'The adviser who scopes your work is the one who does it.', { name: 'Lead', styles: { base: { textStyle: tok('text.lead'), maxWidth: '24em', customCss: 'text-wrap: balance' }, desktop: { columnSpan: '4' } } })
        ])
      ]),
      b.el('between-two', 'div', { name: 'The two advisers', styles: { base: { customCss: 'display: grid; grid-template-columns: repeat(2, minmax(0, 1fr))' } } }, [
        adviser('nadia', 'p-nadia-okafor', 'Nadia Okafor', 'Principal, operations and strategy', '50% 20%'),
        adviser('tom', 'p-tom-ashby', 'Tom Ashby', 'Senior adviser, process and systems', '50% 20%')
      ]),
      b.el('between-you', 'div', { name: 'You', styles: { base: { background: tok('color.accent'), color: tok('color.inverse'), paddingBlock: tok('space.md'), paddingInline: tok('container.gutter') } } }, [
        b.el('between-you-column', 'div', { name: 'You', styles: { base: COLUMN } }, [
          b.text('between-you-word', 'p', 'You', { name: 'You', styles: { fontWeight: '600', customCss: 'font-size: clamp(6rem, 25vw, 22rem); line-height: 0.86; letter-spacing: -0.055em; text-align: center; padding-block-end: 0.06em' } })
        ])
      ])
    ]),
    b.el('why', 'section', { name: 'Why there are two of us', styles: { base: { paddingBlock: tok('space.2xl'), paddingInline: tok('container.gutter') }, desktop: { paddingBlock: tok('space.3xl') } } }, [
      b.el('why-column', 'div', { name: 'Why there are two of us', styles: { base: { ...COLUMN, gap: tok('space.xl') }, desktop: { layout: 'grid', gridTemplate: 'site', columnGap: tok('grid.gutter'), rowGap: tok('space.2xl'), align: 'start' } } }, [
        b.text('why-story', 'p', 'We kept seeing the same thing in the businesses we worked for. The firm grows, its habits do not, and every decision ends up waiting for the owner. We did not want to build a firm like that ourselves.', { name: 'Why', styles: { base: { textStyle: tok('text.h2'), fontWeight: '400', customCss: 'line-height: 1.35; text-wrap: pretty' }, desktop: { columnSpan: '12', maxWidth: '62rem' } } }),
        b.text('why-lead', 'p', 'We keep one name on the brief. That person asks the questions, sits in on the work and takes the findings back to the team to check.', { name: 'The lead adviser', styles: { base: { textStyle: tok('text.lead'), maxWidth: '32em', customCss: 'text-wrap: pretty' }, desktop: { columnSpan: '6' } } }),
        b.text('why-reader', 'p', 'The other adviser reads the plan with fresh eyes. If it takes a phone call to explain what to do on Monday, the plan goes back for another draft.', { name: 'A second reader', styles: { base: { textStyle: tok('text.lead'), maxWidth: '32em', customCss: 'text-wrap: pretty' }, desktop: { columnSpan: '6' } } })
      ])
    ])
  ];
}

/** The four stages by who does what in each, and the last thing the advisers do. */
function thenWeLeave(b: ContentBuilder): string[] {
  const stage = (id: string, title: string, text: string) =>
    b.el(id, 'div', { name: title, styles: { base: { layout: 'stack', gap: tok('space.xs') }, desktop: { layout: 'grid', gridTemplate: 'site', columnGap: tok('grid.gutter'), align: 'start' } } }, [
      b.text(`${id}-title`, 'h3', title, { name: 'Who does what', styles: { base: { textStyle: tok('text.h1'), customCss: 'text-wrap: balance' }, desktop: { columnSpan: '6' } } }),
      b.text(`${id}-text`, 'p', text, { name: 'What happens', styles: { base: { textStyle: tok('text.lead'), maxWidth: '34em', customCss: 'text-wrap: pretty' }, desktop: { columnSpan: '6', customCss: 'padding-block-start: 0.5em; text-wrap: pretty' } } })
    ]);
  return [
    b.el('stages', 'section', { name: 'How the work happens', styles: { base: { paddingBlock: tok('space.2xl'), paddingInline: tok('container.gutter') }, desktop: { paddingBlock: tok('space.3xl') } } }, [
      b.el('stages-column', 'div', { name: 'How the work happens', styles: { base: { ...COLUMN, gap: tok('space.xl') }, desktop: { gap: tok('space.2xl') } } }, [
        b.text('stages-title', 'h2', 'How the work happens', { name: 'Heading', styles: { textStyle: tok('text.lead'), fontWeight: '600' } }),
        stage('stage-talk', 'You talk. We ask.', 'About an hour, usually by video. You describe the problem and what has been tried. We say whether we think an engagement would help. If it would not, we say that too.'),
        stage('stage-brief', 'We write. You approve.', 'A short brief sets out the questions, who we will talk to, how long it will take and what you will receive. We agree what falls outside it too.'),
        stage('stage-work', 'Your people show us.', 'We talk to people at every level, watch the work as it is done and read the documents people actually use. They see the findings first and correct them, so the report holds no surprises.'),
        stage('stage-hand', 'You take it from here.', 'An hour with your leadership team to go through the report, the plan and the working papers. If you want help carrying it out, that is a separate piece of work.')
      ])
    ]),
    b.el('leave', 'section', { name: 'Then we leave', styles: { base: { background: tok('color.accent'), color: tok('color.inverse'), paddingBlock: tok('space.xl'), paddingInline: tok('container.gutter'), overflow: 'hidden' }, desktop: { paddingBlock: tok('space.2xl') } } }, [
      b.el('leave-column', 'div', { name: 'Then we leave', styles: { base: { ...COLUMN, gap: tok('space.lg') } } }, [
        b.text('leave-text', 'p', 'We plan the handover from the first conversation. We write the plan for the people who were out on a job that day. They should be able to pick it up and get started.', { name: 'Text', styles: { textStyle: tok('text.lead'), maxWidth: '32em', customCss: 'text-wrap: pretty' } }),
        // Let the last letter run just past the edge, but give a longer replacement room to wrap.
        b.text('leave-title', 'h2', 'Then we leave', { name: 'Heading', styles: { fontWeight: '600', customCss: 'font-size: calc((100vw - max(var(--so-container-gutter), calc((100vw - var(--so-container-content)) / 2))) / 5.8); line-height: 0.95; letter-spacing: -0.05em; overflow-wrap: anywhere; margin-inline-end: calc(-1 * max(var(--so-container-gutter), (100vw - var(--so-container-content)) / 2) - 4vw)' } })
      ])
    ])
  ];
}

/** The services: the collection's entries, and the rows Home's list of them keeps for when it is disconnected. */
const SERVICES = [
  known('en_model', {
    title: 'Operating model review',
    slug: 'operating-model-review',
    draft: false,
    publishedAt: '2026-09-01',
    excerpt: 'A structured look at how decisions, work and responsibilities move through your business, ending in a clear list of what to change first.',
    featuredImage: sampleRef('service-stamp'),
    values: {
      question: 'Why does every job wait for me?',
      example: 'A 12-person print shop today',
      decisions: [
        { decision: 'Offer 5% off', owner: 'decides', sales: 'asked', operations: 'none' },
        { decision: 'Take a rush job', owner: 'decides', sales: 'asked', operations: 'asked' },
        { decision: 'Approve 4 hours’ overtime', owner: 'decides', sales: 'none', operations: 'asked' },
        { decision: 'Set the run order', owner: 'none', sales: 'asked', operations: 'decides' },
        { decision: 'Lease a second press', owner: 'decides', sales: 'asked', operations: 'asked' }
      ],
      observation: 'A 5% discount needs the same signature as a new press.',
      facts: [
        { label: 'For', value: 'Owners whose firms have outgrown the original set-up' },
        { label: 'First', value: 'A conversation and a written brief' },
        { label: 'Time', value: 'Three to six weeks with your team' },
        { label: 'Work', value: 'Interviews, observation and working sessions' }
      ],
      deliverables: [
        { title: 'Map of the work', detail: 'One page showing who does what and who decides. Your team checks it.' },
        { title: 'Findings', detail: 'What works, what gets stuck and the evidence for each finding.' },
        { title: 'Change plan', detail: 'What to change first, who takes it on, the effort and the likely effect.' },
        { title: 'Agreed actions', detail: 'The decisions your leadership team makes at the final working session.' }
      ]
    },
    body: [
      '## Who is waiting for whom?',
      'The firm has grown. Two or three people still make most decisions. The same problems keep coming back under different names and nobody is quite sure whose job it is to fix them.',
      'Before you hire, reorganize or buy another tool, we take an outside look at how the firm runs.',
      '## Which decisions need you?',
      'We agree a short brief covering the questions, the people to talk to and what you’ll see at the end. Over three to six weeks we speak to people at every level, sit in on decisions and read the papers people actually use. We check our account with them.',
      'We follow the work between teams and tools. Where do people ask permission out of habit? Which meetings, reports and approvals earn their place? Would the same set-up work for the firm you want to run?',
      '## Where do we stop?',
      'We don’t audit the accounts or assess individuals. We only discuss software once we understand the work. If you need legal, tax or technical advice, we’ll say so. You choose the specialist.',
      '## Who makes the changes?',
      'Your leadership team agrees the first moves with us. You keep the working papers and a plan you can carry out yourselves. If you want help putting it into practice, we agree that separately.'
    ].join('\n\n')
  }),
  known('en_growth', {
    title: 'Growth planning',
    slug: 'growth-planning',
    draft: false,
    publishedAt: '2026-09-02',
    excerpt: 'A one-to-three-year plan built from your own numbers, customers and capacity, with the choices and trade-offs written down.',
    featuredImage: sampleRef('service-plant'),
    values: {
      question: 'What can I hand over before we grow?',
      example: 'A print shop planning a second press',
      decisions: [
        { decision: 'Offer 5% off', owner: 'none', sales: 'decides', operations: 'none' },
        { decision: 'Take a rush job', owner: 'none', sales: 'decides', operations: 'asked' },
        { decision: 'Approve 4 hours’ overtime', owner: 'none', sales: 'asked', operations: 'decides' },
        { decision: 'Set the run order', owner: 'none', sales: 'asked', operations: 'decides' },
        { decision: 'Lease a second press', owner: 'decides', sales: 'asked', operations: 'asked' }
      ],
      observation: 'Let Sales agree discounts and rush jobs. Let Operations approve overtime. Keep the decision on the lease.',
      facts: [
        { label: 'For', value: 'Teams with more options than capacity' },
        { label: 'First', value: 'A look at your customers and spare capacity' },
        { label: 'Time', value: 'Working sessions over a few weeks' },
        { label: 'Horizon', value: 'One to three years' }
      ],
      deliverables: [
        { title: 'Options paper', detail: 'What each route needs in people, cash and time. Why you picked one over another.' },
        { title: 'Growth plan', detail: 'Your priorities, what stops to make room and the first 90 days of work.' },
        { title: 'Review dates', detail: 'When to check the plan and what would make you look again sooner.' }
      ]
    },
    body: [
      '## Which work takes priority?',
      'Two services could grow. Both need the same people. Or a customer offers you a contract and you’re unsure whether to say yes. We give your leadership team a common set of facts to decide from.',
      '## What can you afford to take on?',
      'We start with sales records, capacity, customer conversations and the plans still in people’s heads. In working sessions we set out the options and test each against the people and cash you have.',
      '## What will you stop?',
      'We write down a few priorities, what to drop or delay and the first 90 days of work. The whole management team should be able to read the plan and change it.',
      'We flag any figures we can’t verify. We don’t forecast the market or prepare financial projections for lenders or investors.'
    ].join('\n\n')
  }),
  known('en_process', {
    title: 'Process and systems improvement',
    slug: 'process-and-systems',
    draft: false,
    publishedAt: '2026-09-03',
    excerpt: 'Redesigning one process that matters, such as quoting, onboarding or handover, with the people who run it, and helping the team adopt the change.',
    featuredImage: sampleRef('service-knot'),
    values: {
      question: 'Where does a quote get stuck?',
      example: 'A print shop quoting for 500 menus by noon',
      decisions: [
        { decision: 'Move another print run', owner: 'none', sales: 'asked', operations: 'decides' },
        { decision: 'Use a different paper', owner: 'none', sales: 'decides', operations: 'asked' },
        { decision: 'Book a same-day courier', owner: 'none', sales: 'none', operations: 'decides' },
        { decision: 'Waive the rush fee', owner: 'decides', sales: 'asked', operations: 'none' },
        { decision: 'Promise noon delivery', owner: 'none', sales: 'decides', operations: 'asked' }
      ],
      observation: 'Sales can promise noon once Operations checks the press and the courier. Only the owner can waive the fee.',
      facts: [
        { label: 'For', value: 'Two or more teams sharing one process' },
        { label: 'First', value: 'One recent job, step by step, with the people who did it' },
        { label: 'Trial', value: 'The revised process on live work' },
        { label: 'Support', value: 'Briefings and follow-up in the first few weeks' }
      ],
      deliverables: [
        { title: 'Process map', detail: 'The old and new ways of working, drawn with your team.' },
        { title: 'Instructions', detail: 'Enough detail for a new starter to run the job.' },
        { title: 'Team briefing', detail: 'A short session and a page to keep for everyone affected.' }
      ]
    },
    body: [
      '## Where does work stall?',
      'Quotes take too long. Details go missing at handover. Whoever is free shows the new starter the ropes. One process costs you time and goodwill every week, and nobody gets round to fixing it.',
      '## What happens on a real job?',
      'We map the work with the people who do it. Together we change the steps, try them on live work and make adjustments before the team adopts them. Only then do we help you choose or set up the tools to fit.',
      '## Can the next person do it?',
      'A process that only its designer understands won’t last. We write the instructions, run short sessions with the team and stay in touch through the first few weeks.'
    ].join('\n\n')
  })
];

export const CONSULTANT_KIT: SiteKit = siteKit(
  {
    id: 'consultant',
    name: 'Consultant',
    description:
      'An operations consultancy with a queue at the owner’s door. Includes service and case study collections, an approach page, adviser profiles, questions about fees and a project enquiry form.',
    siteTypes: ['business'],
    tags: ['consultant', 'consulting', 'management consulting', 'business adviser', 'strategy', 'operations', 'case studies', 'professional services'],
    sampleSiteName: 'Northline Advisory',
    siteDescription:
      '{siteName} advises owners and leadership teams of small and mid-sized businesses on operations, planning and process.',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: '{siteName} advises owners and leadership teams on how their business runs, what to change and how to make the change stick.' }, (b) => [
        // The kit opens on the problem it is hired for, photographed.
        ...theQueue(b),
        connect(
          b,
          b.place(
            'features.grid',
            { eyebrow: '', heading: 'Where we can help', lead: 'Choose the question closest to yours. Each service has a brief and a handover.', items: keptRows(SERVICES, 'asc', { en_model: 'compass', en_growth: 'trending-up', en_process: 'settings' }) },
            { variant: { layout: 'default' } }
          ),
          { collectionId: 'services', sort: [{ field: 'publishedAt', direction: 'asc' }] },
          { title: 'title', description: 'excerpt', link: 'entryLink' }
        ),
        b.place(
          'logos.strip',
          {
            heading: 'Sectors we work in',
            logos: ['Construction and trades', 'Professional services', 'Creative and design agencies', 'Wholesale and distribution', 'Light manufacturing', 'Health and care providers'].map((name) => ({ name }))
          },
          { variant: { layout: 'wrap', tone: 'muted' } }
        ),
        b.place(
          'team.grid',
          {
            eyebrow: '',
            heading: 'The advisers you’ll meet',
            lead: 'The adviser who takes your first call stays with the job through handover.',
            people: [
              { portrait: sampleImage('p-nadia-okafor'), name: 'Nadia Okafor', role: 'Principal, operations and strategy', bio: 'Nadia helps owners decide what to keep on their desk and what the team can take on.', link: { ...pageLink('team'), anchor: 'nadia-okafor' } },
              { portrait: sampleImage('p-tom-ashby'), name: 'Tom Ashby', role: 'Senior adviser, process and systems', bio: 'Tom follows a job through the business to see where it gets stuck and who can move it on.', link: { ...pageLink('team'), anchor: 'tom-ashby' } }
            ]
          },
          { variant: { tone: 'muted', layout: 'wide' } }
        ),
        b.place(
          'blog.posts',
          { eyebrow: '', heading: 'Inside the work', lead: 'What was going wrong, what we did about it and what the business kept.', collection: 'case-studies', count: 2, columns: '2', showDate: false, showAuthor: false, showReadMore: true, readMoreLabel: 'Read the case study' },
          { variant: { layout: 'grid', tone: 'default' } }
        ),
        b.place('faq.list', {
          eyebrow: 'Questions',
          heading: 'Before you get in touch',
          lead: '',
          items: [
            { question: 'What size of business do you work with?', answer: 'Mostly owner-led firms and mid-sized businesses with a leadership team, where no single person sees every part of the operation. If we think another kind of adviser would serve you better, we will say so.' },
            { question: 'How does an engagement start?', answer: 'With a conversation about the problem. If there is a useful piece of work to do, we write a short brief with the scope, the people involved and what you will receive. Nothing starts until you have approved it.' },
            { question: 'Do you work on site or remotely?', answer: 'Both. Observation and workshops usually happen on site. Interviews, analysis and writing can be done remotely, and some engagements are entirely remote.' }
          ]
        }),
        b.place(
          'cta.banner',
          {
            eyebrow: 'Get in touch',
            heading: 'Start with a conversation',
            lead: 'Tell us where work is getting stuck. We will arrange an hour to talk it through, and tell you at the end of it whether we can help.',
            primaryLabel: 'Discuss your needs',
            primaryLink: pageLink('contact'),
            secondaryLabel: 'Questions before the call',
            secondaryLink: pageLink('faqs'),
            note: 'We reply by email.'
          },
          { variant: { tone: 'close' } }
        )
      ]),
      kitPage({ key: 'approach', title: 'Approach', route: '/approach/', description: 'How a {siteName} engagement runs, from the first conversation to the handover.' }, (b) => [
        // What an engagement is, before how it runs: what each stage takes from the client, and what it leaves with them.
        b.place(
          'hero.split',
          {
            eyebrow: '',
            heading: 'What you bring, and what you keep',
            headingLevel: 'h1',
            lead: 'Four stages. Each one takes a little from you and leaves something you can use without us.',
            primaryLabel: '',
            secondaryLabel: '',
            factsHeading: 'What each stage takes and leaves',
            beforeLabel: 'You bring',
            afterLabel: 'You keep',
            facts: [
              { label: 'Introductory conversation', value: 'The problem, as you see it', after: 'A straight view on it' },
              { label: 'Scope and brief', value: 'The questions you want answered', after: 'A brief you approve' },
              { label: 'Working together', value: 'Your people’s own account of the work', after: 'Findings they have checked' },
              { label: 'Handover', value: 'An hour with your leadership team', after: 'A report, a plan and the working papers' }
            ]
          },
          { variant: { tone: 'muted', panel: 'compare', layout: 'foot' } }
        ),
        ...thenWeLeave(b),
        b.place('cta.banner', { eyebrow: '', heading: 'Ready to talk it through?', lead: 'Tell us what is going on and roughly when you would like help.', primaryLabel: 'Discuss your needs', primaryLink: pageLink('contact'), secondaryLabel: 'How we quote', secondaryLink: { ...pageLink('faqs'), anchor: 'fees' }, note: 'We reply by email.' }, { variant: { tone: 'close' } })
      ]),
      kitPage({ key: 'about', title: 'About', route: '/about/', description: 'The two advisers behind {siteName}, and why the practice works the way it does.' }, (b) => [
        ...nobodyInBetween(b),
        b.place('cta.banner', { eyebrow: '', heading: 'Start with a conversation', lead: 'Tell us about the business and what is getting in its way.', primaryLabel: 'Discuss your needs', primaryLink: pageLink('contact'), secondaryLabel: 'Meet the advisers', secondaryLink: pageLink('team'), note: 'We reply by email.' }, { variant: { tone: 'close' } })
      ]),
      kitPage({ key: 'team', title: 'Team', route: '/team/', description: 'Meet Nadia Okafor and Tom Ashby, the advisers who lead the work at {siteName}.' }, (b) => [
        b.place('intro.page', {
          eyebrow: 'Our team',
          heading: 'Who will lead the work?',
          lead: 'If a decision keeps coming back to your desk, start with Nadia. If a job disappears between two desks, start with Tom.'
        }),
        b.place('team.profile', {
          eyebrow: 'Operations and strategy',
          name: 'Nadia Okafor',
          role: 'Principal',
          portrait: sampleImage('p-nadia-okafor'),
          bio: 'I used to run operations in manufacturing and distribution firms. One question still comes up every week. If the owner is away, who can say yes? I sit down with the people who have to ask and the people who have to answer. We work out which decisions need a second pair of eyes.',
          details: [
            { label: 'Work I lead', value: 'Operating model reviews', link: entry('en_model') },
            { label: 'Planning', value: 'Choosing where to grow', link: entry('en_growth') },
            { label: 'Case study', value: 'Who decides what at a design agency?', link: entry('en_decisions') }
          ]
        }, { anchor: 'nadia-okafor', name: 'Nadia Okafor' }),
        b.place('team.profile', {
          eyebrow: 'Process and systems',
          name: 'Tom Ashby',
          role: 'Senior adviser',
          portrait: sampleImage('p-tom-ashby'),
          bio: 'Show me the last order that went wrong. I follow it from the original enquiry to the final invoice with the people who handled it. There is usually a notebook or a spreadsheet doing a job nobody mentioned. That is often the best place to start.',
          details: [
            { label: 'Work I lead', value: 'Process and systems improvement', link: entry('en_process') },
            { label: 'Bring an example', value: 'A job someone had to enter twice' },
            { label: 'Case study', value: 'How an installer handles quotes', link: entry('en_quotes') }
          ]
        }, { anchor: 'tom-ashby', name: 'Tom Ashby', variant: { layout: 'end', tone: 'muted' } }),
        b.place('cta.banner', {
          eyebrow: '',
          heading: 'A bit of both?',
          lead: 'Tell us what happened last time. Between us we’ll work out who should join the call.',
          primaryLabel: 'Tell us about the job', primaryLink: pageLink('contact'),
          secondaryLabel: 'How we work', secondaryLink: pageLink('approach'), note: ''
        }, { variant: { tone: 'close' } })
      ]),
      kitPage({ key: 'faqs', title: 'FAQs', route: '/faqs/', description: 'What to bring to a first call, how we quote for a piece of work and what happens after handover.' }, (b) => [
        b.place('content.brief', {
          eyebrow: 'Frequently asked questions',
          reference: 'First conversation',
          heading: 'What should I bring to the call?',
          headingLevel: 'h1',
          lead: 'One recent example is enough. Pick a job that took a detour, a quote that sat in a tray or a decision that came back to you twice.',
          facts: [
            { label: 'Allow', value: 'About an hour' },
            { label: 'Who joins', value: 'You and the adviser' },
            { label: 'Paperwork', value: 'None at this stage' }
          ]
        }, { variant: { layout: 'band', size: 'large', tone: 'inverse' } }),
        b.place('faq.list', {
          eyebrow: 'Getting started',
          heading: 'From the call to a brief',
          lead: 'We agree on the question before we plan the work.',
          items: [
            { question: 'What if we disagree about the problem?', answer: 'Tell us both versions. We can start by tracing one job through the business, then ask each person where they would have expected it to go next.' },
            { question: 'Should I send you our figures?', answer: 'Leave names, figures and documents out of the enquiry. If we need records later, we agree which ones and how to share them.' },
            { question: 'Can we start with one department?', answer: 'Yes. We draw a boundary around a single decision or process. We may need to speak to people on either side of it to understand what happens at handover.' },
            { question: 'How much time will you need from us?', answer: 'We name one person to coordinate visits and interviews. We set out who else we need and for how long in the brief, so you can see what it asks of the team before agreeing.' },
            { question: 'What if there is a simpler fix?', answer: 'If one conversation is enough to work out what to try next, we leave it there. We only write a brief when there is a piece of work you want us to do.' }
          ]
        }, { variant: { opening: 'first', layout: 'register' } }),
        b.place('pricing.scope', {
          eyebrow: 'Example scope',
          heading: 'A review of the quoting process',
          lead: 'Suppose quotes keep waiting for the owner. Here is how we would draw the line around that job.',
          feeLabel: 'How we quote',
          fee: 'One fee for the review',
          basis: 'We agree a written price once we know how many teams handle a quote and where they work.',
          includedHeading: 'In the brief',
          included: [
            { text: 'Trace recent quotes with sales and estimating.' },
            { text: 'Agree a limit for sign-off with the owner.' },
            { text: 'Try the new handover on a live job and leave a checklist.' }
          ],
          extrasHeading: 'By separate agreement',
          extras: [
            { text: 'Apply the same process at other branches.' },
            { text: 'Help choose a new quoting system.' }
          ],
          note: 'If the question changes midway, we stop and agree a revised brief and fee with you.'
        }, { anchor: 'fees', variant: { tone: 'muted', layout: 'columns' } }),
        b.place('cta.banner', {
          eyebrow: '', heading: 'What happened on the last job?',
          lead: 'A few lines will do. Leave out customer names and anything confidential.',
          primaryLabel: 'Discuss your needs', primaryLink: pageLink('contact'),
          secondaryLabel: 'Read the case studies', secondaryLink: collectionLink('case-studies'), note: ''
        }, { variant: { tone: 'close' } })
      ]),
      kitPage({ key: 'contact', title: 'Contact', route: '/contact/', description: 'Tell {siteName} what you need help with and roughly when.' }, (b) => [
        pictureOverForm(b, 'calls', 'Everybody’s calls', 'phone-notes'),
        b.place('contact.form', {
          eyebrow: '',
          heading: 'Tell us what is going on',
          headingLevel: 'h1',
          lead: 'As it comes, and roughly when you would like help. Please leave out confidential detail until we have spoken.',
          stepsHeading: '',
          steps: [
            { title: 'One adviser reads it', text: 'The person who would lead the work reads your enquiry and replies by email.' },
            { title: 'An introductory conversation', text: 'We listen to the problem as you see it, and agree whether there is work to do.' },
            { title: 'A written brief', text: 'The questions, the timetable and what you will receive. You approve it before work starts.' }
          ],
          contacts: [
            { icon: 'mail', label: 'Email', value: 'hello@northline.example', link: { type: 'email', target: 'hello@northline.example' } },
            { icon: 'phone', label: 'Phone', value: '+1 555 0148', link: { type: 'tel', target: '+15550148' } }
          ],
          fields: [
            { label: 'Name', name: 'name', type: 'text', required: true },
            { label: 'Work email', name: 'email', type: 'email', required: true },
            { label: 'Organization', name: 'organisation', type: 'text', required: false },
            { label: 'Phone', name: 'phone', type: 'tel', required: false },
            { label: 'What do you need help with?', name: 'need', type: 'textarea', required: true, hint: 'The problem as you see it, and what has been tried.' },
            {
              label: 'Closest area',
              name: 'area',
              type: 'select',
              required: false,
              placeholder: 'Choose one',
              options: [
                { label: 'Operating model review', value: 'operating-model-review' },
                { label: 'Growth planning', value: 'growth-planning' },
                { label: 'Process and systems improvement', value: 'process-and-systems' },
                { label: 'Not sure yet', value: 'not-sure' }
              ]
            },
            {
              label: 'Roughly when would you like to start?',
              name: 'timing',
              type: 'select',
              required: true,
              placeholder: 'Choose one',
              options: [
                { label: 'As soon as possible', value: 'asap' },
                { label: 'In the next few months', value: 'next-months' },
                { label: 'Later this year', value: 'later-this-year' },
                { label: 'Just exploring', value: 'exploring' }
              ]
            }
          ],
          provider: 'endpoint',
          endpoint: '',
          accessKey: '',
          submitLabel: 'Send enquiry',
          whatNext: 'We reply by email.',
          successMessage: 'Thank you. We have your enquiry and will reply by email.',
          errorMessage: 'Your enquiry did not send. Please try again, or email us directly.',
          privacyNotice: privacyNotice('We use your details to respond to this enquiry. Please leave out confidential information.')
        }, { variant: { layout: 'through' } })
      ]),
      privacyPage('hello@northline.example', 'How we use the details you send when you ask about working with us.', [
        { title: 'Your enquiry', body: ['The form asks who you are, how to reach you and what you want to change. It also has space for your organisation, a phone number and an idea of timing. We use your answers to decide who should reply and what to discuss with you.'] },
        { title: 'Before we speak', body: ['An outline is enough. Leave out passwords, identity numbers, financial records and the names of clients or colleagues.'] }
      ])
    ],
    collections: [
      {
        key: 'services',
        settings: {
          name: 'Services',
          singularName: 'Service',
          route: '/services/',
          kind: 'structured',
          hasBody: true,
          pageSize: 24,
          fields: SERVICE_FIELDS as never,
          description: 'The advisory services {siteName} offers: operating model review, growth planning, and process and systems improvement.',
          // The index lists the services in the order the Home page numbers them.
          archiveSort: { field: 'publishedAt', direction: 'asc' }
        },
        entryLayout: 'consultant-service-entry',
        archiveLayout: 'consultant-service-archive',
        inMenu: false,
        entries: SERVICES
      },
      {
        key: 'case-studies',
        settings: {
          name: 'Case studies',
          singularName: 'Case study',
          route: '/case-studies/',
          kind: 'structured',
          hasBody: true,
          pageSize: 24,
          fields: CASE_FIELDS as never,
          description: 'Example engagements of the kind {siteName} takes on: the situation, what we did and what changed.'
        },
        entryLayout: 'consultant-case-entry',
        archiveLayout: 'consultant-case-archive',
        inMenu: false,
        entries: [
          known('en_quotes', {
            title: 'Rebuilding the quoting process for a regional installer',
            slug: 'regional-installer-quoting',
            draft: false,
            publishedAt: '2026-10-12',
            excerpt: 'A regional installation firm was losing days between enquiry and quote. We rebuilt the process around the way its estimators actually worked.',
            featuredImage: sampleRef('case-notebook'),
            values: {
              moment: sampleRef('lost-quote'),
              happened: 'One quote went missing. After that, the owner read them all.',
              sector: 'Construction and trades',
              facts: [
                { label: 'Example client', value: 'A regional heating and ventilation installer' },
                { label: 'Service', value: 'Process and systems improvement' },
                { label: 'Length', value: 'Ten weeks' },
                { label: 'Worked with', value: 'The owner, the estimating team and the office administrator' }
              ],
              changes: [
                { what: 'Prices', before: 'Each estimator kept a spreadsheet of their own, and two could price one job differently', after: 'One set of pricing assumptions for everyone' },
                { what: 'Approval', before: 'The owner approved every quote himself', after: 'The owner sees only the quotes outside agreed limits' },
                { what: 'Enquiries', before: 'Phone, email and a web form, retyped in three places', after: 'One place, and a name against each the same day' }
              ]
            },
            body: [
              '## The situation',
              'The firm installs heating and ventilation systems in commercial buildings. Enquiries arrived by phone, email and a web form, and each estimator kept a personal spreadsheet for pricing. Quotes took longer than customers expected, two estimators priced the same job differently, and the owner approved every quote himself because he did not trust the numbers.',
              '## What we did',
              'We spent the first two weeks shadowing the estimators and the office administrator, following recent enquiries from first contact to sent quote. The map we drew showed three places where information was retyped, and one approval step that existed only because a quote had once been lost.',
              'With the team we then redesigned the process in working sessions. We agreed one set of pricing assumptions, a short checklist for site-visit notes, and clear rules for which quotes the owner needs to see. We trialled the new process on live enquiries for three weeks, and changed the checklist twice after estimators pointed out what it missed.',
              '## What the work produced',
              'One place for enquiries, with a rule that each is assigned the same day. A shared set of pricing assumptions for the estimators, and limits outside which the owner reviews a quote. A checklist for site-visit notes, so the administrator receives information in one consistent form.',
              'Nothing in the process needs new software. If the firm chooses a quoting tool later, the process is written down for the tool to be set up to match.',
              '## What stayed the same',
              'The estimators still make the commercial judgments, and the owner still decides the unusual jobs. We changed the route the information travels, not who is trusted to decide.',
              '## What the team keeps doing',
              'The checklist and pricing assumptions are reviewed together each quarter. When an estimator finds a gap, it is added to the shared version rather than to a private spreadsheet.'
            ].join('\n\n')
          }),
          known('en_decisions', {
            title: 'Agreeing who decides what at a growing design agency',
            slug: 'design-agency-decisions',
            draft: false,
            publishedAt: '2026-09-22',
            excerpt: 'As a design agency grew past its founders, decisions stalled. We helped the leadership team write down who decides what, and how they review.',
            featuredImage: sampleRef('case-keys'),
            values: {
              moment: sampleRef('last-biscuit'),
              happened: 'Everybody waited for somebody else to say yes.',
              sector: 'Creative and design agencies',
              facts: [
                { label: 'Example client', value: 'A design agency' },
                { label: 'Service', value: 'Operating model review' },
                { label: 'Length', value: 'Six weeks' }
              ],
              changes: [
                { what: 'Decisions', before: 'Most things waited for the founders', after: 'A one-page statement of who decides what' },
                { what: 'Project leads', before: 'Unsure how far their own authority went', after: 'Their own decisions, named in writing' },
                { what: 'Approvals', before: 'One to one, whenever a founder was free', after: 'One weekly review for the whole team' }
              ]
            },
            body: [
              '## The situation',
              'The agency had grown from a founding pair into a team with several project leads. The founders were still deciding most things, and projects waited on their calendars. The project leads were unsure how far their own authority went.',
              '## What we did',
              'We interviewed everyone in the leadership team and several project leads, and sat in on a week of project reviews. We then ran two working sessions with the leadership team to set out which decisions belong to whom, and which need two people to agree.',
              '## What the work produced',
              'A one-page statement of who decides what, and a weekly review to replace most of the one-to-one approvals, so the founders keep only the decisions only they can make.'
            ].join('\n\n')
          }),
          {
            title: 'Choosing which service line to grow at a family distributor',
            slug: 'family-distributor-growth',
            draft: false,
            publishedAt: '2026-08-18',
            excerpt: 'A family-owned distributor had three possible directions and capacity for one. We helped the owners compare them and choose.',
            featuredImage: sampleRef('case-switches'),
            values: {
              moment: sampleRef('one-trolley'),
              happened: 'Three good ideas, and hands for one.',
              sector: 'Wholesale and distribution',
              facts: [
                { label: 'Example client', value: 'A family-owned distributor' },
                { label: 'Service', value: 'Growth planning' },
                { label: 'Length', value: 'Eight weeks' }
              ],
              changes: [
                { what: 'The choice', before: 'Three directions, each of them plausible', after: 'One recommended, with the reasons written down' },
                { what: 'The other two', before: 'Open, and raised again by every customer who asked', after: 'Set aside, with dates to look at them again' },
                { what: 'The cost', before: 'Not set out', after: 'What each would ask of staff, stock and cash' }
              ]
            },
            body: [
              '## The situation',
              'The owners had been approached by customers asking for three different things: a wider range, a faster delivery service and a small own-brand line. Each was plausible, and the warehouse team could realistically take on one of them.',
              '## What we did',
              'We worked from the firm’s own records and from conversations with its larger customers. In four working sessions we set out what each direction would ask of staff, stock and cash, and what the firm would have to stop doing to make room.',
              '## What the work produced',
              'A written comparison of the three directions, a recommendation for one, and reasons and dates to revisit the other two, in a form the owners can take to the bank and to the warehouse team.'
            ].join('\n\n')
          }
        ]
      }
    ]
  },
  {
    header: (b) => [
      b.place('shell.header', {
        siteName: '{siteName}',
        links: [
          { label: 'Services', link: collectionLink('services') },
          { label: 'Approach', link: pageLink('approach') },
          { label: 'FAQs and fees', link: pageLink('faqs'), sub: true },
          { label: 'Case studies', link: collectionLink('case-studies') },
          { label: 'About', link: pageLink('about') },
          { label: 'Team', link: pageLink('team'), sub: true }
        ],
        ctaLabel: 'Discuss your needs',
        ctaLink: pageLink('contact'),
        ctaStyle: 'secondary'
      })
    ],
    footer: (b) => [
      b.place('shell.footer', {
        siteName: '{siteName}',
        tagline: 'Operations, planning and process advice for owner-led and mid-sized businesses.',
        linksHeading: 'Work',
        links2Heading: 'Firm',
        links: [
          { label: 'Services', link: collectionLink('services'), column: '1' },
          { label: 'Approach', link: pageLink('approach'), column: '1' },
          { label: 'Case studies', link: collectionLink('case-studies'), column: '1' },
          { label: 'FAQs and fees', link: pageLink('faqs'), column: '1' },
          { label: 'About', link: pageLink('about'), column: '2' },
          { label: 'Team', link: pageLink('team'), column: '2' },
          { label: 'Contact', link: pageLink('contact'), column: '2' }
        ],
        contactHeading: 'Contact',
        contact: [
          { term: 'Email', label: 'hello@northline.example', link: { type: 'email', target: 'hello@northline.example' } },
          { term: 'Phone', label: '+1 555 0148', link: { type: 'tel', target: '+15550148' } }
        ],
        copyright: '© {year} {siteName}.',
        legal: [{ label: 'Privacy', link: pageLink('privacy') }]
      })
    ]
  }
);
