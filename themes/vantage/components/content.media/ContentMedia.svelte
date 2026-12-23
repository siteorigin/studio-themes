<script>
	import { has } from '../runtime/util.js';
	import SoIcon from '../runtime/Icon.svelte';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';
	import SoRichText from '../runtime/RichText.svelte';

	let {
		eyebrow = '',
		heading = 'Sewn by hand, where it matters',
		headingLevel = 'h2',
		body = [],
		points,
		image = { src: null, alt: '' },
		actionLabel = '',
		actionLink = null,
		linkLabel = '',
		link = null,
		caption = '',
		pictureFormat = 'default',
		pictureFrame = 'default',
		mobileOrder = 'default',
		marker = 'check',
		actionStyle = 'primary',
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

	const pictured = $derived(has(image) || so_editing);
	const button = $derived(has(actionLabel) && (has(actionLink) || so_editing));
	const more = $derived(has(linkLabel) && (has(link) || so_editing));
	const worded = $derived(has(heading) && (has(body) || has(points) || button || more));
	const stacked = $derived(variant_layout === 'stack' || variant_layout === 'stack-end');
	const first = $derived(stacked ? variant_layout === 'stack' : mobileOrder === 'first' || (mobileOrder === 'default' && variant_layout === 'default'));
</script>

<section
	class={[
		'media', 'so-section', `media--tone-${variant_tone}`, `media--layout-${variant_layout}`,
		`media--shape-${pictureFormat}`, `media--frame-${pictureFrame}`, `media--mark-${marker}`,
		first && 'media--first', stacked && 'media--stacked', !pictured && 'media--words',
		!pictured && worded && 'media--split', !so_editing && 'media--site', so_o?.root, className
	]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['media__inner', so_o?.container]}>
		{#if so_editing || has(eyebrow) || has(heading) || has(body) || has(points) || button || more}
			<div class={['media__content', so_o?.content]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class="media__eyebrow">{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element data-so-text={so_text?.('heading')} this={headingLevel} class={['media__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(body)}<SoRichText data-so-text={so_text?.('body')} value={body} class={['media__body', so_o?.body]} />{/if}
				{#if has(points)}
					<ul class={['media__points', so_o?.points]}>
						{#each points as item (item.id)}
							{#if has(item.text)}
								<li class="media__point">
									{#if marker !== 'none'}
										<span aria-hidden="true" class={['media__mark', so_o?.mark, so_oi?.[item.id]?.mark]}>
											{#if marker === 'check'}<SoIcon name="check" />{/if}
										</span>
									{/if}
									<span class={['media__point-text', so_o?.pointText, so_oi?.[item.id]?.pointText]} data-so-text={so_text?.('points.text', item.id)}>{item.text}</span>
								</li>
							{/if}
						{/each}
					</ul>
				{/if}
				{#if button || more}
					<div class={['media__actions', so_o?.actions]}>
						{#if button}
							<SoLink data-so-text={so_text?.('actionLabel')} link={actionLink} appearance={actionStyle} class={['media__action', so_o?.action]}>{actionLabel}</SoLink>
						{/if}
						{#if more}
							<SoLink data-so-text={so_text?.('linkLabel')} {link} appearance="text" class={['media__link', so_o?.link]}>{linkLabel}</SoLink>
						{/if}
					</div>
				{/if}
			</div>
		{/if}
		{#if pictured}
			<figure class={['media__frame', so_o?.frame]}>
				<div class="media__crop">
					<SoImage {image} eager={so_eager} sizes={stacked ? '100vw' : '(min-width: 1280px) 760px, (min-width: 768px) 62vw, 100vw'} class={['media__image', so_o?.media]} />
				</div>
				{#if has(caption)}
					<figcaption data-so-text={so_text?.('caption')} class={['media__caption', so_o?.caption]}>{caption}</figcaption>
				{/if}
			</figure>
		{/if}
	</div>
</section>

<style>

	.media {
		--media-ground: var(--so-color-background);
		--media-mount: var(--so-color-surface-alt);
		--media-edge: max(var(--so-container-gutter), calc((100cqi - var(--so-container-content)) / 2));
		container: media / inline-size;
		/* A minimum height taller than the content centres it in the band; with none set, this does nothing. */
		align-content: center;
		padding-block: var(--so-space-section);
		background-color: var(--media-ground);
		color: var(--so-color-text);
	}
	.media:where(.media--tone-muted) { --media-ground: var(--so-color-surface-alt); --media-mount: var(--so-color-background); }
	.media:where(.media--tone-inverse) {
		--media-ground: var(--so-color-inverse);
		--media-mount: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		color: var(--so-color-on-inverse);
	}

	/* The Container: its row gap spaces the words and the picture stacked; side by side, the picture takes its share of
	   twelve of the site's columns (seven by default) and the words the rest. */
	.media__inner {
		--media-split: 7;
		--media-columns: max(2, var(--so-grid-columns));
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-items: center;
		row-gap: var(--so-space-xl);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}

	/* The words. */
	.media__content { display: flex; flex-direction: column; align-items: start; min-width: 0; }
	.media__eyebrow {
		margin: 0 0 var(--so-space-xs);
		color: var(--so-surface-ink, var(--so-color-brand));
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-eyebrow-line-height);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
	}
	:where(.media--tone-inverse) .media__eyebrow { color: var(--so-color-accent); }
	.media__heading {
		margin: 0;
		max-width: 16em;
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		font-weight: var(--so-text-h2-weight);
		line-height: var(--so-text-h2-line-height);
		letter-spacing: var(--so-text-h2-tracking);
		text-wrap: balance;
	}
	:where(.media__content) :global(.media__body) { max-width: 34em; margin-block-start: var(--so-space-lg); text-wrap: pretty; }

	.media__points {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-sm);
		max-width: 34em;
		margin: var(--so-space-xl) 0 0;
		padding: 0;
		list-style: none;
		counter-reset: point;
	}
	.media__points:where(:empty),
	.media__content:where(:not(:has(> :not(.media__points), .media__point))),
	.media:where(.media--site:not(:has(.media__frame, .media__content > :not(.media__points), .media__point))) {
		display: none;
	}
	.media__point { display: flex; align-items: start; gap: var(--so-space-sm); counter-increment: point; }
	/* One line of the point tall, so the mark sits level with its first line however the point wraps. */
	.media__mark { display: flex; flex-shrink: 0; align-items: center; height: 1lh; color: var(--so-surface-ink, var(--so-color-brand)); }
	:where(.media--tone-inverse) .media__mark { color: var(--so-color-accent); }
	:where(.media--mark-number) .media__mark::before {
		content: counter(point, decimal-leading-zero);
		min-width: 1.6em;
		font-family: var(--so-font-figures, var(--so-font-body));
		font-variant-numeric: tabular-nums;
		font-weight: var(--so-text-eyebrow-weight);
	}
	:where(.media--mark-line) .media__mark::before { content: ''; width: 1em; border-block-start: 2px solid; }
	.media__point-text { min-width: 0; }

	.media__actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--so-space-sm) var(--so-space-xl); margin-block-start: var(--so-space-xl); }

	/* The picture: square-cornered, out to the window's edge on the side away from the words. */
	.media__frame {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		min-width: 0;
		margin: 0;
		margin-inline: calc(-1 * var(--media-edge));
	}
	.media__crop { grid-area: 1 / 1; overflow: hidden; border-radius: var(--so-radius-picture, 0); }
	:where(.media__crop) :global(.media__image) { display: block; width: 100%; height: auto; aspect-ratio: 4 / 3; object-fit: cover; }
	:where(.media--shape-wide .media__crop) :global(.media__image) { aspect-ratio: 16 / 9; }
	:where(.media--shape-square .media__crop) :global(.media__image) { aspect-ratio: 1; }
	:where(.media--shape-portrait .media__crop) :global(.media__image) { aspect-ratio: 4 / 5; }
	:where(.media--shape-natural .media__crop) :global(.media__image) { aspect-ratio: auto; object-fit: contain; }
	:where(.media--stacked:not(.media--shape-square, .media--shape-portrait, .media--shape-natural) .media__crop) :global(.media__image) { aspect-ratio: 21 / 9; }

	.media__frame:where(.media--frame-wide *) { padding: var(--so-space-xl); background: var(--media-mount); }
	/* Plain: the picture keeps to the content's columns. */
	.media__frame:where(.media--frame-plain *) { margin-inline: 0; }
	.media__caption {
		grid-area: 2 / 1;
		margin-block-start: var(--so-space-xs);
		padding-inline: var(--media-edge);
		color: var(--so-color-muted);
		font-family: var(--so-text-small-family);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		letter-spacing: var(--so-text-small-tracking);
	}
	:where(.media--tone-inverse) .media__caption { color: color-mix(in srgb, currentColor 78%, transparent); }
	.media__caption:where(.media--frame-plain *, .media--frame-wide *) { padding-inline: 0; }

	/* Stacked, the picture's place in the reading is its side: first, unless the layout puts it last. */
	.media__frame:where(.media--first *) { order: -1; }
	:where(.media--stacked) .media__content { max-width: var(--so-container-reading); }

	/* Side by side, from tablet: both on the site's grid, the picture's share rounded once to whole columns. */
	@container media (min-width: 768px) {
		.media__inner:where(:not(.media--stacked *, .media--words *)) {
			--media-span: round(max(1, min(var(--media-columns) - 1, var(--media-columns) * var(--media-split) / 12)), 1);
			--media-line: calc(var(--media-span) + 1);
			grid-template-columns: repeat(var(--media-columns), minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
		}
		.media__inner:where(.media--layout-media-end *) { --media-line: calc(var(--media-columns) - var(--media-span) + 1); }
		.media__frame:where(:not(.media--stacked *)) { order: -1; grid-row: 1; grid-column: 1 / var(--media-line); margin-inline: calc(-1 * var(--media-edge)) 0; }
		.media__content:where(:not(.media--stacked *, .media--words *)) { grid-row: 1; grid-column: var(--media-line) / -1; padding-inline-start: var(--so-space-xl); }
		.media__frame:where(.media--layout-media-end *) { grid-column: var(--media-line) / -1; margin-inline: 0 calc(-1 * var(--media-edge)); }
		.media__content:where(.media--layout-media-end *) { grid-column: 1 / var(--media-line); padding-inline: 0 var(--so-space-xl); }
		.media__frame:where(.media--frame-plain *) { margin-inline: 0; }
		.media__caption:where(:not(.media--stacked *)) { padding-inline: var(--media-edge) 0; }
		.media__caption:where(.media--layout-media-end *) { padding-inline: 0 var(--media-edge); }
		.media__frame:where(.media--frame-wide:not(.media--stacked) *) { align-self: stretch; align-content: center; }
	}

	/* No picture: the heading at the start, the words beside it. */
	@container media (min-width: 1024px) {
		.media__content:where(.media--split *) {
			display: grid;
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
			grid-template-rows: auto auto auto 1fr;
			column-gap: var(--so-grid-gutter);
		}
		:where(.media--split) .media__eyebrow { grid-area: 1 / 1 / 2 / -1; }
		:where(.media--split) .media__heading { grid-area: 2 / 1 / 5 / 2; padding-inline-end: var(--so-space-lg); }
		:where(.media--split .media__content) :global(.media__body) { grid-area: 2 / 2 / 3 / 3; margin-block-start: 0; }
		:where(.media--split) .media__points { grid-area: 3 / 2 / 4 / 3; }
		:where(.media--split) .media__actions { grid-area: 4 / 2 / 5 / 3; }
		:where(.media--split) .media__content:where(:not(:has(.media__point, .media__actions, .media__body))) { display: flex; }
	}
	.media__frame:where(:only-child), .media__content:where(:only-child) { grid-row: auto; grid-column: 1 / -1; padding-inline: 0; }
	.media__frame:where(:only-child:not(.media--frame-plain *)) { margin-inline: calc(-1 * var(--media-edge)); }

	/* Only stretch a side-by-side picture. Without a picture the words retain their usual padding. */
	.media:where(.media--frame-bleed:not(.media--stacked, .media--words)) { padding-block: 0; }
	:where(.media--frame-bleed:not(.media--stacked, .media--words)) .media__inner { row-gap: 0; }
	:where(.media--frame-bleed:not(.media--stacked, .media--words)) .media__content { padding-block: var(--so-space-xl) var(--so-space-section); }
	:where(.media--frame-bleed.media--shape-default:not(.media--stacked)) :global(.media__image) { aspect-ratio: 3 / 2; }
	@media (width >= 768px) {
		:where(.media--frame-bleed:not(.media--stacked, .media--words)) .media__content { padding-block: clamp(3rem, 6vw, 8rem) max(8vw, 4rem); }
		:where(.media--frame-bleed:not(.media--stacked)) .media__frame { align-self: stretch; grid-template-rows: 1fr auto; }
		:where(.media--frame-bleed:not(.media--stacked)) .media__crop { position: relative; min-height: min(40vw, 52rem); }
		:where(.media--frame-bleed:not(.media--stacked)) :global(.media__image) { position: absolute; inset: 0; height: 100%; width: 100%; object-fit: cover; }
	}
</style>
