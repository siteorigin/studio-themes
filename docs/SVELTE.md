# Writing a component in Svelte

Every component of every theme is a real Svelte 5 component. It is what SiteOrigin Studio places, previews and exports,
what the assistant reads and edits, and what the project's own model learns to write. So the source is written for
a reader: idiomatic, small, consistent from one component to the next. This document is the contract and the house
style. Use [DESIGN](DESIGN.md) for visual judgement, [the playbook](PLAYBOOK.md) for the order of
work and [theme-component](../.agents/skills/theme-component/SKILL.md) to run a component task.

## The files

```
themes/<theme>/components/<componentId>/
  <Name>.svelte      the component (Name is the ID in PascalCase: features.grid → FeaturesGrid.svelte)
  component.json     its manifest
  fixtures.json      its review cases (scripts/capture.ts documents the format)
```

`themes/<theme>/components/order.json` lists every component in the order the Insert panel offers them. A new
component gets a folder and an entry there; nothing else registers it. `npm run new-component -- <theme>
<componentId>` writes all four, with a stub that follows this document.

## The manifest

`component.json` is the component's public contract and catalogue entry, and nothing about how it is built:

- `componentId`, `name`, `description`, `category`, `tags`, `icon`, `insertAs` (`"element"` for a block that goes
  in a column, a grid cell or a slot), `contractVersion`, `examples`.
- `properties`: the editable properties and their defaults, in Studio's property schema
  (`studio/src/shared/types.ts`, `PropSchema`). Rich text sets `"codeForm": "blocks"`, so the component receives
  structured blocks (headings, lists, links) rather than flattened paragraphs; `plainAs` still turns plain lines into
  a list. Illustrative defaults written for the house business or as stubs for newly added items set
  `"sampleDefault": true` (`studio/src/shared/sample-defaults.ts`): on a text, rich text, stored list (its starting
  items) or table property, on the text or rich text fields of a list (what a new item starts with), and on individual
  text or rich text fields of an object (marking that field's value in the object's `default`; objects themselves are
  never marked). A computed list (`feed`) and the row fields its feed fills cannot be marked. Leave it off labels and
  headings a real site can publish unchanged (`"Search"`, `"Send message"`, `"Latest articles"`, `"Monthly"`).
  A button's label never defaults to words without its link: a default link of type `none` comes with an empty label
  (`actionLink` → `actionLabel`, `link` → `linkLabel`, in props, list items, new items and objects alike), so the
  button stays hidden until the author gives it both. Only the site knows where "Book a consultation" goes; layouts
  and kits give the label and the page together (`docs/CONTENT.md`). `tests/content.test.ts` holds every theme to it.
- `copyFields`: the copy a client in a live session may reword as the site's Copy Editor
  (`studio/docs/themes.md`, "Copy a live session's Copy Editor may change"): top-level text, rich text (blocks) and
  image properties, and `"list.field"` for a field of a stored list's items, that the markup shows only as words, a
  `SoImage` picture or `SoRichText` text, and otherwise only tests with `has()`. Never a heading level, a link, a
  setting, an attribute, a list's rows, or words that name something else (an element with an ID, a button that
  acts). Declare the copy the section means to offer; nothing asks for a field it does not. Every published theme is
  held to it before release (`shared/copy-check.ts`, #284): `npm run copy-check -- --theme <theme> [--component <id>]`
  reads each declared field with the pinned Studio's own analysis (`copyUses`, the one Studio's
  `tests/unit/shipped-copy.test.ts` holds the releases committed to it to, where copy left out fails too). A field
  that is the value of an element's (or `SoLink`'s) `id`, `href`, `target`, `for`, `src`, `srcdoc`, `style`, `aria-*`
  reference or form `action`, whole or inside its expression (`id={slug(heading)}`), `SoLink`'s `link`, or inside
  `{@html}`, is a conflict: take it out of `copyFields` or change the markup. Any other
  use the analysis cannot show to be copy (a helper that reads it, words in a control or an element with an ID, a list
  it filters or groups) needs someone to read it and record in `themes/<theme>/copy-review.json`, under the
  component's `source` digest, why it is copy all the same (`reviewed`), or to change the markup or narrow the
  declaration. The digest covers the script, the markup, each stylesheet rule that selects on an attribute's value,
  whole and in its context (one on words a field may set, an image's `alt`, a `title`, or any attribute the markup
  sets from the field, is itself a use to review) and what the analysis reads of the manifest, not the rest of the
  styles, so changing a component asks for its uses to be read again. The fields the first report found unread are
  pending (`shared/copy-first-report.json`, frozen and pinned by its digest): each stays pending only while its
  component's source is the one it was found in, and nothing joins the list, so a newly declared field, or any field
  of a changed component, is read before release. `--component` reports that component alone and hides pending uses;
  add `--all` to read them, and run the whole theme before a pull request. `tests/copy-fields.test.ts` and
  `npm run sopack` refuse a theme with anything left over.
- `outline`: what the section shows, as the site's Markdown copies read it (`studio/docs/themes.md`, "What a
  section's Markdown copy reads"): a tree of `element`, `text`, `rich`, `link` and `repeat` nodes holding the words
  the markup shows, in its order, inside the elements that make them headings, lists, quotes and links, each with the
  `when`/`unless` that decides whether it shows, and one `slot` node for each slot it declares, where the markup renders
  it outside any repeat (Foundation's [`hero.split`](../themes/foundation/components/hero.split/component.json)). Studio
  refuses a release whose outline leaves a slot out. Give an element the ID of the part the markup styles on it. Leave out
  styles, pictures, icons, controls and decoration. Studio reads an item title marked `itemHeading` one level below the
  section's Heading level even when the section's heading is empty. Where the markup then draws it at that level, say
  both: the `itemHeading` node `when` the heading is set, and one `unless` it is with `tag: {"$prop": "headingLevel"}`
  (Rondo's [`features.grid`](../themes/rondo/components/features.grid/component.json)). Project health reads the
  page's heading levels from here, and [the kit check](../shared/kit-health.ts) fails on a level it finds skipped
  ([Studio gaps](studio-gaps.md)). Studio's `tests/unit/shipped-outlines.test.ts` holds the
  outlines of every release committed to it to its markup (every `data-so-text` in order, inside the same parts), so a
  section with words and no outline needs a reason listed there. Only Foundation and its fixture are committed there:
  for every theme, `npm run outlines -- --theme <theme> --component <componentId>` renders each case of the section
  (defaults, variant options, fixtures) and reads it as the Markdown copy reads the outline, then names each field
  the two show differently (`theme / component / case / field: problem`): words one shows and the other does not,
  another order of the texts both mark, another kind of text, or other parts around them (`scripts/outline-check.ts`).
  A block placed in a slot is held to where the outline's `slot` node puts it, its fields named under the slot
  (`supplement/heading`).
  It reads the server's HTML, so words the stylesheet hides are not seen as hidden; a section whose own root is `hidden`
  shows nothing, and its outline should say so (`when` on its list). `tests/section-outlines.test.ts`
  holds the sections it lists to that on every run.
- `paint`: how the section paints its own text, for Studio's element contrast check (`studio/docs/themes.md`,
  "How a section paints its text"): the elements from the root to each text it shows and each slot it renders, with
  their tag, classes (own first), part hook, the words or slot each shows, the list it repeats over, and the colours,
  text styles, fades and positions the stylesheet sets on each, rule by rule, keyed `base`, `axis-option` (joined by
  `+`) and `@tablet`, `@desktop` or `@phone`, in the stylesheet's order. A section without one gets no contrast findings
  on its own text. Studio's `tests/unit/section-paint.test.ts` reads the source of every release committed to it
  and fails on anything the markup or the stylesheet doesn't bear out, so write conditions in `:where()` and keep each
  rule as strong as the element's own class.
- `clippedPictures`: the picture parts (`SoImage` with the part's hook) the markup draws inside an element whose
  stylesheet clips overflow (`hidden` or `clip`) at every size, so the Inspector offers Zoom image on them. The same
  test holds each one to its frame.
- `rebuildReview`: whether Studio can offer the section in Make it my own, for the code someone read
  ([below](#say-what-make-it-my-own-can-do)).
- `parts`: the elements a site owner can style one by one, each with a label and the style controls it allows. Every
  part's `nodeId` is its own ID. `root` is the component's outer element.
- `slots`: where other components or elements can be placed, and what they accept.
- `variantAxes`: the component's options (tone, layout…), each with a label, the prop it arrives in (`prop`,
  `variant_<axis>`), a default and its option labels. How an option looks is the component's own CSS, never the
  manifest.

The editor trusts the manifest: the inspector offers what it declares and the generator passes it. Keep it and the
source in step: every declared property is taken from `$props()`, and every prop the component reads is declared.

## The component

```svelte
<script>
	import { has } from '../runtime/util.js';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'What clients ask before we start',
		headingLevel = 'h2',
		items = [],
		variant_tone = 'default',
		so_o = undefined,
		so_id = undefined,
		class: className = ''
	} = $props();
</script>

<section class={['faq', `faq--${variant_tone}`, so_o?.root, className]} id={so_id}>
	…
	<h2 class={['faq__heading', so_o?.heading]}>{heading}</h2>
</section>

<style>
	.faq { padding-block: var(--so-space-section); }
	:where(.faq--tone-inverse) .faq__heading { … }
</style>
```

**Props.** Svelte 5 runes only: `$props()`, `$state`, `$derived`, `$effect`. Never `export let`, `$:` or stores. Each
property's default in the source matches the manifest's.

**What the editor passes.** Besides the declared properties, a placement passes:

- the selected option of each variant axis, in the prop the axis declares (`variant_tone`, `variant_layout`): set a
  modifier class from it.
- `so_o`: a map from part ID to the class that carries the styles the site owner set on that part. Put
  `so_o?.<partId>` in the class list of every element the manifest declares as a part, and `so_o?.root` plus `class`
  on the root.
- `so_px`: a map from part ID to `true` for each part whose picture drifts as the page scrolls (Studio's
  Parallax style), set only on a placement that turns it on for a part listing `parallax` in its `styleControls`. A
  picture part passes it to the image as `frame={so_px?.<partId>}`. A part whose background image drifts (one that
  also lists `backgroundImage`) takes the `so-px` class (`so_px?.<partId> && 'so-px'`) and, as its first child,
  `{#if so_px?.<partId>}<span class="so-px-layer" aria-hidden="true"></span>{/if}`. The site's own stylesheet moves
  them, in CSS alone; everywhere it doesn't, the picture is still and framed as set.
- `so_id`: the section's anchor, on the root element.
- `so_text`: in the editor's preview only, the hook that marks the element showing a text property, or one field of
  the list item it is showing, so the canvas can be typed into: `<h2 data-so-text={so_text?.('heading')}>{heading}</h2>`,
  `<h3 data-so-text={so_text?.('items.title', item.id)}>{item.title}</h3>` inside `{#each items as item (item.id)}`.
  Take it from `$props()` with no default: the published site is given none and carries no marker.
- `so_editing`: in the editor's preview only, true while the editor shows the page in Edit, where sections hold still
  to be selected and typed into, and false in its Preview, which shows the page as visitors get it. Use it to keep
  motion of the component's own (a ticker, an autoplay) still in Edit: `const live = $derived(motion && !so_editing)`.
  Take it from `$props()` with no default, and never read the editor's attributes on the page for this: the
  published site is given none, so its code knows nothing of the editor.
- `so_oi`: one item's part classes, keyed by item ID, for a part the manifest repeats per item of a list (`"list":
  "items"` on the part). Put `so_oi?.[item.id]?.<partId>` beside `so_o?.<partId>`, optional at every step, inside
  `{#each items as item (item.id)}` and no other list, snippet or component.

These are the editor's and never appear in the manifest.

**Class names.** One short block name per component (`faq`, `pricing`, `hero`), elements as `block__element`,
options as `block--option`. Real words, no generated prefixes.

**Styles.** A scoped `<style>` block. Each rule targets one class of the component's own (`.faq__heading`), and
everything else in the selector goes inside `:where()`: an ancestor or a variant modifier (`:where(.faq--tone-inverse)
.faq__answer`), a state (`.faq__summary:where(:hover)`), a child component's class (`:where(.faq__mark)
:global(.faq__icon)`). Every rule then weighs exactly one class plus Svelte's scoping class. That is the contract with
the editor: the styles a site owner sets on a part arrive as a class rule one step heavier, so they always win, and the
component's own rules still beat the theme's element reset (`h2 { font-size: inherit }`). Read every
colour, size, space, radius, shadow and font from the theme's tokens (`var(--so-color-…)`, `var(--so-space-…)`,
`var(--so-radius-…)`, `var(--so-shadow-…)`, text styles as `--so-text-<style>-family | size | line-height | weight |
tracking | transform`) of the core set every theme defines (below). No hex values or literal type sizes: a
theme restyles every component by changing tokens. Logical properties only (`margin-inline`, `inset-inline-start`),
so right-to-left pages mirror. Motion goes under `@media (prefers-reduced-motion: no-preference)`; hover under
`@media (hover: hover)`. No Tailwind.

**Hooks the theme's stylesheet reads.** A few theme-wide rules need to recognise a component's parts, so these
names are part of the contract:

- A section's root is a `<section>` with the class `so-section`. The theme joins two neighbouring sections on the
  same tone into one band, and paints the ground's colours for what sits on it.
- Each variant option is a modifier class `<block>--<axis>-<option>` on the root (`faq--tone-inverse`,
  `hero--layout-media-start`, `section--spacing-none`). The theme reads `--tone-*` to set the colours of buttons and
  links on that ground, and `--spacing-*` and `--height-*` to leave an author's chosen room alone.
- A card, plan or panel that is its own light surface inside a toned section carries `so-surface`, so its buttons and
  links take the light ground's colours.

**The theme's stylesheet** (`themes/<theme>/base.css.ts`) holds primitives every component shares: the reset,
buttons (`so-btn`), links, rich text, focus, the right-to-left and CJK resets. A rule for one component belongs in that
component, never in the theme's stylesheet keyed on its class names.

**Runtime helpers.** A component may import the site runtime Studio generates beside it, and nothing else:

| Import | Use it for |
| --- | --- |
| `../runtime/Link.svelte` (`SoLink`) | every link and button: it resolves page links, email and phone, and draws the theme's link and button appearances (`appearance` is `primary`, `secondary`, `light` or `text` for a button, `plain` or `link` for a link) |
| `../runtime/Image.svelte` (`SoImage`) | every picture from a property: responsive sources, sizes, focal point, alt |
| `../runtime/RichText.svelte` (`SoRichText`) | rich text properties |
| `../runtime/Table.svelte` (`SoTable`) | every table property: see Tables, below |
| `../runtime/Icon.svelte` (`SoIcon`) | icons by name |
| `../runtime/util.js` | `has(value)` (is a resolved value worth showing), `tabKey`, `stepItem`, `activeItem`, `richList` and the other small helpers |
| `../runtime/visitor-text.js` | words the visitor reads that the site translates ("Close", "Next") |
| `../runtime/shop.svelte.js` | the Shopify store, for `shop.*` components only: `productGrid`, `productCard`, `productDetails`, `collectionList` and `productSearch` read it, `gridAround` and `productAround` give a block the section it is in, and `productHref`, `collectionHref` and `picture` draw what they return. Each is called as the component starts |
| `../runtime/Shop*.svelte` | the pieces the `shop.*` components share (`ShopCard`, `ShopNote`, `ShopGallery`, `ShopOptions`, `ShopPrice`, `ShopPurchase`, `ShopFilters`, `ShopDescription`, `ShopHint`): pass a part's class to the prop named for the element (`imageClass={so_o?.image}`). `ShopDescription` is the only way a merchant's HTML is shown |

**State.** Interactive state is `$state` in the component. Content the state hides gets the `so-state-off` class
rather than being removed, so it still prints and still shows when scripts don't run (the theme hides it while they
do). Keyboard behaviour follows the WAI-ARIA pattern for the widget (tabs, disclosure, carousel).

**Markup.** Semantic elements first (`section`, `h1`–`h6` from `headingLevel`, `ul`/`ol`, `dl`, `table`,
`details`/`summary`, `figure`). Lists render with `{#each items as item (item.id)}`. Empty values render nothing (`{#if
has(x)}`), never an empty wrapper. Unique IDs come from `$props.id()`.

## Say what Make it my own can do

Make it my own has the assistant rebuild a section as a managed design the owner can edit without Developer mode.
Studio offers it only where someone has read the section's code and found that a managed design can keep what it does
(`studio/docs/themes.md`, "Make it my own"). The manifest's `rebuildReview` records that verdict:

```json
"rebuildReview": {
	"implementation": "5f0c…64 hex characters…",
	"refused": "copies the selected install command, which a design of your own can’t reproduce."
}
```

`implementation` is the hash of what was read: the Svelte, its CSS and the rest of the manifest. Leave `refused` out to
offer the section. Otherwise it is one sentence of at most 200 characters that follows the section's name in the app,
so it starts in lower case and says what visitors or the owner would lose.

Read every option, since the owner may choose any of them. A managed design has elements, text, pictures, links, lists
shown by a repeat, slots, options, styles for each size and state, conditions on a property, an item's field or its own
state, tabs, steps or a switch with the one it starts on, `details` a visitor opens, and a button that copies words
written into the design, not a bound field. It has no script. Refuse a section for what its code does, not for how it
looks: something timed or measured, a search, a copy button for a bound field, a visitor's own choices, words split or
grouped as they are shown, or anything worked out from the list's items (groups, totals, an arrangement set by the
pictures' shapes). Give the reason this section has, not one another theme's section of the same ID gives.

These are no reason to refuse:

- A detail that varies with the list, such as a column count or a rule.
- A fallback that only fills in what an owner left out (a phone picture described by the main one).
- Keeping a time range in order in right-to-left text, which a design does only in rich text: Studio offers
  Foundation's `features.grid` and six more that do it.
- Structured data for search engines, which Studio writes for Foundation's sections alone ([Studio gaps](studio-gaps.md)).

A shared header or footer, a form, a store section, a block, a player and a list of the site's pages or posts are
excluded already, and a section with `dependencies` can't be reviewed: they take no declaration. For the rest, once the
section is finished, list where each one stands, then name a component to print the line to paste:

```sh
npm run build:fast -- --only <theme>
npm run check:rebuild -- dist/packs/<theme>
npm run check:rebuild -- dist/packs/<theme> <componentId>
```

Declare it last. Any later change to the Svelte, its spacing included, or to the properties, parts, slots, options,
outline or other declarations makes the review stale, and Studio stops offering the section. The name, description, tags,
icon and examples can change freely. `tests/rebuild-review.test.ts`, `tests/ship-readiness.test.ts` and `npm run sopack`
refuse a stale one and print the new hash: read the section again before pasting it. The first of them lists the themes
whose every section has a verdict, and what each is.

## Follow a change through a real component

Start at what the owner can change. Locate its declaration, the code that reads it, the element that
paints it and the evidence that the change survives a second edit. Two useful examples follow.

### A tab that moves

Open [Rondo's contract](../themes/rondo/components/tabs.showcase/component.json),
[the component](../themes/rondo/components/tabs.showcase/TabsShowcase.svelte) and
[the cases](../themes/rondo/components/tabs.showcase/fixtures.json) together.

- The owner supplies the `tabs` list and `initialTab`. The visitor's choice is `$state(null)` until a
  click sets `chosen` to a **tab ID**. An array position would silently pick a different item after a move.
- `panels` derives from the visible entries. `activeItem` resolves the choice against them, with the
  one-based initial setting converted to a zero-based index. One panel needs no switcher. The editor
  still exposes empty material the owner needs to fill.
- A control and panel share the component's `uid` and an item key. Inspect `aria-controls`,
  `aria-selected`, `tabindex`, the keyboard helper, the panel's label and `so-state-off` together.
  The same ID selects the per-item override from `so_oi`.

Choose the second tab, move it, delete it and remove the last picture. Put two copies on a page.
Check which item is open, where focus goes, whether the right item's styles moved and what happens
without scripting. A picture of the initially selected state covers just the first frame.

### A picture that changes shape

In [Mullion's split hero](../themes/mullion/components/hero.split/HeroSplit.svelte) follow the
`media` part through the [manifest](../themes/mullion/components/hero.split/component.json) to the
main `SoImage`. The image receives the placement's `so_eager`, responsive `sizes`, `so_px?.media` for
the moving frame and the `so_o?.media` class. A secondary detail has its own frame and size calculation.
Read the actual grid and crop beside `cropped(...)`. When a landscape is covering a tall opening the
source width needed can exceed the width of its box. Use [the sizing exercise](IMAGES.md#choose-the-crop) to check
which file the browser selects. Change the crop and the owner override separately, then reset each.

## Write a fixture that would catch the regression

The [capture project](../scripts/capture-project.ts) adds `default` and `<axis>-<option>` for every
non-default option in isolation. Reserve those names. Use unique filenames even ignoring case,
starting with a letter or digit and using only letters, digits, dots, underscores and hyphens.
Add combinations where two individually sensible settings could collide. For example this additional
[Foundation split](../themes/foundation/components/hero.split/fixtures.json) case pairs a wide
translated heading with a mirrored layout, another tone and a neighbouring section.

```json
{
  "workshop-wide-title": {
    "lang": "de",
    "props": {
      "eyebrow": "Druckwerkstatt",
      "heading": "Zweifarbiger Siebdruck für Anfängerinnen und Anfänger am Donnerstagabend",
      "lead": "Papier und Farben sind im Kurspreis enthalten."
    },
    "variants": { "layout": "media-start", "tone": "inverse" },
    "after": [{ "component": "content.text", "variants": { "tone": "muted" } }]
  }
}
```

Use `variants` in fixtures and `variant` in [a DSL placement](CONTENT.md#placing-components).
Add `slots` for nested placements and `overrides` for the actual part and breakpoint the inspector
writes. For image references use a source-theme media ID. The same fixture on a different host still
supplies the source theme's components and pictures. The host supplies the typography, grid and
shared styles. Compare at 360, 768 and 1280, then [perform the edit](STUDIO.md#agents-driving-the-editor).

## Tables

A table property (`"type": "table"`) arrives as `{ columns: [{ id, label, align? }], rows: [{ id, cells: { [columnId]:
spans } }] }`, each cell a line of spans (`{ text, strong?, em?, link? }`) whose links Studio has already resolved.
Draw it with the runtime's `SoTable`, never with markup of the component's own: the helper gives every column heading
`scope="col"` (and the first column `scope="row"` with `rowHeaders`), scrolls a wide table inside a focusable region
named by its caption (else `label`, else the site's word for a table), keeps figures readable on right-to-left pages,
pins row headings while the other columns scroll, and prints every column on the sheet.

```svelte
<SoTable {table} {caption} {rowHeaders} tableClass={so_o?.table} columnHeadClass={so_o?.columnHead} rowHeadClass={so_o?.rowHead} cellClass={so_o?.cell} />
```

- **Props.** `table`, `caption` (shown above the table; leave it empty where a heading beside the table names it),
  `label` (names the region when there is no caption), `rowHeaders`, and `class`, which goes on the scrolling region.
- **Parts.** `tableClass`, `columnHeadClass`, `rowHeadClass` and `cellClass` give a part's class to the table, every
  column heading, every row heading and every other cell. Declare those parts in the manifest and pass `so_o?.<partId>`
  to them, as `block.table` does. A part's styles then win over the helper's own, pinned row headings included.
- **Its look.** The helper reads custom properties the component sets on its own elements:
  `--so-table-cell-padding-block` and `--so-table-cell-padding-inline` (a cell's padding; `block.table`'s Compact
  sets them from the space tokens), `--so-table-pin-fill` and `--so-table-pin-text` (the pinned row headings' ground
  and text). The theme's stylesheet sets the pin fill to a soft, dark or brand ground's own colour; a component that
  paints a ground of its own sets it to match, as Data table does for its tones.
- **Shown to visitors in full.** Mark the table property `"published": true` in the manifest, so search, checks and
  the site's Markdown read every cell of it as page content.
- **In a design.** `block.table` is the table a managed design places: an element with no heading, band or padding of
  its own. The design binds its whole table to one of its own properties (`"table": { "$prop": "rates" }`), supplies
  the heading, layout and spacing around it, and styles the table's parts through the placement's overrides.

## What the canvas lets an owner drag

Studio's canvas puts handles on the selected part: padding and margin edges, gap bars, width and height edges, an
aspect-ratio corner, column spans. On a code component, a part's `styleControls` decide which it gets:

- **The section's `root`** gets a handle for every control it declares that has one.
- **Every other part** gets one for each size control it declares (`width`, `maxWidth`, `height`, `minHeight`,
  `aspectRatio`, `columnStart`, `columnSpan`, `rowSpan`) and each spacing control (`paddingBlock`, `paddingInline`,
  `marginBlockStart`, `marginBlockEnd`, `gap`, `rowGap`, `columnGap`): `paddingInline` alone gives only the inline
  padding edges, `rowGap` only the row gap bars, `gap` both. A part that declares none gets none, and the Inspector
  offers every declared control either way (Studio's `docs/themes.md`, "Canvas handles on a section's parts").

A declared control makes a handle possible; the canvas still draws it only where the element's box gives it something
to hold: a gap bar needs two items side by side or stacked, a span a grid around the item.

So declaring a control is offering a handle. Offer what an owner would plausibly reach for, on the element where it
means something:

- **Section roots:** `paddingBlock` and `minHeight`. A root lays its content out so that a taller minimum height
  centres it (`align-content: center` on a block root, the matching alignment on a flex or grid one), and does nothing
  until there is spare room.
- **Containers and measures:** `maxWidth` on an inner container that has a maximum width, and on headings, leads and
  body text with a measure. In a centred layout, a narrower one stays centred (`margin-inline: auto`).
- **Pictures:** `aspectRatio` on the part whose box is the shape, with the picture inside filling it (`object-fit:
  cover`, or `aspect-ratio: inherit` from a figure, as the split hero does). `SoImage` puts its class on the `<img>`, or
  on the frame around it, so a ratio there works only where nothing pins its height. `width` or `height` where the size
  is the point: a portrait, an avatar, a logo.
- **Spacing:** `paddingBlock` and `paddingInline` on buttons (with `minHeight`), cards, panels, callouts and padded
  rows; `gap`, `rowGap` or `columnGap` on stacks, button rows, lists and card grids, which are flex or grid at every size
  the gap matters. Padding goes on the element that is padded (a card's body when its picture runs to the edges). No
  gap on cards joined by negative-margin hairlines, which a gap pulls apart, and only `columnGap` on a grid whose items
  lay their rows on it (`grid-template-rows: subgrid`): its row gap opens inside every item, whatever row gap the item
  sets.
- **Spans:** `rowSpan` on the items of a grid where a taller item lands sensibly (a bento's cards). Not
  `columnSpan` on the items of a component's own grid: the owner's span is capped only at the site grid's column
  count, so a span of three on a grid of two columns at tablet width adds a column of its own and pulls every track
  out of line. Never a span on flex items or a one-column stack.
- **The site grid's gutter:** a container whose columns are the site's grid, a `--so-grid-gutter` apart, keeps that
  column gap so its edges meet the sections around it. Offer `rowGap` there, never `gap` or `columnGap`.

Add a part where an element worth dragging is not one yet (a button row, a card grid, a card, a picture's frame), and
put it on an existing element rather than a new wrapper. Every control must show when set: the component's own rule
for that property weighs one class (Styles, above), so the owner's wins; a gap is on a flex or grid element; a span on
a grid item; a ratio on a box whose height nothing pins. With nothing set, the component renders as it did. Check it
with a fixture's `overrides` (the placement's own styles by part, `scripts/capture.ts`) and look at the capture.
`tests/style-controls.test.ts` (`shared/style-controls-check.ts`) holds every theme's gap controls to the layouts
above.

### Splits: a part's own variable, and the divider bound to it

Two parts side by side whose widths are one value (a hero's copy beside its picture, a split layout's two columns) are
a **split**, never a variant axis of set proportions and never a column span on each: two spans add up to more than
the grid once either is dragged, and the second wraps onto a row of its own. The value is a variable of the part that
lays the two out, named by an ID for its meaning and read through a CSS custom property of the component's own, and a
top-level `handles` entry draws a divider between them on the canvas:

```json
"parts": {
  "container": {
    "nodeId": "container",
    "label": "Container",
    "styleControls": ["maxWidth", "rowGap", "align"],
    "variables": {
      "copyShare": {
        "css": "--hero-split",
        "kind": "number",
        "label": "Copy width",
        "description": "How many of twelve columns the copy takes beside the picture, from desktop up; the picture takes the rest.",
        "min": 4, "max": 8, "step": 1, "default": 5,
        "presets": [{ "value": 6, "label": "Equal" }, { "value": 7, "label": "Wide copy" }]
      }
    }
  }
},
"handles": [
  { "kind": "split", "label": "Copy and picture", "part": "container", "variable": "copyShare", "between": ["content", "figure"],
    "of": 12, "sizing": "tracks" }
]
```

- **The variable's ID** names what it means in this component (`copyShare`, `headingShare`, `primaryShare`), in lower
  camel case and once among the component's parts: two components with the same layout but a different meaning (a
  hero's copy beside its picture, a hero's heading beside its copy) take different IDs. A placement stores it under
  `var:<id>`, like any style of the part, by size (`{ "container": { "base": { "var:copyShare": 8 } } }`), so its
  `css`, the custom property it reaches the stylesheet through (`--<block>-<name>`, never `--so-*` or `--_*`), can be
  renamed without touching a site. For a split it is a whole number of the parts its handle's `of` counts: twelfths, or
  tenths where the layout's own proportion is tenths (two fifths is 4 of 10). Its `min` and `max` are the range that
  still lays out well (a heading still fits its column), its presets the proportions worth naming, each labelled by
  what it looks like, never in an order a mirrored layout reverses ("Wide picture", "Equal"); it reaches the component
  in the part's class, so it is never a prop.
- **Its default is set on the part's own class**, outside any media query (`.hero__inner { --hero-split: 5; }`), so the
  owner's class, one heavier, wins. The Inspector and keyboard both start at that default. Keep it the same across
  variants and breakpoints. Give a kit its own starting split through a placement override such as
  `overrides: { card: { base: { 'var:pictureShare': 4 } } }`. The stylesheet reads it (`var(--hero-split)`), never through a fallback alone;
  Studio refuses a variable it never reads.
- **`sizing` says how the split sizes its parts**, and the CSS does exactly that, since the canvas draws the divider
  and reads a drag by the same rule. `tracks`: the part is a grid and `between[0]` covers its first
  `k = clamp(round(cols * value / of), 1, cols - 1)` tracks from its outer side (CSS `round()`, ties up), `cols` being
  the grid's track count, the divider on the gutter at track line `k`. `space`: the two share the part's width after
  the gap between them, `between[0]` taking `value / of` of it exactly, so neither side's padding or content may push
  it off its share (`min-width: 0` on both, and a fixed basis for a side with padding beside one without).
  Foundation's splits are `of: 12`, or `of: 10` where the proportion they replaced is tenths: content.steps, whose
  heading takes two fifths, which no whole number of twelfths is. A `tracks` split is always of 12, as the grid is.
- **The share is `between[0]`'s**, counted from its outer edge, so the divider reads the same in a mirrored layout and
  right to left. A layout that puts the other part first moves `between[0]`'s columns in CSS, never the declaration.
- **`between` are two parts the variable's part lays out.** The variable belongs on their nearest enclosing part in
  the markup. All three must be parts other than `root` and appear once, outside any repeated list. Where the section
  itself lays the two out, put the layout on an inner container and attach the variable there. Neither side declares `columnSpan` or
  `columnStart`. Each fills the box its share gives it, since the canvas places the divider from their edges: neither
  offers `width`, `minWidth` or `maxWidth`, and a reading measure goes on a part inside it (a heading, the text, an
  inner column). A variable with no handle (one share for every row of a list, say) is still offered in the
  Inspector.
- **On the site grid** (`tracks`), scale the share of twelve to the site's column count and round it once to whole
  columns, never all of them, so the named part keeps its columns on either side, as every Foundation split on the
  grid does:

```css
@media (min-width: 1024px) {
  .hero__inner {
    --hero-columns: max(2, var(--so-grid-columns));
    --hero-span: round(max(1, min(var(--hero-columns) - 1, var(--hero-columns) * var(--hero-split) / 12)), 1);
    --hero-line: calc(var(--hero-span) + 1);
    display: grid;
    grid-template-columns: repeat(var(--hero-columns), minmax(0, 1fr));
    column-gap: var(--so-grid-gutter);
  }
  .hero__content { grid-row: 1; grid-column: 1 / var(--hero-line); }
  .hero__figure { grid-row: 1; grid-column: var(--hero-line) / -1; }
  /* The picture first: the copy keeps its columns, at the end. */
  :where(.hero--layout-media-start) .hero__inner { --hero-line: calc(var(--hero-columns) - var(--hero-span) + 1); }
  :where(.hero--layout-media-start) .hero__content { grid-column: var(--hero-line) / -1; }
  :where(.hero--layout-media-start) .hero__figure { grid-column: 1 / var(--hero-line); }
}
```

A split that is not on the site grid (a heading rail beside its text, a picture beside a card's text) is `space`: it
divides what its gap leaves, as a flex row of two, `flex: var(--faq-split) 1 0` and `flex: calc(12 - var(--faq-split)) 1 0`
with `min-width: 0` on each, which mirrors by reordering, each part keeping its share. Where a side takes padding (a
card's text), its share is no longer exact that way: give the other side a fixed basis,
`flex: 0 0 calc((100% - <gap>) * var(--featured-split) / 12)`, and the padded side `flex: 1 1 0`, as blog.featured does.
Where a grid must keep a column for a missing first part, a first track of
`calc((100% - <gap>) * var(--text-split) / 12)` beside `minmax(0, 1fr)`. Either way the gap across the split is the
layout's own: the part offers `rowGap` (the space between the two stacked), never `gap` or `columnGap`, and each side
drops any reading cap of its own where they sit side by side. A default that is a whole number of the parts `of`
counts renders exactly as the fractions it replaces; with `of: 10`, the calculations above divide by 10.

The divider shows only where the two sit side by side; stacked, the value waits for the next width that sets them
beside each other. Review fixtures set it through `overrides` (`{ "container": { "base": { "var:copyShare": 8 } } }`),
one case at each end of its range. `tests/style-controls.test.ts` holds each variable's custom property to its default
on the part's class and its reader, and each split to its parts and to a layout its `sizing` can describe.

## Portability: the theme contract

A site can place a component from any installed theme, so a component renders on a site whose theme is not its own.
It relies on its site's theme only for what every theme provides (`shared/core-contract.ts`):

- **Core tokens** in `CORE_TOKEN_IDS` include the site grid's `grid.columns` and `grid.gutter`. Read
  them freely without a fallback. `grid.columns` is the desktop column count, a bare number for `repeat()` or
  `calc()`; a section that lays out on it narrows it on tablet and phone itself. `grid.gutter` is the space between
  grid columns, not the page's edge margin (`container.gutter`).
- **Core classes** (`CORE_CLASSES`): `so-section`, `so-surface`, `so-btn` and its appearances, `so-link`,
  `so-plain-link`, `so-rich*`, `so-state-off`, `so-visually-hidden`, `so-choice-*`, `so-tablist`, `so-filter*`, the
  `so-form*` and `so-header*` hooks, and the classes the runtime helpers draw. Every theme's base stylesheet styles
  them all.
- **Anything else** a component reads from the theme it reads with a fallback (`var(--so-surface-ink,
  var(--so-color-brand))`) or sets itself (`--so-form-edge: …` in its own rules). It never depends on a class only its
  own theme's stylesheet styles, and its manifest refers to no token outside the core.

`tests/portability.test.ts` checks every component of every theme against this. A theme that needs a token the core
lacks keeps it to its own base stylesheet, or its components read it with a fallback.

## Where the components came from

Early Foundation components were generated from Studio's managed definitions and rewritten by hand
with the rendering checked pixel for pixel against the original
(`scripts/shoot-showcase.mjs`, `scripts/compare-shots.mjs`). Use the same check for any change that should not move
anything.
