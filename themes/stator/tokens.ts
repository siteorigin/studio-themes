/** Stator's tokens: a periwinkle page, an electric blue stage for the product, Sora headings, Inter text, JetBrains Mono for commands. */
import type { TokenDef } from '@shared/types';

const display = { token: 'font.display' };
const body = { token: 'font.body' };
const mono = { token: 'font.mono' };

export const STATOR_TOKENS: TokenDef[] = [
  // Colors
  { id: 'color.background', label: 'Background', group: 'color', value: '#eaf1ff' },
  { id: 'color.surface', label: 'Cards and panels', group: 'color', value: '#ffffff' },
  { id: 'color.surface-alt', label: 'Alternate background', group: 'color', value: '#d9e5ff' },
  { id: 'color.text', label: 'Primary text', group: 'color', value: '#0b1738' },
  { id: 'color.muted', label: 'Muted text', group: 'color', value: '#46567a' },
  { id: 'color.brand', label: 'Brand', group: 'color', value: '#1944c7' },
  { id: 'color.brand-strong', label: 'Brand (strong)', group: 'color', value: '#12339a' },
  { id: 'color.on-brand', label: 'Text on brand color', group: 'color', value: '#ffffff' },
  { id: 'color.accent', label: 'Accent', group: 'color', value: '#6fe3bd' },
  { id: 'color.inverse', label: 'Dark sections', group: 'color', value: '#0a1636' },
  { id: 'color.on-inverse', label: 'Text on dark sections', group: 'color', value: '#f1f5ff' },
  { id: 'color.border', label: 'Border', group: 'color', value: '#bfd0f5' },
  { id: 'color.focus', label: 'Keyboard focus outline', group: 'color', value: '#1944c7' },
  { id: 'color.error', label: 'Errors', group: 'color', value: '#b42318' },
  { id: 'color.error-on-inverse', label: 'Errors on dark sections', group: 'color', value: '#fda29b' },
  // The product stage: the field a product frame stands on, in heroes, feature rows and the closing band. A look can
  // make it a colour, a dark room or a pale sheet; the ink, the action and the fine rings drawn on it follow. As
  // shipped it is the brand's own field, so it, its ink and its action follow Brand; the rings keep a shade of their own.
  { id: 'color.stage', label: 'Product stage', group: 'color', value: { token: 'color.brand' }, description: 'The field behind the product in heroes and closing panels.' },
  { id: 'color.on-stage', label: 'Text on the product stage', group: 'color', value: { token: 'color.on-brand' } },
  { id: 'color.stage-action', label: 'Button on the product stage', group: 'color', value: { token: 'color.on-brand' } },
  { id: 'color.on-stage-action', label: 'Button text on the product stage', group: 'color', value: { token: 'color.brand-strong' } },
  { id: 'color.stage-line', label: 'Rings on the product stage', group: 'color', value: '#3159d8', description: 'The fine rings drawn on the stage. Give it the stage’s own colour to leave them out.' },
  { id: 'color.stage-soft', label: 'Soft product stage', group: 'color', value: '#c7d7ff', description: 'The quieter field behind the product in feature rows.' },
  { id: 'color.stage-soft-line', label: 'Rings on the soft stage', group: 'color', value: '#b5c9fb' },
  { id: 'color.highlight', label: 'Highlighter', group: 'color', value: '#b9ccff', description: 'Drawn behind words to mark them: a marked title, or a line to check in an example.' },
  { id: 'color.frame-edge', label: 'Product frame edge', group: 'color', value: '#b9c9ee' },
  { id: 'color.wait-on-inverse', label: 'Waiting on dark sections', group: 'color', value: '#ffcf7d', description: 'Pending states in a command’s output.' },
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
  { id: 'font.body', label: 'Body font', group: 'font', value: "'Inter Variable', 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif" },
  { id: 'font.display', label: 'Display font', group: 'font', value: "'Sora Variable', 'Sora', system-ui, -apple-system, 'Segoe UI', sans-serif" },
  { id: 'font.mono', label: 'Code font', group: 'font', value: "'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, Consolas, monospace", description: 'Code, commands and the small technical labels above sections.' },

  // Text styles
  { id: 'text.display', label: 'Display', group: 'text', value: { family: display, size: 'clamp(2.375rem, 1.6rem + 3.4vw, 4.5rem)', lineHeight: '1.06', weight: 600, tracking: '-0.035em' } },
  { id: 'text.h1', label: 'Heading 1', group: 'text', value: { family: display, size: 'clamp(2.125rem, 1.5rem + 2.6vw, 3.5rem)', lineHeight: '1.1', weight: 600, tracking: '-0.035em' } },
  { id: 'text.h2', label: 'Heading 2', group: 'text', value: { family: display, size: 'clamp(1.75rem, 1.25rem + 1.8vw, 2.625rem)', lineHeight: '1.14', weight: 600, tracking: '-0.03em' } },
  { id: 'text.h3', label: 'Heading 3', group: 'text', value: { family: body, size: '1.125rem', lineHeight: '1.35', weight: 600, tracking: '-0.015em' } },
  // A subheading inside text (posts, text blocks): a step above the text around it, so its size is in em, and its
  // font, leading, spacing and case are the surrounding text's until a site sets its own.
  {
    id: 'text.h4',
    label: 'Heading 4',
    group: 'text',
    value: { family: 'inherit', size: '1.05em', lineHeight: 'inherit', weight: 600, tracking: 'inherit', transform: 'inherit' }
  },
  { id: 'text.lead', label: 'Lead', group: 'text', value: { family: body, size: 'clamp(1.1875rem, 1.08rem + 0.45vw, 1.375rem)', lineHeight: '1.5', weight: 400, tracking: '-0.015em' } },
  { id: 'text.body', label: 'Body', group: 'text', value: { family: body, size: '1.0625rem', lineHeight: '1.6', weight: 400, tracking: '-0.011em' } },
  { id: 'text.small', label: 'Small', group: 'text', value: { family: body, size: '0.875rem', lineHeight: '1.5', weight: 400, tracking: '-0.003em' } },
  { id: 'text.eyebrow', label: 'Eyebrow', group: 'text', value: { family: mono, size: '0.8125rem', lineHeight: '1.35', weight: 500, tracking: '0.04em', transform: 'uppercase' } },
  { id: 'text.stat', label: 'Statistic', group: 'text', value: { family: display, size: 'clamp(2.25rem, 1.7rem + 2vw, 3.25rem)', lineHeight: '1', weight: 600, tracking: '-0.04em' } },
  {
    id: 'text.button',
    label: 'Button label',
    group: 'text',
    value: { family: body, size: '0.9375rem', lineHeight: '1.2', weight: 550, tracking: '-0.006em', transform: 'none' },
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
  { id: 'space.section', label: 'Section', group: 'space', value: 'clamp(3.25rem, 2rem + 5vw, 6rem)' },
  { id: 'space.stage-inset', label: 'Product stage inset', group: 'space', value: 'clamp(1rem, 0.4rem + 2vw, 2rem)', description: 'The room between the stage’s edge and the product frame on it.' },
  { id: 'space.stage-ring', label: 'Product stage rings', group: 'space', value: '72px', description: 'The distance between the fine rings on the stage.' },

  // Containers
  { id: 'container.reading', label: 'Reading width', group: 'container', value: '680px' },
  { id: 'container.content', label: 'Content width', group: 'container', value: '1240px' },
  { id: 'container.gutter', label: 'Page gutter', group: 'container', value: 'clamp(1.25rem, 0.55rem + 2.8vw, 3rem)' },

  // How brightly pictures are shown. A dark look turns them down a little, so a white product screen sits in the room
  // instead of glaring out of it.
  { id: 'picture.light', label: 'Picture brightness', group: 'container', value: '1', description: '1 shows pictures as they are; a dark look can lower it, such as 0.9.' },
  { id: 'picture.lost', label: 'Wrong address drawing', group: 'container', value: '1', description: 'How the “Page not found” page is drawn: 1 a plan, 2 a marked draft, 3 a trail, 4 a branch, 0 words alone.' },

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
  { id: 'radius.md', label: 'Medium', group: 'radius', value: '10px' },
  { id: 'radius.lg', label: 'Large', group: 'radius', value: '12px' },
  { id: 'radius.pill', label: 'Pill', group: 'radius', value: '999px' },
  { id: 'radius.frame', label: 'Product frame corners', group: 'radius', value: '12px' },
  { id: 'radius.device', label: 'Phone corners', group: 'radius', value: '2.75rem', description: 'The outside corners of the bezel around a phone screenshot.' },
  {
    id: 'radius.button',
    label: 'Button corners',
    group: 'radius',
    value: '8px',
    description: 'The corners of every button the theme draws. Square-shouldered by default.'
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
  { id: 'shadow.sm', label: 'Small', group: 'shadow', value: '0 1px 2px rgb(11 23 56 / 0.07), 0 1px 1px rgb(11 23 56 / 0.04)' },
  { id: 'shadow.md', label: 'Medium', group: 'shadow', value: '0 1px 1px rgb(11 23 56 / 0.04), 0 10px 24px -12px rgb(11 23 56 / 0.2), 0 2px 6px rgb(11 23 56 / 0.05)' },
  { id: 'shadow.lg', label: 'Large', group: 'shadow', value: '0 2px 4px rgb(11 23 56 / 0.05), 0 28px 56px -20px rgb(11 23 56 / 0.28), 0 10px 20px -10px rgb(11 23 56 / 0.12)' },
  { id: 'shadow.frame', label: 'Product frame', group: 'shadow', value: '0 1px 2px rgb(7 18 60 / 0.12), 0 24px 48px -16px rgb(7 18 60 / 0.38)' }
];
