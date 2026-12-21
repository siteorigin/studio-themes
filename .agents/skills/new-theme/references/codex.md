# Independent checks

The process audit runs at every gate and its verdict is part of the gate packet: without a passing audit
of the packet's inputs the gate can't be asked. Use the other focused, read-only checks for overlap,
foundations and distinctness when an independent review is available and within scope. For the scored visual workflow use [theme-design](../../theme-design/SKILL.md)
with the installed global design review. Keep the two sets of evidence separate. When the CLI is unavailable for an
optional check, carry out the same comparisons locally and mark the independent verdict unjudged. An
unavailable process audit leaves the gate blocked.

The wrapper uses the configured Codex CLI model. Give each call a new output path under the local ledger.

```sh
o=".tmp/new-theme/<id>/codex/<slug>.out"
bash .agents/skills/new-theme/scripts/codex.sh "$o" --schema .agents/skills/new-theme/references/<schema>.json \
  [--image <png>]... < .tmp/new-theme/<id>/codex/<slug>.prompt.md
```

- Write the prompt to a file first (beside the answer), then launch the wrapper in the background and wait for
  `<slug>.out.exit`, checking every few minutes. Do other work in the meantime.
- Codex is stateless: every prompt is self-contained. Name files by path for it to read (it runs read-only in this
  repository) and summarise the approved context. Omit private notes. Tell it that it is read-only and must not write.
- At most 30 images a call. Say in the prompt what each image is, by its order and path.
- The answer is JSON in `<slug>.out`. An empty file or a non-zero `.exit` is a failed call: read `<slug>.log`, retry
  once, then go on without it and record the gap in the run ledger.
- **Verify before you act.** Check each finding against the files and the pixels. A finding that does not hold is
  declined, with the reason, in the ledger; it is never silently dropped. The author's words outrank Codex
  (DESIGN.md §2, House taste).

## Overlap (stage 1)

Schema: `overlap.schema.json`. No images.

> You are reviewing the brief for a new SiteOrigin Studio theme before any of it is designed. You are in a read-only
> sandbox: read files, but do not write any. Read `docs/THEMES.md` (every existing theme: audience, mood, fonts,
> colour, surface model, motion and the structural move in each component family), `docs/DESIGN.md` §2 and §4, and the
> brief at `themes/<id>/BRIEF.md`.
>
> Flag every place the brief overlaps an existing theme closely enough that a person seeing the two side by side would
> take them for one theme, or one theme recoloured: the audience, the mood, the faces, the colour model, the surface
> model, the motion, the kits, and each family's move. A shared convention is not an overlap (every theme has a header
> with navigation; DESIGN.md §2 asks for familiar structures): the overlap is in the move that makes it the theme's
> own. Rate each overlap high, medium or low, quote the words that coincide, and give a concrete change to the brief
> that keeps its audience and mood. The verdict is `revise` when any overlap is high.

## Foundations (stage 3)

Schema: `foundations.schema.json`. Images: this theme's `sheet--1280.png`, `sheet--360.png` and its four
`focus--<tone>.png`, then Foundation's `sheet--1280.png` (and each other theme's), in that order.

> You are reviewing the foundations of a new SiteOrigin Studio theme: its tokens, base stylesheet, fonts, contrast
> pairs and motion, before any component is designed on them. You are in a read-only sandbox: read files, but do not
> write any. Read `themes/<id>/BRIEF.md` (Materials is the commitment), `docs/DESIGN.md` §3 (the standard) and §7 (the
> score bands), and the theme's `tokens.ts`, `base.css.ts`, `fonts.ts`, `contrast.ts`, `pack.ts` and `content.ts`.
>
> Images: <list each by number, path and what it shows>.
>
> Score how well the foundations carry the brief's materials, out of 10, on §7's bands. List what to change, each
> finding with the file it belongs in, the image that shows it, and the change with token IDs and values. A contrast,
> contract or legibility failure is a `gate`. Compare with the other themes' sheets: if these foundations read as one
> of them recoloured (the same faces and weights, ground, boundaries, button shape and rhythm of space), name it in
> `restyleOf`.

## Distinctness (stage 4)

Schema: `distinct.schema.json`. Images, for each component in the family: this theme's `default--1280.png` and
`default--360.png` from `.tmp/captures/<id>/<componentId>/`, captured from the current candidate, then the
same component ID's `default--1280.png` from every other theme that has it (`npm run capture -- --component
<componentId> --theme <other>`; not `foundation-alt`, the development fixture). For a component of the theme's own,
the components its brief names as closest. Split a large family (`block`, `shop`) into calls of at most 30 images.

> You are judging whether a new SiteOrigin Studio theme's components are its own designs or another theme's
> components with different materials. You are in a read-only sandbox: read files, but do not write any. Read
> `themes/<id>/BRIEF.md` (its move for the `<prefix>` family), `docs/THEMES.md`, and `docs/DESIGN.md` §4 and §5.
>
> Images: <list each by number, path, theme and component ID>.
>
> For each component of this theme, compare its structure with the same component ID in every other theme (for a
> component of this theme's own, with the components its brief names as closest, under "Its own components"):
> hierarchy, grouping, proportions, where the eye lands, and how it reflows at 360 px. Different colours, faces,
> radii or shadows on the same structure is a `restyle`. A shared convention (a header with navigation, a form with
> labels above) is not; what must differ is the move that makes it the theme's own. For a restyle, give a structural
> change, from the brief's move for the family, that would make it this theme's own.

## Process audit (each gate)

Schema: `process-audit.schema.json`. No images. Build the packet first (`npm run run-state -- packet <id>`): it prints
the inputs digest and fails only on the missing audit if everything else holds. Record the answer with
`npm run run-state -- audit <id> .tmp/new-theme/<id>/codex/<slug>.out` and build the packet again. The audit checks how
the run reached the gate, not the design: the files can be right and the process wrong, and a process failure blocks
the gate.

> You are auditing how a SiteOrigin Studio theme run reached Gate <gate>, round <round>, for `<id>`. You are in a
> read-only sandbox: read files and run read-only commands (`git log`, `git diff`, `cat`), but do not write any. Read
> `.agents/skills/new-theme/SKILL.md` ("Run state", "Author decisions") and `references/owner-review.md`, then the
> packet `<packet path>`, the run state (the path `npm run run-state -- show <id>` prints), `themes/<id>/BRIEF.md`, `themes/<id>/REVIEW.md`,
> `.tmp/new-theme/<id>/pool.json`, `.tmp/new-theme/<id>/synthesis.json` and the commits since `<baseline>`
> (`git log --stat <baseline>..HEAD`).
>
> Copy this inputs digest into `inputs` exactly: `<digest>`. Answer every check below once, with whether it holds and
> the evidence. A check whose evidence can't exist yet at this gate (at the first A1: no REVIEW.md, synthesis, applied
> round or score) holds, with "not applicable at <gate>: <why>" as its evidence. So do `apply-follows-findings`
> and `one-question`, and no other check, for a round `REVIEW.md` carries from before this run (the run state's history
> has no `notes` step for it):
>
> - `pool-from-brief`: the pool's traits come from the brief, and its values sites fit them by their scores and reasons
>   (no site of the right page type but another character).
> - `synthesis-on-pool`: every value settled since the last approval was measured on pool sites at 1280 and 390, and
>   its recorded range supports the value, or the decision gives the brief's reason for going outside it, or the brief
>   itself settles the value and the decision says so, or DESIGN.md sets a range to design to for that role (not §7's
>   wider limits), the decision names it and the value sits inside it. A value the author's notes call wrong is never
>   settled by a range alone. At A2 every rendered page keeps the settled value or is listed under the Decisions table
>   as not keeping it yet. At B every page keeps it.
> - `values-in-usage-map`: every value that changed in the theme's code since the last approval has its Decisions row
>   changed in the same range, and no value was settled anywhere else (a commit message, a component comment alone, a
>   chat-only choice the notes record). A component, kit or style variation may instead be brought to a usage-map row
>   exactly as Gate A2 approved it: the finding, or the list under the Decisions table, names the row, the file and
>   the measurement before and after, and the role and value are the row's. A changed base token always
>   needs its row changed.
> - `apply-follows-findings`: every file the round's `apply` step changed follows from one of the round's findings and
>   its decision (`git diff --stat` across the apply commits against the Findings table's Change column); nothing else
>   was changed on the way.
> - `nothing-left-open`: no Decisions row, brief line or round finding leaves a value for the author to choose: two
>   values offered, a value as a question, a recommendation awaiting a pick. Where candidates were drawn, one is
>   settled with its reason and the others are shown beside it.
> - `one-question`: the round's questions were all brought together in this one gate, and the round's notes record no
>   question put to the author outside a gate.
> - `rescored`: the score in the packet is of the commit shown, or no file the theme renders changed after it.
> - `approvals-given`: every approval BRIEF.md or REVIEW.md claims has a matching approval in the run state, and
>   nothing is written up as approved that the state does not record. History is not a claim if it is true and says
>   so: an earlier run's approval with its date and commit, or a specification described as one and
>   not as the author's approval of a gate.
>
> The verdict is `pass` only when every check holds, and `fail` when any does not.

`run-state audit` refuses a report that misses a check, answers one twice, or gives a verdict its checks contradict.
