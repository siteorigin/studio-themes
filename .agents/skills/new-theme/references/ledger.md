# Local work record

Keep `.tmp/new-theme/<id>/ledger.md` as a working log. It sits beside the run's evidence and never stands in for the
run state (`state.json` in the Git directory, which only `npm run run-state` writes: see
[SKILL](../SKILL.md#run-state)): the step, the approvals and the author's answers are what the state records. Append decisions, corrections and unfinished
steps. Summarise anything another checkout needs in the brief's Progress. Author-facing resolutions go in
`REVIEW.md`. Keep raw feedback, prompts, rejected art, temporary captures and machine paths out of commits.
A global design review uses its own ledger and lifecycle. Keep a reference to its result here.

```markdown
# <Name> work log

Branch and base | Current stage and family | Last verified revision | Next unfinished operation

## Decisions

| Date | Observation and context | Choice and reason | Trade-off | Gate affected |
| --- | --- | --- | --- | --- |
| … | … | … | … | … |

## Evidence

| Surface and revision | Goal and cases | Source, hosts, looks, widths | Evidence or run path | Verdict and limitation | Recheck |
| --- | --- | --- | --- | --- | --- |
| … | … | … | … | … | … |

## Art

| ID | Reference and rights | Trial path and selection | Placements | Crop, replacement and omission | Notice |
| --- | --- | --- | --- | --- | --- |
| … | … | … | … | … | … |

## Findings

| Case | What failed or must survive | Owning files and consumers | Action or reason declined | Result | Still open |
| --- | --- | --- | --- | --- | --- |
| … | … | … | … | … | … |

## Delivery checks

| Revision | Command, scope and report | Result or failure | Coverage missed | Next step |
| --- | --- | --- | --- | --- |
| … | … | … | … | … |
```

For a scored review name the actual scored revision. Record separate later evidence, send-backs, whether
distinctness was independently judged and any approved exceptions. A missing local file is a reason to
recreate the evidence from the recorded command, never to invent a result or repeat an approval.
