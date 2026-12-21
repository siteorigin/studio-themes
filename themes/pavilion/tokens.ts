/* Pavilion's tokens: blue-green civic neutrals, marine blue, one lime date cue, Nunito Sans over Source Sans 3. Within the theme contract (shared/core-contract.ts). */
import type { TokenDef } from '@shared/types';

const display = { token: 'font.display' };
const body = { token: 'font.body' };

export const PAVILION_TOKENS: TokenDef[] = [
  // Colors
  { id: 'color.background', label: 'Background', group: 'color', value: '#e6efec' },
  { id: 'color.surface', label: 'Cards and panels', group: 'color', value: '#ffffff' },
  { id: 'color.surface-alt', label: 'Alternate background', group: 'color', value: '#f6f9f8' },
  { id: 'color.text', label: 'Primary text', group: 'color', value: '#12303f' },
  { id: 'color.muted', label: 'Muted text', group: 'color', value: '#45606d' },
  { id: 'color.brand', label: 'Brand', group: 'color', value: '#175576' },
  { id: 'color.brand-strong', label: 'Brand (strong)', group: 'color', value: '#0f3f5a' },
  { id: 'color.on-brand', label: 'Text on brand color', group: 'color', value: '#ffffff' },
  { id: 'color.accent', label: 'Highlight', group: 'color', value: '#d3ec6a' },
  { id: 'color.on-accent', label: 'Text on the highlight', group: 'color', value: '#12303f' },
  { id: 'color.inverse', label: 'Dark sections', group: 'color', value: '#0e2f40' },
  { id: 'color.on-inverse', label: 'Text on dark sections', group: 'color', value: '#f1f7f4' },
  { id: 'color.border', label: 'Border', group: 'color', value: '#c6d6d2' },
  { id: 'color.focus', label: 'Keyboard focus outline', group: 'color', value: '#b34700' },
  { id: 'color.error', label: 'Errors', group: 'color', value: '#b3261e' },
  { id: 'color.error-on-inverse', label: 'Errors on dark sections', group: 'color', value: '#ff8a80' },
  // The board: the joined panel a page opens on, and the week, the closing panel and the footer's facts after it. Its
  // cells take these, so a style variation redraws the whole opening by naming other values. The parts in the brand
  // color, here, on the closing band and in the header, follow Brand, and the words on them Text on brand color.
  { id: 'color.opening', label: 'Opening ground', group: 'color', value: '#e6efec', description: 'The ground the opening board sits on, at the top of every page.' },
  { id: 'color.on-opening', label: 'Text on the opening ground', group: 'color', value: '#12303f' },
  { id: 'color.on-opening-muted', label: 'Muted text on the opening ground', group: 'color', value: '#45606d' },
  { id: 'color.board', label: 'Board title cell', group: 'color', value: '#ffffff' },
  { id: 'color.on-board', label: 'Text on the title cell', group: 'color', value: '#12303f' },
  { id: 'color.on-board-muted', label: 'Muted text on the title cell', group: 'color', value: '#45606d' },
  { id: 'color.board-link', label: 'Links on the title cell', group: 'color', value: { token: 'color.brand' } },
  { id: 'color.board-action', label: 'Button on the title cell', group: 'color', value: { token: 'color.brand' } },
  { id: 'color.on-board-action', label: 'Button label on the title cell', group: 'color', value: { token: 'color.on-brand' } },
  { id: 'color.board-action-hover', label: 'Button on the title cell, on hover', group: 'color', value: { token: 'color.brand-strong' } },
  { id: 'color.strip', label: 'Board details', group: 'color', value: { token: 'color.brand' }, description: 'The cells that hold when, where and who for.' },
  { id: 'color.on-strip', label: 'Text on board details', group: 'color', value: { token: 'color.on-brand' } },
  { id: 'color.on-strip-muted', label: 'Labels on board details', group: 'color', value: '#cfe2ea' },
  { id: 'color.strip-rule', label: 'Rules in board details', group: 'color', value: '#4a7c96', description: 'A decorative seam between the details. Links and their focus rings use the detail text colour.' },
  // The closing band of a page (cta.banner's Closing band).
  { id: 'color.closing', label: 'Closing band ground', group: 'color', value: { token: 'color.brand' } },
  { id: 'color.on-closing', label: 'Text on the closing band', group: 'color', value: { token: 'color.on-brand' } },
  { id: 'color.on-closing-muted', label: 'Muted text on the closing band', group: 'color', value: '#d4e4ec' },
  { id: 'color.closing-action', label: 'Button on the closing band', group: 'color', value: { token: 'color.on-brand' } },
  { id: 'color.on-closing-action', label: 'Button label on the closing band', group: 'color', value: { token: 'color.brand-strong' } },
  // The header, in its default surface: a look can stand it on the opening's own ground.
  { id: 'color.header', label: 'Header ground', group: 'color', value: '#ffffff' },
  { id: 'color.on-header', label: 'Text on the header', group: 'color', value: '#12303f' },
  { id: 'color.header-mark', label: 'Current page mark on the header', group: 'color', value: { token: 'color.brand' } },
  { id: 'color.header-action', label: 'Button on the header', group: 'color', value: { token: 'color.brand' } },
  { id: 'color.on-header-action', label: 'Button label on the header', group: 'color', value: { token: 'color.on-brand' } },
  { id: 'color.header-rule', label: 'Rule under the header', group: 'color', value: '#c6d6d2', description: 'A decorative line below the menu and between links. The current page has its own mark.' },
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
    value: 'color-mix(in srgb, currentColor 66%, transparent)',
    description: "The edge of every secondary button. A softer shade of the button's text until it is given a color."
  },

  // Font families
  { id: 'font.body', label: 'Body font', group: 'font', value: "'Source Sans 3 Variable', 'Source Sans 3', system-ui, -apple-system, 'Segoe UI', sans-serif" },
  { id: 'font.display', label: 'Display font', group: 'font', value: "'Nunito Sans Variable', 'Nunito Sans', system-ui, -apple-system, 'Segoe UI', sans-serif" },

  // Text styles
  { id: 'text.display', label: 'Display', group: 'text', value: { family: display, size: 'clamp(2.25rem, 1.45rem + 3vw, 4rem)', lineHeight: '1.06', weight: 760, tracking: '-0.028em' } },
  { id: 'text.h1', label: 'Heading 1', group: 'text', value: { family: display, size: 'clamp(2.125rem, 1.5rem + 2.5vw, 3.5rem)', lineHeight: '1.08', weight: 760, tracking: '-0.026em' } },
  { id: 'text.h2', label: 'Heading 2', group: 'text', value: { family: display, size: 'clamp(1.75rem, 1.25rem + 1.75vw, 2.75rem)', lineHeight: '1.12', weight: 760, tracking: '-0.022em' } },
  { id: 'text.h3', label: 'Heading 3', group: 'text', value: { family: display, size: 'clamp(1.25rem, 1.12rem + 0.5vw, 1.5rem)', lineHeight: '1.25', weight: 760, tracking: '-0.012em' } },
  // A subheading inside text (posts, text blocks): a step above the text around it, so its size is in em, and its
  // font, leading, spacing and case are the surrounding text's until a site sets its own.
  {
    id: 'text.h4',
    label: 'Heading 4',
    group: 'text',
    value: { family: 'inherit', size: '1.05em', lineHeight: 'inherit', weight: 600, tracking: 'inherit', transform: 'inherit' }
  },
  { id: 'text.lead', label: 'Lead', group: 'text', value: { family: body, size: 'clamp(1.1875rem, 1.1rem + 0.35vw, 1.375rem)', lineHeight: '1.5', weight: 400, tracking: '0em' } },
  { id: 'text.body', label: 'Body', group: 'text', value: { family: body, size: '1.125rem', lineHeight: '1.6', weight: 400, tracking: '0em' } },
  { id: 'text.small', label: 'Small', group: 'text', value: { family: body, size: '1rem', lineHeight: '1.45', weight: 400, tracking: '0em' } },
  { id: 'text.eyebrow', label: 'Eyebrow', group: 'text', value: { family: body, size: '1rem', lineHeight: '1.35', weight: 650, tracking: '0em', transform: 'none' } },
  { id: 'text.stat', label: 'Statistic', group: 'text', value: { family: display, size: 'clamp(2.25rem, 1.7rem + 1.8vw, 3.25rem)', lineHeight: '1.02', weight: 780, tracking: '-0.03em' } },
  // The day on the board: a date or a weekday, set large in the date cell.
  { id: 'text.date', label: 'Board date', group: 'text', value: { family: display, size: 'clamp(2.25rem, 1.5rem + 2.2vw, 3.25rem)', lineHeight: '1', weight: 840, tracking: '-0.035em' } },
  {
    id: 'text.button',
    label: 'Button label',
    group: 'text',
    value: { family: body, size: '1.0625rem', lineHeight: '1.2', weight: 650, tracking: '0em', transform: 'none' },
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
  { id: 'space.section', label: 'Section', group: 'space', value: 'clamp(2.75rem, 1.75rem + 3.4vw, 4.5rem)' },

  { id: 'space.join', label: 'Between sections on one ground', group: 'space', value: 'clamp(0.5rem, 0.25rem + 1.4vw, 1.5rem)', description: 'The extra room above a section that continues the ground of the one before it.' },
  { id: 'space.after-intro', label: 'After a page introduction', group: 'space', value: 'clamp(0.5rem, -0.25rem + 3vw, 2.5rem)', description: 'The room above the first section when it stands on the same ground as the page introduction.' },
  { id: 'space.board', label: 'Board cells', group: 'space', value: 'clamp(1.25rem, 0.75rem + 2vw, 2.5rem)', description: 'The room inside each cell of the board.' },

  // Containers
  { id: 'container.reading', label: 'Reading width', group: 'container', value: '720px' },
  { id: 'container.content', label: 'Content width', group: 'container', value: '1200px' },
  { id: 'container.gutter', label: 'Page gutter', group: 'container', value: 'clamp(1.25rem, 0.6rem + 2.8vw, 3.5rem)' },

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
  { id: 'radius.sm', label: 'Small', group: 'radius', value: '6px' },
  { id: 'radius.md', label: 'Medium', group: 'radius', value: '12px' },
  { id: 'radius.lg', label: 'Large', group: 'radius', value: '16px' },
  { id: 'radius.board', label: 'Board corners', group: 'radius', value: '14px' },
  { id: 'radius.pill', label: 'Pill', group: 'radius', value: '999px' },
  {
    id: 'radius.button',
    label: 'Button corners',
    group: 'radius',
    value: '8px',
    description: 'The corners of every button the theme draws: a slightly rounded rectangle, not a pill.'
  },
  {
    id: 'space.button-secondary-edge',
    label: 'Secondary button edge width',
    group: 'space',
    value: '1px',
    description: 'How thick the edge of every secondary button is. The button keeps its size: its padding gives way.'
  },

  // Borders and shadows
  { id: 'border.default', label: 'Standard border', group: 'border', value: '1px solid var(--so-color-border)' },
  { id: 'border.strong', label: 'Strong border', group: 'border', value: '1px solid var(--so-color-text)' },
  { id: 'shadow.sm', label: 'Small', group: 'shadow', value: '0 1px 2px rgb(28 48 66 / 0.06), 0 1px 1px rgb(28 48 66 / 0.04)' },
  { id: 'shadow.md', label: 'Medium', group: 'shadow', value: '0 10px 30px -12px rgb(28 48 66 / 0.18), 0 2px 6px rgb(28 48 66 / 0.05)' },
  { id: 'shadow.lg', label: 'Large', group: 'shadow', value: '0 30px 60px -20px rgb(28 48 66 / 0.28), 0 8px 20px -8px rgb(28 48 66 / 0.12)' }
];
