# Purlin: brief

Purlin is a theme for local trades and service businesses: plumbers, electricians, heating and cooling, builders, landscapers, cleaners, garages and groomers. Id `purlin`, MIT-0.

## Design intent

The local trade sign. The first screen says what the business does, where it works and how to reach it, faster and more plainly than a visitor expects, and looks like something fixed to a wall or a van rather than a web page. Everything after it answers what the customer does next.

Signature moves (the things that make a Purlin site recognisable):

1. **One object from the trade is the sign.** Each Home opens on one large picture or drawing of its own trade, and the services hang on it, join it or stand under it: a pipe running to each service (Harbour, `pipes`), hands fitting a socket with the cables coming down the page (Circuit, `wall`), a thermostat dial rising from the foot (Northwind, `rise`), a house going from drawing to brick (Oakline, `stacked`), one garden in four seasons (Fieldline, `columns`), a stroke wiped across a soapy window (Clear Day, `swept`), a car from underneath (Westside, `under`) and a dog half groomed (Paw & Comb, `portrait`). All are layouts of `hero.split`. The headline is short and heavy; it or the line under it names the service and the place. The headline and the object start on a laptop's first screen. On a phone the idea stays, redrawn for the width. Harbour, whose customers have a problem now, makes the call the filled action.
2. **The number is part of the sign.** `shell.header` has six arrangements, and each puts the phone number somewhere a trade would: on a tab of the line above (Harbour) or below the bar (Northwind, Westside), as a block at the end of one bar (Circuit, Clear Day), beside the name on a plate (Oakline), under the name (Fieldline), or beside a centered name (Paw & Comb). On a phone each keeps its own form: a bar across the screen, a line under the bar, a block or a button with the handset, or the number in words. The footer puts the number first again.
3. **One line of the job sheet, wherever a list is not drawn as an object.** A square marker or a squared icon key at the start, a strong name, a line of detail, the action at the end edge, a hairline between rows: the services row, `features.grid` as a list, `blog.posts`, steps, questions, contact lines and prices.
4. **The quotation board.** `cta.banner` is a full-width board of the brand color (or the highlight) that stands on the footer, with the action and the phone number at the end.
5. **Inner pages carry the trade on.** Where a page has a strong idea it opens on an object of its own, and the object does the page's job: the plumber's van doors (`intro.page`, `van`), lit ceiling panels (`panels`), wet-floor signs (`signs`), a garden cut through the ground (`ground`), a fruit tree for the year's work (`content.steps`, `espalier`), an extension built as the page scrolls (`content.steps-media`, `built`). Service areas are a harbour chart, fields from the air, strokes through soap or a wiring map (`contact.areas`). Service pages open on a roller door, a pipe joint or spreading heat (`content.scope`). Every request page has a form drawn for its trade (`contact.form`, `frame`; `kits/request-page.ts`). Quieter pages open on a plain title, or on the people, packages or projects themselves. One strong idea to a page, and no object shared by two kits.

## Type

**Archivo** for headlines, names, labels, buttons and figures, at 640 to 860, with its width as part of each look (62% to 114%, the tokens `container.display-lettering` and `container.label-lettering`). **Source Sans 3** for reading. Neighbourhood sets its headlines in **Libre Franklin**. Phone numbers, steps and prices use tabular figures.

## Color and looks

Own tokens beside the core: `color.sign`, `color.on-sign`, `color.sign-action`, `color.on-sign-action`, `color.sign-mark` (the opening board), `color.sheet`, `color.on-sheet`, `color.sheet-mark` (the services row), `color.call`, `color.on-call` (the phone tab), `color.brand-mark` and `color.on-accent`. Every component reads them with a core token as the fallback. Every pair in `contrast.ts` passes in every look.

| Look | Sign / contrast | Lettering | Kit |
|---|---|---|---|
| Purlin's own | evergreen `#174e40` / amber | condensed, 800 | Harbour Plumbing |
| Workshop | ink `#15182a` / solid amber sheet | more condensed, 820 | Circuit & Co |
| Blue Service | blue `#124a86` / navy sheet | near normal width, 740 | Northwind Heating & Cooling |
| Site Board | concrete `#dcddd7` / orange | condensed capitals, very large | Oakline Build |
| Hedgerow | leaf `#c6dc82` / forest | normal width, 640 | Fieldline Gardens |
| Daylight | lemon `#ffe81f` / deep blue | wide, 760 | Clear Day Cleaning |
| Forecourt | red `#b8241a` / black | extra-condensed capitals, 860 | Westside Workshop |
| Neighbourhood | sandstone `#f3d8ba` / brick (the Home's sign is brick) | Libre Franklin, 750 | Paw & Comb |

No two kits share a look or an opening arrangement, so a row of them reads as eight businesses.

## Shape and rhythm

Corners 0 to 4px (6px in Neighbourhood, up to 14px in Daylight), 1px rules, no shadows on sections, no gradients as decoration: shading only draws an object, such as a pipe or a door. Sections about 80px apart, rows compact and legible. Never two dark sections together except where the whole look is dark.

## Pictures

The job being done, or the thing it is done to: hands, tools, parts, materials, a person at work, or the finished result, as photographs or large cut-outs. Original, fictional, CC0 (`media/NOTICE.md`). Every page works without them: an opening's words take the full width when its picture is gone, a section's words take the half the picture left, and a list of jobs becomes ruled rows.

## Keeping clear of its neighbours

- **Bramwell** (consultancy): Purlin shows a phone number and a job in progress, never credentials or evidence tables.
- **Pavilion** (community): Purlin's top line is area, hours and telephone, not notices or participation.
- **Rondo** (studio): Purlin's large type stays compact and sits on stable rows; no stepped statements or offset color.
- **Stator** (software): people and physical work, never screens or code.
- **Solway** (care): the service sign and the place first, not the consultation or the person.

## Content rules

No invented testimonials, ratings, awards, licences, certifications, insurance, years in business, customer counts, response times, urgent-service claims or prices presented as real. Fictional business names, places and (555-style) phone numbers only. Forms say plainly when they are not connected; a request is never called a booking.

## What an owner can change

Read across all 72 components and the eight kits (#298). An owner can rename, reorder, unlink or remove a service, an area, a photograph or a price, and the page and its Markdown copy (`.md` pages and `llms-full.txt`) say the same afterwards. `tests/purlin-owner-edits.test.ts` makes one such edit on every kit.

- **A name stays when its link goes.** The rows of `hero.split` and `intro.page`, a feature's title, an area, a contact method and the number in `contact.callout` all show as plain words until they have somewhere to go.
- **A page taken off the site stops the export** while a service still links to it. Studio names the service. Clear its link or remove the row.
- **An exception goes beside the choice it affects**, in the detail under a service (`hero.split`, `intro.page`), an area's note (`contact.areas`) or a choice's note (`content.routes`), which sits under that choice's action.
- **A comparison needs both sides.** `media.before-after` works with two photographs, one (the other side's label and description are left out), or none and two descriptions. With no photograph and one description it shows nothing.

Worth telling an owner at handover:

- Fieldline's four season strips and Westside's marks under the car belong to the row's position. Reorder the services and the picture under each one changes with it: choose the photograph to suit.
- With more than six services an opening whose rows are drawn into the picture becomes a plain list under it: Pipe to each service, Fuse board, Car on the lift, Car from below, the columns, Cables behind the plaster and Survey marks. The other openings keep their layout.
- On a phone some drawings leave out the detail under a name: `hero.split` in Services in pictures, Services beside the copy and Car on the lift, and on the first three rows of Car from below (Westside), and `intro.page` in Choices beside with four or more choices. Put a charge or a condition for one of those in the lead or on the service's own page.
- A town, the hours and the phone number are written in several sections. Changing them in Site details leaves the kit's own words where a section names them: search the site for the old ones.

## Make it my own

What each section declares (`rebuildReview`), read against the pinned Studio's `docs/themes.md`. `tests/rebuild-review.test.ts` lists them.

- **Offered, 21:** the centered and screenshot openings, `features.grid`, `features.bento`, `features.alternating`, `content.media`, `content.text`, `content.steps`, `content.scope`, `stats.row`, `testimonials.grid`, `pricing.plans`, the gallery, carousel, map and embed, `cta.banner`, `contact.callout` and the three layouts.
- **Kept in code, 21**, each with its reason in `component.json`. A rebuilt `hero.split` or `intro.page` would lose the fallback from the drawing to a list, or the breadcrumb trail. The others work something out from the list (calendar days, day headings, a table's columns, initials, which tab has something to open) or give a visitor something to operate (the area lookup, the estimate, the tick list, the comparison slider).
- **Never offered by Studio, 30:** the header and footer, forms, shop sections, blocks, players and lists of pages or posts.

Studio reads a declaration only from a signed release, so the offers start with Purlin's next version. A change here to a reviewed section's Svelte or contract ends its review; what an owner writes in a placement does not.
