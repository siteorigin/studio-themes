# SiteOrigin Studio themes

The themes for [SiteOrigin Studio](https://github.com/siteorigin/studio): their components, and the tooling for
making components and themes. Every theme is authored here and built into the release files the app loads.

## Theme work and design review

For any theme design work start with [theme-design](.agents/skills/theme-design/SKILL.md). Use the relevant
skill for the job. Edit skills in [`.agents/skills/`](.agents/skills/) only. `.claude/skills` is a relative
link to that directory. A client without slash commands can read the same files.

| Job | Skill |
| --- | --- |
| Build or refine a component, its contract, fixtures and editing | [theme-component](.agents/skills/theme-component/SKILL.md) |
| Compose a page, pattern, kit, collection, variation or its pictures | [theme-page](.agents/skills/theme-page/SKILL.md) |
| Start or resume a whole theme, including the author's decisions | [new-theme](.agents/skills/new-theme/SKILL.md) |
| Click through the built sites and inspect generated routes | [theme-audit](.agents/skills/theme-audit/SKILL.md) |
| Test real imports, editor changes and exports | [studio-test](.agents/skills/studio-test/SKILL.md) |
| Rate a theme or a single site kit against [the shared rubric](docs/RATING.md) | [theme-rating](.agents/skills/theme-rating/SKILL.md) |
| Run an authorised production release | [release](.agents/skills/release/SKILL.md) |

For a global `/design-review` of a theme, load the [specialist brief](.agents/skills/theme-design/references/review-brief.md)
at Step 0 and use the [capture recipes](.agents/skills/theme-design/references/captures.md). The installed
workflow owns the rounds, branch and PR. Use its diagnostic mode or an in-place critique for work inside
another task. Read the theme's `BRIEF.md` and `REVIEW.md` where present before proposing changes.

## Themes

SiteOrigin Studio offers themes. A theme is a big, coherent starting point: a set of components, page layouts,
patterns, complete demo websites (site kits), style variations, collection layouts and sample media, all in one design
language. It is not a cage: a site can place a component from **any installed theme**, so every theme's components
keep to the theme contract (below) and render on any other theme's site. Moving a site to an unrelated theme is a
Redesign (a new project from one of that theme's kits, carrying the content over), not a remapping of components.

Every theme reaches people as a signed release in Studio's theme catalogue, Foundation included: Studio's
installer carries no theme (siteorigin/studio#5017). Every theme but the development fixture is in one of two states:

- **Published**: a finished theme, Foundation among them, listed in `PUBLISHED_THEMES` (`themes/index.ts`). CI builds
  and checks it on every pull request, and a release run signs its `pack.json` with SiteOrigin's release key and packs
  it as a `.sopack`, which Studio installs from its theme catalogue ("Publishing a theme", below).
- **In progress**: a theme still being made, listed in `IN_PROGRESS_THEMES` (`themes/index.ts`). It is built and
  tested here like the others, and never published.

Apart from those states, two releases are committed to Studio's repository for its development and tests:
Foundation (MIT-0, published as well) and `foundation-alt`, the development fixture that keeps theme switching tested
and is never published. `themes/bundled.ts` lists them (`BUNDLED_THEMES`); Studio's `npm run build:packs` imports
that file, and only that file: it takes Foundation's signed release from a release run's output and builds the fixture
from a checkout of the same commit, and both are committed to Studio's repository ("Studio's test releases",
below). No other theme is listed there.

`themes/index.ts` exports `THEMES`: every theme once, Studio's test releases first, then the other published
themes, then those in progress. This repository's build, scripts and tests use it.

## How this repository relates to Studio

- `studio/` is a git submodule of `siteorigin/studio`, pinned to a commit. Everything that defines what a theme
  *is* lives there and is imported, never copied: the document types (`@shared/*`), `createPack`
  (`@catalogue/dsl`), the pack format (`@catalogue/pack`), the generator that places components in a generated site
  (`@generator/*`), and the pack build, preview and loader code
  (`@builder/main/packs/*`, `@builder-scripts/packs/previews`). A release built here is validated by the same
  `loadPackDir` the app runs, so if it builds here it loads there.
- Studio finds this checkout through `SITEORIGIN_BUILDER_THEMES`, or a `studio-themes` folder beside its own,
  and builds `BUNDLED_THEMES` with its own copy of the modules above. So Foundation's and its fixture's files import
  only relatively (`../../shared/…`) or through Studio's aliases (`@shared/*`, `@catalogue/*`), never
  `@themes/*`.
- When this repository needs something Studio can't do (an editing capability for Svelte components, a
  pack-format field), the change is made in Studio through an issue on `siteorigin/studio`, and the submodule is
  moved forward once it lands. Never patch `studio/` in place. [Studio gaps](docs/studio-gaps.md) records current and resolved limitations.
- `studio/` is the only submodule. The themes own their component sources, fixtures and previews.

## Where things live

```
themes/
  bundled.ts            BUNDLED_THEMES: Foundation and its fixture, the releases committed to Studio for its tests
  index.ts              PUBLISHED_THEMES (Foundation among them), IN_PROGRESS_THEMES, and THEMES: every theme once
  <theme>/
    index.ts            the theme's AuthoredPack (<THEME>_PACK)
    pack.ts             identity, licence, tokens, contrast pairs, base CSS, fonts, AI profile
    tokens.ts  base.css.ts  contrast.ts  fonts.ts
    components.ts       reads components/ (shared/components.ts)
    components/
      order.json        the order Insert offers them in; a component not listed fails the build
      <componentId>/    <Name>.svelte, component.json (its manifest), fixtures.json (its review cases)
    layouts/            page layouts
    patterns/           patterns: a section or a few, inserted into a page
    kits/               site kits: complete demo websites
    variations/         style variations: other token values for the whole theme
    collections/        collection entry and archive layouts
    media/              sample pictures (index.ts) and their licence (NOTICE.md)
    content.ts          the content above, spread into the pack with its defaults and switchFamily
    defaults.ts         a component's own list items, restated with other links for content
  foundation-alt/       the development fixture: Foundation's components with other tokens
shared/                 build-time helpers shared between themes (never Svelte components)
scaffold/components/    the plain templates a new theme starts from: Foundation's contracts, rendered plainly
catalogue/featured.json   the designs Studio leads with, in order (FEATURED.md: why)
catalogue/editorial.json  each published theme's rating (editorial priority) and launch date, for the signed index
catalogue/site/           the Cloudflare Worker that serves the gallery and the readable catalogue
catalogue/revoked.json    withdrawn releases
scripts/                build, capture, showcase, foundations, new-theme, new-component, studio (try and check in Studio)
tests/
docs/
```

- Each theme owns its components. Two themes never share a Svelte file: a theme that wants another's component copies
  it into its own folder and makes it its own. Runtime helpers (links, images, rich text, icons) come from
  Studio's generated `../runtime/*`, never from another theme.
- `shared/` holds what the themes' build and this repository's tooling share: the theme contract
  (`core-contract.ts`) and its checks (`portability.ts`), what Studio requires of a theme it offers
  (`builder-requirements.ts`), the design lint (`design-lint.ts`), the component folder loader (`components.ts`),
  fixture lookup (`fixtures.ts`), the release build (`release.ts`, `build.ts`), a published theme's signed `.sopack`
  (`sopack.ts`), the scaffolding (`scaffold.ts`) and the foundations sheet (`foundations-sheet.ts`). Nothing in it
  reaches a release except through a theme's own definitions.
- `scaffold/components/` holds one plain template for each of Foundation's component IDs (`scaffold/README.md`):
  Foundation's contract with neutral sample text and a rendering with no design, which `npm run new-theme` copies
  into a new theme to be redesigned. `tests/scaffold.test.ts` holds each to Foundation's contract, so a change to a
  Foundation contract (or a new Foundation component) changes its template in the same pull request.
- [CREATION](docs/CREATION.md) covers the whole process. Use [THEMES](docs/THEMES.md) for current designs and
  [the research](docs/research/README.md) for earlier decisions, source examples and changes worth avoiding.
- [DESIGN](docs/DESIGN.md) sets the design language and review rubric. [PLAYBOOK](docs/PLAYBOOK.md) and
  [SVELTE](docs/SVELTE.md) cover the component sequence and contract. [CONTENT](docs/CONTENT.md) and
  [IMAGES](docs/IMAGES.md) cover authoring sites and producing their sample media.
- [STUDIO](docs/STUDIO.md) covers trying and testing the theme. [Studio gaps](docs/studio-gaps.md)
  tracks missing capabilities.

## The theme contract

So that any theme's component renders on any theme's site, `shared/core-contract.ts` fixes what every theme provides
and what every component may rely on:

- **Core tokens** (`CORE_TOKEN_IDS`) include the pinned Studio's 51 tokens, among them `grid.columns` and
  `grid.gutter`. Every theme defines the full set and may define more.
- **Core classes** (`CORE_CLASSES`): the classes every theme's base stylesheet styles: buttons (`so-btn`,
  `so-btn--primary|secondary|light|text`), links (`so-link`, `so-plain-link`, `so-link__icon*`, `so-card-link`),
  section hooks (`so-section`, `so-surface`, `so-container`, `so-divider`), rich text (`so-rich*`), state and
  accessibility helpers (`so-state-off`, `so-visually-hidden`, `so-choice-*`, `so-tablist`, `so-filter*`), the form
  and header hooks (`so-form*`, `so-header*`), and what Studio's runtime draws (images, icons, dialogs, the image
  viewer, carousel controls, entry navigation).
- **A component relies on nothing else.** It reads core tokens freely; any other `--so-*` property it reads with a
  fallback (`var(--so-x, <fallback>)`) or sets itself. It uses no class from a theme's base stylesheet outside the
  core, and its manifest refers to no other token.

`tests/portability.test.ts` holds every theme and every component to this. Changing the contract is changing every
theme: do it in `shared/core-contract.ts` (the classes) or Studio's `CORE_TOKEN_IDS` (the tokens), and in every
theme, together.

## Commands

```sh
npm run setup                          # Studio submodule + dependencies (first time, and after a submodule move)
npx playwright install chromium        # once, for preview thumbnails
npm run build                          # every theme, with thumbnails drawn by Studio's real generator
npm run build -- --only foundation     # one theme
npm run build:fast                     # no thumbnails: format and validation only
npm run lint:design -- --component hero.split --theme foundation   # DESIGN.md's mechanical checks (one, a theme, or all)
npm run capture -- --component hero.split --theme foundation  # captures at 360/768/1280
npm run capture -- --component hero.split                     # same ID on all non-fixture themes
npm run capture -- --component hero.split --theme <theme> --site foundation   # on another theme's site
npm run capture -- --theme foundation --starter business --shell   # declared kit pages in their shell
npm run capture -- --theme foundation --starter studio --shell --variation night
npm run audit -- --theme <id>          # interact with sites, including generated routes, and the showcase
npm run studio                        # the themes in progress, built and opened in SiteOrigin Studio (docs/STUDIO.md)
npm run studio -- <id> --watch        # one theme, rebuilt on every change (then App settings → Themes → Reload development themes)
npm run studio:check -- <id>          # the theme made into sites by Studio, exported, its pages opened: .tmp/theme-check/<id>/
npm run showcase                       # a whole site from a theme (Foundation by default), served at http://localhost:4173
npm run showcase -- --mix foundation,<theme>   # plus a Mixed page: those themes' sections between the site theme's own
node scripts/shoot-showcase.mjs <dir>  # every page of the built showcase at 360 and 1280 px
npm run foundations -- --theme <id>    # a theme's foundations sheet: tokens, contrast, type, core actions on each ground
npm run outlines -- --theme <id> --component <componentId>   # each case read as its outline says (docs/SVELTE.md)
npm run copy-check -- --theme <id> [--component <componentId>]   # its declared copy read against its Svelte (docs/SVELTE.md)
npm run check:rebuild -- dist/packs/<id> [componentId …]   # what Make it my own can rebuild, and the review to declare (docs/CREATION.md)
npm run new-theme -- <id> "<Name>"     # a new theme, in progress, registered in themes/index.ts
npm run new-component -- <theme> <componentId>   # a component stub in a theme
npm run run-state -- show <id>         # a new-theme run's step and gate; also start, next, score, audit, packet (SKILL.md "Run state")
npm run kit-pictures -- --only <id>    # its kit covers and full-length captures drawn as a release draws them, nothing signed
npm run test:kit-websites              # proof that a kit which does not build as a website stops a release (real builds)
npm run sopack                         # every published theme's signed .sopack, covers and release record, in dist/sopack/
npm run sopack -- --only foundation --reproducible   # one of them, built twice and compared
npm run catalogue -- --releases <dir> --current <index.json>   # the next catalogue index from a release run's output, test-signed
npm run typecheck
npm test
```

`npm run build` writes `dist/packs/<id>/` (`dist/packs-dev/<id>/` for the fixture). Studio's
[test releases](#studios-test-releases) come from a release run and its source commit.

**Run tests, the type check and the fast build locally.** This project does not use spotexec: its checkout is too
large to sync to a remote runner. Select the tests a change reaches (`npx vitest list --filesOnly --changed <merge
base>`) and run those files (`npx vitest run <files>`), never the whole suite for a change, then `npm run typecheck`
and `npm run build:fast`. The whole suite (`npm test`) is for the stabilization pass after merging and a release.

[PR CI](.github/workflows/ci.yml) runs on Linux with Node 24 and the pinned Studio. `Check` runs
`npm run typecheck`, `npm test`, [owner edits to another theme's component](tests/owner-edits.test.ts) and
[Foundation's submenu on a plain HTML page](tests/foundation-plain-submenu.test.ts) in the Chromium it installs for
them (so they fail there rather than skip) and `npm run build:fast`. `Kit pictures` draws
unsigned covers and full-length captures for [affected published themes](shared/theme-reach.ts), split into
[whole kits](scripts/kit-picture-themes.ts), and builds each of those kits as a website. It draws nothing when none
are affected. Inspect the theme, kit, page, style and screen in a picture's failure, and the theme, kit, stage and
compiler error in a website's. [Reproduce a picture job](docs/IMAGES.md#check-the-catalogue-pictures)
before the release.

## Making a theme

`/new-theme <id> "<Name>"` runs the [creation guide](docs/CREATION.md) in stages. `--status` reads progress.
A page or component in an existing theme can start with its own skill above.

1. Write the [spec](.agents/skills/new-theme/references/brief.md). Agree the goal, vision, visitor journey,
   owner edits, differences from the existing themes and [shot list](docs/IMAGES.md) with the author.
2. `npm run new-theme -- <id> "<Name>"` keeps `BRIEF.md`, uses Foundation's foundations and plain contracts,
   wires up empty content and registers the theme in progress (MIT-0 unless `--license` says otherwise).
3. Set tokens, fonts, contrast, base CSS and motion. Show `npm run foundations -- --theme <id>` beside
   a page. Agree the usage decisions in `REVIEW.md`.
4. Build the shell and one real journey with pictures, replacements and none. Extend to every family,
   reusable layout and kit. Check insertion, edits, variations and portability on other sites.
5. Review the rendered journeys, audit built routes and run Studio checks. Show the author the sites,
   showcase and gaps. Rate the theme and each kit at [handover](docs/CREATION.md#hand-it-over).

## Trying a theme in SiteOrigin Studio

See [STUDIO](docs/STUDIO.md) for choosing the app, development themes, the editor driver and import
diagnostics. `npm run studio -- <id>` opens a local build without installing, signing or publishing it.
`npm run studio:check -- <id>` imports projects in a separate profile, exports and opens their pages
at 1280 and 390 px (default limit 40 pages per case). Read `.tmp/theme-check/<id>/report.json` and inspect
the screenshots. Use `--variations all` for every kit in every look and repeat with `--sample-images`.
Preserve the report between runs. Without IDs both commands take the themes in progress.

## What Studio requires

Studio requires more of a theme it offers than the theme contract, and `shared/builder-requirements.ts` checks it
here, where it is cheapest to find: the release checks its `npm run build:packs` runs on every release (code that
agrees with its manifest, a fallback on every `--so-*` read outside the core, even one the theme defines, unless the
component sets it or the runtime supplies it, and no near miss of a core token's name, even with a fallback), and the components
and page layouts it asks a site's theme for by name (`layout.section` with a `content` slot that takes anything,
`shell.header`, `shell.footer`, `content.text`, `intro.page`, `media.gallery`, and the `intro`, `services`, `about`,
`contact`, `pricing` and `faq` layouts), each in the shape Studio writes into it. `tests/ship-readiness.test.ts`
holds every published theme, and both releases committed to Studio, to them and names what a theme lacks.

Studio lets a live session's Copy Editor change what a signed release's `copyFields` declare, so each published
theme's declared copy is read against its components' Svelte by the pinned Studio's own analysis
(`shared/copy-check.ts`, `npm run copy-check`). A field that names an element or a destination is never copy. Any
other use the analysis cannot show to be copy is recorded as read in `themes/<id>/copy-review.json`, bound to the
component's source, or the markup or declaration changes ([SVELTE](docs/SVELTE.md)). The first report's unread
fields still qualify, frozen in `shared/copy-first-report.json` and pinned by its digest, each only in the source it
was found in; nothing joins them. `tests/copy-fields.test.ts` and `npm run sopack` refuse what is left over.

## Publishing a theme

Move the theme's line from `IN_PROGRESS_THEMES` to `PUBLISHED_THEMES` (`themes/index.ts`). `npm test` then holds it
to everything above, and `npm run sopack` (scripts/sopack.ts) builds what the catalogue offers, into
`dist/sopack/<id>/`:

- `<id>-<version>.sopack`: its release, built through the pinned Studio with thumbnails, its `pack.json` signed
  (`pack.sig`, Studio's `npm run pack:sopack` format) and packed, then installed back through Studio's
  installed-theme path, which takes a release with Svelte code of its own only when a key it trusts signed it; and
  `<id>-<version>.sopack.sha256`;
- `covers/` and `covers.json`: the covers of its site kits' pages (the first screen, drawn at 2×: 2560×1600 and
  780×1688, and each again at the smaller widths Studio makes from the same drawing, 640 and 1280 for a desktop
  and 390 for a phone, `PICTURE_WIDTHS`), in each kit's own style and again in each of the theme's other style
  variations, drawn by Studio beside the release and never in it, and Studio's list of them, naming the
  release's manifest digest (`writeCovers`). The catalogue publishes them, and Studio shows every kit picture from there, whether the theme
  is installed or not;
- `captures/` and `captures.json`: the full-length capture of every kit page on both screens (the whole page at 2×,
  2560 or 780 pixels wide, and at the same smaller widths as the covers), in each kit's own style and again in each other style variation, as the covers are, drawn
  by Studio beside the release and never in it, and Studio's list of them, naming the release's manifest
  digest (`writeCaptures`);
- `release.json`: the archive's size and SHA-256, the manifest digest a project pins, the key it was signed with,
  `publishable`, the commits it was built from, and `offers`, what the release offers as Studio's catalogue index
  lists it (`CatalogueOffers`, with each cover's `file` where the index has its URL): each site kit (ID, name,
  description, site types, tags, pages, Home, style variation, whether it has sample pictures), the default kit, each
  style variation with its swatches, the fonts, and each cover (kit, page, viewport, the style variation it is drawn in
  when not the kit's own, file, size, SHA-256, width, height, alt text, and `sizes`: each smaller width's file, size,
  SHA-256, width and height, narrowest first), its content `counts` (components, shell parts
  aside, page layouts and patterns, as Settings → Themes counts them) and each full-length capture as a `render`
  (the same fields as a cover). It is read from the signed `pack.json` and the covers and captures beside it, each
  checked against `covers.json` or `captures.json` (`shared/release-offers.ts`) at every width Studio makes it
  in, and put through Studio's index parser before it is written. A published theme needs a site kit, every kit a site type and a Home page, and every kit
  page both covers in the kit's own style and in each of the theme's other style variations, and both full-length
  captures in the kit's own style.

Before a release is signed, a new site from each of its site kits, with sample pictures and without, is held to
Studio's Project health (`shared/kit-health.ts`, the check `npm test` runs on every theme): an error fails it, and so
does a warning about the theme's own headings or layout (`THEME_WARNINGS`, the one list of those codes), named by
theme, kit, place and Studio's message. The owner's own setup (a form with no destination, sample content, missing
contact details) passes.

Before a release is recorded as built, each of its site kits is built as the production website Studio's Export files
builds (`shared/kit-websites.ts`): made as New project makes it, with its own style, examples, fonts and sample pictures
(a shop from its sample products, offline, the template's store rule allowing only their addresses as pages it does
not make), its generated files built by the pinned Studio's SvelteKit template with that template's locked packages
(installed once from its lockfile, with network) and stock production settings, and every public page found in the
result, with none of the editor's markup. A kit that
does not build stops the release, named by theme, kit, stage and the compiler's error; pull request CI builds the kits
of each shard it draws the same way.

A published theme's release can attest components as rendering the same without JavaScript, which a Studio honours
from a SiteOrigin-signed release by serving a page built only from them as plain HTML (`shared/static-html.ts`).
`themes/<id>/static-html-checks.json` declares them (component ID to check: `static`, `header` or `ticker`), and the
build records each one's code in `pack.json`. `themes/<id>/static-html.json` is the reviewed baseline: each one's check
and the SHA-256 of its code as shipped and without the editor's markers. `npm run sopack` signs nothing whose
attestations are not exactly the baseline: a new one, a changed check or hash, or a dropped one stops it, and prints the
rows to commit once the component's code has been read again. Accepting a change is that commit, reviewed in its pull
request. After signing, each attested component of the installed release goes through Studio's own plain-HTML
check, as shipped and as the exports ship it. A theme with neither file attests nothing. Foundation's are committed like any other
theme's: its declaration is the checks Studio declares for it (`STATIC_HTML_CHECKS`), and `tests/static-html.test.ts`
holds both files to the code it ships now.

`--reproducible` builds each release twice from empty caches and fails unless the archives are the same bytes. The
covers and captures, which no archive holds, are drawn by the first build alone.
[Sopack](.github/workflows/sopack.yml) runs on manual dispatch. Each published theme whose version
is new to the live catalogue gets its own build job (`scripts/published-themes.ts --unreleased`).
A changed theme needs a new version. Foundation installs back under its own ID when built.
The signing job gathers the builds. The default test key yields `"publishable": false`. Only a
production dispatch from `develop` can use the `theme-release` environment's release key. The pinned
Studio must trust it (siteorigin/studio#4978).

GitHub's `verify` job checks the uploaded artifact by ID and digest against the planned catalogue,
commit, Studio pin and key ID. It verifies reproducibility and each archive, cover and long capture's
size and SHA-256. Only success produces `sopack-verification`. The
[release skill](.agents/skills/release/SKILL.md) reads that result and the Catalogue workflow accepts
only the verified artifact.

The catalogue (`https://themes.siteorigin.com/`, an R2 bucket) is where every published theme reaches people.
Studio reads one address, `index.json`, which is always the latest and is cached for a minute; every archive and cover
it names is at a content-addressed path that never changes, so a cached file is always the bytes the index's SHA-256
expects. Its one
signed index lists each theme's current release, and `.github/workflows/catalogue.yml` publishes to it: dispatched on `develop` with a
Sopack release run's ID, it publishes that run's releases exactly as they were signed and verified, never rebuilt, and
refuses a run whose `verify` job did not pass. `npm run
catalogue` (scripts/catalogue.ts, shared/catalogue.ts) builds the next index from the one published now and those
releases, each checked from its own archive (size, SHA-256, manifest digest, signature) and described from its own
`pack.json` and the covers and captures beside it, and signs it with the catalogue key (`SOPACK_CATALOGUE_KEY`, read out of the environment
before anything else loads, as the release key is). The rules: the index lists each theme's current release alone, so a new
release replaces the one before it, which stays in the index archived for the projects made with it (below); a version is published once and versions only rise, so the same release at the
same version is left as it is, and another release at that version, or an older version, is refused (every app that
saw a version remembers its digest and refuses an index that names it again as anything else, so a version is never
overwritten: release the next one); revocations come only from `catalogue/revoked.json`, a reviewed change (a release the index no longer names is
named by its manifest digest), and are never dropped; the sequence always rises. A release the index already lists at the same digest gains the content counts and
full-length captures it lacks (re-indexed), and keeps everything else as first published. Each theme carries its
`rating` and its launch date (`firstPublishedAt`) from `catalogue/editorial.json`, and each kit when it first appeared
(`kitDebuts`): a kit the theme launched with shares the launch date, and one a later release added keeps that
release's date (kept from the published index, else the earliest release offering it). A theme with no entry keeps
what the published index says. A publish and a renewal both apply the file, so re-rating the catalogue or moving a
launch date reaches Studio at the next renewal, with no theme release. A launch date at the very instant a later
release added a kit the index keeps would make that kit look like a launch kit: a publish stops on it, and a renewal
leaves that theme as the index had it and applies the rest. A publish also stops on a release whose theme has no entry.
`catalogue/featured.json` is the order Studio’s gallery leads with; a publish applies it and stops on a design no listed
release offers, and a renewal applies it too (leaving such a design out), so a change to it reaches the catalogue at
the next renewal or a dispatch of the workflow with no run, with no theme release. `npm run catalogue:upload`
(scripts/catalogue-upload.ts, shared/catalogue-upload.ts) then writes each new archive
(`releases/<id>/<version>/<sha256>.sopack`), cover (`covers/<sha256>.webp`), render (`renders/<sha256>.webp`), each
width of a picture at its own address, and previews file (`previews/<sha256>.json`, below), only where nothing is, immutable and cached for a year, 32 at a time, each fetched back from its public URL as it is
written, and the index last, only once every one is served as uploaded and only over the index it was built from
(If-Match), cached for a minute. A previews file the index names that the run does not upload (an unchanged theme's) is
read from its public URL first, and one that is missing or not the file named stops the run before it writes anything. The renewal, which writes the index alone, uses scripts/catalogue-upload.sh. A daily
sweep (scripts/catalogue-sweep.sh, `npm run catalogue:sweep`) deletes the archives, previews files, covers and renders
(any width) that neither the index nor a previews file it names lists any longer, 14 days after the release that stopped naming them (counted from the index's newest `publishedAt`, which the
weekly renewal never moves): a replaced release's previews file and pictures and a withdrawn release's archive, so the bucket holds each
theme's current release, the archives of the releases it keeps archived, and nothing else. A weekly scheduled run, in the `theme-catalogue-renewal`
environment (the catalogue key, never the release key), re-signs the index alone with a fresh 30-day expiry.

**The index lists only each kit's opening covers** (#232), so it stays small as the library grows: every app downloads
it whole, and Studio reads at most 16 MiB of it. Every picture of a release (each kit, page, style, screen and width, its
words, and the full-length captures) is listed in that release's previews file, which the index names by URL, size and
SHA-256 (`offers.previews`) and Studio downloads when someone opens the theme. `release.json` still lists them all. A
publish makes the files (`separatePreviews`, shared/catalogue.ts, with Studio's `splitCataloguePreviews`) after the next
index is worked out and before it is signed, for every listed release that has none, so the releases listed before this
rule move at the next publish with every picture they had. A release keeps its file from then on. A renewal writes the
index alone, so it leaves each listing as it was. Before signing, the run prints the index's projected signed size and
the room left. Studio reads a previews file of at most 8 MB, which `offersProblem` (shared/release-offers.ts) holds each
release to as it is built. The sweep reads every previews file the index names, and deletes nothing while one can't be
read. A Studio from before siteorigin/studio#6692 refuses an index that names one.

**A replaced release stays recoverable** (#280). A project's theme lock pins the exact release it was made with (its
manifest digest), and its pages are generated from that release's base CSS, fonts and defaults. So the release a new
one replaces stays in the index as `archived` (`archivedRelease`, shared/catalogue.ts): Studio never offers it to a new
project, and downloads it only for a project that pins it (Studio's `releaseForPin`), on a computer that never had it
or beside a newer release installed there. It keeps its archive, manifest digest, publish date and compatibility as
first published and offers nothing, so none of its kits or pictures reach any app's first download (#232); the sweep
deletes its previews file, covers and captures and keeps its archive. Published again, it is left as it is. A Studio it doesn't run in
is offered the current release instead. A withdrawn release is never kept archived: Studio refuses it once its
revocation is published (a publish carries it, a renewal never adds one), and once a newer release has replaced it,
the next run that adds a release, of any theme, takes it out of the index; the sweep deletes its archive 14 days after
the index's newest publish. **The supported recovery period** is at least 730 days after the release that replaced it; nothing ages an
archived release out yet. **Storage:** each archived release keeps its archive in the bucket (6 to 30 MB a release
today) and about 700 bytes of the signed index. Studio holds a theme to 500 releases and the signed index to 16 MiB,
and a publish stops rather than sign more. Releases replaced before this rule are not restored.

The Cloudflare Worker in `catalogue/site/` serves the gallery at `/`, the decoded signed payload at `/themes.json`, and
at `/kits/<theme>/<sha256>.json` the kits of the release whose previews file has that SHA-256, which the gallery asks for
when someone opens a theme's preview (the page itself holds the opening covers). It is deployed by hand
(`npx wrangler deploy` in `catalogue/site/`). The bucket serves everything else. The gallery shows each theme’s newest listed, unrevoked release, each picture through
`srcset` and `sizes`, so a card loads a small width and the preview a large one. An index that lists widths is refused
by a Studio from before siteorigin/studio#5652, and a release already published keeps the one width it was listed
with (re-indexing adds its captures at full size alone); it gains the others with its next version.
It orders by the signed index's `rating`, as Studio's Top picks does. Higher scores come first, using
the full value. Ties keep catalogue order and unrated themes come last. Studio's default order, Hot, lifts a
theme's rating for a few weeks after its launch (`firstPublishedAt`). Visitors see only the order.
When adding a theme to `PUBLISHED_THEMES`, use [theme-rating](.agents/skills/theme-rating/SKILL.md)
and add its 0–10 `rating` and agreed UTC instant `launchedAt` to `catalogue/editorial.json`. The date
sets its place under Newest. Preserve it when re-rating. `tests/catalogue-site.test.ts` checks that
every published theme and no other has both fields.

An authorised `/release` run checks `develop`, versions, environment, key and build, dispatches production
signing, reads the verification, publishes the exact result and checks the live catalogue.

## Studio's test releases

Studio keeps Foundation and its fixture as releases committed to its own repository, for its development and
tests (a checkout loads them; nothing people install carries them, siteorigin/studio#5017), refreshed from a pushed
commit here:

1. **Here.** Commit the change to Foundation or its fixture, and push to `develop`. Nothing either imports or links to
   reaches a theme outside `BUNDLED_THEMES`, `themes/index.ts` or an alias Studio lacks (`@themes/*`,
   `@builder/*`), and both are MIT-0.
2. **In Studio**, once Foundation's new version is released (`/release`), run
   `npm run build:packs -- --release-dir=<dir>`, `<dir>` being that production run's `sopack-release` artifact, downloaded (`gh run download
   <run> -R siteorigin/studio-themes -n sopack-release -D .tmp/sopack-release`): Foundation's committed release is
   that signed, publishable release, unpacked as it was signed, and the fixture is built from a checkout of the commit
   it was built from (`SITEORIGIN_BUILDER_THEMES`, or a `studio-themes` folder beside Studio's): clean, with its
   dependencies installed (`npm ci`, for its fonts), and with Playwright's Chromium to draw the thumbnails. It needs
   Studio's whole history, not a shallow clone. Without `--release-dir` it only checks the committed releases. Commit
   the releases and `resources/packs.lock.json` it writes.
3. **Here, once that lands:** point the `studio` submodule at it (`git -C studio fetch` and `git -C studio checkout
   <commit>`, then commit the submodule), and `npm run setup`. `tests/themes.test.ts` holds `BUNDLED_THEMES` to the
   pinned Studio's list: every release it commits stays listed here, as a development fixture or not as it locks it,
   with the theme it starts new sites with first among those that are not fixtures.

## Rules that are easy to break

- **Components are portable.** A component relies only on the theme contract (above), so it renders on another
  theme's site. `tests/portability.test.ts` enforces it.
- **The fixture's contracts are Foundation's.** `foundation-alt` adopts Foundation's components, so it implements the
  same component IDs, properties, parts, slots and variant options and keeps theme switching tested.
  `tests/themes.test.ts` enforces it for that pair only; other themes own their components and contracts.
- **Always Svelte.** Every component is a hand-written Svelte 5 component following `docs/SVELTE.md`: runes, scoped
  styles on the theme's tokens, one class of specificity with context in `:where()`, the manifest and the source in
  step. It is what Studio places and exports, what the assistant edits, and what the project's model learns from,
  so it is written for a reader.
- **This repository is the source of truth** for every theme. Studio carries only its two test releases
  (Foundation's and its fixture's), which its `npm run build:packs` refreshes from a pushed commit here; a change made
  to those releases in Studio is undone by the next refresh. Every theme change is made here first.
- **Foundation stays self-contained.** Foundation is MIT-0 and uses nothing of another theme's: no other theme's
  files, fonts or photos. Its fixture, also MIT-0, uses only Foundation's and its own. Another theme may start from
  Foundation's files (they are MIT-0), never the reverse.
  `tests/themes.test.ts` follows every import from `themes/bundled.ts`, and every link among those themes' files, to
  hold it.
- **No fabricated proof.** No invented testimonials, ratings, client logos, counts or scarcity in defaults,
  fixtures, layouts, kits or starter pages.
- **No AI attribution** in commits, PRs, code comments or docs.
- Local scratch output goes in `.tmp/`. Global design review evidence stays in its external run folder.

## Pre-release

Nothing has shipped. Change formats and contracts directly; no migrations, shims or compatibility paths.
