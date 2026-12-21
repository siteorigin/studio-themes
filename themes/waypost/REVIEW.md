# Waypost: review

The theme's design decisions, gate by gate. The Decisions section is pasted into every design review's brief for this
theme. Gate A2 (the usage map) is recorded as approved by the supplied specification; the author was not asked.

## Decisions

| ID | Decision: role, value, what the reader gains | From | Synthesis | Where it lives | Check |
|---|---|---|---|---|---|
| D1 | Rhythm: items within a section sit at `space.md` to `space.lg`; section to section at `space.section` (56 to 108 px), 44 to 56 px on City Residence; the one major break is the fact band lifted onto the panorama, with no gap above it. A reader meets the place, then its facts, as one block | A2 | spec: section spacing 88 to 112 desktop, 48 to 64 mobile | tokens.ts `space.section`; HeroPanorama.svelte, FactsBand.svelte | captures of every kit's home at 1280 and 360 |
| D2 | Measure: prose 60 to 70 characters in `container.reading` (720 px); a lead in a side rail at about 45 characters; fact values wrap, never truncate. A guest reads a room description without losing the line | A2 | spec: reading width 720 px | tokens.ts `container.reading`; ContentText.svelte | review only |
| D3 | Pairing: a title panel's lead is a third of its width beside the heading, from 1024 px; below that it stacks under it. The eye drops from the name of a place to what it offers | A2 | spec: panel beside the title | HeroPanorama.svelte | captures at 1280, 768, 360 |
| D4 | Type by role: display 40 to 84 px Playfair 500, H2 30 to 46, card heading 22 to 28, body 17 px Inter, facts and labels 12 to 16 px Inter. Titles carry character; facts stay legible at small sizes | A2 | spec type scale | tokens.ts `text.*` | foundations sheet |
| D5 | Lines and edges: a hairline closes a row or opens a rail, never boxes a card; the header, sections and footer share the 1280 px content edge. The page reads as ruled, not boxed | A2 | spec: hairlines over shadows | base.css.ts; every component | `lint:design` |
| D6 | Composition: pages open with a panorama (start-aligned panel, never text on the photograph), then facts, then the index, then practical detail, then one dark closing band; tones alternate default and muted, inverse only for the closing band and the footer | A2 | brief: overview to detail to enquiry | kits; collections/index.ts | captures of each kit |
| D7 | Honesty: every action says what it does ("Request availability"), a form never says a stay or property is reserved, renderings are labelled beside the image, and no proof is invented. A visitor is never misled about what a button commits to | A2 | spec: no fabricated proof | kits; booking.panel, notice.status | review only |

## Owner edits (#299)

What an owner changes, and what keeps with it. [The kit edits](../../tests/waypost-kit-edits.test.ts) and
[the listing edits](../../tests/waypost-owner-edits.test.ts) hold each of these.

| Family | What was tried | Result |
|---|---|---|
| Plans: `floorplan.sheet`, `listing.unit`, `hero.plans` | Change a drawing and its area, reorder plans, remove one, move between tabs, comparison and stack | The enlarged drawing, name, area and download stay together. An entry's plan can name a file of its own (File to download and its words); without one the drawing itself downloads under the home's and plan's names. A plan whose drawing is taken away keeps its name, area and file. Stonewater's Home reads its plans from Homes, so a home changed or removed there changes here too |
| Listings: `listing.cards`, `listing.compare`, `listing.room`, `listing.house` | Change a fact's label on one entry, clear a price, clear a label | `listing.compare` shows each listing's own labels, and the section's Fact labels only override them. A label never comes from a neighbour |
| Routes: `hero.panorama`, `trip.route` | Reorder and remove a route or a stop | Map number holds the number printed on the map, so the list still matches the picture. With every number empty, the rows count themselves. Once one has a number, a row without one shows none, so it can't repeat another's |
| Stays, trips, practical detail, prices, media, calls to act | Properties, variants, canvas handles, slots and phone adjustments read against each section's own page | The existing edit already works. No setting was added |

**Two places for one measurement.** A card's facts (`Size` on an entry) and the facts on the entry's own page (its Facts
list) are separate fields, because a page carries more facts than a card and may word them differently. Change both. Each
card fact's description says so. A Stonewater home's Size is its area on its card, on Home and at the top of its page, and
its Facts list doesn't repeat it, but each of its plans gives its own floor area, since a plan may show one floor of two.
Home's opening names Roof Four and its 117 m² in words of its own, since a section outside a list can't read an entry, and
Homes opens on one picture of every home with its size drawn in. Change those too: the Size and Drawing for comparing
fields say so.

**On another theme.** `floorplan.sheet` on Broadsheet at 360, 768 and 1280 px, and in the second column of its
`layout.split` (317, 325 and 552 px wide), takes Broadsheet's type, link and rules, keeps every drawing with its area and
download, and never overflows. In a column that narrow Comparison becomes one plan above the next, and a drawing's own
lettering is too small to read until the drawing is opened, so leave Open plans full size on there.

**Make it my own.** The 58 sections it can apply to are all reviewed (`rebuildReview`): 20 can be remade, and 38 say what
would be lost, such as drawing homes at one scale, comparing a shortlist or carrying the enquiry's subject. Studio never
offers it on the shell, the blocks, post lists, forms, players or the shop.

**Still open.** An enquiry form's list of homes or rooms is typed by hand, so renaming an entry leaves the old name there
until siteorigin/studio#7041 lets a kit connect it. What the Markdown copy can't say is in
[Studio gaps](../../docs/studio-gaps.md).
