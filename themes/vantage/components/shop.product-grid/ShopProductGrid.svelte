<script>
	/**
	 * Product grid: a heading and supporting copy, then the products of a collection or the ones chosen, a page at a time,
	 * each as the runtime's card, and a button to show more. The runtime reads the store and keeps a visitor's sort,
	 * filters and place in the page's address; the Filters slot, shown only while the grid shows a collection, holds the
	 * Collection filters block. While the store is read, or when nothing is found or it cannot be reached, it says so, with
	 * a button to try again. In Vantage's dress: a light Heading 2 over the cards, each a square-cornered picture,
	 * the name in Heading 3's face and the price in tabular figures; three to a row, two or four as chosen, or a ruled
	 * list. Beside a wide grid the filters take a column at the start.
	 */
	import { has } from '../runtime/util.js';
	import ShopCard from '../runtime/ShopCard.svelte';
	import ShopNote from '../runtime/ShopNote.svelte';
	import { productGrid } from '../runtime/shop.svelte.js';
	import { visitorText } from '../runtime/visitor-text.js';

	let {
		heading = 'Shop our products',
		headingLevel = 'h2',
		lead = '',
		source = 'collection',
		collection = null,
		products = [],
		pageSize = 12,
		sort = 'featured',
		moreLabel = '',
		showVendor = false,
		showBadge = true,
		quickAdd = false,
		quickAddLabel = '',
		emptyMessage = '',
		loadingMessage = '',
		errorMessage = '',
		retryLabel = '',
		imageShape = 'portrait',
		imageFit = 'cover',
		filterPosition = 'side',
		variant_tone = 'default',
		variant_layout = 'default',
		slot_filters = undefined,
		so_text,
		so_editing = false,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const text = visitorText();
	// The section's anchor names its view in the page's address, so two grids of one collection keep their own.
	const grid = productGrid(() => ({ source, collection, products, pageSize, sort, address: so_id }));
	/** Each card's title sits one level below the section's heading (Heading 6 at most), or at its level without one. */
	const cardLevel = $derived(has(heading) ? `h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}` : headingLevel);
</script>

{#if so_editing || grid.status !== 'idle'}
	<section
		class={[
			'product-grid',
			'so-section',
			`product-grid--tone-${variant_tone}`,
			`product-grid--layout-${variant_layout}`,
			`product-grid--shape-${imageShape}`,
			`product-grid--fit-${imageFit}`,
			`product-grid--filters-${filterPosition}`,
			so_o?.root,
			className
		]}
		id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
	>
		<div class={['product-grid__inner', so_o?.container]}>
			<div class={['product-grid__intro', so_o?.intro]}>
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['product-grid__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['product-grid__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
			{#if slot_filters && grid.canSort}<div class={['product-grid__filters', so_o?.filters]}>{@render slot_filters()}</div>{/if}
			<ShopNote
				status={grid.status} empty={!grid.products.length}
				sampled={grid.unreached}
				retry={grid.retry}
				loadingMessage={loadingMessage?.trim()}
				emptyMessage={emptyMessage?.trim()}
				errorMessage={errorMessage?.trim()}
				retryLabel={retryLabel?.trim()}
			/>
			{#if grid.products.length}
				<ul class={['product-grid__grid', source === 'collection' && grid.view.filters.length > 0 && 'product-grid__grid--filtered', so_o?.grid]} aria-busy={grid.status === 'loading'}>
					{#each grid.products as product (product.id)}
						<li>
							<ShopCard
								{product}
								heading={cardLevel}
								sample={grid.sampled}
								{showVendor}
								{showBadge}
								quickAddOn={quickAdd}
								quickAddLabel={quickAddLabel?.trim()}
								cardClass={so_o?.card}
								imageClass={so_o?.cardImage}
								titleClass={so_o?.cardTitle}
								vendorClass={so_o?.cardVendor}
								priceClass={so_o?.cardPrice}
								badgeClass={so_o?.cardBadge}
								actionClass={so_o?.cardAction}
							/>
						</li>
					{/each}
				</ul>
			{/if}
			{#if grid.hasMore}
				<button type="button" class={['so-btn', 'so-btn--secondary', 'product-grid__more', so_o?.more]} disabled={grid.more === 'loading' || grid.status !== 'ready'} onclick={grid.showMore}>
					{moreLabel?.trim() || text().browseMore}
				</button>
				<p class="product-grid__status" role="status">
					{grid.more === 'loading' ? loadingMessage?.trim() || text().browseLoading : grid.more === 'error' ? errorMessage?.trim() || text().browseFailed : ''}
				</p>
			{/if}
		</div>
	</section>
{/if}

<style>
	.product-grid {
		--product-grid-quiet: var(--so-color-muted);
		--product-grid-rule: var(--so-color-border);
		--product-grid-mat: var(--so-color-product-image, var(--so-color-background));
		container: shop / inline-size;
		padding-block: var(--so-space-section);
		background-color: var(--so-color-background);
		color: var(--so-color-text);
		/* With a minimum height taller than the content, the content sits in the middle. */
		align-content: center;
	}
	.product-grid:where(.product-grid--tone-muted) {
		--product-grid-rule: color-mix(in srgb, var(--so-color-text) 16%, transparent);
		--product-grid-mat: var(--so-color-background);
		background-color: var(--so-color-surface-alt);
	}
	.product-grid:where(.product-grid--tone-inverse) {
		--product-grid-quiet: color-mix(in srgb, var(--so-color-on-inverse) 78%, transparent);
		--product-grid-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		--product-grid-mat: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.product-grid__inner {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xl);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	/* The opening: a light Heading 2, and a quiet lead under it. */
	.product-grid__intro {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-sm);
		max-width: 46rem;
	}
	.product-grid__intro:where(:empty) {
		display: none;
	}
	.product-grid__heading {
		margin: 0;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		font-weight: var(--so-text-h2-weight);
		line-height: var(--so-text-h2-line-height);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: balance;
	}
	.product-grid__lead {
		max-width: 34em;
		margin: 0;
		color: var(--product-grid-quiet);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		text-wrap: pretty;
	}
	/* The filters, a column at the start beside a wide grid, or above it. */
	.product-grid__filters {
		min-width: 0;
	}
	.product-grid__filters:where(:not(:has(:global(.shop-filters > *)))) {
		display: none;
	}
	@container shop (min-width: 58rem) {
		:where(.product-grid--filters-side) .product-grid__inner:where(:has(> .product-grid__filters :global(.shop-filters > *))) {
			display: grid;
			grid-template-columns: 15rem minmax(0, 1fr);
			column-gap: var(--so-space-2xl);
			row-gap: var(--so-space-xl);
			align-items: start;
		}
		:where(.product-grid--filters-side .product-grid__inner) > :global(*) {
			grid-column: 2;
		}
		:where(.product-grid--filters-side .product-grid__inner) > .product-grid__intro {
			grid-column: 1 / -1;
		}
		:where(.product-grid--filters-side) .product-grid__filters {
			grid-row: 2 / span 6;
			grid-column: 1;
		}
	}
	/* Keep the chosen column count when a filter leaves only a few matches. */
	.product-grid__grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-2xl) var(--so-grid-gutter);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	@container shop (min-width: 20rem) {
		.product-grid__grid:where(.product-grid__grid--filtered, :has(> :nth-child(2))) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			row-gap: var(--so-space-xl);
		}
	}
	@container shop (min-width: 42rem) {
		:where(.product-grid:not(.product-grid--layout-two-columns)) .product-grid__grid:where(.product-grid__grid--filtered, :has(> :nth-child(3))) {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			row-gap: var(--so-space-2xl);
		}
	}
	@container shop (min-width: 56rem) {
		:where(.product-grid--layout-four-columns) .product-grid__grid:where(.product-grid__grid--filtered, :has(> :nth-child(4))) {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}
	:where(.product-grid--layout-list) .product-grid__grid {
		grid-template-columns: minmax(0, 1fr);
		gap: 0;
		border-block-start: 2px solid currentColor;
	}
	.product-grid__more {
		align-self: center;
		justify-self: center;
	}
	.product-grid__status {
		margin: 0;
		color: var(--product-grid-quiet);
		text-align: center;
	}
	.product-grid__status:where(:empty) {
		display: none;
	}

	@scope (.product-grid) {
		/* The picture: square-cornered, with a backdrop for transparent photos, in the shape chosen. */
		:scope :global(:where(.shop-card__image)) {
			border-radius: var(--so-radius-picture, 0);
			background: var(--product-grid-mat);
		}
		:scope:where(.product-grid--shape-square) :global(:where(.shop-card__image)) {
			aspect-ratio: 1;
		}
		:scope:where(.product-grid--shape-landscape) :global(:where(.shop-card__image)) {
			aspect-ratio: 4 / 3;
		}
		:scope:where(.product-grid--shape-portrait) :global(:where(.shop-card__image)) {
			aspect-ratio: 4 / 5;
		}
		:scope:where(.product-grid--shape-wide) :global(:where(.shop-card__image)) {
			aspect-ratio: 16 / 9;
		}
		:scope:where(.product-grid--shape-original) :global(:where(.shop-card__image)) {
			aspect-ratio: auto;
		}
		:scope:where(.product-grid--fit-contain) :global(:where(.shop-card__image)) {
			object-fit: contain;
			padding: 6%;
		}
		:scope :global(:where(.shop-card)) {
			position: relative;
			isolation: isolate;
			gap: var(--so-space-md);
			height: 100%;
			overflow-wrap: anywhere;
		}
		:scope :global(:where(.shop-card__body)) {
			flex-grow: 1;
			gap: var(--so-space-2xs);
		}
		/* No picture: the frame closes, and a sale or sold-out label stays in the text. */
		:scope :global(:where(.shop-card__frame:not(:has(img, .shop-card__badge)), div.shop-card__image)) {
			display: none;
		}
		:scope :global(:where(.shop-card__frame:not(:has(img)) .shop-card__badge)) {
			position: static;
			display: inline-block;
		}
		/* Sold out or on sale: a small square-cornered label of charcoal in the picture's corner. */
		:scope :global(:where(.shop-card__badge)) {
			inset-block-start: 0;
			inset-inline-start: 0;
			max-width: 100%;
			padding: var(--so-space-2xs) var(--so-space-xs);
			border-radius: 0;
			background: var(--so-color-inverse);
			color: var(--so-color-on-inverse);
			font-size: var(--so-text-eyebrow-size);
			font-weight: var(--so-text-eyebrow-weight);
			letter-spacing: var(--so-text-eyebrow-tracking);
		}
		:scope:where(.product-grid--tone-inverse) :global(:where(.shop-card__badge)) {
			background: var(--so-color-on-inverse);
			color: var(--so-color-inverse);
		}
		:scope :global(:where(.shop-card__vendor)) {
			color: var(--product-grid-quiet);
			font-size: var(--so-text-small-size);
		}
		/* The name in Heading 3's face, the price in tabular figures under it. */
		:scope :global(:where(.shop-card__title)) {
			font-family: var(--so-text-h3-family);
			font-size: var(--so-text-h3-size);
			font-weight: var(--so-text-h3-weight);
			line-height: var(--so-text-h3-line-height);
			letter-spacing: var(--so-text-h3-tracking);
			text-wrap: balance;
		}
		:scope :global(:where(.shop-card__link)) {
			transition: color 150ms cubic-bezier(0.2, 0, 0, 1);
			display: block;
			align-content: center;
		}
		/* A fingertip's height for the name on a phone, though the whole card answers to it. */
		@media (max-width: 767.98px) {
			:scope :global(:where(.shop-card__link)) {
				min-height: 44px;
			}
		}
		/* One keyboard stop for the name and its picture; Quick add keeps its own target above it. */
		:scope :global(:where(.shop-card__link))::after {
			content: '';
			position: absolute;
			inset: 0;
			z-index: 1;
		}
		@media (hover: hover) {
			:scope :global(:where(.shop-card__link:hover)) {
				text-decoration: none;
				color: var(--so-link-hover, var(--so-surface-ink-hover, var(--so-color-brand-strong)));
			}
		}
		:scope :global(:where(.shop-card .shop-price)) {
			font-family: var(--so-font-figures, var(--so-font-body));
			font-variant-numeric: tabular-nums;
		}
		:scope :global(:where(.shop-card__add)) {
			position: relative;
			z-index: 2;
			margin-block-start: auto;
			white-space: normal;
		}
		:scope :global(:where(.shop-card__body:has(.shop-card__add) .shop-price)) {
			padding-block-end: var(--so-space-xs);
		}
		:scope :global(:where(.shop-card__status)) {
			color: var(--product-grid-quiet);
		}
		/* A list: one product a row under a hairline, its picture small at the start. */
		:scope:where(.product-grid--layout-list) :global(:where(.shop-card)) {
			padding-block: var(--so-space-md);
			border-block-end: 1px solid var(--product-grid-rule);
		}
		:scope:where(.product-grid--layout-list) :global(:where(.shop-card:has(img))) {
			display: grid;
			grid-template-columns: min(30%, 8rem) minmax(0, 1fr);
			gap: var(--so-space-lg);
			align-items: center;
		}
		:scope:where(.product-grid--layout-list) :global(:where(.shop-card__body)) {
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
			align-items: baseline;
			column-gap: var(--so-space-lg);
		}
		:scope:where(.product-grid--layout-list) :global(:where(.shop-card__body > :not(.shop-price))) {
			grid-column: 1;
		}
		:scope:where(.product-grid--layout-list) :global(:where(.shop-card__body > .shop-price)) {
			grid-row: 1 / span 2;
			grid-column: 2;
		}
	}
</style>
