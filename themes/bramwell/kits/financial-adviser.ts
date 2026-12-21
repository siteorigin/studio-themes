/**
 * The Financial adviser kit: Westmere Planning, a small fictional planning practice for individuals, families and
 * owner-managed businesses.
 *
 * Route plan
 *   /                          Home                         static page (key `home`)
 *   /how-we-help/              How we help                  static page (situations and scope)
 *   /services/                 Services index               collection `services` (structured), archive layout
 *   /services/<slug>/          Service (3 entries)          collection `services`, entry layout
 *   /our-process/              Our process                  static page
 *   /about/                    About (2 team profiles)      static page
 *   /resources/                Resources index              collection `resources` (editorial), archive layout
 *   /resources/<slug>/         Resource (3 entries)         collection `resources`, entry layout
 *   /contact/                  Contact                      static page
 *   /disclosures/              Disclosures                  static page, footer only
 *   /privacy/                  Privacy                      static page, footer only
 *
 * Linked from: the header (How we help, Services, Our process, About, Resources, and the action "Arrange an
 * introduction" to /contact/), the footer (grouped, plus Disclosures and Privacy), Home (the scope list is connected to the
 * services collection and the resources list to the resources collection).
 *
 * Honest content: no return promises, performance charts, invented credentials or regulator numbers. Disclosures are
 * generic and live in the footer's owner-editable notice on every page, and on the Disclosures page. Nothing on the pages
 * depends on pricing or metrics, so the site is complete without them.
 */
import { privacyNotice, privacyPage } from './privacy';
import type { SiteKit } from '@catalogue/content';
import { tok } from '@catalogue/dsl';
import { collectionLink, kitPage, pageLink, sampleImage, sampleRef, siteKit, type ContentBuilder } from '@catalogue/content-dsl';
import { connect, entry, keptRows, known } from './entries';

const NO_LINK = { type: 'none', target: '' };

const CONTACT = [
  { icon: 'mail', label: 'Email', value: 'hello@westmereplanning.example', link: { type: 'email', target: 'hello@westmereplanning.example' } },
  { icon: 'phone', label: 'Phone', value: '+1 555 0147', link: { type: 'tel', target: '+15550147' } },
  { icon: 'map-pin', label: 'Office', value: '8 Westmere Row, Ashford', link: NO_LINK },
  { icon: 'clock', label: 'Hours', value: 'Monday to Friday, 9am to 5pm', link: NO_LINK }
];

const SITUATIONS = [
  { label: 'Approaching retirement', value: 'You want to know whether what you have will cover the life you want, and how to draw on it.' },
  { label: 'A change in the family', value: 'A marriage, a separation, a new child, an inheritance or a bereavement has changed what you need to plan for.' },
  { label: 'Running your own business', value: 'Your income comes through a company or partnership, and your own finances need a plan separate from it.' },
  { label: 'Starting from a mess', value: 'Savings, pensions and policies have piled up over the years and nobody has looked at them together.' }
];

/** The five meetings by what is on the table at each: the same table, seen from the visitor's chair. */
function theSameTable(b: ContentBuilder): string[] {
  const meeting = (id: string, picture: string, title: string, text: string, crop: string) =>
    b.el(id, 'li', { name: title, styles: { base: { layout: 'stack', minWidth: '0' } } }, [
      b.image(`${id}-table`, sampleImage(picture), { name: 'The table', styles: { base: { width: 'fill', aspectRatio: '4/3', objectFit: 'cover', objectPosition: crop }, desktop: { aspectRatio: '3/2' } } }),
      b.el(`${id}-words`, 'div', { name: 'What happens', styles: { base: { layout: 'stack', gap: tok('space.xs'), paddingBlockStart: tok('space.md'), paddingBlockEnd: tok('space.xl'), paddingInline: tok('container.gutter') }, desktop: { paddingBlockEnd: tok('space.2xl') } } }, [
        b.text(`${id}-title`, 'h2', title, { name: 'Meeting', styles: { textStyle: tok('text.h1'), customCss: 'text-wrap: balance' } }),
        b.text(`${id}-text`, 'p', text, { name: 'What happens', styles: { textStyle: tok('text.lead'), maxWidth: '32em', customCss: 'text-wrap: pretty' } })
      ])
    ]);
  return [
    b.el('table', 'section', { name: 'The first meeting', styles: { base: { background: tok('color.field'), color: tok('color.on-field') } } }, [
      b.image('table-picture', sampleImage('table-1'), { name: 'The table', styles: { base: { width: 'fill', aspectRatio: '4/3', objectFit: 'cover', objectPosition: '50% 70%' }, tablet: { aspectRatio: '2/1' }, desktop: { aspectRatio: '2/1', maxHeight: '52rem' } } }),
      b.el('table-words', 'div', { name: 'Introduction', styles: { base: { paddingBlock: tok('space.xl'), paddingInline: tok('container.gutter') } } }, [
        b.el('table-column', 'div', { name: 'Introduction', styles: { base: { layout: 'stack', gap: tok('space.md'), width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto' }, desktop: { layout: 'grid', gridTemplate: 'site', columnGap: tok('grid.gutter'), align: 'end' } } }, [
          b.text('table-title', 'h1', 'Come with nothing but questions', { name: 'Heading', styles: { base: { textStyle: tok('text.display'), customCss: 'text-wrap: balance' }, desktop: { columnSpan: '7' } } }),
          b.text('table-text', 'p', 'We ask what you want and what is worrying you. You ask us anything. No paperwork, no balances, and no need to come back.', { name: 'Text', styles: { base: { textStyle: tok('text.lead'), maxWidth: '32em', customCss: 'text-wrap: pretty' }, desktop: { columnSpan: '5' } } })
        ])
      ])
    ]),
    b.el('meetings', 'ol', { name: 'The meetings after it', styles: { base: { background: tok('color.surface'), color: tok('color.text'), customCss: 'display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); list-style-type: none; padding-inline-start: 0' }, tablet: { customCss: 'grid-template-columns: minmax(0, 1fr)' }, phone: { customCss: 'grid-template-columns: minmax(0, 1fr)' } } }, [
      meeting('facts', 'table-2', 'Then one page, to correct', 'We gather the figures and the documents, and write down what we understood. You cross out what we got wrong.', '50% 70%'),
      meeting('plan', 'table-3', 'Then a plan, to take home', 'The options, what each would mean for you, which we would choose and why. Read it somewhere else. Decide later.', '50% 70%'),
      meeting('forms', 'table-4', 'Then our side fills up', 'Once you have decided, the applications, the transfers and the providers are ours to deal with. We tell you what happens next.', '50% 70%'),
      meeting('years', 'table-5', 'Then, years later, the same plan', 'We meet when you choose, and whenever something important changes, and alter the plan to fit.', '50% 70%')
    ])
  ];
}

/** The services: the collection's entries, and the rows Home's list of them keeps for when it is disconnected. */
const SERVICES = [
  known('en_retirement', {
    title: 'Retirement and later-life planning',
    slug: 'retirement-planning',
    draft: false,
    publishedAt: '2026-06-03',
    excerpt: 'Working out whether what you have will support the life you want, and how and when to draw on it.',
    values: {
      object: sampleRef('clock-cosy'),
      decideNow: 'What does a year cost you?',
      decideYear: 'When would you like to stop?',
      decideLater: 'Which savings go first?',
      decideWait: 'The house.',
      suitedTo: 'People within a few years of retiring, and people already retired',
      covers: 'Reviewing what you have, planning income, deciding when and how to draw on pensions and savings, planning for care',
      firstStep: 'A conversation about when you would like to stop work and what a good retirement looks like to you'
    },
    body: [
      'Retirement is the point at which saving turns into spending, and the decisions that follow are hard to reverse. We help you see the whole picture before you make them.',
      '## Where you stand',
      'We bring together what you have, from pensions to savings to property, and what you expect to spend, including the things that are easy to forget: help for children, a car, a roof. We show you the picture in one page.',
      '## Income in retirement',
      'There is more than one way to draw an income, and each makes a different trade between flexibility, certainty and what is left for others. We set out the options and the reasons for the one we recommend, and we say what could make it wrong.',
      '## Timing',
      'When you stop work, and when you start drawing different pots, matters. We help you work out the order, and what to do if your plans change.',
      '## Later life',
      'We help you think ahead about care, about who may need to act for you, and about what you want your family to know, so that decisions are made with you rather than for you.'
    ].join('\n\n')
  }),
  known('en_family', {
    title: 'Planning around a family change',
    slug: 'family-change-planning',
    draft: false,
    publishedAt: '2026-06-02',
    excerpt: 'Working out which financial decisions need attention now and which can wait, at a pace you can manage.',
    values: {
      object: sampleRef('coat-rail'),
      decideNow: 'Who depends on you?',
      decideYear: 'Is there a bill with a date on it?',
      decideLater: 'Whose name should be in the will?',
      decideWait: 'Moving.',
      suitedTo: 'Families dealing with a change: a marriage, a separation, a new child, an inheritance or a bereavement',
      covers: 'Working out what the change means for income and commitments, protecting the people who depend on you, setting priorities',
      firstStep: 'A conversation about what has changed and what feels most pressing'
    },
    body: [
      'Big changes in a family arrive with decisions about money attached, often when it is hardest to think about them. Our job is to separate what needs deciding now from what can wait.',
      '## What has changed',
      'We start with the facts: who depends on you, what has changed in your income and commitments, and what is time-limited. We write it down so that you have something to refer back to.',
      '## Protecting the people who rely on you',
      'We help you think through what would happen to the people who depend on you if your circumstances changed again, and what, if anything, you would want in place.',
      '## Setting priorities',
      'There is rarely enough money for everything at once. We help you rank what matters, decide the order and agree what can safely be postponed.',
      '## At your pace',
      'Some changes, such as a bereavement, are not the moment for large decisions. We will tell you honestly which ones can wait, and we will be there when you are ready.'
    ].join('\n\n')
  }),
  known('en_owners', {
    title: 'Planning for owner-managed businesses',
    slug: 'business-owner-planning',
    draft: false,
    publishedAt: '2026-06-01',
    excerpt: 'Personal financial planning for people who own a company or partnership, including taking income and planning for a sale or step back.',
    values: {
      object: sampleRef('sign-half-painted'),
      decideNow: 'What if the firm stopped paying you?',
      decideYear: 'What have you and your partners agreed?',
      decideLater: 'Who would buy it?',
      decideWait: 'What to do on the first Monday.',
      suitedTo: 'Owners of small companies and partnerships',
      covers: 'Separating business and personal finances, planning how to take income, preparing for a sale, a succession or stepping back',
      firstStep: 'A conversation about how the business pays you, and what you want from it in the next few years'
    },
    body: [
      'For many owners the business is both the income and the main asset, and personal planning gets postponed until it is crowded out. We help you plan for yourself as well as for the business.',
      '## Separating the business from your own finances',
      'We look at how you take income from the business, what you would need if you stopped, and what would happen to your family’s finances if you could not work. The answers often point to simple changes.',
      '## Taking income',
      'There is more than one way to take money out of a business, and each has consequences. We set them side by side and, where it matters, work alongside your accountant.',
      '## Planning for the future of the business',
      'Selling, passing the business on or stepping back takes years of preparation. We help you decide what you would like to happen, work out what that would mean for your own plan and think about when to start.',
      '## Working with your other advisers',
      'We do not replace your accountant or your lawyer. We work with them, with your permission, so that advice points the same way.'
    ].join('\n\n')
  })
];

export const FINANCIAL_ADVISER_KIT: SiteKit = siteKit(
  {
    id: 'financial-adviser',
    name: 'Financial adviser',
    description:
      'For financial advisers and planning practices: leads with an example plan stepping down by age and the situations clients come with, with services as a collection, how the engagement works, the planners, plain-language guides and a form to arrange an introduction.',
    siteTypes: ['business'],
    variation: 'evergreen',
    tags: ['financial adviser', 'financial advisor', 'financial planner', 'financial planning', 'retirement planning', 'ifa', 'money guides', 'professional services'],
    sampleSiteName: 'Westmere Planning',
    siteDescription: '{siteName} is a financial planning practice for individuals, families and owner-managed businesses. General information, not personal advice.',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: '{siteName}: financial planning for retirement, family changes and owner-managed businesses, set out so you can decide.' }, (b) => {
        const hero = b.place('hero.split', {
          eyebrow: '',
          heading: 'Financial planning for life’s big decisions',
          lead: 'Retirement, family changes and the business you own, set out in the order they arrive.',
          primaryLabel: 'Arrange an introduction',
          primaryLink: pageLink('contact'),
          secondaryLabel: '',
          // The opening is the thing a client receives, and what it is for: one example plan, stepping down as work does,
          // with the life it makes room for opening up above it.
          image: sampleImage('red-canoe'),
          factsHeading: 'An example plan, by age: a couple easing out of work',
          facts: [
            { label: '58', value: 'Add up the pensions, savings and what a year really costs' },
            { label: '60', value: 'Drop to three days; live on savings before pensions' },
            { label: '67', value: 'State pension begins; take less from everything else' },
            { label: '75', value: 'The house, care, and what passes to the family' }
          ]
        }, { variant: { tone: 'default', panel: 'cascade', layout: 'foot' } });
        // Four starting points, read here rather than chosen: each is one reader's situation, set out in a sentence, and
        // How we help (the hero's second action) says how each is usually approached.
        const situations = b.place(
          'features.grid',
          {
            eyebrow: '',
            heading: 'Where people usually are when they get in touch',
            lead: 'Four starting points. Yours may be a mix, or none of them. The introduction is for working that out.',
            items: SITUATIONS.map((x, i) => ({ icon: ['clock', 'users', 'briefcase', 'layers'][i], title: x.label, description: x.value }))
          },
          // The compact grid: the four in one row on a desktop, unlike the accountant's three wide routes.
          { variant: { tone: 'muted', layout: 'four-columns' } }
        );
        const scope = connect(
          b,
          b.place(
            'features.grid',
            { eyebrow: '', heading: 'Three areas of planning', lead: 'Each service has its own page: who it suits, what it covers and how we usually begin.', items: keptRows(SERVICES, 'desc', { en_retirement: 'clock', en_family: 'users', en_owners: 'building-2' }) },
            { variant: { layout: 'sticky-split' } }
          ),
          { collectionId: 'services', sort: [{ field: 'publishedAt', direction: 'desc' }] },
          { title: 'title', description: 'excerpt', link: 'entryLink' }
        );
        // What a client leaves with, not the stages again: Our process has those in full.
        const process = b.place(
          'content.media',
          {
            eyebrow: '',
            heading: 'What you take away',
            body: ['Planning should leave you with something you can read again a year later. After each stage we write down what we heard, what we suggest and why.'],
            points: [
              { text: 'A summary of where you stand, for you to correct' },
              { text: 'A written plan: the options, our recommendation and the reasons' },
              { text: 'A review at intervals you choose, and when life changes' }
            ],
            image: sampleImage('planning-table'),
            pointStyle: 'number',
            actionLabel: 'More on our process',
            actionLink: pageLink('our-process'),
            linkLabel: ''
          },
          { variant: { layout: 'media-end', tone: 'inverse' } }
        );
        const team = b.place('team.grid', {
          eyebrow: '',
          heading: 'The people you will meet',
          lead: 'Two planners. Whoever you meet first keeps your plan.',
          people: [
            { portrait: sampleImage('w-clara-vance'), name: 'Clara Vance', role: 'Founder and planner', bio: 'Clara works with people approaching retirement and families facing a change, and leads the practice.' },
            { portrait: sampleImage('w-daniel-reyes'), name: 'Daniel Reyes', role: 'Planner', bio: 'Daniel works with owner-managed businesses and with people starting to put their finances in order.' }
          ]
        }, { variant: { layout: 'rows', tone: 'default' } });
        const resources = b.place(
          'blog.posts',
          { eyebrow: '', heading: 'Notes you can read before we meet', lead: 'Guides to the questions people ask first.', collection: 'resources', count: 3, showReadMore: true, readMoreLabel: 'Read the guide' },
          { variant: { tone: 'muted', layout: 'text' } }
        );
        const cta = b.place('cta.banner', {
          eyebrow: '',
          heading: 'Start with a conversation',
          lead: 'Tell us a little about your situation and we will arrange an introduction by phone, video or in person.',
          primaryLabel: 'Arrange an introduction',
          primaryLink: pageLink('contact'),
          secondaryLabel: '', note: 'We reply by email.'
        }, { variant: { tone: 'close' } });
        return [hero, situations, process, scope, team, resources, cta];
      }),
      // What somebody might say on the first call, as large as the page, and then the answer to each part of it; last, what
      // the firm would hand to somebody else.
      kitPage({ key: 'how-we-help', title: 'How we help', route: '/how-we-help/', description: 'The situations {siteName} helps with and what is in and out of scope.' }, (b) => {
        const column = { layout: 'stack', width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto' };
        const said = (id: string, words: string) =>
          b.el(id, 'span', { name: 'What they said', link: { type: 'anchor', target: `reply-${id}` } as never, styles: { base: { color: tok('color.field-mark'), customCss: 'display: inline; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 0.16em' }, 'base:hover': { textDecorationThickness: '5px' } } }, [b.text(`${id}-words`, 'span', words, { name: 'Words' })]);
        const line = (id: string, words: string) => b.text(id, 'span', words, { name: 'Words' });
        const speech = b.el('speech', 'section', { name: 'What people say', styles: { base: { background: tok('color.field'), color: tok('color.on-field'), paddingBlock: tok('space.2xl'), paddingInline: tok('container.gutter') }, desktop: { paddingBlock: tok('space.3xl') } } }, [
          b.el('speech-column', 'div', { name: 'Title and words', styles: { base: { ...column, gap: tok('space.xl') } } }, [
            b.el('speech-title', 'div', { name: 'Title', styles: { base: { layout: 'stack', gap: tok('space.xs') } } }, [
              b.text('title', 'h1', 'How we help', { name: 'Title', styles: { textStyle: tok('text.h3'), fontWeight: '600' } }),
              b.text('lead', 'p', 'Nobody rings and asks for financial planning. It comes out more like this.', { name: 'Lead', styles: { textStyle: tok('text.lead'), maxWidth: '34em', customCss: 'text-wrap: pretty' } })
            ]),
            b.el('words', 'p', { name: 'What people say', styles: { base: { textStyle: tok('text.display'), fontWeight: '400', customCss: 'line-height: 1.22; text-wrap: pretty' }, phone: { textStyle: tok('text.h1'), fontWeight: '400', customCss: 'line-height: 1.3' } } }, [
              line('w1', '“I’m 61, and I keep'), said('retiring', 'thinking about stopping work.'),
              line('w2', 'Our daughter'), said('family', 'has just had a baby,'),
              line('w3', 'and we want to help. I still'), said('business', 'run the firm with my brother.'),
              line('w4', 'And the pensions? I’ve'), said('mess', 'honestly lost track.”')
            ])
          ])
        ]);
        const reply = (id: string, quoted: string, answer: string, label: string, link: unknown) =>
          b.el(`reply-${id}`, 'article', { name: quoted, anchor: `reply-${id}`, styles: { base: { layout: 'stack', gap: tok('space.sm') }, desktop: { layout: 'grid', gridTemplate: 'site', columnGap: tok('grid.gutter'), align: 'start' } } }, [
            b.text(`reply-${id}-said`, 'h3', quoted, { name: 'What they said', styles: { base: { textStyle: tok('text.h2'), color: tok('color.brand'), customCss: 'text-wrap: balance' }, desktop: { columnSpan: '4' } } }),
            b.el(`reply-${id}-words`, 'div', { name: 'Reply', styles: { base: { layout: 'stack', gap: tok('space.sm'), align: 'start' }, desktop: { columnSpan: '8', customCss: 'padding-block-start: 0.35em' } } }, [
              b.text(`reply-${id}-text`, 'p', answer, { name: 'Reply', styles: { textStyle: tok('text.h3'), fontWeight: '400', maxWidth: '34em', customCss: 'line-height: 1.5; text-wrap: pretty' } }),
              b.link(`reply-${id}-link`, link as never, label, 'text', { name: 'More', icon: 'arrow-right' })
            ])
          ]);
        const replies = b.el('replies', 'section', { name: 'Reply', anchor: 'situations', styles: { base: { paddingBlock: tok('space.2xl'), paddingInline: tok('container.gutter') }, desktop: { paddingBlock: tok('space.3xl') } } }, [
          b.el('replies-column', 'div', { name: 'Replies', styles: { base: { ...column, gap: tok('space.2xl') } } }, [
            b.text('replies-title', 'h2', 'And we’d say', { name: 'Heading', styles: { textStyle: tok('text.h1') } }),
            reply('retiring', '“thinking about stopping work”', 'Then the first thing is what a year costs you, not what your pensions are worth. Once we know that, we can set out when you could stop, what you would draw on first, and what each choice leaves you able to change.', 'Retirement and later-life planning', entry('en_retirement')),
            reply('family', '“has just had a baby”', 'Congratulations. Nothing here is urgent, so we’d separate what needs deciding this year from what can wait. Helping now and helping later are different sums, and neither should cost you your own plans.', 'Planning around a family change', entry('en_family')),
            reply('business', '“run the firm with my brother”', 'Then your pay, your savings and your way out are all in one place. We’d look at what you would need if the firm stopped paying you, and what you and your brother have agreed, and written down, about one of you leaving.', 'Planning for owner-managed businesses', entry('en_owners')),
            reply('mess', '“I’ve honestly lost track”', 'Most people have. Bring whatever you can find, in whatever state it is in. We list it on one page, say what each thing is for, and tell you what to keep, what to change and what to leave alone.', 'How the work goes', pageLink('our-process'))
          ])
        ]);
        const limits = b.el('limits', 'section', { name: 'What we do not do', styles: { base: { background: tok('color.surface-alt'), paddingBlock: tok('space.2xl'), paddingInline: tok('container.gutter') }, desktop: { paddingBlock: tok('space.3xl') } } }, [
          b.el('limits-column', 'div', { name: 'What we do not do', styles: { base: { ...column, gap: tok('space.lg') } } }, [
            b.text('limits-title', 'h2', 'We don’t do your books, file your tax return or act as your solicitor.', { name: 'Heading', styles: { textStyle: tok('text.h1'), maxWidth: '20em', customCss: 'text-wrap: balance' } }),
            b.text('limits-text', 'p', 'When one of those is what you need, we say so and, if you like, work alongside them. And we won’t mention a product until the plan says what it is for.', { name: 'Text', styles: { textStyle: tok('text.lead'), maxWidth: '36em', customCss: 'text-wrap: pretty' } })
          ])
        ]);
        return [speech, replies, limits, b.place('cta.banner', { eyebrow: '', heading: 'Say it however it comes out', lead: 'Two lines will do. The introduction is a conversation, not a form to fill.', primaryLabel: 'Arrange an introduction', primaryLink: pageLink('contact'), secondaryLabel: '', note: 'We reply by email.' }, { variant: { tone: 'close', layout: 'line' } })];
      }),
      kitPage({ key: 'our-process', title: 'Our process', route: '/our-process/', description: 'How an engagement with {siteName} works, from the first conversation to regular reviews.' }, (b) => [
        ...theSameTable(b),
        b.place('faq.list', {
          eyebrow: '',
          heading: 'About the process',
          lead: 'Short answers to what people ask before they arrange an introduction.',
          items: [
            { question: 'Do I have to continue after the first conversation?', answer: ['No. The introduction is for both sides to decide whether working together makes sense.'] },
            { question: 'How long does it take to get a plan?', answer: ['That depends on how much there is to gather and how quickly you want to move. We agree a rough timetable at the first meeting and keep to it, or tell you why we cannot.'] },
            { question: 'Can I bring someone with me?', answer: ['Yes. Many people bring a partner or a relative. Planning goes better when the people it affects are part of the conversation.'] },
            { question: 'What do you need from me, and what do you not?', answer: ['We need the facts of your situation and your goals. We do not need account numbers, passwords or identity documents to arrange an introduction, and please do not send them through the contact form.'] }
          ]
        }),
        b.place('cta.banner', { eyebrow: '', heading: 'The kettle is on', lead: 'The first meeting is a conversation about your situation. You decide afterwards whether to go further.', primaryLabel: 'Arrange an introduction', primaryLink: pageLink('contact'), secondaryLabel: '', note: 'We reply by email.' }, { variant: { tone: 'close' } })
      ]),
      kitPage({ key: 'about', title: 'About', route: '/about/', description: 'About {siteName}: how we work and the people you will meet.' }, (b) => [
        b.place('intro.page', { eyebrow: '', heading: 'A practice that explains itself', lead: 'We work with a limited number of people at a time, so that each plan gets the attention it needs.', image: sampleImage('consultation-room') }, { variant: { tone: 'intro', layout: 'panorama' } }),
        b.place('content.text', {
          eyebrow: '',
          heading: 'We say what we think, and why',
          body: [
            'Financial advice can feel like a performance for people who do not already know the vocabulary. We try to do the opposite: explain the options, say which we would choose and give the reasons, so that you can disagree with us and still be well informed.',
            'We would rather tell you that nothing needs to change than propose something to justify a meeting. After each important conversation you get a summary of it, and the plan is looked at again at intervals you choose.'
          ]
        }),
        b.place(
          'team.grid',
          {
            eyebrow: 'The team',
            heading: 'The people you will meet',
            lead: 'Both of us meet new clients, and both read your plan.',
            people: [
              {
                portrait: sampleImage('p-clara-vance'),
                name: 'Clara Vance',
                role: 'Founder and planner',
                bio: 'Clara founded {siteName} to give planning advice that people can follow. She works with people approaching retirement and with families facing a change, and leads the practice.'
              },
              {
                portrait: sampleImage('p-daniel-reyes'),
                name: 'Daniel Reyes',
                role: 'Planner',
                bio: 'Daniel works with owner-managed businesses and with people starting to put their finances in order. He prefers a clear one-page summary to a long report.'
              }
            ]
          },
          { variant: { tone: 'muted', layout: 'wide' } }
        ),
        b.place('cta.banner', { eyebrow: '', heading: 'Meet us before you decide', lead: 'An introduction is a conversation about your situation and how we work. Nothing more.', primaryLabel: 'Arrange an introduction', primaryLink: pageLink('contact'), secondaryLabel: '', note: 'We reply by email.' }, { variant: { tone: 'close' } })
      ]),
      kitPage({ key: 'contact', title: 'Contact', route: '/contact/', description: 'Arrange an introduction with {siteName}: tell us what you would like to talk about.' }, (b) => [
        // The first meeting, as the visitor will find it: a planner, and an empty chair. The picture stays beside the form
        // while it is filled in, and above it on a phone; without the picture the form takes the page.
        b.el('introduction', 'div', { name: 'Picture and form', styles: { base: { layout: 'stack' }, desktop: { customCss: 'display: grid; grid-template-columns: repeat(auto-fit, minmax(26rem, 1fr)); align-items: start' } } }, [
          b.el('introduction-side', 'div', { name: 'Picture', collapseEmpty: true, styles: { base: { background: tok('color.intro') }, desktop: { customCss: 'align-self: stretch' } } }, [
            b.image('introduction-picture', sampleImage('other-chair'), {
              name: 'The first meeting',
              styles: { base: { width: 'fill', aspectRatio: '1/1', objectFit: 'cover' }, tablet: { aspectRatio: '16/10', customCss: 'object-position: 50% 12%' }, desktop: { aspectRatio: 'auto', objectPosition: '62% 50%', position: 'sticky', top: 'calc(var(--so-header-offset, 4rem))', height: 'calc(100svh - var(--so-header-offset, 4rem))', minHeight: '34rem', maxHeight: '60rem' } }
            })
          ]),
          b.place('contact.form', {
            eyebrow: 'Arrange an introduction',
            heading: 'The other chair is yours',
            headingLevel: 'h1',
            lead: 'Tell us what you would like to talk about and how to reach you. Please do not include account numbers, balances or identity documents in this form.',
            stepsHeading: 'Towards a first meeting',
            steps: [
              { title: 'We reply by email', text: 'Usually to arrange an introduction by phone, video or in person.' },
              { title: 'First conversation', text: 'We ask about your situation and what you want, and you ask us anything. There is no commitment to go further.' },
              { title: 'A short written summary', text: 'If you go further, we gather the facts together and send what we understood, so you can correct it.' }
            ],
            contacts: CONTACT,
            fields: [
              { label: 'Name', name: 'name', type: 'text', required: true, placeholder: '' },
              { label: 'Email', name: 'email', type: 'email', required: true, placeholder: '' },
              { label: 'Phone', name: 'phone', type: 'tel', required: false, placeholder: '', hint: 'Optional.' },
              {
                label: 'What would you like to talk about?',
                name: 'service-interest',
                type: 'select',
                required: true,
                placeholder: 'Choose a service',
                options: [
                  { label: 'Retirement and later-life planning', value: 'retirement' },
                  { label: 'Planning around a family change', value: 'family' },
                  { label: 'Planning for an owner-managed business', value: 'business' },
                  { label: 'Not sure yet', value: 'not-sure' }
                ]
              },
              {
                label: 'How would you prefer to meet?',
                name: 'meeting-preference',
                type: 'choice',
                required: false,
                options: [
                  { label: 'By phone', value: 'phone' },
                  { label: 'By video', value: 'video' },
                  { label: 'In person', value: 'in-person' }
                ]
              },
              { label: 'Anything you would like us to know beforehand', name: 'message', type: 'textarea', required: false, placeholder: '', hint: 'In general terms. No account numbers, balances or documents, please.' }
            ],
            provider: 'endpoint',
            endpoint: '',
            accessKey: '',
            submitLabel: 'Send message',
            whatNext: 'We reply by email.',
            privacyNotice: privacyNotice('We use these details to arrange an introduction by email. Nothing on this site is personal advice.')
          }, { variant: { layout: 'letter' } })
        ])
      ]),
      kitPage({ key: 'disclosures', title: 'Disclosures', route: '/disclosures/', description: 'General information about this website: it is not personal advice, and the value of investments can fall as well as rise.', inMenu: false }, (b) => [
        b.place('intro.page', { eyebrow: 'Disclosures', heading: 'About the information on this site', lead: 'What this website is, and what it is not.', showBreadcrumbs: true }),
        b.place('content.text', {
          eyebrow: '',
          heading: 'General information, not personal advice',
          body: [
            'The pages of this website are general information about the practice and about financial planning. They do not take account of your objectives, your financial situation or your needs, and they are not personal advice. Please do not act on them without advice that does.',
            'The value of investments can fall as well as rise, and you may get back less than you put in. Tax treatment depends on individual circumstances and can change.',
            'Nothing on this website is an offer or a recommendation to buy or sell any investment or product.'
          ]
        })
      ]),
      privacyPage('hello@westmereplanning.example', 'What we use to arrange an introduction and what to leave until we meet.', [
        { title: 'Arranging a conversation', body: ['We ask for your name, email and the service you are interested in so a planner can reply. You can also share a phone number, say how you would like to meet and send a short message.'] },
        { title: 'Personal records', body: ['There is no need to send account numbers, passwords or identity documents to arrange a conversation. Please leave them out of the form.'] }
      ])
    ],
    collections: [
      {
        key: 'services',
        settings: {
          name: 'Services',
          singularName: 'Service',
          kind: 'structured',
          route: '/services/',
          description: 'The services of {siteName}: retirement planning, planning around family changes, and planning for owner-managed businesses.',
          fields: {
            suitedTo: { type: 'string', label: 'Who it suits' },
            covers: { type: 'string', label: 'What it covers' },
            firstStep: { type: 'string', label: 'First step' },
            object: { type: 'image', label: 'What it looks like', default: { assetId: null, alt: '' }, description: 'An upright picture beside the decisions: an ordinary thing that shows what is changing.' },
            decideNow: { type: 'string', label: 'To decide now', description: 'The page opens on the decisions in the order they matter, each set smaller than the one before. Leave any of them empty.' },
            decideYear: { type: 'string', label: 'This year' },
            decideLater: { type: 'string', label: 'Later' },
            decideWait: { type: 'string', label: 'It can wait' }
          },
          cardFields: ['suitedTo']
        },
        entryLayout: 'financial-adviser-service-entry',
        archiveLayout: 'financial-adviser-service-archive',
        inMenu: true,
        entries: SERVICES
      },
      {
        key: 'resources',
        settings: {
          name: 'Resources',
          singularName: 'Resource',
          kind: 'editorial',
          route: '/resources/',
          description: 'Guides from {siteName} to the questions people ask first. General information, not personal advice.',
          fields: {
            firstDate: { type: 'string', label: 'The first date', default: '', description: 'The page opens on two dates and the time between them.' },
            between: { type: 'string', label: 'What happens in between', default: '', multiline: true },
            secondDate: { type: 'string', label: 'The second date', default: '' },
            dates: { type: 'list', label: 'Dates to bring', itemLabel: 'Date', titleField: 'what', default: [], fields: { what: { type: 'string', label: 'Which date', required: true } } },
            firstFigure: { type: 'string', label: 'A figure to find out', default: '', description: 'On the index, each guide shows the figures it helps with and a blank for each.' },
            firstUnit: { type: 'string', label: 'How often that is', default: '' },
            secondFigure: { type: 'string', label: 'A second figure', default: '' },
            secondUnit: { type: 'string', label: 'How often that is', default: '' }
          },
          taxonomies: {
            categories: {
              label: 'Categories',
              terms: { choosing: { label: 'Choosing an adviser' }, retirement: { label: 'Retirement' }, business: { label: 'Business owners' } }
            }
          },
          // Topics are labels on each row and page, not pages of their own: nothing on the site links to a topic's list.
          termArchives: false
        },
        entryLayout: 'financial-adviser-resource-entry',
        archiveLayout: 'financial-adviser-resource-archive',
        inMenu: true,
        entries: [
          {
            title: 'Questions worth asking before you choose a financial adviser',
            slug: 'choosing-an-adviser',
            terms: { categories: ['choosing'] },
            publishedAt: '2026-11-12',
            draft: false,
            authors: [{ credit: 'Clara Vance' }],
            excerpt: 'A short list of questions to put to any adviser, including us, before you decide to work together.',
            values: {
              firstDate: 'The plan arrives',
              between: 'You change job. You move house. You cannot find the page about the pension. Before you choose, ask who you would ring, and whether ringing costs anything.',
              secondDate: 'The next review',
              dates: [{ what: 'The day you would have the plan in writing' }, { what: 'The first review, and who arranges it' }, { what: 'How much notice you would have to give' }],
              firstFigure: 'What the plan costs to write', firstUnit: 'once',
              secondFigure: 'What it costs to look after', secondUnit: 'a year'
            },
            body: [
              'Choosing an adviser is a decision like any other: better made with some questions ready. These are the ones we would ask.',
              '## How will you work with me?',
              'You should be able to find out what the first meetings are for, what you will receive in writing and how often you will hear from the adviser afterwards.',
              '## How are you paid?',
              'Ask, and ask for it in writing before any work starts. Whatever the arrangement, you should understand what you are paying for and how it could change.',
              '## What do you not do?',
              'A good adviser can say where their work stops and when they would refer you to someone else.',
              '## Who else is involved?',
              'Find out who will do the work and whether it is shared with other people or firms.',
              '## What do you need from me?',
              'The answer shows what the adviser will base advice on. It should be your goals and circumstances, not a product.',
              'Keep your own notes of the answers. If an adviser is happy to be asked, that is a good sign in itself.'
            ].join('\n\n')
          },
          {
            title: 'Retirement income: the decisions to make before the first payment',
            slug: 'retirement-income-decisions',
            terms: { categories: ['retirement'] },
            publishedAt: '2026-10-08',
            draft: false,
            authors: [{ credit: 'Clara Vance' }],
            excerpt: 'Most people spend years saving for retirement and an afternoon deciding how to draw on it. These are the questions that deserve more time.',
            values: {
              firstDate: 'Your last payslip',
              between: 'The standing orders still go out. Money may be coming from several places, all on different days. This is the stretch that needs a plan of its own.',
              secondDate: 'Your first pension payment',
              dates: [{ what: 'Your last day at work' }, { what: 'The day each pension can start' }, { what: 'The last mortgage payment' }, { what: 'The month the car gives up' }],
              firstFigure: 'What an ordinary month costs at home', firstUnit: 'a month',
              secondFigure: 'What comes in whatever happens', secondUnit: 'a month'
            },
            body: [
              'Saving for retirement and drawing on it are different skills. This guide is general information and not personal advice: the right answers depend on your own situation.',
              '## How much do you need, month to month?',
              'Write down what you spend now, then consider what will go down (commuting, perhaps) and what may go up (travel, help for family, health). A rough figure is more useful than none.',
              '## Which income is certain, and which is not?',
              'List what you will receive regardless of markets and what depends on them. The balance between the two affects how comfortable you will be with ups and downs.',
              '## When do you start?',
              'Starting earlier or later changes what is available. Ask what each date would mean for you, not only what it would mean on average.',
              '## What do you want to leave?',
              'Some people want to leave as much as possible. Others want to spend most of it. Neither is wrong, but the plan is different for each.',
              '## Who else needs to know?',
              'Tell the people who may need to help you what exists and where it is kept. It will save them a great deal of effort.'
            ].join('\n\n')
          },
          {
            title: 'Selling or stepping back from your business: what to think about first',
            slug: 'stepping-back-from-your-business',
            terms: { categories: ['business'] },
            publishedAt: '2026-09-03',
            draft: false,
            authors: [{ credit: 'Daniel Reyes' }],
            excerpt: 'A sale or a step back takes years to prepare. These are the questions worth asking yourself long before you meet a buyer.',
            values: {
              firstDate: 'You stop running the business',
              between: 'Some sales are paid for over years. Somebody else has the keys, and you are still waiting for part of the price. What will the house run on until then?',
              secondDate: 'The last of the money arrives',
              dates: [{ what: 'The end of the lease' }, { what: 'The day the accounts are ready' }, { what: 'How long you have agreed to stay on' }, { what: 'When the last payment is due' }],
              firstFigure: 'What the business pays towards home now', firstUnit: 'a year',
              secondFigure: 'What you would need without it', secondUnit: 'a year'
            },
            body: [
              'Many owners think about a sale or a step back only when a buyer or a health scare forces the question. A little earlier thinking gives you more choices. This is general information, not personal advice.',
              '## What do you want from it?',
              'A sale, a gradual handover to colleagues and a quiet wind-down lead to different places. Decide what matters most to you: money, the people, the name or your time.',
              '## What would you need from it?',
              'Work out roughly what the rest of your finances would need from the business, and whether that is realistic. The answer shapes how you approach everything else.',
              '## How much of the business is you?',
              'If customers and staff depend on you personally, the business is harder to hand on. Ask what could change over the next few years.',
              '## Who will you ask?',
              'You are likely to need an accountant, a lawyer and a planner who can talk to each other. Choose them before you need them.',
              '## When should you start?',
              'Earlier than feels necessary. Even small changes made years ahead leave more options open.'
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
        ctaStyle: 'secondary',
        links: [
          { label: 'How we help', link: pageLink('how-we-help') },
          { label: 'Services', link: collectionLink('services') },
          { label: 'Our process', link: pageLink('our-process') },
          { label: 'About', link: pageLink('about') },
          { label: 'Resources', link: collectionLink('resources') }
        ],
        ctaLabel: 'Arrange an introduction',
        ctaLink: pageLink('contact')
      })
    ],
    footer: (b) => [
      b.place('shell.footer', {
        siteName: '{siteName}',
        tagline: 'Financial planning for the big decisions in family, work and retirement.',
        linksHeading: 'The practice',
        links2Heading: 'Planning',
        links: [
          { label: 'How we help', link: pageLink('how-we-help'), column: '1' },
          { label: 'Our process', link: pageLink('our-process'), column: '1' },
          { label: 'About', link: pageLink('about'), column: '1' },
          { label: 'Contact', link: pageLink('contact'), column: '1' },
          { label: 'Services', link: collectionLink('services'), column: '2' },
          { label: 'Resources', link: collectionLink('resources'), column: '2' }
        ],
        contact: [
          { term: 'Email', label: 'hello@westmereplanning.example', link: { type: 'email', target: 'hello@westmereplanning.example' } },
          { term: 'Phone', label: '+1 555 0147', link: { type: 'tel', target: '+15550147' } },
          { term: 'Office', label: '8 Westmere Row, Ashford', link: NO_LINK },
          { term: 'Hours', label: 'Monday to Friday, 9am to 5pm', link: NO_LINK }
        ],
        // The firm's own disclosures, on every page: the few lines a visitor must see, and the way to the full text.
        noticeHeading: 'Important information',
        notice: [
          'The information on this website is general information, not personal advice. It does not take account of your objectives, financial situation or needs.',
          'The value of investments can fall as well as rise, and you may get back less than you put in. Tax treatment depends on individual circumstances and can change.'
        ],
        noticeLinkLabel: 'Read the full disclosures',
        noticeLink: pageLink('disclosures'),
        copyright: '© {year} {siteName}.',
        legal: [{ label: 'Disclosures', link: pageLink('disclosures') }, { label: 'Privacy', link: pageLink('privacy') }]
      })
    ]
  }
);
