<script>
	/**
	 * Product details: one product (the one chosen, else the one the page's address names) and the variant a visitor's
	 * options make, shared with every block inside it. Its gallery, then its vendor, title, price, options, Add to cart,
	 * the Details slot and its description. The Arrangement decides what is built in: Built in draws the gallery and the
	 * controls; Your own gallery shows the Gallery slot in place of the gallery; Your own blocks shows the Gallery slot and
	 * leaves the price, options and Add to cart to the blocks in the Details slot. While the store is read, or when it has
	 * no such product or cannot be reached, it says so, with a button to try again. In Vantage's dress: the gallery
	 * square-cornered on mist, thumbnails as small squares under it, and beside it the details: the vendor as a quiet
	 * label, the name as a light Heading 1, the price in tabular figures, the options as 4 px squares, then the purchase
	 * box, a mist panel with the stock, the quantity and the 48 px Add to cart. The description follows the purchase box.
	 */
	import { has } from '../runtime/util.js';
	import ShopDescription from '../runtime/ShopDescription.svelte';
	import ShopGallery from '../runtime/ShopGallery.svelte';
	import ShopNote from '../runtime/ShopNote.svelte';
	import ShopOptions from '../runtime/ShopOptions.svelte';
	import ShopPrice from '../runtime/ShopPrice.svelte';
	import ShopPurchase from '../runtime/ShopPurchase.svelte';
	import { productDetails } from '../runtime/shop.svelte.js';

	let {
		product = null,
		headingLevel = 'h1',
		optionStyle = 'buttons',
		showVendor = false,
		showThumbnails = true,
		showQuantity = true,
		showDescription = true,
		buttonLabel = '',
		emptyMessage = '',
		loadingMessage = '',
		errorMessage = '',
		retryLabel = '',
		imageShape = 'square',
		imageFit = 'cover',
		thumbnailPosition = 'below',
		showCompareAt = true,
		quantityLabel = '',
		descriptionPosition = 'after',
		variant_tone = 'default',
		variant_content = 'built-in',
		variant_layout = 'split',
		slot_gallery = undefined,
		slot_details = undefined,
		so_editing = false,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const shop = productDetails(() => ({ product }));
	const pictured = $derived(!!(shop.variant?.image || shop.product?.images?.nodes?.length || shop.product?.featuredImage));
	const gallery = $derived(variant_content === 'built-in' ? pictured : !!slot_gallery || so_editing);
</script>

{#if so_editing || shop.status !== 'idle'}
	<section
		class={[
			'product-details',
			variant_content !== 'blocks' && (shop.state === 'sold-out' || shop.state === 'missing') && 'product-details--unavailable',
			'so-section',
			`product-details--tone-${variant_tone}`,
			`product-details--content-${variant_content}`,
			`product-details--layout-${variant_layout}`,
			variant_layout !== 'stacked' && 'product-details--beside',
			variant_content === 'built-in' && `product-details--shape-${imageShape}`,
			variant_content === 'built-in' && `product-details--fit-${imageFit}`,
			so_o?.root,
			className
		]}
		id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
	>
		<div class={['product-details__inner', so_o?.container]}>
			<ShopNote
				status={shop.status}
				sampled={shop.unreached}
				retry={shop.retry}
				loadingMessage={loadingMessage?.trim()}
				emptyMessage={emptyMessage?.trim()}
				errorMessage={errorMessage?.trim()}
				retryLabel={retryLabel?.trim()}
			/>
			{#if shop.product}
				<div class={['product-details__columns', so_o?.columns]}>
					{#if gallery}
						<div class={['product-details__column', 'product-details__gallery-column', so_o?.galleryColumn]}>
							{#if variant_content === 'built-in'}
								<ShopGallery {showThumbnails} beside={thumbnailPosition === 'beside'} rootClass={so_o?.gallery} imageClass={so_o?.image} thumbnailsClass={so_o?.thumbnails} thumbnailClass={so_o?.thumbnail} />
							{:else}
								{@render slot_gallery?.()}
							{/if}
						</div>
					{/if}
					<div class={['product-details__column', 'product-details__details', so_o?.details]}>
						{#if showVendor && has(shop.product.vendor)}<p class={['product-details__vendor', so_o?.vendor]}>{shop.product.vendor}</p>{/if}
						<svelte:element this={headingLevel} class={['product-details__title', so_o?.title]}>{shop.product.title}</svelte:element>
						{#if showDescription && descriptionPosition === 'before'}<ShopDescription class={so_o?.description} />{/if}
						{#if variant_content !== 'blocks'}
							<ShopPrice {showCompareAt} money={shop.variant?.price} compareAt={shop.variant?.compareAtPrice} class={so_o?.price} />
							<ShopOptions presentation={optionStyle} rootClass={so_o?.options} optionClass={so_o?.option} />
							<ShopPurchase {showQuantity} quantityLabel={quantityLabel?.trim()} buttonLabel={buttonLabel?.trim()} rootClass={so_o?.purchase} buttonClass={so_o?.button} />
						{/if}
						{@render slot_details?.()}
						{#if showDescription && descriptionPosition === 'after'}<ShopDescription class={so_o?.description} />{/if}
					</div>
				</div>
			{/if}
		</div>
	</section>
{/if}

<style>
	.product-details {
		--product-details-quiet: var(--so-color-muted);
		--product-details-rule: var(--so-color-border);
		--product-details-mat: var(--so-color-surface-alt);
		container: shop / inline-size;
		padding-block: var(--so-space-section);
		background-color: var(--so-color-background);
		color: var(--so-color-text);
		/* With a minimum height taller than the content, the content sits in the middle. */
		align-content: center;
	}
	.product-details:where(.product-details--tone-muted) {
		--product-details-rule: color-mix(in srgb, var(--so-color-text) 16%, transparent);
		--product-details-mat: var(--so-color-background);
		background-color: var(--so-color-surface-alt);
	}
	.product-details:where(.product-details--tone-inverse) {
		--product-details-quiet: color-mix(in srgb, var(--so-color-on-inverse) 78%, transparent);
		--product-details-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		--product-details-mat: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.product-details:where(.product-details--tone-muted) {
		--product-details-box: var(--so-color-background);
	}
	.product-details:where(.product-details--tone-inverse) {
		--product-details-box: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
	}
	.product-details__inner {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xl);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	/*
	 * The Columns' split, side by side: how many of twelve columns the gallery takes beside the details, each its share
	 * of what the gap leaves; stacked below a tablet's width or in the stacked layout.
	 */
	.product-details__columns {
		--product-split: 6;
		display: flex;
		flex-direction: column;
		row-gap: var(--so-space-xl);
	}
	@media (min-width: 768px) {
		:where(.product-details--beside) .product-details__columns {
			flex-direction: row;
			align-items: flex-start;
			column-gap: var(--so-space-2xl);
		}
		:where(.product-details--beside .product-details__columns) > .product-details__gallery-column {
			flex: var(--product-split) 1 0;
			min-width: 0;
		}
		:where(.product-details--beside .product-details__columns) > .product-details__details {
			flex: calc(12 - var(--product-split)) 1 0;
			min-width: 0;
		}
		:where(.product-details--layout-reversed) .product-details__gallery-column {
			order: 1;
		}
	}
	:where(.product-details--layout-stacked) .product-details__details {
		max-width: 40rem;
	}
	:where(.product-details--content-built-in) .product-details__gallery-column {
		container: details-gallery / inline-size;
	}
	.product-details__column {
		min-width: 0;
	}
	.product-details__details {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: var(--so-space-lg);
	}
	.product-details__vendor {
		margin: 0 0 calc(-1 * var(--so-space-md));
		color: var(--product-details-quiet);
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
	}
	.product-details__title {
		margin: 0;
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h2-size);
		font-weight: var(--so-text-h1-weight);
		line-height: var(--so-text-h2-line-height);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: balance;
	}
	@scope (.product-details) {
		:scope :global(:where(.product-details__details > .shop-price)) {
			font-size: var(--so-text-lead-size);
			line-height: var(--so-text-lead-line-height);
		}
		:scope :global(:where(.shop-description)) {
			max-width: 38em;
		}
		:scope :global(:where(.shop-description > * + *)) {
			margin-block-start: 1em;
		}
		:scope :global(:where(.shop-description a)) {
			color: var(--so-surface-ink, var(--so-color-brand));
		}
	}

	@scope (.product-details) {
		/* The picture square-cornered, on mist where it does not fill its frame; thumbnails as small squares. */
		:scope :global(:where(.shop-gallery__image)) {
			border-radius: var(--so-radius-picture, 0);
			background: var(--product-details-mat, var(--so-color-surface-alt));
		}
		:scope:where(.product-details--shape-portrait) :global(:where(.shop-gallery__image)) {
			aspect-ratio: 4 / 5;
		}
		:scope:where(.product-details--shape-landscape) :global(:where(.shop-gallery__image)) {
			aspect-ratio: 4 / 3;
		}
		:scope:where(.product-details--shape-wide) :global(:where(.shop-gallery__image)) {
			aspect-ratio: 16 / 9;
		}
		:scope:where(.product-details--shape-original) :global(:where(.shop-gallery__image)) {
			aspect-ratio: auto;
		}
		:scope:where(.product-details--fit-contain) :global(:where(.shop-gallery__image)) {
			object-fit: contain;
			padding: 6%;
		}
		:scope :global(:where(.shop-gallery__thumbnail)) {
			width: 64px;
			height: 64px;
			border-color: transparent;
			border-radius: var(--so-radius-md);
			background: var(--product-details-mat, var(--so-color-surface-alt));
		}
		/* Five 64px thumbnails with gaps take 352px. Beside a square photo, allow another 76px for the rail. */
		@container details-gallery (width < 428px) {
			:scope :global(:where(.shop-gallery--beside)) {
				flex-direction: column;
				align-items: stretch;
			}
			:scope :global(:where(.shop-gallery--beside .shop-gallery__frame)) {
				flex: initial;
			}
			:scope :global(:where(.shop-gallery--beside .shop-gallery__thumbnails)) {
				flex-direction: row;
			}
			:scope :global(:where(.shop-gallery__thumbnail)) {
				width: clamp(44px, (100cqw - 4 * var(--so-space-xs)) / 5, 64px);
				height: auto;
				aspect-ratio: 1;
			}
		}
		:scope :global(:where(.shop-gallery__thumbnail[aria-pressed='true'])) {
			outline: 2px solid var(--so-surface-ink, var(--so-color-brand));
			outline-offset: 2px;
		}
	}
	@scope (.product-details) {
		/* Figures to compare: Vantage's figures face, each digit the same width. */
		:scope :global(:where(.shop-price)) {
			font-family: var(--so-font-figures, var(--so-font-body));
			font-variant-numeric: tabular-nums;
		}
		:scope :global(:where(.shop-price__was)) {
			color: var(--product-details-quiet, var(--so-color-muted));
		}
	}
	@scope (.product-details) {
		/* Each choice a 4 px-cornered square of its name, the chosen one ringed in the action colour. */
		:scope :global(:where(.shop-options__legend)) {
			font-size: var(--so-text-small-size);
			font-weight: var(--so-text-button-weight);
		}
		/* Dropdown groups already supply the gap between label and field. */
		:scope:where(:not(.product-details--content-blocks)) :global(:where(label.shop-options__legend)) {
			margin-block-end: 0;
		}
		:scope :global(:where(.shop-options__chosen)) {
			color: var(--product-details-quiet, var(--so-color-muted));
		}
		:scope :global(:where(.shop-options__value)) {
			min-width: 48px;
			min-height: 48px;
			justify-content: center;
			border-color: color-mix(in srgb, currentColor 40%, transparent);
			border-radius: var(--so-radius-md);
		}
		/* Keep short sizes square and let longer names widen the button. */
		:scope:where(:not(.product-details--content-blocks)) :global(:where(.shop-options__value)) {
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
		/* Keep the stock note in the radio's accessible name without changing the size of the choice. */
		:scope:where(:not(.product-details--content-blocks)) :global(:where(.shop-options__value--off .shop-options__note)) {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		:scope:where(:not(.product-details--content-blocks)) :global(:where(.shop-options__value--off .shop-options__name)) {
			text-decoration: none;
		}
		:scope:where(:not(.product-details--content-blocks)) :global(:where(.shop-options__value--off:not(:has(input:checked)) .shop-options__name)) {
			color: color-mix(in srgb, currentColor 68%, transparent);
		}
		:scope:where(:not(.product-details--content-blocks)) :global(:where(.shop-options__value--off))::before {
			content: '';
			position: absolute;
			inset: 1px;
			pointer-events: none;
			background: linear-gradient(to bottom right, transparent calc(50% - 0.65px), color-mix(in srgb, currentColor 30%, transparent) 50%, transparent calc(50% + 0.65px));
		}
		@media (forced-colors: active) {
			:scope:where(:not(.product-details--content-blocks)) :global(:where(.shop-options__value--off .shop-options__name)) {
				text-decoration: line-through;
			}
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
	@scope (.product-details) {
		/* The purchase box: a mist panel holding the stock, the quantity and the 48 px button. */
		:scope :global(:where(.shop-buy)) {
			padding: var(--so-space-lg);
			background: var(--product-details-box, var(--so-color-surface-alt));
		}
		:scope :global(:where(.product-details__details > .shop-buy)) {
			box-sizing: border-box;
			max-width: 32rem;
		}
		/* Leave the live stock message in place when this combination cannot be bought. */
		:scope:where(.product-details--unavailable) :global(:where(.shop-buy__row)) {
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
