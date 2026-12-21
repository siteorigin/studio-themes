# {Name}: review

The theme's design decisions and the author's notes, gate by gate, with what the run made of them
(`.agents/skills/new-theme/references/owner-review.md`). The Decisions section is pasted into every design review's
brief for this theme.

## Decisions

An index: each decision lives in the code it governs (a token, a comment beside the component or stylesheet) and in
its check. The first come from the usage map at Gate A2, later ones from the author's notes. Each keeps its ID for
good; a changed decision is edited in place with the round that changed it. An editing decision shared by
several IDs (a slot they all offer, a composition kept fixed) is written once here, naming the IDs it governs,
and their Progress rows point to it.

Kind says what Gate A2 approves. A `usage map` row is a rule of the map: a relation between values every page keeps.
Changing one after A2 reopens A2, as a changed token, font, base CSS, contrast pair or default motion does. A
`component` row is a decision about one component or family, which later rounds may change without reopening it. A
row with no Kind counts as `usage map`.

| ID | Decision: role, value, what the reader gains | Kind | From | Synthesis | Where it lives | Check |
|---|---|---|---|---|---|---|
| {D1} | {A standfirst reads as one block with its heading: 55 to 70 characters and at least half the heading's measure, so the eye drops straight from one to the other} | {usage map, or component} | {A2, or round 1, 1.3} | {synthesized from 6 editorial front pages at 1280: 560 to 680 px} | {tokens.ts container.reading; HeroCentered.svelte} | {measure.mjs widths on every kit's home, 1280 and 768, or "review only"} |

## Round {N}: {gate}, {date}, {commit}

### Notes

{Each observation the author made, in their terms, written up in plain, neutral sentences.}

### Findings

| # | Observation | Measured (page, width) | Source | Question | Gate | Decision | Change | Before → after |
|---|---|---|---|---|---|---|---|---|
| {1.1} | {the gap under the menu} | {20 px, review/home at 1280} | {.so-header__brand padding-end space.md + .so-header__list padding-start space.2xs} | Rhythm | {A2} | {D4} | {ShellHeader.svelte: …} | {20 → 56} |
