<script>
	/**
	 * Vantage's tiles: a featured item, two columns wide and two cards tall, then the other cards in reading order.
	 * The tiles are square-cornered and a gutter apart, every other one on a ground of mist and the rest on the page's
	 * ground inside a hairline. Pictures run to a tile's edges. The featured tile can be dark instead.
	 */
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = 'From one copy to a pallet',
		headingLevel = 'h2',
		lead = 'Five ways in, from a single hand-sewn book to a run of five hundred paperbacks.',
		featured = {
			title: 'The featured item',
			description: 'A few sentences about the item that leads the grid.',
			image: { assetId: null, alt: '' },
			linkLabel: '',
			link: { type: 'none', target: '' }
		},
		items,
		featuredTone = 'default',
		picturePosition = 'after',
		imageShape = 'wide',
		linkStyle = 'text',
		so_editing = false,
		variant_tone = 'default',
		variant_layout = 'default',
		so_text,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		class: className = ''
	} = $props();

	/** Each card's title sits one level below the section's heading (Heading 6 at most), so the outline skips none. */
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	const itemHeading = $derived(`h${Math.min(Number(/^h([1-6])$/.exec(headingLevel)?.[1] ?? 2) + 1, 6)}`);
	const pictures = $derived(picturePosition !== 'none');
	const hasAction = $derived(has(featured?.linkLabel) && (has(featured?.link) || so_editing));
	const hasWords = $derived(has(featured?.title) || has(featured?.description) || hasAction);
	const showFeature = $derived(hasWords || (pictures && (has(featured?.image) || so_editing)));

	// A clock range in the text ("16:30–17:30", in any digits, a word written onto it or not) reads from its start time
	// whichever way the page runs: in right-to-left prose the Unicode bidi rules would otherwise show its end time first.
	const CLOCK_RANGE = /(?<![\p{N}:])(\p{Nd}{1,2}:\p{Nd}{2}[ \t\u00a0\u202f]*[–—-][ \t\u00a0\u202f]*\p{Nd}{1,2}:\p{Nd}{2})(?![\p{N}:])/u;
</script>

{#snippet prose(copy)}{#if CLOCK_RANGE.test(copy)}{#each String(copy).split(CLOCK_RANGE) as part, i (i)}{#if i % 2}<bdo dir="ltr">{part}</bdo>{:else}{part}{/if}{/each}{:else}{copy}{/if}{/snippet}

<section
	hidden={!so_editing && !hasIntro && !showFeature && !has(items)}
	class={['bento', 'so-section', `bento--tone-${variant_tone}`, `bento--layout-${variant_layout}`, `bento--pictures-${picturePosition}`, `bento--shape-${imageShape}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['bento__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['bento__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="bento__eyebrow">{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['bento__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['bento__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if showFeature || has(items)}
			<ul class={['bento__grid', so_o?.grid]}>
				{#if showFeature}
					<li class={['bento__featured', featuredTone === 'brand' && (variant_tone === 'inverse' ? 'bento__featured--light so-surface' : 'bento__featured--tone-inverse'), so_o?.featured]}>
						{#if hasWords}
							<div class={['bento__body', so_o?.featuredBody]}>
								{#if has(featured?.title)}
									<svelte:element this={itemHeading} data-so-text={so_text?.('featured.title')} class={['bento__title', so_o?.featuredTitle]}>{featured.title}</svelte:element>
								{/if}
								{#if has(featured?.description)}
									<p data-so-text={so_text?.('featured.description')} class={['bento__text', so_o?.featuredText]}>{@render prose(featured.description)}</p>
								{/if}
								{#if hasAction}
									<SoLink data-so-text={so_text?.('featured.linkLabel')} link={featured.link} appearance={linkStyle} class={['bento__link', so_o?.featuredLink]}>{featured.linkLabel}</SoLink>
								{/if}
							</div>
						{/if}
						{#if pictures && (has(featured?.image) || so_editing)}
							<div class="bento__frame">
								<SoImage image={featured?.image} eager={so_eager} sizes="(min-width: 1280px) 800px, (min-width: 1024px) 66vw, 100vw" class={['bento__featured-image', so_o?.featuredImage]} />
							</div>
						{/if}
					</li>
				{/if}
				{#each items as item (item.id)}
					{#if so_editing || has(item.title) || has(item.description) || (pictures && has(item.image)) || (has(item.linkLabel) && has(item.link))}
						<li class={['bento__card', so_o?.card, so_oi?.[item.id]?.card]}>
							{#if has(item.title) || has(item.description) || (has(item.linkLabel) && (has(item.link) || so_editing))}
								<div class={['bento__body', so_o?.cardBody, so_oi?.[item.id]?.cardBody]}>
									{#if has(item.title)}
										<svelte:element this={itemHeading} data-so-text={so_text?.('items.title', item.id)} class={['bento__title', so_o?.cardTitle, so_oi?.[item.id]?.cardTitle]}>{item.title}</svelte:element>
									{/if}
									{#if has(item.description)}
										<p data-so-text={so_text?.('items.description', item.id)} class={['bento__text', so_o?.cardText, so_oi?.[item.id]?.cardText]}>{@render prose(item.description)}</p>
									{/if}
									{#if has(item.linkLabel) && (has(item.link) || so_editing)}
										<SoLink data-so-text={so_text?.('items.linkLabel', item.id)} link={item.link} appearance={linkStyle} class={['bento__link', so_o?.cardLink, so_oi?.[item.id]?.cardLink]}>{item.linkLabel}</SoLink>
									{/if}
								</div>
							{/if}
							{#if pictures && has(item.image)}
								<div class="bento__frame">
									<SoImage image={item.image} sizes="auto, (min-width: 1024px) 560px, (min-width: 768px) 50vw, 100vw" class={['bento__card-image', so_o?.cardImage, so_oi?.[item.id]?.cardImage]} />
								</div>
							{/if}
						</li>
					{/if}
				{/each}
			</ul>
		{/if}
	</div>
</section>

<style>
	/*
	 * Two kinds of tile, square-cornered and a gutter apart: one on a ground of mist (the featured tile and every other
	 * card) and one on the page's ground inside a hairline. On a mist section the two swap, so each still shows.
	 */
	.bento {
		--bento-ground: var(--so-color-background);
		--bento-fill: var(--so-color-surface-alt);
		--bento-rule: var(--so-color-border);
		align-content: center;
		background-color: var(--bento-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.bento:where(.bento--tone-muted) { --bento-ground: var(--so-color-surface-alt); --bento-fill: var(--so-color-background); }
	.bento:where(.bento--tone-inverse) {
		--bento-ground: var(--so-color-inverse);
		--bento-fill: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		--bento-rule: color-mix(in srgb, var(--so-color-on-inverse) 20%, transparent);
		color: var(--so-color-on-inverse);
	}
	.bento__inner {
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The opening. */
	.bento__intro { display: flex; flex-direction: column; gap: var(--so-space-md); margin-block-end: var(--so-space-2xl); }
	.bento__eyebrow { margin: 0; color: var(--so-surface-ink, var(--so-color-brand)); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); line-height: var(--so-text-eyebrow-line-height); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	:where(.bento--tone-inverse) .bento__eyebrow { color: var(--so-color-accent); }
	.bento__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.bento__lead { margin: 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }

	/* The grid: one column on a phone, two on a tablet, three from a laptop up. */
	.bento__grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		grid-auto-flow: row dense;
		gap: var(--so-grid-gutter);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	@media (min-width: 768px) {
		.bento__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
	}
	@media (min-width: 1024px) {
		.bento__grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
		:where(.bento--layout-paired) .bento__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
	}

	/* A tile: its words padded, its picture out to its edges. */
	.bento__featured, .bento__card { display: flex; flex-direction: column; min-width: 0; overflow: hidden; }
	.bento__card { box-shadow: inset 0 0 0 1px var(--bento-rule); }
	.bento__featured, .bento__card:where(:nth-child(odd)) { background: var(--bento-fill); box-shadow: none; }
	.bento__featured:where(:only-child) { grid-column: 1 / -1; }
	/* The dark featured tile; on a dark section it turns light instead. The base stylesheet colours their links. */
	.bento__featured:where(.bento__featured--tone-inverse) { background: var(--so-color-inverse); color: var(--so-color-on-inverse); }
	.bento__featured:where(.bento__featured--light) { background: var(--so-color-background); color: var(--so-color-text); }
	.bento__body { display: flex; flex-direction: column; align-items: flex-start; gap: var(--so-space-sm); padding: var(--so-space-xl); }
	.bento__title { margin: 0; font-family: var(--so-text-h3-family); font-size: var(--so-text-h3-size); font-weight: var(--so-text-h3-weight); line-height: var(--so-text-h3-line-height); letter-spacing: var(--so-text-h3-tracking); text-wrap: balance; }
	:where(.bento__featured) .bento__title { max-width: 16em; font-family: var(--so-text-h2-family); font-size: calc(var(--so-text-h2-size) * 0.8); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); }
	.bento__text { margin: 0; max-width: 36em; text-wrap: pretty; }
	:global(.bento__link) { margin-block-start: var(--so-space-xs); }
	.bento__frame { min-height: 0; overflow: hidden; }
	:where(.bento--pictures-before) .bento__frame { order: -1; }
	:where(.bento--pictures-after) .bento__frame { margin-block-start: auto; }
	:global(.bento__card-image), :global(.bento__featured-image) { display: block; width: 100%; height: 100%; object-fit: cover; border-radius: var(--so-radius-picture, 0); }
	:global(.bento__card-image) { aspect-ratio: 16 / 9; }
	:where(.bento--shape-landscape) :global(.bento__card-image) { aspect-ratio: 4 / 3; }
	:where(.bento--shape-square) :global(.bento__card-image) { aspect-ratio: 1; }
	:where(.bento--shape-portrait) :global(.bento__card-image) { aspect-ratio: 4 / 5; }
	:global(.bento__featured-image) { aspect-ratio: 4 / 3; }

	/* Featured first, or at the end: two columns wide and two cards tall, its picture filling what its words leave. */
	@media (min-width: 768px) {
		:where(.bento--layout-default, .bento--layout-featured-end, .bento--layout-banner) .bento__featured { grid-column: 1 / -1; }
	}
	@media (min-width: 1024px) {
		:where(.bento--layout-default) .bento__featured { grid-column: 1 / span 2; grid-row: span 2; }
		:where(.bento--layout-featured-end) .bento__featured { grid-column: 2 / span 2; grid-row: span 2; }
		:where(.bento--layout-default, .bento--layout-featured-end) :where(.bento__featured) > .bento__frame { flex: 1 1 auto; }
		:where(.bento--layout-default, .bento--layout-featured-end) :global(.bento__featured-image) { aspect-ratio: auto; min-height: 16rem; }
	}

	/* Featured band above: across the grid, its words beside its picture. */
	@media (min-width: 768px) {
		:where(.bento--layout-banner) .bento__featured { flex-direction: row; align-items: stretch; }
		:where(.bento--layout-banner) :where(.bento__featured) > .bento__body { flex: 5 1 0; justify-content: center; padding-block: var(--so-space-2xl); }
		:where(.bento--layout-banner) :where(.bento__featured) > .bento__frame { flex: 7 1 0; margin: 0; }
		:where(.bento--layout-banner) :global(.bento__featured-image) { aspect-ratio: auto; min-height: 20rem; }
	}
</style>
