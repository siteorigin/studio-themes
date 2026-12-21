# When Studio seems to lack something

First check the [pinned Studio](https://github.com/siteorigin/studio/commit/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a)
and the app build actually being used. A historical limitation may already have a solution. The entries
below were checked against that revision and their linked issues. **All the issues previously listed here
are closed.** Keep this page current when a Studio pin or the publishing pipeline changes.

## Separate the layers

1. Find a minimal example in a [component fixture](SVELTE.md#write-a-fixture-that-would-catch-the-regression)
   or a single kit. Name the control, input, expected outcome and what the person saw. Record both commits.
2. Compare the static rendering, an actual [editor action](STUDIO.md#agents-driving-the-editor) and
   its saved export. A valid placement can render before the canvas exposes a way to make it. A stale
   app build can also reject a valid field. Rebuild the matching external checkout and try another theme.
3. Check the target manifest, source, generated runtime and pinned schema or editor operation. If supported,
   correct the theme and retest. For a new upstream capability, record the evidence, what it blocks and
   the smallest useful operation. Check for an existing upstream issue. File one when authorised and link
   it here. Leave `studio/` unchanged until the upstream change lands and the pin is updated.

## Boundaries that still matter

- **Help for an image field.** A `description` on a text, choice, link or switch property shows as an
  info button beside its label. On an image property, and on a collection's image field, the image card
  in the Inspector and the entry editor leaves it off: the pinned Studio's
  [`ScalarField`](https://github.com/siteorigin/studio/blob/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a/src/renderer/src/panels/prop-editors/scalar-field.tsx#L73)
  works it out but passes
  [neither image card](https://github.com/siteorigin/studio/blob/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a/src/renderer/src/panels/prop-editors/scalar-field.tsx#L87-L116)
  the `info` that
  [`ImageEditor`](https://github.com/siteorigin/studio/blob/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a/src/renderer/src/panels/prop-editors/image-editor.tsx#L416-L427)
  can already show. It surfaces only in developer mode's **View source → Properties**, and in
  **Collection settings**, whose **Hint (optional)** says “Shown under the field”, which an image field's
  is not. Foundation's Split hero writes image help (“Set the focal point on the detail to keep…”) that no
  owner sees. The smallest change upstream is to pass `info` to both cards. A plain picture placed with
  `b.image` has no help channel at all; its layer name is the only label. Until then, put picture advice
  in a visible choice's description and in the handover
  ([IMAGES](IMAGES.md#when-the-pictures-tell-one-story)). Read from the pinned source, not yet seen in a
  running app; no upstream issue is filed yet.
- **Catalogue ordering.** [Studio's priority rules](https://github.com/siteorigin/studio/blob/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a/src/catalogue/design-priority.ts)
  support an optional theme rating ([#5566](https://github.com/siteorigin/studio/issues/5566)).
  The [publisher](../scripts/catalogue-run.ts) and [index builder](../shared/catalogue.ts) apply
  [editorial entries](../catalogue/editorial.json) to the signed index at publication and renewal.
  Both Studio and the [web gallery](../catalogue/site/page.ts) read the resulting priority: the gallery orders by
  rating, as Studio's Top picks does, and Studio's default, Hot, lifts a rating for a few weeks after the theme's
  launch (`firstPublishedAt`).
  See [rating and publication](RATING.md#record-and-publish-separately).
- **A component's declared outline.** Studio's
  [shipped outlines](https://github.com/siteorigin/studio/blob/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a/src/generator/shipped-outlines.ts)
  distinguish first-party release content from development or changed code. Markdown and Project health's
  heading outline can read more themes than search and button checks. Keep labels and destinations together in every
  kit. Test missing targets by looking at the real page even when the automated check passes.
- **Items under a section with no heading.** Studio reads an `itemHeading` title one level below the section's Heading
  level
  ([`itemHeadingFor`](https://github.com/siteorigin/studio/blob/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a/src/shared/item-heading.ts#L10-L13))
  even when the section's heading is empty, where the themes draw it at that level. Project health then reports a
  skipped level the page does not have (`HEADING_LEVEL_SKIP`), which fails [the kit check](../shared/kit-health.ts). An
  outline can say both cases ([SVELTE](SVELTE.md#the-manifest)). Those of Cruet's `pricing.menu` and
  `content.schedule`, Purlin's sections with titled items, Rondo's `features.grid` and `features.alternating`,
  Pavilion's `team.grid` and `routes.growing`, and Waypost's `team.grid`, `blog.posts`, `features.alternating`,
  `pricing.menu`, `pricing.seasons`, `place.access`, `content.schedule`, `stay.beds`, `listing.*` and `trip.*` sections
  do. Any other theme's section needs the same before a kit leaves its heading empty. The smallest change upstream is
  an outline flag for a title that takes the section's own level when the heading is empty: not every section does, and
  Foundation's `features.grid` always goes one lower. No upstream issue is filed yet. [The untitled section
  tests](../tests/untitled-sections.test.ts) hold what the pages themselves serve.
- **A heading level the markup limits.** An outline names a level or the property that holds it, never a calculation.
  Waypost's `blog.posts`, `listing.cards`, `listing.compare`, `area.guide`, `place.access`, `pricing.seasons`,
  `trip.departures`, `trip.itinerary` and `trip.checklist`, and Purlin's sections with titled items, draw their entries
  no higher than Heading 2, so with the heading empty and Heading level set to Heading 1, Project health reads entries
  at Heading 1 that the page draws at Heading 2. It then reports page titles that are not there, or, with one entry and
  no other title, misses that the page has none. No kit sets that. Set Heading level to Heading 2, which draws the
  same, and give the page a title of its own.
- **Grouped lists in the Markdown copy.** Studio groups a menu's courses and a schedule's days itself only for
  Foundation's sections
  ([`rendersAsShipped`](https://github.com/siteorigin/studio/blob/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a/src/engine/shipped-copy.ts#L325-L327)).
  Another theme's are read from their outline, which can't group a list by one of its fields. Cruet's, Purlin's and
  Rondo's Markdown copy and the heading outline Project health reads name the course or day again on every item.
  Pavilion's and Solway's copies do too, as plain words of each item, so the days and categories that head the page's
  groups are missing from Project health's outline. Waypost's Markdown copy names again a day (`content.schedule`), a
  course (`pricing.menu`) or a group (`listing.room`, `listing.house`, `listing.unit`, `trip.route` and
  `trip.checklist`).
- **A comparison table in the Markdown copy.** An outline has no node for a table, and it names each part once, so four
  plans' prices can't all follow the Plan price part an owner may hide. So in every theme but Foundation, whose table
  Studio writes itself, `pricing.compare` declares its buttons alone and the copy holds none of its prices. Put the
  prices that matter on a page with `pricing.plans` too. `data.table` is read whole. The smallest change upstream is an
  outline node for a table. No upstream issue is filed yet.
- **Search opened from the header.** Every theme's header can open search over the page (**Search layout**) with the
  site's own search code, which Studio expects only a search section to use. No upstream issue is filed yet for these:
  - A page built only from sections Studio can serve as plain HTML loads no SvelteKit, only a small script for the
    header's menu. Studio lets Foundation's header, the only one declared so, onto such a page by its notice and **Stick
    to top while scrolling** alone
    ([`headerNotice`](https://github.com/siteorigin/studio/blob/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a/src/generator/static-pages.ts#L477-L482)), so it can't tell
    that a chosen Search layout needs the rest. There the search link leads to the search page, whatever the layout,
    unless the page's Performance setting is **Always load scripts**. The setting's help says so, and the editor's
    preview, which always runs scripts, does not show it. The smallest change upstream is for that check to read
    `searchLayout` too.
  - The visitor wording has no words for “View all results”, so an English site reads that and a site in another
    language reads its “Pages matching …” line (`searchResults`) on the same link.
  - A component that names the search code counts as showing search
    ([`searchesSite`](https://github.com/siteorigin/studio/blob/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a/src/generator/search.ts#L560-L568)). So a site with no search page
    still gets the search code in its header's script, an index no page asks for, and, with WebMCP on, the search tool.
- **What an outline can't ask.** An outline's node takes one `when` and one `unless`, and each reads whether a property
  or an item's field has a value. They can't read a layout option, another choice, a heading level, a number, a slot, or whether
  any row of a list shows or has a link, though `shownWhen` can read a layout, and a node can't hold two of either. An empty list can be asked about
  (`when: {"$prop": "items"}`). The smallest change upstream is a condition that compares a choice or a variant with a
  value. No upstream issue is filed yet. The cases the tests hold are listed, with their reasons, in
  [the outline test](../tests/section-outlines.test.ts). So the Markdown copy differs from the page in these:
  - Several themes share two of these. `tabs.showcase` is read by its first tab, whichever its setting opens on, in
    Stator, Rondo, Pavilion (a blank one included) and, by Project health, Foundation. `pricing.toggle` is read with
    both periods beside every price in Foundation, Rondo and Solway, where the page's switch names both once and may
    show one at a time. Rondo and Waypost leave out the words the page prints for a price only other plans have.
  - Cruet keeps one reading order where a layout moves the actions into a strip or the hours before the address
    (`hero.split`, `visit.strip`, `intro.page`), prints `layout.counter`'s label for a card left empty, and reads the
    heading over a list whose rows are all blank. `media.carousel` and `media.map` keep only a Heading 1 once they are
    empty, and the copy keeps any.
  - Octavo's `blog.posts` can't say "while the list has entries, or isn't hidden when it has none", so it writes the
    words over its list twice, once for each. A part's ID belongs to one node, so one of those parts hidden on an empty
    list that still shows is read as shown. The line an empty front page shows as its Heading 1 is read as a paragraph,
    since the other layouts draw it as one.
  - Foundation's `tabs.showcase` reads each label with the panel it opens, where the page lists the tabs first.
    `shop.search` and `shop.collection-grid` are read by their heading before the site has a store. A block hidden in
    `hero.split`'s Supporting block leaves its room above it, since a section can't ask whether what fills a slot is
    shown. `contact.visit` reads a captioned map before its address, though with no introduction or no hours the page
    shows the address first. `content.roles` reads its column labels over a stage with no words in it, and `blog.posts`
    reads an excerpt under each title Featured first lists alone.
  - Stator's second action is read with the first where the owner has moved it over the picture (`hero.split`) or the
    sample output (`hero.install`), or to a line of its own (`hero.screenshot`). The note under `hero.device`'s and
    `block.stores`'s store buttons is read before any store has a link, when the page leaves both out. `media.gallery`
    and `media.carousel` are read by their heading before they hold a picture, and `blog.posts` and `blog.featured` by
    theirs before the site has an entry.
  - Mullion's `hero.split` second picture and `intro.page` keep a caption, its work's name and its link in a layout that
    hides them, and they still reach the copy. `faq.list`'s questions are headings on the page in its Columns and Labels
    layouts, but not in its outline.
  - Purlin's `content.media` reads its caption where the picture stands in the first layout, and `contact.details` reads
    its action after the opening words, where the call card puts it under the first method. `content.routes` leaves its
    calendar's marked days out, so say how often in the choice's own words, as Clear Day does. `hero.screenshot` reads
    its picture's title in the plain frame, which hides it, and `pricing.menu` reads its categories as headings where
    the Groups layout makes them the labels of its folds.
  - In Purlin's `content.scope` hiding Lists side leaves the eyebrow and heading out of the copy, which the page keeps in the
    Shutter layout alone.
  - Rondo's `media.gallery` and `block.download` are read by their heading or their files' names before one has a
    picture or a file. `media.carousel` and `media.gallery` name a picture that opens larger without a link, since it
    goes to no page. A step or picture with no title is called by its place in the list on the page alone.
  - Pavilion's `hero.credential` leaves out the sessions of a connected speaker, which only its code can match to the
    speaker's address, and `hero.slide` names a session's speakers by the session's own links, without the role and
    organisation their cards show, the ones with no page or not in the directory included, who have no card. A title in
    two parts (`hero.handover`, `hero.marked`) is one heading on the page. An outline's heading holds one property, and
    two would count as two page titles, so the second part is read as the words after it.
  - Pavilion's sections whose rows are all unusable leave the page, or their list, before their words leave the copy:
    `stats.row`, `media.gallery`, `media.carousel`, `logos.strip`, `content.pages` and `contact.hours` keep a heading,
    and `hero.credential`, `block.download` and `content.checklist` the label or hint of their list. `content.pages`
    keeps the descriptions its Titles layout hides, and `blog.posts` the summaries its Featured first layout leaves out
    beside the lead. `content.worked` keeps an answer whose question was cleared.
  - Where Pavilion's page uses a part for more than one thing, its ID is on one of them: a price for each period
    (`pricing.toggle`), a step with and without its number (`content.worked`), an attribution under either size of
    quotation (`testimonials.grid`) and the columns whose contents a layout trades (`hero.split`). Hidden, its other use
    is still read.
  - Waypost's `floorplan.sheet` and `hero.plans` name every plan in their tabs before the first drawing, where the copy
    reads each plan with its own name, area, words and download. `floorplan.sheet` also keeps its heading and note over
    a list with no drawing and no file, which the page leaves out. `listing.unit` shows the details of a plan beside it
    and the copy reads all the plans, then all the details. A plan's picture offered as its download is read as words
    with no address in both. `notice.status` leaves out the line the page words from Kind when the owner gives no
    source, and keeps the source and the note that its Figure and Statement layouts hide. `content.media` keeps a
    caption its Programme layout hides, and `hero.panorama` a map number that shows only in its Map layout.
    `trip.route` leaves out the numbers its Numbered layout gives with no map, and `hero.screenshot` keeps its caption
    when the contours are all it has left.
  - Solway's `cta.banner` reads its buttons before the details its default layout draws over them, `team.grid` reads
    the words an owner has turned down to names or a directory, `tabs.showcase` each tab's name with its own panel,
    `pricing.pass` its question where the mix is fixed, and `content.schedule` its sessions day by day in the layout
    that lists them by class. A visit typed as “0 min” (`pricing.visits`) and the words around a price with no figure
    (`pricing.menu`) are left out of the page, and stay in the copy. A sentence said around a picture (`hero.hand`,
    `hero.sentence`, `hero.movement`) is one heading on the page and a heading with a line after it in the copy. A list
    whose rows are all blank keeps its heading, and an emptied one drops it, a Heading 1 included. Each is listed in
    [the outline test's Solway file](../tests/helpers/solway-outlines.ts).
- **A form's choices from a collection.** A site kit can connect a list to a collection (`listSources`), but not a form
  question's choices: the pinned [theme content reader](https://github.com/siteorigin/studio/blob/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a/src/engine/theme-content.ts#L246)
  drops `choiceSources` ([siteorigin/studio#7041](https://github.com/siteorigin/studio/issues/7041)). Gather Catering's
  quote form lists its kinds of event by hand, as Pavilion's Clear Path and Charity kits list their programmes and
  volunteer roles, and an owner connects the question in Studio.
- **One detail of an entry outside a list.** On an ordinary page a whole list connects to a collection (`listSources`).
  One word, line or cell can't, so a time an opening, a notice, a banner or the footer repeats is the page's own copy.
  Pavilion's Charity and Community kits type their weekly times on Home alone: Community's opening names its gathering's
  day, and each kit's week is typed too (Community's lists gatherings and groups together, which are two collections, and
  a list connects to one). An owner who moves one changes Home as well. Leave a time out of a page's own copy where a
  link to the entry will do, and connect every list that can be.
- **A connected list in the order of the week.** A list sorts a choice by the letters of its value, so a list connected
  to weekly entries can't follow their weekdays. Pavilion's Charity orders Visit's directions and session times by title, which is the
  week's order as the kit has it. An owner who moves a programme can sort by the collection's own order instead, and
  set that by hand.
- **An icon from a choice.** A connected list gives an icon the choice's label, not its value
  ([`collection-rows.ts`](https://github.com/siteorigin/studio/blob/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a/src/shared/collection-rows.ts#L170)),
  and an unknown name draws a stand-in. Pavilion's Charity labels each of its programmes' icon choices with the icon's own
  name. The smallest change upstream is to pass the value, as a choice does.
- **A term by its ID.** A condition compares a category's name, not its ID. Renaming a track in Pavilion's Conference
  leaves out its sessions' "More on" lists until the condition is given the new name.
- **Structured data for a theme's FAQ and contact details.** Studio tells search engines a page's questions and answers,
  and a contact section's details, from Foundation's `faq.list` and `contact.details` alone
  ([`structuredContent`](https://github.com/siteorigin/studio/blob/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a/src/generator/checks.ts#L1188-L1194)
  reads them through `shippedOutline`, which answers only for Foundation;
  [siteorigin/studio#7042](https://github.com/siteorigin/studio/issues/7042)). In any other theme, an FAQ's Include in
  FAQ structured data changes nothing yet: Stator's Mobile app kit has four FAQ sections and no marked-up question. The
  smallest change upstream is to read both through `bundledOutline`, as the Markdown copy is. Keep the property,
  which Studio reads by name, rely on the visible questions, and never give search engines as the reason to refuse Make
  it my own. When Studio reads the other themes, look again at whether it should be offered on their `contact.details`.
- **A query container whose parent changes layout.** The
  [container check](https://github.com/siteorigin/studio/blob/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a/src/pipeline/validate.ts#L3486)
  reads a parent's rules across every screen size together. A grid aligned to its end on a desktop that becomes a
  stretched stack on a phone reads as a stack that does not stretch, and reports `CONTAINER_COLLAPSE`. Give the
  container `width: '100%'`, as Stator's Developer tool kit does for What it prints: it draws the same.
- **A front page's own selection of entries.** An entry feed's query is its collection, category, tag, count, an
  optional pinned entry, and what it leaves out: the entries the feeds above it list (`skipShown`,
  [siteorigin/studio#5748](https://github.com/siteorigin/studio/issues/5748)) and one entry by its link (`leaveOut`,
  [siteorigin/studio#6717](https://github.com/siteorigin/studio/issues/6717))
  ([`ENTRY_QUERY_PROPS`](https://github.com/siteorigin/studio/blob/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a/src/shared/entry-feed.ts#L43)).
  It has no offset. A connected list's query applies its category clause before its offset
  ([`collection-query.ts`](https://github.com/siteorigin/studio/blob/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a/src/shared/collection-query.ts#L521-L547)).
  `skipShown` with a category lists "this topic's stories after the lead group", on the page, in the Markdown copy and
  in the Inspector. Octavo's front pages use it ([Octavo's front pages](../themes/octavo/BRIEF.md#front-pages)). What is
  left is what a feed can't say to Studio:
  - It counts the entries a list above was given, not those its code goes on to show. A list capped in its own code
    (Octavo's `limit`), or with its list hidden as a part, holds back entries no one sees, so cap with `count`
    wherever another list follows, and hide the whole section.
  - `leaveOut` takes one entry. Octavo's entry pages also leave out the next entry, which they link to
    (`leaveOutAlso`), and ask for one more to make it up. Studio's Markdown lists them as fetched, so a related list
    can name its next entry or one more than it shows, or be there when the page has none left and drops it. Leaving those lists out would cost the related reading.
  - Author's featured book is chosen in two places, `book.feature` and Also by's leave-out.
- **Source and site responsibilities.** The component ships its own Svelte. Its host supplies core
  classes, fonts and tokens. The editor supplies part styles. A theme-wide CSS selector that reaches
  into one component breaks this division. See [portability](SVELTE.md#portability-the-theme-contract).
  A component reads any `--so-*` variable outside the core with a fallback, even one its own theme defines, unless it
  sets the variable itself or Studio's runtime supplies it ([release requirements](../shared/builder-requirements.ts)).

## Resolved limitations and what to use now

| Former limitation | Current action |
| --- | --- |
| [Line breaks typed on the canvas](https://github.com/siteorigin/studio/issues/6329) | A field that declares `multiline` keeps its lines when edited or pasted into on the canvas. Show them with `white-space: pre-line`, as [Foundation's Split hero](../themes/foundation/components/hero.split/HeroSplit.svelte) does. Other plain text is still saved as one line. |
| [Move to Svelte](https://github.com/siteorigin/studio/issues/1071) and [the component spec](https://github.com/siteorigin/studio/issues/1072) | Use [the Svelte contract](SVELTE.md) and Studio's `docs/themes.md`. Keep source and manifest together. |
| [Slot loss on switching](https://github.com/siteorigin/studio/issues/1077) | Test a populated slot before switching between Foundation and its fixture. Keep contracts compatible within a switch family. |
| [Editor markers](https://github.com/siteorigin/studio/issues/1076) and [editing placed code](https://github.com/siteorigin/studio/issues/1078) | Compare the editor with the export. A change to a project copy is distinct from an update to the authored pack. Check both versions when investigating drift. |
| [Unknown tokens](https://github.com/siteorigin/studio/issues/1079) and [manifest drift](https://github.com/siteorigin/studio/issues/1080) | Check [release requirements](../shared/builder-requirements.ts), [portability](../tests/portability.test.ts) and [ship readiness](../tests/ship-readiness.test.ts). In-progress themes need attention before entering the published list. |
| [Italics](https://github.com/siteorigin/studio/issues/1006) | Check the family's actual `italicCss` and exported faces. Some families offer upright styles only. [Foundation](../themes/foundation/fonts.ts) shows a family with the files. |
| [Grid controls](https://github.com/siteorigin/studio/issues/4899) | The pinned core includes `grid.columns` and `grid.gutter`. Try Site styles → Layout, narrower parents and a wide gutter. Check [the grid tests](../tests/site-grid.test.ts). |
| [Carousel count](https://github.com/siteorigin/studio/issues/5490) | A sliver of the next slide should not add a slide to the visible count. Check first, intermediate and last positions, including after resizing. |
| [Audio labels](https://github.com/siteorigin/studio/issues/5548) | The pinned `src/shared/visitor-text.ts` supplies `audioPlay`, `audioPause` and `audioSeek`. Check the control's name as playback changes and provide track context. |
