<script>
	import { has, isDate } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = '',
		headingLevel = 'h2',
		lead = '',
		collection = '',
		category = '',
		tag = '',
		entry = '',
		imageShape = 'auto',
		framed = true,
		showExcerpt = true,
		showDate = true,
		showAuthor = true,
		showCategories = true,
		showReadMore = false,
		readMoreLabel = 'Read more',
		showEmpty = false,
		emptyMessage = 'There are no posts here yet.',
		items = [],
		variant_tone = 'default',
		variant_layout = 'image-left',
		so_text,
		so_editing = false,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	const entries = $derived((items ?? []).filter((item) => has(item?.pageLink) && has(item.title)));
	const empty = $derived(!entries.length && showEmpty);
	const shown = $derived(so_editing || entries.length || (empty && (hasIntro || has(emptyMessage))));
	const itemHeading = $derived(has(heading) ? `h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}` : headingLevel);
	const pictured = (item) => variant_layout !== 'text' && has(item.image);
	const sizes = $derived(variant_layout === 'standard' ? '(min-width: 1280px) 1200px, 100vw' : '(min-width: 768px) 50vw, 100vw');
</script>

{#if shown}
	<section
		class={['featured-post', 'so-section', `featured-post--tone-${variant_tone}`, `featured-post--layout-${variant_layout}`, `featured-post--shape-${imageShape.replace('/', '-')}`, framed ? 'featured-post--framed' : 'featured-post--plain', so_o?.root, className]}
		id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
	>
		<div class={['featured-post__inner', so_o?.container]}>
			{#if hasIntro}
				<div class={['featured-post__intro', so_o?.intro]}>
					{#if has(eyebrow) || has(heading)}
						<div class="featured-post__intro-title">
							{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="featured-post__eyebrow">{eyebrow}</p>{/if}
							{#if has(heading)}
								<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['featured-post__heading', so_o?.heading]}>{heading}</svelte:element>
							{/if}
						</div>
					{/if}
					{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['featured-post__lead', so_o?.lead]}>{lead}</p>{/if}
				</div>
			{/if}
			{#each entries as item (item.id)}
				{@const picture = pictured(item)}
				<article class={['featured-post__card', picture && 'featured-post__card--pictured', so_o?.card]}>
					{#if picture}<SoImage image={item.image} {sizes} class={['featured-post__image', so_o?.cardImage]} />{/if}
					<div class={['featured-post__body', so_o?.cardBody]}>
						{#if showCategories && has(item.category)}<p class={['featured-post__category', so_o?.cardCategory]}>{item.category}</p>{/if}
						<svelte:element class="featured-post__title-heading" this={itemHeading}>
							<SoLink link={item.pageLink} appearance="plain" class={['featured-post__title', so_o?.cardTitle]}>{item.title}</SoLink>
						</svelte:element>
						{#if (showDate && has(item.dateLabel)) || (showAuthor && has(item.byline))}
							<p class={['featured-post__meta', so_o?.cardMeta]}>
								{#if showDate && has(item.dateLabel)}
									<span class={['featured-post__when']}>
										{#if isDate(item.date)}<time datetime={item.date}>{item.dateLabel}</time>{:else}<span>{item.dateLabel}</span>{/if}
									</span>
								{/if}
								{#if showAuthor && has(item.byline)}<span>{item.byline}</span>{/if}
							</p>
						{/if}
						{#if showExcerpt && has(item.excerpt)}<p class={['featured-post__text', so_o?.cardText]}>{item.excerpt}</p>{/if}
						{#if showReadMore && has(readMoreLabel)}
							<span aria-hidden="true" class={['featured-post__more', so_o?.cardReadMore]}>{readMoreLabel}</span>
						{/if}
					</div>
				</article>
			{/each}
			{#if empty && has(emptyMessage)}
				<p data-so-text={so_text?.('emptyMessage')} class={['featured-post__notice', so_o?.notice]}>{emptyMessage}</p>
			{/if}
		</div>
	</section>
{/if}

<style>
	/* Each tone paints its ground; the panel is mist on white, white on mist and a lighter charcoal on charcoal. */
	.featured-post {
		--featured-ground: var(--so-color-background);
		--featured-panel: var(--so-color-surface-alt);
		--featured-ratio: auto;
		background-color: var(--featured-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.featured-post:where(.featured-post--tone-muted) { --featured-ground: var(--so-color-surface-alt); --featured-panel: var(--so-color-background); }
	.featured-post:where(.featured-post--tone-inverse) {
		--featured-ground: var(--so-color-inverse);
		--featured-panel: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		color: var(--so-color-on-inverse);
	}
	.featured-post:where(.featured-post--shape-16-9) { --featured-ratio: 16 / 9; }
	.featured-post:where(.featured-post--shape-3-2) { --featured-ratio: 3 / 2; }
	.featured-post:where(.featured-post--shape-4-3) { --featured-ratio: 4 / 3; }
	.featured-post:where(.featured-post--shape-1-1) { --featured-ratio: 1; }
	.featured-post:where(.featured-post--shape-3-4) { --featured-ratio: 3 / 4; }
	.featured-post__inner {
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The opening: the heading at the start, a sentence beside it at the end of the row. */
	.featured-post__intro { display: grid; gap: var(--so-space-md) var(--so-grid-gutter); align-items: end; margin-block-end: var(--so-space-2xl); }
	.featured-post__eyebrow { margin: 0 0 var(--so-space-xs); color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	:where(.featured-post--tone-inverse) .featured-post__eyebrow { color: var(--so-color-accent); }
	.featured-post__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.featured-post__lead { margin: 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }
	@media (min-width: 768px) {
		.featured-post__intro { grid-template-columns: repeat(12, minmax(0, 1fr)); }
		:where(.featured-post__intro) > .featured-post__intro-title { grid-column: span 7; }
		:where(.featured-post__intro) > .featured-post__lead { grid-column: span 5; }
		:where(.featured-post__intro) > :only-child { grid-column: 1 / -1; }
	}

	/* The card: the picture and the words meeting edge to edge. */
	.featured-post__card { --featured-split: 6; position: relative; display: flex; flex-direction: column; }
	:global(.featured-post__image) { display: block; width: 100%; aspect-ratio: var(--featured-ratio); object-fit: cover; border-radius: var(--so-radius-picture, 0); }
	.featured-post__body {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		justify-content: center;
		gap: var(--so-space-sm);
		min-width: 0;
		padding-block: var(--so-space-xl);
	}
	:where(.featured-post--framed) .featured-post__body { padding-inline: var(--so-space-xl); background: var(--featured-panel); }
	/* On the page's own ground, with no panel, the words start under a rule where the picture leaves off. */
	:where(.featured-post--plain .featured-post__card:not(.featured-post__card--pictured)) > .featured-post__body { border-block-start: 2px solid currentColor; padding-block-start: var(--so-space-lg); }

	/* The words. */
	.featured-post__category { margin: 0; color: var(--so-color-muted); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); line-height: var(--so-text-eyebrow-line-height); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	:where(.featured-post--tone-inverse) .featured-post__category { color: color-mix(in srgb, currentColor 78%, transparent); }
	.featured-post__title-heading { margin: 0; max-width: 20em; font-family: var(--so-text-h2-family); font-size: calc(var(--so-text-h2-size) * 0.86); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; overflow-wrap: break-word; }
	/* The whole card answers to the title's link, so a visitor need not aim at the words. */
	:global(.featured-post__title) { --so-plain-link-line: none; transition: color 150ms cubic-bezier(0.2, 0, 0, 1); color: inherit; }
	@media (hover: hover) {
		:global(.featured-post__title:where(a:hover)) { color: var(--so-link-hover, var(--so-surface-ink-hover, var(--so-color-brand-strong))); }
	}
	:global(.featured-post__title)::after { content: ''; position: absolute; z-index: 2; inset: 0; }
	.featured-post__meta { display: flex; flex-wrap: wrap; gap: 0 var(--so-space-md); margin: 0; color: var(--so-color-muted); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); }
	:where(.featured-post--tone-inverse) .featured-post__meta { color: color-mix(in srgb, currentColor 78%, transparent); }
	.featured-post__when { font-family: var(--so-font-figures, var(--so-font-body)); font-variant-numeric: tabular-nums; }
	.featured-post__text { margin: 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }
	.featured-post__more { margin-block-start: var(--so-space-xs); color: var(--so-surface-ink, var(--so-color-brand)); font-family: var(--so-text-button-family); font-size: var(--so-text-button-size); font-weight: var(--so-text-button-weight); line-height: var(--so-text-button-line-height); }
	.featured-post__more::after { content: ' \2192'; }
	:where(.featured-post--tone-inverse) .featured-post__more { color: var(--so-color-accent); }

	:where(.featured-post--layout-standard.featured-post--shape-auto) :global(.featured-post__image) { aspect-ratio: 16 / 9; }
	@media (min-width: 768px) {
		:where(.featured-post--layout-standard.featured-post--shape-auto) :global(.featured-post__image) { aspect-ratio: 21 / 9; }
	}

	:where(:is(.featured-post--layout-image-left, .featured-post--layout-image-right).featured-post--shape-auto) :global(.featured-post__image) { aspect-ratio: 4 / 3; }
	@media (min-width: 768px) {
		:where(.featured-post--layout-image-left, .featured-post--layout-image-right) .featured-post__card { flex-direction: row; align-items: stretch; }
		:where(.featured-post--layout-image-right) .featured-post__card { flex-direction: row-reverse; }
		:where(.featured-post--layout-image-left, .featured-post--layout-image-right) :global(.featured-post__image) { flex: 0 0 calc(100% * var(--featured-split) / 12); min-width: 0; }
		:where(:is(.featured-post--layout-image-left, .featured-post--layout-image-right).featured-post--shape-auto) :global(.featured-post__image) { aspect-ratio: auto; min-height: clamp(20rem, 32vw, 28rem); }
		:where(.featured-post--layout-image-left, .featured-post--layout-image-right) .featured-post__body { flex: 1 1 0; padding-block: var(--so-space-2xl); padding-inline: var(--so-space-2xl); }
		:where(.featured-post--plain.featured-post--layout-image-left) .featured-post__body { padding-inline-end: 0; }
		:where(.featured-post--plain.featured-post--layout-image-right) .featured-post__body { padding-inline-start: 0; }
		:where(.featured-post--layout-standard, .featured-post--layout-text) .featured-post__body { padding-inline: var(--so-space-2xl); }
		:where(.featured-post--plain:is(.featured-post--layout-standard, .featured-post--layout-text)) .featured-post__body { padding-inline: 0; }
	}

	.featured-post__notice { margin: 0; max-width: 36em; color: var(--so-color-muted); }
	:where(.featured-post--tone-inverse) .featured-post__notice { color: color-mix(in srgb, currentColor 78%, transparent); }
</style>
