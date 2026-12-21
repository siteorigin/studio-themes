/**
 * What Barrow's search, product facts and product grid draw, rendered on the server with the site's runtime stood in for:
 * the result cards' place in the heading outline, a shop window or a sheet of facts with nothing to read, and a shelf's
 * campaign picture staying with its own product when the owner changes the order.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compile } from 'svelte/compiler';
import { render } from 'svelte/server';
import type { Component } from 'svelte';
import { BARROW_PACK } from '@themes/barrow/index';

/** What the stand-in runtime answers, set by each test. */
const site = globalThis as unknown as { __grid?: object; __search?: object };
const PRODUCTS = [{ id: 'scarf', handle: 'scarf', title: 'Lambswool scarf' }];

/** One stand-in for each runtime module, so an import from the wrong one fails here as it would on a site. */
const MODULES = {
  'util.js': `export const has = (v) => (typeof v === 'string' ? v.trim() !== '' : !!v && v.type !== 'none');`,
  'search-history.js': `export const rememberSearch = () => undefined;`,
  'visitor-text.js': `
export const fill = (words) => words;
export const visitorText = () => () => ({ browseOne: '1 product', browseMany: 'products', searchLabel: 'Search', searchButton: 'Search' });
`,
  'shop.svelte.js': `
export const shopOn = true;
export const productGrid = () => globalThis.__grid;
export const productSearch = () => globalThis.__search;
export const productHref = (handle) => '/products/' + handle + '/';
export const collectionHref = (handle) => '/collections/' + handle + '/';
`
};
const LINK = `<script>let { children } = $props();</script><a href="/shop/">{@render children?.()}</a>`;
/** A card keeps the runtime's own default level, so a component that passes none is caught. Its link and price are the product's own. */
const CARD = `<script>let { product, heading = 'h3' } = $props();</script><a href={'/products/' + product.handle + '/'}><svelte:element this={heading}>{product.title}</svelte:element></a>{#if product.price}<span class="price">{product.price}</span>{/if}`;
/** A picture says which it is by its description. */
const IMAGE = `<script>let { image } = $props();</script><img alt={image.alt} />`;

let dir: string;
const server = (source: string) => compile(source, { generate: 'server', runes: true }).js.code;

beforeAll(() => {
  mkdirSync(resolve('.tmp'), { recursive: true });
  dir = mkdtempSync(join(resolve('.tmp'), 'barrow-shop-'));
  for (const [name, code] of Object.entries(MODULES)) writeFileSync(join(dir, name), code);
  writeFileSync(join(dir, 'ShopCard.js'), server(CARD));
  writeFileSync(join(dir, 'Link.js'), server(LINK));
  writeFileSync(join(dir, 'Image.js'), server(IMAGE));
  writeFileSync(join(dir, 'ShopNote.js'), server(''));
});
afterAll(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

async function component(componentId: string): Promise<Component<Record<string, unknown>>> {
  const source = BARROW_PACK.components.find((c) => c.componentId === componentId)!.source!;
  const code = server(source)
    .replace(/(['"])\.\.\/runtime\/([\w-]+)\.svelte\1/g, "'./$2.js'")
    .replace(/(['"])\.\.\/runtime\/([\w.-]+\.js)\1/g, "'./$2'");
  const file = join(dir, `${componentId}.js`);
  writeFileSync(file, code);
  return (await import(/* @vite-ignore */ pathToFileURL(file).href)).default;
}

const draw = async (componentId: string, props: Record<string, unknown>) => render(await component(componentId), { props }).body;

describe("Barrow's search results", () => {
  it('head each result one level under the search’s own heading', async () => {
    site.__search = { query: 'scarf', typed: 'scarf', status: 'ready', results: { value: { products: PRODUCTS, totalCount: 1 } } };
    const page = await draw('shop.search', { heading: 'Search the shop', headingLevel: 'h1' });
    expect(page).toMatch(/<h1[^>]*>(<!--[^>]*-->)*Search the shop/);
    expect(page).toMatch(/<h2[^>]*>(<!--[^>]*-->)*Lambswool scarf/);
    expect(await draw('shop.search', { heading: 'Search the shop', headingLevel: 'h2' })).toMatch(/<h3[^>]*>(<!--[^>]*-->)*Lambswool scarf/);
    expect(await draw('shop.search', { heading: '', headingLevel: 'h2' })).toMatch(/<h2[^>]*>(<!--[^>]*-->)*Lambswool scarf/);
    // A cleared page title does not make every result a page title.
    expect(await draw('shop.search', { heading: '', headingLevel: 'h1' })).toMatch(/<h2[^>]*>(<!--[^>]*-->)*Lambswool scarf/);
  });
});

describe("Barrow's product facts", () => {
  const cleared = { heading: '', items: [{ id: 'wash', label: '', value: '' }] };

  it('draw nothing once their heading and rows are cleared, so an opening that holds them closes up', async () => {
    expect((await draw('block.facts', cleared)).replace(/<!--[^>]*-->/g, '').trim()).toBe('');
    // Either one still stands on its own: a heading with no empty list under it, a row with no heading.
    const heading = await draw('block.facts', { ...cleared, heading: 'Caring for twill' });
    expect(heading).toMatch(/<h3[^>]*>(<!--[^>]*-->)*Caring for twill/);
    expect(heading).not.toContain('<dl');
    expect(await draw('block.facts', { ...cleared, items: [{ id: 'wash', label: 'Wash', value: 'Cool' }] })).toMatch(/<dt[\s\S]*Wash[\s\S]*Cool/);
  });

  it('show a row with no value as missing, or, with missing values hidden, not at all', async () => {
    const items = [{ id: 'wash', label: 'Wash', value: '' }];
    expect(await draw('block.facts', { heading: '', items })).toMatch(/<dt[\s\S]*Wash[\s\S]*—/);
    const mixed = await draw('block.facts', { heading: '', items: [...items, { id: 'dry', label: 'Dry', value: 'Flat' }], hideMissing: true });
    expect(mixed).toContain('Dry');
    expect(mixed).not.toContain('Wash');
    expect((await draw('block.facts', { heading: '', items, hideMissing: true })).replace(/<!--[^>]*-->/g, '').trim()).toBe('');
  });

  it('stay in Edit, to be filled in again', async () => {
    expect(await draw('block.facts', { ...cleared, so_editing: true })).toMatch(/<div class="facts /);
  });
});

describe("Barrow's product shelf", () => {
  const shelf = { heading: 'Browse the shop', headingLevel: 'h2', source: 'manual', variant_layout: 'shelf', variant_tone: 'muted' };
  const grid = (status: string, products: object[]) => ({ status, products, view: { filters: [] }, filters: [] });

  it('draws its heading over the products it has', async () => {
    site.__grid = grid('ready', PRODUCTS);
    expect(await draw('shop.product-grid', shelf)).toMatch(/<h2[^>]*>(<!--[^>]*-->)*Browse the shop/);
  });

  it('draws nothing when there is nothing to read: a connected store, and no products chosen', async () => {
    site.__grid = grid('idle', []);
    expect(await draw('shop.product-grid', shelf)).not.toMatch(/Browse the shop|<section/);
    // A link still leads somewhere.
    const linked = await draw('shop.product-grid', { ...shelf, linkLabel: 'Shop all', link: { type: 'page', target: 'shop' } });
    expect(linked).toMatch(/<a href="\/shop\/">(<!--[^>]*-->)*Shop all/);
  });

  it('draws no empty band in an opening’s Products area: tall bays with nothing to read and no words of their own', async () => {
    site.__grid = grid('idle', []);
    const bays = { ...shelf, heading: '', variant_layout: 'bays' };
    expect((await draw('shop.product-grid', bays)).replace(/<!--[^>]*-->/g, '').trim()).toBe('');
    // Words the owner wrote still stand, on tall bays and on products shown on a picture alike.
    expect(await draw('shop.product-grid', { ...bays, lead: 'Chosen for the window' })).toContain('Chosen for the window');
    expect(await draw('shop.product-grid', { ...bays, heading: 'In the window' })).toMatch(/<h2[^>]*>(<!--[^>]*-->)*In the window/);
    expect(await draw('shop.product-grid', { ...shelf, heading: 'In the window', variant_layout: 'tag' })).toMatch(/<h2[^>]*>(<!--[^>]*-->)*In the window/);
  });

  it('heads each card one level under the grid’s heading, and never as a second page title when the heading is cleared', async () => {
    site.__grid = grid('ready', PRODUCTS);
    const grid1 = { ...shelf, variant_layout: 'default', headingLevel: 'h1' };
    expect(await draw('shop.product-grid', grid1)).toMatch(/<h2[^>]*>(<!--[^>]*-->)*Lambswool scarf/);
    expect(await draw('shop.product-grid', { ...grid1, heading: '' })).toMatch(/<h2[^>]*>(<!--[^>]*-->)*Lambswool scarf/);
    expect(await draw('shop.product-grid', { ...grid1, heading: '', headingLevel: 'h3' })).toMatch(/<h3[^>]*>(<!--[^>]*-->)*Lambswool scarf/);
    expect(await draw('shop.product-grid', { ...grid1, headingLevel: 'h2' })).toMatch(/<h3[^>]*>(<!--[^>]*-->)*Lambswool scarf/);
    // No level past six.
    expect(await draw('shop.product-grid', { ...grid1, headingLevel: 'h6' })).toMatch(/<h6[^>]*>(<!--[^>]*-->)*Lambswool scarf/);
  });

  describe('when the owner reorders the products', () => {
    const SHIRT = { id: 'shirt', handle: 'linen-shirt', title: 'Linen shirt', price: '98.00' };
    const SCARF = { id: 'scarf', handle: 'lambswool-scarf', title: 'Lambswool scarf', price: '68.00' };
    const TEE = { id: 'tee', handle: 'heavyweight-tee', title: 'Heavyweight tee', price: '42.00' };
    const campaign = { ...shelf, heading: '', picture: { assetId: 'worn', alt: 'The linen shirt worn' }, pictureProduct: 'linen-shirt' };
    /** Each product's item on the shelf: its card's link, title and price, and the campaign picture when it has it. */
    const items = (html: string) => (html.match(/<li\b[\s\S]*?<\/li>/g) ?? []).map((li) => ({
      link: /href="([^"]+)"/.exec(li)?.[1],
      title: /<h\d[^>]*>(?:<!--[^>]*-->)*([^<]+)/.exec(li)?.[1],
      price: /class="price"[^>]*>([^<]+)/.exec(li)?.[1],
      pictured: li.includes('alt="The linen shirt worn"'),
      wide: li.includes('product-grid__item--staged')
    }));

    const pictures = (html: string) => html.split('alt="The linen shirt worn"').length - 1;

    it('keeps the campaign picture, the link and the price with the product they belong to, in any order', async () => {
      for (const order of [[SCARF, SHIRT, TEE], [SHIRT, TEE, SCARF], [TEE, SCARF, SHIRT]]) {
        site.__grid = grid('ready', order);
        const html = await draw('shop.product-grid', campaign);
        // One picture, and the shelf makes the room for it.
        expect(pictures(html)).toBe(1);
        expect(html).toContain('product-grid__grid--wide');
        const shown = items(html);
        expect(shown.map((i) => i.title)).toEqual(order.map((p) => p.title));
        for (const [i, product] of order.entries()) {
          expect(shown[i]).toEqual({ link: `/products/${product.handle}/`, title: product.title, price: product.price, pictured: product === SHIRT, wide: product === SHIRT });
        }
      }
    });

    it('puts the picture on no other product once its own is taken off the shelf', async () => {
      site.__grid = grid('ready', [SCARF, TEE]);
      const html = await draw('shop.product-grid', campaign);
      expect(pictures(html)).toBe(0);
      expect(html).not.toContain('product-grid__grid--wide');
      const shown = items(html);
      expect(shown.map((i) => i.title)).toEqual([SCARF.title, TEE.title]);
      expect(shown.some((i) => i.pictured || i.wide)).toBe(false);
    });
  });

  it('stays where jump links lead: an anchored shelf, and a grid in any other layout', async () => {
    site.__grid = grid('idle', []);
    expect(await draw('shop.product-grid', { ...shelf, so_id: 'products' })).toContain('id="products"');
    expect(await draw('shop.product-grid', { ...shelf, variant_layout: 'default' })).toContain('<section');
  });
});
