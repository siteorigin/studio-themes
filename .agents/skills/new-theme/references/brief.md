# The working spec

Start `themes/<id>/BRIEF.md` with the author's goal, vision and any named constraints. Complete the outline
below. A short answer that predicts the design is better than a list of adjectives. See the
[worked example](../../../../docs/CREATION.md#worked-spec-for-pressroom), [how to decide](../../../../docs/research/decisions.md),
[Solway's comparisons](../../../../themes/solway/BRIEF.md) and [Foundation's concise intent](../../../../themes/foundation/BRIEF.md).
Keep a record of how earlier evidence changed the proposal.

```markdown
# <Name> (<id>)

## Goal and vision

<What will a visitor understand in one screen? What will the owner be able to do the next day?
Which visible detail will they remember? What would make us discard this direction?>

- Sites and people served, first decisions, ordinary owner inputs and constraints.
- Supplied requirements, accepted scope, exclusions, licence, unresolved permissions or capabilities.
- Distinguishing idea at gallery size, on Home, in a repeated list and deep in the site.
- Materials or objects that suggest the direction. Explain what each teaches and what to leave behind.

## Journeys and content

| Business and kit ID | Visitor's first question | Route to answer and next useful action | Owner change to prove |
| --- | --- | --- | --- |
| … | … | … | … |

For each kit, give the fictional business name, selected look, routes and keys, header, footer,
actions and destinations. Name the default kit. Map collection fields, queries, sort, empty states,
entry and archive layouts and page dependencies. Name any static selections. Explain what happens
without a picture, provider, price, optional contact detail or published entry.

These are the [tasks for rating](../../../../docs/RATING.md#fix-the-test-before-seeing-the-result).
Name an adjacent business for the owner to try with ordinary edits. Specify a new page to assemble,
a change of material to withstand and the weakest case you expect. Keep the shared scoring weights.

## Materials and composition

- Describe the mood against DESIGN §2 and where the page becomes expressive or quiet.
- Set the type roles, families, weights, fallbacks, reading measures and examples of a title and standfirst.
- Describe the grounds and inks, how the action stands out, the grid, grouping, edges and focus treatment.
- Describe motion and its still alternative. Name each proposed variation and the job it serves.
- Sketch the opening, a quiet page and the hardest list at 360, 768 and 1280. Give the order, dominant
  element and visual link to the next section. Discuss reflow, enlarged type and missing material.
- Give one real line of sample copy, one action label, its destination and what can actually happen there.

## Art plan

| Asset ID and uses | Story and medium | Reference or source and rights | Wide and narrow frames | Protected detail | Substitute and no-picture state |
| --- | --- | --- | --- | --- | --- |
| … | … | … | … | … | … |

Name the first shot to prove. Say what a series shares, which text stays editable and where it sits.
Include owner replacements, captions and alternative text. Track unresolved rights and missing assets.

## Components and editing

| Family or IDs | Structural choice and reason | Visitor task and owner edit | Support | Adverse case | Closest existing design |
| --- | --- | --- | --- | --- | --- |
| shell | … | … | … | … | … |
| … | … | … | … | … | … |

Cover all prefixes in the scaffold, including blocks, layout and shop. Name any added ID, the job
it performs, why a placement or variant is insufficient and which peers to compare. Under Support name
the control, slot, data binding or fixed design decision that serves the edit. Group IDs that share
a decision and name the exceptions. Add families and IDs that arrive after the brief here.

## How it differs

| Neighbour | What overlaps | What this theme changes | Reject the direction if… |
| --- | --- | --- | --- |
| … | … | … | … |

Compare against the current theme ledger. Describe what still distinguishes the design in greyscale,
without photos and on an inner page. List references or trends adopted, adapted, tried, deferred and
declined, each with its reason and what would change that choice. Include any open overlap findings.

## Progress

Local rubric target 8 when scored.

| Stage or decision | Result and evidence | Reviewed revision | Date | Open work |
| --- | --- | --- | --- | --- |
| A1 brief | pending | | | |
| Scaffold | pending | | | |
| A2 materials and usage | pending | | | |
| First journey | pending | | | |
| Content | pending | | | |
| Review | pending | | | |
| B showcase and sites | pending | | | |
| Handover | pending | | | |

| Family and IDs covered | Status | Weakest case or host | Distinctness and send-backs | Owner edit, declarations and rebuild | Score and scored revision if any | Verified revision |
| --- | --- | --- | --- | --- | --- | --- |
| shell | pending | | | | | |
| … | | | | | | |

| Kit and look | Route, visitor task and edit tried | Pictures present and absent | Review, examples and checks | Revision | Gaps |
| --- | --- | --- | --- | --- | --- |
| … | … | … | … | … | … |
```

Every ID in `components/order.json` and every kit the pack ships appears in a row. Mark each
owner-editing result as checked, excluded with its reason or limited by Studio with the issue that
tracks it. Record gate decisions as pending, approved or reopened with the reason. Progress is the only section a
run may change without reopening A1. Any other change to the brief after A1, however small, takes the run back to
A1 at its next gate. Preserve under-bar outcomes,
send-backs, owner exceptions and unjudged cases. Amend Progress after the referenced commit exists.
Keep lasting evidence in words, file paths and commands. Disposable paths alone cannot survive a new
worktree. Track later changes to the design in [the review record](review-template.md).
