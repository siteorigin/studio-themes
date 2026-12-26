<script>
	/**
	 * Collection filters: the sorting and Shopify's own filters, with their counts, of the collection the Product grid
	 * around it shows, each turned on or off on its own, and a button to clear what is chosen. Outside a grid of a
	 * collection it tells the editor where it belongs and shows visitors nothing. A hairline separates stacked groups.
	 * Side by side, the groups share a row and wrap. Each has a small semibold label. Options have a square checkbox,
	 * a count in tabular figures and a 44 px target. The sort select is 48 px tall.
	 */
	import ShopFilters from '../runtime/ShopFilters.svelte';
	import ShopHint from '../runtime/ShopHint.svelte';
	import { gridAround } from '../runtime/shop.svelte.js';

	let {
		showSort = true,
		showFilters = true,
		variant_layout = 'stacked',
		so_o = undefined,
		so_id = undefined,
		class: className = ''
	} = $props();

	const grid = gridAround();
</script>

<div class={['collection-filters', `collection-filters--layout-${variant_layout}`, so_o?.root, className]} id={so_id}>
	{#if grid?.canSort}
		<ShopFilters {showSort} {showFilters} rootClass={so_o?.filters} groupClass={so_o?.group} legendClass={so_o?.legend} optionClass={so_o?.option} sortClass={so_o?.sort} clearClass={so_o?.clear} />
	{:else}
		<ShopHint needs="Product grid (showing a collection)" />
	{/if}
</div>

<style>
	.collection-filters {
		--collection-filters-on: var(--so-surface-ink, var(--so-color-brand));
		min-width: 0;
	}
	@scope (.collection-filters) {
		:scope :global(:where(.shop-filters)) {
			align-items: stretch;
			gap: var(--so-space-lg);
		}
		:scope:where(.collection-filters--layout-row) :global(:where(.shop-filters)) {
			flex-direction: row;
			flex-wrap: wrap;
			align-items: flex-start;
			column-gap: var(--so-space-xl);
		}
		:scope:where(.collection-filters--layout-row) :global(:where(.shop-filters__sort, .shop-filters__group)) {
			flex: 1 1 12rem;
			width: auto;
		}
		:scope :global(:where(.shop-filters__sort, .shop-filters__group)) {
			gap: 0;
		}
		:scope:where(.collection-filters--layout-stacked) :global(:where(.shop-filters__group:not(:first-child))) {
			padding-block-start: var(--so-space-sm);
			border-block-start: var(--so-border-default);
		}
		:scope :global(:where(.shop-filters__legend, .shop-filters__sort > label)) {
			float: inline-start;
			width: 100%;
			margin-block-end: var(--so-space-xs);
			font-size: var(--so-text-small-size);
			font-weight: var(--so-text-button-weight);
		}
		:scope :global(:where(.shop-filters__sort select, .shop-filters__price input)) {
			min-height: 48px;
			border-radius: var(--so-radius-md);
			background: var(--so-color-background);
			color: var(--so-color-text);
		}
		:scope :global(:where(.shop-filters__option)) {
			gap: var(--so-space-sm);
			min-height: 44px;
			cursor: pointer;
		}
		/* A choice: a 4 px-cornered square, filled in the action colour, ringed by the ground, when on. */
		:scope :global(:where(.shop-filters__option input)) {
			flex: none;
			width: 1.25rem;
			height: 1.25rem;
			margin: 0;
			border: 1.5px solid color-mix(in srgb, currentColor 60%, transparent);
			border-radius: var(--so-radius-md);
			background: transparent;
			appearance: none;
			cursor: inherit;
		}
		:scope :global(:where(.shop-filters__option input:checked)) {
			border-color: var(--collection-filters-on);
			background: var(--collection-filters-on);
			box-shadow: inset 0 0 0 3px var(--so-color-background);
		}
		:scope :global(:where(.shop-filters__option input:focus-visible)) {
			outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
			outline-offset: 2px;
		}
		:scope :global(:where(.shop-filters__option input:disabled)) {
			opacity: 0.45;
		}
		:scope :global(:where(.shop-filters__option:has(input:disabled))) {
			color: color-mix(in srgb, currentColor 60%, transparent);
			cursor: default;
		}
		@media (forced-colors: active) {
			:scope :global(:where(.shop-filters__option input)) {
				appearance: auto;
			}
		}
		:scope :global(:where(.shop-filters__count)) {
			margin-inline-start: auto;
			font-family: var(--so-font-figures, var(--so-font-body));
			font-size: var(--so-text-small-size);
			font-variant-numeric: tabular-nums;
		}
		:scope :global(:where(.shop-filters > .so-btn--text)) {
			align-self: flex-start;
		}
	}
</style>
