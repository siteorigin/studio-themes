---
name: new-theme
description: >-
  Start, resume, check status or run one stage of a whole new SiteOrigin Studio theme. Turn a goal
  and vision into a spec, scaffold, foundations, components, working site kits, reviewed design and
  handover, with author decisions at the brief, foundations and finished sites. Also take a published
  theme through its author's review. For an existing component or page use theme-component or theme-page.
---

# Create a whole theme

Use [CREATION](../../../docs/CREATION.md) as the manual and [theme-design](../theme-design/SKILL.md)
for specialist judgement. The stages below own the branch, decisions and progress. Use
[theme-component](../theme-component/SKILL.md) and [theme-page](../theme-page/SKILL.md) within them.
One theme can have many reviewed surfaces without opening a PR for each.

```text
/new-theme <id> "<Name>"                           start or resume
/new-theme <id> --status                           read only
/new-theme <id> --stage brief|scaffold|foundations|components|content|review|handover
/new-theme <id> --stage components --family <prefix>
  [--bar 8]                                        local DESIGN §7 target when scored
```

## Start or resume

- **Status** reads the available brief and branch without switching, creating files, installing packages
  or starting a review. For another branch use `git show theme/<id>:themes/<id>/BRIEF.md`. Report the
  last evidenced stage, outstanding decisions and next step. Distinguish a missing record from pending work.
- **Otherwise** read [AGENTS](../../../AGENTS.md), [DESIGN](../../../docs/DESIGN.md) §§2, 4, 5 and 7,
  [THEMES](../../../docs/THEMES.md), existing brief, review decisions and supplied spec. Check the tree,
  current branch, base and commits. Use the assigned worktree or the theme's existing branch. For new work
  create `theme/<id>` from current `develop` unless the user supplies a branch. Preserve unrelated edits.
  Check for new Studio pins and shared fixes before final verification. Never edit the submodule in place.
- **Resume from evidence.** Committed Progress travels with the theme. The [local ledger](references/ledger.md)
  in `.tmp/new-theme/<id>/` stores working paths, choices, rejected findings and unfinished steps. If they
  disagree, inspect the diff and correct the ledger. Keep earlier gate decisions. For an interrupted
  family, recapture current source and reuse verdicts only for unchanged inputs. Never infer an approval
  from the fact that a file exists. Report where you are and continue.
- **Single stage** runs only that stage or family. Check its prerequisites against the actual branch.
  Name a missing prerequisite if it blocks the stage. A spec the author approved can supply A1.
  Do not manufacture missing records or silently redo accepted work.
- **A published theme's owner review** starts at A1 with no approvals, unless its records give the author's own.
  Follow [Reviewing a published theme](references/owner-review.md#reviewing-a-published-theme) for the brief,
  the usage map and the order of the gates.

## Run state

The run's position is held in code, not by instruction (#103). `npm run run-state` keeps the step, round and
approvals in the worktree's Git directory (`<git-dir>/new-theme/<id>/state.json`, where no command on the working tree
reaches it; `run-state show` prints the path), and the project's hooks (`.claude/settings.json`) print it at the start
of every turn. The evidence the run writes (pool, synthesis, previews, notes, packets) stays in `.tmp/new-theme/<id>/`. Start a new theme with `npm run run-state -- start <id>`. Adopt one begun before run state with
`--at <stage> --approved A1=<sha>[,A2=<sha>]`, naming the revisions the author approved. It opens A1 once, for the
reference pool, then continues at that stage. A2 opens too if the foundations or usage map moved since the named
revision, whose foundations are read from that commit. An existing state wins. One run per worktree.

- **Move only with `npm run run-state -- next <id>`.** It refuses a move the step table doesn't list, uncommitted work,
  and any commit since the step began that touched a path the step may not change, whoever made it. The steps are
  `brief`, `gate-A1`, `scaffold`, `foundations`, `gate-A2`, `components`, `content`, `review`, `rescore`, `gate-B`,
  `handover`. A round of notes runs `notes`, `trace`, `synthesis`, `decide`, `apply`, `rescore`, then goes to the
  earliest gate its findings reopened. There is no path from `apply` to a gate that skips `rescore`.
- **Each step changes only its own files.** The hooks refuse an edit or a commit outside them. At a gate only `BRIEF.md`
  and `REVIEW.md` change: values move in the usage map, never in `tokens.ts` or a component. In `components` and
  `content` the files that carry values (`tokens.ts`, `fonts.ts`, `base.css.ts`, `contrast.ts`) are closed. A value
  changes through a round, which writes it in the usage map first. A foundation changed anywhere else (the pack,
  the motion default in content) reopens A2 at the next gate. Working notes under `.tmp/new-theme/<id>/` stay open.
  The state, the hooks, this runbook and the run-state tooling are closed for the whole run.
- **Record evidence as it lands**: `npm run run-state -- score <id> <value> --commit <sha> --surface foundations|theme`
  for the design loop's score of the revision it reviewed, and `npm run run-state -- audit <id> <report.json>` for the
  gate's process audit.
- **The author ends a run** by answering Stop here at a gate. `next` resumes at that gate and turns the hooks back on.
  To release a checkout by hand, the author runs `rm "$(git rev-parse --git-dir)/new-theme/active"`: the hooks go quiet
  and `run-state` refuses to move the run until `start <id>` resumes it.
- **A visible change found at handover** goes back through B: `npm run run-state -- next <id> notes`.
- **Needs Claude Code 2.1.335 or later** (the `Interrupt` event that clears a dismissed question; `"onFailure":
  "block"`, which refuses a tool call when the hook can't start, needs 2.1.295).

The hooks guard against a run drifting off its step. They can't prove an answer came from the author's hand: another
process can drive the dialog (the [gate study](references/gate-answers.md)). So ask a gate only in a session the author
started in a terminal, with no hook that answers or rewrites `AskUserQuestion`.

## Author decisions

The normal sequence is **A1** for the brief, **A2** for materials on a real page, **B** for the finished
sites and showcase. Honour the user's explicit approvals, changes to the process and scope. Never approve
on their behalf or treat silence as consent. Resolve routine implementation choices between gates.

Every value is settled before a gate, by a DESIGN.md range, by reference synthesis or by the brief with the
reason given, and written in the usage map. A gate never asks the author to choose a value. Where candidates were drawn, the
packet shows the settled one beside the others ([owner review](references/owner-review.md), step 4).

At a gate:

1. Commit the work being shown. At A2 and B, start the live previews (`npm run showcase -- --theme <id> --watch`,
   and `--starter <kit>` on its own port for each kit at B) and list their addresses in
   `.tmp/new-theme/<id>/previews.json` (`[{ "url": "http://localhost:5173/" }]`). Each serves a stamp of the
   revision and site it renders, and the packet refuses one serving another revision, or another site than it
   showed. A1 shows the brief and the pool, and needs none.
2. `npm run run-state -- packet <id>` builds the packet at HEAD and checks it. It shows what changed
   since this gate's approval first, with the Decision IDs whose rows changed. Then come the live previews,
   the design loop's score, the round's findings and candidates, the process audit, and the question.
   A1 shows the brief and the reference pool instead of previews and a score. The packet fails on a
   preview missing or serving another revision, a score older than a change to the theme, a missing or
   failed process audit, and a value left open in the usage map or the brief. At A2 after an earlier
   approval it also fails on a token whose resolved value changed with no Decisions row, changed since
   then, naming that token. It fails while an earlier gate's approval no longer holds (below), and on a
   synthesis that measured a site outside the pool approved at A1. Resuming after Stop here continues the
   stopped step, so what was committed meanwhile is held to it. An answer counts only for the packet it
   was asked about.
3. Run the [process audit](references/codex.md#process-audit-each-gate) on the inputs digest the
   packet prints, record it, and build the packet again. A process failure blocks the gate like any
   other.
4. Show the packet, then ask its one question with `AskUserQuestion`: exactly the question it prints,
   the options **Approve**, **Change**, **Stop here**, nothing pre-filled. The hooks refuse any other
   question to the author during a run, and a turn at a gate whose packet passes doesn't end until it is
   asked. The header is `Gate <gate>` and each option keeps the description `run-state show` prints, so no
   option carries a value. The PostToolUse hook stores the author's answer. An answer that is exactly
   Approve or Stop here, character for character, is that answer. Anything else typed is Change notes.
   A dismissed question leaves the gate open, and only one session's question can be open at a time.
   Asking again sets aside every earlier answer not yet acted on, so a dismissed second dialog leaves
   nothing to act on, and `next` acts on nothing while a question is open.
5. `npm run run-state -- next <id>` acts on the stored answer. Approve first checks that every preview
   still serves the revision and site the packet showed, then records the gate as approved at the
   packet's commit (A2 with a snapshot of the effective foundations) and moves on. That last successful
   check is what the approval covers: no render is kept, so a preview that changes afterwards is not
   compared. Change opens a round of notes. Stop here stops the run. A message in the chat never
   approves.

Record the decision, date and revision in Progress as a summary of what the state recorded. Keep private
wording out of committed files. Process every change request through [owner review](references/owner-review.md).
Before the scaffold, keep findings in the brief or local notes and transfer the decisions to `REVIEW.md`
once the folder can hold it. The [gate study](references/gate-answers.md) records what a hook can see of
an answer. Its [probe](scripts/gate-answer-probe.mjs) is research tooling, separate from running a theme.

**An approval covers what it showed**, and `run-state` checks it against what each gate approved, not only
against the findings a round declared:

- **A1** reopens when `BRIEF.md` outside its `## Progress` section differs from the brief at the approved
  commit (any change, trailing spaces aside: code doesn't judge whether prose is material), when `pool.json`
  is not the pool it approved, or when a finding names A1. Changes to Progress alone leave it intact.
- **A2** reopens when the effective base foundations differ from the snapshot taken at approval, or a usage-map
  rule changed, or a finding names A2. The foundations are read from the pack the theme exports
  (`scripts/run-state-foundations.ts`), as the release reads it: every token by ID, the contrast pairs, the base
  CSS, the fonts with their files, and the default motion, wherever they are written (`pack.ts`, an imported
  module, a constant). Kit content, style variations and the rest of the pack don't count. The usage-map rules
  are the Decisions rows whose Kind is not `component` ([review template](references/review-template.md)).
- **Missing evidence counts as a change**: a commit that can't be read, or an A2 approval with no snapshot.
  A missing `pool.json` is restored from the copy kept at approval (the message names it). Foundations that
  can't be resolved stop the move.

`next` runs these checks at several points: when a round's rescore picks its gate, when a step enters a gate,
when an approval moves on (the later gates are checked too), on adoption, and when handover ends. A gate's
packet checks the gates before it. A moved approval reopens its gate, and the run goes there first. The gate it was
heading for follows, and Gate B follows at handover, so the run comes back through A1, A2 and B in order and then
continues where it was. A Change at a reopened gate carries on after the last gate still to pass. At a gate whose
earlier approval moved, the packet fails and says so. `npm run run-state -- next <id>` then takes the run back to
that gate with no answer, packet or revert needed. This includes foundations a base merge brought in. Nothing moves
while the gate's question is open. Show the difference at the next gate, beside a capture of the earlier rendering
where one was kept. After B take changed visible work back to B before handover.

## 1. Brief

1. Draft the [spec](references/brief.md) from the goal and vision. Ask only for material missing context.
   Work out a visitor journey, owner edit, phone and desktop compositions, data ownership, a distinguishing
   choice by family, first kit and a contrasting second use. Plan the [pictures](../../../docs/IMAGES.md)
   including the hardest replacement. Record the [tasks used at rating](../../../docs/RATING.md#fix-the-test-before-seeing-the-result).
   For each distinctive section name the visitor task, the edit its owner needs and what supports it:
   a control, a slot for blocks, a data binding or a design deliberately left fixed. Match scope to the brief.
2. Compare against every existing design. Use the [research](../../../docs/research/README.md) and
   [decision method](../../../docs/research/decisions.md) to say why each choice belongs here. The new
   theme owns its differentiation. Leave the neighbours unchanged. Test the closest comparisons with
   neutral colours and without photos. Keep a real rejection condition for each.
3. Save `themes/<id>/BRIEF.md`. An independent [overlap check](references/codex.md#overlap-stage-1) can
   challenge the draft. Address high overlaps and disclose any still open at A1. Record the approval. For a
   new theme add a short planned entry to `docs/THEMES.md` and keep its directory clear except for the brief.
4. Build the reference pool from the brief: 15 to 30 named sites, probed live and scored against its
   traits ([owner review](references/owner-review.md), step 4). Commit the brief and
   `npm run run-state -- next <id>` takes it to A1, where the author approves the pool with the brief.

## 2. Scaffold

- Follow [setup](../../../AGENTS.md#commands) and use the
  [affected checks](../../../docs/CREATION.md#choose-the-checks) throughout. Note the separate
  [Studio checkout](../../../docs/STUDIO.md) needed for real project checks. If missing, record the
  unverified steps while continuing independent work.
- Run `npm run new-theme -- <id> "<Name>"` once. Use the agreed licence (scaffold default MIT-0).
  Verify `IN_PROGRESS_THEMES`, empty content wiring and the plain contracts for every current Foundation
  ID in `components/order.json`. Test scaffold and portability and run the fast build.
- Run `npm run studio:check -- <id> --starters blank,showcase`. Confirm load and export. Keep design
  judgement for the authored components. Record and commit the scaffold.

## 3. Foundations

Follow the [foundations reference](references/foundations.md). Make the tokens, fonts, base CSS, contrast
pairs, description, guidance and motion default. Draw the sheet and focus views. Compare them against
Foundation and the closest peer. Check contrast on every ground and actual widths on a page with the
shell. Use the [independent sheet review](references/codex.md#foundations-stage-3) where available.
Re-render after changes. Create `REVIEW.md` from [the template](references/review-template.md) and write
the usage map. Bring that page, measurements, contrast summary and sheet to A2.

## 4. Components

Start with the shell and [one journey](../../../docs/CREATION.md#make-one-journey-work-first). Prove an
opening, facts or list, inner page and next action with the intended artwork, an ordinary replacement and
no pictures. Use the smallest real kit content needed to see these together. Record it for stage 5.
Then cover the remaining families from the actual order file. Respect `--family` when supplied.

For each family mark it designing, run [theme-component](../theme-component/SKILL.md), then the
[review brief and evidence](../theme-design/SKILL.md#supply-the-specialist-review). Check all its IDs.
Compare native peers by structure and reflow. Use the [distinctness check](references/codex.md#distinctness-stage-4)
where available. If it is a restyle, change the composition and recapture. After a second restyle verdict
keep the result the brief's move for the family favours, record both with the reason, and show the two side
by side at B. Preserve the send-back count on resume.

Then check its editing. Compare the IDs reviewed with `order.json`, adding any the brief did not plan.
Make the owner edit named in the brief through the support it names. Check the declarations Studio
relies on and the rebuild result with the [owner editing checks](../../../docs/CREATION.md#check-what-the-owner-can-change).
Record each family's result once in Progress, splitting out any ID that differs, and give a shared
decision one line in `REVIEW.md`.

Commit the family and record evidence against the revision. Show any below-target result with its
reason. Mark unavailable independent reviews unjudged. The optional local bar never changes the global
workflow's own score or stopping conditions.

## 5. Content

Run [theme-page](../theme-page/SKILL.md) across the planned sites. Complete their distinct journeys,
pictures and notices, collection and page layouts, reusable patterns, variations, defaults and metadata.
Check all [Studio-required IDs](../../../shared/builder-requirements.ts). Keep unsupported integrations
honest. Reconcile the actual components and sites against `aiProfile.guidance` and `ai-examples.ts`.
Give every kit in the pack a row in Progress, including kits added after the brief. Check that Studio
returns each assistant example in a kit that offers what it needs, and record the kit.

Exercise each kit, not just the default. Run the relevant content, names, media and portability checks.
Capture every kit with the shell. Use [theme-audit](../theme-audit/SKILL.md) on built routes and
[studio-test](../studio-test/SKILL.md) for real projects, including the picture-free and sample imports.
Record any inaccessible states, unsupported interactions or pending fixes before committing.

## 6. Review

1. Review the [whole result](../../../docs/CREATION.md#review-what-people-get). Walk Home to the key
   decision and back in each kit, read the full pages against the usage map, check the showcase and the
   reverse hosting sweep. Review the weakest real journey as one named surface. Use the global
   `/design-review` workflow where available, respecting its branch and PR scope. Within this branch
   use its diagnostic mode or an in-place critique as [theme-design](../theme-design/SKILL.md) describes.
2. A correction that changes the theme's source goes through a round (`npm run run-state -- next <id> notes`).
   Recheck it in the original case and on affected pages and hosts. Record the result and anything still
   unjudged. Keep the actual scored revision distinct from later unscored changes: `rescore` records the
   whole theme's score against the commit it reviewed before B.
3. At B, the packet shows revisions to earlier decisions first. Present the showcase, kits and real viewing routes.
   Use `npm run studio -- <id> --watch` after the author has quit any existing instance, and
   `npm run showcase -- --theme <id> --starter <kit> --watch --port <n>` with distinct ports for live
   kits. Include a change to try, the approved and revised evidence, remaining risks and under-bar
   items. Process notes through [owner review](references/owner-review.md).

## 7. Handover

Follow the [handover checklist](../../../docs/CREATION.md#hand-it-over). Record the actual design in
`docs/THEMES.md`, run the thumbnail build, review Insert and recheck the final sites. Use
`npm run studio:check -- <id> --variations all` with and without `--sample-images`. Preserve each report
before the next run. State explicitly if real Studio checks are still outstanding.

Bring the [owner edit evidence](../../../docs/CREATION.md#hand-it-over) together in Progress: an edit
that survives save, reopen and export at phone and desktop widths, and a placement on another theme.
Reuse earlier runs that still match the revision. Keep checks performed, intentional exclusions and
unresolved Studio limitations apart.

Use [theme-rating](../theme-rating/SKILL.md) on the final committed design. Return kit marks, the whole
theme result and evidence, or identify the missing checks. Reuse verified evidence for that revision.
If a consequential finding leads to changes, recheck them and revisit B for visible changes.

When a completed theme is approved for the published list, include its registration, README and
[editorial rating and launch date](../../../docs/RATING.md#record-and-publish-separately). Check
ship readiness and inspect the reproducible test-signed package, covers and captures. Keep an unfinished
theme in progress. Neither path dispatches a production release.

Summarise branch, commits, gate dates, family and kit coverage, changed contracts, failed or unverified
checks, reasons and how to try the theme. Stage only intended files. Open or update the PR into `develop`
when requested. Never include private notes, raw captures, generated build output or attribution in commits.
