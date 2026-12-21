# Octavo

Octavo is a publishing theme for discovery and sustained reading: independent magazines and blogs, newsletter writers,
authors and podcasters. Its signature is **an opening made like a printed thing**. The theme's own is the illustrated
lead and the live reading rail: one illustration run off the page's edge over a flat field of ink with a heavy headline
on it, and beside it a rail that already shows what else there is to read. The other kits open on an airmail envelope, a
book's cover and a recording table. After the opening the page is organised before it is decorated: what it is, who made
it, when, under which topic.

Licence: MIT-0.

## Audience

- The sites: a small specialist publication or blog; an independent newsletter writer; an author with books and
  appearances; an independent interview podcast.
- Their visitors: readers who arrive on an article from a link or a feed and decide in seconds whether the publication is
  for them; subscribers deciding whether to give an address; people looking for a book to buy, an event to attend, or
  an episode to hear and its show notes.
- What the owner types in: headlines and decks, long text with subheadings, lists and tables, bylines, dates, topics,
  episode notes and transcripts. Many have no pictures at all.

## Mood

Bold on the cover, calm in the text. Flat, square and printed: saturated inks, cut-paper illustration, thin rules and
heavy tight headlines over a generous serif. Paper is conveyed by colour and type, never by a texture behind text.
Avoided: a centred serif nameplate, a quiet captioned gallery, menu ornament, a panel inset over a photograph, rounded
shadowed cards, clickbait density.

## Materials

- **Faces:** Source Sans 3 for the masthead, headlines, navigation, kickers and metadata; Source Serif 4 for decks and
  everything meant to be read. Headlines weigh 800 with tight tracking (about 60 to 66 px at full width, larger on an
  opening, 2.4 rem for a section); reading text is 19 px at 1.65. Libre Franklin and Sora are the headline faces of two
  variations. A book's title is set in the reading serif, very large.
- **Colour:** ivory `#fff9eb`, charcoal ink, vermilion `#b5361b` for links and actions. Three **cover inks**
  (`color.cover`, `-2`, `-3`, each with its `on-` ink) are the printed fields: vermilion, petrol and marigold in the
  theme's own look. They are grounds for openings, the recommended plan, a spread or a closing call to action, never for
  long reading text. Components read them with the core colours as a fallback, so they hold on another theme's site.
- **Surfaces:** square corners and no resting shadows but a book's own. Separation is space, then a 1 px rule, then a
  ground. The masthead's rule (`border.masthead`, 4 px in the theme's own look) is the strongest horizontal line on any
  page.
- **Motion:** a 120 to 180 ms tone change on controls and links, and nothing else.
- **Imagery:** grainy cut-paper illustration in the cover inks and cream, objects cut out on the page's own ground, and
  two-ink portraits. 3:2 stories, square episode art, 2:3 covers, square or 2:3 portraits. Every layout is complete with
  no picture. The sample pictures are original, fictional and CC0 (`media/NOTICE.md`).
- **Voice:** plain and specific. Headline: "What the bus shelter taught the town". Button: "Get the Friday email".

## Kits: four publications

Each kit ships in a colour scheme of its own, and its first screen is led by a different thing at a different scale.

| Kit | Variation | Dominant | First screen |
| --- | --- | --- | --- |
| `niche-publication` "Field Notes Quarterly" | the theme's own | vermilion and marigold on ivory | an illustrated cover over a vermilion headline field, a dense rail beside it |
| `newsletter-creator` "Useful on Fridays" | `modern` | cream letter paper, cobalt ink | the promise in very large cobalt Sora over an open airmail envelope of useful things, a past edition beside it |
| `author` "Mara Linden" | `paper` | salmon and burgundy | the new novel's cover spread across the page, its title very large in the sky |
| `podcast` "The Open Notebook" | `evening` | aubergine and apricot | the newest episode's numeral, waveform and title beside two microphones at a table, the earlier episodes in a row under them |

Further down they keep apart too: the magazine alternates large stories and a full-width panorama, and its signup is a
coupon; the newsletter lines up past editions as objects; the author has a typeset excerpt, two covers side by side and
one date across the page; the podcast has a shelf of notebooks, its guests' portraits and an index card to sign up on.

Each kit's About has an idea of its own: one bus shelter as drawn and as used, six tools and the one let go, the back of
an old form, three guests' answers to one question. All four kits read in every variation, so an owner can change the
scheme.

## Moves by family

- `shell`: the name, its strapline, the routes and one action, closed by the masthead's rule. A longer name has the
  strapline under it; on a phone it keeps the first line and the strapline and action share the second. It can stand on
  the first cover ink. `nav.topics` attaches under it. The footer is a compact directory.
- `hero`: a statement beside a picture on a shared rule. On a cover ink, `hero.split` drops its gaps and the picture
  runs off the edge, as a lead story does; Scene runs the picture across the page with the words above it.
- `intro`: kicker, title and deck on the page; on a cover ink, a section opener with its title set larger.
- `blog`: the signature. `blog.posts` Lead is the cover with supporting stories and a rail; Feature is one large story
  and a rail, at the start, the end or across the whole width, with an optional label ("New episode"); Chequerboard,
  Rows, Ledger, Grid and Headlines only. `blog.featured` is one story set large.
- `content`: `content.text` is the long-form component, with layouts for a typeset passage, a letter, a conversation and
  lines run together; `content.media` has a Poster layout, its picture off the edge and as tall as the section, and one
  set on the back of a printed form. `content.schedule` can set one date across the page.
- `features`: ruled columns, numbered rows and a ruled mosaic whose large picture fills its cell, never icon cards.
- `pricing`: ruled columns of plans, the recommended one printed on cover ink; names and prices stay level across plans.
- `cta`: a ruled band on the section grid; on a cover ink, the ask at the first heading's size.
- `tabs`, `stats`, `testimonials`, `team`, `data`, `faq`, `contact`, `logos`, `block`: sans labels, hairline rows, large
  figures, quotes with their source named, portraits, labelled fields. Beyond the plain layouts, `team.grid` gives each
  person a line, `contact.form` is a letter or a question, and `block.signup` a coupon or an index card.
- `media`: galleries and carousels on one ratio with captions; audio is a labelled player that needs a source.
- `shop`: plain ruled lists and cards on one ratio; no kit here sells.
- Collection archives and entry pages share one item system (`base.css.ts`, `collections/`), and each kind opens its own
  way: a magazine topic on a plate of ink, an edition as a sheet on ink, an episode with its waveform run into its
  artwork, an appearance on its date. Long text keeps one reading measure.

## Its own components

- `nav.topics`: a labelled, wrapping row of topic links with a selected state (text weight and underline, not colour
  alone); no component in the scaffold is a content-navigation strip.
- `book.feature`: a 2:3 cover, title, deck, description, a facts list (format, pages, imprint, date) and a retailer link
  group that is hidden when there are none; `content.media` has no facts or retailer group.
- `edition.preview`: a sample edition (issue number, date, title, deck, excerpt) with a link to the full edition, the
  newsletter's "show before ask" block: open on the page by default, its folio in the start rail, framed as a sheet, or
  as a page's opening beside the promise.

## Content rules

- Nothing is claimed: no subscriber counts, reviews, awards or listening apps. Samples say that they are samples.
- A newsletter shows a past edition before its signup form, with one field and an honest button.
- The podcast's notes page says plainly that the show is in no listening app, and its feed link that it has no audio.
- Topics, contributors, guests and books are real collections, and every link to one goes to its archive or page.

## Front pages

A publication's Home is a bounded, curated front page, not an index (#288). Changing what leads never shows a story
twice. Every story need not stay on Home: the topics bar, each topic's archive and All stories reach the rest.

- Field Notes Home is a lead group of the first seven of Articles, then Streets and Rooms. Each topic section is the
  first three of its category, in Articles' order, that no list above it on the page shows (Leave out entries shown
  above, Studio's `skipShown`), however many the lead group takes. With the kit's eleven stories, any one story moved to the top leaves
  every story on Home. After a second promotion a story from Objects, which has no section, can fall to eighth. It then
  leaves Home and stays on Objects and page 2 of All stories.
- A story leads by being put first in Articles, in Content (Move to first) or through the assistant, or, while Articles
  keeps date order, by having the newest date.
- A story filed under two topics shows once, in the first of their sections down the page with room for it. Renaming a
  topic keeps its section: the category is chosen by ID, and Studio's rename carries the section's choice and its
  archive link along. The section's own heading and link words are the owner's to change.
- A topic section leaves out what Studio chose for the lists above it, whether or not visitors see all of it. A lead
  group with a Maximum to show (other than 0, no maximum) below its Entries to show, or with only its Story group
  hidden, holds back stories no one sees, and one hidden on phones alone holds them back there. Set Entries to show, or
  hide the whole section at every size, which holds back none.
- Mara Linden's Also by leaves out the featured book by its link. Featuring another book means choosing it in both
  `book.feature` and Also by.
- The Markdown copy lists what each section shows. An entry page's related list can name its next entry there, or be
  there when the page has nothing left to relate ([Studio gaps](../../docs/studio-gaps.md)).

## Make it my own

Each section Studio could rebuild as a design of the owner's own has been read, and says in its `component.json`
(`rebuildReview`) whether one can be it. `npm run check:rebuild -- dist/packs/octavo` lists them with the reasons.

- **A design can**: the centred and screenshot openings, the feature grid, tabs, figures, plans, the table, gallery,
  carousel, map, embed, call to action, the two layout sections and the issue's contents.
- **Only the code can**: what is worked out from the words, the pictures or the list (the split opening, logos, the
  matrix, alternating rows, form backs, first letters, quote openings, initials, numbering from a chosen start, the
  billing switch, comparison and rate card, schedule, FAQ, contact details, book feature and shelf), what reads the page a visitor is on
  (breadcrumbs, topics), and what runs (search, picture comparison, the measured tour, page turning).

A change to one of these sections ends its review: read it again, then declare the new hash.

## How it differs

- **Foundation**: an airy serif business site; Octavo is sans-led, inked, square, and opens on a story.
- **Bramwell**: its hierarchy explains a service with evidence; Octavo's is issue, topic, author and date.
- **Mullion**: pictures set the sequence there; here a picture prints one lead, and titles and decks do the rest.
- **Cruet**: tactile, with menu rules; Octavo's rules are an index's, and its colour is printed ink.

## Open notes

- Entries cannot seed typed relationships, so people are tag archives (`/<collection>/tag/<person>/`).
- Archives use Studio's ready-made presets, restyled from `base.css.ts`; their words and card fields are
  Studio's.
- The shop family keeps a plainer treatment than the editorial families.
