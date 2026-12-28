import { expect, it } from 'vitest';
import { VANTAGE_PACK } from '@themes/vantage';
import { copyReport, copyReviewProblems, readCopyReview } from '../shared/copy-check';
import { packOf } from '../shared/release';

it('keeps plan names that supply an inquiry URL out of live copy editing', () => {
  const plans = VANTAGE_PACK.components.find((component) => component.componentId === 'pricing.plans')!;
  expect(plans.copyFields).toContain('plans.price');
  expect(plans.copyFields).not.toContain('plans.name');
});

it('accounts for the copy a guest can change in Vantage', () => {
  const root = process.cwd();
  const { pack } = packOf(VANTAGE_PACK, root);
  const report = copyReport(pack.id, pack.components, readCopyReview(pack.id, root));
  expect(copyReviewProblems(report)).toEqual([]);
});
