/**
 * Rondo's style variations: five other studios built on the same stepped composition, chosen in Site styles. Each sets
 * only Rondo's own tokens, and every pair in contrast.ts still reads in each of them. Rondo unvaried is bone paper with
 * a violet field; Signal floods the opening in violet and puts the action in lime; Volt is a lime field with cobalt bands on white; Mono is black and white on a black
 * page; Proof is white, light and hairline-ruled with a vermilion field; Warm is rose and emerald in a large italic serif.
 *
 * Applying a variation sets its tokens over the site's current values, so one chosen after another would keep what
 * the first set and the second leaves out. Each is therefore completed below with Rondo's own value for every token
 * any of them sets. Proof leaves out the solid field and its button's text, so they follow Proof's own Brand.
 */
import type { StyleVariation } from '@catalogue/content';
import { styleVariation } from '@catalogue/content-dsl';
import { RONDO_TOKENS } from '../tokens';

const display = { token: 'font.display' };

const VARIATIONS: StyleVariation[] = [
  styleVariation({
    id: 'signal',
    name: 'Signal',
    description: 'Saturated: a violet header and opening with white type and lime buttons over pale lilac paper, a deep step and tall, open Space Grotesk sans-serif headings, for agencies that want to be noticed.',
    tags: ['violet', 'lime', 'saturated', 'agency', 'loud'],
    tokens: {
      'color.background': '#efebfb',
      'color.surface': '#ffffff',
      'color.surface-alt': '#dfd7f6',
      'color.text': '#1b0b4b',
      'color.muted': '#51457a',
      'color.border': '#cbbfea',
      'color.accent': '#e2fb73',
      'color.inverse': '#1b0b4b',
      'color.on-inverse': '#f4f1ff',
      'color.focus': '#1b0b4b',
      'color.error': '#a81c1c',
      'color.field-action': '#e2fb73',
      'color.on-field-action': '#1b0b4b',
      'color.footer': '#1b0b4b',
      'color.on-footer': '#f4f1ff',
      'color.opening': '#5222ca',
      'color.on-opening': '#ffffff',
      'color.opening-accent': '#e2fb73',
      'color.opening-field': '#1b0b4b',
      'color.on-opening-field': '#f4f1ff',
      'color.opening-action': '#e2fb73',
      'color.on-opening-action': '#1b0b4b',
      'color.header': '#5222ca',
      'color.on-header': '#ffffff',
      'color.header-action': '#e2fb73',
      'color.on-header-action': '#1b0b4b',
      'color.header-mark': '#e2fb73',
      'space.step': '60px',
      'space.rise': '12rem',
      'space.section': 'clamp(3rem, 1.6rem + 4.4vw, 6.25rem)',
      'space.rule': '2px',
      'text.display': { family: display, size: 'clamp(2.9rem, 1rem + 7.4vw, 7.1rem)', lineHeight: '0.95', weight: 550, tracking: '-0.05em' },
      // Beside the climbing field the statement keeps to nine columns.
      'text.poster': { family: display, size: 'clamp(2.9rem, 1rem + 6.8vw, 6.5rem)', lineHeight: '0.95', weight: 550, tracking: '-0.05em' },
      'text.h1': { family: display, size: 'clamp(2.6rem, 1.1rem + 5.1vw, 5.25rem)', lineHeight: '0.98', weight: 550, tracking: '-0.05em' },
      'text.h2': { family: display, size: 'clamp(2rem, 1.15rem + 2.8vw, 3.4rem)', lineHeight: '1.02', weight: 550, tracking: '-0.045em' },
      'text.subhead': { family: display, size: 'clamp(1.65rem, 1.2rem + 1.65vw, 2.6rem)', lineHeight: '1.06', weight: 550, tracking: '-0.035em' },
      'text.h3': { family: display, size: 'clamp(1.35rem, 1.1rem + 0.8vw, 1.75rem)', lineHeight: '1.15', weight: 550, tracking: '-0.025em' }
    }
  }),
  styleVariation({
    id: 'volt',
    name: 'Volt',
    description: 'Electric: a lime header, solid lime in openings and closings, black ink, cobalt bands and buttons on white paper, and the theme’s largest, heaviest Space Grotesk sans-serif headings, for campaigns and marketing teams.',
    tags: ['lime', 'cobalt', 'bright', 'campaign', 'marketing'],
    tokens: {
      'color.background': '#ffffff',
      'color.surface': '#ffffff',
      'color.surface-alt': '#eef1f8',
      'color.text': '#0e1330',
      'color.muted': '#4b5170',
      'color.border': '#cfd5e6',
      'color.brand': '#1739d1',
      'color.brand-strong': '#0f279a',
      'color.on-brand': '#ffffff',
      'color.field': '#d3f23c',
      'color.on-field': '#0e1330',
      'color.field-accent': '#1739d1',
      'color.field-action': '#0e1330',
      'color.on-field-action': '#ffffff',
      'color.footer': '#0e1330',
      'color.on-footer': '#ffffff',
      'color.header': '#d3f23c',
      'color.header-action': '#0e1330',
      'color.on-header-action': '#ffffff',
      'color.accent': '#d3f23c',
      'color.inverse': '#1739d1',
      'color.on-inverse': '#ffffff',
      'color.focus': '#0e1330',
      'color.error': '#a81c1c',
      'color.error-on-inverse': '#ffd0c9',
      'space.step': '32px',
      'space.rise': '10rem',
      'space.section': 'clamp(3.25rem, 1.6rem + 4.8vw, 6.75rem)',
      'space.rule': '4px',
      'text.display': { family: display, size: 'clamp(2.8rem, 0.8rem + 8.6vw, 8.25rem)', lineHeight: '0.92', weight: 700, tracking: '-0.05em' },
      // Beside the climbing field the statement keeps to nine columns.
      'text.poster': { family: display, size: 'clamp(2.8rem, 0.9rem + 7.2vw, 6.9rem)', lineHeight: '0.92', weight: 700, tracking: '-0.05em' },
      'text.h1': { family: display, size: 'clamp(2.7rem, 1.1rem + 5.8vw, 5.75rem)', lineHeight: '0.95', weight: 700, tracking: '-0.042em' },
      'text.h2': { family: display, size: 'clamp(2.1rem, 1.15rem + 3.2vw, 3.75rem)', lineHeight: '0.98', weight: 700, tracking: '-0.045em' },
      'text.subhead': { family: display, size: 'clamp(1.65rem, 1.2rem + 1.65vw, 2.6rem)', lineHeight: '1.06', weight: 700, tracking: '-0.035em' },
      'text.h3': { family: display, size: 'clamp(1.35rem, 1.1rem + 0.8vw, 1.75rem)', lineHeight: '1.15', weight: 700, tracking: '-0.025em' }
    }
  }),
  styleVariation({
    id: 'mono',
    name: 'Mono',
    description: 'Dark and monochrome: a black page, white ink, white buttons and reversed white fields, with compact bold Space Grotesk sans-serif headings, so pictures and film bring the only colour.',
    tags: ['monochrome', 'dark', 'black', 'film', 'sharp'],
    tokens: {
      'color.background': '#141414',
      'color.surface': '#1f1f1e',
      'color.surface-alt': '#222221',
      'color.text': '#f7f7f3',
      'color.muted': '#b4b4ad',
      'color.brand': '#f7f7f3',
      'color.brand-strong': '#d8d8d1',
      'color.on-brand': '#141414',
      'color.field': '#d9d9d2',
      'color.on-field': '#141414',
      'color.field-accent': '#141414',
      'color.field-action': '#141414',
      'color.on-field-action': '#f7f7f3',
      'color.footer': '#0a0a0a',
      'color.on-footer': '#f7f7f3',
      'color.accent': '#66665f',
      'color.inverse': '#f7f7f3',
      'color.on-inverse': '#141414',
      'color.border': '#3a3a37',
      'color.focus': '#f7f7f3',
      'color.error': '#ff9a8f',
      'color.error-on-inverse': '#b3261e',
      'space.step': '24px',
      'space.section': 'clamp(3rem, 1.6rem + 3.9vw, 5.75rem)',
      'space.rule': '1px',
      'text.display': { family: display, size: 'clamp(2.75rem, 0.9rem + 6.4vw, 6rem)', lineHeight: '0.96', weight: 650, tracking: '-0.045em' },
      'text.h1': { family: display, size: 'clamp(2.5rem, 1.1rem + 4.6vw, 4.75rem)', lineHeight: '0.98', weight: 650, tracking: '-0.04em' },
      'text.h2': { family: display, size: 'clamp(1.9rem, 1.15rem + 2.5vw, 3.1rem)', lineHeight: '1.04', weight: 650, tracking: '-0.035em' },
      'text.subhead': { family: display, size: 'clamp(1.65rem, 1.2rem + 1.65vw, 2.6rem)', lineHeight: '1.06', weight: 650, tracking: '-0.035em' },
      'text.h3': { family: display, size: 'clamp(1.35rem, 1.1rem + 0.8vw, 1.75rem)', lineHeight: '1.15', weight: 650, tracking: '-0.025em' }
    }
  }),
  styleVariation({
    id: 'proof',
    name: 'Proof',
    description: 'Bright and airy: white paper, black ink, hairline rules, a vermilion field and light, calmer Space Grotesk sans-serif headings, for portfolios where finish matters.',
    tags: ['white', 'vermilion', 'portfolio', 'airy'],
    tokens: {
      'color.background': '#ffffff',
      'color.surface': '#ffffff',
      'color.surface-alt': '#f3f3f0',
      'color.text': '#141414',
      'color.muted': '#5a5a57',
      'color.border': '#dcdcd8',
      'color.brand': '#c7300f',
      'color.brand-strong': '#9c230a',
      'color.on-brand': '#ffffff',
      'color.field-accent': '#ffffff',
      'color.field-action': '#ffffff',
      'color.footer': '#141414',
      'color.on-footer': '#ffffff',
      'color.header-action': '#141414',
      'color.on-header-action': '#ffffff',
      'color.accent': '#ffb59e',
      'color.inverse': '#141414',
      'color.on-inverse': '#ffffff',
      'color.focus': '#141414',
      'color.error': '#a11515',
      'color.error-on-inverse': '#ffc2ba',
      'space.step': '64px',
      'space.rule': '1px',
      'space.section': 'clamp(4rem, 1.5rem + 7.4vw, 9.5rem)',
      'text.display': { family: display, size: 'clamp(2.6rem, 1rem + 5vw, 5.25rem)', lineHeight: '1.02', weight: 400, tracking: '-0.045em' },
      'text.h1': { family: display, size: 'clamp(2.5rem, 1.1rem + 4.5vw, 4.75rem)', lineHeight: '1.02', weight: 400, tracking: '-0.045em' },
      'text.h2': { family: display, size: 'clamp(1.85rem, 1.15rem + 2.2vw, 2.9rem)', lineHeight: '1.08', weight: 400, tracking: '-0.035em' },
      'text.subhead': { family: display, size: 'clamp(1.65rem, 1.2rem + 1.65vw, 2.6rem)', lineHeight: '1.06', weight: 400, tracking: '-0.035em' },
      'text.h3': { family: display, size: 'clamp(1.35rem, 1.1rem + 0.8vw, 1.75rem)', lineHeight: '1.15', weight: 400, tracking: '-0.025em' }
    }
  }),
  styleVariation({
    id: 'warm',
    name: 'Warm',
    description: 'Celebratory: a rose page with emerald fields and buttons, coral marks and large Fraunces italic serif headings, for weddings, events and personal sites.',
    tags: ['warm', 'rose', 'emerald', 'italic', 'wedding', 'personal'],
    tokens: {
      'color.background': '#fbe3e6',
      'color.surface': '#fff5f4',
      'color.surface-alt': '#f6ced6',
      'color.text': '#0c2b20',
      'color.muted': '#3a5549',
      'color.border': '#dfacb6',
      'color.brand': '#0a5a41',
      'color.brand-strong': '#07402e',
      'color.on-brand': '#fff1f1',
      'color.field': '#0a4a36',
      'color.on-field': '#ffeff0',
      'color.field-accent': '#ff9f85',
      'color.field-action': '#fbc7d0',
      'color.on-field-action': '#0c2b20',
      'color.footer': '#0a4a36',
      'color.on-footer': '#ffeff0',
      'color.accent': '#ff9f85',
      'color.inverse': '#0a3a2b',
      'color.on-inverse': '#ffeff0',
      'color.focus': '#0c2b20',
      'color.error': '#9c1420',
      'color.error-on-inverse': '#ffb3ab',
      'space.step': '72px',
      'space.rule': '1px',
      'font.display': "'Fraunces Variable', 'Fraunces', Georgia, 'Times New Roman', serif",
      'text.display': { family: display, size: 'clamp(3.2rem, 1rem + 7.6vw, 7.5rem)', lineHeight: '0.94', weight: 400, tracking: '-0.045em' },
      'text.h1': { family: display, size: 'clamp(2.8rem, 1.1rem + 5.6vw, 6rem)', lineHeight: '0.98', weight: 400, tracking: '-0.04em' },
      'text.h2': { family: display, size: 'clamp(2.15rem, 1.15rem + 3.2vw, 3.75rem)', lineHeight: '1.02', weight: 420, tracking: '-0.032em' },
      'text.subhead': { family: display, size: 'clamp(1.8rem, 1.2rem + 1.9vw, 2.9rem)', lineHeight: '1.06', weight: 420, tracking: '-0.028em' },
      'text.h3': { family: display, size: 'clamp(1.45rem, 1.1rem + 0.95vw, 1.9rem)', lineHeight: '1.15', weight: 450, tracking: '-0.018em' }
    }
  })
];

/** Every token any variation sets, at Rondo's own value: what a variation that leaves one out goes back to. */
const RESET = Object.fromEntries(
  [...new Set(VARIATIONS.flatMap((v) => Object.keys(v.tokens)))].map((id) => [id, RONDO_TOKENS.find((t) => t.id === id)!.value])
);

export const RONDO_VARIATIONS: StyleVariation[] = VARIATIONS.map((v) => ({
  ...v,
  // A look with no smaller poster size of its own sets that heading as its display.
  tokens: { ...RESET, ...(v.tokens['text.display'] ? { 'text.poster': v.tokens['text.display'] } : {}), ...v.tokens }
}));
