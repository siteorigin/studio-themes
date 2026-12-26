<script>
	/**
	 * Product card: one product from the store (the one chosen, else the one the page's address names) as the runtime's
	 * card: its picture, a sold-out or sale badge, its vendor, its title linked to its page, its price and an optional
	 * Quick add. While the store is read, or when it has no such product or cannot be reached, it says so, with a button to
	 * try again. In Vantage's dress: a square-cornered picture on mist, the name in Heading 3's face (a light Heading 2
	 * when featured) and the price in tabular figures. Featured sets the picture and the words side by side, Reversed with
	 * the picture at the end; Framed sets the card on a white panel.
	 */
	import ShopCard from '../runtime/ShopCard.svelte';
	import ShopNote from '../runtime/ShopNote.svelte';
	import { productCard } from '../runtime/shop.svelte.js';

	let {
		product = null,
		headingLevel = 'h3',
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
		framed = false,
		align = 'center',
		variant_tone = 'default',
		variant_layout = 'card',
		so_editing = false,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const card = productCard(() => ({ product }));
</script>

{#if so_editing || card.status !== 'idle'}
	<section
		class={[
			'product-feature',
			'so-section',
			`product-feature--tone-${variant_tone}`,
			`product-feature--layout-${variant_layout}`,
			`product-feature--shape-${imageShape}`,
			`product-feature--fit-${imageFit}`,
			`product-feature--align-${align}`,
			framed && 'product-feature--framed',
			so_o?.root,
			className
		]}
		id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
	>
		<div class={['product-feature__inner', so_o?.container]}>
			<ShopNote
				status={card.status}
				sampled={card.unreached}
				retry={card.retry}
				loadingMessage={loadingMessage?.trim()}
				emptyMessage={emptyMessage?.trim()}
				errorMessage={errorMessage?.trim()}
				retryLabel={retryLabel?.trim()}
			/>
			{#if card.value}
				<ShopCard
					product={card.value}
					heading={headingLevel}
					featured={variant_layout !== 'card'}
					sample={card.sampled}
					{showVendor}
					{showBadge}
					quickAddOn={quickAdd}
					quickAddLabel={quickAddLabel?.trim()}
					cardClass={[framed && 'so-surface', so_o?.card]}
					imageClass={so_o?.cardImage}
					titleClass={so_o?.cardTitle}
					vendorClass={so_o?.cardVendor}
					priceClass={so_o?.cardPrice}
					badgeClass={so_o?.cardBadge}
					actionClass={so_o?.cardAction}
				/>
			{/if}
		</div>
	</section>
{/if}

<style>
	.product-feature {
		--product-feature-quiet: var(--so-color-muted);
		--product-feature-rule: var(--so-color-border);
		--product-feature-mat: var(--so-color-surface-alt);
		container: shop / inline-size;
		padding-block: var(--so-space-section);
		background-color: var(--so-color-background);
		color: var(--so-color-text);
		/* With a minimum height taller than the content, the content sits in the middle. */
		align-content: center;
	}
	.product-feature:where(.product-feature--tone-muted) {
		--product-feature-rule: color-mix(in srgb, var(--so-color-text) 16%, transparent);
		--product-feature-mat: var(--so-color-background);
		background-color: var(--so-color-surface-alt);
	}
	.product-feature:where(.product-feature--tone-inverse) {
		--product-feature-quiet: color-mix(in srgb, var(--so-color-on-inverse) 78%, transparent);
		--product-feature-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		--product-feature-mat: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.product-feature__inner {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xl);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	/* One card as wide as a card in a grid of three, at the centre or the start; featured, the whole row. */
	.product-feature__inner {
		align-items: center;
	}
	:where(.product-feature--align-start) .product-feature__inner {
		align-items: flex-start;
	}
	:where(.product-feature__inner) > :global(.shop-card) {
		width: min(100%, 24rem);
	}
	:where(.product-feature--layout-featured, .product-feature--layout-reversed) :where(.product-feature__inner) > :global(.shop-card) {
		width: 100%;
	}

	@scope (.product-feature) {
		/* The picture: square-cornered, on mist where it does not fill its frame, in the shape chosen. */
		:scope :global(:where(.shop-card__image)) {
			border-radius: var(--so-radius-picture, 0);
			background: var(--product-feature-mat);
		}
		:scope:where(.product-feature--shape-square) :global(:where(.shop-card__image)) {
			aspect-ratio: 1;
		}
		:scope:where(.product-feature--shape-landscape) :global(:where(.shop-card__image)) {
			aspect-ratio: 4 / 3;
		}
		:scope:where(.product-feature--shape-portrait) :global(:where(.shop-card__image)) {
			aspect-ratio: 4 / 5;
		}
		:scope:where(.product-feature--shape-wide) :global(:where(.shop-card__image)) {
			aspect-ratio: 16 / 9;
		}
		:scope:where(.product-feature--shape-original) :global(:where(.shop-card__image)) {
			aspect-ratio: auto;
		}
		:scope:where(.product-feature--fit-contain) :global(:where(.shop-card__image)) {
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
		:scope:where(.product-feature--tone-inverse) :global(:where(.shop-card__badge)) {
			background: var(--so-color-on-inverse);
			color: var(--so-color-inverse);
		}
		:scope :global(:where(.shop-card__vendor)) {
			color: var(--product-feature-quiet);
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
			color: var(--product-feature-quiet);
		}		:scope :global(:where(.shop-card.so-surface)) {
			padding: var(--so-space-lg);
			background: var(--so-color-surface);
			color: var(--so-color-text);
		}
		:scope :global(:where(.shop-card--featured .shop-card__title)) {
			font-family: var(--so-text-h2-family);
			font-size: var(--so-text-h2-size);
			font-weight: var(--so-text-h2-weight);
			line-height: var(--so-text-h2-line-height);
			letter-spacing: var(--so-text-h2-tracking);
		}
		:scope :global(:where(.shop-card--featured .shop-price)) {
			font-size: var(--so-text-lead-size);
		}
		:scope :global(:where(.shop-card--featured .shop-card__body)) {
			flex-grow: 0;
			padding-block-start: var(--so-space-md);
			border-block-start: 2px solid currentColor;
		}
		@media (min-width: 768px) {
			:scope:where(.product-feature--layout-reversed) :global(:where(.shop-card--featured .shop-card__frame)) {
				order: 1;
			}
		}
	}
</style>
