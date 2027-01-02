<script>
	/**
	 * Product gallery: the pictures of the product in the Product details section around it, the main one following the
	 * options chosen, then its thumbnails (unless they are turned off) to show another. In Vantage's dress: the picture
	 * square-cornered on mist, the thumbnails as small 4 px-cornered squares below it or beside it, the one shown ringed in
	 * the action colour.
	 */
	import ShopGallery from '../runtime/ShopGallery.svelte';
	import ShopHint from '../runtime/ShopHint.svelte';
	import { productAround } from '../runtime/shop.svelte.js';

	let {
		showThumbnails = true,
		variant_thumbnails = 'below',
		imageShape = 'square',
		imageFit = 'cover',
		so_o = undefined,
		so_id = undefined,
		class: className = ''
	} = $props();

	const shop = productAround();
</script>

<div class={['product-gallery', `product-gallery--thumbnails-${variant_thumbnails}`, `product-gallery--shape-${imageShape}`, `product-gallery--fit-${imageFit}`, so_o?.root, className]} id={so_id}>
	{#if shop}
		<ShopGallery {showThumbnails} beside={variant_thumbnails === 'beside'} rootClass={so_o?.gallery} imageClass={so_o?.image} thumbnailsClass={so_o?.thumbnails} thumbnailClass={so_o?.thumbnail} />
	{:else}
		<ShopHint needs="Product details" />
	{/if}
</div>

<style>
	.product-gallery {
		container: product-gallery / inline-size;
		min-width: 0;
	}
	@scope (.product-gallery) {
		/* The picture square-cornered, on mist where it does not fill its frame; thumbnails as small squares. */
		:scope :global(:where(.shop-gallery__image)) {
			border-radius: var(--so-radius-picture, 0);
			background: var(--product-gallery-mat, var(--so-color-surface-alt));
		}
		:scope:where(.product-gallery--shape-portrait) :global(:where(.shop-gallery__image)) {
			aspect-ratio: 4 / 5;
		}
		:scope:where(.product-gallery--shape-landscape) :global(:where(.shop-gallery__image)) {
			aspect-ratio: 4 / 3;
		}
		:scope:where(.product-gallery--shape-wide) :global(:where(.shop-gallery__image)) {
			aspect-ratio: 16 / 9;
		}
		:scope:where(.product-gallery--shape-original) :global(:where(.shop-gallery__image)) {
			aspect-ratio: auto;
		}
		:scope:where(.product-gallery--fit-contain) :global(:where(.shop-gallery__image)) {
			object-fit: contain;
			padding: 6%;
		}
		:scope :global(:where(.shop-gallery__thumbnail)) {
			width: 64px;
			height: 64px;
			border-color: transparent;
			border-radius: var(--so-radius-md);
			background: var(--product-gallery-mat, var(--so-color-surface-alt));
		}
		/* Five 64px thumbnails with gaps take 352px. Beside a square photo, allow another 76px for the rail. */
		@container product-gallery (width < 428px) {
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
</style>
