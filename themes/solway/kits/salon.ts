/**
 * The Kindred Salon kit (solway-salon): a small independent hair salon. Home follows the order a visitor decides in
 * (who it is for, what is done, who does it, what it costs, the work, where, how to ask). Every price is written once
 * in `salon-data.ts`: the entries of the Service menu collection, which has no pages and which Home and Services and
 * prices both list. Two places on Home hold their own words for it: the four lengths of hair that open the page name
 * their prices, and the three kinds of service under them the range of times each takes.
 *
 * The salon has no booking provider connected, so the action everywhere is a request ("Request an appointment"). The
 * Book page's form asks for one once the owner connects a form service; until then it gives the phone number and email
 * and what to say. Where an owner connects a booking provider, its address goes in the header's action and the hero's
 * primary link, and the label can change with it. The menu's rows have no booking links: the Service menu holds none.
 */
import type { KitCollection, SiteKit } from '@catalogue/content';
import { collectionLink, kitPage, pageLink, sampleImage, sampleRef, siteKit } from '@catalogue/content-dsl';
import type { ListConnection } from '@shared/types';
import { connect, teamSource } from './connect';
import { LENGTH_NOTE, SALON_NOTES } from './salon-notes';
import {
  CATEGORY_COLOUR,
  CATEGORY_CUTTING,
  CATEGORY_OCCASION,
  SALON_ADDRESS,
  SALON_EMAIL,
  SALON_HOURS,
  SALON_PHONE,
  PHONE_LINK as telLink,
  FORM_PHONE,
  durationRange,
  menuItems,
  priceFor,
  paragraphs
} from './salon-data';

/** An entry as a kit writes it: with the fixed ID (`entryId`) other content links to, which the entry type omits. */
type KitEntry = KitCollection['entries'][number];

const NO_LINK = { type: 'none', target: '' };

/** The appointments Home lists. The full menu is on Services and prices. */
const ON_HOME = ['Cut and finish', 'Restyle cut', 'Root colour', 'Full colour', 'Balayage or highlights', 'Blow-dry and style'] satisfies Parameters<typeof menuItems>[0];

/** Both menus read the Service menu collection, so a service renamed or repriced there changes on both. */
const menuSource = (homeOnly = false): ListConnection => ({
  query: { collectionId: 'menu', ...(homeOnly ? { where: [{ field: 'field.onHome', op: 'eq', value: true }] } : {}), sort: [{ field: 'entryOrder' }] },
  fields: { category: 'field.category', name: 'title', description: 'excerpt', duration: 'field.length', qualifier: 'field.qualifier', price: 'field.price' }
});
const DESCRIPTION = '{siteName} is an independent hair salon in Little Harbour: cuts, colour and styling, with time to talk it through first.';
const REQUEST = 'Request an appointment';
const mailLink = { type: 'email', target: SALON_EMAIL };
/** The menu section of the Services page, which the categories on Home link to. */
const menuLink = { ...pageLink('services'), anchor: 'menu' };

const hoursRows = SALON_HOURS.map((h) => ({ day: h.days, time: h.times }));

export const SALON_KIT: SiteKit = siteKit(
  {
    id: 'solway-salon',
    name: 'Kindred Salon',
    description: 'Four cuts and styles with prices, a salon menu, stylist profiles, photos, first-visit advice, a journal and an appointment request form for an independent hairdresser.',
    siteTypes: ['business'],
    tags: ['hair salon', 'hairdresser', 'hair colour', 'balayage', 'stylists', 'price list', 'gallery', 'beauty', 'journal', 'blog'],
    sampleSiteName: 'Kindred Salon',
    siteDescription: DESCRIPTION,
    variation: 'warm-studio',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: 'A small hair salon in Little Harbour: cuts, colour and styling, with a consultation at the start of every appointment.' }, (b) => [
        // The finished hair itself, hung from the top of the page by its length, from a crop to a braid, each at its price.
        b.place('hero.looks', {
          eyebrow: '',
          // What a hairdresser asks with a lock of your hair between two fingers: the four lengths are four answers.
          heading: 'How much off?',
          lead: 'Cuts, colour and styling on Quay Street, Little Harbour. We talk about your hair first, and agree the price before we begin.',
          looks: [
            { id: 'look-1', image: sampleImage('salon-work-3'), title: 'Crop', detail: priceFor('Short crop or taper'), link: menuLink },
            { id: 'look-2', image: sampleImage('salon-work-1'), title: 'Bob', detail: priceFor('Cut and finish'), link: menuLink },
            { id: 'look-3', image: sampleImage('salon-work-6'), title: 'Balayage', detail: priceFor('Balayage or highlights'), link: menuLink },
            { id: 'look-4', image: sampleImage('salon-work-5'), title: 'Braid', detail: priceFor('Occasion hair'), link: menuLink }
          ],
          primaryLabel: REQUEST,
          primaryLink: pageLink('book'),
          secondaryLabel: 'See services and prices',
          secondaryLink: pageLink('services')
        }),
        b.place(
          'features.locks',
          {
            heading: 'What would you like to change?',
            lead: 'Whichever you need, it starts with a short consultation, so the first thing we do is look at your hair together.',
            suitsLabel: 'Good for',
            kinds: [
              {
                id: 'cat-1',
                question: 'The shape?',
                title: CATEGORY_CUTTING,
                description: 'Cuts for every length and texture, from a tidy-up to a whole new shape, and short crops, tapers and children’s cuts.',
                suits: 'A fresh shape, a tidy-up or a change you have been thinking about.',
                duration: durationRange(CATEGORY_CUTTING),
                format: 'Consultation, wash, cut and blow-dry',
                linkLabel: 'See cutting prices',
                link: menuLink
              },
              {
                id: 'cat-2',
                question: 'The colour?',
                title: CATEGORY_COLOUR,
                description: 'Root colour, all-over colour, balayage and highlights, and a gloss to refresh the tone of colour you already have.',
                suits: 'Covering regrowth, going lighter or warmer, or softening a grow-out.',
                duration: durationRange(CATEGORY_COLOUR),
                format: 'Consultation, colour and blow-dry',
                linkLabel: 'See colour prices',
                link: menuLink
              },
              {
                id: 'cat-3',
                question: 'The finish?',
                title: CATEGORY_OCCASION,
                description: 'A good blow-dry for no reason at all, or plaits and pinned-up styles for a wedding, a party or a photograph.',
                suits: 'An event, a photograph or a day you just want to feel put together.',
                duration: durationRange(CATEGORY_OCCASION),
                format: 'Wash, dry and style',
                linkLabel: 'See styling prices',
                link: menuLink
              }
            ]
          },
          { variant: { tone: 'muted' } }
        ),
        connect(
          b,
          b.place('team.grid', {
            eyebrow: 'Your stylists',
            heading: 'The people you will see',
            lead: 'We share the salon. You can ask for one of us by name, or tell us what you want and we will suggest who suits it best.',
            focusLabel: 'Ask for them for',
            daysLabel: 'In the salon',
            people: [
              {
                id: 'person-1',
                portrait: sampleImage('salon-3', 'Marisol Reyes, owner and senior stylist, in the salon'),
                name: 'Marisol Reyes',
                role: 'Owner and senior stylist',
                bio: 'Marisol opened the salon and still cuts most weeks. She starts with a long conversation about what you actually do with your hair in the morning.',
                focus: 'Curls and natural texture, layered cuts, restyles',
                days: 'Tuesday, Thursday and Saturday',
                credentials: '',
                linkLabel: 'Meet the stylist',
                link: { type: 'entry', target: 'en_stylistmarisolreyes' }
              },
              {
                id: 'person-2',
                portrait: sampleImage('salon-2', 'Tom Ashby, colourist, in the salon'),
                name: 'Tom Ashby',
                role: 'Colourist',
                bio: 'Tom mixes shades with you in daylight and explains what each step is for, so you know how the colour will grow out.',
                focus: 'Balayage and highlights, root colour, glosses',
                days: 'Wednesday, Thursday and Friday',
                credentials: '',
                linkLabel: 'Meet the stylist',
                link: { type: 'entry', target: 'en_stylisttomashby' }
              },
              {
                id: 'person-3',
                portrait: sampleImage('salon-1', 'Nia Okafor, stylist, in the salon'),
                name: 'Nia Okafor',
                role: 'Stylist',
                bio: 'Nia is calm in a rush and good at the small details, and happy to talk a look through before the day.',
                focus: 'Short cuts and bobs, blow-dries, occasion hair',
                days: 'Tuesday, Friday and Saturday',
                credentials: '',
                linkLabel: 'Meet the stylist',
                link: { type: 'entry', target: 'en_stylistniaokafor' }
              }
            ]
          }, { variant: { layout: 'open' } }),
          'people',
          teamSource('stylists')
        ),
        connect(b, b.place(
          'pricing.menu',
          {
            eyebrow: 'Prices',
            heading: 'What the most-booked appointments cost',
            lead: 'Fees are shown with how long each takes. “From” means the price depends on your hair, and your stylist confirms it before they start.',
            items: menuItems(ON_HOME),
            note: 'See the full menu for children’s cuts, short crops, glosses and occasion hair.',
            linkLabel: 'See the full menu',
            link: pageLink('services')
          },
          { variant: { tone: 'muted', layout: 'tight' } }
        ), 'items', menuSource(true)),
        b.place('media.gallery', {
          eyebrow: 'Our work',
          heading: 'Cuts and colour',
          framing: 'portrait',
          lead: 'Bring a picture to your appointment, even if you only like the fringe.',
          images: [
            { image: sampleImage('salon-work-2'), caption: 'Long layers with soft caramel tones', action: 'image' },
            { image: sampleImage('salon-work-4'), caption: 'Natural curls, cut to keep their shape', action: 'image' },
            { image: sampleImage('salon-work-8'), caption: 'A tidy short cut with a soft taper', action: 'image' },
            { image: sampleImage('salon-work-7'), caption: 'A polished silver-grey cut below the chin', action: 'image' }
          ]
        }),
        b.place(
          'contact.details',
          {
            eyebrow: 'Find us',
            heading: 'Fenwick Yard, Quay Street',
            lead: `Two minutes from the harbour, with a step-free entrance from the yard. Call, email or ask for an appointment. We reply within one working day.`,
            items: [
              { id: 'item-1', icon: 'map-pin', label: 'Address', value: SALON_ADDRESS, link: NO_LINK },
              { id: 'item-2', icon: 'phone', label: 'Phone', value: SALON_PHONE, link: telLink },
              { id: 'item-3', icon: 'mail', label: 'Email', value: SALON_EMAIL, link: mailLink }
            ],
            hoursLabel: 'Opening hours',
            hours: hoursRows,
            actionLabel: 'Getting here',
            actionLink: pageLink('location')
          },
          { variant: { tone: 'muted' } }
        ),
        b.place(
          'cta.banner',
          {
            eyebrow: 'Appointments',
            heading: 'Ask for a time that suits you',
            lead: 'Tell us what you would like done and which days work. We reply to confirm a time, and nothing is booked until we do.',
            primaryLabel: REQUEST,
            primaryLink: pageLink('book'),
            secondaryLabel: 'Your first visit',
            secondaryLink: pageLink('first-visit'),
            facts: [
              { id: 'fact-1', icon: 'clock', label: 'We reply within one working day' },
              { id: 'fact-2', icon: 'map-pin', label: 'Little Harbour' }
            ],
            altNote: 'Or call the salon',
            altLabel: `Call ${SALON_PHONE}`,
            altLink: telLink
          }
        )
      ]),
      kitPage({ key: 'services', title: 'Services and prices', route: '/services/', description: 'Every service at {siteName}, with how long it takes and what it costs.' }, (b) => [
        b.place('intro.page', {
          eyebrow: '',
          heading: 'Services and prices',
          lead: 'Cuts, colour and occasion hair: what each appointment involves, how long it usually takes and our standard fee.',
          facts: [
            { id: 'fact-1', icon: 'pound-sterling', label: '“From” prices settled at the consultation' },
            { id: 'fact-2', icon: 'calendar', label: '24 hours’ notice to change or cancel' }
          ],
          // The menu starts just under this card, so its next step is the request, not a jump down the page.
          actionLabel: REQUEST,
          actionLink: pageLink('book'),
          image: sampleImage('salon-detail')
        }, { variant: { layout: 'plate' } }),
        connect(b, b.place(
          'pricing.menu',
          {
            heading: 'The service menu',
            lead: 'Each time includes a consultation and a wash. “From” means the price goes up with hair length, thickness or the amount of colour.',
            items: menuItems(),
            note: 'Ask for a quote before we start. We accept cash and cards.'
          },
          { anchor: 'menu' }
        ), 'items', menuSource()),
        b.place(
          'content.media',
          {
            eyebrow: 'Colour',
            heading: 'How a colour appointment goes',
            body: paragraphs(
              'Colour takes longer than a cut, so we plan it differently. Tom or Marisol will sit down with you first and look at your hair in daylight, ask what you have used before, and agree a shade and a price.',
              'If you are changing colour a lot, we may suggest doing it in two visits rather than one. We would rather tell you that at the start than rush it.'
            ),
            points: [
              { id: 'p-1', text: 'A colour consultation is part of the appointment, never extra' },
              { id: 'p-2', text: 'Tell us about any colour or treatment you have had in the last year' },
              { id: 'p-3', text: 'Where a patch test is needed, we will say so when we reply to your request' }
            ],
            image: sampleImage('salon-colour'),
            actionLabel: '',
            actionLink: NO_LINK,
            linkLabel: '',
            link: NO_LINK
          },
          { variant: { layout: 'media-end', tone: 'muted' } }
        ),
        b.place('faq.list', {
          eyebrow: 'Before you book',
          heading: 'Planning a salon visit',
          actionLabel: 'Email the salon',
          actionLink: mailLink,
          startingState: 'first',
          items: [
            {
              id: 'faq-1',
              question: 'How do I know what my appointment will cost?',
              linkLabel: 'Return to the price list',
              link: menuLink,
              answer: paragraphs('The menu shows our standard fees. Where it says “from”, your stylist agrees the exact price with you at the consultation, before they start. If it would be more than you planned, you can change what you have asked for.')
            },
            {
              id: 'faq-2',
              question: 'What if I need to change or cancel?',
              linkLabel: 'Call the salon',
              link: telLink,
              answer: paragraphs('Let us know at least 24 hours before your appointment, by phone or email, and we will move it or cancel it. A late change may be charged, which we explain when we confirm your time.')
            },
            {
              id: 'faq-3',
              question: 'Do you cut children’s hair?',
              answer: paragraphs('Yes, for under-12s, in a 30-minute appointment. A grown-up stays with them, and they are welcome to bring a book or a picture of what they would like.')
            },
            {
              id: 'faq-4',
              question: 'Can I bring a picture of what I want?',
              linkLabel: 'Look through the gallery',
              link: pageLink('gallery'),
              answer: paragraphs('Please do. A photograph helps us talk about length, shape and colour. We will tell you honestly what will suit your hair and what it would take.')
            },
            {
              id: 'faq-5',
              question: 'How do I pay?',
              answer: paragraphs('At the end of your appointment, by card or cash. We do not take deposits for ordinary appointments. If a long colour appointment needs one, we say so when we confirm your time.')
            }
          ]
        }),
        b.place(
          'cta.banner',
          {
            eyebrow: 'Appointments',
            heading: 'Not sure what to ask for?',
            lead: 'Tell us what you have in mind and we will suggest an appointment and a stylist. You do not need to know the name of a service.',
            primaryLabel: REQUEST,
            primaryLink: pageLink('book'),
            secondaryLabel: 'Your first visit',
            secondaryLink: pageLink('first-visit'),
            facts: [
              { id: 'fact-1', icon: 'clock', label: 'We reply within one working day' },
              { id: 'fact-2', icon: 'map-pin', label: 'Fenwick Yard, Quay Street' }
            ],
            altNote: 'Or call the salon',
            altLabel: `Call ${SALON_PHONE}`,
            altLink: telLink
          }
        )
      ]),
      kitPage({
        key: 'first-visit',
        title: 'First visit',
        route: '/first-visit/',
        description: 'A first appointment at {siteName}, from bringing a photo to choosing a cut that works on an ordinary morning.'
      }, (b) => [
        b.place('intro.page', {
          eyebrow: 'Your first visit',
          heading: 'What do you do with your hair in the morning?',
          lead: 'That’s where we start, even if the answer is “as little as possible”. We’ll sit down at the mirror with you before we turn on the taps.',
          actionLabel: 'Meet the stylists',
          actionLink: collectionLink('stylists'),
          image: sampleImage('salon-hero'),
          plateSide: 'end'
        }, { variant: { layout: 'plate' } }),
        b.place('content.checklist', {
          eyebrow: 'Before you come',
          heading: 'Three things to think about',
          lead: 'Bring a picture if you have one. If you don’t, these questions will give us somewhere to begin.',
          items: [
            { title: 'What would you keep?', note: 'A fringe, a curl, enough length to tie it up. Show us the part that works.' },
            { title: 'What gets in the way?', note: 'Perhaps it takes too long to dry, or the ends catch on your collar.' },
            { title: 'How often would you like to come in?', note: 'We can talk about what a cut or colour might look like in a few weeks.' }
          ],
          note: 'Prefer a quiet appointment? Tell us when you ask for a time. After the consultation we can leave the talking there.'
        }, { variant: { layout: 'beside' } }),
        b.place('blog.posts', {
          eyebrow: 'Chair notes',
          heading: 'From the people who do your hair',
          collection: '@collection:journal',
          count: 3,
          imageShape: '4/3',
          showDate: false,
          showCategories: false,
          archiveLabel: 'All chair notes',
          archiveLink: collectionLink('journal')
        }, { variant: { tone: 'muted', layout: 'grid' } }),
        b.place('cta.banner', {
          eyebrow: 'Your appointment',
          heading: 'A cut, a colour or a little of both?',
          lead: 'We’ll help you work out how much time to set aside and what it will cost. You choose before we begin.',
          primaryLabel: REQUEST,
          primaryLink: pageLink('book'),
          secondaryLabel: 'Check services and prices',
          secondaryLink: menuLink,
          facts: [],
          altNote: 'Or speak to a stylist',
          altLabel: `Call ${SALON_PHONE}`,
          altLink: telLink
        })
      ]),
      kitPage({ key: 'gallery', title: 'Gallery', route: '/gallery/', description: 'Cuts, colour and styling at {siteName}, and the salon itself.' }, (b) => [
        b.place('media.gallery', {
          eyebrow: 'Gallery',
          heading: 'Cuts, colour and styling',
          framing: 'portrait',
          headingLevel: 'h1',
          lead: 'Every length and texture is welcome here. Bring a picture you like, or ask for something close to our own work.',
          images: [
            { image: sampleImage('salon-work-1'), caption: 'A shoulder-length bob with soft layers', action: 'image' },
            { image: sampleImage('salon-work-2'), caption: 'Long layers with soft caramel tones, seen from behind', action: 'image' },
            { image: sampleImage('salon-work-3'), caption: 'A short textured crop with a clean neckline', action: 'image' },
            { image: sampleImage('salon-work-4'), caption: 'Natural curls and coils, cut to keep their volume', action: 'image' },
            { image: sampleImage('salon-work-5'), caption: 'A long French braid in auburn hair', action: 'image' },
            { image: sampleImage('salon-work-6'), caption: 'Mid-length waves with a soft balayage from brown roots to honey ends', action: 'image' },
            { image: sampleImage('salon-work-7'), caption: 'A polished silver-grey cut just below the chin', action: 'image' },
            { image: sampleImage('salon-work-8'), caption: 'A tidy short cut with a soft taper at the sides', action: 'image' }
          ]
        }),
        b.place(
          'content.media',
          {
            eyebrow: 'The salon',
            heading: 'Two chairs, a basin and plenty of daylight',
            body: paragraphs(
              '{siteName} is a small room on Quay Street with big windows. There are two cutting chairs and a backwash basin, so it is quiet and you are never one of a crowd.',
              'The colours and plants are Marisol’s doing.'
            ),
            points: [
              { id: 'p-1', text: 'Two cutting chairs and a backwash basin, so it stays quiet' },
              { id: 'p-2', text: 'Step-free entrance from the yard' },
              { id: 'p-3', text: 'Refill bottles of what we use, and we will tell you what is in them' }
            ],
            image: sampleImage('salon-interior'),
            actionLabel: 'Find the salon',
            actionLink: pageLink('location'),
            linkLabel: 'Your first visit',
            link: pageLink('first-visit')
          },
          { variant: { tone: 'muted' } }
        ),
        b.place('blog.featured', {
          eyebrow: 'Chair notes',
          heading: '',
          collection: '@collection:journal',
          entry: LENGTH_NOTE,
          readMoreLabel: 'Read the note'
        }, { variant: { layout: 'image-left' } }),
        b.place('cta.banner', {
          eyebrow: 'Appointments',
          heading: 'Have a look in mind?',
          lead: 'Show us a picture or tell us in words. We will say what it would take and what it would cost, and then you choose.',
          primaryLabel: REQUEST,
          primaryLink: pageLink('book'),
          secondaryLabel: '',
          facts: [{ id: 'fact-1', icon: 'clock', label: 'We reply within one working day' }],
          altNote: 'Or call the salon',
          altLabel: `Call ${SALON_PHONE}`,
          altLink: telLink
        })
      ]),
      kitPage({ key: 'location', title: 'Location and hours', route: '/location/', description: 'Where {siteName} is, how to get there and when it is open.' }, (b) => [
        b.place('intro.page', {
          eyebrow: 'Location and hours',
          heading: 'Find us on Quay Street',
          lead: 'A small salon in Fenwick Yard, two minutes from the harbour. Here is when we are open and how to get in.',
          actionLabel: REQUEST,
          actionLink: pageLink('book'),
          image: sampleImage('salon-front')
        }, { variant: { layout: 'plate' } }),
        b.place('contact.details', {
          heading: 'Contact and opening hours',
          lead: 'Call or email if you have a question. We usually reply within one working day.',
          items: [
            { id: 'item-1', icon: 'map-pin', label: 'Address', value: SALON_ADDRESS, link: NO_LINK },
            { id: 'item-2', icon: 'phone', label: 'Phone', value: SALON_PHONE, link: telLink },
            { id: 'item-3', icon: 'mail', label: 'Email', value: SALON_EMAIL, link: mailLink }
          ],
          hoursLabel: 'Opening hours',
          hours: hoursRows
        }, { variant: { layout: 'columns' } }),
        b.place(
          'content.text',
          {
            eyebrow: 'Getting here',
            heading: 'Arriving and parking',
            body: paragraphs(
              'Look for the red shopfront on Quay Street, at the corner of Fenwick Yard. The front door has one low step. The yard door beside it is step-free, and wide enough for a pushchair or a wheelchair.',
              'The nearest bus stop is Harbour Road, a two-minute walk. There is pay-and-display parking on Quay Street and in the Mill Lane car park, five minutes away.',
              'If you are running late, please call so we can plan around you. We would rather start a little late than rush your appointment.'
            )
          },
          { variant: { tone: 'muted' } }
        ),
        b.place(
          'cta.banner',
          {
            eyebrow: 'Appointments',
            heading: 'Ask for an appointment',
            lead: 'Tell us what you would like and when suits you. We reply to confirm a time.',
            primaryLabel: REQUEST,
            primaryLink: pageLink('book'),
            secondaryLabel: '',
            facts: [{ id: 'fact-1', icon: 'clock', label: 'We reply within one working day' }],
            altNote: 'Or call the salon',
            altLabel: `Call ${SALON_PHONE}`,
            altLink: telLink
          }
        )
      ]),
      kitPage({ key: 'book', title: 'Book', route: '/book/', description: 'Ask {siteName} for an appointment.' }, (b) => [
        connect(
          b,
          b.place('contact.form', {
            privacyNotice: 'We use your answers to match you with a stylist and get in touch about a time.',
            offlinePhone: FORM_PHONE,
            offlineEmail: SALON_EMAIL,
            offlineMessage: 'Please call or email us about your hair while the form is unavailable.',
            eyebrow: '',
            heading: 'Tell us about your hair',
            headingLevel: 'h1',
            lead: 'These are the things we ask first, so we can find you the right person and enough time. Nothing is booked until we reply.',
            showSuggestions: true,
            suggestFor: 'stylist',
            suggestions: [{ title: 'Marisol Reyes' }, { title: 'Tom Ashby' }, { title: 'Nia Okafor' }],
            fields: [
              { id: 'f-7', label: 'What is your hair like now?', name: 'message', type: 'textarea', required: false, placeholder: '', hint: 'A few words about length, texture and any colour in the last year.' },
              {
                id: 'f-4',
                label: 'What would you like done?',
                name: 'service',
                type: 'choice',
                required: false,
                options: [
                  { id: 'c-1', label: 'A cut', value: 'cut' },
                  { id: 'c-2', label: 'Colour', value: 'colour' },
                  { id: 'c-3', label: 'A blow-dry or occasion hair', value: 'styling' },
                  { id: 'c-4', label: 'A children’s cut', value: 'childrens-cut' },
                  { id: 'c-5', label: 'Not sure yet', value: 'not-sure' }
                ]
              },
              {
                id: 'f-5',
                label: 'Who would you like to see?',
                name: 'stylist',
                type: 'text',
                required: false,
                hint: 'A name if you have one in mind. Leave this open and we’ll suggest someone.'
              },
              { id: 'f-6', label: 'When could you come in?', name: 'when', type: 'text', required: false, placeholder: '', hint: 'Saturday mornings, say, or any Thursday evening.' },
              { id: 'f-1', label: 'Your name', name: 'name', type: 'text', required: true, placeholder: '', hint: '' },
              { id: 'f-2', label: 'Email', name: 'email', type: 'email', required: true, placeholder: '', hint: '' },
              { id: 'f-3', label: 'Phone', name: 'phone', type: 'tel', required: false, placeholder: '', hint: 'Optional. Add it if you would rather we called.' }
            ],
            submitLabel: 'Send request',
            successMessage: 'Thank you. We have your request and will reply to agree a time with you.',
            errorMessage: `Your request did not send. Please call ${SALON_PHONE} or email ${SALON_EMAIL} instead.`,
            note: 'Please leave out payment details. You can bring a picture to show your stylist on the day.'
          }, { variant: { tone: 'opening', layout: 'questions' }, anchor: 'request' }),
          'suggestions',
          { query: { collectionId: 'stylists', sort: [{ field: 'entryOrder' }] }, fields: { title: 'title' } }
        ),
        b.place(
          'contact.details',
          {
            heading: 'Or call in',
            actionLabel: 'Directions and access',
            actionLink: pageLink('location'),
            lead: 'We are on Quay Street, and glad to look at your hair and talk it over.',
            items: [
              { id: 'item-3', icon: 'map-pin', label: 'Address', value: SALON_ADDRESS, link: NO_LINK }
            ],
            hoursLabel: 'Opening hours',
            hours: hoursRows
          },
          { variant: { layout: 'columns' } }
        ),
        b.place(
          'content.visit',
          {
            heading: 'From your message to the mirror',
            mirrorStage: 3,
            lead: '',
            steps: [
              { id: 's-1', when: 'Before you come', title: 'You tell us what you would like', description: 'And which days suit you. A rough idea is enough.', note: 'A picture of the look you like helps.' },
              { id: 's-2', when: 'Before you come', title: 'We write back with a time and a stylist', description: 'Within one working day, and we say if you need anything first, such as a patch test for colour.', note: 'Nothing is booked until you have our reply.' },
              { id: 's-3', when: 'At the mirror', title: 'We talk before anything is cut', description: 'Your stylist asks about your hair and what you want, and agrees the price with you before they begin.', note: 'Arrive five minutes early if you can.' },
              { id: 's-4', when: 'When you are happy with it', title: 'You pay and leave', description: 'By card or cash, at the end. Ask how to look after it at home and we will happily tell you.', note: '' }
            ],
            actionLabel: 'Back to your request',
            actionLink: { ...pageLink('book'), anchor: 'request' },
            actionStyle: 'secondary'
          },
          { variant: { layout: 'mirror', tone: 'muted' } }
        )
      ])
    ],
    collections: [
      {
        key: 'menu',
        settings: {
          name: 'Service menu',
          singularName: 'Service',
          kind: 'structured',
          pages: { detail: false, archive: false },
          hasBody: false,
          description: 'Each service, how long it takes and what it costs. Home and Services and prices both list these.',
          fields: {
            length: { type: 'string', label: 'How long it takes', default: '' },
            qualifier: { type: 'string', label: 'Word before the price', default: '', description: 'Such as “from”, where the price depends on the hair.' },
            price: { type: 'string', label: 'Price', default: '' },
            category: { type: 'string', label: 'Group', default: '', description: 'The heading it is listed under.' },
            onHome: { type: 'boolean', label: 'Show on Home', default: false }
          }
        },
        inMenu: false,
        entries: menuItems().map((service, i) => ({
          entryId: `en_salonservice${i + 1}`,
          title: service.name,
          draft: false,
          publishedAt: `2026-10-${String(28 - i).padStart(2, '0')}`,
          excerpt: service.description,
          values: { length: service.duration, qualifier: service.qualifier, price: service.price, category: service.category, onHome: ON_HOME.some((name) => name === service.name) }
        }) as unknown as KitEntry)
      },
      {
        key: 'stylists',
        settings: {
          name: 'Stylists',
          singularName: 'Stylist',
          kind: 'structured',
          route: '/team/',
          pages: { detail: true, archive: true },
          hasBody: true,
          taxonomies: {},
          fields: {
            linkText: { type: 'string', label: 'Profile link on Home', default: 'Meet the stylist' },
            role: { type: 'string', label: 'Role', default: '' },
            credentials: { type: 'string', label: 'Qualifications', default: '' },
            specialisms: { type: 'string', label: 'Areas of focus', default: '' },
            days: { type: 'string', label: 'Days in', default: '' },
            languages: { type: 'string', label: 'Languages', default: '' },
            location: { type: 'string', label: 'Where they work', default: '' },
            bookingLink: { type: 'link', label: 'Booking link', default: { type: 'none', target: '' } },
            bookingLabel: { type: 'string', label: 'Booking link words', default: '' }
          }
        },
        entryLayout: 'person-entry',
        archiveLayout: 'person-portraits',
        inMenu: true,
        entries: [
          {
            entryId: 'en_stylistmarisolreyes',
            title: 'Marisol Reyes',
            slug: 'marisol-reyes',
            draft: false,
            publishedAt: '2026-11-20',
            excerpt: 'Marisol opened the salon and still cuts most weeks. She starts with a long conversation about what you actually do with your hair in the morning.',
            featuredImage: sampleRef('salon-3'),
            values: {
              linkText: 'Meet the stylist',
              days: 'Tuesday, Thursday and Saturday',
              role: 'Owner and senior stylist',
              specialisms: 'Curls and natural texture, layered cuts, restyles',
              location: '{siteName}, Fenwick Yard',
              bookingLink: pageLink('book'),
              bookingLabel: 'Request an appointment with Marisol'
            },
            body: [
              'Marisol opened the salon after years of working in bigger salons where appointments felt rushed. She cuts most weeks and looks after the shop floor the rest of the time.',
              '## What to see Marisol for',
              'Cut and finish, restyle cuts and children’s cuts. She is especially happy working with curls and natural texture, and with anyone who wants to talk through a change before committing to it.',
              '## Working days',
              'Tuesday, Thursday and Saturday.'
            ].join('\n\n')
          },
          {
            entryId: 'en_stylisttomashby',
            title: 'Tom Ashby',
            slug: 'tom-ashby',
            draft: false,
            publishedAt: '2026-11-19',
            excerpt: 'Tom mixes shades with you in daylight and explains what each step is for, so you know how the colour will grow out.',
            featuredImage: sampleRef('salon-2'),
            values: {
              linkText: 'Meet the stylist',
              days: 'Wednesday, Thursday and Friday',
              role: 'Colourist',
              specialisms: 'Balayage and highlights, root colour, glosses',
              location: '{siteName}, Fenwick Yard',
              bookingLink: pageLink('book'),
              bookingLabel: 'Request an appointment with Tom'
            },
            body: [
              'Tom looks after most of the colour at the salon. He likes a consultation in daylight, a clear plan and shades that grow out well.',
              '## What to see Tom for',
              'Root colour, full colour, balayage and highlights, and glosses. Tell him about any colour you have had in the last year, and bring a picture if you have one.',
              '## Working days',
              'Wednesday, Thursday and Friday.'
            ].join('\n\n')
          },
          {
            entryId: 'en_stylistniaokafor',
            title: 'Nia Okafor',
            slug: 'nia-okafor',
            draft: false,
            publishedAt: '2026-11-18',
            excerpt: 'Nia is calm in a rush and good at the small details, and happy to talk a look through before the day.',
            featuredImage: sampleRef('salon-1'),
            values: {
              linkText: 'Meet the stylist',
              days: 'Tuesday, Friday and Saturday',
              role: 'Stylist',
              specialisms: 'Short cuts and bobs, blow-dries, occasion hair',
              location: '{siteName}, Fenwick Yard',
              bookingLink: pageLink('book'),
              bookingLabel: 'Request an appointment with Nia'
            },
            body: [
              'Nia is the person to ask for a short crop, a bob or a tidy neckline. She also does most of our occasion styling, and is happy to talk through a look in advance.',
              '## What to see Nia for',
              'Short crop or taper, cut and finish, blow-dry and style, occasion hair and children’s cuts.',
              '## Working days',
              'Tuesday, Friday and Saturday.'
            ].join('\n\n')
          }
        ] as unknown as KitEntry[]
      },
      SALON_NOTES
    ]
  },
  {
    header: (b) => [
      b.place('shell.header', {
        arrangement: 'end',
        siteName: '{siteName}',
        links: [
          { label: 'Prices', link: pageLink('services'), sub: false },
          { label: 'First visit', link: pageLink('first-visit'), sub: false },
          { label: 'Stylists', link: collectionLink('stylists'), sub: false },
          { label: 'Gallery', link: pageLink('gallery'), sub: false },
          { label: 'Find us', link: pageLink('location'), sub: false }
        ],
        ctaLabel: REQUEST,
        ctaShortLabel: 'Request',
        ctaLink: pageLink('book'),
        phoneLabel: SALON_PHONE,
        phoneLink: telLink
      })
    ],
    footer: (b) => [
      b.place('shell.footer', {
        siteName: '{siteName}',
        tagline: 'An independent hair salon in Little Harbour: cuts, colour and styling.',
        // The header's links and the request. Without them the footer would list every page, Home
        // included, in the order they were made.
        links: [
          { label: 'Services and prices', link: pageLink('services'), column: '1' },
          { label: 'First visit', link: pageLink('first-visit'), column: '1' },
          { label: 'Stylists', link: collectionLink('stylists'), column: '1' },
          { label: 'Gallery', link: pageLink('gallery'), column: '1' },
          { label: 'Chair notes', link: collectionLink('journal'), column: '1' },
          { label: 'Location and hours', link: pageLink('location'), column: '1' },
          { label: REQUEST, link: pageLink('book'), column: '1' }
        ],
        contact: [
          { id: 'c-1', label: '4 Fenwick Yard\nQuay Street\nLittle Harbour', link: NO_LINK },
          { id: 'c-2', label: SALON_PHONE, link: telLink },
          { id: 'c-3', label: SALON_EMAIL, link: mailLink }
        ],
        hours: SALON_HOURS.map((h, i) => ({ id: `row-${i + 1}`, days: h.days, times: h.times })),
        copyright: '© {year} {siteName}.'
      })
    ]
  }
);
