/**
 * Barrow's live products when an owner edits around them (#293). On Alder Thread's Home the campaign's words, the shelf's
 * order and its choices change on their own. Under Make it my own, a design of the owner's own has no store behind it, so it must never stand in for one: no store component is offered, and a section that is offered
 * keeps the live shelf placed in it, by node, with the products it was given. A design with no place for the shelf is
 * refused rather than switched without it. Each site is made as the app makes it, on Barrow as the catalogue installs it.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ComponentDefinition, InstanceNode, OwnerRef, ProjectState } from '@shared/types';
import type { EditOperation } from '@shared/ops';
import { keptReleases, listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { applyOperations } from '@pipeline/apply';
import { switchBatch, switchRows } from '@pipeline/rebuilt-switch';
import { rebuildRefusal } from '@engine/theme-rebuild';
import { BARROW_PACK } from '@themes/barrow/index';
import { packOf } from '../shared/release';
import { asPublished } from '../scripts/outline-check';

const previous = { packs: listThemes(), kept: keptReleases() };
beforeAll(() => registerPacks([asPublished(packOf(BARROW_PACK, process.cwd()).pack)]));
afterAll(() => registerPacks(previous.packs, previous.kept));

const KITS = BARROW_PACK.siteKits!.map((kit) => kit.id);
const site = (kit: string) => createStarterState(kit, 'Shop', false, 'barrow');
const isLive = (def: ComponentDefinition) => def.componentId.startsWith('shop.');
const home = (s: ProjectState): OwnerRef => ({ kind: 'page', id: s.site.pageOrder.find((id) => s.pages[id].route === '/')! });
const instances = (s: ProjectState) =>
  Object.values(s.pages).flatMap((page) => Object.values(page.nodes).filter((n): n is InstanceNode => n.kind === 'instance'));

/** A store the site is connected to, and two of its products, as an owner chooses them. */
const STORE = { connectionId: 'shop-test1', provider: 'shopify', mode: 'live', shopDomain: 'shop.example', apiVersion: '2026-10', publicToken: '0'.repeat(32) } as const;
const CHOSEN = ['oak-stool', 'ash-lamp'].map((handle, i) => ({ product: { kind: 'product', connectionId: STORE.connectionId, id: `gid://shopify/Product/${i + 1}`, handle } }));

/** The project as Studio saves it and opens it again, after the edits: a refused operation throws. */
const edit = (s: ProjectState, ops: EditOperation[]): ProjectState => JSON.parse(JSON.stringify(applyOperations(s, ops).state));

describe('Alder Thread Home when the owner changes the campaign and the shelf', () => {
  /** Home's own opening and shelf: the kit places the shelf under the opening, as a section of its own. */
  function start() {
    const s: ProjectState = site('alder-thread');
    s.site.shopify = { ...STORE };
    const owner = home(s);
    const page = s.pages[owner.id];
    const [opening, shelf] = page.rootIds.map((id) => page.nodes[id] as InstanceNode);
    expect([opening, shelf].map((n) => s.components[n.definitionId].componentId)).toEqual(['hero.split', 'shop.product-grid']);
    return { s, owner, opening, shelf };
  }
  const at = (s: ProjectState, owner: OwnerRef, id: string) => s.pages[owner.id].nodes[id] as InstanceNode;
  const chosen = (handles: string[]) => handles.map((handle, i) => ({ id: `it_${handle}`, product: { kind: 'product' as const, connectionId: STORE.connectionId, id: `gid://shopify/Product/${i + 1}`, handle } }));
  const handles = (n: InstanceNode) => (n.props.products as Array<{ product: { handle: string } }>).map((p) => p.product.handle);

  it('keeps each choice, and the campaign picture’s product, through a new order, a cleared shelf and a reopened project', () => {
    const { s, owner, opening, shelf } = start();
    const set = (nodeId: string, prop: string, value: unknown) => ({ type: 'instance.setProp', owner, nodeId, prop, value }) as unknown as EditOperation;
    const picks = chosen(['lambswool-scarf', 'linen-shirt', 'heavyweight-tee']);
    const picked = edit(s, [set(opening.id, 'heading', 'Linen for the first warm days'), set(shelf.id, 'products', picks)]);
    const reordered = edit(picked, [{ type: 'instance.listMove', owner, nodeId: shelf.id, prop: 'products', itemId: picks[2].id, index: 0 } as unknown as EditOperation]);
    expect(handles(at(reordered, owner, shelf.id))).toEqual(['heavyweight-tee', 'lambswool-scarf', 'linen-shirt']);
    // The picture is the linen shirt's by its handle, not by its place, and the opening above is as it was edited.
    expect(at(reordered, owner, shelf.id).props).toMatchObject({ pictureProduct: 'linen-shirt', picture: shelf.props.picture });
    expect(at(reordered, owner, opening.id)).toEqual({ ...opening, props: { ...opening.props, heading: 'Linen for the first warm days' } });
    const cleared = edit(reordered, [set(shelf.id, 'products', [])]);
    expect(handles(at(cleared, owner, shelf.id))).toEqual([]);
    expect(at(cleared, owner, opening.id)).toEqual(at(reordered, owner, opening.id));
    // Nothing the owner didn't touch moved: the shelf still reads the store, and every other section is the kit's.
    expect(at(cleared, owner, shelf.id).definitionId).toBe(shelf.definitionId);
    const others = (state: ProjectState) => Object.fromEntries(Object.entries(state.pages[owner.id].nodes).filter(([id]) => id !== opening.id && id !== shelf.id));
    expect(others(cleared)).toEqual(others(JSON.parse(JSON.stringify(s))));
  });
});

describe('Barrow’s live products and Make it my own', () => {
  it('offers no store component in any kit', () => {
    for (const kit of KITS) {
      const s = site(kit);
      const live = Object.values(s.components).filter(isLive);
      expect(live.length, kit).toBeGreaterThan(0);
      for (const def of live) expect(rebuildRefusal(def), `${kit}: ${def.componentId}`).toMatch(/shows the store’s live products/);
    }
  });

  it('leaves every section a kit places its live products in as it is', () => {
    for (const kit of KITS) {
      const s = site(kit);
      const nodes = new Map(Object.values(s.pages).flatMap((page) => Object.entries(page.nodes)));
      const hosts = instances(s).filter((n) =>
        Object.values(n.slots ?? {}).flat().some((id) => {
          const child = nodes.get(id);
          return child?.kind === 'instance' && isLive(s.components[child.definitionId]);
        })
      );
      expect(hosts.length, kit).toBeGreaterThan(0);
      for (const host of hosts) expect(rebuildRefusal(s.components[host.definitionId]), `${kit}: ${s.components[host.definitionId].componentId}`).not.toBeNull();
    }
  });

  describe('a title band with the owner’s own shelf in it', () => {
    /** Form & Grain with a title band on Home holding a shelf of two chosen products, and the owner's design made from the band. */
    function withDesign(slot: boolean) {
      let s = site('form-and-grain');
      s = { ...s, site: { ...s.site, shopify: { ...STORE } } };
      const owner = home(s);
      const inserted = applyOperations(s, [{ type: 'node.insert', owner, componentId: 'hero.centered', props: { heading: 'This week' } } as unknown as EditOperation]);
      s = inserted.state;
      const band = instances(s).find((n) => s.components[n.definitionId].componentId === 'hero.centered')!;
      s = applyOperations(s, [
        {
          type: 'node.insert', owner, parentId: band.id, slot: 'products', componentId: 'shop.product-grid',
          props: { source: 'manual', products: CHOSEN }
        } as unknown as EditOperation
      ]).state;
      const [shelfId] = (s.pages[owner.id].nodes[band.id] as InstanceNode).slots!.products;
      const made = applyOperations(s, [
        {
          type: 'component.upsert', name: 'My title band', insertAs: 'section', rebuiltFrom: band.definitionId,
          properties: { heading: { type: 'string', label: 'Heading', default: '' } },
          ...(slot ? { slots: { products: { label: 'Below the title', componentIds: ['shop.product-grid'], max: 1 } } } : {}),
          nodes: [
            { kind: 'element', id: 'root', tag: 'section', children: slot ? ['heading', 'shelf'] : ['heading'] },
            { kind: 'text', id: 'heading', tag: 'h2', text: { $prop: 'heading' } },
            ...(slot ? [{ kind: 'slot', id: 'shelf', slot: 'products' }] : [])
          ]
        } as unknown as EditOperation
      ]);
      return { state: made.state, owner, band, shelfId, mine: made.results[0].definitionId as string };
    }

    it('keeps the live shelf and its chosen products when the band becomes the owner’s own', () => {
      const { state, owner, band, shelfId, mine } = withDesign(true);
      const before = structuredClone(state.pages[owner.id].nodes[shelfId]) as InstanceNode;
      const rows = switchRows(state, band.definitionId, mine);
      expect(rows.map((r) => r.refusal)).toEqual([null]);
      const after = applyOperations(state, switchBatch(state, rows, mine).operations).state;
      const switched = after.pages[owner.id].nodes[band.id] as InstanceNode;
      expect(switched.definitionId).toBe(mine);
      expect(switched.slots?.products).toEqual([shelfId]);
      // The very same live component, still reading the store: nothing of it is copied into the design.
      const shelf = after.pages[owner.id].nodes[shelfId] as InstanceNode;
      expect(shelf).toEqual(before);
      expect(after.components[shelf.definitionId].componentId).toBe('shop.product-grid');
      expect(shelf.props.products).toMatchObject(CHOSEN);
    });

    it('refuses a design with no place for the shelf, and changes nothing', () => {
      const { state, band, mine } = withDesign(false);
      const rows = switchRows(state, band.definitionId, mine);
      expect(rows).toHaveLength(1);
      expect(rows[0].refusal).toMatch(/has no “Below the title” slot for the element in it/);
      expect(switchBatch(state, rows, mine).operations).toEqual([]);
    });
  });
});
