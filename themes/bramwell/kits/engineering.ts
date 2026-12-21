/**
 * The Engineering kit: Stonebridge Engineering, a fictional machine shop and fabricator that sells to equipment
 * builders. A buyer comes to judge capability and fit and to ask for a quotation.
 *
 * Route plan
 * ----------
 * Route                    Owner                                    Linked from
 * /                        static page `home`                       header brand, footer
 * /capabilities/           collection `capabilities` (archive)      header, footer, Home rows, hero, every capability page
 * /capabilities/<slug>/    collection `capabilities` (4 entries)    the archive, Home rows (connected list)
 * /sectors/                static page `sectors`                    header, footer
 * /projects/               collection `projects` (archive)          header, footer, Home's selected project
 * /projects/<slug>/        collection `projects` (3 entries)        the archive
 * /resources/              collection `resources` (archive)         header, footer, Home's technical resources
 * /resources/<slug>/       collection `resources` (3 entries)       the archive, Home's technical resources (connected list)
 * /quotation-checklist/    static page `checklist`                Resources menu, footer, Home, About and quotation request
 * /about/                  static page `about`                      header, footer
 * /request-a-quote/        static page `quote` (contact.form)       header action, footer, hero, banners, entry pages
 * /privacy/                static page `privacy`                    footer's policy links
 *
 * Every route is owned once: the three collections own their archive and their entries, and no static page shares one.
 * The header and footer menus are written out here (a collection's archive is linked by collectionLink), in the order a
 * buyer scans them; the quotation page is the header action and so is left out of the menu rows.
 *
 * The three technical notes have no file yet. Each points to the document request form while its file field is
 * empty. The checklist links to the notes by entry ID. Projects and notes refer to the capabilities they involve.
 * The example dimensions belong to the illustrated parts. Accreditation stays empty until the owner fills it in.
 */
import { privacyNotice, privacyPage } from './privacy';
import type { SiteKit } from '@catalogue/content';
import { collectionLink, kitPage, pageLink, sampleImage, sampleRef, siteKit } from '@catalogue/content-dsl';
import type { ContentBuilder } from '@catalogue/content-dsl';
import { tok } from '@catalogue/dsl';
import { connect, entry, known } from './entries';
import { wordsOnPicture } from './openings';

/** The opening's button where it stands on the page rather than on the picture. */
const BUTTON = { background: tok('color.text'), color: tok('color.background'), borderColor: tok('color.text') };

const COLUMN = { layout: 'stack', width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto' };

/** The shop by the things it makes to hold other people's parts: one pair of vise jaws, then the drawer they go back to. */
function madeToHoldYours(b: ContentBuilder): string[] {
  const person = (id: string, portrait: string, name: string, role: string, text: string) =>
    b.el(id, 'div', { name, styles: { base: { customCss: 'display: grid; grid-template-columns: clamp(6rem, 12vw, 10rem) minmax(0, 1fr); column-gap: var(--so-space-lg); align-items: start' } } }, [
      b.image(`${id}-portrait`, sampleImage(portrait), { name: 'Portrait', styles: { base: { width: 'fill', aspectRatio: '4/5', objectFit: 'cover', objectPosition: '50% 20%' } } }),
      b.el(`${id}-words`, 'div', { name: 'Words', styles: { base: { layout: 'stack', gap: tok('space.2xs') } } }, [
        b.text(`${id}-name`, 'h3', name, { name: 'Name', styles: { textStyle: tok('text.h3') } }),
        b.text(`${id}-role`, 'p', role, { name: 'Role', styles: { textStyle: tok('text.small'), color: tok('color.muted') } }),
        b.text(`${id}-text`, 'p', text, { name: 'What they do', styles: { textStyle: tok('text.body'), maxWidth: '28em', customCss: 'text-wrap: pretty; margin-block-start: var(--so-space-xs)' } })
      ])
    ]);
  const area = (id: string, title: string, text: string) =>
    b.el(id, 'li', { name: title, styles: { base: { layout: 'stack', gap: tok('space.2xs') } } }, [
      b.text(`${id}-title`, 'h3', title, { name: 'Area', styles: { textStyle: tok('text.h2') } }),
      b.text(`${id}-text`, 'p', text, { name: 'What happens there', styles: { textStyle: tok('text.lead'), maxWidth: '30em', customCss: 'text-wrap: pretty' } })
    ]);
  const across = { base: { ...COLUMN, gap: tok('space.md') }, desktop: { layout: 'grid', gridTemplate: 'site', columnGap: tok('grid.gutter'), align: 'end' } } as const;
  return [
    b.el('jaws', 'section', { name: 'The jaws', styles: { base: { background: tok('color.inverse'), color: tok('color.on-inverse') } } }, [
      b.image('jaws-picture', sampleImage('jaws'), { name: 'A pair of vise jaws', styles: { base: { width: 'fill', aspectRatio: '1/1', objectFit: 'cover' }, tablet: { aspectRatio: '3/2' }, desktop: { aspectRatio: '2/1', maxHeight: '52rem' } } }),
      b.el('jaws-words', 'div', { name: 'Introduction', styles: { base: { paddingBlock: tok('space.xl'), paddingInline: tok('container.gutter') } } }, [
        b.el('jaws-column', 'div', { name: 'Introduction', styles: across }, [
          b.text('jaws-title', 'h1', 'We made these to hold one housing', { name: 'Heading', styles: { base: { textStyle: tok('text.display'), customCss: 'text-wrap: balance' }, desktop: { columnSpan: '7' } } }),
          b.text('jaws-text', 'p', 'They grip it by the side that is finished, so we can machine the other without marking it. The housing goes to you. The jaws stay here.', { name: 'Text', styles: { base: { textStyle: tok('text.lead'), maxWidth: '32em', customCss: 'text-wrap: pretty' }, desktop: { columnSpan: '5' } } })
        ])
      ])
    ]),
    b.el('drawer', 'section', { name: 'The drawer', styles: { base: { background: tok('color.surface'), color: tok('color.text') } } }, [
      b.image('drawer-picture', sampleImage('jaw-drawer'), { name: 'The drawer of old jaws', styles: { base: { width: 'fill', aspectRatio: '4/3', objectFit: 'cover' }, tablet: { aspectRatio: '2/1' }, desktop: { aspectRatio: '21/9' } } }),
      b.el('drawer-words', 'div', { name: 'Who works it out', styles: { base: { paddingBlockStart: tok('space.xl'), paddingBlockEnd: tok('space.2xl'), paddingInline: tok('container.gutter') } } }, [
        b.el('drawer-column', 'div', { name: 'Who works it out', styles: { base: { ...COLUMN, gap: tok('space.xl') } } }, [
          b.el('drawer-head', 'div', { name: 'Who works it out', styles: across }, [
            b.text('drawer-title', 'h2', 'Every odd shape in here was somebody’s part', { name: 'Heading', styles: { base: { textStyle: tok('text.h1'), customCss: 'text-wrap: balance' }, desktop: { columnSpan: '7' } } }),
            b.text('drawer-text', 'p', 'How to hold a part is worked out before we quote it, by the people who will see it through. If another shop would make it better, that is when we say so.', { name: 'Text', styles: { base: { textStyle: tok('text.lead'), maxWidth: '32em', customCss: 'text-wrap: pretty' }, desktop: { columnSpan: '5' } } })
          ]),
          b.el('people', 'div', { name: 'People', styles: { base: { customCss: 'display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr)); gap: var(--so-space-xl) var(--so-grid-gutter)' } } }, [
            person('gareth', 'p-gareth-pryce', 'Gareth Pryce', 'Production manager', 'Reads every drawing, and works out how the part will be held, in what order it is cut and when it can run.'),
            person('lena', 'p-lena-fischer', 'Lena Fischer', 'Quality lead', 'Agrees with you how the part will be checked, measures it, and signs the report that goes in the box.')
          ])
        ])
      ])
    ]),
    b.el('areas', 'section', { name: 'One roof', styles: { base: { background: tok('color.inverse'), color: tok('color.on-inverse'), paddingBlock: tok('space.2xl'), paddingInline: tok('container.gutter') } } }, [
      b.el('areas-column', 'div', { name: 'One roof', styles: { base: { ...COLUMN, gap: tok('space.xl') } } }, [
        b.el('areas-list', 'ol', { name: 'Working areas', styles: { base: { customCss: 'display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 26rem), 1fr)); gap: var(--so-space-xl) var(--so-grid-gutter); list-style-type: none; padding-inline-start: 0' } } }, [
          area('area-cut', 'Milled and turned', 'In the machine shop, on CNC mills and lathes.'),
          area('area-bend', 'Cut, bent and welded', 'In the fabrication bay: the laser, the press brake, the welding bench.'),
          area('area-fit', 'Put together', 'At the assembly bench, then packed as a kit if that is how you want it.'),
          area('area-check', 'Measured', 'At the inspection bench, against the revision you named.')
        ]),
        b.text('areas-text', 'p', 'It all happens under one roof. Your drawings stay here too: we use them to quote and make your parts, and for nothing else. If you need an agreement signed first, say so when you write.', { name: 'Your drawings', styles: { textStyle: tok('text.lead'), maxWidth: '36em', customCss: 'text-wrap: pretty' } })
      ])
    ])
  ];
}

/** Three sectors by the one thing each one's part must do, and the part doing it: one drawing of a block seated in its slot, on its size, then a corner washed clean. */
function whatThePartMustDo(b: ContentBuilder): string[] {
  const about = (id: string, title: string, text: string) =>
    b.el(id, 'div', { name: title, styles: { base: { layout: 'stack', gap: tok('space.xs') }, desktop: { layout: 'grid', gridTemplate: 'site', columnGap: tok('grid.gutter'), align: 'start' } } }, [
      b.text(`${id}-title`, 'h2', title, { name: 'Sector', styles: { base: { textStyle: tok('text.h2'), customCss: 'text-wrap: balance' }, desktop: { columnSpan: '5' } } }),
      b.text(`${id}-text`, 'p', text, { name: 'What they send us', styles: { base: { textStyle: tok('text.lead'), maxWidth: '36em', customCss: 'text-wrap: pretty' }, desktop: { columnSpan: '7' } } })
    ]);
  const plate = (id: string, css: string) => b.el(id, 'div', { name: 'The plate', styles: { base: { background: tok('color.muted'), customCss: css } } }, []);
  const limit = (id: string, text: string) => b.text(id, 'span', text, { name: 'Limit' });
  // Half of the dimension line: it runs from the number to the block's own edge, and stops at a tick.
  const line = (id: string) => b.el(id, 'span', { name: 'Dimension line', styles: { base: { background: 'currentColor', customCss: 'flex: 1 1 0; height: 2px' } } }, []);
  const tick = (id: string, css: string) => b.el(id, 'span', { name: 'Tick', styles: { base: { background: 'currentColor', customCss: `flex: none; width: 2px; height: 0.8em; ${css}` } } }, []);
  return [
    b.el('must', 'section', { name: 'Introduction', styles: { base: { paddingBlockStart: tok('space.xl'), paddingInline: tok('container.gutter') }, desktop: { paddingBlockStart: tok('space.2xl') } } }, [
      b.el('must-column', 'div', { name: 'Introduction', styles: { base: { ...COLUMN, gap: tok('space.xs') } } }, [
        b.text('must-title', 'h1', 'What must your part do?', { name: 'Heading', styles: { textStyle: tok('text.h1'), customCss: 'text-wrap: balance' } }),
        b.text('must-lead', 'p', 'Three kinds of equipment builder send us most of our work. Each asks for something different.', { name: 'Lead', styles: { textStyle: tok('text.lead'), maxWidth: '34em', customCss: 'text-wrap: pretty' } })
      ])
    ]),
    b.el('fits', 'section', { name: 'Industrial machinery', styles: { base: { paddingBlockStart: tok('space.xl'), paddingBlockEnd: tok('space.2xl') } } }, [
      // A block seated in a slot, half of it above the plate, with its size and limits drawn over it from edge to edge.
      b.el('fits-joint', 'div', { name: 'A block in its slot', styles: { base: { customCss: 'display: grid; grid-template-columns: 1fr auto 1fr; grid-template-rows: auto 1fr 1fr clamp(1rem, 3vw, 3rem); column-gap: 3px' } } }, [
        b.el('size-drawing', 'p', { name: 'Its size and limits', styles: { base: { customCss: 'grid-row: 1; grid-column: 2; display: flex; align-items: center; gap: 0.35em; font-size: clamp(1.75rem, 5.4vw, 5rem); font-weight: 400; line-height: 1; letter-spacing: -0.03em; white-space: nowrap; padding-block: 0.1em 0.35em' } } }, [
          tick('size-tick-start', 'margin-inline-end: -0.35em'),
          line('size-start'),
          b.text('size-number', 'span', '40.00', { name: 'The number on the drawing' }),
          b.el('size-limits', 'span', { name: 'Limits', styles: { base: { customCss: 'display: grid; font-size: 0.42em; line-height: 1.1; letter-spacing: -0.01em' } } }, [limit('size-over', '40.02'), limit('size-under', '39.98')]),
          line('size-end'),
          tick('size-tick-end', 'margin-inline-start: -0.35em')
        ]),
        plate('fits-left', 'grid-row: 3; grid-column: 1'),
        b.text('fits-word', 'p', 'Fits.', { name: 'The block', styles: { background: tok('color.field'), color: tok('color.on-field'), fontWeight: '600', customCss: 'grid-row: 2 / 4; grid-column: 2; font-size: clamp(7rem, 29vw, 27rem); line-height: 0.8; letter-spacing: -0.055em; padding-block: 0.1em 0.14em; padding-inline: 0.12em 0.16em; margin-block-end: 3px' } }),
        plate('fits-right', 'grid-row: 3; grid-column: 3'),
        plate('fits-base', 'grid-row: 4; grid-column: 1 / 4')
      ]),
      b.el('fits-words', 'div', { name: 'Two kinds of equipment', styles: { base: { paddingBlockStart: tok('space.xl'), paddingInline: tok('container.gutter') } } }, [
        b.el('fits-column', 'div', { name: 'Two kinds of equipment', styles: { base: { ...COLUMN, gap: tok('space.xl') } } }, [
          about('fits-about', 'Industrial machinery fits', 'Brackets, shafts, housings, fixtures and guards, in carbon steel, stainless or aluminum. They have to go together without rework, so we work from the revision you name and say before we quote if something cannot be made as drawn.'),
          about('size-about', 'Test and measurement equipment holds its size', 'Manifolds, enclosures and mounting plates in smaller runs, in aluminum, stainless steel and plastics. In the example above, 40 millimeters may come out two hundredths over or under, and the inspection record in the box says what it measured.')
        ])
      ])
    ]),
    b.el('clean', 'section', { name: 'Food and packaging equipment', styles: { base: { paddingBlockEnd: tok('space.2xl') } } }, [
      b.image('clean-picture', sampleImage('washed-corner'), { name: 'A corner that washes clean', styles: { base: { width: 'fill', aspectRatio: '4/5', objectFit: 'cover', objectPosition: '70% 50%' }, tablet: { aspectRatio: '2/1' }, desktop: { aspectRatio: '21/9' } } }),
      b.el('clean-words', 'div', { name: 'Food and packaging equipment', styles: { base: { paddingBlockStart: tok('space.lg'), paddingInline: tok('container.gutter') } } }, [
        b.el('clean-column', 'div', { name: 'Food and packaging equipment', styles: { base: { ...COLUMN, gap: tok('space.xl') } } }, [
          b.text('clean-line', 'p', 'Nowhere to hide', { name: 'What it must do', styles: { fontWeight: '600', customCss: 'font-size: clamp(3rem, 12.6vw, 10.5rem); line-height: 0.95; letter-spacing: -0.05em; text-wrap: balance' } }),
          about('clean-about', 'Food and packaging equipment washes clean', 'Guards, frames and covers in stainless steel and aluminum, with the welds ground smooth so the corners wash clean. We pack them as kits, in the order the line goes together.')
        ])
      ])
    ])
  ];
}

const CHECKLIST = pageLink('checklist');
const NO_LINK = { type: 'none', target: '' };
const DESCRIPTION = '{siteName} machines, fabricates, assembles and inspects parts for equipment builders, in metal and engineering plastics.';

const muted = { variant: { tone: 'muted' } };

/** The structured fields every collection below declares, as the entry layouts read them. */
const text = (label: string, extra: Record<string, unknown> = {}) => ({ type: 'string', label, default: '', ...extra });

// ---------------------------------------------------------------------------------------------------------------------
// The records. Descriptions of what is made and how it is run: no figures, customers, tolerances or certifications.
// ---------------------------------------------------------------------------------------------------------------------

const CAPABILITY_LINKS = { type: 'reference', label: 'Capabilities', collection: 'capabilities', multiple: true, default: [] };

const CAPABILITIES = [
  {
    title: 'CNC machining',
    id: 'en_machining',
    slug: 'cnc-machining',
    icon: 'settings',
    date: '2026-03-02',
    image: 'cut-roller',
    instruction: 'Turn the outside to 30.',
    pictured: 'Roller, aluminum: 30 across, 40 long, bored 8.2 for its pin. Dimensions in millimeters.',
    excerpt: 'Milling and turning of aluminum, steel, stainless and engineering plastics, from one prototype to repeat orders.',
    processes: 'CNC milling, CNC turning, drilling and tapping, deburring',
    materials: 'Aluminum alloys, carbon and stainless steels, brass and copper, engineering plastics',
    suitedTo: 'Housings, brackets, shafts, manifold blocks, fixtures and tooling',
    body: [
      'Machining is where most jobs start here. Milling and turning run side by side on the shop floor, so a part that needs both is made in one place by people who can see the whole drawing.',
      '## What we machine',
      'Prototypes, short runs and repeat orders of prismatic and turned parts: housings, brackets, spacers, shafts, manifold blocks, fixtures and the tooling that other parts are made on. We work from a drawing with a model where there is one.',
      '## How a job is set up',
      'Before any metal is cut, the drawing is read by the person who will program it and the person who will inspect it. Anything that cannot be made as drawn, or can be made more simply without changing how the part works, comes back to you as a question before the quotation, not as a surprise on the bench.',
      '## Materials',
      'We cut aluminum alloys, carbon and stainless steels, brass, copper and engineering plastics. If the material is on your drawing and we do not stock it, we say so in the quotation and tell you what the lead time depends on.',
      '## What to send us',
      'A PDF drawing and a STEP model, the quantity you expect now and the pattern after that, the material and any finish, and when you need the first parts. The quotation request page lists the same things.'
    ].join('\n\n')
  },
  {
    title: 'Sheet-metal fabrication',
    id: 'en_fabrication',
    slug: 'sheet-metal-fabrication',
    icon: 'layers',
    date: '2026-03-03',
    image: 'fold-bracket',
    instruction: 'Fold it to 42 inside.',
    pictured: 'Bracket, 2 mm mild steel: two folds, and an opening 42 wide for a roller 40 long.',
    excerpt: 'Laser cutting, bending and welding of sheet and plate into enclosures, frames, guards and brackets.',
    processes: 'Laser cutting, press-brake forming, welding, hardware insertion, deburring',
    materials: 'Mild and stainless steel, aluminum sheet and plate',
    suitedTo: 'Enclosures, machine guards, frames, covers and brackets',
    body: [
      'The fabrication bay turns flat sheet and plate into formed and welded parts: enclosures, machine guards, frames, covers and the brackets that hold them.',
      '## From flat pattern to formed part',
      'We cut from your flat pattern or build one from the drawing, form it on the press brake, and weld where the design asks for it. Hardware such as studs and nuts is fitted before the part leaves the bay, so it arrives ready to assemble.',
      '## Welded work',
      'Frames and fabricated assemblies are fixtured so the same part comes off the bench each time. We tell you in the quotation where distortion is a risk and how we plan to control it, rather than leaving that to the first batch.',
      '## Stainless and aluminum',
      'Stainless and aluminum parts are handled apart from carbon steel, with their own tooling and abrasives, so they do not pick up contamination in the bay.',
      '## Finishing',
      'Painting, powder coating and plating are arranged with finishing partners and listed as a separate line in the quotation, so you can see what the forming costs and what the finish costs.'
    ].join('\n\n')
  },
  {
    title: 'Assembly',
    id: 'en_assembly',
    slug: 'assembly',
    icon: 'package',
    date: '2026-03-04',
    image: 'fit-pin',
    instruction: 'Fit the pin. Leave 2 to move.',
    pictured: 'The 40 roller in the 42 opening, on an 8 mm pin. The difference is what lets it turn.',
    excerpt: 'Mechanical assembly and kitting of machined, fabricated and bought-in parts, with a functional check before they ship.',
    processes: 'Mechanical assembly, kitting, fastening and torque checks, labeling, packing',
    materials: 'Our own parts, plus components you supply or we purchase to your list',
    suitedTo: 'Sub-assemblies and kits for machine builders and service teams',
    body: [
      'Buying one assembly from one supplier is simpler than buying forty parts from six. We assemble what we make, with the bought-in parts that go with it.',
      '## What assembly covers',
      'Mechanical sub-assemblies, kits for service and maintenance, and packed sets of parts labeled for the line that will use them. Fasteners, bearings, seals and similar components are purchased to your list or supplied by you.',
      '## Checks before it ships',
      'Each assembly is built against a written work instruction agreed with you, with the fastener and fit checks that the drawing calls for recorded on a build sheet. If you need a functional test, we agree what it is and who supplies the test equipment before the first build.',
      '## Packing and labeling',
      'Kits are packed so the parts reach the line in the order they are used, with your part numbers and revision on the label. Packaging is agreed in the quotation.',
      '## Starting small',
      'Many assembly jobs begin with a pilot build. We use it to settle the work instruction and the packing, then repeat it without changing the process.'
    ].join('\n\n')
  },
  {
    title: 'Inspection and finishing',
    id: 'en_inspection',
    slug: 'inspection-and-finishing',
    icon: 'ruler',
    date: '2026-03-05',
    image: 'check-opening',
    instruction: 'Coat it. Then measure it again.',
    pictured: 'The bracket after powder coating. The opening has to finish at 42, give or take 0.2.',
    excerpt: 'Dimensional inspection against your drawing, a report you can file, and the finishing that goes with the part.',
    processes: 'Dimensional inspection, first-article reports, edge breaking, surface treatment arranged with finishing partners',
    materials: 'As the part: metals and engineering plastics',
    suitedTo: 'Parts that need a report with them, and first batches that need checking before a run',
    // No accreditation is stated: the capability's "accreditation" field is there for the owner to fill in.
    body: [
      'Inspection is part of making the part, not a step after it. The same people who read your drawing at quotation read it again at the inspection bench.',
      '## Measuring against your drawing',
      'Parts are measured against the drawing on the bench, with a coordinate measuring machine where the features call for it. We record what was measured and against which revision of the drawing.',
      '## First-article reports',
      'For a new part or a changed revision we can make a first-article report before the batch is released: the drawing features, what was measured and what was found. Tell us at quotation if you need one, and in which format.',
      '## Reports for repeat orders',
      'For a repeat order the report scope is whatever you agreed the first time unless you change it. If a measurement is out, you are told with the batch, not after it.',
      '## Finishing',
      'Deburring and edge breaking are done in the shop. Anodizing, plating, painting and coating are arranged with finishing partners; the finish is on the drawing and checked when the parts come back.'
    ].join('\n\n')
  }
];

const PROJECTS = [
  {
    title: 'A pump manifold for repeat machining',
    id: 'en_manifold',
    slug: 'pump-manifold',
    date: '2026-04-06',
    image: 'precision-parts',
    supplied: 'By the block.',
    line: 'An aluminum block full of crossing passages, the same one every time it is ordered.',
    stop: 'Before we cut another block, get the designer to the machine.',
    again: 'Quote the drawing revision and the agreed inspection plan. We set up from those two, not from the last part we made.',
    sector: 'An instrument maker',
    capabilities: ['en_machining', 'en_inspection'],
    scope: 'A prototype batch, then repeat orders',
    excerpt: 'The block has to fit the existing instrument. The ports, the fittings and the sealing faces are already decided. Getting at the internal passages takes several set-ups, and each one is paid for on every block.',
    body: [
      '## Why stop here',
      'The prototypes work, so nothing on the drawing is wrong. It is drawn for the instrument, though, and not for the vice. Each time the block is turned over and gripped again, there is another chance for one face to drift from the last, and another hour on the order.',
      'We can see which passages force the extra set-ups. We cannot see which faces may move. Only the designer knows that.',
      '## Where the jaws can go',
      'With the designer beside the machine, the first thing to settle is what must not be touched. The faces that carry the seals stay exactly as drawn. So do the ports and the fittings, or the instrument changes too.',
      'That leaves the faces nobody seals against. Two of them can take the jaws, if a chamfer moves.',
      '## Getting to the passages',
      'Then the passages. Two that entered from opposite ends can come in from one side and meet in the middle, with a plug where the drill broke through. The fluid takes the same path. The block is turned over fewer times.',
      'The designer issues the change as a new revision. We do not work from a conversation.',
      '## Checking the next batch',
      'Before the batch, we agree which features are measured on every block and where the probe touches. A repeat order then carries the same record as the first, line for line, and the two can be laid side by side.'
    ].join('\n\n')
  },
  {
    title: 'Guards and frames for a packaging line',
    slug: 'packaging-line-guarding',
    date: '2026-04-07',
    image: 'fabrication-bay',
    supplied: 'By the section.',
    line: 'Stainless guards and frames, packed in the order the line goes together.',
    stop: 'Before we pack anything, find out where the fitters start.',
    again: 'Give us the line section and the part revision, both on the label inside the guard. One guard can then be replaced without measuring the line.',
    sector: 'A packaging line builder',
    capabilities: ['en_fabrication', 'en_assembly'],
    scope: 'Guards and frames, supplied as kits',
    excerpt: 'There are guards, covers and welded frames for the whole length of the line, all in stainless steel. A perfectly good guard can still be a nuisance if it arrives at the wrong end.',
    body: [
      '## Why stop here',
      'The obvious way to pack is the way the parts come off the brake: all the covers together, then all the side guards. It fills the crates neatly. It also means the fitters open every crate on the first morning to find one frame.',
      'So the question goes to the people on site before the crates are ordered. Which end do you start at, and what has to be standing before the next piece can go on?',
      '## Which guard goes where',
      'The answer becomes the numbering. Each part carries the section it belongs to and its place in that section, and the first one needed is the last one into the crate.',
      'The order works its way back into fabrication as well. Frames that look alike are welded in the same fixture, so any of them fits any bay and nobody has to find the right one.',
      '## The side facing the product',
      'Welds that face the product are ground smooth, so they can be washed down. The outside is left as welded where nobody needs it otherwise. That is worth agreeing too, because grinding the side nobody cleans is time on the invoice.',
      '## One guard, two years on',
      'A guard will be hit by a pallet truck sooner or later. Its flat pattern is kept with its label, under the same revision, so the replacement matches the one that came off.'
    ].join('\n\n')
  },
  {
    title: 'Service kits for a field team',
    slug: 'service-kits',
    date: '2026-04-08',
    image: 'kit-box',
    supplied: 'By the visit.',
    line: 'Machined spares, seals and fasteners for one job on site, in one box.',
    seen: 'left-out',
    stop: 'Before we close the lid, agree what counts as a complete visit.',
    again: 'Give us the visit type and the kit revision. If one part in it has changed, tell us once and every kit that uses it follows.',
    sector: 'A machine builder with engineers on the road',
    capabilities: ['en_machining', 'en_assembly'],
    scope: 'Repeat kits, one for each kind of visit',
    excerpt: 'The machined spares are on the bench. The seals and the fasteners have come in. There is enough here for several different kinds of service visit, and an engineer two hours from the stores will only have one box.',
    body: [
      '## Why stop here',
      'A parts list says what the machine is made of. It does not say what an engineer does on a wet Thursday with the cover off. If the visit is to change a seal, the box needs the seal, the two screws that never come out in one piece, and the spacer that falls behind the housing.',
      'So we stop and go through the visit with somebody who has done it.',
      '## What goes in the case',
      'Each kind of visit becomes a kit with its own list and its own revision. The machined parts are made to your drawings. The seals and fasteners are bought to your list, and we hold them against a forecast you agree, so that you do not have to.',
      '## What goes inside the lid',
      'The parts are packed in the order they are used, top layer first. A copy of the list goes inside the lid, with part numbers and revisions, where it can be read with gloves on.',
      '## When one part changes',
      'A new revision of one spacer can touch four kits. The kit list is the thing we keep up to date, so the change is made there, and the old spacers are put aside where nobody can pack them by mistake.'
    ].join('\n\n')
  }
];

const RESOURCES = [
  {
    title: 'Drawing and file requirements',
    id: 'en_drawings',
    capabilities: ['en_machining', 'en_fabrication'],
    slug: 'drawing-and-file-requirements',
    date: '2026-05-04',
    format: 'PDF on request',
    image: 'roller-lifted',
    where: 'On the drawing',
    example: 'Roller, 40 mm long.\nClear opening in bracket, 42 mm.\nMark the opening as critical.',
    specSummary: 'The file types we work from, what the title block needs to say, and how to mark the features that matter most.',
    file: NO_LINK,
    body: [
      'The roller has to turn, so the opening matters more than anything else on this part. Nobody in the shop can tell that from the shape. It has to be on the drawing.',
      '## The drawing we quote from',
      'Send a PDF. The title block should give the part number, the revision, the material, the finish and the units. If a general tolerance applies, state it there too.',
      '## When a model helps',
      'A STEP model saves us drawing the part again. We still quote from the PDF, so if the two disagree, say which one is right before we find out.',
      '## The flat pattern',
      'For a folded part like the bracket, a DXF of the flat helps if you have it. If not, we work one out from the drawing and send it back for you to approve.',
      '## Marking what matters',
      'Mark the features the part depends on. Here it is the opening, and not the width of the base. Leaving the rest unmarked saves time and cost on both sides.',
      '## Sending a new revision',
      'Tell us when a drawing changes, even by a note. We make against the revision you name, and the inspection record carries the same one.'
    ].join('\n\n')
  },
  {
    title: 'Materials and finishes we work with',
    id: 'en_materials',
    capabilities: ['en_fabrication', 'en_inspection'],
    slug: 'materials-and-finishes',
    date: '2026-05-05',
    format: 'PDF on request',
    image: 'coated-fold',
    where: 'Beside the finish',
    example: 'Bracket: mild steel, 2 mm. Powder coat all over.\nRoller and pin: leave bare.',
    specSummary: 'The material families we machine and fabricate, the finishes we arrange with partners, and how to call one out on a drawing.',
    file: NO_LINK,
    body: [
      'Coat the bracket and it will not rust. Coat the roller as well and it will not turn. One line on the drawing is the difference.',
      '## Naming the material',
      'We run aluminum alloys, carbon and stainless steels, brass, copper and engineering plastics. Give the grade where it matters. If what you need is not on the list, ask: we will say whether we can source it and what the lead time depends on.',
      '## Work we do in the shop',
      'Deburring and edge breaking are done here, and are part of making the part rather than a line on the invoice.',
      '## Work we send to a finisher',
      'Anodizing, plating, painting and powder coating are arranged with finishing partners and appear as their own line in the quotation.',
      '## Surfaces to leave bare',
      'A coating has a thickness. On the inside of the bracket it goes on twice, once on each cheek, so the opening closes up. Say whether the size on the drawing is before coating or after it.'
    ].join('\n\n')
  },
  {
    title: 'Inspection report: what it contains',
    id: 'en_reports',
    capabilities: ['en_inspection'],
    slug: 'inspection-report-contents',
    date: '2026-05-06',
    format: 'PDF on request',
    image: 'gap-measured',
    where: 'On the order',
    example: 'Check the opening after coating.\n42 mm, 0.2 mm either way.\nRecord what you measured.',
    specSummary: 'What a report from us records: the drawing and revision, the features measured, what was found, and who signed it off.',
    file: NO_LINK,
    body: [
      'A tick says that somebody looked. A number says what they saw. Ask for the number.',
      '## Identifying the part',
      'The report opens with the drawing number and the revision the part was made to, so it can still be matched to the part when both are in a drawer two years from now.',
      '## Recording a measurement',
      'For each feature you marked, it gives the size on the drawing, the size we found and how it was measured. The opening in this bracket is taken with a caliper, between the coated faces.',
      '## First articles and repeat batches',
      'A first-article report covers every feature on the drawing. For a repeat order we measure what you agreed the first time, unless you change it.',
      '## Who signs it',
      'The person who measured the part puts their name and the date on it.',
      '## Asking for one',
      'Say in the quotation request which report you need and in what format. We will confirm it in the quotation.'
    ].join('\n\n')
  }
];

// ---------------------------------------------------------------------------------------------------------------------
// The kit.
// ---------------------------------------------------------------------------------------------------------------------

export const ENGINEERING_KIT: SiteKit = siteKit(
  {
    id: 'engineering',
    name: 'Engineering',
    description:
      'For contract engineering and manufacturing firms selling to other businesses: leads with one part, half drawing and half metal, then how a job runs and a capabilities index, with capabilities, example projects and technical resources (with optional downloads) as collections, a printable quotation checklist and separate forms for parts and documents.',
    siteTypes: ['business'],
    variation: 'charcoal',
    tags: ['engineering', 'manufacturing', 'machine shop', 'cnc machining', 'fabrication', 'sheet metal', 'contract manufacturing', 'industrial', 'b2b'],
    sampleSiteName: 'Stonebridge Engineering',
    siteDescription: DESCRIPTION,
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: 'Machined and fabricated parts for equipment builders: CNC machining, sheet-metal fabrication, assembly, and inspection.' }, (b) => {
        const rows = b.place('features.grid', {
          eyebrow: 'Capabilities',
          heading: 'What we do in the shop',
          lead: 'A part can move from the saw to the inspection bench without leaving the site, which keeps the drawing, the revision and the person who knows it in one place.',
          // The manual items wait unused while the list is connected to the Capabilities collection below; they are
          // what the section shows if it is ever disconnected.
          items: CAPABILITIES.map((c) => ({ icon: c.icon, title: c.title, tag: c.processes, description: c.excerpt, linkLabel: '', link: entry(c.id) }))
        });
        // The title is the row's link; the processes are its small print.
        connect(b, rows, { collectionId: 'capabilities', sort: [{ field: 'publishedAt', direction: 'asc' }] }, { title: 'title', tag: 'field.processes', description: 'excerpt', link: 'entryLink' });

        const resources = b.place(
          'content.pages',
          {
            eyebrow: 'Technical resources',
            heading: 'Notes that make a drawing easier to quote',
            lead: 'What we need from a drawing package, the materials and finishes we run, and what an inspection report records.',
            items: RESOURCES.map((r) => ({ pageLink: entry(r.id), title: r.title, description: r.specSummary, group: '', meta: r.format }))
          }
        );
        connect(b, resources, { collectionId: 'resources', sort: [{ field: 'publishedAt', direction: 'asc' }] }, { pageLink: 'entryLink', title: 'title', description: 'field.specSummary', meta: 'field.format' });

        return [
          // The drawing and the part, meeting at the centre line.
          wordsOnPicture(b, 'part', {
            name: 'Half drawn, half made', picture: 'half-drawn', ink: '#14181D', paint: '#E4E6EB', shape: '9/5', frame: '45% 50%', crop: '87% 50%', tablet: { shape: '4/3', crop: '100% 50%' }, measure: '43.5vw', size: 'clamp(3.25rem, 6vw, 4.75rem)',
            heading: 'Parts made to your drawings',
            lead: 'We machine, fabricate, assemble and inspect parts for equipment builders, in metal and engineering plastics. A PDF drawing and a quantity are enough for a quotation.',
            action: 'Request a quotation', page: 'quote', ground: { background: tok('color.background'), color: tok('color.text') },
            // On the paper the button is the drawing's own ink, whatever the look.
            button: { base: { background: '#14181D', color: '#F3F5F7', borderColor: '#14181D' }, tablet: BUTTON, phone: BUTTON }
          }),
          // The job on its way through the building, each stage with its picture: no other kit shows its process this way.
          b.place('content.steps-media', {
            eyebrow: 'How a job moves',
            heading: 'From drawing to delivery',
            lead: 'The people who read your drawing at the start check the work against it at the end.',
            steps: [
              { title: 'We read the drawing', description: 'The person who will program it and the person who will inspect it read it together, and send any questions back first. You get a quotation.', image: sampleImage('technical-drawings') },
              { title: 'We set up and make', description: 'Machining and fabrication run in the same building. A first part is checked against the drawing before the batch is released.', image: sampleImage('first-part') },
              { title: 'We assemble and finish', description: 'Assembly, deburring and, where the drawing asks, finishing arranged with partners. Parts are packed in the order they are used.', image: sampleImage('shopfloor-team') },
              { title: 'We inspect and ship', description: 'We check the parts against the revision you named. If something falls outside the limits on the drawing, we stop and call you before we ship.', image: sampleImage('inspection-bench') }
            ]
          }, { overrides: { layout: { base: { 'var:stepsShare': 4 }, tablet: { 'var:stepsShare': 6 } } } }),
          rows,
          b.place(
            'content.media',
            {
              eyebrow: 'An example project',
              heading: 'A pump manifold that took too many set-ups',
              body: [
                'An instrument maker needed a fluid manifold block that was taking several set-ups to machine. We read the drawing with their designer, kept every sealing face as drawn, and changed only what did not seal.',
                'We proposed the change as a new revision for their designer to approve, so the part could be made in fewer set-ups, repeated, and shipped with the same inspection record every batch.'
              ],
              points: [{ text: 'Machined, inspected and finished in one building' }, { text: 'A prototype batch first, then repeat orders' }, { text: 'One inspection record, the same every batch' }],
              image: sampleImage('precision-parts'),
              pictureAction: 'image',
              caption: 'Checking a set of parts against the revised drawing.',
              actionLabel: 'Read the manifold project',
              actionLink: entry('en_manifold'),
              linkLabel: 'All projects',
              link: collectionLink('projects')
            },
            { variant: { layout: 'media-end', tone: 'muted' } }
          ),
          b.place(
            'logos.strip',
            {
              heading: 'Sectors we make parts for',
              logos: [
                { name: 'Industrial machinery', detail: 'Frames, guards, brackets and machined spares' },
                { name: 'Test and measurement equipment', detail: 'Manifolds, housings and fixture plates' },
                { name: 'Food and packaging equipment', detail: 'Stainless parts, guarding and change parts' }
              ]
            },
            muted
          ),
          resources,
          b.place(
            'cta.banner',
            {
              note: '',
              eyebrow: 'Request a quotation',
              heading: 'Tell us about the part',
              lead: 'Start with the material, the quantity and when you need the parts. We’ll agree how to exchange drawings in our reply.',
              primaryLabel: 'Request a quotation',
              primaryLink: pageLink('quote'),
              secondaryLabel: 'Quotation checklist',
              secondaryLink: CHECKLIST
            },
            { variant: { tone: 'close' } }
          )
        ];
      }),

      kitPage({ key: 'sectors', title: 'Sectors', route: '/sectors/', description: 'The kinds of equipment builder we make parts for, and what each usually sends us.' }, (b) => [
        ...whatThePartMustDo(b),
        b.place('cta.banner', { note: '', eyebrow: '', heading: 'Not sure which sector you fit?', lead: 'Describe the part and what it goes into. We will tell you whether we are the right shop for it.', primaryLabel: 'Request a quotation', primaryLink: pageLink('quote'), secondaryLabel: '' }, { variant: { tone: 'close' } })
      ]),

      kitPage({ key: 'about', title: 'About', route: '/about/', description: 'The shop, the way we work with drawings and revisions, and the people who answer your quotation request.' }, (b) => [
        ...madeToHoldYours(b),
        b.place('cta.banner', { note: '', eyebrow: '', heading: 'What shape is yours?', lead: 'Tell us what the part has to do and how many you need. We’ll ask for the drawing by email.', primaryLabel: 'Request a quotation', primaryLink: pageLink('quote'), secondaryLabel: 'Quotation checklist', secondaryLink: CHECKLIST }, { variant: { tone: 'close' } })
      ]),

      kitPage({ key: 'checklist', title: 'Quotation checklist', route: '/quotation-checklist/', description: 'A printable list for the buyer and the person responsible for the drawing, with examples from our technical notes.' }, (b) => [
        b.place('content.checklist', {
          eyebrow: 'For purchasing and design',
          heading: 'Quotation checklist',
          headingLevel: 'h1',
          lead: 'Use this list at the drawing table. You can start a request with a description of the part and fill in the gaps with us by email.',
          items: [
            { title: 'Which part, and which revision?', detail: 'Find the part number and revision on the drawing. If you have a model too, check that the two agree.', linkLabel: 'Drawing and file requirements', link: entry('en_drawings') },
            { title: 'How many, and by when?', detail: 'Give a quantity and a date for the first delivery. Tell us separately about repeat orders.' },
            { title: 'What material and finish?', detail: 'Note the grade, the finish and any faces to leave bare. Say who will supply the stock.', linkLabel: 'Materials and finishes', link: entry('en_materials') },
            { title: 'What has to fit?', detail: 'Mark the features that matter on the drawing. A note about the part it meets can save a round of questions.' },
            { title: 'Which records go with the parts?', detail: 'List any reports you need with the first part and with later batches.', linkLabel: 'Inside an inspection report', link: entry('en_reports') },
            { title: 'Who can answer a drawing question?', detail: 'Agree who will take our call and whether we need to sign a confidentiality agreement first.' }
          ],
          note: 'These ticks stay on this page. Print a copy for your records before you leave.'
        }, { variant: { layout: 'sheet', density: 'compact' } }),
        b.place('cta.banner', {
          note: '', eyebrow: '', heading: 'Start with a description',
          lead: 'Keep the drawing with you. We’ll agree how to exchange files in our first email.',
          primaryLabel: 'Request a quotation', primaryLink: pageLink('quote'),
          secondaryLabel: 'Technical notes', secondaryLink: collectionLink('resources')
        }, { variant: { tone: 'close' } })
      ]),

      kitPage({ key: 'quote', title: 'Request a quotation', route: '/request-a-quote/', description: 'Tell us the part, the material, the quantity and when you need it. We reply by email.', inMenu: false }, (b) => [
        // The shop works from drawings, so the page opens on one: a flanged hub in three views that agree with each other.
        b.image('quote-drawing', sampleImage('flanged-hub'), {
          name: 'Drawing',
          styles: { base: { width: 'fill', aspectRatio: '4/3', objectFit: 'cover', objectPosition: '55% 50%' }, tablet: { aspectRatio: '24/7' }, desktop: { aspectRatio: '24/7' } }
        }),
        b.place(
          'contact.form',
          {
            eyebrow: '',
            heading: 'Specify the part',
            headingLevel: 'h1',
            lead: 'Tell us what you need, in words. Keep the files with you until we agree how to exchange drawings.',
            contactsHeading: 'Preparing your request',
            stepsHeading: 'From request to quotation',
            steps: [
              { title: 'We reply by email', text: 'With any questions about the part, the material or the quantity.' },
              { title: 'You send the drawings', text: 'Once we’ve agreed how to share files and signed any agreement you need.' },
              { title: 'A quotation in writing', text: 'For the part, the material, the quantity and the timescale you gave.' }
            ],
            contacts: [
              { icon: 'list-checks', label: 'Before you write', value: 'Quotation checklist', link: CHECKLIST },
              { icon: 'mail', label: 'Quotations', value: 'quotes@stonebridge.example', link: { type: 'email', target: 'quotes@stonebridge.example' } },
              { icon: 'phone', label: 'Phone', value: '+1 555 0100', link: { type: 'tel', target: '+15550100' } },
              { icon: 'file-text', label: 'Documents', value: 'Request a technical document', link: { ...pageLink('quote'), anchor: 'documents' } }
            ],
            // Not connected to any form service until the author connects it. No file upload: a drawing goes by email
            // once we have replied.
            endpoint: '',
            accessKey: '',
            submitLabel: 'Send the request',
            fields: [
              {
                group: 'The part',
                label: 'Capability of interest',
                name: 'capability',
                type: 'select',
                required: true,
                placeholder: 'Choose one',
                options: [
                  { id: 'c1', label: 'CNC machining', value: 'cnc-machining' },
                  { id: 'c2', label: 'Sheet-metal fabrication', value: 'sheet-metal-fabrication' },
                  { id: 'c3', label: 'Assembly', value: 'assembly' },
                  { id: 'c4', label: 'Inspection and finishing', value: 'inspection-and-finishing' },
                  { id: 'c5', label: 'More than one, or not sure', value: 'not-sure' }
                ]
              },
              { label: 'Material', name: 'material', type: 'text', required: false, placeholder: '', hint: 'For example: aluminum, stainless steel, a plastic. Say if it is supplied by you.' },
              { label: 'Notes', name: 'notes', type: 'textarea', required: false, placeholder: '', hint: 'The part, what it goes into, finish, reports you need, anything that makes the job unusual.' },
              { group: 'How many, and when', label: 'Quantity or volume', name: 'quantity', type: 'text', required: false, placeholder: '', hint: 'For example: a prototype batch, then repeat orders each quarter.' },
              {
                label: 'Timescale',
                name: 'timescale',
                type: 'select',
                required: true,
                placeholder: 'Choose one',
                options: [
                  { id: 't1', label: 'As soon as possible', value: 'asap' },
                  { id: 't2', label: 'Within the next few weeks', value: 'weeks' },
                  { id: 't3', label: 'Within the next few months', value: 'months' },
                  { id: 't4', label: 'No fixed date yet', value: 'none' }
                ]
              },
              { group: 'Where the quotation goes', label: 'Company', name: 'company', type: 'text', required: true, placeholder: '' },
              { label: 'Your name', name: 'name', type: 'text', required: true, placeholder: '' },
              { label: 'Email', name: 'email', type: 'email', required: true, placeholder: '' },
              { label: 'Phone', name: 'phone', type: 'tel', required: false, placeholder: '', hint: 'Optional.' }
            ],
            privacyNotice: privacyNotice('We use these details to prepare your quotation. Say in the notes if you need an agreement signed before you send drawings.'),
            whatNext: 'We reply by email.'
          },
          { variant: { layout: 'sheet' }, anchor: 'quotation' }),
        // A resource with no file attached asks for it here: a short form of its own, so asking for a document never
        // means describing a part.
        b.place(
          'contact.form',
          {
            eyebrow: 'Technical resources',
            heading: 'Request a document',
            lead: 'Choose a technical note and we’ll email the current revision. For other documents, write to us directly.',
            contactsHeading: 'Or ask by email',
            contacts: [{ icon: 'mail', label: 'Documents', value: 'quotes@stonebridge.example', link: { type: 'email', target: 'quotes@stonebridge.example' } }],
            formName: 'document-request',
            privacyNotice: privacyNotice('We use these details to identify the document and email you the current revision.'),
            endpoint: '',
            accessKey: '',
            submitLabel: 'Request the document',
            successMessage: 'Thank you. We will send the document by email.',
            fields: [
              {
                label: 'Document', name: 'document', type: 'select', required: true, placeholder: 'Choose a technical note',
                options: RESOURCES.map((r) => ({ id: r.id, label: r.title, value: r.slug }))
              },
              { label: 'Your name', name: 'name', type: 'text', required: true, placeholder: '' },
              { label: 'Email', name: 'email', type: 'email', required: true, placeholder: '' },
              { label: 'Company', name: 'company', type: 'text', required: false, placeholder: '', hint: 'Optional.' },
              { label: 'Enquiry', name: 'enquiry', type: 'hidden', value: 'Document request' }
            ],
            whatNext: 'We reply by email with the document attached.'
          },
          { anchor: 'documents', variant: { tone: 'muted' } }
        )
      ]),
      privacyPage('quotes@stonebridge.example', 'What we receive when you ask for a quotation or a technical document.', [
        { title: 'Requesting a quotation', body: ['We use your contact and company details, the description of the part, material, quantity and timing to price the job and ask any follow-up questions.'] },
        { title: 'Drawings and specifications', body: ['The form does not take files. Drawings sent in reply to our email stay with the people preparing your quotation. Tell us in the notes if you need an agreement signed before sending a drawing.'] },
        { title: 'Requesting a document', body: ['We use your name, email, the document title and any company name you give to identify the right document and send you the current revision.'] }
      ])
    ],
    collections: [
      {
        key: 'capabilities',
        settings: {
          name: 'Capabilities',
          singularName: 'Capability',
          route: '/capabilities/',
          kind: 'structured',
          description: 'CNC machining, sheet-metal fabrication, assembly, and inspection and finishing.',
          fields: {
            instruction: text('The instruction', { description: 'What is being done in the picture, as it would be said on the shop floor. Set large under it.' }),
            pictured: text('What is in the picture', { multiline: true }),
            processes: text('Processes'),
            materials: text('Materials'),
            suitedTo: text('Suited to'),
            // Optional and left empty: nothing about accreditation shows until the owner fills it in.
            accreditation: text('Accreditation', { description: 'Optional. Only what the shop actually holds; shown on the capability page when filled in.' })
          },
          archiveSort: { field: 'publishedAt', direction: 'asc' },
          cardFields: ['processes']
        },
        entryLayout: 'engineering-capability-entry',
        archiveLayout: 'engineering-capability-archive',
        inMenu: false,
        entries: CAPABILITIES.map((c) => known(c.id, {
          title: c.title,
          slug: c.slug,
          publishedAt: c.date,
          draft: false,
          excerpt: c.excerpt,
          featuredImage: sampleRef(c.image),
          values: { instruction: c.instruction, pictured: c.pictured, processes: c.processes, materials: c.materials, suitedTo: c.suitedTo },
          body: c.body
        }))
      },
      {
        key: 'projects',
        settings: {
          name: 'Projects',
          singularName: 'Project',
          route: '/projects/',
          kind: 'structured',
          description: 'Example projects, each told from the point where the shop would stop and agree something before going on.',
          fields: {
            supplied: text('How it is supplied', { description: 'The unit the customer needs it in: “By the block.” Set large on the projects index.' }),
            line: text('In a sentence', { multiline: true, description: 'Beside it on the projects index.' }),
            seen: { type: 'image', label: 'What stopped it', default: { assetId: null, alt: '' }, description: 'A wide picture over the stripes: the part, the box or the machine as it stood when the job stopped.' },
            stop: text('Where we stop', { multiline: true, description: 'The sentence that stops the job until something is agreed. Set large across its page.' }),
            again: text('Ordering it again', { multiline: true, description: 'What the customer should quote next time.' }),
            sector: text('Sector'),
            capabilities: CAPABILITY_LINKS,
            scope: text('Scope')
          },
          archiveSort: { field: 'publishedAt', direction: 'asc' },
          cardFields: ['sector']
        },
        entryLayout: 'engineering-project-entry',
        archiveLayout: 'engineering-project-archive',
        inMenu: false,
        entries: PROJECTS.map((p) => ({
          ...(p.id ? { entryId: p.id } : {}),
          title: p.title,
          slug: p.slug,
          publishedAt: p.date,
          draft: false,
          excerpt: p.excerpt,
          featuredImage: sampleRef(p.image),
          values: { ...('seen' in p ? { seen: sampleRef(p.seen as string) } : {}), supplied: p.supplied, line: p.line, stop: p.stop, again: p.again, sector: p.sector, capabilities: p.capabilities, scope: p.scope },
          body: p.body
        }))
      },
      {
        key: 'resources',
        settings: {
          name: 'Resources',
          singularName: 'Resource',
          route: '/resources/',
          kind: 'structured',
          description: 'Specifications and technical notes that make a drawing easier to quote.',
          fields: {
            format: text('Format'),
            where: text('Where it is written', { description: '“On the drawing”. Over the words themselves.' }),
            example: text('What you would write', { multiline: true, description: 'The words about the part in the picture, a line to each. Set large under it.' }),
            specSummary: text('Specification summary', { multiline: true }),
            capabilities: CAPABILITY_LINKS,
            // A document request takes the place of an empty download.
            file: { type: 'link', label: 'File', description: 'Where the document is. Leave empty until there is one: the download button is left out while it is.', default: NO_LINK }
          },
          archiveSort: { field: 'publishedAt', direction: 'asc' },
          cardFields: ['format']
        },
        entryLayout: 'engineering-resource-entry',
        archiveLayout: 'engineering-resource-archive',
        inMenu: false,
        entries: RESOURCES.map((r) => known(r.id, {
          title: r.title,
          slug: r.slug,
          publishedAt: r.date,
          draft: false,
          excerpt: r.specSummary,
          featuredImage: sampleRef(r.image),
          values: { where: r.where, example: r.example, format: r.format, specSummary: r.specSummary, file: r.file, capabilities: r.capabilities },
          body: r.body
        }))
      }
    ]
  },
  {
    header: (b) => [
      b.place('shell.header', {
        arrangement: 'block',
        siteName: '{siteName}',
        ctaStyle: 'secondary',
        links: [
          { label: 'Capabilities', link: collectionLink('capabilities') },
          { label: 'Sectors', link: pageLink('sectors') },
          { label: 'Projects', link: collectionLink('projects') },
          { label: 'Resources', link: collectionLink('resources') },
          { label: 'Quotation checklist', link: CHECKLIST, sub: true },
          { label: 'About', link: pageLink('about') }
        ],
        ctaLabel: 'Request a quotation',
        ctaLink: pageLink('quote')
      })
    ],
    footer: (b) => [
      b.place('shell.footer', {
        siteName: '{siteName}',
        tagline: 'Machined and fabricated parts, made to your drawings.',
        linksHeading: 'What we make',
        links2Heading: 'The shop',
        links: [
          { label: 'Capabilities', link: collectionLink('capabilities'), column: '1' },
          { label: 'Sectors', link: pageLink('sectors'), column: '1' },
          { label: 'Projects', link: collectionLink('projects'), column: '1' },
          { label: 'Resources', link: collectionLink('resources'), column: '2' },
          { label: 'About', link: pageLink('about'), column: '2' },
          { label: 'Quotation checklist', link: CHECKLIST, column: '2' },
          { label: 'Quotations', link: pageLink('quote'), column: '2' }
        ],
        contactHeading: 'Quotations',
        contact: [
          { term: 'Email', label: 'quotes@stonebridge.example', link: { type: 'email', target: 'quotes@stonebridge.example' } },
          { term: 'Phone', label: '+1 555 0100', link: { type: 'tel', target: '+15550100' } }
        ],
        copyright: '© {year} {siteName}.',
        legal: [{ label: 'Privacy', link: pageLink('privacy') }]
      })
    ]
  }
);
