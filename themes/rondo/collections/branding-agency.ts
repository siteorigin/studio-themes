/**
 * The collection layouts of the Form & Signal kit: one for a case study (a project) and one for a service.
 *
 * Both read the entry through `{ $entry: ... }`, and every optional part sits in a wrapper that vanishes with its
 * field, so a project with no outcome or no gallery, or a service with no picture, is still a complete page. They are
 * laid on the site's twelve columns and step: each block starts further in, or further out, than the one before it.
 *
 * A project's custom fields (declared by the kit): clientLabel, sector, year, credits, brief, approach, mark, wholeMark, made, outcome, detail, detailCaption, process, processCaption, gallery.
 * A service's: scope, deliverables, bestFor, timescale, sampleHeading, sampleText, sampleImage, sampleCredit.
 *
 * A service has an example when it has the example's headline or its picture, on its own page and on the index alike; the
 * example's text and whose it is only add to one.
 */
import { tok } from '@catalogue/dsl';
import { collectionLayout, collectionLink, pageLink } from '@catalogue/content-dsl';
import type { ContentBuilder } from '@catalogue/content-dsl';
import type { ResponsiveStyles, StyleProps } from '@shared/types';
import { ROW_LINK, archiveClose, archiveLead, archiveList, entryNav, enquiryRow, rowCue, rowTitle } from './parts';

/** The page's twelve columns, which collapse to one on a phone. */
const COLUMNS = { layout: 'grid', columns: 12, columnGap: tok('space.lg'), rowGap: tok('space.lg') };
const ONE_COLUMN = { columns: 1 };
/** One column with a rail label close over its content. */
const RAILED_COLUMN = { columns: 1, rowGap: tok('space.sm') };
/** One child's place on the twelve columns (from tablet up). */
const at = (start: number, span: number, extra: Record<string, unknown> = {}) => ({ columnStart: String(start), columnSpan: String(span), ...extra });

/**
 * A band of the page: padded to the gutters, its content held to the content width. Its twelve columns hold from tablet
 * up, where its children's places on them apply, and collapse to one on a phone. A `railed` band (a label in the
 * rail beside its content) keeps the label close over its content once the columns collapse. With nothing in it, it goes,
 * its padding with it.
 */
function band(b: ContentBuilder, id: string, name: string, children: string[], opts: { outer?: Record<string, unknown>; inner?: Record<string, unknown>; tag?: string; when?: { $entry: string }; unless?: { $entry: string }; railed?: boolean } = {}): string {
  const collapsed = opts.railed ? RAILED_COLUMN : ONE_COLUMN;
  const inner = b.el(`${id}-inner`, 'div', { name: `${name} (content)`, collapseEmpty: true, styles: { base: { width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto', ...COLUMNS, ...opts.inner }, phone: collapsed } }, children);
  return b.el(id, (opts.tag ?? 'div') as 'div', { name, ...(opts.when ? { when: opts.when } : {}), ...(opts.unless ? { unless: opts.unless } : {}), collapseEmpty: true, styles: { base: { paddingInline: tok('container.gutter'), ...opts.outer } } }, [inner]);
}

/** The ground a mark stands on where its project asks for the whole of it. */
const WHOLE = { objectFit: 'contain', background: tok('color.surface-alt'), paddingInline: '8%' } as const;
/**
 * A client's mark, in one square: cropped to fill it, or whole on a quiet ground where the project says so
 * (`field.wholeMark`). One of the two is drawn.
 */
const eitherMark = (b: ContentBuilder, id: string, name: string, from: '$entry' | '$item', styles: ResponsiveStyles): string[] => {
  const ref = (field: string) => ({ [from]: field }) as { $entry: string };
  const whole = ref('field.wholeMark');
  return [
    b.image(id, ref('field.mark'), { name, unless: whole, styles: { ...styles, base: { ...styles.base, objectFit: 'cover' } } }),
    b.image(`${id}-whole`, ref('field.mark'), { name: `${name} (whole)`, when: whole, styles: { ...styles, base: { ...styles.base, ...WHOLE } } })
  ];
};

export const CASE_LAYOUT = collectionLayout(
  {
    id: 'branding-agency-case',
    name: 'Case study (Form & Signal)',
    description: 'A project that opens on the client’s mark at three sizes in a rising stair, the largest on the thing it was made for, under the name and the idea; then the work in use across the page, the story in a narrow column beside the cover, the gallery and an optional outcome on a solid field.',
    tags: ['case study', 'project', 'portfolio', 'branding', 'identity'],
    target: 'entry',
    kind: 'editorial'
  },
  (b) => {
    // Opening: the client's mark three times in its own colour, each about twice the one before, standing on one line as a
    // stair that climbs to the header and off the page's end edge. The name and what was decided stand over its low steps.
    // The largest is the mark on the thing it was made for, where there is a picture of it.
    const LEAD = { layout: 'stack', gap: tok('space.sm'), paddingBlock: tok('space.lg'), paddingInline: tok('container.gutter'), minWidth: '0' };
    const step = (id: string, name: string) =>
      eitherMark(b, `mark-${id}`, name, '$entry', { base: { gridArea: id, alignSelf: 'end', width: 'fill', aspectRatio: '1 / 1' }, phone: { gridArea: id } });
    const square = { width: 'fill', aspectRatio: '1 / 1', objectFit: 'cover' };
    const marks = b.el(
      'marks',
      'div',
      {
        name: 'Opening with the mark',
        when: { $entry: 'field.mark' },
        styles: {
          base: { layout: 'grid', gridTemplate: '14fr 31fr 55fr', gridTemplateAreas: '"words words large" "small middle large"', gridTemplateRows: '1fr auto', gap: '0' },
          tablet: { gridTemplateAreas: '"words words words" "small middle large"', gridTemplateRows: 'auto auto' },
          phone: { gridTemplate: '14fr 31fr 55fr', gridTemplateAreas: '"words words words" "small middle large"', gridTemplateRows: 'auto auto' }
        }
      },
      [
        b.el('marks-words', 'div', { name: 'Name and idea', styles: { base: { ...LEAD, gridArea: 'words' }, phone: { gridArea: 'words', paddingBlock: tok('space.lg') } } }, [
          b.text('title', 'h1', { $entry: 'title' }, { name: 'Title', styles: { base: { textStyle: tok('text.h1'), fontSize: 'clamp(2.6rem, 0.6rem + 4.2vw, 5.25rem)', overflowWrap: 'break-word' } } }),
          b.text('marks-approach', 'p', { $entry: 'field.approach' }, { name: 'The idea', when: { $entry: 'field.approach' }, styles: { base: { textStyle: tok('text.h3'), maxWidth: '22em' } } })
        ]),
        ...step('small', 'The mark, small'),
        ...step('middle', 'The mark, larger'),
        b.el('mark-large', 'div', { name: 'The mark, largest', styles: { base: { gridArea: 'large', alignSelf: 'end' }, phone: { gridArea: 'large' } } }, [
          b.el('mark-made', 'div', { name: 'On its surface', when: { $entry: 'field.made' } }, [b.image('mark-made-image', { $entry: 'field.made' }, { name: 'The mark on its surface', styles: square })]),
          b.el('mark-flat', 'div', { name: 'As drawn', unless: { $entry: 'field.made' } }, eitherMark(b, 'mark-flat-image', 'The mark, largest', '$entry', { base: { width: 'fill', aspectRatio: '1 / 1' } }))
        ])
      ]
    );

    // With no mark, the name and the idea open the page across its width.
    const opening = b.el('opening', 'div', { name: 'Opening without a mark', unless: { $entry: 'field.mark' }, styles: { base: { ...LEAD, width: 'fill', maxWidth: 'calc(var(--so-container-content) + 2 * var(--so-container-gutter))', marginInline: 'auto' } } }, [
      b.text('title-plain', 'h1', { $entry: 'title' }, { name: 'Title', styles: { textStyle: tok('text.display'), overflowWrap: 'break-word' } }),
      b.text('approach-plain', 'p', { $entry: 'field.approach' }, { name: 'The idea', when: { $entry: 'field.approach' }, styles: { textStyle: tok('text.h3'), maxWidth: '30em' } })
    ]);

    // The thing in use across the whole page, touching the stair.
    const detail = b.el('detail', 'figure', { name: 'Detail', when: { $entry: 'field.detail' }, collapseEmpty: true, styles: { base: { width: 'fill', layout: 'stack', gap: tok('space.sm') } } }, [
      b.image('detail-image', { $entry: 'field.detail' }, { name: 'Detail picture', styles: { base: { width: 'fill', aspectRatio: '2 / 1', objectFit: 'cover' }, phone: { aspectRatio: '4 / 3' } } }),
      b.text('detail-caption', 'figcaption', { $entry: 'field.detailCaption' }, { name: 'Detail caption', when: { $entry: 'field.detailCaption' }, styles: { textStyle: tok('text.small'), color: tok('color.muted'), paddingInline: tok('container.gutter') } })
    ]);

    // What was asked and what was made, in a narrow column, beside everything laid out together, which runs off the end edge.
    const work = b.el('work', 'div', { name: 'The work', collapseEmpty: true, styles: { base: { paddingBlock: tok('space.2xl'), paddingInlineStart: 'max(var(--so-container-gutter), (100vw - var(--so-container-content)) / 2)' }, tablet: { paddingInlineStart: '0' }, phone: { paddingInlineStart: '0' } } }, [
      b.el('work-columns', 'div', { name: 'The work (content)', collapseEmpty: true, styles: { base: { layout: 'row', align: 'end', gap: tok('space.xl') }, tablet: { layout: 'stack', align: 'stretch' }, phone: { layout: 'stack', align: 'stretch' } } }, [
        b.el('work-text', 'div', { name: 'Text', collapseEmpty: true, styles: { base: { layout: 'stack', gap: tok('space.md'), minWidth: '0', customCss: 'flex: 4 1 0' }, tablet: { customCss: 'flex: none', paddingInline: tok('container.gutter') }, phone: { customCss: 'flex: none', paddingInline: tok('container.gutter') } } }, [
          b.text('brief', 'p', { $entry: 'field.brief' }, { name: 'What was asked', when: { $entry: 'field.brief' }, styles: { textStyle: tok('text.lead') } }),
          b.rich('body', { $entry: 'body' }, { name: 'Text' }),
          b.el('client', 'div', { name: 'Client, sector and year', collapseEmpty: true, styles: { base: { layout: 'row', wrap: true, columnGap: tok('space.md'), rowGap: '0', textStyle: tok('text.small'), color: tok('color.muted') } } }, [
            b.text('client-label', 'p', { $entry: 'field.clientLabel' }, { name: 'Client', when: { $entry: 'field.clientLabel' } }),
            b.text('client-sector', 'p', { $entry: 'field.sector' }, { name: 'Sector', when: { $entry: 'field.sector' } }),
            b.text('client-year', 'p', { $entry: 'field.year' }, { name: 'Year', when: { $entry: 'field.year' } })
          ]),
          // Who else made it, a line each, under the client: the column grows and the stair above keeps its shape.
          b.el('credits', 'div', { name: 'Credits', when: { $entry: 'field.credits' }, styles: { base: { textStyle: tok('text.small'), color: tok('color.muted') } } }, [
            b.rich('credits-list', { $entry: 'field.credits' }, { name: 'Credits', styles: { textStyle: tok('text.small') } })
          ])
        ]),
        b.el('cover', 'div', { name: 'Cover', when: { $entry: 'featuredImage' }, styles: { base: { minWidth: '0', customCss: 'flex: 8 1 0' }, tablet: { customCss: 'flex: none' }, phone: { customCss: 'flex: none' } } }, [
          b.image('cover-image', { $entry: 'featuredImage' }, { name: 'Cover', styles: { width: 'fill', aspectRatio: '3 / 2', objectFit: 'cover' } })
        ])
      ])
    ]);

    // The process picture, narrower and stepped in, with its caption: the working beside the finished piece.
    const process = band(
      b,
      'process',
      'Process',
      [
        b.el('process-figure', 'figure', { name: 'Process', styles: { base: at(1, 7, { layout: 'stack', gap: tok('space.sm') }) } }, [
          b.image('process-image', { $entry: 'field.process' }, { name: 'Process picture', styles: { width: 'fill', aspectRatio: '4 / 3', objectFit: 'cover' } }),
          b.text('process-caption', 'figcaption', { $entry: 'field.processCaption' }, { name: 'Process caption', when: { $entry: 'field.processCaption' }, styles: { textStyle: tok('text.small'), color: tok('color.muted') } })
        ])
      ],
      { when: { $entry: 'field.process' }, outer: { paddingBlock: tok('space.xl') } }
    );

    // The gallery of the entry's own pictures, with its captions; nothing when it has none.
    const gallery = b.el('gallery', 'div', { name: 'Gallery', when: { $entry: 'field.gallery' }, collapseEmpty: true }, [
      b.place('media.gallery', { eyebrow: 'In use', heading: 'The work, applied', lead: '', images: { $entry: 'field.gallery' } }, { id: 'gallery-section', variant: { tone: 'default' } })
    ]);

    // The outcome, on a solid field, only when the owner has written one.
    const outcome = b.el('outcome', 'div', { name: 'Outcome', when: { $entry: 'field.outcome' }, collapseEmpty: true, styles: { base: { paddingInline: tok('container.gutter'), paddingBlock: tok('space.xl') } } }, [
      b.el(
        'outcome-panel',
        'div',
        { name: 'Outcome panel', styles: { base: { width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto', ...COLUMNS, paddingBlock: tok('space.3xl'), paddingInline: tok('container.gutter'), background: tok('color.field'), color: tok('color.on-field') }, phone: RAILED_COLUMN } },
        [
          b.text('outcome-label', 'p', 'Where it landed', { name: 'Outcome label', styles: { base: at(1, 3, { textStyle: tok('text.eyebrow') }) } }),
          b.text('outcome-text', 'p', { $entry: 'field.outcome' }, { name: 'Outcome', styles: { base: at(4, 8, { textStyle: tok('text.h2') }) } })
        ]
      )
    ]);

    return [b.el('case', 'article', { name: 'Case study' }, [
        marks,
        opening,
        detail,
        work,
        process,
        gallery,
        outcome,
        enquiryRow(b, 'What should people recognise?', 'Start a project', pageLink('start'), 'field'),
        entryNav(b, 'Next project', 'Previous project', { label: 'All projects', link: collectionLink('projects') }, 'band')
      ])];
  }
);

export const SERVICE_LAYOUT = collectionLayout(
  {
    id: 'branding-agency-service',
    name: 'Service (Form & Signal)',
    description: 'A service page: its name across the page, an example of what it hands over on a solid field, what you keep set large beside what it covers, who it suits and how long it takes, a short narrative, and a way to start a project.',
    tags: ['service', 'branding', 'scope', 'deliverables'],
    target: 'entry',
    kind: 'editorial'
  },
  (b) => {
    const opening = band(
      b,
      'opening',
      'Opening',
      [
        b.text('title', 'h1', { $entry: 'title' }, { name: 'Title', styles: { base: at(1, 10, { textStyle: tok('text.display') }) } }),
        b.text('excerpt', 'p', { $entry: 'excerpt' }, { name: 'Summary', when: { $entry: 'excerpt' }, styles: { base: at(6, 7, { textStyle: tok('text.lead') }) } })
      ],
      { outer: { paddingBlock: tok('space.2xl') } }
    );

    // What the service hands over, made for one client and shown on the kit's field: a sheet with its words, its picture, or
    // both side by side. Filled with the same client on every service, the pages follow one job from start to finish. It is
    // there when the example has a headline or a picture, as on the index: the sheet collapses with neither, and whose it is
    // stands under each case of its own, so it never shows alone.
    const credit = (id: string) => b.text(id, 'p', { $entry: 'field.sampleCredit' }, { name: 'Whose it is', when: { $entry: 'field.sampleCredit' }, styles: { textStyle: tok('text.small') } });
    const sample = b.el('sample', 'section', { name: 'An example of the work', collapseEmpty: true, styles: { base: { paddingInline: tok('container.gutter'), paddingBlock: tok('space.2xl'), background: tok('color.field'), color: tok('color.on-field') }, phone: { paddingBlock: tok('space.lg') } } }, [
      b.el('sample-inner', 'div', { name: 'Example (content)', collapseEmpty: true, styles: { base: { layout: 'stack', gap: tok('space.md'), width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto' } } }, [
        b.el('sample-sheet', 'div', { name: 'Sheet', collapseEmpty: true, styles: { base: { layout: 'row', wrap: true, align: 'stretch', width: '84%', background: tok('color.background'), color: tok('color.text') }, tablet: { width: 'fill' }, phone: { width: 'fill' } } }, [
          b.el('sample-words', 'div', { name: 'Words', when: { $entry: 'field.sampleHeading' }, styles: { base: { layout: 'stack', justify: 'space-between', gap: tok('space.xl'), minWidth: '0', paddingBlock: tok('space.xl'), paddingInline: tok('space.xl'), containerType: 'inline-size', customCss: 'flex: 1 1 22rem' }, phone: { paddingBlock: tok('space.lg'), paddingInline: tok('space.lg'), gap: tok('space.lg'), customCss: 'flex: 1 1 100%' } } }, [
            // Measured against its own column, so its longest word holds beside a picture and on a small phone.
            b.text('sample-heading', 'p', { $entry: 'field.sampleHeading' }, { name: 'Headline', styles: { base: { textStyle: tok('text.display'), fontSize: 'min(var(--so-text-display-size), 11.2cqi)', overflowWrap: 'break-word' } } }),
            b.el('sample-text', 'div', { name: 'Text', when: { $entry: 'field.sampleText' }, styles: { base: { maxWidth: '30em' } } }, [b.rich('sample-rich', { $entry: 'field.sampleText' }, { name: 'Text', styles: { textStyle: tok('text.lead') } })])
          ]),
          b.el('sample-picture', 'div', { name: 'Picture', when: { $entry: 'field.sampleImage' }, styles: { base: { minWidth: '0', customCss: 'flex: 1 1 24rem' }, phone: { customCss: 'flex: 1 1 100%' } } }, [
            b.image('sample-image', { $entry: 'field.sampleImage' }, { name: 'Picture', styles: { width: 'fill', height: '100%', aspectRatio: '3 / 2', objectFit: 'cover' } })
          ])
        ]),
        b.el('sample-foot', 'div', { name: 'Under a headline', when: { $entry: 'field.sampleHeading' }, collapseEmpty: true }, [credit('sample-credit')]),
        b.el('sample-picture-foot', 'div', { name: 'Under a picture alone', when: { $entry: 'field.sampleImage' }, unless: { $entry: 'field.sampleHeading' }, collapseEmpty: true }, [credit('sample-picture-credit')])
      ])
    ]);

    // A service with no example keeps its picture.
    const picture = b.el('picture', 'div', { name: 'Picture', when: { $entry: 'featuredImage' }, unless: { $entry: 'field.sampleHeading' }, collapseEmpty: true, styles: { base: { paddingInline: tok('container.gutter'), paddingBlockStart: tok('space.2xl') } } }, [
      b.el('picture-frame', 'div', { name: 'Picture frame', unless: { $entry: 'field.sampleImage' }, styles: { base: { width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto' } } }, [
        b.image('picture-image', { $entry: 'featuredImage' }, { name: 'Picture', styles: { width: 'fill', aspectRatio: '16 / 9', objectFit: 'cover' } })
      ])
    ]);

    // What the client keeps, set large, and beside it the plain terms: what it covers, who it suits, how long it takes.
    const term = (id: string, field: string) => b.text(id, 'p', { $entry: field }, { name: id, when: { $entry: field }, styles: { textStyle: tok('text.body') } });
    const keep = band(
      b,
      'keep',
      'Yours to keep',
      [
        b.el('keep-list', 'div', { name: 'What you receive', when: { $entry: 'field.deliverables' }, styles: { base: at(1, 7, { layout: 'stack', gap: tok('space.lg') }) } }, [
          b.text('keep-heading', 'h2', 'Yours to keep', { name: 'Heading', styles: { textStyle: tok('text.h1') } }),
          b.rich('deliverables-text', { $entry: 'field.deliverables' }, { name: 'What you receive', styles: { textStyle: tok('text.h3') } })
        ]),
        b.el('terms', 'div', { name: 'Terms', collapseEmpty: true, styles: { base: at(9, 4, { layout: 'stack', gap: tok('space.md'), alignSelf: 'end' }) } }, [
          term('scope-text', 'field.scope'),
          term('best-for-text', 'field.bestFor'),
          b.text('timescale-text', 'p', { $entry: 'field.timescale' }, { name: 'Timescale', when: { $entry: 'field.timescale' }, styles: { textStyle: tok('text.h3') } })
        ])
      ],
      { outer: { paddingBlock: tok('space.3xl') } }
    );

    const narrative = band(
      b,
      'narrative',
      'How it runs',
      [b.el('narrative-column', 'div', { name: 'Text', styles: { base: at(1, 12), desktop: { customCss: 'columns: 2; column-gap: 4rem' } } }, [b.rich('body', { $entry: 'body' }, { name: 'Text' })])],
      { when: { $entry: 'body' }, outer: { paddingBlockEnd: tok('space.3xl') } }
    );

    const next = enquiryRow(b, 'Argue with us about yours.', 'Start a project', pageLink('start'), 'field');

    return [b.el('service', 'article', { name: 'Service' }, [opening, sample, picture, keep, narrative, next, entryNav(b, 'Next service', 'Previous service', { label: 'All services', link: collectionLink('services') })])];
  }
);

/**
 * The work index: each project a band across the whole page, its mark as flat artwork beside the same mark on something
 * real, so the page is a stack of the clients' own colours. The band keeps its proportions on a phone. The name stands
 * under it, with the disciplines and the summary; band and words are one link to the project.
 */
export const WORK_INDEX_LAYOUT = collectionLayout(
  {
    id: 'branding-agency-work',
    name: 'Work index (Form & Signal)',
    description: 'The index of projects: each a band across the page, the client’s mark as flat artwork beside its cover at one height, with the title at its largest, the disciplines and the summary beneath; the whole row is one link to the case study.',
    tags: ['work', 'index', 'portfolio', 'case studies', 'branding'],
    target: 'archive',
    kind: 'editorial'
  },
  (b) => {
    const half = (id: string, name: string, ref: string, share: number, pictures: string[]) =>
      b.el(id, 'div', { name, when: { $item: ref }, styles: { base: { minWidth: '0', customCss: `flex: ${share} 1 0` } } }, pictures);
    const strip = b.el('row-band', 'div', { name: 'Mark and cover', styles: { base: { layout: 'row', align: 'stretch', width: 'fill', aspectRatio: '5 / 2' } } }, [
      half('row-mark', 'Mark', 'field.mark', 2, eitherMark(b, 'row-mark-image', 'Mark', '$item', { base: { width: 'fill', height: '100%' } })),
      half('row-picture', 'Cover', 'featuredImage', 3, [b.image('row-picture-image', { $item: 'featuredImage' }, { name: 'Cover', styles: { width: 'fill', height: '100%', objectFit: 'cover' } })])
    ]);
    const words = b.el('row-words', 'div', { name: 'Text', styles: { base: { layout: 'grid', gridTemplate: 'minmax(auto, 1fr) minmax(0, 1fr)', columnGap: tok('space.xl'), rowGap: tok('space.xs'), width: 'fill', paddingBlock: 'var(--so-space-lg) var(--so-space-2xl)', paddingInline: 'max(var(--so-container-gutter), (100% - var(--so-container-content)) / 2)' }, phone: { gridTemplate: '1fr', paddingBlock: 'var(--so-space-md) var(--so-space-xl)' } } }, [
      // The title's column widens to its longest word, up to three fifths of the page, so a long name is never cut in two.
      b.text('row-title', 'h2', { $item: 'title' }, { name: 'Title', styles: { base: { textStyle: tok('text.h1'), minWidth: 'auto', maxWidth: 'min(60vw, var(--so-container-content) * 0.6)', overflowWrap: 'break-word' }, phone: { minWidth: '0', maxWidth: 'none' } } }),
      b.el('row-about', 'div', { name: 'About the project', collapseEmpty: true, styles: { base: { layout: 'stack', gap: tok('space.2xs') } } }, [
        b.text('row-excerpt', 'p', { $item: 'excerpt' }, { name: 'Excerpt', when: { $item: 'excerpt' }, styles: { textStyle: tok('text.lead') } }),
        b.text('row-disciplines', 'p', { $item: 'categories' }, { name: 'Disciplines', when: { $item: 'categories' }, styles: { color: tok('color.muted') } })
      ])
    ]);
    const row = b.el('row', 'article', { name: 'Project', ...ROW_LINK, styles: { base: { layout: 'stack', gap: '0' } } }, [strip, words]);
    return [
      archiveLead(b, 'Each mark, beside something it was put on. The clients are fictional.', { filters: true, flush: true }),
      archiveList(b, 'Projects on this page', row, { base: { layout: 'stack' } }, true),
      archiveClose(b, 'Bring us the problem.', 'Start a project', pageLink('start'), 'field')
    ];
  }
);

/**
 * How the joined sheets share a row: three to a row on a wide screen, two on a tablet and one on a phone. A sheet starts at
 * four thirteenths of a wide row and grows (`data-rondo-sheets`, base.css): the middle one of three takes the thirteenth
 * left over, which makes the row 4:5:4, and those of a short last row fill it, so any number of services leaves no gap.
 */
const SHEET_SHARE = {
  base: { customCss: 'flex-basis: 30.769%' },
  tablet: { customCss: 'flex-basis: 50%' },
  phone: { customCss: 'flex-basis: 100%' }
};

/**
 * One service as something it made: its name and summary, then its example (the picture with its line under it, or the line
 * alone on the field's colour), and at the foot the bakery's own rule obeyed: a quarter circle in a bottom corner. Without an
 * example it shows its cover, and with neither its name and summary take the field themselves, so a service just added is a
 * whole sheet beside the others.
 *
 * Each case is a column of its own that fills the sheet down to the foot, and shows only where it has something in it: a
 * layout's loop can't collapse an empty container (`collapseEmpty`), and an empty one would take a share of the height.
 */
function serviceSheet(b: ContentBuilder): string {
  const FILL = { layout: 'stack', minWidth: '0', customCss: 'flex: 1 1 auto' };
  const INSET = { paddingBlock: tok('space.lg'), paddingInline: tok('space.lg') };
  const INSET_PHONE = { paddingInline: tok('space.md') };
  const LINE = { textStyle: tok('text.h1'), fontSize: 'min(var(--so-text-h1-size), 12.4cqi)', overflowWrap: 'break-word' };
  const FIELD = { ...FILL, ...INSET, containerType: 'inline-size', background: tok('color.field'), color: tok('color.on-field') };

  const excerpt = (id: string, styles: StyleProps) => b.text(id, 'p', { $item: 'excerpt' }, { name: 'Excerpt', when: { $item: 'excerpt' }, styles: { base: styles } });
  const words = (id: string) =>
    b.el(id, 'div', { name: 'Service', styles: { base: { layout: 'stack', gap: tok('space.sm'), ...INSET }, phone: INSET_PHONE } }, [rowTitle(b, `${id}-title`, 'h2', 'text.h3'), excerpt(`${id}-excerpt`, { color: tok('color.muted') })]);
  // It takes the height its row leaves it; alone in a row, where nothing sets one, it is a band half as high as it is wide.
  const picture = (id: string, name: string, ref: string) =>
    b.el(id, 'div', { name, styles: { base: { minHeight: '20rem', customCss: 'flex: 1 1 auto' }, phone: { minHeight: '0' } } }, [
      b.image(`${id}-image`, { $item: ref }, { name, styles: { base: { width: 'fill', height: '100%', aspectRatio: '2 / 1', objectFit: 'cover' }, phone: { height: 'auto', aspectRatio: '4 / 3' } } })
    ]);
  const line = (id: string) => b.text(id, 'p', { $item: 'field.sampleHeading' }, { name: 'Example: line', styles: { base: LINE } });

  return b.el('row', 'article', { name: 'Service', ...ROW_LINK, styles: { base: { layout: 'stack', minWidth: '0', background: tok('color.surface'), ...SHEET_SHARE.base }, tablet: SHEET_SHARE.tablet, phone: SHEET_SHARE.phone } }, [
    b.el('row-pictured', 'div', { name: 'With an example picture', when: { $item: 'field.sampleImage' }, styles: { base: FILL } }, [
      words('row-pictured-words'),
      picture('row-sample-picture', 'Example: picture', 'field.sampleImage'),
      b.el('row-sample', 'div', { name: 'Example: words', when: { $item: 'field.sampleHeading' }, styles: { base: { containerType: 'inline-size', ...INSET }, phone: INSET_PHONE } }, [line('row-sample-line')])
    ]),
    b.el('row-unpictured', 'div', { name: 'Without an example picture', unless: { $item: 'field.sampleImage' }, styles: { base: FILL } }, [
      // Words with no picture take its place: they stand on the field's colour, which runs down into the quarter circle.
      b.el('row-worded', 'div', { name: 'With an example line', when: { $item: 'field.sampleHeading' }, styles: { base: FILL } }, [
        words('row-worded-words'),
        b.el('row-words-only', 'div', { name: 'Example: words alone', styles: { base: { ...FIELD, justify: 'end', minHeight: '16rem' }, phone: INSET_PHONE } }, [line('row-words-line')])
      ]),
      b.el('row-no-example', 'div', { name: 'Without an example', unless: { $item: 'field.sampleHeading' }, styles: { base: FILL } }, [
        b.el('row-covered', 'div', { name: 'With a cover', when: { $item: 'featuredImage' }, styles: { base: FILL } }, [words('row-covered-words'), picture('row-cover', 'Cover', 'featuredImage')]),
        b.el('row-plain', 'div', { name: 'Name and summary alone', unless: { $item: 'featuredImage' }, styles: { base: { ...FIELD, justify: 'space-between', gap: tok('space.xl') }, phone: INSET_PHONE } }, [
          b.text('row-plain-title', 'h2', { $item: 'title' }, { name: 'Title', styles: { base: LINE } }),
          excerpt('row-plain-excerpt', { textStyle: tok('text.lead'), maxWidth: '30em' })
        ])
      ])
    ]),
    b.el('row-foot', 'div', { name: 'Foot', styles: { base: { layout: 'row', justify: 'space-between', align: 'end', gap: tok('space.md') } } }, [
      b.el('row-quarter', 'span', { name: 'Quarter circle', styles: { base: { width: '8rem', height: '8rem', flexShrink: 0, background: tok('color.field'), customCss: 'border-radius: 0 100% 0 0; transition: scale 280ms cubic-bezier(0.2, 0, 0, 1); transform-origin: 0 100%' }, phone: { width: '6rem', height: '6rem' }, 'base:groupHover': { scale: '1.15' } } }, []),
      b.el('row-cue', 'div', { name: 'Cue', styles: { base: { paddingBlockEnd: tok('space.lg'), paddingInlineEnd: tok('space.lg') }, phone: { paddingInlineEnd: tok('space.md') } } }, [rowCue(b, 'row-link', 'See the service')])
    ])
  ]);
}

/**
 * The services index: a lead, then joined sheets, each with what that service made for the same example client and the
 * quarter circle its guidelines ask for; the whole sheet is one link to the service. They stand three to a row with the
 * middle one wider, two on a tablet, and stack on a phone.
 */
export const SERVICES_INDEX_LAYOUT = collectionLayout(
  {
    id: 'branding-agency-services',
    name: 'Services index (Form & Signal)',
    description: 'The index of services: a stepped lead, then joined sheets, one for each service, a short last row filled across and the middle one of three wider on a wide screen: its name and summary, what it made for an example client (else its cover, else its words on a solid field) and a quarter circle in the bottom corner; the whole sheet is one link to the service.',
    tags: ['services', 'index', 'branding', 'agency'],
    target: 'archive',
    kind: 'editorial'
  },
  (b) => {
    const list = archiveList(b, 'Services on this page', serviceSheet(b), { base: { layout: 'row', wrap: true, gap: '0' } });
    Object.assign(b.nodes['rows-list'], { dataAttributes: { 'data-rondo-sheets': '' } });
    return [
      archiveLead(b, 'One bakery, Kettle & Fold, and what each service gives it.', { note: 'The bakery is fictional. The services are stages of one process; start at yours.' }),
      list,
      archiveClose(b, 'Not sure which comes first?', 'Start a project', pageLink('start'), 'field')
    ];
  }
);

export const BRANDING_AGENCY_COLLECTION_LAYOUTS = [CASE_LAYOUT, SERVICE_LAYOUT, WORK_INDEX_LAYOUT, SERVICES_INDEX_LAYOUT];
