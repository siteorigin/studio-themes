import { describe, expect, it } from 'vitest';
import { resolvedCss } from '@shared/color-scheme';
import { harmonizePalette } from '@shared/palette';
import type { TokenDef } from '@shared/types';
import { RONDO_CONTRAST_PAIRS } from '../themes/rondo/contrast';
import { RONDO_TOKENS } from '../themes/rondo/tokens';
import { RONDO_VARIATIONS } from '../themes/rondo/variations';

// The solid field is the largest coloured area on a Rondo page. It and the text of the button on it follow Brand, so a
// site that sets its own Brand changes them too; a look that gives the field a colour of its own keeps it.

const FIELD = ['color.field', 'color.opening-field', 'color.on-field-action'];

const over = (tokens: TokenDef[], values: Record<string, unknown>) =>
  tokens.map((t) => (Object.hasOwn(values, t.id) ? { ...t, value: values[t.id] } : t)) as TokenDef[];

/** Rondo's tokens in one of its looks: its own (`rondo`), or a variation's. */
function look(id: string): TokenDef[] {
  if (id === 'rondo') return RONDO_TOKENS;
  return over(RONDO_TOKENS, RONDO_VARIATIONS.find((v) => v.id === id)!.tokens);
}

const shown = (tokens: TokenDef[], ids = FIELD) => ids.map((id) => resolvedCss(tokens, id));

const SITE_BRAND = { 'color.brand': '#1f5a4c', 'color.brand-strong': '#123d33' };

describe('Rondo solid field', () => {
  it.each([
    ['rondo', ['#5222ca', '#5222ca', '#3d14a0']],
    ['signal', ['#5222ca', '#1b0b4b', '#1b0b4b']],
    ['volt', ['#d3f23c', '#d3f23c', '#ffffff']],
    ['mono', ['#d9d9d2', '#d9d9d2', '#f7f7f3']],
    ['proof', ['#c7300f', '#c7300f', '#9c230a']],
    ['warm', ['#0a4a36', '#0a4a36', '#0c2b20']]
  ])('shows its shipped colours in %s until a site changes them', (id, colours) => {
    expect(shown(look(id))).toEqual(colours);
  });

  it.each(['rondo', 'proof'])('follows a Brand the site sets in %s, with its button’s text', (id) => {
    expect(shown(over(look(id), SITE_BRAND))).toEqual(['#1f5a4c', '#1f5a4c', '#123d33']);
  });

  // Signal gives its opening's field and its button's text colours of their own, and the field itself none.
  it('follows a Brand the site sets in signal, apart from the opening’s field and the button’s text', () => {
    expect(shown(over(look('signal'), SITE_BRAND))).toEqual(['#1f5a4c', '#1b0b4b', '#1b0b4b']);
  });

  it.each(['volt', 'mono', 'warm'])('keeps the colour %s gives it when Brand changes', (id) => {
    const site = over(look(id), SITE_BRAND);
    expect(shown(site, Object.keys(SITE_BRAND))).toEqual(Object.values(SITE_BRAND));
    expect(shown(site)).toEqual(shown(look(id)));
  });

  it('can be set apart from Brand, the field and its button’s text each alone', () => {
    const site = over(RONDO_TOKENS, SITE_BRAND);
    expect(shown(over(site, { 'color.field': '#161616' }))).toEqual(['#161616', '#161616', '#123d33']);
    expect(shown(over(site, { 'color.on-field-action': '#2b2b2b' }))).toEqual(['#1f5a4c', '#1f5a4c', '#2b2b2b']);
  });

  // A dark brand the palette keeps, and a light one it has to darken before white text reads on it.
  it.each([
    { id: 'rondo', brand: '#1f5a4c', darkened: false },
    { id: 'rondo', brand: '#f2c230', darkened: true },
    { id: 'proof', brand: '#1f5a4c', darkened: false },
    { id: 'proof', brand: '#f2c230', darkened: true }
  ])(
    'takes the palette made from a brand, and still reads, in $id from $brand',
    ({ id, brand, darkened }) => {
      const palette = harmonizePalette({ brand, mood: 'neutral', tokens: look(id), pairs: RONDO_CONTRAST_PAIRS });
      expect(palette.unreadable).toEqual([]);
      expect(palette.brand !== brand).toBe(darkened);
      const [field, openingField, buttonText] = shown(over(look(id), palette.values));
      expect([field, openingField]).toEqual([palette.brand, palette.brand]);
      expect(buttonText).toBe(palette.values['color.brand-strong']);
    }
  );
});
