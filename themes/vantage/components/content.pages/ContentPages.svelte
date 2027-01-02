<script>
	import { filterCategories, filterKey, has } from '../runtime/util.js';
	import { rememberSearch } from '../runtime/search-history.js';
	import { fill, visitorText } from '../runtime/visitor-text.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = '',
		headingLevel = 'h2',
		lead = '',
		items = [],
		showImages = true,
		imageShape = 'default',
		showGroup = false,
		showFilters = true,
		showCounts = false,
		wholeCard = true,
		so_editing = false,
		so_eager = false,
		variant_tone = 'default',
		variant_layout = 'default',
		so_text,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const text = visitorText();
	const cards = $derived(items.filter((item) => has(item.pageLink) && has(item.title)));

	// The category filter, shown once the cards name two categories or more.
	let chosen = $state(null);
	const categories = $derived(showFilters ? filterCategories(cards, 'group') : []);
	const count = (key) => cards.filter((item) => filterKey(item.group) === key).length;
	const filtering = $derived(categories.length > 1);
	const active = $derived(filtering && categories.some((c) => c.key === chosen) ? chosen : null);
	const shown = $derived(active === null ? cards.length : count(active));
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	const pictured = (item) => showImages && has(item.image);
	/** How wide each picture is shown, for the browser to pick its file by. */
	const sizes = $derived(
		variant_layout === 'directory' ? '6rem' : variant_layout === 'rows' ? '(min-width: 768px) 14rem, 30vw' : variant_layout === 'four-columns' ? '(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 100vw' : variant_layout === 'two-columns' ? '(min-width: 768px) 50vw, 100vw' : '(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw'
	);

	const marked = $derived(variant_layout === 'directory' && cards.some((item) => pictured(item)));
	/** First page large: the first card the filter shows. */
	const first = $derived(cards.find((item) => active === null || filterKey(item.group) === active));
	// Back and Forward bring the category back as the visitor left it in that history entry; a fresh visit begins at All.
	function remember(bar) {
		return rememberSearch(bar, {
			capture: () => ({ category: chosen }),
			restore: (saved) => {
				chosen = typeof saved.category === 'string' ? saved.category : null;
			}
		});
	}
	let ready = $state(false);
	$effect(() => {
		ready = true;
	});
	// A clock range in the text ("16:30–17:30", in any digits, a word written onto it or not) reads from its start time
	// whichever way the page runs: in right-to-left prose the Unicode bidi rules would otherwise show its end time first.
	const CLOCK_RANGE = /(?<![\p{N}:])(\p{Nd}{1,2}:\p{Nd}{2}[ \t\u00a0\u202f]*[–—-][ \t\u00a0\u202f]*\p{Nd}{1,2}:\p{Nd}{2})(?![\p{N}:])/u;
</script>

{#snippet prose(copy)}{#if CLOCK_RANGE.test(copy)}{#each String(copy).split(CLOCK_RANGE) as part, i (i)}{#if i % 2}<bdo dir="ltr">{part}</bdo>{:else}{part}{/if}{/each}{:else}{copy}{/if}{/snippet}

<section
	class={['page-list', 'so-section', `page-list--tone-${variant_tone}`, `page-list--layout-${variant_layout}`, `page-list--shape-${imageShape}`, wholeCard && !so_editing && 'page-list--whole', marked && 'page-list--marked', so_o?.root, className]}
	hidden={!so_editing && !hasIntro && cards.length === 0}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['page-list__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['page-list__intro', so_o?.intro]}>
				{#if has(eyebrow) || has(heading)}
					<div class="page-list__intro-title">
						{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="page-list__eyebrow">{eyebrow}</p>{/if}
						{#if has(heading)}
							<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['page-list__heading', so_o?.heading]}>{heading}</svelte:element>
						{/if}
					</div>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['page-list__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if filtering}
			<div class={['page-list__filter', 'so-filter', so_o?.filters]} role="group" aria-label={text().filterLabel} {@attach remember}>
				<button type="button" class="so-filter__pill" aria-pressed={active === null} disabled={!ready} onclick={() => (chosen = null)}>
					<span>{text().filterAll}</span>
					{#if showCounts}<span class="page-list__count" aria-hidden="true">{cards.length}</span>{/if}
				</button>
				{#each categories as category (category.key)}
					<button type="button" class="so-filter__pill" aria-pressed={active === category.key} disabled={!ready} onclick={() => (chosen = category.key)}>
						<span>{category.label}</span>
						{#if showCounts}<span class="page-list__count" aria-hidden="true">{count(category.key)}</span>{/if}
					</button>
				{/each}
				<p class="so-visually-hidden" role="status">{fill(shown === 1 ? text().filterOne : text().filterMany, { count: shown })}</p>
			</div>
		{/if}
		{#if cards.length > 0}
			<ul class={['page-list__cards', so_o?.grid]}>
				{#each items as item (item.id)}
					{#if has(item.pageLink) && has(item.title)}
						<li class={['page-list__item', variant_layout === 'feature' && item.id === first?.id && 'page-list__item--first', active !== null && filterKey(item.group) !== active && 'so-state-off']}>
							<div class={['page-list__card', !pictured(item) && 'page-list__card--bare', so_o?.card, so_oi?.[item.id]?.card]}>
								{#if variant_layout !== 'directory'}
									{#if pictured(item)}
										<div class={['page-list__frame', so_o?.cardFrame, so_oi?.[item.id]?.cardFrame]}>
											<SoImage
												image={item.image}
												eager={so_eager && item.id === cards[0]?.id}
												sizes={variant_layout === 'feature' && item.id === first?.id ? '(min-width: 768px) 60vw, 100vw' : sizes}
												class={['page-list__image', so_o?.cardImage, so_oi?.[item.id]?.cardImage]}
											/>
										</div>
									{/if}
								{/if}
								<div class="page-list__name">
									{#if showGroup && has(item.group)}<p class={['page-list__group', so_o?.cardGroup, so_oi?.[item.id]?.cardGroup]}>{item.group}</p>{/if}
									<SoLink link={item.pageLink} appearance="plain" class={['page-list__title', so_o?.cardTitle, so_oi?.[item.id]?.cardTitle]}>{item.title}</SoLink>
									{#if variant_layout === 'directory'}
										{#if pictured(item)}
											<div class={['page-list__frame', so_o?.cardFrame, so_oi?.[item.id]?.cardFrame]}>
												<SoImage
													image={item.image}
													eager={so_eager && item.id === cards[0]?.id}
													sizes={variant_layout === 'feature' && item.id === first?.id ? '(min-width: 768px) 60vw, 100vw' : sizes}
													class={['page-list__image', so_o?.cardImage, so_oi?.[item.id]?.cardImage]}
												/>
											</div>
										{/if}
									{/if}
								</div>
								{#if has(item.description)}
									<div class="page-list__body">
										<p class={['page-list__text', so_o?.cardText, so_oi?.[item.id]?.cardText]}>{@render prose(item.description)}</p>
									</div>
								{/if}
							</div>
						</li>
					{/if}
				{/each}
			</ul>
		{/if}
	</div>
</section>

<style>

	.page-list {
		--pages-ground: var(--so-color-background);
		--pages-column: var(--so-color-surface-alt);
		--pages-rule: var(--so-color-border);
		--pages-ratio: 4 / 3;
		background-color: var(--pages-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.page-list:where(.page-list--tone-muted) { --pages-ground: var(--so-color-surface-alt); --pages-column: var(--so-color-background); }
	.page-list:where(.page-list--tone-inverse) {
		--pages-ground: var(--so-color-inverse);
		--pages-column: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		--pages-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		color: var(--so-color-on-inverse);
	}
	.page-list:where(.page-list--shape-wide) { --pages-ratio: 16 / 9; }
	.page-list:where(.page-list--shape-square) { --pages-ratio: 1; }
	.page-list:where(.page-list--shape-portrait) { --pages-ratio: 4 / 5; }
	.page-list__inner {
		--pages-split: 4;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The opening: the heading at the start, a sentence beside it at the end of the row. */
	.page-list__intro { display: grid; gap: var(--so-space-md) var(--so-grid-gutter); align-items: end; margin-block-end: var(--so-space-2xl); }
	.page-list__eyebrow { margin: 0 0 var(--so-space-xs); color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	:where(.page-list--tone-inverse) .page-list__eyebrow { color: var(--so-color-accent); }
	.page-list__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.page-list__lead { margin: 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }
	@media (min-width: 768px) {
		.page-list__intro { grid-template-columns: repeat(12, minmax(0, 1fr)); }
		:where(.page-list__intro) > .page-list__intro-title { grid-column: span 7; }
		:where(.page-list__intro) > .page-list__lead { grid-column: span 5; }
		:where(.page-list__intro) > :only-child { grid-column: 1 / -1; }
	}
	.page-list__count { margin-inline-start: var(--so-space-xs); font-family: var(--so-font-figures, var(--so-font-body)); font-variant-numeric: tabular-nums; opacity: 0.72; }

	/* A card: its picture, its name and its words. The whole card answers to the title's link. */
	.page-list__cards { margin: 0; padding: 0; list-style: none; }
	.page-list__item { min-width: 0; }
	.page-list__card { position: relative; display: flex; flex-direction: column; gap: var(--so-space-md); height: 100%; min-width: 0; }
	.page-list__frame { margin: 0; overflow: hidden; border-radius: var(--so-radius-picture, 0); }
	:global(.page-list__image) { display: block; width: 100%; aspect-ratio: var(--pages-ratio); object-fit: cover; }
	.page-list__name { display: flex; flex-direction: column; gap: var(--so-space-2xs); min-width: 0; }
	.page-list__group { margin: 0; color: var(--so-color-muted); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); line-height: var(--so-text-eyebrow-line-height); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	:where(.page-list--tone-inverse) .page-list__group { color: color-mix(in srgb, currentColor 78%, transparent); }
	:global(.page-list__title) { --so-plain-link-line: none; transition: color 150ms cubic-bezier(0.2, 0, 0, 1); color: inherit; font-family: var(--so-text-h3-family); font-size: var(--so-text-h3-size); font-weight: var(--so-text-h3-weight); line-height: var(--so-text-h3-line-height); letter-spacing: var(--so-text-h3-tracking); text-wrap: balance; overflow-wrap: break-word; }
	@media (hover: hover) {
		:global(.page-list__title:where(a:hover)) { color: var(--so-link-hover, var(--so-surface-ink-hover, var(--so-color-brand-strong))); }
	}
	:where(.page-list--whole) :global(.page-list__title)::after { content: ''; position: absolute; z-index: 2; inset: 0; }
	.page-list__body { min-width: 0; }
	.page-list__text { margin: 0; max-width: 36em; text-wrap: pretty; }

	/* Columns: plain cards, the picture across the column or a rule where there is none. */
	:where(.page-list--layout-default, .page-list--layout-two-columns, .page-list--layout-four-columns, .page-list--layout-feature) .page-list__cards {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-2xl) var(--so-grid-gutter);
	}
	@media (min-width: 768px) {
		:where(.page-list--layout-default, .page-list--layout-two-columns, .page-list--layout-four-columns, .page-list--layout-feature) .page-list__cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
	}
	@media (min-width: 1024px) {
		:where(.page-list--layout-default, .page-list--layout-feature) .page-list__cards { grid-template-columns: repeat(3, minmax(0, 1fr)); }
		:where(.page-list--layout-four-columns) .page-list__cards { grid-template-columns: repeat(4, minmax(0, 1fr)); }
	}
	:where(.page-list--layout-default, .page-list--layout-two-columns, .page-list--layout-four-columns, .page-list--layout-feature) .page-list__card:where(.page-list__card--bare) { padding-block-start: var(--so-space-md); border-block-start: 2px solid currentColor; }

	:where(.page-list--layout-feature) .page-list__item:where(.page-list__item--first) { grid-column: 1 / -1; }
	:where(.page-list__item--first) .page-list__card { gap: 0; }
	:where(.page-list__item--first) .page-list__name, :where(.page-list__item--first) .page-list__body { padding-inline: var(--so-space-xl); background: var(--pages-column); }
	:where(.page-list__item--first) .page-list__name { padding-block-start: var(--so-space-xl); }
	:where(.page-list__item--first) .page-list__body { padding-block: var(--so-space-sm) var(--so-space-xl); }
	:where(.page-list__item--first .page-list__card:not(:has(.page-list__body))) > .page-list__name { padding-block-end: var(--so-space-xl); }
	:where(.page-list__item--first) :global(.page-list__title) { font-family: var(--so-text-h2-family); font-size: calc(var(--so-text-h2-size) * 0.86); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); }
	:where(.page-list__item--first) .page-list__text { font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); }
	:where(.page-list__item--first) .page-list__card:where(.page-list__card--bare) { padding-block-start: 0; border-block-start: 0; }
	@media (min-width: 768px) {
		:where(.page-list__item--first) .page-list__card:where(:not(.page-list__card--bare)) {
			display: grid;
			grid-template-columns: repeat(12, minmax(0, 1fr));
			grid-template-rows: 1fr auto 1fr;
		}
		:where(.page-list__item--first) .page-list__frame { grid-column: 1 / span 7; grid-row: 1 / -1; }
		:where(.page-list__item--first) :global(.page-list__image) { height: 100%; min-height: clamp(18rem, 30vw, 26rem); }
		:where(.page-list__item--first .page-list__card:not(.page-list__card--bare)) > .page-list__name { grid-column: 8 / -1; grid-row: 1 / span 2; justify-content: flex-end; padding-inline: var(--so-space-2xl); }
		:where(.page-list__item--first .page-list__card:not(.page-list__card--bare)) > .page-list__body { grid-column: 8 / -1; grid-row: 3; padding-inline: var(--so-space-2xl); }
	}

	/* Picture list: a small picture beside each page's words, a hairline between them. */
	:where(.page-list--layout-rows) .page-list__item { border-block-end: 1px solid var(--pages-rule); }
	:where(.page-list--layout-rows) .page-list__item:where(:first-child) { border-block-start: 1px solid var(--pages-rule); }
	:where(.page-list--layout-rows) .page-list__card {
		display: grid;
		grid-template-columns: clamp(5.5rem, 3rem + 10vw, 12rem) minmax(0, 1fr);
		grid-template-rows: auto 1fr;
		gap: var(--so-space-xs) var(--so-space-lg);
		padding-block: var(--so-space-lg);
	}
	:where(.page-list--layout-rows) .page-list__frame { grid-row: 1 / -1; align-self: start; }
	:where(.page-list--layout-rows) .page-list__card:where(.page-list__card--bare) { grid-template-columns: minmax(0, 1fr); }
	@media (min-width: 768px) {
		:where(.page-list--layout-rows) .page-list__card { grid-template-columns: clamp(5.5rem, 3rem + 10vw, 12rem) minmax(0, 5fr) minmax(0, 7fr); grid-template-rows: auto; column-gap: var(--so-space-xl); }
		:where(.page-list--layout-rows) .page-list__card:where(.page-list__card--bare) { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); }
		:where(.page-list--layout-rows) .page-list__frame { grid-row: auto; }
	}

	:where(.page-list--layout-directory) .page-list__card { display: grid; align-items: start; gap: var(--so-space-md) var(--so-space-xl); border-block-start: 1px solid var(--pages-rule); padding-block: var(--so-space-lg); }
	:where(.page-list--layout-directory) .page-list__frame { width: 7rem; aspect-ratio: 1; }
	@media (min-width: 768px) {
		:where(.page-list--layout-directory) .page-list__card { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); }
	}
</style>
