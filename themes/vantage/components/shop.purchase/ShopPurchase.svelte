<script>
	/**
	 * Add to cart: the stock of the options chosen in the Product details section around it, a quantity (unless it is
	 * turned off) and the button that adds them to the cart, with the site's own words wherever a label is left empty.
	 * Outside that section it tells the editor where it belongs and shows visitors nothing. In Vantage's dress: the stock
	 * in small semibold type, the quantity in a 4 px-cornered box with tabular figures and the 48 px primary Add to cart
	 * beside it, or under it across the column when stacked.
	 */
	import ShopHint from '../runtime/ShopHint.svelte';
	import ShopPurchase from '../runtime/ShopPurchase.svelte';
	import { productAround } from '../runtime/shop.svelte.js';

	let {
		showQuantity = true,
		quantityLabel = '',
		buttonLabel = '',
		variant_layout = 'inline',
		so_o = undefined,
		so_id = undefined,
		class: className = ''
	} = $props();

	const shop = productAround();
</script>

<div class={['product-purchase', `product-purchase--layout-${variant_layout}`, (shop?.state === 'sold-out' || shop?.state === 'missing') && 'product-purchase--unavailable', so_o?.root, className]} id={so_id}>
	{#if shop}
		<ShopPurchase {showQuantity} quantityLabel={quantityLabel?.trim()} buttonLabel={buttonLabel?.trim()} rootClass={so_o?.purchase} quantityClass={so_o?.quantity} buttonClass={so_o?.button} stockClass={so_o?.stock} />
	{:else}
		<ShopHint needs="Product details" />
	{/if}
</div>

<style>
	.product-purchase {
		min-width: 0;
	}
	@scope (.product-purchase) {
		:scope:where(.product-purchase--layout-inline) :global(:where(.shop-buy)) {
			box-sizing: border-box;
			max-width: 32rem;
		}
		:scope:where(.product-purchase--layout-stacked) :global(:where(.shop-buy__row)) {
			flex-direction: column;
			align-items: stretch;
		}
		:scope:where(.product-purchase--layout-stacked) :global(:where(.shop-buy__quantity)) {
			align-self: flex-start;
		}
		:scope:where(.product-purchase--layout-stacked) :global(:where(.shop-buy__button)) {
			flex: none;
			width: 100%;
		}
	}
	@scope (.product-purchase) {
		/* Leave the live stock message in place when this combination cannot be bought. */
		:scope:where(.product-purchase--unavailable) :global(:where(.shop-buy__row)) {
			display: none;
		}
		:scope :global(:where(.shop-buy__stock)) {
			font-size: var(--so-text-small-size);
			font-weight: var(--so-text-button-weight);
		}
		:scope :global(:where(.shop-buy__quantity)) {
			min-height: 48px;
			border-color: color-mix(in srgb, currentColor 55%, transparent);
			border-radius: var(--so-radius-md);
			background: var(--so-color-background);
			color: var(--so-color-text);
			font-family: var(--so-font-figures, var(--so-font-body));
			font-variant-numeric: tabular-nums;
		}
		:scope :global(:where(.shop-buy__button)) {
			min-height: 48px;
		}
		:scope :global(:where(.shop-buy__result)) {
			font-size: var(--so-text-small-size);
		}
	}
</style>
