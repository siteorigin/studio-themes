---
name: theme-design
description: >-
  Use for any SiteOrigin Studio theme design work, from a goal, visual direction or image plan to
  improving an existing theme. Choose the right scope and provide the repository's specialist context,
  examples and capture plan for a design review. Load before framing a global /design-review of a
  theme, component, family, site kit, page, collection or style variation.
---

# Theme design

Start with a visitor's question and an edit the site owner must be able to make. Name a concrete success
condition at phone and desktop widths. For a simple change, one sentence and a pair of captures can suffice.
Work from the repository root. Use the paths below even if your client has no slash commands.

## Choose the smallest job that solves it

| Request | Lead skill | Finish with |
| --- | --- | --- |
| “Help me find a direction” or “why does this look wrong?” | Stay here. [Write the spec](../../../docs/CREATION.md#write-the-spec) or diagnose one surface | A testable proposal or evidence-backed critique |
| “Make the pricing table editable” or “design a new hero” | [theme-component](../theme-component/SKILL.md) | A portable, insertable contract, states and evidence |
| “Redesign Home”, “build a kit”, “add a session archive” or “replace this picture” | [theme-page](../theme-page/SKILL.md) | A working path through the site, including missing data |
| “Start or resume an entire new theme” | [new-theme](../new-theme/SKILL.md) | A staged theme with the author's decisions and handover |
| “Take a published theme through my review” or “here are my notes on this theme” | [new-theme](../new-theme/SKILL.md), from [Reviewing a published theme](../new-theme/references/owner-review.md#reviewing-a-published-theme) | The author's decisions at A1, A2 and B, each note traced to one |
| “Review and improve this design” | The installed global `/design-review` plus the brief below | The requested review, scoped to one named surface |
| “Rate this theme or kit”, “which businesses can use it?” | [theme-rating](../theme-rating/SKILL.md) | Evidence and a comparable rating or the missing checks |
| “Click through this theme” or “does it work inside Studio?” | [theme-audit](../theme-audit/SKILL.md) or [studio-test](../studio-test/SKILL.md), respectively | Browser or editor evidence, classified by cause |

For a broad improvement to an existing theme, map the affected kits, roles and families first. Fix a shared
cause once and check its consumers. Use the relevant steps of the lead skill inline. A handoff supplies
context, it does not start another branch, approval process or PR. Keep an audit or critique read-only when
that is what the user requested. Production [release](../release/SKILL.md) is a separate request.

## Establish the design

1. Read [AGENTS](../../../AGENTS.md), the theme's `BRIEF.md` and `REVIEW.md` where present, its entry
   in [THEMES](../../../docs/THEMES.md) and the files behind the rendered surface. Carry forward the
   author's actual decisions. Label inferred intent. For new work use [CREATION](../../../docs/CREATION.md).
2. Read [DESIGN](../../../docs/DESIGN.md) for house taste, the relevant foundations, family and rubric.
   Choose two [cases](../../../docs/research/README.md) with a similar problem and different solutions.
   Record what would transfer and what only works with that content. For any image work follow
   [IMAGES](../../../docs/IMAGES.md) from shot list to import without pictures.
3. Find the real consumers. Run `node --import tsx .agents/skills/theme-design/scripts/examples.mjs`
   for published kits and looks. Add `--theme <id>` for one authored pack, including work in progress,
   or `--component <id>` for matching definitions and placements. Also trace helpers, defaults, generated
   routes, assistant examples and runtime states. Check the [capture plan](references/captures.md).
4. State the design in terms a capture can disprove. Name the strongest thing to preserve, the most
   likely failure and the layer that owns it. If the goal changes, revisit the brief with the author.

## Supply the specialist review

- **Inside the global workflow**, bring [the theme brief](references/review-brief.md) into Steps 0–2
  and [the capture recipes](references/captures.md) into Steps 3–4. Use the installed skill's own standards,
  scoring, checkpoints, verification, branch and PR handling. This skill supplies the theme decisions.
  Do not invoke the global workflow again from inside a review.
- **For a standalone review** in Claude Code, name one route, component, family or coherent journey.
  Try `/design-review Purlin harbour-plumbing Home to the leaking taps service --medium ui`.
  The normal run commits and opens or updates a PR. Use it when that scope is intended.
- **Within other work**, keep the current branch and requested scope. In Claude Code use the global
  `--dry-run` diagnostic on that work when its preflight and branch handling fit. It reviews once without
  product edits, commits or a PR. Supply `--shots <dir>` for existing evidence. `--harness-only` commits
  the harness. Avoid launching a full PR workflow for every component of a theme.
- **Without that global skill**, apply the same ranked questions, local constraints, cases and comparisons
  in place. Describe the evidence, fix within scope and recapture. State who reviewed what and what was
  unverified. Never report a global run, independent verdict or score that did not happen.

Finish with the changed experience, the concrete viewing route, the cases and hosts checked, any owner
decisions affected and the risks left open. When implementing a change, follow the
[verification rules](../../../docs/CREATION.md#choose-the-checks) at the appropriate stage.
