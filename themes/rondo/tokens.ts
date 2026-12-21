/* Rondo’s paper, ink, field and type. The solid field, header and opening follow their parent colors until set separately. */
import type { TokenDef } from '@shared/types';

const display = { token: 'font.display' };
const body = { token: 'font.body' };

export const RONDO_TOKENS: TokenDef[] = [
  // Colors. Paper, ink, one violet action and one lime mark: two accents at most in any composition.
  { id: 'color.background', label: 'Background', group: 'color', value: '#f6f2e9' },
  { id: 'color.surface', label: 'Cards and panels', group: 'color', value: '#ffffff' },
  { id: 'color.surface-alt', label: 'Alternate background', group: 'color', value: '#ece6d8' },
  { id: 'color.text', label: 'Primary text', group: 'color', value: '#161616' },
  { id: 'color.muted', label: 'Muted text', group: 'color', value: '#57534f' },
  { id: 'color.brand', label: 'Brand', group: 'color', value: '#5222ca' },
  { id: 'color.brand-strong', label: 'Brand (strong)', group: 'color', value: '#3d14a0' },
  { id: 'color.on-brand', label: 'Text on brand color', group: 'color', value: '#ffffff' },
  // The large solid field (the panel with oversize type, the board a hero picture steps off). It follows Brand, so the
  // one field and the one action share a colour whatever Brand a site sets; a variation may set it apart (Mono's field
  // is a pale grey). Components that read it give the brand colour as a fallback, so they keep working on another
  // theme's site.
  { id: 'color.field', label: 'Solid field', group: 'color', value: { token: 'color.brand' } },
  // The action on a solid field (the opening's, the closing invitation's) and the bar at the top of every page: shipped
  // as the field's own ink with Brand (strong) on it and the page's own colours, and what a style variation changes to
  // give a site another face.
  { id: 'color.on-field', label: 'Text on the solid field', group: 'color', value: '#ffffff' },
  { id: 'color.field-accent', label: 'Accent on the solid field', group: 'color', value: '#e2fb73' },
  { id: 'color.field-action', label: 'Button on the solid field', group: 'color', value: '#ffffff' },
  { id: 'color.on-field-action', label: 'Button text on the solid field', group: 'color', value: { token: 'color.brand-strong' } },
  { id: 'color.header', label: 'Header', group: 'color', value: { token: 'color.background' } },
  { id: 'color.on-header', label: 'Text on the header', group: 'color', value: { token: 'color.text' } },
  { id: 'color.header-action', label: 'Header button', group: 'color', value: { token: 'color.brand' } },
  { id: 'color.on-header-action', label: 'Header button text', group: 'color', value: { token: 'color.on-brand' } },
  { id: 'color.header-mark', label: 'Current page marker', group: 'color', value: { token: 'color.brand' }, description: 'The bar under the current page and the square in the menu. Follows Brand unless this look gives it a separate color.' },
  // Every page's opening: shipped as the page's own colours and the solid field, so a style variation can flood it.
  { id: 'color.opening', label: 'Opening', group: 'color', value: { token: 'color.background' } },
  { id: 'color.on-opening', label: 'Text on the opening', group: 'color', value: { token: 'color.text' } },
  { id: 'color.opening-accent', label: 'Accent on the opening', group: 'color', value: { token: 'color.brand' } },
  { id: 'color.opening-field', label: 'Solid field in the opening', group: 'color', value: { token: 'color.field' } },
  { id: 'color.on-opening-field', label: 'Text on the opening’s field', group: 'color', value: { token: 'color.on-field' } },
  { id: 'color.opening-action', label: 'Button on the opening', group: 'color', value: { token: 'color.brand' } },
  { id: 'color.on-opening-action', label: 'Button text on the opening', group: 'color', value: { token: 'color.on-brand' } },
  { id: 'color.footer', label: 'Footer', group: 'color', value: '#161616' },
  { id: 'color.on-footer', label: 'Text on the footer', group: 'color', value: '#f6f2e9' },
  { id: 'color.accent', label: 'Accent', group: 'color', value: '#d8f36a' },
  { id: 'color.inverse', label: 'Dark sections', group: 'color', value: '#161616' },
  { id: 'color.on-inverse', label: 'Text on dark sections', group: 'color', value: '#f6f2e9' },
  { id: 'color.border', label: 'Border', group: 'color', value: '#d6d0c5' },
  { id: 'color.focus', label: 'Keyboard focus outline', group: 'color', value: '#161616' },
  { id: 'color.error', label: 'Errors', group: 'color', value: '#b3261e' },
  { id: 'color.error-on-inverse', label: 'Errors on dark sections', group: 'color', value: '#ff8a80' },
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
  { id: 'font.body', label: 'Body font', group: 'font', value: "'DM Sans Variable', 'DM Sans', system-ui, -apple-system, 'Segoe UI', sans-serif" },
  { id: 'font.display', label: 'Display font', group: 'font', value: "'Space Grotesk Variable', 'Space Grotesk', system-ui, -apple-system, 'Segoe UI', sans-serif" },
  // Code uses a monospace face. Index numbers and short labels use the display face.
  { id: 'font.mono', label: 'Code font', group: 'font', value: "'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, Consolas, monospace" },

  // Text styles. Display type is big, tight and plain: Space Grotesk at 500, tracked in as it grows.
  { id: 'text.display', label: 'Display', group: 'text', value: { family: display, size: 'clamp(2.9rem, 0.9rem + 7.3vw, 7rem)', lineHeight: '0.98', weight: 500, tracking: '-0.045em' } },
  { id: 'text.poster', label: 'Display beside a step', group: 'text', value: { family: display, size: 'clamp(2.9rem, 0.9rem + 7.3vw, 7rem)', lineHeight: '0.98', weight: 500, tracking: '-0.045em' } },
  { id: 'text.h1', label: 'Heading 1', group: 'text', value: { family: display, size: 'clamp(2.6rem, 1.1rem + 5.4vw, 5.5rem)', lineHeight: '1', weight: 500, tracking: '-0.04em' } },
  { id: 'text.h2', label: 'Heading 2', group: 'text', value: { family: display, size: 'clamp(2rem, 1.15rem + 3vw, 3.5rem)', lineHeight: '1.04', weight: 500, tracking: '-0.035em' } },
  { id: 'text.h3', label: 'Heading 3', group: 'text', value: { family: display, size: 'clamp(1.35rem, 1.1rem + 0.8vw, 1.75rem)', lineHeight: '1.15', weight: 500, tracking: '-0.025em' } },
  // A subheading inside text (posts, text blocks): a step above the text around it, so its size is in em, and its
  // font, leading, spacing and case are the surrounding text's until a site sets its own.
  {
    id: 'text.h4',
    label: 'Heading 4',
    group: 'text',
    value: { family: 'inherit', size: '1.05em', lineHeight: 'inherit', weight: 600, tracking: 'inherit', transform: 'inherit' }
  },
  { id: 'text.subhead', label: 'Second section heading', group: 'text', value: { family: display, size: 'clamp(1.65rem, 1.2rem + 1.65vw, 2.6rem)', lineHeight: '1.06', weight: 500, tracking: '-0.035em' } },
  { id: 'text.lead', label: 'Lead', group: 'text', value: { family: body, size: 'clamp(1.15rem, 1.05rem + 0.45vw, 1.4rem)', lineHeight: '1.5', weight: 400, tracking: '-0.012em' } },
  { id: 'text.body', label: 'Body', group: 'text', value: { family: body, size: '1.125rem', lineHeight: '1.55', weight: 400, tracking: '-0.006em' } },
  { id: 'text.small', label: 'Small', group: 'text', value: { family: body, size: '0.9375rem', lineHeight: '1.5', weight: 400, tracking: '0em' } },
  { id: 'text.eyebrow', label: 'Eyebrow', group: 'text', value: { family: display, size: '1rem', lineHeight: '1.3', weight: 500, tracking: '-0.01em' } },
  { id: 'text.stat', label: 'Statistic', group: 'text', value: { family: display, size: 'clamp(3.25rem, 1.6rem + 5.6vw, 6.5rem)', lineHeight: '0.95', weight: 500, tracking: '-0.05em' } },
  {
    id: 'text.button',
    label: 'Button label',
    group: 'text',
    value: { family: body, size: '0.97rem', lineHeight: '1.2', weight: 600, tracking: '-0.005em', transform: 'none' },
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
  { id: 'space.step', label: 'Step', group: 'space', value: '48px', description: 'How far one step of the stair drops: the opening’s picture below its field, and the field below the picture.' },
  { id: 'space.rise', label: 'Rise', group: 'space', value: '9rem', description: 'How far the page climbs into an edge-to-edge opening picture, carrying the heading.' },
  { id: 'space.rule', label: 'Heavy rule', group: 'space', value: '2px', description: 'The weight of the strong rules that open lists, tables and footers.' },
  { id: 'space.section', label: 'Section', group: 'space', value: 'clamp(3.5rem, 1.5rem + 6.2vw, 8rem)' },

  // Containers
  { id: 'container.reading', label: 'Reading width', group: 'container', value: '680px' },
  { id: 'container.content', label: 'Content width', group: 'container', value: '1280px' },
  { id: 'container.gutter', label: 'Page gutter', group: 'container', value: 'clamp(1.25rem, 0.2rem + 4vw, 4.5rem)' },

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
  { id: 'radius.sm', label: 'Small', group: 'radius', value: '2px' },
  { id: 'radius.md', label: 'Medium', group: 'radius', value: '4px' },
  { id: 'radius.lg', label: 'Large', group: 'radius', value: '0px' },
  { id: 'radius.pill', label: 'Pill', group: 'radius', value: '999px' },
  {
    id: 'radius.button',
    label: 'Button corners',
    group: 'radius',
    value: '2px',
    description: 'The corners of every button the theme draws.'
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
  { id: 'shadow.sm', label: 'Small', group: 'shadow', value: '0 1px 0 rgb(22 22 22 / 0.08), 0 1px 1px rgb(22 22 22 / 0.04)' },
  { id: 'shadow.md', label: 'Medium', group: 'shadow', value: '0 1px 0 rgb(22 22 22 / 0.1), 0 14px 28px -14px rgb(22 22 22 / 0.28)' },
  { id: 'shadow.lg', label: 'Large', group: 'shadow', value: '0 1px 0 rgb(22 22 22 / 0.12), 0 32px 56px -22px rgb(22 22 22 / 0.36)' }
];
