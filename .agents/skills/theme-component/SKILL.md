---
name: theme-component
description: >-
  Create, redesign or repair a SiteOrigin Studio Svelte component or family in an existing theme.
  Use for manifests, variants, editable parts, drag handles, layout slots, runtime states, sample
  defaults, fixtures and rendering on another site's tokens. Also use for the component stage of a new theme.
---

# Create or change a component

Deliver a component that works when inserted into a blank page, in the intended composition and on another
theme's site. Keep the calling task's branch and scope. Use the [component playbook](../../../docs/PLAYBOOK.md)
for the build sequence and [SVELTE](../../../docs/SVELTE.md) for the exact contract. Work from the repo root.

## Define the job

1. Identify the theme and local ID or family. Read its entry in [THEMES](../../../docs/THEMES.md),
   `BRIEF.md` and decisions in `REVIEW.md` if present. State what a visitor should notice first, what
   the owner changes, and what the section should do when that input is absent.
2. Read `components/order.json`, the closest manifests, fixtures, source and actual placements. Run
   `node --import tsx .agents/skills/theme-design/scripts/examples.mjs --component hero.split` with
   the relevant ID. Read related helpers, layouts, patterns, kits, collection bindings and assistant
   examples too. Capture the existing version and its worst case before a redesign.
3. Choose the smallest useful change. One crop or headline belongs to [the page](../theme-page/SKILL.md).
   Keep the ID for the same job. Use an axis for an independent choice such as tone. Add fields for
   editable facts. Add a component when the job, fields or interaction would otherwise force unrelated
   versions into one inspector. Compare [Tenure's statement](../../../docs/research/services.md#tenure)
   and [Bramwell's one-off opening](../../../docs/research/services.md#bramwell).
4. For a new ID run `npm run new-component -- <theme> <componentId>`. The stub is a section. Adjust
   category, structure, defaults, label, icon, tags and position in Insert. Give a compact `block.*`
   intended for slots or columns `insertAs: "element"`. A new or changed Foundation contract also
   needs the matching [plain scaffold](../../../scaffold/README.md). Preserve switch family parity
   and [Studio requirements](../../../shared/builder-requirements.ts).

## Design the edit before the styling

For each meaningful change, trace **owner action → manifest field, part or slot → Svelte binding →
rendered result → reset**. Test the first small change as well as the endpoints. A control that appears
but does nothing is a defect.

| Owner action | Inspect | Test |
| --- | --- | --- |
| Replace words | Default, `sampleDefault`, `copyFields`, markers, heading level, `outline` | Long and empty copy. The empty edit target must still be reachable |
| Change the ground | Tone, `paint`, `so_o` hooks, actual foreground and background | Long text, focused action and errors on another host |
| Reorder a list | Item keys, per-item hooks, selected state and field names | Move the active item, remove it, then try two instances on one page |
| Resize a picture | Real frame, part, `clippedPictures` where applicable, crop, `sizes` and accessible name | Portrait, panorama, no image, focus point and reset. Follow [IMAGES](../../../docs/IMAGES.md) |
| Drag a divider | Preset, initial value, CSS sizing model, editor target and reading measure | Small first drag, both limits, mirrored layout, dense grid and a narrow parent |
| Add an action | Label, actual destination and state | Neither, one field alone, both, keyboard, touch and a long label |

Use Svelte 5, scoped single-class rules with contextual selectors in `:where()` and Studio's
generated runtime helpers. Respect portable tokens and classes. Keep the inspector, rendered conditions
and supplied defaults in step. For selection and reorder inspect [Rondo's tabs](../../../themes/rondo/components/tabs.showcase/).
For fine control over a picture inspect [Mullion](../../../themes/mullion/components/hero.split/).
Borrow the test that matters to the task. Keep the theme's markup and assets its own.

## Prove the component

- Add cases in `fixtures.json`. The generator already supplies `default` and one case per non-default
  axis option. Name the combinations that matter and add actual stress content. Include the intended
  composition, a different business, partial fields, missing media, long translation and narrow placement.
  For a family, inventory the IDs and record the weakest case of each.
- Follow the [evidence plan](../theme-design/references/captures.md) and
  [design brief](../theme-design/references/review-brief.md). For local changes run
  `npm run lint:design -- --theme <id> --component <componentId>`, then capture the native cases,
  the host sweep and the real page with shell. Compare an unrelated theme's *own* solution separately.
  Use the global review when requested. Respect its verification boundaries.
- Exercise keyboard, focus, touch, enlarged type, reduced motion, RTL and print where relevant. Check
  interactive states on the built site with [theme-audit](../theme-audit/SKILL.md). Verify actual
  insertion, edits and export with [studio-test](../studio-test/SKILL.md) for editor changes. Review
  any declared [static HTML checks](../../../AGENTS.md#publishing-a-theme) after source changes, and the uses
  `npm run copy-check -- --theme <id> --component <componentId> --all` reports for its declared copy
  ([SVELTE](../../../docs/SVELTE.md)): read each, pending ones included, then fix it or record why it is copy all
  the same.
- Run the [affected checks](../../../docs/CREATION.md#choose-the-checks). Inspect the Insert thumbnail
  from `npm run build -- --only <id>`. Report the contract change, affected consumers, which state and
  host limited the design, the edit tried and any unverified behaviour. For whole-theme work return
  family status and evidence to [new-theme](../new-theme/SKILL.md).
