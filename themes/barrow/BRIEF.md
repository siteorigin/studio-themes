# Barrow: design brief

Gates A1 (brief), A2 (foundations) and B (showcase and kits) are **approved by supplied specification**.

## Intent

Barrow is the contemporary independent shop: the theme for a small retailer with a connected Shopify store. What people
remember is a large product photograph with the beginning of the actual shop joined to it, prices and all. Products,
prices and the way to buy them organise every page; the story comes after.

- **Audience:** small shops selling clothing and accessories, furniture and homeware, skin care, and coffee and packaged
  goods.
- **Mood:** direct, confident, current. The photography is large and the interface around it is flat and quiet.
- **The signature:** a campaign photograph joined, edge to edge, to a shelf of priced merchandise in the first screen. The
  picture shows something the shelf sells. Each product page then opens on the one fact its trade sells by, and each shop
  opens its other pages its own way (Kits, below).
- **Type:** Manrope throughout (650 for headings, close tracking), tabular figures for prices. Warm goods is set in DM
  Sans and Cool goods in Archivo capitals. The other looks keep Manrope and change its weight: 400 and 800.
- **Shape:** flat. Pictures 0 to 4 px at the corners (6 px in Warm goods, 14 px in Fresh goods), no resting shadows, product pictures 4:5 on one
  tonal family of grounds. On a shelf each picture meets the next; only Cool goods sets its products on tiles.
- **Shell:** a 64 px header with the categories beside, after or around the shop's name and a search box that looks like
  one. The footer leads with the name set large, then help with orders, the shop and the company; a long picture can
  run along its top.

## The move in each family

- **Openings** (`hero.split`): beside the picture, on it (Stage), around a wall of products (Wall) or over the first of
  three tall bays (Bays), at a band's, a whole
  screen's or a story's height, with an area for products that sits flush in the composition. One headline, one action.
- **Products** (`shop.product-grid`): columns, a Shelf that runs edge to edge, a Wall of close rows, Tall bays, a pair On
  the picture, or One first, large, with the rest under it. One picture can run across three bays as a shop window. Two
  products in all stand as a pair across the width; a collection of four or fewer drops filters nobody needs.
- **Categories** (`shop.collection-grid`): tabs, a ruled index, a list, plain links, or a store board of large names.
- **Page titles** (`intro.page`): beside a picture (after or before the copy), on it, over a panorama, across the page, or
  in a column with the page's content beside it. Categories sit under the title.
- **Product page** (`shop.product-details`): an opening for each trade (Order on top, Measured, Label, Counter), or the
  gallery beside a buying column. The fact that decides an option stands right over the options; then the facts, and
  delivery, returns and care as rows that open. Under it, the one question that trade gets asked, answered in pictures. A
  sold-out product says so once and offers the nearest thing in stock, or the way back to its category.
- **Guides** (`content.guide`): plain words, a room, a counter or a landscape, chosen by what the guide is about.
- **Contact:** the question the shop is really asked, with an answer before or beside the form. While no form service is
  connected the email address is the form's first button.
- **Reference** (`data.table`, `block.facts`): sizes, materials, ratios and ingredients as plain sheets that fit a phone,
  or a grid marked with discs.

## Keep clear of

Quiet gallery captions, domestic softness, raised interface frames, and a wide picture with a sheet of copy over it.
Those belong to other themes. If a Barrow page has no product, price or way to buy in view, it needs a reason.

## Looks

| Look | Ground and accent | Character |
|---|---|---|
| Barrow default (the theme's own) | white, charcoal, mineral green `#154C42` | 650, 4 px actions, a 2 px shelf |
| Warm goods | sand `#E9D2B9`, brown `#55301D` | DM Sans 550, 8 px controls, wider gutters |
| Fresh goods | mineral blue `#BCDBE4`, deep petrol | weight 400, pill actions |
| Bright goods | roast orange `#F4692B`, espresso | weight 800, square |
| Cool goods | midnight navy `#142944`, ice blue `#B2E5FF` | dark, Archivo 800 capitals, bright denim campaigns (`#1F4F94`) set in from the edge, products on solid tiles with icy prices, 2 px rules |

## Kits

Each is a different shop front in a colour scheme of its own, so that side by side they read as five shops.

| Kit | Look | First screen | Pages |
|---|---|---|---|
| Alder Thread (clothing) | Barrow default | A red scarf blown straight out behind someone in an overshirt, across a charcoal stage, over a shelf five garments wide that starts with the scarf | Home, Shop, 3 collections, 9 products, About, Size and care, Delivery and returns, Search, Contact |
| Form & Grain (furniture) | Warm goods | The title across the page over one shop window: the shelving, the stool and the lamp on one floor against a rust wall, each priced in its own bay | Home, Shop, 3 collections, 10 products, Rooms, Materials and care, About, Delivery and returns, Search, Contact; Guides |
| Kindred Form (skin care) | Fresh goods | A cleanser, a serum and a cream with their ingredients on the labels fill the near half; the copy stands over the same three, priced, in the far half | Home, Shop, 3 collections, 8 products, Routine, Ingredients, About, Delivery and returns, Search, Contact; Guides |
| Ember Parcel (coffee) | Bright goods | Orange over a dark brewing picture, beside a wall of six bags | Home, Shop, 3 collections, 9 products, Brewing, About, Delivery and returns, Search, Contact; Brew guides and Producers |
| Relay Sound (audio) | Cool goods | Over-ear headphones on a morning commute beside four columns of copy, over a midnight shelf six pieces wide | Home, Shop, 3 collections, 9 products, Connections, About, Delivery and returns, Search, Contact; Listening notes |

Past Home each shop keeps a system of its own:

| Kit | Category pages | Product page | Contact |
|---|---|---|---|
| Alder Thread | the title on a dark photograph, then a close grid | Order on top: name, options and cart in one band over the garment; then the piece worn | three common answers, then the form |
| Form & Grain | title and categories in a column beside one large piece and the rest | Measured: one dimension, very large, beside the piece; then every piece on one floor, at one scale | workshop visits, sizes and delivery beside the form |
| Kindred Form | picture and title in halves; Shop opens on the categories | Label: the full ingredient list as the headline; then how much to use | the words on the label, to touch, as the form's first question |
| Ember Parcel | a large title on orange over an edge-to-edge wall; Brewing gear opens on a tool in use | Counter: the tasting notes at display size; then the recipe and the other tastes | how the last cup tasted, with the email address, then a form about an order |
| Relay Sound | breadcrumbs and a title over the categories; Headphones goes on to a comparison of the three pairs | Bench: one connection, very large; then the piece that goes with it | the form, then the questions people bring to the counter |

The index of a collection opens on the campaign ground, then has a layout of its own: tall pictures side by side
(Windows: Form & Grain's guides), a ruled list of titles (Titles: Kindred Form's guides), large titles beside a column of
pictures (Column: Ember Parcel's brew guides), or large stories one to a row (Stories: Ember Parcel's producers).

A site published before its store is connected still has whole pages: a listing says the shop is unavailable and goes on
to the one thing worth knowing about what it sells (which ends every listing with a store too), and a product page keeps
the product's name, picture, facts and answers, with that line where the purchase would be. An empty cart, an empty
search and a wrong address each answer in the shop's own voice.

A page whose pictures have been removed is laid out again from its words: an opening is the title's own height on its
ground, the words start on the page's edge, and a shelf reads as a price list.

Every product page carries its own facts. Every figure in a kit is a sample for the owner to replace, and no kit claims a
rating, a review, a delivery time or a certification.

## Research: adopted and rejected

Ask Google research (generic queries only) and the supplied trends package (`.tmp/trends`).

| Finding | Decision |
|---|---|
| One static hero, one primary action; no carousels | Adopt |
| 4 to 7 plain navigation links, single-row header, Search as a visible action | Adopt; cart count not possible (Studio gap) |
| Uniform 4:5 card crops, minimal metadata, 2 columns on phones | Adopt |
| Filters with counts, a recovery on zero results | Adopt (the runtime's) |
| Exposed size buttons, labelled swatches, struck/dashed sold-out options | Adopt |
| Thumbnail strip on desktop; swipe plus visible controls on phones | Adopt (native gallery) |
| Delivery and returns near the buy button, accordions not tabs | Adopt |
| Dimensions, material, ingredients, origin, roast and grind by brew method shown as plain text | Adopt (`block.facts` on each product page) |
| Expressive campaign near the opening, then a predictable grid (trends 2.1) | Adopt: a campaign joined to the shelf, then a predictable grid |
| Editorial leading to merchandise (trends 2.2) | Adopt: story then product grid patterns, guides collections |
| Product images as evidence, fictional demo media kept replaceable (trends 2.3) | Adopt: all pictures are fictional CC0 and say so in NOTICE.md |
| Honest category structure and removable filters (trends 2.6) | Adopt |
| Material, ingredient and use stories, no claims from mood (trends 2.7) | Adopt: no clinical claims, no certifications |
| Sticky add-to-cart bar | Defer: risk of hiding the option selector; no native support |
| Mega menus, infinite scroll | Reject |
| Subscriptions, AR try-on, quizzes, bundles, AI assistants, visual search | Defer or reject (no supported integration) |
| Fake urgency, countdowns, popups, invented ratings or counts | Reject |
| Mobile compact thumbnail row | Experiment: kept as the native gallery's behaviour; recorded as an assessment, not built |

## State

- 66 components, five looks, five kits, the page layouts and patterns, and the assistant's examples.
- 152 original, fictional CC0 pictures, declared in `media/index.ts`.
- Cool goods is Relay Sound's look; every kit has been drawn in it.

## Make it my own

What each section declares (`rebuildReview`), read against the pinned Studio's `docs/themes.md`:

- **Offered:** `content.text`. It has no slot, so it can't hold a live shelf.
- **Refused, for what the owner or a visitor would lose:** the other 33 sections, each in its own `component.json`. Every
  section that can hold live products is among them, `hero.split`, `hero.centered` and `intro.page` first.
- **Never offered by Studio:** the 32 store, shell, form, block, list and player components. So no copy of a store
  component, with sample prices in it, can be made this way.

`tests/barrow-live-shelf.test.ts` holds this. Two of the refusals wait on Studio, whose switch to the new design says
nothing of what is lost:

- `hero.centered`: a design can declare a slot and show it only under a condition, so the products in it are hidden.
- `cta.banner`: a picture left on the side its layout gives it (after the words when Start-aligned, as in Relay Sound's
  Goes with panels) moves to the other side.

`content.text` has a small case of the second: in Notice, the rule above that the layout turns on is off after the
switch, until the owner turns Rule above on. No kit uses Notice, and the design can draw the line itself.
