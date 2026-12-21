# Waypost

A theme for places people choose to stay in, tour or buy: boutique hotels, holiday rentals, tour operators, estate agents
and property developments. A visitor has to imagine the place and also get the facts that decide a visit, so the theme
leads with one large picture, map, cutaway or plan of the place, the facts beside it, and a deliberate path from overview
to detail to an honest enquiry. A visitor leaves knowing where it is, what it is like, what it holds, and exactly what to
do next.

Licence: MIT-0.

Gates A1 (brief), A2 (foundations) and B (showcase and kits) are recorded as approved by the supplied specification
(`.tmp/spec/spec.md`, S1 instructions); no author was asked. Decisions the specification left open are recorded below.

## Audience

- The sites: a country-house hotel or guest house; one holiday cottage or villa; a small guided-tour operator; an
  independent estate agent; a residential development.
- Their visitors: someone deciding whether a place suits a trip or a move, and what to do next (ask for dates, ask about
  a tour, book a viewing, enquire about a home).
- What the owner types in: a handful of room, tour, property or home records (capacity, beds, duration, price and its
  basis, size, status); arrival and nearby distances; a few good photographs; floorplans where they exist. The theme
  works with a modest photo set and with missing facts (a card without a price shows none).

## Mood

Composed, spacious, practical, architectural, calm. Between Precision and Editorial on DESIGN.md §2: restrained and flat
(hairlines, almost no shadow, one elevated panel), with a sturdy serif display over a plain sans.

Admired: well-edited property and hotel sites that put the building, the facts and the next step on one screen; plan
sheets and architectural drawings. Avoided: luxury-template gold and script, centred everything, glass and gradients,
fake ratings, a full-screen film before the rooms, hover-only information, and Foundation with a landscape photo.

## Materials

- **Faces:** Playfair Display 500 for display, headings and figures; Inter for facts, labels, body and buttons. The
  specification's Cormorant Garamond is not among the fonts Studio ships, and no dependency may be added, so the
  specified fallback (Playfair Display + Inter) is used. Research found Playfair's thin strokes break at small sizes
  and that Cormorant, Playfair and Montserrat now read as template defaults, so: weight 500 only, large sentence-case
  headlines of a line or two, no italic spam, no thin hairline text at small sizes (labels and prices are Inter), and
  Inter caps (`text.eyebrow`) only for short location or section labels.
- **Colour:** the base look is limestone: canvas `#f7f5ef`, ink `#22302f`, a limestone title panel and introduction band
  `#d9d4c7`. Every kit ships in its own scheme, none shared, and each shows in the ground and the large areas of the
  first screen: Coastal (a saturated sea-glass panel `#105767`), Countryside (linen `#ebe1bf` and olive `#384820`),
  Headland (white, pine ink and a lichen key column `#cfd982`), City Residence (a navy bar `#1c3564` over mineral white,
  square and tight) and Slate (a dark blue-grey page `#1e2c35` with limestone lettering). The large areas are Waypost's
  own tokens, each read with a fallback: `color.header*`, `color.panel*` (the title surface), `color.key*` (the list
  column), `color.intro*` (the band an inner page opens on). Font roles never change between looks.
- **Surfaces:** space and hairlines. The title stands on plain ground or a solid surface; nothing casts a shadow. Cards are not boxed: a 3:2 picture over a ruled ledger.
- **Shape:** 2 to 4 px radii, square buttons (`radius.button` = `radius.sm`), 3:2 card pictures, 4:3 detail pictures, a
  2:1 panorama, floorplans at their natural ratio.
- **Motion:** sections fade in at the standard pace (`defaults.motion`); 180 to 260 ms interface state only; no
  parallax, autoplay or scroll scenes; reduced-motion respected.
- **Imagery:** original fictional CC0 pictures generated for each kit (photographs, floorplans and a masterplan),
  all in `media/` with `NOTICE.md`; renderings of the unbuilt development are labelled "Illustrative rendering"; the
  people in the portraits are fictional.
- **Voice:** calm, specific, practical. "A quiet house beside the river"; "Request availability".

## Moves by family

- `shell`: an opaque header in the scheme's own colour, with a brand cell, a bar under the current page and one
  full-height action that stays beside the menu on phones; a dark footer in one block whose columns hang from one rule.
- `hero`: `hero.panorama`, a panorama meeting a solid title surface with no gap (never text on the photograph), which can
  carry the facts that decide a visit and a few linked routes, so each kit's first screen answers where, what, whether
  it fits and what to do. Its layouts: `panel-overlap` (the panel stepped over the picture's lower corner, for
  detail pages), `panel-below` (the title stepping up over a long low picture), `panel-beside` (a full-height panel
  stepping over a tall picture), `index` (the routes as a full-height key column), `homes` (an agent's window: the title
  beside the picture over a row of large homes, each linked, with its price), `sheet` (a ledger of facts beside the picture over a title block, as on a
  drawing sheet), `sequence` (two pictures) and `map` (a drawn map seen whole, its routes numbered in a key beside it); each has its own phone composition. `trip.route` can draw a tour as
  its own map, with the stops numbered on both the map and the list. `hero.inset` lays the plan of one home into
  the corner of its building. `hero.ground` stands its
  title on the same dark ground as its picture, with no edge between them. `hero.town` is a whole town
  cut out on the page with a price standing on each home for sale; with an ordinary photograph, or none, the homes are a row under it. `hero.centered` is a start-aligned
  type-led opening; `hero.split` hangs copy from a rule beside a picture that runs to the page edge;
  `hero.screenshot` is a ruled introduction over a hairline plate.
- `intro`: `intro.page`, a large title with the lead in a side rail, on a band of the scheme's introduction colour, so an
  inner page opens in the site's character too; `key` sets the lead on a column of the key colour and `sheet` puts the
  lead in a ruled line over a title of Home's size. A page about a place opens on `hero.panorama` instead.
- `log`: `blog.posts` with the `log` layout, the newest update large beside its picture and the earlier ones as rows read down
  their dates. `storeys` stacks the updates with the first at the foot, as a building goes up; the `progress-log`
  archive layout opens a development's progress page with it.
- `stay`: `stay.cutaway`, the whole house with its front wall away and each room named under it, walked through sideways on a
  phone, where a button names the next room; `stay.beds`, the beds in each room drawn at one scale; `stay.shelf`, the one
  thing to pack over a shelf of what is already there; `stay.welcome`, a whole place introduced by its one house rule beside a cut-out drawing that hangs from the top of
  the page. Hero `inside` opens an update on a picture taken within the work, where the list shows it from outside.
- `facts`: `facts.band`, a ruled `<dl>` of three to five label-over-value facts, joined to the title surface above it.
- `listing`: `listing.cards`, built to compare: a picture (or, for a home, its whole plan) with its status in words and a
  square mark, title and summary, then up to four labelled facts in fixed columns (a missing value keeps its place;
  a label written on the section wins, else each entry gives its own, as a collection does from its fields' defaults, and a
  fact with neither is not shown),
  a serif price with its basis and a visible cue; one link per entry. `column` stands each entry's facts, price
  and cue on the key colour, unbroken down the end of the page. Cards on the home bands; on the index pages a
  ruled row per entry led by a large picture, with the facts in one band along the picture's foot, so each still reads
  down its column. On a phone the picture runs the full width by default; a list compared on the way to an enquiry (Alder House's and Stonewater's Home lists) sets it beside the name instead (`phonePicture: beside`), with the facts and price under both, and a plan still runs the full width. Without links it shows rooms or areas. A Home list that shows some of a collection ends on a link to the rest.
- `features`, `content`: groups of ruled amenity lists; a rail beside a reading column; a place story with a 4:3 picture;
  numbered steps on one rule; alternating, bento and tabs stay in the same ruled language.
- `trip`, `place`, `area`: an itinerary on a time rail; arrival text on a solid panel, beside its picture or stepped over it; nearby places with distances at the
  end edge.
- `media`, `floorplan`: a large first picture over a ruled 4:3 mosaic, or beside its heading on a panel of colour; plans on a drawing sheet at their natural ratio with
  tabs, caption and a download link.
- `data`, `pricing`: a ruled specification sheet; rate sheets as ruled rows with prices at the end edge.
- `team`, `testimonials`, `logos`, `stats`: large portraits (a pair shares the whole width), passages in a rail, hairline-divided marks that
  never move, figures hung from their own rule.
- `faq`, `blog`, `contact`, `cta`: a heading rail beside a ruled list; dated ruled rows; a ruled list of methods and an
  enquiry form that says what follows; a full-bleed band. A kit's enquiry page is one `contact.form`, each kit in a layout of its
  own: `desk` (a raised form beside the ways in), `panel` (a panel of colour beside the form), `key` (the form first, a key
  column at its end), `direct` (telephone and office large over the form) and `sheet` (three ruled columns). In each the
  phone and email work before the form is connected, and stand in the form's own place until it is.
- `notice`, `booking`: an honest status line (owner, provider or illustrative), and on every detail page a decision line
  under the facts (status, price with its basis, the one action and its note); a dark closing band (or, on short pages, one line joined to the footer) built as the opening is, the title beside the ask, with one action, a ruled row of particulars,
  real `tel:` and `mailto:` links and a note that a request is not a booking.
- `layout`, `block`, `site`, `shop`: token-only and plain on purpose (below).

## Its own components

Added to Foundation's list (none can be done by an existing ID; each is checked by its fixtures and, on Foundation's
site, for portability):

| ID | Job | Closest existing |
|---|---|---|
| `hero.panorama` | location-led opening with a solid title panel | `hero.split`, `hero.centered` |
| `facts.band` | a ruled band of labelled facts | `stats.row`, `block.facts` |
| `listing.cards` | an index of rooms, tours, properties or homes with decision facts and status | `content.pages`, `blog.posts` |
| `trip.itinerary` | ordered steps with time, place and inclusion | `content.schedule`, `content.steps` |
| `place.arrival` | arrival and location in text first | `contact.details`, `media.map` |
| `area.guide` | nearby places with owner-supplied distances | `content.pages`, `features.grid` |
| `floorplan.sheet` | plans at their natural ratio, tabs by level | `media.gallery`, `tabs.showcase` |
| `notice.status` | a slim, honest source-of-information line | `block.callout` |
| `booking.panel` | the end of the journey: one action, details, direct contact, honest note | `cta.banner` |
| `hero.town` | a whole town with a price standing on each home for sale | `hero.panorama` |
| `hero.inset` | a building with the plan of one home laid into its corner | `hero.split` |
| `hero.plans` | floor plans at one scale, a choice away from each other | `floorplan.sheet` |
| `hero.ground` | a title on the same dark ground as its picture | `hero.split` |
| `stay.cutaway` | a whole house cut open, each room named | `hero.split` |
| `stay.beds` | who sleeps where, the beds drawn at one scale | `features.grid` |
| `stay.shelf` | what to bring, over what is already there | `features.grid` |
| `stay.welcome` | a whole place introduced by its one house rule | `hero.split` |
| `listing.room`, `listing.house`, `listing.unit` | a room's, a house's and a new home's own page | `listing.cards` |
| `trip.route` | a tour's own page, its stops numbered on its map | `trip.itinerary` |

## Kits

Each kit file names its route plan; every kit has an explicit one. Collections are structured, with listing pages that
read them (`docs/CONTENT.md`; `.tmp/handoff/builder-gaps.md`, gaps 1, 2, 5). Each index labels the facts its trade
decides on: rooms by Sleeps, Bed and Size; tours by Length, Pace, Start and Suits; properties by Bedrooms, Bathrooms,
Size and Tenure; the development's homes lead with their plans, by Bedrooms, Size and Outside.

Detail pages are composed per kind (`collections/index.ts`), not one template. A room opens on its best seat beside its
facts and rate, then the bedroom in full width (`listing.room`). The cottage record opens on its house rule beside a
drawing, then who sleeps where, what is provided and arriving (`stay.welcome`). A tour opens on its photograph, then its
own map with the stops numbered, the pace, price and what to bring (`trip.route`). A property for sale is a walk through
the house, then its plans (`listing.house`). A home in a development is led by its plan with a detail enlarged, then its
labelled rendering (`listing.unit`). Each entry's practical rows live in one `particulars` list (group, label, detail).

| Kit | Site | Style variation | Routes |
|---|---|---|---|
| `alder-house` | a country-house hotel, 14 rooms | Countryside | `/` · `/rooms/` · `/rooms/<room>/` (4) · `/experiences/` · `/gallery/` · `/location/` · `/book/` |
| `seaward-cottage` | one holiday cottage | Coastal | `/` · `/cottage/` (1 entry) · `/accommodation/` · `/gallery/` · `/amenities/` · `/area-guide/` · `/faqs/` · `/book/` |
| `open-trail` | a guided-tour operator, 5 tours | Headland | `/` · `/tours/` · `/tours/<tour>/` (5) · `/about/` · `/faqs/` · `/contact/` |
| `harbour-hill` | an independent estate agent, 6 properties | City Residence | `/` · `/properties/` · `/properties/<property>/` (6) · `/sell/` · `/team/` · `/contact/` |
| `stonewater` | a waterfront development, 4 home types | Slate | `/` · `/development/` · `/homes/` · `/homes/<home>/` (4) · `/location/` · `/progress/` (3 dated updates) · `/enquire/` |

Alder House is the default kit (`defaults.siteKit`). The kits' conversion page always has the page key `book`, because
the collection layouts send their action to it.

All five businesses are fictional, every price is labelled illustrative or absent, and no testimonial, rating, award,
review count or scarcity appears anywhere. Pages are British in spelling and currency.

### Actions and their fallbacks

| Kit | Visible action | Destination | When nothing is connected |
|---|---|---|---|
| Alder House | Request availability | `/book/` request form | No provider is connected by default. The form says it is a request; an owner with a booking provider points the primary link at it |
| Seaward Cottage | Ask about dates | `/book/` enquiry form | The form says it is not a reservation; no calendar is shown, so none implies availability |
| Open Trail | Ask about this tour / Ask about dates | `/contact/` form with the tour chosen from a list | The form says what happens next (we reply, you decide, we confirm) |
| Harbour & Hill | Request a viewing | `/contact/` form | The form says a viewing request is not an offer |
| Stonewater | Enquire about this home / Request the brochure | `/enquire/` form | The form says it is not a reservation; no brochure file ships, so the brochure is requested |

## How it differs

- **Foundation:** panorama plus facts, not an editorial split with a landscape; stone, linen, sea-glass and slate grounds, not warm paper and
  green; square, not pill; ruled lists, not bento or framed rounded media; a title panel that overlaps a wide picture.
- **Ledger and Bramwell:** the property agent leads with the place, the price basis and the status, not an executive;
  the facts are on the card, not behind a biography.
- **Gallery and Mullion:** photographs help evaluate a place; amenities, plans, itinerary and the enquiry stay visible
  beside them in text, not as tiny captions.
- **Table and Cruet:** the stay, tour or property decision organises the site; food and drink only support the
  destination.

The overlap check is the specification's one-way contract: Waypost owns the distinction, and asks nothing of the others.

## Research adopted and rejected

Gathered with generic design queries before any layout was written.

- **Hotels:** room photography precedes rates (adopted); cards show a scannable spec line (adopted: three facts); a
  persistent booking action (adopted: the header action stays beside the menu on phones); a sticky mobile booking bar
  (rejected for now: it needs space reserved, `scroll-padding-bottom`, safe-area insets and hiding while a consent
  banner is active, and the header action already stays visible); property-specific hero openings (adopted); heavy
  autoplay video (rejected); a hero under half the screen on phones (adopted: aspect ratio, not shrinking).
- **Rentals:** a fact bar that matches the room breakdown exactly (adopted: 5 guests = 2 + 2 + 1, with a table); bed by
  bed arrangements (adopted); grouped amenities (adopted); an area guide with owner-supplied distances only (adopted);
  an enquiry distinguished from a reservation (adopted); trust through host identity and policies, not fake reviews
  (adopted).
- **Tours:** cards with duration, meeting point, pace and group size (adopted); a trip summary then a day-by-day
  itinerary (adopted); inclusions and exclusions separate (adopted); suitability and accessibility stated plainly
  (adopted); a price never as a bare number (adopted: "per person", "illustrative").
- **Agents:** card order image, price, location, type, area, key specs (adopted); status as colour plus text (adopted,
  text and a mark, never colour alone); "Book a viewing" over "Enquire" (adopted); floorplans beside the photographs
  with their labels (adopted); an editorial, architecture-as-brand feel with two typefaces (adopted).
- **Developments:** the same facts in the same order on every unit card, unknown data left out not shown as zero
  (adopted); a dated progress log (adopted); honest rendering labels beside the image (adopted); concrete location
  times (adopted); a brochure as a secondary action (adopted as a request, no file ships).
- **Typography:** see Materials. Boxing every card in a 1 px border reads rigid (rejected: ruled ledgers); cliché luxury
  copy and essentials buried behind mood photographs (rejected).
- **Fact band:** three to six facts, large value over small label, hairline dividers, two columns on a phone with no
  carousel, `<dl>` markup, icons decorative, missing values dropped (all adopted).

### The design-trends package (`.tmp/trends/`)

| Recommendation | Class | What was done |
|---|---|---|
| A place-derived visual cue per kit (VIS-01) | adopt | One cue each, below; carried by picture choice and a small structural echo, not decoration |
| Quiet treatment so photography has room; no full-viewport heights, autoplay or slow reveals (VIS-02) | adopt | Panorama is a 2:1 block, never `100vh`; nothing autoplays; sections fade in once |
| Neighbourhood and experience as structured content (VIS-04, 05) | adopt | `place.arrival`, `area.guide` with owner-supplied distances; Alder House experiences; no invented insiders |
| Comparable facts beside the image and title; text, not pictograms alone; a rate with its unit (VIS-03) | adopt | Three card facts, a fact band on every detail page, "From £165 a night", "per person"; no rate is invented |
| Detail pages as planning tools: itinerary before story, meeting point as text, per-listing answers on the listing (VIS-06) | adopt | Tour pages put the summary band and itinerary first; the bed table and policies sit on the cottage and room pages |
| Curated property selection with explicit status, tenure and sold (VIS-07) | adopt | Six properties with tenure and Available / Under offer / Sold; the sold one stays, muted |
| The action matches the service; no calendar-shaped control across all five (VIS-04) | adopt | Five different actions, documented above; no calendar anywhere |
| Detail-page family with long values, missing rates, no map and a natural-ratio floorplan | adopt | Fixtures for each; the unit pages carry plans |
| Document every action and its provider-connected and disconnected state | adopt (partly) | The action table above; a provider-connected state cannot be shown without a Studio setting (gap 6) |
| Paired place introduction against a single panorama | experiment | Both captured on the same content: the single panorama keeps location, facts and action on one screen and is the default in every kit; the paired `sequence` layout stays as a variant for a place with a second view |
| Immersive tours, live feeds, universal date search | defer | Not built; they need provider or runtime work |
| Property-feed integration | defer | Owner-maintained collections, described as such; no freshness claim |
| An invented insider or sustainability badge | reject-for-this-theme | Not used |
| Full-screen brand film before the rooms | reject-for-this-theme | Not used |

Place cues, in one sentence each: Alder House, the floor really does slope, and somebody has levelled the chair; Seaward
Cottage, the whole cottage is small enough to show at once; Open Trail, the lichen column is the key to the map; Harbour
& Hill, the town is the shop window; Stonewater, nobody can visit yet, so the plan stands in for the home.

Five places, five characters. Each kit's home opens with its own layout in its own scheme, so the five first screens (the
catalogue covers) are five compositions:

| Kit | Who decides, and what | Opening | Ground |
|---|---|---|---|
| Alder House | a couple choosing a weekend | `hero.panorama` `inside`: a furnished bedroom on a sloping floor, the title under it | linen frame, ivory content |
| Seaward Cottage | a family checking one cottage fits | `stay.cutaway`: the cottage cut open, each room named under it | saturated sea-glass |
| Open Trail | a group picking a day out | `hero.panorama` `map`: five routes on one map, its key opening each tour's page | white and lichen |
| Harbour & Hill | a buyer looking for a street, a seller for a valuation | `hero.town`: the whole town, a price standing on each home for sale | mineral white under a navy bar |
| Stonewater | a buyer comparing homes off-plan | `hero.inset`: the building, with one home's plan laid into its corner | dark slate |

Each kit carries its Home's character through its other pages:

| Kit | Inner pages | Enquiry page |
|---|---|---|
| Alder House | pictures in the linen frame: Rooms on two rooms side by side, Gallery on washing day, Location on a drawn map | a strip of the Garden Room terrace, then the `desk` |
| Seaward Cottage | drawings and plain answers: Accommodation by its beds, Amenities by what to pack, FAQs on the phone signal | `panel` |
| Open Trail | white with the lichen column: Tours with each one's particulars, FAQs at the window of a bird hide | `key` |
| Harbour & Hill | the agents' own words: Properties as low rows, three priced homes to a screen, Sell on two lines of a real listing, Team by where the home is | the office front, then `direct` |
| Stonewater | drawings at one scale: Development on a ledger and the masterplan, Homes on all four, Progress stacked from the ground up | `sheet` |

## Plain on purpose

Components kept token-correct but not redesigned: `features.bento`, `site.search`, `media.video`, `media.audio`,
`media.map`, `media.embed`, `layout.section`, `layout.split`, every `block.*`, and the `shop.*` family (a plain token
skin; `shop.collection-filters`, `shop.price`, `shop.product-gallery`, `shop.purchase` and `shop.variant-selector` carry
no styles of their own). Waypost sells no goods; they stay so a site can place them.

`logos.strip` no longer has a ticker: nothing in Waypost moves. This changes that component's contract from Foundation's;
it is Waypost's own component.

`content.steps-media` keeps one step open at all times, as Foundation's does: choosing the open step changes nothing.
The site audit's disclosure check expects every choice to toggle, so it reports the showcase's `/features/` page (two
failures, at 360 and 1280). That is the component's design, reviewed and kept, not a defect to fix.

## Progress

| Step | Status | Date | Commit |
| --- | --- | --- | --- |
| Gate A1: brief | approved by the supplied specification | 2026-12-11 | |
| Scaffold | done | 2026-12-11 | |
| Gate A2: foundations | approved by the supplied specification | 2026-12-11 | |
| Content | done: 5 kits, 10 layouts, 5 patterns, 5 variations, 6 collection layouts | 2026-12-11 | |
| Gate B: showcase and kits | approved by the supplied specification | 2026-12-11 | |
| Handover | done; `studio:check` skipped (no Studio checkout) | 2026-12-11 | |

| Family | Status | Notes |
| --- | --- | --- |
| shell | designed | header and footer captured on every kit |
| hero | designed | `hero.panorama` captured with 3-line heading, no image, rendering caption, RTL; on Foundation's site too |
| facts, listing, trip, place, area, floorplan, notice, booking | designed | new; fixtures include missing price, no image, sold, one item, 24 items, RTL |
| intro, faq, content, features, cta, contact, stats, blog | designed | captured |
| media, data, team | designed | captured; carousel controls only appear with script |
| pricing, testimonials, logos, tabs, schedule, steps-media, alternating | designed | captured; no kit uses them |
| layout, block, site, shop | plain on purpose | token-correct, 44 px targets |

Open lint: `spacing-budget` warnings (more than five space values at one size) on some components; 0 errors.
