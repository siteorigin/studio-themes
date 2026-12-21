# Authoring a theme's content

A theme is more than its components. Beside them it ships **content**: page layouts, patterns, site kits, style
variations, collection layouts and the sample pictures they show. Studio offers all of it in the editor:
Add page offers the layouts, Insert the patterns, New project the kits, Site styles the variations, and a new blog
starts on the entry layout. Begin with [the journey](CREATION.md#make-one-journey-work-first) and
[theme-page](../.agents/skills/theme-page/SKILL.md). See [SVELTE](SVELTE.md) for reusable components
and [IMAGES](IMAGES.md) for producing the artwork.

Foundation's content is the worked example: `themes/foundation/{layouts,patterns,kits,variations,collections,media}/`,
gathered in `themes/foundation/content.ts` and spread into its `createPack` meta in `pack.ts`.

## The pieces

| Kind | Folder | Studio type | Made with | Offered in |
| --- | --- | --- | --- | --- |
| Page layout | `layouts/` | `PageLayout` | `pageLayout(card, (b) => roots)` | Add page |
| Pattern | `patterns/` | `Pattern` | `pattern(card, (b) => roots)` | Insert, beside the components |
| Site kit | `kits/` | `SiteKit` | `siteKit(kit, { header, footer })` with `kitPage(...)` | New project, Redesign |
| Style variation | `variations/` | `StyleVariation` | `styleVariation({ ..., tokens })` | Site styles |
| Collection layout | `collections/` | `CollectionLayout` | `collectionLayout(card, (b) => roots)` | a collection's entries or index |
| Sample picture | `media/` | `PackMediaSource` | a plain record | wherever content shows it |

The builders come from `@catalogue/content-dsl`, the types from `@catalogue/content`. Every card has an `id`
(lowercase letters, digits and hyphens), a `name`, a `description` and `tags`, which the editor and its assistant
search. A page layout also has a `category` from `PAGE_LAYOUT_CATEGORIES` (home, about, services, contact, pricing,
faq, portfolio, team, landing, legal, blog, other); a pattern's `category` is one of the theme's component categories
(hero, content, conversion, social-proof, media, layout, ...), so it sits beside those components in Insert.

### Descriptions and tags for the theme finder

Help a person find the right starting point. Try the terms a prospective owner would use against the
name, description, tags, site types and page titles, then check that the fonts and looks match the promise.

- **Theme `description` (`pack.ts`)**: 1–2 sentences naming the visual character, typography/surface feel, and the
  kinds of sites it fits best. Avoid empty filler like *"modern, clean, responsive, versatile, great for any website"*.
- **Theme `tags`** in `pack.ts` can include 4–8 lowercase aesthetic and structural tags that
  describe the whole theme (e.g. `editorial`, `serif`, `minimal`, `warm`, `storefront`, `dark`, `high-contrast`,
  `directory`, `magazine`).
- **Site kit `description` (`kits/*.ts`)**: 1–2 sentences stating who the kit is for, what pages/sections it leads
  with, and any built-in capabilities (blog/journal, menu, pricing, booking, shop/storefront, portfolio grid).
- **Site kit `tags` (`kits/*.ts`)**: 5–10 specific, lowercase niche and use-case tags people actually ask for (e.g.
  `bakery`, `cafe`, `restaurant`, `menu`, `wedding`, `photographer`, `architect`, `plumber`, `trades`, `saas`,
  `newsletter`, `podcast`, `nonprofit`, `shopify`, `storefront`). Keep tags concrete—no keyword stuffing.
- **Style variation `description` (`variations/*.ts`)**: Always write a concrete 1-sentence description naming the
  background polarity (`light` or `dark`), palette mood (e.g. warm cream, cool slate, monochrome, burnt-orange), and
  any font change (e.g. serif vs. sans-serif headings). The design finder reads and searches this directly.

Choose at least one `siteTypes` value for every published kit from `SITE_TYPES` in the pinned Studio's
`src/catalogue/content.ts`. These are shared filters across themes. The free-text tags describe
particular trades or features. A site's menu of dishes and a site's navigation menu have different
search audiences. Verify the actual [business fit](RATING.md#business-reach) before adding a claim.

The theme's `defaults` name the kit New project selects first (`siteKit`) and the layout a new blog's entries start
on (`entryLayout`). `switchFamily` names the family of themes a project can switch between in place; themes outside
it are a Redesign.

## Placing components

Inside a layout, pattern or kit page, `b.place(componentId, props, options)` places one of the theme's components and
returns its node ID; the function returns the root IDs in order.

```ts
pageLayout({ id: 'services', name: 'Services', description: '…', category: 'services', tags: ['services'] }, (b) => [
  b.place('intro.page', { eyebrow: '', heading: '{pageTitle}', lead: '' }),
  b.place('features.grid'),
  b.place('content.text', {}, { variant: { tone: 'muted' } })
]);
```

- **Props are sparse.** Give only what differs from the component's own defaults. The sample copy stays the
  component's, so it improves in one place. Every prop given must exist in the component's manifest, and list
  items get new IDs when placed.
- **Variants** go by axis: `{ variant: { tone: 'muted', layout: 'media-end' } }`.
- **Buttons need somewhere to go.** A component starts with no label on a button it cannot link (only the site knows
  where "Book a consultation" goes), so content gives the label and its natural page together:
  `{ secondaryLabel: 'See our packages', secondaryLink: pageLink('pricing') }`. A site without that page gets neither.
  On a page of its own, point it at a section on the page (`{ type: 'anchor', target: 'plans' }` with
  `{ anchor: 'plans' }` on that section). A list's items are given whole: `defaultItems()` in
  `themes/foundation/defaults.ts` restates a component's own items with only some of their fields changed.
- **Slots** take the node IDs of other placements:
  `b.place('layout.split', {}, { slots: { primary: [facts], secondary: [callout] } })`.
- Elements (`b.el`, `b.text`, `b.image`, `b.link`, `b.rich`) can also make an editable one-off composition.
  [Bramwell's Consultant](../themes/bramwell/kits/consultant.ts) names the wall, live heading and action
  separately. Give each element a meaningful name and unique ID within its tree. Check its reading order,
  breakpoint styles and behaviour with no image. For repeated content with inspector choices use a component.
  In a collection layout bind elements to data such as `{ $entry: 'title' }`.
- The shell components (`shell.header`, `shell.footer`) are placed only in a kit's `header` and `footer`.

## Placeholders

Content names things a project has not got yet, and Studio fills them in when it places the content:

| Write | Becomes |
| --- | --- |
| `{siteName}` | the site's name |
| `{pageTitle}` | the new page's title (layouts) |
| `pageLink('contact')` | a link to the kit's page with that key; outside a kit, the project's page at `/contact/` (`home`: Home) |
| `collectionLink('journal')` | a link to the kit's collection with that key |
| `sampleImage('hero')` | the theme's sample picture, with its alternative text |
| `sampleRef('hero')` / `'@media:hero'` | the picture's asset ID, for a field that takes one (an entry's featured image) |
| `'@collection:journal'` | the collection's ID, for a field that takes one (a Posts section's source) |

A link to a page the project does not have becomes no link, and the label paired with it is cleared
(`actionLink` → `actionLabel`, `link` → `label`/`linkLabel`), so a button never goes nowhere. `{year}` in a footer's
copyright is the component's own and stays as written.

## Site kits

A kit is a whole starting website: its pages (each a `kitPage` with a `key`, `title`, `route` and either a `layout`
ID or its own sections), its site description, the shared header and footer, and optionally collections with entries
and a style variation.

```ts
// A minimal illustration using Foundation's contracts. Its full Studio kit has its own page trees.
siteKit(
  {
    id: 'workshop', name: 'Workshop', siteTypes: ['business'], tags: ['studio', 'print'],
    description: 'An introduction to a print workshop with a page for enquiries.',
    sampleSiteName: 'Pressroom', siteDescription: 'Discover the print workshop at {siteName}.',
    pages: [
      kitPage({ key: 'home', title: 'Home', route: '/' }, (b) => [
        b.place('intro.page', { eyebrow: '', heading: 'Print in two colours', lead: 'An evening at {siteName}.' })
      ]),
      kitPage({ key: 'contact', title: 'Contact', route: '/contact/', layout: 'contact' })
    ]
  },
  {
    header: (b) => [b.place('shell.header', { siteName: '{siteName}' })],
    footer: (b) => [b.place('shell.footer', { siteName: '{siteName}' })]
  }
);
```

- `sampleSiteName` is the kit's invented business, drawn wherever the kit uses `{siteName}` in its covers, full-length
  captures and this repository's own captures. Every kit has one of its own, no two the same across the themes
  (`tests/sample-names.test.ts`), matching any name its copy and email addresses already use. It never reaches a site made
  from the kit, which takes the name its author types.
- Omit `links` on a shell placement to get automatic navigation. Studio takes pages in order unless
  `inMenu: false`, then collections with `inMenu: true`, up to that list's maximum. An explicit `links`
  property, even an empty list, takes precedence. [Conference](../themes/pavilion/kits/conference.ts)
  puts Programme and Speakers first and gives Registration its own action. Header and footer can differ.
  Check labels, current-page state, mobile disclosure, footer columns and pages outside the menu. A
  page can also set `showHeader` and `showFooter` independently.
- Routes must be valid site routes (`/`, `/about/`); the first page with route `/` is Home.
- A collection's `settings` and `entries` are read through the `collection.create` and `entry.create` operations:
  unknown fields are dropped and an invalid one fails, naming the field. New entries are drafts: set `draft: false`
  on sample entries. Without a `publishedAt` an entry is dated the day the project is made. An entry or setting may
  name only collections declared before it, or its own.
- A kit that shows sample pictures makes a library record for each one it uses; the editor imports the files when
  the project is created. Without sample pictures, those fields are left empty.

Foundation's Business kit is its default (`siteKit` in its `content.ts`). Change its copy only on purpose.

## When a list must follow an edit

A TypeScript helper can populate several pages at creation. Once the owner is editing a project, those
copies can drift. Use a collection and a connected list for facts that must stay together. A deliberate
editorial selection can stay static if the owner knows where to maintain it.

Trace [Pavilion's conference](../themes/pavilion/kits/conference.ts) from `connectSessions` to
[the list helper](../themes/pavilion/connections.ts) and [the entry and archive layouts](../themes/pavilion/collections/conference.ts).

1. Speakers are declared before sessions. A session refers to speaker **entry IDs**. Two people can
   have the same name. Names are labels, not keys.
2. `connectLists` puts a `listSources` mapping on the component instance. The authored example rows
   help previews. On the site, `items` queries `sessions` sorted by `field.start` ascending, with a limit
   of 24. Decide which page will offer the rest before setting a limit.
3. Both `day` and `time` map to `field.start`. A single edit can move a talk between days and change
   its position. `title` comes from the entry, `link` from `entryLink`, `people` from `field.speakers`
   and `place` from `field.room`. Preserve these associations when the list becomes a stack.
4. A first visit through a category, a speaker's page or a session should explain the same programme.
   Change the time across midnight, move a speaker, withdraw an entry and try an empty day. Inspect
   the list, archive ordering, empty message and entry links after saving. Check any fixed date in
   the hero separately. It does not follow the query. See [the conflicting times after one edit](research/places.md#move-the-keynote-once).
5. Test generated routes. Conference declares four pages, but its [built site has 18](research/README.md#what-the-captures-showed).
   A screenshot of every `kitPage` would miss every speaker, session, index and category.

For shops, keep product records, accessories and sample pictures coherent. Compare
[Relay Sound](../themes/barrow/kits/relay-sound.ts) with [the store cases](research/products.md#barrow).
Run the built-site audit with and without `--shop-samples`. A working sample catalogue cannot establish
that stock, checkout or a payment provider is connected.

## Style variations

A variation gives other values for some of the theme's own tokens (any token the theme defines; nothing else). What
it leaves out keeps the theme's value. Every pair in the theme's `contrast.ts` must still read under it:
`tests/content.test.ts` checks each variation against them. A font token takes the stack of a font the theme ships
(`fonts.ts`), written exactly as that font's `stack`, so the published site has its files.

## Sample pictures

Plan the [shot list, production and replacements](IMAGES.md) with the first page. List every picture in
`media/index.ts` with `id`, `src` (absolute path derived from `import.meta.url`), `name`, `alt` and `license`.
First-party sample pictures need `CC0-1.0`. Confirm the right to dedicate them and keep the theme's own
`media/NOTICE.md` accurate. Use original fictional subjects, including code-rendered material such as
[Stator's screens](../themes/stator/media/screens/). Keep real people, places and client work out of
the sample world. The build writes `media/<id>.webp`, at most 2400 pixels a side.

Fixtures (`components/<id>/fixtures.json`) reference the same pictures as `"@media:<id>"`. Test with
the shipping crop, another aspect ratio and no sample media. Check the surrounding words when the
image disappears.

## No fabricated proof

Use fictional businesses and people for sample content. Keep invented testimonials, endorsements,
ratings, client logos, awards, impact figures, sales counts and scarcity out of every surface. Show
a process, scope, example deliverable, relevant detail or honest next step instead.

## Checking it

Content is checked in two places. Studio's pack loader refuses a pack whose content places a component, or uses
a page layout or sample picture, that the pack does not have; a kit that links to a page or collection it does not
make; and a picture whose licence does not allow publishing. Placing the content refuses a prop or variant the
component's manifest does not have.

[The content tests](../tests/content.test.ts) build, load and register each theme. The suite
then uses every layout, pattern, variation and kit through Studio's operations, generating each result
(`tests/content.test.ts`, each theme on its own content, with the checks in `tests/helpers/theme-checks.ts`; a theme
with no content yet has nothing to fail). Whatever it makes must keep no placeholder, link to no missing page or section, and leave no
button with a label and nowhere to go. A new site from a kit, with sample pictures and without, must also open with no
error in Studio's Project health, and no warning about its headings or layout
([`THEME_WARNINGS`](../shared/kit-health.ts)): one Heading 1 a page, no level skipped, no heading without words, and
no box that collapses or falls out of its grid. The owner's own setup may still be waiting. Run the [affected checks](CREATION.md#choose-the-checks).
Compare coverage using these commands.

```sh
npm run capture -- --theme pavilion --starter conference --shell
npm run audit -- --theme pavilion --starter conference
npm run studio:check -- pavilion --starters conference --variations none
```

The first renders authored pages in the shipping look with sample pictures. Add `--variation <id>` or
`--no-variation` to compare. The second opens generated routes and interacts with the built site.
The third imports a real project without sample photos by default. [Repeat with them](STUDIO.md#checking-a-theme-agents-or-before-a-pull-request).
