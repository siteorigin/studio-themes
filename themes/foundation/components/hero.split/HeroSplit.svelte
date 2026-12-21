<script>
	/**
	 * The split follows the site grid. A photograph can fill its whole side,
	 * keep to its columns, or run the full width above or below the words.
	 * With no image the headline and supporting words share those columns. The Supporting block slot puts one block,
	 * key facts or a project card, under the words and buttons in their column, still beside the picture.
	 */
	import { has } from '../runtime/util.js';
	import SoImage from '../runtime/Image.svelte';
	import SoLink from '../runtime/Link.svelte';

	let {
		eyebrow = 'Interior design studio',
		heading = 'Calm, considered rooms for the way you actually live',
		headingLevel = 'h1',
		headingEntrance = 'none',
		lead = 'We plan, design and furnish homes and small workplaces, from the first measured drawing to the last cushion.',
		primaryLabel = '',
		primaryLink = null,
		secondaryLabel = '',
		secondaryLink = null,
		image = { src: null, alt: '' },
		pictureFormat = 'edge',
		variant_tone = 'default',
		variant_layout = 'default',
		slot_supplement = undefined,
		so_text,
		so_editing = false,
		so_o = undefined,
		so_px = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		so_eager = false,
		class: className = ''
	} = $props();

	// Edit keeps the label selectable while its destination is being chosen. A missing action leaves no row behind.
	const primary = $derived(has(primaryLabel) && (has(primaryLink) || so_editing));
	const secondary = $derived(has(secondaryLabel) && (has(secondaryLink) || so_editing));
	const hasActions = $derived(primary || secondary);
	/** A sentence for a heading steps down a size, so it holds to three or four lines beside the picture. */
	const longHeading = $derived(String(heading ?? '').length > 34);
	// On the site, a picture not chosen yet is left out and the words take its place; the editor keeps its empty frame to fill.
	const pictured = $derived(has(image) || so_editing);
	// The editor gives an empty slot its placeholder while editing, and nothing anywhere else, so an empty one adds no row.
	const hasContent = $derived(has(eyebrow) || has(heading) || has(lead) || hasActions || !!slot_supplement);
</script>

<section
	class={[
		'hero',
		'so-section',
		`hero--tone-${variant_tone}`,
		`hero--layout-${variant_layout}`,
		`hero--format-${pictureFormat}`,
		`hero--${pictured ? 'pictured' : 'grounded'}`,
		so_o?.root,
		className
	]}
	hidden={!so_editing && !hasContent && !pictured}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['hero__inner', so_o?.container]}>
		{#if hasContent}
			<div class={['hero__content', so_o?.content]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['hero__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element
						data-so-text={so_text?.('heading')}
						this={headingLevel}
						class={['hero__heading', so_o?.heading]}
						data-long={longHeading || undefined}
						data-appear={headingEntrance === 'words' ? 'words' : undefined}
					>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['hero__lead', so_o?.lead]}>{lead}</p>{/if}
				{#if hasActions}
					<div class={['hero__actions', so_o?.actions]}>
						{#if primary}
							<SoLink data-so-text={so_text?.('primaryLabel')} link={primaryLink} appearance="primary" class={['hero__primary', so_o?.action]}>{primaryLabel}</SoLink>
						{/if}
						{#if secondary}
							<SoLink data-so-text={so_text?.('secondaryLabel')} link={secondaryLink} appearance={primary ? 'secondary' : 'primary'} class={['hero__secondary', so_o?.secondaryAction]}>{secondaryLabel}</SoLink>
						{/if}
					</div>
				{/if}
				{#if slot_supplement}
					<div class="hero__supplement">
						{@render slot_supplement()}
					</div>
				{/if}
			</div>
		{/if}
		{#if pictured}
			<figure class={['hero__figure', so_o?.figure]}>
				<SoImage
					{image}
					eager={so_eager}
					sizes={pictureFormat === 'panorama' || !hasContent ? '100vw' : '(min-width: 1024px) 60vw, 100vw'}
					frame={so_px?.media}
					class={['hero__media', so_o?.media]}
				/>
			</figure>
		{/if}
	</div>
</section>

<style>
	.hero {
		--hero-room: var(--so-space-hero, clamp(2rem, 1rem + 3.9vw, 4.25rem));
		/* From the content's edge out to the window's, which the picture runs to. */
		--hero-bleed: max(var(--so-container-gutter), calc((100vw - var(--so-container-content)) / 2));
		width: 100%;
		padding-block: var(--hero-room) 0;
		padding-inline: var(--so-container-gutter);
		/* A minimum height taller than the content centres it in the band; with none set, this does nothing. */
		align-content: center;
		/* The picture runs a scrollbar's width past the window and is cut off there. */
		overflow-x: clip;
		background: var(--so-color-background);
		color: var(--so-color-text);
	}
	/* The soft hero stands on the surround's deeper colour. */
	.hero:where(.hero--tone-muted) {
		background: var(--so-color-mat, var(--so-color-surface-alt));
	}
	.hero:where(.hero--tone-inverse) {
		background: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
	}

	/* An image on its own reaches both edges of the section even on a phone. */
	.hero:where(:has(.hero__figure:only-child)) {
		padding-block-start: 0;
	}

	/* The Container part: the copy and the picture, a column on a phone. Its row gap spaces them stacked at every size;
	   from tablet up its column gap is the site grid's gutter. Its split is how many of twelve columns the copy takes
	   beside the picture from desktop up: the owner drags it between the two. */
	.hero__inner {
		--hero-split: 5;
		container: opening / inline-size;
		display: flex;
		flex-direction: column;
		gap: var(--so-space-xl);
		width: 100%;
		max-width: var(--so-container-content);
		margin-inline: auto;
	}

	/* The Copy part: as wide as its place, whatever the container aligns, until a maximum width narrows it. */
	.hero__content {
		display: flex;
		flex-direction: column;
		align-items: start;
		gap: var(--so-space-sm);
		width: 100%;
	}

	.hero__eyebrow {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		line-height: var(--so-text-eyebrow-line-height);
		font-weight: var(--so-text-eyebrow-weight);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform, none);
		color: var(--so-color-brand);
	}
	:where(.hero--tone-inverse) .hero__eyebrow {
		color: var(--so-color-accent);
	}

	.hero__heading {
		font-family: var(--so-text-display-family);
		font-size: var(--so-text-display-size);
		line-height: var(--so-text-display-line-height);
		font-weight: var(--so-text-display-weight);
		letter-spacing: var(--so-text-display-tracking);
		text-transform: var(--so-text-display-transform, none);
	}

	.hero__heading:where([data-long]) {
		font-size: calc(var(--so-text-display-size) * 0.92);
	}
	@media (min-width: 1024px) {
		.hero__heading:where([data-long]) {
			font-size: calc(var(--so-text-display-size) * 0.8);
		}
	}

	.hero__lead {
		margin-block-start: var(--so-space-xs);
		max-width: 560px;
		font-family: var(--so-text-lead-family);
		font-size: var(--so-text-lead-size);
		line-height: var(--so-text-lead-line-height);
		font-weight: var(--so-text-lead-weight);
		letter-spacing: var(--so-text-lead-tracking);
		text-transform: var(--so-text-lead-transform, none);
		color: var(--so-color-muted);
		/* Line breaks typed into the field are meant: hours, an address. Long lines still wrap. */
		white-space: pre-line;
	}
	:where(.hero--tone-muted) .hero__lead {
		color: var(--so-color-text);
		opacity: 0.82;
	}
	:where(.hero--tone-inverse) .hero__lead {
		color: var(--so-color-on-inverse);
		opacity: 0.78;
	}

	/* Side by side wherever both labels fit, sharing a phone's width, else stacked across it; from tablet up, a row. */
	.hero__actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--so-space-sm);
		width: 100%;
		margin-block-start: var(--so-space-lg);
	}
	:where(.hero__actions) :global(.hero__primary),
	:where(.hero__actions) :global(.hero__secondary) {
		flex: 1 1 auto;
		padding-inline: max(0px, calc(1.1em - var(--so-btn-edge-give, 0px)));
	}

	/* On the surround's deeper colour the second button's edge is drawn a step stronger. */
	:where(.hero--tone-muted .hero__actions) :global(.hero__secondary:where(.so-btn--secondary)) {
		border-color: color-mix(in srgb, currentColor 62%, transparent);
	}

	/* The Supporting block slot: one block under the words and buttons, no wider than a reading measure, with the same
	   room above it as the buttons. Empty, it renders nothing, so the copy keeps its spacing. */
	.hero__supplement {
		width: 100%;
		min-width: 0;
		max-width: var(--so-container-reading);
		margin-block-start: var(--so-space-lg);
	}

	/* The Image container part: the picture's side of the page. Stacked, it is as wide as the screen and ends the section. */
	.hero__figure {
		display: grid;
		min-width: 0;
		grid-template: minmax(0, 1fr) / minmax(0, 1fr);
		width: calc(100% + 2 * var(--hero-bleed));
		max-width: none;
		aspect-ratio: 8 / 7;
		margin-inline: calc(-1 * var(--hero-bleed));
		object-fit: cover;
		position: relative;
	}

	/* A faint tint shows until the picture loads. An unset one keeps its own ground and ink. It takes its container's
	   fit and focus and fills it, so a container sized by height or ratio is filled, and one left at its picture's own
	   ratio shows the picture whole. */
	:where(.hero__figure) :global(.hero__media) {
		width: 100%;
		height: 100%;
		min-height: 0;
		aspect-ratio: auto;
		object-fit: inherit;
		object-position: inherit;
	}
	:where(.hero__figure) :global(.hero__media:where(:not(.so-img--placeholder))) {
		background: color-mix(in srgb, currentColor 4%, transparent);
	}

	/* From tablet up the copy and the picture sit on the site's grid, each across all of it and on a row of its own
	   until desktop. */
	@media (min-width: 768px) {
		.hero__inner {
			display: grid;
			grid-template-columns: repeat(var(--so-grid-columns), minmax(0, 1fr));
			align-items: center;
			/* However many columns the site has, their gutters are never wider than a narrow container. */
			column-gap: min(var(--so-grid-gutter), 100% / max(2, var(--so-grid-columns)));
		}
		.hero__content {
			grid-row: 1;
			grid-column: 1 / -1;
		}
		.hero__figure {
			grid-row: 2;
			grid-column: 1 / -1;
			aspect-ratio: 4 / 3;
		}
		.hero__figure:where(:only-child) {
			grid-row: 1;
		}
		.hero__actions {
			align-items: center;
		}
		:where(.hero__actions) :global(.hero__primary),
		:where(.hero__actions) :global(.hero__secondary) {
			flex: none;
			padding-inline: max(0px, calc(1.35em - var(--so-btn-edge-give, 0px)));
		}
	}

	/* At narrow widths the picture can lead or follow. With only a picture
	   there is no band to pad. */
	.hero:where(.hero--layout-media-start:has(.hero__content)) {
		padding-block: 0 var(--hero-room);
	}
	:where(.hero--layout-media-start) .hero__figure {
		order: -1;
		grid-row: 1;
	}
	:where(.hero--layout-media-start) .hero__content {
		grid-row: 2;
	}

	/* From desktop the copy and the picture sit side by side across whole columns, the copy's share of twelve scaled to
	   the site's column count and rounded once, never all of it: five and seven by default, so their outer and inner
	   edges meet the grid's lines. The media-start layout puts the copy's columns last, the same count. */
	@media (min-width: 1024px) {
		.hero__inner {
			--hero-columns: max(2, var(--so-grid-columns));
			--hero-span: round(max(1, min(var(--hero-columns) - 1, var(--hero-columns) * var(--hero-split) / 12)), 1);
			--hero-line: calc(var(--hero-span) + 1);
			grid-template-columns: repeat(var(--hero-columns), minmax(0, 1fr));
		}
		:where(.hero--layout-wide-start) .hero__inner,
		:where(.hero--layout-media-start) .hero__inner {
			--hero-line: calc(var(--hero-columns) - var(--hero-span) + 1);
		}
		.hero__content {
			grid-row: 1;
			grid-column: 1 / var(--hero-line);
		}
		.hero__figure {
			grid-row: 1;
			grid-column: var(--hero-line) / -1;
		}
		:where(.hero--layout-wide-start) .hero__content,
		:where(.hero--layout-media-start) .hero__content {
			grid-column: var(--hero-line) / -1;
		}
		:where(.hero--layout-wide-start) .hero__figure,
		:where(.hero--layout-media-start) .hero__figure {
			grid-column: 1 / var(--hero-line);
		}
		/* The section's room above and below is the words' alone: the picture fills the height they leave, or sets it. */
		.hero {
			padding-block: 0;
		}
		.hero__inner {
			row-gap: 0;
		}
		.hero__figure {
			align-self: stretch;
			aspect-ratio: var(--so-ratio-hero, 8 / 7);
			width: calc(100% + var(--hero-bleed));
			min-height: 100%;
			margin-inline: 0 calc(-1 * var(--hero-bleed));
		}
		:where(.hero--layout-wide-start) .hero__figure,
		:where(.hero--layout-media-start) .hero__figure {
			margin-inline: calc(-1 * var(--hero-bleed)) 0;
		}
		.hero__content {
			padding-block: var(--hero-room);
			padding-inline-end: var(--so-space-lg);
		}
		:where(.hero--layout-wide-start) .hero__content,
		:where(.hero--layout-media-start) .hero__content {
			padding-inline: var(--so-space-2xl) 0;
		}
		/* With no copy, the picture alone spans the page. */
		.hero__figure:where(:only-child) {
			grid-column: 1 / -1;
			width: calc(100% + 2 * var(--hero-bleed));
			margin-inline: calc(-1 * var(--hero-bleed));
			aspect-ratio: 2 / 1;
		}
		.hero__lead {
			margin-block-start: var(--so-space-sm);
		}
	}

	/* An inset picture keeps its own proportions even beside a very long headline.
	   Image and text still meet along the same grid line as an edge-to-edge split. */
	.hero:where(.hero--format-inset, .hero--format-portrait, .hero--format-natural) {
		padding-block: var(--hero-room);
	}
	:where(.hero--format-inset, .hero--format-portrait, .hero--format-natural) .hero__figure {
		width: 100%;
		margin-inline: 0;
		min-height: 0;
		align-self: center;
		aspect-ratio: 4 / 3;
	}
	:where(.hero--format-portrait) .hero__figure {
		aspect-ratio: 4 / 5;
		max-width: min(100%, 38rem);
		justify-self: center;
	}
	:where(.hero--format-natural) .hero__figure {
		aspect-ratio: auto;
	}
	:where(.hero--format-natural .hero__figure) :global(.hero__media) {
		height: auto;
	}
	:where(.hero--format-inset .hero__figure, .hero--format-portrait .hero__figure, .hero--format-natural .hero__figure) :global(.hero__media) {
		border-radius: var(--so-radius-picture, var(--so-radius-lg));
	}
	@media (min-width: 1024px) {
		:where(.hero--format-inset, .hero--format-portrait, .hero--format-natural) .hero__content {
			padding-block: 0;
		}
		/* Between the copy and the picture where a narrow container stacks them; on one row it does nothing. */
		:where(.hero--format-inset, .hero--format-portrait, .hero--format-natural) .hero__inner {
			row-gap: var(--so-space-xl);
		}
	}

	/* In the panorama, give the heading the whole measure. A short lead and
	   the actions can share one line underneath without narrowing the heading. */
	.hero:where(.hero--format-panorama) {
		padding-block: 0;
	}
	:where(.hero--format-panorama) .hero__inner {
		display: flex;
		flex-direction: column;
		row-gap: var(--so-space-lg);
	}
	:where(.hero--format-panorama) .hero__figure {
		order: 0;
		align-self: center;
		margin-inline: calc(-1 * var(--hero-bleed));
		width: calc(100% + 2 * var(--hero-bleed));
		min-height: 0;
		aspect-ratio: 1;
	}
	:where(.hero--format-panorama) .hero__content {
		padding: 0;
		padding-block-start: var(--hero-room);
	}
	:where(.hero--format-panorama.hero--layout-media-start) .hero__figure {
		order: -1;
	}
	:where(.hero--format-panorama.hero--layout-media-start) .hero__content {
		padding-block: 0 var(--hero-room);
	}
	:where(.hero--format-panorama) .hero__lead {
		max-width: var(--so-container-reading);
	}
	@media (min-width: 768px) {
		:where(.hero--format-panorama) .hero__figure {
			aspect-ratio: 16 / 9;
		}
	}
	@media (min-width: 1024px) {
		:where(.hero--format-panorama) .hero__figure {
			aspect-ratio: 22 / 9;
			max-height: max(22rem, calc(100svh - 17rem));
		}
		:where(.hero--format-panorama.hero--layout-wide-start) .hero__figure {
			order: -1;
		}
		:where(.hero--format-panorama.hero--layout-wide-start) .hero__content {
			padding-block: 0 var(--hero-room);
		}
		:where(.hero--format-panorama:not(.hero--grounded)) .hero__content:where(:has(> .hero__lead):has(> .hero__actions)) {
			display: grid;
			grid-template-columns: minmax(42%, 1fr) auto;
			align-items: center;
			column-gap: var(--so-space-2xl);
		}
		:where(.hero--format-panorama) .hero__heading,
		:where(.hero--format-panorama) .hero__eyebrow {
			grid-column: 1 / -1;
		}
		/* A block under the panorama's words takes the row below them, from the start. */
		:where(.hero--format-panorama) .hero__supplement {
			grid-column: 1 / -1;
		}
		:where(.hero--format-panorama) .hero__actions {
			justify-self: end;
			min-width: 0;
			margin-block-start: var(--so-space-sm);
		}
	}

	/* Printed stacked, the copy and the picture are a column, not a one-column grid. Chromium never breaks between a
	   grid's rows when only the section's padding below them runs past the sheet, so a hero that just misses the first
	   sheet with the header moved whole to the next one and left the site name alone on the first (#1432). A column
	   breaks between the copy and the picture. The side-by-side layout stays a grid. */
	@media print and (not (min-width: 1024px)) {
		.hero__inner {
			display: flex;
			flex-direction: column;
			align-items: stretch;
		}
	}

	/* All formats give a missing image its space back. */
	:where(.hero--grounded) .hero__inner {
		display: grid;
	}
	:where(.hero--grounded) .hero__content {
		grid-row: 1;
		padding-block: 0;
	}

	/* With no picture the surround's colour is the whole opening's ground, and from desktop the words spread across it: the
	   title to the start, what follows it to the end, both resting on one line. */
	.hero:where(.hero--grounded) {
		padding-block: var(--so-space-section);
	}
	.hero:where(.hero--grounded.hero--tone-default) {
		background: var(--so-color-mat, var(--so-color-surface-alt));
	}
	:where(.hero--grounded.hero--tone-default) .hero__lead {
		color: color-mix(in srgb, var(--so-color-text) 82%, var(--so-color-mat, var(--so-color-surface-alt)));
	}
	:where(.hero--grounded.hero--tone-default .hero__actions) :global(.hero__secondary:where(.so-btn--secondary)) {
		border-color: color-mix(in srgb, currentColor 62%, transparent);
	}
	@media (min-width: 1024px) {
		.hero__inner:where(.hero--grounded *) {
			--hero-line: calc(var(--hero-columns) - var(--hero-span) + 1);
		}
		:where(.hero--grounded) .hero__content {
			grid-column: 1 / -1;
			padding: 0;
		}
		.hero__content:where(.hero--grounded *):where(:has(> .hero__heading):has(> .hero__lead, > .hero__actions, > .hero__supplement)) {
			display: grid;
			grid-template-columns: subgrid;
			grid-template-rows: auto 1fr auto;
		}
		:where(.hero--grounded) .hero__eyebrow {
			grid-area: 1 / 1 / 2 / -1;
		}
		:where(.hero--grounded) .hero__heading {
			grid-area: 2 / 1 / 4 / var(--hero-line);
			padding-inline-end: var(--so-space-lg);
			align-self: end;
		}
		:where(.hero--grounded) .hero__lead {
			grid-area: 2 / var(--hero-line) / 3 / -1;
			align-self: end;
		}
		:where(.hero--grounded) .hero__actions {
			grid-area: 3 / var(--hero-line) / 4 / -1;
			margin-block-start: var(--so-space-sm);
		}
		/* A block follows the supporting words, on their columns, in a row of its own below the title. */
		:where(.hero--grounded) .hero__supplement {
			grid-area: 4 / var(--hero-line) / 5 / -1;
		}
	}

	/* A column on a wide page, or a Container the owner narrows, is no wider than a tablet: the copy and the picture stack
	   there too, in the order they have on one, whatever the format. With no picture the words keep to one column. */
	@media (min-width: 1024px) {
		@container opening (width < 48rem) {
			.hero__content,
			.hero__content:where(.hero--grounded *) {
				display: flex;
				align-items: start;
				grid-column: 1 / -1;
				padding-inline: 0;
			}
			.hero__figure {
				--hero-bleed: var(--so-container-gutter);
			}
			.hero__figure:where(:not(:only-child)) {
				grid-column: 1 / -1;
				grid-row: 2;
				width: calc(100% + 2 * var(--hero-bleed));
				min-height: 0;
				margin-inline: calc(-1 * var(--hero-bleed));
			}
			:where(.hero:not(.hero--format-inset, .hero--format-portrait, .hero--format-natural, .hero--format-panorama)) .hero__figure:where(:not(:only-child)) {
				aspect-ratio: 4 / 3;
			}
			:where(.hero--layout-media-start) .hero__figure:where(:not(:only-child)) {
				grid-row: 1;
			}
			:where(.hero--layout-media-start) .hero__content:where(:not(:only-child)) {
				grid-row: 2;
			}
			:where(.hero--format-inset, .hero--format-portrait, .hero--format-natural) .hero__figure {
				width: 100%;
				margin-inline: 0;
			}
			:where(.hero--format-panorama) .hero__figure {
				aspect-ratio: 16 / 9;
			}
			:where(.hero--format-panorama.hero--layout-wide-start) .hero__figure {
				order: 0;
			}
			:where(.hero--format-panorama.hero--layout-wide-start) .hero__content {
				padding-block: var(--hero-room) 0;
			}
			.hero__heading,
			.hero__lead {
				align-self: auto;
				padding-inline-end: 0;
			}
			.hero__actions {
				justify-self: auto;
				margin-block-start: var(--so-space-lg);
			}
		}
	}

	/* Keep a single line of copy or a row of actions centred in its own right. */
	.hero__lead:where(:first-child),
	.hero__actions:where(:first-child),
	.hero__supplement:where(:first-child) {
		margin-block-start: 0;
	}
</style>
