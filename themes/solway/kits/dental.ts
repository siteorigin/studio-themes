/**
 * The Parkside Dental kit (solway-dental): a small independent dental practice, fictional from its address to its
 * team. The new patient guide has a read-aloud version for children and a checklist for grown-ups. Fees pairs
 * check-ups by length, then links back to each of the other treatments. Patient questions covers family visits,
 * taking a break and organising appointments. Each dentist and treatment has a page of their own.
 *
 * The address, contacts, opening hours and set fees are written once. Prices that depend on an examination say so
 * in words. Each treatment names the people who see you by reference to the Team.
 *
 * Nothing here is proof or a promise: no ratings, no registration numbers, no insurance participation, no guarantees,
 * no emergency availability. The sample fees are illustrative: the owner replaces them (nothing on the page says so, as a
 * visitor would read it).
 */
import type { KitCollection, SiteKit } from '@catalogue/content';
import { collectionLink, kitPage, pageLink, sampleImage, sampleRef, siteKit } from '@catalogue/content-dsl';
import { samplePhone } from './phone';
import { connect, teamSource } from './connect';

const { text: PHONE, link: PHONE_LINK, international: FORM_PHONE } = samplePhone('436');
const EMAIL = 'reception@parksidedental.example';
const EMAIL_LINK = { type: 'email', target: EMAIL } as const;
const ADDRESS = '2 Parkside Terrace, Linden Green';
const NO_LINK = { type: 'none', target: '' } as const;

const REQUEST = 'Request an appointment';

/** The rows of a list, each with an ID of its own (Studio gives new ones when the section is placed). */
const rows = <T extends object>(prefix: string, items: T[]) => items.map((item, i) => ({ id: `${prefix}-${i + 1}`, ...item }));
const choices = (prefix: string, labels: string[]) =>
  labels.map((label, i) => ({ id: `${prefix}-${i + 1}`, label, value: label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }));

const HOURS = [
  { day: 'Monday to Thursday', time: '8:30 am to 5:30 pm' },
  { day: 'Friday', time: '8:30 am to 4:00 pm' },
  { day: 'Saturday and Sunday', time: 'Closed' }
];

/** Entry IDs are fixed so a treatment can name who sees you and a page can link to an entry. */
const ID = {
  helen: 'en_pkdhelenpark',
  samuel: 'en_pkdsamuelade',
  chloe: 'en_pkdchloebenn',
  checkup: 'en_pkdcheckups',
  hygiene: 'en_pkdhygiene',
  children: 'en_pkdchildren',
  fillings: 'en_pkdfillings',
  rootCanal: 'en_pkdrootcanal',
  crowns: 'en_pkdcrowns'
} as const;
const entryLink = (id: string) => ({ type: 'entry', target: id }) as const;

type KitEntry = KitCollection['entries'][number];
/** An entry with its fixed ID (Studio's entry.create takes one; the kit's entry type leaves it out). */
const entry = (entryId: string, e: Record<string, unknown>): KitEntry => ({ entryId, draft: false, ...e }) as unknown as KitEntry;

const REQUEST_LINK = { ...pageLink('location'), anchor: 'request' };
const BOOKING = { bookingLink: REQUEST_LINK, bookingLabel: REQUEST };

const PEOPLE = [
  {
    id: ID.helen,
    slug: 'helen-park',
    days: 'Monday to Thursday',
    how: 'She explains what she sees as she goes and keeps you in charge of the decisions about your own teeth.',
    name: 'Dr\u00a0Helen Park',
    role: 'Principal dentist',
    specialisms: 'Adults: check-ups, fillings and longer treatment plans',
    image: 'dental-1',
    body: [
      'Helen leads the practice and sees most of our adult patients. She likes appointments with room to talk: what you have noticed, what worries you, and what you would like to happen next.',
      '## How she works',
      'She explains what she sees as she goes, shows you where she can, and keeps you in charge of the decisions about your own teeth. Any treatment is explained in writing, with an estimate, before it starts.',
      '## Seeing Helen',
      'Usually in the practice Monday to Thursday. Ask for Helen when you request an appointment, or leave it to the team to find a time that suits you.'
    ]
  },
  {
    id: ID.samuel,
    slug: 'samuel-adeyemi',
    days: 'Tuesday to Friday',
    how: 'He talks to children as well as to their parents, and lets nervous patients set the pace.',
    name: 'Dr\u00a0Samuel Adeyemi',
    role: 'Dentist',
    specialisms: 'Children, families and anyone taking a first visit slowly',
    image: 'dental-2',
    body: [
      'Samuel sees many of our younger patients, and families who like to book together. He is happy to start with a short visit that is only a chat and a look around.',
      '## How he works',
      'He talks to children as well as to their parents, and lets nervous patients set the pace. You can ask him to stop at any point.',
      '## Seeing Samuel',
      'Usually in the practice Tuesday to Friday. Mention a child’s first visit or a gentle start when you request an appointment, and the team will plan the time around it.'
    ]
  },
  {
    id: ID.chloe,
    slug: 'chloe-bennett',
    days: 'Monday, Wednesday and Friday',
    how: 'She explains what she is doing and why, and ends with advice that fits your own routine.',
    name: 'Chloe Bennett',
    role: 'Dental hygienist',
    specialisms: 'Hygiene appointments and advice for home',
    image: 'dental-3',
    body: [
      'Chloe sees patients for hygiene appointments, working alongside the dentists. She takes the time to explain what she is doing and why.',
      '## How she works',
      'Each appointment ends with advice that fits your own mouth and your own routine, not a general lecture. Questions are welcome throughout.',
      '## Seeing Chloe',
      'Usually in the practice Monday, Wednesday and Friday. Ask for a hygiene appointment and the team will find a time with her.'
    ]
  }
] as const;


/** The new patient guide, fees page and treatment panels share these figures. */
const FEE = { newPatient: '£58', checkup: '£42', child: '£28', hygiene: '£62', fillingFrom: '£75' };

/** A treatment priced after an examination: written guidance, not a figure. */
const feesListed = (fee: string, feeNote: string) => ({ fee, feeNote, feeLink: pageLink('fees'), feeLinkLabel: 'See the fees list' });
const ESTIMATE = feesListed('Written estimate first', 'You are given an estimate in writing before any treatment starts.');

const TREATMENT_LIST = [
  {
    id: ID.checkup,
    slug: 'check-ups',
    image: 'dental-welcome',
    title: 'Check-ups and examinations',
    group: 'prevention',
    icon: 'calendar-check',
    excerpt: 'A look at your teeth, gums and mouth, a conversation about anything that has changed and a plan for when to come back.',
    suits: 'Start here for a first appointment, for adults or children.',
    choice: 'Nothing is treated until you have the options and an estimate in writing.',
    duration: 'About 20 minutes, or 40 for a first adult visit',
    format: 'One visit, at the practice',
    who: [ID.helen, ID.samuel],
    fees: feesListed(`${FEE.newPatient} first adult visit`, `A routine adult check-up is ${FEE.checkup}. A child’s check-up is ${FEE.child}, including the first visit.`),
    body: [
      'A check-up is the regular look at your teeth, gums and mouth that helps keep small things small.',
      '## What happens',
      'Your dentist asks about your general health, your last visit and anything you have noticed, then examines your teeth, gums and the soft tissues of your mouth. They tell you what they find as they look, and agree with you how often to come back.',
      '## What it can include',
      'X-rays are taken only when your dentist thinks they are needed, and they will say why. If something needs treatment, you are given the options and a written estimate before anything starts.',
      '## Good to know',
      'A first visit as a new patient is a little longer, because your dentist also takes time to hear about you. If you are nervous, say so when you ask for your appointment. Ask for a check-up and use the checklist on the New patients page to pack for your visit.'
    ]
  },
  {
    id: ID.hygiene,
    slug: 'hygiene',
    image: 'dental-hygiene',
    title: 'Hygiene and gum care',
    group: 'prevention',
    icon: 'sparkles',
    excerpt: 'A longer appointment with the hygienist to clean your teeth and talk through what works for your own mouth at home.',
    suits: 'Adults who would like a professional clean and some practical advice',
    choice: 'The hygienist tells you what they are doing as they go.',
    duration: 'About 30 minutes',
    format: 'One visit, at the practice',
    who: [ID.chloe],
    fees: feesListed(FEE.hygiene, 'For a 30-minute appointment with the hygienist.'),
    body: [
      'A hygiene appointment is time with the hygienist to have your teeth professionally cleaned and to talk about looking after them between visits.',
      '## What happens',
      'The hygienist cleans around your teeth and gums, and tells you what they are doing as they go. You can ask them to pause at any time.',
      '## What you leave with',
      'Advice that fits your own mouth and routine, including which brushing and cleaning methods suit you. There is no lecture.',
      '## Good to know',
      'Hygiene appointments are separate from your check-up. Ask your dentist how often to come, then arrange a time with reception.'
    ]
  },
  {
    id: ID.children,
    slug: 'children',
    image: 'dental-children',
    title: 'Children’s first visits and check-ups',
    group: 'prevention',
    icon: 'users',
    excerpt: 'Short, unhurried visits that let a child meet the team and get used to the room before anything needs doing.',
    suits: 'Children of any age, with a parent or carer',
    choice: 'Nothing is done that your child is not comfortable with, and you stay with them throughout.',
    duration: 'About 20 minutes',
    format: 'One short visit, at the practice',
    who: [ID.samuel],
    fees: feesListed(FEE.child, 'For a check-up for anyone under 18.'),
    body: [
      'A child’s first visit is mostly about getting to know the practice. Nothing is done that your child is not comfortable with.',
      '## What happens',
      'Your child meets Samuel and can try the chair. If they’re ready, Samuel takes a look at their teeth. He explains what he is doing in words a child can follow.',
      '## For parents and carers',
      'You stay with your child throughout. Tell us beforehand if there is anything that would help, and the team will plan around it. Mention that it’s your child’s first visit.',
      '## Good to know',
      'Children can be seen at a family appointment, one after the other, when you ask the team to book them together.'
    ]
  },
  {
    id: ID.fillings,
    slug: 'fillings',
    image: 'dental-consult',
    title: 'Fillings',
    group: 'repairs',
    icon: 'clipboard-list',
    excerpt: 'Repairing a tooth that has a cavity or a chip, so that it works and looks like the tooth beside it.',
    suits: 'Anyone whose dentist has found a cavity or a chipped tooth',
    choice: 'Your dentist explains the materials, and you decide together.',
    duration: '30 to 60 minutes',
    format: 'Usually one visit',
    who: [ID.helen, ID.samuel],
    fees: feesListed(`From ${FEE.fillingFrom}`, 'Priced by the size and place of the filling, with an estimate before it starts.'),
    body: [
      'A filling repairs a tooth that has been damaged by decay or by a chip, restoring its shape so that you can use it comfortably.',
      '## What happens',
      'Your dentist numbs the area, takes away the damaged part of the tooth and fills the space. They check that your bite feels right before you leave.',
      '## Choosing a material',
      'Your dentist explains the options for your tooth and what each involves, and you decide together.',
      '## Good to know',
      'Your dentist usually recommends a filling at a check-up and offers to book it then. The numbness wears off over a few hours, and your dentist will tell you what to expect afterwards and how to reach the practice if you have a question.'
    ]
  },
  {
    id: ID.rootCanal,
    slug: 'root-canal',
    image: 'dental-surgery',
    title: 'Root canal treatment',
    group: 'repairs',
    icon: 'clipboard-check',
    excerpt: 'Treatment for the inside of a tooth when the nerve is infected or injured, usually over one or two visits.',
    suits: 'Anyone whose dentist has recommended root canal treatment',
    choice: 'The visit is longer than most, so ask for a break whenever you would like one.',
    duration: '60 to 90 minutes a visit',
    format: 'One or two visits',
    who: [ID.helen],
    fees: ESTIMATE,
    body: [
      'Root canal treatment is for the inside of a tooth, where the nerve and blood supply sit, when it has become infected or injured.',
      '## What happens',
      'Your dentist numbs the tooth, cleans the inside and seals it. Often a final filling or a crown is needed afterwards, and they will explain which.',
      '## Before you decide',
      'Your dentist describes what is involved, the other options and what each would mean for the tooth, and answers your questions. The decision is yours.',
      '## Good to know',
      'This treatment is planned after an examination, so the team books it with you once your dentist has recommended it. The visit is longer than a routine appointment, so say if you would like a break at any point.'
    ]
  },
  {
    id: ID.crowns,
    slug: 'crowns-bridges-dentures',
    image: 'dental-models',
    title: 'Crowns, bridges and dentures',
    group: 'replacing',
    icon: 'badge-check',
    excerpt: 'Ways to protect a weakened tooth or replace missing ones. Your dentist goes through the options with you first.',
    suits: 'Anyone with a weakened, damaged or missing tooth',
    choice: 'Each stage is explained beforehand, and nothing is started until you have decided.',
    // Planning and fitting describe the visits. There is no fixed length for the clock to show.
    duration: '',
    format: 'Two or more visits for planning and fitting',
    who: [ID.helen],
    fees: ESTIMATE,
    body: [
      'Crowns, bridges and dentures are the ways a dentist can protect a weakened tooth or replace one that is missing.',
      '## The options',
      'A crown covers a tooth to protect it. A bridge joins a replacement tooth to its neighbours. A denture replaces several teeth and can be taken out. Your dentist explains which could suit your mouth, and what each involves.',
      '## What happens',
      'The first visit is an examination and a conversation. Later visits take impressions and fit the finished work, with time between them. Your dentist explains each stage beforehand.',
      '## Good to know',
      'Nothing is started until you have the options and an estimate in writing, and have decided. The team books each appointment with you as you go.'
    ]
  }
] as const;

const TEAM: KitCollection = {
  key: 'team',
  settings: {
    name: 'Team',
    singularName: 'Team member',
    route: '/team/',
    kind: 'structured',
    pages: { detail: true, archive: true },
    description: 'The dentists and hygienist at {siteName}, and who sees what.',
    fields: {
      linkText: { type: 'string', label: 'Profile link on Home', default: 'View profile' },
      role: { type: 'string', label: 'Role', default: '' },
      specialisms: { type: 'string', label: 'Areas of focus', default: '' },
      days: { type: 'string', label: 'Days in', default: '' },
      credentials: { type: 'string', label: 'Qualifications', default: '', description: 'Written by the practice. Left empty until it is supplied.' },
      bookingLink: { type: 'link', label: 'Appointment link', default: { type: 'none', target: '' } },
      bookingLabel: { type: 'string', label: 'Appointment link words', default: '' },
      order: { type: 'number', label: 'Order', default: 0 }
    },
    archiveSort: { field: 'field.order', direction: 'asc' },
    cardFields: ['role', 'specialisms']
  },
  entryLayout: 'person-entry-framed',
  archiveLayout: 'person-archive',
  entries: PEOPLE.map((p, i) =>
    entry(p.id, {
      title: p.name,
      slug: p.slug,
      excerpt: p.how,
      featuredImage: sampleRef(p.image),
      values: { linkText: 'View profile', role: p.role, specialisms: p.specialisms, days: p.days, ...BOOKING, order: i + 1 },
      body: p.body.join('\n\n')
    })
  )
};

const TREATMENTS: KitCollection = {
  key: 'treatments',
  settings: {
    name: 'Treatments',
    singularName: 'Treatment',
    route: '/treatments/',
    kind: 'structured',
    pages: { detail: true, archive: true },
    description: 'The treatments offered at {siteName}: what each involves, how long it takes and who will see you.',
    termArchives: false,
    taxonomies: {
      categories: {
        label: 'Type of care',
        terms: {
          prevention: { label: 'Check-ups and prevention' },
          repairs: { label: 'Repairing teeth' },
          replacing: { label: 'Crowns, bridges and dentures' }
        }
      }
    },
    fields: {
      linkText: { type: 'string', label: 'Treatment link on Home', default: 'Read about this treatment' },
      suits: { type: 'string', label: 'Who it suits', default: '' },
      choice: { type: 'string', label: 'What is left to the patient', description: 'A line under the raised hand on the treatment’s page.', default: '' },
      duration: { type: 'string', label: 'How long it takes', default: '' },
      format: { type: 'string', label: 'Format', default: '' },
      location: { type: 'string', label: 'Where', default: '' },
      practitioner: { type: 'reference', label: 'Who will see you', collection: 'team', multiple: true, default: [], description: 'The dentist or hygienist, from the Team.' },
      fee: { type: 'string', label: 'Fee', default: '', description: 'The fee, or how it is set when it depends on the treatment.' },
      feeNote: { type: 'string', label: 'Fee note', default: '' },
      feeLink: { type: 'link', label: 'Fees list link', default: { type: 'none', target: '' } },
      feeLinkLabel: { type: 'string', label: 'Fees list link words', default: '' },
      bookingLink: { type: 'link', label: 'Appointment link', default: { type: 'none', target: '' } },
      bookingLabel: { type: 'string', label: 'Appointment link words', default: '' },
      order: { type: 'number', label: 'Order', default: 0 }
    },
    archiveSort: { field: 'field.order', direction: 'asc' },
    cardFields: ['duration', 'practitioner']
  },
  entryLayout: 'service-entry-framed',
  archiveLayout: 'service-archive',
  entries: TREATMENT_LIST.map((t, i) =>
    entry(t.id, {
      title: t.title,
      slug: t.slug,
      terms: { categories: [t.group] },
      excerpt: t.excerpt,
      featuredImage: sampleRef(t.image),
      values: {
        linkText: 'Read about this treatment',
        suits: t.suits,
        choice: t.choice,
        duration: t.duration,
        format: t.format,
        location: 'Ground floor, step-free',
        practitioner: [...t.who],
        ...t.fees,
        ...BOOKING,
        order: i + 1
      },
      body: t.body.join('\n\n')
    })
  )
};

/** The first visit in two accounts: a sentence to read aloud to a child, and the fuller words for the adult. */
const ALOUD = rows('step', [
    {
      when: 'Before you come',
      title: 'We choose a day to visit the dentist.',
      description: 'Tell reception who’s coming and the days that suit you. We’ll agree a time together.',
      note: 'Keep medical details for your visit.'
    },
    {
      when: 'When you arrive',
      title: 'Someone says hello and shows you where to sit.',
      description: 'Arrive five minutes early so reception can check your details.',
      note: ''
    },
    {
      when: 'In the chair',
      title: 'The chair tips back, and the dentist counts your teeth.',
      description: 'Your dentist asks about your general health and anything you would like help with, then examines your teeth, gums and mouth. Allow about 40 minutes, or 20 for a child.',
      note: 'Raise a hand at any time and we stop.'
    },
    {
      when: 'Before you leave',
      title: 'They tell you what they saw, and you can ask anything.',
      description: 'What was found, what the options are and what each would involve. Any treatment is explained in writing, with an estimate, before it starts.',
      note: ''
    }
]);

export const DENTAL_KIT: SiteKit = siteKit(
  {
    id: 'solway-dental',
    name: 'Parkside Dental',
    description:
      'A family dental practice with a first visit to read aloud, a checklist to bring along, fees by visit, patient questions and appointment requests. Each treatment links to the people who offer it.',
    siteTypes: ['business'],
    variation: 'clear-clinic',
    tags: ['dentist', 'dental', 'dental practice', 'dental clinic', 'new patients', 'check-ups', 'hygienist', 'family dentist', 'fees'],
    sampleSiteName: 'Parkside Dental',
    siteDescription: '{siteName} is an independent dental practice in Linden Green offering check-ups, hygiene visits and dental care for adults and children.',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: 'Check-ups and dental care for adults and children at {siteName}, Linden Green.' }, (b) => [
        // 1. The practice's own signal, at full size, in the middle of the sentence that explains it.
        b.place('hero.hand', {
          before: 'Raise a hand,',
          after: 'and we stop.',
          title: 'Dentists in Linden Green',
          lead: 'For adults and children. New patients start with a check-up.',
          primaryLabel: REQUEST,
          primaryLink: REQUEST_LINK,
          secondaryLabel: 'What a first visit involves',
          secondaryLink: pageLink('new-patients'),
          facts: rows('fact', [
            { icon: 'map-pin', label: '2 Parkside Terrace' },
            { icon: 'accessibility', label: 'Step-free entrance' },
            { icon: 'clock', label: 'First visit · 40 minutes for adults, 20 for children' }
          ])
        }),
        // 2. The people who will see you, straight after the opening.
        connect(
          b,
          b.place('team.grid', {
            eyebrow: 'The team',
            heading: 'The people you will see',
            lead: 'Our dentists and hygienist share the week. You’ll usually see the same person when you come back.',
            focusLabel: 'Sees people for',
            daysLabel: 'In the practice',
            people: PEOPLE.map((p) => ({
              id: `person-${p.slug}`,
              portrait: sampleImage(p.image, `${p.name}, ${p.role.toLowerCase()}, at the practice`),
              name: p.name,
              role: p.role,
              bio: p.how,
              focus: p.specialisms,
              days: p.days,
              credentials: '',
              linkLabel: 'View profile',
              link: entryLink(p.id)
            }))
          }, { variant: { tone: 'muted' } }),
          'people',
          teamSource('team', 'field.order')
        ),
        // 3. The same order, costs and appointment lengths as on the treatment pages.
        connect(
          b,
          b.place('features.grid', {
            eyebrow: 'Treatments',
            heading: 'Find the care you are looking for',
            lead: 'Compare appointment lengths and fees. Each treatment page explains what happens and who will see you.',
            items: TREATMENT_LIST.map((t) => ({
              id: `care-${t.slug}`,
              icon: t.icon,
              title: t.title,
              image: sampleImage(t.image),
              description: t.excerpt,
              suits: t.suits,
              duration: t.duration,
              format: t.format,
              fee: t.fees.fee,
              linkLabel: 'Read about this treatment',
              link: entryLink(t.id)
            }))
          }, { variant: { layout: 'list' } }),
          'items',
          {
            query: { collectionId: 'treatments', sort: [{ field: 'field.order' }] },
            fields: {
              title: 'title',
              image: 'featuredImage',
              description: 'excerpt',
              suits: 'field.suits',
              duration: 'field.duration',
              format: 'field.format',
              fee: 'field.fee',
              linkLabel: 'field.linkText',
              link: 'entryLink'
            }
          }
        ),
        // 4. The first visit, to read aloud to a child and to read for yourself.
        b.place(
          'content.visit',
          {
            heading: 'What to tell them on the way here',
            lead: 'Read the large words together. The smaller ones are for you.',
            textLabel: 'For you',
            steps: ALOUD.slice(1),
            actionLabel: 'Read the new patient guide',
            actionLink: pageLink('new-patients')
          },
          { variant: { layout: 'aloud' } }
        ),
        // 5. The environment: a quiet look at the rooms.
        b.place(
          'content.media',
          {
            eyebrow: 'The practice',
            heading: 'A ground-floor practice',
            body: [
              '{siteName} is on the ground floor of a converted house, with a small waiting area by the window and treatment rooms off a single corridor.',
              'If you’d like to see the room before your appointment, just ask.'
            ],
            points: rows('point', [{ text: 'Step-free entrance and ground-floor treatment rooms' }, { text: 'A quiet waiting area with a window onto the street' }, { text: 'Appointments planned around the time you need' }]),
            image: sampleImage('dental-surgery'),
            actionLabel: 'How to find us',
            actionLink: pageLink('location'),
            linkLabel: ''
          },
          { variant: { layout: 'media-end' } }
        ),
        // 6. The questions people ask first.
        b.place('faq.list', {
          eyebrow: 'Questions',
          heading: 'Before your first appointment',
          actionLabel: 'More patient questions',
          actionLink: pageLink('faqs'),
          items: rows('faq', [
            { question: 'Are you taking on new patients?', answer: ['Tell reception who the appointment is for and which days work for you. We’ll check the diary and call or write back with options.'] },
            { question: 'What should I bring?', answer: ['Your contact details and a list of your medicines. Bring any recent letters or X-rays you have. You’ll find a checklist on the new patient page.'] },
            { question: 'How much is a first visit?', linkLabel: 'See fees', link: pageLink('fees'), answer: [`A first examination costs ${FEE.newPatient} for an adult or ${FEE.child} for a child under 18. You’ll get an estimate in writing before any treatment.`] },
            { question: 'I’m nervous. Can we take it slowly?', answer: ['Yes. We can start with a conversation and a look around. Agree a signal with your dentist and use it whenever you need a break.'] }
          ]),
          structuredData: true
        }),
        // 7. The one action, with the real alternatives beside it.
        b.place(
          'contact.details',
          {
            eyebrow: 'Appointments',
            heading: 'Come and see us on Parkside Terrace',
            lead: 'The bus stop at Parkside Gardens is two minutes away, and the entrance and treatment rooms are on the ground floor.',
            items: rows('method', [
              { icon: 'phone', label: 'Telephone', value: PHONE, link: PHONE_LINK },
              { icon: 'mail', label: 'Email', value: EMAIL, link: EMAIL_LINK },
              { icon: 'map-pin', label: 'Address', value: ADDRESS, link: NO_LINK }
            ]),
            hoursLabel: 'Opening hours',
            hours: rows('hours', HOURS),
            directionsLabel: '',
            directionsLink: NO_LINK,
            actionLabel: REQUEST,
            actionStyle: 'primary',
            actionLink: REQUEST_LINK
          },
          { variant: { layout: 'panel' } }
        )
      ]),

      kitPage({ key: 'new-patients', title: 'New patients', route: '/new-patients/', description: 'What to expect, what to bring and what appointments cost at {siteName}.' }, (b) => [
        // Home's raised hand, with a child's beside it: each has its own length of first visit.
        b.place('hero.hands', {
          heading: 'New here? Hands up.',
          lead: 'Bring your questions. We’ll take it slowly, whether you’re coming on your own or bringing a child.',
          large: '40 minutes',
          largeText: 'for an adult’s first visit',
          small: '20 minutes',
          smallText: 'for a child’s first visit',
          primaryLabel: REQUEST,
          primaryLink: REQUEST_LINK,
          note: `${FEE.newPatient} for an adult · ${FEE.child} for a child`
        }),
        b.place('content.visit', {
          heading: 'A first visit, in four steps',
          lead: 'Read the large words together. The smaller ones are for you.',
          textLabel: 'For you',
          steps: ALOUD
        }, { variant: { layout: 'aloud' } }),
        // What raising a hand does, shown: the count breaks off, and the rest of its line stays empty.
        b.place('content.pause', {
          lead: 'The dentist starts counting your teeth.',
          count: 'One. Two. Three.',
          cue: 'You raise a hand.',
          heading: 'The counting stops.',
          text: 'You can ask a question. You can take your time. Nobody minds.'
        }),
        b.place('content.checklist', {
          eyebrow: 'Before you come',
          heading: 'What to bring',
          lead: 'Tick these off as you pack. Your list stays on this page. Bring what you have, even if it’s just a question.',
          items: rows('bring', [
            { title: 'Your contact details', note: 'Reception will check your address, date of birth and phone number.' },
            { title: 'A list for your dentist', note: 'Medicines you take and anything you are allergic to. Keep this list for the visit.' },
            { title: 'Letters or X-rays', note: 'Only if you already have them from your last dentist.' },
            { title: 'The question you keep forgetting', note: 'A note on your phone is fine.' }
          ])
        }, {
          variant: { tone: 'muted' },
          slots: {
            after: [b.place('block.callout', {
              icon: 'accessibility',
              heading: 'A little more time?',
              headingLevel: 'h2',
              text: 'If you’d like to look around before you sit in the chair, tell us when you ask for a time.',
              actionLabel: 'Questions about a first visit',
              actionLink: pageLink('faqs')
            })]
          }
        }),
        b.place('content.media', {
          eyebrow: 'Fees',
          heading: 'Your first check-up',
          body: [
            `It’s ${FEE.newPatient} for an adult and ${FEE.child} for a child under 18. Pay by cash or card at the desk before you leave.`,
            'If your dentist suggests treatment, take the written estimate home. You can call us with questions and decide in your own time.'
          ],
          points: [],
          image: sampleImage('dental-hero'),
          actionLabel: 'All fees and appointment lengths',
          actionLink: pageLink('fees')
        }, { variant: { layout: 'media-end' } }),
        b.place('cta.banner', {
          eyebrow: '',
          heading: 'Let’s find a time',
          lead: 'Say who the visit is for and which days suit you. We’ll get back to you to agree a time.',
          primaryLabel: REQUEST,
          primaryLink: REQUEST_LINK,
          facts: rows('fact', [{ icon: 'clock', label: 'Open Monday to Friday' }]),
          altNote: 'Prefer to speak to someone first?',
          altLabel: PHONE,
          altLink: PHONE_LINK
        }, { variant: { tone: 'muted', layout: 'phone' } })
      ]),

      kitPage({ key: 'fees', title: 'Fees', route: '/fees/', description: 'Fees and appointment lengths for adults and children, what is included and when to pay at {siteName}.' }, (b) => [
        b.place('pricing.visits', {
          heading: 'What a check-up costs',
          headingLevel: 'h1',
          lead: 'An adult’s first appointment is twice as long. There’s time to tell us about your last visit, even if it was years ago.',
          firstTitle: 'First visit',
          firstMinutes: '40',
          firstPrice: FEE.newPatient,
          firstNote: 'We talk, take a look and make a plan with you.',
          nextTitle: 'Routine visit',
          nextMinutes: '20',
          nextPrice: FEE.checkup,
          nextNote: 'A check-up for returning patients.',
          actionLabel: 'What happens at a check-up?',
          actionLink: entryLink(ID.checkup)
        }, { variant: { tone: 'opening' } }),
        b.place('pricing.menu', {
          eyebrow: 'Fees',
          heading: 'Children, hygiene and treatment',
          lead: 'We agree the cost with you before starting work. For treatment over several visits, we’ll show how the total breaks down.',
          items: rows('fee', [
            { category: 'Children', name: 'Child’s check-up', description: 'The same fee for a first visit or a return, for anyone under 18.', duration: '20 minutes', price: FEE.child, linkLabel: 'Meeting the dentist', link: entryLink(ID.children) },
            { category: 'Hygiene', name: 'Hygiene appointment', description: 'A separate visit for a clean and advice for home.', duration: '30 minutes', price: FEE.hygiene, linkLabel: 'Seeing the hygienist', link: entryLink(ID.hygiene) },
            { category: 'Treatment', name: 'Filling', description: 'The size and position of the filling affect the cost.', duration: '30 to 60 minutes', qualifier: 'From', price: FEE.fillingFrom, linkLabel: 'About fillings', link: entryLink(ID.fillings) },
            { category: 'Treatment', name: 'Root canal treatment', description: 'Usually one or two visits.', duration: '60 to 90 minutes per visit', price: 'Written estimate', linkLabel: 'About root canal treatment', link: entryLink(ID.rootCanal) },
            { category: 'Treatment', name: 'Crowns, bridges and dentures', description: 'An examination first, then appointments for planning and fitting.', duration: 'Two or more visits', price: 'Written estimate', linkLabel: 'Compare the options', link: entryLink(ID.crowns) }
          ]),
          note: 'Please pay at reception at the end of each visit. We take cash and cards.'
        }),
        b.place('contact.booking', {
          heading: 'A question about a fee?',
          items: rows('question', [
            { title: 'My first visit', icon: 'calendar-check', heading: 'Start with a check-up', text: 'Let us know if you’d like to bring the family together. We can look for adjoining times.', note: 'We’ll confirm each appointment with you.', actionLabel: REQUEST, actionLink: REQUEST_LINK },
            { title: 'An estimate', icon: 'clipboard-list', heading: 'Take it a line at a time', text: 'Have your estimate to hand when you call. We can talk you through what each part costs and when you’d pay.', note: 'Call during opening hours.', actionLabel: `Call ${PHONE}`, actionLink: PHONE_LINK },
            { title: 'A receipt', icon: 'mail', heading: 'Ask reception for a copy', text: 'Tell us the date of your visit and how to reach you.', note: 'Leave out card numbers and treatment details.', actionLabel: 'Email reception', actionLink: EMAIL_LINK }
          ])
        }, { variant: { tone: 'muted' } })
      ]),

      kitPage({ key: 'faqs', title: 'Patient questions', route: '/faqs/', description: 'Bringing children, asking for a pause, choosing a dentist and moving an appointment at {siteName}.' }, (b) => [
        b.place('intro.page', {
          eyebrow: 'Patient questions',
          heading: 'Can we just talk first?',
          lead: 'Yes. We can start with a chat and a look around. Tell reception when you call, so we can set aside the time.',
          image: sampleImage('dental-welcome'),
          actionLabel: 'Meet the team',
          actionLink: collectionLink('team')
        }, { variant: { layout: 'split' } }),
        b.place('faq.list', {
          heading: 'Families and first visits',
          startingState: 'first',
          items: rows('families', [
            { question: 'Can I stay with my child?', answer: ['Yes, you’re with them the whole time. Samuel will show them the chair and the mirror and explain what he’s doing. If they just want to look, that’s fine.'] },
            { question: 'What can I tell them on the way?', answer: ['Try “We’re going to meet someone who counts teeth.” The new patient guide has a few more lines you can read together.'] },
            { question: 'Can we book two children together?', answer: ['Ask for consecutive appointments when you call. We’ll look at the diary with you. Allow about 20 minutes for each child.'] },
            { question: 'I haven’t been for years. What should I say?', answer: ['“I’d like to start again” is enough. There’s no need to explain the gap at reception. The first visit gives you time to talk to your dentist.'] }
          ]),
          actionLabel: 'Read the new patient guide',
          actionLink: pageLink('new-patients')
        }),
        b.place('content.signal', {
          heading: 'Can I have a minute?',
          text: 'You don’t need the words. Lift a hand and your dentist stops. Put it down when you’re ready to carry on.'
        }, { variant: { tone: 'muted', side: 'start' } }),
        b.place('faq.list', {
          heading: 'Arranging a time',
          items: rows('appointments', [
            { question: 'Can I ask for the same dentist?', linkLabel: 'See who’s in each day', link: collectionLink('team'), answer: ['Of course. Give us their name and the days you’re free. If the two don’t match, we’ll talk through the alternatives.'] },
            { question: 'Is the hygienist included in a check-up?', answer: [`No. A visit with Chloe is a separate 30-minute appointment and costs ${FEE.hygiene}.`] },
            { question: 'What if I need to move or cancel?', linkLabel: 'Call reception', link: PHONE_LINK, answer: ['Call or email reception as soon as you know. Please include the date and time so we can offer the space to someone else.'] },
            { question: 'Are there steps inside?', answer: ['The ramp leads to the front door. Reception, the waiting area and all the treatment rooms are on the ground floor.'] }
          ]),
          actionLabel: 'Check fees and visit lengths',
          actionLink: pageLink('fees')
        }),
        b.place('cta.banner', {
          eyebrow: '',
          heading: 'Something else on your mind?',
          lead: 'The team at reception can talk it through with you.',
          primaryLabel: 'Email reception',
          primaryLink: EMAIL_LINK,
          altLabel: PHONE,
          altLink: PHONE_LINK,
          altNote: 'Monday to Friday',
          facts: []
        }, { variant: { layout: 'strip', tone: 'muted' } })
      ]),

      kitPage({ key: 'location', title: 'Location and booking', route: '/location/', description: 'Where to find {siteName}, how to get here and how to request an appointment.' }, (b) => [
        b.place(
          'contact.details',
          {
            eyebrow: 'Location and booking',
            heading: 'Find us, and ask for an appointment',
            headingLevel: 'h1',
            lead: 'We’re on the ground floor at 2 Parkside Terrace. Call, email or ask at reception to arrange a time.',
            items: rows('method', [
              { icon: 'phone', label: 'Telephone', value: PHONE, link: PHONE_LINK },
              { icon: 'mail', label: 'Email', value: EMAIL, link: EMAIL_LINK },
              { icon: 'map-pin', label: 'Address', value: ADDRESS, link: NO_LINK }
            ]),
            hoursLabel: 'Opening hours',
            hours: rows('hours', HOURS),
            directionsLabel: '',
            directionsLink: NO_LINK,
            actionLabel: REQUEST,
            actionLink: REQUEST_LINK,
            actionStyle: 'primary',
            actionOn: 'phone',
            image: sampleImage('dental-reception')
          },
          { variant: { layout: 'panel' }, anchor: 'contact' }
        ),
        b.place('contact.form', {
          privacyNotice: 'Reception uses your details to answer your request and agree an appointment time with you.',
          offlinePhone: FORM_PHONE,
          offlineEmail: EMAIL,
          offlineMessage: 'Please call or email reception while online requests are unavailable.',
          heading: 'Request an appointment',
          lead: 'Tell us who the appointment is for and how to reach you. Nothing is booked until we have agreed a time with you.',
          fields: [
            { id: 'field-1', label: 'Your name', name: 'name', type: 'text', required: true, placeholder: '', hint: '' },
            { id: 'field-2', label: 'Email', name: 'email', type: 'email', required: true, placeholder: '', hint: '' },
            { id: 'field-3', label: 'Telephone', name: 'phone', type: 'tel', required: false, placeholder: '', hint: 'Optional. Add it if you would rather we called.' },
            {
              id: 'field-4',
              label: 'Are you already a patient here?',
              name: 'patient-status',
              type: 'choice',
              required: true,
              options: choices('status', ['I am a new patient', 'I am already a patient', 'Not sure'])
            },
            {
              id: 'field-5',
              label: 'What is the appointment for?',
              name: 'appointment-for',
              type: 'select',
              required: true,
              options: choices('kind', [
                'Check-up',
                'Hygiene appointment',
                'Child’s first visit',
                'Filling or repair',
                'Root canal treatment',
                'Crown, bridge or denture',
                'Not sure'
              ])
            },
            {
              id: 'field-6',
              label: 'When suits you best?',
              name: 'preferred-times',
              type: 'choice',
              required: false,
              options: choices('time', ['Weekday mornings', 'Weekday afternoons', 'No preference']),
              hint: ''
            },
            {
              id: 'field-7',
              label: 'Any timing or access requests?',
              name: 'message',
              type: 'textarea',
              required: false,
              placeholder: '',
              hint: 'For example, if you would like a longer first visit or need step-free access.'
            }
          ],
          submitLabel: REQUEST,
          successMessage: 'Thank you. Reception will contact you to agree a time.',
          note: 'Please leave out symptoms and medical history. The team will ask for what they need when they reply.'
        }, { variant: { tone: 'muted' }, anchor: 'request' }),
        b.place('layout.split', {}, {
          variant: { divider: 'none' },
          slots: { primary: [b.place(
            'block.facts',
            {
              heading: 'Getting here',
              items: rows('route', [
                { icon: 'accessibility', label: 'Step-free access', value: 'The entrance and treatment rooms are on the ground floor, with a ramp at the front door.', link: NO_LINK },
                { icon: 'bus', label: 'By bus', value: 'Routes stop at Parkside Gardens, a two-minute walk away.', link: NO_LINK },
                { icon: 'car', label: 'By car', value: 'Street parking on Parkside Terrace and in the gardens car park.', link: NO_LINK },
                { icon: 'door-open', label: 'When you arrive', value: 'Come in and say hello at the desk. Arriving five minutes early is plenty.', link: NO_LINK }
              ])
            },
            { variant: { layout: 'grid', tone: 'muted' } }
          )], secondary: [b.place('block.callout', {
            icon: 'info',
            eyebrow: '',
            heading: 'Between appointments',
            headingLevel: 'h2',
            text: `If you have a problem between appointments, call the practice during opening hours on ${PHONE} and tell the team it is urgent. Outside opening hours, listen to the answerphone message for what to do. For anything that feels like a medical emergency, contact your local emergency services.`,
            actionLabel: `Call ${PHONE}`,
            actionLink: PHONE_LINK
          })] }
        })
      ])
    ],
    collections: [TEAM, TREATMENTS]
  },
  {
    header: (b) => [
      b.place('shell.header', {
        siteName: '{siteName}',
        links: rows('nav', [
          { label: 'Treatments', link: collectionLink('treatments'), sub: false },
          { label: 'New patients', link: pageLink('new-patients'), sub: false },
          { label: 'Team', link: collectionLink('team'), sub: false },
          { label: 'Fees', link: pageLink('fees'), sub: false },
          { label: 'FAQs', link: pageLink('faqs'), sub: false },
          { label: 'Location', link: pageLink('location'), sub: false }
        ]),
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
        tagline: 'An independent dental practice in Linden Green, for adults and children.',
        linksHeading: 'The practice',
        links: rows('link', [
          { label: 'Treatments', link: collectionLink('treatments'), column: '1' },
          { label: 'Team', link: collectionLink('team'), column: '1' },
          { label: 'New patients', link: pageLink('new-patients'), column: '1' },
          { label: 'Fees', link: pageLink('fees'), column: '1' },
          { label: 'Patient questions', link: pageLink('faqs'), column: '1' },
          { label: 'Location and booking', link: pageLink('location'), column: '1' }
        ]),
        contact: rows('contact', [
          { label: PHONE, link: PHONE_LINK },
          { label: EMAIL, link: EMAIL_LINK },
          { label: ADDRESS, link: NO_LINK }
        ]),
        hours: rows('hours', HOURS.map(({ day, time }) => ({ days: day, times: time }))),
        copyright: '© {year} {siteName}.'
      })
    ]
  }
);
