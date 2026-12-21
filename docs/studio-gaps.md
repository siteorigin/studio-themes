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
- **Items under a section with no heading.** Studio reads an `itemHeading` title one level below the section's
  Heading level ([`itemHeadingFor`](https://github.com/siteorigin/studio/blob/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a/src/shared/item-heading.ts#L10-L13)) even
  when the section's heading is empty, where the themes draw it at that level. Project health then reports a skipped
  level the page does not have (`HEADING_LEVEL_SKIP`), which fails [the kit check](../shared/kit-health.ts). An
  outline can say both cases ([SVELTE](SVELTE.md#the-manifest)). Those of Cruet's `pricing.menu` and
  `content.schedule`, Rondo's `features.grid` and `features.alternating`, Pavilion's `team.grid` and `routes.growing`,
  and Waypost's `team.grid` and `blog.posts` do. Any other theme's section needs the same before a kit leaves its
  heading empty. The smallest change upstream is an outline flag for a title that takes the section's own level when
  the heading is empty: not every section does, and Foundation's `features.grid` always goes one lower. No upstream
  issue is filed yet. [The untitled section tests](../tests/untitled-sections.test.ts) hold what the pages
  themselves serve.
- **A heading level the markup limits.** An outline names a level or the property that holds it, never a calculation.
  Waypost's `blog.posts` draws its posts no higher than Heading 2, so with its heading empty and Heading level set to
  Heading 1, Project health reads posts at Heading 1 that the page draws at Heading 2. It then reports page titles that
  are not there, or, with one post and no other title, misses that the page has none. No kit sets that. Set Heading
  level to Heading 2, which draws the same, and give the page a title of its own.
- **Grouped lists in the Markdown copy.** Studio groups a menu's courses and a schedule's days itself only for
  Foundation's sections ([`rendersAsShipped`](https://github.com/siteorigin/studio/blob/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a/src/engine/shipped-copy.ts#L325-L327)).
  Another theme's are read from their outline, which can't group a list by one of its fields. Cruet's Markdown copy and
  the heading outline Project health reads name the course or day again on every item.
- **What an outline can't ask.** An outline's `when` and `unless` read whether a field has a value. They can't read
  which option a choice or a variant holds, or whether any item of a list has a link. So Stator's second action is read
  with the first where the owner has moved it over the picture (`hero.split`) or the sample output (`hero.install`), or
  to a line of its own (`hero.screenshot`). The note under `hero.device`'s and `block.stores`'s store buttons is read
  before any store has a link, when the page leaves both out. `media.gallery` and `media.carousel` are read by their
  heading before they hold a picture, `blog.posts` and `blog.featured` by theirs before the site has an entry, `tabs.showcase` always by its first tab, whichever its Open tab setting starts on,
  and `demo.example` by its label when nothing is left in the example. The hero, phone and example cases are listed, with
  their reasons, in [the outline test](../tests/section-outlines.test.ts). The smallest change upstream is a condition that compares a
  choice or a variant with a value. No upstream issue is filed yet.
- **FAQ and contact details in search data.** Studio writes a page's FAQ and business details as structured data from
  Foundation's `faq.list` and `contact.details` alone
  ([`shippedOutline`](https://github.com/siteorigin/studio/blob/135299bf2ab71601ab7fa6ff32865e2b47c8ea2a/src/generator/shipped-outlines.ts#L129-L131)).
  Another theme's sections with the same IDs and outlines publish none, though their Include in FAQ structured data
  switch says they do: Stator's Mobile app kit has four FAQ sections and no marked-up question. So a theme's
  `rebuildReview` must not give search engines as its reason. The smallest change upstream is to read these two through
  `bundledOutline`, as the Markdown copy is. No upstream issue is filed yet.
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
  `skipShown` with a category can list "this topic's stories after the lead group". No theme uses it yet. Octavo's
  `blog.posts` does it in its code: a skip, then a topic by its label (`topic`) ([Octavo's front pages](../themes/octavo/BRIEF.md#front-pages)). That costs four
  things:
  - The lead group's count is restated as each section's skip.
  - Studio keeps a feed's own `category` choice through a rename. `topic` is outside that.
  - Content mode treats `topic` as editable text, not a query setting.
  - The Markdown copy reads the outline over the feed's rows before Octavo's own selection, so it can't show the
    selection. Octavo's outline leaves out a list with a `topic` or a `skip`, keeping its heading and links.

  Studio leaves out the entry `leaveOut` links to before it counts, so Author's Also by no longer names the featured
  book in the Markdown. A list Octavo caps (`limit`) or leaves a second entry out of (`leaveOutAlso`) is still listed
  as fetched, so an entry page's related list can name its next entry or one more than it shows. Leaving those lists out
  would cost the related reading of the entry pages that have them. Author's featured book is still chosen in two
  places, `book.feature` and Also by's leave-out.

  An owner sets a collection's own order in Content with Move up, Move down and Move to first, and the assistant with
  `reorder_collection_entries`. The next step here is to try `skipShown` with a category ID in place of Octavo's `skip` and `topic`, and compare the page,
  the Markdown and the editor's previews.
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
