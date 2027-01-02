<script>
	/**
	 * Product price: the price of the options chosen in the Product details section around it, with the regular price
	 * struck through beside it while they are on sale (unless that is turned off). Outside that section it tells the editor
	 * where it belongs and shows visitors nothing. In Vantage's dress: the price in Vantage's figures face with tabular
	 * digits, semibold, at body, lead or large size, the regular price quiet beside it.
	 */
	import ShopHint from '../runtime/ShopHint.svelte';
	import ShopPrice from '../runtime/ShopPrice.svelte';
	import { productAround } from '../runtime/shop.svelte.js';

	let {
		showCompareAt = true,
		variant_size = 'body',
		so_o = undefined,
		so_id = undefined,
		class: className = ''
	} = $props();

	const shop = productAround();
</script>

<div class={['product-price', `product-price--size-${variant_size}`, so_o?.root, className]} id={so_id}>
	{#if shop}
		<ShopPrice money={shop.variant?.price} compareAt={shop.variant?.compareAtPrice} {showCompareAt} compareClass={so_o?.compare} />
	{:else}
		<ShopHint needs="Product details" />
	{/if}
</div>

<style>
	.product-price {
		min-width: 0;
	}
	.product-price:where(.product-price--size-lead) {
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
	}
	.product-price:where(.product-price--size-large) {
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
	}
	@scope (.product-price) {
		/* Figures to compare: Vantage's figures face, each digit the same width. */
		:scope :global(:where(.shop-price)) {
			font-family: var(--so-font-figures, var(--so-font-body));
			font-variant-numeric: tabular-nums;
		}
		:scope :global(:where(.shop-price__was)) {
			color: var(--product-price-quiet, var(--so-color-muted));
		}
		:scope:where(.product-price--size-large) :global(:where(.shop-price__was)) {
			font-size: var(--so-text-lead-size);
			letter-spacing: var(--so-text-lead-tracking);
		}
	}
</style>
