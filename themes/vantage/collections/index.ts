/**
 * Vantage's collection layouts: what a collection's entries start with. News is an article under the page's own
 * opening; a service or hire item, and a course or class, are inner pages with their facts and the next step; the
 * directory lists a collection's entries as rows. The kits' service and course collections declare the fields these
 * read (kits/offers.ts).
 */
import type { CollectionLayout } from '@catalogue/content';
import { tok } from '@catalogue/dsl';
import { collectionLayout, pageLink, type ContentBuilder } from '@catalogue/content-dsl';
import { connectList, HIRE_AFTER_STEP, HIRE_INSET, HIRE_TEXT_INTRO, TIMETABLE_ROW } from '../kits/offers';
import { archiveLoop, ARTICLE_WIDTH, neighbours, TAP_TARGET } from './parts';

const column = (b: ContentBuilder, children: string[], width: string | ReturnType<typeof tok> = tok('container.reading')) =>
  b.el('content', 'div', { name: 'Content', collapseEmpty: true, styles: { base: { paddingBlock: tok('space.2xl'), paddingInline: tok('container.gutter') } } }, [
    b.el('measure', 'div', { name: 'Content width', collapseEmpty: true, styles: { base: { width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto' } } }, [
      b.el('column', 'div', { name: 'Reading column', collapseEmpty: true, styles: { base: { layout: 'stack', width: 'fill', maxWidth: width, marginInline: 'auto', gap: tok('space.md') } } }, children)
    ])
  ]);

export const ARTICLE_LAYOUT = collectionLayout(
  {
    id: 'article',
    name: 'News or article',
    description: 'The title, excerpt and photograph above a reading column, with a trail back to the index and links between entries.',
    tags: ['blog', 'post', 'news', 'article', 'guide', 'updates'],
    target: 'entry',
    kind: 'editorial'
  },
  (b) => {
    const date = b.text('date', 'p', { $entry: 'publishedAt' }, {
      name: 'Publication date', datetime: { $entry: 'publishedAt' }, when: { $entry: 'publishedAt' },
      styles: { textStyle: tok('text.eyebrow'), marginBlockStart: tok('space.md'), customCss: 'font-variant-numeric: tabular-nums' }
    });
    const intro = b.place('intro.page', {
      eyebrow: { $entry: 'categories' }, heading: { $entry: 'title' }, headingLevel: 'h1',
      lead: { $entry: 'excerpt' }, detail: { $entry: 'featuredImage' }, showBreadcrumbs: true
    }, { variant: { tone: 'muted', layout: 'default' }, slots: { metadata: [date] } });
    const content = column(b, [
      b.rich('body', { $entry: 'body' }, {
        name: 'Text', when: { $entry: 'body' },
        styles: { base: { customCss: 'font-size: 1.1875rem; line-height: 1.58' }, phone: { textStyle: tok('text.body') } }
      })
    ], ARTICLE_WIDTH);
    return [b.el('article', 'article', { name: 'Article' }, [intro, content, neighbours(b)])];
  }
);

/** One fact of an entry's own, as a term and its value, shown only while the entry gives it. */
const fact = (b: Parameters<Parameters<typeof collectionLayout>[1]>[0], id: string, term: string, field: string, linked = false) =>
  b.el(id, 'div', { name: term, when: { $entry: field } as never, styles: { base: { layout: 'grid', gridTemplate: 'minmax(0, 4fr) minmax(0, 8fr)', columnGap: tok('space.md'), paddingBlock: tok('space.sm'), borderBlockEnd: tok('border.default') }, phone: { gridTemplate: 'minmax(0, 3fr) minmax(0, 7fr)', columnGap: tok('space.sm') } } }, [
    b.text(`${id}-term`, 'dt', term, { name: `${term} label`, styles: { textStyle: tok('text.small'), color: tok('color.muted'), customCss: 'margin: 0; font-weight: 600' } }),
    linked ? b.el(`${id}-value`, 'dd', { name: term, styles: { customCss: 'margin: 0' } }, [
      b.rich(`${id}-links`, { $entry: `${field}.links` }, { name: 'Profile links' })
    ]) : b.text(`${id}-value`, 'dd', { $entry: field } as never, { name: term, styles: { textStyle: tok('text.body'), customCss: 'margin: 0; font-variant-numeric: tabular-nums' } })
  ]);

/**
 * The entry's way on (a quote, a date, a place) is the arrival's button, beside its description: the next step stands in
 * the first screen with the answer, rather than after the prose (app review A1-13).
 */
const nextStep = { carryTitle: { $entry: 'field.carry' }, actionLabel: { $entry: 'field.nextLabel' }, actionLink: { $entry: 'field.next' } };

export const SERVICE_LAYOUT = collectionLayout(
  {
    id: 'service',
    name: 'Service or hire item',
    description: 'One offer with a price, summary, optional photograph and a next step. The trail leads back to the directory.',
    tags: ['service', 'hire', 'equipment', 'product', 'offer', 'directory'],
    target: 'entry',
    kind: 'structured'
  },
  serviceEntry
);

function serviceEntry(b: ContentBuilder) {
  const intro = b.place('intro.page', { otherLabel: { $entry: 'field.otherLabel' }, otherLink: { $entry: 'field.otherLink' }, eyebrow: { $entry: 'field.note' }, heading: { $entry: 'title' }, terms: { $entry: 'field.price' }, pictureFit: { $entry: 'field.pictureFit' }, headingLevel: 'h1', lead: { $entry: 'excerpt' }, detail: { $entry: 'featuredImage' }, detailFact: { $entry: 'field.fact' }, showBreadcrumbs: true, showRule: false, ...nextStep } as never, { variant: { tone: 'muted', layout: 'split' } });
  // A short offer needs only its description. A hire item can compare two setups side by side with their labels.
  const detail = (id: string, label: 'field.comparison' | 'field.bodyTitle', value: 'field.option' | 'body') =>
    b.el(id, 'div', { name: 'Practical detail', when: { $entry: value }, styles: {
      base: { layout: 'grid', gridTemplate: 'minmax(0, 5fr) minmax(0, 7fr)', gap: tok('space.lg'), maxWidth: tok('container.content'), width: 'fill', marginInline: 'auto', align: 'start', paddingBlockStart: tok('space.lg'), borderBlockStart: tok('border.default') },
      phone: { layout: 'stack', gap: tok('space.md') }
    } }, [
      b.text(id + '-title', 'h2', { $entry: label }, { name: 'Subject', when: { $entry: label }, styles: { textStyle: tok('text.trade'), customCss: 'margin: 0' } }),
      value === 'body'
        ? b.rich('body', { $entry: 'body' }, { name: 'Description', styles: { base: { maxWidth: tok('container.reading'), customCss: 'grid-column: -2 / -1' } } })
        : b.text('option', 'p', { $entry: value }, { name: 'Explanation', styles: { base: { maxWidth: tok('container.reading'), customCss: 'grid-column: -2 / -1; margin: 0' } } })
    ]);
  const content = b.el('details', 'div', { name: 'Service details', collapseEmpty: true, styles: {
    base: { layout: 'stack', gap: tok('space.xl'), paddingBlock: tok('space.2xl'), paddingInline: tok('container.gutter') }
  } }, [detail('comparison', 'field.comparison', 'field.option'), detail('description', 'field.bodyTitle', 'body')]);
  return [b.el('offer', 'article', { name: 'Service' }, [intro, content, neighbours(b, true)])];
}

const REPAIR_LAYOUT = collectionLayout(
  {
    id: 'repair', name: 'Workshop service', target: 'entry', kind: 'structured',
    description: 'A description beside the price, turnaround and next step. A link below the details returns to the price list.',
    tags: ['service', 'workshop', 'repair']
  },
  (b) => {
    const opening = b.place('intro.page', {
      eyebrow: '', heading: { $entry: 'title' }, headingLevel: 'h1', showBreadcrumbs: true,
      lead: { $entry: 'field.introduction' }, terms: { $entry: 'field.price' },
      priceBasis: { $entry: 'field.basis' }, detailFact: { $entry: 'field.fact' }, ...nextStep
    } as never, { variant: { tone: 'muted', layout: 'offer' } });
    const details = b.el('details', 'div', { name: 'Practical details', when: { $entry: 'body' }, styles: {
      base: {
        layout: 'grid', gridTemplate: 'minmax(0, 5fr) minmax(0, 7fr)', gap: tok('space.lg'), align: 'start',
        paddingBlock: 'clamp(3rem, 6vw, 6.75rem)'
      },
      phone: { layout: 'stack', gap: tok('space.md') }
    } }, [
      b.text('detail-heading', 'h2', { $entry: 'field.bodyTitle' }, {
        name: 'Subject', when: { $entry: 'field.bodyTitle' }, styles: { textStyle: tok('text.trade'), customCss: 'margin: 0' }
      }),
      b.rich('body', { $entry: 'body' }, { name: 'Description', styles: { maxWidth: tok('container.reading'), customCss: 'grid-column: -2 / -1' } })
    ]);
    const compare = b.el('compare', 'div', { name: 'Price list', collapseEmpty: true,
      styles: { paddingBlockStart: tok('space.md'), borderBlockStart: tok('border.default') }
    }, [
      b.link('compare-link', { ...pageLink('workshop'), anchor: 'prices' }, 'Compare services', 'text', { name: 'Compare services' })
    ]);
    const content = b.el('content', 'div', { name: 'Service information', styles: {
      paddingInline: tok('container.gutter'), paddingBlockEnd: tok('space.xl')
    } }, [
      b.el('measure', 'div', { name: 'Content width', styles: { width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto' } }, [details, compare])
    ]);
    return [b.el('repair', 'article', { name: 'Workshop service' }, [opening, content])];
  }
);

const HIRE_LAYOUT = collectionLayout(
  {
    id: 'hire', name: 'Equipment hire', target: 'entry', kind: 'structured',
    description: 'An inquiry beside the equipment, followed by practical details and a link to compare packages.',
    tags: ['equipment', 'hire', 'rental']
  },
  (b) => {
    const [short] = serviceEntry(b);
    const lead = { $entry: 'field.introduction' } as const;
    b.nodes[short].unless = lead;
    const pictureFit = { $entry: 'field.pictureFit' } as const;
    const opening = {
      eyebrow: '', heading: { $entry: 'title' }, headingLevel: 'h1', lead, showBreadcrumbs: true,
      detail: { $entry: 'featuredImage' }, pictureFit, ...nextStep
    } as const;
    const variant = { tone: 'muted', layout: 'split' };
    // A full photograph sits above the stepped edge. A cropped photograph fills the frame.
    const stepped = {
      base: { marginBlockEnd: HIRE_AFTER_STEP.base },
      phone: { marginBlockEnd: HIRE_AFTER_STEP.phone }
    };
    const whole = b.place('intro.page', opening as never, {
      variant,
      overrides: { root: stepped, container: { base: {
        paddingBlockStart: 'clamp(2rem, 4vw, 4rem)',
        paddingBlockEnd: 'calc(clamp(2rem, 4vw, 4rem) + min(6vw, 6rem))'
      } } }
    });
    const crop = b.place('intro.page', opening as never, {
      variant, overrides: { root: { base: { marginBlockEnd: HIRE_INSET } }, container: { phone: { rowGap: tok('space.lg') } } }
    });
    const picture = opening.detail;
    b.nodes[whole].when = picture;
    b.nodes[whole].unless = { ref: pictureFit, ne: 'contain' };
    b.nodes[crop].when = picture;
    b.nodes[crop].unless = { ref: pictureFit, eq: 'contain' };
    const textOnly = b.place('intro.page', opening as never, { variant, overrides: { ...HIRE_TEXT_INTRO, root: stepped } });
    b.nodes[textOnly].unless = picture;
    const rowSpace = 'clamp(1.5rem, 2.5vw, 3rem)';
    const detail = (id: string, label: 'field.comparison' | 'field.bodyTitle', value: 'field.option' | 'body') =>
      b.el(id, 'div', { name: 'Equipment detail', when: { $entry: value }, styles: {
        base: {
          layout: 'grid', gridTemplate: 'minmax(0, 5fr) minmax(0, 7fr)', gap: tok('space.lg'), align: 'start', paddingBlockEnd: rowSpace,
          ...(value === 'body' ? { paddingBlockStart: rowSpace, borderBlockStart: tok('border.default') } : {})
        },
        phone: { layout: 'stack', gap: tok('space.xs') }
      } }, [
        b.text(id + '-label', 'h2', { $entry: label }, { name: 'Subject', when: { $entry: label }, styles: { textStyle: tok('text.trade'), customCss: 'margin: 0' } }),
        value === 'body'
          ? b.rich('hire-body', { $entry: 'body' }, { name: 'Description', styles: { maxWidth: tok('container.reading'), customCss: 'grid-column: -2 / -1' } })
          : b.text('hire-option', 'p', { $entry: value }, { name: 'Explanation', styles: { maxWidth: tok('container.reading'), customCss: 'grid-column: -2 / -1; margin: 0' } })
      ]);
    const compare = b.el('compare', 'div', { name: 'Compare packages', when: { $entry: 'field.otherLink' }, collapseEmpty: true,
      styles: { paddingBlockStart: tok('space.md'), borderBlockStart: tok('border.default') }
    }, [
      b.link('compare-link', { $entry: 'field.otherLink' }, { $entry: 'field.otherLabel' }, 'text', {
        name: 'Comparison link', when: { $entry: 'field.otherLabel' }, styles: { customCss: 'font-size: var(--so-text-lead-size)' }
      })
    ]);
    const details = b.el('hire-details', 'div', { name: 'Equipment details', collapseEmpty: true,
      styles: { paddingBlockEnd: HIRE_INSET, paddingInline: tok('container.gutter') }
    }, [
      b.el('hire-measure', 'div', { name: 'Content width', collapseEmpty: true,
        styles: { maxWidth: tok('container.content'), marginInline: 'auto' }
      }, [detail('hire-size', 'field.comparison', 'field.option'), detail('hire-description', 'field.bodyTitle', 'body'), compare])
    ]);
    return [short, b.el('hire', 'article', { name: 'Equipment', when: lead }, [whole, crop, textOnly, details])];
  }
);

// A full service explains how to get a quote. Individual options retain their own short detail pages.
const LANGUAGE_LAYOUT = collectionLayout(
  {
    id: 'language-service', name: 'Service and options', target: 'entry', kind: 'structured',
    description: 'A guide to a service and its rate, with linked options to start an inquiry. Each option can have a shorter page.',
    tags: ['service', 'language', 'options', 'inquiry']
  },
  (b) => {
    const [short] = serviceEntry(b);
    const guide = { $entry: 'field.guideLead' } as const;
    b.nodes[short].unless = guide;
    const intro = b.place('intro.page', {
      eyebrow: '', heading: { $entry: 'title' }, headingLevel: 'h1', lead: guide, terms: { $entry: 'field.note' },
      showBreadcrumbs: true, showRule: false, actionLabel: { $entry: 'field.nextLabel' }, actionLink: { $entry: 'field.next' }
    }, { variant: { tone: 'muted', layout: 'split' } });
    const guideSpacing = { overrides: { root: { base: { paddingBlock: tok('space.section') } } } };
    const details = b.place('content.service-guide', {
      optionsHeading: 'Languages', prompt: { $entry: 'field.prompt' }, note: { $entry: 'field.direction' },
      relatedSlug: { $entry: 'slug' }, linkChoices: { $entry: 'field.linkChoices' }, enquiryLink: { $entry: 'field.next' },
      heading: { $entry: 'field.bodyTitle' }, body: { $entry: 'body' },
      rateHeading: { $entry: 'field.rateHeading' }, rate: { $entry: 'field.rate' }, unit: { $entry: 'field.unit' },
      terms: { $entry: 'field.rateDetails' }, returnLabel: 'All languages and services', returnLink: pageLink('languages')
    }, guideSpacing);
    Object.assign(b.nodes[details], { listSources: { items: {
      query: { collectionId: '$current', excludeCurrent: true, sort: [{ field: 'entryOrder', direction: 'asc' }] },
      fields: { title: 'title', link: 'entryLink', intro: 'field.choiceIntro', service: 'field.service', secondService: 'field.secondService' }
    } } });
    // A guide with a service heading lists its pairs. A pair looks up the services it offers instead.
    const isService = { $entry: 'field.route' } as const;
    b.nodes[details].when = isService;
    const pair = b.place('content.service-guide', {
      heading: '', body: [], subject: { $entry: 'title' }, selectedOnly: true,
      servicePage: { $entry: 'field.service' }, serviceDetails: { $entry: 'body' },
      secondPage: { $entry: 'field.secondService' }, secondDetails: { $entry: 'field.option' },
      returnLabel: 'All languages and services', returnLink: pageLink('languages')
    }, guideSpacing);
    b.nodes[pair].unless = isService;
    connectList(b, pair, '$current', {
      title: 'title', page: 'entryLink', summary: 'excerpt', rate: 'field.rate', unit: 'field.unit',
      actionLabel: 'field.nextLabel', actionLink: 'field.next', carry: 'field.carry'
    }, { prop: 'services', where: [{ field: 'field.route', op: 'exists' }], empty: '' });
    return [short, b.el('guide', 'article', { name: 'Service guide', when: guide }, [intro, details, pair])];
  }
);

/**
 * A complete view of a piece alongside the materials, process and optional prices. Keep the owner’s original
 * proportions. At phone width put the decision before the photograph, even for a very tall print.
 */
export const WORK_LAYOUT = collectionLayout(
  {
    id: 'work', name: 'Work and materials', target: 'entry', kind: 'structured',
    description: 'A complete picture beside the story of the work, with optional prices for different quantities and a way to commission a piece.',
    tags: ['portfolio', 'work', 'commission', 'service', 'prices']
  },
  (b) => {
    const intro = b.place('intro.page', {
      eyebrow: '', heading: { $entry: 'title' }, headingLevel: 'h1', turn: '',
      lead: { $entry: 'excerpt' }, showBreadcrumbs: true, ...nextStep
    } as never, { variant: { tone: 'muted', layout: 'split' } });
    const prices = [['quantity', 'price'], ['secondQuantity', 'secondPrice'], ['thirdQuantity', 'thirdPrice']].map(([quantity, price], index) =>
      b.el('option-' + index, 'p', {
        name: 'Price option ' + (index + 1), when: { $entry: 'field.' + price } as never,
        styles: { base: {
          customCss: 'margin: 0; display: grid; grid-column: 1 / -1; grid-template-columns: subgrid; align-items: baseline; font-variant-numeric: tabular-nums'
        } }
      }, [
        b.text(quantity, 'span', { $entry: 'field.' + quantity } as never, {
          name: 'Quantity or size ' + (index + 1), when: { $entry: 'field.' + quantity } as never,
          styles: { textStyle: tok('text.body'), customCss: 'font-weight: 600' }
        }),
        ...(index === 0 ? [b.text('price-fact', 'span', { $entry: 'field.fact' }, {
          name: 'Practical fact', unless: { $entry: 'field.quantity' },
          styles: { textStyle: tok('text.body'), customCss: 'font-weight: 600' }
        })] : []),
        b.text('price-' + index, 'span', { $entry: 'field.' + price } as never, {
          name: 'Price ' + (index + 1), styles: { textStyle: tok('text.h3'), customCss: 'grid-column-end: -1' }
        })
      ])
    );
    const copy = b.el('copy', 'div', { name: 'Terms', collapseEmpty: true, styles: { base: { layout: 'stack', gap: tok('space.md'), width: 'fill', maxWidth: tok('container.reading'), customCss: 'min-width: 0' } } }, [
      b.el('prices', 'div', { name: 'Prices', collapseEmpty: true, styles: { base: {
        layout: 'grid', customCss: 'grid-template-columns: fit-content(45%) minmax(0, 1fr)', columnGap: tok('space.lg'), rowGap: tok('space.sm')
      } } }, prices),
      b.text('basis', 'p', { $entry: 'field.basis' }, { name: 'Price basis', when: { $entry: 'field.basis' }, styles: { textStyle: tok('text.small'), customCss: 'margin: 0' } })
    ]);
    const picture = b.image('work-picture', { $entry: 'featuredImage' }, {
      name: 'Complete work', when: { $entry: 'featuredImage' },
      styles: { base: { width: 'fill', objectFit: 'contain', customCss: 'height: auto; max-height: 80svh; grid-column: 2; grid-row: 1 / span 2' } }
    });
    // Read the same action again after the proof and the complete picture.
    const ask = b.el('enquire', 'div', { name: 'Inquiry after the work', when: { $entry: 'field.next' } }, [
      b.place('intro.page', {
        heading: '', subject: { $entry: 'title' }, headingLevel: 'h2', showRule: false,
        otherLabel: 'All services', otherLink: pageLink('services'), ...nextStep
      }, { variant: { tone: 'default', layout: 'default' } })
    ]);
    const work = b.el('work', 'div', { name: 'Work and materials', collapseEmpty: true, styles: {
      base: { paddingBlock: tok('space.2xl'), paddingInline: tok('container.gutter') }
    } }, [b.el('measure', 'div', { name: 'Work width', collapseEmpty: true, styles: {
      base: { layout: 'grid', gridTemplate: 'minmax(0, 5fr) minmax(0, 7fr)', customCss: 'grid-template-rows: max-content 1fr', columnGap: tok('space.xl'), rowGap: tok('space.lg'), width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto', align: 'start' },
      tablet: { layout: 'stack', gap: tok('space.lg') }, phone: { layout: 'stack' }
    } }, [
      copy, picture,
      b.el('making', 'div', { name: 'Process and inquiry', collapseEmpty: true, styles: {
        base: { layout: 'stack', gap: tok('space.lg'), width: 'fill', maxWidth: tok('container.reading'), customCss: 'min-width: 0' }
      } }, [
        b.rich('body', { $entry: 'body' }, { name: 'Process', when: { $entry: 'body' } }),
        ask
      ])
    ])]);
    return [b.el('piece', 'article', { name: 'Work' }, [intro, work])];
  }
);

/** A dated course. The tutor is a reference and the optional practice sheet comes from the course itself. */
export const COURSE_LAYOUT = collectionLayout(
  {
    id: 'course',
    name: 'Course or class',
    description: 'A dated course with its fee and inquiry, then the class details and an optional practice sheet. Return to Courses for dates.',
    tags: ['course', 'class', 'lesson', 'workshop', 'school', 'offer'],
    target: 'entry',
    kind: 'structured'
  },
  (b) => {
    const intro = b.place('intro.page', {
      session: { $entry: 'field.when' }, fee: { $entry: 'field.fee' }, priceBasis: { $entry: 'field.feeNote' },
      pictureFit: { $entry: 'field.pictureFit' }, eyebrow: '', heading: { $entry: 'title' }, turn: '', headingLevel: 'h1',
      lead: '', detail: { $entry: 'featuredImage' }, showBreadcrumbs: true, showRule: false, ...nextStep
    } as never, { variant: { tone: 'muted', layout: 'split' } });
    const facts = b.el('facts', 'dl', { name: 'Facts', collapseEmpty: true, styles: { base: { layout: 'stack', gap: '0px', borderBlockStart: tok('border.default'), customCss: 'margin: 0' } } }, [
      fact(b, 'place', 'Where', 'field.place'),
      fact(b, 'duration', 'Duration', 'field.duration'),
      fact(b, 'tutor', 'Tutor', 'field.tutor', true),
      fact(b, 'level', 'Level', 'field.level')
    ]);
    const sheet = b.place('block.download', {
      heading: '', files: [], showSheet: false, sheetTitle: { $entry: 'title' }, sheet: { $entry: 'field.sheet' }
    });
    // Continue the arrival’s split. A narrow screen puts the sheet after the session details.
    const details = b.el('details', 'div', {
      name: 'Session details', collapseEmpty: true,
      styles: { base: { layout: 'stack', gap: tok('space.lg'), width: 'fill', maxWidth: tok('container.reading') } }
    }, [facts, b.rich('body', { $entry: 'body' }, { name: 'Description', when: { $entry: 'body' }, styles: { customCss: 'text-wrap: pretty' } })]);
    const content = b.el('content', 'div', {
      name: 'Course information', collapseEmpty: true,
      styles: { base: { paddingBlockStart: 'clamp(3rem, 6vw, 6.75rem)', paddingBlockEnd: 'clamp(2rem, 4vw, 4rem)', paddingInline: tok('container.gutter') } }
    }, [
      b.el('measure', 'div', {
        name: 'Session and practice', collapseEmpty: true,
        styles: {
          base: { layout: 'grid', gridTemplate: 'minmax(0, 7fr) minmax(0, 5fr)', gap: tok('grid.gutter'), width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto', align: 'start' },
          tablet: { gridTemplate: 'minmax(0, 1fr)' }
        }
      }, [details, b.el('practice', 'div', {
        name: 'Practice', when: { $entry: 'field.sheet' },
        styles: { base: { layout: 'stack', gap: tok('space.md'), borderBlockStart: tok('border.default'), paddingBlockStart: tok('space.lg'), paddingBlockEnd: tok('space.md') } }
      }, [
        b.text('sheet-title', 'h2', 'Take-home sheet', { name: 'Heading', styles: { textStyle: tok('text.h3'), customCss: 'margin: 0' } }),
        b.text('instructions', 'p', { $entry: 'field.sheet' }, { name: 'Practice', styles: { textStyle: tok('text.body'), customCss: 'margin: 0; white-space: pre-line; text-wrap: pretty' } }),
        b.el('download', 'div', { name: 'Download' }, [sheet])
      ])]),
      b.el('return', 'div', {
        name: 'Course navigation', collapseEmpty: true,
        styles: { base: {
          maxWidth: tok('container.content'), marginInline: 'auto', marginBlockStart: tok('space.lg'),
          borderBlockStart: tok('border.default'), paddingBlockStart: tok('space.md')
        } }
      }, [
        b.link('compare-dates', pageLink('courses'), 'Compare course dates', 'text', {
          name: 'Compare course dates', styles: { base: { alignSelf: 'start', customCss: TAP_TARGET } }
        })
      ])
    ]);
    return [b.el('course', 'article', { name: 'Course' }, [intro, content])];
  }
);

// Tutors are made first so a course can choose one. Read the later collection by its project ID.
export const TUTOR_LAYOUT = collectionLayout(
  {
    id: 'tutor', name: 'Tutor and courses', target: 'entry', kind: 'structured',
    description: 'A tutor’s introduction and the dated courses that name them as tutor.',
    tags: ['tutor', 'courses', 'profile', 'teaching']
  },
  (b) => {
    const intro = b.place('intro.page', {
      eyebrow: '', heading: { $entry: 'title' }, headingLevel: 'h1', lead: { $entry: 'excerpt' },
      detail: { $entry: 'featuredImage' }, pictureFit: 'contain', showBreadcrumbs: true
    }, { variant: { tone: 'muted', layout: 'split' } });
    const profile = column(b, [b.rich('body', { $entry: 'body' }, { name: 'About the tutor', when: { $entry: 'body' } })]);
    const courses = connectList(b, b.place('features.grid', {
      eyebrow: '', heading: 'Upcoming courses', singleHeading: 'Upcoming course', lead: '', items: [], visual: 'pictures',
      relatedSlug: { $entry: 'slug' }, timePrefix: 'from',
      moreLabel: 'All courses', moreLink: { type: 'page', target: '@page:courses' }
    }, { variant: { layout: 'schedule' } }), 'courses', { ...TIMETABLE_ROW, related: 'field.tutor.links' }, { sortBy: 'field.when', empty: 'No dates are listed yet.' });
    return [intro, profile, courses];
  }
);

export const DIRECTORY_LAYOUT = collectionLayout(
  {
    id: 'directory',
    name: 'Directory',
    description: 'A ruled list of dates, small pictures, linked titles and excerpts.',
    tags: ['archive', 'index', 'list', 'directory', 'guides', 'news', 'blog'],
    target: 'archive',
    kind: 'editorial'
  },
  (b) => {
    const row = b.el('entry', 'article', {
      name: 'Entry',
      styles: {
        base: { layout: 'grid', gridTemplate: 'minmax(0, 3fr) minmax(0, 9fr)', columnGap: '0px', borderBlockEnd: tok('border.default'), customCss: 'align-items: stretch' },
        phone: { gridTemplate: 'minmax(0, 1fr)' }
      }
    }, [
      b.el('date-column', 'div', { name: 'Date column', styles: { base: { paddingBlock: tok('space.lg') }, phone: { paddingBlock: tok('space.xs') } } }, [
        b.text('date', 'p', { $item: 'publishedAt' }, { name: 'Date', datetime: { $item: 'publishedAt' }, when: { $item: 'publishedAt' }, styles: { textStyle: tok('text.small'), customCss: 'margin: 0; font-weight: 600; font-variant-numeric: tabular-nums' } })
      ]),
      b.el('words', 'div', {
        name: 'Copy',
        styles: {
          base: { layout: 'row', gap: tok('space.lg'), align: 'center', paddingBlock: tok('space.lg'), customCss: 'min-width: 0' },
          phone: { gap: tok('space.md'), align: 'start', paddingBlock: tok('space.md') }
        }
      }, [
        b.image('picture', { $item: 'featuredImage' }, {
          name: 'Picture',
          when: { $item: 'featuredImage' },
          styles: {
            base: { aspectRatio: '1/1', objectFit: 'cover', customCss: 'flex: none; width: 8rem; height: auto' },
            phone: { customCss: 'width: 4rem' }
          }
        }),
        b.el('text', 'div', { name: 'Title and excerpt', styles: { base: { layout: 'stack', gap: tok('space.xs'), customCss: 'min-width: 0; flex: 1; padding-inline-start: var(--so-space-md)' }, phone: { customCss: 'padding-inline-start: 0' } } }, [
          b.el('title', 'div', { name: 'Title', styles: { textStyle: tok('text.h3'), customCss: 'margin: 0; text-wrap: balance' } }, [
            b.link('title-link', { $item: 'entryLink' }, { $item: 'title' }, 'plain', { name: 'Title link', styles: { customCss: TAP_TARGET } })
          ]),
          b.text('excerpt', 'p', { $item: 'excerpt' }, { name: 'Excerpt', when: { $item: 'excerpt' }, styles: { textStyle: tok('text.body'), color: tok('color.muted'), customCss: 'margin: 0; max-width: 36em' } })
        ])
      ])
    ]);
    return [
      // With nothing published the column and its rule go too, rather than a lone rule under the heading.
      b.el('entries', 'section', { name: 'Entries', collapseEmpty: true, styles: { base: { paddingInline: tok('container.gutter'), paddingBlockEnd: tok('space.section') } } }, [
        b.el('entries-column', 'div', { name: 'Column', collapseEmpty: true, styles: { base: { layout: 'stack', gap: '0px', width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto', borderBlockStart: tok('border.default') } } }, [
          archiveLoop(b, 'loop', 'Entries on this page', [row])
        ])
      ])
    ];
  }
);

export const VANTAGE_COLLECTION_LAYOUTS: CollectionLayout[] = [ARTICLE_LAYOUT, SERVICE_LAYOUT, REPAIR_LAYOUT, HIRE_LAYOUT, LANGUAGE_LAYOUT, WORK_LAYOUT, COURSE_LAYOUT, TUTOR_LAYOUT, DIRECTORY_LAYOUT];
