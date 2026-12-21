/* Purlin's tokens: a chalk canvas, an evergreen sign, an amber highlight, heavy sign lettering and squared geometry. */
import type { TokenDef } from '@shared/types';
import { ARCHIVO, SOURCE_SANS } from './fonts';

const display = { token: 'font.display' };
const body = { token: 'font.body' };

export const PURLIN_TOKENS: TokenDef[] = [
  // Colors
  { id: 'color.background', label: 'Background', group: 'color', value: '#eff1ea' },
  { id: 'color.surface', label: 'Cards and panels', group: 'color', value: '#fcfdf9' },
  { id: 'color.surface-alt', label: 'Alternate background', group: 'color', value: '#e0e5d9' },
  { id: 'color.text', label: 'Primary text', group: 'color', value: '#13211d' },
  { id: 'color.muted', label: 'Muted text', group: 'color', value: '#45544d' },
  { id: 'color.brand', label: 'Brand', group: 'color', value: '#174e40' },
  { id: 'color.brand-strong', label: 'Brand (strong)', group: 'color', value: '#0f382d' },
  { id: 'color.on-brand', label: 'Text on brand color', group: 'color', value: '#ffffff' },
  { id: 'color.accent', label: 'Accent', group: 'color', value: '#f7b52c' },
  { id: 'color.inverse', label: 'Dark sections', group: 'color', value: '#0e1d19' },
  { id: 'color.on-inverse', label: 'Text on dark sections', group: 'color', value: '#f1f4ec' },
  { id: 'color.border', label: 'Border', group: 'color', value: '#c3ccbf' },
  // Purlin's own: the sign (the opening's ground, its ink and its filled action) and the ink on the highlight. A look can
  // paint the sign without moving the brand colour; until one does, the sign and the job sheet's marks follow Brand.
  // Components read each with a core token as its fallback.
  { id: 'color.sign', label: 'Sign', group: 'color', value: { token: 'color.brand' }, description: 'The ground of the opening sign at the top of a page.' },
  { id: 'color.on-sign', label: 'Text on the sign', group: 'color', value: '#f6f8f1' },
  { id: 'color.sign-action', label: 'Sign button', group: 'color', value: '#f7b52c', description: 'The filled button on the sign, and its small label.' },
  { id: 'color.on-sign-action', label: 'Sign button text', group: 'color', value: '#13211d' },
  { id: 'color.call', label: 'Phone tab', group: 'color', value: '#f7b52c', description: 'The tab at the top of every page that holds the phone number.' },
  { id: 'color.on-call', label: 'Text on the phone tab', group: 'color', value: '#13211d' },
  { id: 'color.brand-mark', label: 'Mark on brand sections', group: 'color', value: '#f7b52c', description: 'The small square that starts a label on the brand color.' },
  { id: 'color.sign-mark', label: 'Sign mark', group: 'color', value: '#f7b52c', description: 'The small square that starts the label on the opening sign.' },
  { id: 'color.sheet', label: 'Job sheet', group: 'color', value: '#fcfdf9', description: 'The strip of services that closes the opening sign.' },
  { id: 'color.on-sheet', label: 'Text on the job sheet', group: 'color', value: '#13211d' },
  { id: 'color.sheet-mark', label: 'Job sheet marks', group: 'color', value: { token: 'color.brand' }, description: 'The squared marks that start each service on the strip.' },
  { id: 'color.on-accent', label: 'Text on the accent', group: 'color', value: '#13211d', description: 'The ink on the highlight: the phone number at the top of every page, and the squared keys.' },
  { id: 'color.focus', label: 'Keyboard focus outline', group: 'color', value: '#1d5fd0' },
  { id: 'color.error', label: 'Errors', group: 'color', value: '#b3261e' },
  { id: 'color.error-on-inverse', label: 'Errors on dark sections', group: 'color', value: '#ff9a90' },
  // The secondary (outlined) button: its text follows the text around it, and its edge is a softer shade of that text,
  // until a site gives them colours of their own. On dark and brand grounds it always follows the text there.
  {
    id: 'color.button-secondary',
    label: 'Secondary button',
    group: 'color',
    value: 'currentColor',
    description: 'The text of every secondary (outlined) button. Follows the text around it until it is given a color.'
  },
  {
    id: 'color.button-secondary-edge',
    label: 'Secondary button edge',
    group: 'color',
    value: 'color-mix(in srgb, currentColor 52%, transparent)',
    description: "The edge of every secondary button. A softer shade of the button's text until it is given a color."
  },

  // Font families
  { id: 'font.body', label: 'Body font', group: 'font', value: SOURCE_SANS.stack },
  { id: 'font.display', label: 'Display font', group: 'font', value: ARCHIVO.stack },

  // Text styles
  { id: 'text.display', label: 'Display', group: 'text', value: { family: display, size: 'clamp(2.7rem, 1.78rem + 4.1vw, 5.5rem)', lineHeight: '0.98', weight: 800, tracking: '-0.022em' } },
  { id: 'text.h1', label: 'Heading 1', group: 'text', value: { family: display, size: 'clamp(2.4rem, 1.7rem + 3.1vw, 4.4rem)', lineHeight: '1', weight: 800, tracking: '-0.02em' } },
  { id: 'text.h2', label: 'Heading 2', group: 'text', value: { family: display, size: 'clamp(2rem, 1.55rem + 1.9vw, 3.1rem)', lineHeight: '1.03', weight: 800, tracking: '-0.018em' } },
  { id: 'text.h3', label: 'Heading 3', group: 'text', value: { family: display, size: 'clamp(1.3rem, 1.2rem + 0.4vw, 1.5rem)', lineHeight: '1.15', weight: 740, tracking: '-0.008em' } },
  // A subheading inside text (posts, text blocks): a step above the text around it, so its size is in em, and its
  // font, leading, spacing and case are the surrounding text's until a site sets its own.
  {
    id: 'text.h4',
    label: 'Heading 4',
    group: 'text',
    value: { family: 'inherit', size: '1.05em', lineHeight: 'inherit', weight: 600, tracking: 'inherit', transform: 'inherit' }
  },
  { id: 'text.lead', label: 'Lead', group: 'text', value: { family: body, size: 'clamp(1.15rem, 1.08rem + 0.3vw, 1.3125rem)', lineHeight: '1.45', weight: 400, tracking: '0em' } },
  { id: 'text.body', label: 'Body', group: 'text', value: { family: body, size: 'clamp(1.0625rem, 1.03rem + 0.15vw, 1.125rem)', lineHeight: '1.5', weight: 400, tracking: '0em' } },
  { id: 'text.small', label: 'Small', group: 'text', value: { family: body, size: '0.95rem', lineHeight: '1.4', weight: 400, tracking: '0em' } },
  { id: 'text.eyebrow', label: 'Eyebrow', group: 'text', value: { family: display, size: '0.82rem', lineHeight: '1.3', weight: 700, tracking: '0.07em', transform: 'uppercase' } },
  { id: 'text.stat', label: 'Statistic', group: 'text', value: { family: display, size: 'clamp(2.8rem, 2rem + 2.8vw, 4.4rem)', lineHeight: '0.95', weight: 800, tracking: '-0.025em' } },
  {
    id: 'text.button',
    label: 'Button label',
    group: 'text',
    value: { family: display, size: '1.0625rem', lineHeight: '1.2', weight: 740, tracking: '0em', transform: 'none' },
    description: "The label of every button the theme draws. Its size sets the button's size too: the padding is in em."
  },

  // Spacing
  { id: 'space.2xs', label: '2XS', group: 'space', value: '4px' },
  { id: 'space.xs', label: 'XS', group: 'space', value: '8px' },
  { id: 'space.sm', label: 'Small', group: 'space', value: '12px' },
  { id: 'space.md', label: 'Medium', group: 'space', value: '16px' },
  { id: 'space.lg', label: 'Large', group: 'space', value: '24px' },
  { id: 'space.xl', label: 'XL', group: 'space', value: '32px' },
  { id: 'space.2xl', label: '2XL', group: 'space', value: '48px' },
  { id: 'space.3xl', label: '3XL', group: 'space', value: '72px' },
  { id: 'space.section', label: 'Section', group: 'space', value: 'clamp(2.75rem, 1.7rem + 3.6vw, 5rem)' },

  // Containers
  { id: 'container.reading', label: 'Reading width', group: 'container', value: '720px' },
  { id: 'container.content', label: 'Content width', group: 'container', value: '1200px' },
  { id: 'container.gutter', label: 'Page gutter', group: 'container', value: 'clamp(1rem, 0.55rem + 2vw, 2.5rem)' },

  // The site grid: the columns and the space between them that sections lay out on and Studio's column grid
  // shows. Studio has no group of its own for them yet, so the count sits with the page widths and the gutter
  // with the spacing sizes (docs/studio-gaps.md). The count is the desktop one: a section that lays out on it narrows
  // it on tablet and phone itself, so no breakpoint rule ever overrides a site's own count.
  {
    id: 'grid.columns',
    label: 'Grid columns',
    group: 'container',
    value: '12',
    description: 'How many columns sections lay out on at desktop width. Sections use fewer on tablets and phones.'
  },
  {
    id: 'grid.gutter',
    label: 'Grid gutter',
    group: 'space',
    value: { token: 'space.lg' },
    description: 'The space between grid columns. Follows Large spacing until it is given a value of its own.'
  },

  // Radii
  { id: 'container.display-lettering', label: 'Headline letter width', group: 'container', value: '86%', description: 'How condensed or wide the headlines are, from 62% to 125%, in a font that has widths.' },
  { id: 'container.label-lettering', label: 'Label letter width', group: 'container', value: '93%', description: 'The same for small headings, labels and buttons.' },
  { id: 'radius.sm', label: 'Small', group: 'radius', value: '2px' },
  { id: 'radius.md', label: 'Medium', group: 'radius', value: '2px' },
  { id: 'radius.lg', label: 'Large', group: 'radius', value: '2px' },
  { id: 'radius.pill', label: 'Pill', group: 'radius', value: '999px' },
  {
    id: 'radius.button',
    label: 'Button corners',
    group: 'radius',
    value: { token: 'radius.md' },
    description: 'The corners of every button the theme draws. Follows Medium until it is given a value of its own.'
  },
  {
    id: 'space.button-secondary-edge',
    label: 'Secondary button edge width',
    group: 'space',
    value: '1.5px',
    description: 'How thick the edge of every secondary button is. The button keeps its size: its padding gives way.'
  },

  // Borders and shadows
  { id: 'border.default', label: 'Standard border', group: 'border', value: '1px solid var(--so-color-border)' },
  { id: 'border.strong', label: 'Strong border', group: 'border', value: '1px solid var(--so-color-text)' },
  { id: 'shadow.sm', label: 'Small', group: 'shadow', value: '0 1px 2px rgb(23 35 38 / 0.08), 0 1px 1px rgb(23 35 38 / 0.05)' },
  { id: 'shadow.md', label: 'Medium', group: 'shadow', value: '0 12px 28px -14px rgb(23 35 38 / 0.28), 0 2px 5px rgb(23 35 38 / 0.07)' },
  { id: 'shadow.lg', label: 'Large', group: 'shadow', value: '0 28px 56px -22px rgb(23 35 38 / 0.36), 0 8px 18px -8px rgb(23 35 38 / 0.14)' }
];
