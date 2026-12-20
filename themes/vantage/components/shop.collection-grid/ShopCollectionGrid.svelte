<script>
	/**
	 * Collection grid: a heading and supporting copy, then the collections chosen (else the store's own list, up to the
	 * number set), each with its picture and its title linked to its page. While the store is read, or when nothing is
	 * found or it cannot be reached, it says so, with a button to try again. In Vantage's dress: a light Heading 2 over the
	 * collections, each a square-cornered picture on mist with its name in Heading 3's face under a 2 px rule and a quiet
	 * line about it; a collection with no picture is a mist panel of its name. Three to a row, two or four as chosen, or a
	 * ruled directory of names.
	 */
	import { has } from '../runtime/util.js';
	import ShopNote from '../runtime/ShopNote.svelte';
	import { collectionHref, collectionList, picture } from '../runtime/shop.svelte.js';

	let {
		heading = 'Collections',
		headingLevel = 'h2',
		lead = '',
		collections = [],
		count = 6,
		emptyMessage = '',
		loadingMessage = '',
		errorMessage = '',
		retryLabel = '',
		showDescriptions = false,
		showImages = true,
		imageShape = 'landscape',
		imageFit = 'cover',
		variant_tone = 'default',
		variant_layout = 'default',
		so_text,
		so_editing = false,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const sizes = $derived(
		variant_layout === 'list' ? '200px' :
		variant_layout === 'two-columns' ? '(min-width: 640px) 50vw, 100vw' :
		'(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw'
	);
	const list = collectionList(() => ({ collections, count }));
	const found = $derived((list.value ?? []).filter((it) => has(it?.title) && has(it.handle)));
</script>

{#if so_editing || list.status !== 'idle'}
	<section
		class={[
			'collection-grid',
			'so-section',
			`collection-grid--tone-${variant_tone}`,
			`collection-grid--layout-${variant_layout}`,
			`collection-grid--shape-${imageShape}`,
			`collection-grid--fit-${imageFit}`,
			so_o?.root,
			className
		]}
		id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
	>
		<div class={['collection-grid__inner', so_o?.container]}>
			<div class={['collection-grid__intro', so_o?.intro]}>
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['collection-grid__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['collection-grid__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
			<ShopNote
				status={list.status} empty={!found.length}
				sampled={list.unreached}
				retry={list.retry}
				loadingMessage={loadingMessage?.trim()}
				emptyMessage={emptyMessage?.trim()}
				errorMessage={errorMessage?.trim()}
				retryLabel={retryLabel?.trim()}
			/>
			{#if found.length}
				<ul class={['collection-grid__grid', so_o?.grid]}>
					{#each found as item (item.id)}
						{@const image = showImages && picture(item.image, sizes)}
						<li class={['collection-grid__card', !image && 'collection-grid__card--type', so_o?.card]}>
							{#if image}<img class={['collection-grid__image', so_o?.cardImage]} {...image} alt="" loading="lazy" decoding="async" />{/if}
							<div class="collection-grid__body">
								<a class={['collection-grid__title', 'so-stretched-link', so_o?.cardTitle]} href={collectionHref(item.handle)}>{item.title}</a>
								{#if showDescriptions && has(item.description)}<p class={['collection-grid__text', so_o?.cardText]}>{item.description}</p>{/if}
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	</section>
{/if}

<style>
	.collection-grid {
		--collection-grid-quiet: var(--so-color-muted);
		--collection-grid-rule: var(--so-color-border);
		--collection-grid-mat: var(--so-color-surface-alt);
		container: shop / inline-size;
		padding-block: var(--so-space-section);
		background-color: var(--so-color-background);
		color: var(--so-color-text);
		/* With a minimum height taller than the content, the content sits in the middle. */
		align-content: center;
	}
	.collection-grid:where(.collection-grid--tone-muted) {
		--collection-grid-rule: color-mix(in srgb, var(--so-color-text) 16%, transparent);
		--collection-grid-mat: var(--so-color-background);
		background-color: var(--so-color-surface-alt);
	}
	.collection-grid:where(.collection-grid--tone-inverse) {
		--collection-grid-quiet: color-mix(in srgb, var(--so-color-on-inverse) 78%, transparent);
		--collection-grid-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		--collection-grid-mat: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.collection-grid__inner {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xl);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	/* The opening: a light Heading 2, and a quiet lead under it. */
	.collection-grid__intro {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-sm);
		max-width: 46rem;
	}
	.collection-grid__intro:where(:empty) {
		display: none;
	}
	.collection-grid__heading {
		margin: 0;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		font-weight: var(--so-text-h2-weight);
		line-height: var(--so-text-h2-line-height);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: balance;
	}
	.collection-grid__lead {
		max-width: 34em;
		margin: 0;
		color: var(--collection-grid-quiet);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		text-wrap: pretty;
	}
	/* Cards two to a row on a phone, three from a tablet, four when asked; one to a row as a list. */
	.collection-grid__grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-2xl) var(--so-grid-gutter);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	@container shop (min-width: 20rem) {
		.collection-grid__grid:where(:has(> :nth-child(2))) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			row-gap: var(--so-space-xl);
		}
	}
	@container shop (min-width: 42rem) {
		:where(.collection-grid:not(.collection-grid--layout-two-columns)) .collection-grid__grid:where(:has(> :nth-child(3))) {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			row-gap: var(--so-space-2xl);
		}
	}
	@container shop (min-width: 56rem) {
		:where(.collection-grid--layout-four-columns) .collection-grid__grid:where(:has(> :nth-child(4))) {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}
	:where(.collection-grid--layout-list) .collection-grid__grid {
		grid-template-columns: minmax(0, 1fr);
		gap: 0;
		border-block-start: 2px solid currentColor;
	}
	.collection-grid__card {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--so-space-md);
		min-width: 0;
	}
	.collection-grid__image {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 4 / 3;
		object-fit: cover;
		border-radius: var(--so-radius-picture, 0);
		background: var(--collection-grid-mat);
	}
	:where(.collection-grid--shape-square) .collection-grid__image {
		aspect-ratio: 1;
	}
	:where(.collection-grid--shape-portrait) .collection-grid__image {
		aspect-ratio: 4 / 5;
	}
	:where(.collection-grid--shape-wide) .collection-grid__image {
		aspect-ratio: 16 / 9;
	}
	:where(.collection-grid--shape-original) .collection-grid__image {
		aspect-ratio: auto;
	}
	:where(.collection-grid--fit-contain) .collection-grid__image {
		object-fit: contain;
		padding: 6%;
	}
	.collection-grid__body {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xs);
		padding-block-start: var(--so-space-sm);
		border-block-start: 2px solid currentColor;
	}
	.collection-grid__title {
		transition: color 150ms cubic-bezier(0.2, 0, 0, 1);
		color: inherit;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
		text-decoration: none;
		text-wrap: balance;
	}
	/* The name is the link, and the whole card answers to it. */
	.collection-grid__title::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	@media (hover: hover) {
		:where(.collection-grid__card:hover) .collection-grid__title {
			color: var(--so-link-hover, var(--so-surface-ink-hover, var(--so-color-brand-strong)));
		}
	}
	.collection-grid__text {
		max-width: 34em;
		margin: 0;
		color: var(--collection-grid-quiet);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}
	/* No picture: a mist panel holding the name, as tall as its neighbours. */
	.collection-grid__card:where(.collection-grid__card--type) {
		justify-content: flex-end;
		min-height: 10rem;
		padding: var(--so-space-lg);
		background: var(--collection-grid-mat);
	}
	:where(.collection-grid__card--type) .collection-grid__body {
		border-block-start: 0;
	}
	/* A directory: one collection a row under a hairline, its picture small at the start. */
	:where(.collection-grid--layout-list) .collection-grid__card {
		flex-direction: row;
		align-items: center;
		gap: var(--so-space-lg);
		min-height: 0;
		padding: var(--so-space-md) 0;
		border-block-end: 1px solid var(--collection-grid-rule);
		background: none;
	}
	:where(.collection-grid--layout-list) .collection-grid__image {
		flex: none;
		width: min(30%, 8rem);
	}
	:where(.collection-grid--layout-list) .collection-grid__body {
		padding-block-start: 0;
		border-block-start: 0;
	}
</style>
