/**
 * The Move Well Practice kit (solway-physiotherapist): a small independent physiotherapy clinic. Home follows the
 * visitor's questions in order (what is offered, who they will see, what the first appointment is like, where it is,
 * what it costs, the common worries, how to ask), with a practice tour, first visit guide, fees, questions and an
 * appointment request behind it.
 *
 * Two collections hold what the other pages link to: Practitioners (3) and Services (5, each naming its practitioner
 * through a reference field, so Practitioners is declared first). A third, Fees, has no pages: Home and the Fees page
 * both list it, so a visit renamed or repriced there changes on both, and no other wording names a fee. Two things are
 * the owner's to keep in step: each Services entry holds the length and fee of its own first and later visits, since
 * services can differ, with the lengths again in words for its card and, for two of them, in its text; and Home's “Your
 * first 45 minutes”, First appointment and the FAQs say how long a visit takes.
 * The practice's facts (address, hours, phone, the fee rows) are written once below, so the kit starts in agreement.
 * The business, people, address and numbers are fictional (01632 960 numbers and .example are reserved).
 */
import type { KitCollection, SiteKit } from '@catalogue/content';
import { collectionLink, kitPage, pageLink, sampleImage, sampleRef, siteKit } from '@catalogue/content-dsl';
import { samplePhone } from './phone';
import { connect, teamSource } from './connect';

type KitEntry = KitCollection['entries'][number];

const NONE = { type: 'none', target: '' } as const;

/** The practice's own facts, stated once. */
const { text: PHONE, link: PHONE_LINK, international: FORM_PHONE } = samplePhone('412');
const EMAIL = 'reception@movewell.example';
const EMAIL_LINK = { type: 'email', target: EMAIL } as const;
const ADDRESS = 'Unit 2, The Mill Yard, Mill Lane, Brookfield BK1 4AB';
const HOURS = [
  { day: 'Monday to Thursday', time: '8:00 to 19:00' },
  { day: 'Friday', time: '8:00 to 16:00' },
  { day: 'Saturday', time: '9:00 to 13:00' },
  { day: 'Sunday', time: 'Closed' }
];
/** Where "Request an appointment" goes everywhere: the enquiry form on Location and booking. */
const REQUEST_LINK = { ...pageLink('location'), anchor: 'request' };
const REQUEST = 'Request an appointment';
const CLINIC = 'The Mill Yard, Mill Lane, Brookfield (step-free)';

/** The fees, in the order both lists show them: the entries of the Fees collection. Illustrative figures for the sample practice. */
const FEE_ROWS = [
  {
    category: 'In the clinic',
    name: 'Initial assessment',
    description: 'Your first appointment: we talk through what has been happening, look at how you move and agree a plan together.',
    duration: '45 minutes',
    qualifier: '',
    price: '£65',
    tags: ''
  },
  {
    category: 'In the clinic',
    name: 'Follow-up appointment',
    description: 'A regular appointment with the same physiotherapist: treatment, exercises and a check on how things are going.',
    duration: '30 minutes',
    qualifier: '',
    price: '£50',
    tags: ''
  },
  {
    category: 'In the clinic',
    name: 'Extended follow-up',
    description: 'More time when there is a lot to cover, for example a new exercise programme or more than one area.',
    duration: '45 minutes',
    qualifier: '',
    price: '£62',
    tags: ''
  },
  {
    category: 'Online',
    name: 'Online follow-up',
    description: 'A video call to review your exercises and plan. First appointments are in the clinic, so we can see how you move.',
    duration: '30 minutes',
    qualifier: '',
    price: '£45',
    tags: 'Video call'
  }
];
const minutesOf = (row: (typeof FEE_ROWS)[number]): string => row.duration.replace(' minutes', '');
const fee = (row: (typeof FEE_ROWS)[number]) => ({ ...row, linkLabel: '', link: NONE });
/** The fees Home lists: the extended follow-up is on the Fees page alone. */
const onHome = (row: (typeof FEE_ROWS)[number]): boolean => row.name !== 'Extended follow-up';

/** Entry IDs are fixed so a service can name its practitioner and a page can link to an entry. */
const ID = {
  helen: 'en_mwphelenmarsh',
  tomas: 'en_mwptomasvarga',
  meera: 'en_mwpmeerajoshi',
  back: 'en_mwpserviceback',
  joint: 'en_mwpservicejoint',
  rehab: 'en_mwpservicerehab',
  strength: 'en_mwpservicestrength',
  pain: 'en_mwpservicepain'
} as const;
const entryLink = (id: string) => ({ type: 'entry', target: id }) as const;

/** An entry with its fixed ID (Studio's entry.create takes one; the kit's entry type leaves it out). */
const entry = (entryId: string, e: Record<string, unknown>): KitEntry => ({ entryId, draft: false, ...e }) as unknown as KitEntry;

const PEOPLE = [
  {
    id: ID.helen,
    slug: 'helen-marsh',
    days: 'Monday to Thursday, and online after a first visit',
    name: 'Helen Marsh',
    role: 'Principal physiotherapist',
    specialisms: 'Back, neck and persistent pain',
    portrait: 'physio-3',
    bio: 'Helen started the practice so that appointments could be long enough to listen. She likes plans that are simple enough to fit into an ordinary week.',
    body: [
      'Helen started the practice so that appointments could be long enough to listen properly. She sees people with back and neck pain, and people whose pain has been around for a long time and who want to understand it better.',
      '## How Helen works',
      'She begins with your account of what has been happening and what you would like to be able to do. She shows you what she finds on a model, and she writes your exercises down so that you are not trying to remember them.',
      '## Seeing Helen',
      'Helen sees people from Monday to Thursday, in the clinic and online for follow-ups. If you would like to see her, say so when you ask for an appointment.'
    ].join('\n\n')
  },
  {
    id: ID.tomas,
    slug: 'tomas-varga',
    days: 'Tuesday to Saturday, and online after a first visit',
    name: 'Tomas Varga',
    role: 'Physiotherapist',
    specialisms: 'Joint and muscle injuries',
    portrait: 'physio-1',
    bio: 'Tomas works with people whose shoulder, knee, hip or ankle has stopped doing what they need. He explains with a drawing whenever he can.',
    body: [
      'Tomas works with people whose shoulder, knee, hip, ankle or back has stopped doing what they need it to, whether after a fall, a strain or a job that asks a lot of one part of the body.',
      '## How Tomas works',
      'He likes to show as well as tell: a quick drawing of what is going on, then exercises you can try in the room before you leave, so that you know they make sense at home.',
      '## Seeing Tomas',
      'Tomas sees people from Tuesday to Saturday, in the clinic and online for follow-ups. If you would like to see him, say so when you ask for an appointment.'
    ].join('\n\n')
  },
  {
    id: ID.meera,
    slug: 'meera-joshi',
    days: 'Monday and Wednesday to Friday, and online after a first visit',
    name: 'Meera Joshi',
    role: 'Physiotherapist',
    specialisms: 'Rehabilitation, strength and balance',
    portrait: 'physio-2',
    bio: 'Meera builds each plan around what you do in a normal day, from the stairs at home to the walk to the shops, and changes the exercises as you go.',
    body: [
      'Meera works with people who are getting moving again after surgery or a spell of illness, and with people who want to feel stronger and steadier in everyday life.',
      '## How Meera works',
      'She keeps each session unhurried and builds the plan around what you do in a normal day: the stairs at home, the walk to the shops, lifting a grandchild. Exercises are small and clearly explained, and she changes them as you go.',
      '## Seeing Meera',
      'Meera sees people on Monday and from Wednesday to Friday, in the clinic and online for follow-ups. If you would like to see her, say so when you ask for an appointment.'
    ].join('\n\n')
  }
] as const;

const SERVICES = [
  {
    id: ID.back,
    slug: 'back-neck-and-posture',
    icon: 'activity',
    title: 'Back, neck and posture',
    who: ID.helen,
    image: 'physio-hero',
    suits: 'Adults with back or neck pain, whether it came on suddenly or has been there a while.',
    duration: '45 min first visit, 30 min follow-ups',
    followUps: [1],
    format: 'In the clinic, with online follow-ups',
    excerpt: 'Pain or stiffness in the back or neck, including pain that comes with long hours at a desk, a car or a bench.',
    description: 'Physiotherapy for back and neck pain and stiffness at {siteName}, with follow-ups in person and by video.',
    body: [
      'Back and neck pain are among the most common reasons people come to see us. This service is for pain or stiffness in the back or neck, including pain that builds up through a working day.',
      '## What happens in an appointment',
      'We ask what has been happening and what it stops you doing, then watch how you move and test the area. We explain what we think is going on, and agree what to try: hands-on treatment, exercises, or changes to how you sit, lift or sleep.',
      '## Before you come',
      'Wear comfortable clothes that let us see your back and neck, and bring any scan reports or referral letters you have. If sitting for long is hard, tell us and we will plan the appointment around it.'
    ].join('\n\n')
  },
  {
    id: ID.joint,
    slug: 'joint-and-muscle-injuries',
    icon: 'hand-helping',
    title: 'Joint and muscle injuries',
    who: ID.tomas,
    image: 'physio-treatment',
    suits: 'Adults with a sore shoulder, knee, hip, ankle or elbow, from a strain, a fall or day-to-day wear.',
    duration: '45 min first visit, 30 min follow-ups',
    followUps: [1],
    format: 'In the clinic, with online follow-ups',
    excerpt: 'A shoulder, knee, hip, ankle or elbow that has become painful or stopped moving as freely as it should.',
    description: 'Physiotherapy for joint and muscle injuries at {siteName}: assessment, treatment and exercises.',
    body: [
      'This service is for a joint or muscle that has become painful or stiff: a shoulder that will not lift, a knee that complains on stairs, an ankle that has not settled since a twist.',
      '## What happens in an appointment',
      'We look at the sore area and at the joints and muscles around it, and ask you to move it in the ways that matter to you. We then talk through what we found, show you exercises to try, and agree how often to come back.',
      '## Before you come',
      'Wear clothes that let us see the area, for example shorts for a knee or a vest for a shoulder. There is a private space to change, and you are welcome to bring any scan reports.'
    ].join('\n\n')
  },
  {
    id: ID.strength,
    slug: 'strength-balance-and-mobility',
    icon: 'armchair',
    title: 'Strength, balance and mobility',
    who: ID.meera,
    image: 'physio-exercise',
    suits: 'Adults of any age who want to feel stronger and steadier, including older adults.',
    duration: '45 min first visit, 30 min follow-ups',
    followUps: [1],
    format: 'In the clinic, with online follow-ups',
    excerpt: 'Supported, practical exercise for people who want to feel stronger and steadier on their feet.',
    description: 'Strength, balance and mobility physiotherapy at {siteName}: practical exercise guidance one to one.',
    body: [
      'This service is for people who want to feel stronger and steadier in everyday life: getting up from a chair, managing stairs, walking further. You do not need an injury to come.',
      '## What happens in an appointment',
      'We talk about what you would like to find easier and watch how you do a few ordinary movements. Together we choose a short exercise routine, and you practise it with us, using a wall rail, a chair or a resistance band, until it feels clear.',
      '## Before you come',
      'Wear shoes and clothes you can move in. The exercise corner has a wall rail and chairs, and all the rooms are on the ground floor with no steps.'
    ].join('\n\n')
  },
  {
    id: ID.rehab,
    slug: 'rehabilitation-after-surgery-or-illness',
    icon: 'footprints',
    title: 'Rehabilitation after surgery or illness',
    who: ID.meera,
    image: 'physio-plan',
    suits: 'Adults who are getting moving again after an operation, a hospital stay or a long spell of being unwell.',
    duration: '45 min first visit, 30 or 45 min follow-ups',
    followUps: [1, 2],
    format: 'In the clinic, with online follow-ups',
    excerpt: 'Steady, supported exercise after an operation or an illness, built around what you need to do at home.',
    description: 'Rehabilitation physiotherapy after surgery or illness at {siteName}, with a plan built around daily life.',
    body: [
      'After an operation or a long illness, the next step is often to build movement and strength back up gradually. This service gives you a physiotherapist who goes through that with you at a pace that suits you.',
      '## What happens in an appointment',
      'We start with what your surgeon, nurse or doctor has told you and what you need to be able to do at home. We then agree a small set of exercises, show you each one, and adjust them as you go.',
      '## Before you come',
      'Please bring your discharge letter or any instructions you were given, and a list of your medicines. Follow-ups are 30 or 45 minutes, depending on how much there is to cover.'
    ].join('\n\n')
  },
  {
    id: ID.pain,
    slug: 'persistent-pain-and-long-term-conditions',
    icon: 'hand-heart',
    title: 'Persistent pain and long-term conditions',
    who: ID.helen,
    image: 'physio-conversation',
    suits: 'Adults living with pain that has lasted for months, or with a long-term condition that affects movement.',
    duration: '45 min first visit, 45 min follow-ups',
    followUps: [2],
    format: 'In the clinic, with online follow-ups',
    excerpt: 'Time to talk through pain that has lasted, and to find gentle ways of moving that you can keep up.',
    description: 'Physiotherapy for persistent pain and long-term conditions at {siteName}: unhurried appointments and a plan you can keep up.',
    body: [
      'Pain that lasts for months is tiring, and it rarely has a single, simple cause. This service is for people living with persistent pain, or with a long-term condition that makes movement harder.',
      '## What happens in an appointment',
      'We start with your story, because it matters. We then look at how you move, explain what we find, and agree a plan of gentle, gradual activity that you can keep up on better and worse days.',
      '## Before you come',
      'Bring a list of your medicines and anything you have been given about your condition. Follow-ups are usually 45 minutes, so there is time to talk as well as to move.'
    ].join('\n\n')
  }
] as const;

const practitioners: KitCollection = {
  key: 'practitioners',
  settings: {
    name: 'Practitioners',
    singularName: 'Practitioner',
    kind: 'structured',
    route: '/team/',
    pages: { detail: true, archive: true },
    description: 'The physiotherapists at {siteName}: who they are, what they focus on and when they work.',
    // The fields Solway's person layouts read (collections/README.md). Qualifications are the practice's to enter.
    fields: {
      linkText: { type: 'string', label: 'Profile link on Home', default: 'View profile' },
      role: { type: 'string', label: 'Role', default: '' },
      specialisms: { type: 'string', label: 'Areas of focus', default: '' },
      days: { type: 'string', label: 'Days in', default: '' },
      credentials: {
        type: 'string',
        label: 'Qualifications and registration',
        description: 'Entered by the practice. Left empty it is not shown.',
        default: ''
      },
      bookingLink: { type: 'link', label: 'Next step', default: { type: 'none', target: '' } },
      bookingLabel: { type: 'string', label: 'Next step label', default: '' }
    }
  },
  entryLayout: 'person-entry-picture-first',
  archiveLayout: 'person-roster-everyday',
  inMenu: true,
  entries: PEOPLE.map((p, i) =>
    entry(p.id, {
      title: p.name,
      slug: p.slug,
      // Newest first is the collection's order, so the first person has the latest date.
      publishedAt: `2026-11-${String(20 - i).padStart(2, '0')}`,
      excerpt: p.bio,
      description: `${p.name}, ${p.role.toLowerCase()} at {siteName}: ${p.specialisms.toLowerCase()}.`,
      featuredImage: sampleRef(p.portrait),
      values: { linkText: 'View profile', role: p.role, specialisms: p.specialisms, days: p.days, bookingLink: REQUEST_LINK, bookingLabel: REQUEST },
      body: p.body
    })
  )
};

const fees: KitCollection = {
  key: 'fees',
  settings: {
    name: 'Fees',
    singularName: 'Fee',
    kind: 'structured',
    pages: { detail: false, archive: false },
    hasBody: false,
    description: 'Each visit, how long it takes and what it costs. Home and the Fees page both list these.',
    fields: {
      length: { type: 'string', label: 'How long it takes', default: '', description: 'With its unit, such as “45 minutes” or “1 hour”. The Fees page draws it as a line.' },
      price: { type: 'string', label: 'Fee', default: '' },
      category: { type: 'string', label: 'Group', default: '', description: 'The heading it is listed under on Home.' },
      tag: { type: 'string', label: 'Tag', default: '', description: 'A word or two, such as “Video call”.' },
      onHome: { type: 'boolean', label: 'Show on Home', default: true }
    }
  },
  inMenu: false,
  entries: FEE_ROWS.map((row, i) =>
    entry(`en_mwpfee${i + 1}`, {
      title: row.name,
      publishedAt: `2026-11-${String(20 - i).padStart(2, '0')}`,
      excerpt: row.description,
      values: { length: row.duration, price: row.price, category: row.category, tag: row.tags, onHome: onHome(row) }
    })
  )
};

const services: KitCollection = {
  key: 'services',
  settings: {
    name: 'Services',
    singularName: 'Service',
    kind: 'structured',
    route: '/services/',
    pages: { detail: true, archive: true },
    description: 'What {siteName} offers: who each service suits, what an appointment involves and who you will see.',
    // The fields Solway's service layouts read (collections/README.md). The fee is the practice's own text.
    fields: {
      suits: { type: 'string', label: 'Who it suits', default: '' },
      duration: { type: 'string', label: 'Appointment length', default: '', description: 'In words, for the service’s card. Keep it in step with the first and later visits below.' },
      format: { type: 'string', label: 'Format', default: '' },
      location: { type: 'string', label: 'Where', default: '' },
      practitioner: {
        type: 'reference',
        label: 'Usual practitioner',
        description: 'Leave empty when any practitioner can see this.',
        collection: 'practitioners',
        default: ''
      },
      firstMinutes: { type: 'string', label: 'First visit, in minutes', default: '45', description: 'A number, or a length such as “1 hour”, drawn to scale on the service’s page. Empty leaves it out.' },
      firstFee: { type: 'string', label: 'First visit fee', default: '', description: 'For this service. The Fees collection holds the fees Home and the Fees page list.' },
      firstNote: { type: 'string', label: 'About the first visit', default: '' },
      nextMinutes: { type: 'string', label: 'Later visits, in minutes', default: '30', description: 'A number, or a length such as “1 hour”, drawn to scale beside the first. Empty leaves it out.' },
      nextFee: { type: 'string', label: 'Later visits fee', default: '' },
      nextNote: { type: 'string', label: 'About later visits', default: '' },
      fee: { type: 'string', label: 'Fee on the services page', default: '', description: 'Shown on the service’s card. Useful when one service costs more or less than the others.' },
      feeLink: { type: 'link', label: 'Fees link', default: { type: 'none', target: '' } },
      feeLinkLabel: { type: 'string', label: 'Fees link label', default: '' },
      bookingLink: { type: 'link', label: 'Next step', default: { type: 'none', target: '' } },
      bookingLabel: { type: 'string', label: 'Next step label', default: '' }
    }
  },
  entryLayout: 'service-entry-picture-first',
  archiveLayout: 'service-cards',
  inMenu: true,
  entries: SERVICES.map((s, i) =>
    entry(s.id, {
      title: s.title,
      slug: s.slug,
      publishedAt: `2026-11-${String(20 - i).padStart(2, '0')}`,
      excerpt: s.excerpt,
      description: s.description,
      featuredImage: sampleRef(s.image),
      values: {
        suits: s.suits,
        duration: s.duration,
        format: s.format,
        location: CLINIC,
        practitioner: s.who,
        firstMinutes: minutesOf(FEE_ROWS[0]),
        firstFee: FEE_ROWS[0].price,
        firstNote: `In the clinic, with ${PEOPLE.find((p) => p.id === s.who)?.name}.`,
        nextMinutes: minutesOf(FEE_ROWS[s.followUps[0]]),
        nextFee: FEE_ROWS[s.followUps[0]].price,
        nextNote: `With ${PEOPLE.find((p) => p.id === s.who)?.name.split(' ')[0]} again, in the clinic. ${s.followUps[1] ? 'Longer visits and video calls have their own fees' : 'A video call has its own fee'}.`,
        // The first visit costs the same for every service, so the cards leave the fee to the service's page.
        fee: '',
        feeLink: pageLink('fees'),
        feeLinkLabel: 'See all fees',
        bookingLink: REQUEST_LINK,
        bookingLabel: REQUEST
      },
      body: s.body
    })
  )
};

/** Where it hurts, in the order of the body, and the service that treats it. */
const PLACES: [name: string, detail: string, service: string][] = [
  ['Neck', 'Stiff from a desk, or hard to turn', ID.back],
  ['Shoulder', 'Sore to lift or to lie on', ID.joint],
  ['Elbow', 'It aches when you grip or carry', ID.joint],
  ['Lower back', 'Sudden, or there for a while', ID.back],
  ['Hip', 'Stiff first thing, sore on the stairs', ID.joint],
  ['Knee', 'After a twist, a run or a fall', ID.joint],
  ['Ankle', 'A sprain that has not settled', ID.joint]
];

/** The reasons people come that are not one place. */
const REASONS: [name: string, detail: string, service: string][] = [
  ['After an operation', 'Building back up, or after an illness', ID.rehab],
  ['Pain that has lasted', 'For months, or with a long-term condition', ID.pain],
  ['Not as steady as before', 'Strength and balance, at any age', ID.strength]
];

/** The first appointment as an assessment sheet: what the physiotherapist does, and the patient's own part beside it. */
const STEPS = [
  {
    when: 'Before you come',
    title: 'Ask for a time',
    description: 'We reply to agree a time with you and tell you who you will see.',
    note: 'Gather any referral letters, scan reports and a list of your medicines. Tell us if you have access needs.'
  },
  {
    when: 'When you arrive',
    title: 'Settle in',
    description: 'Reception has a bench, and there is a private space to change if you need one.',
    note: 'Come a few minutes early, in clothes you can move in.'
  },
  {
    when: 'During the appointment',
    title: 'Talk, then move',
    description: 'Your physiotherapist asks what has been happening and what you want to be able to do. Then they watch and test how the area moves, explaining each test before they do it.',
    note: 'Say if anything is uncomfortable. You can stop or ask a question at any point.'
  },
  {
    when: 'Before you leave',
    title: 'Agree a plan',
    description: 'We show you what we found, talk through your options and write down any exercises for you to take home.',
    note: 'Choose what to go ahead with, and ask as many questions as you like.'
  }
];

/** The two stages people ask about most, for Home; the first-appointment page has the whole sheet. */
const HOME_STEPS = STEPS.slice(2);

/** How to reach the practice, on Home and the Location page. */
const CONTACT = [
  { icon: 'map-pin', label: 'Address', value: ADDRESS, link: NONE },
  { icon: 'phone', label: 'Phone', value: PHONE, link: PHONE_LINK },
  { icon: 'mail', label: 'Email', value: EMAIL, link: EMAIL_LINK }
];

const PREPARE_FACTS = [
  { icon: 'shirt', label: 'What to wear', value: 'Comfortable clothes you can move in; shorts or a vest help for a knee or shoulder', link: NONE },
  { icon: 'clipboard-list', label: 'What to bring', value: 'Referral letters, scan reports and a list of your medicines, if you have them', link: NONE },
  { icon: 'map-pin', label: 'Where', value: 'The Mill Yard, Mill Lane, with step-free access', link: NONE }
];

const FAQ = [
  {
    question: 'Do I need a referral from my doctor?',
    answer: ['No. You can ask for an appointment directly. If you have a referral letter or scan results, bring them. If your insurer needs a referral, check with them before you book.']
  },
  {
    question: 'How long is an appointment?',
    answer: [`Your first appointment lasts ${minutesOf(FEE_ROWS[0])} minutes. Follow-ups are usually ${minutesOf(FEE_ROWS[1])} minutes, or ${minutesOf(FEE_ROWS[2])} when there’s more to cover.`]
  },
  {
    question: 'What should I wear?',
    linkLabel: 'First visit checklist',
    link: { ...pageLink('faqs'), anchor: 'checklist' },
    answer: ['Comfortable clothes you can move in. If you have a sore knee or shoulder, shorts or a vest let us see the area. There is a private space to change.']
  },
  {
    question: 'Will it hurt?',
    answer: ['We explain each step before we do it, and you can ask us to stop at any time. Some movements and exercises can be uncomfortable; you decide how far to go.']
  },
  {
    question: 'Can I bring someone with me?',
    answer: ['Yes. A friend or relative is welcome in the room, and you can ask them to wait outside if you prefer.']
  }
];

/** The enquiry form: who, how to reach you, what for, and an optional message. No clinical details. */
const FORM_FIELDS = [
  { label: 'Name', name: 'name', type: 'text', required: true, placeholder: '', hint: '' },
  { label: 'Email', name: 'email', type: 'email', required: true, placeholder: '', hint: '' },
  { label: 'Phone', name: 'phone', type: 'tel', required: false, placeholder: '', hint: 'Optional. Add it if you would rather we called.' },
  {
    label: 'What would you like help with?',
    name: 'service',
    type: 'select',
    required: false,
    options: [
      ...SERVICES.map((s) => ({ label: s.title, value: s.slug })),
      { label: 'I am not sure yet', value: 'not-sure' }
    ]
  },
  {
    label: 'Who would you like to see?',
    name: 'practitioner',
    type: 'select',
    required: false,
    options: [
      { label: 'No preference', value: 'no-preference' },
      ...PEOPLE.map((p) => ({ label: p.name, value: p.slug }))
    ]
  },
  { label: 'Any timing or access requests?', name: 'message', type: 'textarea', required: false, placeholder: '', hint: 'For example, days that suit you or any access needs.' }
];

export const PHYSIOTHERAPIST_KIT: SiteKit = siteKit(
  {
    id: 'solway-physiotherapist',
    name: 'Move Well Practice',
    description:
      'Three drawings of someone standing up introduce this physiotherapy clinic. Find a service by where it hurts, look inside the practice, meet the team and compare appointments, fees and follow-up options.',
    siteTypes: ['business'],
    variation: 'morning-light',
    tags: ['physiotherapy', 'physio', 'physiotherapist', 'rehabilitation', 'injury', 'back pain', 'clinic', 'practitioners', 'fees'],
    sampleSiteName: 'Move Well Practice',
    siteDescription:
      '{siteName} offers physiotherapy for adults at The Mill Yard in Brookfield, with follow-ups in the clinic and by video.',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: 'Physiotherapy for adults in Brookfield: who you will see, what a first appointment involves, where we are and how to ask.' }, (b) => [
        // What a physiotherapist asks first: to be shown, not told. Someone gets up from a chair, in the practice's own
        // quick drawings, and the sentence runs under them.
        b.place('hero.movement', {
          first: 'Show me',
          second: 'how you',
          third: 'get up.',
          title: 'Physiotherapy in Brookfield',
          lead: 'Tell us what’s getting harder. We’ll work out a plan with you and write it down.',
          primaryLabel: REQUEST,
          primaryLink: REQUEST_LINK,
          note: 'You’ll know the fee before you book.'
        }),
        // The services by where it hurts, down the body: each place opens the service that treats it.
        b.place('features.places', {
          heading: 'Where does it hurt?',
          lead: 'Choose a part of the body to see who can help and what a visit involves.',
          places: PLACES.map(([name, detail, service]) => ({ name, detail, link: entryLink(service) })),
          othersLabel: 'Or it is not one place',
          others: REASONS.map(([name, detail, service]) => ({ name, detail, link: entryLink(service) }))
        }),
        connect(
          b,
          b.place('team.grid', {
            eyebrow: 'Practitioners',
            heading: 'The people you will see',
            lead: 'We share the week and try to keep you with the same person from one appointment to the next.',
            people: PEOPLE.map((p) => ({
              portrait: sampleImage(p.portrait, `${p.name}, ${p.role.toLowerCase()}, at the practice`),
              name: p.name,
              role: p.role,
              bio: p.bio,
              focus: p.specialisms,
              days: p.days,
              credentials: '',
              linkLabel: 'View profile',
              link: entryLink(p.id)
            }))
          }, { variant: { layout: 'roster' } }),
          'people',
          teamSource('practitioners')
        ),
        b.place('content.visit', {
          heading: `Your first ${minutesOf(FEE_ROWS[0])} minutes`,
          lead: 'You show us what’s changed. We’ll show you what we see.',
          steps: HOME_STEPS,
          textLabel: 'What we do',
          noteLabel: 'What you can do',
          actionLabel: 'See the whole appointment',
          actionLink: pageLink('first-appointment')
        }, { variant: { tone: 'muted', layout: 'sheet' } }),
        connect(b, b.place('pricing.menu', {
          eyebrow: 'Fees',
          heading: 'What a visit costs',
          lead: 'You are told the fee before you book, and it is the same whichever physiotherapist you see.',
          items: FEE_ROWS.filter(onHome).map(fee),
          note: 'Fees are per appointment and payable on the day. The fees page has the full list, with cancellation and insurance details.',
          linkLabel: 'See all fees',
          link: pageLink('fees')
        }, { variant: { tone: 'muted' } }), 'items', {
          query: { collectionId: 'fees', where: [{ field: 'field.onHome', op: 'eq', value: true }], sort: [{ field: 'entryOrder' }] },
          fields: { category: 'field.category', name: 'title', description: 'excerpt', duration: 'field.length', price: 'field.price', tags: 'field.tag' }
        }),
        b.place('faq.list', {
          eyebrow: 'Questions',
          heading: 'Before your first visit',
          actionLabel: 'All questions, including video visits',
          actionLink: pageLink('faqs'),
          items: FAQ.slice(0, 3),
          structuredData: false
        }),
        b.place('contact.details', {
          eyebrow: 'The Mill Yard',
          heading: 'Visit the practice',
          lead: 'Take the side gate behind the old corn exchange. The entrance, treatment rooms and accessible toilet are all on one level.',
          items: CONTACT,
          hours: HOURS,
          image: sampleImage('physio-mill'),
          actionLabel: 'Directions and parking',
          actionLink: { ...pageLink('location'), anchor: 'arrival' }
        }, { variant: { layout: 'panel' } }),
        b.place('cta.banner', {
          eyebrow: '',
          heading: 'You do not need a referral.',
          lead: 'We do not need your medical history yet, just a way to reach you.',
          primaryLabel: REQUEST,
          primaryLink: REQUEST_LINK,
          facts: [{ icon: 'clock', label: 'Open Monday to Saturday' }, { icon: 'accessibility', label: 'Step-free access' }],
          altNote: 'Or call reception',
          altLabel: `Call ${PHONE}`,
          altLink: PHONE_LINK
        }, { variant: { tone: 'inverse', layout: 'strip' } })
      ]),

      kitPage({ key: 'about', title: 'About the practice', route: '/about/', description: 'Meet the people at {siteName} and look inside the ground-floor clinic at The Mill Yard, Brookfield.' }, (b) => [
        b.place('intro.page', {
          eyebrow: 'About the practice',
          heading: 'There’s a bench by the door.',
          lead: 'For putting your shoes back on. And sometimes, for showing us where it catches when you stand.',
          image: sampleImage('physio-reception'),
          actionLabel: 'Meet our physiotherapists',
          actionLink: collectionLink('practitioners')
        }, { variant: { layout: 'plate' } }),
        b.place('content.media', {
          eyebrow: 'About {siteName}',
          heading: 'A small practice on Mill Lane',
          body: [
            'Helen Marsh started the practice with a longer first appointment. She wanted time to hear the whole story before asking anyone to move.',
            'Now Helen, Tomas and Meera share the clinic. We work with adults in and around Brookfield. We try to keep you with the same person from your first visit to your last.'
          ],
          points: [],
          image: sampleImage('physio-conversation'),
          actionLabel: 'About Helen',
          actionLink: entryLink(ID.helen)
        }, { variant: { layout: 'media-end' } }),
        b.place('features.bento', {
          eyebrow: 'Inside the clinic',
          heading: 'What would you like to do again?',
          lead: 'Bring an example from your day. We can try it together in the room.',
          featuredTitle: 'Get up from the kitchen table',
          featuredDescription: 'A chair, a rail and enough clear floor to take a few steps. We can see how you get up, turn and sit down again.',
          featuredImage: sampleImage('physio-exercise'),
          featuredLinkLabel: 'Strength and balance',
          featuredLink: entryLink(ID.strength),
          items: [
            { title: 'Reach up to a shelf', description: 'Show us how high it is and what you keep there.', image: sampleImage('physio-shoulder'), linkLabel: 'Joints and muscles', link: entryLink(ID.joint) },
            { title: 'Sit at a desk', description: 'A picture of your usual set-up can help us understand the space.', image: sampleImage('physio-hero'), linkLabel: 'Back and neck', link: entryLink(ID.back) },
            { title: 'Make the walk to the shops', description: 'Tell us about the kerbs, the hill and the load you carry home.', image: sampleImage('physio-plan'), linkLabel: 'Rehabilitation', link: entryLink(ID.rehab) }
          ]
        }, { variant: { tone: 'muted' } }),
        b.place('contact.booking', {
          heading: 'Which visit do I need?',
          items: [
            { title: 'I’m new here', icon: 'door-open', heading: 'Meet at The Mill Yard', text: 'We start in the clinic. There’s room to talk, try a movement and agree what comes next.', note: 'The longest visit, so there’s time to talk.', actionLabel: 'See the first appointment', actionLink: pageLink('first-appointment') },
            { title: 'I’m coming back', icon: 'calendar', heading: 'A follow-up in the clinic', text: 'Tell reception who you’ve been seeing. If you’d like a longer appointment, ask when you call.', note: 'Shorter than your first, unless you ask for more time.', actionLabel: REQUEST, actionLink: REQUEST_LINK },
            { title: 'I’d like a video call', icon: 'video', heading: 'A follow-up from home', text: 'Once we’ve met in person, ask your physiotherapist whether your next appointment could be by video.', note: 'For follow-ups only.', actionLabel: 'About video visits', actionLink: { ...pageLink('faqs'), anchor: 'returning' } }
          ]
        })
      ]),

      kitPage({ key: 'faqs', title: 'FAQs', route: '/faqs/', description: 'Answers about first visits, follow-ups, video appointments, access and changes of plan at {siteName}.' }, (b) => [
        b.place('faq.list', {
          eyebrow: 'Questions about physiotherapy',
          heading: 'Before you come',
          headingLevel: 'h1',
          lead: 'First appointments are at the clinic in Brookfield. Allow a few minutes to settle in before we begin.',
          startingState: 'first',
          items: FAQ,
          actionLabel: 'Walk through a first visit',
          actionLink: pageLink('first-appointment')
        }, { variant: { tone: 'opening' } }),
        b.place('faq.list', {
          heading: 'Coming back',
          items: [
            { question: 'Can I see the same person?', linkLabel: 'Find a practitioner', link: collectionLink('practitioners'), answer: ['That’s how we usually work. Give reception their name when you call. If they’re away, we’ll talk through whether to wait or see a colleague.'] },
            { question: 'Can we meet by video?', linkLabel: 'What a video appointment costs', link: pageLink('fees'), answer: ['Yes, for follow-ups. Your physiotherapist can help you decide whether to come in or review your plan over a call.'] },
            { question: 'What do I need for the call?', answer: ['We’ll send you a link with your appointment details. You’ll need a device with a camera and microphone, somewhere private and your notes from the last visit.'] },
            { question: 'How do I move a visit?', linkLabel: 'Call reception', link: PHONE_LINK, answer: [`Call ${PHONE} at least 24 hours ahead if you can. Later changes may be charged in full. If you’re unwell on the day, call and we’ll talk it through.`] },
            { question: 'Can I have a receipt?', answer: ['Yes. We give you a receipt after each appointment. If you plan to make a claim, check your insurer’s requirements before booking.'] }
          ],
          actionLabel: 'Fees and cancellation terms',
          actionLink: { ...pageLink('fees'), anchor: 'good-to-know' }
        }, { anchor: 'returning' }),
        b.place('content.checklist', {
          eyebrow: 'On the way',
          heading: 'Ready for your visit?',
          lead: 'Use this list on your phone or print it out. The boxes are for you. We don’t receive your answers.',
          items: [
            { title: 'Find the side gate', note: 'We’re behind the old corn exchange on Mill Lane. The entrance is step-free.' },
            { title: 'Pack clothes you can move in', note: 'There’s a private space to change.' },
            { title: 'Bring any paperwork', note: 'Referral letters, reports or the plan we wrote last time.' },
            { title: 'Pick one thing to show us', note: 'A step, a reach or a turn that’s become difficult.' }
          ]
        }, { variant: { layout: 'across', tone: 'muted' }, anchor: 'checklist' }),
        b.place('cta.banner', {
          eyebrow: '',
          heading: 'Ask reception',
          lead: 'We can help with access, arrange a time or get a message to your physiotherapist.',
          primaryLabel: 'Find the clinic',
          primaryLink: pageLink('location'),
          altLabel: PHONE,
          altLink: PHONE_LINK,
          altNote: 'Monday to Saturday',
          facts: []
        }, { variant: { layout: 'phone', tone: 'default' } })
      ]),

      kitPage({ key: 'first-appointment', title: 'First appointment', route: '/first-appointment/', description: 'What happens at a first physiotherapy appointment at {siteName}, what to bring and what to wear.' }, (b) => {
        const prepareFacts = b.place('block.facts', { heading: 'Before you come', items: PREPARE_FACTS });
        const supportCallout = b.place('block.callout', {
          icon: 'hand-heart',
          heading: 'If you would like support',
          text: 'You are welcome to bring a friend or relative. Tell us about any access needs, a preferred language or anything that would make the visit easier, and we will plan for it.',
          actionLabel: 'Tell us when you ask',
          actionLink: REQUEST_LINK
        });
        return [
        // The moment it starts: one person watches, the other shows them.
        b.place('hero.watching', {
          heading: 'Can you show me?',
          answer: 'Only as far as you want to go.',
          title: `Your first appointment lasts ${minutesOf(FEE_ROWS[0])} minutes`,
          lead: 'You pay on the day. The clinic is step-free and on the ground floor.',
          primaryLabel: REQUEST,
          primaryLink: REQUEST_LINK
        }),
        b.place('content.visit', {
          heading: 'Our part, and yours',
          lead: 'Nothing is done to you without being explained first, and you can stop at any time.',
          steps: STEPS,
          textLabel: 'What we do',
          noteLabel: 'What you can do'
        }, { variant: { layout: 'sheet' } }),
        b.place('layout.split', {}, { slots: { primary: [prepareFacts], secondary: [supportCallout] }, variant: { tone: 'muted' } }),
        b.place('content.media', {
          eyebrow: 'In the room',
          heading: 'You stay in charge of what happens',
          body: [
            'Your physiotherapist will tell you what they are about to do and why, and ask whether that is all right. You can ask them to stop, to go slower or to try something different.',
            'Some movements and exercises can be uncomfortable. You decide how far to go, and we agree on a plan that you feel able to follow.'
          ],
          points: [
            { text: 'Each step is explained before it is done' },
            { text: 'You can pause or stop whenever you like' },
            { text: 'Bring someone with you if that helps' }
          ],
          image: sampleImage('physio-treatment'),
          actionLabel: 'First visit checklist',
          actionLink: { ...pageLink('faqs'), anchor: 'checklist' }
        }, { variant: { layout: 'media-end' } }),
        b.place('cta.banner', {
          eyebrow: '',
          heading: 'You can come straight to us.',
          lead: 'Send a short request and we will get back to you to agree a time.',
          primaryLabel: REQUEST,
          primaryLink: REQUEST_LINK,
          facts: [{ icon: 'clock', label: 'Open Monday to Saturday' }, { icon: 'map-pin', label: 'Mill Lane, Brookfield' }],
          altNote: 'Or call reception',
          altLabel: `Call ${PHONE}`,
          altLink: PHONE_LINK
        }, { variant: { tone: 'inverse', layout: 'strip' } })
        ];
      }),
      kitPage({ key: 'fees', title: 'Fees', route: '/fees/', description: 'Appointment fees at {siteName}, with cancellation, payment and insurance information.' }, (b) => [
        // Each of the four fees stands on a line as long as the time it buys. The opening names none, so a fee is changed once.
        connect(b, b.place('pricing.walk', {
          heading: 'What each visit costs.',
          lead: 'The longer the line, the longer the visit. The fee is the same whichever physiotherapist you see.',
          fees: FEE_ROWS.map((row) => ({ name: row.name, minutes: row.duration, price: row.price, description: row.description, tag: row.tags })),
          note: 'Paid on the day, by card or cash. Please give 24 hours’ notice to change a time.'
        }), 'fees', {
          query: { collectionId: 'fees', sort: [{ field: 'entryOrder' }] },
          fields: { name: 'title', minutes: 'field.length', price: 'field.price', description: 'excerpt', tag: 'field.tag' }
        }),
        b.place('content.text', {
          eyebrow: 'Good to know',
          heading: 'Cancellations, insurance and receipts',
          body: [
            '**Changing or cancelling.** Please give us at least 24 hours’ notice if you need to change or cancel, so that someone else can have the time. Later changes may be charged in full. If you are unwell on the day, call us and we will talk it through.',
            '**Private medical insurance.** If you have insurance that covers physiotherapy, check with your insurer before you book whether they need a referral or a claim number. We give you a receipt after each appointment that you can use to claim.',
            '**Paying.** You pay at the end of each appointment. If you would like to talk about spreading the cost of a longer course, ask when you request an appointment.'
          ]
        }, { variant: { tone: 'muted' }, anchor: 'good-to-know' }),
        b.place('cta.banner', {
          eyebrow: '',
          heading: 'Ready to find a time?',
          lead: 'Tell us what you would like help with and we will reply to agree a time.',
          primaryLabel: REQUEST,
          primaryLink: REQUEST_LINK,
          secondaryLabel: 'What a first appointment involves',
          secondaryLink: pageLink('first-appointment'),
          facts: [],
          altNote: 'Or call reception',
          altLabel: `Call ${PHONE}`,
          altLink: PHONE_LINK
        }, { variant: { tone: 'inverse', layout: 'strip' } })
      ]),
      kitPage({ key: 'location', title: 'Location and booking', route: '/location/', description: 'Where {siteName} is, how to get here, opening hours, and how to request an appointment.' }, (b) => [
        b.place('intro.page', {
          eyebrow: 'Location and booking',
          heading: 'Find us in the Mill Yard',
          lead: 'Off Mill Lane, behind the old corn exchange. Come in through the side gate. There are no steps.',
          facts: [
            { icon: 'accessibility', label: 'Step-free from the street' },
            { icon: 'car', label: 'Three spaces in the yard' }
          ],
          actionLabel: 'Ask for an appointment',
          actionLink: REQUEST_LINK,
          image: sampleImage('physio-mill')
        }, { variant: { layout: 'media-start', facts: 'plain' } }),
        b.place('contact.form', {
          privacyNotice: 'We use these details to reply and arrange your appointment with the right person.',
          offlinePhone: FORM_PHONE,
          offlineEmail: EMAIL,
          offlineMessage: 'Please call or email reception to arrange a time while the form is unavailable.',
          eyebrow: 'Reception',
          heading: 'Ask for an appointment',
          lead: 'Tell us when you’re free and how to reach you. You can ask for someone by name. We’ll reply by the next working day to agree a time.',
          fields: FORM_FIELDS,
          submitLabel: 'Send request',
          successMessage: 'Thank you. We’ll get back to you by the next working day to agree a time.',
          note: 'Please leave out your medical history. Your physiotherapist will ask about it when you meet.'
        }, { anchor: 'request', variant: { layout: 'card' } }),
        b.place('contact.details', {
          eyebrow: 'Opening hours',
          heading: 'At the Mill Yard',
          lead: 'Reception answers the phone during opening hours. Outside them, leave a message or send an email.',
          items: CONTACT,
          hours: HOURS
        }, { variant: { layout: 'columns', tone: 'muted' }, anchor: 'contact' }),
        b.place('content.media', {
          eyebrow: 'Getting here',
          heading: 'Step-free, with parking close by',
          body: [
            '**By car.** There are three spaces in the yard for patients, and a public car park on Church Street, about a five-minute walk. Tell us when you ask if you need a space close to the door.',
            '**By bus.** The Brookfield services stop on Mill Lane, about a minute from the yard.',
            '**Inside.** The entrance is at street level through the side gate, with no steps. All treatment rooms, the exercise corner and an accessible toilet are on the ground floor. Reception has a bench, and there is somewhere to leave a coat and bag.'
          ],
          points: [],
          image: sampleImage('physio-reception'),
          actionLabel: 'What to bring on your first visit',
          actionLink: { ...pageLink('faqs'), anchor: 'checklist' }
        }, { variant: { layout: 'media-end' }, anchor: 'arrival' })
      ])
    ],
    collections: [practitioners, services, fees]
  },
  {
    header: (b) => [
      b.place('shell.header', {
        surface: 'opening',
        arrangement: 'end',
        siteName: '{siteName}',
        links: [
          { label: 'Services', link: collectionLink('services'), sub: false },
          { label: 'About', link: pageLink('about'), sub: false },
          { label: 'Our team', link: collectionLink('practitioners'), sub: false },
          { label: 'First appointment', link: pageLink('first-appointment'), sub: false },
          { label: 'Fees', link: pageLink('fees'), sub: false },
          { label: 'FAQs', link: pageLink('faqs'), sub: false },
          { label: 'Location', link: pageLink('location'), sub: false }
        ],
        ctaLabel: REQUEST,
        ctaShortLabel: 'Request',
        ctaLink: REQUEST_LINK,
        phoneLabel: PHONE,
        phoneLink: PHONE_LINK
      })
    ],
    footer: (b) => [
      b.place('shell.footer', {
        siteName: '{siteName}',
        tagline: 'Independent physiotherapy in Brookfield, in the clinic and online.',
        linksHeading: 'The practice',
        links2Heading: 'Visit',
        links: [
          { label: 'Services', link: collectionLink('services'), column: '1' },
          { label: 'About', link: pageLink('about'), column: '1' },
          { label: 'Our team', link: collectionLink('practitioners'), column: '1' },
          { label: 'First appointment', link: pageLink('first-appointment'), column: '2' },
          { label: 'Fees', link: pageLink('fees'), column: '2' },
          { label: 'FAQs', link: pageLink('faqs'), column: '2' },
          { label: 'Location and booking', link: pageLink('location'), column: '2' }
        ],
        contact: [
          { label: ADDRESS, link: NONE },
          { label: PHONE, link: PHONE_LINK },
          { label: EMAIL, link: EMAIL_LINK }
        ],
        hours: HOURS.map((h) => ({ days: h.day, times: h.time })),
        copyright: '© {year} {siteName}.'
      })
    ]
  }
);
