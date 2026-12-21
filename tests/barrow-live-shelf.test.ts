/**
 * Barrow's live products when an owner edits around them (#293). On Alder Thread's Home the campaign's words, the shelf's
 * order and its choices change on their own. Under Make it my own, a design of the owner's own has no store behind it,
 * so it must never stand in for one: no store component is offered, and neither is any section that can hold one, since
 * a design could keep the shelf and not show it. Each site is made as the app makes it, on Barrow as the catalogue
 * installs it.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ComponentDefinition, InstanceNode, OwnerRef, ProjectState } from '@shared/types';
import type { EditOperation } from '@shared/ops';
import { keptReleases, listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { applyOperations } from '@pipeline/apply';
import { rebuildExclusion, rebuildRefusal } from '@engine/theme-rebuild';
import { BARROW_PACK } from '@themes/barrow/index';
import { packOf } from '../shared/release';
import { asPublished } from '../scripts/outline-check';

const previous = { packs: listThemes(), kept: keptReleases() };
beforeAll(() => registerPacks([asPublished(packOf(BARROW_PACK, process.cwd()).pack)]));
afterAll(() => registerPacks(previous.packs, previous.kept));

const KITS = BARROW_PACK.siteKits!.map((kit) => kit.id);
const site = (kit: string) => createStarterState(kit, 'Shop', true, 'barrow');
const isLive = (def: ComponentDefinition) => def.componentId.startsWith('shop.');
const home = (s: ProjectState): OwnerRef => ({ kind: 'page', id: s.site.pageOrder.find((id) => s.pages[id].route === '/')! });
const instances = (s: ProjectState) =>
  Object.values(s.pages).flatMap((page) => Object.values(page.nodes).filter((n): n is InstanceNode => n.kind === 'instance'));

/** A store the site is connected to. */
const STORE = { connectionId: 'shop-test1', provider: 'shopify', mode: 'live', shopDomain: 'barrow-test.myshopify.com', apiVersion: '2026-10', publicToken: '0'.repeat(32) };

/** The project as Studio saves it and opens it again, after the edits: a refused operation throws. */
const edit = (s: ProjectState, ops: EditOperation[]): ProjectState => JSON.parse(JSON.stringify(applyOperations(s, ops).state));

describe('Alder Thread Home when the owner changes the campaign and the shelf', () => {
  /** Home's own opening and shelf: the kit places the shelf under the opening, as a section of its own. */
  function start() {
    const s = edit(site('alder-thread'), [{ type: 'shopify.connect', connection: STORE } as unknown as EditOperation]);
    expect(s.site.shopify).toMatchObject(STORE);
    const owner = home(s);
    const page = s.pages[owner.id];
    const [opening, shelf] = page.rootIds.map((id) => page.nodes[id] as InstanceNode);
    expect([opening, shelf].map((n) => s.components[n.definitionId].componentId)).toEqual(['hero.split', 'shop.product-grid']);
    return { s, owner, opening, shelf };
  }
  const at = (s: ProjectState, owner: OwnerRef, id: string) => s.pages[owner.id].nodes[id] as InstanceNode;
  const chosen = (handles: string[]) => handles.map((handle, i) => ({ id: `it_${handle}`, product: { kind: 'product' as const, connectionId: STORE.connectionId, id: `gid://shopify/Product/${i + 1}`, handle } }));
  /** What the shelf shows: each choice whole, its store and product as chosen. */
  const choices = (n: InstanceNode) => (n.props.products as Array<{ id: string; product: object }>).map(({ id, product }) => ({ id, product }));

  it('keeps each choice, and the campaign picture’s product, through a new order, a cleared shelf and a reopened project', () => {
    const { s, owner, opening, shelf } = start();
    const set = (nodeId: string, prop: string, value: unknown) => ({ type: 'instance.setProp', owner, nodeId, prop, value }) as unknown as EditOperation;
    const picks = chosen(['lambswool-scarf', 'linen-shirt', 'heavyweight-tee']);
    const picked = edit(s, [set(opening.id, 'heading', 'Linen for the first warm days'), set(shelf.id, 'source', 'manual'), set(shelf.id, 'products', picks)]);
    const reordered = edit(picked, [{ type: 'instance.listMove', owner, nodeId: shelf.id, prop: 'products', itemId: picks[2].id, index: 0 } as unknown as EditOperation]);
    expect(choices(at(reordered, owner, shelf.id))).toEqual([picks[2], picks[0], picks[1]]);
    // The picture is the linen shirt's by its handle, not by its place, and the opening above is as it was edited.
    expect(at(reordered, owner, shelf.id).props).toMatchObject({ source: 'manual', pictureProduct: 'linen-shirt', picture: shelf.props.picture });
    expect((shelf.props.picture as { assetId: string | null }).assetId).toBeTruthy();
    expect(at(reordered, owner, opening.id)).toEqual({ ...opening, props: { ...opening.props, heading: 'Linen for the first warm days' } });
    const cleared = edit(reordered, [set(shelf.id, 'products', [])]);
    expect(choices(at(cleared, owner, shelf.id))).toEqual([]);
    expect(at(cleared, owner, opening.id)).toEqual(at(reordered, owner, opening.id));
    // Nothing the owner didn't touch moved: the shelf still reads the store, and every other section is the kit's.
    expect(at(cleared, owner, shelf.id).definitionId).toBe(shelf.definitionId);
    expect(cleared.pages[owner.id].rootIds).toEqual(s.pages[owner.id].rootIds);
    const others = (state: ProjectState) => Object.fromEntries(Object.entries(state.pages[owner.id].nodes).filter(([id]) => id !== opening.id && id !== shelf.id));
    expect(others(cleared)).toEqual(others(JSON.parse(JSON.stringify(s))));
  });
});

describe('Barrow’s live products and Make it my own', () => {
  const definitions = () => listThemes().find((t) => t.id === 'barrow')!.components;

  it('says of every one of its components what its review found', () => {
    const said = definitions().map((def) => {
      const refusal = rebuildRefusal(def);
      if (rebuildExclusion(def)) return expect(refusal, def.componentId).toBe(rebuildExclusion(def)), [def.componentId, 'never'];
      // A section with no review would be refused as unread: each has one, and is refused in its own words.
      expect(def.rebuildReview, def.componentId).toBeDefined();
      expect(refusal, def.componentId).toBe(def.rebuildReview!.refused ? `“${def.name}” ${def.rebuildReview!.refused}` : null);
      return [def.componentId, refusal ? 'refused' : 'offered'];
    });
    expect(said).toHaveLength(66);
    expect(said.filter(([, verdict]) => verdict === 'never')).toHaveLength(32);
    expect(said.filter(([, verdict]) => verdict === 'offered').map(([id]) => id).sort()).toEqual(['content.text', 'cta.banner']);
  });

  it('offers no store component, and no section that could hold one', () => {
    const live = definitions().filter(isLive);
    expect(live.length).toBeGreaterThan(0);
    for (const def of live) expect(rebuildRefusal(def), def.componentId).toMatch(/shows the store’s live products/);
    // A design can keep a shelf in a slot it shows only at times, and Studio's switch would not say so.
    for (const def of definitions().filter((d) => rebuildRefusal(d) === null)) expect(Object.keys(def.slots ?? {}), def.componentId).toEqual([]);
  });

  it('refuses a design made from any section a kit places live products in, and from the shelf itself', () => {
    for (const kit of KITS) {
      const s = site(kit);
      const nodes = new Map(Object.values(s.pages).flatMap((page) => Object.entries(page.nodes)));
      const holdsLive = (n: InstanceNode) =>
        Object.values(n.slots ?? {}).flat().some((id) => {
          const child = nodes.get(id);
          return child?.kind === 'instance' && isLive(s.components[child.definitionId]);
        });
      const sources = new Set(instances(s).filter((n) => isLive(s.components[n.definitionId]) || holdsLive(n)).map((n) => n.definitionId));
      expect([...sources].map((id) => s.components[id].componentId), kit).toEqual(expect.arrayContaining(['shop.product-grid', 'intro.page']));
      for (const id of sources) {
        const design = {
          type: 'component.upsert', name: 'My own', insertAs: 'section', rebuiltFrom: id,
          properties: { heading: { type: 'string', label: 'Heading', default: '' } },
          nodes: [
            { kind: 'element', id: 'root', tag: 'section', children: ['heading'] },
            { kind: 'text', id: 'heading', tag: 'h2', text: { $prop: 'heading' } }
          ]
        } as unknown as EditOperation;
        expect(() => applyOperations(s, [design]), `${kit}: ${s.components[id].componentId}`).toThrow(rebuildRefusal(s.components[id])!);
      }
    }
  });
});
