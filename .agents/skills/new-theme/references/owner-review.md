# Owner review: turning the author's notes into design decisions

At every gate the author looks at real output and says what they see, in their own words, in any order: "where does
the gap under the menu come from?", "nobody sets a hero headline that wide over a standfirst that narrow", "that
eyebrow is tiny". These notes are the most valuable input a theme gets. The reviewer's score does not replace them: a
theme the reviewer scores 8.5 can still fail the author's eye, and when it does, the system was missing a decision.

So a note is never fixed only where it was seen. Each one points at a decision the theme never made, or made and does
not keep. The run finds that decision, settles its value by reference synthesis when nothing settles it yet, writes it
where it governs, and applies it everywhere it reaches. The author writes notes and judges results. They never have to
say which token or component is at fault, and they never sort their own notes.

## How a decision is written

A decision says what a role does and what the reader gains, never only what to avoid:

- **Role, value, reader.** "A standfirst reads as one block with its heading: 55 to 70 characters and at least half
  the heading's measure, so the eye drops straight from one to the other." Not "never hold a standfirst to 464 px".
- **By role, not by page.** It names the role it governs (a standfirst, items in a section, a caption), so every page
  that has that role keeps it.
- **A range where the role allows one**, from DESIGN.md §3 or a reference synthesis, rather than one theme's number.
- **Fitting a scale is not a reason.** The reason is what the reader gains on the real page.

What a check fails on is the other side of a decision, and lives in the check, with its exceptions each named and
given a reason. A decision that can only be written as a prohibition is not ready: find what the role should do.

## Where a decision lives

Where it governs, so the next person meets it at the code they are changing:

1. **The value** in the theme's `tokens.ts` when a token carries it (a size, a width, a space step).
2. **The decision** as a comment beside the code it governs: the component, the base stylesheet or the layout that
   applies it, in the role, value and reader form above.
3. **The check**, when it is measurable: the measurement (`measure.mjs` gaps, type or widths), the pages and widths it
   runs on, and, once a check script or the capture gate can answer it, there, with the decision and its exceptions in
   the check's header. A decision with no check is held by review alone, and the index says so.
4. **The index**: one line in `themes/<id>/REVIEW.md`'s Decisions, for the [specialist brief](../../theme-design/references/review-brief.md) and a break is a finding that names the decision.

A decision holds for one theme until the author says it holds for every theme; then it moves into `docs/DESIGN.md`
(§2 House taste or §3 foundations) and the theme's line points there.

## What REVIEW.md holds

`themes/<id>/REVIEW.md`, committed with the theme (the template is `review-template.md`), holds two things and nothing
else:

- **Decisions**: a short index, each with an ID (`D1`, `D2`…), the decision in one line, where it came from, its
  synthesis, where it lives and its check. The first ones are the usage map at Gate A2 (`foundations.md`); every round
  of notes can add or change them.
- **Rounds**: one section per round of notes, dated, naming the gate and the commit the author looked at, with the
  notes first and the findings below them as the run's reading. REVIEW.md is committed and public, so the notes are
  written up, not pasted: each observation the author made, in their terms and with their examples, in plain,
  neutral sentences. No profanity, no asides about people or tools, nothing private, and nothing added, softened or
  dropped. Every note is recorded. The author's own words, as given in the conversation or
  on the pull request, go to `.tmp/new-theme/<id>/notes-<round>.md` and are never committed.

## Which gate takes which note

Notes arrive wherever the author sees the problem. Each finding is routed by what it would change, not by where it
was said:

| The finding would change | It belongs to | Examples |
|---|---|---|
| Whether an element exists, what it is for, which pattern carries it | **A1**, the brief | an eyebrow over the hero, an action in a centered masthead, stockists set as a quote, a margin note |
| A value, or which value a role uses | **A2**, the foundations and the usage map | a heading and its standfirst, the measure of prose, the smallest size of a role, the gap between sections |
| How one section or page is composed with approved values | **B**, the theme | the footer's spacing, the gap under the nav, an archive list's width, an aside stranded from its text |

The round's Findings table names that gate in its Gate column (`A1`, `A2`, `B`, or `none` for a correction within rules
already approved), and `run-state` routes the round by it. A finding that changes something an earlier gate approved
reopens that gate: the change and its reason go in front of
the author at the next gate, beside what they approved ([author decisions](../SKILL.md#author-decisions)). A note given
at Gate B about a value is still an A2 question, and the usage map is corrected, not the one page.

## Reviewing a published theme

A published theme can come to its first owner review with a `BRIEF.md`, no usage map and no approval the author gave on
seeing its pages. It still goes through A1, then A2, then B. Most of what those gates show already exists, and
`run-state` goes from A1 to `foundations` without the scaffold.

1. **Start with no approvals:** `npm run run-state -- start <id>`, in a new worktree if this one holds a finished run
   of the theme, since `start` would only bring that one back. Publishing a theme doesn't approve its brief, and nor
   does a specification the author accepted before there were pages to see. Start the same way when the records do give
   the author's own A1 or A2, and leave out `--approved`: A1 is asked again anyway, for the reference pool, and an
   adopted A2 that has moved goes from A1 straight back to A2, with no step in which to correct the map.
2. **At `brief`, make the records true.** Correct the brief where the theme has moved away from it. List A1, A2 and B
   as pending in its `## Progress`, adding that section if there is none. An earlier approval stays only as history,
   wherever the brief states it: the author's own with its date and commit, a specification as a specification.
   Then build [the pool](#the-pool-built-from-the-brief). `REVIEW.md` can't change until the run is at A1. If it claims
   an approval or leaves a value open, correct it there, before the packet. Rewrite an open row as the value that
   ships, with nothing in it still to decide. Step 3 settles it.
3. **At `foundations`, seed the usage map from the theme as it ships.** Measure every kit's home at 1280, 768 and 360
   with `measure.mjs`, and a page or showcase section for each role no home has, such as prose or a form. Count
   [line lengths](../../theme-design/references/captures.md#check-line-length-by-role) from a capture of every kit page
   at 1280 and 390, since `measure.mjs` gives only pixel widths. Write each relation in
   [the usage map](foundations.md#the-usage-map) as a row, with `Seeded, <commit>` in its From cell. Rows `REVIEW.md`
   already has keep their IDs. That a value ships is not a reason for it: each row gives the brief's reason or the range
   DESIGN.md sets for that role, and a value with neither is settled by
   [reference synthesis](#step-4-reference-synthesis) before A2.
4. **Settle the rule even where the theme doesn't keep it yet.** The base tokens, fonts, contrast pairs, base CSS and
   default motion change in this step, and the row says what shipped. A component, kit or style variation can't change
   until `components`, after A2. List each one under the Decisions table, where the author sees it with the map: the
   decision's ID, what the page measures now and the file to change. Add the result there once it is fixed. The row
   itself stays as approved, because any edit to a usage-map row reopens A2.
5. **Show the map at A2 before working through notes.** The previews are the showcase and every kit, so the author
   judges the map on the finished pages and can answer Change with notes on anything there. Each note is then traced
   against a map they have seen. Starting at B isn't possible: its packet fails until A1 and A2 are approved. Keep notes
   the author gave earlier in `.tmp/new-theme/<id>/` and add them to the round that A2's Change opens. If the author
   approves A2, open the round from the next step with `npm run run-state -- next <id> notes`.
6. **Go on to B.** `components` and `content` change only what the map and the notes ask for. Measure each listed page
   again, so none is left unmet at B. At handover the theme keeps its registration and launch date. Its version rises
   with the next [release](../../release/SKILL.md), after the run.

A review that began before run state starts the same way, and its rounds keep their numbers. Its last round needs its
Findings table before A1's packet passes.

## Step 1: split the notes into observations

A note often holds several observations ("the hero is wide, the standfirst narrow, and the eyebrow is tiny"). Split
them, and give each an ID (`1.3`: round 1, observation 3) with the page, variant and width it was seen at. Repeats of
one observation on other pages are kept as extra places, not new observations.

## Step 2: trace each observation to its source

Open the page it names and measure it before forming a view:

```bash
npm run showcase -- --theme <id> --starter <kit> --watch --port 5173   # a kit, live
node scripts/measure.mjs http://localhost:5173/<page>/ --width 1280      # and 768, 360
```

`measure.mjs` prints every vertical gap with the margins, paddings and gaps that make it, every font size in use, and
every width a text block is held to, each named by the tokens its parts use or marked `off-token`. A value that
matches a token by number is a lead, not proof: open the declaration that wins (the component's style, the base
stylesheet, the layout) and name it. Write the finding as the measured fact and its source: "nav to hairline is
20 px: `.so-header__brand` padding-end `space.md` + `.so-header__list` padding-start `space.2xs`; neither is a rhythm
tier".

Line length is measured in characters on real copy, not only in pixels: the same 464 px is a good measure for body
text and a cramped one for a list of titles.

An observation about purpose or structure rather than a number ("a list set as a quote", "why is there an eyebrow at
all") is traced to the component, property and content that produce it.

## Step 3: group by cause into questions

Observations repeat across pages because they share a cause. Group them by the question they raise, not by page:

| Question | Typical notes | What answers it |
|---|---|---|
| **Rhythm**: which tier does each relation use? | "where does that gap come from", "cramped", "the footer spacing is wrong" | the spacing tiers (DESIGN.md §3.3) and the usage map's line for that relation |
| **Measure**: which width does each role get? | "fat, skinny, fat, skinny", "why 464", "headline wide, standfirst narrow" | the container and reading widths, and how a heading pairs with the text beneath it |
| **Type**: the size of each role, and the step between neighbors | "too small", "12 px next to 84 px" | the text tokens, and which role uses which |
| **Purpose**: what is the element for, and is it the right one? | "why is there an eyebrow", "a list forced into a quote", "what is that doing on the right" | the brief's description of the element, the component's markup, defaults or variant |
| **Structure**: how is this pattern usually built? | "who puts a button in a centered masthead" | the component's composition, settled by reference synthesis |
| **Lines and edges**: where are hairlines drawn, and which edges are shared? | "lines everywhere", "doesn't line up with the body" | DESIGN.md House taste and Alignment, and the shared edges |

Then decide the layer that owns the cause (DESIGN.md "Theme-level and component-level rules"): a token, the base
stylesheet, a layout, one component, a kit, or the copy. A question the theme has already decided (and does not keep)
goes to step 5. A question nothing decides yet goes to step 4.

## Step 4: reference synthesis

A value nothing settles yet is settled by measuring how comparable, well-made sites do it, never by opinion. The sites
are chosen for the theme's brief before any question is asked of them, and the author approves them at A1: a pool of
pages of the same type but another character answers a different question (a run that measured any front page found 11
of 18 looked nothing like the theme, and its "start-aligned on 17 of 18" came out the other way on a pool chosen for the
brief).

### The pool, built from the brief

1. **Name the traits.** From BRIEF.md, write the three to six traits a reference has to share for its numbers to bear on
   this theme: what the product is, how type leads, the face's kind, the surface, the colour model. "The product is
   writing; type-led; serif text; a publication's shell; paper surfaces; one colour."
2. **Name candidate sites and probe each live.** Publications, studios, shops the brief's audience would know, found by
   name and by the brief's own references, then opened at 1280 and 390. Section and landing libraries (One Page Love,
   Landingfolio, Mobbin) can't select for a brief (on Broadsheet they hit 0 of 39, 0 of 2 and 1 of 22) and never
   supply the pool.
3. **Score each against every trait**: 0 misses, 1 partly, 2 fits, with one line of reason from what the probe showed.
   Keep 15 to 30 sites whose scores fit the brief as `values` sites. A near miss with a useful layout (the right
   structure in the wrong face or colour) can stay as a `structure` site: it informs composition and never a value.
4. **Write it to `.tmp/new-theme/<id>/pool.json`**, which `run-state` checks before the brief may go to A1:

   ```json
   {
     "traits": [{ "id": "type-led", "text": "type leads; pictures are secondary" }],
     "sites": [
       {
         "name": "…", "url": "https://…", "probed": "2026-12-08",
         "scores": { "type-led": 2 }, "why": "headline-led front, serif text, no hero picture",
         "use": "values"
       }
     ]
   }
   ```

5. **The author approves it at A1**, as part of the gate packet. The approved pool is pinned: a later change to it goes
   back through A1, and every gate after it refuses a synthesis that measures a site outside it.

### Each question, within the pool

1. Find the page or section in the pool that carries the role in question (an article's prose, a masthead, a
   subscription form) on at least five `values` sites.
2. Measure each with the same tool at 1280 and at 390 (`node scripts/measure.mjs <url> --width 1280`, then 390), after
   its fonts load. Note the copy length and the face, since both move a measure.
3. Synthesize a range and read the outliers before trusting it.
4. Record it twice. Beside the decision in REVIEW.md: the range, the number and kind of pool pages, and the widths
   ("synthesized from 6 pool front pages at 1280 and 390: standfirst 560 to 680 px, 55 to 70 characters"). In
   `.tmp/new-theme/<id>/synthesis.json`, the pages themselves, which `run-state` checks against the approved pool:

   ```json
   {
     "questions": [
       {
         "id": "5.2", "round": 5, "role": "body size", "decision": "D8", "range": "17 to 21 px at 1280",
         "pages": [{ "url": "https://…/essay", "widths": [1280, 390] }],
         "candidates": [
           { "value": "20 px, 18 on a phone", "settled": true, "slices": { "1280": ".tmp/…/d8-20--1280.png", "390": ".tmp/…/d8-20--390.png" } },
           { "value": "18 px", "settled": false, "slices": { "1280": ".tmp/…/d8-18--1280.png", "390": ".tmp/…/d8-18--390.png" } }
         ]
       }
     ]
   }
   ```

   The pages, their URLs and where they were found stay in `.tmp/`, never in a commit, a pull request or the repo.

A section library may still show how a pattern is usually built when the pool has no example: for structure, as a last
resort, never for a value, and named as such.

### Settling the value

The range is evidence for a decision, not the decision. Place the theme where its brief sits in the range, never at a
median by default. The theme's value sits inside it unless the brief's character needs it outside, and then the
decision says why. A measurement never overrules the author's direction ("too tight") toward its opposite.

When the range includes the value the author has called wrong, the range can't settle it alone. Draw two or three
candidates on the real pages at 1280 and 390, look at them yourself first (DESIGN.md House taste, "No change without a
look"), then **settle one by the brief** and write it, with the reason, in the usage map. The others go in the gate
packet beside it as page slices at the same widths (`candidates` above, exactly one `settled`). The author answers the
gate as always: Approve, or Change with notes that may name another candidate. The run never puts the choice to the
author as a question: a gate offers only Approve, Change or Stop here, and a value left open fails the packet.

## Step 5: write the decision where it governs

One decision per question, written as above and placed as "Where a decision lives" says: the value, the comment beside
the code, the check, and the index line.

## Step 6: apply it everywhere it reaches

Fix the cause at the layer it belongs to. A token moves every component at once; a component decision goes to every
component with that role, not only the one the author saw; a usage decision is measured on every page of every kit
and the showcase. Measure again at 1280, 768 and 360, and record before and after in the round's findings. Review the affected surface with those decisions in the [theme brief](../../theme-design/references/review-brief.md).
Record the rendered recheck separately from any independent score.

## Step 7: back to the gate

Re-score the applied result with the design loop and record the score against the commit it reviewed
(`npm run run-state -- score`): once the theme renders, a round never reaches a gate unscored. A round before the
scaffold changes only the brief, and goes to A1 without a score. Then go to the earliest gate the round's findings
reopened (the Findings table's Gate column), or whose approval the round's changes moved: the brief outside Progress
or the pool for A1, the resolved foundations or a usage-map rule for A2 (SKILL.md, "An approval covers what it
showed"). `next` from the rescore picks it. Build its packet (`npm run run-state -- packet <id>`): what changed
since that gate's approval first, the live previews at this revision, the score, the round's findings table
(observation, measurement and source, question, decision, change, before and after), the candidates beside each
settled value, and the process audit. Ask the packet's one question. The author's next notes open the next round.

Every note ends in a decision. The author's observation is the evidence that something is wrong; the trace says why,
and the synthesis sets the value. A synthesis compares like with like: the gaps inside one page with each other, a
role's size with its neighbors', not one site's number with another's in isolation.

## Keeping the system small

- One note does not make a house decision. A decision moves into DESIGN.md only when the author says it holds for
  every theme.
- Change a decision in place rather than adding a second one beside it. Two decisions about one role are one too
  many.
- A hard check only for what is stable and repeatable. Purpose, optical balance and whether an aside feels attached
  to its text stay with the author: measurement proves the agreed geometry, it does not decide whether the theme
  works.
