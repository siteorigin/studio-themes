<script>
	/**
	 * Variant selector: the options of the product in the Product details section around it, one group per option, as
	 * buttons, dropdowns or swatches (the Options as choice, also a modifier class for the theme to design). Sold-out and
	 * unavailable values say so. In Vantage's dress: each value a 4 px-cornered square of its name, the chosen one ringed
	 * in the action colour, a colour a small square, never a circle; stacked, one group under another.
	 */
	import ShopHint from '../runtime/ShopHint.svelte';
	import ShopOptions from '../runtime/ShopOptions.svelte';
	import { productAround } from '../runtime/shop.svelte.js';

	let {
		variant_presentation = 'buttons',
		variant_layout = 'wrap',
		so_o = undefined,
		so_id = undefined,
		class: className = ''
	} = $props();

	const shop = productAround();
</script>

<div class={['variant-selector', `variant-selector--presentation-${variant_presentation}`, `variant-selector--layout-${variant_layout}`, so_o?.root, className]} id={so_id}>
	{#if shop}
		<ShopOptions presentation={variant_presentation} rootClass={so_o?.options} groupClass={so_o?.group} legendClass={so_o?.legend} optionClass={so_o?.option} swatchClass={so_o?.swatch} />
	{:else}
		<ShopHint needs="Product details" />
	{/if}
</div>

<style>
	.variant-selector {
		min-width: 0;
	}
	@scope (.variant-selector) {
		:scope:where(.variant-selector--layout-stacked) :global(:where(.shop-options__values)) {
			flex-direction: column;
			align-items: stretch;
		}
		:scope:where(.variant-selector--layout-stacked) :global(:where(.shop-options__value)) {
			justify-content: flex-start;
		}
	}
	@scope (.variant-selector) {
		/* Each choice a 4 px-cornered square of its name, the chosen one ringed in the action colour. */
		:scope :global(:where(.shop-options__legend)) {
			font-size: var(--so-text-small-size);
			font-weight: var(--so-text-button-weight);
		}
		/* Dropdown groups already supply the gap between label and field. */
		:scope :global(:where(label.shop-options__legend)) {
			margin-block-end: 0;
		}
		:scope :global(:where(.shop-options__chosen)) {
			color: var(--variant-selector-quiet, var(--so-color-muted));
		}
		:scope :global(:where(.shop-options__value)) {
			min-width: 48px;
			min-height: 48px;
			justify-content: center;
			border-color: color-mix(in srgb, currentColor 40%, transparent);
			border-radius: var(--so-radius-md);
		}
		/* Keep short sizes square and let longer names and stock notes widen the button. */
		:scope:where(.variant-selector--layout-wrap) :global(:where(.shop-options__value)) {
			padding-inline: 0.875rem;
		}
		:scope :global(:where(.shop-options__value:has(input:checked))) {
			border-color: var(--so-surface-ink, var(--so-color-brand));
			box-shadow: inset 0 0 0 1px var(--so-surface-ink, var(--so-color-brand));
		}
		:scope :global(:where(.shop-options__value:has(input:focus-visible))) {
			outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
			outline-offset: 2px;
		}
		/* A colour is a small square too: circles are kept for the detail. */
		:scope :global(:where(.shop-options__swatch)) {
			border-radius: var(--so-radius-sm);
		}
		:scope :global(:where(.shop-options__select)) {
			min-height: 48px;
			border-radius: var(--so-radius-md);
		}
	}
</style>
