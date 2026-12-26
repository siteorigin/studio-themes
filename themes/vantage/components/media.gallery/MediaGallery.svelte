<script>
	/**
	 * Vantage's gallery: the work seen whole, square-cornered pictures on the page's ground with a caption in small print
	 * under each. A set of two, three or four sets the first picture large at the start and the others stacked beside
	 * it (the split is the grid's Featured width); one picture runs the width of the content; five or more fall into an
	 * even grid of three columns, two on a tablet and one on a phone. Empty frames show mist, so the grid keeps its shape
	 * while pictures are chosen.
	 *
	 * What a click on a picture does is the runtime Action's: open it full size in the page's image viewer (one viewer
	 * for the whole gallery, stepping from picture to picture, which loads the full-size file only then, so the list
	 * shows a smaller copy), follow its link, or nothing. With the Settle in entrance each picture is marked for the
	 * site's entrances, the ones that come into view together one after another.
	 */
	import { has, thumbnail } from '../runtime/util.js';
	import SoAction from '../runtime/Action.svelte';
	import SoImage from '../runtime/Image.svelte';

	let {
		eyebrow = '',
		heading = '',
		headingLevel = 'h2',
		lead = '',
		images = [],
		imageEntrance = 'none',
		variant_tone = 'default',
		so_text,
		so_oi,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const uid = $props.id();
	const settle = $derived(imageEntrance === 'settle');
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
	const count = $derived(images?.length ?? 0);
	/** How the grid is set: one picture alone, a set led by a large first picture, or an even grid. */
	const arrangement = $derived(count === 1 ? 'single' : count >= 2 && count <= 4 ? 'set' : 'even');
	/** How wide each picture is shown, for the browser to pick its file by. */
	const sizesFor = (i) =>
		arrangement === 'single' ? 'auto, (min-width: 1280px) 1200px, 100vw'
		: arrangement === 'set' ? (i === 0 ? 'auto, (min-width: 768px) 60vw, 100vw' : 'auto, (min-width: 768px) 40vw, 100vw')
		: 'auto, (min-width: 1024px) 33vw, (min-width: 480px) 50vw, 100vw';
</script>

<section
	class={['gallery', 'so-section', `gallery--tone-${variant_tone}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['gallery__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['gallery__intro', so_o?.intro]}>
				{#if has(eyebrow) || has(heading)}
					<div class="gallery__intro-title">
						{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="gallery__eyebrow">{eyebrow}</p>{/if}
						{#if has(heading)}
							<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['gallery__heading', so_o?.heading]}>{heading}</svelte:element>
						{/if}
					</div>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['gallery__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if has(images)}
			<ul class={['gallery__grid', `gallery__grid--${arrangement}`, `gallery__grid--count-${Math.min(count, 5)}`, so_o?.grid]}>
				{#each images as item, i (item.id)}
					<li class="gallery__item">
						<SoAction mode={item.action} link={item.link} image={item.image} group={[uid, 'photos']}>
							<figure class={['gallery__figure', so_o?.item, so_oi?.[item.id]?.item]}>
								<div class={['gallery__frame', so_o?.frame]}>
									<SoImage
										image={item.action === 'image' ? thumbnail(item.image) : item.image}
										sizes={sizesFor(i)}
										class={['gallery__image', so_o?.image, so_oi?.[item.id]?.image]}
										data-appear={settle ? 'settle' : undefined}
										data-appear-stagger={settle ? `${uid} ${item.id}` : undefined}
									/>
								</div>
								{#if has(item.caption)}<figcaption data-so-text={so_text?.('images.caption', item.id)} class={['gallery__caption', so_o?.caption]}>{item.caption}</figcaption>{/if}
							</figure>
						</SoAction>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</section>

<style>
	/* Each tone paints its ground; an empty frame is a step away from it. */
	.gallery {
		--gallery-ground: var(--so-color-background);
		--gallery-empty: var(--so-color-surface-alt);
		background-color: var(--gallery-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.gallery:where(.gallery--tone-muted) { --gallery-ground: var(--so-color-surface-alt); --gallery-empty: var(--so-color-background); }
	.gallery:where(.gallery--tone-inverse) {
		--gallery-ground: var(--so-color-inverse);
		--gallery-empty: color-mix(in srgb, var(--so-color-on-inverse) 10%, var(--so-color-inverse));
		color: var(--so-color-on-inverse);
	}
	.gallery__inner {
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The opening: the heading at the start, a sentence beside it at the end of the row. */
	.gallery__intro { display: grid; gap: var(--so-space-md) var(--so-grid-gutter); align-items: end; margin-block-end: var(--so-space-2xl); }
	.gallery__eyebrow { margin: 0 0 var(--so-space-xs); color: var(--so-color-brand); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	:where(.gallery--tone-inverse) .gallery__eyebrow { color: var(--so-color-accent); }
	.gallery__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.gallery__lead { margin: 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }
	@media (min-width: 768px) {
		.gallery__intro { grid-template-columns: repeat(12, minmax(0, 1fr)); }
		:where(.gallery__intro) > .gallery__intro-title { grid-column: span 7; }
		:where(.gallery__intro) > .gallery__lead { grid-column: span 5; }
		:where(.gallery__intro) > :only-child { grid-column: 1 / -1; }
	}

	/* The grid: one column on a phone, two on a tablet, three from a laptop. */
	.gallery__grid {
		--gallery-split: 7;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-xl) var(--so-grid-gutter);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	@media (min-width: 480px) {
		.gallery__grid:where(.gallery__grid--even) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
	}
	@media (min-width: 1024px) {
		.gallery__grid:where(.gallery__grid--even) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
	}
	.gallery__item { display: flex; flex-direction: column; min-width: 0; }
	/* The Action's link around a picture carries the figure's height down to the frame. */
	:where(.gallery__item) > :global(.so-action) { display: flex; flex: 1 0 auto; flex-direction: column; }
	.gallery__figure { display: flex; flex: 1 0 auto; flex-direction: column; gap: var(--so-space-xs); margin: 0; }
	.gallery__frame {
		flex: none;
		aspect-ratio: 4 / 3;
		overflow: hidden;
		border-radius: var(--so-radius-picture, 0);
		background: var(--gallery-empty);
	}
	:where(.gallery__grid--single) .gallery__frame { aspect-ratio: 16 / 9; }
	/* In a set the pictures beside each other end level: a frame takes the height its neighbour sets. */
	:where(.gallery__grid--set) .gallery__frame { flex: 1 0 auto; }
	:global(.gallery__image) { display: block; width: 100%; height: 100%; object-fit: cover; border-radius: var(--so-radius-picture, 0); }
	.gallery__caption {
		max-width: 40em;
		color: var(--so-color-muted);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		text-wrap: pretty;
	}
	:where(.gallery--tone-inverse) .gallery__caption { color: color-mix(in srgb, currentColor 78%, transparent); }

	/* A set of two to four: the first picture large at the start, the others stacked beside it, its height theirs. */
	@media (min-width: 768px) {
		.gallery__grid:where(.gallery__grid--set) { grid-template-columns: repeat(12, minmax(0, 1fr)); }
		:where(.gallery__grid--set) > .gallery__item { grid-column: span calc(12 - var(--gallery-split)); }
		:where(.gallery__grid--set) > .gallery__item:where(:first-child) { grid-column: span var(--gallery-split); }
		:where(.gallery__grid--count-3) > .gallery__item:where(:first-child) { grid-row: span 2; }
		:where(.gallery__grid--count-4) > .gallery__item:where(:first-child) { grid-row: span 3; }
		:where(.gallery__grid--count-3, .gallery__grid--count-4) > :where(.gallery__item:first-child) .gallery__frame { aspect-ratio: auto; min-height: 16rem; }
		:where(.gallery__grid--count-4) > :where(.gallery__item:not(:first-child)) .gallery__frame { aspect-ratio: 16 / 9; }
	}
</style>
