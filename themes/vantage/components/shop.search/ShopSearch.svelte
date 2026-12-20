<script>
	/**
	 * Product search: a heading and supporting copy, then a search box that searches the store as a visitor types, and what
	 * it finds: products as the runtime's cards, or with Suggestions as you type, plain links to products and collections
	 * after the box, so Tab reaches them. Escape clears the search, a search that is no longer the one typed is cancelled,
	 * and coming back from a product brings the search back. While the store is read, or when nothing is found or it cannot
	 * be reached, it says so, with a button to try again, and how many were found is announced. In Vantage's dress: a light
	 * Heading 2, then the field and its button joined into one object, 48 px tall, and the products found as the grid's
	 * cards (square-cornered pictures on mist, names in Heading 3's face, prices in tabular figures), or a ruled list of
	 * suggestions.
	 */
	import { onMount } from 'svelte';
	import { has } from '../runtime/util.js';
	import ShopCard from '../runtime/ShopCard.svelte';
	import ShopNote from '../runtime/ShopNote.svelte';
	import { rememberSearch } from '../runtime/search-history.js';
	import { collectionHref, productHref, productSearch, shopOn } from '../runtime/shop.svelte.js';
	import { fill, visitorText } from '../runtime/visitor-text.js';

	let {
		heading = 'Search our products',
		headingLevel = 'h2',
		lead = '',
		label = '',
		placeholder = '',
		pageSize = 12,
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
		showLabel = false,
		showButton = true,
		buttonLabel = '',
		variant_tone = 'default',
		variant_layout = 'results',
		so_text,
		so_editing = false,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const uid = $props.id();
	const text = visitorText();
	let input = $state();
	const suggest = $derived(variant_layout === 'suggestions');
	const search = productSearch(() => ({ suggest, count: pageSize }));
	const found = $derived(suggest ? search.suggestions : search.results);
	const products = $derived(found.value?.products ?? found.value?.nodes ?? []);
	const links = $derived(found.value?.collections ?? []);
	const total = $derived(products.length + links.length);
	/** Each card's title sits one level below the section's heading (Heading 6 at most), or at its level without one. */
	const cardLevel = $derived(has(heading) ? `h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}` : headingLevel);

	onMount(() => input ? rememberSearch(input, search.history) : undefined);

	function submit(event) {
		event.preventDefault();
		if (search.typed.trim().length < 2) {
			input?.focus();
			return;
		}
		search.submit();
	}
	function keydown(event) {
		// Escape while an input method is composing belongs to the input method.
		if (event.isComposing || event.key !== 'Escape' || !search.typed) return;
		event.preventDefault();
		search.clear();
	}
</script>

{#if so_editing || shopOn}
	<section
		class={[
			'shop-search',
			'so-section',
			`shop-search--tone-${variant_tone}`,
			`shop-search--layout-${variant_layout}`,
			`shop-search--shape-${imageShape}`,
			`shop-search--fit-${imageFit}`,
			so_o?.root,
			className
		]}
		id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
	>
		<div class={['shop-search__inner', so_o?.container]}>
			<div class={['shop-search__intro', so_o?.intro]}>
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['shop-search__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['shop-search__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
			<form class="shop-search__form" role="search" aria-labelledby="{uid}-label" onsubmit={submit}>
				<label class={['shop-search__label', !showLabel && 'so-visually-hidden', so_o?.label]} id="{uid}-label" for="{uid}-q">{has(label) ? label : text().searchLabel}</label>
				<input
					class={['shop-search__field', so_o?.field]}
					id="{uid}-q"
					type="search" minlength="2" maxlength="200" enterkeyhint="search"
					autocomplete="off"
					{placeholder}
					bind:this={input}
					bind:value={search.typed}
					onkeydown={keydown}
					aria-controls="{uid}-found"
				/>
				{#if showButton}
					<button type="submit" class={['so-btn', 'so-btn--primary', 'shop-search__button', so_o?.button]}>{has(buttonLabel) ? buttonLabel : text().searchButton}</button>
				{/if}
			</form>
			<div class="shop-search__found" id="{uid}-found">
				{#if search.query.length >= 2}
					<ShopNote
						status={found.status} empty={!total}
						sampled={found.unreached}
						retry={found.retry}
						loadingMessage={loadingMessage?.trim()}
						emptyMessage={emptyMessage?.trim()}
						errorMessage={errorMessage?.trim()}
						retryLabel={retryLabel?.trim()}
					/>
					{#if suggest && total}
						<ul class={['shop-search__suggestions', so_o?.suggestions]}>
							{#each products as item (item.id)}<li><a href={productHref(item.handle)}>{item.title}</a></li>{/each}
							{#each links as item (item.id)}<li><a href={collectionHref(item.handle)}>{item.title}</a></li>{/each}
						</ul>
					{:else if products.length}
						<ul class={['shop-search__grid', so_o?.grid]}>
							{#each products as product (product.id)}
								<li>
									<ShopCard
										{product}
										heading={cardLevel}
										sample={found.sampled}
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
					<p class="so-visually-hidden" role="status">{found.status === 'ready' && total ? fill(total === 1 ? text().browseOne : text().browseMany, { count: total }) : ''}</p>
				{/if}
			</div>
		</div>
	</section>
{/if}

<style>
	.shop-search {
		--shop-search-quiet: var(--so-color-muted);
		--shop-search-rule: var(--so-color-border);
		--shop-search-mat: var(--so-color-surface-alt);
		container: shop / inline-size;
		padding-block: var(--so-space-section);
		background-color: var(--so-color-background);
		color: var(--so-color-text);
		/* With a minimum height taller than the content, the content sits in the middle. */
		align-content: center;
	}
	.shop-search:where(.shop-search--tone-muted) {
		--shop-search-rule: color-mix(in srgb, var(--so-color-text) 16%, transparent);
		--shop-search-mat: var(--so-color-background);
		background-color: var(--so-color-surface-alt);
	}
	.shop-search:where(.shop-search--tone-inverse) {
		--shop-search-quiet: color-mix(in srgb, var(--so-color-on-inverse) 78%, transparent);
		--shop-search-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		--shop-search-mat: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.shop-search__inner {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xl);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	/* The opening: a light Heading 2, and a quiet lead under it. */
	.shop-search__intro {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-sm);
		max-width: 46rem;
	}
	.shop-search__intro:where(:empty) {
		display: none;
	}
	.shop-search__heading {
		margin: 0;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		font-weight: var(--so-text-h2-weight);
		line-height: var(--so-text-h2-line-height);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: balance;
	}
	.shop-search__lead {
		max-width: 34em;
		margin: 0;
		color: var(--shop-search-quiet);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		text-wrap: pretty;
	}
	/* The field and its button: one object, the field's end the button's start. */
	.shop-search__form {
		display: grid;
		grid-template-columns: minmax(min(100%, 11rem), 1fr) minmax(0, auto);
		max-width: 40rem;
		margin: 0;
	}
	.shop-search__label {
		grid-column: 1 / -1;
		margin-block-end: var(--so-space-xs);
		font-size: var(--so-text-small-size);
		font-weight: var(--so-text-button-weight);
	}
	.shop-search__field {
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		min-height: 48px;
		margin: 0;
		padding-block: var(--so-space-xs);
		padding-inline: var(--so-space-md);
		border: 1px solid color-mix(in srgb, currentColor 55%, transparent);
		border-radius: var(--so-radius-md);
		background: var(--so-color-background);
		color: var(--so-color-text);
		font: inherit;
	}
	:where(.shop-search--tone-inverse) .shop-search__field {
		background: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		color: var(--so-color-on-inverse);
	}
	.shop-search__field:where(:has(+ .shop-search__button)) {
		border-start-end-radius: 0;
		border-end-end-radius: 0;
	}
	.shop-search__field:where(:focus-visible) {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: 2px;
	}
	.shop-search__field::placeholder {
		color: var(--shop-search-quiet);
		opacity: 1;
	}
	.shop-search__button {
		height: 100%;
		border-start-start-radius: 0;
		border-end-start-radius: 0;
	}
	.shop-search__found {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-lg);
		min-width: 0;
	}
	.shop-search__found:where(:empty) {
		display: none;
	}
	/* Suggestions: a ruled list of names, a fingertip's height apiece. */
	.shop-search__suggestions {
		max-width: 40rem;
		margin: 0;
		padding: 0;
		list-style: none;
		border-block-start: 2px solid currentColor;
	}
	:where(.shop-search__suggestions) > li {
		border-block-end: 1px solid var(--shop-search-rule);
	}
	:where(.shop-search__suggestions) a {
		display: flex;
		align-items: center;
		min-height: 44px;
		color: inherit;
		text-decoration: none;
	}
	@media (hover: hover) {
		:where(.shop-search__suggestions) a:where(:hover) {
			color: var(--so-surface-ink, var(--so-color-brand));
			text-decoration: underline;
			text-underline-offset: 0.2em;
		}
	}
	/* Cards two to a row on a phone, three from a tablet, four when asked; one to a row as a list. */
	.shop-search__grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-2xl) var(--so-grid-gutter);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	@container shop (min-width: 20rem) {
		.shop-search__grid:where(:has(> :nth-child(2))) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			row-gap: var(--so-space-xl);
		}
	}
	@container shop (min-width: 42rem) {
		:where(.shop-search:not(.shop-search--layout-two-columns)) .shop-search__grid:where(:has(> :nth-child(3))) {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			row-gap: var(--so-space-2xl);
		}
	}
	@container shop (min-width: 56rem) {
		:where(.shop-search--layout-four-columns) .shop-search__grid:where(:has(> :nth-child(4))) {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}
	:where(.shop-search--layout-list) .shop-search__grid {
		grid-template-columns: minmax(0, 1fr);
		gap: 0;
		border-block-start: 2px solid currentColor;
	}

	@scope (.shop-search) {
		/* The picture: square-cornered, on mist where it does not fill its frame, in the shape chosen. */
		:scope :global(:where(.shop-card__image)) {
			border-radius: var(--so-radius-picture, 0);
			background: var(--shop-search-mat);
		}
		:scope:where(.shop-search--shape-square) :global(:where(.shop-card__image)) {
			aspect-ratio: 1;
		}
		:scope:where(.shop-search--shape-landscape) :global(:where(.shop-card__image)) {
			aspect-ratio: 4 / 3;
		}
		:scope:where(.shop-search--shape-portrait) :global(:where(.shop-card__image)) {
			aspect-ratio: 4 / 5;
		}
		:scope:where(.shop-search--shape-wide) :global(:where(.shop-card__image)) {
			aspect-ratio: 16 / 9;
		}
		:scope:where(.shop-search--shape-original) :global(:where(.shop-card__image)) {
			aspect-ratio: auto;
		}
		:scope:where(.shop-search--fit-contain) :global(:where(.shop-card__image)) {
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
		:scope:where(.shop-search--tone-inverse) :global(:where(.shop-card__badge)) {
			background: var(--so-color-on-inverse);
			color: var(--so-color-inverse);
		}
		:scope :global(:where(.shop-card__vendor)) {
			color: var(--shop-search-quiet);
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
			color: var(--shop-search-quiet);
		}	}
</style>
