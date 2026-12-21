/**
 * What a theme says of its sections for Studio's Make it my own (`rebuildReview` in a component's `component.json`:
 * studio/docs/themes.md, "Make it my own"), held to the code beside it. A review names the implementation that was read
 * by its hash, so a section changed since is offered by no Studio until someone reads it again. The app says nothing of
 * it, so a release is stopped before it is signed (shared/sopack.ts), as Studio's own packer stops one;
 * tests/rebuild-review.test.ts holds every theme to the same, and `releaseProblems` (shared/builder-requirements.ts) every
 * theme Studio offers.
 */
import type { ThemePack } from '@catalogue/pack';
import { rebuildReviewStops } from '@builder-scripts/packs/rebuild-reviews';
import { rebuildReviewProblems } from '@engine/rebuild-review';

/** Each review in a release that is malformed, was made of other code, or can't apply to its section, in one line. */
export const rebuildReviewsUnheld = (pack: Pick<ThemePack, 'id' | 'components'>): string[] => [
  ...pack.components.flatMap((def) => rebuildReviewProblems(def).map((problem) => `${pack.id}'s ${def.componentId}: ${problem}`)),
  ...rebuildReviewStops(pack)
];
