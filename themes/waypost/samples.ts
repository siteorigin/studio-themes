/**
 * The sample pictures and words the page layouts and the patterns share, so a page looks finished the moment it is
 * added: each picture is of the thing its words name. The place in them is the one the components' own sample copy
 * describes (Alder House); the tours and the plans are samples of their own.
 */
import { sampleImage } from '@catalogue/content-dsl';

const NONE = { type: 'none', target: '' };

export const HOUSE = sampleImage('alder-hero');
export const GARDEN = sampleImage('alder-garden');
export const VALLEY = sampleImage('alder-exp-river');

/**
 * A card's facts under labels of its own, so a section connected to a collection afterwards keeps none of these over that
 * collection's facts, as it would a label written on the section.
 */
const facts = (labels: Triple, values: Triple) => ({
  fact1: values[0], fact2: values[1], fact3: values[2], fact4: '', factLabel1: labels[0], factLabel2: labels[1], factLabel3: labels[2], factLabel4: ''
});
type Triple = readonly [string, string, string];

const room = (id: string, title: string, kicker: string, summary: string, values: Triple, price: string, image: string) => ({
  id, image: sampleImage(image), plan: { assetId: null, alt: '' }, title, kicker, summary, ...facts(['Sleeps', 'Bed', 'Size'], values), price, priceNote: 'Illustrative rate', status: '', statusKind: 'auto', link: NONE
});

export const ROOMS = [
  room('r1', 'Valley Room', 'Double room', 'A wide bed, linen curtains and a window seat onto the river valley.', ['2 adults', 'King', '28 m²'], 'From £165 a night', 'alder-valley-1'),
  room('r2', 'Loft Suite', 'Suite', 'Exposed beams, a reading corner and a rain shower under the roof.', ['2 adults, 1 child', 'King, single', '42 m²'], 'From £245 a night', 'alder-loft-1'),
  room('r3', 'Garden Room', 'Double room', 'Doors to a small terrace and the walled garden, on the ground floor.', ['2 adults', 'Twin or super-king', '24 m²'], 'From £145 a night', 'alder-garden-room-1')
];

const tour = (id: string, title: string, kicker: string, summary: string, values: Triple, price: string, image: string) => ({
  ...room(id, title, kicker, summary, values, price, image), ...facts(['Length', 'Effort', 'Group'], values), priceNote: 'Illustrative price, per person'
});

export const TOURS = [
  tour('t1', 'Headland Walk', 'Coast walk', 'Cliffs, coves and a flask stop out of the wind, at an easy pace.', ['6 hours', 'Moderate', '10 or fewer'], '£48', 'ot-headland-1'),
  tour('t2', 'Estuary Paddle', 'Sea kayaking', 'Sheltered water between the reed beds, for first-time paddlers.', ['3 hours', 'Easy', '8 or fewer'], '£60', 'ot-paddle-1'),
  tour('t3', 'Ridge Day', 'Hill walk', 'A full day on the tops, past a ruined tower and back by the valley.', ['7 hours', 'Strenuous', '8 or fewer'], '£55', 'ot-ridge-1')
];

/** One day on the coast, hour by hour: the first tour above. */
export const TOUR_DAY = [
  { id: 'd1', time: '09:30', title: 'Meet at the harbour', place: 'Harbour car park', text: ['A short welcome, and a check of boots and weather.'], included: '' },
  { id: 'd2', time: '10:00', title: 'Out along the cliffs', place: 'The coast path', text: ['Two hours of open headland, with stops wherever there is something to see.'], included: '' },
  { id: 'd3', time: '12:30', title: 'Lunch out of the wind', place: 'The lower cove', text: ['Soup and bread on the rocks, or inside the old boathouse when it rains.'], included: 'Lunch included' },
  { id: 'd4', time: '15:30', title: 'Back by the farm lanes', place: 'Harbour car park', text: ['An inland return on quiet lanes, finishing where we began.'], included: '' }
];

export const PEOPLE = [
  { id: 'p1', portrait: sampleImage('hh-agent-1'), name: 'Elin Marsh', role: 'Owner and host', bio: 'Elin welcomes guests most afternoons and knows the valley walks well.', link: NONE },
  { id: 'p2', portrait: sampleImage('ot-guide-2'), name: 'Tomas Reed', role: 'House and garden', bio: 'Tomas looks after the rooms and the walled garden, and can tell you what is in flower.', link: NONE }
];

/** How to reach the house, as the components' own sample copy gives it, so a closing band always offers a way to ask. */
export const REACH = { phone: '+44 1632 960018', email: 'reservations@alderhouse.example' };

const plan = (id: string, label: string, image: string, caption: string) => ({ id, label, image: sampleImage(image), caption, downloadLabel: '', downloadLink: NONE });
export const FLOORPLANS = [
  plan('f1', 'One bedroom', 'sr-plan-a', 'One bedroom, 54 m², with a balcony off the living room. Not to scale'),
  plan('f2', 'Two bedrooms', 'sr-plan-b', 'Two bedrooms, 76 m², the main one with an en-suite and a wardrobe. Not to scale'),
  plan('f3', 'Three bedrooms', 'sr-plan-c', 'Three bedrooms over two floors, 104 m², with a garden terrace. Not to scale')
];
