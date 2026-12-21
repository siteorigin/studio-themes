import type { ContrastPair } from '@shared/contrast';

/**
 * The colours Stator’s stylesheet and components set against each other, checked against base.css.ts:
 * a primary button is Text on brand on Brand (Brand (strong) on hover); a light button, used on brand
 * panels, reverses them and hovers to a mix of the two; brand-coloured links and text buttons sit straight
 * on the page, cards and alternate sections; text sits on the same three; dark sections set Text on dark
 * sections and the accent on Dark sections. The keyboard focus outline is drawn in the focus colour on the three
 * light grounds; on dark and brand ones it takes their text colour instead, as do links, text buttons and check
 * marks there, and a primary button there reverses: Dark sections on Text on dark sections, hovering to a mix of
 * the two. Its fill lands on the section, not the page, hence the varying ground. A form's error messages, and the
 * edges of the fields to put right, are drawn in Errors on the three light grounds and in Errors on dark sections
 * in dark ones; an edge needs 3:1, as a focus outline does.
 */
/** The two tints behind callouts (components/block.callout). */
const calloutDark = { mix: ['color.on-inverse', 7, 'color.inverse'] as [string, number, string] };
const calloutTint = { mix: ['color.brand', 6, 'color.surface'] as [string, number, string] };

const grounds: Array<[token: string, label: string]> = [
  ['color.background', 'the page'],
  ['color.surface', 'cards and panels'],
  ['color.surface-alt', 'alternate sections']
];

export const STATOR_CONTRAST_PAIRS: ContrastPair[] = [
  { id: 'button', use: 'Button text', fg: 'color.on-brand', bg: 'color.brand', state: 'rest', group: 'button' },
  { id: 'button-hover', use: 'Button text on hover', fg: 'color.on-brand', bg: 'color.brand-strong', state: 'hover', group: 'button' },
  { id: 'light-button', use: 'Light button text', fg: 'color.brand-strong', bg: 'color.on-brand', state: 'rest', group: 'light-button', fixable: false, varyingGround: true },
  { id: 'light-button-hover', use: 'Light button text on hover', fg: 'color.brand-strong', bg: { mix: ['color.on-brand', 88, 'color.brand'] }, state: 'hover', group: 'light-button', fixable: false, varyingGround: true },
  ...grounds.map(([bg, label]): ContrastPair => ({ id: `brand-text-${bg.slice(6)}`, use: `Brand-colored links on ${label}`, fg: 'color.brand', bg, state: 'rest', group: 'brand-text', fixable: false })),
  // The secondary button: its text at rest and over its hover tint, and its edge (3:1, as a field's edge), on the three
  // light grounds. Untouched its text is the text around it (Primary text on these grounds) and its edge a shade of its
  // text, which Studio measures as such (BUTTON_INK in its contrast.ts). On dark and brand grounds they follow the
  // text there.
  ...grounds.map(([bg, label]): ContrastPair => ({ id: `secondary-button-${bg.slice(6)}`, use: `Secondary button text on ${label}`, fg: 'color.button-secondary', bg, state: 'rest', group: 'secondary-button' })),
  ...grounds.map(([bg, label]): ContrastPair => ({ id: `secondary-button-hover-${bg.slice(6)}`, use: `Secondary button text on hover on ${label}`, fg: 'color.button-secondary', bg: { mix: ['color.button-secondary', 6, bg] }, state: 'hover', group: 'secondary-button' })),
  ...grounds.map(([bg, label]): ContrastPair => ({ id: `secondary-button-edge-${bg.slice(6)}`, use: `Secondary button edges on ${label}`, fg: 'color.button-secondary-edge', bg, state: 'rest', group: 'secondary-button-edge', fixable: false, min: 3 })),
  ...grounds.map(([bg, label]): ContrastPair => ({ id: `text-${bg.slice(6)}`, use: `Text on ${label}`, fg: 'color.text', bg, state: 'rest', group: 'text' })),
  ...grounds.map(([bg, label]): ContrastPair => ({ id: `muted-${bg.slice(6)}`, use: `Muted text on ${label}`, fg: 'color.muted', bg, state: 'rest', group: 'muted' })),
  ...grounds.map(([bg, label]): ContrastPair => ({ id: `focus-${bg.slice(6)}`, use: `Keyboard focus outline on ${label}`, fg: 'color.focus', bg, state: 'rest', group: 'focus', fixable: false, min: 3 })),
  ...grounds.map(([bg, label]): ContrastPair => ({ id: `error-${bg.slice(6)}`, use: `Error messages on ${label}`, fg: 'color.error', bg, state: 'rest', group: 'error', fixable: false })),
  ...grounds.map(([bg, label]): ContrastPair => ({ id: `error-edge-${bg.slice(6)}`, use: `Edges of fields to put right on ${label}`, fg: 'color.error', bg, state: 'rest', group: 'error-edge', fixable: false, min: 3 })),
  { id: 'dark-error', use: 'Error messages in dark sections', fg: 'color.error-on-inverse', bg: 'color.inverse', state: 'rest', group: 'dark-error', fixable: false },
  { id: 'dark-error-edge', use: 'Edges of fields to put right in dark sections', fg: 'color.error-on-inverse', bg: 'color.inverse', state: 'rest', group: 'dark-error-edge', fixable: false, min: 3 },
  { id: 'dark-text', use: 'Text in dark sections', fg: 'color.on-inverse', bg: 'color.inverse', state: 'rest', group: 'dark-text' },
  { id: 'dark-button', use: 'Button text in dark sections', fg: 'color.inverse', bg: 'color.on-inverse', state: 'rest', group: 'dark-button', fixable: false, varyingGround: true },
  { id: 'dark-button-hover', use: 'Button text in dark sections on hover', fg: 'color.inverse', bg: { mix: ['color.on-inverse', 88, 'color.inverse'] }, state: 'hover', group: 'dark-button', fixable: false, varyingGround: true },
  { id: 'dark-accent', use: 'Accent labels in dark sections', fg: 'color.accent', bg: 'color.inverse', state: 'rest', group: 'dark-accent', fixable: false },
  // The ink around a control is also its focus ring. Stage actions have a fill of their own, which needs to
  // stand out from the stage even on looks where the fill and the text are different colours.
  { id: 'focus-dark', use: 'Keyboard focus outline in dark sections', fg: 'color.on-inverse', bg: 'color.inverse', state: 'rest', group: 'focus', fixable: false, min: 3 },
  { id: 'focus-brand', use: 'Keyboard focus outline on brand panels', fg: 'color.on-brand', bg: 'color.brand', state: 'rest', group: 'focus', fixable: false, min: 3 },
  { id: 'focus-stage', use: 'Keyboard focus outline on stage output', fg: 'color.on-stage', bg: 'color.stage', state: 'rest', group: 'focus', fixable: false, min: 3 },
  { id: 'stage-action-edge', use: 'Button fill and focus outline on the product stage', fg: 'color.stage-action', bg: 'color.stage', state: 'rest', group: 'stage-action-edge', fixable: false, min: 3 },
  { id: 'stage-action-edge-hover', use: 'Button fill on hover on the product stage', fg: 'color.stage-action', bg: 'color.stage', opacity: 0.88, state: 'hover', group: 'stage-action-edge', fixable: false, min: 3 },
  { id: 'focus-stage-line', use: 'Keyboard focus outline across a stage ring', fg: 'color.stage-action', bg: 'color.stage-line', state: 'rest', group: 'focus', fixable: false, min: 3 },
  { id: 'stage-text-line', use: 'Text across a stage ring', fg: 'color.on-stage', bg: 'color.stage-line', state: 'rest', group: 'stage', fixable: false },
  // A ring is a hairline of its own shade crossing behind words whose ground, the stage, stage-text-soft holds at 4.5.
  // Every look ships at 4.5 across it too. Owners are asked for 4: at 4.5, with the stage following Brand, no palette
  // could be made from most reds.
  { id: 'stage-text-soft-line', use: 'Supporting text across a stage ring', fg: 'color.stage-line', bg: { mix: ['color.on-stage', 84, 'color.stage'] }, state: 'rest', group: 'stage', fixable: false, min: 4 },
  // The product stage, marked words, and pending states in a command's output.
  { id: 'stage-soft-caption', use: 'Screen captions on the soft product stage', fg: 'color.text', bg: 'color.stage-soft', state: 'rest', group: 'text', fixable: false },
  { id: 'stage-text', use: 'Text on the product stage', fg: 'color.on-stage', bg: 'color.stage', state: 'rest', group: 'stage' },
  { id: 'stage-text-soft', use: 'Supporting text on the product stage', fg: 'color.stage', bg: { mix: ['color.on-stage', 84, 'color.stage'] }, state: 'rest', group: 'stage', fixable: false },
  { id: 'highlight-text', use: 'Words marked by the highlighter', fg: 'color.text', bg: 'color.highlight', state: 'rest', group: 'highlight', fixable: false },
  { id: 'stage-mark', use: 'A marked title on the product stage', fg: 'color.on-stage', bg: { mix: ['color.on-stage', 20, 'color.stage'] }, state: 'rest', group: 'stage', fixable: false },
  { id: 'dark-mark', use: 'A marked title in dark sections', fg: 'color.on-inverse', bg: { mix: ['color.on-inverse', 20, 'color.inverse'] }, state: 'rest', group: 'dark-text', fixable: false },
  { id: 'stage-button', use: 'Button text on the product stage', fg: 'color.on-stage-action', bg: 'color.stage-action', state: 'rest', group: 'stage-button', varyingGround: true },
  { id: 'stage-button-hover', use: 'Button text on the product stage on hover', fg: 'color.on-stage-action', bg: { mix: ['color.stage-action', 88, 'color.stage'] }, state: 'hover', group: 'stage-button', fixable: false, varyingGround: true },
  { id: 'dark-wait', use: 'Pending states in dark sections', fg: 'color.wait-on-inverse', bg: 'color.inverse', state: 'rest', group: 'dark-wait', fixable: false },
  { id: 'callout-dark-text', use: 'Text in dark callouts', fg: 'color.on-inverse', bg: calloutDark, state: 'rest', group: 'dark-text', fixable: false },
  { id: 'callout-dark-accent', use: 'Icons and eyebrows in dark callouts', fg: 'color.accent', bg: calloutDark, state: 'rest', group: 'dark-accent', fixable: false },
  { id: 'callout-text', use: 'Text in callout boxes', fg: 'color.text', bg: calloutTint, state: 'rest', group: 'text' },
  { id: 'callout-muted', use: 'Muted text in callout boxes', fg: 'color.muted', bg: calloutTint, state: 'rest', group: 'muted' },
  { id: 'callout-brand', use: 'Brand-colored icons and eyebrows in callout boxes', fg: 'color.brand', bg: calloutTint, state: 'rest', group: 'brand-text', fixable: false },
  { id: 'callout-focus', use: 'Keyboard focus outline in callout boxes', fg: 'color.focus', bg: calloutTint, state: 'rest', group: 'focus', fixable: false, min: 3 }
];
