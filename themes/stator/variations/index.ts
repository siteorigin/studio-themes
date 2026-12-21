/**
 * Stator's style variations: the same product stage built out of other materials, chosen in Site styles. The theme's
 * own values are a look of their own (Sora on periwinkle, an electric blue stage); Clear is a sharp white technical
 * page, Midnight a spacious navy room, Neutral a dense grey manual, Marker white paper with a highlighter
 * yellow stage, Field a green, rounded look for an app and Console a
 * near-black terminal with monospaced headings. Each sets only Stator's own tokens, and every
 * pair in contrast.ts still reads in each.
 *
 * Applying a variation sets its tokens over the site's current values, so one chosen after another would keep what
 * the first set and the second leaves out. Each variation is therefore completed with Stator's own value for every
 * token any of them sets.
 */
import type { StyleVariation } from '@catalogue/content';
import { styleVariation } from '@catalogue/content-dsl';
import { STATOR_TOKENS } from '../tokens';

const INTER = "'Inter Variable', 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif";
const PLEX = "'IBM Plex Sans Variable', 'IBM Plex Sans', system-ui, -apple-system, 'Segoe UI', sans-serif";
const DM = "'DM Sans Variable', 'DM Sans', system-ui, -apple-system, 'Segoe UI', sans-serif";
const MONO = "'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, Consolas, monospace";
const NO_SHADOW = '0 0 0 0 transparent';
const display = { token: 'font.display' };

/** What a look paints in its brand, and the words on it: these follow the site's Brand, so a new one repaints them too. */
const brand = { token: 'color.brand' };
const brandStrong = { token: 'color.brand-strong' };
const onBrand = { token: 'color.on-brand' };

/** A look's three heading sizes and its figures, in its own weight and tracking. */
const headings = (weight: number, tracking: string, sizes: { display: string; h1: string; h2: string; stat: string }, lineHeight = '1.08') => ({
  'text.display': { family: display, size: sizes.display, lineHeight, weight, tracking },
  'text.h1': { family: display, size: sizes.h1, lineHeight: '1.1', weight, tracking },
  'text.h2': { family: display, size: sizes.h2, lineHeight: '1.14', weight, tracking },
  'text.stat': { family: display, size: sizes.stat, lineHeight: '1', weight, tracking }
});

const VARIATIONS: StyleVariation[] = [
  styleVariation({
    id: 'clear',
    name: 'Clear',
    description: 'Light: a sharp white technical page in Inter, with thin blue-grey frames, small square corners, almost no shadows and a pale ruled stage.',
    tags: ['light', 'white', 'blue', 'sharp', 'saas'],
    tokens: {
      'color.background': '#ffffff',
      'color.surface': '#ffffff',
      'color.surface-alt': '#f1f5fb',
      'color.text': '#0c1a33',
      'color.muted': '#50607a',
      'color.brand': '#173aa4',
      'color.brand-strong': '#102a7a',
      'color.inverse': '#0c1a33',
      'color.on-inverse': '#f4f7fc',
      'color.border': '#c9d4e6',
      'color.focus': '#173aa4',
      'color.stage': '#dfe8f7',
      'color.on-stage': '#0c1a33',
      'color.stage-action': brand,
      'color.on-stage-action': onBrand,
      'color.stage-line': '#c3d1ea',
      'color.stage-soft': '#eef3fb',
      'color.stage-soft-line': '#dbe4f3',
      'color.highlight': '#bcd2fa',
      'color.frame-edge': '#9fb1d1',
      'font.display': INTER,
      ...headings(650, '-0.045em', { display: 'clamp(2.5rem, 1.6rem + 3.8vw, 4.875rem)', h1: 'clamp(2.25rem, 1.5rem + 2.9vw, 3.75rem)', h2: 'clamp(1.75rem, 1.2rem + 2vw, 2.75rem)', stat: 'clamp(2.25rem, 1.7rem + 2.2vw, 3.5rem)' }, '1.02'),
      'space.lg': '20px',
      'space.stage-inset': 'clamp(0.75rem, 0.4rem + 1.2vw, 1.25rem)',
      'space.stage-ring': '40px',
      'radius.sm': '2px',
      'radius.md': '4px',
      'radius.lg': '4px',
      'radius.frame': '4px',
      'radius.button': '4px',
      'shadow.sm': NO_SHADOW,
      'shadow.md': NO_SHADOW,
      'shadow.lg': '0 0 0 1px rgb(12 26 51 / 0.08), 0 16px 40px -16px rgb(12 26 51 / 0.3)',
      'shadow.frame': NO_SHADOW
    }
  }),
  styleVariation({
    id: 'midnight',
    name: 'Midnight',
    description: 'Dark: a spacious navy room with a deep blue stage, softly rounded frames with a lit edge, pale blue actions and light Sora headings.',
    tags: ['dark', 'night', 'blue', 'developer'],
    tokens: {
      // Three grounds a step apart that the eye can see: page, banded section, raised frame. The inverse band sits
      // below the page, so the closing band still reads as the one dark band on an already dark site.
      'color.background': '#091327',
      'color.surface': '#1a2a4b',
      'color.surface-alt': '#101e3b',
      'color.text': '#eaf1ff',
      'color.muted': '#a3b4d3',
      'color.brand': '#94bdff',
      'color.brand-strong': '#bcd6ff',
      'color.on-brand': '#091327',
      'color.accent': '#7be8c6',
      'color.inverse': '#040915',
      'color.on-inverse': '#eef4ff',
      'color.border': '#2c3f66',
      'color.focus': '#94bdff',
      'color.error': '#ff9a91',
      'color.error-on-inverse': '#ff9a91',
      'color.stage': '#14295a',
      'color.on-stage': '#f1f6ff',
      'color.stage-action': brand,
      'color.on-stage-action': onBrand,
      'color.stage-line': '#20397a',
      'color.stage-soft': '#132348',
      'color.stage-soft-line': '#1b2f5e',
      'color.highlight': '#2f56ad',
      'color.frame-edge': '#4a659c',
      'picture.light': '0.9',
      ...headings(550, '-0.035em', { display: 'clamp(2.375rem, 1.6rem + 3.4vw, 4.5rem)', h1: 'clamp(2.125rem, 1.5rem + 2.6vw, 3.5rem)', h2: 'clamp(1.75rem, 1.25rem + 1.8vw, 2.625rem)', stat: 'clamp(2.25rem, 1.7rem + 2vw, 3.25rem)' }),
      'space.section': 'clamp(3.5rem, 2rem + 6vw, 7rem)',
      'space.stage-inset': 'clamp(1rem, 0.4rem + 2.6vw, 2.5rem)',
      'space.stage-ring': '112px',
      'radius.md': '12px',
      'radius.lg': '16px',
      'radius.frame': '16px',
      'radius.button': '10px',
      'shadow.sm': '0 0 0 1px rgb(255 255 255 / 0.06), 0 1px 2px rgb(0 0 0 / 0.4)',
      'shadow.md': '0 0 0 1px rgb(255 255 255 / 0.07), inset 0 1px 0 rgb(255 255 255 / 0.05), 0 12px 28px -12px rgb(0 0 0 / 0.6)',
      'shadow.lg': '0 0 0 1px rgb(255 255 255 / 0.08), inset 0 1px 0 rgb(255 255 255 / 0.06), 0 32px 60px -20px rgb(0 0 0 / 0.7)',
      'shadow.frame': '0 0 0 6px rgb(148 189 255 / 0.1), 0 32px 64px -24px rgb(0 0 0 / 0.7)'
    }
  }),
  styleVariation({
    id: 'neutral',
    name: 'Neutral',
    description: 'Light: a dense technical manual in IBM Plex Sans, fog grey with a graphite stage, petrol actions and square code panels.',
    tags: ['grey', 'graphite', 'petrol', 'manual', 'developer', 'technical'],
    tokens: {
      'color.background': '#e0e4e4',
      'color.surface': '#f8f9f9',
      'color.surface-alt': '#d2d8d8',
      'color.text': '#161c1c',
      'color.muted': '#465252',
      'color.brand': '#085b51',
      'color.brand-strong': '#05443c',
      'color.accent': '#7fe0cd',
      'color.inverse': '#1a2121',
      'color.on-inverse': '#eef2f1',
      'color.border': '#b3bdbc',
      'color.focus': '#085b51',
      'color.error': '#a31f15',
      'color.stage': '#1f2828',
      'color.on-stage': '#eef2f1',
      'color.stage-action': '#7fe0cd',
      'color.on-stage-action': '#0d2522',
      'color.stage-line': '#2d3838',
      'color.stage-soft': '#c2caca',
      'color.stage-soft-line': '#b3bcbc',
      'color.highlight': '#9ad3c9',
      'color.frame-edge': '#95a2a1',
      'font.body': PLEX,
      'font.display': PLEX,
      ...headings(600, '-0.03em', { display: 'clamp(2.5rem, 1.6rem + 3.8vw, 4.75rem)', h1: 'clamp(2.125rem, 1.5rem + 2.6vw, 3.375rem)', h2: 'clamp(1.75rem, 1.25rem + 1.7vw, 2.5rem)', stat: 'clamp(2.25rem, 1.7rem + 2vw, 3.25rem)' }, '1.02'),
      'space.section': 'clamp(2.75rem, 1.75rem + 4.2vw, 5rem)',
      'space.stage-inset': 'clamp(0.75rem, 0.4rem + 1.4vw, 1.5rem)',
      'space.stage-ring': '48px',
      'radius.sm': '2px',
      'radius.md': '4px',
      'radius.lg': '4px',
      'radius.frame': '4px',
      'radius.button': '4px',
      'shadow.sm': NO_SHADOW,
      'shadow.md': '0 1px 2px rgb(22 28 28 / 0.1), 0 8px 18px -12px rgb(22 28 28 / 0.3)',
      'shadow.lg': '0 2px 4px rgb(22 28 28 / 0.06), 0 24px 48px -20px rgb(22 28 28 / 0.34)',
      'shadow.frame': NO_SHADOW
    }
  }),
  styleVariation({
    id: 'marker',
    name: 'Marker',
    description: 'Light: white paper and black ink in tightly set Inter, square edges, and a highlighter yellow stage, for tools that work on words.',
    tags: ['white', 'black', 'yellow', 'highlighter', 'sharp', 'writing', 'ai'],
    tokens: {
      'picture.lost': '2',
      'color.background': '#ffffff',
      'color.surface': '#ffffff',
      'color.surface-alt': '#f5f4ee',
      'color.text': '#141414',
      'color.muted': '#5c5b55',
      'color.brand': '#141414',
      'color.brand-strong': '#33322e',
      'color.accent': '#ffd836',
      'color.inverse': '#141414',
      'color.on-inverse': '#faf9f4',
      'color.border': '#d9d7cc',
      'color.focus': '#141414',
      'color.stage': '#ffd836',
      'color.on-stage': '#141414',
      'color.stage-action': brand,
      'color.on-stage-action': onBrand,
      'color.stage-line': '#ffd836',
      'color.stage-soft': '#fff0ab',
      'color.stage-soft-line': '#fbe48a',
      'color.highlight': '#ffd836',
      'color.frame-edge': '#141414',
      'font.display': INTER,
      'text.eyebrow': { family: 'var(--so-font-body)', size: '0.9375rem', lineHeight: '1.35', weight: 600, tracking: '-0.01em', transform: 'none' },
      ...headings(700, '-0.055em', { display: 'clamp(2.75rem, 1.7rem + 4.4vw, 5.25rem)', h1: 'clamp(2.375rem, 1.6rem + 3vw, 4rem)', h2: 'clamp(1.875rem, 1.3rem + 2.1vw, 2.875rem)', stat: 'clamp(2.25rem, 1.7rem + 2.2vw, 3.5rem)' }, '0.98'),
      'space.stage-ring': '1200px',
      'radius.sm': '0px',
      'radius.md': '2px',
      'radius.lg': '2px',
      'radius.frame': '0px',
      'radius.button': '2px',
      'shadow.sm': NO_SHADOW,
      'shadow.md': '0 0 0 1px rgb(20 20 20 / 0.06), 0 12px 28px -14px rgb(20 20 20 / 0.28)',
      'shadow.lg': '0 0 0 1px rgb(20 20 20 / 0.08), 0 24px 48px -16px rgb(20 20 20 / 0.34)',
      'shadow.frame': '0 0 0 0 transparent'
    }
  }),
  styleVariation({
    id: 'field',
    name: 'Field',
    description: 'Light with a saturated forest green stage: friendly DM Sans headings, pill buttons in trail orange and generously rounded frames, for an app people take outdoors.',
    tags: ['green', 'forest', 'orange', 'rounded', 'friendly', 'app', 'mobile'],
    tokens: {
      'picture.lost': '3',
      'color.background': '#f3f7ea',
      'color.surface': '#ffffff',
      'color.surface-alt': '#e3eed3',
      'color.text': '#0f2a1d',
      'color.muted': '#4a6152',
      'color.brand': '#17603d',
      'color.brand-strong': '#0e4a2d',
      'color.accent': '#ffa263',
      'color.inverse': '#0c2519',
      'color.on-inverse': '#f3f9ec',
      'color.border': '#c8d8b8',
      'color.focus': '#17603d',
      'color.stage': '#14573a',
      'color.on-stage': '#f6fbea',
      'color.stage-action': '#ffa263',
      'color.on-stage-action': '#0f2a1d',
      'color.stage-line': '#216a49',
      'color.stage-soft': '#cfe3ae',
      'color.stage-soft-line': '#bfd79a',
      'color.highlight': '#b6d488',
      'color.frame-edge': '#b3c99c',
      'font.display': DM,
      'text.eyebrow': { family: 'var(--so-font-body)', size: '0.9375rem', lineHeight: '1.35', weight: 600, tracking: '0', transform: 'none' },
      ...headings(700, '-0.05em', { display: 'clamp(2.75rem, 1.7rem + 4.6vw, 5.5rem)', h1: 'clamp(2.375rem, 1.6rem + 3.1vw, 4rem)', h2: 'clamp(1.875rem, 1.3rem + 2.2vw, 3rem)', stat: 'clamp(2.25rem, 1.7rem + 2.2vw, 3.5rem)' }, '0.98'),
      'space.stage-ring': '96px',
      'radius.sm': '8px',
      'radius.md': '16px',
      'radius.lg': '24px',
      'radius.frame': '20px',
      'radius.button': '999px',
      'shadow.sm': '0 1px 2px rgb(15 42 29 / 0.08), 0 1px 1px rgb(15 42 29 / 0.04)',
      'shadow.md': '0 1px 1px rgb(15 42 29 / 0.04), 0 10px 24px -12px rgb(15 42 29 / 0.22), 0 2px 6px rgb(15 42 29 / 0.05)',
      'shadow.lg': '0 2px 4px rgb(15 42 29 / 0.05), 0 28px 56px -20px rgb(15 42 29 / 0.3), 0 10px 20px -10px rgb(15 42 29 / 0.12)',
      'shadow.frame': '0 2px 4px rgb(4 24 14 / 0.16), 0 32px 60px -18px rgb(4 24 14 / 0.5)'
    }
  }),
  styleVariation({
    id: 'console',
    name: 'Console',
    description: 'Dark: near-black and square, with headings in JetBrains Mono, hairline rules and one mint for the stage and actions, for tools that live in a terminal.',
    tags: ['dark', 'black', 'mint', 'monospace', 'terminal', 'developer', 'command line'],
    tokens: {
      'picture.lost': '4',
      'color.background': '#0b0d0f',
      'color.surface': '#15191c',
      'color.surface-alt': '#111518',
      'color.text': '#e8eef0',
      'color.muted': '#9ba8ae',
      'color.brand': '#5ff0b4',
      'color.brand-strong': '#b0f8dc',
      'color.on-brand': '#08130f',
      'color.accent': '#5ff0b4',
      'color.inverse': '#040506',
      'color.on-inverse': '#e8eef0',
      'color.border': '#2a3136',
      'color.focus': '#5ff0b4',
      'color.error': '#ff9a8f',
      'color.error-on-inverse': '#ff8f83',
      'color.wait-on-inverse': '#ffd479',
      'color.stage': brand,
      'color.on-stage': onBrand,
      'color.stage-action': onBrand,
      'color.on-stage-action': brandStrong,
      'color.stage-line': '#4fdca2',
      'color.stage-soft': '#161b1f',
      'color.stage-soft-line': '#20272c',
      'color.highlight': '#1c6a4a',
      'color.frame-edge': '#3c474e',
      'font.display': MONO,
      ...headings(500, '-0.06em', { display: 'clamp(2.125rem, 1.4rem + 3.3vw, 4.25rem)', h1: 'clamp(1.875rem, 1.35rem + 2.2vw, 3.125rem)', h2: 'clamp(1.5rem, 1.1rem + 1.6vw, 2.25rem)', stat: 'clamp(2rem, 1.5rem + 2vw, 3rem)' }),
      'space.section': 'clamp(3rem, 1.9rem + 4.6vw, 5.5rem)',
      'space.stage-ring': '28px',
      'space.stage-inset': 'clamp(0.75rem, 0.4rem + 1.4vw, 1.5rem)',
      'radius.sm': '0px',
      'radius.md': '0px',
      'radius.lg': '0px',
      'radius.frame': '0px',
      'radius.button': '0px',
      'shadow.sm': NO_SHADOW,
      'shadow.md': NO_SHADOW,
      'shadow.lg': '0 0 0 1px rgb(255 255 255 / 0.1), 0 32px 60px -20px rgb(0 0 0 / 0.8)',
      'shadow.frame': NO_SHADOW
    }
  })
];

/** Every token any variation sets, at Stator's own value: what a variation that leaves one out goes back to. */
const RESET = Object.fromEntries(
  [...new Set(VARIATIONS.flatMap((v) => Object.keys(v.tokens)))].map((id) => [id, STATOR_TOKENS.find((t) => t.id === id)!.value])
);

export const STATOR_VARIATIONS: StyleVariation[] = VARIATIONS.map((v) => ({ ...v, tokens: { ...RESET, ...v.tokens } }));
