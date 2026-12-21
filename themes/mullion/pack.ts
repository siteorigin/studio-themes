/** Mullion's identity, tokens, base CSS, fonts, content and assistant profile. Its component modules are written with these helpers. */
import { createPack } from '@catalogue/dsl';
import { MULLION_TOKENS } from './tokens';
import { MULLION_BASE_CSS } from './base.css';
import { MULLION_CONTRAST_PAIRS } from './contrast';
import { MULLION_FONTS } from './fonts';
import { MULLION_EXAMPLES } from './ai-examples';
import { MULLION_CONTENT } from './content';

export const MULLION = createPack({
  id: "mullion",
  name: "Mullion",
  version: '0.3.0',
  license: "MIT-0",
  description: "A photographic monograph: one large picture opens each kit’s Home, with a short title, one action and a caption set like a wall label. One quiet sans-serif, square-cornered pictures without shadows, and a ground that changes with the exhibition: warm grey, gallery white, deep umber or a painted ochre wall.",
  tokens: MULLION_TOKENS,
  contrastPairs: MULLION_CONTRAST_PAIRS,
  baseCss: MULLION_BASE_CSS,
  fonts: MULLION_FONTS,
  ...MULLION_CONTENT,
  aiProfile: {
    examples: MULLION_EXAMPLES,
    // How the site assistant should use the theme: its rhythm of tones, how pages begin and end, how long copy runs.
    guidance: [
      'Mullion is a gallery wall: the work comes first and the words stay quiet. Open a page with one picture and its label, never with a paragraph of explanation. Choose the hang that suits the work and keep it through the site.',
      'Openings: hero.split Cut into the picture for one photograph strong enough to fill the window, with a title of five words or fewer and no supporting text; hero.split Picture first, To the window’s edge, for a portrait; hero.screenshot Edge to edge for a long building or a landscape; hero.split with a second picture for a room and its detail; hero.split Centred on the wall, on a mat, for a single artwork.',
      'Give the opening picture’s caption a work title and a link (captionTitle, captionLink): the picture is the way into the work, so the opening needs only one button, the enquiry. A second picture (detailTitle, detailLink) and an introduction’s picture (captionTitle, captionLink) name their own work the same way. When you change a picture, change its title, link and caption with it.',
      'Every picture gets a short caption underneath: what, where, when, in that order, with no adjectives ("Kitchen, Millbrook, 2026"). Never leave a picture without a caption or put the only information in a hover or an overlay.',
      'Show projects in sequence. Keep the pictures in the order given, and keep a portrait and a landscape picture together as given: do not crop or reorder them to make a tidier grid. Use the gallery\'s sequence layout for a project told in order, staggered for a mixed set, and contain for paintings, prints and plans that must not be cropped.',
      'Projects belong in a collection (Work or Projects) so each has a page, a caption and facts of its own. A home page shows its latest few from that collection, hung the way the work wants: photographs, buildings and rooms as a sequence set by each picture’s own shape (sequence), artwork whole and all at one height (masonry). To change how many show, change the count, not the entries.',
      'A project page opens with its title and one line close above the first picture, then the pictures at their own proportions, then the notes beside a ruled list of facts (status, place, year, role). An artwork is shown whole with its note, medium, size and availability beside it.',
      'Use two grounds only: the page paper and the muted band, with a dark band at most once. Do not stack cards, put a testimonial band or a row of three feature boxes on a portfolio page.',
      'List services and questions the way the trade would: services with a price under an upright picture of that work (pricing.plans Under pictures), stages that follow one another along a line (features.grid Along a line), many questions beside a picture (faq.list Rows beside a picture), a few short ones open in columns or on cards. Keep ruled rows for indexes and steps.',
      'Navigation is conventional and short: Work or Projects, Services, About, Contact, with one text action in the header that names the enquiry ("Enquire about a session", "Discuss your project", "Arrange a consultation", "Ask about a commission"). End each page on the footer’s one-line prompt rather than a band of its own.',
      'Enquiry forms ask for the kind of work, the place, the timing and, where it matters, a budget range, and say which project or service the person was looking at. Keep the project or service name so the context carries over.',
      'Write plainly and specifically. Headings are sentence case and under ten words, captions are a line, supporting text one or two sentences. No superlatives, no taglines like "crafting spaces".',
      'Never invent clients, testimonials, ratings, awards, press, exhibitions, prices or counts. When a fact is missing (a client name, a year, a medium, a size), ask for it or leave the field empty; label unbuilt work as a concept study.',
      'To move a site between trades (photography to architecture, say), keep the routes, captions and picture order intact, change the words and the pictures, and hang the home page’s work the way the new trade’s work wants (see above) rather than copying the old trade’s sections.'
    ]
  }
});
