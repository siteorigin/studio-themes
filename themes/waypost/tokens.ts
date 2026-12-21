/**
 * Waypost's tokens: the limestone look a site starts from, Playfair Display over Inter, square 0 to 4 px corners and
 * almost no shadow. Beside the core tokens it has its own, which components read with a fallback and each style
 * variation sets: the header's, the title panel's and the key column's colours, the sand tint of location surfaces, and
 * the measures of the opening (the mat round the panorama, how far the title steps over it, the panel's inset).
 */
import type { TokenDef } from '@shared/types';

const display = { token: 'font.display' };
const body = { token: 'font.body' };

export const WAYPOST_TOKENS: TokenDef[] = [
  // Colors
  { id: 'color.background', label: 'Background', group: 'color', value: '#f7f5ef' },
  { id: 'color.surface', label: 'Cards and panels', group: 'color', value: '#ffffff' },
  { id: 'color.surface-alt', label: 'Alternate background', group: 'color', value: '#ebe7dc' },
  { id: 'color.text', label: 'Primary text', group: 'color', value: '#22302f' },
  { id: 'color.muted', label: 'Muted text', group: 'color', value: '#586362' },
  { id: 'color.brand', label: 'Brand', group: 'color', value: '#2c4a47' },
  { id: 'color.brand-strong', label: 'Brand (strong)', group: 'color', value: '#1b3230' },
  { id: 'color.on-brand', label: 'Text on brand color', group: 'color', value: '#ffffff' },
  { id: 'color.accent', label: 'Accent', group: 'color', value: '#cfae78' },
  { id: 'color.inverse', label: 'Dark sections', group: 'color', value: '#22302f' },
  { id: 'color.on-inverse', label: 'Text on dark sections', group: 'color', value: '#f4f1e8' },
  { id: 'color.border', label: 'Border', group: 'color', value: '#d2cfc4' },
  { id: 'color.sand', label: 'Sand tint', group: 'color', value: '#d9d4c7', description: 'The sand of fact and location surfaces. Waypost\'s own token: components read it with a fallback.' },
  { id: 'color.focus', label: 'Keyboard focus outline', group: 'color', value: '#a85a00' },
  { id: 'color.error', label: 'Errors', group: 'color', value: '#a32a1f' },
  { id: 'color.error-on-inverse', label: 'Errors on dark sections', group: 'color', value: '#ff9e94' },
  // Waypost's own colours: the bar, the title panel that meets the panorama, and the key column beside it. Each is a
  // ground with what is drawn on it, so a style can make one saturated or dark and everything on it still reads. The
  // buttons, the labels and the key column follow Brand until a style or a site gives them a colour of their own.
  { id: 'color.header', label: 'Header', group: 'color', value: '#f7f5ef', description: 'The bar at the top of every page.' },
  { id: 'color.header-text', label: 'Text on the header', group: 'color', value: '#22302f' },
  { id: 'color.header-action', label: 'Header button', group: 'color', value: { token: 'color.brand' } },
  { id: 'color.header-action-text', label: 'Header button text', group: 'color', value: { token: 'color.on-brand' } },
  { id: 'color.panel', label: 'Title panel', group: 'color', value: '#d9d4c7', description: 'The solid surface that carries the title and the facts beside a panorama.' },
  { id: 'color.panel-text', label: 'Text on the title panel', group: 'color', value: '#22302f' },
  { id: 'color.panel-muted', label: 'Quiet text on the title panel', group: 'color', value: '#465150' },
  { id: 'color.panel-accent', label: 'Labels on the title panel', group: 'color', value: { token: 'color.brand' } },
  { id: 'color.panel-action', label: 'Title panel button', group: 'color', value: { token: 'color.brand' } },
  { id: 'color.panel-action-text', label: 'Title panel button text', group: 'color', value: { token: 'color.on-brand' } },
  // A white-sky illustration takes its ground from the page. Dark sites keep the drawing on light paper.
  { id: 'color.sky', label: 'Illustration paper', group: 'color', value: { token: 'color.surface-alt' }, description: 'A light ground for a town drawn against white. The white of the picture takes this colour.' },
  { id: 'color.sky-light', label: 'Light illustration paper', group: 'color', value: { token: 'color.background' } },
  { id: 'color.sky-text', label: 'Text over the town', group: 'color', value: { token: 'color.text' } },
  { id: 'color.sky-action', label: 'Town buttons and price plates', group: 'color', value: { token: 'color.brand' } },
  { id: 'color.sky-action-text', label: 'Text on the price plates', group: 'color', value: { token: 'color.on-brand' } },
  { id: 'color.intro', label: 'Page introduction', group: 'color', value: '#d9d4c7', description: 'The band that opens an inner page with its title.' },
  { id: 'color.intro-text', label: 'Text on the page introduction', group: 'color', value: '#22302f' },
  { id: 'color.key', label: 'Key column', group: 'color', value: { token: 'color.brand' }, description: 'The column of routes beside a panorama, such as the days on offer.' },
  { id: 'color.key-text', label: 'Text on the key column', group: 'color', value: '#f4f1e8' },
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
    value: 'color-mix(in srgb, currentColor 64%, transparent)',
    description: "The edge of every secondary button. A softer shade of the button's text until it is given a color."
  },

  // Font families
  { id: 'font.body', label: 'Body font', group: 'font', value: "'Inter Variable', 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif" },
  { id: 'font.display', label: 'Display font', group: 'font', value: "'Playfair Display Variable', 'Playfair Display', Georgia, 'Times New Roman', serif" },

  // Text styles: Playfair Display at 500 for every title (the face's hairlines never go thinner), Inter for facts, labels
  // and reading text. Sizes follow the brief: display 64 to 84 px, page title 48 to 60, H2 36 to 46, card heading 25 to 30,
  // body 17 px, facts 14 to 16. Tracking only tightens a little: Playfair's own spacing is already close.
  { id: 'text.display', label: 'Display', group: 'text', value: { family: display, size: 'clamp(2.5rem, 1.15rem + 4.7vw, 5.25rem)', lineHeight: '1.05', weight: 500, tracking: '-0.02em' } },
  { id: 'text.h1', label: 'Heading 1', group: 'text', value: { family: display, size: 'clamp(2.125rem, 1.4rem + 2.7vw, 3.75rem)', lineHeight: '1.1', weight: 500, tracking: '-0.018em' } },
  { id: 'text.h2', label: 'Heading 2', group: 'text', value: { family: display, size: 'clamp(1.875rem, 1.35rem + 1.9vw, 2.875rem)', lineHeight: '1.15', weight: 500, tracking: '-0.014em' } },
  { id: 'text.h3', label: 'Heading 3', group: 'text', value: { family: display, size: 'clamp(1.4rem, 1.2rem + 0.62vw, 1.75rem)', lineHeight: '1.2', weight: 500, tracking: '-0.008em' } },
  // A subheading inside text (posts, text blocks): a step above the text around it, so its size is in em, and its
  // font, leading, spacing and case are the surrounding text's until a site sets its own.
  {
    id: 'text.h4',
    label: 'Heading 4',
    group: 'text',
    value: { family: 'inherit', size: '1.05em', lineHeight: 'inherit', weight: 600, tracking: 'inherit', transform: 'inherit' }
  },
  { id: 'text.lead', label: 'Lead', group: 'text', value: { family: body, size: 'clamp(1.125rem, 1.04rem + 0.35vw, 1.3125rem)', lineHeight: '1.55', weight: 400, tracking: '-0.006em' } },
  { id: 'text.body', label: 'Body', group: 'text', value: { family: body, size: '1.0625rem', lineHeight: '1.65', weight: 400, tracking: '-0.008em' } },
  { id: 'text.small', label: 'Small', group: 'text', value: { family: body, size: '0.9375rem', lineHeight: '1.45', weight: 400, tracking: '0em' } },
  { id: 'text.eyebrow', label: 'Eyebrow', group: 'text', value: { family: body, size: '0.75rem', lineHeight: '1.4', weight: 600, tracking: '0.14em', transform: 'uppercase' } },
  { id: 'text.stat', label: 'Statistic', group: 'text', value: { family: display, size: 'clamp(2.25rem, 1.7rem + 1.9vw, 3.25rem)', lineHeight: '1', weight: 500, tracking: '-0.02em' } },
  {
    id: 'text.button',
    label: 'Button label',
    group: 'text',
    value: { family: body, size: '0.9375rem', lineHeight: '1.2', weight: 600, tracking: '0.005em', transform: 'none' },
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
  { id: 'space.section', label: 'Section', group: 'space', value: 'clamp(3.5rem, 2.1rem + 5.6vw, 6.75rem)' },

  // The opening's measures (Waypost's own).
  { id: 'space.panorama-inset', label: 'Panorama mat', group: 'space', value: '0px', description: 'The margin of panel colour left round the panorama. At none it runs to the window’s edges.' },
  { id: 'space.panel-lift', label: 'Title panel step', group: 'space', value: '64px', description: 'How far the title panel steps up over the panorama.' },
  { id: 'space.panel-inset', label: 'Title panel inset', group: 'space', value: '32px', description: 'The space inside a title panel that stands on the picture.' },

  // Containers
  { id: 'container.reading', label: 'Reading width', group: 'container', value: '720px' },
  { id: 'container.content', label: 'Content width', group: 'container', value: '1280px' },
  { id: 'container.gutter', label: 'Page gutter', group: 'container', value: 'clamp(1.125rem, 0.6rem + 2.6vw, 3rem)' },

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
  { id: 'radius.md', label: 'Medium', group: 'radius', value: '3px' },
  { id: 'radius.lg', label: 'Large', group: 'radius', value: '4px' },
  { id: 'radius.pill', label: 'Pill', group: 'radius', value: '999px' },
  {
    id: 'radius.button',
    label: 'Button corners',
    group: 'radius',
    value: { token: 'radius.sm' },
    description: 'The corners of every button the theme draws. Follows Small until it is given a value of its own.'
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
  { id: 'border.ledger', label: 'Ledger rule', group: 'border', value: '1px solid var(--so-color-border)', description: 'The rule a row of facts hangs from.' },
  { id: 'border.strong', label: 'Strong border', group: 'border', value: '1px solid var(--so-color-text)' },
  { id: 'shadow.sm', label: 'Small', group: 'shadow', value: '0 1px 2px rgb(28 40 40 / 0.07), 0 1px 1px rgb(28 40 40 / 0.04)' },
  { id: 'shadow.md', label: 'Medium', group: 'shadow', value: '0 14px 28px -18px rgb(28 40 40 / 0.30), 0 1px 3px rgb(28 40 40 / 0.07)' },
  { id: 'shadow.lg', label: 'Large', group: 'shadow', value: '0 34px 60px -30px rgb(28 40 40 / 0.40), 0 8px 18px -10px rgb(28 40 40 / 0.14)' }
];
