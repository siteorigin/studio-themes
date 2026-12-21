/**
 * The pieces Octavo's entry pages share: a ruled header with kicker, headline, deck and a line of facts, a reading
 * column, a related-reading strip and the previous and next links. Every element reads the entry it is shown for
 * through `{ $entry: field }`, so each page starts as a complete publication page that the author then edits like any
 * other. Nothing here needs a picture: every part that reads a field is shown only while the entry has it.
 */
import { tok } from '@catalogue/dsl';
import type { ContentBuilder } from '@catalogue/content-dsl';
import type { StyleProps } from '@shared/types';

/** A link that fills a 44px tap target (WCAG 2.5.5), its words aligned in it, however short an author's link text makes it. */
export const TAP_TARGET = 'display: inline-flex; align-items: center; min-height: 44px; min-width: 44px';

/** One centred column of the reading width, with the page's gutters at its sides. */
export const column = (extra: Record<string, unknown> = {}) => ({ layout: 'stack', width: 'fill', maxWidth: tok('container.reading'), marginInline: 'auto', ...extra });

/**
 * The reading measure of an entry page: about 68 characters of the body face a line, set from the body size so it
 * holds as the text grows from phone to desktop. The header, cover, text, colophon and neighbours all share it, so the
 * page has one start edge and one end edge from the headline to the last link.
 */
export const MEASURE = 'min(100%, calc(var(--so-text-body-size) * 31))';
export const measure = (extra: Record<string, unknown> = {}) => ({ layout: 'stack', width: 'fill', marginInline: 'auto', ...extra, customCss: `max-width: ${MEASURE}${extra.customCss ? `; ${extra.customCss}` : ''}` });

/** A wider column, for pages whose figure or facts sit beside their text. */
export const wide = (extra: Record<string, unknown> = {}) => ({ layout: 'stack', width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto', ...extra });

export interface MetaCell {
  id: string;
  field: string;
  name: string;
  /** Set for a date field: the machine-readable value of its time element. */
  datetime?: boolean;
  /** Set for a field that is rich text (`authors.links`: each credited author a link to their archive while they have one). */
  rich?: boolean;
}

/**
 * A line of small facts on one baseline, each shown only while the entry has it, with no stray separators. A group of
 * cells (`[date, readingTime]`) stays together and wraps as one, so a line never leaves one fact alone under the rest.
 */
export function metaLine(b: ContentBuilder, id: string, name: string, cells: Array<MetaCell | MetaCell[]>, onInk = false): string {
  const row = { layout: 'row', wrap: true, columnGap: tok('space.md'), rowGap: tok('space.2xs'), align: 'baseline' };
  const cell = (c: MetaCell) =>
    c.rich
      ? b.rich(c.id, { $entry: c.field }, { name: c.name, when: { $entry: c.field } })
      : b.text(c.id, 'span', { $entry: c.field }, { name: c.name, when: { $entry: c.field }, ...(c.datetime ? { datetime: { $entry: c.field } } : {}) });
  return b.el(id, 'div', { name, collapseEmpty: true, styles: { base: { ...row, textStyle: tok('text.small'), ...(onInk ? {} : { color: tok('color.muted') }), customCss: 'font-variant-numeric: tabular-nums' } } }, cells.map((c) =>
    Array.isArray(c) ? b.el(`${c[0].id}-group`, 'span', { name: c.map((x) => x.name).join(' and '), collapseEmpty: true, styles: { base: row } }, c.map(cell)) : cell(c)
  ));
}

export interface HeaderOptions {
  /** The entry field shown above the headline as a kicker (a topic, an issue number). */
  kicker?: string;
  meta?: Array<MetaCell | MetaCell[]>;
}

/**
 * The page's header, on the reading measure: kicker, headline and deck, then the facts hung from a hairline, as
 * Octavo's page intros are. The masthead's strong rule above it is the page's one heavy line, so the header opens on
 * space, not on a second rule.
 */
export function entryHeader(b: ContentBuilder, o: HeaderOptions = {}): string {
  const factsBlock = b.el('facts', 'div', { name: 'Facts', collapseEmpty: true, styles: { base: { layout: 'stack', gap: tok('space.2xs'), paddingBlockStart: tok('space.sm'), borderBlockStart: tok('border.default') } } }, o.meta?.length ? [metaLine(b, 'meta', 'Facts', o.meta)] : []);
  return b.el('header', 'header', { name: 'Header', styles: { base: { paddingBlockStart: tok('space.2xl'), paddingBlockEnd: tok('space.xl'), paddingInline: tok('container.gutter') } } }, [
    b.el('header-column', 'div', { name: 'Header column', styles: { base: measure({ gap: tok('space.sm') }) } }, [
      ...(o.kicker ? [b.text('kicker', 'p', { $entry: o.kicker }, { name: 'Kicker', when: { $entry: o.kicker }, styles: { textStyle: tok('text.eyebrow'), color: tok('color.brand') } })] : []),
      b.text('title', 'h1', { $entry: 'title' }, { name: 'Title', styles: { textStyle: tok('text.h1'), customCss: 'text-wrap: balance' } }),
      b.text('excerpt', 'p', { $entry: 'excerpt' }, { name: 'Deck', when: { $entry: 'excerpt' }, styles: { textStyle: tok('text.lead'), customCss: 'text-wrap: pretty; margin-block-end: var(--so-space-xs)' } }),
      factsBlock
    ])
  ]);
}

/** The theme's cover fields, each with the ink that is read on it. */
export type CoverInk = 'cover' | 'cover-2' | 'cover-3';
export const onInk = (ink: CoverInk) => ({ background: tok(`color.${ink}`), color: tok(`color.on-${ink}`) });

/** The page's start and end edges for words on a band that itself runs to the window's edges. */
export const PAGE_EDGE = 'max(var(--so-container-gutter), calc((100vw - var(--so-container-content)) / 2))';

/**
 * The start edge for words whose picture stands before them, shown only while the entry has none: beside a picture the
 * words keep `space.xl` from it, and with no picture they start where the page's other words do.
 */
export function startEdge(b: ContentBuilder): string {
  return b.el('start-edge', 'div', {
    name: 'Page edge',
    unless: { $entry: 'featuredImage' },
    styles: { base: { customCss: `flex: 0 0 0; margin-inline-end: calc(${PAGE_EDGE} - var(--so-space-xl))` }, phone: { customCss: 'flex: 0 0 0; margin-inline-end: 0' } }
  }, []);
}

export interface OpeningOptions {
  ink: CoverInk;
  /** Which side the picture fills. */
  picture: 'start' | 'end';
  /** The picture's shape while it stands alone above the words; beside them it takes the band's whole height. */
  shape: string;
  kicker?: string;
  facts?: Array<MetaCell | MetaCell[]>;
}

/**
 * Bars on one even beat, the taller ones rarer: layer by layer, each bar's beat, height and offset. Beats that share no
 * factor keep the row from repeating within a page's width.
 */
const WAVE_BARS: Array<[beat: number, height: number, offset: number]> = [[1, 9, 0], [2, 20, 0], [3, 34, 1], [5, 48, 2], [7, 62, 3], [11, 78, 4], [13, 90, 9], [17, 100, 6]];
/** A row of bars drawn as a voice's waveform: an ornament for a show's episodes. Nothing plays. */
export const WAVE = [
  'height: clamp(4rem, 9vw, 8rem)',
  `background-image: ${WAVE_BARS.map(() => 'linear-gradient(90deg,currentColor 3px,#0000 0)').join(',')}`,
  `background-size: ${WAVE_BARS.map(([beat, height]) => `${beat * 8}px ${height}%`).join(', ')}`,
  `background-position: ${WAVE_BARS.map(([, , offset]) => `${offset * 8}px 50%`).join(', ')}`,
  'background-repeat: repeat-x'
].join('; ');

/**
 * An opening printed as a cover: the entry's picture fills one side of the page, edge to edge, and the headline, the
 * deck and the facts stand on a field of cover ink beside it, or under it where there is no room for both. An entry
 * with no picture opens on the field alone. Links stay out of it (they sit in the text below), so every word on the
 * field is the field's own ink.
 */
export function coverOpening(b: ContentBuilder, o: OpeningOptions): string {
  const start = o.picture === 'start';
  const picture = b.image('art', { $entry: 'featuredImage' }, {
    name: 'Picture',
    when: { $entry: 'featuredImage' },
    styles: { base: { aspectRatio: o.shape, customCss: 'flex: 1.5 1 min(100%, 36rem); min-width: 0; max-width: 100%; height: auto; object-fit: cover' }, phone: { customCss: 'flex: 1 1 100%; min-width: 0; max-width: 100%; height: auto; min-height: 0; object-fit: cover' } }
  });
  const words = b.el('header-column', 'div', {
    name: 'Headline',
    styles: {
      base: {
        layout: 'stack',
        gap: tok('space.sm'),
        justify: 'end',
        paddingBlock: tok('space.2xl'),
        customCss: `flex: 1 1 min(100%, 26rem); min-width: 0; padding-inline: ${start ? `var(--so-space-xl) ${PAGE_EDGE}` : `${PAGE_EDGE} var(--so-space-xl)`}`
      },
      phone: { paddingBlock: tok('space.lg'), customCss: 'flex: 1 1 100%; min-width: 0; padding-inline: var(--so-container-gutter)' }
    }
  }, [
    ...(o.kicker ? [b.text('kicker', 'p', { $entry: o.kicker }, { name: 'Kicker', when: { $entry: o.kicker }, styles: { textStyle: tok('text.eyebrow') } })] : []),
    b.text('title', 'h1', { $entry: 'title' }, { name: 'Title', styles: { textStyle: tok('text.display'), customCss: 'text-wrap: balance; max-width: 16em' } }),
    b.text('excerpt', 'p', { $entry: 'excerpt' }, { name: 'Deck', when: { $entry: 'excerpt' }, styles: { textStyle: tok('text.lead'), customCss: 'text-wrap: pretty; max-width: 34em' } }),
    ...(o.facts?.length ? [b.el('facts', 'div', { name: 'Facts', collapseEmpty: true, styles: { base: { paddingBlockStart: tok('space.sm') } } }, [metaLine(b, 'meta', 'Facts', o.facts, true)])] : [])
  ]);
  return b.el('header', 'header', { name: 'Opening', styles: { base: { layout: 'row', wrap: true, align: 'stretch', gap: 0, marginBlockEnd: tok('space.2xl'), ...onInk(o.ink) } } }, start ? [picture, startEdge(b), words] : [words, picture]);
}

/** Who made the entry, on the reading measure under an opening, shown only while the entry names someone. */
export function credits(b: ContentBuilder, rows: Array<{ id: string; label: string; field: string }>): string {
  return b.el('credits-band', 'div', { name: 'Credits', collapseEmpty: true, styles: { base: { paddingBlockEnd: tok('space.lg'), paddingInline: tok('container.gutter') } } }, [
    b.el('credits', 'div', { name: 'Credits', collapseEmpty: true, styles: { base: measure({ layout: 'row', wrap: true, columnGap: tok('space.lg'), rowGap: tok('space.2xs'), align: 'baseline' }) } }, rows.map((r) =>
      b.el(`${r.id}-credit`, 'div', { name: r.label, collapseEmpty: true, styles: { base: { layout: 'row', wrap: true, columnGap: tok('space.xs'), align: 'baseline', textStyle: tok('text.h4') } } }, [
        b.text(`${r.id}-credit-label`, 'span', r.label, { name: 'Label', when: { $entry: r.field }, styles: { color: tok('color.muted') } }),
        b.rich(`${r.id}-names`, { $entry: r.field }, { name: 'Names', when: { $entry: r.field } })
      ])
    ))
  ]);
}

/**
 * The cover, shown only while the entry has one: on the reading measure, flush with the headline and the text, in the
 * theme's 3:2 story frame (the shape the archives and the front page show it in), so the owner's picture is cropped
 * the same everywhere. Only a short desktop window trims it, and never below 18rem.
 */
export function figure(b: ContentBuilder, field = 'featuredImage'): string {
  return b.el('figure-band', 'div', { name: 'Figure', collapseEmpty: true, styles: { base: { paddingBlockEnd: tok('space.xl'), paddingInline: tok('container.gutter') } } }, [
    b.el('figure-column', 'div', { name: 'Figure column', collapseEmpty: true, styles: { base: measure() } }, [
      b.image('image', { $entry: field }, { name: 'Cover', when: { $entry: field }, styles: { base: { width: 'fill', radius: tok('radius.sm'), aspectRatio: '3 / 2', customCss: 'object-fit: cover' }, desktop: { customCss: 'max-height: max(18rem, 62svh)' } } })
    ])
  ]);
}

/** One row of the colophon: a small label and the entry's links beside it, shown only while the entry has them. */
function colophonRow(b: ContentBuilder, id: string, label: string, field: string): string {
  return b.el(`${id}-row`, 'div', { name: label, collapseEmpty: true, styles: { base: { layout: 'stack', gap: 0, customCss: 'flex: 1 1 12rem; min-width: 0' }, phone: { customCss: 'flex: 1 1 9rem; min-width: 0' } } }, [
    b.text(`${id}-label`, 'p', label, { name: 'Label', when: { $entry: field }, styles: { textStyle: tok('text.eyebrow'), color: tok('color.muted') } }),
    b.rich(id, { $entry: field }, { name: 'Links', when: { $entry: field }, styles: { textStyle: tok('text.small'), customCss: 'font-size: var(--so-text-body-size)' } })
  ]);
}

export interface ReadingOptions {
  /** An entry's picture field shown after the text, from edge to edge: what the opening picture has become since. */
  lastPicture?: string;
  /**
   * The label over the entry's tags ("Tagged"); left out, the tags are not shown. Tags are the owner's own grouping,
   * kept apart from the byline, so the label never says who wrote the entry: a byline changed for one entry leaves
   * its tags as they were, and "More by" over them would invite the reader to someone it no longer credits (#332).
   */
  tags?: string;
  /** Whether the entry's topics close the text ("Filed under"). */
  topics?: boolean;
  /**
   * Whether the text ends on the square end mark (base.css.ts). On by default, for long reading (an article, an
   * edition, an episode); a profile or an appearance, whose text is a note and often ends on a link, leaves it off.
   */
  endMark?: boolean;
}

/**
 * The tag of a column whose text is a note rather than a piece to be read through: base.css.ts draws no end mark on
 * text directly inside a section (a site's customCss takes no custom properties, so the structure says it).
 */
export const NOTE_COLUMN = 'section';

/**
 * The reading text and its colophon: the text ends on a small square end mark (base.css.ts) unless told not to, then a hairline and the
 * entry's people and topics as links to their archives, side by side from tablet up, and a short author note while
 * the credited author has a biography of their own.
 */
export function reading(b: ContentBuilder, o: ReadingOptions = {}): string {
  // The last picture runs from edge to edge of the window; what a scrollbar takes of that width is clipped.
  const clip: Record<string, string> = o.lastPicture ? { customCss: 'overflow-x: clip' } : {};
  // Both collapse when the entry has no text and nothing for the colophon, so an empty entry leaves no padded band.
  return b.el('content', 'div', { name: 'Content', collapseEmpty: true, styles: { base: { paddingBlockEnd: tok('space.xl'), paddingInline: tok('container.gutter'), ...clip } } }, [
    b.el('column', o.endMark === false ? NOTE_COLUMN : 'div', { name: 'Reading column', collapseEmpty: true, styles: { base: measure({ gap: tok('space.xl') }) } }, [
      b.rich('body', { $entry: 'body' }, { name: 'Text', when: { $entry: 'body' } }),
      ...(o.lastPicture
        ? [
            b.image('last-picture', { $entry: o.lastPicture }, {
              name: 'Last picture',
              when: { $entry: o.lastPicture },
              styles: {
                base: { width: '100vw', aspectRatio: '5 / 3', marginInline: 'calc(50% - 50vw)', marginBlock: tok('space.lg'), customCss: 'max-width: none; max-height: 56rem; object-fit: cover; object-position: 50% 75%' },
                phone: { aspectRatio: '3 / 2', marginBlock: tok('space.sm'), customCss: 'max-width: none; max-height: none; object-fit: cover; object-position: 50% 75%' }
              }
            })
          ]
        : []),
      b.el('colophon', 'footer', { name: 'Colophon', collapseEmpty: true, styles: { base: { layout: 'stack', gap: tok('space.md'), paddingBlockStart: tok('space.md'), borderBlockStart: tok('border.default') } } }, [
        b.el('colophon-row', 'div', { name: 'People and topics', collapseEmpty: true, styles: { base: { layout: 'row', wrap: true, columnGap: tok('space.lg'), rowGap: tok('space.md') } } }, [
          ...(o.tags ? [colophonRow(b, 'tags', o.tags, 'tags.links')] : []),
          ...(o.topics ? [colophonRow(b, 'topics', 'Filed under', 'categories.links')] : [])
        ]),
        // A directory author's own note, while they have one: their portrait when there is one, their name, the note.
        b.el('author-note', 'div', { name: 'About the author', when: { $entry: 'author.bio' }, styles: { base: { layout: 'row', gap: tok('space.md'), align: 'start' } } }, [
          b.image('author-avatar', { $entry: 'author.avatar' }, { name: 'Portrait', when: { $entry: 'author.avatar' }, styles: { width: '64px', aspectRatio: '1 / 1', radius: tok('radius.sm'), customCss: 'flex: 0 0 auto' } }),
          b.el('author-text', 'div', { name: 'Name and note', styles: { base: { layout: 'stack', gap: tok('space.2xs'), customCss: 'flex: 1 1 0; min-width: 0' } } }, [
            b.text('author-name', 'p', { $entry: 'author.name' }, { name: 'Name', styles: { textStyle: tok('text.h4') } }),
            b.text('author-bio', 'p', { $entry: 'author.bio' }, { name: 'Note', styles: { textStyle: tok('text.small'), color: tok('color.muted') } })
          ])
        ])
      ])
    ])
  ]);
}

/**
 * What a person is known for saying, across the page: their note, then a sentence of theirs at the display size. The
 * column is an aside, which is what base.css.ts sets that sentence by; like any note it takes no end mark.
 */
export function saying(b: ContentBuilder): string {
  return b.el('content', 'div', { name: 'Content', collapseEmpty: true, styles: { base: { paddingBlockEnd: tok('space.2xl'), paddingInline: tok('container.gutter') } } }, [
    b.el('column', 'aside', { name: 'In their words', collapseEmpty: true, styles: { base: wide() } }, [
      b.rich('body', { $entry: 'body' }, { name: 'Text', when: { $entry: 'body' } })
    ])
  ]);
}

/**
 * The text of a page of prose, larger than an article's on the same measure, its date and topic under it. A section within a
 * section is what base.css.ts indents the paragraphs by.
 */
export function prose(b: ContentBuilder): string {
  return b.el('content', 'section', { name: 'Content', collapseEmpty: true, styles: { base: { paddingBlockEnd: tok('space.2xl'), paddingInline: tok('container.gutter') } } }, [
    b.el('column', 'section', { name: 'Page', collapseEmpty: true, styles: { base: measure({ gap: tok('space.xl') }) } }, [
      b.rich('body', { $entry: 'body' }, { name: 'Text', when: { $entry: 'body' } }),
      metaLine(b, 'meta', 'Date and topic', [
        { id: 'date', field: 'publishedAt', name: 'Date', datetime: true },
        { id: 'topic', field: 'categories.links', name: 'Topic', rich: true }
      ])
    ])
  ]);
}

/**
 * The signup a newsletter edition earns: after the reader has read the sample, never inside it. Not connected to a
 * form service until the owner connects one, and it says so rather than claiming success.
 */
export function editionSignup(b: ContentBuilder): string {
  const signup = b.place('block.signup', {
    eyebrow: '',
    heading: 'Get the next edition',
    headingLevel: 'h2',
    lead: 'New editions by email, on the day they are published.',
    endpoint: '',
    accessKey: ''
  }, { variant: { frame: 'band' } });
  return b.el('signup-band', 'div', { name: 'Signup', styles: { base: { paddingBlockEnd: tok('space.xl'), paddingInline: tok('container.gutter') } } }, [
    b.el('signup-column', 'div', { name: 'Signup column', styles: { base: measure() } }, [signup])
  ]);
}

/**
 * More from the same collection, never the entry itself (Studio's feed leaves it out on an entry's own page)
 * nor the two entries the previous and next links already offer: Studio leaves out the previous one, and the list the
 * next, so it asks for one more than it shows.
 */
export function related(b: ContentBuilder, heading: string, layout: 'rows' | 'ledger' | 'grid' | 'board' = 'rows', count = 3, showAuthor = true, thumbnail: 'landscape' | 'square' = 'landscape', numbers = false): string {
  return b.place(
    'blog.posts',
    { heading, eyebrow: '', count: count + 1, limit: count, leaveOut: { $entry: 'prevEntry' }, leaveOutAlso: { $entry: 'nextEntry' }, hideWhenEmpty: true, collection: '', showAuthor },
    { id: 'related', variant: { layout, tone: 'muted', ...(thumbnail === 'square' ? { thumbnail } : {}), ...(numbers ? { numbers: 'title' } : {}) }, ...(layout === 'grid' ? { overrides: { cardImage: { base: { aspectRatio: '4 / 3' } } } } : {}) }
  );
}

/**
 * What the previous and next links are called. Studio's previous entry is the one listed before this one in the
 * collection's order, newest first for a dated collection, so a dated series says Newer and Older (an appearance,
 * Later and Earlier) rather than calling a newer issue "Previous"; an undated list keeps Previous and Next.
 */
export const DATED: [string, string] = ['Newer', 'Older'];
export const SCHEDULED: [string, string] = ['Later', 'Earlier'];

/**
 * Previous and next entries, closing the reading measure before the related band: two cells hung from a hairline,
 * each one link holding its direction and the entry's title in heading type, so the link names where it goes. A lone
 * link keeps the start edge. `inline` places it inside a layout's own text column, at that column's width; `stacked` gives each link the
 * whole measure, for stories whose headlines run long.
 */
export function neighbours(b: ContentBuilder, place: 'reading' | 'inline' | 'stacked' = 'reading', labels: [string, string] = ['Previous', 'Next']): string {
  const span = place === 'inline' ? (extra: Record<string, unknown>) => ({ layout: 'row', width: 'fill', ...extra }) : measure;
  const band: StyleProps = place === 'inline' ? { paddingBlockStart: tok('space.lg') } : { paddingBlockStart: 0, paddingBlockEnd: tok('space.2xl'), paddingInline: tok('container.gutter') };
  const cell = (id: string, field: 'prevEntry' | 'nextEntry', label: string) =>
    b.el(id, 'div', { name: label, link: { $entry: field }, interactionGroup: true, when: { $entry: field }, styles: { base: { layout: 'stack', gap: tok('space.2xs'), paddingBlock: tok('space.sm'), borderBlockStart: tok('border.default'), color: tok('color.text'), customCss: `flex: 1 1 ${place === 'stacked' ? '100%' : '14rem'}; min-width: 0; min-height: 44px` } } }, [
      b.text(`${id}-label`, 'span', label, { name: 'Direction', styles: { textStyle: tok('text.eyebrow'), color: tok('color.muted') } }),
      b.text(`${id}-title`, 'span', { $entry: `${field}.title` }, {
        name: 'Title',
        styles: {
          base: { textStyle: tok('text.h4'), customCss: 'text-wrap: pretty; text-decoration-line: underline; text-decoration-color: transparent; text-underline-offset: 0.2em; text-decoration-thickness: 1px; transition: text-decoration-color 150ms' },
          'base:groupHover': { textDecorationColor: 'currentColor' }
        }
      })
    ]);
  return b.el('more', 'nav', { name: 'Previous and next', ariaLabel: { $entry: 'entryNavLabel' }, collapseEmpty: true, styles: { base: band } }, [
    b.el('more-row', 'div', { name: 'Links', collapseEmpty: true, styles: { base: span({ layout: 'row', wrap: true, columnGap: tok('space.lg'), rowGap: 0 }) } }, [
      cell('prev', 'prevEntry', labels[0]),
      cell('next', 'nextEntry', labels[1])
    ])
  ]);
}
