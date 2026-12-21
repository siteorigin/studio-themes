# Stage 3: the foundations

The foundations are everything a theme decides before a component is designed on it. They are [Theme] rules in
DESIGN.md's sense: a component cannot fix them and must not try. Get them right here and every family starts on a
good ground; get them wrong and every family's review spends its rounds on them.

The scaffold copied Foundation's files as a start. Replace their values from the brief's materials; keep their shape.
A published theme under review keeps its own files and seeds its usage map from them
([owner review](owner-review.md#reviewing-a-published-theme)).

## What each file decides

| File | Decides | Keep |
| --- | --- | --- |
| `tokens.ts` | colours, the two faces, the ten text styles, the space scale, containers, radii, borders, shadows | every core token (`CORE_TOKEN_IDS`: see `shared/core-contract.ts`), with the same IDs, groups and meaning; a theme may add tokens, and a component reads an added one only with a fallback |
| `fonts.ts` | the faces the theme ships and offers in Site styles | use `builtinFont` or ship a licensed `PackFontSource` with files and notice as in [Broadsheet](../../../../themes/broadsheet/fonts.ts). Give font tokens the exact registered stack |
| `base.css.ts` | buttons, links, rich text, focus, section hooks, form and header hooks, the runtime's dialogs and viewer, print | every core class styled (`CORE_CLASSES`); the tone rules (`--tone-inverse`, `--tone-brand` set `--so-surface-ink` and its pair); no rule reaching into one component's classes |
| `contrast.ts` | every colour pair the stylesheet and components set against each other | a pair for each: text and muted text on each ground, links, every button state, focus on each ground, errors; DESIGN.md §3.2 minimums |
| `pack.ts` | the theme's description and its AI guidance | guidance in the theme's own terms: its rhythm of tones, what opens a page, what to avoid |
| `content.ts` | `defaults.motion`: the entrance (`fade`, `lift`, `scale-subtle`) and its speed | none, if the theme is still |

DESIGN.md §3 is the standard for each: §3.1 type (a real scale, weight contrast, tracking that tightens with size),
§3.2 colour (two text tones, brand colour only for its jobs), §3.3 spacing, §3.4 shape (nested radii), §3.5 surfaces
(hairlines first, one elevation), §3.6 motion, §3.8 controls (focus that fits the shape, a pressed state).

## Distinct from the other themes

The foundations are where a theme first risks being another theme in other colours. Change the things a visitor sees
before they read a word: the faces and their weights, the ground and ink, how a boundary is drawn, the button's
shape, the rhythm of space. Foundation's sheet goes to the reviewer beside this theme's for exactly that reason.

## The usage map

The sheet shows each value on its own. A theme can pass it and still fail on the page, because what the author reads
is how values meet: a 12 px label over an 84 px heading, a wide headline over a narrow standfirst, two section
paddings stacked into one gap. The usage map decides those relations before any component is designed, as the first
Decisions in `themes/<id>/REVIEW.md` (`review-template.md`), each written as role, value and what the reader gains
(`owner-review.md`, "How a decision is written"), with an ID, Kind `usage map` and a check:

| Relation | The map says | Default |
|---|---|---|
| **Rhythm** | the tier for items within a section, for section to section, and for the one major break (after the hero), each gap made by one of them and measured from the type, not the box; a row or band a rule or ground change closes has the same space on both sides | DESIGN.md §3.3 |
| **Measure** | the width of each text role in characters (prose, a standfirst, a list of titles, a form, a caption) and the container each sits in | prose 65 to 90 characters (target 76), a lead 45 to 75, section copy 40 to 65, card text 25 to 50 (§3.1) |
| **Pairing** | how a heading's measure relates to the text beneath it, in a hero and in a section's opening | a standfirst at least half its heading's measure |
| **Type by role** | the size of each role (body, small print, labels, captions) and the step between neighbors | §3.1 |
| **Lines and edges** | where a hairline is drawn and which edges the header, sections and footer share | House taste (§2), Alignment (§4) |
| **Composition** | a page read top to bottom: which openings are centred and which keep the start edge, the run of grounds, and the step between a section's heading and the headings inside it | reference synthesis of front pages of the theme's kind |

Where DESIGN.md gives no range, or the brief needs a value outside it, settle it by reference synthesis on the pool
approved at A1 (`owner-review.md`, step 4) and record the synthesized range beside the decision. Every row is settled
before A2: the gate packet fails on a row that leaves a value for the author to choose. Approving A2 records the
foundations as the pack resolves them (tokens, contrast pairs, base CSS, fonts and their files, default motion). Any
later change to one of them or to a usage-map row reopens A2, wherever it was written (SKILL.md, "An approval covers
what it showed").

## The page slice

`npm run showcase -- --theme <id>` renders the scaffold's plain components on the new foundations, under the site's
header and footer. It is the first place the values are seen together. Measure it at 1280, 768 and 360
(`node scripts/measure.mjs http://localhost:4173/ --width <w>`) and bring every role to its decision before Gate A2:
the author approves the map and the slice beside the sheet. In a published theme the slice is the showcase and every
kit, and a component that breaks its row is listed under the Decisions table and changed after A2.

## The sheet

```sh
npm run foundations -- --theme <id>
```

Writes `.tmp/foundations/<id>/`:

- `sheet--1280.png`, `sheet--360.png`: every colour token, the contrast pairs measured (failures marked), every text
  style as a specimen in its own face, the space, radius, border, shadow and container scales, then the core actions
  (four buttons, links, a checked list, a light card) on each ground a section paints: the page, the soft ground, the
  dark one and the brand one.
- `focus--<tone>.png`: each ground with its primary action focused, to judge the focus ring.
- `contrast.json` gives every pair with its ratio. `sheet.html` is the page itself.
- `type.json` estimates the prose and lead widths from the body face at 1280. Check `body.loaded`,
  the family and the sample, then [measure actual lines](../../theme-design/references/captures.md#check-line-length-by-role).
  Record the range that worked for each role and the case that set its limit.

Before Gate A2: no failing pair, no horizontal overflow at 360 px, no missing core token (the sheet names any), and
`tests/portability.test.ts` green. The [capture plan](../../theme-design/references/captures.md) covers the first hover and focus sample from `--states`.
Check pressed, selected and open states in the built site. Check form fields there too. The base stylesheet gives forms only their colour and print hooks, and a field's look,
focus and error states are drawn by the components that have fields (`contact.form`, `block.signup`). A capture shows
a field at rest, so in stage 4 also open those sections in the showcase, tab into a field and send the form empty,
and look at the focus ring and the error messages.
