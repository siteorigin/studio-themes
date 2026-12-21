/** Waypost's identity, tokens, base CSS, fonts, content and assistant profile. Its component modules are written with these helpers. */
import { createPack } from '@catalogue/dsl';
import { WAYPOST_TOKENS } from './tokens';
import { WAYPOST_BASE_CSS } from './base.css';
import { WAYPOST_CONTRAST_PAIRS } from './contrast';
import { WAYPOST_FONTS } from './fonts';
import { WAYPOST_EXAMPLES } from './ai-examples';
import { WAYPOST_CONTENT } from './content';

export const WAYPOST = createPack({
  id: "waypost",
  name: "Waypost",
  version: '0.3.0',
  license: "MIT-0",
  description: "One large picture, map, cutaway or plan of the place, its rooms, routes or prices labelled and the title on solid ground, for places people stay in, tour or buy. Grounds of limestone, linen, sea-glass, lichen, navy or dark slate, with Playfair Display serif headings over Inter. Fits boutique hotels, B&Bs, holiday cottages, tour operators, estate agents and new-build property developments.",
  tokens: WAYPOST_TOKENS,
  contrastPairs: WAYPOST_CONTRAST_PAIRS,
  baseCss: WAYPOST_BASE_CSS,
  fonts: WAYPOST_FONTS,
  ...WAYPOST_CONTENT,
  aiProfile: {
    examples: WAYPOST_EXAMPLES,
    // How the site assistant should use the theme: its rhythm of tones, how pages begin and end, how long copy runs.
    guidance: [
      'Waypost leads with the place: open Home on the one picture, map, cutaway or plan that shows what only this place has, with its rooms, routes or prices named on it. Open an inner page on intro.page, or on hero.panorama where the page is about the place. Pick the contact.form layout that suits the site (panel, key, direct, sheet or desk).',
      'Choose the opening by the business. Hotel or inn: hero.panorama, inside or panel-flush. One whole cottage: stay.cutaway, or hero.panorama panel-beside without a cutaway drawing. Tours: hero.panorama, map with a drawn map of the routes, else index. Estate agent: hero.town with one picture of the town, else hero.panorama homes. New homes: hero.inset (building and one plan), hero.plans (several plans at one scale) or hero.ground (a picture on plain dark ground). Never invent a map, plan or cutaway: without one, use a photograph.',
      'Keep the start edge: titles, leads and actions are start-aligned, on plain ground or a solid panel, never over a busy photograph.',
      'Go from overview to detail to enquiry: listing.cards with decision facts, then place.arrival, area.guide, stay.beds (who sleeps where) or floorplan.sheet, and end with booking.panel. Each entry has a page of its own: listing.room for a room, stay.welcome for a whole cottage, trip.route for a tour, listing.house for a property, listing.unit for a new home. Do not hide a fact a visitor needs behind a tab or a hover.',
      'Quiet surfaces: hairlines and space, square corners, almost no shadow. Alternate tone default and muted for rhythm, leave intro.page on its own introduction colour, and keep inverse for one section at most besides the closing booking.panel.',
      'State only what the owner supplied. Never invent prices, availability, ratings, reviews, awards, capacities, distances, yields, returns, completion dates, permissions or scarcity. Leave a fact out rather than filling it; a card without a price shows none.',
      'An action says what it does: "Request availability", "Ask about this tour", "Request a viewing", "Enquire about this home". A form or link that only sends a request never says a stay, place or property is reserved. When a provider booking link exists, use it as the primary action; otherwise keep a truthful request and a phone or email.',
      'Label what a picture is: renderings of an unbuilt development carry "Illustrative rendering"; plans carry "not to scale" where they are not. Floorplans keep their natural ratio and are never cropped.',
      'Use the facts the business really has, in one order on every card: image, name, kind, three or four facts, price with its basis, status. Label the facts of listing.cards for what they are (Sleeps, Length, Bedrooms) on each entry (items.factLabel1 to 4), so a collection connected later brings its own words: a label on the section stands over every entry’s, and a fact with no label is not shown. Add a one-line status (Available, Under offer, Sold) as text, never colour alone.',
      'Titles are Playfair Display at one weight in sentence case; Inter carries facts, labels and reading text. Keep headings to a line or two, leads to one or two sentences, and labels to a few words. Use eyebrows only for a short location or section label.',
      'Style every secondary (outlined) button at once with color.button-secondary, color.button-secondary-edge and space.button-secondary-edge, not button by button. Prefer site tokens over literal values so the Coastal, Countryside, Headland, City Residence and Slate variations keep working.',
      'This theme stays distinct from Foundation (warm paper, soft serif, pill buttons, bento), Ledger, Gallery and Table: do not add pills, bento grids, centred paragraphs, gold script, floating badges or a menu-led or portfolio treatment.'
    ]
  }
});
