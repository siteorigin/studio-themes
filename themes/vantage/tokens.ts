import type { TokenDef } from '@shared/types';

const display = { token: 'font.display' };
const body = { token: 'font.body' };

export const VANTAGE_TOKENS: TokenDef[] = [
  { id: 'color.background', label: 'Paper', group: 'color', value: '#fffef9' },
  { id: 'color.surface', label: 'Cards and panels', group: 'color', value: '#fffef9' },
  { id: 'color.surface-alt', label: 'Alternate paper', group: 'color', value: '#f4f3e9' },
  { id: 'color.product-image', label: 'Product photo background', group: 'color', value: '#ffffff', description: 'Behind product photos in the shop grid on the default background.' },
  { id: 'color.text', label: 'Ink', group: 'color', value: '#171912' },
  { id: 'color.muted', label: 'Secondary text', group: 'color', value: '#48493f' },
  { id: 'color.brand', label: 'Action', group: 'color', value: '#171912' },
  { id: 'color.brand-strong', label: 'Action on hover', group: 'color', value: '#37382d' },
  { id: 'color.directory-hover', label: 'Service directory headings on hover', group: 'color', value: { token: 'color.brand-strong' } },
  { id: 'color.on-brand', label: 'Button text', group: 'color', value: '#fffef9' },
  { id: 'color.accent', label: 'Sign', group: 'color', value: '#ffda35' },
  { id: 'color.inverse', label: 'Deep ink', group: 'color', value: '#171912' },
  { id: 'color.on-inverse', label: 'Text on deep ink', group: 'color', value: '#fffef9' },
  { id: 'color.border', label: 'Rules', group: 'color', value: '#cacac2' },
  { id: 'color.focus', label: 'Keyboard focus', group: 'color', value: '#171912' },
  { id: 'color.error', label: 'Errors', group: 'color', value: '#b3261e' },
  { id: 'color.error-on-inverse', label: 'Errors on dark sections', group: 'color', value: '#ff9b8f' },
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
    value: 'color-mix(in srgb, currentColor 58%, transparent)',
    description: "The edge of every secondary button. A softer shade of the button's text until it is given a color."
  },

  { id: 'color.sign-ink', label: 'Text on sign', group: 'color', value: { token: 'color.inverse' } },

  // Font families
  {
    id: 'font.body',
    label: 'Body font',
    group: 'font',
    value: "'Inter Variable', 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif"
  },
  { id: 'font.figures', label: 'Figures font', group: 'font', value: body },
  {
    id: 'font.display',
    label: 'Display font',
    group: 'font',
    value: "'Archivo Variable', 'Archivo', 'Helvetica Neue', Arial, sans-serif"
  },

  { id: 'text.wordmark', label: 'Company name', group: 'text', value: { family: display, size: 'clamp(1.5rem, 2.35vw, 2.5rem)', weight: 830, lineHeight: '1.1', tracking: '-0.038em' } },
  { id: 'text.trade', label: 'Directory name', group: 'text', value: { family: display, size: 'clamp(1.9rem, 3.35vw, 3.75rem)', weight: 770, lineHeight: '1.01', tracking: '-0.037em' } },
  { id: 'text.display', label: 'Display', group: 'text', value: { family: display, size: 'clamp(3rem, 7vw, 7.5rem)', lineHeight: '0.96', weight: 795, tracking: '-0.034em' } },
  { id: 'text.h1', label: 'Heading 1', group: 'text', value: { family: display, size: 'clamp(2.6rem, 6.15vw, 6.375rem)', lineHeight: '0.98', weight: 795, tracking: '-0.034em' } },
  { id: 'text.h2', label: 'Heading 2', group: 'text', value: { family: display, size: 'clamp(2.4rem, 5.1vw, 5.5rem)', lineHeight: '0.99', weight: 770, tracking: '-0.047em' } },
  { id: 'text.h3', label: 'Heading 3', group: 'text', value: { family: display, size: 'clamp(1.375rem, 2vw, 2.25rem)', lineHeight: '1.12', weight: 740, tracking: '-0.03em' } },
  {
    id: 'text.h4',
    label: 'Heading 4',
    group: 'text',
    value: { family: 'inherit', size: '1.05em', lineHeight: 'inherit', weight: 650, tracking: 'inherit', transform: 'inherit' }
  },
  { id: 'text.lead', label: 'Lead', group: 'text', value: { family: body, size: 'clamp(1.125rem, 1.07rem + 0.25vw, 1.3rem)', lineHeight: '1.5', weight: 400, tracking: '-0.008em' } },
  { id: 'text.body', label: 'Body', group: 'text', value: { family: body, size: '1.0625rem', lineHeight: '1.52', weight: 400, tracking: '-0.006em' } },
  { id: 'text.small', label: 'Small', group: 'text', value: { family: body, size: '0.9375rem', lineHeight: '1.5', weight: 400, tracking: '0em' } },
  { id: 'text.eyebrow', label: 'Eyebrow', group: 'text', value: { family: body, size: '0.875rem', lineHeight: '1.35', weight: 650, tracking: '0.01em', transform: 'none' } },
  { id: 'text.stat', label: 'Statistic', group: 'text', value: { family: display, size: 'clamp(2.5rem, 1.9rem + 2.4vw, 3.75rem)', lineHeight: '1', weight: 720, tracking: '-0.035em' } },
  {
    id: 'text.button',
    label: 'Button label',
    group: 'text',
    value: { family: body, size: '1rem', lineHeight: '1.2', weight: 600, tracking: '-0.004em', transform: 'none' },
    description: "The label of every button the theme draws. Its size sets the button's size too: the padding is in em."
  },
  {
    id: 'text.turn',
    label: 'Turn weight',
    group: 'text',
    value: { family: display, size: 'inherit', lineHeight: 'inherit', weight: 750, tracking: 'inherit' },
    description: 'The weight of the words a heading turns on: its second line, or anything made bold in it.'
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
  { id: 'space.section', label: 'Section', group: 'space', value: 'clamp(4rem, 7.5vw, 7.25rem)' },

  // Containers
  { id: 'container.reading', label: 'Reading width', group: 'container', value: '640px' },
  { id: 'container.content', label: 'Content width', group: 'container', value: '1440px' },
  { id: 'container.gutter', label: 'Page gutter', group: 'container', value: 'max(1.25rem, 4.5vw)' },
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

  { id: 'radius.sm', label: 'Small', group: 'radius', value: '3px' },
  { id: 'radius.md', label: 'Medium', group: 'radius', value: '4px' },
  { id: 'radius.lg', label: 'Large', group: 'radius', value: '6px' },
  { id: 'radius.picture', label: 'Picture corners', group: 'radius', value: '0px', description: 'The corners of photographs.' },
  { id: 'radius.pill', label: 'Pill', group: 'radius', value: '999px' },
  {
    id: 'radius.button',
    label: 'Button corners',
    group: 'radius',
    value: '0px',
    description: 'The corners of every button the theme draws.'
  },
  {
    id: 'space.button-secondary-edge',
    label: 'Secondary button edge width',
    group: 'space',
    value: '1.5px',
    description: 'How thick the edge of every secondary button is. The button keeps its size: its padding gives way.'
  },

  // Borders and shadows: hairlines first; the only shadow is on what floats (an open menu, a dialog).
  { id: 'border.default', label: 'Standard border', group: 'border', value: '1px solid var(--so-color-border)' },
  { id: 'border.strong', label: 'Strong border', group: 'border', value: '1px solid var(--so-color-text)' },
  { id: 'shadow.sm', label: 'Small', group: 'shadow', value: '0 1px 2px rgb(20 28 36 / 0.06), 0 2px 4px -2px rgb(20 28 36 / 0.05)' },
  { id: 'shadow.md', label: 'Medium', group: 'shadow', value: '0 12px 28px -14px rgb(20 28 36 / 0.28), 0 2px 6px rgb(20 28 36 / 0.06)' },
  { id: 'shadow.lg', label: 'Large', group: 'shadow', value: '0 28px 56px -20px rgb(20 28 36 / 0.34), 0 8px 18px -8px rgb(20 28 36 / 0.12)' }
];
