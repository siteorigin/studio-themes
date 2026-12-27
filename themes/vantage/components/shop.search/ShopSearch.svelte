<script>
	/**
	 * Product search: a heading and supporting copy, then a search box that searches the store as a visitor types, and what
	 * it finds: products as the runtime's cards, or with Suggestions as you type, thumbnail links to products and collections
	 * after the box, so Tab reaches them. Escape clears the search, a search that is no longer the one typed is cancelled,
	 * and coming back from a product brings the search back. While the store is read, or when nothing is found or it cannot
	 * be reached, it says so, with a button to try again, and how many were found is announced. In Vantage's dress: the field
	 * and button sit above a list of horizontal product cards or a short list of suggested links.
	 */
	import { onMount } from 'svelte';
	import { has } from '../runtime/util.js';
	import ShopCard from '../runtime/ShopCard.svelte';
	import ShopNote from '../runtime/ShopNote.svelte';
	import { rememberSearch } from '../runtime/search-history.js';
	import { collectionHref, picture, productHref, productSearch, shopOn } from '../runtime/shop.svelte.js';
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
	const emptySuggestions = $derived(suggest && !total && search.query.length >= 2 && (found.status === 'ready' || found.status === 'none'));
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
		clear();
	}

	function clear() {
		search.clear();
		input?.focus();
	}
</script>

{#snippet suggestion(item, collection)}
	{@const photo = picture(collection ? item.image : item.featuredImage, '56px')}
	<li>
		<a href={collection ? collectionHref(item.handle) : productHref(item.handle)}>
			{#if photo}
				<img {...photo} alt="" class="shop-search__thumb" class:shop-search__thumb--collection={collection} decoding="async" onerror={(event) => { event.currentTarget.hidden = true; }} />
			{/if}
			<span class="shop-search__details">
				<span class="shop-search__name">{item.title}</span>
				{#if collection}<span class="shop-search__kind">{text().shopCollection}</span>{/if}
			</span>
		</a>
	</li>
{/snippet}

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
			<div class="shop-search__lookup">
				<form class="shop-search__form" role="search" aria-labelledby="{uid}-label" onsubmit={submit}>
					<label class={['shop-search__label', !showLabel && 'so-visually-hidden', so_o?.label]} id="{uid}-label" for="{uid}-q">{has(label) ? label : text().searchLabel}</label>
					<div class="shop-search__box">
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
						{#if search.typed}
							<button class="shop-search__clear" type="button" aria-label={text().searchClear} onclick={clear}>
								<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg>
							</button>
						{/if}
					</div>
					{#if showButton}
						<button type="submit" class={['so-btn', 'so-btn--primary', 'shop-search__button', so_o?.button]}>{has(buttonLabel) ? buttonLabel : text().searchButton}</button>
					{/if}
				</form>
				<div class="shop-search__found" class:shop-search__found--empty={emptySuggestions} id="{uid}-found">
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
							<div class={['shop-search__suggestions', so_o?.suggestions]}>
								{#if products.length}
									<ul aria-label={text().shopProduct}>
										{#each products as item (item.id)}{@render suggestion(item, false)}{/each}
									</ul>
								{/if}
								{#if links.length}
									<ul aria-label={text().shopCollection}>
										{#each links as item (item.id)}{@render suggestion(item, true)}{/each}
									</ul>
								{/if}
							</div>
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
											quickAddOn={quickAdd && (product.availableForSale || !showBadge)}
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
		</div>
	</section>
{/if}

<style>
	.shop-search {
		--shop-search-quiet: var(--so-color-muted);
		--shop-search-rule: var(--so-color-border);
		--shop-search-mat: var(--so-color-product-image, var(--so-color-background));
		--shop-search-row-space: calc(var(--so-space-md) + var(--so-space-2xs));
		container: shop / inline-size;
		padding-block: clamp(3rem, 5vw, 4.5rem) var(--so-space-section);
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
		gap: var(--shop-search-row-space);
		max-width: calc(min(40rem, var(--so-container-content)) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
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
		font-size: clamp(1.88em, 3.4cqw, 2.82em);
		font-weight: var(--so-text-h2-weight);
		line-height: var(--so-text-h2-line-height);
		letter-spacing: var(--so-text-trade-tracking, var(--so-text-h2-tracking));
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
	/* Keep suggestions attached to the field even when the owner changes the container gap. */
	:where(.shop-search--layout-results) .shop-search__lookup {
		display: contents;
	}
	.shop-search__form {
		display: grid;
		grid-template-columns: minmax(0, 1fr) fit-content(50%);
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
		border-radius: 0;
		background: var(--so-color-background);
		color: var(--so-color-text);
		font: inherit;
	}
	:where(.shop-search--tone-inverse) .shop-search__field {
		background: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		color: var(--so-color-on-inverse);
	}
	.shop-search__field:where(:focus-visible) {
		outline: 2px solid var(--so-surface-ink, var(--so-color-focus));
		outline-offset: -2px;
	}
	.shop-search__field::placeholder {
		color: var(--shop-search-quiet);
		opacity: 1;
	}
	.shop-search__box {
		display: grid;
		min-width: 0;
		grid-template-columns: minmax(0, 1fr);
	}
	.shop-search__box > * {
		grid-area: 1 / 1;
	}
	.shop-search__field::-webkit-search-cancel-button {
		appearance: none;
	}
	.shop-search__field:where(:has(+ .shop-search__clear)) {
		padding-inline-end: 48px;
	}
	.shop-search__clear {
		display: grid;
		place-items: center;
		place-self: center end;
		width: 44px;
		height: 44px;
		margin-inline-end: 2px;
		padding: 0;
		border: 0;
		background: transparent;
		color: inherit;
		cursor: pointer;
		z-index: 1;
	}
	.shop-search__clear:where(:focus-visible) {
		outline-color: currentColor;
		outline-offset: -4px;
	}
	@media (hover: hover) {
		.shop-search__clear:where(:hover) svg {
			stroke-width: 2.5;
		}
	}
	.shop-search__button {
		min-width: 0;
		white-space: normal;
		overflow-wrap: anywhere;
		height: 100%;
		border-start-start-radius: 0;
		border-end-start-radius: 0;
	}
	.shop-search__found {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-md);
		min-width: 0;
	}
	.shop-search__found:where(:empty) {
		display: none;
	}
	/* Search suggestions share the field width. */
	.shop-search__suggestions {
		border: 1px solid var(--shop-search-rule);
		border-block-start: 0;
	}
	:where(.shop-search__suggestions) ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	:where(.shop-search__suggestions) ul + ul {
		border-block-start: 1px solid var(--shop-search-rule);
	}
	:where(.shop-search__suggestions) a {
		display: flex;
		align-items: center;
		min-height: 48px;
		padding: var(--so-space-xs) var(--so-space-md);
		gap: var(--so-space-md);
		color: inherit;
		text-decoration: none;
	}
	:where(.shop-search__suggestions li:first-child) > a {
		padding-block-start: var(--so-space-md);
	}
	:where(.shop-search__suggestions li:last-child) > a {
		padding-block-end: var(--so-space-md);
	}
	.shop-search__thumb {
		flex: none;
		width: 56px;
		height: 44px;
		object-fit: contain;
		background-color: var(--shop-search-mat);
	}
	.shop-search__thumb--collection {
		object-fit: cover;
	}
	:where(.shop-search__suggestions ul:has(img:not([hidden]))) a:where(:not(:has(img:not([hidden])))) {
		padding-inline-start: calc(56px + 2 * var(--so-space-md));
	}
	.shop-search__details {
		overflow-wrap: anywhere;
		min-width: 0;
	}
	.shop-search__name {
		font-weight: calc((var(--so-text-body-weight) + var(--so-text-button-weight)) / 2);
	}
	.shop-search__kind {
		display: block;
		color: var(--shop-search-quiet);
		font-size: var(--so-text-small-size);
	}
	:where(.shop-search__suggestions) a:where(:focus-visible) {
		background: color-mix(in srgb, currentColor 7%, transparent);
		outline-offset: -2px;
	}
	@media (hover: hover) {
		:where(.shop-search__suggestions) a:where(:hover) {
			background: color-mix(in srgb, currentColor 7%, transparent);
			text-decoration: none;
		}
	}
	.shop-search__found:where(.shop-search__found--empty) {
		padding: var(--so-space-md);
		border: 1px solid var(--shop-search-rule);
		border-block-start: 0;
		overflow-wrap: anywhere;
		text-wrap: balance;
	}
	:where(.shop-search--layout-suggestions) .shop-search__found:where(:not(.shop-search__found--empty, :has(.shop-search__suggestions), :empty)) {
		margin-block-start: var(--shop-search-row-space);
	}
	:where(.shop-search--layout-results) .shop-search__found {
		margin-block-start: var(--so-space-sm);
	}

	.shop-search__grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	:where(.shop-search__grid) > li {
		container: result / inline-size;
	}
	:where(.shop-search__grid) > li + li {
		margin-block-start: var(--shop-search-row-space);
		padding-block-start: var(--shop-search-row-space);
		border-block-start: 1px solid var(--shop-search-rule);
	}

	@scope (.shop-search) {
		/* Keep the chosen shape and fit for the thumbnail. */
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
		/* The thumbnail spans the details and the optional badge. Without a picture the text takes the row. */
		:scope :global(:where(.shop-card)) {
			position: relative;
			isolation: isolate;
			display: grid;
			grid-template-columns: minmax(0, 1fr);
			align-items: center;
			gap: 0.375em clamp(1rem, 2vw, 2rem);
			min-height: 44px;
			overflow-wrap: anywhere;
		}
		:scope :global(:where(.shop-card:has(img))) {
			grid-template-columns: min(28%, 9rem) minmax(0, 1fr);
		}
		:scope :global(:where(.shop-card__frame)) {
			display: contents;
		}
		:scope :global(:where(div.shop-card__image)) {
			display: none;
		}
		:scope :global(:where(img.shop-card__image)) {
			grid-column: 1;
			grid-row: 1 / 3;
		}
		:scope :global(:where(.shop-card__body)) {
			display: grid;
			grid-template-columns: minmax(0, 1fr);
			grid-column: -2;
			grid-row: 1 / 3;
			gap: var(--so-space-2xs) var(--so-space-md);
		}
		:scope :global(:where(.shop-card:has(.shop-card__badge) .shop-card__body)) {
			grid-row: 1;
			align-self: end;
		}
		/* A badge on a small thumbnail can cover most of the product. Keep it with the name and price. */
		:scope :global(:where(.shop-card__badge)) {
			position: static;
			grid-column: -2;
			grid-row: 2;
			place-self: start;
			max-width: 100%;
			padding: calc(var(--so-space-2xs) / 2) var(--so-space-xs);
			border-radius: 0;
			background: var(--so-color-inverse);
			color: var(--so-color-on-inverse);
			font-size: 0.765em;
			font-weight: var(--so-text-button-weight);
			letter-spacing: var(--so-text-eyebrow-tracking);
		}
		/* With Quick add, lead with the sale label so it stays clear of the button. */
		:scope :global(:where(.shop-card:has(.shop-card__add) .shop-card__badge)) {
			grid-row: 1;
			align-self: end;
		}
		:scope :global(:where(.shop-card:has(.shop-card__badge) .shop-card__body:has(.shop-card__add))) {
			grid-row: 2;
			align-self: start;
		}
		:scope:where(.shop-search--tone-inverse) :global(:where(.shop-card__badge)) {
			background: var(--so-color-on-inverse);
			color: var(--so-color-inverse);
		}
		:scope :global(:where(.shop-card__vendor)) {
			color: var(--shop-search-quiet);
			font-size: var(--so-text-small-size);
		}
		/* The price shares the title line when there is room. Other controls get their own line. */
		@container result (min-width: 30rem) {
			:scope :global(:where(.shop-card__body)) {
				grid-template-columns: minmax(0, 1fr) fit-content(38%);
				align-items: baseline;
			}
			:scope :global(:where(.shop-card__body > :not(.shop-card__title, .shop-price))) {
				grid-column: 1 / -1;
			}
			:scope :global(:where(.shop-price)) {
				justify-content: end;
				text-align: end;
			}
		}
		:scope :global(:where(.shop-card__title)) {
			font-family: var(--so-text-h3-family);
			font-size: clamp(1.13em, 3.85cqw, 1.51em);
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
			justify-self: start;
			max-width: 100%;
			white-space: normal;
		}
		:scope :global(:where(.shop-card__status)) {
			color: var(--shop-search-quiet);
		}
	}
</style>
