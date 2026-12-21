/**
 * The Clear Path Learning kit: a small, independent tutor's website. It explains who the lessons are for (routes by
 * learner level), how a first conversation and the lessons work, what the formats are, and how to ask. It makes no
 * promise about grades or exam results, and states no qualifications: those are the tutor's to add.
 *
 * Route plan
 *   /                         Home            hero.marked, content.media (tutor), routes.audience (the
 *                                             learner levels), content.steps-media (a lesson), info.panel, cta.banner
 *   /programmes/              Programmes      the `programmes` collection's index (collection archive, layout
 *                                             tutor-coach-programmes)
 *   /programmes/<slug>/       Programme       one entry of `programmes` (layout tutor-coach-programme)
 *   /approach/                Approach        content.worked (opening), content.steps, content.text, cta.banner
 *   /first-lesson/            First lesson    intro.page, content.checklist, content.worked (writing), info.panel, cta.banner
 *   /about/                   About           hero.split (portrait at the page edge), content.worked, info.panel, content.text,
 *                                             cta.banner
 *   /faqs/                    FAQs            faq.list (opening, with the question pencil)
 *   /contact/                 Contact         contact.form (a page of the exercise book, with the contacts; not connected)
 *
 * Collections: `programmes` (4, entry and index pages), `faqs` (6,
 * data only: each question and answer feeds the FAQs page). Edit the tutor’s profile on About and the four steps on
 * Approach. The four programmes' subject is their category and their learner level a grouping of its own, so the
 * Home routes link straight to one level's archive.
 *
 * Setup state, for the author and not the visitor: the enquiry form is not connected (no endpoint), no scheduler
 * is linked (a tutor who uses one adds a block.callout with its link to Contact), and fees, hours, address and
 * qualifications are placeholders the tutor replaces.
 */
import type { SiteKit } from '@catalogue/content';
import { collectionLink, kitPage, pageLink, sampleImage, sampleRef, siteKit } from '@catalogue/content-dsl';
import { connectQuestions } from '../connections';
import { demoDate } from './dates';

const PROGRAMMES = '@collection:programmes';
const NO_LINK = { type: 'none', target: '' };
const level = (id: string) => ({ ...collectionLink('programmes'), term: { taxonomy: 'levels', id } });

/** The four steps of working together, on Approach. */
const STEPS = [
  { icon: 'message-circle', title: 'You get in touch', description: 'Tell us the learner’s level, what feels hard at the moment and what you’d like to practise.' },
  { icon: 'search', title: 'An introductory conversation', description: 'We talk it through, and look at a piece of the learner’s own work if they are happy to share one. We say honestly whether lessons are likely to help.' },
  { icon: 'map', title: 'A plan you can read', description: 'If we go ahead, you get a short written plan: the first goals, the format and how often we meet.' },
  { icon: 'refresh-cw', title: 'Lessons, then a review', description: 'Each lesson ends with what to practise before the next. After a few weeks we review the plan together and change it if it is not working.' }
];

/** One lesson as the working it leaves on the page: the Approach page's opening. */
const WORKED = [
  { working: '3/4 of 20', title: 'Start with what is secure', description: 'What does the 4 tell you? Four equal parts. The learner knows that already, so the lesson begins there.' },
  { working: '[5] [5] [5] [5]', title: 'Draw it before working it out', description: 'Twenty, shared into four boxes. Now the question can be seen, not only read.' },
  { working: '*[5] [5] [5]* [5]', title: 'Say it back', description: 'The learner shades three boxes and says why, in their own words. If the words run out, that is where the teaching starts.' },
  { working: '5 + 5 + 5 = *15*', title: 'Write it down', description: 'Only now the sum. The answer comes out of the drawing, so there is no rule to forget.' },
  { working: '2/3 of 18 = [ ]', title: 'Try one alone', description: 'Draw three equal groups and shade two. How many are in the shaded groups?', solution: '12. Put six in each group. Two of the groups hold 6 + 6.' }
];

/** Four marks on a learner's page, and what each says about the teaching: shown on About. */
const MARKS = [
  { working: '36 ÷ 4 = ~8~ *?*', title: 'A question in the margin', description: '“What is 4 times 8?” The learner checks and finds the slip before anyone names it.' },
  { working: '36 ÷ 4 = *9*', title: 'The answer in your own hand', description: 'Nadia does not write it in for you. The line you put right yourself is the one you remember.' },
  { working: '*because*', title: 'One word at a time', description: 'In English lessons one spelling or one sentence is chosen to work on. The rest of the page can wait.' },
  { working: '45 ÷ 5 = [ ]', title: 'Something to try at home', description: 'Try the same check with a different pair of numbers. What do you multiply by five to make 45?', solution: '9. Five groups of nine make 45.' }
];

/** The questions that seed the collection and the page preview. */
const FAQS: Array<{ question: string; answer: string }> = [
  { question: 'Who are lessons for?', answer: 'Primary and secondary school learners, sixth-form and college students, and adults returning to maths or English. The programmes page says which level each programme is written for.' },
  { question: 'Do you guarantee better grades?', answer: 'No. Progress depends on the learner, the time and the practice between lessons, so we make no promise about marks or exam results. We agree goals together and review them as we go.' },
  { question: 'What is the difference between one-to-one, small group and online?', answer: 'One-to-one lessons are planned around a single learner. Small groups are a few learners at a similar level working on the same programme. Online lessons are held by video call, one learner at a time, with a shared screen for working through problems.' },
  { question: 'What happens in the introductory conversation?', answer: 'A short, relaxed conversation about the learner, what they find difficult and what they enjoy. It is the way to find out whether lessons are a good fit before anything is agreed.' },
  { question: 'What do lessons cost, and how often do we meet?', answer: 'Nadia explains the fee before you book. Together you choose how often to meet and review that plan after a few weeks.' },
  { question: 'What should I send with my enquiry?', answer: 'Contact details, the programme you are interested in, the learner’s level and the format you prefer. Please do not send health, exam-access or other sensitive details through the form. We can talk about those in the conversation, if you choose to.' }
];

const faqItems = (count = FAQS.length) => FAQS.slice(0, count).map(({ question, answer }) => ({ question, answer: [answer] }));
const stepItems = () => STEPS.map((s, at) => ({ ...s, drawing: ['letter', 'talk', 'plan', 'lesson'][at] }));

const FORM_FIELDS = [
  { label: 'Your name', name: 'name', type: 'text', required: true, placeholder: '' },
  { label: 'Email address', name: 'email', type: 'email', required: true, placeholder: '' },
  { label: 'Phone number', name: 'phone', type: 'tel', required: false, placeholder: '', hint: 'Optional.' },
  {
    label: 'Programme you are asking about',
    name: 'programme',
    type: 'select',
    required: true,
    options: ['Maths confidence', 'Reading and writing club', 'Study skills sessions', 'Adult returners: maths and English', 'Not sure yet'].map((label, i) => ({ id: `programme-${i + 1}`, label, value: label }))
  },
  {
    label: 'Learner level',
    name: 'learner-level',
    type: 'select',
    required: true,
    options: ['Primary school', 'Secondary school', 'Sixth form or college', 'Adult'].map((label, i) => ({ id: `level-${i + 1}`, label, value: label }))
  },
  {
    label: 'Preferred format',
    name: 'format',
    type: 'choice',
    required: true,
    options: ['One-to-one', 'Small group', 'Online', 'No preference'].map((label, i) => ({ id: `format-${i + 1}`, label, value: label }))
  },
  {
    label: 'What would you like to work on?',
    name: 'message',
    type: 'textarea',
    required: false,
    placeholder: '',
    hint: 'A line or two is plenty. Please leave out health, exam-access and other sensitive details.'
  }
];

export const TUTOR_COACH_KIT: SiteKit = siteKit(
  {
    id: 'tutor-coach',
    name: 'Clear Path Learning',
    description:
      'Independent tutoring for school learners and adults. A marked exercise book opens onto lessons by subject and level, a first-lesson checklist, maths and writing exercises with answers, common questions and an enquiry form.',
    siteTypes: ['business', 'personal'],
    tags: ['tutor', 'tutoring', 'private lessons', 'maths tutor', 'reading', 'study skills', 'coach', 'online lessons'],
    variation: 'quiet',
    sampleSiteName: 'Clear Path Learning',
    siteDescription: '{siteName} is an independent tutor offering one-to-one, small-group and online lessons in maths, reading and writing, and study skills.',
    pages: [
      kitPage(
        { key: 'home', title: 'Home', route: '/', description: 'Independent tutoring in maths, reading and writing, and study skills: one-to-one, small group and online.' },
        (b) => [
          // The opening is a page of marked work: what a learner wrote, and the word the tutor adds to it.
          b.place('hero.marked', {
            eyebrow: 'Maths and English with Nadia Brennan',
            heading: 'I can’t do fractions',
            addition: 'yet',
            lead: 'One-to-one and small-group lessons for school learners and adults, online or in person.',
            question: '1/2 + 1/4 =',
            attempt: '2/6',
            answer: '3/4',
            remark: 'A half is two quarters. Now add one more.',
            primaryLabel: 'Ask about lessons',
            primaryLink: pageLink('contact'),
            secondaryLabel: 'See the programmes',
            secondaryLink: collectionLink('programmes')
          }),
          b.place(
            'content.media',
            {
              eyebrow: 'Your tutor',
              heading: 'Nadia Brennan',
              body: [
                'Nadia works with primary school readers, teenagers preparing for exams and adults returning to study. She starts by asking which part feels difficult.',
                'Together you work through one idea, explain it in your own words and choose a task to try at home.'
              ],
              points: [],
              image: sampleImage('tutor-coach-lead'),
              // A reading link, not a button: the page's filled buttons stay the enquiry.
              actionLabel: '',
              linkLabel: 'How Nadia teaches',
              link: pageLink('about')
            },
            { variant: { layout: 'media-end' } }
          ),
          b.place(
            'routes.audience',
            {
              eyebrow: 'Who lessons are for',
              heading: 'From first readers to returning adults',
              lead: '',
              items: [
                { audience: 'Primary school', title: 'Reading and writing', description: 'Reading aloud, talking about books and writing a little each week.', image: sampleImage('tutor-coach-shelf'), linkLabel: '', link: level('primary') },
                { audience: 'Secondary school', title: 'Maths and study skills', description: 'Back to the last idea that was secure, then on from there, one step at a time.', image: sampleImage('tutor-coach-maths'), linkLabel: '', link: level('secondary') },
                { audience: 'Sixth form and college', title: 'Study routines', description: 'Planning a week, taking notes and revising in a way that sticks.', image: sampleImage('tutor-coach-tablet'), linkLabel: '', link: level('post-16') },
                { audience: 'Adults', title: 'Maths and English again', description: 'For a course, for work or for your own satisfaction, at the pace you choose.', image: sampleImage('tutor-coach-lesson'), linkLabel: '', link: level('adult') }
              ]
            },
            { variant: { layout: 'panel', tone: 'muted' } }
          ),
          b.place('content.steps-media', {
            eyebrow: 'Inside a lesson',
            heading: 'How we work through a problem',
            lead: 'A learner starts with a sketch, then explains it aloud. Choose a stage to follow along.',
            stepLabel: 'Stage',
            steps: [
              { title: 'Sketch the problem', description: 'Nadia and the learner draw it before anyone calculates, so the question is clear on the page.', image: sampleImage('tutor-coach-tablet') },
              { title: 'Explain the next step', description: 'The learner says what comes next in their own words. If the words run out, that is where the teaching starts.', image: sampleImage('tutor-coach-lesson') },
              { title: 'Try another alone', description: 'A similar question, with no help, then the same idea again at home.', image: sampleImage('tutor-coach-desk') }
            ]
          }),
          b.place('info.panel', {
            eyebrow: 'Practical details',
            heading: 'Formats, places and times',
            lead: 'How, where and when lessons happen, and what comes first.',
            items: [
              { label: 'Formats', value: 'One-to-one\nSmall group\nOnline', link: NO_LINK },
              { label: 'Where', value: 'Online, or at 12 Cedar Lane', link: NO_LINK },
              { label: 'When', value: 'After school and at weekends, by arrangement', link: NO_LINK },
              { label: 'Fees', value: 'Explained in the introductory conversation, before anything is booked', link: NO_LINK },
              { label: 'Getting ready', value: 'What to expect at your first lesson', link: pageLink('first-lesson') }
            ],
            actionLabel: '',
            actionLink: NO_LINK
          }, { variant: { tone: 'inverse', layout: 'beside' } }),
          b.place(
            'cta.banner',
            {
              eyebrow: 'Introductory enquiry',
              heading: 'Tell us about the learner',
              lead: 'A few details are enough to start: the programme, the level and the format you prefer. Nadia replies to every message herself.',
              primaryLabel: 'Ask about lessons',
              primaryLink: pageLink('contact'),
              secondaryLabel: 'Read the FAQs',
              secondaryLink: pageLink('faqs')
            },
            { variant: { layout: 'answer' } }
          )
        ]
      ),
      kitPage({ key: 'approach', title: 'Approach', route: '/approach/', description: 'How lessons are planned and taught, and what we do not promise.' }, (b) => [
        b.place('content.worked', {
          eyebrow: 'Approach',
          heading: 'One question, worked through together',
          headingLevel: 'h1',
          lead: 'This is how a lesson goes, in maths or in English: from what is already secure to something the learner can do alone.',
          steps: WORKED.map((step, at) => ({ id: `worked-${at + 1}`, ...step })),
          actionLabel: 'Ask about lessons',
          actionLink: pageLink('contact')
        }),
        b.place(
          'content.steps',
          {
            eyebrow: 'Working together',
            heading: 'From the first message to a review',
            lead: 'The same four steps for every learner.',
            steps: stepItems(),
            actionLabel: 'Prepare for your first lesson',
            actionLink: pageLink('first-lesson')
          },
          { variant: { tone: 'inverse', layout: 'drawn' } }
        ),
        b.place('content.text', {
          eyebrow: 'Principles',
          heading: 'What we promise, and what we do not',
          body: [
            '**Practice that fits.** At the end of each lesson, we choose one thing you can try in the time you have before we meet again.',
            '**Honest progress.** We review the plan together after a few weeks and change it if it is not working. We do not promise grades or exam results.'
          ]
        }),
        b.place(
          'cta.banner',
          { eyebrow: 'Next step', heading: 'What is the learner stuck on?', lead: 'Tell us who the learner is and what you hope lessons will help with.', primaryLabel: 'Ask about lessons', primaryLink: pageLink('contact') },
          { variant: { layout: 'answer' } }
        )
      ]),
      kitPage({ key: 'first-lesson', title: 'First lesson', route: '/first-lesson/', description: 'Prepare for your first lesson with Nadia, online or at Cedar Lane. Try a writing exercise and see what goes into your plan.' }, (b) => [
        b.place('intro.page', {
          eyebrow: 'Learning with Nadia',
          heading: 'Your first lesson',
          headingLevel: 'h1',
          lead: 'Bring one question. A sentence you keep changing or a sum you got halfway through is a good place to start.',
          image: sampleImage('tutor-coach-table'),
          caption: 'The study table at 12 Cedar Lane.'
        }),
        b.place('content.checklist', {
          eyebrow: 'Before we meet',
          heading: 'Get ready in a few minutes',
          lead: 'A parent or carer is welcome to sit in. If you don’t have a piece of work to bring, we’ll pick an example together.',
          items: [
            { title: 'Choose a starting point', detail: 'Mark the spot where you got stuck. Leave your first attempt on the page.' },
            { title: 'Find a pencil and paper', detail: 'Keep a page free for a diagram or a second draft.' },
            { title: 'Check how we’re meeting', detail: 'For a video lesson, check your sound and keep the call link handy. In person, meet Nadia at 12 Cedar Lane.' }
          ]
        }),
        b.place('content.worked', {
          eyebrow: 'Try a writing exercise',
          heading: 'Two ideas, one sentence',
          lead: 'Read each line aloud. Can you explain why the path was wet?',
          numbered: false,
          solutionLabel: 'Read one possible answer',
          steps: [
            { working: 'The path was wet.', title: 'What did you notice?', description: 'Start with the detail you can see.' },
            { working: 'It rained all night.', title: 'What happened before?', description: 'This line gives a reason for the first one.' },
            { working: 'The path was wet *because* [ ]', title: 'Join the two ideas', description: 'Finish the sentence, then read it back. Try starting with “Because” too.', solution: 'The path was wet because it rained all night.\n\nBecause it rained all night, the path was wet.' }
          ]
        }, { variant: { tone: 'muted' } }),
        b.place('info.panel', {
          eyebrow: 'At the end',
          heading: 'Your plan for the week',
          lead: 'We write down one thing to practise and how you’ll know when it makes sense. Here’s a plan for the exercise above.',
          items: [
            { label: 'Goal', value: 'Give a reason in a sentence.', link: NO_LINK },
            { label: 'Practice', value: 'Find two details on your way home and join them with “because”.', link: NO_LINK },
            { label: 'Next lesson', value: 'Read it to Nadia. Can you swap the two parts and keep the meaning?', link: NO_LINK }
          ],
          actionLabel: 'See how lessons work',
          actionLink: pageLink('approach')
        }),
        b.place('cta.banner', {
          eyebrow: 'Getting started',
          heading: 'What would you like to work on?',
          lead: 'Ask Nadia about the time, place and fee before you book.',
          primaryLabel: 'Ask about lessons',
          primaryLink: pageLink('contact')
        }, { variant: { layout: 'answer' } })
      ]),
      kitPage({ key: 'about', title: 'About', route: '/about/', description: 'About the tutor behind {siteName}.' }, (b) => [
        b.place(
          'hero.split',
          {
            eyebrow: 'Your tutor',
            heading: 'Nadia Brennan',
            lead: 'Patient, practical lessons for learners who have lost confidence, and for families who want to understand the plan.',
            primaryLabel: 'Ask about lessons',
            primaryLink: pageLink('contact'),
            secondaryLabel: '',
            secondaryLink: NO_LINK,
            dateLabel: '',
            dateDay: '',
            dateTime: '',
            facts: [
              { label: 'Teaches', value: 'Maths, reading and writing, study skills' },
              { label: 'Learners', value: 'Primary school to adults' },
              { label: 'Where', value: 'Online, or at 12 Cedar Lane' }
            ],
            note: '',
            image: sampleImage('tutor-coach-tutor')
          },
          { variant: { tone: 'paper', layout: 'aside', size: 'page' }, overrides: { container: { base: { 'var:copyShare': 7 } } } }
        ),
        b.place('content.worked', {
          eyebrow: 'How Nadia teaches',
          heading: 'What Nadia writes on your work',
          lead: 'First she finds where the working went astray. Then she leaves a question for you to try.',
          steps: MARKS.map((step, at) => ({ id: `mark-${at + 1}`, ...step })),
          numbered: false
        }),
        b.place(
          'info.panel',
          {
            eyebrow: 'Background',
            heading: 'What you can check first',
            lead: 'Families are right to ask, and every answer comes before the first lesson.',
            items: [
              { label: 'Qualifications', value: 'Ask about them before you arrange a lesson', link: NO_LINK },
              { label: 'Safeguarding', value: 'Ask which checks are in place, and to see them', link: NO_LINK },
              { label: 'First lesson', value: 'A parent or carer is welcome to sit in', link: pageLink('first-lesson') }
            ]
          },
          { variant: { tone: 'muted', layout: 'beside' } }
        ),
        b.place('content.text', {
          eyebrow: 'Working with families',
          heading: 'You are part of the plan',
          body: [
            'Parents and carers see the plan, and can ask for a review at any time. Adult learners set their own goals.',
            'Lessons take place online, or at 12 Cedar Lane. Times, formats and fees are agreed in the introductory conversation, before anything is booked.'
          ]
        }),
        b.place(
          'cta.banner',
          { eyebrow: 'Next step', heading: 'Start with a conversation', lead: 'Ask about lessons. Nadia replies to every message herself.', primaryLabel: 'Ask about lessons', primaryLink: pageLink('contact') },
          { variant: { layout: 'answer' } }
        )
      ]),
      kitPage({ key: 'faqs', title: 'FAQs', route: '/faqs/', description: 'Answers to common questions about lessons, formats and fees.' }, (b) => [
        connectQuestions(b, b.place('faq.list', {
          eyebrow: '',
          heading: 'Questions and answers',
          headingLevel: 'h1',
          lead: 'Find out how lessons work, when we agree on fees and what to send with an enquiry.',
          items: faqItems(),
          openFirst: true,
          actionLabel: 'Ask about lessons',
          actionLink: pageLink('contact')
        }, { variant: { tone: 'opening', drawing: 'pencil' } }), 'Ask Nadia about lessons, formats and fees.'),
      ]),
      kitPage({ key: 'contact', title: 'Contact', route: '/contact/', description: 'Ask about lessons with {siteName}.' }, (b) => [
        b.place(
          'contact.form',
          {
            eyebrow: '',
            heading: 'Ask about lessons',
            headingLevel: 'h1',
            lead: 'Choose a level and a subject. If you’re unsure which programme fits, we can work it out together.',
            contacts: [
              { label: 'Email', value: 'lessons@example.com', link: { type: 'email', target: 'lessons@example.com' } },
              { label: 'Phone', value: '+1 555 0142', link: { type: 'tel', target: '+15550142' } },
              { label: 'Where', value: '12 Cedar Lane, or online', link: NO_LINK },
              { label: 'When', value: 'After school and weekends, by arrangement', link: NO_LINK }
            ],
            fields: FORM_FIELDS,
            endpoint: '',
            accessKey: '',
            submitLabel: 'Send enquiry',
            nextStep: 'Your message goes to Nadia, who replies by email.',
            privacyNotice: ['Nadia uses these details to answer your enquiry and discuss a first lesson. Please leave out a child’s full name.']
          },
          { variant: { tone: 'opening', layout: 'exercise' } }
        )
      ])
    ],
    collections: [
      {
        key: 'programmes',
        settings: {
          name: 'Programmes',
          singularName: 'Programme',
          kind: 'structured',
          route: '/programmes/',
          pages: { detail: true, archive: true },
          hasBody: true,
          taxonomies: {
            categories: { label: 'Subject', terms: { maths: { label: 'Maths' }, english: { label: 'Reading and writing' }, 'study-skills': { label: 'Study skills' } } },
            levels: { label: 'Learner level', terms: { primary: { label: 'Primary school' }, secondary: { label: 'Secondary school' }, 'post-16': { label: 'Sixth form and college' }, adult: { label: 'Adult' } } }
          },
          fields: {
            format: {
              type: 'enum',
              label: 'Format',
              default: 'one-to-one',
              options: [
                { value: 'one-to-one', label: 'One-to-one' },
                { value: 'small-group', label: 'Small group' },
                { value: 'online', label: 'Online' }
              ]
            },
            objectives: { type: 'richtext', label: 'What we work on', default: [] },
            sessionStructure: { type: 'richtext', label: 'How a session runs', default: [] },
            question: { type: 'string', label: 'Marked line', default: '', description: 'A line as a learner on this programme might write it, shown large at the top of the page. A fraction typed as 1/2 is set as one.' },
            attempt: { type: 'string', label: 'First answer', default: '', maxLength: 80, description: 'Shown crossed out.' },
            answer: { type: 'string', label: 'Right answer', default: '', maxLength: 80, description: 'Shown beside it, highlighted.' },
            remark: { type: 'string', label: 'Teacher’s note', default: '', maxLength: 160, multiline: true },
            lesson: {
              type: 'list',
              label: 'A session, worked through',
              itemLabel: 'Step',
              titleField: 'title',
              description: 'Shown on squared paper in place of How a session runs.',
              fields: {
                working: { type: 'string', label: 'Working', default: '', maxLength: 160, description: 'The line as it would be written down. [5] draws a box, [ ] an empty one, and stars highlight, such as *15*.' },
                title: { type: 'string', label: 'Title', default: '' },
                description: { type: 'string', label: 'Description', default: '', multiline: true },
                solution: { type: 'string', label: 'Answer', default: '', multiline: true, description: 'Optional. The learner can open this answer after trying the question.' }
              },
              default: []
            },
            enquiry: { type: 'link', label: 'Enquiry destination', default: { type: 'none', target: '' } }
          },
          archiveSort: { field: 'publishedAt', direction: 'asc' }
        },
        entryLayout: 'tutor-coach-programme',
        archiveLayout: 'tutor-coach-programmes',
        inMenu: true,
        entries: [
          {
            title: 'Maths confidence',
            publishedAt: demoDate(-120),
            draft: false,
            terms: { categories: ['maths'], levels: ['secondary'] },
            excerpt: 'Rebuilding confidence with number and algebra, one step at a time.',
            featuredImage: sampleRef('tutor-coach-maths'),
            body: 'For learners who feel they have lost the thread in maths. We go back to the last idea that was secure and rebuild from there, so that new topics have something to stand on. Lessons are planned around the learner’s own schoolwork where they are happy to bring it.',
            values: {
              format: 'one-to-one',
              objectives: ['- Find what is already secure, and what is not', '- Work through number, fractions and early algebra at a steady pace', '- Practise explaining each step in the learner’s own words', '- Build a short routine for practice between lessons'],
              sessionStructure: ['A lesson runs for about an hour.', '1. A warm-up on something already secure.', '2. One new idea, explained and tried together.', '3. Independent practice with the tutor nearby.', '4. A short task to take away.'],
              question: '−3 + 5 =',
              attempt: '−8',
              answer: '2',
              remark: 'Start at −3 on the number line and take five steps to the right.',
              lesson: [
                { working: '6 × 7 = *42*', title: 'A warm-up', description: 'Something already secure, to settle in.' },
                { working: '6 × *n* = 42', title: 'One new idea', description: 'Explained and tried together. The letter stands where a number was.' },
                { working: '8 × *n* = 56', title: 'Independent practice', description: 'What number does the letter stand for this time?', solution: 'n = 7. Check by multiplying 8 by 7 to get 56.' },
                { working: '5 + *n* = 12', title: 'A task to take away', description: 'What must you add to five to make twelve?', solution: 'n = 7. One way to find it is to count on from five to twelve.' }
              ],
              enquiry: { type: 'page', target: '@page:contact' }
            }
          },
          {
            title: 'Reading and writing club',
            publishedAt: demoDate(-100),
            draft: false,
            terms: { categories: ['english'], levels: ['primary'] },
            excerpt: 'Reading together, talking about books and writing a little each week.',
            featuredImage: sampleRef('tutor-coach-shelf'),
            body: 'Learners at a similar level read and write together. Books are chosen together, and writing is short, frequent and kind: the aim is to enjoy it enough to do it at home.',
            values: {
              format: 'small-group',
              objectives: ['- Read aloud and silently with growing ease', '- Talk about what we read, and why', '- Write short pieces, then improve them together', '- Choose books to enjoy between sessions'],
              sessionStructure: ['Sessions run weekly, after school.', '1. Settle in and share what we have read.', '2. Read a short text together.', '3. Write for ten minutes, then share.', '4. Choose something to read before next time.'],
              question: 'I like it',
              attempt: 'becos',
              answer: 'because',
              remark: 'Big elephants can always understand small elephants. Read the first letters.',
              lesson: [
                { working: '“The best part was …”', title: 'Settle in', description: 'Everyone shares something from what they have read.' },
                { working: 'Read a page. *Stop.*', title: 'Read together', description: 'A short text, aloud, and what we make of it.' },
                { working: 'One dark [night]', title: 'Write for ten minutes', description: 'Then share. Spelling can wait until the idea is down.' },
                { working: 'Next: [ ]', title: 'Choose a book', description: 'Something to read before next time, picked by the reader.' }
              ],
              enquiry: { type: 'page', target: '@page:contact' }
            }
          },
          {
            title: 'Study skills sessions',
            publishedAt: demoDate(-80),
            draft: false,
            terms: { categories: ['study-skills'], levels: ['secondary', 'post-16'] },
            excerpt: 'Planning a week, taking notes and revising in a way that sticks.',
            featuredImage: sampleRef('tutor-coach-tablet'),
            body: 'For learners who want to feel more in control of their work. We look at how the week is actually spent, then try planning, note-taking and revision methods until the learner finds a few that work for them. This programme builds habits; it does not promise any grade or result.',
            values: {
              format: 'online',
              objectives: ['- Plan a week of study that fits real life', '- Try different ways to take and review notes', '- Break large tasks into steps that can be started', '- Review what is working, and drop what is not'],
              sessionStructure: ['Each session starts from the learner’s own week.', '1. Review the week since last time.', '2. Try one method together on the learner’s own work.', '3. Agree what to test before the next session.'],
              question: 'Tonight: revise',
              attempt: 'everything',
              answer: 'one topic',
              remark: 'Pick the one you have been putting off, and set a timer for twenty minutes.',
              lesson: [
                { working: 'Mon Tue *Wed* Thu', title: 'Look back at the week', description: 'What was planned, what got done, and what got in the way.' },
                { working: 'Cover. Say it. *Check.*', title: 'Try one method', description: 'Together, on the learner’s own work.' },
                { working: 'Try it on [ ]', title: 'Agree a test', description: 'What to try before the next session, and on which subject.' }
              ],
              enquiry: { type: 'page', target: '@page:contact' }
            }
          },
          {
            title: 'Adult returners: maths and English',
            publishedAt: demoDate(-60),
            draft: false,
            terms: { categories: ['maths', 'english'], levels: ['adult'] },
            excerpt: 'Patient lessons for returning to study or refreshing everyday maths and English.',
            featuredImage: sampleRef('tutor-coach-lesson'),
            body: 'For adults returning to study, preparing for a course or wanting to feel steadier with numbers and writing. Goals are the learner’s own, and so is the pace. There is no assumption about what you should already know.',
            values: {
              format: 'one-to-one',
              objectives: ['- Agree your own goals and the pace you want', '- Refresh the number and writing skills you use most', '- Work with material from your own life or course', '- Review the plan together whenever you like'],
              sessionStructure: ['Sessions are arranged around your week.', '1. Begin with what you want to get done.', '2. Work through it together.', '3. Agree one small thing to try before next time.'],
              question: '10% of 60 =',
              attempt: '10',
              answer: '6',
              remark: 'Ten per cent is a tenth, and a tenth of 60 is 6.',
              lesson: [
                { working: 'I want to [ ]', title: 'Begin with your goal', description: 'What you want to get done: a form, a course, a child’s homework.' },
                { working: '20% of 60 = *12*', title: 'Work through it', description: 'Together, with material from your own life.' },
                { working: '20% of 80 = [ ]', title: 'Before next time', description: 'Find a tenth of 80 first. What do you get if you double it?', solution: '16. A tenth of 80 is 8. For 20%, add two tenths together.' }
              ],
              enquiry: { type: 'page', target: '@page:contact' }
            }
          }
        ]
      },
      {
        key: 'faqs',
        settings: {
          name: 'FAQs',
          singularName: 'Question',
          kind: 'structured',
          description: 'Use the question as the title and write the answer in the body. A question appears once it has an answer, in publication order.',
          pages: { detail: false, archive: false },
          hasBody: true
        },
        entries: FAQS.map(({ question, answer }, i) => ({ title: question, publishedAt: demoDate(-300 + i), draft: false, body: answer }))
      }
    ]
  },
  {
    header: (b) => [
      b.place('shell.header', {
        siteName: '{siteName}',
        links: [
          { label: 'Programmes', link: collectionLink('programmes'), sub: false },
          { label: 'Approach', link: pageLink('approach'), sub: false },
          { label: 'First lesson', link: pageLink('first-lesson'), sub: false },
          { label: 'About', link: pageLink('about'), sub: false },
          { label: 'FAQs', link: pageLink('faqs'), sub: false }
        ],
        ctaLabel: 'Ask about lessons',
        ctaStyle: 'secondary',
        ctaLink: pageLink('contact'),
      })
    ],
    footer: (b) => [
      b.place('shell.footer', {
        siteName: '{siteName}',
        tagline: 'Independent tutoring in maths, reading and writing, and study skills.',
        contactHeading: 'Contact',
        contact: [
          { term: 'Where', label: '12 Cedar Lane, or online', link: NO_LINK },
          { term: 'When', label: 'After school and weekends, by arrangement', link: NO_LINK },
          { term: 'Phone', label: '+1 555 0142', link: { type: 'tel', target: '+15550142' } },
          { term: 'Email', label: 'lessons@example.com', link: { type: 'email', target: 'lessons@example.com' } }
        ],
        linksHeading: 'Lessons',
        links2Heading: 'Questions',
        links: [
          { label: 'Programmes', link: collectionLink('programmes'), column: '1' },
          { label: 'Approach', link: pageLink('approach'), column: '1' },
          { label: 'First lesson', link: pageLink('first-lesson'), column: '1' },
          { label: 'About', link: pageLink('about'), column: '1' },
          { label: 'FAQs', link: pageLink('faqs'), column: '2' },
          { label: 'Contact', link: pageLink('contact'), column: '2' }
        ],
        copyright: '© {year} {siteName}.'
      }, { variant: { drawing: 'books' } })
    ]
  }
);
