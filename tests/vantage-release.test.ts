import { expect, it } from 'vitest';
import { VANTAGE_PACK } from '@themes/vantage';
import { releaseProblems } from '../shared/builder-requirements';
import { componentProblems } from './helpers/theme-checks';

it('loads Vantage with valid item styles, defaults and portable type', async () => {
  expect(await releaseProblems(VANTAGE_PACK, process.cwd())).toEqual([]);
}, 30_000);

it('offers section controls and usable insert defaults in Vantage', () => {
  expect.soft(componentProblems(VANTAGE_PACK)).toEqual([]);
  const guide = VANTAGE_PACK.components.find((c) => c.componentId === 'content.service-guide');
  expect(guide?.parts?.root.styleControls).toContain('minHeight');
});
