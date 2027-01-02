/** Vantage's identity, tokens, base CSS, fonts, content and assistant profile. Its component modules are written with these helpers. */
import { createPack } from '@catalogue/dsl';
import { VANTAGE_TOKENS } from './tokens';
import { VANTAGE_BASE_CSS } from './base.css';
import { VANTAGE_CONTRAST_PAIRS } from './contrast';
import { VANTAGE_FONTS } from './fonts';
import { VANTAGE_EXAMPLES } from './ai-examples';
import { VANTAGE_CONTENT } from './content';

export const VANTAGE = createPack({
  id: "vantage",
  name: "Vantage",
  version: '0.1.0',
  license: "MIT-0",
  description: "A bold business sign in Archivo, one stepped photograph and a directory of work. Five looks for a printer, interpreters, event crew, a bike shop and a Saturday school.",
  tokens: VANTAGE_TOKENS,
  contrastPairs: VANTAGE_CONTRAST_PAIRS,
  baseCss: VANTAGE_BASE_CSS,
  fonts: VANTAGE_FONTS,
  ...VANTAGE_CONTENT,
  aiProfile: {
    examples: VANTAGE_EXAMPLES,
    // How the site assistant should use the theme: its rhythm of tones, how pages begin and end, how long copy runs.
    guidance: [
      'Open Home with hero.split. Write a short headline in two phrases. Choose one photograph of the work, set its focal point, and check the crop on desktop and phone. Show the whole picture for people or artwork. Without a picture the color leads into the list.',
      'Use the site’s real business details, page links and photos. The starter kits are fictional. Replace their names, services, prices, dates and contact details, or leave a field empty to omit it. Never invent reviews, ratings, client logos, counts or years in business.',
      'List what the business offers in features.grid. Give each row a name, a practical fact such as a size or time, a short description and a link to its page. Keep prices in one place.',
      'Use one color pair, one strong action and quiet text links. Name the action for its destination. Keep forms, prices and tables rectangular.',
      'Give every page one h1. Use intro.page for the page name, a useful sentence and a next step. Choose the compact title size for longer lines. Keep prose to the reading width.'
    ]
  }
});
