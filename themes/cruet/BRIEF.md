# Cruet: brief

Cruet is a theme for food businesses: restaurants, cafés and bakeries, caterers and food trucks. It is a well-designed
printed menu translated into a usable website. A visitor learns what is served, senses the atmosphere, reads a real menu
and finds where, when and how to act (visit, reserve, enquire) without hunting through decoration.

Spec: the supplied Table specification (working name Table, id `table`); the real name is **Cruet**, id `cruet`. The
author gates below were pre-authorised by that specification and are recorded as approved by it.

## Audience

Independent food businesses and the people who find them on a phone: someone deciding where to eat tonight, a regular
checking today's hours, an office manager asking a caterer for a quote, a person looking for the truck. Owners are not
designers; they edit prices, hours and stops, and never need to touch layout.

## Mood

Appetising, confident and quick to scan. The page opens the way a good menu does: one large line of type, one dish you
want to eat, and what you need to act. The restraint of an editorial menu, not the costume of a rustic restaurant. No
chalkboards, wood, script faces, gold-on-black or filters.

## The signature: the opening and its strip

A home page opens on a full ground of the look's own colour, from the header down (`color.opening` and its inks), set
apart from the paper the rest of the page is printed on. Past Home, each page opens in the way its subject asks for (see
Kits), never all of one site on one title band. A home page sets a display heading against one large picture that says
what the place is: a forkful, the morning's bread, a laid table, the truck. The restaurant and the bakery add the
**service strip**, a ruled band with two or three facts (hours, address, phone) and the page's actions. Where the
picture is a dish, its name runs to its price on a **dotted leader**, as it does in the menus on the home pages below.

## Materials

- **Faces.** Source Sans 3 for reading, labels and buttons in every look. The display face belongs to the look: Fraunces
  (Cruet default, and at its heaviest in Neighbourhood Bakery), EB Garamond (Evening Service, Garden Party) and
  Bricolage Grotesque (Street Corner).
- **Colour.** A paper ground and warm ink, with one strong opening colour, one strip colour and one brand colour for
  actions per look (see Variations). Dark bands are `color.inverse`. `color.olive` is an ornament for small marks, never
  an action. The theme's own tokens are always read with a fallback to a core token.
- **Surfaces.** Flat paper. Panels are `color.surface` with a one-pixel keyline just inside the edge, like a printed
  card. No grain, no texture, and only a faint shadow under the menu sheet.
- **Rules.** The signature: a **masthead rule** (a 2 px ink line over a 1 px hairline, like a printed masthead) under
  the header and over the page's key heads only (the hero, a page title, the menu, the visiting facts, the week's
  stops, the footer; ordinary section heads go without, so the rule keeps its weight), and **dotted hairlines** between menu rows and list entries.
- **Shape.** Corners belong to the look, from square to a few pixels; buttons are modest rectangles, never pills.
- **Imagery.** Close, natural-light food and the hands that serve it. `space.mat` decides how a picture is framed: a paper
  mat in Cruet default and Evening Service, bare edges in the others. Galleries can lead with one large picture.
  Never text over a busy dish; words stand on their own ground beside or below it.
- **Motion.** 140 to 200 ms colour and fade transitions only. No parallax, no autoplay, no rotating offers, nothing
  animated on prices. Reduced motion and `so_editing` honoured.
- **Voice.** Specific and warm: "See the lunch menu", "Find us this week", "Tell us about your event". No awards, "best
  in town", dietary guarantees or invented customers.

## Research record (Ask Google, December 2026) and what was adopted

| Finding | Decision |
| --- | --- |
| Responsive HTML text menus are the standard; PDF-only menus are the commonest failure. | Menus are text (`pricing.menu`), headed by anchored category chips; no menu is ever a picture. |
| First screen answers what, where, when, how to act; a real food photo, a menu link and one reserve/order button. | Every kit's first screen has a menu route, one primary action and the visit facts (the service strip). |
| Hours, address, click-to-call and directions belong at the top and in the footer, as text, with explicit "Closed". | `visit.strip` and the hours list carry address, today's supplied hours and a call or directions action as text; closed days are written out; no map is needed. |
| Static sites cannot show "open now"; omit it rather than serve it stale. | No live badge; the timezone and an update note sit beside hours and stops. |
| Dotted leaders and right-aligned prices can invite price shopping, and are also what makes a menu read as a menu. | Leaders are used on purpose, as Cruet's signature; the column is kept narrow so name and price read as one unit, and a set menu carries no leader. |
| Dietary labels must be text, not colour or icon alone. | Badges are visible words from the owner's Badges field; seed labels are plainly illustrative and never inferred. |
| Sticky action bars must not hide content or focus (WCAG 2.4.11), targets 44 px. | No fixed bar. The header's one action and the strip's actions stay in flow; `scroll-margin` already clears the sticky header. |
| Warm neutral paper, terracotta and olive read contemporary when tonal and restrained; avoid gold-on-black and rustic textures. | Palette above; no textures; Evening Service is a warm brown, not black and gold. |
| Café and bakery: menu-board homepage, today's hours first, "baked today" realism, date-first advance-order enquiry with notice periods. | Café home leads with name, hours and a day's offer note; the enquiry form asks the pickup date first and states the notice period. |
| Caterers: dedicated event pages, live HTML sample menus with ranges not rigid price columns, a 3 to 4 step process, a single-column quote form of 6 to 8 grouped fields, defer contact fields. | Event types are a collection with their own pages; sample menus are text; process uses `content.steps`; the brief form is grouped, date and guests before contact. |
| Food trucks: where-today hero, plain-text list schedule beats a map, say so when closed, state weather and cancellation, hire enquiry asks event, date, location, guests up front. | The home page opens on the week itself (every usual stop, its time and its street, in the first screen); stops are a text schedule that becomes date and place cards on a phone; an empty schedule has a deliberate fallback with a way to ask. |

Rejected: video or carousel heroes, "open now" widgets, embedded Instagram walls, review stars and any proof the
owner has not supplied.

## How Cruet differs (the differentiation owner is Cruet)

- **Foundation** (Fraunces/Inter, split hero, bento, pills, large testimonial): Cruet uses a masthead-led hero over a
  visit strip, menu rows as its core pattern, near-square controls and denser menu reading; it has no bento rhythm and no
  oversized testimonial. Same display face, different structure and body face.
- **Gallery** (image-led, almost invisible interface): in Cruet the menu, hours and next action keep persistent
  prominence; pictures build appetite but never displace the practical information; the first two screens are never a
  photo grid.
- **Haven** (soft rectangles, practitioners, care, appointments): Cruet has stronger culinary display, small material
  details (rules, olive marks), physical food and place context and 2 to 6 px geometry; no portrait-led storytelling and no
  generic appointment call to action.

## Moves by family

- **shell**: a culinary masthead header: the business name in the display face, menu and visit links, one rust action,
  the masthead rule beneath; a footer that signs off in each kit's way (Juniper Table's columns hang from the double rule,
  Morning Crumb's is centred like its sign, Gather Catering's is headed paper with large contact details, Rolling Ember's
  sets its name across the page on mustard). Below desktop
  the menu button is three rules (named Menu for screen readers only): on a food site a worded "Menu" button reads as
  the way to the dishes. The action is outlined and marked current on its own page, and its page stays out of the
  menus, so the header never offers the same page twice.
- **hero**: `hero.split` sets the copy beside a picture; its `masthead` layout is a restaurant's front page, the display
  heading stacked against a tall dish with the dish's name and price under it, and its `serving` layout runs a tall
  picture to the window's edge with the links as large menu lines beside the words. Its `banquet` layout lays one table across the
  whole opening, seen from above, dishes coming in from every edge and the words on the bare cloth in the middle. Its `forkful` layout brings a fork in from the window's edge with the dish wound
  round it, the heading in the clear space under its handle. Its `tablecloth` layout sets the words on
  the bare part of one wide picture that fades into the page's ground. `hero.screenshot` is a wide picture under
  a centred masthead, or above its words with the `picture-first` layout; `hero.centered` is the name and the day's offer
  between rules. The first two take `facts`, which draw the service strip and move the actions into it. Without a
  picture a hero keeps no empty side.
- **visit** (new, `visit.strip`): address, hours and the next action in three columns divided by dotted rules, further down
  the page, where the full week belongs; a `stop` layout makes the date and place the headline for a truck, and a `bag` layout
  prints a bakery's orders on a paper bag, a loaf in its window and the address on its fold, and a `counter` layout writes the
  address and hours on the front of a bakery counter whose low end carries the way in, and a `linen` layout lets the cloth of a place being
  laid run on down the page with a restaurant's hours and invitation on it.
- **intro**: a page title in fourteen layouts: ruled (eyebrow, title, double rule), a centred title page, beside a picture
  at either side, a wide picture over a title band or with the title stepped into it, a poster with its facts in the
  strip, and a counter board with the facts ruled off at the end. Facts are set in menu type.
  Its `hatch` layout frames the picture as a truck's opening: the lifted door over it, the counter along its foot. Its `rear`
  layout is the truck from behind: the phone and email painted on it, the links its two doors, its `mirror` layout shows the occasion in the truck's wing mirror, and its `corner` layout paints an address on the building. `table` sets the title on the cloth of a table seen from above, and `chair` lets one empty chair out of the picture onto the page. `content.schedule`'s `stops` stands the truck on its week, streets first; `visit.strip`'s `stall` walks past the flowers to the door.
- **features / content**: dishes and products as open columns on dotted verticals, no cards (in a pictured set, an
  entry without a picture keeps its place with a paper panel and an olive diamond); alternating rows with 4:3
  pictures on mats, which without a picture become ruled steps (the numeral and title at the start, the text
  beside them); story sections, which without one become a spread (heading and text at the start, the note, points and
  actions beside them across a dotted vertical) or one reading column; `content.media`'s `rail` layout sets a short
  passage without a picture with its heading in a rail and the text and link beside it; its `parking` layout is an empty space between two
  painted lines with the truck parked in it; numbered process steps joined
  by a dotted line. `features.alternating`'s `overnight` layout tells a loaf by its light: the evening in the dark under a thin
  moon, the dough a pale dome coming up out of it, and the day's pictures on the light ground it rises into.
- **gallery**: pictures on paper mats with italic captions; with no pictures at all the section is left off the
  site (its heading stays when it is the page's title), and in a pictured set, an entry without a picture is a paper panel with its caption over a
  printer's ornament. An entry without a picture opens nothing; a gallery with nothing in it draws nothing.
  Its `window` layout sets two pictures as the panes of one window over a sill: Juniper's room by day and after dark.
- **collections**: a type of event shows its picture in the shape of what reaches the guest's hands (a platter, a lunch box, a
  beaded tray, a rimmed plate), chosen by the entry's own field, or cut out (`shelf`): the index stands the four on the shelves of one green dresser, and each entry
  brings its own down onto a sheet with the guests, the service, the notice and the way to ask for a quote. A bakery's notes are
  painted on one pavement board, each with its news written out, so nothing has to be opened to be read.
- **pricing**: `pricing.menu` is the menu: anchored category chips, category headings with a rule, item name, badges and
  price on one reading line, description beneath, two columns on wide screens; plans become set menus and packages.
  Its `spread` layout sets several set menus side by side on one sheet, parted by upright rules. Each kit's own menu
  page has a layout only that kitchen would print: `folio` (two facing pages, the price large in the margin before its
  dish) for the restaurant, `cabinet` (price cards on stands along shelves, two abreast on a phone) for the bakery,
  `suite` (each menu a card on its own stock) for the caterer and `board` (an order board, the prices in one solid
  column) for the truck.
  Its `excerpt` layout is the menu on a home page, a keylined sheet of paper: a few dishes from each menu as the menu prices them, the links into
  each full menu between dotted hairlines under the head, the dishes at the reading measure and an optional 4:3 plate
  beside them (after them on a phone); without a plate, one centred card-width column.
- **content.schedule**: dated rows (day, time, place) that turn into date and place cards on a phone; hours as a list.
  Its `masthead` layout is a truck's opening: a display heading with its supporting text beside it, the masthead
  rule, then one line of the timetable per day (day, time, stop, street), with an optional tall picture beside it and
  the note and actions in the strip; on a phone each day keeps its time on its line, the stop and street under them. Its
  `poster` layout is the week as a street poster: giant days and hours, the street at a second level. All follow the
  component's own width. Its `story` layout tells the stages as large running sentences, each opening in italic.
- **faq**: question list on dotted hairlines in a heading rail, under one ink hairline (the double rule is for key
  heads only).
- **contact**: a plain list of ways to reach us (address, phone, hours) and a grouped form that asks in each business's way: a ruled
  reservation slip, the tag tied to a bakery's bag, its day written largest, an event brief in parts or a poster with answers to tick as tiles. A private room's enquiry is its long table, a chair for each
  guest, those nobody needs drawn empty once the number is written. The line that
  says a form is not connected yet is small print by its button. `media.map` is the address on a nameplate in the service
  colour until a visitor asks for the map, or one line of text (`row`) where the page has already said the address.
- **cta**: an invitation with one action: a panel with a keyline (Juniper Table, Morning Crumb), no panel under the
  masthead rule (Gather Catering), or a band across the window at display size (Rolling Ember).
- **media**: galleries on one ratio with captions beneath; carousels without autoplay; players in a widescreen mat.
- **blog / team / testimonials / stats / logos / tabs**: quiet, ruled, never large quotes; proof areas collapse when empty.
- **block / shop / site / layout**: the same hairlines and rectangles.

## Kits

| Kit id | Name | Audience | Route plan |
| --- | --- | --- | --- |
| `juniper-table` | Juniper Table (restaurant) | independent restaurants | `/` Home; `/menus/`; `/about/`; `/private-dining/`; `/visit/` Location and hours; `/reservations/` |
| `morning-crumb` | Morning Crumb (café and bakery) | neighbourhood cafés and bakeries | `/` Home; `/menu/`; `/our-story/`; `/visit/` Locations and hours; `/orders/` Catering and advance orders |
| `gather-catering` | Gather Catering (caterer) | event and corporate caterers | `/` Home; `/events/` (the event types collection's archive, one detail page each); `/menus/`; `/gallery/`; `/process/`; `/quote/` Request a quote |
| `rolling-ember` | Rolling Ember (food truck) | mobile food businesses | `/` Home; `/menu/`; `/find-us/`; `/event-catering/`; `/about/`; `/contact/` |

Every kit also seeds: Juniper Table, two menus (a four-category dinner menu and a weekend lunch) of 17 dishes, one at
a market price, one signature dish with no picture, 7 opening days and 6 questions; Morning Crumb,
4 menu categories of 14 items, one location, 2 seasonal notes (a collection at `/notes/` with its own pages) and 5
questions; Gather Catering, 4 event types (a structured collection listed at `/events/`), 3 sample menus, 3 service
formats, a gallery told as one lunch, a running order of 4 and 6 questions; Rolling Ember, 10 menu items in 3 categories, 5 stops, 3 event
services, 5 pictures and 5 questions. Rolling Ember's home opens on its week (`content.schedule`, `painted` layout: the title lettered beside the truck itself, the week on paper under its wheels),
its stops are the Stops collection, which Home and Find us both read, so a stop moves or is cancelled once;
and `content.schedule` says "Schedule to be announced", with a way to ask, when it has no stops; `visit.strip`'s
`stop` layout stays for a single next stop.

The four openings differ in composition as well as colour, so no two read as one website:

| Kit | Look | First screen | Below it |
| --- | --- | --- | --- |
| Juniper Table | Cruet default | A forkful: the fork comes in from the window's edge with the pappardelle wound round it, the heading under its handle, the dish and its price below; tomato strip | The menu as a paper sheet beside the fish, the hours and the invitation on the table linen, questions |
| Morning Crumb | Neighbourhood Bakery | Gold; centred header and heading, the facts, then bread across the whole width | A small menu, the bread bag with its order and address, notes |
| Gather Catering | Garden Party | A laid table from above, edge to edge, with the words and three menus to follow on its bare green cloth | The events on a stack of plates, a set menu in three columns on green, the area, questions |
| Rolling Ember | Street Corner | Mustard; a painted sign and the truck standing on the week, beside the hatch; a quiet dark strip | The flatbreads on near-black, a space to park at yours, coming to a stop |

Past Home, every kit carries its own composition:

| Kit | How its pages open |
| --- | --- |
| Juniper Table | Menus, a centred title page over the dinner menu laid open, then lunch on a single leaf; About, a window on the lane by day and after dark; Private dining, one chair pulled out of the picture, then the long table as its form; Visit, the address on the corner of the building, then the week; Reservations, party size, services and the private room beside the table |
| Morning Crumb | Menu, the counter's price cards on their shelves, the bakes first; Our story, the two days of a loaf, from the evening through the night; Visit, past the flower stall to the door; Orders, the boxed cake and bagged loaves over the notice, collection and delivery, then a paper tag on a string as the form |
| Gather Catering | Menus, beside the platters, then three menu cards on three stocks and three ways to serve them, in words; Gallery, a garden lunch in three long pictures; Process, one plate half on steel and half on linen, then four steps told in sentences; Event types, a dresser with a shelf each; Quote, a plum title page, then the brief as a sheet with a tinted margin, the kind of event its title line |
| Rolling Ember | Menu, a red poster over the order board; Contact, the truck from behind with its phone on it; Find us, the truck on its week, streets first; Event catering, the next party in the wing mirror; About, the grill through the hatch |

Every route is either a static kit page or a collection route, never both. No kit simulates a booking, order or
confirmation: reservations and orders go to a real destination the owner connects; the forms are enquiries.

## Variations

| Look | Opening and strip | Display face | Pictures |
| --- | --- | --- | --- |
| Cruet default (the theme's own) | cream, tomato strip | Fraunces | paper mat |
| Evening Service | warm near-black, oxblood strip, apricot actions | EB Garamond | dark mat |
| Neighbourhood Bakery | gold, dark green actions | Fraunces, heavy | bare |
| Garden Party | deep garden green, plum labels on paper | EB Garamond | bare, square |
| Street Corner | dark truck red, mustard strip | Bricolage Grotesque | bare |

Every look sets token values only, keeps the hierarchy and passes every contrast pair. Each kit ships in a look of its
own; Evening Service is there for any of them.

## Trends package (research overlay, December 2026)

Each recommendation of `.tmp/trends/theme-brief.md` and `cross-theme-trends.md`, classified for Cruet. The spec and the
one-way overlap contract still win where they conflict.

| Recommendation | Class | What Cruet does |
| --- | --- | --- |
| A complete culinary identity (masthead, rules, small marks) across the site | Adopt | The masthead rule, dotted hairlines, paper mats and small olive marks are one system; nothing decorative sits inside editable menu text or prices, and removing a mat or mark leaves a composed page. |
| An ingredient illustration or stamped label slot | Defer | Needs a new asset type and licensed art; the olive diamonds and rules carry the personality for now. |
| Text menus as designed content (long names, wrapping prices, owner dietary labels, no image viewer) | Adopt | `pricing.menu` with anchored category links, badges as words, a market-price row in the kit seed and a 90-character dish name in the fixtures. |
| Experience cards with facts that change a decision, booking beside the choice | Adopt | Private dining, advance orders, event types and truck hire each carry a facts list (seats, service, notice, price basis, what we need) beside an honest enquiry; no "Reserve" where no provider flow exists. |
| A mobile practical action bar | Experiment, in-flow chosen | The visit strip and the header action stay in flow; a fixed bar was not adopted (it would need safe-area, focus-obscured and form-visibility handling, and no provider flow exists). |
| A culture-specific editorial voice, no invented provenance | Adopt | Kit copy is specific to the food; the assistant guidance asks for the owner's own details and forbids invented awards, histories and sourcing. |
| Sites organised around occasions and service modes | Adopt | Dining in, private events, advance orders, catering and truck hire are separate routes with plain labels; no mega-menu, no instant-quote slider, no shop hierarchy. |
| A dated, plain-text schedule as the main content for the truck | Adopt, adapted | The week opens the home page, as plain text with place and directions, every stop in the first screen. The demo shows a usual week by weekday, since a fixed date would read as stale; an owner types dates in the day field. Empty weeks say "Schedule to be announced". No "today", "open now" or live location. |
| Editable hours and closures | Adopt | Hours are a list the owner edits; closed days are written out; the visit strip has a holiday and timezone note. |
| A static page cannot be live | Reject-for-this-theme as a claim, adopt as a limit | The `archiveDates` filter runs at build time; the owner's routine is to edit the stops, then rebuild and publish (also in `.tmp/handoff/builder-gaps.md`). |
| A typographic masthead with one small animated accent | Defer | Behind menu, schedule and form quality; motion stays at 140 to 200 ms colour and fade changes. |
| A no-image state for each starter | Adopt | Every kit builds without sample pictures (checked by `tests/content.test.ts`) and reads as a plainer design without them: no empty frame, no bare caption, no opening that ends against its words; and a dish without a picture becomes a numbered typographic entry. |
| Menu and schedule at desktop and phone widths with long content, closed days and an empty week | Adopt | Fixtures for `pricing.menu`, `content.schedule`, `visit.strip` and `block.facts` cover them; captures at 360, 768 and 1280. |

## Components Cruet adds or changes in contract

- New: `visit.strip` (address, hours, one next step; `default`, `stop`, `bag`, `counter`, `stall` and `linen` layouts).
- New: `services.compare` (Comparison list): offers as rows, up to three facts as aligned columns under one set of
  column heads on a wide box, labelled lines on a phone; each name links to its own page when it has one, a link to the
  list of them all closes the head, and the small print and an outlined action close it. Gather Catering's home
  qualifies an event with it (guests, service, notice), its rows and the event entries made from one list: there each
  row is a plate in a stack (`stack`), the number of guests its large line.
- `pricing.menu`: a `showNav` property and `nav` part; layouts `default`, `columns`, `single`, `excerpt`; closing
  links `linkLabel`/`link` and `secondaryLinkLabel`/`secondaryLink` (under the head in the excerpt); an `image` shown
  in the excerpt.
- `hero.split`: a `links` list (practical links under the service note) and `masthead`, `serving`, `tablecloth`, `menu`, `forkful` and `banquet` layouts, the last with a `phoneImage`.
- `intro.page`: `facts` (label, value, link) and an `image`; fourteen layouts and a `page` tone.
- `content.media`: a `rail` layout. `cta.banner`: `ruled` and `band` layouts.
- `content.schedule`: per-stop `actionLabel` and `actionLink`; `emptyText` with its own `emptyActionLabel` and
  `emptyActionLink`; layouts `default`, `masthead` (the week as a page's opening), `painted` (the same under a painted sign, with a cut-out
  `vehicle` standing on the week), `poster`, `stops` and `story`, and a `brand` tone.
- `contact.form`: a per-field `group` heading; layouts `reservation`, `order`, `brief`, `poster` and `table`.
- `shell.footer`: layouts `centered`, `letter` and `poster`, and a `brand` tone.
- `content.media`: a `note` property. `content.steps`: no icon. `logos.strip`: no ticker.
- `hero.screenshot`: layouts `centered` and `split`. `layout.section`: a `menu` width.
- Re-voiced as catering: `pricing.plans`, `pricing.compare`, `pricing.toggle`.

## Progress

- Gate A1 (brief): approved by the supplied specification, 2026-12-11.
- Gate A2 (foundations): approved by the supplied specification, 2026-12-11; sheet in `.tmp/foundations/cruet/`.
- Gate B (showcase and kits): pre-authorised, 2026-12-11.
- Foundations committed 2026-12-11 (`feat(themes): scaffold Cruet with warm menu-paper foundations and brief`).
- Components, content, media and kits built 2026-12-11: 63 components, 20 page layouts, 17 patterns, 4 kits, 3 variations
  (Evening Service ships: all contrast pairs pass and the kit pages read in it), 27 original sample pictures
  (`media/NOTICE.md`).
- Gather Catering's home rebuilt around qualifying an event, 2026-12-11: the event types as a comparison
  (`services.compare`, the 64th component) and a sample set menu in full in place of a blurb.
- Rolling Ember's home rebuilt schedule-first, 2026-12-11: the week as the masthead (`content.schedule`'s `masthead`
  layout) in place of a single next stop, a short proposition beside a dish, the week typed once on Home.
- Juniper Table's home rebuilt around the menu, 2026-12-11: a masthead front page (`hero.split`'s `masthead` layout) with
  hours, address and a call link, then a priced excerpt of both menus (`pricing.menu`'s `excerpt` layout) in place of
  route cards and photo cards, the story in a rail, the visiting facts, the private room, questions and a paper
  closing panel. Morning Crumb's home menu uses the same excerpt.
- Audit cleanup (stage A2), 2026-12-11: no placeholder directions action on any contact list; maps find the place from
  the written address (no sample coordinates); the visit strip's column titles step up to Heading 2 under a page title
  (`labelLevel`) and open on one hairline there; collection entries open on Cruet's printed page title with a
  breadcrumb back to the index, and the kits' archives are ruled lists; closed days written into Rolling Ember's week;
  a phone and email beside every enquiry form; date fields draw their calendar in the field's own ink.
- Openings redrawn, 2026-12-12: every page opens on its look's ground, the service strip, priced dishes on dotted leaders,
  a look for each kit (Garden Party and Street Corner are new), Source Sans 3 for reading, four new pictures.
- Every page and family, 2026-12-12: picture frames follow the look (`space.mat`), galleries lead with one picture,
  set menus side by side, short form fields in pairs, the truck's menu straight after its week.
- Pages past Home, 2026-12-12: each kit's inner pages open and run in their own way, Gather Catering's home moves to the
  act of serving, the truck's stops become a street poster, six new pictures.
- Round 4: every page at four widths, right to left, with a long name and without its pictures; archives open on the
  look's own ground; Gather's gallery is a lunch in order; page layouts carry their own business's words and pictures.
- Round 5, 2026-12-12: Gather Catering opens on a shared lunch on linen, with three new pictures and almost none repeated;
  a form and a footer for each kit; more of the truck's week on a phone's first screen; the map as a nameplate; event
  entries with their facts beside the words; page layouts rebuilt on the same parts; the header keeps one layout on every
  page with reduced motion on.
- Inner pages and openings, 2026-12-13: a menu only each kitchen would print; Juniper Table opens on a forkful and Rolling
  Ember on the truck itself; event types stand on a dresser; an idea for each location page; the bakery's order as a tag.
- Owner edits, 2026-12-21 (#289, after the menu's own in #324): Gather Catering's comparison reads the event types and
  links to each, and its sample menus send a reader to them for numbers and notice; Rolling Ember's week is one
  collection, and its specials name their stop; the Markdown copies carry the featured dish, the counter cards' labels and the comparison's gaps, and leave
  out what an owner clears or hides. Every section is reviewed for Make it my own: 25 offered, 13 kept in code.
