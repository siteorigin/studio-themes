/**
 * The SaaS product kit: a site for a team software product, shown with Taskline, an invented project board.
 *
 * Route plan: Home `/`, Features `/features/` (a page listing the Feature collection, whose entries are pages at
 * `/feature/<slug>/`), Pricing `/pricing/`, Workflows `/workflows/` (written examples, whose entries are pages at
 * `/workflow/<slug>/`), FAQs `/faq/` and Contact `/contact/`. The Features and Workflows pages are ordinary pages, so
 * the design above their lists is the kit's; the collections have entry pages and no archive of their own.
 *
 * Nothing here is proof: no customers, ratings or counts. Prices are placeholders to be replaced with the owner's own.
 */
import type { SiteKit } from '@catalogue/content';
import { kitPage, pageLink, sampleImage, sampleRef, siteKit, type ContentBuilder } from '@catalogue/content-dsl';
import { tok } from '@catalogue/dsl';
import type { StyleProps } from '@shared/types';
import { linked, paragraphs } from '../rich';
import { contactForm } from './shared';

const FEATURES = '@collection:features';
const WORKFLOWS = '@collection:workflows';
const NO_LINK = { type: 'none', target: '' };
const DESCRIPTION = '{siteName} keeps your team’s tasks, owners and dates on one board, with a timeline, reviews and a weekly summary.';
const onStage = { variant: { tone: 'stage' } };
const muted = { variant: { tone: 'muted' } };
const stage = { variant: { tone: 'stage', frame: 'panel' } };

/** Where the sign-up actions go: placeholders on example.com that the owner replaces with the product's own sign-up and
 * trial pages. Talk to us goes to the Contact page. */
const SIGNUP = { type: 'url', target: 'https://example.com/taskline/signup' };
const TRIAL = { type: 'url', target: 'https://example.com/taskline/trial' };

/**
 * Home, Pricing and the FAQ draw their prices from the same rates. Each paid plan lists
 * its monthly rate under both billing schedules. The comparison covers the differences.
 */
const PLANS = [
  { name: 'Starter', monthly: '$0', annual: '$0', description: 'For a team of up to five getting its first projects in order.', badge: '', actionLabel: 'Start free', actionLink: SIGNUP },
  { name: 'Team', monthly: '$12', annual: '$9', description: 'For teams that plan ahead and review each other’s work.', badge: 'Recommended', actionLabel: 'Start 14-day trial', actionLink: TRIAL },
  { name: 'Business', monthly: '$24', annual: '$18', description: 'For organisations that need control over who sees what.', badge: '', actionLabel: 'Talk to us', actionLink: pageLink('contact') }
];
type Plan = (typeof PLANS)[number];
const STARTER_LIMIT = 5;
const FREE_NOTE = `free for up to ${STARTER_LIMIT} members`;
const free = (p: Plan) => p.monthly === '$0';
const amount = (price: string) => Number(price.replace(/[^0-9.]/g, ''));
/** A year of a paid plan, per member, from its yearly rate: $9 a month is $108 a year. */
const perYear = (p: Plan) => `$${amount(p.annual) * 12}`;
/** What billing yearly saves on each paid plan ($9 instead of $12 is 25% less), said once when they agree. */
const [, TEAM, BUSINESS] = PLANS;
const savings = [...new Set(PLANS.filter((p) => !free(p)).map((p) => Math.round((1 - amount(p.annual) / amount(p.monthly)) * 100)))];
const SAVING = savings.length === 1 ? `${savings[0]}% less` : `up to ${Math.max(...savings)}% less`;
// Both columns carry a monthly rate. The billing switch works out the bill for the whole team.
const memberPlan = (p: Plan) => ({
  name: p.name, description: '', badge: '',
  memberLimit: free(p) ? STARTER_LIMIT : 0,
  monthlyPrice: p.monthly, monthlyNote: free(p) ? '' : 'per member a month',
  annualPrice: p.annual, annualNote: free(p) ? '' : 'per member a month',
  features: [], actionLabel: p.actionLabel, actionLink: p.actionLink
});
/** The comparison only needs the names. The actions stay with the totals and their eligibility. */
const comparePlan = (p: Plan) => ({ name: p.name, price: '', period: '', actionLabel: '', actionLink: NO_LINK });

/** The spreadsheet a team arrives with: its columns, and three rows of it, the middle one already lifted into a task. */
const SHEET = ['Title', 'Owner', 'Due', 'Status'];
const ROWS = [
  ['Build pricing page', 'Tom Becker', 'Mon 16', 'This week'],
  ['Draft homepage copy', 'Maya Chen', 'Thu 12', 'This week'],
  ['Homepage hero design', 'Lena Ortiz', 'Thu 12', 'In review']
];
/** The sheet's columns, which the task keeps: what stood in a cell stands in the same place, larger. */
const CELLS = 'minmax(0, 12fr) minmax(0, 6fr) minmax(0, 4fr) minmax(0, 5fr)';

/**
 * The question a team asks before it moves, answered by the sheet itself: one row of tasks.csv, grown into a task where
 * it stood, every value still under its own column. On a phone the sheet keeps its titles and owners, and the task
 * shows the rest.
 */
function spreadsheetRow(b: ContentBuilder): string {
  const mono = (color = 'color.muted') => ({ textStyle: tok('text.small'), fontFamily: tok('font.mono'), color: tok(color) });
  const gutter = { paddingInline: tok('space.xl') };
  const line = (id: string, name: string, cells: string[], styles: Record<string, unknown>, text: StyleProps) =>
    b.el(id, 'div', { name, styles: { base: { layout: 'grid', gridTemplate: CELLS, columnGap: tok('space.lg'), align: 'center', ...gutter, paddingBlock: tok('space.md'), ...styles }, phone: { gridTemplate: 'minmax(0, 3fr) minmax(0, 2fr)', columnGap: tok('space.sm'), paddingInline: tok('space.md'), paddingBlock: tok('space.sm') } } },
      cells.map((cell, i) => b.text(`${id}-${i + 1}`, 'p', cell, { name: SHEET[i], styles: { base: text, ...(i > 1 ? { phone: { hidden: true } } : {}) } })));
  const [title, ...values] = ROWS[1];
  return b.el('import', 'section', { name: 'From a spreadsheet', styles: { base: { paddingInline: tok('container.gutter'), paddingBlockStart: tok('space.2xl'), paddingBlockEnd: tok('space.lg') }, phone: { paddingBlockStart: tok('space.xl') } } }, [
    b.el('import-column', 'div', { name: 'Column', styles: { base: { layout: 'stack', gap: tok('space.2xl'), width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto' }, phone: { gap: tok('space.xl') } } }, [
      b.el('import-words', 'div', { name: 'Question and answer', styles: { base: { layout: 'stack', gap: tok('space.sm') } } }, [
        b.text('import-title', 'h1', 'Can we bring our spreadsheet?', { name: 'Title', styles: { textStyle: tok('text.display'), customCss: 'text-wrap: balance' } }),
        b.text('import-answer', 'p', 'Yes. Save it as a CSV file and import it: every row becomes a task, with its owner and date already set. Any project exports as a CSV file again, at any time.', { name: 'Answer', styles: { textStyle: tok('text.lead'), maxWidth: '40em', color: tok('color.muted') } })
      ]),
      b.el('sheet', 'div', { name: 'Sample spreadsheet', styles: { base: { layout: 'stack', background: tok('color.surface'), border: tok('border.default') } } }, [
        line('sheet-head', 'Column names', SHEET, { borderBlockEnd: tok('border.default'), background: tok('color.surface-alt') }, mono()),
        line('sheet-row-1', 'A row', ROWS[0], {}, mono('color.text')),
        // The row a visitor follows, out past the sheet's edges as a card is when it is lifted.
        b.el('sheet-task', 'div', { name: 'The row, now a task', styles: {
          base: { layout: 'grid', gridTemplate: CELLS, columnGap: tok('space.lg'), rowGap: tok('space.md'), align: 'end', background: tok('color.stage'), color: tok('color.on-stage'), radius: tok('radius.md'), boxShadow: tok('shadow.lg'), marginInline: 'calc(-1 * var(--so-space-sm))', paddingInline: 'calc(var(--so-space-xl) + var(--so-space-sm))', paddingBlock: tok('space.xl'), position: 'relative' },
          tablet: { gridTemplate: 'repeat(3, minmax(0, 1fr))' },
          phone: { gridTemplate: '1fr 1fr', columnGap: tok('space.sm'), paddingInline: 'calc(var(--so-space-md) + var(--so-space-sm))', paddingBlock: tok('space.lg') }
        } }, [
          b.text('sheet-task-title', 'p', title, { name: 'Title', styles: { base: { textStyle: tok('text.h1'), customCss: 'text-wrap: balance' }, tablet: { customCss: 'grid-column: 1 / -1' }, phone: { textStyle: tok('text.h2'), customCss: 'grid-column: 1 / -1' } } }),
          ...values.map((value, i) => b.el(`sheet-task-${i + 1}`, 'div', { name: SHEET[i + 1], styles: { base: { layout: 'stack', gap: tok('space.2xs') }, ...(i === 0 ? { phone: { customCss: 'grid-column: 1 / -1' } } : {}) } }, [
            b.text(`sheet-task-${i + 1}-label`, 'p', SHEET[i + 1], { name: 'Label', styles: { textStyle: tok('text.small'), fontFamily: tok('font.mono') } }),
            b.text(`sheet-task-${i + 1}-value`, 'p', value, { name: 'Value', styles: { textStyle: tok('text.h3') } })
          ]))
        ]),
        line('sheet-row-3', 'A row', ROWS[2], {}, mono('color.text'))
      ])
    ])
  ]);
}

export const SAAS_PRODUCT_KIT: SiteKit = siteKit(
  {
    id: 'saas-product',
    name: 'SaaS product',
    description: 'For a SaaS or web app sold by subscription: an electric blue opening with the working board across the page, then a feature walkthrough, plans with a monthly and yearly switch, a feature comparison, feature pages, written example workflows, FAQs and a contact form.',
    siteTypes: ['product', 'business'],
    tags: ['saas', 'web app', 'software', 'startup', 'subscription', 'pricing', 'project management', 'b2b', 'free trial'],
    sampleSiteName: 'Taskline',
    siteDescription: DESCRIPTION,
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: DESCRIPTION }, (b) => [
        b.place('hero.screenshot', {
          eyebrow: '',
          heading: 'Plan the work. See where it stands.',
          lead: 'Tasks, owners and deadlines together on one board.',
          primaryLabel: 'Start free',
          primaryLink: SIGNUP,
          secondaryLabel: 'See pricing', secondaryPlace: 'note', secondaryNote: 'Free for up to five members.',
          secondaryLink: pageLink('pricing'),
          image: sampleImage('taskline-hero'),
          imagePhone: sampleImage('taskline-hero-phone'),
          frameTitle: '',
          caption: 'Sample project: Website relaunch'
        }, {
          variant: { tone: 'stage', frame: 'plain' },
          // The board is as wide as the page: the colour stays behind the words, and a tablet looks at the board's middle.
          // From desktop up the picture keeps its own proportions, so a screenshot of another shape put in its place is
          // shown whole; phones show the phone picture, whole. The caption keeps the container's start edge and its measure.
          overrides: {
            root: { base: { paddingBlockEnd: tok('space.sm') } },
            container: { base: { rowGap: tok('space.lg') } },
            figure: { base: { width: '100vw', customCss: 'margin-inline: calc(50% - 50vw)' } },
            frame: { base: { radius: '0', border: 'none', shadow: 'none' } },
            media: { base: { aspectRatio: 'auto' }, tablet: { aspectRatio: '8/5', objectPosition: '50% 0%' }, phone: { aspectRatio: 'auto' } },
            caption: { base: { customCss: 'margin-block-start: var(--so-space-sm); margin-inline: max(var(--so-container-gutter), calc(50vw - var(--so-container-content) / 2)) var(--so-container-gutter)' } }
          }
        }),
        b.place('features.alternating', {
          eyebrow: 'What it does',
          heading: 'From plan to review',
          lead: 'Plan the dates, do the work, get it approved. Each step happens where the task lives.',
          items: [
            { eyebrow: 'Timeline', title: 'See the whole plan on one line', text: 'Tasks sit on a timeline with their dependencies. Move one, and everything that waits on it moves too.', image: sampleImage('taskline-timeline'), imagePhone: sampleImage('taskline-timeline-phone'), linkLabel: 'Explore all features', link: pageLink('features') },
            { eyebrow: 'Tasks', title: 'One place for every task', text: 'The owner, the date, the checklist, the files and the discussion live in one panel, not across five tools.', image: sampleImage('taskline-task'), linkLabel: '', link: NO_LINK, side: 'start' },
            { eyebrow: 'Review', title: 'Ask for a review without a meeting', text: 'Send work to a person, get an approval or a short list of changes back, and see what is still waiting.', image: sampleImage('taskline-review'), imagePhone: sampleImage('taskline-review-phone'), linkLabel: '', link: NO_LINK }
          ]
        }),
        b.place('content.steps', {
          eyebrow: 'A week in {siteName}',
          heading: 'Who decides what, and when',
          lead: 'A week of handoffs, so nobody has to ask where things stand.',
          steps: [
            { icon: 'calendar', label: 'Mon', title: 'The lead sets the week', description: 'A task leaves Backlog once it has an owner and a date, so everything past Backlog has both.' },
            { icon: 'list-checks', label: 'Wed', title: 'Owners hand work over', description: 'A blocked task names who it waits on, and lands on that person’s list.' },
            { icon: 'circle-check', label: 'Fri', title: 'Reviewers sign off', description: 'Approvals and change requests close the week, and the summary goes to everyone.' }
          ],
          actionLabel: '',
          actionLink: NO_LINK
        }, muted),
        b.place('content.media', {
          eyebrow: 'Weekly summary',
          heading: 'A summary you do not have to write',
          body: ['Every Friday afternoon {siteName} writes up the week from the board itself, so nobody has to chase updates for a status meeting.'],
          points: [{ text: 'Finished, in progress and blocked, counted by project' }, { text: 'What slipped to next week, with its owner' }, { text: 'Sent by email on Friday afternoon, or read in the app' }],
          image: sampleImage('taskline-weekly'),
          actionLabel: '',
          actionLink: NO_LINK,
          linkLabel: 'See the features',
          link: pageLink('features')
        }, { variant: { layout: 'media-end' } }),
        b.place('pricing.plans', {
          eyebrow: 'Pricing',
          heading: 'Three plans, priced per member',
          lead: `Sample monthly prices. Billed yearly, the paid plans cost ${SAVING}.`,
          plans: PLANS.map((p) => ({ name: p.name, pricePrefix: '', price: p.monthly, period: free(p) ? FREE_NOTE : 'per member a month', priceNote: '', description: p.description, badge: p.badge, features: [], actionLabel: p.actionLabel, actionLink: p.actionLink })),
          linkLabel: 'Compare every feature, plan by plan',
          link: pageLink('pricing')
        }),
        b.place('faq.list', {
          eyebrow: 'Questions',
          heading: 'Trying it, and moving in',
          lead: 'Short answers. The FAQs page has the rest.',
          items: [
            { question: 'Can I try it before paying?', answer: paragraphs('Yes. The Starter plan is free for up to five members, and the Team plan has a 14-day trial.') },
            { question: 'Who is it for?', answer: paragraphs('Teams of about three to thirty people who plan work in weeks, not years.') },
            { question: 'Can I move my tasks in?', answer: paragraphs('You can import tasks from a CSV file. Dates, owners and checklists come with them.') }
          ]
        }, muted),
        b.place('cta.banner', { eyebrow: '', heading: 'Plan your next project in {siteName}', lead: 'Free for up to five members.', note: 'Try Team for 14 days.', primaryLabel: 'Start free', primaryLink: SIGNUP, secondaryLabel: 'Contact us', secondaryPlace: 'copy', secondaryLink: pageLink('contact') }, stage)
      ]),
      kitPage({ key: 'features', title: 'Features', route: '/features/', description: 'What {siteName} does: boards, timelines, reviews and a weekly summary.' }, (b) => [
        b.place('tabs.showcase', {
          eyebrow: 'Features',
          heading: 'Four parts, one workspace',
          headingLevel: 'h1',
          lead: 'Plan, track, review and report in one place. Choose a part to see what it does.',
          tabs: [
            { label: 'Board', icon: 'layout-grid', heading: 'Where the week lives', copy: paragraphs('Columns for each stage, cards for each task with its owner and date. A blocked card says who it waits on.'), actionLabel: '', actionLink: NO_LINK, image: sampleImage('taskline-board-tab'), imagePhone: sampleImage('taskline-board-phone') },
            { label: 'Timeline', icon: 'calendar-days', heading: 'Where the plan lives', copy: paragraphs('Bars for each task across the weeks, with dependencies drawn between them.'), actionLabel: '', actionLink: NO_LINK, image: sampleImage('taskline-timeline-tab'), imagePhone: sampleImage('taskline-timeline-phone') },
            { label: 'Review', icon: 'clipboard-check', heading: 'Where work gets approved', copy: paragraphs('Everything waiting on you in one queue, with the note and the decision side by side.'), actionLabel: '', actionLink: NO_LINK, image: sampleImage('taskline-review-tab'), imagePhone: sampleImage('taskline-review-phone') },
            { label: 'Summary', icon: 'chart-bar', heading: 'Where the week ends', copy: paragraphs('Finished, in progress and blocked, by project, ready to read or email.'), actionLabel: '', actionLink: NO_LINK, image: sampleImage('taskline-weekly-tab'), imagePhone: sampleImage('taskline-weekly-focus') }
          ]
        }, { variant: { tone: 'stage', layout: 'wide' } }),
        b.place('blog.posts', { collection: FEATURES, heading: 'Each part in detail', eyebrow: '', count: 8, columns: '2', phoneRow: true, showDate: false, showAuthor: false, showReadMore: true, readMoreLabel: 'Read more' }, { variant: { layout: 'grid' } }),
        b.place('cta.banner', { eyebrow: '', heading: 'Ready to look at the plans?', lead: 'Compare what each includes.', primaryLabel: 'See pricing', primaryLink: pageLink('pricing'), secondaryLabel: '' }, stage)
      ]),
      kitPage({ key: 'pricing', title: 'Pricing', route: '/pricing/', description: 'Plans for {siteName}, with a comparison of what each includes.' }, (b) => [
        // The page's title and the offer share the first band, so the prices are on the first screen.
        b.place('pricing.toggle', {
          eyebrow: '',
          heading: 'Who gets a task?',
          headingLevel: 'h1',
          lead: 'Count everyone who can own a task. Guests don’t count.',
          initialMembers: STARTER_LIMIT,
          monthlyLabel: 'Monthly',
          annualLabel: 'Yearly',
          switchNote: `Pay ${SAVING} yearly. Prices are samples.`,
          plans: PLANS.map(memberPlan)
        }, onStage),
        b.place('pricing.compare', {
          eyebrow: '',
          heading: 'Where the plans differ',
          lead: 'Every plan includes unlimited projects and tasks. Use the board, list or timeline, add comments and files, and get email reminders.',
          planOne: comparePlan(PLANS[0]),
          planTwo: comparePlan(PLANS[1]),
          planThree: comparePlan(PLANS[2]),
          planFour: { name: '', price: '', period: '', actionLabel: '', actionLink: NO_LINK },
          highlightLabel: '',
          features: [
            { group: '', feature: 'Members', detail: '', one: 'text', oneNote: `Up to ${STARTER_LIMIT}`, two: 'text', twoNote: 'Unlimited', three: 'text', threeNote: 'Unlimited', four: 'text', fourNote: '' },
            { group: '', feature: 'Reviews and approvals', detail: '', one: 'excluded', oneNote: '', two: 'included', twoNote: '', three: 'included', threeNote: '', four: 'text', fourNote: '' },
            { group: '', feature: 'Weekly summary by email', detail: '', one: 'excluded', oneNote: '', two: 'included', twoNote: '', three: 'included', threeNote: '', four: 'text', fourNote: '' },
            { group: '', feature: 'Guests', detail: '', one: 'excluded', oneNote: '', two: 'included', twoNote: '', three: 'included', threeNote: '', four: 'text', fourNote: '' },
            { group: '', feature: 'Single sign-on and audit log', detail: '', one: 'excluded', oneNote: '', two: 'excluded', twoNote: '', three: 'included', threeNote: '', four: 'text', fourNote: '' },
            { group: '', feature: 'Support', detail: '', one: 'text', oneNote: 'Help centre', two: 'text', twoNote: 'Email', three: 'text', threeNote: 'Priority email', four: 'text', fourNote: '' }
          ],
          note: ''
        }, { variant: { tone: 'default', highlight: 'two' } }),
        b.place('faq.list', { lead: '',
          eyebrow: '',
          heading: 'Questions about pricing',
          items: [
            { question: 'Do guests count as members?', answer: paragraphs('No. Members can be assigned tasks. On Team and Business, guests see only the work you share with them.') },
            { question: 'Can I change plans later?', answer: paragraphs('Yes. Your new plan starts at the next billing period.') },
            { question: 'How much do I pay up front for a year?', answer: paragraphs(`You pay ${perYear(TEAM)} per member for Team or ${perYear(BUSINESS)} for Business. That’s ${SAVING} than paying monthly.`) }
          ]
        }, muted)
      ]),
      kitPage({ key: 'workflows', title: 'Workflows', route: '/workflows/', description: 'Written examples of how a team could run its week in {siteName}.' }, (b) => [
// How long each takes is what a team asks first, so the page opens on the two drawn to one scale.
        b.place('hero.screenshot', {
          eyebrow: 'Workflows',
          heading: 'Two weeks or four?',
          lead: 'Two ways to run a project, drawn to the same scale. Both are written examples.',
          primaryLabel: '',
          secondaryLabel: '',
          image: sampleImage('taskline-plans'),
          imagePhone: sampleImage('taskline-plans-phone'),
          frameTitle: '',
          caption: ''
        }, { variant: { tone: 'stage', frame: 'plain' } }),
        b.place('blog.posts', { collection: WORKFLOWS, eyebrow: '', heading: 'From the first task to the last review', lead: '', emptyText: 'The written examples are on their way, and will appear here.', count: 6, columns: '2', showDate: false, showAuthor: false, showReadMore: true, readMoreLabel: 'Read the example' }, { variant: { layout: 'grid' } }),
        b.place('cta.banner', { eyebrow: '', heading: 'Try one on your own board', lead: 'Start on the free plan and set up a board the same way.', primaryLabel: 'See pricing', primaryLink: pageLink('pricing'), secondaryLabel: '' }, stage)
      ]),
      kitPage({ key: 'faq', title: 'FAQs', route: '/faq/', description: 'Answers about {siteName}: plans, data, imports and support.' }, (b) => [
        spreadsheetRow(b),
        b.place('faq.list', {
          eyebrow: '',
          heading: 'Before your team moves',
          lead: '',
          items: [
            { question: 'Is there a free plan?', answer: paragraphs('Yes. Starter is free for up to five members and has no time limit.') },
            { question: 'How does the 14-day trial work?', answer: paragraphs('You start on the Team plan with everything it includes. At the end you choose a plan or drop back to Starter. We ask for no payment details to start.') },
            { question: 'Can people outside the team see a project?', answer: paragraphs('On the Team and Business plans, you can invite guests to a project. They see only what you share with them.') },
            { question: 'Where is my data kept?', answer: paragraphs('In data centres in the EU. Export any project as a CSV file at any time; deleting your workspace deletes its data within 30 days. These are sample terms.') },
            { question: 'How do I reach support?', answer: linked('Starter has the help centre, Team has email support and Business has priority email. Write to us from the ', { text: 'contact page', link: pageLink('contact') }, '.') }
          ],
          structuredData: true
        }),
      ]),
      kitPage({ key: 'contact', title: 'Contact', route: '/contact/', description: 'Contact {siteName}: sales, support and general questions.' }, (b) => [
        contactForm(b, {
          heading: 'What are you trying to get done?',
          lead: 'Ask us about plans, moving a project over or rolling {siteName} out to your team.',
          contacts: [['Sales and plans', 'sales@taskline.example'], ['Support', 'support@taskline.example']],
          emailLabel: 'Work email',
          extra: [{ label: 'Team or company', name: 'company' }],
          topics: [['Plans and pricing', 'pricing'], ['Moving a project over', 'migration'], ['Using {siteName}', 'support']],
          first: 'question',
          privacy: 'We use your details to answer your question. Leave customer names and private project links out of your message.',
          message: 'Where could you use a hand?'
        }, {
          tone: 'default',
          layout: 'handover',
          title: true,
          handover: { firstHeading: 'Your question', secondHeading: 'Your team', replyHeading: 'With {siteName}', replyText: 'A person on our team will reply by email.' }
        })
      ])
    ],
    collections: [
      {
        key: 'features',
        settings: {
          name: 'Features',
          singularName: 'Feature',
          route: '/feature/',
          kind: 'editorial',
          pages: { detail: true, archive: false },
          fields: { availability: { type: 'string', label: 'Available on', default: '' } },
          taxonomies: { categories: { label: 'Parts', terms: { plan: { label: 'Plan' }, track: { label: 'Track' }, review: { label: 'Review' } } } }
        },
        entryLayout: 'feature',
        entries: [
          {
            title: 'A board that stays current',
            terms: { categories: ['plan'] },
            publishedAt: '2026-01-08',
            draft: false,
            excerpt: 'Columns for each stage and a card for each task. Move a card and its status, date and notifications follow.',
            featuredImage: sampleRef('taskline-board-focus'),
            values: { availability: 'Every plan' },
            body: ['A board is the quickest way to see where work stands. Each column is a stage; each card is a task with one owner and one date.', '## Stages you name', 'Use the stages your team already uses, or start with Backlog, This week, In review and Done.', '## One owner per task', 'A card shows who has the task and when it is due, so a glance answers who is on it.', '## Moving a card', 'Dragging a card changes its status, and anyone following the task is told.'].join('\n\n')
          },
          {
            title: 'A timeline with dependencies',
            terms: { categories: ['plan'] },
            publishedAt: '2026-01-07',
            draft: false,
            excerpt: 'Tasks as bars across the weeks, with the order they depend on drawn between them.',
            featuredImage: sampleRef('taskline-timeline-focus'),
            values: { availability: 'Every plan' },
            body: ['The timeline shows the same tasks as the board, laid across weeks.', '## Dependencies', 'Say that one task waits for another and the timeline draws it. Move the first and the second moves with it.', 'In the picture, Build pricing page waits on Homepage hero design. The hero design moved two days later, and the pricing page moved with it; its first dates still show as an outline.', '## Today', 'A marker shows where the week stands, so slipping tasks are easy to see.'].join('\n\n')
          },
          {
            title: 'Reviews inside the task',
            terms: { categories: ['review'] },
            publishedAt: '2026-01-06',
            draft: false,
            excerpt: 'Send work to a person, and get an approval or a short list of changes back.',
            featuredImage: sampleRef('taskline-review-focus'),
            values: { availability: 'Team and Business plans' },
            body: ['Ask for a review from the task itself.', '## What the reviewer sees', 'The task, its files and its discussion, with two actions: approve, or request changes with a comment.', '## The queue', 'Everything waiting on you, and everything you are waiting on, appears in one list.'].join('\n\n')
          },
          {
            title: 'A weekly summary',
            terms: { categories: ['track'] },
            publishedAt: '2026-01-05',
            draft: false,
            excerpt: 'What finished, what is in progress and what is blocked, by project, every Friday.',
            featuredImage: sampleRef('taskline-weekly-focus'),
            values: { availability: 'Team and Business plans' },
            body: ['The summary is written from the work itself, so nobody has to compile it.', '## What it lists', 'Finished work, work in progress and blocked work, then the tasks moved to next week.', '## Where you read it', 'In the app, or by email to the people you choose.'].join('\n\n')
          }
        ]
      },
      {
        key: 'workflows',
        settings: {
          name: 'Workflows',
          singularName: 'Workflow',
          route: '/workflow/',
          kind: 'editorial',
          pages: { detail: true, archive: false },
          fields: { task: { type: 'string', label: 'Task that gets stuck', default: '' }, owner: { type: 'string', label: 'Owner', default: '' }, waits: { type: 'string', label: 'Waits on', default: '' } },
          taxonomies: { categories: { label: 'Kinds of team', terms: { marketing: { label: 'Marketing' }, product: { label: 'Product' } } } }
        },
        entryLayout: 'workflow',
        entries: [
          {
            title: 'Four weeks: a website relaunch',
            terms: { categories: ['marketing'] },
            publishedAt: '2026-01-12',
            draft: false,
            excerpt: 'Set the dates on the timeline, build from the board for three weeks, then review each page and launch.',
            featuredImage: sampleRef('taskline-timeline-focus'),
            values: { task: 'Set up analytics', owner: 'Jonah Reed', waits: 'Maya Chen' },
            body: ['This is a written example of one way to set up the product, not a report on a real team.', '## Week 0: the plan', 'List the pages and tasks, give each one owner, and set dates on the timeline.', '## Weeks 1 to 3: the work', 'Work from the board. Anything that waits on something else gets a dependency.', '## Week 4: review and launch', 'Send each page for review, and use the weekly summary to see what is still open.'].join('\n\n')
          },
          {
            title: 'Two weeks: a product sprint',
            terms: { categories: ['product'] },
            publishedAt: '2026-01-13',
            draft: false,
            excerpt: 'Plan on the first Monday, hand over what is open on Friday, then finish and review in week two.',
            featuredImage: sampleRef('taskline-sprint-focus'),
            values: { task: 'Search in notes', owner: 'Jonah Reed', waits: 'Priya Nair' },
            body: ['This is a written example of one way to set up the product, not a report on a real team.', '## Week one: plan and build', 'Pull the sprint’s tasks onto the board with an owner and a date each. Move cards as they change. When a task is blocked, name who it waits on, and it lands on their list.', '## Friday: the handover', 'Read the weekly summary together. What is still open runs into week two with a new date, and a blocked task gets a day to be settled by.', '## Week two: finish and review', 'Start nothing new. Send each finished task for review, close the sprint on Friday and leave what did not make it in Backlog.'].join('\n\n')
          }
        ]
      }
    ]
  },
  {
    header: (b) => [
      b.place('shell.header', {
        siteName: '{siteName}', phoneMenu: 'board',
        links: [
          { label: 'Features', link: pageLink('features'), sub: false },
          { label: 'Pricing', link: pageLink('pricing'), sub: false },
          { label: 'Workflows', link: pageLink('workflows'), sub: false },
          { label: 'FAQs', link: pageLink('faq'), sub: false },
          { label: 'Contact', link: pageLink('contact'), sub: false }
        ],
        ctaLabel: 'Start free',
        ctaLink: SIGNUP,
        // The plans and the closing band carry the filled actions; the header's stays quiet beside them.
        ctaStyle: 'secondary'
      })
    ],
    footer: (b) => [
      b.place('shell.footer', {
        siteName: '{siteName}',
        tagline: 'Project coordination for teams.',
        linksHeading: 'Product',
        links2Heading: 'Help',
        links: [
          { label: 'Features', link: pageLink('features'), column: '1' },
          { label: 'Pricing', link: pageLink('pricing'), column: '1' },
          { label: 'Workflows', link: pageLink('workflows'), column: '1' },
          { label: 'FAQs', link: pageLink('faq'), column: '2' },
          { label: 'Contact', link: pageLink('contact'), column: '2' }
        ],
        contactHeading: 'Contact',
        contact: [{ label: 'sales@taskline.example', link: { type: 'email', target: 'sales@taskline.example' } }],
        copyright: '© {year} {siteName}.'
      }, { variant: { tone: 'inverse' } })
    ]
  }
);
