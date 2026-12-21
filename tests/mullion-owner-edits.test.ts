/**
 * Mullion's owner edits (#295): a photograph keeps what was chosen for it as the work is reordered, and a picture that
 * names a project leads to that project's page. Each site is made from its kit, edited through the operations the
 * editor sends, saved and opened again (a JSON round trip), and drawn as the export draws it.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { InstanceNode, ProjectState } from '@shared/types';
import { listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { applyOperations } from '@pipeline/apply';
import { MULLION_PACK } from '@themes/mullion';
import { renderCases } from '../scripts/capture-project';
import { packOf } from '../shared/release';

const previous = listThemes();
beforeAll(() => registerPacks([packOf(MULLION_PACK, process.cwd()).pack]));
afterAll(() => registerPacks(previous));

type Row = { id: string; large?: boolean };
const pageAt = (s: ProjectState, route: string) => Object.values(s.pages).find((p) => p.route === route)!.id;
const gallery = (s: ProjectState, pageId: string) =>
  Object.entries(s.pages[pageId].nodes).find(([, n]) => n.kind === 'instance' && Array.isArray((n as InstanceNode).props.images))! as [string, InstanceNode];
async function html(s: ProjectState, pageId: string) {
  const rendered = await renderCases({ state: s, cases: [{ name: 'page', pageId }] });
  try {
    return rendered.html(0).replace(/<!--[\s\S]*?-->/g, '');
  } finally {
    rendered.dispose();
  }
}
/** What the large frames of a page's contact sheet show, by their descriptions, and where each stands. */
const large = (page: string) =>
  [...page.matchAll(/<li class="([^"]*\bgallery__item\b[^"]*)"[\s\S]*?<img[^>]*\balt="([^"]*)"/g)]
    .map(([, classes, alt], at) => ({ at, alt, large: classes.includes('gallery__item--picked') }))
    .filter((f) => f.large)
    .map(({ at, alt }) => ({ at, alt }));

describe("Mullion's owner edits", () => {
  it('keeps the frame set large on Photographer’s contact sheet large wherever it moves', async () => {
    const s = createStarterState('mullion-photographer', 'Mira Field', true, 'mullion');
    const pageId = pageAt(s, '/services/');
    const [nodeId, node] = gallery(s, pageId);
    const rows = node.props.images as Row[];
    const chosen = rows.filter((r) => r.large);
    expect(chosen).toHaveLength(1);
    const before = large(await html(s, pageId));
    expect(before).toEqual([{ at: 2, alt: expect.any(String) }]);

    const move = { type: 'instance.listMove', owner: { kind: 'page', id: pageId }, nodeId, prop: 'images' } as const;
    // The frame itself, moved along the sheet; then another put before it.
    const moved = JSON.parse(JSON.stringify(applyOperations(s, [{ ...move, itemId: chosen[0].id, index: 9 }]).state)) as ProjectState;
    expect(large(await html(moved, pageId))).toEqual([{ at: 9, alt: before[0].alt }]);
    const passed = JSON.parse(JSON.stringify(applyOperations(s, [{ ...move, itemId: rows.at(-1)!.id, index: 0 }]).state)) as ProjectState;
    expect(large(await html(passed, pageId))).toEqual([{ at: 3, alt: before[0].alt }]);
  });

  it.each([
    ['mullion-photographer', '/about/', '/work/low-water/'],
    ['mullion-photographer', '/prints/', '/work/low-water/'],
    ['mullion-interiors', '/materials/', '/projects/the-oak-kitchen/']
  ])('leads from the work %s names on %s to its page', async (kit, route, to) => {
    const s = createStarterState(kit, 'Sample Studio', true, 'mullion');
    expect(await html(s, pageAt(s, route))).toContain(`href="${to}"`);
  });
});
