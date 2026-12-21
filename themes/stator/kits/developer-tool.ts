/**
 * The developer tool kit: a site for a command line tool, shown with Branchkit, an invented tool for keeping git
 * branches tidy. It leads with the install command beside what the tool prints, shows every command's output as
 * real, selectable text from one sample repository (`branchkit-samples.ts`), and keeps guides and releases as
 * collections a developer can add to. Every command and package name is fictional: the install commands are examples
 * to replace, and nothing here installs software.
 *
 * Route plan: Home `/`, Features `/features/`, Getting started `/getting-started/`, Documentation `/docs/` (a page
 * listing the Guides collection, whose entries are pages at `/guide/<slug>/`), Changelog `/changelog/` (a page listing
 * the Releases collection, whose entries are pages at `/release/<slug>/`), Community `/community/` and Contact
 * `/contact/`.
 *
 * The community links (discussions, issues, the contributing guide and the code of conduct) are placeholders on a
 * reserved example domain: point them at the project's own.
 */
import type { SiteKit } from '@catalogue/content';
import { kitPage, pageLink, siteKit, type ContentBuilder } from '@catalogue/content-dsl';
import { contactForm, inSection } from './shared';
import { CONFIG, DRY_RUN, GRAPH, PROTECTED, REPOSITORY, STATUS, TIDY, configText, dryRunText, graphText, keepColumns, session, staleText, statusText, tidyText } from './branchkit-samples';
import { tok } from '@catalogue/dsl';
import { paragraphs } from '../rich';

const GUIDES = '@collection:guides';
const RELEASES = '@collection:releases';
const NO_LINK = { type: 'none', target: '' };
const DESCRIPTION = '{siteName} is a command line tool that shows which git branches are ahead, behind or safe to delete, and deletes the merged ones you have not protected.';
const onStage = { variant: { tone: 'stage' } };
const muted = { variant: { tone: 'muted' } };
const stage = { variant: { tone: 'stage', frame: 'panel' } };

const COMMANDS = [
  { label: 'npm', command: 'npm install -g branchkit-example' },
  { label: 'pnpm', command: 'pnpm add -g branchkit-example' },
  { label: 'Homebrew', command: 'brew install branchkit-example' }
];

/** The newest release, as Home names it: the first of the Releases collection below. */
const LATEST = { version: 'v0.3.0', date: '10 March 2026' };
const REQUIRES = { git: '2.30 or newer', systems: 'macOS, Linux and Windows' };

/** A release's changes, one line each, for its Added, Changed and Fixed lists. */
const changes = (...lines: string[]) => lines.map((text) => ({ text: keepFlags(text) }));
/** A flag stays whole when its line breaks. */
const keepFlags = (text: string) => text.replace(/--[a-z-]+/g, (flag) => flag.replace(/-/g, '-\u2060'));
/** The text under a later release's changes. */
const UPDATE = 'To update, run the install command again with the package manager you used.';

/** What `branchkit --help` says of each command. */
const HELP = [
  ['status', 'Every branch: ahead, behind, safe to delete or not'],
  ['graph', 'How the branches meet'],
  ['tidy', 'Deletes the merged ones. Try \u2060-\u2060-\u2060dry-run first'],
  ['config', 'The settings in effect, and where they came from']
];

/** From the window's edge to where the page's own words start. */
const FROM_EDGE = 'max(var(--so-container-gutter), (100vw - var(--so-container-content)) / 2)';
/** How much of the Changelog's width the versions take. */
const VERSIONS = { base: '44%', phone: '40%' };

/** Text as the terminal has it: monospaced, one line for each line written. */
const typed = (size: string) => ({ textStyle: tok('text.display'), fontFamily: tok('font.mono'), customCss: `font-size: ${size}; line-height: 1.15; white-space: pre-line; overflow-wrap: break-word; justify-self: start; align-self: start; max-width: 100%` });

/** A command's output in the three parts a guide shows: what comes before the line that answers it, that line, the rest. */
function printed(lines: string[], answer: string) {
  const at = lines.findIndex((l) => l.includes(answer));
  return { output: lines.slice(0, at).join('\n'), marked: lines[at], rest: lines.slice(at + 1).join('\n') };
}

/**
 * The Docs' guides: each one the command it is about and the line of its output that answers, large, with the guide to
 * read beside it. The rows are the Guides collection, newest first, so a guide appears here by itself; one with no
 * answer is led by its title.
 */
function guideAnswers(b: ContentBuilder): string {
  const query = { collectionId: 'guides', sort: [{ field: 'publishedAt', direction: 'desc' }] };
  const row = b.el('guide-row', 'li', { name: 'Guide' }, [
    b.el('guide-link', 'div', { name: 'Link', link: { $item: 'entryLink' } as never, styles: { base: { paddingInline: tok('container.gutter'), paddingBlock: tok('space.xl') }, phone: { paddingBlock: tok('space.lg') }, 'base:hover': { background: tok('color.surface-alt') } } as never }, [
      b.el('guide-columns', 'div', { name: 'Columns', styles: { base: { layout: 'grid', gridTemplate: 'minmax(0, 8fr) minmax(0, 4fr)', columnGap: tok('space.2xl'), align: 'end', maxWidth: tok('container.content'), marginInline: 'auto' }, tablet: { layout: 'stack', align: 'stretch', gap: tok('space.sm') }, phone: { layout: 'stack', align: 'stretch', gap: tok('space.sm') } } }, [
        b.el('guide-printed', 'div', { name: 'What it prints', styles: { base: { layout: 'stack', gap: tok('space.xs'), containerType: 'inline-size', width: '100%', minWidth: '0' } } }, [
          b.text('guide-command', 'p', { $item: 'field.command' }, { name: 'Command', when: { $item: 'field.command' }, styles: { base: { textStyle: tok('text.lead'), fontFamily: tok('font.mono'), color: tok('color.brand'), customCss: 'justify-self: start; align-self: start; overflow-wrap: break-word; text-wrap: balance; max-width: 100%' }, phone: { textStyle: tok('text.small'), fontFamily: tok('font.mono') } } }),
          b.text('guide-answer', 'p', { $item: 'field.answer' }, { name: 'Answer', when: { $item: 'field.answer' }, styles: typed('min(100cqi / 10, 4.25rem)') }),
          b.text('guide-title-large', 'h3', { $item: 'title' }, { name: 'Title, with no answer', unless: { $item: 'field.answer' }, styles: { base: { textStyle: tok('text.h1') }, phone: { textStyle: tok('text.h2') } } })
        ]),
        b.el('guide-words', 'div', { name: 'What to read', styles: { base: { layout: 'stack', gap: tok('space.2xs'), minWidth: '0' } } }, [
          b.text('guide-title', 'h3', { $item: 'title' }, { name: 'Title', when: { $item: 'field.answer' }, styles: { textStyle: tok('text.h4'), customCss: 'text-decoration-line: underline; text-decoration-thickness: 1px; text-underline-offset: 0.25em' } }),
          b.text('guide-excerpt', 'p', { $item: 'excerpt' }, { name: 'Summary', when: { $item: 'excerpt' }, styles: { textStyle: tok('text.body'), color: tok('color.muted'), maxWidth: '26rem' } })
        ])
      ])
    ])
  ]);
  const nodes = b.nodes as Record<string, unknown>;
  nodes['guide-rows'] = { id: 'guide-rows', kind: 'repeat', name: 'Guides', list: { $query: query }, children: [row] };
  nodes['guide-none'] = { id: 'guide-none', kind: 'repeat', name: 'When there are none', list: { $query: { ...query, limit: 1 }, empty: 'The guides are still being written. The commands above are enough to start with.' }, children: [] };
  return b.el('guides', 'section', { name: 'Guides', styles: { base: { paddingBlock: tok('space.2xl') }, phone: { paddingBlock: tok('space.xl') } } }, [
    b.el('guides-top', 'div', { name: 'Title row', styles: { base: { paddingInline: tok('container.gutter') } } }, [
      b.el('guides-top-column', 'div', { name: 'Column', styles: { base: { layout: 'stack', gap: tok('space.md'), maxWidth: tok('container.content'), marginInline: 'auto' } } }, [
        b.text('guides-title', 'h2', 'Guides', { name: 'Heading', styles: { textStyle: tok('text.h3') } }),
        b.el('guides-none', 'div', { name: 'When there are none', collapseEmpty: true, styles: { textStyle: tok('text.lead') } }, ['guide-none'])
      ])
    ]),
    b.el('guides-list', 'ol', { name: 'Guides', collapseEmpty: true, styles: { base: { layout: 'stack', customCss: 'list-style: none; margin: 0; padding: 0' } } }, ['guide-rows'])
  ]);
}

/**
 * The Changelog: the versions, large, down one unbroken strip of the stage, and what each brought beside them. The rows
 * are the Releases collection, newest first, each one link to its notes, so a release appears here by itself.
 */
function versionColumn(b: ContentBuilder): string {
  const query = { collectionId: 'releases', sort: [{ field: 'publishedAt', direction: 'desc' }] };
  const row = { base: { layout: 'grid', gridTemplate: `${VERSIONS.base} minmax(0, 1fr)` }, phone: { gridTemplate: `${VERSIONS.phone} minmax(0, 1fr)` } };
  const start = (block: string, extra: Record<string, unknown> = {}) => ({
    base: { paddingInlineStart: FROM_EDGE, paddingInlineEnd: tok('space.lg'), paddingBlock: tok(block), background: tok('color.stage'), color: tok('color.on-stage'), ...extra },
    phone: { paddingInlineStart: tok('container.gutter'), paddingInlineEnd: tok('space.xs'), paddingBlock: tok('space.md') }
  });
  const end = (block: string) => ({
    base: { layout: 'stack', gap: tok('space.sm'), paddingInlineStart: tok('space.2xl'), paddingInlineEnd: FROM_EDGE, paddingBlock: tok(block) },
    phone: { gap: tok('space.xs'), paddingInlineStart: tok('space.md'), paddingInlineEnd: tok('container.gutter'), paddingBlock: tok('space.md') }
  });
  const large = { base: { textStyle: tok('text.h1'), maxWidth: '16em', customCss: 'overflow-wrap: break-word; text-wrap: balance' }, phone: { textStyle: tok('text.h4') } };
  const small = { base: { textStyle: tok('text.lead'), maxWidth: '32rem', customCss: 'overflow-wrap: break-word; text-wrap: pretty' }, phone: { textStyle: tok('text.small') } };
  const named = (id: string, styles: Record<string, unknown>) => [
    b.text(`${id}-subject`, 'h2', { $item: 'field.subject' }, { name: 'Subject', when: { $item: 'field.subject' }, styles }),
    b.text(`${id}-title`, 'h2', { $item: 'title' }, { name: 'Title, with no subject', unless: { $item: 'field.subject' }, styles })
  ];
  const release = b.el('release-row', 'li', { name: 'Release' }, [
    b.el('release-link', 'div', { name: 'Link', link: { $item: 'entryLink' } as never, styles: { ...row, 'base:hover': { background: tok('color.surface-alt') } } as never }, [
      b.el('release-version-cell', 'div', { name: 'Version column', styles: start('space.lg') }, [
        b.el('release-version-box', 'div', { name: 'Version', styles: { base: { containerType: 'inline-size' } } }, [
          b.text('release-version', 'p', { $item: 'field.version' }, { name: 'Version', when: { $item: 'field.version' }, styles: { textStyle: tok('text.display'), fontFamily: tok('font.mono'), customCss: 'font-size: calc(100cqi / 4.9); line-height: 1; white-space: nowrap' } })
        ])
      ]),
      b.el('release-words', 'div', { name: 'What it brought', styles: end('space.lg') }, [
        // What you can type since this version, as you type it. A release that added no command leads with its subject.
        b.el('release-new', 'div', { name: 'With commands', when: { $item: 'field.commands' }, styles: { base: { layout: 'stack', gap: tok('space.md'), containerType: 'inline-size' }, phone: { gap: tok('space.sm') } } }, [
          b.text('release-commands', 'p', { $item: 'field.commands' }, { name: 'Commands it added', styles: typed('min(100cqi / 8.6, 3.75rem)') }),
          ...named('release-new', small)
        ]),
        b.el('release-plain', 'div', { name: 'With no commands', unless: { $item: 'field.commands' }, styles: { base: { layout: 'stack', gap: tok('space.sm') } } }, [
          ...named('release-plain', large),
          b.text('release-excerpt', 'p', { $item: 'excerpt' }, { name: 'Summary', when: { $item: 'excerpt' }, styles: { base: { textStyle: tok('text.lead'), color: tok('color.muted'), maxWidth: '32rem' }, phone: { textStyle: tok('text.small') } } })
        ]),
        b.text('release-date', 'p', { $item: 'publishedAt' }, { name: 'Date', datetime: { $item: 'publishedAt' }, when: { $item: 'publishedAt' }, styles: { textStyle: tok('text.small'), fontFamily: tok('font.mono'), color: tok('color.muted') } })
      ])
    ])
  ]);
  const nodes = b.nodes as Record<string, unknown>;
  nodes['release-rows'] = { id: 'release-rows', kind: 'repeat', name: 'Releases', list: { $query: query }, children: [release] };
  nodes['release-none'] = { id: 'release-none', kind: 'repeat', name: 'When there are none', list: { $query: { ...query, limit: 1 }, empty: 'Nothing is released yet. The notes for each version will appear here, newest first.' }, children: [] };
  return b.el('changelog', 'section', { name: 'Changelog' }, [
    b.el('changelog-top', 'div', { name: 'Title row', styles: row }, [
      b.el('changelog-title-cell', 'div', { name: 'Version column', styles: start('space.lg', { paddingBlockStart: tok('space.2xl') }) }, [
        b.text('changelog-title', 'h1', 'Changelog', { name: 'Title', styles: { base: { textStyle: tok('text.h2') }, phone: { textStyle: tok('text.body'), fontFamily: tok('font.mono'), customCss: 'font-weight: 700' } } })
      ]),
      b.el('changelog-none', 'div', { name: 'When there are none', collapseEmpty: true, styles: { base: { ...end('space.2xl').base, textStyle: tok('text.lead') }, phone: end('space.md').phone } }, ['release-none'])
    ]),
    b.el('changelog-list', 'ol', { name: 'Releases', collapseEmpty: true, styles: { base: { layout: 'stack', customCss: 'list-style: none; margin: 0; padding: 0' } } }, ['release-rows'])
  ]);
}

const COMMUNITY_URL = (path: string) => ({ type: 'url' as const, target: `https://example.com/branchkit/${path}` });

/** What people come to the project with, and the maintainers' answer to each: the answer is the link. */
const ANSWERS = [
  ['A question?', 'Ask in public', COMMUNITY_URL('discussions')],
  ['A bug?', 'Show the output', COMMUNITY_URL('issues')],
  ['A fix?', 'Just send it', COMMUNITY_URL('contributing')],
  ['A new command?', 'Ask first', COMMUNITY_URL('discussions')]
] as const;

/** Community: four questions and four short answers across the page, each answer marked as the tool marks a branch. */
function fourAnswers(b: ContentBuilder): string {
  return b.el('answers', 'section', { name: 'Where to go', styles: { base: { paddingInline: tok('container.gutter'), paddingBlockStart: tok('space.2xl'), paddingBlockEnd: tok('space.section') }, phone: { paddingBlockStart: tok('space.lg') } } }, [
    b.el('answers-column', 'div', { name: 'Column', styles: { base: { layout: 'stack', gap: tok('space.xl'), width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto', containerType: 'inline-size' } } }, [
      b.text('answers-title', 'h1', 'Community', { name: 'Title', styles: { textStyle: tok('text.h2') } }),
      b.el('answers-list', 'dl', { name: 'Answers', styles: { base: { layout: 'stack', gap: tok('space.sm') }, phone: { gap: tok('space.lg') } } }, ANSWERS.map(([question, answer, link], i) =>
        b.el(`answer-${i + 1}`, 'div', { name: question, styles: { base: { layout: 'grid', gridTemplate: '48% minmax(0, 1fr)', align: 'baseline' }, phone: { layout: 'stack', gap: tok('space.2xs') } } }, [
          b.text(`answer-${i + 1}-question`, 'dt', question, { name: 'Question', styles: { base: { textStyle: tok('text.display'), fontFamily: tok('font.mono'), customCss: 'font-size: 5.4cqi; line-height: 1.3' }, phone: { customCss: 'font-size: 9.6cqi; line-height: 1.25' } } }),
          b.el(`answer-${i + 1}-cell`, 'dd', { name: 'Answer', styles: { base: { customCss: 'margin: 0' } } }, [
            b.link(`answer-${i + 1}-link`, link, answer, 'plain', { name: 'Answer link', styles: {
              base: { display: 'inline-block', textStyle: tok('text.display'), fontFamily: tok('font.mono'), background: tok('color.stage'), color: tok('color.on-stage'), paddingInline: '0.2em', customCss: 'font-size: 5.4cqi; line-height: 1.3; margin-inline-start: -0.2em' },
              phone: { customCss: 'font-size: 9.6cqi; line-height: 1.3; margin-inline-start: 0' },
              'base:hover': { background: tok('color.text'), color: tok('color.background') }
            } as never })
          ])
        ])
      ))
    ])
  ]);
}

/** What a useful report holds, with the two commands it starts from, and how people are treated here. */
function beforeYouPost(b: ContentBuilder): string {
  const half = { base: { layout: 'stack', gap: tok('space.md'), minWidth: '0' } };
  const prose = { textStyle: tok('text.lead'), maxWidth: '30rem' };
  return b.el('before', 'section', { name: 'Before you post', styles: { base: { paddingInline: tok('container.gutter'), paddingBlockEnd: tok('space.section') } } }, [
    b.el('before-row', 'div', { name: 'Columns', styles: { base: { layout: 'grid', gridTemplate: '48% minmax(0, 1fr)', width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto' }, phone: { layout: 'stack', gap: tok('space.2xl') } } }, [
      b.el('before-kind', 'div', { name: 'How we talk', styles: { base: { ...half.base, paddingInlineEnd: tok('space.2xl') }, phone: { paddingInlineEnd: '0' } } }, [
        b.text('before-kind-heading', 'h2', 'Be kind', { name: 'Heading', styles: { textStyle: tok('text.h3') } }),
        b.text('before-kind-text', 'p', 'Assume good intent, stay on the subject and be patient with people who are new to git.', { name: 'Text', styles: prose }),
        b.link('before-kind-link', COMMUNITY_URL('code-of-conduct'), 'Read the code of conduct', 'text', { name: 'Code of conduct', styles: { customCss: 'align-self: start; padding-block: 0.6em' } })
      ]),
      b.el('before-bug', 'div', { name: 'What to send with a bug', styles: half }, [
        b.text('before-bug-heading', 'h2', 'With a bug, send', { name: 'Heading', styles: { textStyle: tok('text.h3') } }),
        b.text('before-bug-text', 'p', 'What you ran, what you expected, what happened, and what these two print.', { name: 'Text', styles: prose }),
        b.place('code.block', { title: 'Versions', language: 'bash', code: ['branchkit --version', 'git --version'].join('\n'), output: '', showCopy: true, copyLabel: 'Copy', copiedLabel: 'Copied', wrap: false, caption: '' })
      ])
    ])
  ]);
}

/** Each prompt owns just one command. The transcript keeps its columns even where the command wraps. */
function prompt(b: ContentBuilder, code: string, lines: string[] = [], copyLabel = 'Copy'): string {
  return b.place('code.block', { title: '', language: '', code, output: lines.join('\n'), copyLabel }, { name: code, variant: { layout: 'prompt' } });
}

/** The hairline passes behind the $ signs, half a gutter from the edge. Comments share the command inset. */
function comment(b: ContentBuilder, id: string, text: string): string {
  return b.text(id, 'p', `# ${text}`, {
    name: 'Comment',
    styles: {
      base: { textStyle: tok('text.body'), fontFamily: tok('font.mono'), color: tok('color.muted'), paddingInlineStart: tok('space.3xl'), customCss: 'text-wrap: balance' },
      phone: { paddingInlineStart: tok('space.xl'), textStyle: tok('text.small'), fontFamily: tok('font.mono') }
    }
  });
}

export const DEVELOPER_TOOL_KIT: SiteKit = siteKit(
  {
    id: 'developer-tool',
    name: 'Developer tool',
    description: 'For a command line tool, library or open-source project: a near-black and mint site in a monospaced face that opens on a copyable install command and the tool’s output set large, then features with selectable output, a getting started guide, documentation, a changelog, a community page and contact.',
    siteTypes: ['product', 'community', 'other'],
    tags: ['developer tool', 'cli', 'open source', 'library', 'documentation', 'changelog', 'terminal', 'npm', 'git'],
    sampleSiteName: 'Branchkit',
    siteDescription: DESCRIPTION,
    variation: 'console',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/', description: DESCRIPTION }, (b) => [
        b.place('hero.install', {
          eyebrow: 'A command line tool for git',
          heading: 'Know which branches are safe to delete',
          lead: 'See each branch’s distance from main and its state, then delete the merged ones safely.',
          commands: COMMANDS,
          copyLabel: 'Copy',
          copiedLabel: 'Copied',
          note: `Sample commands. Needs git ${REQUIRES.git} on ${REQUIRES.systems}.`,
          primaryLabel: 'Get started',
          primaryLink: pageLink('getting-started'),
          secondaryLabel: 'Read the docs', secondaryPlace: 'output',
          secondaryLink: pageLink('docs'),
          output: statusText().join('\n'),
          image: { assetId: null, alt: '' },
          frameTitle: 'Sample output · ~/my-app',
          caption: ''
        }, { variant: { layout: 'stage' } }),
        b.place('demo.example', {
          eyebrow: 'How a tidy goes',
          heading: 'Preview what goes before anything does',
          lead: 'Status marks two branches safe to tidy: merged, and not protected. A dry run names them, and the protected branch it keeps, and changes nothing.',
          exampleLabel: 'Static example',
          provenance: 'Written by hand to show the format of the output. Not a live run.',
          inputLabel: 'Command',
          input: DRY_RUN.command,
          outputLabel: 'Output',
          output: paragraphs(...keepColumns(dryRunText())),
          moreLabel: '',
          moreLink: NO_LINK,
          note: `Then run ${TIDY.command} to delete them.`
        }, { variant: { format: 'code' } }),
        b.place('features.grid', {
          eyebrow: 'What it does',
          heading: 'Four commands, one settings file',
          lead: 'Read the output, pipe it or check it in a script.',
          items: [
            { icon: 'list', image: { assetId: null, alt: '' }, title: 'status', description: 'Each branch other than main, with its distance from it and whether it is open, merged or protected.', linkLabel: '', link: NO_LINK },
            { icon: 'route', image: { assetId: null, alt: '' }, title: 'graph', description: 'Commits and where branches meet, drawn in characters.', linkLabel: '', link: NO_LINK },
            { icon: 'check', image: { assetId: null, alt: '' }, title: 'tidy', description: 'Deletes merged branches you have not protected. A dry run shows what it would remove first.', linkLabel: '', link: NO_LINK },
            { icon: 'settings', image: { assetId: null, alt: '' }, title: 'config', description: 'Shows the settings in .branchkit.toml: the main branch and the branches never to delete.', linkLabel: '', link: NO_LINK }
          ]
        }, { variant: { tone: 'muted', layout: 'four-columns' } }),
        inSection(b, [b.place('block.facts', { heading: 'What it runs on', items: [
          { label: 'git', value: REQUIRES.git, link: NO_LINK },
          { label: 'Systems', value: REQUIRES.systems, link: NO_LINK },
          { label: 'Installs with', value: 'npm, pnpm or Homebrew', link: NO_LINK },
          { label: 'Latest release', value: `${LATEST.version}, ${LATEST.date}`, link: pageLink('changelog') }
        ] }, { variant: { layout: 'grid' } })], 'default', 'default', { join: true }),
        b.place('content.pages', {
          eyebrow: '',
          heading: 'Read on',
          lead: '',
          items: [
            { pageLink: pageLink('getting-started'), title: 'Getting started', description: 'Install it, run status, then preview a tidy before you run one.', image: { assetId: null, alt: '' }, group: '' },
            { pageLink: pageLink('docs'), title: 'Documentation', description: 'Short guides: protect branches, read the status table, run it in CI.', image: { assetId: null, alt: '' }, group: '' },
            { pageLink: pageLink('changelog'), title: 'Changelog', description: 'Every release, newest first, with what was added and fixed.', image: { assetId: null, alt: '' }, group: '' },
            { pageLink: pageLink('community'), title: 'Community', description: 'Ask a question, report a bug or send a change.', image: { assetId: null, alt: '' }, group: '' }
          ]
        }, { variant: { layout: 'rows', tone: 'muted' } })
      ]),
      kitPage({ key: 'features', title: 'Features', route: '/features/', description: 'What {siteName} does: status, graph, tidy and config.' }, (b) => [
        b.place('features.alternating', {
          eyebrow: 'Features',
          heading: 'Four commands',
          headingLevel: 'h1',
          lead: 'Read the output, pipe it or check it in a script. The output here is a sample.',
          items: [
            { eyebrow: STATUS.command, title: 'Each branch at a glance', text: 'A verdict, then one row for each branch other than main: commits main lacks (ahead), commits it lacks (behind) and its state. 0 ahead means merged.', code: session(STATUS.command, statusText(false)), image: { assetId: null, alt: '' }, side: 'end', linkLabel: 'Read the guides', link: pageLink('docs') },
            { eyebrow: GRAPH.command, title: 'See how branches meet', text: 'Commits and branch names, readable in a terminal or a log file. A long run of commits folds into one line.', code: session(GRAPH.command, graphText()), image: { assetId: null, alt: '' }, side: 'start', linkLabel: '', link: NO_LINK },
            { eyebrow: TIDY.command, title: 'Delete what is merged, nothing else', text: 'A dry run names each branch tidy would delete, and each protected branch it keeps. Run it again without the flag to delete them. A branch with commits main lacks is never touched.', code: [session(DRY_RUN.command, dryRunText()), session(TIDY.command, tidyText())].join('\n\n'), image: { assetId: null, alt: '' }, side: 'end', linkLabel: '', link: NO_LINK },
            { eyebrow: 'branchkit config', title: 'One settings file', text: 'Name your main branch and the branches tidy must never delete in .branchkit.toml. Config prints the settings in effect and where they came from.', code: [`# .branchkit.toml\n${CONFIG}`, session('branchkit config', configText())].join('\n\n'), image: { assetId: null, alt: '' }, side: 'start', linkLabel: 'Read the guides', link: pageLink('docs') }
          ]
        }),
        b.place('cta.banner', { eyebrow: '', heading: 'Try it on a repository', lead: 'Install it and run status. Nothing changes until you tidy.', primaryLabel: 'Get started', primaryLink: pageLink('getting-started'), secondaryLabel: '' }, { ...stage, overrides: { root: { base: { paddingBlockStart: tok('space.2xs') } } } })
      ]),
      kitPage({ key: 'getting-started', title: 'Getting started', route: '/getting-started/', description: 'Install {siteName} and run your first command.' }, (b) => [
        b.place('hero.install', {
          eyebrow: '',
          heading: 'Your first tidy',
          lead: `Requires git ${REQUIRES.git} on ${REQUIRES.systems}. One file, no dependencies.`,
          note: 'Commands and output are examples.',
          commands: COMMANDS
        }, { variant: { layout: 'prompt' }, overrides: { root: { base: { paddingBlockEnd: 0 } } } }),
        b.el('session', 'section', { name: 'Terminal session', ariaLabel: 'Branchkit terminal session', styles: { paddingInline: tok('container.gutter'), paddingBlockEnd: tok('space.section') } }, [
          b.el('history', 'div', {
            name: 'Command history',
            styles: {
              base: {
                layout: 'stack', maxWidth: tok('container.content'), marginInline: 'auto', gap: tok('space.sm'), paddingBlockStart: tok('space.xl'),
                customCss: '--codeblock-prompt-ground: var(--so-color-background); background-image: linear-gradient(var(--so-color-border), var(--so-color-border)); background-size: 1px 100%; background-position: var(--so-space-lg) 0; background-repeat: no-repeat'
              },
              phone: { customCss: 'background-position: var(--so-space-sm) 0' }
            }
          }, [
            comment(b, 'open', 'Open your repository.'),
            prompt(b, `cd ${REPOSITORY}`),
            prompt(b, STATUS.command, statusText(false)),
            b.el('preview', 'div', { name: 'Preview', styles: { layout: 'stack', gap: tok('space.sm'), marginBlockStart: tok('space.xl') } }, [
              comment(b, 'check', 'Zero ahead means merged. Preview only. Nothing gets deleted.'),
              prompt(b, DRY_RUN.command, dryRunText(), 'Copy preview')
            ]),
            b.el('delete', 'div', { name: 'Delete merged branches', styles: { layout: 'stack', gap: tok('space.sm'), marginBlockStart: tok('space.2xl') } }, [
              comment(b, 'confirm', 'Check the preview first. This deletes merged branches unless they’re protected.'),
              prompt(b, TIDY.command, tidyText(), 'Copy tidy')
            ])
          ]),
          b.el('return', 'div', {
            name: 'Next prompt',
            styles: {
              base: { layout: 'row', columnGap: tok('space.lg'), align: 'center', maxWidth: tok('container.content'), marginInline: 'auto', paddingBlockStart: tok('space.lg') },
              phone: { columnGap: tok('space.xs') }
            }
          }, [
            b.text('prompt', 'p', '$', { name: 'Prompt', styles: { base: { textStyle: tok('text.h2'), fontFamily: tok('font.mono'), color: tok('color.brand'), textAlign: 'center', minWidth: tok('space.2xl') }, phone: { minWidth: tok('space.lg') } } }),
            b.el('cursor', 'div', { name: 'Cursor', styles: {
              base: { minWidth: tok('space.md'), minHeight: tok('space.xl'), background: tok('color.brand') },
              phone: { minWidth: tok('space.sm'), minHeight: tok('space.lg') }
            } }, []),
            b.link('guides', pageLink('docs'), 'Read the guides', 'text', { name: 'Guides', styles: { textStyle: tok('text.lead'), fontFamily: tok('font.mono') } })
          ])
        ])
      ]),
      kitPage({ key: 'docs', title: 'Documentation', route: '/docs/', description: 'Guides for {siteName}.' }, (b) => [
        // The tool's own help, large on the stage: what a developer types first is the page's title and its index.
        b.el('help', 'section', { name: 'Help', styles: { base: { paddingInline: tok('container.gutter'), paddingBlockStart: tok('space.xl'), paddingBlockEnd: tok('space.2xl'), background: tok('color.stage'), color: tok('color.on-stage') } } }, [
          b.el('help-column', 'div', { name: 'Column', styles: { base: { layout: 'stack', gap: tok('space.lg'), maxWidth: tok('container.content'), marginInline: 'auto', containerType: 'inline-size' } } }, [
            b.text('help-prompt', 'p', '$ branchkit', { name: 'Prompt', styles: { textStyle: tok('text.h2'), fontFamily: tok('font.mono') } }),
            b.text('help-title', 'h1', '\u2060-\u2060-\u2060help', { name: 'Title', styles: { textStyle: tok('text.display'), fontFamily: tok('font.mono'), customCss: 'font-size: 29cqi; line-height: 0.86; margin-inline-start: -0.07em; white-space: nowrap' } }),
            b.el('help-commands', 'dl', { name: 'Commands', styles: { base: { layout: 'stack', gap: tok('space.sm'), marginBlockStart: tok('space.md') } } }, HELP.map(([name, text]) =>
              b.el(`help-${name}`, 'div', { name, styles: { base: { layout: 'grid', gridTemplate: '10rem minmax(0, 1fr)', columnGap: tok('space.lg'), align: 'baseline' }, phone: { gridTemplate: '6.5rem minmax(0, 1fr)', columnGap: tok('space.sm') } } }, [
                b.text(`help-${name}-name`, 'dt', name, { name: 'Command', styles: { base: { textStyle: tok('text.h2'), fontFamily: tok('font.mono') }, phone: { textStyle: tok('text.lead'), fontFamily: tok('font.mono'), customCss: 'font-weight: 700' } } }),
                b.text(`help-${name}-text`, 'dd', text, { name: 'What it does', styles: { base: { textStyle: tok('text.lead') }, phone: { textStyle: tok('text.body') } } })
              ])
            ))
          ])
        ]),
        guideAnswers(b)
      ]),
      kitPage({ key: 'changelog', title: 'Changelog', route: '/changelog/', description: 'Release notes for {siteName}.' }, (b) => [
        versionColumn(b)
      ]),
      kitPage({ key: 'community', title: 'Community', route: '/community/', description: 'Where to ask questions and contribute to {siteName}.' }, (b) => [
        fourAnswers(b),
        beforeYouPost(b)
      ]),
      kitPage({ key: 'contact', title: 'Contact', route: '/contact/', description: 'Contact the makers of {siteName}.' }, (b) => [
        // Where a security report goes comes first, on its own ground, before any form it could be typed into.
        b.place('contact.details', { eyebrow: '', heading: 'Found a security problem?', headingLevel: 'h1', showCopy: true, items: [
          { icon: 'shield-check', label: 'Security reports', value: 'security@branchkit.example', link: { type: 'email', target: 'security@branchkit.example' } }
        ], lead: 'Report it here, never in a public issue.', actionLabel: '', actionLink: NO_LINK }, { variant: { tone: 'stage', layout: 'directory' } }),
        contactForm(b, {
          heading: 'Write to the maintainers',
          lead: 'Questions and bugs belong in Discussions and the issue tracker, where others can find the answer. Use this for anything else that should stay private.',
          contacts: [['Maintainers', 'maintainers@branchkit.example']],
          topics: [['Using it at work', 'work'], ['Talks, articles or interviews', 'press']],
          privacy: 'The maintainers use your email to reply. Remove access tokens and private repository names from any examples.',
          message: 'What would you like to ask?'
        }, { tone: 'default', layout: 'prompt' })
      ])
    ],
    collections: [
      {
        key: 'guides',
        settings: { name: 'Guides', singularName: 'Guide', route: '/guide/', kind: 'editorial', pages: { detail: true, archive: false }, fields: { requires: { type: 'string', label: 'Needs', default: '' }, command: { type: 'string', label: 'Command', default: '' }, output: { type: 'string', label: 'Output', default: '', multiline: true }, marked: { type: 'string', label: 'Marked line (the line of output that matters, after those above)', default: '' }, rest: { type: 'string', label: 'Rest of the output', default: '', multiline: true }, answer: { type: 'string', label: 'Answer (the line of output the Docs page sets large)', default: '' } }, taxonomies: { categories: { label: 'Topics', terms: { basics: { label: 'Basics' }, automation: { label: 'Automation' } } } } },
        entryLayout: 'guide',
        // Lists show the newest first, so the dates set the reading order: the two basics, then automation.
        entries: [
          { title: 'Protect branches from tidy', terms: { categories: ['basics'] }, publishedAt: '2026-03-13', draft: false, excerpt: 'Name the branches that must never be deleted, with patterns.', values: { requires: 'Version 0.3.0 or newer', command: `$ ${DRY_RUN.command}`, ...printed(dryRunText(), PROTECTED[0].name), answer: `keep ${PROTECTED[0].name}` }, body: ['Some branches should outlive every tidy: main, release branches, long-running work.', '## Name them', 'List them under `protect` in `.branchkit.toml`. Patterns with `*` match any ending.', '```toml\nprotect = ["main", "release/*"]\n```', '## Check it', 'Run `branchkit tidy --dry-run`. Nothing is deleted, and a protected branch is listed as kept.', 'Here `release/2.4` is merged, so tidy would take it, but it matches `release/*` and stays.'].join('\n\n') },
          { title: 'Read the status table', terms: { categories: ['basics'] }, publishedAt: '2026-03-12', draft: false, excerpt: 'What ahead, behind and state mean, and what to do with each.', values: { requires: 'Version 0.3.0 or newer', command: `$ ${STATUS.command}`, ...printed(statusText(false), STATUS.summary), answer: STATUS.summary.split(' · ')[0] }, body: ['`branchkit status` prints a one-line verdict, then one row for each branch other than main: the ones safe to tidy first, then the rest, newest first.', '## Ahead and behind', 'Ahead is how many commits the branch has that the main branch does not. Behind is the reverse.', 'A branch that is 0 ahead has nothing the main branch lacks: `fix/login-typo` and `chore/bump-deps` are merged, and `tidy` will delete them. `release/2.4` is merged too, but `protect` names it, so `tidy` keeps it.', '## State', 'Merged, protected, or while a branch is open, its checks: passing, pending or failing, as reported for its latest commit.', 'A branch that is ahead with failing checks, like `feat/csv-export`, needs work before it is merged. Tidy leaves it alone.'].join('\n\n') },
          { title: 'Run it in continuous integration', terms: { categories: ['automation'] }, publishedAt: '2026-03-11', draft: false, excerpt: 'Fail a build when branches go stale, using the exit code.', values: { requires: 'Version 0.3.0 or newer', command: '$ branchkit status --stale 30 --exit-code', ...printed(staleText(), 'exit code'), answer: staleText().at(-1) }, body: ['In a pipeline, use the exit code rather than the table.', '## What it does', 'Exits with code 1 when a branch has had no commit for more than 30 days, so the build fails and names it. With none, it exits with 0 and the build goes on.', '## Choose the days', 'Change `30` to suit how long your branches live. These flags are examples: use the options your own tool has.'].join('\n\n') }
        ]
      },
      {
        key: 'releases',
        settings: {
          name: 'Releases',
          singularName: 'Release',
          route: '/release/',
          kind: 'editorial',
          pages: { detail: true, archive: false },
          fields: {
            version: { type: 'string', label: 'Version', default: '' },
            subject: { type: 'string', label: 'Subject (the title without the version)', default: '' },
            commands: { type: 'string', label: 'Commands it added (one to a line)', default: '', multiline: true },
            kind: { type: 'string', label: 'Kind of change', default: '' },
            added: { type: 'list', label: 'Added', itemLabel: 'Change', titleField: 'text', fields: { text: { type: 'string', label: 'Change', required: true } } },
            changed: { type: 'list', label: 'Changed', itemLabel: 'Change', titleField: 'text', fields: { text: { type: 'string', label: 'Change', required: true } } },
            fixed: { type: 'list', label: 'Fixed', itemLabel: 'Change', titleField: 'text', fields: { text: { type: 'string', label: 'Change', required: true } } }
          },
          taxonomies: {}
        },
        entryLayout: 'patch',
        entries: [
          { title: 'v0.3.0: A branch graph and a dry run for tidy', publishedAt: '2026-03-10', draft: false, excerpt: 'A new graph command, and tidy can now preview what it would delete.', values: { version: 'v0.3.0', subject: 'A branch graph and a dry run for tidy', commands: 'graph\ntidy --dry-run\nstatus --stale', kind: 'Features', added: changes('branchkit graph draws commits and branches in the terminal.', 'branchkit tidy --dry-run lists what would be deleted and changes nothing.', 'branchkit status --stale <days> marks branches with no recent commit, and --exit-code fails a pipeline when there are any.'), fixed: changes('Branch names with a slash are matched correctly by protect patterns.') }, body: UPDATE },
          { title: 'v0.2.0: Protected branches', publishedAt: '2026-02-17', draft: false, excerpt: 'Name branches that tidy must never delete.', values: { version: 'v0.2.0', subject: 'Protected branches', commands: 'config', kind: 'Features', added: changes('protect in .branchkit.toml names branches, with patterns, that are never deleted.', 'branchkit config prints the settings in effect and the file they came from.'), changed: changes('status lists the branches that are safe to tidy first, then the rest by last commit.') }, body: UPDATE },
          { title: 'v0.1.0: First release', publishedAt: '2026-02-01', draft: false, excerpt: 'The status and tidy commands.', values: { version: 'v0.1.0', subject: 'First release', commands: 'status\ntidy', kind: 'First release', added: changes('branchkit status lists branches with how far each is ahead and behind.', 'branchkit tidy deletes branches that are merged.') }, body: 'You need git ' + REQUIRES.git + ', on ' + REQUIRES.systems + '.' }
        ]
      }
    ]
  },
  {
    header: (b) => [
      b.place('shell.header', {
        siteName: '{siteName}', phoneMenu: 'picker',
        links: [
          { label: 'Features', link: pageLink('features'), sub: false },
          { label: 'Getting started', link: pageLink('getting-started'), sub: false },
          { label: 'Docs', link: pageLink('docs'), sub: false },
          { label: 'Changelog', link: pageLink('changelog'), sub: false },
          { label: 'Community', link: pageLink('community'), sub: false }
        ],
        ctaLabel: 'Get started',
        ctaLink: pageLink('getting-started'),
        ctaStyle: 'secondary'
      })
    ],
    footer: (b) => [
      b.place('shell.footer', {
        siteName: '{siteName}',
        tagline: 'Keep your git branches tidy.',
        linksHeading: 'Learn',
        links2Heading: 'Project',
        links: [
          { label: 'Getting started', link: pageLink('getting-started'), column: '1' },
          { label: 'Documentation', link: pageLink('docs'), column: '1' },
          { label: 'Features', link: pageLink('features'), column: '1' },
          { label: 'Changelog', link: pageLink('changelog'), column: '2' },
          { label: 'Community', link: pageLink('community'), column: '2' },
          { label: 'Contact', link: pageLink('contact'), column: '2' }
        ],
        contactHeading: 'Contact',
        contact: [{ label: 'maintainers@branchkit.example', link: { type: 'email', target: 'maintainers@branchkit.example' } }],
        copyright: '© {year} {siteName}.'
      })
    ]
  }
);
