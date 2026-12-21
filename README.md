# SiteOrigin Studio themes

The home of every theme for [SiteOrigin Studio](https://github.com/siteorigin/studio), a desktop website builder,
and of the tooling that builds, checks, signs and publishes them. A theme gives a new site a complete start in one
design language: whole demo websites (site kits) made from its own components, layouts and patterns, with style
variations to switch between. **[Browse the theme catalogue](https://themes.siteorigin.com/)** to see every theme
available now.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/foundation-business-night.webp">
  <source media="(prefers-color-scheme: light)" srcset="docs/images/foundation-business.webp">
  <img src="docs/images/foundation-business.webp" width="100%" alt="The Home page of Foundation's Business site kit: a hand sets a wooden stool into a card model of a kitchen, across the whole page, with the headline “Try the room before we build it” and a Start a project button on a dark green band below.">
</picture>

<sub>The Business site kit from Foundation, the first theme, set up for a sample interior design studio. GitHub's dark
mode shows it in Foundation's Night style variation.</sub>

## Themes

The collection grows one theme at a time, each with its own audience, mood and type. The
[catalogue](https://themes.siteorigin.com/) lists every published theme with its site kits and style variations, and
Studio installs themes from it.

Every theme is written here in Svelte 5, in a folder of its own under [`themes/`](themes/). All fourteen are
published: finished, signed and offered in the catalogue. A new theme starts **in progress**, built and tested here but
never published, until it moves into `PUBLISHED_THEMES` in [`themes/index.ts`](themes/index.ts).

| Theme | For | Look |
|---|---|---|
| [Foundation](themes/foundation/) | Interior designers, architects, small service businesses, studio portfolios and blogs | One idea carried through each site, such as a card model, a room's light or a notebook, Fraunces over Inter, ivory, sand and mineral green |
| [Broadsheet](themes/broadsheet/) | Magazines, email newsletters, essayists and research groups | Newsreader headlines and Libre Franklin capitals in ruled columns, black ink on off-white, and Home opening on one flat drawing in red |
| [Barrow](themes/barrow/) | Small shops on a connected Shopify store: clothing, homeware, skin care, coffee, packaged goods | One campaign photograph joined to priced products, product pages that open on one fact, Manrope, a flat white shop floor |
| [Bramwell](themes/bramwell/) | Consultants, accountants, law firms, financial advisers, recruiters, IT and engineering firms | The problem a client arrives with, shown as one object on a large flat colour, over numbered ruled rows, IBM Plex Sans, mineral grey and petroleum |
| [Cruet](themes/cruet/) | Restaurants, cafés, bakeries, caterers and food trucks | Titles under a forkful of pasta, on a laid table or beside the truck, a different printed menu for each kit, cream and tomato |
| [Mullion](themes/mullion/) | Photographers, architects, interior designers, artists and illustrators | One large picture hung like an exhibit with its label beside it, Plus Jakarta Sans, warm grey, white, umber or ochre walls |
| [Octavo](themes/octavo/) | Independent magazines and blogs, newsletters, authors, interview podcasts | Openings made like printed things, cut-paper pictures on flat fields of ink, heavy Source Sans 3 over Source Serif 4, ivory |
| [Pavilion](themes/pavilion/) | Charities, community and faith groups, preschools and nurseries, tutors, small conferences | Openings drawn from the place itself, a stage, a cupboard, an exercise book, with dates and details set large, Nunito Sans over Source Sans 3, mist, marine and lime |
| [Purlin](themes/purlin/) | Local trades and home services: plumbers, electricians, heating, builders, landscapers, cleaners, garages, groomers | One large object from each trade as the sign, with the services on it or under it, heavy Archivo lettering, the phone number in every header, evergreen and amber |
| [Rondo](themes/rondo/) | Branding and marketing agencies, freelance designers, film studios, wedding planners | One huge picture from the trade under very large Space Grotesk, square fields that step and run off the page, bone, violet and lime |
| [Solway](themes/solway/) | Therapists, physiotherapy and dental practices, yoga and Pilates studios, trainers, hair salons | One sentence only that practice would say, set large around its own drawing or picture on a coloured ground, Lora over Source Sans 3, sage, ivory and deep green |
| [Stator](themes/stator/) | Software products: SaaS apps, AI tools, mobile apps and developer tools | The product caught mid-task, large enough to read, against one saturated stage, Sora over Inter with JetBrains Mono labels, periwinkle and electric blue |
| [Tenure](themes/tenure/) | Financial planners, wealth managers, family offices, insurance brokers, wills and probate practices | One plain sentence set large over the thing it is about, EB Garamond over Source Sans 3, ivory, linen and oxblood |
| [Waypost](themes/waypost/) | Boutique hotels, B&Bs, holiday cottages, tour operators, estate agents, new-build developments | One large picture, map, cutaway or plan of the place with its rooms, routes or prices labelled, Playfair Display over Inter, ruled facts, limestone and green |

A theme gains its row here when it is published. Each theme's `pack.ts` describes it in full, and its `kits/` folder
holds its site kits.

A development fixture, Foundation Alt, is neither published nor in progress: Foundation's components with other
tokens, kept so Studio's tests cover switching themes.

Themes keep to one shared contract, so a site can place a component from any installed theme. Foundation, the first
theme and MIT-0, is the reference: the contract is its tokens and classes, and every new theme starts from plain
versions of its components. [`docs/THEMES.md`](docs/THEMES.md) sets every theme side by side, and each new one is
checked against it so no two are the same theme in different colours.

## Install

You need git, Node 24 (what CI runs) and npm.

```sh
git clone https://github.com/siteorigin/studio-themes.git
cd studio-themes
npm run setup
npx playwright install chromium
npm run build -- --only foundation
```

Keep the `studio-themes` folder name: Studio finds this checkout by that name beside its own, or through
`SITEORIGIN_BUILDER_THEMES`. It no longer looks for a `builder-themes` folder: rename one, or set that variable.
`npm run setup` checks out the Studio submodule (`studio/`) and installs dependencies; run it again after the submodule
moves. A checkout from before the submodule moved from `builder/` to `studio/` keeps the old folder untracked after
the pull: once nothing of yours is in it, delete it (`rm -rf builder`), or release preflight finds the tree unclean.
Playwright's Chromium draws the thumbnails and review captures. The build writes Foundation's release to
`dist/packs/foundation/`; plain `npm run build` builds every theme, and a development fixture's release goes to
`dist/packs-dev/<id>/`.

## Usage

See the site kit pictured above, built and served at http://localhost:4173:

```sh
npm run showcase -- --starter business
```

Or every component of a theme, one page per category (Foundation's, unless `--theme <id>` names another):

```sh
npm run showcase
```

Or any theme, published or in progress, in SiteOrigin Studio itself, with no release (with no theme named, the themes
in progress; [`docs/STUDIO.md`](docs/STUDIO.md) has the options):

```sh
npm run studio -- waypost
```

`npm test`, `npm run typecheck` and `npm run build:fast` are what CI runs on every pull request. Review captures, the
foundations sheet, the design lint and the rest are in [the full command list](AGENTS.md#commands).

## Make a theme, page or component

Start with [the creation guide](docs/CREATION.md). It follows a print workshop from its first brief to a
working visitor journey and the edits the owner will make. [Explore the research](docs/research/README.md)
for fourteen desktop and phone comparisons, the decisions behind them and the commits that changed them.
[Making the pictures](docs/IMAGES.md) covers art direction, production, crops and replacements.

For a whole theme agree the spec first. Then scaffold the pack and look at its plain components.

```sh
npm run new-theme -- elm "Elm"
npm run showcase -- --theme elm
```

A new theme lands in `themes/elm/`, in progress. It starts from Foundation's tokens and a plain version of each of
its components, so it builds and passes `npm test` from the first commit. Restyle its tokens and base stylesheet,
then redesign each component in the theme's own language. To add a component of its own to any theme:

```sh
npm run new-component -- elm hero.quiet
```

Use [theme-design](.agents/skills/theme-design/SKILL.md) for design direction and specialist context for
the global `/design-review` workflow. Choose [theme-component](.agents/skills/theme-component/SKILL.md),
[theme-page](.agents/skills/theme-page/SKILL.md) or [new-theme](.agents/skills/new-theme/SKILL.md) for
the size of the job. [The workflow map](AGENTS.md#theme-work-and-design-review) includes the browser audit
and Studio checks. [Theme rating](.agents/skills/theme-rating/SKILL.md) assesses a finished pack or
a single site kit. Claude Code uses the same project skills through `.claude/skills`.

## Publish a theme

A finished theme, with at least one site kit, moves from `IN_PROGRESS_THEMES` to `PUBLISHED_THEMES`. SiteOrigin then
signs its release and publishes it to the catalogue, where Studio installs it; `/release` runs that from
`develop`. To build a published theme's release locally, signed with a test key no released Studio trusts, into
`dist/sopack/foundation/`:

```sh
npm run sopack -- --only foundation
```

See [Publishing a theme](AGENTS.md#publishing-a-theme). Studio's installer carries no theme; its own repository
keeps Foundation and Foundation Alt for its tests, as [`themes/bundled.ts`](themes/bundled.ts) lists them.

## Documentation

| Read | For |
|---|---|
| [`AGENTS.md`](AGENTS.md) | How the repository works: the theme contract, every command, publishing |
| [Creation guide](docs/CREATION.md) | Spec, workflow, a worked example and handover |
| [Theme research](docs/research/README.md) | Decisions and visual examples from fourteen theme histories |
| [`docs/IMAGES.md`](docs/IMAGES.md) | Planning, producing and testing sample pictures |
| [`docs/STUDIO.md`](docs/STUDIO.md) | Real projects, editing and export |
| [`docs/SVELTE.md`](docs/SVELTE.md) | Writing a component |
| [`docs/CONTENT.md`](docs/CONTENT.md) | Writing layouts, patterns, site kits, style variations and sample pictures |
| [`docs/DESIGN.md`](docs/DESIGN.md) | The design language and review rubric |
| [`docs/RATING.md`](docs/RATING.md) | Evidence and scoring for a theme and its site kits |
| [`docs/THEMES.md`](docs/THEMES.md) | Every theme side by side |
| [`docs/PLAYBOOK.md`](docs/PLAYBOOK.md) | Porting or refining one component |

## Licence

Each theme sets its own licence in its `pack.ts`. A new theme is MIT-0 unless it is created with `--license`, and
Foundation is MIT-0, its sample pictures CC0-1.0 as its [media notice](themes/foundation/media/NOTICE.md) says.
The Studio submodule is Apache-2.0. The rest of the
repository, its tooling, tests and docs, has no licence file; `package.json` marks it `UNLICENSED`.
