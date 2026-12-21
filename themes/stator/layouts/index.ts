/**
 * Stator's page layouts: whole pages of its sections, offered when a page is added. A placement gives only what
 * differs from the component's own defaults (its sample copy stays the component's), `{pageTitle}` is the new page's
 * title, and `pageLink('<key>')` reaches the project's page at `/<key>/` (`home` is Home), or no link when there is none.
 *
 * The first six keep their IDs: Studio's Add page, its assistant and the posts importer ask for them by name.
 */
import type { PageLayout } from '@catalogue/content';
import { tok } from '@catalogue/dsl';
import { pageLayout, pageLink, sampleImage } from '@catalogue/content-dsl';
import type { ContentBuilder } from '@catalogue/content-dsl';
import { defaultItems } from '../defaults';
import { paragraphs } from '../rich';
import { inSection } from '../kits/shared';

/** A page's own title over its introduction, with nothing else said yet. */
const intro = (b: ContentBuilder, props: Record<string, unknown> = {}) => b.place('intro.page', { eyebrow: '', heading: '{pageTitle}', lead: '', ...props });

const muted = { variant: { tone: 'muted' } };
const dark = { variant: { tone: 'inverse' } };

/** Plan buttons start as an email to an example address: in a layout they go to Contact. */
const plans = (componentId: 'pricing.plans' | 'pricing.toggle') => ({ plans: defaultItems(componentId, 'plans', () => ({ actionLink: pageLink('contact') })) });

/** What the install hero's own example command (`example-cli`, as its defaults and the code block's) prints. */
export const INSTALL_OUTPUT = ['$ example-cli list --assigned-to me', 'id  task                          due', '12  Review the launch checklist   Fri', '14  Update the pricing page       Mon', '15  Answer the support queue      Tue', '', '3 tasks assigned to you'].join('\n');

/** The documentation page's example: three commands and what the last one prints, which its steps then explain. */
const DOCS_CODE = ['example-cli init my-team', 'example-cli add "Fix nav" --due fri', 'example-cli list --assigned-to me'].join('\n');
const DOCS_OUTPUT = ['id  task      due', '1   Fix nav   Fri', '', '1 task assigned to you'].join('\n');

/** Each command of that example on its own: its name, what it does and the line to copy. */
const DOCS_COMMANDS = [
  ['init', 'Creates a team and its first, empty list in the folder you run it from.', 'example-cli init my-team'],
  ['add', 'Adds a task. Put the title in quotes; the due date takes a day or a date.', 'example-cli add "Fix nav" --due fri'],
  ['list', 'Prints the open tasks, soonest first. Narrow it to one person’s.', 'example-cli list --assigned-to me']
] as const;

/** The sample product's screens for a layout's rows, tabs and steps, so a page made from it opens complete. */
const ROW_SCREENS = [['taskline-task', 'taskline-board-focus'], ['taskline-review-focus', 'taskline-review-phone'], ['taskline-weekly-focus', 'taskline-weekly-focus']] as const;
export const rows = () => ({ items: defaultItems('features.alternating', 'items', (_item, i) => ({ image: sampleImage(ROW_SCREENS[i % 3][0]), ...(ROW_SCREENS[i % 3][1] ? { imagePhone: sampleImage(ROW_SCREENS[i % 3][1]) } : {}) })) });
const PHONE_SCREENS = ['trailnote-walks', 'trailnote-offline', 'trailnote-share'];
const phoneRows = () => ({
  items: [
    { eyebrow: 'Walks', title: 'Keep every walk and its notes together', text: 'Each walk holds its route, its photographs and what you wrote on the way.' },
    { eyebrow: 'Offline', title: 'Open a saved area without a signal', text: 'Save the map before you leave, over Wi-Fi, and it opens anywhere.' },
    { eyebrow: 'Sharing', title: 'Send a walk as a link or a file', text: 'Choose a link, a PDF or a route file for another map app.' }
  ].map((item, i) => ({ ...item, image: sampleImage(PHONE_SCREENS[i]), imagePhone: { assetId: null, alt: '' }, code: '', side: 'end', phoneCrop: 'start', linkLabel: '', link: { type: 'none', target: '' } }))
});
const TAB_SCREENS = [['taskline-board-tab', 'taskline-board-phone'], ['taskline-review-tab', 'taskline-review-phone'], ['taskline-timeline-tab', 'taskline-timeline-phone'], ['taskline-weekly-tab', 'taskline-weekly-focus']] as const;
const tabs = () => ({ tabs: defaultItems('tabs.showcase', 'tabs', (_item, i) => ({ ...(i === 3 ? { label: 'Summary', summary: 'How the week went', icon: 'chart-bar', heading: 'The week, counted for you', copy: paragraphs('Finished, under way and blocked, by project, and what carries over to next week.') } : {}), image: sampleImage(TAB_SCREENS[i % 4][0]), ...(TAB_SCREENS[i % 4][1] ? { imagePhone: sampleImage(TAB_SCREENS[i % 4][1]) } : {}) })) });
const STEP_SCREENS = ['taskline-task', 'taskline-timeline', 'taskline-review', 'taskline-weekly'];
const steps = () => ({ steps: defaultItems('content.steps-media', 'steps', (_item, i) => ({ ...(i === 3 ? { title: 'Read the week', description: 'The weekly summary counts what finished and names what carries over, so the next plan starts from it.' } : {}), image: sampleImage(STEP_SCREENS[i % 4]) })) });

/** Work a software company does around its product, for the Services page. */
const SERVICES = [
  ['download', 'Moving your data', 'Your projects, tasks and dates brought across from a spreadsheet or another tool, checked with you before you switch.'],
  ['list-checks', 'Setting up', 'Your stages, templates and permissions put in place around the way your team already works.'],
  ['users', 'Training', 'One session for the people who plan and a shorter one for everybody else, on your own projects.'],
  ['calendar', 'A first month alongside you', 'A weekly call while the first project runs, to change what is not working.'],
  ['link', 'Connections', 'Your calendar, chat and sign-in joined to your workspace, and tested.'],
  ['life-buoy', 'Support', 'Questions answered by email on working days by the people who set it up.']
].map(([icon, title, description]) => ({ icon, image: { assetId: null, alt: '' }, title, description, linkLabel: '', link: { type: 'none', target: '' } }));

const NO_LINK = { type: 'none', target: '' };
/** The app stores, at example addresses until the owner sets their own. */
const STORES = [
  { platform: 'ios', label: 'Download for iPhone', link: { type: 'url', target: 'https://example.com/trailnote/ios' } },
  { platform: 'android', label: 'Download for Android', link: { type: 'url', target: 'https://example.com/trailnote/android' } }
];

const ctaLinks = { primaryLabel: 'Talk to us', primaryLink: pageLink('contact'), secondaryLabel: 'See pricing', secondaryLink: pageLink('pricing') };

export const STATOR_LAYOUTS: PageLayout[] = [
  // The page starters every theme offers: the same sections, in the same order.
  pageLayout({ id: 'intro', name: 'Page introduction', description: 'The page title on its own, ready for the sections you add.', category: 'other', tags: ['blank', 'simple', 'title'] }, (b) => [intro(b)]),
  pageLayout({ id: 'services', name: 'Services', description: 'An introduction, a grid of the services you offer around the product and a passage of text on a soft background.', category: 'services', tags: ['services', 'features', 'what we do', 'capabilities'] }, (b) => [
    intro(b),
    b.place('features.grid', { eyebrow: '', heading: 'Help with getting started', lead: 'The plan you choose is yours to run. These are for the weeks when you would rather not do it alone.', items: SERVICES }),
    b.place('content.text', { eyebrow: '', heading: 'How a piece of work starts', body: paragraphs('Write and say what you are moving from, how many people will use it and when you want to be working in it. A person replies with what is worth doing and what it costs.', 'If you can do it yourself in an afternoon, the reply says so.') }, muted)
  ]),
  pageLayout({ id: 'about', name: 'About', description: 'An introduction, the story beside a picture of the product, and the facts about the company.', category: 'about', tags: ['about', 'story', 'company', 'who we are'] }, (b) => [
    intro(b),
    b.place('content.media', { eyebrow: 'Our story', image: sampleImage('taskline-weekly'), actionLabel: '', linkLabel: '' }, { variant: { layout: 'media-end' } }),
    inSection(b, [b.place('block.facts', {}, muted)], 'muted')
  ]),
  pageLayout({ id: 'contact', name: 'Contact', description: 'An introduction, the ways to get in touch and a contact form.', category: 'contact', tags: ['contact', 'get in touch', 'form', 'support', 'sales'] }, (b) => [
    intro(b),
    b.place('contact.details', { eyebrow: '' }),
    // Not connected to any form service until the author connects it.
    b.place('contact.form', { eyebrow: '', privacyNotice: paragraphs('We use your name, email and message to answer your enquiry.'), endpoint: '', accessKey: '' }, muted)
  ]),
  pageLayout({ id: 'pricing', name: 'Pricing', description: 'An introduction, the plans side by side and the questions people ask about them.', category: 'pricing', tags: ['pricing', 'plans', 'prices', 'subscription'] }, (b) => [
    intro(b),
    b.place('pricing.plans', { eyebrow: '', ...plans('pricing.plans') }),
    b.place('faq.list', { eyebrow: '', heading: 'Questions about pricing' }, muted)
  ]),
  pageLayout({ id: 'faq', name: 'Questions', description: 'An introduction and a list of questions with their answers.', category: 'faq', tags: ['faq', 'questions', 'answers', 'help'] }, (b) => [intro(b), b.place('faq.list', { eyebrow: '' })]),

  // Home pages, one for each kind of product.
  pageLayout({ id: 'home-product', name: 'Home: software product', description: 'A hero over the product, features in alternating rows, a tour in tabs, plans with a monthly and yearly switch and a call to action.', category: 'home', tags: ['home', 'saas', 'software', 'app', 'product'] }, (b) => [
    b.place('hero.screenshot', { primaryLabel: 'See pricing', primaryLink: pageLink('pricing'), secondaryLabel: 'See features', secondaryLink: pageLink('features'), image: sampleImage('taskline-hero'), imagePhone: sampleImage('taskline-hero-phone'), frameTitle: '' }),
    b.place('features.alternating', rows()),
    b.place('tabs.showcase', tabs(), muted),
    b.place('pricing.toggle', plans('pricing.toggle')),
    b.place('cta.banner', ctaLinks, dark)
  ]),
  pageLayout({ id: 'home-install', name: 'Home: developer tool', description: 'An install command hero beside what the tool prints, what the tool does, a worked example, how to start and a call to action.', category: 'home', tags: ['home', 'developer', 'cli', 'open source', 'tool'] }, (b) => [
    b.place('hero.install', { note: 'Example commands, for macOS, Linux and Windows.', frameTitle: 'Sample output · ~/website', output: INSTALL_OUTPUT }),
    b.place('features.grid', {}, muted),
    b.place('demo.example', { heading: 'Add a task, get its number', lead: 'One worked example, so you can see what a command prints before you install anything.', provenance: 'Written by hand to show the format. Not a live run.', inputLabel: 'Command', input: 'example-cli add "Check links"', output: paragraphs('Added task 16: Check links', 'Assigned to you, no due date') }, { variant: { format: 'code' } }),
    b.place('content.steps', {}, muted),
    b.place('cta.banner', ctaLinks, dark)
  ]),
  pageLayout({ id: 'home-app', name: 'Home: mobile app', description: 'A hero with two phone screens and the stores it is on, a walkthrough of what it does, the facts a buyer checks, questions and a call to action.', category: 'home', tags: ['home', 'mobile', 'app', 'ios', 'android'] }, (b) => [
    b.place('hero.device', { eyebrow: 'A notes app for walks', heading: 'Pin a note where you found it', lead: 'Write a note, add a photo and drop it on the map. It keeps your walks, with their notes, on your phone.', stores: STORES, storesNote: 'Needs iOS 16 or Android 10.', image: sampleImage('trailnote-map'), imageSecondary: sampleImage('trailnote-note') }),
    b.place('features.alternating', { eyebrow: 'What it does', heading: 'From the first step to the way home', lead: '', ...phoneRows() }, { variant: { tone: 'muted', shape: 'phone' } }),
    inSection(b, [b.place('block.facts', { heading: 'What you need', items: [
      { label: 'Works on', value: 'iPhone and Android phones', link: NO_LINK },
      { label: 'Needs', value: 'iOS 16 or Android 10, or newer', link: NO_LINK },
      { label: 'Offline', value: 'Saved map areas and all your notes', link: NO_LINK },
      { label: 'Account', value: 'Not needed to write notes', link: NO_LINK }
    ] }, { variant: { layout: 'grid' } })]),
    b.place('faq.list', { eyebrow: '', heading: 'Before you download', lead: '', items: [
      { question: 'Does it work without a signal?', answer: paragraphs('Yes. Save the area before you leave, and the map and your notes open anywhere.') },
      { question: 'Where are my notes kept?', answer: paragraphs('On your phone, and in its own backup if you have backups on.') },
      { question: 'Can I share a walk?', answer: paragraphs('Yes, as a link, a PDF or a route file for another map app.') }
    ] }, muted),
    b.place('layout.section', {}, { variant: { tone: 'stage' }, slots: { content: [
      b.text('download-heading', 'h2', 'Take it on your next walk', { name: 'Heading', styles: { textStyle: tok('text.h1'), marginBlockEnd: tok('space.lg') } }),
      b.place('block.stores', { stores: STORES, note: 'Needs iOS 16 or Android 10.' })
    ] } })
  ]),
  pageLayout({ id: 'features', name: 'Features', description: 'The features in alternating rows with a picture each, under the page title, a grid of the smaller ones and a call to action.', category: 'services', tags: ['features', 'capabilities', 'product tour', 'what it does'] }, (b) => [
    b.place('features.alternating', { eyebrow: '', heading: '{pageTitle}', headingLevel: 'h1', ...rows() }),
    b.place('features.grid', {}, muted),
    b.place('cta.banner', ctaLinks, dark)
  ]),
  pageLayout({ id: 'how-it-works', name: 'How it works', description: 'The page title and the steps, with a screen for each on the stage, the questions people ask and a call to action.', category: 'services', tags: ['how it works', 'process', 'steps', 'getting started'] }, (b) => [
    b.place('content.steps-media', { eyebrow: '', heading: '{pageTitle}', headingLevel: 'h1', ...steps() }, { variant: { layout: 'stage' } }),
    b.place('faq.list', {}, muted),
    b.place('cta.banner', ctaLinks, dark)
  ]),
  pageLayout({ id: 'changelog', name: 'Changelog', description: 'The latest release large on the stage, under the page title, and every release before it in a dated list.', category: 'blog', tags: ['changelog', 'releases', 'release notes', 'updates', 'versions'] }, (b) => [
    b.place('blog.featured', { eyebrow: '', heading: '{pageTitle}', headingLevel: 'h1' }, { variant: { tone: 'stage' } }),
    b.place('blog.posts', { heading: 'Earlier releases', count: 12, skipNewest: true }, { variant: { layout: 'text' } })
  ]),
  pageLayout({ id: 'documentation', name: 'Documentation overview', description: 'A command reference: each command with what it does and the line to copy, beside one whole session and what it prints, which stays in view.', category: 'other', tags: ['documentation', 'docs', 'guides', 'api reference', 'developer'] }, (b) => [
    b.place('layout.split', {}, {
      variant: { sticky: 'pin-secondary' },
      overrides: { container: { base: { 'var:primaryShare': 6 } } },
      slots: {
        primary: [
          b.text('docs-title', 'h1', '{pageTitle}', { name: 'Title', styles: { textStyle: tok('text.h1') } }),
          b.text('docs-lead', 'p', 'Create a list, add a task and see what is due. None of it needs an account.', { name: 'Lead', styles: { textStyle: tok('text.lead'), color: tok('color.muted'), marginBlockEnd: tok('space.lg') } }),
          ...DOCS_COMMANDS.map(([name, text, code]) => b.el(`docs-${name}`, 'section', { name, styles: { base: { layout: 'stack', gap: tok('space.sm'), paddingBlock: tok('space.lg'), borderBlockStart: tok('border.default') } } }, [
            b.text(`docs-${name}-title`, 'h2', name, { name: 'Command', styles: { textStyle: tok('text.h3'), fontFamily: tok('font.mono') } }),
            b.text(`docs-${name}-text`, 'p', text, { name: 'What it does', styles: { textStyle: tok('text.body'), color: tok('color.muted') } }),
            b.place('code.block', { title: '', code, output: '', caption: '', wrap: true })
          ]))
        ],
        secondary: [
          b.place('code.block', { title: 'A first session', code: DOCS_CODE, output: DOCS_OUTPUT, caption: 'A sample, with example commands.' }),
          b.place('block.facts', { heading: 'Before you start', items: [
            { label: 'Runs on', value: 'macOS, Linux and Windows', link: NO_LINK },
            { label: 'Help', value: 'example-cli help', link: NO_LINK }
          ] })
        ]
      }
    }),
    b.place('cta.banner', { eyebrow: '', heading: 'Not covered here?', lead: 'Write to us and a person will answer.', primaryLabel: 'Contact us', primaryLink: pageLink('contact') }, { variant: { tone: 'stage', frame: 'band' } })
  ]),
  pageLayout({ id: 'landing', name: 'Waitlist page', description: 'A focused page for one offer: the product, how it works, a short list of questions and a waitlist signup. No shared menu.', category: 'landing', tags: ['landing', 'waitlist', 'launch', 'signup', 'early access'], showHeader: false }, (b) => [
    b.place('hero.screenshot', { primaryLabel: 'Join the waitlist', primaryLink: { type: 'anchor', target: 'join' }, secondaryLabel: '', image: sampleImage('taskline-hero'), imagePhone: sampleImage('taskline-hero-phone'), frameTitle: '' }),
    b.place('content.steps', {}, muted),
    b.place('faq.list'),
    b.place('layout.section', {}, { anchor: 'join', variant: { tone: 'default', spacing: 'compact' }, slots: { content: [b.place('block.signup', { eyebrow: 'Waitlist', heading: 'Hear when it opens', lead: 'One email on the day you can start.', submitLabel: 'Join the waitlist', successMessage: 'You’re on the list. We’ll email you when it opens.', privacyNotice: paragraphs('We use this address for the launch invitation.'), endpoint: '', accessKey: '' }, { variant: { tone: 'inverse', layout: 'centered' } })] } })
  ]),
  pageLayout({ id: 'legal', name: 'Policy', description: 'A plain page for a privacy policy, terms or another policy: the title and the text in one reading column.', category: 'legal', tags: ['privacy', 'terms', 'policy', 'legal', 'cookies'] }, (b) => [
    intro(b),
    b.place('content.text', {
      eyebrow: '',
      heading: '',
      body: [
        { type: 'h3', spans: [{ text: 'Who we are' }] },
        { type: 'p', spans: [{ text: 'We run this website and the product it describes. Write to the address on our contact page with any question about this policy.' }] },
        { type: 'h3', spans: [{ text: 'What we collect' }] },
        { type: 'p', spans: [{ text: 'The name, email address and message you send through a form, so that we can answer you. If you join a mailing list, the address you give us, until you leave it.' }] },
        { type: 'h3', spans: [{ text: 'How long we keep it' }] },
        { type: 'p', spans: [{ text: 'We keep messages for as long as it takes to deal with them. Ask us at any time for a copy of what we hold about you, or to remove it.' }] }
      ]
    }, { variant: { layout: 'stacked' }, overrides: { body: { base: { maxWidth: tok('container.reading') } } } })
  ]),
  pageLayout({ id: 'blog', name: 'Blog', description: "An introduction, then the latest posts in a grid: the site's news or journal page.", category: 'blog', tags: ['blog', 'news', 'journal', 'posts', 'articles'] }, (b) => [
    intro(b),
    // No heading of its own: each post's title comes right under the page's.
    b.place('blog.posts', { heading: '', headingLevel: 'h1', count: 6 })
  ])
];
