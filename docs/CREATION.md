# Creating a SiteOrigin Studio theme

Begin with a person choosing something. Follow them from the first screen to the answer, then put the owner
in the editor and change the facts that produced it. That short journey tests the vision, the pictures, the
components and the data model together. Build it early enough to change any of them.

Use [new-theme](../.agents/skills/new-theme/SKILL.md) to run the stages or work through this guide by hand.
For a narrower task, start with [a component](../.agents/skills/theme-component/SKILL.md) or
[a page or kit](../.agents/skills/theme-page/SKILL.md). [Theme design](../.agents/skills/theme-design/SKILL.md)
provides the specialist brief and evidence for
`/design-review`. [The research](research/README.md) shows what happened on fourteen actual themes.
The example running through this guide, **Pressroom**, is a proposed design exercise. Its names, routes and
pictures illustrate decisions. There is no Pressroom pack to run.

| When | Make | The decision it enables |
| --- | --- | --- |
| [Brief](#write-the-spec) | `themes/<id>/BRIEF.md`, a route map, sketch and shot list | **A1**. Is this the right theme and can an ordinary owner keep it alive? |
| [Scaffold](#start-the-pack) | Registered pack with plain components | Can Studio start a project before we invest in its appearance? |
| [Foundations](#choose-the-materials) | Sheet, focus views, a page in context, `REVIEW.md` decisions | **A2**. Do the type, colour, spacing and actions work together? |
| [Components](#make-one-journey-work-first) | Shell, one real journey, then the remaining families and fixtures | Which ideas work as reusable controls? |
| [Content](#turn-the-journey-into-a-theme) | Finished sites, layouts, patterns, collections, media and looks | What works when a different person uses this system? |
| [Review](#review-what-people-get) | Captures, critique, working sites, editor and export checks | **B**. Can the author sign off on what people will see and edit? |
| [Handover](#hand-it-over) | Current design record, checks, preview route and known gaps | What can be reviewed, merged and eventually released? |

## Write the spec

Use the [brief template](../.agents/skills/new-theme/references/brief.md). Begin with the goal in the author's
own terms. Read any existing issue, decisions and supplied references first. Offer a concrete direction for
the remaining choices. Ask about missing information that would change the work. An unresolved permission
to ship a photograph matters more than an undecided radius.

Turn the visitor's question and the owner's edit into [a test for each kit](RATING.md#fix-the-test-before-seeing-the-result).
Keep these tests with the spec, along with an adjacent business to try. At handover the same rubric applies
to every theme. The specific class, commission or enquiry tells us where to look for evidence.

### Decide the scope

| What changes | Usually enough | A useful comparison |
| --- | --- | --- |
| The colours or fonts change, every page keeps its structure | A variation | [Foundation](../themes/foundation/variations/) |
| A different business needs its own promise, pages, images and navigation in the same language | A site kit | [Eight Purlin trades](../themes/purlin/kits/) |
| A page needs a striking opening once | Elements, placements and overrides inside the kit | [Bramwell's door](research/services.md#bramwell) |
| An arrangement will be inserted again with different words | A pattern, a layout for a whole page, or an option on an existing component | [Rondo's patterns](../themes/rondo/patterns/) |
| An owner needs a repeatable structure with distinctive fields or behaviour | A new component with its own contract | [Tenure's statement](research/services.md#tenure) |
| Several different businesses need a shared approach to type, surfaces, pictures, actions and editing that the existing themes cannot express together | A new theme | [Two ways to publish](research/publications.md) |

Read [THEMES](THEMES.md) across the whole range. Pick the two closest neighbours by visitor task and one
by visual language. Hide the names, colours, logos and pictures. Describe how the order of information,
alignment, rhythm or interaction still distinguishes the proposal. A familiar menu is a virtue. Look for the
difference in the parts that matter to *this* audience. If the difference vanishes, revisit the scope.
The new theme owns the distinction. Keep its neighbours intact. Record [which ideas you adopted,
tested or declined](research/decisions.md) and what would change your mind.

### Worked spec for Pressroom

| Question | A proposed answer | How to disprove it |
| --- | --- | --- |
| Who needs a site? | An independent print workshop teaching first-timers and a small press taking edition enquiries | Both businesses get the same “About us” page with different photos |
| What should a visitor know or do? | Recognise what they can make, choose a session that suits them, see the full fee and ask about a place | They have to email to discover the level, materials or duration |
| What makes it memorable? | See two single-colour pulls and the moment they join in one print. The headline reads “Print your first two colours.” | The picture could advertise any craft, or the title needs a caption to explain the image |
| What is the visual system? | Warm paper, a dark ink, a narrow utility column for dates and fees, broad left-aligned titles, square picture edges. Colour belongs to the work and one action | Every label competes with the artwork, or the facts vanish on a dark ground |
| What does the owner have? | A phone picture of a print, dates, prices, an access note and a way to reply. They can change a date once and replace the picture | Replacing a cutout requires image editing, or the old date survives in a second list |
| What stays out? | Live seat counts, payment, invented student endorsements and a promise of confirmation | A button says “Book now” but ends at an unconnected enquiry form |

**The nearest designs.** [Tern Quay](../themes/waypost/kits/tern-quay.ts) also teaches an art. Place and stay
organise that weekend. [Pavilion](research/places.md#pavilion) helps someone find a scheduled activity.
[Rondo](research/products.md#rondo) shows a finished identity in use. Pressroom needs to explain a process
*and* let the reader choose a suitable run of it. Test the difference in the repeated pairing of a work
sample with the practical facts below it, on Home, on the session page and in the commission kit. If only
the opening is distinctive, explore another kit on an existing theme.

**Draw the same journey twice.** At 1280, sketch the print across two thirds of the opening, with the
task and a compact list of upcoming sessions beside it. At 360, lead with the promise, the combined print
and “See workshops”. Put the two passes in the explanation below it. At 768, decide when the facts column
loses the space for its longest time range. Switch there. Keep one reading order in the document. A
picture-free page leads straight to the list. Give the first link a real destination in every version.

| Stop | Question and next action | Content owner | Adverse state |
| --- | --- | --- | --- |
| Home `/` | Can I make this as a beginner? See workshops | Kit sets the opening and the project picture | Image omitted, headline doubles in length |
| Workshops | Which date and level? Open the chosen session | Published entries supply list rows, dates and links | One entry, none, or a cancelled date |
| Session | What will I leave with? What is included? Ask about a place | Entry supplies level, fee, materials and duration. Layout supplies their order | Missing materials note, changed price, direct arrival |
| Enquiry | What should I send and who responds? | Site contact settings and a form with a workshop field | No service configured, long message, validation error |
| Return | Where is the studio? Browse another session | Shell and access page, collection return link | Menu folds early or an entry is withdrawn |

Write the actual keys, routes, entry fields, ordering and empty messages in the brief. Verify that
Studio supports each binding before promising it. A preselected session in a form, automatic expiry or
live inventory needs working behaviour. When the form requires someone to type the session name, say so.
For the second kit replace the journey with **edition sample → paper and finish → file requirements →
request a quotation**. The ink and utility column carry over. The questions, pictures and data change.

**Plan the art now.** Write the [shot list](IMAGES.md) against those placements, including a substitute
and an empty state. Sketch what must survive the gallery thumbnail, narrow phone and wide cover. List
each family's job, one structural choice and why. Agree the scope, trade-offs and unknowns at A1. Keep
the accepted spec and its progress in `BRIEF.md`, early experiments in `.tmp/new-theme/<id>/`.

## Start the pack

From a branch based on `develop`, run the setup in [AGENTS](../AGENTS.md#commands). The shell examples
below use an illustrative ID. Choose a new lower-case ID before running the scaffold. It accepts an
existing theme directory containing only the brief (and ignores `.DS_Store`). Leave drawings, images
and `REVIEW.md` out of that directory until the scaffold has run.

```sh
npm run new-theme -- pressroom "Pressroom"
npm run studio:check -- pressroom --starters blank,showcase
```

Inspect the changes. [The scaffold](../shared/scaffold.ts) creates a pack, copies Foundation's foundations,
gives every Foundation ID a [plain template](../scaffold/README.md), wires in empty content and registers
the pack in `IN_PROGRESS_THEMES`. Start there even if a similar theme already exists. Keep the public
contract while changing the design. Check ordering against `themes/foundation/components/order.json`,
run the [scaffold and portability checks](#choose-the-checks) and confirm the two projects load. A working
scaffold can be almost entirely undesigned.

In a disposable run of this exercise, the scaffold kept the brief and produced 69 plain components.
The blank starter exported one page with an empty Home warning. The showcase exported 14 pages
and reported unset forms, empty media and a missing public URL. Those are expected for this
starting point. Revisit them with real kit content. The load test says nothing about design readiness.

## Choose the materials

Set these together. [DESIGN §3](DESIGN.md#3-foundations) gives the house ranges. The
[foundations checklist](../.agents/skills/new-theme/references/foundations.md) covers the sheet.

1. **Set type with the hardest copy.** Put a price, a date range, an address, a long title and a paragraph
   in the actual faces. Choose the body for reading, then a display face, weights and tracking around it.
   Check currency, fractions, italics, numerals and script fallbacks. Register the exact stacks and files in
   `fonts.ts`. [Broadsheet](../themes/broadsheet/fonts.ts) shows how to ship optical sizes and notices.
2. **Draw a small set of surfaces.** Set grounds, inks, accent, dividers, focus, errors and control states
   in `tokens.ts`, `base.css.ts` and `contrast.ts`. Pair every ink with the ground it actually touches.
   Check body, quiet text, inline links, icons, selected controls and focus. A picture can defeat an otherwise
   good pair. Put words on a stable ground when the replacement picture is unknown.
3. **Allocate the space.** Define the site grid, reading width, item gaps, section padding and the larger
   break between thoughts. Choose which edges repeat across header, titles, body and footer. Test one
   sentence and a long paragraph in place. Set the default motion in `content.ts` so the page reads with
   movement off. Give the pack its identity and initial guidance.
4. **Compare two pages and a specimen.** Draw the sheet. Inspect the focus captures and `contrast.json`.
   Use `type.json` to estimate line length, then [measure the actual copy by role](../.agents/skills/theme-design/references/captures.md#check-line-length-by-role)
   at 1280 and 390. Compare with Foundation and the closest rival. View a page with a real shell, a heading, a form and
   rows of facts. The same gap can look adequate between cards and detach a label from its field.

```sh
npm run foundations -- --theme pressroom
npm run showcase -- --theme pressroom
# In another terminal, repeat at 768 and 360.
node scripts/measure.mjs http://localhost:4173/ --width 1280
```

Write the [usage map](../.agents/skills/new-theme/references/review-template.md) in `REVIEW.md`. Record a
role, its value or range, what a reader gains and a way to check it. For Pressroom, “the fee shares a row
with the date so two sessions can be compared, then goes below it before either wraps into the other” can
be tested on two long dates. “More breathing room” leaves every family to guess. Mark a decision about one
component or family as Kind `component`. Every other row is a rule of the map, and A2 approves the rules with the
foundations. Show the page and the sheet together at A2. Record which version the author saw.

## Make one journey work first

Build the shell and one complete kit route while the other components are still plain. Use the final fonts,
a first production picture, the copy an owner might type and a working destination. Keep this small enough
to discard. This work starts the content stage early and prevents an entire family inheriting a bad guess.

### Decide where each choice lives

| If the choice is… | Put it here | Check by changing… |
| --- | --- | --- |
| A colour, face or spacing shared across the site | Theme tokens, base CSS, the matching contrast pairs, variation overrides | Site styles and a foreign component on this theme |
| A job with editable fields, modes or slots | `component.json` and the neighbouring Svelte file | Insert from blank, edit one field, reset and reorder |
| A stress case or a state someone needs to inspect | `fixtures.json` next to the component | Its text length, data, parts or surrounding sections |
| A specific headline, link, divider setting or image focal point | That placement in a kit, layout or pattern | A second placement of the same component |
| A useful sequence of existing sections | A pattern or page layout | Insert in a project missing the intended destination |
| A menu choice or a relationship between pages | The kit, shell and real page or collection keys | Rename, visit a child route, go back through the menu |
| A date, author, price or title that should follow an edit | An entry field and the binding or query that reads it | Edit once, publish, reorder, withdraw, then open all consumers |
| A constraint the app cannot express | A [Studio gap](studio-gaps.md) with a minimal case | The same operation on a second theme and the pinned Studio |

For Pressroom, start the opening with two plain placements or editable kit elements. Test a wide picture
with a column of facts. If both sites need to line up *two* pulls and a finished print, sketch the inspector
for a “print sequence”. Can the owner replace just the second image, remove a step, change a caption and
reorder passes without breaking the result? Does it still make sense with one image in an unrelated site?
If a gallery and captions suffice, reuse them. Keep the precise crossing of these two inks in the art.
[Foundation](research/services.md#foundation) illustrates the boundary between a reusable framing option and
a focal point that belongs to one picture.

### Build the first family

1. **Shell.** Try the real business name, a long translated one, a logo, one link and a crowded navigation.
   Rank the action beside the menu at 1280. At 360 open the drawer, follow a child, return focus and check
   the first anchor below a pinned header. Resize with the menu open. End with a footer that helps a
   reader who arrived on an inner page find the next place to go.
2. **Contract.** Read the scaffold's manifest, source and fixtures together. Preserve the jobs the
   [Studio fills by name](../shared/builder-requirements.ts), including `layout.section`'s unrestricted
   content slot. Change a variant for a choice an owner understands. Introduce a new ID with
   `npm run new-component -- <id> <componentId>` when the job changes. Put it in the right place in Insert.
3. **Source.** Follow [SVELTE](SVELTE.md) and [the component playbook](PLAYBOOK.md). Keep one theme's
   Svelte files in that theme. Use generated runtime helpers. Read core tokens and classes as the host
   provides them. Give private variables portable fallbacks. Expose the parts the owner will actually
   select and make the inspector's first value match the rendering. Align the defaults in code and manifest.
4. **Content.** Read the inserted default as a stranger would. Use concrete sample copy and the correct
   `sampleDefault` annotations. Keep reusable control labels. Remove unsupported claims, logos, invented
   quotes, ratings, scarcity and results. Use the kit to supply working destinations with their labels.
5. **Cases.** Add fixtures for the intended composition, the smallest useful input, length extremes,
   an awkward count and each meaningful combination the independent variant cases miss. Try long unbroken
   words, no optional link, missing art, reordered rows, a slot containing a large child and a different
   ground. Inspect both the short page and the transition to the next section. Design what is left when a
   field disappears, including the space it used to occupy.

Run one set of captures before making siblings. These are runnable examples using existing themes.

```sh
npm run lint:design -- --theme foundation --component hero.split
npm run capture -- --theme foundation --component hero.split --states
npm run capture -- --theme foundation --component hero.split --site broadsheet
npm run capture -- --theme foundation --starter business --shell
npm run showcase -- --theme foundation --starter business
```

**Distinguish two comparisons.** First place the *same source* on another site's tokens and test that it
works. Then compare *different sources* solving the same job in their native themes. The second answers
whether the design adds something. [Find other usages](research/README.md#how-to-repeat-the-study). Read
the other implementations for decisions and pitfalls. Work from the brief and the new theme's contract.

### Extend the language

Move from the opening to a quiet inner title, the main list, an entry and the route's last action. Only
then extend the remaining families. Keep an inventory from `components/order.json`. An intentionally
unobtrusive block needs as much editing care as a hero. Useful questions by family follow.

| Family | Design question | Exercise |
| --- | --- | --- |
| Hero, introduction, media | What single detail carries the thought? | Replace the artwork with an ordinary portrait. [Mullion](research/products.md#mullion) asks what the frame may cut. |
| Features, team, logos, stats, testimonials | What distinguishes a list from an endorsement? | Try one, two, five, empty and reordered rows. Omit proof a business cannot supply. |
| Content, blog, search | Which item leads and what does the next publication displace? | Use [Octavo](research/publications.md#octavo) to test long titles, metadata, a new entry and no matches. |
| Tabs, FAQ, carousel, gallery | Can people identify, operate and leave the current state? | Change order with a selection active. Use keyboard, touch, focus return and reduced motion. Check hidden panels in print. |
| Pricing, data, shop | Which facts stay together during comparison? | Change the unit, remove one amount, try a long currency and an unconnected store. [Barrow](research/products.md#barrow) separates examples and inventory. |
| Calls to action, contact, forms | What happens on activation? | Remove the service, trigger errors locally, try long help text and a multi-line action. [Solway](research/services.md#solway) distinguishes asking from booking. |
| Layout and blocks | What happens inside another container? | Nest in a narrow column on a wide desktop, drag, reset, paste, change the grid and reverse direction. |

### Check what the owner can change

Each distinctive section has a visitor task and an owner edit from the brief. Decide what supports the
edit: a control, a slot for blocks, a data binding, or a design deliberately left fixed. The theme chooses;
no section needs a slot or a set number of controls. Two examples show the difference:

- **A useful slot.** Purlin's [job sheet](../themes/purlin/components/layout.job-sheet/component.json) has
  `work` and `details` slots. On Circuit Electrical's Lighting page the owner swaps the contact facts for
  another block while the checklist stays put, and details still follow work on a phone.
- **A design left fixed.** Waypost's [floorplan sheet](../themes/waypost/components/floorplan.sheet/component.json)
  offers plan rows and three layouts (Tabs, Side by side, Down the page), but no slot or crop. The owner
  replaces a drawing or rewrites a caption; each drawing keeps its proportions, with its caption and any
  download below it, so walls stay visible and facts stay with the right floor.

Pictures that depend on each other need the same decision for the sequence as a whole. Millbrook
Interiors' Home answers “can I see a room before paying to build it?” with a card model, the same corner
before and after a cut, and the finished kitchen. Owners with three unrelated photos keep a working page and
lose the story: on a desktop a portrait loses its subject in the panorama, and the words still promise a cut corner.
Their way out uses what Foundation already has: **Inset portrait** for one photo, the paired layer deleted
as a whole, words about the room actually shown, and the steps told in a text pattern. Record the visitor
question, the dependent pictures, what stays in the crop and the words that change, then render the
sample art, ordinary photos with a portrait, and no pictures with a longer heading, through the next
action at both widths. See [the worked example](IMAGES.md#when-the-pictures-tell-one-story), with Northline
Advisory's opening as the contrasting case.

For each family, and once for the IDs that share a decision, check and record in the brief's Progress:

1. **The edit.** Make the owner edit through the support named and follow it to the rendering and reset
   ([theme-component](../.agents/skills/theme-component/SKILL.md#design-the-edit-before-the-styling)).
2. **What Studio reads.** Run `npm run copy-check -- --theme <id> --component <componentId> --all`: each field
   `copyFields` declares shows only as words, a picture or rich text, never a destination or an ID
   ([#284](https://github.com/siteorigin/studio-themes/issues/284)). Read every use it reports, pending ones
   included, then change the markup, narrow the declaration, or record in `copy-review.json` why the use is copy
   all the same ([SVELTE](SVELTE.md)). Copy the section does not mean to offer stays undeclared.
   Where the section has an outline (a section with slots has none), it matches the rendering in fixtures
   that hide a part, repeat a list or change a heading level
   ([#283](https://github.com/siteorigin/studio-themes/issues/283)); record why a section with words and no
   slots has none. `shownWhen` covers exactly the marked text the markup shows only in some states, under
   the same conditions. The rules are in [SVELTE](SVELTE.md) and the pinned `studio/docs/themes.md`.
3. **Assistant examples.** Open a project from a kit that has the route, collection or host slot each
   example in `ai-examples.ts` needs, and record whether Studio's `examplesFor` returns it for that
   component. Studio drops one that does not validate
   ([#279](https://github.com/siteorigin/studio-themes/issues/279)).
4. **Rebuild.** Decide whether Make it my own can rebuild the section, once its code and manifest are final. Studio
   already refuses a shell part, form, store section, block, live list and player, so those declare nothing, and
   a section with `dependencies` can't. Read any other section's code, every option included, against the pinned
   `studio/docs/themes.md` ("Make it my own"). Refuse it where visitors would miss what its code works out: an
   arrangement set by the pictures' shapes or by grouping a list, a measured scale, a visitor's own choices or a
   search. A detail that varies with the list, such as a column count or a rule, is no reason to refuse. Give the
   reason this section has, not one another theme's section of the same ID gives. Then print its declaration and
   paste it into `component.json`, with `refused` where it applies:

   ```sh
   npm run build:fast -- --only <theme>
   npx tsx --tsconfig tsconfig.json studio/scripts/check-rebuild.ts dist/packs/<theme> <componentId>
   ```

   A later change to the section's code or contract ends its review: read it again and print the line again in the
   same change. `tests/rebuild-reviews.test.ts` names each one left behind.
5. **Another host.** Place the source on an unlike theme's site and repeat the edit there
   ([#281](https://github.com/siteorigin/studio-themes/issues/281)).

Use the linked checks once they land; until then record what was tried by hand and what was not.

## Turn the journey into a theme

Follow [CONTENT](CONTENT.md) for the DSL and [IMAGES](IMAGES.md) for the assets. Every site needs a reason
to exist. Set down the question each page answers, how someone gets there, the next real action and what
the owner changes. Sketch the page as a sequence of grounds, edges and heading ranks. Two adjacent
introductions usually mean one can go. The first phone screen of a contact page should help someone make
contact. It needn't retell the story of the business.

- **Assemble the records first.** Distinguish reusable source data from live project connections.
  A shared TypeScript array can make two initial pages agree. A collection binding or a list query lets
  them change together later. Choose the sort, filter, fallback and destination. Check zero, one and many
  entries, a missing optional field, a draft and a direct visit. See [Pavilion](research/places.md#pavilion).
- **Wire the kits.** Give each a unique `sampleSiteName`, actual `siteTypes`, specific tags, description,
  Home, routes, header, footer and a deliberate starting look. Check every label against the destination
  and every number against the same offer elsewhere. Repeat once without pictures, and once with ordinary
  photos in place of any [pictures that depend on each other](IMAGES.md#when-the-pictures-tell-one-story).
  Put useful edit instructions in the fields people will see; an image field's own description is not one
  of them yet ([Studio gaps](studio-gaps.md#boundaries-that-still-matter)). Keep notes to implementers out
  of visitor copy.
- **Extract reusable arrangements.** Insert each pattern away from the kit. Create a page with each layout,
  including `intro`, `services`, `about`, `contact`, `pricing` and `faq`. Inspect missing links, heading levels,
  slot content, sample text and the joins between sections. Test the entry and archive layouts with real
  entries. Add the content to its folder index and follow it through `content.ts` into `pack.ts`.
- **Give each variation a purpose.** A proofing table under bright light and a gallery on a dark wall have
  different needs. Vary tokens within the same structure. Check every kit in every look, including the base
  when a kit ships in a variation. Inspect type reflow, quiet marks, button edges and illustrations with
  transparency. Test a foreign component on these grounds.
- **Write guidance last as well as first.** Set `defaults.siteKit`, `entryLayout` where applicable,
  `motion` and the theme's own `switchFamily`. Read the actual Insert names, fields, variants and kits back
  into the pack description, `aiProfile.guidance` and `ai-examples.ts`. Cover routine owner requests such as
  adding a session, changing the hero, removing a fee and switching the look. Follow each instruction
  yourself. [Solway's profile](../themes/solway/pack.ts) tells the assistant which related fields to clear.

## Review what people get

Use [theme-design](../.agents/skills/theme-design/SKILL.md) when framing the first capture, again when
a family is ready, and at the whole-site review. It supplies local knowledge to the global `/design-review`
workflow. Give a reviewer one surface, a task and what must survive the change. Keep the same evidence
between rounds. Record what people can actually see, reach, change and recover.

| Pass | What to look at | What this pass can miss |
| --- | --- | --- |
| Catalogue | Kit covers at gallery size, desktop and phone first screen with the shell and the real sample name | How it reads after the fold |
| Page | Opening, first decision, transition, supporting detail, next action and footer. Compare Home with the quietest inner page | Whether an action works |
| Component | Default, variant axes, stress combinations, other hosts, native peers, mixed page | A stale entry or a result reached from another page |
| [Browser audit](../.agents/skills/theme-audit/SKILL.md) | Built routes including entries and archives, open controls, keyboard path, URLs and failure messages | What the editor selects and what a real project imports |
| [Studio](STUDIO.md) | Create with and without pictures, change the facts, insert and move, switch look, export and visit | Owner judgement, every possible edit, external services |

Start on the phone, then use a tablet and desktop. Scroll back up from the footer. Name the most expensive
mistake a visitor can make. In Pressroom that might be asking about an advanced class as a beginner because
“Beginner” moved under the wrong date. An improved heading will not resolve that. Preserve the relationship
between the facts and the correct link at every width. Make the same change in the editor and check it in
the export. Try the route without animation, with larger text, in the other reading direction and in print.

For a home page with collections, compare these two runs. Inspect the URLs in both reports. Try a second
look with `--variation <id>` and the base with `--no-variation`.

```sh
npm run capture -- --theme pavilion --starter conference --shell
npm run audit -- --theme pavilion --starter conference --widths 360,768,1280
```

### Read failures back to their source

| Evidence | First place to investigate | Countercheck |
| --- | --- | --- |
| Good in the fixture, wrong in only one site | Placement overrides, surrounding ground, data, crop, chosen variation | Insert from blank, then restore the placement one field at a time |
| Different sections fail on one ground | Base hooks, tokens, font stack and contrast pairs | Same source on a second host, different source on the suspect host |
| A foreign placement overflows | Assumed grid, font metrics, optional property or site-wide CSS | Long translation in a narrow column on both hosts |
| The outline moves but the picture stays put | Manifest part, editor marker, frame prop and scoped selector | Drag slightly, reset, compare computed boxes in canvas and export |
| A revised record and its card disagree | Snapshot in kit data, field mapping, filter, order, draft or hard-coded label | Add and then remove the first entry. Visit the direct URL too |
| A target measures small | The browser's box, visible label, extended hit area and its neighbour | Tap edges and the gap, then tab. Record what received each action |
| It works in a capture but fails after export | Stubbed runtime, generated route, sample import, processed image or Studio version | Compare the built audit site with a fresh Studio project at the pinned revision |

Bring the actual sites and the strongest before/after pair to B. Record the author's response against the
version shown. Route a change of intent back to A1 and a change of materials back to A2. A run held by
[run state](../.agents/skills/new-theme/SKILL.md#run-state) does this on its own as well: any change to the brief outside
Progress, or to the reference pool, reopens A1. Any change to the foundations the pack resolves (tokens, fonts,
base CSS, contrast pairs, default motion) or to a usage-map rule reopens A2, and the run goes back through each gate
in order. When `next` acts on an Approve, it checks the live previews again. The approval covers what that check
found. No render of them is kept. Revisit the same role
in every affected kit. [Owner review](../.agents/skills/new-theme/references/owner-review.md) shows how to
turn the feedback into decisions. Keep exceptions and untested states visible. A score cannot sign off a
broken contrast pair, a dead control or a missing journey.

## Choose the checks

Follow [the repository commands](../AGENTS.md#commands). Run design lint on the theme, select the affected
tests, then run those files, the type check and the fast build, all locally.
Here is an example selection for a change to a component's grid, fixtures and editor controls. Use the actual
merge base and changed set for your branch.

```sh
npx vitest list --filesOnly --changed "$(git merge-base HEAD origin/develop)"
npx vitest run tests/site-grid.test.ts tests/style-controls.test.ts tests/capture.test.ts tests/portability.test.ts
npm run typecheck && npm run build:fast
```

Leave the full suite to PR CI and the post-merge check. Choose additional evidence by what changed.

| Change | Useful tests under [tests/](../tests/) |
| --- | --- |
| Scaffold or Studio expectations | `scaffold`, `themes`, `ship-readiness`, `portability` |
| Fonts, base, surfaces or spacing | `foundations-sheet`, `design-lint`, `content`, `site-grid`, `text-measurement`, `text-button-arrow` |
| Manifest, runtime or defaults | `compile`, `sample-defaults`, `forms`, `style-controls`, `static-html` where declared |
| Kits, art and insertion | `content`, `sample-names`, `media`, `showcase`, `previews`, `kit-pictures` |
| Review and export tooling | `capture`, `audit`, `studio-launch`, `theme-rating`, `catalogue-site` |

## Hand it over

1. Replace the planned [theme entry](THEMES.md) with the design as built. Update the brief's progress,
   decisions, known exceptions, checks, evidence and remaining gaps. Compare the actual list of kits, fonts,
   looks, components and pages with the descriptions one last time. Every ID in `order.json` and every
   kit has a row in Progress with its [owner editing result](#check-what-the-owner-can-change).
2. Run `npm run build -- --only <id>` with thumbnails and a [Studio pass](STUDIO.md) on the final
   version. Include the revision, preview command, starter, a useful route to click, a change to try in
   the editor, the reports and anything still unverified in the handover. Use
   [theme-rating](../.agents/skills/theme-rating/SKILL.md) to assess each site kit and the pack as a
   whole against the agreed tasks. Record business fit, the weakest journey, editing limits and any
   blocked or incomplete result. A surface review score cannot stand in for these marks.
   Show one owner edit to a distinctive section surviving save, reopen and export at 390 and 1280 px
   ([the editor driver](STUDIO.md#agents-driving-the-editor)), and that section placed on another
   theme's site. Reuse a run whose revision and inputs still match. Where a kit's pictures tell one story,
   name the layers and choices an owner with unrelated photos should use
   ([IMAGES](IMAGES.md#give-the-owner-a-way-to-choose)). Keep three lists apart: checks
   performed, intentional exclusions with their reasons, and unresolved Studio limitations with their issues.
3. Keep unfinished work in `IN_PROGRESS_THEMES`. For a completed theme approved for inclusion, move
   its line to `PUBLISHED_THEMES`, add the [README](../README.md) row and record the agreed
   [rating and launch date](RATING.md#record-and-publish-separately). Check the version. Run
   [the catalogue picture check](IMAGES.md#check-the-catalogue-pictures), the ready-theme tests and
   `npm run sopack -- --only <id> --reproducible` using the local test key. Inspect the real covers,
   long captures, media and Insert previews. Revisit B if the visible result changed.
4. Review the diff against `develop`. Leave raw shots, prompts, local logs and builds out of the change.
   A pull request for the theme and a [production release](../AGENTS.md#publishing-a-theme) are separate
   actions. The latter has its own authorization and verification.
