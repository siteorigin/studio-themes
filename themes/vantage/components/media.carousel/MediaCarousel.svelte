<script>
	/**
	 * A caption stays with its picture. The controls sit beside the heading when there is room,
	 * or below the pictures in a narrow column or without a heading. The runtime handles touch,
	 * keyboard navigation and announcements of which pictures are in view.
	 */
	import { has } from '../runtime/util.js';
	import SoCarousel from '../runtime/Carousel.svelte';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = '',
		heading = '',
		headingLevel = 'h2',
		lead = '',
		slides = [],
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
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	/** How wide each picture is shown, for the browser to pick its file by. */
	const sizes = $derived(
		variant_layout === 'one-column' ? 'auto, (min-width: 1280px) 1200px, 92vw'
		: variant_layout === 'two-columns' ? 'auto, (min-width: 1280px) 590px, (min-width: 768px) 46vw, 84vw'
		: 'auto, (min-width: 1280px) 384px, (min-width: 1024px) 31vw, (min-width: 768px) 46vw, 84vw'
	);
</script>

<section
	class={['carousel', 'so-section', `carousel--tone-${variant_tone}`, `carousel--layout-${variant_layout}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['carousel__inner', has(heading) && 'carousel__inner--headed', so_o?.container]}>
		{#if hasIntro}
			<div class={['carousel__intro', so_o?.intro]}>
				{#if has(eyebrow) || has(heading)}
					<div class="carousel__intro-title">
						{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="carousel__eyebrow">{eyebrow}</p>{/if}
						{#if has(heading)}
							<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['carousel__heading', so_o?.heading]}>{heading}</svelte:element>
						{/if}
					</div>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['carousel__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if has(slides)}
			<SoCarousel class="carousel__track" aria-label={has(heading) ? heading : undefined}>
				{#each slides as item (item.id)}
					<li class="carousel__slide">
						<SoLink link={item.link} card="div" class={['carousel__card', so_o?.slide]}>
							<figure class={['carousel__figure', so_o?.figure]}>
								<div class="carousel__frame">
									<SoImage image={item.image} fallbackAlt="Slide" {sizes} class={['carousel__image', so_o?.image, so_oi?.[item.id]?.image]} />
								</div>
								{#if has(item.caption)}<figcaption data-so-text={so_text?.('slides.caption', item.id)} class={['carousel__caption', so_o?.caption]}>{item.caption}</figcaption>{/if}
							</figure>
						</SoLink>
					</li>
				{/each}
			</SoCarousel>
		{/if}
	</div>
</section>

<style>
	/* Each tone paints its ground; an empty frame is a step away from it. */
	.carousel {
		container: carousel / inline-size;
		--carousel-empty: var(--so-color-surface-alt);
		--carousel-gap: var(--so-grid-gutter);
		background-color: var(--so-color-background);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.carousel:where(.carousel--tone-muted) { --carousel-empty: var(--so-color-background); background-color: var(--so-color-surface-alt); }
	.carousel:where(.carousel--tone-inverse) {
		--carousel-empty: color-mix(in srgb, var(--so-color-on-inverse) 10%, var(--so-color-inverse));
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}
	.carousel__inner {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		row-gap: var(--so-space-xl);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The opening: the heading at the start, a sentence beside it at the end of the row. */
	.carousel__intro { display: grid; gap: var(--so-space-md) var(--so-grid-gutter); align-items: end; }
	.carousel__eyebrow { margin: 0 0 var(--so-space-xs); color: var(--so-color-brand); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	:where(.carousel--tone-inverse) .carousel__eyebrow { color: var(--so-color-accent); }
	.carousel__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.carousel__lead { margin: 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }
	@container carousel (min-width: 768px) {
		.carousel__inner { row-gap: var(--so-space-2xl); }
		.carousel__intro { grid-template-columns: repeat(12, minmax(0, 1fr)); }
		:where(.carousel__intro) > .carousel__intro-title { grid-column: span 7; }
		:where(.carousel__intro) > .carousel__lead { grid-column: span 5; }
		:where(.carousel__intro) > :only-child { grid-column: 1 / -1; }
	}

	/* Keep the runtime's live count for screen readers. Only the captions sit under individual photos. */
	:where(.carousel__inner) :global(.so-carousel__status) {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.carousel__inner > :global(div:where(.so-carousel)) { gap: var(--so-space-lg); }
	:where(.carousel__inner) :global(.so-carousel__controls) { justify-content: center; }
	@container carousel (min-width: 30rem) {
		.carousel__inner--headed:where(:has(:global(.so-carousel__controls))) { grid-template-columns: minmax(0, 1fr) auto; column-gap: var(--so-space-md); align-items: center; }
		.carousel__inner--headed > :global(div:where(.so-carousel)) { display: contents; }
		:where(.carousel__inner--headed) :global(.so-carousel__controls) { grid-area: 1 / 2; }
		:where(.carousel__inner--headed) :global(.carousel__track) { grid-column: 1 / -1; min-width: 0; }
	}

	/* The row: most of a slide on a phone with the next peeking in, two on a tablet, the layout's three, two or one
	   from a laptop. */
	:where(.carousel__inner) :global(.carousel__track) { gap: var(--carousel-gap); scrollbar-width: none; margin: 0; padding: 0; list-style: none; }
	.carousel__slide { position: relative; width: 84%; }
	:where(.carousel__slide) :global(.carousel__card) { display: flex; flex-direction: column; height: 100%; }
	.carousel__figure { display: flex; flex-direction: column; gap: var(--so-space-xs); margin: 0; }
	.carousel__frame { aspect-ratio: 4 / 3; overflow: hidden; border-radius: var(--so-radius-picture, 0); background: var(--carousel-empty); }
	:where(.carousel--layout-one-column) .carousel__frame { aspect-ratio: 16 / 9; }
	:global(.carousel__image) { display: block; width: 100%; height: 100%; object-fit: cover; border-radius: var(--so-radius-picture, 0); }
	.carousel__caption {
		max-width: 40em;
		color: var(--so-color-muted);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		text-wrap: pretty;
	}
	:where(.carousel--tone-inverse) .carousel__caption { color: color-mix(in srgb, currentColor 78%, transparent); }
	/* One at a time, the caption is read with its picture, at the size of the page's text. */
	:where(.carousel--layout-one-column) .carousel__caption { font-size: var(--so-text-body-size); line-height: var(--so-text-body-line-height); }
	@media (min-width: 768px) {
		.carousel__slide { width: calc((100% - var(--carousel-gap)) / 2); }
	}
	@media (min-width: 1024px) {
		.carousel__slide { width: calc((100% - 2 * var(--carousel-gap)) / 3); }
		:where(.carousel--layout-two-columns) .carousel__slide { width: calc((100% - var(--carousel-gap)) / 2); }
	}
	/* One at a time: each picture has the content's whole width at every size. */
	:where(.carousel--layout-one-column) .carousel__slide { width: 100%; }
</style>
