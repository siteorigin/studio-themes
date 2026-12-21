/**
 * Pavilion's style variations: four looks beside the one the tokens give, each a site of its own. A look sets the
 * opening's ground and the board's cells, the header, the heading voice, the corners and the rhythm, and every pair in
 * contrast.ts still reads in each of them. The kits ship in these: Open Hands in the theme's own look, Cedar Community
 * in Gather, Clear Path in Quiet, Little Oaks in Learning and Common Ground in Civic.
 *
 * Applying a variation sets its tokens over the site's current values, so one chosen after another would keep what the
 * first set and the second leaves out. Each variation is therefore completed below with Pavilion's own value for every
 * token any of them sets.
 */
import type { StyleVariation } from '@catalogue/content';
import { styleVariation } from '@catalogue/content-dsl';
import type { TextStyleValue } from '@shared/types';
import { SOURCE_SANS_3 } from '../fonts';
import { PAVILION_TOKENS } from '../tokens';

/** The stacks of the faces a look changes to, as fonts.ts ships them. */
const JAKARTA = "'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', sans-serif";
const SOURCE_SANS = SOURCE_SANS_3.stack;

/** What a look paints in its brand, and the words on it: these follow the site's Brand, so a new one repaints them too. */
const brand = { token: 'color.brand' };
const brandStrong = { token: 'color.brand-strong' };
const onBrand = { token: 'color.on-brand' };

/** A heading scale in one voice: Pavilion's own sizes and leading at another weight, tracking and, where given, size. */
const style = (id: string) => PAVILION_TOKENS.find((t) => t.id === id)!.value as TextStyleValue;
const voice = (weights: { display: number; title: number }, tracking: string, sizes: Record<string, string> = {}) =>
  Object.fromEntries(
    ['text.display', 'text.h1', 'text.h2', 'text.h3', 'text.stat', 'text.date'].map((id) => [
      id,
      { ...style(id), weight: id === 'text.h3' ? weights.title : weights.display, tracking: id === 'text.h3' ? '-0.008em' : tracking, ...(sizes[id] ? { size: sizes[id] } : {}) }
    ])
  );

const VARIATIONS: StyleVariation[] = [
  styleVariation({
    id: 'civic',
    name: 'Civic',
    description: 'Saturated: the header and opening on deep civic blue with white type and a lime button and date, white detail cells, tight 8px corners, compact sections and the heaviest Nunito Sans headings.',
    tags: ['civic', 'blue', 'bold', 'saturated', 'lime', 'conference', 'event'],
    tokens: {
      'color.background': '#eef3f6',
      'color.surface-alt': '#f9fbfc',
      'color.text': '#0d2c40',
      'color.muted': '#465d6c',
      'color.brand': '#154d71',
      'color.brand-strong': '#0e3855',
      'color.accent': '#ddf486',
      'color.on-accent': '#0d2c40',
      'color.inverse': '#0a2639',
      'color.on-inverse': '#eef5f8',
      'color.border': '#c3d1da',
      'color.opening': brand,
      'color.on-opening': onBrand,
      'color.on-opening-muted': '#d5e5ee',
      'color.board': brand,
      'color.on-board': onBrand,
      'color.on-board-muted': '#d5e5ee',
      'color.board-link': '#ddf486',
      'color.board-action': '#ddf486',
      'color.on-board-action': '#0d2c40',
      'color.board-action-hover': '#ebfab8',
      'color.strip': '#ffffff',
      'color.on-strip': '#0d2c40',
      'color.on-strip-muted': '#465d6c',
      'color.strip-rule': '#c3d1da',
      'color.closing': brand,
      'color.on-closing': onBrand,
      'color.on-closing-muted': '#d5e5ee',
      'color.closing-action': '#ddf486',
      'color.on-closing-action': '#0d2c40',
      // The opening has a ground of its own here, so the section after it keeps its full room.
      'space.after-intro': 'clamp(2.5rem, 1.6rem + 3vw, 4rem)',
      'color.header': brand,
      'color.on-header': onBrand,
      'color.header-mark': '#ddf486',
      'color.header-action': '#ddf486',
      'color.on-header-action': '#0d2c40',
      'color.header-rule': '#3a6c8c',
      ...voice({ display: 860, title: 780 }, '-0.034em'),
      'space.section': 'clamp(2.5rem, 1.6rem + 3vw, 4rem)',
      'space.board': 'clamp(1.25rem, 0.85rem + 1.4vw, 2rem)',
      'radius.sm': '4px',
      'radius.md': '8px',
      'radius.lg': '10px',
      'radius.board': '8px',
      'radius.button': '6px'
    }
  }),
  styleVariation({
    id: 'gather',
    name: 'Gather',
    description: 'Light and warm: cream grounds, a soft brick-red for panels and pill buttons, an apricot date cue, 18px corners and lighter, larger Nunito Sans headings.',
    tags: ['warm', 'cream', 'red', 'welcoming', 'community', 'faith', 'gathering'],
    tokens: {
      'color.background': '#fbf1e4',
      'color.surface': '#fffdf9',
      'color.surface-alt': '#f5e3d0',
      'color.text': '#3b1f1a',
      'color.muted': '#6b4a41',
      'color.brand': '#a03a2b',
      'color.brand-strong': '#7c291d',
      'color.on-brand': '#fffaf3',
      'color.accent': '#ffcb85',
      'color.on-accent': '#3b1f1a',
      'color.inverse': '#4a1f18',
      'color.on-inverse': '#fdf1e3',
      'color.border': '#e6cdb6',
      'color.focus': '#1d5d74',
      'color.opening': '#fbf1e4',
      'color.on-opening': '#3b1f1a',
      'color.on-opening-muted': '#6b4a41',
      'color.board': '#fbf1e4',
      'color.on-board': '#3b1f1a',
      'color.on-board-muted': '#6b4a41',
      'color.board-link': brand,
      'color.board-action': brand,
      'color.on-board-action': onBrand,
      'color.board-action-hover': brandStrong,
      'color.strip': brand,
      'color.on-strip': onBrand,
      'color.on-strip-muted': '#ffe3cf',
      'color.strip-rule': '#c4705f',
      'color.closing': '#ffcb85',
      'color.on-closing': '#3b1f1a',
      'color.on-closing-muted': '#5c3a30',
      'color.closing-action': brand,
      'color.on-closing-action': onBrand,
      'color.header': '#fbf1e4',
      'color.on-header': '#3b1f1a',
      'color.header-mark': brand,
      'color.header-action': brand,
      'color.on-header-action': onBrand,
      'color.header-rule': '#e6cdb6',
      ...voice({ display: 640, title: 660 }, '-0.022em', { 'text.display': 'clamp(2.375rem, 1.45rem + 3.5vw, 4.5rem)' }),
      'radius.sm': '10px',
      'radius.md': '18px',
      'radius.lg': '24px',
      'radius.board': '26px',
      'radius.button': '999px'
    }
  }),
  styleVariation({
    id: 'learning',
    name: 'Learning',
    description: 'Golden: a sunny yellow header and opening, cream panels, a deep teal action, 20px corners, generous spacing and headings in the rounder Plus Jakarta Sans.',
    tags: ['warm', 'golden', 'yellow', 'teal', 'friendly', 'school', 'nursery', 'learning'],
    tokens: {
      'color.background': '#fff8e8',
      'color.surface': '#fffefa',
      'color.surface-alt': '#ffedc6',
      'color.text': '#133b3a',
      'color.muted': '#47605a',
      'color.brand': '#105653',
      'color.brand-strong': '#0a403e',
      'color.accent': '#ffb547',
      'color.on-accent': '#133b3a',
      'color.inverse': '#0e403e',
      'color.on-inverse': '#fff6e0',
      'color.border': '#ecd7a6',
      'color.focus': '#a03c05',
      'color.opening': '#ffd77f',
      'color.on-opening': '#133b3a',
      'color.on-opening-muted': '#2f4d48',
      'color.board': '#fffaf0',
      'color.on-board': '#133b3a',
      'color.on-board-muted': '#47605a',
      'color.board-link': brand,
      'color.board-action': brand,
      'color.board-action-hover': brandStrong,
      'color.strip': brand,
      'color.on-strip': onBrand,
      'color.on-strip-muted': '#cfe6df',
      'color.strip-rule': '#43807b',
      'color.closing': '#ffd77f',
      'color.on-closing': '#133b3a',
      'color.on-closing-muted': '#2f4d48',
      'color.closing-action': brand,
      'color.on-closing-action': onBrand,
      // The opening has a ground of its own here, so the section after it keeps its full room.
      'space.after-intro': 'clamp(3rem, 1.9rem + 3.8vw, 5rem)',
      'color.header': '#ffd77f',
      'color.on-header': '#133b3a',
      'color.header-mark': brand,
      'color.header-action': brand,
      'color.header-rule': '#ffd77f',
      'font.display': JAKARTA,
      ...voice({ display: 720, title: 680 }, '-0.018em', { 'text.display': 'clamp(2.125rem, 1.4rem + 2.5vw, 3.5rem)' }),
      'space.section': 'clamp(3rem, 1.9rem + 3.8vw, 5rem)',
      'space.board': 'clamp(1.5rem, 0.9rem + 2.4vw, 3rem)',
      'radius.sm': '10px',
      'radius.md': '20px',
      'radius.lg': '28px',
      'radius.board': '28px',
      'radius.button': '14px'
    }
  }),
  styleVariation({
    id: 'quiet',
    name: 'Quiet',
    description: 'Lavender: a soft violet-grey header and opening, white panels with near-square 3px corners, an indigo action and slimmer Source Sans 3 headings.',
    tags: ['quiet', 'lavender', 'indigo', 'minimal', 'ruled', 'tutor', 'calm'],
    tokens: {
      'color.background': '#f6f6fb',
      'color.surface-alt': '#ebebf6',
      'color.text': '#25294a',
      'color.muted': '#565b7c',
      'color.brand': '#424c78',
      'color.brand-strong': '#2d355c',
      'color.accent': '#f3d06b',
      'color.on-accent': '#25294a',
      'color.inverse': '#262b4b',
      'color.on-inverse': '#f3f3fb',
      'color.border': '#cfd0e4',
      'color.opening': '#d9daf0',
      'color.on-opening': '#25294a',
      'color.on-opening-muted': '#484d70',
      'color.on-board': '#25294a',
      'color.on-board-muted': '#565b7c',
      'color.board-link': brand,
      'color.board-action': brand,
      'color.board-action-hover': brandStrong,
      'color.strip': brand,
      'color.on-strip': onBrand,
      'color.on-strip-muted': '#dde0f4',
      'color.strip-rule': '#6b749f',
      'color.closing': '#d9daf0',
      'color.on-closing': '#25294a',
      'color.on-closing-muted': '#484d70',
      'color.closing-action': brand,
      'color.on-closing-action': onBrand,
      // The opening has a ground of its own here, so the section after it keeps its full room.
      'space.after-intro': 'clamp(2.75rem, 1.75rem + 3.4vw, 4.5rem)',
      'color.header': '#d9daf0',
      'color.on-header': '#25294a',
      'color.header-mark': brand,
      'color.header-action': brand,
      'color.header-rule': '#b9bbdb',
      'font.display': SOURCE_SANS,
      ...voice({ display: 650, title: 620 }, '-0.026em', { 'text.display': 'clamp(2.25rem, 1.4rem + 3.1vw, 3.875rem)' }),
      'radius.sm': '2px',
      'radius.md': '3px',
      'radius.lg': '4px',
      'radius.board': '4px',
      'radius.button': '3px'
    }
  })
];

/** Every token any variation sets, at Pavilion's own value: what a variation that leaves one out goes back to. */
const RESET = Object.fromEntries(
  [...new Set(VARIATIONS.flatMap((v) => Object.keys(v.tokens)))].map((id) => [id, PAVILION_TOKENS.find((t) => t.id === id)!.value])
);

export const PAVILION_VARIATIONS: StyleVariation[] = VARIATIONS.map((v) => ({ ...v, tokens: { ...RESET, ...v.tokens } }));
