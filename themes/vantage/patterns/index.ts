/**
 * Vantage's patterns: a few of its sections arranged and filled for a business that is not a printer, so a second kind
 * of business has a ready start beside the components' printer's examples (app review A1-15). Each says only what it
 * changes from the components' own defaults. Buttons carry their natural page, so a site without it gets none. Every
 * fact is a sample for the owner to replace: no prices pretend to be anyone's, and nothing claims proof.
 */
import type { Pattern } from '@catalogue/content';
import { pageLink, pattern } from '@catalogue/content-dsl';
import { field } from '../kits/shared';

const NONE = { type: 'none', target: '' };
const NO_IMAGE = { assetId: null, alt: '' };
const muted = { variant: { tone: 'muted' } };

/** A row of the directory: a name, a line under it, a short code and a sentence beside it. */
const row = (id: string, title: string, note: string, fact: string, description: string) => ({ id, icon: 'book-open', image: NO_IMAGE, title, note, fact, description, linkLabel: '', link: NONE });

export const VANTAGE_PATTERNS: Pattern[] = [
  pattern({ id: 'framing-comparison', name: 'Framing comparison', description: 'Start on Home. Create Moonlit garden, Round mirror and Commission first so the two projects and inquiry link up. Edit the rows to match your work.', category: 'content', tags: ['compare', 'framing', 'portfolio', 'projects'] }, (b) => [
    b.place('intro.page', {
      heading: 'Made to fit.', turn: 'Paper or glass?',
      lead: 'A mount keeps a print away from the glass. A mirror needs a deeper frame to take the weight. See how each sits in its frame.',
      actionLabel: 'Commission a frame', actionLink: pageLink('commission')
    }),
    b.place('features.grid', {
      eyebrow: '', heading: '', headingLevel: 'h1', lead: '', visual: 'pictures',
      items: [
        { ...row('garden', 'Moonlit garden', 'Print on paper', '', 'Allow for the margin around the print. Measure the sheet, including the edges you want the mount to cover.'), link: pageLink('moonlit-garden') },
        { ...row('mirror', 'Round mirror', 'Mirror glass', '', 'Check the wall space and the fixing. Measure the diameter of the glass and its thickness at the rim.'), link: pageLink('round-mirror') }
      ]
    })
  ]),
  pattern({ id: 'framing-project', name: 'Framing project', description: 'Show a complete work beside its title. Add the picture and describe the framing choice. Create Commission first to pass the title to the inquiry.', category: 'content', tags: ['work', 'detail', 'art', 'portfolio', 'framing'] }, (b) => [
    b.place('hero.split', {
      eyebrow: 'Frame study', heading: '{pageTitle}', turn: '',
      lead: 'The narrow frame leaves room for the print on a small wall. Mark out the outside edges with paper tape to check the size before you hang it.',
      image: NO_IMAGE, pictureFit: 'contain', titleSize: 'compact',
      primaryLabel: 'Commission a frame', primaryLink: pageLink('commission'), carryTitle: true,
      secondaryLabel: 'Compare frames', secondaryLink: pageLink('home')
    })
  ]),
  pattern({ id: 'framing-enquiry', name: 'Framing inquiry', description: 'On Commission, collect the work, measurements and finish for a quote. Connect your form service before publishing.', category: 'conversion', tags: ['framing', 'quote', 'commission', 'form'] }, (b) => [
    b.place('intro.page', { heading: 'Commission a frame.', turn: 'Start with the work.', lead: 'Give the measurements you know. If you’re unsure, ask for a measuring appointment.' }),
    b.place('contact.form', {
      eyebrow: '', heading: 'Request a quote', lead: 'Include the units and say where the frame will hang. We’ll discuss the finish and cost before cutting.',
      enquiryField: 'piece', formName: 'framing', direct: [], privacyNotice: [], successMessage: '',
      fields: [
        field('Your name', 'name', 'text', { required: true }),
        field('Email', 'email', 'email', { required: true }),
        field('Work to frame or example you liked', 'piece', 'text', { required: true }),
        field('Measurements and units', 'dimensions', 'text'),
        field('Location, finish or questions', 'details', 'textarea')
      ],
      submitLabel: 'Request a quote'
    })
  ]),
  pattern({ id: 'course-comparison', name: 'Course comparison', description: 'Courses as directory rows, each with its level and its evening under the name, then a band inviting the unsure to try a class first.', category: 'content', tags: ['courses', 'classes', 'levels', 'school', 'timetable', 'compare'] }, (b) => [
    b.place('features.grid', {
      eyebrow: '',
      heading: 'Choose by level',
      lead: '',
      visual: 'pictures',
      items: [
        row('c1', 'Beginners', 'Tuesdays, 7 pm', 'A1', 'From the first word: greetings, numbers and asking the way.'),
        row('c2', 'Carrying on', 'Wednesdays, 7 pm', 'A2', 'For those who know the present tense and want to talk about the past.'),
        row('c3', 'Conversation', 'Thursdays, 7 pm', 'B1', 'An evening of talk on a set subject, for those who can already hold a conversation.')
      ]
    }),
    b.place('cta.banner', { heading: 'Not sure of your level?', turn: 'Try a class first.', lead: 'Come to the first evening of any course, then choose.', fact: '', primaryLabel: 'Ask about a place', primaryLink: pageLink('contact'), secondaryLabel: '', secondaryLink: NONE }, muted)
  ]),
  pattern({ id: 'service-menu', name: 'Service menu with times', description: 'A workshop’s jobs grouped by kind, each with its price and how long it takes, and a note on what the price covers.', category: 'content', tags: ['services', 'repairs', 'price list', 'menu', 'workshop', 'turnaround'] }, (b) => [
    b.place('pricing.menu', {
      eyebrow: '',
      heading: 'Prices',
      lead: '',
      note: 'Prices are for labor. Parts are agreed with you first.',
      items: [
        { id: 'm1', category: 'Services', name: 'Check-up', price: '$25', description: 'Everything checked and adjusted.', tags: 'While you wait', actionLabel: '', actionLink: NONE },
        { id: 'm2', category: 'Services', name: 'Full service', price: '$110', description: 'Taken apart, cleaned and rebuilt.', tags: 'Two days', actionLabel: '', actionLink: NONE },
        { id: 'm3', category: 'Repairs', name: 'Small repair', price: '$15', description: 'One part fitted, plus the part.', tags: 'Same day', actionLabel: '', actionLink: NONE }
      ]
    }, muted)
  ]),
  pattern({ id: 'hire-by-room', name: 'Hire by room size', description: 'What you hire as directory rows, each with the room it suits under its name, then a band to check a date.', category: 'content', tags: ['hire', 'rental', 'equipment', 'capacity', 'events'] }, (b) => [
    b.place('features.grid', {
      eyebrow: '',
      heading: 'What we hire',
      lead: '',
      visual: 'pictures',
      items: [
        row('h1', 'Small sound', 'Up to 100 guests', '', 'Two speakers, a desk and two microphones, set up and run by us.'),
        row('h2', 'Large sound', 'Up to 200 guests', '', 'Four speakers and a sub for a seated room, with an engineer all evening.'),
        row('h3', 'Power', 'For a field', '6 kW', 'A quiet generator, with every cable run safely and taped down.')
      ]
    }),
    b.place('cta.banner', { heading: 'Got a date and a place?', turn: 'We’ll tell you what it needs.', lead: 'Tell us the room and the number of guests.', fact: '', primaryLabel: 'Check a date', primaryLink: pageLink('contact'), secondaryLabel: '', secondaryLink: NONE }, muted)
  ]),
  pattern({ id: 'fee-policy', name: 'Fee policy', description: 'What every fee covers and how fees combine, as directory rows with a short figure, so each course or service keeps its own price on its own page.', category: 'content', tags: ['fees', 'pricing', 'discount', 'policy', 'school', 'membership'] }, (b) => [
    b.place('features.grid', {
      eyebrow: '',
      heading: 'What a fee covers',
      lead: '',
      visual: 'pictures',
      items: [
        row('p1', 'Every fee covers', '', '', 'Every session of the term and all the materials.'),
        row('p2', 'Two in a term', '', '10% off', 'Take two in the same term and the second costs less.'),
        row('p3', 'Paying', '', '', 'Half when you sign up and half by the middle of the term.')
      ]
    }, muted)
  ])
];
