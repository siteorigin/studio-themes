import type { StyleVariation } from '@catalogue/content';
import { styleVariation } from '@catalogue/content-dsl';

// The sign remains light even when the page is dark. Its ink travels with it.
function palette(sign: string, ink: string, hover: string, paper: string, alternate: string, muted: string, rule: string, night = false) {
  const action = night ? sign : ink;
  return {
    'color.background': paper,
    'color.surface': paper,
    'color.surface-alt': alternate,
    'color.text': night ? '#f5f3ff' : ink,
    'color.muted': muted,
    'color.brand': action,
    'color.brand-strong': hover,
    'color.on-brand': night ? ink : paper,
    'color.accent': sign,
    'color.sign-ink': ink,
    'color.inverse': night ? '#222241' : ink,
    'color.on-inverse': '#fffef9',
    'color.border': rule,
    'color.focus': action,
    'color.error': night ? '#ff9b8f' : '#a21b12'
  };
}

export const VANTAGE_VARIATIONS: StyleVariation[] = [
  styleVariation({
    id: 'copybook', name: 'Copybook', tags: ['mint', 'green', 'services'],
    description: 'Mint and green-black for a practice that works in words.',
    tokens: { ...palette('#97e4c7', '#072f29', '#185448', '#fffef9', '#edf5ef', '#36584e', '#bed1c9'), 'color.directory-hover': '#00725c' }
  }),
  styleVariation({
    id: 'after-hours', name: 'After Hours', tags: ['dark', 'night', 'events', 'lilac'],
    description: 'A lilac sign over a midnight page for venues and live events.',
    tokens: palette('#b2adff', '#101024', '#d2ceff', '#101024', '#1c1c38', '#cccbe4', '#46465f', true)
  }),
  styleVariation({
    id: 'spoke', name: 'Spoke', tags: ['lime', 'shop', 'workshop', 'sport'],
    description: 'High-visibility lime and deep marine blue for a busy shop or workshop.',
    tokens: palette('#c9eb7a', '#082a3a', '#18526a', '#fbfdf9', '#edf3ee', '#3d5661', '#c0d0d2')
  }),
  styleVariation({
    id: 'orchard', name: 'Orchard', tags: ['warm', 'apricot', 'plum', 'school'],
    description: 'Apricot and damson on warm paper for classes and creative studios.',
    tokens: palette('#ffac79', '#3b122d', '#6b2851', '#fffaf3', '#f9eee4', '#624254', '#ddc8c2')
  })
];
