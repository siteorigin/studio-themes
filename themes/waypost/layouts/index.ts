/**
 * Waypost's page layouts: whole pages of its sections, offered when a page is added. Each placement gives only what
 * differs from the component's own defaults, `{pageTitle}` is the new page's title, and `pageLink('<key>')` reaches the
 * project's page at `/<key>/` (`home`: Home), or no link when there is none.
 *
 * The first six keep their IDs: Studio's Add page, its assistant and the posts importer ask for them by name.
 */
import type { PageLayout } from '@catalogue/content';
import { pageLayout, pageLink } from '@catalogue/content-dsl';
import type { ContentBuilder } from '@catalogue/content-dsl';
import { sampleImage } from '@catalogue/content-dsl';
import { FLOORPLANS, GARDEN, HOUSE, PEOPLE, REACH, ROOMS, TOURS, TOUR_DAY, VALLEY } from '../samples';

/** A page's own title over its introduction, with nothing else said yet. */
const intro = (b: ContentBuilder, props: Record<string, unknown> = {}) => b.place('intro.page', { eyebrow: '', heading: '{pageTitle}', lead: '', ...props });

const muted = { variant: { tone: 'muted' } };

export const WAYPOST_LAYOUTS: PageLayout[] = [
  pageLayout({ id: 'intro', name: 'Page introduction', description: 'The page title on its own, ready for the sections you add.', category: 'other', tags: ['blank', 'simple', 'title'] }, (b) => [intro(b)]),
  pageLayout({ id: 'services', name: 'Services', description: 'An introduction, the services as ruled lists, and a passage of text on a soft background.', category: 'services', tags: ['services', 'what we offer', 'offer'] }, (b) => [
    intro(b),
    b.place('features.grid'),
    b.place('content.text', {}, muted)
  ]),
  pageLayout({ id: 'about', name: 'About', description: 'An introduction, the story beside a picture, and the people.', category: 'about', tags: ['about', 'story', 'team', 'who we are'] }, (b) => [
    intro(b),
    b.place('content.media', { eyebrow: 'Our story', image: GARDEN, actionLabel: '', linkLabel: '' }, { variant: { layout: 'media-end' } }),
    b.place('team.grid', { people: PEOPLE }, muted)
  ]),
  pageLayout({ id: 'contact', name: 'Contact', description: 'An introduction, the ways to get in touch, and a request form that says what happens next.', category: 'contact', tags: ['contact', 'get in touch', 'form', 'enquiry'] }, (b) => [
    intro(b),
    b.place('contact.details', { eyebrow: '' }),
    b.place('contact.form', { eyebrow: '', endpoint: '', accessKey: '' }, muted)
  ]),
  pageLayout({ id: 'pricing', name: 'Rates', description: 'An introduction, the rates side by side, and the questions people ask before a stay.', category: 'pricing', tags: ['pricing', 'rates', 'prices', 'packages'] }, (b) => [
    intro(b),
    b.place('pricing.plans', { eyebrow: '' }, { variant: { layout: 'columns' } }),
    b.place('faq.list', { eyebrow: '', heading: 'Before your stay' }, muted)
  ]),
  pageLayout({ id: 'faq', name: 'Questions', description: 'An introduction and a list of questions with their answers.', category: 'faq', tags: ['faq', 'questions', 'answers', 'help'] }, (b) => [intro(b), b.place('faq.list', { eyebrow: '' })]),

  // Home pages.
  pageLayout({ id: 'home-place', name: 'Home: place', description: 'A panorama of the place with its facts, the rooms or homes, the story beside a picture, and a way to ask.', category: 'home', tags: ['home', 'hotel', 'rental', 'place', 'panorama'] }, (b) => [
    b.place('hero.panorama', { image: HOUSE, primaryLabel: 'Make an enquiry', primaryLink: pageLink('contact') }),
    b.place('facts.band', {}, { variant: { layout: 'overlap', tone: 'panel' } }),
    b.place('listing.cards', { items: ROOMS }),
    b.place('content.media', { eyebrow: 'The house', heading: 'Breakfast late, and a garden to walk in', image: GARDEN, actionLabel: '', linkLabel: '' }, { variant: { layout: 'media-end', tone: 'muted' } }),
    b.place('booking.panel', { ...REACH, primaryLabel: 'Make an enquiry', primaryLink: pageLink('contact') })
  ]),
  pageLayout({ id: 'home-tours', name: 'Home: tours', description: 'A panorama, the tours with their length, effort and group size, how a day runs, and an enquiry.', category: 'home', tags: ['home', 'tours', 'experiences', 'itinerary'] }, (b) => [
    b.place(
      'hero.panorama',
      {
        eyebrow: 'Guided days out', heading: 'Guided days on the coast', lead: 'Walks, paddles and hill days in small groups, with a local guide from start to finish.', image: sampleImage('ot-hero'),
        primaryLabel: 'Make an enquiry', primaryLink: pageLink('contact'), routesLabel: 'The days out',
        routes: TOURS.map((t) => ({ id: t.id, label: t.title, text: `${t.kicker} · ${t.fact1} · ${t.fact2}`, image: { assetId: null, alt: '' }, linkLabel: '', link: { type: 'none', target: '' } }))
      },
      { variant: { layout: 'index' } }
    ),
    b.place('listing.cards', { eyebrow: 'Tours', heading: 'Choose your day', lead: 'Each tour says how long it takes, how hard it is and how many go. Prices shown are illustrative.', items: TOURS }),
    b.place('trip.itinerary', { eyebrow: 'A day with us', heading: 'How the Headland Walk runs', lead: 'Times are a guide: weather and tides decide the rest.', items: TOUR_DAY, note: '' }, muted),
    b.place('booking.panel', { eyebrow: '', heading: 'Ask about a day out', lead: 'Tell us who is coming and when. We reply with the dates we run it.', details: [{ id: 'g1', label: 'Meeting point', value: 'Harbour car park' }, { id: 'g2', label: 'Groups', value: '10 or fewer' }], note: 'An enquiry is not a booking.', phone: '+44 1632 960371', email: 'hello@opentrail.example', primaryLabel: 'Make an enquiry', primaryLink: pageLink('contact') })
  ]),

  // Other kinds of page.
  pageLayout({ id: 'listing', name: 'Listing', description: 'An introduction and an index of rooms, tours, properties or homes, each card with its decision facts.', category: 'services', tags: ['listing', 'rooms', 'tours', 'properties', 'index'] }, (b) => [intro(b), b.place('listing.cards', { eyebrow: '', heading: '', lead: '', items: ROOMS }, { variant: { layout: 'rows' } })]),
  pageLayout({ id: 'location', name: 'Location', description: 'An introduction, how to arrive written out, and the places nearby with their distances.', category: 'contact', tags: ['location', 'directions', 'arrival', 'area guide', 'map'] }, (b) => [
    intro(b),
    b.place('place.arrival', { image: VALLEY, caption: 'The footpath from the village' }),
    b.place('area.guide', {}, muted)
  ]),
  pageLayout({ id: 'floorplans', name: 'Plans', description: 'An introduction and floorplans at their natural ratio, with a note on what they are.', category: 'other', tags: ['floorplan', 'plans', 'masterplan', 'layout'] }, (b) => [intro(b), b.place('floorplan.sheet', { eyebrow: '', heading: '', lead: '', items: FLOORPLANS })])
];
